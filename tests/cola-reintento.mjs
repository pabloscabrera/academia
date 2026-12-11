// Lo "sin guardar" se reintenta SOLO, sin tener que recargar la app, y el cartel
// dice por qué. NO la ejecuta `npm test`: necesita Playwright y un build hecho.
//
//   npm run build && node tests/cola-reintento.mjs
//
// Lo que pasó: el cartel naranja "N sin guardar" se quedaba puesto aunque la
// conexión estuviera bien, porque la cola solo se reintentaba al CARGAR la app y
// al volver la red (`online`). Una subida que fallaba una vez —un corte de un
// segundo— dejaba el cartel hasta recargar. En los registros del servidor se
// veía lo contrario de un servidor caído: escrituras de ~90 ms y, tras cada
// recarga, un puñado de 403 en `flashcards_repasos` — el reintento de filas
// que YA estaban guardadas (la subida original llegó, la respuesta no), que
// fallaba porque un upsert normal exige política de actualizar y esa tabla es
// de solo insertar. Por eso el reintento usa `ignoreDuplicates`.
//
// Comprueba: (1) con el servidor cortando las escrituras, tras calificar
// tarjetas sale el cartel con el MOTIVO; (2) al recuperarse el servidor, SIN
// recargar, el cartel desaparece solo en menos de ~20 s; (3) el reintento de
// los repasos va con `ignoreDuplicates`; (4) no se pierde ninguna: llegan las
// tres filas, y las que se calificaron MIENTRAS se reintentaba también.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const PUERTO = 4553, SB = "slwifwjwtipoqtkhbhbr.supabase.co";
const servidor = spawn("npx", ["--yes", "serve", "-s", process.env.DIST || "dist", "-l", String(PUERTO)], { stdio: "ignore" });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
await esperar(4000);

const tarjetas = Array.from({ length: 6 }, (_, i) => ({
  id: "t" + i, user_id: "u1", mazo: "Porcentajes", frontal: "Frente " + i, posterior: "Dorso " + i,
  etiquetas: [], grupo_id: null,
}));

let servidorCae = true;
const repasosLlegados = [], preferRepasos = [];
let fallo = null;
const navegador = await chromium.launch();
const json = (r, b, s = 200) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(b) });

try {
  const ctx = await navegador.newContext({ viewport: { width: 1024, height: 900 } });
  await ctx.addInitScript(() => {
    localStorage.setItem("sb-slwifwjwtipoqtkhbhbr-auth-token", JSON.stringify({
      access_token: "x", refresh_token: "y", expires_at: 9999999999,
      user: { id: "u1", email: "prueba@ruta-pir.local", user_metadata: { username: "prueba" } },
    }));
  });
  await ctx.route(`**${SB}/rest/**`, (r) => json(r, []));
  await ctx.route(`**${SB}/auth/**`, (r) => json(r, {}));
  await ctx.route(`**${SB}/rest/v1/flashcards?**`, (r) => json(r, r.request().method() === "GET" ? tarjetas : []));
  const escritura = (r, tabla) => {
    if (r.request().method() === "GET") return json(r, []);
    if (servidorCae) return r.abort("failed");          // "Failed to fetch": se corta a mitad
    const cuerpo = JSON.parse(r.request().postData() || "[]");
    const fila = Array.isArray(cuerpo) ? cuerpo[0] : cuerpo;
    if (tabla === "flashcards_repasos") { repasosLlegados.push(fila.id); preferRepasos.push(r.request().headers()["prefer"] || ""); }
    return json(r, [fila], 201);
  };
  await ctx.route(`**${SB}/rest/v1/flashcards_progreso*`, (r) => escritura(r, "flashcards_progreso"));
  await ctx.route(`**${SB}/rest/v1/flashcards_repasos*`, (r) => escritura(r, "flashcards_repasos"));

  const p = await ctx.newPage();
  const errores = [];
  p.on("pageerror", (e) => errores.push(e.message));
  await p.goto(`http://localhost:${PUERTO}/`, { waitUntil: "domcontentloaded" });
  await esperar(5000);
  await p.locator(".nav-app button", { hasText: /flashcards/i }).click();
  await esperar(900);
  await p.getByText("Porcentajes").first().click();
  await esperar(700);
  await p.getByRole("button", { name: "Empezar repaso" }).click();
  await esperar(700);

  const calificar = async (tecla) => {
    await p.keyboard.press("Enter"); await esperar(500);        // revelar
    await p.keyboard.press(tecla); await esperar(900);          // Bien = 3, con su animación
  };
  const pastilla = () => p.locator("header").getByText(/sin guardar/);

  // --- 1) servidor cortando: salen los pendientes, con motivo ---
  await calificar("3"); await calificar("3"); await calificar("3");
  await esperar(1200);
  const hay = await pastilla().count();
  const titulo = hay ? await pastilla().first().getAttribute("title") : "";
  const texto = hay ? await pastilla().first().innerText() : "";
  console.log(`1) servidor cortando: cartel="${texto.trim()}", título="${titulo}"`);
  if (!hay) throw new Error("1) no salió el cartel de 'sin guardar'");
  if (!/se cortó/.test(titulo)) throw new Error("1) el cartel no dice POR QUÉ (esperaba 'la conexión se cortó'): " + titulo);
  if (!/cada 15 s/.test(titulo)) throw new Error("1) el cartel no avisa de que se reintenta solo");
  const n = Number((texto.match(/(\d+)/) || [])[1]);
  if (!(n >= 3)) throw new Error("1) debían ser al menos 3 pendientes: " + texto);

  // --- 2) el servidor se recupera; se califica OTRA mientras se reintenta ---
  servidorCae = false;
  await calificar("3");
  // --- 3) sin recargar, el cartel se va solo (el reintento es cada 15 s) ---
  let cuando = null;
  for (let s = 0; s < 24; s++) {
    await esperar(1000);
    if ((await pastilla().count()) === 0) { cuando = s + 1; break; }
  }
  console.log(`2) servidor recuperado, SIN recargar: el cartel desapareció a los ${cuando ?? "(nunca, >24)"} s`);
  if (cuando === null) throw new Error("3) el cartel NO desapareció solo: la cola no se reintenta mientras la app está abierta");

  // --- 4) no se perdió nada y el reintento es idempotente ---
  const distintos = new Set(repasosLlegados);
  console.log(`3) repasos que llegaron: ${repasosLlegados.length} (distintos: ${distintos.size}); Prefer del reintento: "${preferRepasos[0]}"`);
  if (distintos.size < 4) throw new Error("4) se perdieron repasos: llegaron " + distintos.size + " de 4");
  if (!preferRepasos.some((x) => /ignore-duplicates/.test(x))) throw new Error("4) el reintento de repasos no usa ignoreDuplicates (daría 403 si la fila ya estaba)");
  if (errores.length) throw new Error("errores JS: " + errores.join(" | "));
  await ctx.close();
  console.log("\nOK: lo pendiente se reintenta solo, dice por qué, no pierde filas y es idempotente");
} catch (e) { fallo = e; } finally { await navegador.close(); servidor.kill(); }

if (fallo) { console.error("\nFALLA:", fallo.message); process.exit(1); }
