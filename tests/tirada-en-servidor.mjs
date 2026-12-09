// Una autoevaluación a medias se copia TAMBIÉN en el servidor, así que se puede
// retomar aunque el navegador haya perdido su almacenamiento, desde otro sitio,
// o cuatro días después. NO la ejecuta `npm test`: necesita Playwright y un
// build hecho.
//
//   npm run build && node tests/tirada-en-servidor.mjs
//
// Lo que motivó esto: un examen completo de PIR 15 con ~155 preguntas
// contestadas desapareció al volver de comer, porque la tirada vivía solo en
// localStorage. Cada punto de abajo es una forma de perderla que ya no debe
// perderla. El servidor se imita con un almacén en memoria para la tabla
// `tiradas_guardadas` (select, upsert, delete), compartido entre contextos de
// navegador: un contexto nuevo es un navegador con el almacenamiento vacío.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const PUERTO = 4552, SB = "slwifwjwtipoqtkhbhbr.supabase.co";
const servidor = spawn("npx", ["--yes", "serve", "-s", process.env.DIST || "dist", "-l", String(PUERTO)], { stdio: "ignore" });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
await esperar(4000);

const TODAS = Array.from({ length: 10 }, (_, i) => ({
  id: "q" + i, curso: "PIR 15", tema: "Pregunta " + (i + 1),
  pregunta: `Enunciado número ${i}:`, opciones: ["Correcta", "Mala 1", "Mala 2", "Mala 3"],
  correcta: 0, explicacion: null, inventada: false, created_at: "2026-01-01T00:00:00Z",
}));

const almacen = { fila: null, subidas: 0, borrados: 0 };   // la tabla del servidor
let tablaExiste = true, borradoFalla = false, retrasoLectura = 0;
const json = (r, b, h, status = 200) => r.fulfill({ status, contentType: "application/json", headers: h, body: typeof b === "string" ? b : JSON.stringify(b) });

let fallo = null;
const navegador = await chromium.launch();

// Un navegador "nuevo": almacenamiento vacío, la misma sesión y el mismo servidor.
async function abrir(preguntas = TODAS, { local = null, subida = false, lapida = null } = {}) {
  const ctx = await navegador.newContext({ viewport: { width: 1024, height: 900 } });
  if (lapida) await ctx.addInitScript((l) => localStorage.setItem("pir-tirada-borrada-prueba", JSON.stringify(l)), lapida);
  if (subida) await ctx.addInitScript(() => localStorage.setItem("pir-tirada-subida-prueba", "1"));
  if (local) await ctx.addInitScript((l) => localStorage.setItem("pir-tirada-prueba", JSON.stringify(l)), local);
  await ctx.addInitScript(() => {
    localStorage.setItem("sb-slwifwjwtipoqtkhbhbr-auth-token", JSON.stringify({
      access_token: "x", refresh_token: "y", expires_at: 9999999999,
      user: { id: "u1", email: "prueba@ruta-pir.local", user_metadata: { username: "prueba" } },
    }));
  });
  await ctx.route(`**${SB}/rest/**`, (r) => json(r, []));
  await ctx.route(`**${SB}/auth/**`, (r) => json(r, {}));
  await ctx.route(`**${SB}/rest/v1/tiradas_guardadas*`, async (r) => {
    const m = r.request().method();
    if (!tablaExiste) return json(r, { code: "42P01", message: 'relation "public.tiradas_guardadas" does not exist' }, undefined, 404);
    if (m === "GET") { if (retrasoLectura) await esperar(retrasoLectura); return json(r, almacen.fila ? [{ datos: almacen.fila }] : []); }
    if (m === "POST") {
      const cuerpo = JSON.parse(r.request().postData() || "{}");
      almacen.fila = (Array.isArray(cuerpo) ? cuerpo[0] : cuerpo).datos; almacen.subidas++;
      return json(r, []);
    }
    if (m === "DELETE") {
      if (borradoFalla) return json(r, { message: "servidor caído" }, undefined, 500);
      almacen.fila = null; almacen.borrados++; return json(r, []);
    }
    return json(r, []);
  });
  await ctx.route(`**${SB}/rest/v1/preguntas*`, (r) => {
    const url = r.request().url();
    const tabla = (url.split("/rest/v1/")[1] || "").split("?")[0];
    if (tabla !== "preguntas") return json(r, []);
    if (r.request().method() === "HEAD" || /\bselect=id\b/.test(url)) return json(r, "", { "content-range": `0-0/${preguntas.length}` });
    if (/select=actualizado_en/.test(url)) return json(r, [{ actualizado_en: null }]);
    return json(r, preguntas);
  });
  const p = await ctx.newPage();
  p.errores = []; p.dialogos = [];
  p.on("pageerror", (e) => p.errores.push(e.message));
  p.on("dialog", async (d) => { p.dialogos.push(d.message()); await (p.aceptar ? d.accept() : d.dismiss()); });
  await p.goto(`http://localhost:${PUERTO}/`, { waitUntil: "domcontentloaded" });
  await esperar(5000);
  await p.locator(".nav-app button", { hasText: /exámenes/i }).click();
  await esperar(900);
  p.ctx = ctx;
  return p;
}
const texto = (p) => p.evaluate(() => document.querySelector("main").innerText);
const aMedias = async (p) => {
  const t = await texto(p);
  return /Te quedaste a medias/i.test(t) ? (/(\d+) de (\d+)/.exec(t.split("ELIGE")[0]) || []).slice(1).map(Number) : null;
};

try {
  // --- 1) Se contestan 3 de 6 y la tirada llega al servidor ---
  let p = await abrir();
  const campo = p.getByLabel("Cuántas preguntas");
  await campo.fill("6"); await campo.blur();
  await p.getByRole("button", { name: "Empezar", exact: true }).click();
  await esperar(700);
  for (let i = 0; i < 3; i++) { await p.keyboard.press("1"); await esperar(150); await p.keyboard.press("Enter"); await esperar(250); }
  await esperar(2500);   // la subida se agrupa 1,2 s
  const enunciado4 = ((await texto(p)).match(/Enunciado número \d/) || [])[0];
  console.log(`1) en la pregunta 4 (${enunciado4}); en el servidor: subidas=${almacen.subidas}, respuestas=${almacen.fila?.answers?.length}`);
  if (!almacen.fila) throw new Error("1) la tirada no llegó al servidor");
  if (almacen.fila.answers.length !== 3) throw new Error("1) el servidor no tiene las 3 respuestas: " + almacen.fila.answers.length);
  if (almacen.subidas > 6) throw new Error("1) sube demasiadas veces (no agrupa): " + almacen.subidas);
  await p.ctx.close();

  // --- 2) El navegador pierde su almacenamiento: se recupera del servidor ---
  p = await abrir();
  const r2 = await aMedias(p);
  console.log(`2) navegador NUEVO (sin nada guardado): a medias=${JSON.stringify(r2)}`);
  if (!r2 || r2[0] !== 3 || r2[1] !== 6) throw new Error("2) no recuperó la tirada del servidor: " + JSON.stringify(r2));
  await p.getByRole("button", { name: /Continuar/ }).click();
  await esperar(700);
  const t2 = await texto(p);
  console.log(`   Continuar: pregunta 4 de 6=${/Pregunta 4 de 6/.test(t2)}, mismo enunciado=${t2.includes(enunciado4)}`);
  if (!/Pregunta 4 de 6/.test(t2) || !t2.includes(enunciado4)) throw new Error("2) no retomó en la pregunta correcta");
  await p.ctx.close();

  // --- 3) Cuatro días después sigue; a los cien días ya no ---
  const dia = 24 * 3600 * 1000;
  almacen.fila = { ...almacen.fila, guardadoEn: Date.now() - 4 * dia };
  p = await abrir();
  const r3 = await aMedias(p);
  console.log(`3) guardada hace 4 días: a medias=${JSON.stringify(r3)}`);
  if (!r3) throw new Error("3) a los 4 días ya no se ofrece");
  await p.ctx.close();
  const guardadaBuena = almacen.fila;
  almacen.fila = { ...guardadaBuena, guardadoEn: Date.now() - 100 * dia };
  p = await abrir();
  const r3b = await aMedias(p);
  console.log(`   guardada hace 100 días: a medias=${JSON.stringify(r3b)}`);
  if (r3b) throw new Error("3) una tirada de hace 100 días no debería ofrecerse");
  await p.ctx.close();
  almacen.fila = guardadaBuena;

  // --- 4) Una pregunta del examen desaparece del banco: no se pierde la tirada ---
  const idsPool = guardadaBuena.poolIds;
  const quitar = idsPool[5];   // una de las que aún no se contestaron
  p = await abrir(TODAS.filter((q) => q.id !== quitar));
  const r4 = await aMedias(p);
  const t4 = await texto(p);
  console.log(`4) con una pregunta borrada del banco: a medias=${JSON.stringify(r4)}, aviso=${/ya no está en el banco/.test(t4)}`);
  if (!r4) throw new Error("4) por UNA pregunta borrada se perdió la tirada entera");
  if (r4[0] !== 3 || r4[1] !== 5) throw new Error("4) no quedó en 3 de 5: " + JSON.stringify(r4));
  if (!/ya no está en el banco/.test(t4)) throw new Error("4) no avisa de la pregunta quitada");
  await p.getByRole("button", { name: /Continuar/ }).click();
  await esperar(700);
  if (!/Pregunta 4 de 5/.test(await texto(p))) throw new Error("4) no retomó en la pregunta 4 de 5");
  await p.ctx.close();

  // --- 5) Descartar pregunta antes y, si se acepta, borra también del servidor ---
  p = await abrir();
  p.aceptar = false;
  await p.getByRole("button", { name: "Descartar" }).click();
  await esperar(500);
  console.log(`5) Descartar y CANCELAR: preguntó=${p.dialogos.length === 1} ("${(p.dialogos[0] || "").slice(0, 60)}…"), sigue a medias=${!!(await aMedias(p))}, servidor intacto=${!!almacen.fila}`);
  if (p.dialogos.length !== 1 || !/3 preguntas contestadas/.test(p.dialogos[0])) throw new Error("5) no preguntó con el número de respuestas");
  if (!(await aMedias(p)) || !almacen.fila) throw new Error("5) cancelar descartó igualmente");
  p.aceptar = true;
  await p.getByRole("button", { name: "Descartar" }).click();
  await esperar(1500);
  console.log(`   ACEPTAR: ya no está a medias=${!(await aMedias(p))}, borrado del servidor=${almacen.fila === null}`);
  if (await aMedias(p) || almacen.fila !== null) throw new Error("5) aceptar no borró la tirada de los dos sitios");
  await p.ctx.close();

  // --- 5b) El borrado NO llega al servidor: no resucita el examen terminado ---
  almacen.fila = { ...guardadaBuena, guardadoEn: Date.now() };
  p = await abrir();
  p.aceptar = true;
  if (!(await aMedias(p))) throw new Error("5b) el montaje no ofreció la tirada");
  borradoFalla = true;
  await p.getByRole("button", { name: "Descartar" }).click();
  await esperar(1500);
  const sigueEnServidor = almacen.fila !== null;
  borradoFalla = false;
  await p.reload({ waitUntil: "domcontentloaded" }); await esperar(5000);
  await p.locator(".nav-app button", { hasText: /exámenes/i }).click(); await esperar(1500);
  const resucito = !!(await aMedias(p));
  console.log(`5b) borrado fallido: servidor aún la tenía=${sigueEnServidor}; tras reabrir se ofrece de nuevo=${resucito}; reintento borró del servidor=${almacen.fila === null}`);
  if (!sigueEnServidor) throw new Error("5b) el montaje no simuló el borrado fallido");
  if (resucito) throw new Error("5b) la tirada descartada volvió a ofrecerse por culpa de un borrado perdido");
  if (almacen.fila !== null) throw new Error("5b) no se reintentó el borrado al reabrir");
  await p.ctx.close();

  // --- 5c) Descartar mientras la lectura del servidor sigue en el aire ---
  almacen.fila = { ...guardadaBuena, guardadoEn: Date.now() };
  retrasoLectura = 9000;
  p = await abrir(TODAS, { local: { ...guardadaBuena, guardadoEn: Date.now() } });
  p.aceptar = true;
  if (!(await aMedias(p))) throw new Error("5c) el montaje no ofreció la tirada local");
  await p.getByRole("button", { name: "Descartar" }).click();
  await esperar(11000);   // la lectura lenta vuelve con la copia vieja
  retrasoLectura = 0;
  const volvio = !!(await aMedias(p));
  const claveLocal = await p.evaluate(() => localStorage.getItem("pir-tirada-prueba"));
  console.log(`5c) lectura tardía tras descartar: vuelve a ofrecerse=${volvio}, copia local resucitada=${!!claveLocal}`);
  if (volvio || claveLocal) throw new Error("5c) la respuesta tardía del servidor resucitó la tirada descartada");
  await p.ctx.close();

  // --- 5d) Otro aparato terminó el examen: la copia local vieja no lo resucita allí ---
  almacen.fila = null; const subidasAntes = almacen.subidas;
  p = await abrir(TODAS, { local: { ...guardadaBuena, guardadoEn: Date.now() }, subida: true });
  await esperar(1500);
  console.log(`5d) servidor sin tirada y esta copia YA se había subido: subidas nuevas=${almacen.subidas - subidasAntes}, servidor=${almacen.fila === null ? "vacío" : "RESUCITADA"}`);
  if (almacen.fila !== null) throw new Error("5d) subió una copia vieja y resucitó en el servidor un examen terminado en otro aparato");
  await p.ctx.close();
  // ...pero si NUNCA se había subido (sin red, tabla recién creada), sí se sube.
  p = await abrir(TODAS, { local: { ...guardadaBuena, guardadoEn: Date.now() } });
  await esperar(1500);
  console.log(`   y si nunca se había subido: servidor=${almacen.fila ? "recibida" : "vacío"}`);
  if (!almacen.fila) throw new Error("5d) una tirada que nunca llegó al servidor no se subió al abrir");
  await p.ctx.close();
  almacen.fila = guardadaBuena;

  // --- 5e) Una tirada buena de otro aparato con el reloj ATRASADO no se confunde con la descartada ---
  almacen.fila = { ...guardadaBuena, tiradaId: "nueva", guardadoEn: Date.now() - 10 * 60 * 1000 };
  p = await abrir(TODAS, { lapida: { id: "vieja", en: Date.now() } });
  await esperar(1500);
  const r5e = await aMedias(p);
  console.log(`5e) lápida de otra tirada y la del servidor con fecha ANTERIOR (reloj atrasado): se ofrece=${!!r5e}, el servidor la conserva=${almacen.fila !== null}`);
  if (!r5e || almacen.fila === null) throw new Error("5e) se borró una tirada buena por comparar relojes de aparatos distintos");
  await p.ctx.close();
  almacen.fila = guardadaBuena;

  // --- 6) Sin la tabla (migración sin ejecutar) la app va como antes: solo navegador ---
  tablaExiste = false;
  p = await abrir();
  await p.getByLabel("Cuántas preguntas").fill("6"); await p.getByLabel("Cuántas preguntas").blur();
  await p.getByRole("button", { name: "Empezar", exact: true }).click();
  await esperar(700);
  await p.keyboard.press("1"); await esperar(150); await p.keyboard.press("Enter"); await esperar(2500);
  await p.reload({ waitUntil: "domcontentloaded" }); await esperar(5000);
  await p.locator(".nav-app button", { hasText: /exámenes/i }).click(); await esperar(900);
  const r6 = await aMedias(p);
  console.log(`6) sin tabla en el servidor: se retoma desde el navegador=${JSON.stringify(r6)}, errores JS=${p.errores.length}`);
  if (!r6 || r6[0] !== 1) throw new Error("6) sin la tabla la app dejó de guardar en el navegador");
  if (p.errores.length) throw new Error("6) errores JS: " + p.errores.join(" | "));
  await p.ctx.close();

  console.log("\nOK: la tirada sobrevive a perder el navegador, a cuatro días, a una pregunta borrada y a que falte la tabla");
} catch (e) { fallo = e; } finally { await navegador.close(); servidor.kill(); }

if (fallo) { console.error("\nFALLA:", fallo.message); process.exit(1); }
