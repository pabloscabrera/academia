// Fija las claves de respuesta corregidas en la auditoría de fiabilidad.
//
// Lo que esta prueba PUEDE comprobar (no alcanza la base de datos):
//  - que cada corrección apuntada en claves-corregidas.json sea una corrección
//    de verdad: la pregunta existe en el fichero de carga, su clave original es
//    la apuntada y la esperada es otra;
//  - que `supabase-comprobar-claves-corregidas.sql` esté en sintonía con el
//    JSON (si se apunta una corrección nueva y no se regenera la consulta, falla);
//  - que nadie "arregle" un fichero de carga cambiando una clave sin apuntarlo.
//
// Lo que NO puede: saber qué hay hoy en la base. Eso lo hace la consulta SQL,
// que devuelve 0 filas si todo está como debe.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const { claves } = JSON.parse(readFileSync(join(RAIZ, "tests", "claves-corregidas.json"), "utf8"));

const FICHEROS = { "PIR 15": "supabase-pir15-preguntas.sql", "PIR 16": "supabase-pir16-preguntas.sql" };
const LETRAS = "ABCD";

function claveEnFichero(curso, n) {
  const lineas = readFileSync(join(RAIZ, FICHEROS[curso]), "utf8").split("\n");
  const prefijo = `('${curso}', 'Pregunta ${n}', `;
  const linea = lineas.find((l) => l.startsWith(prefijo));
  if (!linea) return null;
  const m = linea.match(/\]'::jsonb, (\d), /);
  return m ? LETRAS[Number(m[1])] : null;
}

test("hay correcciones apuntadas y no se repite ninguna", () => {
  assert.ok(claves.length >= 16);
  const vistas = new Set(claves.map((c) => `${c.curso}#${c.n}`));
  assert.equal(vistas.size, claves.length, "una pregunta está apuntada dos veces");
});

for (const c of claves) {
  test(`${c.curso} · ${c.n}: ${c.original} -> ${c.esperada} es una corrección real`, () => {
    assert.ok(FICHEROS[c.curso], `no hay fichero de carga para ${c.curso}`);
    assert.ok(LETRAS.includes(c.original) && LETRAS.includes(c.esperada));
    assert.notEqual(c.original, c.esperada, "original y esperada son iguales: no es una corrección");
    assert.equal(
      claveEnFichero(c.curso, c.n),
      c.original,
      "la clave del fichero de carga no es la 'original' apuntada: si se cambió el fichero, apúntalo aquí",
    );
  });
}

test("la consulta de comprobación contra la base está al día con el JSON", () => {
  const sql = readFileSync(join(RAIZ, "supabase-comprobar-claves-corregidas.sql"), "utf8");
  for (const c of claves) {
    const par = `('${c.curso}', 'Pregunta ${c.n}', ${LETRAS.indexOf(c.esperada)})`;
    assert.ok(sql.includes(par), `falta en la consulta SQL: ${par}`);
  }
  const filas = (sql.match(/\('PIR \d+', 'Pregunta \d+', \d\)/g) || []).length;
  assert.equal(filas, claves.length, "la consulta SQL tiene filas que no están en el JSON");
});
