import { test } from "node:test";
import assert from "node:assert/strict";
import {
  esExamen, esBancoComoExamen, cursosDelDesplegable, esTemaReal, temasDisponibles, filtrarPreguntas, indicePorId,
  etiquetaOrigen, accionDeTecla, TECLAS_OPCION,
  calificacionDeTecla, TECLAS_CALIFICACION, MS_PULSACION,
  reconstruirTirada, tiradaMasReciente, agruparAciertos, calcularSM2, ordenarPorPrioridad,
  parsearEtiquetas, lunesDeLaSemana, aplicarFiltroPedido,
  conTiempoLimite, conBandera, mensajeDeCarga, mensajeDeEspera, marcadorTirada, textoIntervalo, MAX_INTERVALO, dentroDelHorizonte,
  cursosDeRuleta, elegirPreguntaRuleta, reconstruirRuleta,
  hayQueDescargar, selloDeFilas, MAX_EDAD_CACHE_MS,
  preguntaUsable, bancoUsable,
  indiceEstilosMazo, estiloDeMazo, estiloTrasRenombrar,
  carpetaDeMazo, carpetasExistentes, agruparMazosEnCarpetas,
  interpretarSoltar, FUERA_DE_CARPETAS,
  mensajeDeEscritura, faltaColumnaCarpeta,
  ordenarMazos, tasaDeFalloPorMazo, filtrarMazos, normalizarBusqueda,
  mediaCalificacionPorTarjeta, bucketDeMedia, estadoCuadricula,
} from "../src/logica.js";

test("esExamen distingue una edición de examen de una asignatura suelta", () => {
  assert.equal(esExamen("PIR 22"), true);
  assert.equal(esExamen("  pir 15  "), true);
  assert.equal(esExamen("Psicopatología"), false);
  assert.equal(esExamen("Simulacro 01 (AMIR)"), false);
  assert.equal(esExamen("Pirámide de Maslow"), false, "la tilde no puede colar como separador");
  assert.equal(esExamen("PIR"), true);
  assert.equal(esExamen("PIR22"), true);
  assert.equal(esExamen(null), false);
});

test("el DSM-5-TR sale en el desplegable de exámenes pero no es una edición (fuera de relámpago)", () => {
  assert.equal(esExamen("DSM-5-TR"), false, "relámpago filtra con esExamen: el DSM no puede colarse");
  assert.equal(esBancoComoExamen("DSM-5-TR"), true);
  assert.equal(esBancoComoExamen(" DSM-5-TR "), true);
  assert.equal(esBancoComoExamen("Psicopatología"), false);
  assert.equal(esBancoComoExamen(null), false);
  const lista = cursosDelDesplegable([
    { curso: "PIR 18" }, { curso: "DSM-5-TR" }, { curso: "PIR 25" }, { curso: "Psicopatología" },
    { curso: "PIR 20" }, { curso: "DSM-5-TR" }, null,
  ]);
  assert.deepEqual(lista, ["Todos", "PIR 25", "PIR 20", "PIR 18", "DSM-5-TR"],
    "los PIR de nuevo a viejo, el DSM detrás y no entre ellos, y las asignaturas sueltas fuera");
  assert.deepEqual(cursosDelDesplegable([{ curso: "PIR 18" }]), ["Todos", "PIR 18"],
    "sin preguntas del DSM no aparece una opción vacía");
  assert.equal(esExamen("BELLOCH"), false, "el Belloch tampoco entra en relámpago");
  assert.deepEqual(
    cursosDelDesplegable([{ curso: "BELLOCH" }, { curso: "PIR 20" }, { curso: "DSM-5-TR" }]),
    ["Todos", "PIR 20", "DSM-5-TR", "BELLOCH"],
    "los libros van detrás de los PIR, en el orden de BANCOS_COMO_EXAMEN");
  assert.equal(esExamen("FONSECA"), false, "el Fonseca tampoco entra en relámpago");
  assert.deepEqual(
    cursosDelDesplegable([{ curso: "FONSECA" }, { curso: "BELLOCH" }, { curso: "PIR 20" }, { curso: "DSM-5-TR" }]),
    ["Todos", "PIR 20", "DSM-5-TR", "BELLOCH", "FONSECA"],
    "el Fonseca va detrás del Belloch");
  assert.equal(esExamen("CEDE"), false, "los simulacros de CEDE tampoco entran en relámpago");
  assert.deepEqual(
    cursosDelDesplegable([{ curso: "CEDE" }, { curso: "FONSECA" }, { curso: "PIR 25" }, { curso: "DSM-5-TR" }, { curso: "BELLOCH" }]),
    ["Todos", "PIR 25", "DSM-5-TR", "BELLOCH", "FONSECA", "CEDE"],
    "CEDE va el último, detrás del Fonseca");
});

test("la etiqueta de una pregunta dice de dónde sale, nunca de qué va", () => {
  // El caso que lo motivó: un caso clínico de disforia premenstrual del
  // DSM-5-TR llevaba encima "DSM-5-TR · Trastornos depresivos", que es media
  // respuesta; y una de Belloch sobre el TAS, "BELLOCH · Trastorno de
  // ansiedad social", que es la respuesta entera.
  assert.equal(
    etiquetaOrigen({ curso: "DSM-5-TR", tema: "Trastornos depresivos" }),
    "DSM-5-TR",
    "el tema no puede salir en la etiqueta"
  );
  assert.equal(
    etiquetaOrigen({ curso: "BELLOCH", tema: "Trastorno de ansiedad social" }),
    "BELLOCH"
  );
  // Y nada de lo que trae la pregunta se cuela por detrás.
  const etiqueta = etiquetaOrigen({
    curso: "PIR 22", tema: "Psicometría",
    pregunta: "¿Un enunciado?", explicacion: "Porque sí",
  });
  assert.ok(!/Psicometr/.test(etiqueta), `se coló el tema: "${etiqueta}"`);

  // Sin curso no se inventa nada ni revienta.
  assert.equal(etiquetaOrigen({ tema: "Ansiedad" }), "");
  assert.equal(etiquetaOrigen(null), "");
  assert.equal(etiquetaOrigen({ curso: "  PIR 18  " }), "PIR 18");
});

test("los temas de relleno de los PDF no cuentan como tema", () => {
  assert.equal(esTemaReal("Psicometría"), true);
  assert.equal(esTemaReal("Pregunta 4"), false);
  assert.equal(esTemaReal("pregunta12"), false);
  assert.equal(esTemaReal("   "), false);
  const temas = temasDisponibles([
    { tema: "Psicometría" }, { tema: "Ansiedad" }, { tema: "Pregunta 7" }, { tema: null },
  ]);
  assert.deepEqual(temas, ["Ansiedad", "Psicometría"], "ordenados en español y sin los de relleno");
});

const banco = [
  { id: "a", curso: "PIR 20", tema: "Ansiedad" },
  { id: "b", curso: "PIR 20", tema: "Ansiedad" },
  { id: "c", curso: "PIR 20", tema: "Psicometría" },
  { id: "d", curso: "PIR 18", tema: "Pregunta 4" },
  { id: "e", curso: "PIR 18", tema: "Ansiedad" },
];
const progreso = [
  { pregunta_id: "a", veces: 3, acertada: true },
  { pregunta_id: "b", veces: 2, acertada: false },
  { pregunta_id: "d", veces: 1, acertada: true },
];
const fallos = [{ pregunta_id: "a", veces: 1 }, { pregunta_id: "b", veces: 2 }];
const intentada = indicePorId(progreso, "pregunta_id", (p) => (p.veces || 0) > 0);
const fallada = indicePorId(fallos, "pregunta_id", (f) => (f.veces || 0) > 0);
const ids = (r) => r.map((q) => q.id);

test("el teclado: 1-4 eligen opción, Intro pasa de pregunta", () => {
  const sinContestar = { revelada: false, numOpciones: 4 };
  assert.deepEqual(accionDeTecla("1", sinContestar), { tipo: "elegir", indice: 0 }, "1 es la A");
  assert.deepEqual(accionDeTecla("4", sinContestar), { tipo: "elegir", indice: 3 }, "4 es la D");
  assert.equal(TECLAS_OPCION.length, 4);
});

test("en flashcards, 1-4 califican Otra vez / Difícil / Bien / Fácil", () => {
  const vista = { revelada: true, numBotones: 4 };
  assert.equal(calificacionDeTecla("1", vista), 0, "1 es Otra vez");
  assert.equal(calificacionDeTecla("2", vista), 1, "2 es Difícil");
  assert.equal(calificacionDeTecla("3", vista), 2, "3 es Bien");
  assert.equal(calificacionDeTecla("4", vista), 3, "4 es Fácil");
  assert.equal(TECLAS_CALIFICACION.length, 4);
});

test("un número NO califica con la tarjeta sin revelar", () => {
  // Mismo motivo que Intro en la autoevaluación: puntuar sin haber visto el
  // dorso no es recordar, y subiría a Supabase un repaso que no ha ocurrido.
  for (const t of TECLAS_CALIFICACION) {
    assert.equal(calificacionDeTecla(t, { revelada: false, numBotones: 4 }), null, t);
  }
});

test("una tecla que no califica, o un número de más, se deja pasar", () => {
  const vista = { revelada: true, numBotones: 4 };
  assert.equal(calificacionDeTecla("5", vista), null, "no hay quinto botón");
  assert.equal(calificacionDeTecla("0", vista), null);
  assert.equal(calificacionDeTecla("a", vista), null);
  assert.equal(calificacionDeTecla("Enter", vista), null, "Intro es de revelar, no de calificar");
  assert.equal(calificacionDeTecla("3", { revelada: true, numBotones: 2 }), null, "solo dos botones");
});

test("el índice 0 (Otra vez) NO se confunde con 'no hay tecla'", () => {
  // Devuelve 0, que es falsy: quien llame tiene que comprobar contra null o
  // "Otra vez" dejaría de funcionar en silencio. Mismo tropiezo que ya hubo
  // con la calidad 0 en `estadoCuadricula`.
  assert.strictEqual(calificacionDeTecla("1", { revelada: true, numBotones: 4 }), 0);
  assert.notStrictEqual(calificacionDeTecla("1", { revelada: true, numBotones: 4 }), null);
});

test("la pulsación dura lo justo para verse y no para estorbar", () => {
  assert.ok(MS_PULSACION >= 100 && MS_PULSACION <= 300, "entre 100 y 300 ms");
});

test("Intro NO pasa de pregunta mientras no hayas contestado", () => {
  // Es lo que se pidió, y lo que evita saltarse una sin responder.
  assert.equal(accionDeTecla("Enter", { revelada: false, numOpciones: 4 }), null);
  assert.deepEqual(accionDeTecla("Enter", { revelada: true, numOpciones: 4 }), { tipo: "siguiente" });
});

test("el espacio hace lo mismo que Intro: pasa solo con la pregunta contestada", () => {
  assert.equal(accionDeTecla(" ", { revelada: false, numOpciones: 4 }), null);
  assert.deepEqual(accionDeTecla(" ", { revelada: true, numOpciones: 4 }), { tipo: "siguiente" });
  assert.deepEqual(accionDeTecla("Spacebar", { revelada: true, numOpciones: 4 }), { tipo: "siguiente" });
});

test("1-4 son A-D, en ese orden", () => {
  ["1", "2", "3", "4"].forEach((t, i) => assert.deepEqual(accionDeTecla(t, { revelada: false, numOpciones: 4 }), { tipo: "elegir", indice: i }));
});

test("con la pregunta ya revelada, los números no cambian la respuesta", () => {
  assert.equal(accionDeTecla("1", { revelada: true, numOpciones: 4 }), null);
  assert.equal(accionDeTecla("3", { revelada: true, numOpciones: 4 }), null);
});

test("una tecla que no es nuestra, o que señala una opción que no existe, se ignora", () => {
  const abierta = { revelada: false, numOpciones: 4 };
  for (const t of ["a", "0", "5", "Escape", " ", "ArrowDown"]) {
    assert.equal(accionDeTecla(t, abierta), null, `"${t}" no debería hacer nada`);
  }
  // Un "4" en una pregunta de tres opciones no elige la última.
  assert.equal(accionDeTecla("4", { revelada: false, numOpciones: 3 }), null);
  assert.deepEqual(accionDeTecla("3", { revelada: false, numOpciones: 3 }), { tipo: "elegir", indice: 2 });
  assert.equal(accionDeTecla("1", { revelada: false, numOpciones: 0 }), null, "sin opciones no hay nada que elegir");
});

test("'Todas' devuelve el banco entero", () => {
  assert.deepEqual(ids(filtrarPreguntas(banco, { curso: "Todos", tema: "Todos", origen: "todas" }, intentada, fallada)), ["a", "b", "c", "d", "e"]);
});

test("'No realizadas' es solo lo que no has contestado nunca", () => {
  // a, b y d tienen veces > 0; c y e no se han visto.
  assert.deepEqual(ids(filtrarPreguntas(banco, { curso: "Todos", tema: "Todos", origen: "nohechas" }, intentada, fallada)), ["c", "e"]);
});

test("'No realizadas' NO arrastra lo fallado, que es lo que separa los dos chips", () => {
  // "b" está intentada y fallada: tiene que salir en "Falladas" y NO en
  // "No realizadas". Con el criterio viejo (`!acertada`) salía en los dos, y
  // esa duplicación es justo lo que se pidió quitar.
  const noHechas = ids(filtrarPreguntas(banco, { curso: "Todos", tema: "Todos", origen: "nohechas" }, intentada, fallada));
  const falladas = ids(filtrarPreguntas(banco, { curso: "Todos", tema: "Todos", origen: "fallos" }, intentada, fallada));
  assert.ok(falladas.includes("b"), "b se falló, va en Falladas");
  assert.ok(!noHechas.includes("b"), "b está contestada: no puede salir en No realizadas");
  assert.deepEqual(noHechas.filter((id) => falladas.includes(id)), [], "los dos chips no se pisan");
});

test("'Falladas' incluye las que acabaste acertando", () => {
  assert.deepEqual(ids(filtrarPreguntas(banco, { curso: "Todos", tema: "Todos", origen: "fallos" }, intentada, fallada)), ["a", "b"]);
});

test("examen, tema y origen se combinan entre sí", () => {
  assert.deepEqual(ids(filtrarPreguntas(banco, { curso: "PIR 20", tema: "Todos", origen: "nohechas" }, intentada, fallada)), ["c"]);
  assert.deepEqual(ids(filtrarPreguntas(banco, { curso: "PIR 18", tema: "Ansiedad", origen: "nohechas" }, intentada, fallada)), ["e"]);
  assert.deepEqual(ids(filtrarPreguntas(banco, { curso: "PIR 18", tema: "Psicometría", origen: "todas" }, intentada, fallada)), [],
    "una combinación imposible da 0, y la pantalla desactiva el botón");
});

test("los aciertos salen de los intentos menos los fallos", () => {
  const porId = (filas) => Object.fromEntries(filas.map((f) => [f.pregunta_id, f]));
  const grupos = agruparAciertos(banco, (q) => q.curso, porId(progreso), porId(fallos));
  const pir20 = grupos.find((g) => g.nombre === "PIR 20");
  assert.deepEqual(
    { total: pir20.total, hechas: pir20.hechas, intentos: pir20.intentos, aciertos: pir20.aciertos, pct: pir20.pct },
    { total: 3, hechas: 2, intentos: 5, aciertos: 2, pct: 40 }
  );
});

test("lo que no has empezado queda sin dato, no como un 0%", () => {
  const porId = (filas) => Object.fromEntries(filas.map((f) => [f.pregunta_id, f]));
  const grupos = agruparAciertos(
    [{ id: "z", curso: "PIR 21" }], (q) => q.curso, porId([]), porId([])
  );
  assert.equal(grupos[0].pct, null);
});

test("nunca salen aciertos negativos aunque haya más fallos que intentos", () => {
  const grupos = agruparAciertos(
    [{ id: "y", curso: "X" }], (q) => q.curso,
    { y: { veces: 1 } }, { y: { veces: 5 } }
  );
  assert.equal(grupos[0].aciertos, 0);
  assert.equal(grupos[0].pct, 0);
});

test("los cuatro botones dan cuatro días distintos, que es su razón de ser", () => {
  const hoy = new Date("2026-10-01T12:00:00Z");
  const asentada = { ease_factor: 2.5, repeticiones: 5, intervalo_dias: 30 };
  const dias = [0, 3, 4, 5].map((q) => calcularSM2(asentada, q, hoy).intervalo_dias);
  assert.equal(new Set(dias).size, 4, `los cuatro deben diferir, salieron ${dias.join(", ")}`);
  const [otraVez, dificil, bien, facil] = dias;
  assert.equal(otraVez, 1, "fallar la devuelve al primer peldaño");
  assert.ok(dificil < bien, "Difícil tiene que traerla antes que Bien");
  assert.ok(facil > bien, "Fácil tiene que ahorrarte repasos");
});

test("fallar reinicia las repeticiones, acertar las encadena", () => {
  const hoy = new Date("2026-10-01T12:00:00Z");
  const primera = calcularSM2(null, 4, hoy);
  assert.deepEqual({ r: primera.repeticiones, i: primera.intervalo_dias }, { r: 1, i: 3 });
  const segunda = calcularSM2(primera, 4, hoy);
  assert.deepEqual({ r: segunda.repeticiones, i: segunda.intervalo_dias }, { r: 2, i: 9 });
  const tercera = calcularSM2(segunda, 4, hoy);
  assert.equal(tercera.intervalo_dias, 27);
  const fallada = calcularSM2(tercera, 0, hoy);
  assert.deepEqual({ r: fallada.repeticiones, i: fallada.intervalo_dias }, { r: 0, i: 1 });
});

test("cada botón multiplica el intervalo por 1, 2, 3 o 4", () => {
  const hoy = new Date("2026-10-01T12:00:00Z");
  // Una nueva arranca en el primer peldaño, así que se leen los factores
  // tal cual: 1, 2, 3, 4 días.
  assert.deepEqual([0, 3, 4, 5].map((q) => calcularSM2(null, q, hoy).intervalo_dias), [1, 2, 3, 4]);

  const nueve = { ease_factor: 2.5, repeticiones: 2, intervalo_dias: 9 };
  assert.deepEqual([0, 3, 4, 5].map((q) => calcularSM2(nueve, q, hoy).intervalo_dias), [1, 18, 27, 36]);

  // Dos tarjetas con facilidades opuestas: el mismo botón da el mismo día.
  // Eso es lo que se ganó al quitar el factor de facilidad del cálculo.
  const facil = { ease_factor: 2.8, repeticiones: 3, intervalo_dias: 9 };
  const dura = { ease_factor: 1.3, repeticiones: 3, intervalo_dias: 9 };
  assert.equal(calcularSM2(facil, 4, hoy).intervalo_dias, calcularSM2(dura, 4, hoy).intervalo_dias);
});

test("fallar la devuelve al primer peldaño, aunque llevara meses aguantando", () => {
  const hoy = new Date("2026-10-01T12:00:00Z");
  const asentada = { ease_factor: 2.5, repeticiones: 8, intervalo_dias: 45 };
  const fallada = calcularSM2(asentada, 0, hoy);
  assert.equal(fallada.intervalo_dias, 1, "x1 es volver a empezar, no repetir el mismo aplazamiento");
  assert.equal(fallada.repeticiones, 0);
});

test("la facilidad se sigue guardando aunque ya no decida el intervalo", () => {
  const hoy = new Date("2026-10-01T12:00:00Z");
  // De ella salen las "atascadas" de la pantalla de estadísticas.
  const p = { ease_factor: 2.5, repeticiones: 3, intervalo_dias: 9 };
  assert.ok(calcularSM2(p, 3, hoy).ease_factor < 2.5, "Difícil la baja");
  assert.ok(calcularSM2(p, 5, hoy).ease_factor > 2.5, "Fácil la sube");
  assert.equal(calcularSM2(p, 4, hoy).ease_factor, 2.5, "Bien la deja donde está");
});

test("de un mal día se puede volver: la facilidad se recupera", () => {
  const hoy = new Date("2026-10-01T12:00:00Z");
  let p = null;
  for (let i = 0; i < 5; i++) p = calcularSM2(p, 0, hoy);
  const hundida = p.ease_factor;
  assert.ok(hundida > 1.3, "cinco fallos no pueden dejarla clavada en el suelo para siempre");
  for (let i = 0; i < 4; i++) p = calcularSM2(p, 5, hoy);
  assert.ok(p.ease_factor > hundida, "acertarla varias veces la devuelve arriba");
});

test("SM-2: el factor de facilidad nunca baja de 1.3", () => {
  let p = null;
  for (let i = 0; i < 20; i++) p = calcularSM2(p, 0);
  assert.ok(p.ease_factor >= 1.3, `bajó a ${p.ease_factor}`);
});

test("el repaso ordena: reiniciadas, luego vencidas, y al final las nuevas", () => {
  const tarjetas = [
    { id: "nueva" },
    { id: "vencida-hace-poco" },
    { id: "reiniciada" },
    { id: "vencida-hace-mucho" },
  ];
  const progresoPorId = {
    "vencida-hace-poco": { repeticiones: 3, proxima_revision: "2026-01-09" },
    "reiniciada": { repeticiones: 0, ultima_revision: "2026-01-01" },
    "vencida-hace-mucho": { repeticiones: 2, proxima_revision: "2025-12-01" },
  };
  assert.deepEqual(
    ordenarPorPrioridad(tarjetas, progresoPorId, () => 0).map((t) => t.id),
    ["reiniciada", "vencida-hace-mucho", "vencida-hace-poco", "nueva"]
  );
});

test("el progreso de una tarjeta se busca por su grupo si lo tiene", () => {
  const tarjetas = [{ id: "t1", grupo_id: "g1" }, { id: "t2" }];
  const orden = ordenarPorPrioridad(tarjetas, { g1: { repeticiones: 0, ultima_revision: "2026-01-01" } }, () => 0);
  assert.equal(orden[0].id, "t1", "la que tiene progreso bajo su grupo va primero");
});

test("las etiquetas se recortan, no se duplican y las vacías se caen", () => {
  assert.deepEqual(parsearEtiquetas("porcentajes, DSM-5"), ["porcentajes", "DSM-5"]);
  assert.deepEqual(parsearEtiquetas("  a ,, b , a "), ["a", "b"]);
  assert.deepEqual(parsearEtiquetas(""), []);
  assert.deepEqual(parsearEtiquetas(null), []);
});

test("la semana de la liga empieza en lunes, y el domingo aún es de la anterior", () => {
  assert.equal(lunesDeLaSemana("2026-01-14"), "2026-01-12", "miércoles");
  assert.equal(lunesDeLaSemana("2026-01-12"), "2026-01-12", "el propio lunes");
  assert.equal(lunesDeLaSemana("2026-01-18"), "2026-01-12", "domingo: cierra la semana, no abre la siguiente");
});

// ---- Retomar una autoevaluación ----

const preguntas = ["a", "b", "c", "d"].map((id) => ({ id, pregunta: `¿${id}?`, correcta: 1 }));
const guardada = {
  guardadoEn: Date.now(),
  poolIds: ["a", "b", "c", "d"],
  poolOriginalIds: null,
  idx: 2,
  answers: [{ qId: "a", selected: 1, correct: true }, { qId: "b", selected: 0, correct: false }],
  resultados: [],
};

test("se retoma en la pregunta correcta y con las respuestas ya dadas", () => {
  const r = reconstruirTirada(guardada, preguntas);
  assert.equal(r.idx, 2);
  assert.equal(r.pool.length, 4);
  assert.deepEqual(r.answers.map((a) => a.qId), ["a", "b"]);
  assert.equal(r.answers[0].pregunta.pregunta, "¿a?", "se rehidratan contra el banco actual");
  assert.equal(r.poolOriginal.length, 4, "sin poolOriginalIds se cae de vuelta en poolIds");
});

test("si una pregunta del pool ya no existe, se conserva el resto y se dice cuántas faltan", () => {
  // Antes se descartaba la tirada entera por UNA pregunta: 150 contestadas a la basura.
  const sinA = reconstruirTirada(guardada, preguntas.filter((q) => q.id !== "a"));
  assert.ok(sinA, "la tirada sobrevive");
  assert.equal(sinA.descartadas, 1);
  assert.deepEqual(sinA.pool.map((q) => q.id), ["b", "c", "d"]);
  assert.equal(sinA.idx, 1, "iba por la c, que ahora ocupa el segundo sitio");
  assert.equal(sinA.pool[sinA.idx].id, "c", "sigue en LA MISMA pregunta, no en otra");
  assert.deepEqual(sinA.answers.map((a) => a.qId), ["b"], "solo se pierde la respuesta de la que ya no existe");
});

test("si desaparece una de las que vienen DESPUÉS, el índice no se mueve", () => {
  const r = reconstruirTirada(guardada, preguntas.filter((q) => q.id !== "d"));
  assert.equal(r.idx, 2);
  assert.equal(r.pool[r.idx].id, "c");
  assert.equal(r.descartadas, 1);
});

test("si desaparece justo la pregunta en curso, pasa a la siguiente y no arrastra lo elegido", () => {
  const r = reconstruirTirada({ ...guardada, selected: 1, revealed: true }, preguntas.filter((q) => q.id !== "c"));
  assert.equal(r.pool[r.idx].id, "d");
  assert.equal(r.selected, null, "lo marcado era de otra pregunta");
  assert.equal(r.revealed, false);
});

test("si desaparece la última y ibas en ella, no se sale del pool ni se contesta dos veces la anterior", () => {
  const g = { ...guardada, idx: 3, answers: [{ qId: "a", selected: 1, correct: true }, { qId: "b", selected: 1, correct: true }, { qId: "c", selected: 1, correct: true }] };
  const r = reconstruirTirada(g, preguntas.filter((q) => q.id !== "d"));
  assert.ok(r.idx >= 0 && r.idx < r.pool.length);
  const enCurso = r.pool[r.idx].id;
  assert.equal(enCurso, "c", "queda en la última que sobrevive");
  assert.ok(!r.answers.some((a) => a.qId === enCurso), "su respuesta vieja se quita: si no, saldría dos veces en answers al volver a contestarla");
  assert.equal(new Set(r.answers.map((a) => a.qId)).size, r.answers.length, "ninguna respuesta repetida");
});

test("solo si desaparece TODO el pool no hay nada que retomar", () => {
  assert.equal(reconstruirTirada(guardada, [{ id: "z", pregunta: "otra" }]), null);
});

test("sin faltas, no hay nada descartado", () => {
  assert.equal(reconstruirTirada(guardada, preguntas).descartadas, 0);
});

test("una tirada aguanta cuatro días y una semana; solo caduca pasados tres meses", () => {
  const dia = 24 * 60 * 60 * 1000;
  assert.ok(reconstruirTirada({ ...guardada, guardadoEn: Date.now() - 4 * dia }, preguntas), "4 días: el caso que se pidió");
  assert.ok(reconstruirTirada({ ...guardada, guardadoEn: Date.now() - 8 * dia }, preguntas), "8 días ya no caduca");
  assert.equal(reconstruirTirada({ ...guardada, guardadoEn: Date.now() - 100 * dia }, preguntas), null, "pero no es para siempre");
});

test("la nota de la primera vuelta se recalcula cuando desaparece una pregunta (nunca pasa del 100 %)", () => {
  // Segunda vuelta en marcha: la primera ya cerró con 3 de 4. Se borra una de
  // las acertadas; sin recalcular, 3 aciertos contra un total de 3 = bien,
  // pero borrando una FALLADA daría 3 contra 3 también cuando eran 3 de 3.
  const g = {
    guardadoEn: Date.now(), poolIds: ["d"], poolOriginalIds: ["a", "b", "c", "d"], idx: 0, ronda: 2,
    primerIntento: { correctCount: 3, total: 4 }, answers: [],
    resultados: [
      { qId: "a", selected: 1, correct: true }, { qId: "b", selected: 1, correct: true },
      { qId: "c", selected: 1, correct: true }, { qId: "d", selected: 0, correct: false },
    ],
  };
  const sinA = reconstruirTirada(g, preguntas.filter((q) => q.id !== "a"));
  assert.equal(sinA.primerIntento.total, 3);
  assert.equal(sinA.primerIntento.correctCount, 2, "se quita un acierto, no se queda en 3");
  const sinD = reconstruirTirada({ ...g, poolIds: ["a", "b", "c", "d"] }, preguntas.filter((q) => q.id !== "d"));
  assert.equal(sinD.primerIntento.total, 3);
  assert.equal(sinD.primerIntento.correctCount, 3, "quitar la fallada deja 3 de 3");
  assert.ok(sinD.primerIntento.correctCount <= sinD.primerIntento.total);
});

test("sin preguntas borradas la nota de la primera vuelta no se toca", () => {
  const g = { ...guardada, primerIntento: { correctCount: 2, total: 4 } };
  assert.deepEqual(reconstruirTirada(g, preguntas).primerIntento, { correctCount: 2, total: 4 });
});

test("de las dos copias (navegador y servidor) manda la guardada más tarde", () => {
  const vieja = { guardadoEn: 100, idx: 1 }, nueva = { guardadoEn: 200, idx: 5 };
  assert.equal(tiradaMasReciente(vieja, nueva), nueva);
  assert.equal(tiradaMasReciente(nueva, vieja), nueva);
  assert.equal(tiradaMasReciente(null, vieja), vieja);
  assert.equal(tiradaMasReciente(vieja, null), vieja);
  assert.equal(tiradaMasReciente(null, null), null);
  assert.equal(tiradaMasReciente(vieja, { ...vieja }), vieja, "empate: no se cambia de copia sin motivo");
});

test("con el banco aún cargando no se decide nada", () => {
  assert.equal(reconstruirTirada(guardada, []), null);
});

test("un índice fuera de rango descarta la tirada en vez de reventar", () => {
  assert.equal(reconstruirTirada({ ...guardada, idx: 9 }, preguntas), null);
  assert.equal(reconstruirTirada({ ...guardada, idx: -1 }, preguntas), null);
});

// ---- "Practicar" desde "Dónde fallas" ----

test("practicar un tema lo deja elegido en la autoevaluación", () => {
  const listas = { cursos: ["Todos", "PIR 22", "PIR 20"], temas: ["Todos", "Ansiedad", "Psicometría"] };
  assert.deepEqual(
    aplicarFiltroPedido({ tema: "Psicometría" }, listas),
    { curso: "Todos", tema: "Psicometría", origen: "todas" }
  );
  assert.deepEqual(
    aplicarFiltroPedido({ curso: "PIR 22" }, listas),
    { curso: "PIR 22", tema: "Todos", origen: "todas" }
  );
});

test("un examen o tema que no está en su desplegable cae a 'Todos'", () => {
  const listas = { cursos: ["Todos", "PIR 22"], temas: ["Todos", "Ansiedad"] };
  // "Psicopatología" es una etiqueta de curso que el desplegable de exámenes
  // no lista, y el tema puede venir de una pregunta inventada.
  assert.deepEqual(
    aplicarFiltroPedido({ curso: "Psicopatología" }, listas),
    { curso: "Todos", tema: "Todos", origen: "todas" }
  );
  assert.deepEqual(
    aplicarFiltroPedido({ tema: "Tema raro" }, listas).tema, "Todos"
  );
  assert.deepEqual(aplicarFiltroPedido(null, listas), { curso: "Todos", tema: "Todos", origen: "todas" });
});

// ---- Que no se quede colgada ----

test("una petición que no vuelve se corta y da un mensaje", async () => {
  const colgada = new Promise(() => {}); // nunca resuelve, como un servidor inalcanzable
  await assert.rejects(
    conTiempoLimite(colgada, 30, "El servidor está tardando demasiado."),
    /tardando demasiado/
  );
});

test("si responde a tiempo, el límite no estorba", async () => {
  const rapida = new Promise((r) => setTimeout(() => r("datos"), 5));
  assert.equal(await conTiempoLimite(rapida, 200, "tarde"), "datos");
});

test("el error que ve el usuario está en castellano y dice qué hacer", () => {
  assert.match(mensajeDeCarga(new Error("Failed to fetch")), /conexión a internet/);
  assert.match(mensajeDeCarga(new Error("El servidor está tardando demasiado.")), /conexión a internet/);
  assert.match(mensajeDeCarga({ message: "Invalid API key" }), /rechazado la conexión/);
  assert.equal(mensajeDeCarga(null), "No se pudo cargar la aplicación.");
});

test("el intervalo se escribe en la unidad que se entiende", () => {
  assert.equal(textoIntervalo(0), "hoy");
  assert.equal(textoIntervalo(1), "1 día");
  assert.equal(textoIntervalo(36), "36 días");
  assert.equal(textoIntervalo(60), "60 días", "el techo se dice en días, que es como se compara");
  assert.equal(textoIntervalo(61), "2 meses");
  assert.equal(textoIntervalo(365), "1 año");
  assert.equal(textoIntervalo(550), "1,5 años");
});

test("la previsión de cada botón es la que se aplica al pulsarlo", () => {
  const hoy = new Date("2026-10-01T12:00:00Z");
  const asentada = { ease_factor: 2.5, repeticiones: 5, intervalo_dias: 30 };
  // Lo que el botón enseña sale de la MISMA función que luego guarda, así
  // que no pueden discrepar.
  for (const q of [0, 3, 4, 5]) {
    const previsto = calcularSM2(asentada, q, hoy).intervalo_dias;
    const aplicado = calcularSM2(asentada, q, hoy).intervalo_dias;
    assert.equal(previsto, aplicado);
  }
  assert.deepEqual(
    [0, 3, 4, 5].map((q) => textoIntervalo(calcularSM2(asentada, q, hoy).intervalo_dias)),
    ["1 día", "30 días", "45 días", "60 días"]
  );
});

// ---------- El horizonte de estudio ----------

test("ninguna tarjeta se aplaza más allá del techo", () => {
  const hoy = new Date("2026-10-01T12:00:00Z");
  let p = null;
  // Acertándola siempre "Fácil", que es lo que más la estira.
  for (let i = 0; i < 30; i++) p = calcularSM2(p, 5, hoy);
  assert.ok(
    p.intervalo_dias <= MAX_INTERVALO,
    `se fue a ${p.intervalo_dias} días: una tarjeta que vuelve después del examen es una tarjeta perdida`
  );
});

test("con el techo apretando, los botones SIGUEN dando días distintos", () => {
  const hoy = new Date("2026-10-01T12:00:00Z");
  const asentada = { ease_factor: 2.5, repeticiones: 5, intervalo_dias: 30 };
  // Es la trampa de recortar por las bravas: con Math.min, "Difícil", "Bien"
  // y "Fácil" se quedarían los tres en el techo y volverían a ser el mismo
  // botón. Encogiendo la escalera entera se mantienen separados hasta con
  // cinco días por delante.
  for (const techo of [60, 30, 15, 5]) {
    const dias = [0, 3, 4, 5].map((q) => calcularSM2(asentada, q, hoy, techo).intervalo_dias);
    assert.equal(new Set(dias).size, 4, `con techo ${techo} salieron ${dias.join(", ")}`);
    assert.ok(dias[1] < dias[2] && dias[2] < dias[3], `con techo ${techo} se desordenaron: ${dias.join(", ")}`);
    assert.ok(Math.max(...dias) <= techo, `con techo ${techo} se pasó: ${dias.join(", ")}`);
  }
});

test("lo ya aplazado a meses vista se adelanta al techo, y lo demás no se toca", () => {
  const progreso = [
    { flashcard_id: "lejos", proxima_revision: "2027-01-15", intervalo_dias: 103 },
    { flashcard_id: "cerca", proxima_revision: "2026-10-20", intervalo_dias: 19 },
    { flashcard_id: "nueva", proxima_revision: null },
  ];
  const [lejos, cerca, nueva] = dentroDelHorizonte(progreso, "2026-10-01", 60);
  assert.equal(lejos.proxima_revision, "2026-11-30", "si no, esa tarjeta no vuelve antes del examen");
  assert.equal(lejos.intervalo_dias, 103, "solo se adelanta la fecha; el historial de la tarjeta no se falsea");
  assert.equal(cerca.proxima_revision, "2026-10-20", "lo que ya cabe en el plazo se queda como está");
  assert.equal(nueva.proxima_revision, null);
});

test("la escalera se estabiliza dentro del techo en vez de dispararse", () => {
  const hoy = new Date("2026-10-01T12:00:00Z");
  // x3 cada vez llega a 81 días en cuatro aciertos; el techo lo para.
  let p = null;
  const dias = [];
  for (let i = 0; i < 6; i++) {
    p = calcularSM2(p, 4, hoy);
    dias.push(p.intervalo_dias);
  }
  assert.deepEqual(dias, [3, 9, 27, 45, 45, 45]);
});

// ---------- Ruleta diaria ----------

test("la ruleta elige la pregunta al pulsar, no al acabar la animación", () => {
  const questions = [
    { id: "a1", curso: "PIR 22", inventada: false },
    { id: "a2", curso: "PIR 22", inventada: false },
    { id: "b1", curso: "PIR 23", inventada: false },
    { id: "x1", curso: "PIR 24", inventada: true },
  ];
  const cursos = cursosDeRuleta(questions);
  assert.deepEqual(cursos, ["PIR 22", "PIR 23"], "las inventadas no entran en la ruleta");

  // azar fijo: primera llamada elige curso, segunda elige pregunta.
  const valores = [0.9, 0];
  const r = elegirPreguntaRuleta(questions, cursos, () => valores.shift());
  assert.equal(r.curso, "PIR 23");
  assert.equal(r.pregunta.id, "b1");
  assert.equal(r.indice, 1, "el índice es el que la rueda tiene que dejar arriba");
});

test("la ruleta nunca devuelve una pregunta a medias", () => {
  // azar = 1 exacto desbordaría el índice y daría undefined, que al pintarlo
  // revienta la tarjeta entera (p.opciones.map de undefined).
  const questions = [{ id: "a1", curso: "PIR 22", inventada: false }];
  const cursos = cursosDeRuleta(questions);
  const r = elegirPreguntaRuleta(questions, cursos, () => 1);
  assert.ok(r && r.pregunta && r.pregunta.id === "a1");
  assert.equal(elegirPreguntaRuleta(questions, [], Math.random), null, "sin cursos, no hay sorteo");
});

test("el giro del día se recupera al volver, y caduca al cambiar de día", () => {
  const questions = [{ id: "a1", curso: "PIR 22", inventada: false }];
  const cursos = cursosDeRuleta(questions);
  const guardada = { fecha: "2026-10-01", curso: "PIR 22", preguntaId: "a1" };

  const hoy = reconstruirRuleta(guardada, questions, cursos, "2026-10-01");
  assert.equal(hoy.pregunta.id, "a1", "cerrar el desplegable no puede costarte el giro del día");
  assert.equal(reconstruirRuleta(guardada, questions, cursos, "2026-10-02"), null, "mañana toca otra");
  assert.equal(
    reconstruirRuleta(guardada, [], cursos, "2026-10-01"),
    null,
    "si esa pregunta ya no está en el banco, no se inventa nada"
  );
});

// --- Cuándo volver a descargar el banco ------------------------------------

test("selloDeFilas devuelve la marca más reciente, tal cual la dio el servidor", () => {
  const filas = [
    { id: "a", actualizado_en: "2026-10-01T10:00:00+00:00" },
    { id: "b", actualizado_en: "2026-10-05T08:30:00.123456+00:00" },
    { id: "c", actualizado_en: "2026-09-30T23:59:59+00:00" },
  ];
  // La cadena se devuelve sin reformatear: se compara por igualdad con la que
  // manda el servidor, así que normalizarla la rompería.
  assert.equal(selloDeFilas(filas), "2026-10-05T08:30:00.123456+00:00");
});

test("selloDeFilas aguanta filas sin columna, basura y listas vacías", () => {
  assert.equal(selloDeFilas([{ id: "a" }, { id: "b", actualizado_en: null }]), null);
  assert.equal(selloDeFilas([{ actualizado_en: "no es una fecha" }]), null);
  assert.equal(selloDeFilas([]), null);
  assert.equal(selloDeFilas(null), null);
  // Con la migración sin ejecutar ninguna fila trae la columna: debe dar null
  // para que manden el recuento y la caducidad, no romper.
  assert.equal(selloDeFilas([{ id: "a" }, { id: "b" }]), null);
});

test("sin copia guardada siempre se descarga", () => {
  assert.equal(hayQueDescargar(null, { count: 10, sello: "x" }), true);
  assert.equal(hayQueDescargar({ preguntas: [] }, { count: 0, sello: "x" }), true);
});

test("un recuento distinto manda por encima del sello", () => {
  const cache = { preguntas: [1, 2, 3], guardadoEn: Date.now(), sello: "s1" };
  // Se añadió una pregunta: el sello coincide (el alta no toca las viejas y
  // la nueva podría traer una marca anterior si se insertó con fecha), pero el
  // recuento no, y eso basta.
  assert.equal(hayQueDescargar(cache, { count: 4, sello: "s1" }), true);
});

test("con sello igual no se descarga, aunque la copia tenga semanas", () => {
  const cache = { preguntas: [1, 2], guardadoEn: 0, sello: "s1" };
  assert.equal(
    hayQueDescargar(cache, { count: 2, sello: "s1", ahora: 40 * 24 * 3600 * 1000 }),
    false,
    "el sello es exacto: caducar por tiempo solo gastaría datos"
  );
});

test("un sello distinto descarga: es la corrección de texto que el recuento no ve", () => {
  const cache = { preguntas: [1, 2], guardadoEn: Date.now(), sello: "s1" };
  assert.equal(hayQueDescargar(cache, { count: 2, sello: "s2" }), true);
});

test("sin sello se cae al criterio viejo de recuento y un día", () => {
  const recien = { preguntas: [1, 2], guardadoEn: 1000, sello: null };
  assert.equal(hayQueDescargar(recien, { count: 2, sello: null, ahora: 2000 }), false);
  assert.equal(
    hayQueDescargar(recien, { count: 2, sello: null, ahora: 1000 + MAX_EDAD_CACHE_MS }),
    true
  );
  // Una copia de antes de la migración no tiene sello guardado, pero el
  // servidor ya responde con uno: hay que descargar para quedar comparables.
  const vieja = { preguntas: [1, 2], guardadoEn: Date.now() };
  assert.equal(hayQueDescargar(vieja, { count: 2, sello: "s1" }), true);
});

test("sin recuento (consulta caída) el sello sigue decidiendo", () => {
  const cache = { preguntas: [1, 2], guardadoEn: Date.now(), sello: "s1" };
  assert.equal(hayQueDescargar(cache, { count: null, sello: "s1" }), false);
  assert.equal(hayQueDescargar(cache, { count: null, sello: "s2" }), true);
});

// --- Copia local utilizable ------------------------------------------------

const PREG = (id) => ({ id, pregunta: "¿Algo?", opciones: ["a", "b", "c", "d"], curso: "PIR 21" });

test("una pregunta bien formada se acepta", () => {
  assert.equal(preguntaUsable(PREG("p1")), true);
});

test("se rechaza lo que reventaría al dibujar la tarjeta", () => {
  assert.equal(preguntaUsable(null), false);
  assert.equal(preguntaUsable({ ...PREG("p1"), id: undefined }), false, "sin id no hay clave de React");
  assert.equal(preguntaUsable({ ...PREG("p1"), id: 7 }), false, "un id que no es texto tampoco vale");
  assert.equal(preguntaUsable({ ...PREG("p1"), pregunta: "   " }), false);
  assert.equal(preguntaUsable({ ...PREG("p1"), opciones: "a,b,c,d" }), false, "opciones como texto revienta el .map");
  assert.equal(preguntaUsable({ ...PREG("p1"), opciones: ["a"] }), false);
  assert.equal(preguntaUsable({ ...PREG("p1"), opciones: ["a", null, "c", "d"] }), false);
});

test("un banco correcto se acepta entero", () => {
  assert.equal(bancoUsable([PREG("p1"), PREG("p2"), PREG("p3")]), true);
});

test("un id repetido invalida el banco entero", () => {
  // Es la huella de una paginación inestable: la misma fila en dos páginas.
  // React dibujaría dos tarjetas con la misma clave.
  assert.equal(bancoUsable([PREG("p1"), PREG("p2"), PREG("p1")]), false);
});

test("una sola fila rota tira la copia entera, no solo esa fila", () => {
  // Todo o nada a propósito: colar la lista a medias es peor que descargarla
  // otra vez, igual que con la tirada a medias.
  assert.equal(bancoUsable([PREG("p1"), { ...PREG("p2"), opciones: null }, PREG("p3")]), false);
});

test("una copia vacía o inexistente no vale", () => {
  assert.equal(bancoUsable([]), false);
  assert.equal(bancoUsable(null), false);
  assert.equal(bancoUsable("no es una lista"), false);
});

// --- Color e icono por mazo ------------------------------------------------

const ICONOS = ["Layers", "Brain", "Heart"];
const COLORES = ["acento", "correcto", "oro"];

test("un mazo sin estilo guardado no inventa ninguno", () => {
  const e = indiceEstilosMazo([]);
  assert.deepEqual(estiloDeMazo(e, "General", ICONOS, COLORES), { icono: null, color: null });
});

test("se devuelve lo guardado cuando es válido", () => {
  const e = indiceEstilosMazo([{ mazo: "Farmacología", icono: "Brain", color: "oro" }]);
  assert.deepEqual(estiloDeMazo(e, "Farmacología", ICONOS, COLORES), { icono: "Brain", color: "oro" });
});

test("un icono o color que ya no existe en el catálogo se ignora, no rompe", () => {
  // Si mañana se quita un icono de la lista, los mazos que lo tuvieran vuelven
  // a su aspecto por defecto en vez de quedarse sin dibujar.
  const e = indiceEstilosMazo([{ mazo: "Viejo", icono: "IconoRetirado", color: "fucsia" }]);
  assert.deepEqual(estiloDeMazo(e, "Viejo", ICONOS, COLORES), { icono: null, color: null });
});

test("se puede guardar solo el color, o solo el icono", () => {
  const e = indiceEstilosMazo([{ mazo: "A", color: "acento" }, { mazo: "B", icono: "Heart" }]);
  assert.deepEqual(estiloDeMazo(e, "A", ICONOS, COLORES), { icono: null, color: "acento" });
  assert.deepEqual(estiloDeMazo(e, "B", ICONOS, COLORES), { icono: "Heart", color: null });
});

test("filas basura no entran en el índice", () => {
  const e = indiceEstilosMazo([null, { icono: "Brain" }, { mazo: 7 }, { mazo: "Bien", color: "oro" }]);
  assert.equal(e.size, 1);
  assert.equal(e.get("Bien").color, "oro");
});

test("al renombrar, el estilo sigue al mazo", () => {
  const e = indiceEstilosMazo([{ mazo: "Viejo", icono: "Brain", color: "oro" }]);
  assert.deepEqual(estiloTrasRenombrar(e, "Viejo", "Nuevo"),
    { mover: true, estilo: { icono: "Brain", color: "oro", carpeta: null } });
});

test("al fundir dos mazos manda el estilo del destino", () => {
  // "Enviar a otro mazo" es renombrar para coincidir con uno que ya existe:
  // el destino conserva el suyo, no se lo pisa el que llega.
  const e = indiceEstilosMazo([
    { mazo: "Origen", icono: "Brain", color: "oro" },
    { mazo: "Destino", icono: "Heart", color: "acento" },
  ]);
  assert.deepEqual(estiloTrasRenombrar(e, "Origen", "Destino"), { mover: false, estilo: null });
});

test("renombrar un mazo sin estilo no mueve nada", () => {
  const e = indiceEstilosMazo([]);
  assert.deepEqual(estiloTrasRenombrar(e, "A", "B"), { mover: false, estilo: null });
});

// --- Cuadrícula: la media de TODAS las respuestas, no la última ------------

const rep = (id, calidad, creado_en) => ({ flashcard_id: id, calidad, creado_en });

test("el caso que motivó esto: fallar y recuperarla en la misma sesión NO deja verde", () => {
  // "Otra vez" y, tres tarjetas después, "Bien" — con la respuesta todavía en
  // la cabeza. Antes quedaba verde, idéntica a una acertada a la primera.
  const m = mediaCalificacionPorTarjeta([
    rep("a", 0, "2026-10-01T10:00:00Z"),
    rep("a", 4, "2026-10-01T10:03:00Z"),
  ]);
  assert.equal(m.get("a"), 2);
  assert.equal(bucketDeMedia(m.get("a")), 0, "tiene que salir ROJO al acabar la sesión");
});

test("y en sesiones siguientes sube un escalón cada vez, no de golpe", () => {
  const repasos = [rep("a", 0, "2026-10-01T10:00:00Z"), rep("a", 4, "2026-10-01T10:03:00Z")];
  const paso = (dia) => {
    repasos.push(rep("a", 4, `2026-10-0${dia}T10:00:00Z`));
    return bucketDeMedia(mediaCalificacionPorTarjeta(repasos).get("a"));
  };
  assert.equal(paso(2), 3, "segunda sesión: Difícil");
  assert.equal(paso(3), 4, "tercera: Bien");
  assert.equal(paso(4), 4, "y se queda en Bien: el verde se gana con 'Fácil'");
});

test("acertada a la primera con Fácil sale verde, que es el contraste", () => {
  const m = mediaCalificacionPorTarjeta([rep("a", 5, "2026-10-01T10:00:00Z")]);
  assert.equal(bucketDeMedia(m.get("a")), 5);
});

test("el orden manda, y las filas no vienen ordenadas por fuerza", () => {
  const desordenado = mediaCalificacionPorTarjeta([
    rep("a", 4, "2026-10-05T10:00:00Z"),
    rep("a", 0, "2026-10-01T10:00:00Z"),
  ]);
  const ordenado = mediaCalificacionPorTarjeta([
    rep("a", 0, "2026-10-01T10:00:00Z"),
    rep("a", 4, "2026-10-05T10:00:00Z"),
  ]);
  assert.equal(desordenado.get("a"), ordenado.get("a"));
  assert.equal(ordenado.get("a"), 2);
});

test("una racha de fallos hunde la media aunque la última sea buena", () => {
  const m = mediaCalificacionPorTarjeta([
    rep("a", 0, "2026-10-01T10:00:00Z"),
    rep("a", 0, "2026-10-02T10:00:00Z"),
    rep("a", 0, "2026-10-03T10:00:00Z"),
    rep("a", 5, "2026-10-04T10:00:00Z"),
  ]);
  assert.equal(m.get("a"), 2.5);
  assert.equal(bucketDeMedia(m.get("a")), 0);
});

test("los cortes del color NO son el redondeo al más cercano", () => {
  // Con redondeo al valor más cercano, 2 caería en 3 (Difícil) y el caso de
  // arriba no saldría rojo. El color se gana.
  assert.equal(bucketDeMedia(2.9), 0);
  assert.equal(bucketDeMedia(3), 3);
  assert.equal(bucketDeMedia(3.49), 3);
  assert.equal(bucketDeMedia(3.5), 4);
  assert.equal(bucketDeMedia(4.49), 4);
  assert.equal(bucketDeMedia(4.5), 5);
  assert.equal(bucketDeMedia(undefined), null);
});

test("filas sin id o sin calidad no cuentan", () => {
  const m = mediaCalificacionPorTarjeta([
    null, { calidad: 4 }, { flashcard_id: "a" }, rep("b", 4, "2026-10-01T00:00:00Z"),
  ]);
  assert.equal(m.size, 1);
  assert.equal(m.get("b"), 4);
});

test("una calificación de 0 (Otra vez) no se confunde con ausencia", () => {
  // El fallo clásico: `if (!calidad)` trataría el 0 como "sin dato".
  const m = mediaCalificacionPorTarjeta([rep("a", 0, "2026-10-01T00:00:00Z")]);
  const prog = { a: { ultima_revision: "2026-10-01T00:00:00Z" } };
  assert.equal(estadoCuadricula({ id: "a" }, prog, m), 0);
});

test("sin fila de progreso, la tarjeta es nueva", () => {
  assert.equal(estadoCuadricula({ id: "a" }, {}, new Map()), "nueva");
});

test("repasada pero sin repaso en lo cargado NO es gris, es sin-registro", () => {
  // Lo anterior a que existiera flashcards_repasos, o más viejo que la ventana
  // de 90 días. Pintarla de "nueva" diría que no ha salido nunca, y sí salió.
  const prog = { a: { ultima_revision: "2024-01-01T00:00:00Z" } };
  assert.equal(estadoCuadricula({ id: "a" }, prog, new Map()), "sin-registro");
});

test("se usa grupo_id cuando lo hay, igual que el progreso", () => {
  const m = mediaCalificacionPorTarjeta([rep("g1", 5, "2026-10-01T00:00:00Z")]);
  const prog = { g1: { ultima_revision: "2026-10-01T00:00:00Z" } };
  assert.equal(estadoCuadricula({ id: "otra", grupo_id: "g1" }, prog, m), 5);
});


// ---------------------------------------------------------------------------
// Carpetas de mazos
// ---------------------------------------------------------------------------
const estilosDePrueba = () => indiceEstilosMazo([
  { mazo: "Young", carpeta: "Psicoterapias" },
  { mazo: "TDC", carpeta: "Psicoterapias", icono: "Brain", color: "acento" },
  { mazo: "Big Five", carpeta: "Personalidad" },
  { mazo: "Porcentajes", icono: "Percent" },
  { mazo: "Proyectivas", carpeta: "   " },
]);

test("carpetaDeMazo devuelve la carpeta, y null cuando no hay o está en blanco", () => {
  const e = estilosDePrueba();
  assert.equal(carpetaDeMazo(e, "Young"), "Psicoterapias");
  // Tiene fila (icono) pero no carpeta.
  assert.equal(carpetaDeMazo(e, "Porcentajes"), null);
  // Una carpeta de solo espacios no es una carpeta: si no, saldría un cajón
  // sin nombre en la pantalla.
  assert.equal(carpetaDeMazo(e, "Proyectivas"), null);
  // Sin fila ninguna.
  assert.equal(carpetaDeMazo(e, "Inexistente"), null);
});

test("las carpetas salen de los mazos que existen, no de una lista aparte", () => {
  const e = estilosDePrueba();
  assert.deepEqual(carpetasExistentes(["Young", "TDC", "Big Five", "Porcentajes"], e), ["Personalidad", "Psicoterapias"]);
  // Y si el último mazo de una carpeta ya no está, la carpeta desaparece sola:
  // esto es lo que garantiza que no haya carpetas vacías que limpiar.
  assert.deepEqual(carpetasExistentes(["Young", "TDC", "Porcentajes"], e), ["Psicoterapias"]);
  assert.deepEqual(carpetasExistentes([], e), []);
});

test("agruparMazosEnCarpetas: carpetas ordenadas delante, lo suelto detrás", () => {
  const e = estilosDePrueba();
  const { carpetas, sueltos } = agruparMazosEnCarpetas(["Porcentajes", "TDC", "Big Five", "Young", "Proyectivas"], e);
  assert.deepEqual(carpetas.map((c) => c.nombre), ["Personalidad", "Psicoterapias"]);
  assert.deepEqual(carpetas[0].mazos, ["Big Five"]);
  // Dentro de la carpeta también van en orden alfabético.
  assert.deepEqual(carpetas[1].mazos, ["TDC", "Young"]);
  // "Proyectivas" tiene carpeta en blanco, así que cuenta como suelto.
  assert.deepEqual(sueltos, ["Porcentajes", "Proyectivas"]);
});

test("sin ninguna carpeta puesta, todo queda suelto y la pantalla se ve como antes", () => {
  const e = indiceEstilosMazo([{ mazo: "Young", icono: "Brain" }]);
  const { carpetas, sueltos } = agruparMazosEnCarpetas(["Young", "TDC"], e);
  assert.deepEqual(carpetas, []);
  // El orden es el que entra, no el alfabético: desde que la lista se puede
  // ordenar por tarjetas, fallos o color, ordenar aquí dentro anularía esa
  // elección. De eso se encarga `ordenarMazos`, antes de llamar aquí.
  assert.deepEqual(sueltos, ["Young", "TDC"]);
});

test("la carpeta sigue al mazo al renombrarlo", () => {
  // `estiloTrasRenombrar` mueve la fila entera, así que la carpeta viaja con
  // el icono y el color sin tener que acordarse de ella aparte.
  const e = estilosDePrueba();
  const { mover, estilo } = estiloTrasRenombrar(e, "TDC", "TDC de Linehan");
  assert.equal(mover, true);
  assert.equal(estilo.carpeta, "Psicoterapias");
  assert.equal(estilo.icono, "Brain");
});

test("soltar un mazo: solo se escribe cuando de verdad cambia de sitio", () => {
  // Entra en una carpeta.
  assert.deepEqual(interpretarSoltar("Psicoterapias", null), { cambia: true, carpeta: "Psicoterapias" });
  // Sale de ella.
  assert.deepEqual(interpretarSoltar(FUERA_DE_CARPETAS, "Psicoterapias"), { cambia: true, carpeta: null });
  // Cambia de carpeta.
  assert.deepEqual(interpretarSoltar("Personalidad", "Psicoterapias"), { cambia: true, carpeta: "Personalidad" });
  // Las dos que NO deben escribir nada: soltarlo donde ya estaba...
  assert.deepEqual(interpretarSoltar("Psicoterapias", "Psicoterapias"), { cambia: false, carpeta: "Psicoterapias" });
  // ...y sacar fuera uno que ya estaba fuera.
  assert.deepEqual(interpretarSoltar(FUERA_DE_CARPETAS, null), { cambia: false, carpeta: null });
  // Soltar en el aire (sin destino) tampoco toca nada.
  assert.deepEqual(interpretarSoltar(null, "Psicoterapias"), { cambia: false, carpeta: "Psicoterapias" });
});

test("el esquema recién cambiado no se confunde con una migración sin ejecutar", () => {
  // PostgREST contesta esto en los segundos siguientes a un `alter table`: la
  // columna está, lo que falta es que recargue. Mandar a "mirar la base de
  // datos" sería mandar a mirar algo que ya está bien.
  const m = mensajeDeEscritura(
    { code: "PGRST204", message: "Could not find the 'carpeta' column of 'mazos_estilo' in the schema cache" },
    "Guardar los ajustes"
  );
  // Las dos causas, porque desde el cliente no se distinguen. Lo que NO puede
  // hacer es mandar a esperar y ya: esperar no ejecuta una migración.
  assert.match(m, /no está en la base de datos/);
  assert.match(m, /aún no se ha enterado/);
  assert.doesNotMatch(m, /Vuelve a intentarlo en un minuto/);
});

test("se reconoce que lo que falta es la columna carpeta, y solo esa", () => {
  const deLaCarpeta = {
    code: "PGRST204",
    message: "Could not find the 'carpeta' column of 'mazos_estilo' in the schema cache",
  };
  assert.equal(faltaColumnaCarpeta(deLaCarpeta), true);
  assert.equal(faltaColumnaCarpeta({ code: "42703", message: 'column "carpeta" of relation "mazos_estilo" does not exist' }), true);
  // Un PGRST204 de OTRA columna no vale: reintentar quitando `carpeta` no lo
  // arreglaría y se habría perdido el dato sin que nadie se entere.
  assert.equal(faltaColumnaCarpeta({ code: "PGRST204", message: "Could not find the 'icono' column of 'mazos_estilo' in the schema cache" }), false);
  // Ni un fallo de permisos sobre la misma tabla y la misma columna.
  assert.equal(faltaColumnaCarpeta({ code: "42501", message: "new row violates row-level security policy for table mazos_estilo carpeta" }), false);
  assert.equal(faltaColumnaCarpeta(null), false);
});

// ---------- Ordenar la lista de mazos ----------

const MAZOS_ORDEN = ["Zeta", "Alfa", "Media"];
const STATS_ORDEN = new Map([
  ["Zeta", { total: 50, pendientes: 1 }],
  ["Alfa", { total: 5, pendientes: 9 }],
  ["Media", { total: 20, pendientes: 0 }],
]);

test("ordenarMazos: alfabético en los dos sentidos", () => {
  assert.deepEqual(ordenarMazos(MAZOS_ORDEN, "alfabetico"), ["Alfa", "Media", "Zeta"]);
  assert.deepEqual(ordenarMazos(MAZOS_ORDEN, "alfabetico-inv"), ["Zeta", "Media", "Alfa"]);
  // Un criterio que no existe (una preferencia vieja en localStorage) no puede
  // dejar la lista en cualquier orden: se cae al alfabético.
  assert.deepEqual(ordenarMazos(MAZOS_ORDEN, "lo-que-sea"), ["Alfa", "Media", "Zeta"]);
});

test("ordenarMazos: por tarjetas y por pendientes", () => {
  const datos = { stats: STATS_ORDEN };
  assert.deepEqual(ordenarMazos(MAZOS_ORDEN, "mas-tarjetas", datos), ["Zeta", "Media", "Alfa"]);
  assert.deepEqual(ordenarMazos(MAZOS_ORDEN, "menos-tarjetas", datos), ["Alfa", "Media", "Zeta"]);
  assert.deepEqual(ordenarMazos(MAZOS_ORDEN, "mas-pendientes", datos), ["Alfa", "Zeta", "Media"]);
});

test("ordenarMazos: no devuelve la lista original, la copia", () => {
  const original = [...MAZOS_ORDEN];
  const salida = ordenarMazos(MAZOS_ORDEN, "alfabetico");
  assert.notEqual(salida, MAZOS_ORDEN);
  assert.deepEqual(MAZOS_ORDEN, original, "ordenar no puede reordenar la lista que recibe");
});

test("ordenarMazos: lo que no tiene dato va al final en LOS DOS sentidos", () => {
  // "Nuevo" no se ha repasado nunca. En "menos falladas" sería el primero si
  // se contara como 0% — y eso premiaría no haberlo abierto.
  const fallos = new Map([["Zeta", 0.8], ["Alfa", 0.1]]);
  const datos = { fallos };
  const lista = ["Zeta", "Alfa", "Nuevo"];
  assert.deepEqual(ordenarMazos(lista, "mas-falladas", datos), ["Zeta", "Alfa", "Nuevo"]);
  assert.deepEqual(ordenarMazos(lista, "menos-falladas", datos), ["Alfa", "Zeta", "Nuevo"]);
});

test("ordenarMazos: los empates se deshacen alfabéticamente, no al azar", () => {
  const stats = new Map([
    ["Zeta", { total: 10, pendientes: 0 }],
    ["Alfa", { total: 10, pendientes: 0 }],
    ["Media", { total: 10, pendientes: 0 }],
  ]);
  assert.deepEqual(ordenarMazos(["Zeta", "Media", "Alfa"], "mas-tarjetas", { stats }), ["Alfa", "Media", "Zeta"]);
});

test("ordenarMazos: por color agrupa siguiendo la paleta y deja los grises al final", () => {
  const colores = ["tinta", "acento", "oro"];
  const estilos = new Map([
    ["Zeta", { icono: null, color: "acento", carpeta: null }],
    ["Alfa", { icono: null, color: "oro", carpeta: null }],
    ["Media", { icono: null, color: "acento", carpeta: null }],
    // "Sin" no tiene color, y "Raro" tiene uno que ya no está en la paleta:
    // los dos valen lo mismo, no hay sitio donde ponerlos.
    ["Raro", { icono: null, color: "fucsia", carpeta: null }],
  ]);
  assert.deepEqual(
    ordenarMazos(["Zeta", "Alfa", "Media", "Sin", "Raro"], "color", { estilos, colores }),
    ["Media", "Zeta", "Alfa", "Raro", "Sin"]
  );
});

test("la tasa de fallo es un porcentaje, no un recuento", () => {
  // El mazo grande tiene MÁS fallos (8) pero falla menos (8 de 40 = 20%) que
  // el pequeño (3 de 5 = 60%). Ordenar por recuento pondría arriba al grande
  // solo por ser grande, que es justo lo que no se quiere.
  const flashcards = [
    ...Array.from({ length: 4 }, (_, i) => ({ id: `g${i}`, mazo: "Grande", grupo_id: null })),
    { id: "p0", mazo: "Pequeño", grupo_id: null },
  ];
  const repasos = [
    ...Array.from({ length: 40 }, (_, i) => ({ flashcard_id: "g0", acierto: i >= 8 })),
    ...Array.from({ length: 5 }, (_, i) => ({ flashcard_id: "p0", acierto: i >= 3 })),
  ];
  const tasas = tasaDeFalloPorMazo(flashcards, repasos);
  assert.equal(tasas.get("Grande"), 8 / 40);
  assert.equal(tasas.get("Pequeño"), 3 / 5);
  assert.deepEqual(
    ordenarMazos(["Grande", "Pequeño"], "mas-falladas", { fallos: tasas }),
    ["Pequeño", "Grande"]
  );
});

test("los repasos de una tarjeta copiada cuentan en los dos mazos", () => {
  // Copiar comparte `grupo_id` y con él el progreso, así que el repaso es uno
  // solo y vale para los dos sitios donde está la tarjeta.
  const flashcards = [
    { id: "a", mazo: "Origen", grupo_id: "g" },
    { id: "b", mazo: "Destino", grupo_id: "g" },
  ];
  const repasos = [{ flashcard_id: "g", acierto: false }, { flashcard_id: "g", acierto: true }];
  const tasas = tasaDeFalloPorMazo(flashcards, repasos);
  assert.equal(tasas.get("Origen"), 0.5);
  assert.equal(tasas.get("Destino"), 0.5);
});

test("un mazo sin repasos no aparece en las tasas (no es un 0%)", () => {
  const tasas = tasaDeFalloPorMazo([{ id: "a", mazo: "Virgen", grupo_id: null }], []);
  assert.equal(tasas.get("Virgen"), undefined);
});

test("agruparMazosEnCarpetas respeta el orden que recibe", () => {
  // Si volviera a ordenar por su cuenta, elegir un criterio no cambiaría nada.
  const estilos = new Map([["Zeta", { icono: null, color: null, carpeta: null }]]);
  const { sueltos } = agruparMazosEnCarpetas(["Zeta", "Alfa", "Media"], estilos);
  assert.deepEqual(sueltos, ["Zeta", "Alfa", "Media"]);
});

test("conBandera apaga la bandera aunque la tarea lance", async () => {
  // Es la única cosa que esta función tiene que garantizar: el patrón viejo
  // era set(true) → await → set(false), y un throw en medio se salta el
  // set(false) y deja el botón en "Guardando..." para siempre y sin aviso.
  const visto = [];
  const ok = await conBandera((v) => visto.push(v), async () => { throw new Error("servidor roto"); });
  assert.equal(ok, false);
  assert.deepEqual(visto, [true, false]);
});

test("conBandera devuelve lo que devuelva la tarea y apaga la bandera", async () => {
  const visto = [];
  const ok = await conBandera((v) => visto.push(v), async () => true);
  assert.equal(ok, true);
  assert.deepEqual(visto, [true, false]);
});

test("conBandera pone la bandera antes de empezar la tarea", async () => {
  // Si se pusiera después, el botón seguiría pulsable durante la escritura.
  const visto = [];
  await conBandera((v) => visto.push(v), async () => {
    assert.deepEqual(visto, [true]);
    return true;
  });
  assert.deepEqual(visto, [true, false]);
});

test("mensajeDeEspera dice que sigue en marcha, no que haya fallado", () => {
  // El aviso de los 3 s no es un error: si dijera que algo falló mientras
  // sigue intentándolo, mentiría justo en el caso que viene bien la mitad de
  // las veces. Y tiene que nombrar qué se está guardando.
  const m = mensajeDeEspera('Añadir la tarjeta a "Porcentajes"');
  assert.match(m, /^Añadir la tarjeta a "Porcentajes": /);
  assert.match(m, /tardando/);
  assert.doesNotMatch(m, /no se pudo|error|falló/i);
  assert.match(mensajeDeEspera(), /tardando/);
});

// ---------- marcador de la tirada ----------

test("marcadorTirada cuenta aciertos y fallos de lo contestado", () => {
  const answers = [{ correct: true }, { correct: false }, { correct: true }];
  assert.deepEqual(marcadorTirada(answers, 1, null), { aciertos: 2, fallos: 1 });
});

test("marcadorTirada arranca a cero", () => {
  assert.deepEqual(marcadorTirada([], 1, null), { aciertos: 0, fallos: 0 });
  assert.deepEqual(marcadorTirada(undefined, 1, null), { aciertos: 0, fallos: 0 });
});

test("marcadorTirada suma la pregunta en curso, que aún no está en answers", () => {
  // El número tiene que moverse cuando la opción se pinta de verde o rojo, no
  // al pulsar "Siguiente": `answers` no la lleva todavía.
  const answers = [{ correct: true }];
  assert.deepEqual(marcadorTirada(answers, 1, null, true), { aciertos: 2, fallos: 0 });
  assert.deepEqual(marcadorTirada(answers, 1, null, false), { aciertos: 1, fallos: 1 });
  assert.deepEqual(marcadorTirada(answers, 1, null, null), { aciertos: 1, fallos: 0 });
});

test("marcadorTirada se queda clavado en el repaso de falladas", () => {
  // En la ronda 2 `answers` se vacía y solo vuelven las falladas: acertarlas
  // ahora NO sube la nota, que es lo que dirá el resumen final.
  const primerIntento = { correctCount: 18, total: 25 };
  assert.deepEqual(marcadorTirada([{ correct: true }], 2, primerIntento), { aciertos: 18, fallos: 7 });
  // Ni siquiera la que tienes revelada delante.
  assert.deepEqual(marcadorTirada([{ correct: true }], 3, primerIntento, true), { aciertos: 18, fallos: 7 });
});

test("marcadorTirada no se fía de un primerIntento incoherente", () => {
  // Si total < correctCount (no debería pasar), los fallos no pueden ser
  // negativos: un marcador con un -1 es peor que uno impreciso.
  assert.deepEqual(marcadorTirada([], 2, { correctCount: 5, total: 3 }), { aciertos: 5, fallos: 0 });
  // Y sin primerIntento se cae a contar lo que haya, en vez de romper.
  assert.deepEqual(marcadorTirada([{ correct: false }], 2, null), { aciertos: 0, fallos: 1 });
});

// --- Buscador de mazos ---------------------------------------------------

const MAZOS_BUSCAR = [
  "CLINICA (+DATOS)",
  "FASES de la ENTREVISTA",
  "Técnicas de entrevista",
  "Big Five Facetas",
  "Modelo cúbico de Guilford",
];
const SIN_CARPETA = () => null;

test("filtrarMazos: sin término devuelve la lista entera", () => {
  assert.deepEqual(filtrarMazos(MAZOS_BUSCAR, "", SIN_CARPETA), MAZOS_BUSCAR);
  assert.deepEqual(filtrarMazos(MAZOS_BUSCAR, "   ", SIN_CARPETA), MAZOS_BUSCAR);
  assert.deepEqual(filtrarMazos(MAZOS_BUSCAR, null, SIN_CARPETA), MAZOS_BUSCAR);
});

test("filtrarMazos: ignora mayúsculas y tildes en los dos lados", () => {
  // Quien busca no pone la tilde ni recuerda cómo escribió el nombre.
  assert.deepEqual(filtrarMazos(MAZOS_BUSCAR, "clinica", SIN_CARPETA), ["CLINICA (+DATOS)"]);
  assert.deepEqual(filtrarMazos(MAZOS_BUSCAR, "TECNICAS", SIN_CARPETA), ["Técnicas de entrevista"]);
  assert.deepEqual(filtrarMazos(MAZOS_BUSCAR, "cúbico", SIN_CARPETA), ["Modelo cúbico de Guilford"]);
});

test("filtrarMazos: cada palabra por separado y en cualquier orden", () => {
  // Buscar la frase literal no encontraría "FASES de la ENTREVISTA".
  assert.deepEqual(filtrarMazos(MAZOS_BUSCAR, "fases entrevista", SIN_CARPETA), ["FASES de la ENTREVISTA"]);
  assert.deepEqual(filtrarMazos(MAZOS_BUSCAR, "entrevista fases", SIN_CARPETA), ["FASES de la ENTREVISTA"]);
  // "entrevista" a secas sí casa con los dos, que es lo correcto.
  assert.deepEqual(filtrarMazos(MAZOS_BUSCAR, "entrevista", SIN_CARPETA), ["FASES de la ENTREVISTA", "Técnicas de entrevista"]);
});

test("filtrarMazos: busca también por el nombre de la carpeta", () => {
  // Es lo que permite enseñar el resultado en lista plana: un mazo dentro de
  // una carpeta cerrada aparece igual.
  const carpetaDe = (m) => (m === "Big Five Facetas" ? "Personalidad" : null);
  assert.deepEqual(filtrarMazos(MAZOS_BUSCAR, "personalidad", carpetaDe), ["Big Five Facetas"]);
});

test("filtrarMazos: sin coincidencias devuelve lista vacía, no la entera", () => {
  assert.deepEqual(filtrarMazos(MAZOS_BUSCAR, "zzz", SIN_CARPETA), []);
});

test("filtrarMazos: respeta el orden que recibe", () => {
  // Llega ya ordenado por el criterio elegido; filtrar no puede reordenar.
  const alReves = [...MAZOS_BUSCAR].reverse();
  assert.deepEqual(filtrarMazos(alReves, "e", SIN_CARPETA), alReves.filter((m) => normalizarBusqueda(m).includes("e")));
});
