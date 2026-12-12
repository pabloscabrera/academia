// "¿Cuántas quieres hacer?" arranca con TODAS las tarjetas del mazo abierto.
// NO la ejecuta `npm test` (necesita Playwright y un build hecho):
//
//   npm run build && node tests/cantidad-por-defecto.mjs
//
// La petición: "que se ajuste de manera automática el número que me aparece
// predeterminado de tarjetas que quiero hacer al número de tarjetas que tiene
// ese mazo". Antes era un 20 fijo, que en un mazo de 26 obligaba a corregirlo
// cada vez. Se comprueba también que un número escrito a mano se respete, que
// no pase del total, y que al cambiar de mazo vuelva a ser "todas".
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const PUERTO = 4554, SB = "slwifwjwtipoqtkhbhbr.supabase.co";
const servidor = spawn("npx", ["--yes", "serve", "-s", "dist", "-l", String(PUERTO)], { stdio: "ignore" });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
await esperar(4000);

const mk = (mazo, n) => Array.from({ length: n }, (_, i) => ({
  id: `${mazo}-${i}`, user_id: "u1", mazo, frontal: `Frente ${mazo} ${i}`, posterior: `Dorso ${i}`,
  etiquetas: [], grupo_id: null,
}));
const tarjetas = [...mk("Grande", 26), ...mk("Pequeno", 5)];

const fallos = [];
const navegador = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM });
const ctx = await navegador.newContext({ viewport: { width: 900, height: 900 } });
await ctx.addInitScript(() => {
  localStorage.setItem("sb-slwifwjwtipoqtkhbhbr-auth-token", JSON.stringify({
    access_token: "x", refresh_token: "y", expires_at: 9999999999,
    user: { id: "u1", email: "prueba@ruta-pir.local", user_metadata: { username: "prueba" } },
  }));
});
const pagina = await ctx.newPage();
const errores = [];
pagina.on("pageerror", (e) => errores.push(e.message));
const json = (r, b) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(b) });
await pagina.route(`**${SB}/rest/**`, (r) => json(r, []));
await pagina.route(`**${SB}/rest/v1/flashcards?**`, (r) => json(r, tarjetas));
await pagina.route(`**${SB}/auth/**`, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

await pagina.goto(`http://localhost:${PUERTO}/`, { waitUntil: "domcontentloaded" });
await esperar(3500);
await pagina.getByRole("button", { name: /Flashcards/i }).first().click();
await esperar(900);

const campo = () => pagina.locator('input[type="number"]').first();
const abrir = async (nombre) => {
  await pagina.getByRole("button", { name: new RegExp(nombre) }).first().click();
  await esperar(600);
};

await abrir("Grande");
const v1 = await campo().inputValue();
console.log("1) mazo de 26 ->", v1);
if (v1 !== "26") fallos.push(`en un mazo de 26 el número por defecto es ${v1}, no 26`);

// Un número escrito a mano se respeta y manda en la sesión.
await campo().fill("7");
await campo().blur();
await esperar(200);
const v2 = await campo().inputValue();
console.log("2) tras escribir 7 ->", v2);
if (v2 !== "7") fallos.push(`el 7 escrito a mano se perdió: ${v2}`);
await pagina.getByRole("button", { name: /Empezar repaso/i }).first().click();
await esperar(500);
const cabecera = await pagina.locator("body").innerText();
const m = cabecera.match(/Tarjeta 1 de (\d+)/);
console.log("   sesión ->", m ? m[0] : "(sin cabecera)");
if (!m || m[1] !== "7") fallos.push(`pidió 7 y la sesión dice ${m ? m[0] : "nada"}`);

// Al cambiar de mazo vuelve a ser "todas" y no arrastra el 7.
await pagina.reload({ waitUntil: "domcontentloaded" });
await esperar(3500);
await pagina.getByRole("button", { name: /Flashcards/i }).first().click();
await esperar(900);
await abrir("Pequeno");
const v3 = await campo().inputValue();
console.log("3) mazo de 5 ->", v3);
if (v3 !== "5") fallos.push(`en un mazo de 5 el número por defecto es ${v3}, no 5`);

// Pasarse del total lo recorta; dejarlo vacío vuelve a "todas".
await campo().fill("99");
await campo().blur();
await esperar(200);
const v4 = await campo().inputValue();
console.log("4) 99 en un mazo de 5 ->", v4);
if (v4 !== "5") fallos.push(`99 no se recortó a 5: ${v4}`);
await campo().fill("");
await campo().blur();
await esperar(200);
const v5 = await campo().inputValue();
console.log("5) campo vacío ->", v5);
if (v5 !== "5") fallos.push(`vacío no volvió a 'todas' (5): ${v5}`);

console.log("ERRORES JS:", errores.length ? errores.join(" | ") : "ninguno");
await navegador.close();
servidor.kill();
if (errores.length) fallos.push(`errores de JS: ${errores.join(" | ")}`);
if (fallos.length) { console.log("\nFALLA:\n- " + fallos.join("\n- ")); process.exit(1); }
console.log("\nOK");
