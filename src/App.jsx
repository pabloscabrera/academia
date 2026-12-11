import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { flushSync, createPortal } from "react-dom";
import { Activity, ArrowDownUp, Award, Baby, BookOpen, Bookmark, Brain, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, CloudOff, Compass, Copy, Crown, Eye, FileText, Flag, Flame, Folder, FolderOpen, Gem, Heart, Layers, Lightbulb, ListChecks, Loader2, LogOut, Medal, MessageCircle, Microscope, MoreHorizontal, FolderPlus, Palette, Pencil, Percent, Plus, Puzzle, RotateCw, Search, Settings, Sparkles, Star, Stethoscope, Tag, Sword, Swords, Target, Trash2, Trophy, User, Users, X, Zap } from "lucide-react";
import { supabase } from "./supabaseClient";
import { leerPreguntasCache, guardarPreguntasCache, borrarPreguntasCache } from "./cachePreguntas";
import { colaVacia, esFalloDeRed, leerCola, escribirCola, contarCola, conFila, sinFila, filasPendientes, CONFLICTO } from "./colaPendientes";
import {
  esExamen, cursosDelDesplegable, TEMA_PLACEHOLDER, temasDisponibles, filtrarPreguntas, indicePorId, aplicarFiltroPedido,
  estadisticasFlashcards, agruparEstadisticas, DIAS_MADURA,
  mezclarTemas, temaDeTarjeta, planHastaObjetivo, DIAS_PARA_CONSOLIDAR, textoIntervalo,
  retencionGlobal, retencionPorSemana, retencionPorIntervalo, RETENCION_OBJETIVO,
  MAX_EDAD_TIRADA_MS, reconstruirTirada, tiradaMasReciente, marcadorTirada, agruparAciertos,
  cursosDeRuleta, elegirPreguntaRuleta, reconstruirRuleta,
  calcularSM2, MAX_INTERVALO, dentroDelHorizonte, ordenarPorPrioridad, colaDeRepaso, barajarEnBloques, reinsertarEnSesion,
  mensajeDeEscritura, copiasParaMazo, copiaDeTarjeta,
  tarjetasDistintas, parsearEtiquetas, lunesDeLaSemana,
  ESPERA_MAX_CARGA_MS, ESPERA_MAX_ESCRITURA_MS, ESPERA_AVISO_ESCRITURA_MS,
  conTiempoLimite, conBandera, mensajeDeCarga, mensajeDeEspera,
  hayQueDescargar, selloDeFilas,
  indiceEstilosMazo, estiloDeMazo, estiloTrasRenombrar, faltaColumnaCarpeta,
  carpetaDeMazo, carpetasExistentes, agruparMazosEnCarpetas, interpretarSoltar, FUERA_DE_CARPETAS,
  CRITERIOS_ORDEN_MAZO, ordenarMazos, tasaDeFalloPorMazo, filtrarMazos,
  mediaCalificacionPorTarjeta, estadoCuadricula,
  etiquetaOrigen, accionDeTecla,
  calificacionDeTecla, MS_PULSACION,
  tomarPreguntas, rgbDeHex, rankingExamenes, esBancoComoExamen,
  pestanaVecina, conResistencia, decidirPaso, umbralTrackpad, ejeDelGesto,
  BUCKET_APUNTES, TIPOS_APUNTE, medidasReducidas, hayQueReducir, rutaApunte, apuntesDeMazo,
  encajarImagen, vistaDePellizco, zoomAlrededor, encuadrarVista, vistaDeArrastre, opacidadFondoVisor, cierraVisor,
  leerMedidasApuntes, conMedidaApunte, urlFirmadaVigente, ESCALA_MAX_VISOR, ESCALA_MIN_GESTO_VISOR,
} from "./logica";

const ADMIN_NAME = "pabloadmin";
const META_DIARIA_RACHA = 10;

// ---- identidad visual: "cuaderno de examen" ----
const TINTA = "var(--tinta)";
const TINTA_SUAVE = "var(--humo)";
const TINTA_TENUE = "var(--niebla)";
const RAYA = "var(--linea)";
const RAYA_FUERTE = "var(--tinta)";
const ACENTO = "var(--acento)";
const ACENTO_SUAVE = "var(--acento-suave)";
const CORRECTO = "var(--correcto)";
const CORRECTO_SUAVE = "var(--correcto-suave)";
const ORO = "var(--oro)";
const AVISO = "var(--aviso)";
const AVISO_SUAVE = "var(--aviso-suave)";
const CAUTELA = "var(--cautela)";
const CAUTELA_SUAVE = "var(--cautela-suave)";

// ---- portada de acceso: "sala de examen", fondo plano + tarjeta oscura ----
const PORTADA_TARJETA = "#1C170F";
const PORTADA_DORADO = "#E9C878";
const PORTADA_TEXTO = "#F0E9D8";
const PORTADA_PLACEHOLDER = "#8A7F68";
const PORTADA_BORDE = "rgba(217,169,77,.22)";

const AJUSTES_DEFECTO = { escala: 1, fondo: "#FFFFFF", fuente: "cabinet", fechaObjetivo: "", tema: "sistema" };
const ESCALAS = [
  { id: "pequena", label: "A", escala: 0.9, tamPreview: 13 },
  { id: "normal", label: "A", escala: 1, tamPreview: 16 },
  { id: "grande", label: "A", escala: 1.15, tamPreview: 19 },
  { id: "muygrande", label: "A", escala: 1.3, tamPreview: 22 },
];
const COLORES_FONDO = ["#FFFFFF", "#F7F6F3", "#F2F1EE"];
const FUENTES = [
  { id: "cabinet", label: "Cabinet", familia: "'Cabinet Grotesk', 'Arial Black', sans-serif", italica: false },
  { id: "fraunces", label: "Fraunces", familia: "'Cabinet Grotesk', 'Arial Black', sans-serif", italica: true },
  { id: "classic", label: "Clásica", familia: "'Cabinet Grotesk', 'Arial Black', sans-serif", italica: true },
  { id: "sans", label: "Solo sans", familia: "'Switzer', 'Helvetica Neue', Arial, sans-serif", italica: false },
];
const INSIGNIAS = [
  { id: "bronce", umbral: 50, nombre: "Bronce", titulo: "Aprendiz", icon: Medal, color: "#B08D57" },
  { id: "plata", umbral: 150, nombre: "Plata", titulo: "Estudiante aplicado", icon: Award, color: "#9AA5B1" },
  { id: "oro", umbral: 300, nombre: "Oro", titulo: "Opositor experto", icon: Trophy, color: "#C89B3C" },
  { id: "platino", umbral: 600, nombre: "Platino", titulo: "Sabio PIR", icon: Gem, color: "#5EC9C0" },
  { id: "diamante", umbral: 1000, nombre: "Diamante", titulo: "Leyenda del PIR", icon: Crown, color: "#8A5A9E" },
];
function insigniaActual(totalCorrectas) {
  let actual = null;
  for (const ins of INSIGNIAS) { if (totalCorrectas >= ins.umbral) actual = ins; }
  return actual;
}
function siguienteInsignia(totalCorrectas) {
  return INSIGNIAS.find((ins) => totalCorrectas < ins.umbral) || null;
}
// Las flashcards TAMBIÉN se piden por páginas, y no tenerlo era un fallo
// serio: el servidor corta cada respuesta en un número máximo de filas
// (PostgREST, por defecto 1000), así que una sola petición `select("*")`
// devolvía ese tope y **todo lo que pasara de ahí sencillamente no existía
// para la app** — mazos enteros que faltaban, un mazo viejo que aparecía a
// medias, y tarjetas recién importadas que no salían por mucho que se
// volvieran a importar. Lo peor es que no se ve: la petición no falla.
//
// Dos detalles que no conviene deshacer:
//  1. **`order("id")`**, que es único. Sin un orden fijo, `range()` sobre un
//     conjunto sin ordenar puede devolver una misma fila en dos páginas y
//     dejarse otra fuera. Es exactamente la trampa que ya mordió en
//     `fetchTodasPreguntas`, escrita ahí arriba.
//  2. Se para cuando una página viene con MENOS de `TAM_PAGINA`, igual que
//     `fetchTodasPreguntas`. La contrapartida, dicha para que no sorprenda: si
//     alguien bajara el tope del servidor por debajo de 1000, esto se quedaría
//     corto en silencio — pero entonces el banco de preguntas se rompería
//     igual, así que no se notaría solo aquí. La alternativa (parar solo con
//     una página vacía) no vale: contra un servidor que ignore el `offset` se
//     queda en un bucle infinito, y eso es peor que una lista corta.
async function fetchTodasFlashcards() {
  const TAM_PAGINA = 1000;
  let desde = 0;
  let todas = [];
  while (true) {
    const { data, error } = await supabase
      .from("flashcards")
      .select("*")
      .order("id", { ascending: true })
      .range(desde, desde + TAM_PAGINA - 1);
    if (error) throw error;
    todas = todas.concat(data || []);
    if (!data || data.length < TAM_PAGINA) break;
    desde += TAM_PAGINA;
  }
  return todas;
}

// Lo mismo para las tablas personales (progreso, repasos, fallos…), que se
// pedían de una sola vez y por eso también se quedaban en 1000 filas sin un
// error: con 2679 repasos de flashcards en 90 días llegaban 1000, y los mazos
// cuyos repasos caían fuera se quedaban sin estadísticas. `construir` devuelve
// la consulta ya filtrada (sin orden ni rango) y `orden` es una clave ÚNICA
// dentro de ese filtro, por la misma razón que el `order("id")` de arriba.
// Devuelve `{ data, error }` como supabase-js para no cambiar a quien llama;
// si falla una página no se devuelve la lista a medias: una lista incompleta
// en silencio es justo el fallo que se arregla aquí.
async function leerTodasLasPaginas(construir, orden) {
  const TAM_PAGINA = 1000;
  let todas = [];
  for (let desde = 0; ; desde += TAM_PAGINA) {
    const { data, error } = await construir()
      .order(orden, { ascending: true })
      .range(desde, desde + TAM_PAGINA - 1);
    if (error) return { data: null, error };
    todas = todas.concat(data || []);
    if (!data || data.length < TAM_PAGINA) return { data: todas, error: null };
  }
}

async function fetchTodasPreguntas() {
  const TAM_PAGINA = 1000;
  let desde = 0;
  let todas = [];
  while (true) {
    const { data, error } = await supabase
      .from("preguntas")
      .select("*")
      // El desempate por `id` no es cosmético: el banco se cargó en bloque, así
      // que cientos de filas comparten el mismo `created_at` al milisegundo. Con
      // un orden ambiguo, Postgres puede devolver una misma fila en dos páginas
      // y dejarse otra fuera, y el recuento total sigue cuadrando, así que no se
      // nota. `id` es único, de modo que el orden pasa a ser siempre el mismo.
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(desde, desde + TAM_PAGINA - 1);
    if (error) throw error;
    todas = todas.concat(data || []);
    if (!data || data.length < TAM_PAGINA) break;
    desde += TAM_PAGINA;
  }
  return todas;
}

// Las dos consultas baratas con las que se decide si la copia local sigue
// valiendo. Van juntas en un Promise.all porque no dependen una de otra.
//
// El recuento (head: true) no trae ni una fila, y el sello trae una sola: unos
// cientos de bytes frente a los megas del banco completo. Cada una devuelve
// null por su cuenta si falla, y `hayQueDescargar` sabe apañarse sin ella: sin
// red no se descarga nada y se usa la copia de ayer; sin la columna
// `actualizado_en` (la migración todavía sin ejecutar) manda la caducidad de un
// día, como antes.
async function sondearBanco() {
  const [recuento, ultima] = await Promise.all([
    supabase.from("preguntas").select("id", { count: "exact", head: true }),
    supabase.from("preguntas").select("actualizado_en").order("actualizado_en", { ascending: false }).limit(1),
  ]);
  return {
    count: recuento.error ? null : recuento.count,
    sello: ultima.error || !ultima.data || !ultima.data[0] ? null : ultima.data[0].actualizado_en,
    sinRed: !!recuento.error,
  };
}

// Devuelve el banco entero, bajándolo solo si hace falta.
async function obtenerPreguntas() {
  const cache = await leerPreguntasCache();
  if (cache) {
    const sonda = await sondearBanco();
    // Sin red, la copia de ayer vale más que una pantalla vacía.
    if (sonda.sinRed) return cache.preguntas;
    if (!hayQueDescargar(cache, sonda)) return cache.preguntas;
  }
  try {
    const todas = await fetchTodasPreguntas();
    // El sello sale de lo descargado, no de la sonda: si una corrección entra
    // entre las dos, guardar el de la sonda dejaría esta copia marcada como al
    // día para siempre.
    guardarPreguntasCache(todas, selloDeFilas(todas));
    return todas;
  } catch (err) {
    if (cache) return cache.preguntas;
    throw err;
  }
}
// Una autoevaluación a medias se guarda en el móvil para poder retomarla.
// Antes vivía solo en memoria: bloquear la pantalla o que Safari descartara
// la pestaña se llevaba por delante una tirada de 30 preguntas.
//
// Se guardan ids, no las preguntas enteras, y se reconstruyen contra el banco
// al volver: ocupa una fracción y nunca se queda con una copia vieja del
// texto de una pregunta que se haya corregido mientras tanto.
const claveTirada = (nombre) => `pir-tirada-${nombre}`;

function leerTiradaGuardada(nombre) {
  try {
    const crudo = localStorage.getItem(claveTirada(nombre));
    if (!crudo) return null;
    const datos = JSON.parse(crudo);
    if (!datos || !Array.isArray(datos.poolIds) || datos.poolIds.length === 0) return null;
    if (Date.now() - (datos.guardadoEn || 0) > MAX_EDAD_TIRADA_MS) return null;
    return datos;
  } catch {
    return null;
  }
}

function guardarTirada(nombre, datos) {
  try { localStorage.setItem(claveTirada(nombre), JSON.stringify(datos)); } catch {}
}

function borrarTirada(nombre) {
  try { localStorage.removeItem(claveTirada(nombre)); } catch {}
}

// La misma tirada, copiada también en el servidor (`supabase-tiradas-guardadas.sql`,
// una fila por usuario). Sin esto vivía solo en el navegador: si el aparato
// vaciaba su almacenamiento, o abrías la app desde otro sitio (Safari frente
// al icono de la pantalla de inicio, otro dispositivo), la tirada no existía y
// se perdían las preguntas contestadas de un examen largo. Todo es "a mejor
// esfuerzo" y NUNCA lanza ni avisa: el navegador sigue siendo la copia
// inmediata, y si la tabla no existe (migración sin ejecutar) o no hay red, la
// app se comporta exactamente como antes. Cada subida lleva la tirada entera,
// así que repetirla o perder alguna no descuadra nada.
const TABLA_TIRADAS = "tiradas_guardadas";
const ESPERA_TIRADA_SERVIDOR_MS = 10000;
const RETARDO_SUBIDA_TIRADA_MS = 1200;

// Las operaciones con el servidor van EN FILA, una tras otra. Son peticiones
// independientes y sin esto no hay orden garantizado: una subida lenta que
// saliera justo antes del borrado de un examen terminado podía llegar DESPUÉS
// y resucitarlo en el servidor.
// Si la tabla no existe (migración sin ejecutar) no se vuelve a llamar en esta
// carga: cada visita costaría una lectura y una subida condenadas a fallar.
let tablaTiradasAusente = false;
const faltaTablaTiradas = (e) => !!e && (e.code === "42P01" || e.code === "PGRST205");

let colaServidorTirada = Promise.resolve();
const enOrdenTirada = (tarea) => {
  const p = colaServidorTirada.then(tarea, tarea);
  colaServidorTirada = p.catch(() => {});
  return p;
};

// Si el borrado no llega al servidor (sin red, plazo agotado), la copia de
// allí volvería a ofrecerse mañana como una tirada a medias. Se apunta aquí
// cuándo se terminó o se descartó, y al abrir se reintenta el borrado y se
// ignora lo que el servidor tenga de antes de esa fecha.
const claveBorrada = (nombre) => `pir-tirada-borrada-${nombre}`;
// La lápida guarda QUÉ tirada se borró (su `tiradaId`) además de cuándo. Comparar
// solo fechas mezclaba el reloj de este aparato con el de otro, y con la hora
// atrasada una tirada buena de otro aparato se tomaba por la descartada.
function marcarTiradaBorrada(nombre, id) {
  try { localStorage.setItem(claveBorrada(nombre), JSON.stringify({ id: id || null, en: Date.now() })); } catch {}
}
function leerTiradaBorrada(nombre) {
  try {
    const l = JSON.parse(localStorage.getItem(claveBorrada(nombre)) || "null");
    return l && typeof l === "object" ? l : null;
  } catch { return null; }
}
const nuevoIdTirada = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `t${Date.now()}${Math.random().toString(36).slice(2, 8)}`);
function limpiarTiradaBorrada(nombre) {
  try { localStorage.removeItem(claveBorrada(nombre)); } catch {}
}

// Apunta que ESTE aparato ya llegó a subir su tirada al servidor. Si más
// tarde el servidor no tiene ninguna, la explicación más probable es que se
// terminó o descartó en otro aparato, y subir la copia local la resucitaría
// allí. Sin el apunte (nunca se subió: sin red, tabla recién creada) sí se sube.
const claveSubida = (nombre) => `pir-tirada-subida-${nombre}`;
const tiradaYaSubida = (nombre) => { try { return !!localStorage.getItem(claveSubida(nombre)); } catch { return false; } };
const marcarTiradaSubida = (nombre) => { try { localStorage.setItem(claveSubida(nombre), "1"); } catch {} };
const limpiarTiradaSubida = (nombre) => { try { localStorage.removeItem(claveSubida(nombre)); } catch {} };

function leerTiradaServidor() {
  return enOrdenTirada(async () => {
    // `undefined` = no se pudo leer (error, plazo, sin tabla); `null` = se leyó
    // y NO hay tirada. No es lo mismo: actuar como si estuviera vacío por un
    // fallo de red borraría la copia buena del navegador.
    if (tablaTiradasAusente) return undefined;
    try {
      const { data, error } = await conTiempoLimite(
        supabase.from(TABLA_TIRADAS).select("datos").limit(1),
        ESPERA_TIRADA_SERVIDOR_MS, "tardando"
      );
      if (faltaTablaTiradas(error)) tablaTiradasAusente = true;
      if (error || !Array.isArray(data)) return undefined;
      if (!data[0]) return null;
      const d = data[0].datos;
      return d && Array.isArray(d.poolIds) && d.poolIds.length > 0 ? d : null;
    } catch {
      return undefined;
    }
  });
}

function guardarTiradaServidor(nombre, datos) {
  return enOrdenTirada(async () => {
    if (tablaTiradasAusente) return;
    try {
      const { error } = await conTiempoLimite(
        supabase.from(TABLA_TIRADAS).upsert({ name: nombre, datos, actualizado_en: new Date().toISOString() }, { onConflict: "user_id" }),
        ESPERA_TIRADA_SERVIDOR_MS, "tardando"
      );
      if (faltaTablaTiradas(error)) tablaTiradasAusente = true;
      else if (!error) marcarTiradaSubida(nombre);
    } catch {}
  });
}

function borrarTiradaServidor(nombre, idTirada) {
  if (tablaTiradasAusente) return Promise.resolve();   // no hay nada que borrar ni que reintentar
  marcarTiradaBorrada(nombre, idTirada);
  return enOrdenTirada(async () => {
    limpiarTiradaSubida(nombre);   // aquí y no antes: una subida en cola que acabe de salir bien lo volvería a poner
    try {
      // RLS limita el borrado a la fila del propio usuario; PostgREST exige
      // algún filtro, y este es el más ancho posible.
      const { error } = await conTiempoLimite(
        supabase.from(TABLA_TIRADAS).delete().not("user_id", "is", null),
        ESPERA_TIRADA_SERVIDOR_MS, "tardando"
      );
      // La lápida NO se quita aquí aunque el borrado salga bien: una subida que
      // se pasó del plazo puede aterrizar DESPUÉS y recrear la fila. Se quita
      // al abrir, cuando una lectura confirma que ya no hay nada (o que lo que
      // hay es otra tirada).
      if (faltaTablaTiradas(error)) { tablaTiradasAusente = true; limpiarTiradaBorrada(nombre); }
    } catch {}
  });
}

// El giro del día se guarda aquí, no solo en el estado de React: la ruleta
// vive en un desplegable de la cabecera y cerrarlo desmonta el componente.
// Cómo se ordena la lista de mazos. Es preferencia de aparato, como el tamaño
// de letra o el color de fondo, así que va a `localStorage` y no a Supabase —
// y no se guarda por usuario porque no es un dato suyo, es cómo mira él la
// pantalla. Si lo guardado no es un criterio conocido (una versión vieja, o
// alguien toqueteando), se cae al alfabético en vez de dejar la lista rara.
const CLAVE_ORDEN_MAZOS = "pir-orden-mazos";
const leerOrdenMazos = () => {
  try {
    const v = localStorage.getItem(CLAVE_ORDEN_MAZOS);
    return CRITERIOS_ORDEN_MAZO.some((c) => c.clave === v) ? v : "alfabetico";
  } catch {
    return "alfabetico";
  }
};
const guardarOrdenMazos = (v) => {
  try { localStorage.setItem(CLAVE_ORDEN_MAZOS, v); } catch { /* en privado no deja; no pasa nada */ }
};

const claveRuleta = (nombre) => `pir-ruleta-${nombre}`;

function leerRuletaGuardada(nombre) {
  try {
    const crudo = localStorage.getItem(claveRuleta(nombre));
    return crudo ? JSON.parse(crudo) : null;
  } catch {
    return null;
  }
}

function guardarRuleta(nombre, datos) {
  try { localStorage.setItem(claveRuleta(nombre), JSON.stringify(datos)); } catch {}
}

const CURSOS_RULETA_COLORES = ["#2E7D6B", "#C89B3C", "#A6362B", "#5EC9C0", "#8A5A9E", "#3B6FA0"];


async function loadPersonal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
async function savePersonal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

const DOMINIO_CUENTAS = "ruta-pir.local";
function emailDeUsuario(username) {
  return `${username.trim().toLowerCase()}@${DOMINIO_CUENTAS}`;
}
function usuarioFromSession(session) {
  if (!session || !session.user) return null;
  const meta = session.user.user_metadata || {};
  const username = meta.username || (session.user.email ? session.user.email.split("@")[0] : "");
  const isAdmin = username.toLowerCase() === ADMIN_NAME.toLowerCase();
  return { name: isAdmin ? "Pablo" : username, isAdmin };
}

// El "Salir" de una autoevaluación o de un repaso de flashcards: el mismo
// enlace de vuelta que el de "Mazos", pero en gris, porque salir no es la
// acción principal de la pantalla.
const ESTILO_SALIR = {
  background: "none", border: "none", cursor: "pointer", padding: "4px 0", marginBottom: 12,
  display: "flex", alignItems: "center", gap: 6,
  fontFamily: "'Switzer','Helvetica Neue',Arial,sans-serif", fontSize: 13, fontWeight: 600, color: "var(--humo)",
};

// Las pestañas no se desmontan al cambiar: se esconden (ver el render del
// raíz), así que una tirada, un repaso o un duelo siguen exactamente donde los
// dejaste. Lo que escucha al teclado o cuenta tiempo tiene que saber entonces
// si su pestaña es la que se ve, o el "1" que pulsas en Flashcards contestaría
// la pregunta de una autoevaluación escondida. Fuera de una pestaña (el Banco,
// paneles) vale `true`.
const PestanaActiva = React.createContext(true);

// Cuánto se aparta del borde de arriba lo primero de la pantalla. Desde el
// icono de la pantalla de inicio la página empieza debajo del reloj y la
// batería (`env(safe-area-inset-top)`), y iOS además DIFUMINA lo que queda
// pegado a esa franja: la marca, las píldoras y los iconos de la cabecera
// salían borrosos mientras las pestañas, un poco más abajo, se veían
// nítidas. Así que con franja se deja otro tanto de margen (hasta 24 px) para
// salir de la zona difuminada; sin franja (Safari, el ordenador) el
// `calc(...)` vale 0 y manda el mínimo de siempre, o sea que ahí no cambia
// nada.
const huecoArriba = (minimo) =>
  `max(${minimo}px, calc(env(safe-area-inset-top) + min(env(safe-area-inset-top), 24px)))`;

// Diagnóstico del trackpad: con `?depurar=trackpad` en la dirección se pinta
// un panel con lo que llega de la rueda y lo que se decide con cada evento.
// Existe porque el iPad no se puede probar desde aquí (solo hay Chromium) y
// el trackpad se comporta distinto en Safari: una captura del panel dice qué
// recibe la página de verdad. Sin el parámetro no hace nada.
const DEPURAR_RUEDA = typeof window !== "undefined" && /[?&]depurar=trackpad\b/.test(window.location.search);
// Lo mismo para el teclado de la portada: con `?depurar=teclas` se pinta un
// panel con cada tecla que LLEGA a la página y cada cambio de foco. Existe
// porque el Tab del iPad no pasa del nombre a la contraseña, en Chromium sí,
// y dos arreglos a ciegas no lo han resuelto: hace falta saber si Safari
// entrega el Tab a la página y qué pasa con el foco después.
const DEPURAR_TECLAS = typeof window !== "undefined" && /[?&]depurar=teclas\b/.test(window.location.search);
function PanelDepuracionTeclas() {
  const [lista, setLista] = useState([]);
  useEffect(() => {
    const t0 = performance.now();
    const nombre = (el) => (el ? (el.name || el.getAttribute?.("placeholder") || el.tagName) : "-");
    const anotar = (dato) => setLista((l) => [...l.slice(-13), { t: Math.round(performance.now() - t0), ...dato }]);
    const alTecla = (e) => {
      const antes = nombre(document.activeElement);
      setTimeout(() => anotar({ ev: e.type, key: e.key, code: e.code, kc: e.keyCode, cancelada: e.defaultPrevented, en: nombre(e.target), antes, despues: nombre(document.activeElement) }), 0);
    };
    const alFoco = (e) => anotar({ ev: e.type, en: nombre(e.target) });
    // Por si el Tab llega disfrazado: como pulsación suelta o como algo que
    // el campo intenta escribir.
    const alEntrada = (e) => anotar({ ev: e.type, tipo: e.inputType, dato: JSON.stringify(e.data), en: nombre(e.target) });
    window.addEventListener("keydown", alTecla, true);
    window.addEventListener("keyup", alTecla, true);
    window.addEventListener("keypress", alTecla, true);
    window.addEventListener("beforeinput", alEntrada, true);
    window.addEventListener("focusin", alFoco, true);
    window.addEventListener("focusout", alFoco, true);
    return () => {
      window.removeEventListener("keydown", alTecla, true);
      window.removeEventListener("keyup", alTecla, true);
      window.removeEventListener("keypress", alTecla, true);
      window.removeEventListener("beforeinput", alEntrada, true);
      window.removeEventListener("focusin", alFoco, true);
      window.removeEventListener("focusout", alFoco, true);
    };
  }, []);
  return (
    <div style={{ position: "fixed", left: 8, top: 8, zIndex: 90, width: 340, maxHeight: "60vh", overflow: "hidden", background: "rgba(12,12,13,.9)", color: "#fff", font: "11px/1.35 ui-monospace, Menlo, monospace", padding: "8px 10px", borderRadius: 10, pointerEvents: "none" }}>
      <div style={{ opacity: 0.7, marginBottom: 4 }}>teclas · {window.navigator.standalone ? "icono" : "navegador"} · {navigator.userAgent.match(/OS [\d_]+/)?.[0] || navigator.platform}</div>
      {lista.length === 0 ? <div>Toca el nombre y pulsa Tab.</div> : lista.map((x, i) => (
        <div key={i}>{Object.entries(x).map(([k, v]) => `${k}:${v}`).join(" ")}</div>
      ))}
    </div>
  );
}
function anotarRueda(dato) {
  if (!DEPURAR_RUEDA) return;
  // El desplazamiento vertical normal no interesa y en un momento llena el
  // panel (la primera captura del usuario eran dieciocho "dX:0 dY:-3"): se
  // cuenta y no se apunta.
  if (dato.dX === 0 && !dato.accion) { window.__autopirVerticales = (window.__autopirVerticales || 0) + 1; return; }
  const lista = (window.__autopirRueda = window.__autopirRueda || []);
  lista.push({ t: Math.round(performance.now()) % 100000, ...dato });
  if (lista.length > 18) lista.splice(0, lista.length - 18);
}
function PanelDepuracionRueda() {
  const [, setTic] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTic((n) => n + 1), 150);
    return () => clearInterval(id);
  }, []);
  const lista = window.__autopirRueda || [];
  return (
    <div style={{ position: "fixed", left: 8, bottom: 8, zIndex: 90, width: 300, maxHeight: "45vh", overflow: "hidden", background: "rgba(12,12,13,.86)", color: "#fff", font: "11px/1.35 ui-monospace, Menlo, monospace", padding: "8px 10px", borderRadius: 10, pointerEvents: "none" }}>
      <div style={{ opacity: 0.7, marginBottom: 4 }}>verticales ignorados: {window.__autopirVerticales || 0} · trackpad · {navigator.userAgent.includes("iPad") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "iPad" : navigator.platform}</div>
      {lista.length === 0 ? <div>Sin gestos laterales todavía. Desliza con dos dedos hacia un lado.</div> : lista.map((x, i) => (
        <div key={i}>{Object.entries(x).map(([k, v]) => `${k}:${v}`).join(" ")}</div>
      ))}
    </div>
  );
}
const ORDEN_PESTANAS = ["simulacros", "flashcards", "duelo", "estadisticas", "perfil"];

export default function AcademiaPIR() {
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [user, setUser] = useState(null);
  const [section, setSection] = useState("simulacros");
  // Pestañas ya abiertas: se montan la primera vez que se visitan y a partir
  // de ahí solo se esconden. Cambiar de pestaña (con el dedo, el trackpad, una
  // flecha o un toque) no se lleva por delante lo que estabas haciendo.
  const [visitadas, setVisitadas] = useState(["simulacros"]);
  // Cuántas veces se ha pulsado "volver al inicio" en cada pestaña. Cambia la
  // `key` de esa sección, que vuelve a montarse con su estado de fábrica.
  const [reinicios, setReinicios] = useState({});
  if (!visitadas.includes(section)) setVisitadas((v) => (v.includes(section) ? v : [...v, section]));
  // Y cada una vuelve a la altura en que la dejaste.
  const scrollPorSeccion = useRef({});
  const mainRef = useRef(null);
  const animandoRef = useRef(false);
  const seccionRef = useRef(section);
  seccionRef.current = section;
  const [questions, setQuestions] = useState([]);
  const [rachas, setRachas] = useState([]);
  const [fallos, setFallos] = useState([]);
  const [preguntasProgreso, setPreguntasProgreso] = useState([]);
  const [repasosFlashcards, setRepasosFlashcards] = useState([]);
  const [favoritos, setFavoritos] = useState([]);
  const [flashcards, setFlashcards] = useState([]);
  const [estilosMazo, setEstilosMazo] = useState([]);
  // Las imágenes de apuntes de cada mazo (solo la ficha: mazo y ruta en el
  // bucket; la imagen se pide al abrir el panel). Ver `supabase-apuntes.sql`.
  const [apuntes, setApuntes] = useState([]);
  const [flashcardsProgreso, setFlashcardsProgreso] = useState([]);
  // Lo que ha fallado al guardar, para enseñarlo. Antes no había nada de esto
  // y por eso la estrella de favoritos "no funcionaba": el servidor rechazaba
  // la fila y nadie se enteraba.
  const [aviso, setAviso] = useState(null);
  const [dueloEsperando, setDueloEsperando] = useState(null);
  const [autoUnirseDuelo, setAutoUnirseDuelo] = useState(false);
  const [ajustes, setAjustes] = useState(() => {
    try {
      const raw = localStorage.getItem("pir-ajustes");
      if (!raw) return AJUSTES_DEFECTO;
      const a = { ...AJUSTES_DEFECTO, ...JSON.parse(raw) };
      // Rediseño: quien tenía los valores por defecto antiguos pasa a los
      // nuevos UNA vez; lo que alguien eligió a propósito se respeta.
      if (!a.rediseno2) {
        // Segunda pasada: la tipografía ya no se elige (es la del rediseño) y
        // los fondos crema antiguos dejan de existir.
        a.fuente = "cabinet";
        if (!COLORES_FONDO.includes(a.fondo)) a.fondo = "#FFFFFF";
        a.rediseno = true;
        a.rediseno2 = true;
      }
      // El color de fondo ya no se elige: lo decide el tema (claro u oscuro).
      a.fondo = "#FFFFFF";
      return a;
    } catch {
      return AJUSTES_DEFECTO;
    }
  });
  const [mostrarAjustes, setMostrarAjustes] = useState(false);
  const [insigniaDesbloqueada, setInsigniaDesbloqueada] = useState(null);
  const [enLinea, setEnLinea] = useState(0);
  // Lo respondido sin cobertura, esperando a que vuelva la red.
  const [pendientes, setPendientes] = useState(colaVacia);
  // Lo que "Dónde fallas" le pide a Autoevaluaciones al pulsar "Practicar".
  const [filtroPedido, setFiltroPedido] = useState(null);

  useEffect(() => { savePersonal("pir-ajustes", ajustes); }, [ajustes]);
  // Tema: claro, oscuro o el del sistema. Se marca en <html> y las reglas de
  // index.html hacen el resto. En "sistema" se escucha el cambio del móvil.
  useEffect(() => {
    const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const aplicar = () => {
      const t = ajustes.tema || "sistema";
      const oscuro = t === "oscuro" || (t === "sistema" && !!mq && mq.matches);
      document.documentElement.setAttribute("data-tema", oscuro ? "oscuro" : "claro");
    };
    aplicar();
    if (mq && mq.addEventListener) {
      mq.addEventListener("change", aplicar);
      return () => mq.removeEventListener("change", aplicar);
    }
    return undefined;
  }, [ajustes.tema]);

  useEffect(() => {
    // Las cuatro van a la vez. En fila india cada una esperaba a que volviera
    // la anterior, y con datos móviles eso son cuatro idas y vueltas
    // encadenadas antes de poder pintar nada.
    const cargarDatosApp = async () => {
      const [qData, rachasRes, flashcardsRes, estilosRes, apuntesRes] = await Promise.all([
        obtenerPreguntas(),
        supabase.from("rachas").select("*"),
        fetchTodasFlashcards(),
        supabase.from("mazos_estilo").select("*"),
        supabase.from("apuntes_mazo").select("*").order("created_at", { ascending: true }),
      ]);
      setQuestions(qData || []);
      setRachas(rachasRes.data || []);
      setFlashcards(flashcardsRes || []);
      // Va en el mismo Promise.all, así que no cuesta otra ida y vuelta. Si la
      // tabla todavía no existe (migración sin ejecutar) esto llega con error y
      // se queda vacío: los mazos se ven como siempre y nada más se rompe.
      setEstilosMazo(estilosRes.error ? [] : (estilosRes.data || []));
      // Igual: sin la migración de los apuntes esto llega con error y el botón
      // sale sin imágenes, sin romper nada más.
      setApuntes(apuntesRes.error ? [] : (apuntesRes.data || []));
    };

    let sesionAlCargar = false;
    let cargado = false;

    (async () => {
      try {
        // Con el servidor inalcanzable estas llamadas no fallan: se quedan
        // colgadas, y la app se quedaba en la ruedecita para siempre.
        const { data: sessionData } = await conTiempoLimite(
          supabase.auth.getSession(), ESPERA_MAX_CARGA_MS, "El servidor está tardando demasiado."
        );
        sesionAlCargar = !!(sessionData && sessionData.session);
        setUser(usuarioFromSession(sessionData && sessionData.session));
        await conTiempoLimite(cargarDatosApp(), ESPERA_MAX_CARGA_MS, "El servidor está tardando demasiado.");
        cargado = true;
        setReady(true);
      } catch (err) {
        setLoadError(mensajeDeCarga(err));
        setReady(true);
      }
    })();

    // Si la carga inicial ocurrió sin sesión (primer acceso en un navegador
    // nuevo), preguntas/rachas/flashcards se piden como "anon" y
    // vuelven vacíos en cuanto RLS exige autenticación. En cuanto el login o
    // el registro concede una sesión, se recargan ya autenticados.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(usuarioFromSession(session));
      const haySesion = !!session;
      if (cargado && haySesion && !sesionAlCargar) {
        sesionAlCargar = true;
        cargarDatosApp().catch((err) => console.error("No se pudieron recargar los datos tras iniciar sesión:", err));
      }
      if (!haySesion) sesionAlCargar = false;
    });
    return () => { sub.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!user) return;
    let activo = true;
    const cutoffIso = () => new Date(Date.now() - DUELO_ESPERA_MAX_MS).toISOString();

    const cargarEsperando = async () => {
      const { data } = await supabase
        .from("duelos")
        .select("id, jugador1, created_at")
        .eq("estado", "esperando")
        .is("jugador2", null)
        .neq("jugador1", user.name)
        .gte("created_at", cutoffIso())
        .order("created_at", { ascending: true })
        .limit(1);
      if (activo) setDueloEsperando((data && data[0]) || null);
    };
    cargarEsperando();

    const channel = supabase
      .channel("duelos-lobby")
      .on("postgres_changes", { event: "*", schema: "public", table: "duelos" }, (payload) => {
        const fila = payload.eventType === "DELETE" ? payload.old : payload.new;
        if (!fila) return;
        if (payload.eventType === "INSERT" && fila.estado === "esperando" && fila.jugador1 !== user.name) {
          setDueloEsperando(fila);
        } else if (payload.eventType === "UPDATE" && fila.estado !== "esperando") {
          setDueloEsperando((prev) => (prev && prev.id === fila.id ? null : prev));
        } else if (payload.eventType === "DELETE") {
          setDueloEsperando((prev) => (prev && prev.id === fila.id ? null : prev));
        }
      })
      .subscribe();

    return () => { activo = false; supabase.removeChannel(channel); };
  }, [user && user.name]);

  useEffect(() => {
    if (!user) return;
    const canal = supabase.channel("presencia-global", {
      config: { presence: { key: user.name } },
    });
    canal
      .on("presence", { event: "sync" }, () => {
        setEnLinea(Object.keys(canal.presenceState()).length);
      })
      .subscribe(async (estado) => {
        if (estado === "SUBSCRIBED") await canal.track({ desde: new Date().toISOString() });
      });
    return () => { supabase.removeChannel(canal); };
  }, [user && user.name]);

  useEffect(() => {
    if (!user) return;
    let activo = true;

    // Lo pendiente de subir se superpone a lo que venga del servidor: si se
    // recargó la app sin red, allí todavía no consta nada de esas respuestas
    // y la pantalla debe seguir contándolas.
    const mezclar = (filas, pendientesTabla, campo) => {
      const pend = Object.values(pendientesTabla || {});
      if (pend.length === 0) return filas;
      const claves = new Set(pend.map((f) => f[campo]));
      return [...filas.filter((f) => !claves.has(f[campo])), ...pend];
    };

    const sincronizar = async () => {
      let cola = leerCola(user.name);
      if (contarCola(cola) === 0) return;
      for (const { tabla, claveFila, fila } of filasPendientes(cola)) {
        let subida = true;
        try {
          const { data, error } = await supabase.from(tabla).upsert(fila, { onConflict: CONFLICTO[tabla] }).select();
          if (error) throw error;
          if (activo && data && data[0]) aplicarFilaServidor(tabla, data[0]);
        } catch (err) {
          // Sigue sin red: lo que quede espera al próximo intento.
          if (esFalloDeRed(err)) { subida = false; }
          // El servidor la rechaza (permisos, datos): insistir no va a
          // arreglarlo y dejarla ahí bloquearía la cola para siempre.
          else console.error("No se pudo subir un pendiente de " + tabla + ":", err);
        }
        if (!subida) break;
        cola = sinFila(cola, tabla, claveFila);
        escribirCola(user.name, cola);
      }
      if (activo) setPendientes(cola);
    };

    (async () => {
      // Igual que arriba: las cuatro son independientes entre sí.
      // 90 días: es lo que cubre la pantalla de estadísticas. Traerlo todo
      // crecería sin techo y no se usa para nada.
      const desde = new Date(Date.now() - 90 * 86400000).toISOString();
      const [fRes, favRes, progresoRes, preguntasProgresoRes, repasosRes] = await Promise.all([
        // Por páginas: el servidor corta en 1000 filas sin avisar (ver
        // `leerTodasLasPaginas`). El orden es la clave única de cada tabla
        // dentro de un mismo usuario.
        leerTodasLasPaginas(() => supabase.from("fallos").select("*").eq("name", user.name), "pregunta_id"),
        leerTodasLasPaginas(() => supabase.from("favoritos").select("*").eq("name", user.name), "pregunta_id"),
        leerTodasLasPaginas(() => supabase.from("flashcards_progreso").select("*").eq("name", user.name), "flashcard_id"),
        leerTodasLasPaginas(() => supabase.from("preguntas_progreso").select("*").eq("name", user.name), "pregunta_id"),
        // `flashcard_id` y `calidad` son para la cuadrícula de Estadísticas (colorear
        // cada tarjeta por el último botón pulsado); van en la misma consulta, así
        // que no cuestan otra ida y vuelta. Esta es la que pasó de 1000 primero.
        leerTodasLasPaginas(() => supabase.from("flashcards_repasos").select("id, flashcard_id, calidad, acierto, intervalo_antes, creado_en").eq("name", user.name).gte("creado_en", desde), "id"),
      ]);
      for (const [tabla, res] of [["fallos", fRes], ["favoritos", favRes], ["flashcards_progreso", progresoRes], ["flashcards_repasos", repasosRes]]) {
        if (res.error) console.error(`No se pudo cargar ${tabla}:`, res.error.message);
      }
      if (preguntasProgresoRes.error) console.error("No se pudo cargar preguntas_progreso:", preguntasProgresoRes.error.message);
      if (!activo) return;
      const cola = leerCola(user.name);
      setPendientes(cola);
      setFallos(mezclar(fRes.data || [], cola.fallos, "pregunta_id"));
      setFavoritos(favRes.data || []);
      setFlashcardsProgreso(mezclar(progresoRes.data || [], cola.flashcards_progreso, "flashcard_id"));
      setPreguntasProgreso(mezclar(preguntasProgresoRes.data || [], cola.preguntas_progreso, "pregunta_id"));
      // La tabla de repasos puede no existir todavía (hay que ejecutar
      // supabase-flashcards-repasos.sql): sin ella, sin curva, y ya está.
      setRepasosFlashcards([...(repasosRes.data || []), ...Object.values(cola.flashcards_repasos || {})]);
      if (cola.rachas) setRachas((prev) => [...prev.filter((r) => r.name !== cola.rachas.name), cola.rachas]);
      // Se sincroniza aquí y no en su propio efecto para que no compita con
      // la carga de arriba: subir primero y que luego la carga pisara el
      // resultado con lo que el servidor tenía antes sería una carrera.
      await sincronizar();
    })();

    window.addEventListener("online", sincronizar);
    return () => { activo = false; window.removeEventListener("online", sincronizar); };
  }, [user && user.name]);

  const unirseAlDueloEnEspera = () => {
    setSection("duelo");
    setAutoUnirseDuelo(true);
  };

  useEffect(() => {
    const channel = supabase
      .channel("rachas-vivo")
      .on("postgres_changes", { event: "*", schema: "public", table: "rachas" }, (payload) => {
        const fila = payload.eventType === "DELETE" ? payload.old : payload.new;
        if (!fila) return;
        if (payload.eventType === "DELETE") {
          setRachas((prev) => prev.filter((r) => r.name !== fila.name));
        } else {
          setRachas((prev) => [...prev.filter((r) => r.name !== fila.name), fila]);
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // Un aviso de conexión deja de ser cierto en cuanto vuelve la red, así que
  // se retira solo: tenerlo ahí diría que sigues sin cobertura cuando ya la
  // tienes. Lo que NO arregla reconectar (permisos, una tabla que falta) se
  // queda hasta que una escritura salga bien o se recargue. Y si al volver la
  // red la siguiente escritura falla otra vez, el aviso vuelve a aparecer por
  // su cuenta, que es justo lo que se pidió.
  useEffect(() => {
    const alVolverLaRed = () => setAviso((actual) => (actual && actual.red ? null : actual));
    window.addEventListener("online", alVolverLaRed);
    return () => window.removeEventListener("online", alVolverLaRed);
  }, []);

  // Pasar de página como en Instagram: la página sigue al dedo (o a los dos
  // dedos del trackpad), y al soltar sale por un lado y entra la vecina por
  // el otro. Se mueve el <main> tocando su estilo directamente, sin estado de
  // React, porque un re-render por cada evento de movimiento no va fluido.
  // Fuera de la animación el transform se BORRA (no se deja a 0): un
  // transform en un antepasado convierte en relativo todo lo `fixed` de
  // dentro (la celebración del duelo, el encuentro…).
  const SALIDA_MS = 170;
  const ENTRADA_MS = 300;
  const transicionA = (nueva, dir) => {
    const el = mainRef.current;
    const actual = seccionRef.current;
    if (!nueva || nueva === actual) return;
    const sinMovimiento = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!el || animandoRef.current || sinMovimiento) {
      scrollPorSeccion.current[actual] = window.scrollY;
      flushSync(() => setSection(nueva));
      window.scrollTo(0, scrollPorSeccion.current[nueva] || 0);
      return;
    }
    animandoRef.current = true;
    const ancho = el.offsetWidth || window.innerWidth;
    // Pase lo que pase, la página no se puede quedar fuera de la pantalla:
    // si algo de en medio lanza, o un temporizador llega tarde, se suelta
    // todo y se queda en su sitio. Antes, un fallo entre la salida y la
    // entrada dejaba el <main> desplazado un ancho entero (la página "en
    // blanco") y `animandoRef` en true, que bloqueaba todos los gestos.
    const soltarTodo = () => {
      el.style.transition = "";
      el.style.transform = "";
      animandoRef.current = false;
    };
    const salvavidas = setTimeout(soltarTodo, SALIDA_MS + ENTRADA_MS + 600);
    el.style.transition = `transform ${SALIDA_MS}ms cubic-bezier(.4,0,.9,.6)`;
    el.style.transform = `translateX(${-dir * ancho}px)`;
    setTimeout(() => {
      try {
        el.style.transition = "none";
        el.style.transform = `translateX(${dir * ancho}px)`;
        // Síncrono: la página nueva tiene que estar ya dibujada fuera de la
        // pantalla antes de empezar a entrar, o entraría la vieja.
        scrollPorSeccion.current[actual] = window.scrollY;
        flushSync(() => setSection(nueva));
        window.scrollTo(0, scrollPorSeccion.current[nueva] || 0);
        void el.offsetWidth;
        el.style.transition = `transform ${ENTRADA_MS}ms cubic-bezier(.22,1,.36,1)`;
        el.style.transform = "translateX(0px)";
        setTimeout(() => { clearTimeout(salvavidas); soltarTodo(); }, ENTRADA_MS + 40);
      } catch (err) {
        clearTimeout(salvavidas);
        soltarTodo();
        setSection(nueva);
        throw err;
      }
    }, SALIDA_MS);
  };
  // Pulsar una pestaña también desliza, hacia el lado en que está.
  // Pulsar la pestaña en la que YA estás te saca de donde estés metido y te
  // lleva al menú de esa sección, como el botón de inicio de X o Twitter. Nada
  // se pierde: la tirada se guarda con cada respuesta (queda como "Te quedaste
  // a medias"), cada tarjeta de un repaso se guardó al puntuarla, y un duelo
  // en espera se cancela al desmontarse. Lo único que no se puede deshacer
  // tan fácil es abandonar un combate en curso contra otra persona, y ahí se
  // pregunta antes.
  const reiniciarSeccion = (id) => {
    if (id === "duelo" && document.querySelector('[data-pestana="duelo"] [data-sin-deslizar]')) {
      if (!window.confirm("Hay un duelo en marcha. ¿Salir de él?")) return;
    }
    scrollPorSeccion.current[id] = 0;
    setReinicios((r) => ({ ...r, [id]: (r[id] || 0) + 1 }));
    window.scrollTo(0, 0);
  };
  const irASeccion = (nueva) => {
    // Mientras la página sale (170 ms) `seccionRef` aún es la vieja: un toque ahí
    // no es "volver al inicio" sino un tercero a mitad de la animación, y
    // reiniciar esa sección mientras el temporizador ya la está cambiando
    // dejaría la app en una pestaña que acabas de abandonar.
    if (nueva === seccionRef.current) { if (!animandoRef.current) reiniciarSeccion(nueva); return; }
    const i = ORDEN_PESTANAS.indexOf(seccionRef.current);
    const j = ORDEN_PESTANAS.indexOf(nueva);
    if (i === -1 || j === -1) { setSection(nueva); return; }
    transicionA(nueva, j > i ? 1 : -1);
  };

  // Gestos: dedo, trackpad y flechas. No actúan encima de nada marcado con
  // data-sin-deslizar (una tirada, un repaso de tarjetas, un duelo, las
  // pantallas completas y los paneles): ahí un roce cambiaría de pestaña y se
  // llevaría por delante lo que estás haciendo.
  useEffect(() => {
    if (!user) return undefined;
    // Lo que está en una pestaña escondida no cuenta: una tirada a medias en
    // Exámenes no puede bloquear los gestos cuando estás en Estadísticas.
    const bloqueado = () => animandoRef.current || [...document.querySelectorAll("[data-sin-deslizar]")].some((n) => !n.closest("[hidden]"));
    const editable = (el) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
    // Lo que ya se desplaza de lado (una fila de chips) se queda su gesto.
    const scrollLateral = (el) => {
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
      }
      return false;
    };
    const vecinas = () => {
      const i = ORDEN_PESTANAS.indexOf(seccionRef.current);
      return { i, hayAnterior: i > 0, haySiguiente: i >= 0 && i < ORDEN_PESTANAS.length - 1 };
    };
    // El "volver a su sitio" deja un temporizador que limpia el estilo al
    // acabar. Si mientras tanto empieza otro gesto, ese temporizador le
    // borraba el desplazamiento a mitad: la página daba un salto atrás. Se
    // cancela en cuanto la página vuelve a moverse.
    let volverTimer = null;
    const mostrar = (dx) => {
      const el = mainRef.current;
      if (!el || animandoRef.current) return;
      clearTimeout(volverTimer);
      const { hayAnterior, haySiguiente } = vecinas();
      el.style.transition = "none";
      el.style.transform = `translateX(${conResistencia(dx, hayAnterior, haySiguiente)}px)`;
    };
    const volver = () => {
      const el = mainRef.current;
      if (!el) return;
      if (animandoRef.current) return;
      el.style.transition = "transform 260ms cubic-bezier(.22,1,.36,1)";
      el.style.transform = "translateX(0px)";
      clearTimeout(volverTimer);
      volverTimer = setTimeout(() => { if (!animandoRef.current) { el.style.transition = ""; el.style.transform = ""; } }, 300);
    };
    const soltar = (dx, velocidad) => {
      const el = mainRef.current;
      const { i, hayAnterior, haySiguiente } = vecinas();
      const paso = decidirPaso({ dx, velocidad, ancho: (el && el.offsetWidth) || window.innerWidth, hayAnterior, haySiguiente });
      if (paso) transicionA(ORDEN_PESTANAS[i + paso], paso);
      else volver();
    };

    const alTeclear = (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (editable(document.activeElement) || bloqueado()) return;
      e.preventDefault();
      const { i, hayAnterior, haySiguiente } = vecinas();
      const paso = e.key === "ArrowRight" ? 1 : -1;
      if ((paso === 1 && haySiguiente) || (paso === -1 && hayAnterior)) transicionA(ORDEN_PESTANAS[i + paso], paso);
    };

    // Dedo. El gesto se decide en los primeros 10 px: si es más lateral que
    // vertical, la página es tuya y se cancela el desplazamiento; si no, es
    // desplazar la página y no se toca. Un pulsado largo (arrastrar un mazo)
    // tarda más de 300 ms en moverse y tampoco cuenta.
    let toque = null;
    const alTocar = (e) => {
      toque = null;
      if (e.touches.length !== 1 || bloqueado() || editable(e.target) || scrollLateral(e.target)) return;
      const t = e.touches[0];
      toque = { x: t.clientX, y: t.clientY, cuando: Date.now(), modo: null, dx: 0, ultX: t.clientX, ultT: Date.now(), vel: 0 };
    };
    const alMover = (e) => {
      if (!toque) return;
      const t = e.touches[0];
      const dx = t.clientX - toque.x;
      const dy = t.clientY - toque.y;
      if (toque.modo === null) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Date.now() - toque.cuando > 300) { toque = null; return; }
        if (Math.abs(dx) > Math.abs(dy) * 1.2) toque.modo = "lado";
        else { toque = null; return; }
      }
      e.preventDefault();
      const ahora = Date.now();
      if (ahora > toque.ultT) toque.vel = (t.clientX - toque.ultX) / (ahora - toque.ultT);
      toque.ultX = t.clientX; toque.ultT = ahora; toque.dx = dx;
      mostrar(dx);
    };
    const alSoltar = () => {
      if (!toque) return;
      const { modo, dx, vel, ultT } = toque;
      toque = null;
      if (modo !== "lado") return;
      soltar(dx, Date.now() - ultT > 80 ? 0 : vel);
    };

    // Trackpad: dos dedos de lado llegan como eventos de rueda con deltaX.
    // Como en las apps nativas: (1) primero se decide el EJE del gesto con
    // los primeros píxeles (`ejeDelGesto`); si es vertical no se toca nada
    // hasta que el trackpad se calle; (2) si es lateral, la página sigue a
    // los dedos y pasa en cuanto la llevas `umbralTrackpad`; (3) tras pasar,
    // se ignora todo lo que llegue hasta que el trackpad se calle — la
    // inercia sigue mandando eventos casi un segundo después de levantar los
    // dedos y, sin esto, arrancaba otro paso "cuando le daba la gana";
    // (4) si se calla sin llegar al umbral, la página vuelve a su sitio.
    // El umbral es corto (ver `umbralTrackpad`): tiene que cruzarse mientras
    // los dedos se mueven, no con la cola de la inercia.
    // Lo que se probó y NO vale: decidir "al soltar" mirando cuándo decaen los
    // empujones — cualquier frenazo natural a mitad de gesto parecía soltar.
    let rueda = null;
    let tragando = false;
    let tragarTimer = null;
    let finTimer = null;
    // La página se mueve como mucho una vez por fotograma: el trackpad puede
    // mandar varios eventos entre dos fotogramas y moverla en cada uno solo
    // añade saltitos.
    let pendiente = null;
    let marco = 0;
    const mostrarEnFotograma = (dx) => {
      pendiente = dx;
      if (!marco) marco = requestAnimationFrame(() => { marco = 0; if (pendiente !== null) mostrar(pendiente); pendiente = null; });
    };
    const cancelarFotograma = () => { if (marco) cancelAnimationFrame(marco); marco = 0; pendiente = null; };
    const tragarHastaSilencio = () => {
      tragando = true;
      clearTimeout(tragarTimer);
      tragarTimer = setTimeout(() => { tragando = false; }, 250);
    };
    const finDeRueda = () => {
      const r = rueda;
      rueda = null;
      cancelarFotograma();
      if (r && r.eje === "lado") { anotarRueda({ accion: "vuelve", dx: Math.round(-r.sx) }); volver(); }
    };
    const alRueda = (e) => {
      if (e.ctrlKey) return; // pellizco para hacer zoom
      const k = e.deltaMode === 1 ? 16 : 1;
      const deltaX = e.deltaX * k;
      const deltaY = e.deltaY * k;
      anotarRueda({ dX: Math.round(deltaX), dY: Math.round(deltaY), modo: e.deltaMode, cancelable: e.cancelable, tragando });
      if (tragando) {
        if (Math.abs(deltaX) > Math.abs(deltaY)) e.preventDefault();
        tragarHastaSilencio();
        return;
      }
      if (!rueda) {
        if (bloqueado() || scrollLateral(e.target)) { anotarRueda({ accion: "bloqueado" }); return; }
        rueda = { sx: 0, sy: 0, eje: null };
      }
      clearTimeout(finTimer);
      finTimer = setTimeout(finDeRueda, 150);
      rueda.sx += deltaX;
      rueda.sy += deltaY;
      if (rueda.eje === null) {
        rueda.eje = ejeDelGesto(rueda.sx, rueda.sy);
        if (rueda.eje) anotarRueda({ accion: "eje " + rueda.eje });
      }
      if (rueda.eje !== "lado") return;
      e.preventDefault();
      const dx = -rueda.sx;
      const el = mainRef.current;
      const ancho = (el && el.offsetWidth) || window.innerWidth;
      const { i, hayAnterior, haySiguiente } = vecinas();
      const paso = dx < 0 ? 1 : -1;
      const hayVecina = paso === 1 ? haySiguiente : hayAnterior;
      if (hayVecina && Math.abs(dx) >= umbralTrackpad(ancho)) {
        clearTimeout(finTimer);
        cancelarFotograma();
        anotarRueda({ accion: "pasa", dx: Math.round(dx) });
        rueda = null;
        tragarHastaSilencio();
        transicionA(ORDEN_PESTANAS[i + paso], paso);
        return;
      }
      mostrarEnFotograma(dx);
    };

    window.addEventListener("keydown", alTeclear);
    window.addEventListener("touchstart", alTocar, { passive: true });
    window.addEventListener("touchmove", alMover, { passive: false });
    window.addEventListener("touchend", alSoltar, { passive: true });
    window.addEventListener("touchcancel", alSoltar, { passive: true });
    window.addEventListener("wheel", alRueda, { passive: false });
    return () => {
      cancelarFotograma();
      clearTimeout(volverTimer);
      clearTimeout(finTimer);
      clearTimeout(tragarTimer);
      window.removeEventListener("keydown", alTeclear);
      window.removeEventListener("touchstart", alTocar);
      window.removeEventListener("touchmove", alMover);
      window.removeEventListener("touchend", alSoltar);
      window.removeEventListener("touchcancel", alSoltar);
      window.removeEventListener("wheel", alRueda);
    };
  }, [user]);

  const validarUsuario = (username) => {
    const limpio = (username || "").trim();
    if (!limpio) return "Escribe un nombre de usuario.";
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(limpio)) return "El usuario debe tener entre 3 y 20 letras, números o _ (sin espacios ni acentos).";
    return null;
  };

  const handleLogin = async (username, password) => {
    const errorUsuario = validarUsuario(username);
    if (errorUsuario) return { error: errorUsuario };
    if (!password) return { error: "Escribe tu contraseña." };
    try {
      // Sin límite de tiempo, un servidor que no contesta deja el botón
      // girando para siempre: por fuera es "le doy a entrar y no pasa nada".
      const { error } = await conTiempoLimite(
        supabase.auth.signInWithPassword({ email: emailDeUsuario(username), password }),
        ESPERA_MAX_CARGA_MS,
        "El servidor está tardando demasiado."
      );
      if (error) return { error: "Usuario o contraseña incorrectos." };
      return { error: null };
    } catch (err) {
      return { error: mensajeDeCarga(err) };
    }
  };

  // El alta no la hace el navegador: la pide a api/registro.js, que es quien
  // comprueba el código de invitación y crea la cuenta con la service_role
  // key. Validar el código aquí no serviría de nada, porque este fichero se
  // descarga entero en el navegador de quien entre.
  const handleSignup = async (username, password, codigo) => {
    const errorUsuario = validarUsuario(username);
    if (errorUsuario) return { error: errorUsuario };
    if (!password || password.length < 6) return { error: "La contraseña debe tener al menos 6 caracteres." };
    if (!codigo || !codigo.trim()) return { error: "Escribe el código de invitación." };
    const limpio = username.trim();
    let respuesta;
    try {
      respuesta = await conTiempoLimite(
        fetch("/api/registro", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ usuario: limpio, password, codigo: codigo.trim() }),
        }),
        ESPERA_MAX_CARGA_MS,
        "El servidor está tardando demasiado."
      );
    } catch (err) {
      return { error: mensajeDeCarga(err) };
    }
    let datos = null;
    try { datos = await respuesta.json(); } catch {}
    if (!respuesta.ok) return { error: (datos && datos.error) || "No se pudo crear la cuenta." };
    // La cuenta ya existe pero sin sesión (la creó el servidor), así que
    // entramos directamente. Si por lo que sea fallara, AuthScreen enseña el
    // "Cuenta creada, ya puedes entrar" de siempre.
    try {
      await conTiempoLimite(
        supabase.auth.signInWithPassword({ email: emailDeUsuario(limpio), password }),
        ESPERA_MAX_CARGA_MS,
        "El servidor está tardando demasiado."
      );
    } catch {
      // La cuenta ya existe; AuthScreen enseña "Cuenta creada, ya puedes entrar".
    }
    return { error: null };
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  // Las tres del banco van por `escribir` como las demás: eran `await`
  // pelados, así que un servidor mudo dejaba el botón de guardar girando sin
  // plazo ni mensaje. Solo las usa el admin, pero el fallo es el mismo.
  const addQuestion = async (q) => {
    const { ok, data } = await escribir(
      "Añadir la pregunta",
      supabase
        .from("preguntas")
        .insert([{
          curso: q.curso, tema: q.tema, pregunta: q.pregunta,
          opciones: q.opciones, correcta: q.correcta, explicacion: q.explicacion,
          inventada: !!q.inventada,
        }])
        .select()
    );
    // La copia local del banco deja de ser fiel en cuanto el admin lo toca.
    if (ok && data && data[0]) { setQuestions((prev) => [...prev, data[0]]); borrarPreguntasCache(); }
    return ok;
  };

  const updateQuestion = async (id, q) => {
    const { ok, data } = await escribir(
      "Guardar los cambios de la pregunta",
      supabase
        .from("preguntas")
        .update({
          curso: q.curso, tema: q.tema, pregunta: q.pregunta,
          opciones: q.opciones, correcta: q.correcta, explicacion: q.explicacion
        })
        .eq("id", id)
        .select()
    );
    if (ok && data && data[0]) {
      setQuestions((prev) => prev.map((p) => (p.id === id ? data[0] : p)));
      borrarPreguntasCache();
    }
    return ok;
  };

  const deleteQuestion = async (id) => {
    const { ok } = await escribir("Borrar la pregunta", supabase.from("preguntas").delete().eq("id", id));
    if (ok) { setQuestions((prev) => prev.filter((p) => p.id !== id)); borrarPreguntasCache(); }
    return ok;
  };

  const registrarAcierto = async (correcto) => {
    const actual = rachas.find((r) => r.name === user.name);
    const vivoPrevio = actual ? (actual.racha_actual || 0) : 0;
    const recordPrevio = actual ? (actual.racha_record || 0) : 0;
    const nuevoVivo = correcto ? vivoPrevio + 1 : 0;
    const nuevoRecord = Math.max(recordPrevio, nuevoVivo);
    try {
      const cambios = { name: user.name, racha_actual: nuevoVivo, racha_record: nuevoRecord };
      const { data, error } = await supabase.from("rachas").upsert(cambios, { onConflict: "name" }).select();
      if (error) throw error;
      if (data && data[0]) setRachas((prev) => [...prev.filter((r) => r.name !== user.name), data[0]]);
    } catch (err) {
      if (!esFalloDeRed(err)) { console.error("No se pudo guardar la racha:", err); return; }
      const fila = { ...(actual || {}), name: user.name, racha_actual: nuevoVivo, racha_record: nuevoRecord };
      setRachas((prev) => [...prev.filter((r) => r.name !== user.name), fila]);
      encolar("rachas", "rachas", fila);
    }
  };

  const registrarResultadoDuelo = async (gano) => {
    const actual = rachas.find((r) => r.name === user.name);
    const vivoPrevio = actual ? (actual.racha_duelo_actual || 0) : 0;
    const recordPrevio = actual ? (actual.racha_duelos_record || 0) : 0;
    const nuevoVivo = gano ? vivoPrevio + 1 : 0;
    const nuevoRecord = Math.max(recordPrevio, nuevoVivo);
    try {
      const { data, error } = await supabase
        .from("rachas")
        .upsert({ name: user.name, racha_duelo_actual: nuevoVivo, racha_duelos_record: nuevoRecord }, { onConflict: "name" })
        .select();
      if (error) { console.error("No se pudo guardar la racha de duelos:", error.message); return; }
      if (data && data[0]) {
        setRachas((prev) => [...prev.filter((r) => r.name !== user.name), data[0]]);
      }
    } catch (err) {
      console.error("No se pudo guardar la racha de duelos:", err);
    }
  };

  const registrarProgresoDiario = async (correcto) => {
    const actual = rachas.find((r) => r.name === user.name);
    const hoy = new Date().toISOString().slice(0, 10);
    const lunes = lunesDeLaSemana(new Date());
    const totalRespondidasPrevio = actual ? (actual.total_respondidas || 0) : 0;
    const totalCorrectasPrevio = actual ? (actual.total_correctas || 0) : 0;
    const fechaCorrectasHoy = actual ? actual.fecha_correctas_hoy : null;
    const correctasHoyPrevias = fechaCorrectasHoy === hoy ? (actual ? (actual.correctas_hoy || 0) : 0) : 0;
    const semanaGuardada = actual ? actual.semana_actual : null;
    const correctasSemanaPrevias = semanaGuardada === lunes ? (actual ? (actual.correctas_semana || 0) : 0) : 0;

    const payload = { name: user.name, total_respondidas: totalRespondidasPrevio + 1 };

    if (correcto) {
      const nuevasCorrectasHoy = correctasHoyPrevias + 1;
      const nuevoTotalCorrectas = totalCorrectasPrevio + 1;
      payload.total_correctas = nuevoTotalCorrectas;
      payload.correctas_hoy = nuevasCorrectasHoy;
      payload.fecha_correctas_hoy = hoy;
      payload.correctas_semana = correctasSemanaPrevias + 1;
      payload.semana_actual = lunes;

      let nuevaRachaDias = actual ? (actual.racha_dias_actual || 0) : 0;
      let nuevoRecordDias = actual ? (actual.racha_dias_record || 0) : 0;
      const ultimoDia = actual ? actual.ultimo_dia_racha : null;
      if (nuevasCorrectasHoy >= META_DIARIA_RACHA && ultimoDia !== hoy) {
        const ayer = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        nuevaRachaDias = ultimoDia === ayer ? nuevaRachaDias + 1 : 1;
        nuevoRecordDias = Math.max(nuevoRecordDias, nuevaRachaDias);
        payload.racha_dias_actual = nuevaRachaDias;
        payload.racha_dias_record = nuevoRecordDias;
        payload.ultimo_dia_racha = hoy;
      }

      const insigniaPrevia = insigniaActual(totalCorrectasPrevio);
      const insigniaNueva = insigniaActual(nuevoTotalCorrectas);
      if (insigniaNueva && (!insigniaPrevia || insigniaPrevia.id !== insigniaNueva.id)) {
        setInsigniaDesbloqueada(insigniaNueva);
      }
    }

    try {
      const { data, error } = await supabase.from("rachas").upsert(payload, { onConflict: "name" }).select();
      if (error) throw error;
      if (data && data[0]) setRachas((prev) => [...prev.filter((r) => r.name !== user.name), data[0]]);
    } catch (err) {
      if (!esFalloDeRed(err)) { console.error("No se pudo guardar el progreso:", err); return; }
      // La fila encolada lleva la fila entera ya calculada, no el trozo que
      // se manda normalmente: al subirla debe quedar completa aunque sea lo
      // único que llegue.
      const fila = { ...(actual || {}), ...payload };
      setRachas((prev) => [...prev.filter((r) => r.name !== user.name), fila]);
      encolar("rachas", "rachas", fila);
    }
  };

  const girarRuleta = async () => {
    const actual = rachas.find((r) => r.name === user.name);
    const hoy = new Date().toISOString().slice(0, 10);
    try {
      const { data, error } = await supabase
        .from("rachas")
        .upsert({ name: user.name, ultimo_giro_ruleta: hoy }, { onConflict: "name" })
        .select();
      if (error) { console.error("No se pudo registrar el giro de la ruleta:", error.message); return; }
      if (data && data[0]) {
        setRachas((prev) => [...prev.filter((r) => r.name !== user.name), data[0]]);
      }
    } catch (err) {
      console.error("No se pudo registrar el giro de la ruleta:", err);
    }
  };

  const encolar = (tabla, claveFila, fila) => {
    setPendientes((prev) => {
      const siguiente = conFila(prev, tabla, claveFila, fila);
      escribirCola(user.name, siguiente);
      return siguiente;
    });
  };

  const aplicarFilaServidor = (tabla, fila) => {
    if (tabla === "fallos") setFallos((p) => [...p.filter((f) => f.pregunta_id !== fila.pregunta_id), fila]);
    else if (tabla === "preguntas_progreso") setPreguntasProgreso((p) => [...p.filter((x) => x.pregunta_id !== fila.pregunta_id), fila]);
    else if (tabla === "flashcards_progreso") setFlashcardsProgreso((p) => [...p.filter((x) => x.flashcard_id !== fila.flashcard_id), fila]);
    else if (tabla === "rachas") setRachas((p) => [...p.filter((r) => r.name !== fila.name), fila]);
  };

  const registrarFallo = async (pregunta) => {
    if (!pregunta || !pregunta.id) return;
    const previa = fallos.find((f) => f.pregunta_id === pregunta.id);
    const nuevasVeces = (previa ? previa.veces : 0) + 1;
    const fila = { name: user.name, pregunta_id: pregunta.id, veces: nuevasVeces, updated_at: new Date().toISOString() };
    try {
      const { data, error } = await supabase.from("fallos").upsert(fila, { onConflict: "name,pregunta_id" }).select();
      if (error) throw error;
      if (data && data[0]) setFallos((prev) => [...prev.filter((f) => f.pregunta_id !== pregunta.id), data[0]]);
    } catch (err) {
      if (!esFalloDeRed(err)) { console.error("No se pudo guardar el fallo:", err); return; }
      // Sin red: la app sigue contando bien y la fila se sube al reconectar.
      setFallos((prev) => [...prev.filter((f) => f.pregunta_id !== pregunta.id), fila]);
      encolar("fallos", pregunta.id, fila);
    }
  };

  const registrarProgresoPregunta = async (pregunta, correcta) => {
    if (!pregunta || !pregunta.id) return;
    const previa = preguntasProgreso.find((p) => p.pregunta_id === pregunta.id);
    const nuevasVeces = (previa ? previa.veces : 0) + 1;
    const acertada = (previa && previa.acertada) || !!correcta;
    const fila = { name: user.name, pregunta_id: pregunta.id, veces: nuevasVeces, acertada, updated_at: new Date().toISOString() };
    try {
      const { data, error } = await supabase.from("preguntas_progreso").upsert(fila, { onConflict: "name,pregunta_id" }).select();
      if (error) throw error;
      if (data && data[0]) setPreguntasProgreso((prev) => [...prev.filter((p) => p.pregunta_id !== pregunta.id), data[0]]);
    } catch (err) {
      if (!esFalloDeRed(err)) { console.error("No se pudo guardar el progreso de la pregunta:", err); return; }
      setPreguntasProgreso((prev) => [...prev.filter((p) => p.pregunta_id !== pregunta.id), fila]);
      encolar("preguntas_progreso", pregunta.id, fila);
    }
  };

  // Toda escritura que la pantalla espera pasa por aquí, y resuelve SIEMPRE.
  // Arregla de una vez dos cosas que el usuario sufrió por separado:
  //  - una petición sin respuesta dejaba el botón en "Guardando..." para
  //    siempre (reproducido en un navegador: sin `conTiempoLimite` no hay nada
  //    que corte, porque supabase-js no trae plazo propio);
  //  - un rechazo del servidor se tragaba en un `if (!error)` y no se contaba
  //    a nadie, que es exactamente "la estrella no se pone amarilla".
  // El aviso dice qué se estaba intentando y de quién es el problema.
  // `espera` y `avisarEspera` solo los cambia la subida de imágenes de los
  // apuntes: una imagen de medio mega tarda más que una fila, y su panel ya
  // dice él mismo "Subiendo 1 de 3…", así que el cartel de arriba sobra.
  const escribir = async (queIba, consulta, { espera = ESPERA_MAX_ESCRITURA_MS, avisarEspera = true } = {}) => {
    // A los 3 s se dice que sigue en marcha. Sin esto, una escritura lenta son
    // diez segundos de botón gris sin una palabra, que por fuera es idéntico a
    // que la app se haya colgado. Va aquí y no en cada botón porque `escribir`
    // es el único sitio por donde pasan todas las escrituras.
    const relojAviso = avisarEspera
      ? setTimeout(
          () => setAviso({ texto: mensajeDeEspera(queIba), red: false, esperando: true }),
          ESPERA_AVISO_ESCRITURA_MS
        )
      : null;
    try {
      const res = await conTiempoLimite(
        Promise.resolve(consulta),
        espera,
        "El servidor está tardando demasiado"
      );
      if (res && res.error) throw res.error;
      // Si esto ha salido bien, el aviso que hubiera ya no describe nada: es
      // el "se quita el mensaje si funciona" sin tener que recargar. La forma
      // funcional devuelve el mismo valor cuando no hay aviso, así que React
      // no vuelve a dibujar el árbol entero en cada escritura.
      setAviso((actual) => (actual ? null : actual));
      return { ok: true, data: res && res.data };
    } catch (err) {
      console.error(queIba, err);
      setAviso({ texto: mensajeDeEscritura(err, queIba), red: esFalloDeRed(err) });
      return { ok: false, error: err };
    } finally {
      if (relojAviso) clearTimeout(relojAviso);
    }
  };

  const toggleFavorito = async (pregunta) => {
    if (!pregunta || !pregunta.id) return;
    const esFavorita = favoritos.some((f) => f.pregunta_id === pregunta.id);
    if (esFavorita) {
      const { ok } = await escribir(
        "Quitar de favoritas",
        supabase.from("favoritos").delete().eq("name", user.name).eq("pregunta_id", pregunta.id)
      );
      if (ok) setFavoritos((prev) => prev.filter((f) => f.pregunta_id !== pregunta.id));
    } else {
      const { ok, data } = await escribir(
        "Guardar en favoritas",
        supabase.from("favoritos").insert([{ name: user.name, pregunta_id: pregunta.id }]).select()
      );
      // `select()` puede volver vacío si la política de lectura no deja releer
      // la fila recién escrita; la estrella se enciende igual, porque guardar
      // sí funcionó.
      if (ok) setFavoritos((prev) => [...prev, (data && data[0]) || { name: user.name, pregunta_id: pregunta.id }]);
    }
  };

  const registrarRepasoFlashcard = async (flashcardId, calidad) => {
    if (!flashcardId || !user) return;
    const previo = flashcardsProgreso.find((p) => p.flashcard_id === flashcardId);
    const nuevo = calcularSM2(previo, calidad);
    const fila = { name: user.name, flashcard_id: flashcardId, ...nuevo };

    // Una fila por repaso, para poder dibujar la retención. El progreso de la
    // tarjeta se sobrescribe; esto no, se acumula.
    const anotacion = {
      id: (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : String(Date.now()) + Math.random(),
      name: user.name,
      flashcard_id: flashcardId,
      calidad,
      acierto: calidad >= 3,
      intervalo_antes: (previo && previo.intervalo_dias) || 0,
      creado_en: new Date().toISOString(),
    };
    setRepasosFlashcards((prev) => [...prev, anotacion]);
    // El progreso se aplica EN LOCAL antes de escribir, y no al volver la
    // respuesta. Dos motivos: la pantalla no tiene por qué esperar a Supabase
    // para pasar de tarjeta, y lo que se marca "Otra vez" vuelve dentro de la
    // misma sesión — si la copia local aún no se hubiera enterado, ese segundo
    // repaso calcularía el intervalo desde el estado de antes de fallar y la
    // tarjeta se iría a un mes en vez de quedarse en el primer peldaño.
    setFlashcardsProgreso((prev) => [...prev.filter((p) => p.flashcard_id !== flashcardId), fila]);
    // Las DOS escrituras llevan plazo. Sin él, una petición que no contesta no
    // falla nunca: supabase-js no trae plazo propio, así que el `await` de
    // abajo se quedaba esperando para siempre y con él la sesión entera — era
    // el "se queda pillado en una y no avanza". Reproducido en un navegador
    // con el servidor mudo, y comprobado después con `tests/repaso-no-se-atasca.mjs`.
    conTiempoLimite(
      Promise.resolve(supabase.from("flashcards_repasos").insert([anotacion])),
      ESPERA_MAX_ESCRITURA_MS,
      "El servidor está tardando demasiado"
    ).then(({ error }) => {
      if (!error) return;
      if (esFalloDeRed(error)) encolar("flashcards_repasos", anotacion.id, anotacion);
      // Si la tabla aún no existe, no se encola: reintentarlo fallaría igual.
      else console.error("No se pudo anotar el repaso:", error.message);
    }).catch((err) => {
      if (esFalloDeRed(err)) encolar("flashcards_repasos", anotacion.id, anotacion);
      else console.error("No se pudo anotar el repaso:", err);
    });

    try {
      const { data, error } = await conTiempoLimite(
        Promise.resolve(supabase.from("flashcards_progreso").upsert(fila, { onConflict: "name,flashcard_id" }).select()),
        ESPERA_MAX_ESCRITURA_MS,
        "El servidor está tardando demasiado"
      );
      if (error) throw error;
      if (data && data[0]) setFlashcardsProgreso((prev) => [...prev.filter((p) => p.flashcard_id !== flashcardId), data[0]]);
    } catch (err) {
      if (!esFalloDeRed(err)) {
        // Un rechazo del servidor (permisos, una columna que falta) ya no se
        // queda en la consola: desde un móvil no hay consola que mirar, y
        // callarlo es lo que hacía parecer que el repaso se guardaba. Y se
        // deshace lo aplicado en local, porque aquí no se ha guardado nada:
        // dejarlo puesto y avisar a la vez diría dos cosas contrarias.
        setFlashcardsProgreso((prev) => (previo
          ? prev.map((p) => (p.flashcard_id === flashcardId ? previo : p))
          : prev.filter((p) => p.flashcard_id !== flashcardId)));
        setAviso({ texto: mensajeDeEscritura(err, "Guardar el repaso de la tarjeta"), red: false });
        return;
      }
      encolar("flashcards_progreso", flashcardId, fila);
    }
  };

  // `f` puede traer frontal/posterior (editar el contenido) y/o mazo (mover
  // esta tarjeta a otro mazo) — solo se actualiza lo que venga.
  const updateFlashcard = async (id, f) => {
    const cambios = {};
    if (f.frontal !== undefined) cambios.frontal = f.frontal;
    if (f.posterior !== undefined) cambios.posterior = f.posterior;
    if (f.mazo !== undefined) cambios.mazo = f.mazo;
    if (f.etiquetas !== undefined) cambios.etiquetas = f.etiquetas;
    // Por `escribir`, que resuelve siempre: si no, "Corregir esta tarjeta" se
    // queda en "Guardando..." para siempre cuando el servidor no contesta.
    const { ok, data } = await escribir(
      "Guardar los cambios de la tarjeta",
      supabase.from("flashcards").update(cambios).eq("id", id).select()
    );
    if (ok && data && data[0]) {
      setFlashcards((prev) => prev.map((p) => (p.id === id ? data[0] : p)));
    }
    return ok;
  };

  const addFlashcard = async (f) => {
    const { ok, data } = await escribir(
      `Añadir la tarjeta a "${f.mazo || "General"}"`,
      supabase
        .from("flashcards")
        .insert([{ mazo: f.mazo || "General", frontal: f.frontal, posterior: f.posterior, etiquetas: f.etiquetas || [] }])
        .select()
    );
    if (ok && data && data[0]) setFlashcards((prev) => [...prev, data[0]]);
    return ok;
  };

  const addFlashcardsBulk = async (mazo, tarjetas, etiquetas) => {
    const filas = tarjetas.map((t) => ({ mazo: mazo || "General", frontal: t.frontal, posterior: t.posterior, etiquetas: etiquetas || [] }));
    const { ok, data } = await escribir(`Importar ${filas.length} tarjetas a "${mazo || "General"}"`,
      supabase.from("flashcards").insert(filas).select());
    if (ok && data) setFlashcards((prev) => [...prev, ...data]);
    return ok && data ? data.length : 0;
  };

  // Una tarjeta suelta a otro mazo, también copiando. El botón de la tarjeta
  // era un "Mover" literal (`update` del campo `mazo`), así que desaparecía
  // del mazo de origen: es la queja que quedó viva tras arreglar el envío del
  // mazo entero, "se sigue eliminando". Misma regla que allí — la copia lleva
  // el `grupo_id` del original, así que las dos comparten el repaso.
  const copiarFlashcard = async (id, destino) => {
    const fila = copiaDeTarjeta(flashcards, id, destino);
    if (!fila) {
      setAviso({ texto: `"${destino}" ya tiene esa tarjeta.`, red: false });
      return false;
    }
    const { ok, data } = await escribir(
      `Copiar la tarjeta a "${destino}"`,
      supabase.from("flashcards").insert([fila]).select()
    );
    if (ok && data && data[0]) setFlashcards((prev) => [...prev, data[0]]);
    return ok;
  };

  // Copiar un mazo entero a otro SIN vaciar el de origen. Antes esto era un
  // renombrado (las tarjetas se mudaban), y lo que se pedía era lo contrario.
  // La copia lleva el `grupo_id` del original, así que las dos comparten la
  // misma fila de `flashcards_progreso`: repasas en un mazo y el otro se
  // entera. Ver `copiasParaMazo`.
  const copiarMazo = async (origen, destino) => {
    const filas = copiasParaMazo(flashcards, origen, destino);
    if (filas.length === 0) {
      setAviso({ texto: `"${destino}" ya tiene todas las tarjetas de "${origen}".`, red: false });
      return false;
    }
    const { ok, data } = await escribir(
      `Copiar ${filas.length} tarjetas de "${origen}" a "${destino}"`,
      supabase.from("flashcards").insert(filas).select()
    );
    if (ok && data) setFlashcards((prev) => [...prev, ...data]);
    return ok;
  };

  const deleteFlashcard = async (id) => {
    const carta = flashcards.find((f) => f.id === id);
    const grupoId = carta ? carta.grupo_id || carta.id : id;
    const { ok } = await escribir("Borrar la tarjeta", supabase.from("flashcards").delete().eq("id", id));
    const error = !ok;
    if (ok) {
      const restantes = flashcards.filter((f) => f.id !== id);
      setFlashcards(restantes);
      const quedanCopias = restantes.some((f) => (f.grupo_id || f.id) === grupoId);
      if (!quedanCopias) {
        // Se manda y no se espera, igual que el borrado del estilo de abajo:
        // era un `await` SIN plazo y nadie lee su resultado (el `setState` de
        // la línea siguiente no depende de él), así que lo único que aportaba
        // era poder dejar esta función colgada para siempre — y con ella, sin
        // ejecutar, la limpieza del progreso huérfano de la copia local. El
        // botón no se veía pillado porque la fila ya se ha quitado de la lista
        // dos líneas antes y se lo lleva con ella.
        supabase.from("flashcards_progreso").delete().eq("flashcard_id", grupoId).then(() => {}, () => {});
        setFlashcardsProgreso((prev) => prev.filter((p) => p.flashcard_id !== grupoId));
      }
    }
    return !error;
  };

  // El estilo es decorativo, así que si falla no se avisa ni se deshace nada:
  // el mazo se queda con el aspecto que tuviera. Lo que no puede pasar es que
  // un fallo aquí impida renombrar o borrar, de ahí que vaya por su cuenta.
  // Guarda los ajustes de un mazo: su icono, su color y su carpeta. Los tres
  // van en la misma fila de `mazos_estilo`, así que esta función los escribe
  // juntos — y por eso quien solo cambia la carpeta tiene que pasar también el
  // icono y el color que ya tenía, o los borraría sin querer.
  const guardarEstiloMazo = async (mazo, { icono, color, carpeta }) => {
    const nombreCarpeta = (carpeta || "").trim() || null;
    const fila = { mazo, icono: icono || null, color: color || null, carpeta: nombreCarpeta };
    const antes = estilosMazo;
    setEstilosMazo((prev) => {
      const sinEse = prev.filter((e) => e.mazo !== mazo);
      return icono || color || nombreCarpeta ? [...sinEse, fila] : sinEse;
    });
    const queIba = `Guardar los ajustes de "${mazo}"`;
    const subir = (payload) =>
      escribir(queIba, supabase.from("mazos_estilo").upsert(payload, { onConflict: "user_id,mazo" }));
    let res;
    if (!icono && !color && !nombreCarpeta) {
      // Sin icono, sin color y sin carpeta no queda nada que guardar: se borra
      // la fila en vez de dejarla con los tres campos a nulo.
      res = await escribir(`Quitar los ajustes de "${mazo}"`, supabase.from("mazos_estilo").delete().eq("mazo", mazo));
    } else {
      res = await subir(fila);
      // `carpeta` la añade supabase-mazos-carpeta.sql, y hasta que esa
      // migración no se ejecute la columna no está. Como va SIEMPRE en el
      // cuerpo, cambiar solo el color fallaba por una columna que ese cambio
      // ni toca. Si no se está archivando en ninguna carpeta no hay nada que
      // perder al quitarla, así que se reintenta sin ella y el color se
      // guarda igual; el éxito del reintento borra el aviso del primer
      // intento. Con carpeta NO se reintenta: guardar a medias y decir que
      // todo fue bien es peor que el fallo, porque se pierde lo que se pidió.
      if (!res.ok && !nombreCarpeta && faltaColumnaCarpeta(res.error)) {
        const { carpeta: _sinUsar, ...sinCarpeta } = fila;
        res = await subir(sinCarpeta);
      }
    }
    // El color se aplicaba en local antes de escribir y no se deshacía nunca,
    // así que un guardado fallido dejaba el mazo pintado como si hubiera
    // funcionado y solo al recargar se veía que no. Eso es justo lo que hizo
    // que un fallo real pareciera cosa de la pantalla.
    if (!res.ok) setEstilosMazo(antes);
    return res.ok;
  };

  const renombrarMazo = async (viejo, nuevo) => {
    const destino = (nuevo || "").trim();
    if (!destino || destino === viejo) return false;
    const ids = flashcards.filter((f) => (f.mazo || "General") === viejo).map((f) => f.id);
    if (ids.length === 0) return false;
    try {
      const { ok } = await escribir(`Renombrar "${viejo}"`, supabase.from("flashcards").update({ mazo: destino }).in("id", ids));
      if (!ok) return false;
      setFlashcards((prev) => prev.map((f) => ((f.mazo || "General") === viejo ? { ...f, mazo: destino } : f)));
      // El estilo tiene que seguir al mazo. Si el destino ya existía con estilo
      // propio (esto es también lo que hace "enviar a otro mazo"), manda el
      // suyo y el del origen se descarta — ver estiloTrasRenombrar.
      const { mover, estilo } = estiloTrasRenombrar(indiceEstilosMazo(estilosMazo), viejo, destino);
      if (mover) await guardarEstiloMazo(destino, estilo);
      setEstilosMazo((prev) => prev.filter((e) => e.mazo !== viejo));
      supabase.from("mazos_estilo").delete().eq("mazo", viejo).then(() => {}, () => {});
      // Los apuntes también siguen al mazo. Solo se pide si tiene alguno: sin
      // la migración hecha, pedirlo siempre sacaría un aviso en cada renombrado.
      if (apuntes.some((a) => a.mazo === viejo)) {
        const movidos = await escribir(
          `Mover los apuntes de "${viejo}"`,
          supabase.from("apuntes_mazo").update({ mazo: destino }).eq("mazo", viejo)
        );
        if (movidos.ok) setApuntes((prev) => prev.map((a) => (a.mazo === viejo ? { ...a, mazo: destino } : a)));
      }
      return true;
    } catch (err) {
      console.error("No se pudo renombrar el mazo:", err);
      return false;
    }
  };

  const eliminarMazo = async (nombre) => {
    const filas = flashcards.filter((f) => (f.mazo || "General") === nombre);
    const ids = filas.map((f) => f.id);
    if (ids.length === 0) return false;
    const { ok } = await escribir(`Borrar el mazo "${nombre}"`, supabase.from("flashcards").delete().in("id", ids));
    const error = !ok;
    if (ok) {
      const restantes = flashcards.filter((f) => !ids.includes(f.id));
      setFlashcards(restantes);
      // Borrado el mazo, su estilo sobra. Si fallara tampoco pasa nada: es una
      // fila huérfana que nadie lee mientras no vuelva a existir ese nombre.
      setEstilosMazo((prev) => prev.filter((e) => e.mazo !== nombre));
      supabase.from("mazos_estilo").delete().eq("mazo", nombre).then(() => {}, () => {});
      // Y sus apuntes: la ficha y la imagen. Como el estilo, sin esperar: si
      // fallara quedaría una imagen que nadie ve, no un error en pantalla.
      const suyos = apuntes.filter((a) => a.mazo === nombre);
      if (suyos.length > 0) {
        setApuntes((prev) => prev.filter((a) => a.mazo !== nombre));
        supabase.from("apuntes_mazo").delete().eq("mazo", nombre).then(() => {}, () => {});
        supabase.storage.from(BUCKET_APUNTES).remove(suyos.map((a) => a.ruta)).then(() => {}, () => {});
      }
      // flashcards_progreso.flashcard_id ya no es una FK a flashcards(id)
      // (no puede serlo: grupo_id se repite entre las copias de una misma
      // tarjeta), así que ya no hay "on delete cascade" automático — solo se
      // borra el progreso de los grupos que se quedan sin ninguna copia viva
      // (si una tarjeta tenía otra copia fuera de este mazo/carpeta, su
      // progreso compartido sigue intacto).
      const gruposEliminados = new Set(filas.map((f) => f.grupo_id || f.id));
      const gruposSupervivientes = new Set(restantes.map((f) => f.grupo_id || f.id));
      const gruposHuerfanos = [...gruposEliminados].filter((g) => !gruposSupervivientes.has(g));
      if (gruposHuerfanos.length > 0) {
        // Sin esperar, por lo mismo que en deleteFlashcard.
        supabase.from("flashcards_progreso").delete().in("flashcard_id", gruposHuerfanos).then(() => {}, () => {});
      }
      setFlashcardsProgreso((prev) => prev.filter((p) => !gruposHuerfanos.includes(p.flashcard_id)));
    }
    return !error;
  };

  // Sube imágenes a los apuntes de un mazo, una detrás de otra. Cada una son
  // dos escrituras: el fichero al bucket y su ficha en `apuntes_mazo`. Si la
  // ficha falla se borra el fichero recién subido, para no dejar imágenes que
  // nadie ve. Para al primer fallo (el aviso ya ha salido) y devuelve cuántas
  // entraron.
  const subirApuntes = async (mazo, archivos, alProgresar) => {
    const lista = Array.from(archivos || []);
    if (!mazo || lista.length === 0) return 0;
    // La ruta tiene que empezar por el id del usuario (lo exigen las políticas
    // de Storage), y `user` no lo lleva: sale de la sesión.
    let uid = null;
    try {
      const { data } = await supabase.auth.getSession();
      uid = data && data.session && data.session.user && data.session.user.id;
    } catch (err) {
      console.error("Sin sesión para subir apuntes:", err);
    }
    if (!uid) {
      setAviso({ texto: "Subir la imagen: no se encuentra la sesión. Prueba a salir y volver a entrar.", red: false });
      return 0;
    }
    let subidas = 0;
    for (let i = 0; i < lista.length; i++) {
      if (alProgresar) alProgresar(i + 1, lista.length);
      let preparada;
      try {
        preparada = await prepararImagenApunte(lista[i]);
      } catch (err) {
        console.error("No se pudo leer la imagen:", err);
        setAviso({ texto: `"${lista[i].name || "La imagen"}" no se ha podido leer. Prueba con una captura de pantalla o una foto en JPG o PNG.`, red: false });
        break;
      }
      const imagen = preparada.datos;
      const id = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : `${Date.now()}-${i}`;
      const ruta = rutaApunte(uid, id, imagen.type);
      const subida = await escribir(
        "Subir la imagen",
        supabase.storage.from(BUCKET_APUNTES).upload(ruta, imagen, { contentType: imagen.type, upsert: false }),
        { espera: 90000, avisarEspera: false }
      );
      if (!subida.ok) break;
      const ficha = await escribir("Guardar el apunte", supabase.from("apuntes_mazo").insert([{ id, mazo, ruta }]).select());
      if (!ficha.ok) {
        supabase.storage.from(BUCKET_APUNTES).remove([ruta]).then(() => {}, () => {});
        break;
      }
      // Con sus medidas apuntadas, el panel le reserva el hueco y no salta.
      guardarMedidaApunte(ruta, preparada.ancho, preparada.alto);
      const fila = (ficha.data && ficha.data[0]) || { id, mazo, ruta, created_at: new Date().toISOString() };
      setApuntes((prev) => [...prev, fila]);
      subidas++;
    }
    return subidas;
  };

  const borrarApunte = async (apunte) => {
    if (!apunte) return false;
    const { ok } = await escribir("Borrar la imagen", supabase.from("apuntes_mazo").delete().eq("id", apunte.id));
    if (!ok) return false;
    setApuntes((prev) => prev.filter((a) => a.id !== apunte.id));
    // El fichero, sin esperar: si se quedara, sería una imagen que nadie ve.
    supabase.storage.from(BUCKET_APUNTES).remove([apunte.ruta]).then(() => {}, () => {});
    return true;
  };

  let contenido;
  if (!ready) {
    contenido = <PantallaCarga />;
  } else if (loadError) {
    contenido = (
      <div style={{ padding: 24 }}>
        <h2 style={{ fontFamily: "var(--font-display)", color: "var(--acento)" }}>No se pudo conectar</h2>
        <p style={{ color: "var(--humo)", fontSize: 14, lineHeight: 1.5 }}>{loadError}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{ ...styles.btnPrimary, marginTop: 18 }}
        >
          Reintentar
        </button>
      </div>
    );
  } else if (!user) {
    // Sin sesión, la portada con el formulario. Con sesión no sale: se
    // entra directamente, como antes del rediseño.
    contenido = <AuthScreen onLogin={handleLogin} onSignup={handleSignup} />;
  } else {
    contenido = (
      <div>
        <style>{`
          @keyframes dueloPulso {
            0% { transform: scale(1); }
            50% { transform: scale(1.06); }
            100% { transform: scale(1); }
          }
          @keyframes pulsoEnLinea {
            0% { transform: scale(1); opacity: 0.7; }
            70% { transform: scale(2.2); opacity: 0; }
            100% { transform: scale(2.2); opacity: 0; }
          }
        `}</style>
        <div className="cabecera-fija" style={styles.cabeceraFija}>
        <Header
          user={user} onLogout={handleLogout} miRacha={rachas.find((r) => r.name === user.name)} onAjustes={() => setMostrarAjustes(true)}
          questions={questions} onAddQuestion={addQuestion} onUpdateQuestion={updateQuestion} onDeleteQuestion={deleteQuestion}
          favoritos={favoritos} onToggleFavorito={toggleFavorito} rachas={rachas} onGirarRuleta={girarRuleta}
          enLinea={enLinea} preguntasProgreso={preguntasProgreso} pendientes={contarCola(pendientes)}
        />
        <Nav section={section} setSection={irASeccion} alerta={!!dueloEsperando} />
        </div>
        {dueloEsperando && section !== "duelo" && (
          <button
            type="button"
            onClick={unirseAlDueloEnEspera}
            style={styles.dueloAviso}
          >
            <Zap size={16} /> {dueloEsperando.jugador1} está buscando duelo — ¡Únete!
          </button>
        )}
        <main ref={mainRef} style={styles.main} className="main-app">
          {visitadas.includes("flashcards") && (
            <div key={`flashcards-${reinicios.flashcards || 0}`} hidden={section !== "flashcards"} data-pestana="flashcards">
            <PestanaActiva.Provider value={section === "flashcards"}>
            <Flashcards
              user={user}
              flashcards={flashcards}
              progreso={flashcardsProgreso}
              repasos={repasosFlashcards}
              fechaObjetivo={ajustes.fechaObjetivo}
              onRepaso={registrarRepasoFlashcard}
              onUpdate={updateFlashcard}
              onAdd={addFlashcard}
              onAddBulk={addFlashcardsBulk}
              onDelete={deleteFlashcard}
              onRenombrarMazo={renombrarMazo}
              onEliminarMazo={eliminarMazo}
              onCopiarMazo={copiarMazo}
              onCopiarFlashcard={copiarFlashcard}
              estilosMazo={estilosMazo}
              onEstiloMazo={guardarEstiloMazo}
              apuntes={apuntes}
              onSubirApuntes={subirApuntes}
              onBorrarApunte={borrarApunte}
            />
            </PestanaActiva.Provider>
            </div>
          )}
          {visitadas.includes("estadisticas") && (
            <div key={`estadisticas-${reinicios.estadisticas || 0}`} hidden={section !== "estadisticas"} data-pestana="estadisticas">
            <PestanaActiva.Provider value={section === "estadisticas"}>
            <Estadisticas
              miRacha={rachas.find((r) => r.name === user.name)}
              questions={questions}
              fallos={fallos}
              preguntasProgreso={preguntasProgreso}
              onPracticar={(filtro) => { setFiltroPedido(filtro); setSection("simulacros"); }}
            />
            </PestanaActiva.Provider>
            </div>
          )}
          {visitadas.includes("perfil") && (
            <div key={`perfil-${reinicios.perfil || 0}`} hidden={section !== "perfil"} data-pestana="perfil">
            <PestanaActiva.Provider value={section === "perfil"}>
            <MiPerfil
              user={user}
              miRacha={rachas.find((r) => r.name === user.name)}
              questions={questions}
              fallos={fallos}
              preguntasProgreso={preguntasProgreso}
              favoritos={favoritos}
              onToggleFavorito={toggleFavorito}
              onGirarRuleta={girarRuleta}
              onPracticar={(filtro) => { setFiltroPedido(filtro); setSection("simulacros"); }}
            />
            </PestanaActiva.Provider>
            </div>
          )}
          {visitadas.includes("simulacros") && (
            <div key={`simulacros-${reinicios.simulacros || 0}`} hidden={section !== "simulacros"} data-pestana="simulacros">
            <PestanaActiva.Provider value={section === "simulacros"}>
            <Simulacros
              questions={questions}
              user={user}
              onStreakAnswer={registrarAcierto}
              onProgresoDiario={registrarProgresoDiario}
              onFallo={registrarFallo}
              onRespuestaPregunta={registrarProgresoPregunta}
              favoritos={favoritos}
              onToggleFavorito={toggleFavorito}
              miRacha={rachas.find((r) => r.name === user.name)}
              preguntasProgreso={preguntasProgreso}
              fallos={fallos}
              filtroPedido={filtroPedido}
              onFiltroAplicado={() => setFiltroPedido(null)}
            />
            </PestanaActiva.Provider>
            </div>
          )}
          {visitadas.includes("duelo") && (
            <div key={`duelo-${reinicios.duelo || 0}`} hidden={section !== "duelo"} data-pestana="duelo">
            <PestanaActiva.Provider value={section === "duelo"}>
            <Duelo
              user={user}
              questions={questions}
              onDueloEnd={registrarResultadoDuelo}
              onProgresoDiario={registrarProgresoDiario}
              onRespuestaPregunta={registrarProgresoPregunta}
              autoUnirse={autoUnirseDuelo}
              onAutoUnirseConsumido={() => setAutoUnirseDuelo(false)}
            />
            </PestanaActiva.Provider>
            </div>
          )}
        </main>
      </div>
    );
  }

  const fuenteActual = FUENTES.find((f) => f.id === ajustes.fuente) || FUENTES[0];
  return (
    <div style={{ ...styles.app, background: "var(--fondo)", zoom: ajustes.escala, "--font-display": fuenteActual.familia }}>
      <div>{contenido}</div>
      {DEPURAR_RUEDA && <PanelDepuracionRueda />}
      {aviso && <BarraAviso texto={aviso.texto} esperando={aviso.esperando} />}
      {mostrarAjustes && <AjustesPanel ajustes={ajustes} setAjustes={setAjustes} user={user} onLogout={() => { setMostrarAjustes(false); handleLogout(); }} onClose={() => setMostrarAjustes(false)} />}
      {insigniaDesbloqueada && <InsigniaDesbloqueadaModal insignia={insigniaDesbloqueada} onClose={() => setInsigniaDesbloqueada(null)} />}
    </div>
  );
}

// Lo que falla al guardar se dice, en vez de dejar a oscuras a quien lo
// pulsa. Va fija y por encima de TODO (zIndex 60 contra los 50 de
// `pantallaCompleta`), porque el Banco y el Ranking son pantallas completas y
// un aviso por debajo no se vería — que es justo el caso de la estrella de
// favoritos, que vive dentro del Banco.
//
// Llevaba una X para cerrarlo y **no se podía pulsar**: la barra va pegada al
// borde de arriba, y desde el icono de la pantalla de inicio ese borde es la
// hora y la batería de iOS, que se dibujan encima. De ahí el `env(
// safe-area-inset-top)`: la barra sigue arriba, pero su contenido empieza por
// debajo del hueco del sistema. (`index.html` ya trae `viewport-fit=cover`,
// que es lo que hace que esa variable valga algo.)
//
// Y la X se cambia por **recargar**, que es lo que de verdad hacía falta: con
// la conexión caída cerrar el aviso no arregla nada, mientras que volver a
// cargar reintenta la carga entera — y lo que se hubiera respondido no se
// pierde, porque la tirada y lo pendiente de subir viven en `localStorage`.
// No hace falta botón de cerrar: el aviso se retira él solo cuando vuelve la
// red o cuando la siguiente escritura sale bien.
// `esperando` es el aviso de "sigue en marcha", que no es un fallo: va en
// naranja y SIN el botón de recargar, porque recargar a mitad de una escritura
// es justo lo que no hay que hacer — se abandonaría lo que se está guardando.
function BarraAviso({ texto, esperando }) {
  return (
    <div
      role="alert"
      style={{
        position: "fixed", left: 0, right: 0, top: 0, zIndex: 60,
        background: esperando ? AVISO : ACENTO, color: "#fff",
        paddingTop: huecoArriba(12),
        paddingBottom: 12, paddingLeft: 14, paddingRight: 14,
        display: "flex", alignItems: "center", gap: 12,
        fontSize: 13.5, lineHeight: 1.45, boxShadow: SOMBRA_SUAVE,
      }}
    >
      <span style={{ flex: 1 }}>{texto}</span>
      {!esperando && (
      <button
        type="button"
        onClick={() => window.location.reload()}
        aria-label="Recargar la página"
        style={{
          display: "flex", alignItems: "center", gap: 6, flexShrink: 0,
          minHeight: 40, padding: "0 13px", borderRadius: 999,
          background: "rgba(255,255,255,0.16)", border: "1.5px solid rgba(255,255,255,0.7)",
          color: "#fff", cursor: "pointer", fontSize: 13.5, fontWeight: 600,
          fontFamily: "inherit",
        }}
      >
        <RotateCw size={16} />
        Recargar
      </button>
      )}
    </div>
  );
}

// El enlace de invitación puede llevar el código puesto (…/?c=CODIGO), para
// no tener que dictarlo aparte. Solo rellena el campo: quien valida sigue
// siendo el servidor.
function codigoDelEnlace() {
  try {
    const p = new URLSearchParams(window.location.search);
    return (p.get("c") || p.get("codigo") || "").trim();
  } catch {
    return "";
  }
}

// Cuánto puede tardar el iPad entre sacar el foco de un campo y devolvérselo
// para que cuente como su Tab (ver `alEnfocarCampo`). En la medida fueron 0 ms.
const MS_HUELLA_TAB = 80;
function AuthScreen({ onLogin, onSignup }) {
  const [codigo, setCodigo] = useState(codigoDelEnlace);
  const [modo, setModo] = useState(() => (codigoDelEnlace() ? "signup" : "login"));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [cuentaCreada, setCuentaCreada] = useState(false);
  // Los campos del formulario, en orden, para que el tabulador y el Intro
  // pasen de uno a otro sin depender de cómo lo haga cada navegador.
  const camposRef = useRef([]);
  // La última vez que un campo perdió el foco (ver `alEnfocarCampo`). Lo que
  // enfoca la propia app la borra antes, o su propio "quitar y poner" el foco
  // se tomaría por el Tab del iPad.
  const ultimaSalidaRef = useRef(null);
  // Cinco toques seguidos en el logo abren el panel de diagnóstico del
  // teclado. Hace falta porque desde el icono de la pantalla de inicio no se
  // puede escribir `?depurar=teclas` en la dirección, y el Tab puede
  // comportarse distinto ahí que en Safari (que tiene su propia barra).
  const [verTeclas, setVerTeclas] = useState(false);
  const toquesMarcaRef = useRef([]);
  const tocarMarca = () => {
    const ahora = Date.now();
    toquesMarcaRef.current = [...toquesMarcaRef.current.filter((t) => ahora - t < 3000), ahora];
    if (toquesMarcaRef.current.length >= 5) { toquesMarcaRef.current = []; setVerTeclas((v) => !v); }
  };

  // La portada es una pantalla FIJA: va clavada a la ventana (`position:
  // fixed`), el documento no se desplaza, y un arrastre sobre ella no mueve
  // nada. En el iPad, arrastrando desde abajo, la página entera subía y
  // asomaba una franja blanca: iOS rebota aunque haya `overscroll-behavior:
  // none`, y lo único que lo para es cancelar el touchmove. Solo se deja
  // pasar si la propia portada no cabe y tiene que desplazarse (un móvil
  // pequeño con el formulario de crear cuenta).
  const raizRef = useRef(null);
  useEffect(() => {
    document.documentElement.classList.add("sin-rebote");
    const alArrastrar = (e) => {
      const raiz = raizRef.current;
      if (raiz && raiz.contains(e.target) && raiz.scrollHeight > raiz.clientHeight + 1) return;
      if (e.cancelable) e.preventDefault();
    };
    document.addEventListener("touchmove", alArrastrar, { passive: false });
    // Y lo que no para eso: con un campo activo, iOS reserva abajo el sitio
    // de la barra del teclado y DESPLAZA la página (unos 65 px en el iPad con
    // teclado físico, se ve la barra de desplazamiento en el vídeo del
    // usuario) aunque no haya nada que desplazar y el documento tenga
    // `overflow: hidden`. Ese desplazamiento no lo provoca un touchmove que
    // se pueda cancelar, así que se deshace en cuanto ocurre.
    const aSuSitio = () => {
      if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    };
    const vv = window.visualViewport;
    window.addEventListener("scroll", aSuSitio, { passive: true });
    if (vv) { vv.addEventListener("scroll", aSuSitio); vv.addEventListener("resize", aSuSitio); }
    return () => {
      document.documentElement.classList.remove("sin-rebote");
      document.removeEventListener("touchmove", alArrastrar);
      window.removeEventListener("scroll", aSuSitio);
      if (vv) { vv.removeEventListener("scroll", aSuSitio); vv.removeEventListener("resize", aSuSitio); }
    };
  }, []);

  // Con ratón y teclado (un ordenador) se escribe nada más entrar: el campo
  // sale enfocado, se vuelve a enfocar cuando la app pasa a primer plano, y
  // una tecla que cae en la página va al campo que toca. En una pantalla
  // táctil (iPad, móvil) NO se enfoca nada al entrar: iOS no da el teclado a
  // un foco puesto sin un toque, así que el campo salía marcado sin dejar
  // escribir, que es peor que no marcarlo ("no tiene sentido"). Ahí basta
  // tocar cualquier parte de la portada para ir al campo, y como eso sí es
  // un toque, iOS abre el teclado.
  const tactil = typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;
  const campoQueToca = () => {
    const campos = camposRef.current.filter(Boolean);
    return campos.find((c) => !c.value) || campos[campos.length - 1] || null;
  };
  useEffect(() => {
    const enfocar = () => {
      const a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
      ultimaSalidaRef.current = null;
      campoQueToca()?.focus();
    };
    const alTeclear = (e) => {
      const a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
      if (a && a.tagName === "BUTTON" && e.key === " ") return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
      const campo = campoQueToca();
      if (!campo) return;
      e.preventDefault();
      ultimaSalidaRef.current = null;
      campo.focus();
      const i = camposRef.current.indexOf(campo);
      const poner = [setUsername, setPassword, setPassword2, setCodigo][i];
      if (poner) poner((v) => v + e.key);
    };
    if (tactil) {
      document.addEventListener("keydown", alTeclear);
      return () => document.removeEventListener("keydown", alTeclear);
    }
    const t = setTimeout(enfocar, 60);
    window.addEventListener("focus", enfocar);
    window.addEventListener("pageshow", enfocar);
    const alVolver = () => { if (!document.hidden) enfocar(); };
    document.addEventListener("visibilitychange", alVolver);
    document.addEventListener("keydown", alTeclear);
    return () => {
      clearTimeout(t);
      window.removeEventListener("focus", enfocar);
      window.removeEventListener("pageshow", enfocar);
      document.removeEventListener("visibilitychange", alVolver);
      document.removeEventListener("keydown", alTeclear);
    };
  }, []);
  const tocarFondo = (e) => {
    if (e.target.closest("button, input, textarea, select, a")) return;
    const campo = campoQueToca();
    if (campo) { e.preventDefault(); ultimaSalidaRef.current = null; campo.focus(); }
  };

  const cambiarModo = (m) => { setModo(m); setError(null); setCuentaCreada(false); };

  // Tab va al campo siguiente (Mayúsculas+Tab al anterior) e Intro también
  // avanza, salvo en el último, donde entra. En el iPad con teclado el Tab no
  // pasaba del nombre a la contraseña, y la primera versión de esto lo
  // empeoró: cancelaba el Tab y movía el foco a mano, pero iOS no acepta un
  // `focus()` puesto así, de modo que el Tab se quedaba sin hacer nada. Ahora
  // el Tab NO se cancela: lo hace el navegador (los campos van dentro de un
  // <form>, que es lo que iOS recorre con Tab y con las flechas del teclado),
  // y solo si un instante después el foco no se ha movido se mueve a mano.
  const teclaCampo = (i) => (e) => {
    const campos = camposRef.current.filter(Boolean);
    const origen = e.currentTarget;
    const pos = campos.indexOf(origen);
    // El Tab lo hace la app: se cancela y el foco pasa al campo siguiente
    // en el acto. Sin cancelarlo, el iPad (con la web sin instalar en la
    // pantalla de inicio) recorría antes los botones de la barra del teclado
    // — Contraseñas, el micrófono, las flechas — y llegaba a la contraseña a
    // la cuarta pulsación. Con la web instalada el Tab ni siquiera llegaba a
    // la página (medido con el panel de teclas), y ahí esto no puede hacer
    // nada.
    if (e.key === "Tab") {
      const destino = campos[pos + (e.shiftKey ? -1 : 1)];
      if (destino) { e.preventDefault(); destino.focus(); }
      return;
    }
    // Intro es "Entrar", desde cualquier campo, igual que el botón. Antes
    // avanzaba al campo siguiente si estaba vacío; el usuario lo quiere solo
    // para entrar ("Intro para convalidar con el botón de entrar").
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  };

  // El Tab del iPad, por fin medido (`?depurar=teclas`): **no llega a la
  // página**. Las letras sí llegan como keydown, pero el Tab no: el iPad se
  // lo queda para su propia navegación con teclado, saca el foco de la web y
  // lo devuelve AL MISMO CAMPO en el mismo milisegundo (focusout y focusin
  // del nombre, t:9056 los dos). Esa huella es lo único que recibe la página,
  // así que se reconoce y se trata como un Tab: perder y recuperar el foco
  // del mismo campo casi a la vez lleva al campo siguiente. No hay forma de
  // distinguir Mayúsculas+Tab, que también va hacia delante; en el último
  // campo no hace nada. Volver de otra app también hace focusout/focusin del
  // mismo campo, pero con segundos de por medio, y no cuenta.
  const alDesenfocarCampo = (e) => { ultimaSalidaRef.current = { campo: e.target, t: performance.now() }; };
  const alEnfocarCampo = (e) => {
    const salida = ultimaSalidaRef.current;
    ultimaSalidaRef.current = null;
    if (!salida || salida.campo !== e.target || performance.now() - salida.t > MS_HUELLA_TAB) return;
    const campos = camposRef.current.filter(Boolean);
    const siguiente = campos[campos.indexOf(e.target) + 1];
    if (siguiente) setTimeout(() => siguiente.focus(), 0);
  };

  const submit = async () => {
    if (cargando) return;
    setError(null);
    if (modo === "signup" && password !== password2) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    // `conBandera` apaga el "Entrando..." pase lo que pase, y devuelve `false`
    // si algo lanzó — que aquí no debería pasar, porque handleLogin y
    // handleSignup lo atrapan todo, pero si pasara el botón no puede quedarse
    // muerto y en silencio: eso es exactamente "le doy a Entrar y no pasa nada".
    const devuelto = await conBandera(setCargando, () =>
      modo === "login" ? onLogin(username, password) : onSignup(username, password, codigo)
    );
    const resultado = devuelto === false ? { error: "Algo falló. Vuelve a intentarlo." } : devuelto;
    if (resultado.error) {
      setError(resultado.error);
    } else if (modo === "signup") {
      setCuentaCreada(true);
    }
  };

  // Portada del rediseño: la foto de la psicóloga a sangre (prototipo
  // "Portadas con foto", B), el nombre arriba, el titular en versales y el
  // formulario de siempre debajo. Solo cambia el aspecto: entrar, crear cuenta
  // y el código de invitación funcionan igual.
  const D = "'Cabinet Grotesk', 'Arial Black', sans-serif";
  const inputPortada = { ...styles.input, background: "rgba(255,255,255,0.96)", border: "1.5px solid rgba(255,255,255,0.0)", color: "#17171B", padding: "14px 16px", fontSize: 16, borderRadius: 12 };
  const tabPortada = (activo) => ({ background: "none", border: "none", cursor: "pointer", padding: "4px 2px 10px", fontFamily: "inherit", fontWeight: 600, fontSize: 14, color: activo ? "#fff" : "rgba(255,255,255,0.6)", boxShadow: activo ? "inset 0 -1.5px 0 #fff" : "none" });
  const btnPortada = { width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", color: "#0C0C0D", border: "none", borderRadius: 12, padding: "16px 18px", fontWeight: 600, fontSize: 15, cursor: "pointer", fontFamily: "inherit" };

  return (
    <div ref={raizRef} onPointerDown={tocarFondo} style={{ position: "fixed", inset: 0, overflowX: "hidden", overflowY: "auto", overscrollBehavior: "none", background: "#111", fontFamily: "'Switzer', 'Helvetica Neue', Arial, sans-serif", color: "#fff" }}>
      {(DEPURAR_TECLAS || verTeclas) && <PanelDepuracionTeclas />}
      <img src="/img/portada.jpg" alt="" aria-hidden="true" style={{ position: "fixed", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "45% 40%" }} />
      <div aria-hidden="true" style={{ position: "fixed", inset: 0, background: "linear-gradient(to bottom, rgba(10,10,12,.55) 0%, rgba(10,10,12,.12) 30%, rgba(10,10,12,.55) 60%, rgba(10,10,12,.88) 100%)" }} />
      <div style={{ position: "relative", zIndex: 1, minHeight: "100dvh", maxWidth: 480, margin: "0 auto", boxSizing: "border-box", display: "flex", flexDirection: "column", padding: `${huecoArriba(18)} 22px max(26px, env(safe-area-inset-bottom))` }}>
        <span style={{ textAlign: "center" }}><span onClick={tocarMarca} style={{ display: "inline-block", padding: "8px 12px", margin: "-8px -12px" }}><Marca tamano={14} color="#fff" /></span></span>
        <h1 style={{ fontFamily: D, fontWeight: 800, fontSize: "clamp(40px,12vw,58px)", lineHeight: 0.86, letterSpacing: "-0.03em", textTransform: "uppercase", margin: "40px 0 0", textAlign: "center" }}>
          {modo === "login" ? <>Bienvenido<br />de nuevo</> : <>Crea tu<br />cuenta</>}
        </h1>
        <div style={{ flex: 1, minHeight: 40 }} />
        <>
        <div style={{ display: "flex", gap: 20, marginBottom: 16, justifyContent: "center" }}>
          <button type="button" onClick={() => cambiarModo("login")} style={tabPortada(modo === "login")}>Iniciar sesión</button>
          <button type="button" onClick={() => cambiarModo("signup")} style={tabPortada(modo === "signup")}>Crear cuenta</button>
        </div>
        {cuentaCreada ? (
          <div>
            <p style={{ fontSize: 15, lineHeight: 1.5, margin: "0 0 16px", color: "rgba(255,255,255,0.88)" }}>
              Cuenta creada. Ya puedes entrar con tu usuario y contraseña.
            </p>
            <button type="button" onClick={() => { setPassword(""); setPassword2(""); cambiarModo("login"); }} style={btnPortada}>
              <span>Ir a entrar</span><span aria-hidden="true">→</span>
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); submit(); }} onFocus={alEnfocarCampo} onBlur={alDesenfocarCampo} noValidate>
            <input ref={(el) => { camposRef.current[0] = el; }} value={username} onChange={(e) => setUsername(e.target.value)} onKeyDown={teclaCampo(0)} placeholder="Nombre de usuario" name="username" autoComplete="username" style={{ ...inputPortada, marginBottom: 10 }} autoCapitalize="none" autoCorrect="off" autoFocus={!tactil} />
            <input ref={(el) => { camposRef.current[1] = el; }} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={teclaCampo(1)} placeholder="Contraseña" type="password" name="password" autoComplete={modo === "login" ? "current-password" : "new-password"} style={{ ...inputPortada, marginBottom: 10 }} />
            {modo === "signup" && (
              <>
                <input ref={(el) => { camposRef.current[2] = el; }} value={password2} onChange={(e) => setPassword2(e.target.value)} onKeyDown={teclaCampo(2)} placeholder="Repite la contraseña" type="password" autoComplete="new-password" style={{ ...inputPortada, marginBottom: 10 }} />
                <input ref={(el) => { camposRef.current[3] = el; }} value={codigo} onChange={(e) => setCodigo(e.target.value)} onKeyDown={teclaCampo(3)} placeholder="Código de invitación" style={{ ...inputPortada, marginBottom: 6 }} autoCapitalize="none" autoCorrect="off" />
                <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.75)", margin: "4px 2px 6px", lineHeight: 1.45 }}>
                  {codigoDelEnlace() ? "Código cogido del enlace de invitación." : "Sin código no se puede crear la cuenta. Pídeselo a Pablo."}
                </p>
              </>
            )}
            {error && <p style={{ color: "#FFB4A8", fontSize: 14, margin: "4px 2px 8px", fontWeight: 600 }}>{error}</p>}
            <button type="submit" disabled={cargando} style={{ ...btnPortada, marginTop: 6, opacity: cargando ? 0.7 : 1 }}>
              <span>{cargando ? "Un momento…" : modo === "login" ? "Entrar" : "Crear cuenta"}</span>
              {cargando ? <Loader2 className="animate-spin" size={18} /> : <span aria-hidden="true">→</span>}
            </button>
          </form>
        )}
        </>
      </div>
    </div>
  );
}

function WordmarkPortada({ texto }) {
  const rotaciones = useMemo(() => texto.split("").map(() => (Math.random() * 16 - 8).toFixed(1)), [texto]);
  return (
    <div style={{ position: "relative", display: "inline-flex", justifyContent: "center", whiteSpace: "nowrap" }}>
      <style>{`
        @keyframes portadaCaer {
          0% { opacity: 0; transform: translateY(-140px) rotate(var(--rot, 0deg)); }
          55% { opacity: 1; transform: translateY(0) rotate(0deg); }
          68% { opacity: 1; transform: translateY(7px) scaleY(.82) scaleX(1.1); }
          82% { opacity: 1; transform: translateY(-3px) scaleY(1.03); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes portadaGolpe {
          0%, 52% { opacity: 0; transform: translateX(-50%) scaleX(.15); }
          60% { opacity: .6; transform: translateX(-50%) scaleX(1.3); }
          100% { opacity: .16; transform: translateX(-50%) scaleX(.55); }
        }
        .portada-letra { display: inline-block; animation: portadaCaer .85s cubic-bezier(.34,1.4,.64,1) both; }
        .portada-suelo { position: absolute; left: 50%; bottom: -5px; width: 86%; height: 9px; transform: translateX(-50%); border-radius: 50%; background: radial-gradient(ellipse, rgba(20,16,10,.38) 0%, rgba(20,16,10,.24) 45%, rgba(20,16,10,.08) 72%, transparent 88%); }
        .portada-impacto { position: absolute; left: 50%; bottom: -6px; width: 70%; height: 8px; transform: translateX(-50%) scaleX(.2); border-radius: 50%; opacity: 0; animation: portadaGolpe .85s ease-out both; background: radial-gradient(ellipse, rgba(233,200,120,.5), transparent 70%); }
        @media (prefers-reduced-motion: reduce) { .portada-letra { animation-duration: .01s !important; animation-delay: 0s !important; } }
      `}</style>
      <span className="portada-suelo" />
      {texto.split("").map((ch, i) => (
        <span key={i} style={{ position: "relative", display: "inline-block" }}>
          <span
            className="portada-letra"
            style={{
              animationDelay: `${(i * 0.055).toFixed(3)}s`,
              "--rot": `${rotaciones[i]}deg`,
              fontFamily: "'Big Shoulders Display', sans-serif",
              fontWeight: 900,
              fontSize: "clamp(48px, 10vw, 76px)",
              letterSpacing: 0.5,
              color: TINTA,
            }}
          >
            {ch}
          </span>
          <span className="portada-impacto" style={{ animationDelay: `${(i * 0.055).toFixed(3)}s` }} />
        </span>
      ))}
    </div>
  );
}

function FondoPortada() {
  const mancha = (props) => ({
    position: "absolute", borderRadius: "50%", filter: "blur(60px)", ...props,
  });
  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: 0, overflow: "hidden", background: "var(--bloque)" }}>
      <div style={mancha({ width: 560, height: 520, left: "-14%", top: "-16%", background: "radial-gradient(circle, rgba(233,200,120,.55), transparent 70%)", transform: "rotate(-8deg)" })} />
      <div style={mancha({ width: 600, height: 360, right: "-12%", top: "2%", background: "radial-gradient(circle, rgba(166,54,43,.16), transparent 72%)", transform: "rotate(16deg)" })} />
      <div style={mancha({ width: 640, height: 400, left: "-10%", bottom: "-14%", background: "radial-gradient(circle, rgba(46,125,70,.14), transparent 70%)", transform: "rotate(-12deg)" })} />
      <div style={mancha({ width: 520, height: 500, right: "-16%", bottom: "-18%", background: "radial-gradient(circle, rgba(233,200,120,.4), transparent 72%)", transform: "rotate(7deg)" })} />
    </div>
  );
}

function AjustesPanel({ ajustes, setAjustes, onClose, user, onLogout }) {
  // Como los ajustes de cualquier app de iOS: secciones con su título y filas
  // agrupadas en bloques redondeados. Apariencia (tema y tamaño de texto),
  // Estudio (fecha del examen), Cuenta y Acerca de.
  const T = { d: "'Cabinet Grotesk', 'Arial Black', sans-serif", tinta: "var(--tinta)", humo: "var(--humo)", linea: "var(--linea)", mal: "var(--mal)" };
  const tituloSeccion = { fontSize: 11, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: T.humo, margin: "20px 6px 8px" };
  const grupo = { background: "var(--bloque)", borderRadius: 14, overflow: "hidden" };
  const fila = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "13px 16px", minHeight: 50, boxSizing: "border-box", fontSize: 15, color: T.tinta };
  const separador = <div style={{ height: 1, background: T.linea, marginLeft: 16 }} />;
  const segmento = (opciones, valor, poner) => (
    <div style={{ display: "flex", gap: 2, padding: 3, borderRadius: 10, background: "var(--bloque)" }}>
      {opciones.map((o) => {
        const on = valor === o.id;
        return (
          <button key={o.id} type="button" aria-pressed={on} onClick={() => poner(o.id)} style={{
            flex: 1, padding: "8px 4px", borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "inherit",
            fontWeight: 600, fontSize: o.tam || 13, color: T.tinta,
            background: on ? "var(--superficie)" : "transparent",
            boxShadow: on ? "0 1px 3px rgba(0,0,0,0.14)" : "none",
          }}>{o.texto}</button>
        );
      })}
    </div>
  );
  const tema = ajustes.tema || "sistema";
  return (
    <div data-sin-deslizar="" style={{ ...styles.modalOverlay, alignItems: "flex-end", padding: 0 }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: "var(--superficie)", width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto", boxSizing: "border-box",
        borderRadius: "20px 20px 0 0", padding: "18px 16px max(22px, env(safe-area-inset-bottom))",
        fontFamily: "'Switzer', 'Helvetica Neue', Arial, sans-serif",
      }}>
        <div style={{ width: 38, height: 5, borderRadius: 3, background: T.linea, margin: "0 auto 14px" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 6px" }}>
          <span style={{ fontFamily: T.d, fontWeight: 800, fontSize: 24, letterSpacing: "-0.02em", textTransform: "uppercase", color: "var(--negro)" }}>Ajustes</span>
          <button type="button" onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", fontWeight: 600, fontSize: 15, color: T.tinta, padding: 6 }}>Hecho</button>
        </div>

        <div style={tituloSeccion}>Apariencia</div>
        <div style={grupo}>
          <div style={{ padding: "13px 16px 14px" }}>
            <div style={{ fontSize: 15, color: T.tinta, marginBottom: 10 }}>Tema</div>
            {segmento([{ id: "claro", texto: "Claro" }, { id: "oscuro", texto: "Oscuro" }, { id: "sistema", texto: "Automático" }], tema, (v) => setAjustes((prev) => ({ ...prev, tema: v })))}
          </div>
          {separador}
          <div style={{ padding: "13px 16px 14px" }}>
            <div style={{ fontSize: 15, color: T.tinta, marginBottom: 10 }}>Tamaño del texto</div>
            {segmento(ESCALAS.map((e) => ({ id: e.escala, texto: "A", tam: e.tamPreview })), ajustes.escala, (v) => setAjustes((prev) => ({ ...prev, escala: v })))}
          </div>
        </div>
        <p style={{ fontSize: 12, color: T.humo, margin: "8px 6px 0", lineHeight: 1.45 }}>Automático sigue el modo claro u oscuro de tu móvil.</p>

        <div style={tituloSeccion}>Estudio</div>
        <div style={grupo}>
          <label style={fila}>
            <span>Fecha del examen</span>
            <input type="date" value={ajustes.fechaObjetivo || ""} onChange={(e) => setAjustes((prev) => ({ ...prev, fechaObjetivo: e.target.value }))}
              style={{ border: "none", background: "transparent", fontFamily: "inherit", fontSize: 15, color: T.humo, textAlign: "right", minWidth: 0 }} />
          </label>
        </div>
        <p style={{ fontSize: 12, color: T.humo, margin: "8px 6px 0", lineHeight: 1.45 }}>Las estadísticas de flashcards calculan desde aquí cuántas tarjetas nuevas te da tiempo a estrenar.</p>

        <div style={tituloSeccion}>Cuenta</div>
        <div style={grupo}>
          <div style={fila}><span>Usuario</span><span style={{ color: T.humo }}>{user ? user.name : ""}</span></div>
          {separador}
          <button type="button" onClick={onLogout} style={{ ...fila, width: "100%", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", color: T.mal, fontWeight: 600 }}>Cerrar sesión</button>
        </div>

        <div style={tituloSeccion}>Acerca de</div>
        <div style={grupo}>
          <div style={fila}><span>AUTOPIR</span><span style={{ color: T.humo }}>Versión 2.0</span></div>
          {separador}
          <button type="button" onClick={() => setAjustes(AJUSTES_DEFECTO)} style={{ ...fila, width: "100%", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" }}>Restablecer ajustes</button>
        </div>
      </div>
    </div>
  );
}

const CONFETI_COLORES = ["#2E7D6B", "#C89B3C", "#A6362B", "#8A5A9E", "#5EC9C0"];

function InsigniaDesbloqueadaModal({ insignia, onClose }) {
  const Icono = insignia.icon;
  const piezas = useMemo(() => Array.from({ length: 26 }, (_, i) => ({
    izquierda: Math.random() * 100,
    retraso: Math.random() * 0.5,
    duracion: 1.6 + Math.random() * 1,
    color: CONFETI_COLORES[i % CONFETI_COLORES.length],
    rotacion: Math.random() * 360,
  })), []);
  return (
    <div data-sin-deslizar="" style={styles.modalOverlay} onClick={onClose}>
      <style>{`
        @keyframes confetiCae {
          0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(340px) rotate(360deg); opacity: 0; }
        }
        @keyframes insigniaPop {
          0% { transform: scale(0.6); opacity: 0; }
          60% { transform: scale(1.08); opacity: 1; }
          100% { transform: scale(1); }
        }
      `}</style>
      <div style={{ ...styles.modalCard, textAlign: "center", position: "relative", overflow: "hidden" }} onClick={(e) => e.stopPropagation()}>
        {piezas.map((p, i) => (
          <span
            key={i}
            style={{
              position: "absolute", top: 0, left: `${p.izquierda}%`, width: 7, height: 10,
              background: p.color, borderRadius: 2,
              animation: `confetiCae ${p.duracion}s ease-in ${p.retraso}s forwards`,
              transform: `rotate(${p.rotacion}deg)`,
            }}
          />
        ))}
        <div style={{ animation: "insigniaPop 0.5s ease-out" }}>
          <Icono size={48} color={insignia.color} strokeWidth={1.5} style={{ margin: "8px 0 14px" }} />
        </div>
        <div style={{ fontSize: 12, color: "var(--niebla)", textTransform: "uppercase", letterSpacing: 1 }}>Nueva insignia</div>
        <div style={{ fontSize: 20, fontFamily: "var(--font-display)", color: "var(--tinta)", marginTop: 4 }}>{insignia.titulo}</div>
        <div style={{ fontSize: 13, color: "var(--humo)", marginTop: 4 }}>Has llegado a {insignia.umbral} preguntas acertadas</div>
        <button type="button" onClick={onClose} style={{ ...styles.btnPrimary, marginTop: 20, justifyContent: "center" }}>
          Genial
        </button>
      </div>
    </div>
  );
}

const FRASES_MOTIVADORAS = [
  "Cada test que haces hoy es un punto menos de nervios el día del examen.",
  "No necesitas sentirte con ganas para estudiar; solo necesitas empezar la primera pregunta.",
  "El PIR no lo aprueba quien más sabe, sino quien no se rinde en enero.",
  "Fallar una pregunta ahora es gratis. Fallarla en el examen, no.",
  "Llevas más estudiado de lo que crees en los días malos.",
  "Una racha se rompe una vez; el hábito de volver a intentarlo, nunca.",
  "Hoy no hace falta un día perfecto. Hace falta un tema menos.",
  "Tu yo de dentro de unos meses te va a agradecer esta tarde.",
  "El cansancio de estudiar duele menos que el de repetir la convocatoria.",
  "No compares tu ritmo con el de otros opositores: compáralo con el tuyo de la semana pasada.",
  "Cada flashcard repasada es una pregunta que ya no te puede sorprender.",
  "Descansar también es parte del plan de estudio, no una interrupción.",
  "Nadie se examina de lo que sabe un día cualquiera; se examina de lo que ha repetido cien veces.",
  "El objetivo de hoy no es dominar el temario, es no dejarlo para mañana.",
  "Los que aprueban el PIR también tienen días en los que no les apetece nada.",
  "Una autoevaluación floja también suma: te dice dónde mirar mañana.",
  "No estás en cero. Estás en el punto exacto donde te tocaba estar hoy.",
  "El duelo de esta noche no importa tanto como el examen de junio. Juega tranquilo.",
  "Estudiar cansado veinte minutos vale más que no estudiar nada por esperar sentirte mejor.",
  "La plaza no la gana quien memoriza más rápido, sino quien no deja de intentarlo.",
  "Vuelve a la pregunta que fallaste. Ahí está el examen, no en la que ya dominas.",
  "Un mal día de estudio no borra los cien buenos que ya llevas.",
  "Levanta la cabeza del cuaderno un momento: llevas más camino recorrido del que ves de cerca.",
  "El PIR se prepara con constancia aburrida, no con motivación bonita. Y hoy toca constancia.",
];

function Header({
  user, onLogout, miRacha, onAjustes,
  questions, onAddQuestion, onUpdateQuestion, onDeleteQuestion, favoritos, onToggleFavorito,
  rachas, onGirarRuleta, enLinea, preguntasProgreso, pendientes,
}) {
  const [mostrarLogros, setMostrarLogros] = useState(false);
  const [mostrarRanking, setMostrarRanking] = useState(false);
  const [mostrarBanco, setMostrarBanco] = useState(false);
  const [mostrarRuleta, setMostrarRuleta] = useState(false);
  const [mostrarFrase, setMostrarFrase] = useState(false);
  const [frase, setFrase] = useState(null);
  const nuevaFrase = () => {
    setFrase((actual) => {
      const opciones = actual ? FRASES_MOTIVADORAS.filter((f) => f !== actual) : FRASES_MOTIVADORAS;
      return opciones[Math.floor(Math.random() * opciones.length)];
    });
    setMostrarFrase(true);
  };
  return (
    <header style={styles.header} className="cabecera">
      <div className="cabecera-marca" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Marca tamano={14} />
        {enLinea > 0 && (
          <span
            title={`${enLinea} ${enLinea === 1 ? "persona conectada" : "personas conectadas"} ahora mismo`}
            style={{
              display: "flex", alignItems: "center", gap: 5, marginLeft: 6,
              padding: 0, fontSize: 12, color: TINTA_SUAVE,
            }}
          >
            <span style={{ position: "relative", width: 7, height: 7, display: "inline-flex" }}>
              <span style={{ position: "absolute", inset: 0, borderRadius: "50%", background: CORRECTO, animation: "pulsoEnLinea 1.8s ease-out infinite" }} />
              <span style={{ position: "absolute", inset: 0, borderRadius: "50%", background: CORRECTO }} />
            </span>
            <Users size={12} />
            {enLinea}
          </span>
        )}
        <span
          title="Preguntas que has respondido en total"
          style={{
            display: "flex", alignItems: "center", gap: 5, marginLeft: 6,
            padding: 0, fontSize: 12, color: TINTA_SUAVE,
          }}
        >
          <ListChecks size={12} />
          {(miRacha && miRacha.total_respondidas) || 0}
        </span>
        {pendientes > 0 && (
          <span
            title="Respondidas sin conexión. Se subirán solas en cuanto vuelva la red."
            style={{
              display: "flex", alignItems: "center", gap: 5, marginLeft: 6,
              padding: "3px 9px", borderRadius: 999, border: `1px solid ${AVISO}`,
              fontSize: 12, color: AVISO, fontWeight: 600,
            }}
          >
            <CloudOff size={12} />
            {pendientes} sin guardar
          </span>
        )}
      </div>
      <div className="cabecera-iconos" style={styles.capsulaIconos}>
        <button type="button" onClick={() => setMostrarRanking(true)} className="boton-icono" style={styles.botonIcono} title="Ranking" aria-label="Ranking">
          <Trophy size={16} strokeWidth={1.6} color="currentColor" />
        </button>
        <button type="button" onClick={() => setMostrarBanco(true)} className="boton-icono" style={styles.botonIcono} title="Banco de preguntas" aria-label="Banco de preguntas">
          <ListChecks size={16} strokeWidth={1.6} color="currentColor" />
        </button>
        <div style={{ position: "relative" }}>
          <button type="button" onClick={nuevaFrase} className="boton-icono" style={styles.botonIcono} title="Frase motivadora" aria-label="Frase motivadora">
            <Lightbulb size={16} strokeWidth={1.6} color="currentColor" />
          </button>
          {mostrarFrase && (
            <>
              <div style={styles.dropdownCatcher} onClick={() => setMostrarFrase(false)} />
              <div className="desplegable" style={{ ...styles.logrosDropdown, width: 320 }} onClick={(e) => e.stopPropagation()}>
                <p style={{ fontFamily: "'Cabinet Grotesk', 'Arial Black', sans-serif", fontWeight: 700, fontSize: 21, lineHeight: 1.3, letterSpacing: "-0.02em", color: TINTA, margin: 0 }}>{frase}</p>
                <button type="button" onClick={nuevaFrase} style={{ ...styles.linkBtn, marginTop: 12 }}>
                  Otra frase
                </button>
              </div>
            </>
          )}
        </div>
        <button type="button" onClick={onAjustes} className="boton-icono" style={styles.botonIcono} title="Ajustes" aria-label="Ajustes">
          <Settings size={16} strokeWidth={1.6} color="currentColor" />
        </button>
        {/* Salir cierra la sesión: va aparte, tras una raya fina como las de
            las pestañas, para que no se pulse por error al buscar Ajustes. */}
        <span aria-hidden="true" className="cabecera-raya" style={{ width: 1, height: 16, background: "var(--linea)", margin: "0 3px" }} />
        <button type="button" onClick={onLogout} className="boton-icono" style={styles.botonIcono} title="Salir" aria-label="Salir">
          <LogOut size={16} strokeWidth={1.6} color="currentColor" />
        </button>
      </div>
      {mostrarRanking && (
        <div style={styles.pantallaCompleta} data-sin-deslizar="">
          <div style={styles.pantallaCompletaCierre}>
            {/* Con texto y no un aspa suelta: un icono de 20 px en la esquina
                no se ve, que fue la queja ("no tengo opción de salir"). Con
                borde y 44 px de alto es además lo que un dedo acierta. */}
            <button type="button" onClick={() => setMostrarRanking(false)} style={styles.botonCerrarPantalla}>
              <X size={17} /> Cerrar
            </button>
          </div>
          <main style={styles.main} className="main-app">
            <Ranking rachas={rachas} user={user} />
          </main>
        </div>
      )}
      {mostrarBanco && (
        <div style={styles.pantallaCompleta} data-sin-deslizar="">
          <div style={styles.pantallaCompletaCierre}>
            {/* Con texto y no un aspa suelta: un icono de 20 px en la esquina
                no se ve, que fue la queja ("no tengo opción de salir"). Con
                borde y 44 px de alto es además lo que un dedo acierta. */}
            <button type="button" onClick={() => setMostrarBanco(false)} style={styles.botonCerrarPantalla}>
              <X size={17} /> Cerrar
            </button>
          </div>
          <main style={styles.main} className="main-app">
            <BancoPreguntas
              questions={questions}
              user={user}
              onAdd={onAddQuestion}
              onUpdate={onUpdateQuestion}
              onDelete={onDeleteQuestion}
              favoritos={favoritos}
              onToggleFavorito={onToggleFavorito}
              preguntasProgreso={preguntasProgreso}
            />
          </main>
        </div>
      )}
    </header>
  );
}

function Nav({ section, setSection, alerta }) {
  // Mismo orden que ORDEN_PESTANAS, que es el que siguen las flechas y el
  // deslizar.
  const items = [
    { id: "simulacros", label: "Exámenes" },
    { id: "flashcards", label: "Flashcards" },
    { id: "duelo", label: "Duelo" },
    { id: "estadisticas", label: "Estadísticas" },
    { id: "perfil", label: "Perfil" },
  ];
  // El sombreado al pasar por encima va con eventos de puntero y no con
  // :hover de CSS: en el iPad con trackpad el navegador dice que su entrada
  // principal es táctil, `@media (hover: hover)` no casa y el sombreado no
  // salía nunca. `pointerType` sí distingue ratón/trackpad de dedo, así que
  // un toque no deja la pestaña sombreada pegada.
  const [encima, setEncima] = useState(null);
  return (
    <nav style={styles.nav} className="nav-app" onPointerLeave={() => setEncima(null)}>
      {items.map((it) => {
        const active = section === it.id;
        const sombreada = !active && encima === it.id;
        return (
          <button
            type="button"
            key={it.id}
            onClick={() => setSection(it.id)}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") setEncima(it.id); }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") setEncima((x) => (x === it.id ? null : x)); }}
            className={[active ? "activa" : "", sombreada ? "encima" : ""].filter(Boolean).join(" ") || undefined}
            aria-current={active ? "page" : undefined}
            style={{ ...styles.navBtn, ...(active ? styles.navBtnActivo : {}), ...(sombreada ? styles.navBtnEncima : {}), position: "relative" }}
          >
            <span>{it.label}</span>
            {it.id === "duelo" && alerta && (
              <span style={styles.navDot} />
            )}
          </button>
        );
      })}
    </nav>
  );
}

const CANTIDAD_POR_DEFECTO = 10;

// Elegir examen, en el diseño nuevo (prototipo "Exámenes"). Solo pinta: qué
// preguntas salen lo deciden Simulacros y tomarPreguntas, en logica.js.
// Tipografía propia (Cabinet / Switzer, autoalojadas en /fonts) y foto de fondo
// en /img: son del rediseño y no tocan el resto de la app todavía.
const ESTILO_EXAMENES = {
  display: "'Cabinet Grotesk','Arial Black',sans-serif",
  texto: "'Switzer','Helvetica Neue',Arial,sans-serif",
  negro: "var(--negro)",
  tinta: "var(--tinta)",
  humo: "var(--humo)",
  niebla: "var(--niebla)",
  linea: "var(--linea)",
  mal: "var(--mal)",
  malSuave: "var(--mal-suave)",
  bien: "var(--bien)",
  bienSuave: "var(--bien-suave)",
  bloque: "var(--bloque)",
};

function SelectorExamenes({
  origenes, origen, onOrigen,
  cursos, cursosSel, onCursosSel, conteos,
  tema, temas, onTema,
  incluirInventadas, onIncluirInventadas,
  numPreguntas, onNumPreguntas, disponibles,
  onEmpezar, onRelampago, relampagoDisponible,
}) {
  const E = ESTILO_EXAMENES;
  // El examen bajo el ratón sale hacia delante: se agranda un pelo, sube y se
  // oscurece (menos que uno marcado), y los demás retroceden un poco, así que
  // al pasar de uno a otro el foco se desliza por la lista. Solo con ratón o
  // trackpad: en táctil un toque dejaría la fila "encima" pegada.
  const [encima, setEncima] = useState(null);
  // El campo va VACÍO hasta que escribes (o usas − / +), con la cantidad por
  // defecto en gris de fondo. Al tocarlo se vacía del todo y lo que había
  // queda en gris: el primer número que pulsas es el nuevo, sin cursor
  // delante de nada que borrar. Si sales sin escribir, se queda lo que había.
  // (Antes se seleccionaba el número al tocarlo, y en el iPad la selección a
  // veces no llegaba y el cursor caía delante.)
  const porDefecto = Math.max(1, Math.min(CANTIDAD_POR_DEFECTO, disponibles || CANTIDAD_POR_DEFECTO));
  const cantidadActual = typeof numPreguntas === "number" ? numPreguntas : porDefecto;
  const [borrador, setBorrador] = useState(null);
  const antesDeEditar = useRef(numPreguntas);
  const alternar = (c) =>
    onCursosSel(cursosSel.includes(c) ? cursosSel.filter((x) => x !== c) : [...cursosSel, c]);
  const paso = (d) => {
    if (disponibles === 0) return;
    onNumPreguntas(Math.min(Math.max(1, Math.min(cantidadActual, disponibles) + d * 5), disponibles));
  };
  const etiquetaSeleccion = cursosSel.length === 0
    ? "Todos los exámenes"
    : cursosSel.length === 1 ? "1 examen" : `${cursosSel.length} exámenes`;
  const botonPaso = {
    flex: "none", width: 40, height: 40, borderRadius: "50%", border: `1px solid ${E.linea}`,
    background: "var(--superficie)", color: E.tinta, fontSize: 22, lineHeight: 1, cursor: "pointer",
  };

  return (
    <div style={{ fontFamily: E.texto, color: E.tinta }}>
      <h2 style={{
        fontFamily: E.display, fontWeight: 800, fontSize: "clamp(32px,9.4vw,42px)", lineHeight: 0.9,
        letterSpacing: "-0.03em", textTransform: "uppercase", margin: "10px 0 14px", color: E.negro,
      }}>
        Elige<br />examen
      </h2>

      <div style={{ display: "flex", gap: 16, marginBottom: 12, flexWrap: "wrap" }}>
        {origenes.map((o) => {
          const on = origen === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onOrigen(o.id)}
              style={{
                background: "none", border: "none", padding: "4px 2px 9px", cursor: "pointer",
                fontWeight: 600, fontSize: 13, letterSpacing: "-0.01em",
                color: on ? E.tinta : E.niebla,
                boxShadow: on ? `inset 0 -1.5px 0 ${E.negro}` : "none",
              }}
            >
              {o.texto}
            </button>
          );
        })}
      </div>

      <div onPointerLeave={() => setEncima(null)} style={{
        display: "flex", flexDirection: "column", gap: 6, padding: 10, borderRadius: 14,
        backgroundColor: "#6B6257", backgroundImage: "linear-gradient(var(--velo-foto), var(--velo-foto)), url(/img/examenes-fondo.jpg)",
        backgroundSize: "cover", backgroundPosition: "center",
      }}>
        {cursos.map((c) => {
          const n = conteos[c] || 0;
          const vacio = n === 0;
          const sel = cursosSel.includes(c);
          const resaltada = encima === c && !vacio;
          const atenuada = encima !== null && encima !== c && !sel;
          return (
            <button
              key={c}
              type="button"
              disabled={vacio}
              aria-pressed={sel}
              onClick={() => alternar(c)}
              onPointerEnter={(e) => { if (e.pointerType === "mouse") setEncima(c); }}
              className={resaltada ? "fila-examen encima" : "fila-examen"}
              style={{
                display: "flex", alignItems: "baseline", gap: 12, width: "100%",
                padding: "15px 14px", borderRadius: 12, border: "none", textAlign: "left",
                cursor: vacio ? "default" : "pointer",
                position: "relative", zIndex: resaltada ? 1 : 0,
                background: sel ? "var(--velo-sel)" : vacio ? "var(--velo-vacio)" : resaltada ? "var(--velo-encima)" : "var(--velo-claro)",
                color: sel ? "var(--sobre-negro)" : vacio ? E.humo : E.tinta,
                backdropFilter: "blur(9px)", WebkitBackdropFilter: "blur(9px)",
                transform: resaltada ? "translateY(-2px) scale(1.012)" : atenuada ? "scale(0.996)" : "none",
                opacity: atenuada ? 0.8 : 1,
                boxShadow: resaltada ? "0 14px 30px -14px rgba(0,0,0,.55)" : "0 0 0 rgba(0,0,0,0)",
                transition: "transform 420ms cubic-bezier(.2,.9,.25,1), background-color 420ms cubic-bezier(.2,.9,.25,1), box-shadow 420ms cubic-bezier(.2,.9,.25,1), opacity 420ms ease, color 240ms ease",
              }}
            >
              <span style={{ flex: 1, minWidth: 0, fontWeight: 600, fontSize: 15, letterSpacing: "-0.01em" }}>{c}</span>
              <span style={{
                fontFamily: E.display, fontWeight: 800, fontSize: 17, letterSpacing: "-0.03em",
                fontVariantNumeric: "tabular-nums", minWidth: 44, textAlign: "right",
                color: vacio && !sel ? E.niebla : undefined,
              }}>
                {n}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          disabled={!relampagoDisponible}
          onClick={onRelampago}
          onPointerEnter={() => setEncima(null)}
          style={{
            display: "flex", alignItems: "center", gap: 12, width: "100%", marginTop: 4,
            padding: "16px 14px", borderRadius: 12, border: "none", textAlign: "left",
            background: "var(--velo-claro)", color: E.tinta,
            backdropFilter: "blur(9px)", WebkitBackdropFilter: "blur(9px)",
            cursor: relampagoDisponible ? "pointer" : "default",
          }}
        >
          <span style={{
            flex: 1, fontFamily: E.display, fontWeight: 800, fontSize: 16,
            textTransform: "uppercase", letterSpacing: "-0.01em",
          }}>
            Modo relámpago
          </span>
          <Zap size={16} />
        </button>
      </div>
      <p style={{ fontSize: 12.5, color: E.humo, margin: "8px 2px 0", lineHeight: 1.5 }}>
        Relámpago sale de todas las preguntas de exámenes y termina en cuanto fallas una.
      </p>

      <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${E.linea}`, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", fontSize: 13, color: E.humo }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
            Tema
            <select
              value={tema}
              onChange={(e) => onTema(e.target.value)}
              style={{ fontFamily: E.texto, fontSize: 13, color: E.tinta, padding: "6px 8px", borderRadius: 8, border: `1px solid ${E.linea}`, background: "var(--superficie)" }}
            >
              {temas.map((t) => (<option key={t} value={t}>{t}</option>))}
            </select>
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input type="checkbox" checked={incluirInventadas} onChange={(e) => onIncluirInventadas(e.target.checked)} />
            Incluir preguntas inventadas por IA
          </label>
        </div>

        {disponibles === 0 && (
          <p style={{ fontSize: 13, color: E.mal, margin: 0, lineHeight: 1.5 }}>
            No queda ninguna pregunta con esos filtros. Prueba con otro examen o tema, o vuelve a "Todas".
          </p>
        )}
      </div>

      {/* Cuántas y Empezar van en una barra pegada abajo: con quince exámenes
          en la lista había que bajar hasta el final para poder empezar. */}
      <div style={{
        position: "sticky", bottom: 0, zIndex: 5, margin: "16px -14px 0", padding: "10px 14px max(12px, env(safe-area-inset-bottom))",
        background: "var(--fondo)", borderTop: `1px solid ${E.linea}`, boxShadow: "0 -10px 24px -18px rgba(0,0,0,.35)",
      }}>
        <div style={{ fontSize: 11.5, color: E.humo, marginBottom: 8, display: "flex", justifyContent: "space-between", gap: 8 }}>
          <span>{etiquetaSeleccion}</span>
          <span><strong style={{ color: E.tinta, fontWeight: 600 }}>{disponibles}</strong> disponibles</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <button type="button" aria-label="Quitar preguntas" onClick={() => paso(-1)} disabled={disponibles === 0 || cantidadActual <= 1} style={botonPaso}>−</button>
          <input
            type="text"
            aria-label="Cuántas preguntas"
            className="campo-cantidad"
            value={borrador !== null ? borrador : (typeof numPreguntas === "number" ? String(Math.min(numPreguntas, disponibles)) : "")}
            placeholder={String(borrador !== null && typeof antesDeEditar.current === "number" ? Math.min(antesDeEditar.current, disponibles) : cantidadActual)}
            onFocus={() => { antesDeEditar.current = numPreguntas; setBorrador(""); }}
            onChange={(e) => {
              const limpio = e.target.value.replace(/\D/g, "").slice(0, 4);
              setBorrador(limpio);
              const v = parseInt(limpio, 10);
              // Se aplica mientras escribes (por si pulsas Empezar sin salir
              // del campo); borrarlo todo devuelve lo que había antes.
              onNumPreguntas(Number.isNaN(v) || v <= 0 ? antesDeEditar.current : v);
            }}
            onBlur={() => {
              setBorrador(null);
              onNumPreguntas((v) => (typeof v === "number" ? Math.max(1, Math.min(v, disponibles)) : v));
            }}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            inputMode="numeric"
            pattern="[0-9]*"
            style={{
              width: "2.6ch", fontFamily: E.display, fontWeight: 800, fontSize: 30, lineHeight: 1,
              letterSpacing: "-0.035em", color: E.tinta, background: "none", border: "none",
              borderRadius: 0, padding: "0 2px 3px", textAlign: "center",
              boxShadow: `inset 0 -2px 0 ${E.linea}`, fontVariantNumeric: "tabular-nums",
            }}
          />
          <button type="button" aria-label="Añadir preguntas" onClick={() => paso(1)} disabled={disponibles === 0 || cantidadActual >= disponibles} style={botonPaso}>+</button>
          <button
            type="button"
            onClick={onEmpezar}
            disabled={disponibles === 0}
            style={{
              flex: 1, minWidth: 0, marginLeft: 6, background: E.negro, color: "var(--sobre-negro)", padding: "15px 16px", borderRadius: 12,
              border: "none", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center",
              justifyContent: "space-between", cursor: disponibles === 0 ? "default" : "pointer",
              opacity: disponibles === 0 ? 0.5 : 1,
            }}
          >
            <span>Empezar</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function Simulacros({ questions, user, onStreakAnswer, onProgresoDiario, onFallo, onRespuestaPregunta, favoritos, onToggleFavorito, miRacha, preguntasProgreso, fallos, filtroPedido, onFiltroAplicado }) {
  const activa = React.useContext(PestanaActiva);
  const [incluirInventadas, setIncluirInventadas] = useState(false);
  const base = useMemo(() => (incluirInventadas ? questions : questions.filter((q) => !q.inventada)), [questions, incluirInventadas]);
  // El DSM-5-TR sale aquí como un examen más, pero relámpago (más abajo)
  // sigue filtrando con esExamen, que solo acepta ediciones del PIR.
  const cursos = useMemo(() => cursosDelDesplegable(base), [base]);
  // Exámenes elegidos. Vacía significa "todos". Antes era un único curso.
  const [cursosSel, setCursosSel] = useState([]);

  // De dónde salen las preguntas. Hasta ahora solo se podía tirar al azar de
  // un examen, así que saber por "Dónde fallas" que vas flojo en un tema no
  // servía para practicarlo.
  const [origen, setOrigen] = useState("todas");
  const [tema, setTema] = useState("Todos");

  // Lo INTENTADO, no lo acertado: "No realizadas" es lo que no has llegado a
  // contestar nunca — misma definición que la pestaña "Pendientes" del Banco.
  const intentadaPorId = useMemo(
    () => indicePorId(preguntasProgreso, "pregunta_id", (p) => (p.veces || 0) > 0),
    [preguntasProgreso]
  );
  const falladaPorId = useMemo(
    () => indicePorId(fallos, "pregunta_id", (f) => (f.veces || 0) > 0),
    [fallos]
  );

  const temas = useMemo(() => ["Todos", ...temasDisponibles(base)], [base]);

  // Un tema puede no existir en el examen elegido (y al revés): en cuanto la
  // combinación se queda sin preguntas, el contador lo canta y el botón se
  // desactiva, en vez de empezar una tirada vacía.
  const filtradas = useMemo(
    () => filtrarPreguntas(base, { cursos: cursosSel, tema, origen }, intentadaPorId, falladaPorId),
    [base, cursosSel, tema, origen, intentadaPorId, falladaPorId]
  );
  const disponibles = filtradas.length;
  // Cuántas quedan por examen con el origen y el tema elegidos: lo que se ve
  // en cada fila de la lista.
  const examenesLista = useMemo(() => cursos.filter((c) => c !== "Todos"), [cursos]);
  const conteosPorExamen = useMemo(() => {
    const m = {};
    examenesLista.forEach((c) => {
      m[c] = filtrarPreguntas(base, { curso: c, tema, origen }, intentadaPorId, falladaPorId).length;
    });
    return m;
  }, [examenesLista, base, tema, origen, intentadaPorId, falladaPorId]);

  // Vacío hasta que eliges: se usa CANTIDAD_POR_DEFECTO (ver SelectorExamenes).
  const [numPreguntas, setNumPreguntas] = useState("");
  const [state, setState] = useState("config");
  const [pool, setPool] = useState([]);
  const [poolOriginal, setPoolOriginal] = useState([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [resultados, setResultados] = useState({});
  const [primerIntento, setPrimerIntento] = useState(null);
  const [preguntaAbierta, setPreguntaAbierta] = useState(null);
  const [ronda, setRonda] = useState(1);
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [relampago, setRelampago] = useState(false);
  const [rachaViva, setRachaViva] = useState(0);
  // El récord se congela al empezar la tirada: `miRacha.racha_record` se
  // actualiza en vivo (registrarAcierto lo sube en cuanto superas el anterior),
  // así que compararse contra él directamente daba siempre empate y el fueguito
  // no se encendía nunca.
  const [recordPrevio, setRecordPrevio] = useState(0);

  useEffect(() => {
    let timer;
    // En otra pestaña el reloj se para: el tiempo de la tirada es el que
    // pasas contestando, no el que la dejas aparcada.
    if (state === "running" && activa) {
      timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [state, activa]);

  // OJO con el sitio: estos dos efectos leen `state` y `disponibles`, así que
  // tienen que ir DESPUÉS de los useState. Estaban más arriba, y como el array
  // de dependencias se evalúa en el momento, `state` se tocaba antes de
  // existir: ReferenceError al dibujar, árbol desmontado y pantalla vacía.

  // "Practicar" desde "Dónde fallas" llega como un filtro ya elegido. Se
  // aplica una vez y se avisa al raíz para que lo suelte: si no, volver a
  // esta pestaña lo reimpondría encima de lo que hubieras cambiado a mano.
  useEffect(() => {
    if (!filtroPedido || state !== "config") return;
    const aplicado = aplicarFiltroPedido(filtroPedido, { cursos, temas });
    setCursosSel(aplicado.curso && aplicado.curso !== "Todos" ? [aplicado.curso] : []);
    setTema(aplicado.tema);
    setOrigen(aplicado.origen);
    if (onFiltroAplicado) onFiltroAplicado();
  }, [filtroPedido, state, cursos, temas]);

  // La cantidad pedida NO se recorta al cambiar de filtro: si se recortara, al
  // añadir otro examen el tope volvería a subir y la cantidad se quedaría en el
  // recorte. Quien la usa (el campo y el arranque) siempre aplica el tope real.

  // Lo guardado al abrir la pestaña. Se lee una sola vez: mientras haya una
  // tirada en marcha, la fuente de verdad es el estado de React.
  const [tiradaGuardada, setTiradaGuardada] = useState(() => leerTiradaGuardada(user.name));

  // El banco puede no estar cargado aún al montar, así que la reconstrucción
  // se hace aquí y no al leer. Si alguna pregunta ya no existe (se corrigió
  // el banco entre medias) se quitan SOLO esas y el resto sigue: antes se
  // descartaba la tirada entera y con ella 150 respuestas. NO volver a
  // "todo o nada" (ver `reconstruirTirada` y el apartado de la tirada en el
  // servidor de CLAUDE.md).
  const tiradaLista = useMemo(
    () => reconstruirTirada(tiradaGuardada, questions),
    [tiradaGuardada, questions]
  );

  // Subida al servidor: se agrupa (varias respuestas seguidas son una sola
  // subida) y se intenta adelantar al esconderse la página, que es cuando un
  // móvil la suspende. Es a mejor esfuerzo: una petición normal puede no
  // llegar a salir si el sistema congela la página a la vez, y entonces el
  // servidor se queda una respuesta por detrás (la copia del navegador no).
  const subidaTiradaRef = useRef(null);
  const ultimaTiradaRef = useRef(null);
  // Identifica ESTA tirada, para que una lápida de borrado no se confunda con
  // otra posterior ni dependa del reloj de ningún aparato.
  const tiradaIdRef = useRef(null);

  // Quien manda en la pantalla mientras la lectura del servidor está en el
  // aire: si en ese rato descartas, terminas o empiezas otra tirada, la
  // respuesta tardía no puede resucitar la vieja.
  const estadoRef = useRef("config");
  estadoRef.current = state;
  const descartadaRef = useRef(false);

  // Al abrir: si el servidor tiene una copia más reciente que la del
  // navegador (otro dispositivo, o el navegador la perdió) se usa esa; y si la
  // del navegador es más reciente, se sube.
  useEffect(() => {
    let vivo = true;
    leerTiradaServidor().then((remota) => {
      if (!vivo || descartadaRef.current || estadoRef.current !== "config") return;
      if (remota === undefined) return;   // no se pudo leer: no se decide nada
      const lapida = leerTiradaBorrada(user.name);
      if (remota && lapida) {
        // ¿Es la misma tirada que se terminó o descartó? Por identidad si la
        // hay; si es una de antes de que existiera, por fechas.
        const esLaMisma = remota.tiradaId && lapida.id ? remota.tiradaId === lapida.id : (remota.guardadoEn || 0) <= (lapida.en || 0);
        if (esLaMisma) { borrarTiradaServidor(user.name, lapida.id); return; }   // su borrado no llegó: se reintenta
        limpiarTiradaBorrada(user.name);   // es otra, posterior y buena
      }
      const local = leerTiradaGuardada(user.name);
      if (!remota) limpiarTiradaBorrada(user.name);   // confirmado: ya no queda nada que vigilar
      if (!remota) {
        // Confirmado: no hay copia en el servidor. Si este aparato ya la había
        // subido, lo más probable es que se terminó o descartó en otro: NO se
        // vuelve a subir (la resucitaría allí). La copia local se deja como
        // está a propósito: borrarla por "el servidor no la ve" sería perder un
        // examen entero si el servidor falla por otro motivo (una política de
        // lectura mal puesta devuelve vacío sin dar error), y lo peor que pasa
        // si se deja es ver una tirada vieja que se descarta con un toque.
        // Si nunca se subió (sin red, tabla recién creada), sí se sube.
        if (local && !tiradaYaSubida(user.name)) guardarTiradaServidor(user.name, local);
        return;
      }
      if (Date.now() - (remota.guardadoEn || 0) > MAX_EDAD_TIRADA_MS) {
        borrarTiradaServidor(user.name, remota.tiradaId);   // caducada: no se queda ahí para siempre
        if (local && local.tiradaId !== remota.tiradaId && Date.now() - (local.guardadoEn || 0) <= MAX_EDAD_TIRADA_MS) guardarTiradaServidor(user.name, local);
        return;
      }
      const mejor = tiradaMasReciente(local, remota);
      if (mejor === remota && remota !== local) {
        guardarTirada(user.name, remota);
        setTiradaGuardada((actual) => tiradaMasReciente(actual, remota));
      } else if (local && local !== remota) {
        guardarTiradaServidor(user.name, local);
      }
    });
    return () => { vivo = false; };
  }, [user.name]);

  useEffect(() => {
    const subirYa = () => {
      if (!ultimaTiradaRef.current) return;
      clearTimeout(subidaTiradaRef.current); subidaTiradaRef.current = null;
      const datos = ultimaTiradaRef.current; ultimaTiradaRef.current = null;
      guardarTiradaServidor(user.name, datos);
    };
    const alEsconder = () => { if (document.visibilityState === "hidden") subirYa(); };
    document.addEventListener("visibilitychange", alEsconder);
    window.addEventListener("pagehide", subirYa);
    return () => {
      document.removeEventListener("visibilitychange", alEsconder);
      window.removeEventListener("pagehide", subirYa);
      subirYa();   // la sección se desmonta (p. ej. al tocar la pestaña abierta): no se pierde la subida pendiente
    };
  }, [user.name]);

  const continuarTirada = () => {
    if (!tiradaLista) return;
    tiradaIdRef.current = tiradaLista.tiradaId || null;
    setPool(tiradaLista.pool); setPoolOriginal(tiradaLista.poolOriginal);
    setIdx(tiradaLista.idx); setAnswers(tiradaLista.answers); setResultados(tiradaLista.resultados);
    setPrimerIntento(tiradaLista.primerIntento || null); setPreguntaAbierta(null);
    setRonda(tiradaLista.ronda || 1); setSeconds(tiradaLista.seconds || 0);
    setSelected(tiradaLista.selected === undefined ? null : tiradaLista.selected);
    setRevealed(!!tiradaLista.revealed);
    setRelampago(!!tiradaLista.relampago);
    setRachaViva(tiradaLista.rachaViva || 0);
    setRecordPrevio(tiradaLista.recordPrevio || 0);
    setState("running");
  };

  const descartarTirada = () => {
    // Un toque de más aquí tiraba un examen de 150 preguntas: se pregunta.
    // A partir de la 2.ª vuelta `answers` solo trae las repetidas: lo contestado
    // de verdad está en `resultados` y en el total de la primera vuelta.
    const n = tiradaLista
      ? Math.max(tiradaLista.answers.length, Object.keys(tiradaLista.resultados || {}).length, (tiradaLista.primerIntento && tiradaLista.primerIntento.total) || 0)
      : 0;
    if (n > 0 && typeof window !== "undefined" && !window.confirm(`¿Descartar esta autoevaluación? Llevas ${n} preguntas contestadas y no se podrá recuperar.`)) return;
    descartadaRef.current = true;
    clearTimeout(subidaTiradaRef.current); subidaTiradaRef.current = null; ultimaTiradaRef.current = null;
    borrarTirada(user.name);
    borrarTiradaServidor(user.name, (tiradaLista && tiradaLista.tiradaId) || (tiradaGuardada && tiradaGuardada.tiradaId));
    setTiradaGuardada(null);
  };

  // Salir de una tirada a medias. Desde que las pestañas no se desmontan, una
  // tirada abierta se queda abierta aunque te vayas a otro sitio, así que
  // hace falta una salida a mano. No se pierde nada: la tirada ya está
  // guardada con cada respuesta, y al salir se queda como "Te quedaste a
  // medias", con Continuar y Descartar.
  const salirDeTirada = () => {
    setTiradaGuardada(leerTiradaGuardada(user.name));
    setPreguntaAbierta(null);
    setState("config");
  };

  // El cronómetro queda fuera de las dependencias a propósito: si no,
  // escribiría en el disco una vez por segundo. Se guarda con cada respuesta,
  // así que al retomar se pierden como mucho los segundos de la pregunta en
  // curso.
  useEffect(() => {
    if (state !== "running" || pool.length === 0) return;
    const poolIds = pool.map((q) => q.id);
    const mismos = poolOriginal.length === pool.length && poolOriginal.every((q, i) => q.id === poolIds[i]);
    if (!tiradaIdRef.current) tiradaIdRef.current = nuevoIdTirada();
    const datosTirada = {
      tiradaId: tiradaIdRef.current,
      guardadoEn: Date.now(),
      poolIds,
      poolOriginalIds: mismos ? null : poolOriginal.map((q) => q.id),
      idx, ronda, seconds, relampago, rachaViva, recordPrevio,
      selected, revealed,
      primerIntento,
      answers: answers.map((a) => ({ qId: a.qId, selected: a.selected, correct: a.correct })),
      resultados: Object.values(resultados).map((a) => ({ qId: a.qId, selected: a.selected, correct: a.correct })),
    };
    guardarTirada(user.name, datosTirada);
    ultimaTiradaRef.current = datosTirada;
    clearTimeout(subidaTiradaRef.current);
    subidaTiradaRef.current = setTimeout(() => {
      subidaTiradaRef.current = null; ultimaTiradaRef.current = null;
      guardarTiradaServidor(user.name, datosTirada);
    }, RETARDO_SUBIDA_TIRADA_MS);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, idx, ronda, answers, resultados, selected, revealed, rachaViva, pool, poolOriginal]);

  // Al terminar ya no hay nada que retomar.
  useEffect(() => {
    if (state === "done") {
      descartadaRef.current = true;
      clearTimeout(subidaTiradaRef.current); subidaTiradaRef.current = null; ultimaTiradaRef.current = null;
      borrarTirada(user.name); borrarTiradaServidor(user.name, tiradaIdRef.current); tiradaIdRef.current = null; setTiradaGuardada(null);
    }
  }, [state, user.name]);

  const start = () => {
    tiradaIdRef.current = nuevoIdTirada();
    if (filtradas.length === 0) return;
    const cantidad = Math.max(1, Math.min(typeof numPreguntas === "number" && numPreguntas > 0 ? numPreguntas : CANTIDAD_POR_DEFECTO, filtradas.length));
    const elegidas = tomarPreguntas(filtradas, cursosSel, cantidad);
    setPool(elegidas); setPoolOriginal(elegidas);
    setIdx(0); setAnswers([]); setSelected(null); setRevealed(false); setSeconds(0);
    setRonda(1); setResultados({}); setPrimerIntento(null); setPreguntaAbierta(null);
    setRelampago(false); setRachaViva(0);
    setTiradaGuardada(null);
    setState("running");
  };

  const startRelampago = () => {
    tiradaIdRef.current = nuevoIdTirada();
    const examenes = questions.filter((q) => !q.inventada && esExamen(q.curso));
    if (examenes.length === 0) return;
    const shuffled = [...examenes].sort(() => Math.random() - 0.5);
    setPool(shuffled); setPoolOriginal(shuffled);
    setIdx(0); setAnswers([]); setSelected(null); setRevealed(false); setSeconds(0);
    setRonda(1); setResultados({}); setPrimerIntento(null); setPreguntaAbierta(null);
    setRelampago(true); setRachaViva(0);
    setRecordPrevio((miRacha && miRacha.racha_record) || 0);
    setTiradaGuardada(null);
    setState("running");
  };

  const elegir = (i, e) => {
    if (revealed) return;
    if (e && e.currentTarget) e.currentTarget.blur();
    setSelected(i);
    setRevealed(true);
    const q = pool[idx];
    const correcto = i === q.correcta;
    if (ronda === 1) {
      if (relampago) {
        onStreakAnswer(correcto);
        if (correcto) setRachaViva((v) => v + 1);
      }
      if (onProgresoDiario) onProgresoDiario(correcto);
      if (!correcto && onFallo) onFallo(q);
      if (onRespuestaPregunta) onRespuestaPregunta(q, correcto);
    }
  };

  const next = async () => {
    const current = pool[idx];
    const correct = selected === current.correcta;
    const nextAnswers = [...answers, { qId: current.id, pregunta: current, selected, correct }];
    setAnswers(nextAnswers); setSelected(null); setRevealed(false);

    if (relampago) {
      const completo = correct && idx + 1 === pool.length;
      if (!correct || completo) {
        const nuevosResultados = {};
        nextAnswers.forEach((a) => { nuevosResultados[a.qId] = a; });
        setResultados(nuevosResultados);
        setPoolOriginal(nextAnswers.map((a) => a.pregunta));
        const correctCount = nextAnswers.filter((a) => a.correct).length;
        const total = nextAnswers.length;
        setPrimerIntento({ correctCount, total, completo });
        setState("done");
        return;
      }
      setIdx(idx + 1);
      return;
    }

    if (idx + 1 < pool.length) {
      setIdx(idx + 1);
      return;
    }

    // Se guarda el PRIMER intento de cada pregunta: la repetición de las
    // falladas no lo pisa. Así la pantalla de resultados sigue marcando el
    // error aunque luego se acierte (lo pidió así, y es lo que enseña la nota).
    const nuevosResultados = { ...resultados };
    nextAnswers.forEach((a) => { if (!nuevosResultados[a.qId]) nuevosResultados[a.qId] = a; });
    setResultados(nuevosResultados);

    if (ronda === 1) {
      setPrimerIntento({ correctCount: nextAnswers.filter((a) => a.correct).length, total: nextAnswers.length });
    }

    const falladas = nextAnswers.filter((a) => !a.correct).map((a) => a.pregunta);
    if (falladas.length > 0) {
      setPool(falladas);
      setIdx(0);
      setAnswers([]);
      setRonda((r) => r + 1);
      return;
    }

    setState("done");
  };

  // El teclado: 1/2/3/4 eligen opción e Intro pasa de pregunta. Va DESPUÉS
  // de `elegir` y `next`, que son las dos que llama: un efecto por encima de
  // lo que lee tumba la app entera (ver la regla de los hooks en CLAUDE.md).
  // Qué hace cada tecla lo decide `accionDeTecla`, que se prueba sola; aquí
  // solo quedan las guardas del navegador.
  //
  // Va igual que el Intro de las flashcards, que es el que se arregló para el
  // iPad: en el iPad el foco se queda en el último botón tocado (la pestaña,
  // "Empezar", una opción…), y la versión anterior se apartaba ante un botón
  // con Intro para no pisarlo — así que en el iPad Intro no pasaba de
  // pregunta. Ahora el oyente va en CAPTURA, se queda la tecla, le quita el
  // foco al botón (si no, ese mismo Intro o espacio lo pulsaría y pasaría
  // dos preguntas) y solo se aparta si el foco está en otra pantalla abierta
  // encima (el Banco, el Ranking, un panel).
  const tiradaRef = useRef(null);
  useEffect(() => {
    if (state !== "running" || !activa) return undefined;
    const alPulsar = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const d = e.target;
      const etiqueta = d && d.tagName ? d.tagName.toLowerCase() : "";
      // Escribiendo en un campo manda el campo: si no, el "1" de una
      // cantidad o de una búsqueda contestaría la pregunta.
      if (etiqueta === "input" || etiqueta === "textarea" || etiqueta === "select") return;
      if (d && d.isContentEditable) return;
      const capa = d && d.closest ? d.closest("[data-sin-deslizar]") : null;
      if (capa && tiradaRef.current && capa !== tiradaRef.current) return;
      const q = pool[idx];
      if (!q) return;
      const accion = accionDeTecla(e.key, { revelada: revealed, numOpciones: q.opciones.length });
      if (!accion) return;
      e.preventDefault();
      e.stopPropagation();
      if (etiqueta === "button" && d.blur) d.blur();
      if (accion.tipo === "elegir") elegir(accion.indice);
      else next();
    };
    window.addEventListener("keydown", alPulsar, true);
    return () => window.removeEventListener("keydown", alPulsar, true);
  }, [state, activa, revealed, pool, idx, elegir, next]);

  if (questions.length === 0) {
    return (
      <div>
        <SectionTitle title="Autoevaluaciones" subtitle="Todavía no hay preguntas en el banco." />
        <Card style={{ textAlign: "center", color: "var(--niebla)", padding: "28px 16px" }}>
          Añade preguntas desde "Banco de preguntas" para poder hacer una autoevaluación.
        </Card>
      </div>
    );
  }

  if (state === "config") {
    return (
      <div>
        <SectionTitle title="Autoevaluaciones" subtitle="Elige de dónde salen las preguntas y cuántas quieres." />
        {tiradaLista && (() => {
          // Retomar: misma familia que el resto de la pantalla (gris de
          // bloque, rótulo pequeño, cifra en Cabinet, botón negro con flecha)
          // en vez del recuadro con borde rojo y dos botones gemelos.
          const hechas = tiradaLista.answers.length;
          const total = tiradaLista.pool.length;
          const cursosTirada = [...new Set(tiradaLista.pool.map((q) => q.curso))];
          const titulo = tiradaLista.relampago
            ? "Modo relámpago"
            : cursosTirada.length === 1 ? cursosTirada[0] : `${cursosTirada.length} exámenes`;
          const D = "'Cabinet Grotesk', 'Arial Black', sans-serif";
          return (
            <div style={{ marginBottom: 20, borderRadius: 16, background: "var(--bloque)", padding: "16px 16px 14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
                <span style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: "0.17em", textTransform: "uppercase", color: "var(--niebla)" }}>Te quedaste a medias</span>
                <span style={{ fontSize: 12.5, color: "var(--humo)", fontVariantNumeric: "tabular-nums" }}>
                  {tiradaLista.relampago ? `${hechas} seguidas` : `${hechas} de ${total}`}
                </span>
              </div>
              <div style={{ fontFamily: D, fontWeight: 800, fontSize: 24, lineHeight: 1, letterSpacing: "-0.02em", textTransform: "uppercase", color: "var(--negro)", margin: "8px 0 12px" }}>
                {titulo}
              </div>
              {tiradaLista.descartadas > 0 && (
                <div style={{ fontSize: 12.5, color: "var(--humo)", margin: "-4px 0 12px" }}>
                  {tiradaLista.descartadas === 1
                    ? "1 pregunta de este examen ya no está en el banco y se ha quitado."
                    : `${tiradaLista.descartadas} preguntas de este examen ya no están en el banco y se han quitado.`}
                </div>
              )}
              {!tiradaLista.relampago && (
                <div style={{ height: 3, borderRadius: 3, background: "var(--linea)", overflow: "hidden", marginBottom: 14 }}>
                  <div style={{ height: "100%", width: `${Math.round((hechas / Math.max(total, 1)) * 100)}%`, background: "var(--negro)" }} />
                </div>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <button type="button" onClick={continuarTirada} style={{
                  flex: 1, background: "var(--negro)", color: "var(--sobre-negro)", border: "none", borderRadius: 12,
                  padding: "14px 16px", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center",
                  justifyContent: "space-between", cursor: "pointer", fontFamily: "inherit",
                }}>
                  <span>Continuar</span><span aria-hidden="true">→</span>
                </button>
                <button type="button" onClick={descartarTirada} style={{
                  background: "none", border: "none", padding: "8px 2px", fontSize: 13.5, fontWeight: 600,
                  color: "var(--humo)", cursor: "pointer", fontFamily: "inherit",
                }}>
                  Descartar
                </button>
              </div>
            </div>
          );
        })()}
        <SelectorExamenes
          origenes={[
            { id: "todas", texto: "Todas" },
            { id: "nohechas", texto: "No realizadas" },
            { id: "fallos", texto: "Falladas" },
          ]}
          origen={origen}
          onOrigen={setOrigen}
          cursos={examenesLista}
          cursosSel={cursosSel}
          onCursosSel={setCursosSel}
          conteos={conteosPorExamen}
          tema={tema}
          temas={temas}
          onTema={setTema}
          incluirInventadas={incluirInventadas}
          onIncluirInventadas={setIncluirInventadas}
          numPreguntas={numPreguntas}
          onNumPreguntas={setNumPreguntas}
          disponibles={disponibles}
          onEmpezar={start}
          onRelampago={startRelampago}
          relampagoDisponible={questions.filter((q) => !q.inventada && esExamen(q.curso)).length > 0}
        />
      </div>
    );
  }

  if (state === "running") {
    const q = pool[idx];
    const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
    const ss = String(seconds % 60).padStart(2, "0");
    const esCorrecta = selected === q.correcta;
    const E = ESTILO_EXAMENES;
    // La que tienes revelada delante todavía no está en `answers` (entra al
    // pulsar "Siguiente"), así que se le pasa aparte: si no, el marcador iría
    // siempre una pregunta por detrás de lo que acabas de ver en pantalla.
    const marcador = marcadorTirada(answers, ronda, primerIntento, revealed ? esCorrecta : null);
    const totalPool = pool.length;
    const segmentos = totalPool <= 40;
    const tonoSegmento = (i) => {
      if (i < idx) return answers[i] && answers[i].correct ? E.bien : E.mal;
      if (i === idx) return revealed ? (esCorrecta ? E.bien : E.mal) : E.negro;
      return E.linea;
    };
    return (
      <div ref={tiradaRef} data-sin-deslizar="" style={{ fontFamily: E.texto, color: E.tinta }}>
        <style>{`
          @keyframes acertarPulso {
            0% { box-shadow: 0 0 0 0 rgba(27,107,79,0.45); }
            70% { box-shadow: 0 0 0 10px rgba(27,107,79,0); }
            100% { box-shadow: 0 0 0 0 rgba(27,107,79,0); }
          }
          .acierto-anim { animation: acertarPulso 0.6s ease-out; }
          .opcion-quiz { transition: border-color .15s, box-shadow .15s, transform .15s; }
          @media (any-hover: hover) {
            .opcion-quiz:not(:disabled):hover { border-color: var(--niebla) !important; box-shadow: 0 6px 18px -12px rgba(0,0,0,.35) !important; transform: translateY(-1px); }
          }
          .opcion-quiz:not(:disabled):active { transform: scale(.995); }
        `}</style>
        <button type="button" onClick={salirDeTirada} style={ESTILO_SALIR}>
          <ChevronRight size={15} style={{ transform: "rotate(180deg)" }} /> Salir de la autoevaluación
        </button>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, fontFamily: E.texto }}>
          <span style={{ fontSize: 13, color: relampago ? "#9C7A2C" : "var(--humo)", fontWeight: relampago ? 700 : 500, display: "flex", alignItems: "center", gap: 4 }}>
            {relampago && <Zap size={13} color="#C89B3C" />}
            {relampago ? "Modo relámpago · " : (ronda > 1 ? `Repaso de falladas (ronda ${ronda}) · ` : "")}Pregunta {idx + 1} de {totalPool}
          </span>
          <span style={{ fontSize: 13, color: "var(--humo)", fontWeight: relampago ? 700 : 500, display: "flex", alignItems: "center", gap: 10, fontVariantNumeric: "tabular-nums" }}>
            {relampago && (
              <span style={{ display: "flex", alignItems: "center", gap: 3 }} title={rachaViva > recordPrevio ? "¡Nuevo récord!" : `Récord: ${recordPrevio}`}>
                <Flame
                  size={13}
                  color={rachaViva > recordPrevio ? "#E8672B" : "#A2A2AB"}
                  fill={rachaViva > recordPrevio ? "#E8672B" : "none"}
                  style={rachaViva > recordPrevio ? { filter: "drop-shadow(0 0 3px rgba(232,103,43,.7))" } : undefined}
                />
                <span style={{ color: rachaViva > recordPrevio ? "#E8672B" : "var(--niebla)", fontWeight: 700 }}>{rachaViva}</span>
              </span>
            )}
            {/* El marcador NO se pone en relámpago: allí la llama ya enseña
                ese mismo número (la racha acaba con el primer fallo), y dos
                cifras iguales juntas solo son ruido. */}
            {!relampago && (
              <span style={{ display: "flex", alignItems: "center", gap: 9 }} title={`${marcador.aciertos} acertadas · ${marcador.fallos} falladas${ronda > 1 ? " (de la primera vuelta)" : ""}`}>
                <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                  <Check size={13} color="currentColor" strokeWidth={3} style={{ color: marcador.aciertos > 0 ? E.bien : RAYA }} />
                  <span style={{ color: marcador.aciertos > 0 ? E.tinta : E.niebla, fontWeight: 600 }}>{marcador.aciertos}</span>
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                  <X size={13} color="currentColor" strokeWidth={3} style={{ color: marcador.fallos > 0 ? E.mal : RAYA }} />
                  <span style={{ color: marcador.fallos > 0 ? E.tinta : E.niebla, fontWeight: 600 }}>{marcador.fallos}</span>
                </span>
              </span>
            )}
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Clock size={13} /> {mm}:{ss}</span>
          </span>
        </div>
        {/* Progreso: con pocas preguntas, un segmento por pregunta pintado de
            lo que te salió; con muchas (relámpago), una barra continua. */}
        {segmentos ? (
          <div aria-hidden="true" style={{ display: "flex", gap: 3, marginTop: 12 }}>
            {pool.map((p, i) => (
              <span key={i} style={{ flex: 1, height: 3, borderRadius: 3, background: tonoSegmento(i), transition: "background-color .25s" }} />
            ))}
          </div>
        ) : (
          <div aria-hidden="true" style={{ height: 3, borderRadius: 3, background: E.linea, marginTop: 12, overflow: "hidden" }}>
            <div style={{ height: "100%", background: E.negro, width: `${(idx / totalPool) * 100}%`, transition: "width .3s" }} />
          </div>
        )}
        <div style={{ marginTop: 16, background: "var(--tarjeta-pregunta)", border: "1px solid var(--borde-pregunta)", boxShadow: "var(--sombra-pregunta)", borderRadius: 24, padding: "clamp(20px, 4vw, 38px)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <span style={{ fontWeight: 600, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: E.niebla }}>{etiquetaOrigen(q)}</span>
            {onToggleFavorito && <FavoritoBtn pregunta={q} favoritos={favoritos} onToggle={onToggleFavorito} />}
          </div>
          <p style={{ margin: "12px 0 0", fontSize: "clamp(19px, 2.3vw, 24px)", lineHeight: 1.4, fontWeight: 600, letterSpacing: "-0.015em", color: E.negro, whiteSpace: "pre-line" }}>{q.pregunta}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 11, marginTop: 26 }}>
            {q.opciones.map((op, i) => {
              const letra = String.fromCharCode(65 + i);
              const esLaCorrecta = i === q.correcta;
              const esLaElegida = revealed && i === selected && !esLaCorrecta;
              let tono = { border: `1px solid ${E.linea}`, background: "var(--superficie)", boxShadow: "0 1px 2px rgba(0,0,0,.04)" };
              let letraTono = { background: "var(--bloque)", color: E.humo };
              if (revealed && esLaCorrecta) {
                tono = { border: `1px solid ${E.bien}`, background: E.bienSuave, boxShadow: "none" };
                letraTono = { background: E.bien, color: "#fff" };
              } else if (esLaElegida) {
                tono = { border: `1px solid ${E.mal}`, background: E.malSuave, boxShadow: "none" };
                letraTono = { background: E.mal, color: "#fff" };
              }
              return (
                <button
                  type="button"
                  key={`${ronda}-${q.id}-${i}`}
                  className={`opcion-quiz${revealed && esLaCorrecta ? " acierto-anim" : ""}`}
                  onClick={(e) => elegir(i, e)}
                  disabled={revealed}
                  style={{
                    display: "flex", gap: 16, alignItems: "center", width: "100%", textAlign: "left",
                    padding: "16px 20px 16px 16px", borderRadius: 16, color: E.tinta,
                    cursor: revealed ? "default" : "pointer",
                    opacity: revealed && !esLaCorrecta && !esLaElegida ? 0.45 : 1,
                    ...tono,
                  }}
                >
                  <span style={{
                    flex: "none", width: 34, height: 34, borderRadius: 10, display: "grid", placeItems: "center",
                    fontFamily: E.display, fontWeight: 800, fontSize: 14, ...letraTono,
                  }}>
                    {revealed && esLaCorrecta ? <Check size={15} strokeWidth={2.8} />
                      : esLaElegida ? <X size={15} strokeWidth={2.8} />
                      : letra}
                  </span>
                  <span style={{ flex: 1, fontSize: "clamp(15px, 1.6vw, 17px)", lineHeight: 1.45 }}>{op}</span>
                </button>
              );
            })}
          </div>
          {revealed && (
            <div style={{ marginTop: 20 }}>
              <p style={{ margin: 0, fontWeight: 600, fontSize: 14.5, color: esCorrecta ? E.bien : E.mal }}>
                {esCorrecta ? "¡Correcto!" : `Incorrecto. La respuesta correcta es la ${String.fromCharCode(65 + q.correcta)}.`}
              </p>
              {relampago && !esCorrecta && <p style={{ marginTop: 6, fontWeight: 600, fontSize: 13.5, color: E.tinta }}>La racha del modo relámpago termina aquí.</p>}
              {q.explicacion && (
                <div style={{ marginTop: 12, background: "var(--superficie)", borderLeft: `3px solid ${esCorrecta ? E.bien : E.mal}`, borderRadius: 12, padding: "16px 18px", fontSize: 14.5, lineHeight: 1.6, color: E.tinta, whiteSpace: "pre-line" }}>
                  {q.explicacion}
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={next}
            disabled={!revealed}
            style={{
              display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", marginTop: 24,
              background: revealed ? E.negro : "var(--boton-apagado)", color: revealed ? "var(--sobre-negro)" : E.humo,
              padding: "18px 20px", borderRadius: 14, border: "none",
              fontWeight: 600, fontSize: 15, cursor: revealed ? "pointer" : "default", transition: "background-color .2s, color .2s",
            }}
          >
            <span>{(idx + 1 === totalPool || (relampago && revealed && !esCorrecta)) ? "Terminar" : "Siguiente"}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    );
  }

  const total = poolOriginal.length;
  const aciertosPrimeraVuelta = primerIntento ? primerIntento.correctCount : total;
  const pctPrimeraVuelta = total > 0 ? Math.round((aciertosPrimeraVuelta / total) * 100) : 0;
  const abierta = preguntaAbierta != null ? resultados[preguntaAbierta] : null;
  const relampagoCompleto = relampago && primerIntento && primerIntento.completo;
  const E = ESTILO_EXAMENES;
  const reloj = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  const cursoLabel = cursosSel.length === 0
    ? "todos los exámenes"
    : cursosSel.length === 1 ? cursosSel[0] : `${cursosSel.length} exámenes`;
  const fallosPrimeraVuelta = total - aciertosPrimeraVuelta;
  const abiertaNumero = preguntaAbierta != null ? poolOriginal.findIndex((q) => q.id === preguntaAbierta) + 1 : 0;

  return (
    <div style={{ fontFamily: E.texto, color: E.tinta, margin: "-4px 0 0" }}>
      <div style={{ padding: "18px 0 22px", borderBottom: `1px solid ${E.linea}` }}>
        <span style={{ display: "block", fontWeight: 500, fontSize: 10.5, letterSpacing: "0.17em", textTransform: "uppercase", color: E.niebla }}>
          {relampago ? (relampagoCompleto ? "¡Racha perfecta!" : "Racha terminada") : "A la primera"}
        </span>
        <span style={{
          display: "block", fontFamily: E.display, fontWeight: 800, lineHeight: 0.88, letterSpacing: "-0.045em",
          fontSize: "clamp(62px,19vw,92px)", fontVariantNumeric: "tabular-nums", margin: "8px 0 6px", color: E.negro,
        }}>
          {relampago ? aciertosPrimeraVuelta : `${pctPrimeraVuelta}%`}
        </span>
        <span style={{ display: "block", fontSize: 14, lineHeight: 1.5, color: E.humo }}>
          {relampago ? (
            relampagoCompleto
              ? `¡Has respondido bien las ${total} preguntas de todos los exámenes sin fallar ninguna!`
              : `Acertaste ${aciertosPrimeraVuelta} de ${total} antes de fallar.`
          ) : (
            <>
              <b style={{ color: E.tinta, fontWeight: 600 }}>{aciertosPrimeraVuelta} de {total}</b> a la primera, en {reloj(seconds)} de {cursoLabel}.
            </>
          )}
        </span>
        <div style={{ display: "flex", gap: 16, marginTop: 14, fontSize: 12.5, fontVariantNumeric: "tabular-nums" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: E.bien, fontWeight: 600 }}>
            <Check size={13} strokeWidth={2.6} />{aciertosPrimeraVuelta}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: E.mal, fontWeight: 600 }}>
            <X size={13} strokeWidth={2.6} />{fallosPrimeraVuelta}
          </span>
          {!relampago && (
            <span style={{ color: E.niebla }}>{reloj(Math.round(seconds / Math.max(1, total)))} por pregunta</span>
          )}
        </div>
      </div>

      <div style={{ padding: "20px 0 22px" }}>
        <h2 style={{ fontFamily: E.display, fontWeight: 800, fontSize: 15, textTransform: "uppercase", letterSpacing: "-0.01em", margin: 0 }}>Repasa</h2>
        <p style={{ marginTop: 6, fontSize: 11.5, lineHeight: 1.5, color: E.niebla, maxWidth: "40ch" }}>
          Toca una pregunta para verla. El color es el de tu primer intento.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(42px,1fr))", gap: 7, marginTop: 14 }}>
          {poolOriginal.map((q, i) => {
            const r = resultados[q.id];
            const correcta = r ? r.correct : true;
            const c = correcta ? E.bien : E.mal;
            const abiertaAqui = preguntaAbierta === q.id;
            return (
              <button
                key={q.id}
                type="button"
                aria-label={`Pregunta ${i + 1}, ${correcta ? "acertada" : "fallada"} a la primera`}
                onClick={() => setPreguntaAbierta(abiertaAqui ? null : q.id)}
                style={{
                  aspectRatio: "1", borderRadius: 10, padding: 0, cursor: "pointer",
                  border: `1.5px solid ${abiertaAqui ? c : correcta ? "rgba(27,107,79,0.55)" : "rgba(158,43,32,0.55)"}`,
                  background: abiertaAqui ? c : "var(--superficie)",
                  color: abiertaAqui ? "#fff" : c,
                  fontFamily: E.display, fontWeight: 800, fontSize: 13,
                  display: "grid", placeItems: "center",
                }}
              >
                {i + 1}
              </button>
            );
          })}
        </div>

        {abierta && (
          <div style={{ marginTop: 16, border: `1px solid ${E.linea}`, borderRadius: 14, overflow: "hidden" }}>
            <div style={{ padding: "14px 15px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <span style={{ display: "block", fontWeight: 500, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: E.niebla, marginBottom: 6 }}>
                  {etiquetaOrigen(abierta.pregunta)} · Pregunta {abiertaNumero}
                </span>
                {onToggleFavorito && (
                  <FavoritoBtn pregunta={abierta.pregunta} favoritos={favoritos} onToggle={onToggleFavorito} />
                )}
              </div>
              <span style={{ display: "block", fontSize: 14.5, lineHeight: 1.4, color: E.tinta, whiteSpace: "pre-line" }}>
                {abierta.pregunta.pregunta}
              </span>
            </div>
            <div style={{ padding: "12px 15px 14px" }}>
              {abierta.pregunta.opciones.map((op, j) => {
                const esBien = j === abierta.pregunta.correcta;
                const esMal = j === abierta.selected && !esBien;
                const tono = esBien ? { border: `1px solid ${E.bien}`, background: E.bienSuave, color: E.bien }
                  : esMal ? { border: `1px solid ${E.mal}`, background: E.malSuave, color: E.mal }
                  : { border: `1px solid ${E.linea}`, background: E.bloque, color: E.tinta };
                return (
                  <div key={j} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "11px 12px", borderRadius: 11, fontSize: 13.5, lineHeight: 1.4, marginTop: j ? 7 : 0, ...tono }}>
                    <span style={{ flex: "none", fontFamily: E.display, fontWeight: 800, fontSize: 11.5, textTransform: "uppercase", paddingTop: 2, color: "inherit" }}>
                      {"abcd"[j]}
                    </span>
                    <span>{op}</span>
                  </div>
                );
              })}
              {abierta.pregunta.explicacion && (
                <p style={{ fontSize: 13, color: E.humo, marginTop: 10, lineHeight: 1.5, whiteSpace: "pre-line" }}>{abierta.pregunta.explicacion}</p>
              )}
              <p style={{ marginTop: 10, fontSize: 12, color: E.humo }}>
                {abierta.correct ? "La acertaste a la primera." : `Contestaste la ${"abcd"[abierta.selected].toUpperCase()}.`}
              </p>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setState("config")}
        style={{
          width: "100%", background: E.negro, color: "var(--sobre-negro)", padding: "17px 18px", borderRadius: 12, border: "none",
          fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer",
        }}
      >
        <span>Volver a Exámenes</span>
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}

const TANDA_BANCO = 40;

function BancoPreguntas({ questions, user, onAdd, onUpdate, onDelete, favoritos, onToggleFavorito, preguntasProgreso }) {
  const [origen, setOrigen] = useState("reales"); // "reales" | "pendientes"
  const [showForm, setShowForm] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  const progresoPorId = useMemo(() => {
    const m = {};
    (preguntasProgreso || []).forEach((p) => { m[p.pregunta_id] = p; });
    return m;
  }, [preguntasProgreso]);

  const preguntasReales = useMemo(() => questions.filter((q) => !q.inventada), [questions]);
  const totalReales = preguntasReales.length;
  const hechasReales = useMemo(
    () => preguntasReales.filter((q) => progresoPorId[q.id] && progresoPorId[q.id].acertada).length,
    [preguntasReales, progresoPorId]
  );
  const pendientes = useMemo(
    () => preguntasReales.filter((q) => !progresoPorId[q.id] || !progresoPorId[q.id].veces),
    [preguntasReales, progresoPorId]
  );

  const porOrigen = origen === "pendientes" ? pendientes : preguntasReales;
  // Pintar las ~2100 tarjetas de golpe congelaba el móvil cada vez que se
  // abría el banco. Se pinta a tandas; el buscador sigue mirando la lista
  // entera, así que no se esconde nada, solo se dibuja menos.
  const [visibles, setVisibles] = useState(TANDA_BANCO);
  const cursos = useMemo(() => [...new Set(porOrigen.map((q) => q.curso))], [porOrigen]);
  const termino = busqueda.trim().toLowerCase();
  useEffect(() => { setVisibles(TANDA_BANCO); }, [origen, termino]);
  const filtered = termino
    ? porOrigen.filter((q) =>
        q.pregunta.toLowerCase().includes(termino) ||
        (q.opciones || []).some((o) => o.toLowerCase().includes(termino)) ||
        (q.explicacion || "").toLowerCase().includes(termino) ||
        (q.tema || "").toLowerCase().includes(termino)
      )
    : porOrigen;

  const cambiarOrigen = (o) => { setOrigen(o); setBusqueda(""); };

  return (
    <div>
      <SectionTitle
        title="Banco de preguntas"
        subtitle={`${hechasReales}/${totalReales} preguntas reales hechas con éxito`}
        action={origen === "reales" && (
          <button type="button" onClick={() => setShowForm((s) => !s)} style={styles.btnSecondary}>
            <Plus size={14} style={{ marginRight: 4 }} /> Añadir
          </button>
        )}
      />

      <div style={styles.tabsOrigen}>
        <button
          type="button"
          onClick={() => cambiarOrigen("reales")}
          style={{ ...styles.tabOrigenBtn, ...(origen === "reales" ? styles.tabOrigenActivo : {}) }}
        >
          Reales ({totalReales})
        </button>
        <button
          type="button"
          onClick={() => cambiarOrigen("pendientes")}
          style={{ ...styles.tabOrigenBtn, ...(origen === "pendientes" ? styles.tabOrigenActivoIA : {}) }}
        >
          <Eye size={13} style={{ marginRight: 4, verticalAlign: "-2px" }} /> Pendientes ({pendientes.length})
        </button>
      </div>

      {origen === "reales" && showForm && (
        <NuevaPregunta onAdd={(q) => { onAdd(q); setShowForm(false); }} cursos={cursos} />
      )}

      {porOrigen.length > 0 && (
        <div style={{ position: "relative", marginTop: 14, marginBottom: 16 }}>
          <Search size={16} color="#A2A2AB" style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Busca una palabra o frase dentro de las preguntas..."
            style={{ ...styles.input, paddingLeft: 38 }}
          />
          {busqueda && (
            <button type="button" onClick={() => setBusqueda("")} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", padding: 4 }}>
              <X size={15} color="#A2A2AB" />
            </button>
          )}
        </div>
      )}
      {termino && filtered.length === 0 && (
        <p style={{ fontSize: 13.5, color: "var(--niebla)", padding: "8px 0" }}>Ninguna pregunta contiene "{busqueda.trim()}".</p>
      )}
      {/* Se probó envolver la lista en un `<div key={origen|termino}>` para que
          React la reconstruyera entera al cambiar la búsqueda, como red contra
          tarjetas que se quedan de la búsqueda anterior. Medido en un navegador
          con la CPU 4 veces más lenta y las 2102 coincidiendo: pasa de 48 ms a
          141 ms por tecla, que ya se nota al escribir. No compensa pagar eso por
          una hipótesis, así que se queda fuera. */}
      {filtered.slice(0, visibles).map((q) => (
        <PreguntaCard key={q.id} q={q} isAdmin={user.isAdmin} onUpdate={onUpdate} onDelete={onDelete} favoritos={favoritos} onToggleFavorito={onToggleFavorito} progreso={progresoPorId[q.id]} />
      ))}
      {filtered.length > visibles && (
        <button
          type="button"
          onClick={() => setVisibles((v) => v + TANDA_BANCO)}
          style={{ ...styles.btnSecondary, width: "100%", justifyContent: "center", marginTop: 12 }}
        >
          Ver más ({filtered.length - visibles} restantes)
        </button>
      )}
    </div>
  );
}

function PreguntaGeneradaCard({ p, guardada, onGuardar }) {
  const [selected, setSelected] = useState(null);
  const revealed = selected !== null;
  return (
    <Card style={{ marginBottom: 10, borderLeft: "3px solid #8A5A9E" }}>
      <div style={{ fontSize: 11, color: "#8A5A9E", marginBottom: 4 }}>{etiquetaOrigen(p)}</div>
      <div style={{ fontSize: 14, color: "var(--tinta)", marginBottom: 8 }}>{p.pregunta}</div>
      {p.opciones.map((op, oi) => {
        let estilo = { ...styles.opcion };
        if (revealed) {
          if (oi === p.correcta) estilo = { ...estilo, ...styles.opcionCorrectaLegacy };
          else if (oi === selected) estilo = { ...estilo, borderColor: "var(--acento)", background: "var(--acento-suave)" };
        }
        return (
          <button type="button" key={oi} onClick={() => !revealed && setSelected(oi)} disabled={revealed} style={{ ...estilo, cursor: revealed ? "default" : "pointer", display: "flex", alignItems: "center", gap: 8 }}>
            {revealed && oi === p.correcta && <Check size={13} color="currentColor" style={{ color: CORRECTO }} />}
            {revealed && oi === selected && oi !== p.correcta && <X size={13} color="#A6362B" />}
            {op}
          </button>
        );
      })}
      {revealed && p.explicacion && <p style={{ fontSize: 13, color: "var(--humo)", marginTop: 8, whiteSpace: "pre-line" }}>{p.explicacion}</p>}
      {onGuardar && (
        <button
          type="button"
          onClick={onGuardar}
          disabled={guardada}
          style={{ ...styles.btnSecondary, marginTop: 10, ...(guardada ? { opacity: 0.6 } : {}) }}
        >
          {guardada ? <><Check size={13} style={{ marginRight: 4 }} /> Guardada</> : "Guardar en el banco"}
        </button>
      )}
    </Card>
  );
}

// Ojo + número: cuántas veces se ha respondido esta pregunta concreta (en
// Autoevaluaciones o Duelo), para poder llevar el control de cuáles del
// banco ya se han hecho. Gris si nunca se ha respondido, tinta si se ha
// respondido pero nunca acertado, verde si ya se acertó alguna vez.
function ProgresoPreguntaBadge({ progreso }) {
  const veces = progreso ? progreso.veces : 0;
  const acertada = !!(progreso && progreso.acertada);
  const color = veces === 0 ? "var(--niebla)" : acertada ? CORRECTO : TINTA_SUAVE;
  const titulo = veces === 0
    ? "Todavía no la has respondido"
    : `La has respondido ${veces} ${veces === 1 ? "vez" : "veces"}${acertada ? " · acertada" : ""}`;
  return (
    <span title={titulo} style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 11.5, fontWeight: 600, color, flexShrink: 0, padding: "4px 2px" }}>
      <Eye size={14} />
      {veces}
    </span>
  );
}

function FavoritoBtn({ pregunta, favoritos, onToggle, size = 16 }) {
  const esFavorita = favoritos && favoritos.some((f) => f.pregunta_id === pregunta.id);
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onToggle(pregunta); }}
      style={{ ...styles.iconBtn, padding: 4, flexShrink: 0 }}
      title={esFavorita ? "Quitar de favoritas" : "Guardar como favorita"}
    >
      <Star size={size} color="currentColor" fill={esFavorita ? "#C89B3C" : "none"} style={{ color: esFavorita ? "#C89B3C" : "var(--niebla)" }} />
    </button>
  );
}

function PreguntaCard({ q, isAdmin, onUpdate, onDelete, favoritos, onToggleFavorito, progreso }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [mostrarCorrecta, setMostrarCorrecta] = useState(false);
  const toggleOpen = () => { setOpen((o) => !o); setMostrarCorrecta(false); };

  if (editing) {
    return (
      <EditarPregunta
        q={q}
        onCancel={() => setEditing(false)}
        onSave={async (updated) => {
          const ok = await onUpdate(q.id, updated);
          if (ok) setEditing(false);
        }}
      />
    );
  }

  return (
    <Card style={{ marginBottom: 10, background: "var(--bloque)", boxShadow: "none", ...(q.inventada ? { borderLeft: "3px solid #8A5A9E" } : {}) }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 6 }}>
        <button type="button" onClick={toggleOpen} style={{ ...styles.expandBtn, flex: 1 }}>
          <div style={{ textAlign: "left", flex: 1 }}>
            <div style={{ fontSize: 11, color: q.inventada ? "#8A5A9E" : TINTA_SUAVE, marginBottom: 4, display: "flex", alignItems: "center", gap: 4 }}>
              {q.inventada && <Sparkles size={11} />}
              {etiquetaOrigen(q)}
            </div>
            <div style={{ fontSize: 14, color: "var(--tinta)", lineHeight: 1.4 }}>{q.pregunta}</div>
          </div>
          {open ? <ChevronDown size={16} color="#A2A2AB" /> : <ChevronRight size={16} color="#A2A2AB" />}
        </button>
        <ProgresoPreguntaBadge progreso={progreso} />
        {onToggleFavorito && <FavoritoBtn pregunta={q} favoritos={favoritos} onToggle={onToggleFavorito} />}
      </div>
      {open && (
        <div style={{ marginTop: 12 }}>
          {q.opciones.map((op, i) => (
            <div key={i} style={{ ...styles.opcion, cursor: "default", background: "var(--superficie)", boxShadow: "0 1px 2px rgba(0,0,0,.04)", ...(mostrarCorrecta && i === q.correcta ? { ...styles.opcionCorrectaLegacy, boxShadow: "none" } : {}) }}>
              {mostrarCorrecta && i === q.correcta && <Check size={13} color="currentColor" style={{ color: CORRECTO }} />}
              {op}
            </div>
          ))}
          {!mostrarCorrecta ? (
            <button type="button" onClick={() => setMostrarCorrecta(true)} style={{ ...styles.btnSecondary, width: "100%", justifyContent: "center", marginTop: 10 }}>
              Ver respuesta correcta
            </button>
          ) : (
            q.explicacion && <p style={{ fontSize: 13, color: "var(--humo)", marginTop: 10, lineHeight: 1.5, whiteSpace: "pre-line" }}>{q.explicacion}</p>
          )}
          {isAdmin && (
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button type="button" onClick={() => setEditing(true)} style={styles.btnSecondary}>
                <Pencil size={13} style={{ marginRight: 4 }} /> Editar
              </button>
              {!deleting ? (
                <button type="button" onClick={() => setDeleting(true)} style={{ ...styles.btnSecondary, color: "var(--acento)", borderColor: "var(--acento)" }}>
                  <Trash2 size={13} style={{ marginRight: 4 }} /> Borrar
                </button>
              ) : (
                <>
                  <span style={{ fontSize: 12, color: "var(--acento)", alignSelf: "center" }}>¿Seguro?</span>
                  <button type="button" onClick={() => onDelete(q.id)} style={{ ...styles.btnSecondary, color: "#fff", background: "var(--acento)", borderColor: "var(--acento)" }}>Sí, borrar</button>
                  <button type="button" onClick={() => setDeleting(false)} style={styles.btnSecondary}>Cancelar</button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function NuevaPregunta({ onAdd, cursos }) {
  const [curso, setCurso] = useState(cursos[0] || "");
  const [tema, setTema] = useState("");
  const [pregunta, setPregunta] = useState("");
  const [opciones, setOpciones] = useState(["", "", "", ""]);
  const [correcta, setCorrecta] = useState(0);
  const [explicacion, setExplicacion] = useState("");

  const submit = () => {
    if (!pregunta.trim() || opciones.some((o) => !o.trim()) || !tema.trim()) return;
    onAdd({ curso, tema, pregunta, opciones, correcta, explicacion: explicacion || null });
  };

  return (
    <Card style={{ marginBottom: 16 }}>
      <FieldLabel>Curso</FieldLabel>
      <input value={curso} onChange={(e) => setCurso(e.target.value)} style={styles.input} placeholder="Ej: Psicopatología" />
      <FieldLabel style={{ marginTop: 12 }}>Tema</FieldLabel>
      <input value={tema} onChange={(e) => setTema(e.target.value)} style={styles.input} placeholder="Ej: Trastornos de ansiedad" />
      <FieldLabel style={{ marginTop: 12 }}>Pregunta</FieldLabel>
      <textarea value={pregunta} onChange={(e) => setPregunta(e.target.value)} style={{ ...styles.input, minHeight: 60 }} />
      <FieldLabel style={{ marginTop: 12 }}>Opciones (marca la correcta)</FieldLabel>
      {opciones.map((op, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <input type="radio" checked={correcta === i} onChange={() => setCorrecta(i)} />
          <input value={op} onChange={(e) => { const next = [...opciones]; next[i] = e.target.value; setOpciones(next); }} style={{ ...styles.input, flex: 1 }} placeholder={`Opción ${i + 1}`} />
        </div>
      ))}
      <FieldLabel style={{ marginTop: 8 }}>Explicación (opcional)</FieldLabel>
      <textarea value={explicacion} onChange={(e) => setExplicacion(e.target.value)} style={{ ...styles.input, minHeight: 44 }} />
      <button type="button" onClick={submit} style={{ ...styles.btnPrimary, width: "100%", marginTop: 14 }}>Guardar pregunta</button>
    </Card>
  );
}

function EditarPregunta({ q, onSave, onCancel }) {
  const [curso, setCurso] = useState(q.curso);
  const [tema, setTema] = useState(q.tema);
  const [pregunta, setPregunta] = useState(q.pregunta);
  const [opciones, setOpciones] = useState([...q.opciones]);
  const [correcta, setCorrecta] = useState(q.correcta);
  const [explicacion, setExplicacion] = useState(q.explicacion || "");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!pregunta.trim() || opciones.some((o) => !o.trim()) || !tema.trim()) return;
    await conBandera(setSaving, () =>
      onSave({ curso, tema, pregunta, opciones, correcta, explicacion: explicacion || null })
    );
  };

  return (
    <Card style={{ marginBottom: 10, borderLeft: "3px solid #C89B3C" }}>
      <FieldLabel>Curso</FieldLabel>
      <input value={curso} onChange={(e) => setCurso(e.target.value)} style={styles.input} />
      <FieldLabel style={{ marginTop: 12 }}>Tema</FieldLabel>
      <input value={tema} onChange={(e) => setTema(e.target.value)} style={styles.input} />
      <FieldLabel style={{ marginTop: 12 }}>Pregunta</FieldLabel>
      <textarea value={pregunta} onChange={(e) => setPregunta(e.target.value)} style={{ ...styles.input, minHeight: 60 }} />
      <FieldLabel style={{ marginTop: 12 }}>Opciones (marca la correcta)</FieldLabel>
      {opciones.map((op, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <input type="radio" checked={correcta === i} onChange={() => setCorrecta(i)} />
          <input value={op} onChange={(e) => { const next = [...opciones]; next[i] = e.target.value; setOpciones(next); }} style={{ ...styles.input, flex: 1 }} />
        </div>
      ))}
      <FieldLabel style={{ marginTop: 8 }}>Explicación (opcional)</FieldLabel>
      <textarea value={explicacion} onChange={(e) => setExplicacion(e.target.value)} style={{ ...styles.input, minHeight: 44 }} />
      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        <button type="button" onClick={submit} disabled={saving} style={{ ...styles.btnPrimary, flex: 1 }}>{saving ? "Guardando..." : "Guardar cambios"}</button>
        <button type="button" onClick={onCancel} style={styles.btnSecondary}>Cancelar</button>
      </div>
    </Card>
  );
}

const DURACION_PREGUNTA = 60;
const PAUSA_REVELACION = 5;
const PREGUNTAS_POR_DUELO = 200;
const DUELO_ESPERA_MAX_MS = 30 * 1000;

function Duelo({ user, questions, onDueloEnd, onProgresoDiario, onRespuestaPregunta, autoUnirse, onAutoUnirseConsumido }) {
  // Salen de todos los exámenes, el DSM-5-TR, BELLOCH y FONSECA. CEDE no entra
  // (simulacros de academia, no exámenes), igual que en el prototipo.
  const questionsReales = useMemo(
    () => questions.filter((q) => !q.inventada && (esExamen(q.curso) || esBancoComoExamen(q.curso)) && q.curso !== "CEDE"),
    [questions]
  );
  const [fase, setFase] = useState("lobby");
  const [duelo, setDuelo] = useState(null);
  const [preguntasDuelo, setPreguntasDuelo] = useState([]);
  const [miRespuesta, setMiRespuesta] = useState(null);
  const [respuestasTodas, setRespuestasTodas] = useState({});
  const [tiempoRestante, setTiempoRestante] = useState(DURACION_PREGUNTA);
  const [cuentaRevelacion, setCuentaRevelacion] = useState(null);
  const [buscando, setBuscando] = useState(false);
  const [mostrarChoque, setMostrarChoque] = useState(false);
  const [mostrarCelebracion, setMostrarCelebracion] = useState(false);
  const duelRef = useRef(null);
  const avanzadoRef = useRef(null);
  const streakRegistradaRef = useRef(null);
  const choqueMostradoRef = useRef(null);
  const celebracionMostradaRef = useRef(null);

  useEffect(() => { duelRef.current = duelo; }, [duelo]);

  // Choque de espadas al arrancar el duelo: solo la primera vez que este
  // duelo concreto entra en "jugando" con la pregunta 0 (no al reconectar
  // a mitad de partida ni al pasar de pregunta en pregunta).
  useEffect(() => {
    if (fase === "jugando" && duelo && duelo.indice === 0 && choqueMostradoRef.current !== duelo.id) {
      choqueMostradoRef.current = duelo.id;
      setMostrarChoque(true);
      const t = setTimeout(() => setMostrarChoque(false), 1100);
      return () => clearTimeout(t);
    }
  }, [fase, duelo && duelo.id, duelo && duelo.indice]);

  // Confeti (ganas) o lluvia de emoticonos llorando (pierdes) a pantalla
  // completa al terminar, una sola vez por duelo; no se muestra en empate.
  useEffect(() => {
    if (fase === "terminado" && duelo && celebracionMostradaRef.current !== duelo.id) {
      celebracionMostradaRef.current = duelo.id;
      if (duelo.ganador) {
        setMostrarCelebracion(true);
        const t = setTimeout(() => setMostrarCelebracion(false), 2600);
        return () => clearTimeout(t);
      }
    }
  }, [fase, duelo && duelo.id, duelo && duelo.ganador]);

  useEffect(() => {
    return () => {
      const actual = duelRef.current;
      if (actual && actual.estado === "esperando" && actual.jugador1 === user.name) {
        supabase.from("duelos").delete().eq("id", actual.id).eq("estado", "esperando");
      }
    };
  }, [user.name]);

  const soyJugador1 = duelo && user.name === duelo.jugador1;
  const miClave = soyJugador1 ? "jugador1" : "jugador2";
  const oponenteNombre = duelo ? (soyJugador1 ? duelo.jugador2 : duelo.jugador1) : null;
  const respuestas = (duelo && respuestasTodas[duelo.indice]) || {};

  useEffect(() => {
    if (!duelo || !duelo.id) return;
    const channel = supabase
      .channel(`duelo-${duelo.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "duelos", filter: `id=eq.${duelo.id}` }, (payload) => {
        setDuelo(payload.new);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "duelo_respuestas", filter: `duelo_id=eq.${duelo.id}` }, (payload) => {
        const r = payload.new;
        const actual = duelRef.current;
        const key = actual && r.jugador === actual.jugador1 ? "jugador1" : "jugador2";
        setRespuestasTodas((prev) => ({
          ...prev,
          [r.indice]: { ...(prev[r.indice] || {}), [key]: r.opcion },
        }));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duelo && duelo.id]);

  useEffect(() => {
    if (!duelo) return;
    setMiRespuesta(null);
    setTiempoRestante(DURACION_PREGUNTA);
    avanzadoRef.current = null;
    if (duelo.estado === "jugando") setFase("jugando");
    if (duelo.estado === "terminado") setFase("terminado");
    if (duelo.estado === "esperando") setFase("esperando");
    (async () => {
      const { data } = await supabase.from("duelo_respuestas").select("*").eq("duelo_id", duelo.id).eq("indice", duelo.indice);
      if (data && data.length) {
        const r = {};
        data.forEach((row) => { r[row.jugador === duelo.jugador1 ? "jugador1" : "jugador2"] = row.opcion; });
        setRespuestasTodas((prev) => ({ ...prev, [duelo.indice]: { ...(prev[duelo.indice] || {}), ...r } }));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duelo && duelo.indice, duelo && duelo.estado]);

  useEffect(() => {
    if (fase !== "esperando" || !duelo) return;
    const intervalo = setInterval(async () => {
      const { data } = await supabase.from("duelos").select("*").eq("id", duelo.id).maybeSingle();
      if (data && data.estado !== "esperando") { setDuelo(data); return; }
      // "Late": mientras seguimos esperando, refrescamos created_at para que esta
      // búsqueda no caduque mientras la pestaña siga realmente abierta y esperando.
      await supabase.from("duelos").update({ created_at: new Date().toISOString() }).eq("id", duelo.id).eq("estado", "esperando");
    }, 2000);
    return () => clearInterval(intervalo);
  }, [fase, duelo && duelo.id]);

  useEffect(() => {
    if (fase !== "jugando" || !duelo || !duelo.pregunta_inicio || duelo.revelado_en) return;
    const inicio = new Date(duelo.pregunta_inicio).getTime();
    const tick = () => {
      const restante = Math.max(0, DURACION_PREGUNTA - Math.floor((Date.now() - inicio) / 1000));
      setTiempoRestante(restante);
      if (restante <= 0 && soyJugador1) resolverPregunta();
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, duelo && duelo.pregunta_inicio, duelo && duelo.revelado_en]);

  useEffect(() => {
    if (fase !== "jugando" || !duelo || duelo.revelado_en) return;
    if (respuestas.jugador1 !== undefined && respuestas.jugador2 !== undefined && soyJugador1) {
      resolverPregunta();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [respuestas.jugador1, respuestas.jugador2]);

  useEffect(() => {
    if (!duelo || !duelo.revelado_en) { setCuentaRevelacion(null); return; }
    const inicio = new Date(duelo.revelado_en).getTime();
    const tick = () => {
      const restante = Math.max(0, PAUSA_REVELACION - Math.floor((Date.now() - inicio) / 1000));
      setCuentaRevelacion(restante);
      if (restante <= 0 && soyJugador1 && avanzadoRef.current !== duelo.revelado_en) {
        avanzadoRef.current = duelo.revelado_en;
        avanzarSiguiente();
      }
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duelo && duelo.revelado_en]);

  const buscarDuelo = async () => {
    setBuscando(true);
    const cutoffIso = new Date(Date.now() - DUELO_ESPERA_MAX_MS).toISOString();
    const { data: esperando } = await supabase
      .from("duelos")
      .select("*")
      .eq("estado", "esperando")
      .is("jugador2", null)
      .neq("jugador1", user.name)
      .gte("created_at", cutoffIso)
      .order("created_at", { ascending: true })
      .limit(1);

    if (esperando && esperando.length > 0) {
      const fila = esperando[0];
      const { data: actualizado } = await supabase
        .from("duelos")
        .update({ jugador2: user.name, estado: "jugando", pregunta_inicio: new Date().toISOString() })
        .eq("id", fila.id)
        .select();
      if (actualizado && actualizado[0]) {
        await cargarPreguntasDuelo(actualizado[0].preguntas_ids);
        setDuelo(actualizado[0]);
        setFase("jugando");
      }
    } else {
      const cantidad = Math.min(PREGUNTAS_POR_DUELO, questionsReales.length);
      const barajadas = [...questionsReales].sort(() => Math.random() - 0.5).slice(0, cantidad);
      if (barajadas.length < 4) { setBuscando(false); return; }
      const ids = barajadas.map((q) => q.id);
      const { data: nuevo } = await supabase
        .from("duelos")
        .insert([{ jugador1: user.name, preguntas_ids: ids, estado: "esperando" }])
        .select();
      if (nuevo && nuevo[0]) {
        await cargarPreguntasDuelo(nuevo[0].preguntas_ids);
        setDuelo(nuevo[0]);
        setFase("esperando");
      }
    }
    setBuscando(false);
  };

  useEffect(() => {
    if (autoUnirse && fase === "lobby" && !duelo && !buscando) {
      buscarDuelo();
      if (onAutoUnirseConsumido) onAutoUnirseConsumido();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoUnirse]);

  const cargarPreguntasDuelo = async (ids) => {
    const { data } = await supabase.from("preguntas").select("*").in("id", ids);
    if (data) {
      const ordenadas = ids.map((id) => data.find((q) => q.id === id)).filter(Boolean);
      setPreguntasDuelo(ordenadas);
    }
  };

  const responder = async (opcion) => {
    if (miRespuesta !== null || !duelo) return;
    setMiRespuesta(opcion);
    setRespuestasTodas((prev) => ({ ...prev, [duelo.indice]: { ...(prev[duelo.indice] || {}), [miClave]: opcion } }));
    await supabase.from("duelo_respuestas").insert([{ duelo_id: duelo.id, jugador: user.name, indice: duelo.indice, opcion }]);
    const preguntaActual = preguntasDuelo[duelo.indice % preguntasDuelo.length];
    if (onProgresoDiario && preguntaActual) onProgresoDiario(opcion === preguntaActual.correcta);
    if (onRespuestaPregunta && preguntaActual) onRespuestaPregunta(preguntaActual, opcion === preguntaActual.correcta);
  };

  const resolverPregunta = async () => {
    if (!duelo || duelo.revelado_en) return;
    const preguntaActual = preguntasDuelo[duelo.indice % preguntasDuelo.length];
    if (!preguntaActual) return;
    const actuales = respuestasTodas[duelo.indice] || {};
    const r1 = actuales.jugador1 !== undefined ? actuales.jugador1 : -1;
    const r2 = actuales.jugador2 !== undefined ? actuales.jugador2 : -1;
    const nuevasVidas1 = r1 === preguntaActual.correcta ? duelo.vidas1 : duelo.vidas1 - 1;
    const nuevasVidas2 = r2 === preguntaActual.correcta ? duelo.vidas2 : duelo.vidas2 - 1;
    await supabase.from("duelos").update({
      vidas1: Math.max(0, nuevasVidas1),
      vidas2: Math.max(0, nuevasVidas2),
      revelado_en: new Date().toISOString(),
    }).eq("id", duelo.id);
  };

  const avanzarSiguiente = async () => {
    if (!duelo) return;
    const vidas1 = duelo.vidas1, vidas2 = duelo.vidas2;
    if (vidas1 <= 0 || vidas2 <= 0) {
      const ganador = vidas1 <= 0 && vidas2 <= 0 ? null : (vidas1 <= 0 ? duelo.jugador2 : duelo.jugador1);
      await supabase.from("duelos").update({ estado: "terminado", ganador }).eq("id", duelo.id);
      return;
    }
    await supabase.from("duelos").update({
      indice: duelo.indice + 1,
      pregunta_inicio: new Date().toISOString(),
      revelado_en: null,
    }).eq("id", duelo.id);
  };

  const salirDuelo = async () => {
    if (duelo && duelo.estado === "esperando" && soyJugador1) {
      await supabase.from("duelos").delete().eq("id", duelo.id).eq("estado", "esperando");
    }
    setDuelo(null);
    setPreguntasDuelo([]);
    setRespuestasTodas({});
    setFase("lobby");
  };

  if (fase === "lobby" || !duelo) {
    if (questionsReales.length < 4) {
      return (
        <div>
          <SectionTitle title="Duelo 1v1" subtitle="Hace falta al menos 4 preguntas en el banco." />
          <Card style={{ textAlign: "center", color: "var(--niebla)", padding: "28px 16px" }}>
            Añade más preguntas desde "Banco de preguntas" para poder jugar duelos.
          </Card>
        </div>
      );
    }
    return (
      <div style={{ fontFamily: DUELO.t, color: DUELO.tinta, padding: "18px 2px 0" }}>
        <span style={DUELO.k}>Uno contra uno</span>
        <h1 style={DUELO.h1}>Duelo</h1>
        <p style={DUELO.dice}>
          <b style={{ color: DUELO.tinta, fontWeight: 600 }}>Tres vidas cada uno y un minuto por pregunta.</b> Pierde quien se quede sin vidas. Salen al azar de todos los exámenes, el DSM-5-TR, BELLOCH y FONSECA.
        </p>
        <button type="button" onClick={buscarDuelo} disabled={buscando} style={{ ...DUELO.go, marginTop: 28, opacity: buscando ? 0.6 : 1 }}>
          <span>{buscando ? "Buscando..." : "Buscar duelo"}</span><span aria-hidden="true">→</span>
        </button>
      </div>
    );
  }

  if (fase === "esperando") {
    return (
      <div style={{ fontFamily: DUELO.t, color: DUELO.tinta, padding: "18px 2px 0" }}>
        <style>{`@keyframes dueloBarre { 0% { left: -38%; } 100% { left: 100%; } }`}</style>
        <span style={DUELO.k}>Uno contra uno</span>
        <h1 style={DUELO.h1}>Duelo</h1>
        <p style={{ fontSize: 13.5, color: DUELO.humo, marginTop: 26 }}>Esperando a un oponente…</p>
        <div style={{ position: "relative", height: 2, background: DUELO.linea, marginTop: 12, overflow: "hidden" }}>
          <i style={{ position: "absolute", top: 0, bottom: 0, width: "38%", background: DUELO.negro, animation: "dueloBarre 1.25s ease-in-out infinite" }} />
        </div>
        <button type="button" onClick={salirDuelo} style={{ ...styles.btnSecondary, width: "100%", justifyContent: "center", marginTop: 26 }}>Cancelar</button>
      </div>
    );
  }

  if (fase === "terminado") {
    const gane = duelo.ganador === user.name;
    const empate = !duelo.ganador;
    if (streakRegistradaRef.current !== duelo.id) {
      streakRegistradaRef.current = duelo.id;
      onDueloEnd(gane);
    }
    const misV = soyJugador1 ? duelo.vidas1 : duelo.vidas2;
    const susV = soyJugador1 ? duelo.vidas2 : duelo.vidas1;
    return (
      <div style={{ fontFamily: DUELO.t, color: DUELO.tinta, padding: "18px 2px 0" }}>
        {mostrarCelebracion && !empate && <CelebracionDuelo gane={gane} />}
        <span style={DUELO.k}>Duelo terminado</span>
        <h1 style={{ ...DUELO.h1, fontSize: "clamp(52px,16vw,78px)", color: empate ? DUELO.tinta : gane ? DUELO.bien : DUELO.mal }}>
          {empate ? "Empate" : gane ? "Ganas" : "Pierdes"}
        </h1>
        <div style={{ fontFamily: DUELO.d, fontWeight: 800, fontSize: 26, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>
          {misV ?? 0} – {susV ?? 0}
        </div>
        <p style={DUELO.dice}>
          {empate ? "Os habéis quedado sin vidas a la vez." : gane ? `${oponenteNombre || "Tu rival"} se ha quedado sin vidas.` : "Te has quedado sin vidas."} En {duelo.indice + 1} {duelo.indice + 1 === 1 ? "pregunta" : "preguntas"}.
        </p>
        <button type="button" onClick={salirDuelo} style={{ ...DUELO.go, marginTop: 28 }}>
          <span>Volver al lobby</span><span aria-hidden="true">→</span>
        </button>
      </div>
    );
  }

  const preguntaActual = preguntasDuelo[duelo.indice % preguntasDuelo.length];
  const revelando = !!duelo.revelado_en;
  const miVidas = soyJugador1 ? duelo.vidas1 : duelo.vidas2;
  const suVidas = soyJugador1 ? duelo.vidas2 : duelo.vidas1;
  const suClave = soyJugador1 ? "jugador2" : "jugador1";
  const elYaContesto = respuestas[suClave] !== null && respuestas[suClave] !== undefined;
  const puntos = (n) => (
    <span style={{ display: "inline-flex", gap: 4 }} aria-label={`${n} vidas`}>
      {[0, 1, 2].map((i) => (
        <i key={i} style={{ width: 9, height: 9, borderRadius: "50%", background: i < n ? DUELO.tinta : DUELO.linea, transform: i < n ? "none" : "scale(.8)", transition: "background-color .3s, transform .3s" }} />
      ))}
    </span>
  );

  return (
    <div data-sin-deslizar="" style={{ fontFamily: DUELO.t, color: DUELO.tinta, background: "var(--bloque)", border: `1px solid ${DUELO.linea}`, borderRadius: 16, overflow: "hidden" }}>
      {mostrarChoque && <EncuentroDuelo yo={user.name} el={oponenteNombre || "Rival"} />}
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "13px 16px", borderBottom: `1px solid ${DUELO.linea}`, fontSize: 12.5 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontWeight: 600 }}>{user.name}</b>{puntos(miVidas)}</span>
        <span style={{ flex: 1, textAlign: "center", fontSize: 11.5, color: DUELO.niebla, fontVariantNumeric: "tabular-nums" }}>Pregunta {duelo.indice + 1}</span>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>{puntos(suVidas)}<b style={{ fontWeight: 600 }}>{oponenteNombre || "…"}</b></span>
      </div>
      <div style={{ height: 2, background: DUELO.linea }}>
        <i style={{ display: "block", height: "100%", width: revelando ? "0%" : `${(tiempoRestante / DURACION_PREGUNTA) * 100}%`, background: tiempoRestante <= 10 ? DUELO.mal : DUELO.negro, transition: "width .9s linear" }} />
      </div>

      {preguntaActual && (
        <div style={{ padding: "22px 16px 20px" }}>
          <span style={DUELO.k}>{etiquetaOrigen(preguntaActual)}</span>
          <p style={{ margin: "10px 0 18px", fontFamily: DUELO.d, fontWeight: 700, fontSize: "clamp(19px,5.6vw,23px)", lineHeight: 1.16, letterSpacing: "-0.025em" }}>{preguntaActual.pregunta}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {preguntaActual.opciones.map((op, i) => {
              const esBien = revelando && i === preguntaActual.correcta;
              const esMal = revelando && i === respuestas[miClave] && i !== preguntaActual.correcta;
              const elegida = !revelando && miRespuesta === i;
              const tono = esBien ? { border: `1.5px solid ${DUELO.bien}`, background: DUELO.bienSuave, color: DUELO.bien }
                : esMal ? { border: `1.5px solid ${DUELO.mal}`, background: DUELO.malSuave, color: DUELO.mal }
                : elegida ? { border: `1.5px solid ${DUELO.negro}`, background: "var(--bloque)", color: DUELO.tinta }
                : { border: `1.5px solid ${DUELO.linea}`, background: DUELO.bloque, color: DUELO.tinta };
              const letra = { border: `1.5px solid ${esBien ? DUELO.bien : esMal ? DUELO.mal : DUELO.linea}`, background: esBien ? DUELO.bien : esMal ? DUELO.mal : "transparent", color: esBien || esMal ? "#fff" : DUELO.humo };
              return (
                <button
                  type="button"
                  key={i}
                  onClick={() => responder(i)}
                  disabled={miRespuesta !== null || revelando}
                  style={{ display: "flex", gap: 12, alignItems: "flex-start", width: "100%", textAlign: "left", padding: 14, borderRadius: 14, fontSize: 14.5, lineHeight: 1.4, cursor: miRespuesta !== null || revelando ? "default" : "pointer", ...tono }}
                >
                  <span style={{ flex: "none", width: 24, height: 24, borderRadius: "50%", display: "grid", placeItems: "center", fontFamily: DUELO.d, fontWeight: 800, fontSize: 11.5, textTransform: "uppercase", ...letra }}>{"abcd"[i]}</span>
                  <span style={{ flex: 1, paddingTop: 2 }}>{op}</span>
                </button>
              );
            })}
          </div>
          <p style={{ marginTop: 14, minHeight: 20, fontSize: 12.5, color: DUELO.humo }}>
            {revelando
              ? `Siguiente pregunta en ${cuentaRevelacion ?? PAUSA_REVELACION}s…`
              : miRespuesta !== null
                ? `Esperando a ${oponenteNombre || "tu rival"}…`
                : elYaContesto ? `${oponenteNombre || "Tu rival"} ya ha contestado.` : ""}
          </p>
        </div>
      )}
    </div>
  );
}

// Estilo del duelo (prototipo "Duelo"): Cabinet en versales para lo que se
// lee de lejos, Switzer para el resto, vidas en puntos y tiempo en una raya.
const DUELO = {
  d: "'Cabinet Grotesk', 'Arial Black', sans-serif",
  t: "'Switzer', 'Helvetica Neue', Arial, sans-serif",
  negro: "var(--negro)", tinta: "var(--tinta)", humo: "var(--humo)", niebla: "var(--niebla)", linea: "var(--linea)", bloque: "var(--bloque)",
  bien: "var(--bien)", bienSuave: "var(--bien-suave)", mal: "var(--mal)", malSuave: "var(--mal-suave)",
  k: { display: "block", fontWeight: 500, fontSize: 10.5, letterSpacing: "0.17em", textTransform: "uppercase", color: "var(--niebla)" },
  h1: { fontFamily: "'Cabinet Grotesk', 'Arial Black', sans-serif", fontWeight: 800, fontSize: "clamp(46px,14vw,66px)", lineHeight: 0.88, letterSpacing: "-0.04em", textTransform: "uppercase", margin: "8px 0 14px", color: "var(--negro)" },
  dice: { fontSize: 14, lineHeight: 1.5, color: "var(--humo)", maxWidth: "34ch", margin: "12px 0 0" },
  go: { width: "100%", background: "var(--negro)", color: "var(--sobre-negro)", border: "none", borderRadius: 12, padding: "17px 18px", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" },
};

// El encuentro: los dos nombres entran desde los lados y una raya los une,
// con "contra" encima. Sustituye a las espadas; dura lo mismo (1,1 s).
function EncuentroDuelo({ yo, el }) {
  return (
    <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 55, background: "var(--fondo)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", animation: "encuentroFuera 1.1s ease forwards", pointerEvents: "none" }}>
      <style>{`
        @keyframes encuentroIzq { from { opacity: 0; transform: translateX(-26px); } to { opacity: 1; transform: none; } }
        @keyframes encuentroDer { from { opacity: 0; transform: translateX(26px); } to { opacity: 1; transform: none; } }
        @keyframes encuentroRaya { to { left: 0; right: 0; } }
        @keyframes encuentroAparece { to { opacity: 1; } }
        @keyframes encuentroFuera { 0%, 78% { opacity: 1; } 100% { opacity: 0; } }
      `}</style>
      <span style={{ fontFamily: DUELO.d, fontWeight: 800, fontSize: "clamp(28px,8vw,38px)", textTransform: "uppercase", letterSpacing: "-0.03em", opacity: 0, animation: "encuentroIzq .5s cubic-bezier(.22,1,.36,1) forwards" }}>{yo}</span>
      <div style={{ position: "relative", width: "100%", maxWidth: 240, height: 40, margin: "16px 0", display: "grid", placeItems: "center" }}>
        <i style={{ position: "absolute", left: "50%", right: "50%", top: "50%", height: 1.5, background: DUELO.negro, animation: "encuentroRaya .5s cubic-bezier(.22,1,.36,1) .3s forwards" }} />
        <span style={{ position: "relative", zIndex: 1, background: "var(--fondo)", padding: "0 12px", fontWeight: 600, fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase", color: DUELO.niebla, opacity: 0, animation: "encuentroAparece .4s ease .55s forwards" }}>contra</span>
      </div>
      <span style={{ fontFamily: DUELO.d, fontWeight: 800, fontSize: "clamp(28px,8vw,38px)", textTransform: "uppercase", letterSpacing: "-0.03em", opacity: 0, animation: "encuentroDer .5s cubic-bezier(.22,1,.36,1) .08s forwards" }}>{el}</span>
    </div>
  );
}

// Choque de espadas mostrado una vez, al arrancar el duelo: dos espadas
// entran desde los lados y se cruzan en el centro con un destello, y todo
// el overlay se desvanece solo (vía CSS, sin estado extra) justo antes de
// que `mostrarChoque` se ponga a false y lo desmonte.
function ChoqueEspadas() {
  return (
    <div className="choque-overlay" style={styles.choqueOverlay}>
      <style>{`
        @keyframes espadaEntraIzq {
          0% { transform: translateX(-90px) rotate(-75deg); opacity: 0; }
          55% { transform: translateX(0) rotate(-45deg); opacity: 1; }
          65% { transform: translateX(5px) rotate(-40deg); }
          80% { transform: translateX(-3px) rotate(-47deg); }
          100% { transform: translateX(0) rotate(-45deg); opacity: 1; }
        }
        @keyframes espadaEntraDer {
          0% { transform: translateX(90px) rotate(75deg) scaleX(-1); opacity: 0; }
          55% { transform: translateX(0) rotate(45deg) scaleX(-1); opacity: 1; }
          65% { transform: translateX(-5px) rotate(40deg) scaleX(-1); }
          80% { transform: translateX(3px) rotate(47deg) scaleX(-1); }
          100% { transform: translateX(0) rotate(45deg) scaleX(-1); opacity: 1; }
        }
        @keyframes choqueDestello {
          0%, 52% { opacity: 0; transform: translate(-50%, -50%) scale(0.2); }
          62% { opacity: 1; transform: translate(-50%, -50%) scale(1.4); }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(2); }
        }
        @keyframes choqueDesvanece {
          0%, 78% { opacity: 1; }
          100% { opacity: 0; }
        }
        .choque-overlay { animation: choqueDesvanece 1.1s ease-in both; }
        .choque-espada-izq { animation: espadaEntraIzq 0.7s cubic-bezier(.3,.2,.2,1.2) both; }
        .choque-espada-der { animation: espadaEntraDer 0.7s cubic-bezier(.3,.2,.2,1.2) both; }
        .choque-destello { animation: choqueDestello 0.7s ease-out both; }
      `}</style>
      <Sword size={42} color="currentColor" style={{ color: ACENTO }} className="choque-espada-izq" style={{ transformOrigin: "80% 80%" }} />
      <span className="choque-destello" style={styles.choqueDestello} />
      <Sword size={42} color="currentColor" style={{ color: ACENTO }} className="choque-espada-der" style={{ transformOrigin: "20% 80%" }} />
    </div>
  );
}

// Icono de resultado en la pantalla "Duelo terminado": si ganas o empatas se
// deja exactamente como estaba (el icono cruzado de siempre, sin animar);
// si pierdes, ese mismo icono tiembla y se parte en dos mitades (recortadas
// con clip-path sobre el mismo SVG) que caen y se desvanecen.
function EspadaResultado({ resultado }) {
  const color = resultado === "empate" ? "var(--niebla)" : resultado === "gane" ? CORRECTO : "var(--acento)";
  if (resultado !== "perdi") {
    return <Swords size={26} color="currentColor" style={{ color: color, marginBottom: 10 }} />;
  }
  return (
    <div style={{ position: "relative", width: 26, height: 26, margin: "0 auto 10px" }}>
      <style>{`
        @keyframes espadaTiembla {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-3px); }
          40% { transform: translateX(3px); }
          60% { transform: translateX(-2px); }
          80% { transform: translateX(2px); }
        }
        @keyframes rompeIzq {
          0% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
          100% { transform: translate(-14px, 20px) rotate(-55deg); opacity: 0; }
        }
        @keyframes rompeDer {
          0% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
          100% { transform: translate(14px, 20px) rotate(55deg); opacity: 0; }
        }
        .espada-rota-izq { clip-path: inset(0 50% 0 0); animation: espadaTiembla 0.35s ease-in-out 2, rompeIzq 0.5s ease-in 0.7s both; }
        .espada-rota-der { clip-path: inset(0 0 0 50%); animation: espadaTiembla 0.35s ease-in-out 2, rompeDer 0.5s ease-in 0.7s both; }
      `}</style>
      <Swords size={26} color="currentColor" className="espada-rota-izq" style={{ color: color, position: "absolute", top: 0, left: 0 }} />
      <Swords size={26} color="currentColor" className="espada-rota-der" style={{ color: color, position: "absolute", top: 0, left: 0 }} />
    </div>
  );
}

// Overlay a pantalla completa en "Duelo terminado": confeti + 👏 si ganas,
// lluvia de emoticonos llorando + 😭 grande si pierdes. `pointerEvents: "none"`
// para no bloquear el botón "Volver al lobby" que sigue debajo; se desmonta
// solo (vía el timeout que pone `mostrarCelebracion` a false en `Duelo`).
function CelebracionDuelo({ gane }) {
  const piezas = useMemo(() => Array.from({ length: gane ? 46 : 24 }, (_, i) => ({
    izquierda: Math.random() * 100,
    retraso: Math.random() * 0.6,
    duracion: 2.2 + Math.random() * 1.4,
    color: CONFETI_COLORES[i % CONFETI_COLORES.length],
    rotacion: Math.random() * 360,
    tamano: 5 + Math.random() * 4,
    emoji: Math.random() < 0.5 ? "😢" : "😭",
    fontSize: 16 + Math.random() * 12,
  })), [gane]);

  return (
    <div style={styles.celebracionOverlay}>
      <style>{`
        @keyframes celebracionCae {
          0% { transform: translateY(-24px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(105vh) rotate(360deg); opacity: 0; }
        }
      `}</style>
      {piezas.map((p, i) => (
        gane ? (
          <span
            key={i}
            style={{
              position: "absolute", top: 0, left: `${p.izquierda}%`, width: p.tamano, height: p.tamano * 1.4,
              background: p.color, borderRadius: 2,
              animation: `celebracionCae ${p.duracion}s linear ${p.retraso}s forwards`,
              transform: `rotate(${p.rotacion}deg)`,
            }}
          />
        ) : (
          <span
            key={i}
            style={{
              position: "absolute", top: 0, left: `${p.izquierda}%`, fontSize: p.fontSize, lineHeight: 1,
              animation: `celebracionCae ${p.duracion}s linear ${p.retraso}s forwards`,
            }}
          >
            {p.emoji}
          </span>
        )
      ))}
    </div>
  );
}

function Corazones({ vidas, align }) {
  return (
    <div style={{ display: "flex", gap: 3, justifyContent: align === "right" ? "flex-end" : "flex-start" }}>
      {[0, 1, 2].map((i) => (
        <Heart key={i} size={15} color="currentColor" fill={i < vidas ? "currentColor" : "none"} style={{ color: i < vidas ? "var(--acento)" : "var(--linea)" }} />
      ))}
    </div>
  );
}

function BarraNivel({ actual, siguiente, totalCorrectas, compact }) {
  const desde = actual ? actual.umbral : 0;
  const hasta = siguiente ? siguiente.umbral : desde;
  const rango = Math.max(1, hasta - desde);
  const puntosEnNivel = Math.min(rango, Math.max(0, totalCorrectas - desde));
  const pct = siguiente ? Math.round((puntosEnNivel / rango) * 100) : 100;
  return (
    <Card style={{ padding: compact ? "14px 16px" : "18px 20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: compact ? 10 : 14, flexWrap: "wrap", gap: 6 }}>
        <div style={{ fontSize: compact ? 13 : 15, fontWeight: 600, color: "var(--tinta)" }}>{actual ? actual.titulo : "Todavía sin insignia"}</div>
        <div style={{ fontSize: compact ? 11 : 12, color: "var(--niebla)" }}>
          {totalCorrectas} acertadas{siguiente ? ` · ${siguiente.umbral - totalCorrectas} para ${siguiente.nombre}` : " · nivel máximo"}
        </div>
      </div>
      <div style={styles.insigniasGrid}>
        {INSIGNIAS.map((ins) => {
          const desbloqueada = totalCorrectas >= ins.umbral;
          const Icono = ins.icon;
          return (
            <div key={ins.id} style={{ ...styles.insigniaCard, ...(compact ? { flex: "1 1 62px", minWidth: 56, padding: "8px 4px" } : {}), borderColor: desbloqueada ? ins.color : "var(--linea)" }}>
              <Icono size={compact ? 18 : 22} color={desbloqueada ? ins.color : "#C7C2B4"} strokeWidth={1.6} />
              <div style={{ fontSize: compact ? 10 : 11.5, fontWeight: 600, color: desbloqueada ? "var(--tinta)" : "var(--niebla)", marginTop: 5 }}>{ins.nombre}</div>
              <div style={{ fontSize: compact ? 9 : 10, color: "var(--niebla)", marginTop: 1 }}>{ins.umbral}</div>
            </div>
          );
        })}
      </div>
      <div style={{ ...styles.progressTrack, marginTop: compact ? 10 : 14 }}>
        <div style={{ ...styles.progressFill, width: `${pct}%`, background: ORO }} />
      </div>
    </Card>
  );
}

function RuletaDiaria({ user, questions, onGirarRuleta }) {
  const hoy = new Date().toISOString().slice(0, 10);
  const nombre = user ? user.name : "";
  const cursos = useMemo(() => cursosDeRuleta(questions), [questions]);

  // Lo que salió hoy, recuperado del disco. La ruleta vive en un desplegable
  // de la cabecera: cualquier toque en la pantalla lo cierra y desmonta esto,
  // así que el resultado no puede vivir solo en el estado de React.
  const guardado = useMemo(
    () => reconstruirRuleta(leerRuletaGuardada(nombre), questions, cursos, hoy),
    [nombre, questions, cursos, hoy]
  );

  const [resultado, setResultado] = useState(null);
  const [girando, setGirando] = useState(false);
  const [angulo, setAngulo] = useState(0);
  const temporizador = useRef(null);

  // Sin esto el temporizador sigue vivo después de cerrar el desplegable:
  // marcaba el giro como gastado en Supabase para una pregunta que nadie
  // llegó a ver, y te dejaba sin ruleta el resto del día.
  useEffect(() => () => clearTimeout(temporizador.current), []);

  if (cursos.length === 0) return null;

  const visible = resultado || guardado;
  // El candado es haber visto la pregunta, no la marca del servidor: si el
  // giro se perdió por el camino, no tiene sentido cobrártelo igual.
  const yaGirasteHoy = !!guardado;

  const numSegmentos = cursos.length;
  const anguloPorSegmento = 360 / numSegmentos;
  const gradiente = cursos
    .map((c, i) => `${CURSOS_RULETA_COLORES[i % CURSOS_RULETA_COLORES.length]} ${i * anguloPorSegmento}deg ${(i + 1) * anguloPorSegmento}deg`)
    .join(", ");

  const girar = () => {
    if (girando || yaGirasteHoy) return;
    // Se sortea AHORA, no dentro del temporizador: la animación solo decide
    // cuándo se enseña, nunca si llega a existir.
    const elegido = elegirPreguntaRuleta(questions, cursos);
    if (!elegido) return;

    guardarRuleta(nombre, { fecha: hoy, curso: elegido.curso, preguntaId: elegido.pregunta.id });
    if (onGirarRuleta) onGirarRuleta();

    setGirando(true);
    const anguloCentro = elegido.indice * anguloPorSegmento + anguloPorSegmento / 2;
    setAngulo((prev) => prev - (prev % 360) + 5 * 360 + (360 - anguloCentro));
    temporizador.current = setTimeout(() => {
      setResultado(elegido);
      setGirando(false);
    }, 3000);
  };

  return (
    <Card style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
        <div style={{ position: "relative", width: 88, height: 88, flexShrink: 0 }}>
          <div
            style={{
              width: 88, height: 88, borderRadius: "50%",
              background: `conic-gradient(${gradiente})`,
              transform: `rotate(${angulo}deg)`,
              transition: girando ? "transform 3s cubic-bezier(0.17,0.67,0.12,0.99)" : "none",
              boxShadow: "0 0 0 3px var(--superficie), 0 0 0 4px var(--linea)",
            }}
          />
          <div style={{ position: "absolute", top: -7, left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "6px solid transparent", borderRight: "6px solid transparent", borderTop: "10px solid var(--tinta)" }} />
        </div>
        <div style={{ flex: 1, minWidth: 170 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "var(--tinta)", marginBottom: 4 }}>Ruleta del día</div>
          {yaGirasteHoy ? (
            <div style={{ fontSize: 12.5, color: "var(--niebla)" }}>
              Esta es la pregunta que te tocó hoy. Vuelve mañana para otra.
            </div>
          ) : (
            <>
              <div style={{ fontSize: 12.5, color: "var(--niebla)", marginBottom: 8 }}>Gira y te toca una pregunta sorpresa de un curso al azar.</div>
              <button type="button" onClick={girar} disabled={girando} style={{ ...styles.btnSecondary, opacity: girando ? 0.6 : 1 }}>
                {girando ? "Girando..." : "Girar"}
              </button>
            </>
          )}
        </div>
      </div>
      {visible && (
        <div style={{ marginTop: 16 }}>
          <PreguntaGeneradaCard p={visible.pregunta} guardada={false} onGuardar={null} />
        </div>
      )}
    </Card>
  );
}

// "Dónde fallas": el % de acierto por examen y por tema, para saber qué
// repasar sin ir a ciegas. No hace falta nada nuevo en Supabase — sale de
// cruzar lo que ya se guarda: `preguntas_progreso.veces` (intentos por
// pregunta) menos `fallos.veces` (fallos por pregunta) = aciertos.
//
// Ojo con lo que NO puede saber: antes de existir preguntas_progreso solo
// se guardaban los fallos, así que las que acertaste a la primera en aquella
// época no constan como hechas (el aviso del pie lo dice). Y las preguntas
// del backfill (fallos antiguos) arrancan con intentos = fallos, o sea 0% de
// acierto, que es justo lo que consta de ellas.
const MAX_FILAS_TEMA = 15;


function FilaAcierto({ g, onPracticar }) {
  // La barra ya dice cuánto; el color solo se usa para señalar lo flojo (no
  // para repintar un degradado sobre algo que la longitud ya cuenta), y el
  // número va siempre en tinta, nunca en el color de la barra.
  const flojo = g.pct < 60;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, marginBottom: 5 }}>
        <span style={{ fontSize: 14, color: TINTA, fontWeight: 600, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {g.nombre}
        </span>
        <span style={{ fontSize: 13.5, color: TINTA, fontWeight: 700, fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>
          {g.pct}%
        </span>
      </div>
      <div
        style={{ height: 8, borderRadius: 4, background: "var(--bloque)", overflow: "hidden" }}
        title={`${g.aciertos} aciertos de ${g.intentos} respuestas`}
      >
        <div style={{ width: `${Math.max(g.pct, 2)}%`, height: "100%", borderRadius: 4, background: flojo ? ACENTO : TINTA_SUAVE }} />
      </div>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, marginTop: 4 }}>
        <span style={{ fontSize: 11.5, color: TINTA_TENUE, fontVariantNumeric: "tabular-nums" }}>
          {g.aciertos} de {g.intentos} respuestas · {g.hechas}/{g.total} preguntas empezadas
        </span>
        {onPracticar && (
          <button
            type="button"
            onClick={() => onPracticar(g.nombre)}
            style={{
              flexShrink: 0, background: "none", border: "none", padding: 0, cursor: "pointer",
              fontSize: 12, fontWeight: 600, color: ACENTO, fontFamily: "inherit", textDecoration: "underline",
            }}
          >
            Practicar
          </button>
        )}
      </div>
    </div>
  );
}

function DondeFallas({ questions, fallos, preguntasProgreso, onPracticar }) {
  const [modo, setModo] = useState("curso"); // curso | tema

  const { filas, resumen, sinEmpezar } = useMemo(() => {
    const progresoPorId = {};
    (preguntasProgreso || []).forEach((p) => { progresoPorId[p.pregunta_id] = p; });
    const fallosPorId = {};
    (fallos || []).forEach((f) => { fallosPorId[f.pregunta_id] = f; });
    const reales = questions.filter((q) => !q.inventada);

    const porCurso = agruparAciertos(reales, (q) => q.curso, progresoPorId, fallosPorId);
    const totales = porCurso.reduce(
      (acc, g) => ({ total: acc.total + g.total, hechas: acc.hechas + g.hechas, intentos: acc.intentos + g.intentos, aciertos: acc.aciertos + g.aciertos }),
      { total: 0, hechas: 0, intentos: 0, aciertos: 0 }
    );

    const grupos = modo === "curso"
      ? porCurso
      : agruparAciertos(reales, (q) => (q.tema && !TEMA_PLACEHOLDER.test(q.tema.trim()) ? q.tema.trim() : null), progresoPorId, fallosPorId);

    // Solo tiene sentido ordenar "de peor a mejor" lo que has tocado; lo que
    // no has empezado no es un mal resultado, es que no hay dato.
    const conDatos = grupos.filter((g) => g.pct !== null).sort((a, b) => a.pct - b.pct || b.intentos - a.intentos);

    return {
      filas: modo === "tema" ? conDatos.slice(0, MAX_FILAS_TEMA) : conDatos,
      resumen: { ...totales, pct: totales.intentos > 0 ? Math.round((totales.aciertos / totales.intentos) * 100) : null },
      sinEmpezar: grupos.length - conDatos.length,
    };
  }, [questions, fallos, preguntasProgreso, modo]);

  return (
    <div>
      <SectionTitle
        title="Dónde fallas"
        subtitle={resumen.pct === null
          ? "Cuando respondas unas cuantas preguntas, aquí verás en qué bloques flojeas."
          : `${resumen.pct}% de aciertos · ${resumen.hechas} de ${resumen.total} preguntas empezadas`}
      />
      <Card>
        <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
          <button type="button" onClick={() => setModo("curso")} style={{ ...styles.tabOrigenBtn, ...(modo === "curso" ? styles.tabOrigenActivo : {}) }}>
            Por examen
          </button>
          <button type="button" onClick={() => setModo("tema")} style={{ ...styles.tabOrigenBtn, ...(modo === "tema" ? styles.tabOrigenActivo : {}) }}>
            Por tema
          </button>
        </div>
        {filas.length === 0 ? (
          <p style={{ fontSize: 13.5, color: TINTA_SUAVE, margin: 0, lineHeight: 1.5 }}>
            {modo === "tema"
              ? "Todavía no hay datos por tema. Los exámenes oficiales que transcribimos no traían el tema de cada pregunta, así que aquí solo salen las de los simulacros."
              : "Todavía no has respondido ninguna pregunta."}
          </p>
        ) : (
          <>
            <p style={{ fontSize: 12.5, color: TINTA_SUAVE, margin: "0 0 14px" }}>
              De peor a mejor. Empieza por arriba.
            </p>
            {filas.map((g) => (
              <FilaAcierto
                key={g.nombre}
                g={g}
                onPracticar={onPracticar && ((nombre) => onPracticar(modo === "tema" ? { tema: nombre } : { curso: nombre }))}
              />
            ))}
            {modo === "tema" && sinEmpezar > 0 && (
              <p style={{ fontSize: 11.5, color: TINTA_TENUE, margin: "10px 0 0" }}>
                Se muestran los {filas.length} peores. Te quedan {sinEmpezar} temas sin empezar.
              </p>
            )}
            {modo === "curso" && sinEmpezar > 0 && (
              <p style={{ fontSize: 11.5, color: TINTA_TENUE, margin: "10px 0 0" }}>
                {sinEmpezar} examen{sinEmpezar === 1 ? "" : "es"} sin empezar todavía.
              </p>
            )}
          </>
        )}
      </Card>
      <p style={{ fontSize: 11.5, color: TINTA_TENUE, margin: "8px 2px 0", lineHeight: 1.5 }}>
        Cuenta desde que existe el contador por pregunta. Lo que acertaste antes de eso no dejó rastro y figura como no empezado hasta que lo repitas.
      </p>
    </div>
  );
}

// Perfil: lo que se repasa. Favoritas primero y Falladas después, y en las dos
// se contesta ANTES de ver la respuesta (todo va orientado al repaso). Se pinta
// de 12 en 12 con "Ver más" para que una lista de cien no tarde en abrir.
const TANDA_PERFIL = 12;

function MiPerfil({ user, questions, fallos, favoritos, onToggleFavorito }) {
  const [lista, setLista] = useState("favoritas");
  const [visibles, setVisibles] = useState(TANDA_PERFIL);
  useEffect(() => { setVisibles(TANDA_PERFIL); }, [lista]);

  const preguntasPorId = useMemo(() => {
    const m = {};
    questions.forEach((q) => { m[q.id] = q; });
    return m;
  }, [questions]);
  const fallosConPregunta = useMemo(
    () => fallos
      .map((f) => ({ ...f, pregunta: preguntasPorId[f.pregunta_id] }))
      .filter((f) => f.pregunta)
      .sort((a, b) => b.veces - a.veces),
    [fallos, preguntasPorId]
  );
  const favoritasConPregunta = useMemo(
    () => favoritos
      .map((f) => ({ pregunta_id: f.pregunta_id, pregunta: preguntasPorId[f.pregunta_id] }))
      .filter((f) => f.pregunta),
    [favoritos, preguntasPorId]
  );

  const items = lista === "favoritas" ? favoritasConPregunta : fallosConPregunta;
  const vacio = lista === "favoritas"
    ? "Toca la estrella en cualquier pregunta para guardarla aquí."
    : "Todavía no has fallado ninguna pregunta.";

  return (
    <div>
      <SectionTitle title="Perfil" subtitle={user.name} />
      <div style={{ ...styles.tabsOrigen, marginBottom: 14 }}>
        <button type="button" onClick={() => setLista("favoritas")} style={{ ...styles.tabOrigenBtn, ...(lista === "favoritas" ? styles.tabOrigenActivo : {}) }}>
          Favoritas ({favoritasConPregunta.length})
        </button>
        <button type="button" onClick={() => setLista("falladas")} style={{ ...styles.tabOrigenBtn, ...(lista === "falladas" ? styles.tabOrigenActivo : {}) }}>
          Falladas ({fallosConPregunta.length})
        </button>
      </div>
      {items.length === 0 && <p style={{ fontSize: 13.5, color: TINTA_SUAVE }}>{vacio}</p>}
      {items.slice(0, visibles).map((f, i) => (
        <FalloRepetible key={f.pregunta_id} f={f} index={i + 1} favoritos={favoritos} onToggleFavorito={onToggleFavorito} />
      ))}
      {items.length > visibles && (
        <button type="button" onClick={() => setVisibles((v) => v + TANDA_PERFIL)} style={{ ...styles.btnSecondary, width: "100%", justifyContent: "center", marginTop: 8 }}>
          Ver más ({items.length - visibles} restantes)
        </button>
      )}
    </div>
  );
}

// Estadísticas (prototipo tipo "Wrapped"): paneles que se leen bajando, sobre
// una foto quieta. Portada con lo respondido, el aro del acierto, los cinco
// exámenes que peor llevas, los cinco que mejor (con 10 preguntas hechas como
// mínimo, ver rankingExamenes) y un cierre que manda a Exámenes.
function Estadisticas({ miRacha, questions, fallos, preguntasProgreso, onPracticar }) {
  const respondidas = (miRacha && miRacha.total_respondidas) || 0;
  const correctas = (miRacha && miRacha.total_correctas) || 0;
  const pct = respondidas > 0 ? Math.round((correctas / respondidas) * 100) : 0;
  const reales = useMemo(() => questions.filter((q) => !q.inventada), [questions]);
  const ranking = useMemo(() => {
    const progresoPorId = {};
    (preguntasProgreso || []).forEach((p) => { progresoPorId[p.pregunta_id] = p; });
    const fallosPorId = {};
    (fallos || []).forEach((f) => { fallosPorId[f.pregunta_id] = f; });
    return rankingExamenes(agruparAciertos(reales, (q) => q.curso, progresoPorId, fallosPorId), 10, 5);
  }, [reales, preguntasProgreso, fallos]);
  const mil = (n) => n.toLocaleString("es-ES");
  const D = DUELO.d;
  const panel = { margin: "0 0 10px", borderRadius: 20, background: "var(--superficie)", padding: "30px 22px 32px", boxShadow: "0 16px 36px -26px rgba(0,0,0,.85)", animation: "estSube .6s cubic-bezier(.22,1,.36,1) both" };
  const radio = 54, circ = 2 * Math.PI * radio;
  const lista = (filas, color, vacio) => filas.length === 0
    ? <p style={{ ...DUELO.dice, margin: "14px 0 0" }}>{vacio}</p>
    : filas.map((g, i) => (
      <button key={g.nombre} type="button" onClick={() => onPracticar && onPracticar({ curso: g.nombre })} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", background: "none", border: "none", borderTop: i ? `1px solid ${DUELO.linea}` : "none", padding: "13px 0", cursor: "pointer", textAlign: "left", fontFamily: DUELO.t, color: DUELO.tinta }}>
        <span style={{ flex: 1, fontWeight: 600, fontSize: 15 }}>{g.nombre}</span>
        <span style={{ fontSize: 11.5, color: DUELO.niebla }}>{g.hechas} hechas</span>
        <span style={{ fontFamily: D, fontWeight: 800, fontSize: 22, letterSpacing: "-0.03em", minWidth: 58, textAlign: "right", color, fontVariantNumeric: "tabular-nums" }}>{g.pct}%</span>
      </button>
    ));
  return (
    <div style={{ fontFamily: DUELO.t, color: DUELO.tinta, borderRadius: 22, padding: "8px 8px 2px", background: "linear-gradient(var(--velo-foto), var(--velo-foto)), url(/img/fondo-estadisticas.jpg) center/cover #2A2822" }}>
      <style>{`@keyframes estSube { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }`}</style>
      <div style={{ ...panel, minHeight: 340, display: "flex", flexDirection: "column", justifyContent: "flex-end", background: "linear-gradient(180deg, rgba(14,13,11,.34), rgba(14,13,11,.62))", boxShadow: "none", color: "#fff" }}>
        <span style={{ ...DUELO.k, color: "rgba(255,255,255,.7)" }}>Tu PIR, en números</span>
        <span style={{ fontFamily: D, fontWeight: 800, fontSize: "clamp(62px,19vw,96px)", lineHeight: 0.88, letterSpacing: "-0.045em", margin: "10px 0 8px", fontVariantNumeric: "tabular-nums" }}>{mil(respondidas)}</span>
        <span style={{ fontSize: 15, lineHeight: 1.5, color: "rgba(255,255,255,.85)" }}>preguntas respondidas de las {mil(reales.length)} del banco.</span>
      </div>

      <div style={{ ...panel, animationDelay: ".08s", textAlign: "center" }}>
        <span style={DUELO.k}>Acierto</span>
        <svg viewBox="0 0 140 140" width="168" height="168" style={{ display: "block", margin: "14px auto 6px" }} aria-label={`${pct}% de acierto`}>
          <circle cx="70" cy="70" r={radio} fill="none" style={{ stroke: DUELO.linea }} strokeWidth="10" />
          <circle cx="70" cy="70" r={radio} fill="none" style={{ stroke: DUELO.negro }} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(circ * pct) / 100} ${circ}`} transform="rotate(-90 70 70)" />
          <text x="70" y="80" textAnchor="middle" style={{ fill: DUELO.negro, fontFamily: D, fontWeight: 800, fontSize: 32, letterSpacing: "-0.03em" }} >{pct}%</text>
        </svg>
        <p style={{ ...DUELO.dice, margin: "6px auto 0" }}>{respondidas > 0 ? `${mil(correctas)} bien de ${mil(respondidas)}.` : "Todavía no has respondido ninguna."}</p>
      </div>

      <div style={{ ...panel, animationDelay: ".16s" }}>
        <span style={DUELO.k}>Lo que peor llevas</span>
        <h2 style={{ fontFamily: D, fontWeight: 800, fontSize: 30, lineHeight: 0.95, letterSpacing: "-0.03em", textTransform: "uppercase", margin: "8px 0 10px" }}>Para repasar</h2>
        {lista(ranking.peores, DUELO.mal, "Aún no hay ningún examen con 10 preguntas hechas.")}
      </div>

      <div style={{ ...panel, animationDelay: ".24s" }}>
        <span style={DUELO.k}>Lo que mejor llevas</span>
        <h2 style={{ fontFamily: D, fontWeight: 800, fontSize: 30, lineHeight: 0.95, letterSpacing: "-0.03em", textTransform: "uppercase", margin: "8px 0 10px" }}>Tu fuerte</h2>
        {lista(ranking.mejores, DUELO.bien, "Aún no hay ningún examen con 10 preguntas hechas.")}
        <p style={{ fontSize: 11.5, color: DUELO.niebla, margin: "12px 0 0" }}>Toca un examen para practicarlo. Solo cuentan los que tienen 10 preguntas hechas o más.</p>
      </div>

      <div style={{ ...panel, animationDelay: ".32s" }}>
        <span style={DUELO.k}>Y ahora</span>
        <h2 style={{ fontFamily: D, fontWeight: 800, fontSize: 30, lineHeight: 0.95, letterSpacing: "-0.03em", textTransform: "uppercase", margin: "8px 0 18px" }}>A seguir</h2>
        <button type="button" onClick={() => onPracticar && onPracticar(null)} style={DUELO.go}>
          <span>Ir a Exámenes</span><span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}

function Logros({ user, miRacha, compact }) {
  const totalCorrectas = (miRacha && miRacha.total_correctas) || 0;
  const totalRespondidas = (miRacha && miRacha.total_respondidas) || 0;
  const pctAcierto = totalRespondidas > 0 ? Math.round((totalCorrectas / totalRespondidas) * 100) : 0;
  const rachaDias = (miRacha && miRacha.racha_dias_actual) || 0;
  const rachaDiasRecord = (miRacha && miRacha.racha_dias_record) || 0;
  const rachaPreguntas = (miRacha && miRacha.racha_actual) || 0;
  const rachaPreguntasRecord = (miRacha && miRacha.racha_record) || 0;
  const correctasHoy = (miRacha && miRacha.fecha_correctas_hoy === new Date().toISOString().slice(0, 10)) ? (miRacha.correctas_hoy || 0) : 0;

  const actual = insigniaActual(totalCorrectas);
  const siguiente = siguienteInsignia(totalCorrectas);

  return (
    <div>
      {compact ? (
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--tinta)", marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
          <Award size={15} color="#C89B3C" /> Logros
        </div>
      ) : (
        <SectionTitle title="Logros" subtitle={user.name} />
      )}

      <BarraNivel actual={actual} siguiente={siguiente} totalCorrectas={totalCorrectas} compact={compact} />

      <Card style={{ marginTop: 14, padding: compact ? "14px 0" : "16px 0", display: "flex" }}>
        <EstadisticaItem
          icono={Flame}
          color="#A6362B"
          valor={rachaDias}
          etiqueta={`días de racha${rachaDiasRecord > 0 ? ` (récord ${rachaDiasRecord})` : ""}`}
          detalle={`${correctasHoy}/${META_DIARIA_RACHA} aciertos hoy`}
        />
        <EstadisticaItem
          icono={Target}
          color={CORRECTO}
          valor={`${pctAcierto}%`}
          etiqueta="de acierto"
          detalle={`${totalRespondidas} respondidas`}
          borde
        />
        <EstadisticaItem
          icono={Zap}
          color="#C89B3C"
          valor={rachaPreguntas}
          etiqueta="aciertos seguidos"
          detalle={rachaPreguntasRecord > 0 ? `récord ${rachaPreguntasRecord}` : null}
          borde
        />
      </Card>
    </div>
  );
}

const TAM_SESION_FLASHCARDS = 20;

// Las etiquetas se escriben como texto libre separado por comas y se guardan
// en flashcards.etiquetas (text[]): se recortan, se quitan las vacías y se
// deduplican, para que "Porcentajes, dsm , Porcentajes" no cree tres.
// Los nombres de Anki. "Otra vez" en lugar de "Muy difícil" no es un
// capricho: nombra la acción (vuelve a salirte hoy), no un juicio sobre la
// tarjeta, y así se pulsa cuando has fallado, que es cuando toca. "Bien" es
// el botón por defecto —acertaste sin drama— y "Fácil" el premio para lo que
// te sabes de sobra.
// La escala va rojo -> naranja -> amarillo -> verde, en ese orden y sin saltos:
// el amarillo es el punto medio ("Bien"), nunca el premio. Estuvo mal un tiempo
// —"Bien" en verde y "Fácil" en dorado—, que leído de un vistazo decía que
// acertar sin drama era lo mejor posible y que lo que te sabes de sobra era un
// aviso. El verde se reserva para "Fácil", que es el extremo bueno.
// `rgb` es el mismo color en tripletas, para pintar el contorno con alfa.
const CALIFICACIONES_FLASHCARD = [
  { calidad: 0, label: "Otra vez", bg: ACENTO_SUAVE, color: "var(--mal)", borde: "var(--mal)", rgb: "158,43,32" },
  { calidad: 3, label: "Difícil", bg: AVISO_SUAVE, color: "var(--aviso)", borde: "var(--aviso)", rgb: "163,87,28" },
  { calidad: 4, label: "Bien", bg: CAUTELA_SUAVE, color: "var(--cautela)", borde: "var(--cautela)", rgb: "122,100,16" },
  { calidad: 5, label: "Fácil", bg: CORRECTO_SUAVE, color: "var(--bien)", borde: "var(--bien)", rgb: "27,107,79" },
];

// Estadísticas de flashcards. La pregunta que contesta cada bloque:
//  - Lo que viene: ¿me va a caer un atracón esta semana?
//  - Cómo lo llevas: ¿cuánto he consolidado de verdad, no cuánto he visto?
//  - Por mazo / por tema: ¿dónde se me está yendo el esfuerzo?
//  - Las que se atragantan: ¿qué tarjetas hay que reescribir en vez de repetir?

const TANDA_CUADRICULA = 60;

// Una tarjeta por recuadro, con su texto a la vista y una franja de color
// arriba: el último botón que pulsaste en ella. Lo que aporta frente a las
// barras de arriba es que ahí ves medias y aquí ves QUÉ tarjeta concreta se te
// atraganta, sin tener que entrar a repasarla.
//
// Dos decisiones que conviene no deshacer:
//  - El texto va DENTRO, no en un `title`. Una primera versión eran cuadrados
//    de 17 px con el texto en el tooltip: cabían cientos de un vistazo, pero
//    desde fuera no se sabía de qué tarjeta era cada color, que es justo lo que
//    se viene a mirar. Se recorta a tres líneas (`-webkit-line-clamp`) y el
//    `title` se queda como respaldo para leerlo entero.
//  - El color es una FRANJA, no el relleno. Con el recuadro entero pintado el
//    texto encima no se lee, y el recorte de "pinta solo el estado" ya lo hace
//    el borde superior: a 5 px se distingue perfectamente sobre crema.
// Se ordena de peor a mejor —rojas primero— porque con 271 tarjetas y 60 por
// tanda, dejar las atascadas en la página tres es esconderlas; y porque es el
// orden en el que conviene repasar, igual que en "Dónde fallas".
const ORDEN_CUADRICULA = { 0: 0, 3: 1, 4: 2, 5: 3, "sin-registro": 4, nueva: 5 };

function CuadriculaTarjetas({ tarjetas, progresoPorId, repasos }) {
  const medias = useMemo(() => mediaCalificacionPorTarjeta(repasos), [repasos]);
  const porCalidad = Object.fromEntries(CALIFICACIONES_FLASHCARD.map((c) => [c.calidad, c]));
  const celdas = useMemo(() => {
    const lista = tarjetas.map((t) => ({
      t,
      estado: estadoCuadricula(t, progresoPorId, medias),
      media: medias.get(t.grupo_id || t.id),
    }));
    // `sort` es estable en JS moderno, así que dentro de cada color se mantiene
    // el orden del mazo.
    return lista.sort((a, b) => ORDEN_CUADRICULA[a.estado] - ORDEN_CUADRICULA[b.estado]);
  }, [tarjetas, progresoPorId, medias]);
  const [visibles, setVisibles] = useState(TANDA_CUADRICULA);
  useEffect(() => { setVisibles(TANDA_CUADRICULA); }, [tarjetas, repasos]);

  const recuento = (est) => celdas.filter((c) => c.estado === est).length;

  // La franja: color fuerte del botón si hay calificación; gris si no se ha
  // estrenado; y a rayas si se repasó pero no consta con qué botón —pintarla
  // de gris diría que no ha salido, y de un color nos lo estaríamos inventando.
  const franjaDe = (estado) => {
    if (estado === "nueva") return { background: RAYA };
    if (estado === "sin-registro") {
      return {
        backgroundImage: `repeating-linear-gradient(135deg, ${TINTA_TENUE} 0 3px, transparent 3px 6px)`,
      };
    }
    return { background: porCalidad[estado].borde };
  };

  const etiquetaDe = (estado) =>
    estado === "nueva" ? "Sin estrenar"
      : estado === "sin-registro" ? "Sin registro"
      : porCalidad[estado].label;

  const leyenda = [
    ...CALIFICACIONES_FLASHCARD.map((c) => c.calidad),
    "sin-registro",
    "nueva",
  ];

  return (
    <Card style={{ marginBottom: 14 }}>
      <h3 style={styles.h3}>Tarjeta a tarjeta</h3>
      <p style={{ fontSize: 12.5, color: TINTA_SUAVE, margin: "0 0 14px" }}>
        La franja resume <strong>todas</strong> tus respuestas en cada tarjeta, no la última: fallar
        y recuperarla al rato no la deja en verde. El verde se gana a base de sesiones. Primero las que peor llevas.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
        {leyenda.map((clave) => (
          <span key={clave} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: TINTA_SUAVE }}>
            <span style={{ width: 14, height: 5, borderRadius: 3, ...franjaDe(clave) }} />
            {etiquetaDe(clave)} {recuento(clave)}
          </span>
        ))}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
          gap: 10,
        }}
      >
        {celdas.slice(0, visibles).map(({ t, estado, media }) => (
          <div
            key={t.id}
            title={`${t.frontal}\n\n${t.posterior}\n\n— ${etiquetaDe(estado)}${
              typeof media === "number" ? ` (media ${media.toFixed(1).replace(".", ",")} de 5)` : ""
            }`}
            style={{
              border: `1px solid ${RAYA}`,
              borderRadius: 10,
              overflow: "hidden",
              background: "var(--superficie)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ height: 5, flexShrink: 0, ...franjaDe(estado) }} />
            <div style={{ padding: "9px 10px 10px", display: "flex", flexDirection: "column", gap: 7, flex: 1 }}>
              <p
                style={{
                  margin: 0,
                  fontSize: 12.5,
                  lineHeight: 1.35,
                  color: TINTA,
                  fontWeight: 600,
                  display: "-webkit-box",
                  WebkitBoxOrient: "vertical",
                  WebkitLineClamp: 3,
                  overflow: "hidden",
                }}
              >
                {t.frontal}
              </p>
              <p
                style={{
                  margin: 0,
                  paddingTop: 7,
                  borderTop: `1px solid ${RAYA}`,
                  fontSize: 11.5,
                  lineHeight: 1.3,
                  color: TINTA_SUAVE,
                  display: "-webkit-box",
                  WebkitBoxOrient: "vertical",
                  WebkitLineClamp: 2,
                  overflow: "hidden",
                  marginTop: "auto",
                }}
              >
                {t.posterior}
              </p>
            </div>
          </div>
        ))}
      </div>
      {celdas.length > visibles && (
        <button
          type="button"
          onClick={() => setVisibles((v) => v + TANDA_CUADRICULA)}
          style={{ ...styles.btnSecondary, width: "100%", justifyContent: "center", marginTop: 12 }}
        >
          Ver más ({celdas.length - visibles} restantes)
        </button>
      )}
      {recuento("sin-registro") > 0 && (
        <p style={{ fontSize: 11.5, color: TINTA_TENUE, margin: "12px 0 0" }}>
          Las de franja rayada sí se han repasado, pero su repaso es anterior al registro
          (o a los últimos 90 días, que es lo que se descarga). Se colorean solas en cuanto vuelvan a salir.
        </p>
      )}
    </Card>
  );
}

function EstadisticasFlashcards({ tarjetas, progresoPorId, hoy, repasos, fechaObjetivo }) {
  const e = useMemo(() => estadisticasFlashcards(tarjetas, progresoPorId, hoy), [tarjetas, progresoPorId, hoy]);
  const porMazo = useMemo(
    () => agruparEstadisticas(tarjetas, progresoPorId, (f) => [f.mazo || "General"], hoy),
    [tarjetas, progresoPorId, hoy]
  );
  const porEtiqueta = useMemo(
    () => agruparEstadisticas(tarjetas, progresoPorId, (f) => f.etiquetas || [], hoy),
    [tarjetas, progresoPorId, hoy]
  );

  if (e.total === 0) {
    return (
      <Card style={{ textAlign: "center" }}>
        <p style={{ margin: 0, fontSize: 15, color: TINTA_SUAVE }}>
          Aquí no hay tarjetas todavía. En cuanto repases unas cuantas, esto empieza a decir cosas.
        </p>
      </Card>
    );
  }

  const maxPrevision = Math.max(1, ...e.prevision.map((d) => d.cuantas));
  const diaCorto = (iso) => {
    const d = new Date(iso + "T00:00:00Z");
    return ["D", "L", "M", "X", "J", "V", "S"][d.getUTCDay()];
  };

  // Rampa de un solo tono, de claro a oscuro: son cuatro estados ordenados
  // (de recién vista a consolidada), no cuatro categorías sueltas.
  const ESTADOS = [
    { clave: "nueva", texto: "Sin empezar", color: "var(--linea)" },
    { clave: "reaprendiendo", texto: "Reaprendiendo", color: "#A8A294" },
    { clave: "joven", texto: "Recientes", color: "var(--humo)" },
    { clave: "madura", texto: "Consolidadas", color: TINTA },
  ];

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginBottom: 16 }}>
        <Cifra valor={e.pendientesHoy} texto="para hoy" aviso={e.atrasadas > 0 ? `${e.atrasadas} atrasada${e.atrasadas === 1 ? "" : "s"}` : null} />
        <Cifra valor={e.pctMaduras === null ? "—" : e.pctMaduras + "%"} texto="consolidadas" />
        <Cifra valor={e.atascadas.length} texto="se te atragantan" aviso={e.atascadas.length > 0 ? "míralas abajo" : null} />
        <Cifra valor={e.repasadasHoy} texto="repasadas hoy" />
      </div>

      <PlanObjetivo stats={e} hoy={hoy} fechaObjetivo={fechaObjetivo} />

      <CuadriculaTarjetas tarjetas={tarjetas} progresoPorId={progresoPorId} repasos={repasos} />
      <Retencion repasos={repasos} hoy={hoy} />

      <Card style={{ marginBottom: 16 }}>
        <FieldLabel>Lo que viene</FieldLabel>
        <p style={{ fontSize: 12.5, color: TINTA_TENUE, margin: "0 0 16px" }}>
          Tarjetas que te tocan cada día. Sirve para no comerte un atracón sin verlo venir.
        </p>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 120 }}>
          {e.prevision.map((d, i) => (
            <div key={d.fecha} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <span style={{ fontSize: 10.5, color: TINTA_SUAVE, fontVariantNumeric: "tabular-nums", height: 14 }}>
                {d.cuantas > 0 ? d.cuantas : ""}
              </span>
              <div
                title={`${d.fecha}: ${d.cuantas}`}
                style={{
                  width: "100%",
                  height: Math.max(d.cuantas > 0 ? 4 : 1, Math.round((d.cuantas / maxPrevision) * 82)),
                  borderRadius: "3px 3px 0 0",
                  background: i === 0 && e.atrasadas > 0 ? ACENTO : TINTA_SUAVE,
                }}
              />
              <span style={{ fontSize: 10.5, color: TINTA_TENUE }}>{i === 0 ? "hoy" : diaCorto(d.fecha)}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <FieldLabel>Cómo lo llevas</FieldLabel>
        <p style={{ fontSize: 12.5, color: TINTA_TENUE, margin: "0 0 16px" }}>
          Consolidada es la que aguantas {DIAS_MADURA} días sin volver a verla. Verla muchas veces no cuenta: aguantar, sí.
        </p>
        <div style={{ display: "flex", gap: 2, height: 22, marginBottom: 14 }}>
          {ESTADOS.map((x) => e[x.clave] > 0 && (
            <div key={x.clave} title={`${x.texto}: ${e[x.clave]}`}
                 style={{ flex: e[x.clave], background: x.color, borderRadius: 4 }} />
          ))}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px" }}>
          {ESTADOS.map((x) => (
            <span key={x.clave} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13, color: TINTA }}>
              <span style={{ width: 11, height: 11, borderRadius: 3, background: x.color, flexShrink: 0 }} />
              {x.texto} <strong style={{ fontVariantNumeric: "tabular-nums" }}>{e[x.clave]}</strong>
            </span>
          ))}
        </div>
      </Card>

      {porMazo.length > 1 && <GrupoEstadistica titulo="Por mazo" filas={porMazo} />}
      {porEtiqueta.length > 0 && <GrupoEstadistica titulo="Por tema" filas={porEtiqueta} />}

      {e.atascadas.length > 0 && (
        <Card style={{ marginBottom: 16 }}>
          <FieldLabel>Las que se te atragantan</FieldLabel>
          <p style={{ fontSize: 12.5, color: TINTA_TENUE, margin: "0 0 14px" }}>
            Las has marcado como difíciles tantas veces que el algoritmo ya casi no las separa. Con estas suele
            rendir más reescribirlas o partirlas en dos que seguir repitiéndolas.
          </p>
          {e.atascadas.slice(0, 6).map((a) => (
            <div key={a.tarjeta.id} style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, padding: "9px 0", borderTop: `1px solid ${RAYA}` }}>
              <span style={{ fontSize: 13.5, color: TINTA, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {a.tarjeta.frontal}
              </span>
              <span style={{ fontSize: 12, color: ACENTO, fontWeight: 600, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
                vuelve cada {a.intervalo || 1} d{a.intervalo === 1 ? "ía" : "ías"}
              </span>
            </div>
          ))}
          {e.atascadas.length > 6 && (
            <p style={{ fontSize: 12, color: TINTA_TENUE, margin: "12px 0 0" }}>Y {e.atascadas.length - 6} más.</p>
          )}
        </Card>
      )}

      <p style={{ fontSize: 11.5, color: TINTA_TENUE, margin: "4px 2px 0", lineHeight: 1.55 }}>
        Todo esto sale del estado actual de cada tarjeta. No se guarda un registro de cada repaso, así que
        todavía no se puede dibujar cómo ha ido tu retención semana a semana.
      </p>
    </div>
  );
}

// Retención: de lo que repasas, cuánto aciertas. Necesita la tabla
// `flashcards_repasos` (supabase-flashcards-repasos.sql); mientras no haya
// repasos anotados, lo dice en vez de dibujar una línea inventada.
// Cuenta atrás hasta la fecha que te hayas puesto. El dato que casi nadie
// calcula: no basta con que queden días, una tarjeta tarda un mes desde que
// la estrenas hasta que aguanta sola. Eso marca una fecha tope para empezar
// tarjetas nuevas, bastante anterior a la del examen.
function PlanObjetivo({ stats, hoy, fechaObjetivo }) {
  const plan = useMemo(() => planHastaObjetivo(stats, hoy, fechaObjetivo), [stats, hoy, fechaObjetivo]);
  if (!plan) {
    return (
      <Card style={{ marginBottom: 16 }}>
        <FieldLabel>Tu fecha</FieldLabel>
        <p style={{ fontSize: 13.5, color: TINTA_SUAVE, margin: "6px 0 0", lineHeight: 1.6 }}>
          Pon una fecha en Ajustes (el engranaje de arriba) y aquí te digo cuántas tarjetas nuevas te da
          tiempo a estrenar para llegar con todo consolidado.
        </p>
      </Card>
    );
  }
  if (plan.pasada) {
    return (
      <Card style={{ marginBottom: 16 }}>
        <FieldLabel>Tu fecha</FieldLabel>
        <p style={{ fontSize: 13.5, color: TINTA_SUAVE, margin: "6px 0 0" }}>
          Esa fecha ya pasó. Cambia la de Ajustes si quieres seguir usando esto.
        </p>
      </Card>
    );
  }

  const seAcaba = plan.diasParaEstrenar <= 0;
  return (
    <Card style={{ marginBottom: 16, border: `1.5px solid ${seAcaba ? AVISO : RAYA}` }}>
      <FieldLabel>Tu fecha</FieldLabel>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, margin: "4px 0 10px" }}>
        <span style={{ fontSize: 34, fontWeight: 700, color: TINTA, fontFamily: "var(--font-display)", lineHeight: 1 }}>
          {plan.dias}
        </span>
        <span style={{ fontSize: 13.5, color: TINTA_SUAVE }}>
          día{plan.dias === 1 ? "" : "s"} · te quedan {plan.sinConsolidar} tarjeta{plan.sinConsolidar === 1 ? "" : "s"} por consolidar
        </span>
      </div>
      {seAcaba ? (
        <p style={{ fontSize: 13.5, color: TINTA, margin: 0, lineHeight: 1.6 }}>
          Ya no da tiempo a que cuaje una tarjeta nueva: hacen falta unos {DIAS_PARA_CONSOLIDAR} días desde
          que la estrenas hasta que aguanta sola. A partir de aquí rinde más rematar lo empezado que abrir
          frentes nuevos.
        </p>
      ) : (
        <p style={{ fontSize: 13.5, color: TINTA, margin: 0, lineHeight: 1.6 }}>
          {plan.nuevas > 0 ? (
            <>
              Te quedan <strong>{plan.nuevas}</strong> sin estrenar y <strong>{plan.diasParaEstrenar} días</strong> para
              hacerlo: <strong>{plan.nuevasPorDia === 1 ? "una al día" : `unas ${plan.nuevasPorDia} al día`}</strong>. Después de esa fecha, lo que estrenes
              ya no llega consolidado.
            </>
          ) : (
            <>Ya has estrenado todas. Lo que queda es mantenerlas hasta el día.</>
          )}
        </p>
      )}
    </Card>
  );
}

function Retencion({ repasos, hoy }) {
  const global = useMemo(() => retencionGlobal(repasos), [repasos]);
  const semanas = useMemo(() => retencionPorSemana(repasos, hoy), [repasos, hoy]);
  const tramos = useMemo(() => retencionPorIntervalo(repasos), [repasos]);

  if (!global) {
    return (
      <Card style={{ marginBottom: 16 }}>
        <FieldLabel>Tu retención</FieldLabel>
        <p style={{ fontSize: 13.5, color: TINTA_SUAVE, margin: "6px 0 0", lineHeight: 1.6 }}>
          Todavía no hay repasos anotados. Esto empieza a contar desde ahora: repasa unas cuantas tarjetas
          y aquí aparecerá qué porcentaje aciertas, cómo va semana a semana, y si se te olvidan al
          espaciarlas demasiado.
        </p>
      </Card>
    );
  }

  const lectura =
    global.pct >= RETENCION_OBJETIVO + 6
      ? "Muy alta. Te las sabes de sobra cuando te salen, así que probablemente estás repasando más de lo necesario."
      : global.pct >= RETENCION_OBJETIVO - 5
      ? `En el punto. Se busca rondar el ${RETENCION_OBJETIVO}%: ni olvidar demasiado ni repasar de más.`
      : `Por debajo del ${RETENCION_OBJETIVO}% que se busca. Se te están olvidando: mira abajo a qué distancia empiezan a fallar.`;

  // Solo las semanas con repasos entran en la línea. Unir por encima de una
  // semana vacía dibujaría un dato que no existe.
  const ANCHO = 300, ALTO = 104, MARGEN = 6;
  const x = (i) => MARGEN + (i * (ANCHO - MARGEN * 2)) / Math.max(1, semanas.length - 1);
  const y = (pct) => MARGEN + ((100 - pct) / 100) * (ALTO - MARGEN * 2);
  const tramosLinea = [];
  let actual = [];
  semanas.forEach((sem, i) => {
    if (sem.pct === null) { if (actual.length) tramosLinea.push(actual); actual = []; return; }
    actual.push({ x: x(i), y: y(sem.pct) });
  });
  if (actual.length) tramosLinea.push(actual);
  const conDatos = semanas.filter((sem) => sem.pct !== null);
  const maxTramo = Math.max(1, ...tramos.map((t) => t.repasos));

  return (
    <Card style={{ marginBottom: 16 }}>
      <FieldLabel>Tu retención</FieldLabel>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, margin: "4px 0 2px" }}>
        <span style={{ fontSize: 34, fontWeight: 700, color: TINTA, fontFamily: "var(--font-display)", lineHeight: 1 }}>
          {global.pct}%
        </span>
        <span style={{ fontSize: 13, color: TINTA_SUAVE }}>
          {global.aciertos} de {global.repasos} repasos
        </span>
      </div>
      <p style={{ fontSize: 12.5, color: TINTA_TENUE, margin: "0 0 18px", lineHeight: 1.5 }}>{lectura}</p>

      {conDatos.length >= 2 && (
        <>
          <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} width="100%" height={ALTO} style={{ display: "block", overflow: "visible" }}>
            <line x1={MARGEN} y1={y(RETENCION_OBJETIVO)} x2={ANCHO - MARGEN} y2={y(RETENCION_OBJETIVO)} style={{ stroke: RAYA }} strokeWidth="1" />
            <text x={ANCHO - MARGEN} y={y(RETENCION_OBJETIVO) - 5} textAnchor="end" fontSize="9.5" style={{ fill: TINTA_TENUE }}>
              objetivo {RETENCION_OBJETIVO}%
            </text>
            {tramosLinea.map((t, i) => (
              <polyline key={i} points={t.map((pt) => `${pt.x},${pt.y}`).join(" ")}
                        fill="none" style={{ stroke: TINTA }} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            ))}
            {tramosLinea.flat().map((pt, i) => (
              <circle key={i} cx={pt.x} cy={pt.y} r="3.5" style={{ fill: TINTA, stroke: "var(--superficie)" }} strokeWidth="2" />
            ))}
          </svg>
          <div style={{ display: "flex", marginTop: 6 }}>
            {semanas.map((sem) => (
              <span key={sem.semana} title={`Semana del ${sem.semana}: ${sem.repasos} repasos`}
                    style={{ flex: 1, textAlign: "center", fontSize: 10, color: TINTA_TENUE, fontVariantNumeric: "tabular-nums" }}>
                {sem.pct === null ? "—" : sem.pct}
              </span>
            ))}
          </div>
          <p style={{ fontSize: 11.5, color: TINTA_TENUE, margin: "4px 0 20px" }}>
            Últimas {semanas.length} semanas, la de hoy a la derecha. Un guion es una semana sin repasar.
          </p>
        </>
      )}

      <FieldLabel style={{ marginTop: 4 }}>A cuánta distancia aguantas</FieldLabel>
      <p style={{ fontSize: 12.5, color: TINTA_TENUE, margin: "0 0 14px", lineHeight: 1.5 }}>
        Qué porcentaje aciertas según el tiempo que llevabas sin ver la tarjeta. Si cae mucho en los tramos
        largos, no es que estudies poco: es que se te están espaciando más de lo que aguantas.
      </p>
      {tramos.map((t) => (
        <div key={t.texto} style={{ marginBottom: 11 }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: 13.5, color: TINTA }}>{t.texto}</span>
            <span style={{ fontSize: 13, color: TINTA, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
              {t.pct === null ? "sin datos" : t.pct + "%"}
            </span>
          </div>
          <div style={{ height: 7, borderRadius: 4, background: "var(--bloque)", overflow: "hidden" }}>
            {t.pct !== null && (
              <div style={{ width: `${Math.max(t.pct, 2)}%`, height: "100%", borderRadius: 4,
                            background: t.pct < RETENCION_OBJETIVO - 10 ? ACENTO : TINTA_SUAVE }} />
            )}
          </div>
          <div style={{ fontSize: 11, color: TINTA_TENUE, marginTop: 3, fontVariantNumeric: "tabular-nums" }}>
            {t.repasos} repaso{t.repasos === 1 ? "" : "s"}
          </div>
        </div>
      ))}
    </Card>
  );
}

function Cifra({ valor, texto, aviso }) {
  return (
    <Card style={{ padding: "16px 18px" }}>
      <div style={{ fontSize: 30, fontWeight: 700, color: TINTA, lineHeight: 1.1, fontFamily: "var(--font-display)" }}>{valor}</div>
      <div style={{ fontSize: 12.5, color: TINTA_SUAVE, marginTop: 3 }}>{texto}</div>
      {aviso && <div style={{ fontSize: 11.5, color: ACENTO, marginTop: 4, fontWeight: 600 }}>{aviso}</div>}
    </Card>
  );
}

// El porcentaje de consolidadas es lo que se dibuja: más barra, mejor lo
// llevas. La dificultad va en número al lado — meterla también como barra
// sería pintar dos cosas distintas con la misma forma.
function GrupoEstadistica({ titulo, filas }) {
  const [todas, setTodas] = useState(false);
  const visibles = todas ? filas : filas.slice(0, 8);
  return (
    <Card style={{ marginBottom: 16 }}>
      <FieldLabel>{titulo}</FieldLabel>
      <p style={{ fontSize: 12.5, color: TINTA_TENUE, margin: "0 0 14px" }}>De lo que más se te resiste a lo que menos.</p>
      {visibles.map((g) => {
        const pct = g.pctMaduras === null ? 0 : g.pctMaduras;
        const flojo = g.pctMaduras !== null && g.pctMaduras < 30;
        return (
          <div key={g.nombre} style={{ marginBottom: 13 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, marginBottom: 5 }}>
              <span style={{ fontSize: 14, color: TINTA, fontWeight: 600, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.nombre}</span>
              <span style={{ fontSize: 13, color: TINTA, fontWeight: 700, fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>
                {g.pctMaduras === null ? "sin empezar" : pct + "%"}
              </span>
            </div>
            <div style={{ height: 8, borderRadius: 4, background: "var(--bloque)", overflow: "hidden" }}>
              <div style={{ width: `${Math.max(pct, pct > 0 ? 2 : 0)}%`, height: "100%", borderRadius: 4, background: flojo ? ACENTO : TINTA_SUAVE }} />
            </div>
            <div style={{ fontSize: 11.5, color: TINTA_TENUE, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
              {g.total} tarjeta{g.total === 1 ? "" : "s"}
              {g.easeMedio !== null && ` · dificultad ${g.easeMedio.toFixed(1).replace(".", ",")}`}
              {g.atascadas.length > 0 && ` · ${g.atascadas.length} atragantada${g.atascadas.length === 1 ? "" : "s"}`}
              {g.pendientesHoy > 0 && ` · ${g.pendientesHoy} para hoy`}
            </div>
          </div>
        );
      })}
      {filas.length > 8 && (
        <button type="button" onClick={() => setTodas((v) => !v)} style={{ ...styles.linkBtn, padding: 0, marginTop: 4 }}>
          {todas ? "Ver menos" : `Ver los ${filas.length}`}
        </button>
      )}
    </Card>
  );
}

function Flashcards({ user, flashcards, progreso, repasos, fechaObjetivo, onRepaso, onUpdate, onAdd, onAddBulk, onDelete, onRenombrarMazo, onEliminarMazo, onCopiarMazo, onCopiarFlashcard, estilosMazo, onEstiloMazo, apuntes, onSubirApuntes, onBorrarApunte }) {
  const activa = React.useContext(PestanaActiva);
  const hoy = new Date().toISOString().slice(0, 10);
  // Mismo techo que se aplicará al pulsar, para que lo que anuncia el botón
  // sea exactamente lo que va a pasar.
  // Lo aplazado a meses vista cuando no había techo se adelanta al leerlo,
  // para que no se quede fuera del horizonte de estudio.
  const progresoEnPlazo = useMemo(() => dentroDelHorizonte(progreso, hoy), [progreso, hoy]);
  const progresoPorId = useMemo(() => {
    const m = {};
    progresoEnPlazo.forEach((p) => { m[p.flashcard_id] = p; });
    return m;
  }, [progresoEnPlazo]);

  // Este `useState` va ARRIBA, antes de los `useMemo`, y no abajo con los
  // demás: los memos de la lista lo leen, y un hook que toca una variable
  // declarada más abajo tumba la app entera con un "Cannot access ... before
  // initialization" que ni `npm run build` ni `npm test` ven. Ya ha pasado dos
  // veces en este componente.
  const [orden, setOrden] = useState(leerOrdenMazos);
  // El buscador de mazos NO se guarda en `localStorage`, al revés que el
  // criterio de orden: un orden es una preferencia y una búsqueda es algo que
  // se está haciendo ahora — volver a abrir la app con la lista recortada por
  // una palabra tecleada ayer sería "me faltan mazos". Va aquí arriba, con el
  // orden y antes de los `useMemo`, porque uno de ellos lo lee: un hook que
  // toca una variable declarada más abajo tumba la app entera con un
  // `Cannot access ... before initialization` que ni `npm run build` ni
  // `npm test` ven (ya ha pasado varias veces en este componente).
  const [busquedaMazos, setBusquedaMazos] = useState("");

  // Alfabético siempre: esta lista alimenta también los desplegables ("enviar
  // a otro mazo", elegir mazos al crear una carpeta), y ahí lo que se busca es
  // un nombre. El criterio elegido se aplica solo a la lista que se dibuja.
  const mazos = useMemo(
    () => [...new Set(flashcards.map((f) => f.mazo || "General"))].sort((a, b) => a.localeCompare(b, "es")),
    [flashcards]
  );

  const indiceEstilos = useMemo(() => indiceEstilosMazo(estilosMazo), [estilosMazo]);

  // El % fallado de cada mazo, para el criterio "más/menos falladas". Sale de
  // `flashcards_repasos`, que son los últimos 90 días: lo anterior no se
  // descarga, así que un mazo que no se toca desde hace meses figura sin dato.
  const fallosPorMazo = useMemo(() => tasaDeFalloPorMazo(flashcards, repasos), [flashcards, repasos]);
  const nombresCarpetas = useMemo(() => carpetasExistentes(mazos, indiceEstilos), [mazos, indiceEstilos]);

  const statsPorMazo = useMemo(() => {
    const m = new Map();
    flashcards.forEach((f) => {
      const clave = f.mazo || "General";
      if (!m.has(clave)) m.set(clave, { total: 0, pendientes: 0 });
      const s = m.get(clave);
      s.total += 1;
      const p = progresoPorId[f.grupo_id || f.id];
      if (!p || !p.proxima_revision || p.proxima_revision <= hoy) s.pendientes += 1;
    });
    return m;
  }, [flashcards, progresoPorId, hoy]);

  // El orden elegido se aplica ANTES de agrupar, y `agruparMazosEnCarpetas`
  // respeta el que reciba: si volviera a ordenar por su cuenta, elegir un
  // criterio no cambiaría nada. Las carpetas siguen yendo por nombre — no
  // tienen color ni fallos propios, y moverlas según lo que lleven dentro
  // cambiaría la forma de la pantalla sin que uno haya tocado nada.
  const mazosOrdenados = useMemo(
    () => ordenarMazos(mazos, orden, {
      stats: statsPorMazo, estilos: indiceEstilos, fallos: fallosPorMazo, colores: CLAVES_COLOR_MAZO,
    }),
    [mazos, orden, statsPorMazo, indiceEstilos, fallosPorMazo]
  );

  // La raíz: las carpetas delante y los mazos sin carpeta detrás.
  const agrupacion = useMemo(
    () => agruparMazosEnCarpetas(mazosOrdenados, indiceEstilos),
    [mazosOrdenados, indiceEstilos]
  );

  // El filtro va DESPUÉS de ordenar y agrupar, no antes: así los resultados
  // salen en el orden que haya elegido el usuario, y quitar la palabra
  // devuelve la pantalla exactamente a como estaba.
  const mazosFiltrados = useMemo(
    () => filtrarMazos(mazosOrdenados, busquedaMazos, (m) => carpetaDeMazo(indiceEstilos, m)),
    [mazosOrdenados, busquedaMazos, indiceEstilos]
  );
  const buscando = busquedaMazos.trim().length > 0;

  const pendientesTotal = useMemo(
    () => [...statsPorMazo.values()].reduce((acc, s) => acc + s.pendientes, 0),
    [statsPorMazo]
  );

  const [mostrandoLista, setMostrandoLista] = useState(true); // listado de mazos vs. vista de repaso
  const [vista, setVista] = useState("repaso"); // dentro de un mazo: repasar o ver estadísticas
  const [mazoActivo, setMazoActivo] = useState(null); // mazo exacto seleccionado para repasar/ver
  const [carpetaAbierta, setCarpetaAbierta] = useState(null); // carpeta que se está mirando en la rejilla

  // Si borras el mazo que tenías abierto, deja de existir en `mazos` —
  // vuelve al listado en vez de quedarse mirando un mazo fantasma.
  useEffect(() => {
    if (mazoActivo && !mazos.includes(mazoActivo)) {
      setMazoActivo(null);
      setMostrandoLista(true);
    }
  }, [mazoActivo, mazos]);

  const seleccionarMazo = (nombre) => {
    setMazoActivo(nombre);
    setMostrandoLista(false);
  };
  const seleccionarTodas = () => {
    setMazoActivo(null);
    setMostrandoLista(false);
  };
  const volverALista = () => setMostrandoLista(true);

  const flashcardsDelMazo = useMemo(
    () => (mazoActivo ? flashcards.filter((f) => (f.mazo || "General") === mazoActivo) : flashcards),
    [flashcards, mazoActivo]
  );

  // Etiquetas (flashcards.etiquetas, un text[] por tarjeta): son
  // transversales al mazo. Se pueden marcar VARIAS a la vez y el repaso se
  // queda con las tarjetas que lleven cualquiera de ellas (o, no y): pedir
  // "porcentajes y DSM-5" a la vez casi siempre daría cero tarjetas, y lo
  // que se quiere es repasar esos dos temas juntos.
  const [etiquetasActivas, setEtiquetasActivas] = useState([]);
  // Arrastrar un mazo a una carpeta. `arrastrando` solo existe para PINTAR
  // (el cuadro que sigue al dedo y la carpeta resaltada); lo que decide vive
  // en el ref, porque los oyentes del documento se vuelven a registrar a
  // mitad del gesto y con estado se quedarían con una copia vieja.
  const [arrastrando, setArrastrando] = useState(null); // { mazo, x, y }
  const [destinoHover, setDestinoHover] = useState(null);
  const arrastreRef = useRef({ mazo: null, inicio: null, activo: false, temporizador: null, destino: null, finEn: 0 });

  // Una carpeta existe solo mientras algún mazo la nombre, así que al sacar el
  // último (o renombrarlo, o borrarlo) hay que salir de ella: si no, te
  // quedarías mirando una rejilla vacía sin saber por qué.
  useEffect(() => {
    if (carpetaAbierta && !nombresCarpetas.includes(carpetaAbierta)) setCarpetaAbierta(null);
  }, [carpetaAbierta, nombresCarpetas]);

  const soltarArrastre = () => {
    const a = arrastreRef.current;
    if (a.temporizador) clearTimeout(a.temporizador);
    const eraActivo = a.activo;
    arrastreRef.current = { mazo: null, inicio: null, activo: false, temporizador: null, destino: null, finEn: eraActivo ? Date.now() : 0 };
    setArrastrando(null);
    setDestinoHover(null);
  };

  // Un solo par de oyentes en el documento, no en cada cuadro: el dedo se sale
  // del cuadro en cuanto empieza a moverse.
  useEffect(() => {
    const mover = (e) => {
      const a = arrastreRef.current;
      if (!a.mazo) return;
      if (!a.activo) {
        // Todavía esperando el pulsado largo: si el dedo se mueve, esto era un
        // desplazamiento de la página y no un arrastre.
        const d = Math.hypot(e.clientX - a.inicio.x, e.clientY - a.inicio.y);
        if (d > TOLERANCIA_ARRASTRE) soltarArrastre();
        return;
      }
      if (Math.hypot(e.clientX - a.inicio.x, e.clientY - a.inicio.y) > TOLERANCIA_ARRASTRE) a.movido = true;
      setArrastrando({ mazo: a.mazo, x: e.clientX, y: e.clientY });
      // Qué hay debajo del dedo. `closest` sube hasta la carpeta o la zona de
      // sacar; el cuadro que se arrastra no es destino de nada.
      const bajo = document.elementFromPoint(e.clientX, e.clientY);
      const zona = bajo && bajo.closest ? bajo.closest("[data-destino]") : null;
      const destino = zona ? zona.getAttribute("data-destino") : null;
      a.destino = destino;
      setDestinoHover(destino);
    };
    const levantar = async () => {
      const a = arrastreRef.current;
      const mazo = a.mazo, destino = a.destino, activo = a.activo, movido = a.movido;
      soltarArrastre();
      if (!activo || !mazo) return;
      // Un pulsado largo que no se ha movido no era un arrastre: era un toque
      // lento (en el iPad, un clic del trackpad apretado un poco más de la
      // cuenta). Antes se tragaba el click y el mazo "no entraba del tirón".
      // Se abre aquí mismo, y el click que manda el navegador a continuación
      // se anula: dentro de una carpeta, la franja de "sácalo de aquí" que
      // aparece al arrastrar desplaza la lista, y ese click caería en otra
      // fila — o, ya dentro del mazo, en un botón.
      if (!movido) {
        const anular = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
        window.addEventListener("click", anular, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", anular, { capture: true }), 400);
        seleccionarMazo(mazo);
        return;
      }
      const { cambia, carpeta } = interpretarSoltar(destino, carpetaDeMazo(indiceEstilos, mazo));
      if (!cambia || !onEstiloMazo) return;
      const est = estiloDeMazo(indiceEstilos, mazo, CLAVES_ICONO_MAZO, CLAVES_COLOR_MAZO);
      await onEstiloMazo(mazo, { ...est, carpeta });
    };
    document.addEventListener("pointermove", mover);
    document.addEventListener("pointerup", levantar);
    document.addEventListener("pointercancel", soltarArrastre);
    return () => {
      document.removeEventListener("pointermove", mover);
      document.removeEventListener("pointerup", levantar);
      document.removeEventListener("pointercancel", soltarArrastre);
    };
  }, [indiceEstilos, onEstiloMazo]);

  // Mientras se arrastra hay que impedir que la página se desplace. Funciona
  // porque el pulsado largo exige el dedo quieto: cuando esto se registra, el
  // navegador todavía no ha empezado a desplazar, y entonces sí deja
  // cancelarlo. La dependencia es el booleano y no el objeto, o se añadiría y
  // se quitaría el oyente en cada movimiento del dedo.
  useEffect(() => {
    if (!arrastrando) return undefined;
    const bloquear = (e) => e.preventDefault();
    document.addEventListener("touchmove", bloquear, { passive: false });
    return () => document.removeEventListener("touchmove", bloquear);
  }, [!!arrastrando]);

  const empezarArrastre = (mazo) => (e) => {
    if (e.button != null && e.button !== 0) return;
    const a = arrastreRef.current;
    if (a.temporizador) clearTimeout(a.temporizador);
    a.mazo = mazo;
    a.inicio = { x: e.clientX, y: e.clientY };
    a.activo = false;
    a.movido = false;
    a.destino = null;
    a.temporizador = setTimeout(() => {
      arrastreRef.current.activo = true;
      setArrastrando({ mazo, x: a.inicio.x, y: a.inicio.y });
    }, MS_PARA_ARRASTRAR);
  };

  // Tras soltar, el navegador manda además un click sobre el cuadro: sin esto
  // acabar de arrastrar te metería dentro del mazo.
  const abrirSiNoArrastraba = (mazo) => () => {
    if (Date.now() - arrastreRef.current.finEn < 350) return;
    seleccionarMazo(mazo);
  };

  // Crear una carpeta es poner su nombre a los mazos elegidos. Hace falta al
  // menos uno: una carpeta vacía no existiría al recargar, porque las
  // carpetas no se guardan en ningún sitio aparte.
  const crearCarpeta = async (nombre, elegidos) => {
    for (const m of elegidos) {
      const est = estiloDeMazo(indiceEstilos, m, CLAVES_ICONO_MAZO, CLAVES_COLOR_MAZO);
      await onEstiloMazo(m, { ...est, carpeta: nombre });
    }
    return true;
  };


  // Para elegir al etiquetar se ofrecen TODAS las que ya usas (da igual el
  // mazo); para filtrar, solo las que existen en lo que estás mirando.
  const todasLasEtiquetas = useMemo(() => {
    const s = new Set();
    flashcards.forEach((f) => (f.etiquetas || []).forEach((e) => s.add(e)));
    return [...s].sort((a, b) => a.localeCompare(b));
  }, [flashcards]);

  const etiquetasDelMazo = useMemo(() => {
    const s = new Set();
    flashcardsDelMazo.forEach((f) => (f.etiquetas || []).forEach((e) => s.add(e)));
    return [...s].sort((a, b) => a.localeCompare(b));
  }, [flashcardsDelMazo]);

  useEffect(() => {
    setEtiquetasActivas((prev) => {
      const validas = prev.filter((e) => etiquetasDelMazo.includes(e));
      return validas.length === prev.length ? prev : validas;
    });
  }, [etiquetasDelMazo]);

  const alternarEtiqueta = (e) =>
    setEtiquetasActivas((prev) => (prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e]));

  const flashcardsFiltradas = useMemo(
    () => (etiquetasActivas.length === 0
      ? flashcardsDelMazo
      : flashcardsDelMazo.filter((f) => (f.etiquetas || []).some((e) => etiquetasActivas.includes(e)))),
    [flashcardsDelMazo, etiquetasActivas]
  );

  const pendientes = useMemo(
    () => flashcardsFiltradas.filter((f) => {
      const p = progresoPorId[f.grupo_id || f.id];
      return !p || !p.proxima_revision || p.proxima_revision <= hoy;
    }),
    [flashcardsFiltradas, progresoPorId, hoy]
  );

  const [sesion, setSesion] = useState(null);
  const [idx, setIdx] = useState(0);
  const [revelada, setRevelada] = useState(false);
  // Qué tarjeta de la sesión (su índice) tiene permiso para llevar su
  // respuesta ESCRITA en la página. No es lo mismo que `revelada`: al pasar de
  // tarjeta, `revelada` vuelve a false pero el índice cambia, y lo que hace
  // falta es que el texto de la respuesta nueva no exista todavía. Mientras
  // esto no coincida con `idx`, la cara trasera se dibuja vacía — no oculta,
  // VACÍA —, así que no hay nada que un navegador pueda pintar un fotograma
  // antes de tiempo. Tocar una tarjeta ya revelada para volver a la pregunta
  // no cambia `idx`, así que el texto se queda y el giro de vuelta se ve
  // entero.
  const [dorsoDe, setDorsoDe] = useState(-1);
  const [resumen, setResumen] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [numTarjetas, setNumTarjetas] = useState(TAM_SESION_FLASHCARDS);
  const [verTarjetas, setVerTarjetas] = useState(false);
  const [editandoCarta, setEditandoCarta] = useState(null); // { frontal, posterior } o null
  const [busquedaTarjetas, setBusquedaTarjetas] = useState("");
  // Qué botón de dificultad se está viendo pulsar ahora mismo (índice), para
  // la animación del atajo de teclado. El temporizador vive en un ref y NO en
  // el estado: si estuviera en las dependencias del efecto, cada cambio lo
  // volvería a registrar, la limpieza cancelaría el `setTimeout` a medias y la
  // calificación se perdería en silencio.
  const [teclaPulsada, setTeclaPulsada] = useState(null);
  const pulsacionRef = useRef(null);


  // La cola entera, en orden de turno: lo vencido delante y, detrás, lo que
  // aún no toca empezando por lo que vuelve antes. La fecha decide el ORDEN,
  // no el permiso — así nunca sale un "vuelve mañana" a quien se ha sentado a
  // estudiar hoy. Primero la urgencia decide QUÉ entra; después se alterna el
  // tema dentro de lo elegido, porque agrupar por tema se siente más fácil y
  // retiene peor.
  const cola = useMemo(
    () => colaDeRepaso(flashcardsFiltradas, progresoPorId, hoy),
    [flashcardsFiltradas, progresoPorId, hoy]
  );

  const empezar = () => {
    // Se vuelve a pedir la cola en vez de usar la del `useMemo`: el desempate
    // entre tarjetas del mismo día es aleatorio, y el memo solo se recalcula
    // si cambian sus dependencias. Sin esto, empezar dos veces seguidas sin
    // haber contestado nada daría exactamente el mismo orden.
    const lista = colaDeRepaso(flashcardsFiltradas, progresoPorId, hoy);
    const cantidad = Math.max(1, Math.min(numTarjetas || 1, lista.length));
    // El corte decide QUIÉNES entran (por `ultima_revision`, así que la rueda
    // da la vuelta entera antes de repetir ninguna) y `barajarEnBloques`
    // decide EN QUÉ ORDEN salen: sin eso, las que están al mismo nivel salían
    // siempre en la misma secuencia y lo que se aprendía era el orden.
    const elegidas = barajarEnBloques(lista.slice(0, cantidad), progresoPorId, hoy);
    setSesion(mezclarTemas(elegidas, temaDeTarjeta));
    setIdx(0);
    setRevelada(false);
    setDorsoDe(-1);
    setResumen(null);
    setEditandoCarta(null);
  };

  const calificar = (calidad) => {
    if (enviando) return;
    const carta = sesion && sesion[idx];
    if (!carta) return;
    // La sesión NO espera al servidor. Antes se bloqueaba hasta que la
    // escritura volviera, y una petición sin respuesta no vuelve nunca
    // (supabase-js no trae plazo propio), así que la tarjeta se quedaba
    // "pillada y sin avanzar" con los cuatro botones muertos. Guardar es cosa
    // de `onRepaso`, que aplica el repaso en local al momento, encola lo que
    // no pudo subir y avisa de lo que el servidor rechaza — nada de eso
    // necesita que quien estudia se quede mirando la pantalla. Pulsar es una
    // decisión que ya está tomada.
    Promise.resolve(onRepaso(carta.grupo_id || carta.id, calidad)).catch((err) => {
      console.error("No se pudo guardar la calificación:", err);
    });
    // Lo fallado o lo que ha costado se cuela otra vez en esta misma sesión,
    // unas cuantas tarjetas más adelante. La cola crece sobre la marcha: el
    // feedback cambia lo que viene después, no solo una fecha para mañana.
    const cola = reinsertarEnSesion(sesion, idx, calidad);
    if (cola !== sesion) setSesion(cola);
    if (idx + 1 < cola.length) {
      setIdx(idx + 1);
      setRevelada(false);
      setEditandoCarta(null);
    } else {
      setResumen({ total: tarjetasDistintas(cola) });
      setSesion(null);
    }
  };

  // Intro o espacio revelan la tarjeta, para no tener que soltar el teclado.
  // Tres guardas que importan: no se dispara mientras se escribe (si no, el
  // espacio de "memoria a corto plazo" revelaría en vez de escribirse), el
  // espacio lleva preventDefault porque si no desplaza la página, y solo
  // revela — nunca vuelve a ocultar, que sería desconcertante justo cuando
  // vas a pulsar una dificultad.
  useEffect(() => {
    const alPulsar = (e) => {
      if (e.key !== "Enter" && e.key !== " " && e.key !== "Spacebar") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const d = e.target;
      const etiqueta = d && d.tagName ? d.tagName.toLowerCase() : "";
      if (etiqueta === "input" || etiqueta === "textarea" || etiqueta === "select") return;
      if (d && d.isContentEditable) return;
      if (!activa || !sesion || revelada || editandoCarta) return;
      // Antes de revelar no hay ningún botón propio del repaso a la vista,
      // así que un botón con el foco es de FUERA (la pestaña que acabas de
      // tocar, "Empezar repaso"…). Antes el atajo se apartaba ante cualquier
      // botón para no pisarlo, y en el iPad el foco se queda en uno de esos:
      // Intro no hacía nada. Solo se aparta si el foco está dentro de otra
      // pantalla abierta encima (el Banco, el Ranking, un panel).
      const capa = d && d.closest ? d.closest("[data-sin-deslizar]") : null;
      if (capa && !capa.contains(document.querySelector(".flip-container"))) return;
      e.preventDefault();
      if (etiqueta === "button" && d.blur) d.blur();
      setDorsoDe(idx);
      setRevelada(true);
    };
    // En captura: que nada por el camino se quede la tecla antes.
    window.addEventListener("keydown", alPulsar, true);
    return () => window.removeEventListener("keydown", alPulsar, true);
  }, [activa, sesion, revelada, editandoCarta, idx]);

  // 1/2/3/4 califican: Otra vez / Difícil / Bien / Fácil, en el orden en que se
  // dibujan los botones. La regla vive en `calificacionDeTecla` y no repartida
  // por aquí; lo que queda en el oyente son las guardas del navegador, que son
  // las mismas que en la autoevaluación y ninguna sobra.
  //
  // Lo propio de aquí es que NO se califica en el acto: se enciende la
  // animación de pulsado y se pasa de tarjeta al terminarla. Sin esa pausa el
  // aviso no se vería —`calificar` oculta los botones al instante, porque la
  // siguiente tarjeta sale sin revelar—, y el aviso ES lo que se pidió: saber
  // que no te has equivocado de tecla. `pulsacionRef` evita que un segundo
  // golpe de tecla entre a mitad, y los botones se desactivan mientras tanto
  // para que un click tampoco se cuele y califique la tarjeta siguiente.
  useEffect(() => {
    const alPulsar = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const d = e.target;
      const etiqueta = d && d.tagName ? d.tagName.toLowerCase() : "";
      if (etiqueta === "input" || etiqueta === "textarea" || etiqueta === "select") return;
      if (d && d.isContentEditable) return;
      if (!activa || !sesion || editandoCarta || enviando) return;
      const i = calificacionDeTecla(e.key, { revelada, numBotones: CALIFICACIONES_FLASHCARD.length });
      if (i === null) return;
      e.preventDefault();
      if (pulsacionRef.current) return;
      setTeclaPulsada(i);
      pulsacionRef.current = setTimeout(() => {
        pulsacionRef.current = null;
        setTeclaPulsada(null);
        calificar(CALIFICACIONES_FLASHCARD[i].calidad);
      }, MS_PULSACION);
    };
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [activa, sesion, revelada, editandoCarta, enviando, calificar]);

  // La limpieza va en su propio efecto con dependencias vacías: así solo corre
  // al desmontar y nunca cancela una pulsación en marcha.
  useEffect(() => () => { if (pulsacionRef.current) clearTimeout(pulsacionRef.current); }, []);

  if (flashcards.length === 0) {
    return (
      <div>
        <SectionTitle title="Flashcards" subtitle="Todavía no tienes tarjetas propias. Cada persona tiene su propio mazo privado — nadie más ve las tuyas." />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <NuevaFlashcard onAdd={onAdd} etiquetasExistentes={todasLasEtiquetas} />
          <ImportarFlashcards onAddBulk={onAddBulk} etiquetasExistentes={todasLasEtiquetas} />
        </div>
      </div>
    );
  }

  if (sesion) {
    const carta = sesion[idx];
    // Salir del repaso a medias. Cada tarjeta puntuada ya se ha guardado al
    // pulsar, así que salir no pierde nada: solo cierra la sesión y vuelve al
    // mazo. Hace falta porque las pestañas ya no se desmontan y un repaso
    // abierto se quedaba abierto para siempre.
    const salirDelRepaso = () => {
      if (pulsacionRef.current) { clearTimeout(pulsacionRef.current); pulsacionRef.current = null; }
      setTeclaPulsada(null);
      setSesion(null);
      setIdx(0);
      setRevelada(false);
      setEditandoCarta(null);
    };
    return (
      <div data-sin-deslizar="">
        <button type="button" onClick={salirDelRepaso} style={ESTILO_SALIR}>
          <ChevronRight size={15} style={{ transform: "rotate(180deg)" }} /> Salir del repaso
        </button>
        {/* La cola crece cuando algo vuelve, así que el total sube a mitad de
            sesión: se dice de dónde sale ese número en vez de dejarlo raro. */}
        <SectionTitle
          title="Flashcards"
          subtitle={`Tarjeta ${idx + 1} de ${sesion.length}` +
            (sesion.length > tarjetasDistintas(sesion)
              ? ` · ${sesion.length - tarjetasDistintas(sesion)} para repetir`
              : "")}
        />
        <div style={{ height: 2, background: "var(--linea)", margin: "10px 0 0" }}>
          <div style={{ height: 2, background: "var(--negro)", width: `${(idx / sesion.length) * 100}%`, transition: "width .45s cubic-bezier(.22,1,.36,1)" }} />
        </div>
        {/* La tarjeta va en el centro de la pantalla y con forma de tarjeta
            (7:5, como una ficha), no como una banda a lo ancho pegada arriba.
            Debajo hay un hueco de alto fijo para la pista o los botones, para
            que la tarjeta no salte hacia arriba al revelarla. */}
        <div style={{ maxWidth: 820, margin: "0 auto", minHeight: "calc(100dvh - 300px)", display: "flex", flexDirection: "column", justifyContent: "center", paddingTop: 20 }}>
        <style>{`
          .flip-container { perspective: 1600px; }
          .flip-inner { display: grid; width: 100%; transition: transform 0.5s; -webkit-transform-style: preserve-3d; transform-style: preserve-3d; }
          .flip-inner.flipped { transform: rotateY(180deg); }
          /* Tarjeta recién cambiada: ni un grado de giro y ni un milisegundo de
             transición. Antes esto se conseguía con una key que montaba un nodo
             nuevo, y montar uno nuevo obliga a RETIRAR el viejo — que en ese
             instante es la tarjeta anterior girada, con su respuesta a la
             vista. Un motor puede presentar un fotograma de una capa que acaba
             de retirar, así que la respuesta de la tarjeta ANTERIOR se colaba
             por ahí. Sin key el nodo no se retira nunca: el contenido se
             cambia en sitio y esta clase quita la animación. */
          .flip-inner.sin-animar, .flip-inner.sin-animar .flip-face { transition: none; }
          /* Las medidas de la web anterior, que eran las buenas: todo el
             ancho del contenido y 280 px de alto como mínimo. Se probó una
             proporción fija (7:5, cuadrada en el móvil) y quedaba "medio
             cuadrada". Sin overflow propio en las caras, un texto largo
             estira la tarjeta en vez de quedarse cortado dentro. */
          .flip-face { position: relative; grid-area: 1 / 1; min-height: 280px; -webkit-backface-visibility: hidden; backface-visibility: hidden; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; box-sizing: border-box; margin: 0; padding: 44px 26px 34px; border: 1px solid var(--linea); border-radius: 16px; background: var(--superficie); box-shadow: 0 24px 50px -34px rgba(0,0,0,.55); }
          .flip-face.flip-back { background: var(--bloque); }
          .gr-btn { transition: background-color .18s, color .18s, border-color .18s; }
          .gr-btn:active:not([disabled]) { background-color: rgb(var(--c)) !important; border-color: rgb(var(--c)) !important; color: #fff !important; }
          .gr-btn.pulsada { transition: none; }
          /* Con la tarjeta sin revelar, la respuesta no es que esté
             girada: es que NO se pinta. backface-visibility es una decisión de
             composición y puede tardar un fotograma en aplicarse sobre un nodo
             recién montado, que es justo lo que hay al cambiar de tarjeta;
             visibility es estilo, se resuelve en el mismo cálculo que el resto
             y no depende del motor. El retardo de 0,5 s al ocultar es lo que
             deja que el giro de vuelta (tocar una tarjeta ya revelada) se siga
             viendo entero; al revelar no hay retardo, así que la respuesta está
             ahí desde el primer grado de giro. */
          .flip-back { transform: rotateY(180deg); visibility: hidden; transition: visibility 0s linear 0.5s; }
          .flip-inner.flipped .flip-back { visibility: visible; transition: visibility 0s linear 0s; }
          @keyframes pulsoTecla {
            0%   { transform: scale(1);    box-shadow: 0 0 0 0 currentColor; }
            30%  { transform: scale(0.94); box-shadow: 0 0 0 4px currentColor; }
            100% { transform: scale(1);    box-shadow: 0 0 0 0 currentColor; }
          }
          .tecla-pulsada { animation: pulsoTecla ${MS_PULSACION}ms ease-out; }
        `}</style>
        <div className="flip-container" onClick={() => { if (!revelada) setDorsoDe(idx); setRevelada((v) => !v); }} style={{ cursor: "pointer" }}>
          {/* Tres cosas, y cada una tapa un agujero distinto:

              1. `dorsoDe` (arriba): la respuesta de una tarjeta que no has
                 revelado NO está escrita en la página, así que no hay nada que
                 pintar. Es lo único que no depende del navegador.
              2. `sin-animar`: con la tarjeta recién cambiada no hay transición,
                 así que el interior no gira de 180° a 0° enseñando el dorso de
                 camino.
              3. NO hay `key`. La hubo, para lo mismo que el punto 2, y era
                 peor: una key nueva monta un nodo nuevo y RETIRA el viejo, que
                 en ese instante es la tarjeta anterior girada con su respuesta
                 a la vista — y un motor puede presentar un fotograma de una
                 capa recién retirada. Sin key el nodo es siempre el mismo y el
                 contenido se cambia en sitio, así que no hay ninguna capa
                 vieja que pueda asomar. */}
          <div className={`flip-inner${revelada ? " flipped" : ""}${dorsoDe === idx ? "" : " sin-animar"}`}>
            <div className="flip-face">
              <div style={{ position: "absolute", top: 16, left: 18, right: 18, fontFamily: "'Switzer','Helvetica Neue',Arial,sans-serif", fontWeight: 500, fontSize: 9, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--niebla)", lineHeight: 1.4 }}>{carta.mazo}</div>
              <p style={{ fontFamily: "'Cabinet Grotesk','Arial Black',sans-serif", fontWeight: 700, fontSize: "clamp(20px, 5.4vw, 25px)", lineHeight: 1.14, letterSpacing: "-0.025em", color: "var(--tinta)", margin: 0 }}>{carta.frontal}</p>
            </div>
            <div className="flip-face flip-back">
              {dorsoDe === idx ? (
                <>
                  <div style={{ position: "absolute", top: 16, left: 18, right: 18, fontFamily: "'Switzer','Helvetica Neue',Arial,sans-serif", fontWeight: 500, fontSize: 9, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--niebla)", lineHeight: 1.4 }}>{carta.mazo}</div>
                  <p style={{ fontFamily: "'Switzer','Helvetica Neue',Arial,sans-serif", fontWeight: 500, fontSize: "clamp(16.5px, 4.4vw, 19px)", lineHeight: 1.38, letterSpacing: "-0.01em", color: "var(--tinta)", margin: 0 }}>{carta.posterior}</p>
                </>
              ) : null}
            </div>
          </div>
        </div>
        <div style={{ minHeight: 150 }}>
        {!revelada ? (
          <p style={{ fontSize: 12.5, color: "var(--niebla)", textAlign: "center", marginTop: 14 }}>Toca la tarjeta o pulsa Intro para ver la respuesta</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginTop: 16 }}>
            {CALIFICACIONES_FLASHCARD.map((c, i) => {
              const pulsada = teclaPulsada === i;
              return (
                <button
                  key={c.calidad}
                  type="button"
                  className={`gr-btn${pulsada ? " pulsada tecla-pulsada" : ""}`}
                  disabled={enviando || teclaPulsada !== null}
                  onClick={() => calificar(c.calidad)}
                  style={{
                    "--c": c.rgb,
                    padding: "15px 4px", textAlign: "center", fontWeight: 600, fontSize: 13.5, letterSpacing: "-0.01em",
                    borderRadius: 11, cursor: "pointer", color: pulsada ? "#fff" : "var(--tinta)",
                    background: pulsada ? `rgb(${c.rgb})` : "var(--superficie)",
                    border: `2px solid ${pulsada ? `rgb(${c.rgb})` : `rgba(${c.rgb},0.58)`}`,
                    opacity: enviando ? 0.6 : 1,
                  }}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        )}
        {revelada && !editandoCarta && (
          <>
            <p style={{ fontSize: 11.5, color: TINTA_TENUE, textAlign: "center", marginTop: 10 }}>
              Cada botón multiplica por 1, 2, 3 o 4. Nada se aplaza más de {textoIntervalo(MAX_INTERVALO)}.
              <br />Lo que marques "Otra vez" o "Difícil" vuelve a salir antes de terminar.
            </p>
            {/* Deliberadamente discreto y solo con la respuesta a la vista: es
                para la errata que se ve al repasar, no una acción del repaso.
                Editar NO toca `flashcards_progreso` —`onUpdate` solo escribe en
                `flashcards`— así que la memoria de la tarjeta sigue intacta. */}
            <div style={{ display: "flex", justifyContent: "center", marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setEditandoCarta({ frontal: carta.frontal, posterior: carta.posterior })}
                style={{
                  background: "none", border: "none", cursor: "pointer", padding: "6px 10px",
                  fontSize: 12, color: TINTA_TENUE, display: "flex", alignItems: "center", gap: 5,
                }}
              >
                <Pencil size={12} /> Corregir esta tarjeta
              </button>
            </div>
          </>
        )}
        {revelada && editandoCarta && (
          <Card style={{ marginTop: 14, padding: 14 }}>
            <FieldLabel>Delante</FieldLabel>
            <textarea
              value={editandoCarta.frontal}
              onChange={(e) => setEditandoCarta((c) => ({ ...c, frontal: e.target.value }))}
              style={{ ...styles.input, minHeight: 64, marginTop: 6, marginBottom: 12 }}
            />
            <FieldLabel>Detrás</FieldLabel>
            <textarea
              value={editandoCarta.posterior}
              onChange={(e) => setEditandoCarta((c) => ({ ...c, posterior: e.target.value }))}
              style={{ ...styles.input, minHeight: 64, marginTop: 6, marginBottom: 12 }}
            />
            <p style={{ fontSize: 11.5, color: TINTA_TENUE, margin: "0 0 12px" }}>
              Corregir el texto no reinicia la memoria: la tarjeta conserva su dificultad y su próximo repaso.
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                disabled={enviando || !editandoCarta.frontal.trim() || !editandoCarta.posterior.trim()}
                onClick={async () => {
                  const cambios = {
                    frontal: editandoCarta.frontal.trim(),
                    posterior: editandoCarta.posterior.trim(),
                  };
                  const ok = await conBandera(setEnviando, () => onUpdate(carta.id, cambios));
                  if (!ok) return;
                  // `sesion` es una foto de las tarjetas hecha al empezar, así
                  // que hay que parchearla también: si no, sigues viendo la
                  // errata hasta la próxima sesión aunque ya esté corregida.
                  setSesion((prev) => prev.map((c, i) => (i === idx ? { ...c, ...cambios } : c)));
                  setEditandoCarta(null);
                }}
                style={{ ...styles.btnPrimary, flex: 1, opacity: enviando ? 0.7 : 1 }}
              >
                {enviando ? "Guardando..." : "Guardar"}
              </button>
              <button type="button" onClick={() => setEditandoCarta(null)} style={styles.btnSecondary}>
                Cancelar
              </button>
            </div>
          </Card>
        )}
        </div>
        </div>
      </div>
    );
  }

  const terminoTarjetas = busquedaTarjetas.trim().toLowerCase();
  const tarjetasFiltradas = terminoTarjetas
    ? flashcardsFiltradas.filter((f) => f.frontal.toLowerCase().includes(terminoTarjetas) || f.posterior.toLowerCase().includes(terminoTarjetas))
    : flashcardsFiltradas;

  if (mostrandoLista) {
    const mazosDeLaCarpeta = carpetaAbierta
      ? (agrupacion.carpetas.find((c) => c.nombre === carpetaAbierta) || { mazos: [] }).mazos
      : [];
    // El mismo cuadro sirve en la raíz y dentro de una carpeta: lo único que
    // cambia es de qué lista sale.
    const cuadroDeMazo = (m) => {
      const st = statsPorMazo.get(m) || { total: 0, pendientes: 0 };
      return (
        <FilaMazoEditable
          key={m}
          icono={Layers}
          titulo={m}
          subtitulo={`${st.total} tarjeta${st.total === 1 ? "" : "s"}`}
          badge={st.pendientes > 0 ? `${st.pendientes} hoy` : null}
          onClick={abrirSiNoArrastraba(m)}
          onPointerDown={onEstiloMazo ? empezarArrastre(m) : null}
          atenuada={arrastrando && arrastrando.mazo === m}
          onRenombrar={(nuevo) => onRenombrarMazo(m, nuevo)}
          onBorrar={() => onEliminarMazo(m)}
          onCopiar={(destino) => onCopiarMazo(m, destino)}
          avisoBorrado={`¿Borrar "${m}" y sus ${st.total} tarjeta${st.total === 1 ? "" : "s"}? No se puede deshacer.`}
          otrosMazos={mazos.filter((x) => x !== m)}
          estilo={estiloDeMazo(indiceEstilos, m, CLAVES_ICONO_MAZO, CLAVES_COLOR_MAZO)}
          onEstilo={onEstiloMazo ? (nuevo) => onEstiloMazo(m, nuevo) : null}
          carpeta={carpetaDeMazo(indiceEstilos, m)}
          carpetasDisponibles={nombresCarpetas}
        />
      );
    };
    return (
      <div>
        <SectionTitle
          title="Flashcards"
          subtitle={`Tu mazo privado — ${flashcards.length} tarjeta${flashcards.length === 1 ? "" : "s"} en ${mazos.length} mazo${mazos.length === 1 ? "" : "s"}${nombresCarpetas.length > 0 ? ` y ${nombresCarpetas.length} carpeta${nombresCarpetas.length === 1 ? "" : "s"}` : ""}`}
        />
        {carpetaAbierta ? (
          <>
            <button type="button" onClick={() => setCarpetaAbierta(null)} style={{ ...styles.btnSecondary, marginBottom: 12 }}>
              <ChevronLeft size={15} /> Carpetas
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <FolderOpen size={18} color="currentColor" style={{ color: TINTA_SUAVE }} />
              <span style={{ fontSize: 16, fontWeight: 700, color: TINTA, fontFamily: "var(--font-display)" }}>{carpetaAbierta}</span>
            </div>
            {arrastrando && (
              <div data-destino={FUERA_DE_CARPETAS} style={{ ...styles.zonaSacar, ...(destinoHover === FUERA_DE_CARPETAS ? styles.destinoActivo : {}) }}>
                <FolderOpen size={16} /> Suelta aquí para sacarlo de "{carpetaAbierta}"
              </div>
            )}
            {mazosDeLaCarpeta.map(cuadroDeMazo)}
          </>
        ) : (
          <>
            {mazos.length >= MIN_MAZOS_BUSCADOR && (
              <BuscarMazos valor={busquedaMazos} onCambiar={setBusquedaMazos} />
            )}
            {mazos.length > 1 && (
              <OrdenarMazos valor={orden} onCambiar={(v) => { setOrden(v); guardarOrdenMazos(v); }} />
            )}
            {/* Buscando, la lista va PLANA y sin carpetas: lo que se pide al
                teclear una palabra es ver el mazo, no saber en qué carpeta
                está — y con carpetas el que estuviera dentro de una cerrada
                no aparecería, que es justo el problema que se viene a
                resolver. "Todas las tarjetas" y "Nueva carpeta" también se
                quitan: son acciones, no resultados. */}
            {buscando ? (
              mazosFiltrados.length === 0 ? (
                <div style={{ padding: "18px 4px", color: TINTA_SUAVE, fontSize: 14 }}>
                  Ningún mazo contiene "{busquedaMazos.trim()}".
                </div>
              ) : (
                <>
                  <div style={{ fontSize: 12.5, color: TINTA_TENUE, margin: "2px 0 8px" }}>
                    {mazosFiltrados.length} mazo{mazosFiltrados.length === 1 ? "" : "s"} de {mazos.length}
                  </div>
                  {mazosFiltrados.map(cuadroDeMazo)}
                </>
              )
            ) : (
              <>
                {onEstiloMazo && mazos.length > 0 && <NuevaCarpeta mazos={mazos} carpetaDe={(m) => carpetaDeMazo(indiceEstilos, m)} onCrear={crearCarpeta} />}
                <FilaNavegacion
                  icono={Layers}
                  titulo="Todas las tarjetas"
                  subtitulo={`${flashcards.length} tarjeta${flashcards.length === 1 ? "" : "s"} en total`}
                  badge={pendientesTotal > 0 ? `${pendientesTotal} hoy` : null}
                  onClick={seleccionarTodas}
                />
                {/* La lista va sobre la foto del prototipo: las filas flotan y entre
                    ellas se ve la imagen. Solo en la raíz; dentro de una carpeta
                    la lista es la de siempre. */}
                <div style={styles.listaFotoMazos}>
                  {agrupacion.carpetas.map((c) => (
                    <TarjetaCarpeta
                      key={c.nombre}
                      nombre={c.nombre}
                      mazos={c.mazos.length}
                      pendientes={c.mazos.reduce((n, m) => n + ((statsPorMazo.get(m) || {}).pendientes || 0), 0)}
                      onClick={() => setCarpetaAbierta(c.nombre)}
                      resaltada={destinoHover === c.nombre}
                    />
                  ))}
                  {agrupacion.sueltos.map(cuadroDeMazo)}
                </div>
              </>
            )}
          </>
        )}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          <NuevaFlashcard onAdd={onAdd} textoBoton="Nuevo mazo" etiquetasExistentes={todasLasEtiquetas} />
          <ImportarFlashcards onAddBulk={onAddBulk} etiquetasExistentes={todasLasEtiquetas} />
        </div>
        {arrastrando && (
          <div style={{ ...styles.tarjetaMazoFantasma, left: arrastrando.x, top: arrastrando.y }}>
            {arrastrando.mazo}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={volverALista}
        style={{ ...styles.linkBtn, display: "flex", alignItems: "center", gap: 6, padding: 0, marginBottom: 14 }}
      >
        <ChevronRight size={15} style={{ transform: "rotate(180deg)" }} /> Mazos
      </button>
      <SectionTitle
        title="Flashcards"
        subtitle={`${mazoActivo ? `"${mazoActivo}"` : "Tu mazo privado"} — ${flashcardsFiltradas.length} tarjeta${flashcardsFiltradas.length === 1 ? "" : "s"}${etiquetasActivas.length > 0 ? ` de ${etiquetasActivas.join(" · ")}` : ""}`}
      />
      <div style={styles.tabsOrigen}>
        <button type="button" onClick={() => setVista("repaso")}
                style={{ ...styles.tabOrigenBtn, ...(vista === "repaso" ? styles.tabOrigenActivo : {}) }}>
          Repasar
        </button>
        <button type="button" onClick={() => setVista("estadisticas")}
                style={{ ...styles.tabOrigenBtn, ...(vista === "estadisticas" ? styles.tabOrigenActivo : {}) }}>
          Estadísticas
        </button>
      </div>
      {etiquetasDelMazo.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <FieldLabel>Repasar solo estos temas</FieldLabel>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
            <button
              type="button"
              onClick={() => setEtiquetasActivas([])}
              style={{ ...styles.chipEtiqueta, ...(etiquetasActivas.length === 0 ? styles.chipEtiquetaActiva : {}) }}
            >
              Todos
            </button>
            {etiquetasDelMazo.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => alternarEtiqueta(e)}
                style={{ ...styles.chipEtiqueta, ...(etiquetasActivas.includes(e) ? styles.chipEtiquetaActiva : {}) }}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      )}
      {vista === "estadisticas" ? (
        <EstadisticasFlashcards tarjetas={flashcardsFiltradas} progresoPorId={progresoPorId} hoy={hoy} repasos={repasos} fechaObjetivo={fechaObjetivo} />
      ) : (
       <>
      {resumen && (
        <Card style={{ marginBottom: 16, textAlign: "center", border: `1.5px solid ${CORRECTO}` }}>
          <p style={{ fontSize: 15, color: "var(--tinta)", margin: 0 }}>
            ¡Sesión terminada! Has repasado {resumen.total} tarjeta{resumen.total === 1 ? "" : "s"}.
          </p>
        </Card>
      )}
      <Card style={{ textAlign: "center", padding: "28px 20px" }}>
        {cola.length === 0 ? (
          <p style={{ fontSize: 15, color: "var(--tinta)", margin: 0 }}>
            No hay ninguna tarjeta{etiquetasActivas.length > 0 ? ` de ${etiquetasActivas.join(" · ")}` : mazoActivo ? ` de "${mazoActivo}"` : ""} todavía.
          </p>
        ) : (
          <>
            {pendientes.length > 0 ? (
              <p style={{ fontSize: 15, color: "var(--tinta)", marginTop: 0, marginBottom: 16 }}>
                Te tocan {pendientes.length} tarjeta{pendientes.length === 1 ? "" : "s"}.
                {cola.length > pendientes.length && (
                  <span style={{ display: "block", fontSize: 12.5, color: TINTA_TENUE, marginTop: 6, lineHeight: 1.5 }}>
                    Si pides más de {pendientes.length}, sigue por las siguientes de la cola, en el orden en que les toca volver.
                  </span>
                )}
              </p>
            ) : (
              /* Antes aquí ponía "vuelve mañana" y se acababa la pantalla: quien
                 no estudia a diario se encontraba la puerta cerrada justo el día
                 que se sentaba a estudiar. */
              <p style={{ fontSize: 15, color: "var(--tinta)", marginTop: 0, marginBottom: 16 }}>
                Hoy no vence ninguna{etiquetasActivas.length > 0 ? ` de ${etiquetasActivas.join(" · ")}` : mazoActivo ? ` de "${mazoActivo}"` : ""}, pero puedes seguir.
                <span style={{ display: "block", fontSize: 12.5, color: TINTA_TENUE, marginTop: 6, lineHeight: 1.5 }}>
                  Salen en el orden en que les toca volver, la más cercana primero.
                  Adelantarlas recorta un poco su espaciado: lo que de verdad se olvida es lo que acabas no repasando.
                </span>
              </p>
            )}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 18 }}>
              <FieldLabel style={{ margin: 0 }}>¿Cuántas quieres hacer?</FieldLabel>
              <input
                type="number"
                min={1}
                max={cola.length}
                value={numTarjetas}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  setNumTarjetas(Number.isNaN(v) ? "" : v);
                }}
                onBlur={() => setNumTarjetas((v) => Math.max(1, Math.min(v || 1, cola.length)))}
                style={{ ...styles.input, width: 70, textAlign: "center" }}
              />
            </div>
            <button type="button" onClick={empezar} style={{ ...styles.btnPrimary, justifyContent: "center" }}>
              Empezar repaso
            </button>
          </>
        )}
      </Card>
      <div style={{ marginTop: 32 }}>
        <button type="button" onClick={() => setVerTarjetas((v) => !v)} style={{ ...styles.linkBtn, display: "flex", alignItems: "center", gap: 6, padding: 0 }}>
          {verTarjetas ? <ChevronDown size={15} /> : <ChevronRight size={15} />} Ver, añadir y editar tarjetas ({flashcardsFiltradas.length})
        </button>
        {verTarjetas && (
          <div style={{ marginTop: 12 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              <NuevaFlashcard onAdd={onAdd} mazoFijo={mazoActivo || undefined} etiquetasExistentes={todasLasEtiquetas} />
              <ImportarFlashcards onAddBulk={onAddBulk} mazoFijo={mazoActivo || undefined} etiquetasExistentes={todasLasEtiquetas} />
              {/* Solo dentro de un mazo: en "Todas las tarjetas" no hay un
                  mazo al que colgarle la imagen. */}
              {mazoActivo && (
                <ApuntesMazo
                  key={mazoActivo}
                  mazo={mazoActivo}
                  apuntes={apuntesDeMazo(apuntes, mazoActivo)}
                  onSubir={onSubirApuntes}
                  onBorrar={onBorrarApunte}
                />
              )}
            </div>
            <div style={{ position: "relative", marginBottom: 14 }}>
              <Search size={16} color="#A2A2AB" style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} />
              <input
                value={busquedaTarjetas}
                onChange={(e) => setBusquedaTarjetas(e.target.value)}
                placeholder="Busca una palabra o frase dentro de las tarjetas..."
                style={{ ...styles.input, paddingLeft: 38 }}
              />
            </div>
            {tarjetasFiltradas.map((f) => (
              <FlashcardEditableCard key={f.id} f={f} onUpdate={onUpdate} onDelete={onDelete} onCopiar={onCopiarFlashcard} mazos={mazos} etiquetasExistentes={todasLasEtiquetas} />
            ))}
          </div>
        )}
      </div>
       </>
      )}
    </div>
  );
}

function FilaNavegacion({ icono: Icono, titulo, subtitulo, badge, onClick }) {
  return (
    <button type="button" onClick={onClick} style={styles.filaCarpeta}>
      <span style={styles.filaCarpetaIcono}><Icono size={17} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <div style={styles.filaCarpetaTitulo}>{titulo}</div>
        {subtitulo && <div style={styles.filaCarpetaSubtitulo}>{subtitulo}</div>}
      </span>
      {badge != null && <span style={styles.filaCarpetaBadge}>{badge}</span>}
    </button>
  );
}

// Como FilaNavegacion, pero con lápiz (renombrar in situ) y papelera
// (borrar con confirmación) junto al nombre — usada para cada mazo real,
// nunca para la fila sintética "Todas las tarjetas".
// Elegir color e icono de un mazo. Todo a la vista y de un toque, en dos
// rejillas que envuelven: un desplegable solo escondería lo que hay que
// comparar, que es precisamente un color contra otro.
// "Sin icono" y "Quitar color" son opciones del propio catálogo, no un botón
// aparte, porque volver al aspecto de antes es una elección más.
function SelectorEstiloMazo({ icono, color, onGuardar, onCerrar }) {
  const [iconoSel, setIconoSel] = useState(icono);
  const [colorSel, setColorSel] = useState(color);
  const [guardando, setGuardando] = useState(false);
  const tinte = colorSel ? COLORES_MAZO[colorSel] : TINTA_SUAVE;
  const IconoVista = (iconoSel && ICONOS_MAZO[iconoSel]) || Layers;

  return (
    <Card style={{ marginBottom: 8, padding: 14 }}>
      <FieldLabel>Color</FieldLabel>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "8px 0 16px" }}>
        {CLAVES_COLOR_MAZO.map((c) => (
          <button
            key={c}
            type="button"
            title={c}
            onClick={() => setColorSel(colorSel === c ? null : c)}
            style={{
              width: 34, height: 34, borderRadius: "50%", cursor: "pointer",
              background: COLORES_MAZO[c],
              border: colorSel === c ? `3px solid ${TINTA}` : `2px solid ${RAYA}`,
            }}
          />
        ))}
      </div>

      <FieldLabel>Icono</FieldLabel>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "8px 0 16px" }}>
        {CLAVES_ICONO_MAZO.map((k) => {
          const I = ICONOS_MAZO[k];
          const activo = iconoSel === k;
          return (
            <button
              key={k}
              type="button"
              title={k}
              onClick={() => setIconoSel(activo ? null : k)}
              style={{
                width: 40, height: 40, borderRadius: 10, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                background: activo ? ACENTO_SUAVE : "transparent",
                border: activo ? `2px solid ${tinte}` : `1.5px solid ${RAYA}`,
              }}
            >
              <I size={19} color="currentColor" style={{ color: activo ? tinte : TINTA_SUAVE }} />
            </button>
          );
        })}
      </div>

      {/* Una vista previa de la fila de verdad: el color rellena todo, así que
          hay que poder verlo antes de guardar y no solo imaginarlo. */}
      <FieldLabel>Así se verá</FieldLabel>
      <div style={{
        ...styles.filaCarpeta, marginTop: 8, marginBottom: 14, cursor: "default",
        ...(colorSel ? { background: COLORES_MAZO[colorSel], borderColor: COLORES_MAZO[colorSel] } : {}),
      }}>
        <span style={{ ...styles.filaCarpetaIcono, ...(colorSel ? { color: "#fff" } : {}) }}>
          <IconoVista size={18} />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...styles.filaCarpetaTitulo, ...(colorSel ? { color: "#fff" } : {}) }}>Un mazo</div>
          <div style={{ ...styles.filaCarpetaSubtitulo, ...(colorSel ? { color: "#fff", opacity: 0.85 } : {}) }}>12 tarjetas</div>
        </span>
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          disabled={guardando}
          onClick={async () => {
            await conBandera(setGuardando, () => onGuardar({ icono: iconoSel, color: colorSel }));
            onCerrar();
          }}
          style={{ ...styles.btnPrimary, flex: 1, opacity: guardando ? 0.7 : 1 }}
        >
          {guardando ? "Guardando..." : "Guardar"}
        </button>
        <button type="button" onClick={onCerrar} style={styles.btnSecondary}>Cancelar</button>
      </div>
    </Card>
  );
}

// Cuánto hay que mantener el dedo quieto sobre un cuadro para "cogerlo". Es
// lo que permite que la página siga desplazándose con normalidad: si el dedo
// se mueve antes de ese tiempo, es un desplazamiento y el arrastre se cancela.
const MS_PARA_ARRASTRAR = 320;
const TOLERANCIA_ARRASTRE = 10;

// Un mazo, dibujado como cuadro de la rejilla. Tocarlo lo abre; el botón de
// los tres puntos despliega debajo las acciones (renombrar, carpeta, copiar,
// color, borrar), que antes vivían como iconos sueltos en la fila. En un
// cuadro de ~110 px no caben cinco iconos y además compiten con el gesto
// principal, que es entrar.
function FilaMazoEditable({ icono: Icono, titulo, subtitulo, badge, onClick, onPointerDown, atenuada, onRenombrar, onBorrar, onCopiar, avisoBorrado, otrosMazos, estilo, onEstilo, carpeta, carpetasDisponibles }) {
  const [modo, setModo] = useState("normal"); // normal | acciones | editando | copiando | confirmando | estilo | carpeta
  const [nombreNuevo, setNombreNuevo] = useState(titulo);
  const [procesando, setProcesando] = useState(false);
  const destinos = otrosMazos || [];
  const [destinoElegido, setDestinoElegido] = useState(destinos[0] || "");
  const [carpetaElegida, setCarpetaElegida] = useState(carpeta || "");
  const [carpetaNueva, setCarpetaNueva] = useState("");
  // Sin estilo guardado se dibuja como siempre: el icono que llegue por prop y
  // el color de tinta por defecto.
  const est = estilo || { icono: null, color: null };
  const IconoMazo = (est.icono && ICONOS_MAZO[est.icono]) || Icono;
  const tinte = est.color ? COLORES_MAZO[est.color] : null;

  if (modo === "editando") {
    return (
      <Card style={{ marginBottom: 8, padding: 12 }}>
        <input
          value={nombreNuevo}
          onChange={(e) => setNombreNuevo(e.target.value)}
          autoFocus
          style={{ ...styles.input, marginBottom: 10 }}
        />
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            disabled={procesando || !nombreNuevo.trim()}
            onClick={async () => {
              const ok = await conBandera(setProcesando, () => onRenombrar(nombreNuevo.trim()));
              if (ok) setModo("normal"); else setNombreNuevo(titulo);
            }}
            style={{ ...styles.btnPrimary, flex: 1, opacity: procesando ? 0.7 : 1 }}
          >
            {procesando ? "Guardando..." : "Guardar"}
          </button>
          <button type="button" onClick={() => { setNombreNuevo(titulo); setModo("normal"); }} style={styles.btnSecondary}>
            Cancelar
          </button>
        </div>
      </Card>
    );
  }

  // COPIAR a otro mazo, no mudarse. Esto era un "enviar" que renombraba el
  // mazo, así que las tarjetas desaparecían del de origen; se cambió a
  // petición del usuario ("que no se borre del mazo original, simplemente se
  // mande una copia"). La copia comparte la memoria de repaso con el original
  // —van por el mismo `grupo_id`—, así que da igual en cuál la repases.
  if (modo === "copiando") {
    return (
      <Card style={{ marginBottom: 8, padding: 12 }}>
        <FieldLabel>Copiar las tarjetas de "{titulo}" a:</FieldLabel>
        <select value={destinoElegido} onChange={(e) => setDestinoElegido(e.target.value)} style={{ ...styles.input, marginTop: 6, marginBottom: 8 }}>
          {destinos.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <p style={{ fontSize: 12, color: TINTA_TENUE, margin: "0 0 10px", lineHeight: 1.45 }}>
          "{titulo}" se queda como está. Las dos copias comparten el repaso: lo que contestes en una cuenta en la otra.
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            disabled={procesando || !destinoElegido}
            onClick={async () => {
              const ok = await conBandera(setProcesando, () => onCopiar(destinoElegido));
              if (ok) setModo("normal");
            }}
            style={{ ...styles.btnPrimary, flex: 1, opacity: procesando ? 0.7 : 1 }}
          >
            {procesando ? "Copiando..." : `Copiar a "${destinoElegido}"`}
          </button>
          <button type="button" onClick={() => setModo("normal")} style={styles.btnSecondary}>Cancelar</button>
        </div>
      </Card>
    );
  }

  if (modo === "confirmando") {
    return (
      <Card style={{ marginBottom: 8, padding: 12, borderColor: ACENTO }}>
        <p style={{ fontSize: 13, color: TINTA, margin: "0 0 10px" }}>{avisoBorrado}</p>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            disabled={procesando}
            onClick={() => conBandera(setProcesando, () => onBorrar())}
            style={{ ...styles.btnPrimary, flex: 1, background: ACENTO, borderColor: ACENTO, opacity: procesando ? 0.7 : 1 }}
          >
            {procesando ? "Borrando..." : "Sí, borrar"}
          </button>
          <button type="button" onClick={() => setModo("normal")} style={styles.btnSecondary}>Cancelar</button>
        </div>
      </Card>
    );
  }

  if (modo === "estilo") {
    return (
      <div>
        <SelectorEstiloMazo
          icono={est.icono}
          color={est.color}
          // El icono y el color se guardan junto con la carpeta que ya
          // tuviera: las tres cosas son una sola fila, y mandar solo dos
          // borraría la tercera.
          onGuardar={(nuevo) => onEstilo({ ...nuevo, carpeta })}
          onCerrar={() => setModo("normal")}
        />
      </div>
    );
  }

  // Meter el mazo en una carpeta es escribir un nombre al lado, nada más: no
  // se mueve ninguna tarjeta ni cambia nada de lo guardado. Por eso se puede
  // sacar y volver a meter sin consecuencias.
  if (modo === "carpeta") {
    const disponibles = carpetasDisponibles || [];
    const destino = (carpetaNueva.trim() || carpetaElegida || "").trim();
    return (
      <Card style={{ marginBottom: 8, padding: 12 }}>
        <FieldLabel>Carpeta de "{titulo}"</FieldLabel>
        {disponibles.length > 0 && (
          <select value={carpetaElegida} onChange={(e) => { setCarpetaElegida(e.target.value); setCarpetaNueva(""); }} style={{ ...styles.input, marginTop: 6, marginBottom: 8 }}>
            <option value="">Sin carpeta</option>
            {disponibles.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        <input
          value={carpetaNueva}
          onChange={(e) => setCarpetaNueva(e.target.value)}
          placeholder={disponibles.length > 0 ? "…o escribe una carpeta nueva" : "Nombre de la carpeta"}
          style={{ ...styles.input, marginBottom: 8 }}
        />
        <p style={{ fontSize: 12, color: TINTA_TENUE, margin: "0 0 10px", lineHeight: 1.45 }}>
          Las tarjetas no se tocan: la carpeta solo cambia dónde se ve el mazo. Una carpeta existe mientras algún mazo esté en ella.
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            disabled={procesando}
            onClick={async () => {
              const ok = await conBandera(setProcesando, () =>
                onEstilo({ icono: est.icono, color: est.color, carpeta: destino })
              );
              if (ok !== false) { setCarpetaNueva(""); setModo("normal"); }
            }}
            style={{ ...styles.btnPrimary, flex: 1, opacity: procesando ? 0.7 : 1 }}
          >
            {procesando ? "Guardando..." : destino ? `Mover a "${destino}"` : "Dejar sin carpeta"}
          </button>
          <button type="button" onClick={() => { setCarpetaElegida(carpeta || ""); setCarpetaNueva(""); setModo("normal"); }} style={styles.btnSecondary}>Cancelar</button>
        </div>
      </Card>
    );
  }

  if (modo === "acciones") {
    return (
      <Card style={{ marginBottom: 8, padding: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <span style={styles.filaCarpetaIcono}><IconoMazo size={17} color={tinte || undefined} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={styles.filaCarpetaTitulo}>{titulo}</div>
            {carpeta && <div style={styles.filaCarpetaSubtitulo}>En "{carpeta}"</div>}
          </div>
          <button type="button" onClick={() => setModo("normal")} aria-label="Cerrar" style={styles.filaCarpetaIconBtn}><X size={16} /></button>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" onClick={() => setModo("carpeta")} style={styles.btnSecondary}><Folder size={14} /> Carpeta</button>
          <button type="button" onClick={() => setModo("editando")} style={styles.btnSecondary}><Pencil size={14} /> Renombrar</button>
          {onEstilo && <button type="button" onClick={() => setModo("estilo")} style={styles.btnSecondary}><Palette size={14} /> Color e icono</button>}
          {destinos.length > 0 && <button type="button" onClick={() => setModo("copiando")} style={styles.btnSecondary}><Copy size={14} /> Copiar a otro</button>}
          <button type="button" onClick={() => setModo("confirmando")} style={{ ...styles.btnSecondary, color: ACENTO, borderColor: ACENTO }}><Trash2 size={14} /> Borrar</button>
        </div>
      </Card>
    );
  }

  // Con color elegido se rellena la FILA ENTERA, título incluido, y el texto
  // pasa a blanco. Todos los colores del catálogo son oscuros, y medido sobre
  // blanco el peor (el oro) da 4,54:1 — por encima del 4,5 que hace falta
  // para leer. Con crema en vez de blanco el oro se quedaba en 4,06, así que
  // el texto de relleno es blanco y no crema; no es una preferencia. Lo
  // comprueba tests/colores-mazo.test.mjs color a color.
  // Diseño de la lista (prototipo "Flashcards"): una franja de color en el
  // canto izquierdo y un lavado que se apaga hacia la derecha. El color agrupa
  // y se reconoce de lejos, pero no se come la fila ni tapa el título, que va
  // en tinta oscura. Sin color elegido la fila queda blanca y sin franja.
  const rgb = tinte ? rgbDeHex(tinte) : null;
  // Como en el prototipo: el nombre, lo que vence hoy discreto (solo si hay
  // algo) y el tamaño del mazo en grande. El número sale del subtítulo
  // ("658 tarjetas") para no cambiar quién llama a esta fila.
  const numero = (String(subtitulo || "").match(/^[\d.]+/) || [null])[0];
  return (
    <div style={{
      ...styles.filaCarpeta,
      paddingLeft: 21,
      ...(rgb ? { backgroundImage: `linear-gradient(90deg, rgba(${rgb},0.42), rgba(${rgb},0.30) 55%, rgba(${rgb},0.26))` } : {}),
      ...(atenuada ? styles.tarjetaMazoArrastrada : {}),
    }}>
      {rgb && <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 9, background: `rgb(${rgb})` }} />}
      <button type="button" onClick={onClick} onPointerDown={onPointerDown} style={styles.filaCarpetaBoton}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <div style={styles.filaCarpetaTitulo}>{titulo}</div>
        </span>
        {badge != null && <span style={styles.filaCarpetaBadge}>{badge}</span>}
        <span style={{ fontFamily: "'Cabinet Grotesk', 'Arial Black', sans-serif", fontWeight: 800, fontSize: 17, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", minWidth: 40, textAlign: "right", color: "var(--tinta)" }}>
          {numero != null ? numero : subtitulo}
        </span>
        {/* El resto del subtítulo (" tarjetas") va oculto a la vista pero no al
            lector de pantalla: el número solo no dice de qué es. */}
        {numero != null && (
          <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
            {String(subtitulo).slice(numero.length)}
          </span>
        )}
      </button>
      {/* Las acciones (renombrar, color, carpeta, copiar, borrar) siguen en
          un solo "⋯" discreto: en el prototipo la fila no lleva nada más. */}
      <button type="button" onClick={() => setModo("acciones")} aria-label={`Opciones de ${titulo}`} style={{ ...styles.filaCarpetaIconBtn, color: "var(--humo)" }}>
        <MoreHorizontal size={16} />
      </button>
    </div>
  );
}

// Crear una carpeta = ponerle su nombre a unos cuantos mazos. **Pide al menos
// uno a propósito**: las carpetas no se guardan en ningún sitio aparte, existen
// porque algún mazo las nombra, así que una carpeta vacía no sobreviviría a
// recargar. Decirlo aquí es mejor que dejar que se cree y desaparezca sola.
// Ordenar la lista de mazos. Un `<select>` pelado y no una fila de chips: son
// ocho criterios, y ocho botones encima de la lista serían otra vez el ruido
// del que venía la queja de que la pantalla "parecía demasiado IA". Aquí el
// control tiene que desaparecer hasta que se busca.
// Con dos o tres mazos el buscador es un campo de texto que no hace falta y
// que encima mete ruido en una pantalla de la que ya se dijo que "parece
// demasiado IA"; a partir de seis la lista deja de leerse de un vistazo.
const MIN_MAZOS_BUSCADOR = 6;

function BuscarMazos({ valor, onCambiar }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
      <Search size={15} color="currentColor" style={{ color: TINTA_TENUE }} />
      <label htmlFor="buscar-mazos" style={{ fontSize: 13, color: TINTA_SUAVE }}>Buscar</label>
      <div style={{ position: "relative", flex: 1, minWidth: 0 }}>
        <input
          id="buscar-mazos"
          value={valor}
          onChange={(e) => onCambiar(e.target.value)}
          placeholder="Nombre del mazo o de la carpeta..."
          style={{ ...styles.input, boxSizing: "border-box", width: "100%", padding: "7px 9px", paddingRight: valor ? 34 : 9, fontSize: 13.5 }}
        />
        {/* Borrar con un toque: en el iPad llegar a la tecla de retroceso para
            dejar el campo vacío son varios golpes, y hasta que lo está la
            lista sigue recortada. */}
        {valor && (
          <button
            type="button"
            onClick={() => onCambiar("")}
            title="Borrar la búsqueda"
            style={{ position: "absolute", right: 4, top: "50%", transform: "translateY(-50%)", width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: TINTA_SUAVE, padding: 0 }}
          >
            <X size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

function OrdenarMazos({ valor, onCambiar }) {
  const actual = CRITERIOS_ORDEN_MAZO.find((c) => c.clave === valor);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
      <ArrowDownUp size={15} color="currentColor" style={{ color: TINTA_TENUE }} />
      <label htmlFor="orden-mazos" style={{ fontSize: 13, color: TINTA_SUAVE }}>Ordenar</label>
      <select
        id="orden-mazos"
        value={valor}
        onChange={(e) => onCambiar(e.target.value)}
        style={{ ...styles.select, boxSizing: "border-box", flex: 1, minWidth: 0, padding: "7px 9px", fontSize: 13.5 }}
      >
        {CRITERIOS_ORDEN_MAZO.map((c) => (
          <option key={c.clave} value={c.clave}>{c.etiqueta}</option>
        ))}
      </select>
      {/* Lo que mide cada criterio no cabe en su nombre, y "más falladas" se
          puede entender como el recuento de fallos cuando es el porcentaje. */}
      {(valor === "mas-falladas" || valor === "menos-falladas") && (
        <span style={{ fontSize: 11.5, color: TINTA_TENUE }} title="Porcentaje de repasos fallados en los últimos 90 días. Un mazo sin repasar aún no tiene dato y va al final.">
          % de los últimos 90 días
        </span>
      )}
    </div>
  );
}

function NuevaCarpeta({ mazos, carpetaDe, onCrear }) {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [elegidos, setElegidos] = useState([]);
  const [guardando, setGuardando] = useState(false);

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} style={{ ...styles.btnSecondary, marginBottom: 10 }}>
        <FolderPlus size={15} /> Nueva carpeta
      </button>
    );
  }

  const alternar = (m) => setElegidos((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  const listo = nombre.trim() && elegidos.length > 0 && !guardando;

  return (
    <Card style={{ marginBottom: 10, padding: 12 }}>
      <FieldLabel>Nombre de la carpeta</FieldLabel>
      <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus placeholder="Psicoterapias" style={{ ...styles.input, marginTop: 6, marginBottom: 10 }} />
      <FieldLabel>¿Qué mazos van dentro?</FieldLabel>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "8px 0 10px" }}>
        {mazos.map((m) => {
          const suya = carpetaDe(m);
          return (
            <button
              key={m}
              type="button"
              onClick={() => alternar(m)}
              title={suya ? `Ahora está en "${suya}"` : "Ahora está suelto"}
              style={{ ...styles.chipEtiqueta, ...(elegidos.includes(m) ? styles.chipEtiquetaActiva : {}) }}
            >
              {m}
            </button>
          );
        })}
      </div>
      <p style={{ fontSize: 12, color: TINTA_TENUE, margin: "0 0 10px", lineHeight: 1.45 }}>
        Luego puedes arrastrar más mazos a la carpeta, o sacarlos. Las tarjetas no se tocan.
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          disabled={!listo}
          onClick={async () => {
            await conBandera(setGuardando, () => onCrear(nombre.trim(), elegidos));
            setNombre(""); setElegidos([]); setAbierto(false);
          }}
          style={{ ...styles.btnPrimary, flex: 1, opacity: listo ? 1 : 0.6 }}
        >
          {guardando ? "Creando..." : "Crear carpeta"}
        </button>
        <button type="button" onClick={() => { setAbierto(false); setNombre(""); setElegidos([]); }} style={styles.btnSecondary}>Cancelar</button>
      </div>
    </Card>
  );
}

// Una carpeta en la rejilla. No tiene acciones propias porque no es una
// entidad: se crea al meter el primer mazo y desaparece al sacar el último.
function TarjetaCarpeta({ nombre, mazos, pendientes, onClick, resaltada }) {
  return (
    <div data-destino={nombre} style={{ ...styles.filaCarpeta, ...(resaltada ? styles.destinoActivo : {}) }}>
      <button type="button" onClick={onClick} style={styles.filaCarpetaBoton}>
        <span style={styles.filaCarpetaIcono}><Folder size={18} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <div style={styles.filaCarpetaTitulo}>{nombre}</div>
          <div style={styles.filaCarpetaSubtitulo}>{mazos} mazo{mazos === 1 ? "" : "s"}</div>
        </span>
        {pendientes > 0 && <span style={styles.filaCarpetaBadge}>{pendientes} hoy</span>}
      </button>
    </div>
  );
}

// Etiquetar sin escribir de más: las etiquetas que ya usas se tocan para
// ponerlas o quitarlas, y el campo de texto es solo para estrenar una
// nueva. Así no acaban conviviendo "porcentajes" y "Porcentajes" por una
// mayúscula.
function SelectorEtiquetas({ existentes, valor, onChange }) {
  const [nueva, setNueva] = useState("");
  const sugerencias = (existentes || []).filter((e) => !valor.includes(e));

  const anadirEscrita = () => {
    const nuevas = parsearEtiquetas(nueva);
    if (nuevas.length === 0) return;
    onChange([...new Set([...valor, ...nuevas])]);
    setNueva("");
  };

  return (
    <div>
      {valor.length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
          {valor.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => onChange(valor.filter((x) => x !== e))}
              title="Quitar esta etiqueta"
              style={{ ...styles.chipEtiqueta, ...styles.chipEtiquetaActiva, display: "flex", alignItems: "center", gap: 5 }}
            >
              {e} <X size={11} />
            </button>
          ))}
        </div>
      )}
      {sugerencias.length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
          {sugerencias.map((e) => (
            <button key={e} type="button" onClick={() => onChange([...valor, e])} style={styles.chipEtiqueta}>
              + {e}
            </button>
          ))}
        </div>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={nueva}
          onChange={(ev) => setNueva(ev.target.value)}
          onKeyDown={(ev) => { if (ev.key === "Enter") { ev.preventDefault(); anadirEscrita(); } }}
          placeholder="Etiqueta nueva (ej. Psicopatología)"
          style={{ ...styles.input, flex: 1 }}
        />
        <button type="button" onClick={anadirEscrita} disabled={!nueva.trim()} style={{ ...styles.btnSecondary, opacity: nueva.trim() ? 1 : 0.5 }}>
          Añadir
        </button>
      </div>
    </div>
  );
}

// `mazoFijo` es el mazo en el que se está (ya dentro de él, sin elegir
// destino): la tarjeta se añade directamente ahí y el formulario no se
// cierra al guardar, para poder meter varias seguidas rápido. Sin
// `mazoFijo` (solo en el listado raíz) pide el nombre del mazo nuevo que
// se va a crear — no hay forma de añadir una tarjeta a "otro mazo más" ni
// de elegir entre varios existentes, cada tarjeta va a un único mazo.
function NuevaFlashcard({ onAdd, mazoFijo, textoBoton, etiquetasExistentes }) {
  const [abierto, setAbierto] = useState(false);
  const [mazo, setMazo] = useState("");
  const [frontal, setFrontal] = useState("");
  const [posterior, setPosterior] = useState("");
  const [etiquetas, setEtiquetas] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const frontalRef = useRef(null);
  const destino = mazoFijo || mazo.trim();

  const guardar = async () => {
    if (!frontal.trim() || !posterior.trim() || !destino) return;
    const ok = await conBandera(setGuardando, () =>
      onAdd({ mazo: destino, frontal: frontal.trim(), posterior: posterior.trim(), etiquetas })
    );
    if (!ok) return;
    // Las etiquetas NO se limpian: así pones "porcentajes" una vez y metes
    // diez tarjetas seguidas con ella sin volver a escribirla.
    setFrontal("");
    setPosterior("");
    if (mazoFijo) {
      frontalRef.current?.focus();
    } else {
      setMazo("");
      setAbierto(false);
    }
  };

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} style={styles.btnSecondary}>
        <Plus size={14} style={{ marginRight: 4 }} /> {textoBoton || "Añadir tarjeta"}
      </button>
    );
  }

  return (
    <Card style={{ marginBottom: 14, borderLeft: "3px solid #8A5A9E", width: "100%" }}>
      {!mazoFijo && (
        <>
          <FieldLabel>Nombre del mazo nuevo</FieldLabel>
          <input value={mazo} onChange={(e) => setMazo(e.target.value)} placeholder='Ej. "Trastornos de personalidad"' style={{ ...styles.input, marginBottom: 12 }} />
        </>
      )}
      <FieldLabel>Frontal</FieldLabel>
      <textarea ref={frontalRef} value={frontal} onChange={(e) => setFrontal(e.target.value)} style={{ ...styles.input, minHeight: 60 }} />
      <FieldLabel style={{ marginTop: 12 }}>Posterior</FieldLabel>
      <textarea value={posterior} onChange={(e) => setPosterior(e.target.value)} style={{ ...styles.input, minHeight: 60 }} />
      <FieldLabel style={{ marginTop: 12 }}>Etiquetas del tema (opcional)</FieldLabel>
      <SelectorEtiquetas existentes={etiquetasExistentes} valor={etiquetas} onChange={setEtiquetas} />
      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        <button type="button" onClick={guardar} disabled={guardando || !frontal.trim() || !posterior.trim() || !destino} style={{ ...styles.btnPrimary, flex: 1, opacity: guardando ? 0.6 : 1 }}>{guardando ? "Añadiendo..." : "Añadir tarjeta"}</button>
        <button type="button" onClick={() => { setFrontal(""); setPosterior(""); setMazo(""); setEtiquetas([]); setAbierto(false); }} style={styles.btnSecondary}>{mazoFijo ? "Cerrar" : "Cancelar"}</button>
      </div>
    </Card>
  );
}

function ImportarFlashcards({ onAddBulk, mazoFijo, etiquetasExistentes }) {
  const [abierto, setAbierto] = useState(false);
  const [mazo, setMazo] = useState("");
  const [texto, setTexto] = useState("");
  const [etiquetas, setEtiquetas] = useState([]);
  const [importando, setImportando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const destino = mazoFijo || mazo.trim();

  const parsear = (bruto) => {
    const separador = bruto.includes("\t") ? "\t" : bruto.includes(" | ") ? " | " : ";";
    return bruto
      .split("\n")
      .map((linea) => linea.trim())
      .filter(Boolean)
      .map((linea) => {
        const partes = linea.split(separador);
        if (partes.length < 2) return null;
        const frontal = partes[0].trim();
        const posterior = partes.slice(1).join(separador).trim();
        if (!frontal || !posterior) return null;
        return { frontal, posterior };
      })
      .filter(Boolean);
  };

  const tarjetas = parsear(texto);

  const importar = async () => {
    if (tarjetas.length === 0 || !destino) return;
    const n = await conBandera(setImportando, () => onAddBulk(destino, tarjetas, etiquetas));
    setResultado(n);
    if (n > 0) setTexto("");
  };

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} style={styles.btnSecondary}>
        <ListChecks size={14} style={{ marginRight: 4 }} /> Importar tarjetas
      </button>
    );
  }

  return (
    <Card style={{ marginBottom: 14, borderLeft: "3px solid #8A5A9E", width: "100%" }}>
      {!mazoFijo && (
        <>
          <FieldLabel>Nombre del mazo nuevo</FieldLabel>
          <input value={mazo} onChange={(e) => setMazo(e.target.value)} placeholder='Ej. "Trastornos de personalidad"' style={{ ...styles.input, marginBottom: 12 }} />
        </>
      )}
      <FieldLabel>Pega tus tarjetas, una por línea</FieldLabel>
      <p style={{ fontSize: 12, color: "var(--niebla)", margin: "0 0 8px" }}>
        Cada línea es una tarjeta: frontal y posterior separados por tabulador, " | " o ";" — el formato en que se exportan la mayoría de mazos de Anki o una hoja de cálculo.
      </p>
      <textarea
        value={texto}
        onChange={(e) => { setTexto(e.target.value); setResultado(null); }}
        placeholder={"¿Qué es la prevalencia? | Proporción de casos existentes en un momento dado\nOtra pregunta | Su respuesta"}
        style={{ ...styles.input, minHeight: 140, fontFamily: "monospace", fontSize: 13 }}
      />
      <p style={{ fontSize: 12.5, color: TINTA_SUAVE, margin: "8px 0 0" }}>
        {tarjetas.length} tarjeta{tarjetas.length === 1 ? "" : "s"} detectada{tarjetas.length === 1 ? "" : "s"}
        {texto.trim() && tarjetas.length === 0 ? " — revisa el separador de cada línea." : "."}
      </p>
      <FieldLabel style={{ marginTop: 12 }}>Etiquetas del tema para todas (opcional)</FieldLabel>
      <SelectorEtiquetas existentes={etiquetasExistentes} valor={etiquetas} onChange={setEtiquetas} />
      {resultado !== null && (
        <p style={{ fontSize: 13, color: resultado > 0 ? CORRECTO : ACENTO, margin: "4px 0 0" }}>
          {resultado > 0 ? `¡Importadas ${resultado} tarjetas!` : "No se pudo importar. Inténtalo de nuevo."}
        </p>
      )}
      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        <button type="button" onClick={importar} disabled={importando || tarjetas.length === 0 || !destino} style={{ ...styles.btnPrimary, flex: 1, opacity: importando || tarjetas.length === 0 || !destino ? 0.6 : 1 }}>
          {importando ? "Importando..." : `Importar ${tarjetas.length || ""} tarjeta${tarjetas.length === 1 ? "" : "s"}`}
        </button>
        <button type="button" onClick={() => { setTexto(""); setResultado(null); setAbierto(false); }} style={styles.btnSecondary}>Cancelar</button>
      </div>
    </Card>
  );
}

// ---------- Apuntes de un mazo ----------
// La imagen de la tabla o diapositiva de la que salen las tarjetas, para
// repasar mirando la fuente y memorizar la tabla entera, no solo tarjeta a
// tarjeta. Van en un bucket PRIVADO (son diapositivas de una academia): cada
// imagen se pide con una URL firmada que caduca. Ver `supabase-apuntes.sql`.

// Seis horas: da para una tarde de estudio.
const DURACION_FIRMA_APUNTES = 6 * 3600;

// Las URLs firmadas se guardan aquí mientras sigan valiendo, y no en el
// estado del panel: así, al volver a abrirlo, la imagen sale al momento (el
// navegador ya la tiene con esa misma URL) en vez de pasar otra vez por
// "Cargando…".
const URLS_APUNTES = new Map(); // ruta → { url, caduca }

function urlApunte(ruta) {
  return urlFirmadaVigente(URLS_APUNTES.get(ruta), Date.now());
}

async function firmarApuntes(rutas) {
  const { data, error } = await conTiempoLimite(
    supabase.storage.from(BUCKET_APUNTES).createSignedUrls(rutas, DURACION_FIRMA_APUNTES),
    ESPERA_MAX_CARGA_MS,
    "El servidor está tardando demasiado"
  );
  if (error) throw error;
  const caduca = Date.now() + DURACION_FIRMA_APUNTES * 1000;
  const urls = {};
  for (const fila of data || []) {
    if (fila && !fila.error && fila.path && fila.signedUrl) {
      urls[fila.path] = fila.signedUrl;
      URLS_APUNTES.set(fila.path, { url: fila.signedUrl, caduca });
    }
  }
  return urls;
}

// Las medidas de cada imagen ya vista, en el aparato, para reservarle el
// hueco antes de que llegue: sin eso el panel saltaba al abrirse ("Cargando…",
// luego nada y luego la imagen). Ver `leerMedidasApuntes`.
const CLAVE_MEDIDAS_APUNTES = "pir-apuntes-medidas";
let medidasApuntes = null;

function todasLasMedidasApuntes() {
  if (medidasApuntes) return medidasApuntes;
  try {
    medidasApuntes = leerMedidasApuntes(window.localStorage.getItem(CLAVE_MEDIDAS_APUNTES));
  } catch {
    medidasApuntes = {};
  }
  return medidasApuntes;
}

function medidaApunte(ruta) {
  return todasLasMedidasApuntes()[ruta] || null;
}

// Devuelve true si ha cambiado algo (para volver a dibujar).
function guardarMedidaApunte(ruta, ancho, alto) {
  const antes = todasLasMedidasApuntes();
  const despues = conMedidaApunte(antes, ruta, ancho, alto);
  if (despues === antes) return false;
  medidasApuntes = despues;
  try {
    window.localStorage.setItem(CLAVE_MEDIDAS_APUNTES, JSON.stringify(despues));
  } catch {
    // Sin almacenamiento (navegación privada…): se queda en memoria.
  }
  return true;
}

function cargarImagen(archivo) {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const img = new window.Image();
    img.onload = () => resolver({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rechazar(new Error("El navegador no puede leer esta imagen"));
    };
    img.src = url;
  });
}

// Deja la imagen lista para subir y dice sus medidas. Una captura pequeña en
// PNG va tal cual (es una tabla con letra y en JPEG se emborrona); lo que pesa
// mucho, es enorme o viene en un formato que el bucket no admite (el HEIC de
// la cámara) se pasa a JPEG con el lado mayor en MAX_LADO_APUNTE. Ver
// `hayQueReducir`.
async function prepararImagenApunte(archivo) {
  let cargada;
  try {
    cargada = await cargarImagen(archivo);
  } catch (err) {
    // Si no se puede pintar no se puede reducir; si al menos el bucket la
    // admite, se sube como viene.
    if (TIPOS_APUNTE.includes(archivo.type)) return { datos: archivo, ancho: null, alto: null };
    throw err;
  }
  const { img, url } = cargada;
  try {
    const ancho = img.naturalWidth;
    const alto = img.naturalHeight;
    if (!hayQueReducir({ tipo: archivo.type, bytes: archivo.size, ancho, alto })) return { datos: archivo, ancho, alto };
    const medidas = medidasReducidas(ancho, alto);
    if (!medidas) throw new Error("La imagen no tiene medidas");
    const lienzo = document.createElement("canvas");
    lienzo.width = medidas.ancho;
    lienzo.height = medidas.alto;
    const ctx = lienzo.getContext("2d");
    // Fondo blanco: un PNG con transparencias pasado a JPEG saldría en negro.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, medidas.ancho, medidas.alto);
    ctx.drawImage(img, 0, 0, medidas.ancho, medidas.alto);
    const blob = await new Promise((resolver) => lienzo.toBlob(resolver, "image/jpeg", 0.9));
    if (blob) return { datos: blob, ancho: medidas.ancho, alto: medidas.alto };
    if (TIPOS_APUNTE.includes(archivo.type)) return { datos: archivo, ancho, alto };
    throw new Error("No se pudo convertir la imagen");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function ApuntesMazo({ mazo, apuntes, onSubir, onBorrar }) {
  const [abierto, setAbierto] = useState(false);
  const [urls, setUrls] = useState({});
  const [errorCarga, setErrorCarga] = useState(false);
  const [intento, setIntento] = useState(0);
  const [progreso, setProgreso] = useState(null); // { hecho, total } mientras sube
  const [confirmar, setConfirmar] = useState(null); // id de la imagen a borrar
  const [borrando, setBorrando] = useState(false);
  const [ampliado, setAmpliado] = useState(null); // { apunte, origen, medidas }
  const [, setMedidasVersion] = useState(0);
  const selectorRef = useRef(null);
  const claveRutas = apuntes.map((a) => a.ruta).join("|");
  const urlDe = (ruta) => urls[ruta] || urlApunte(ruta);

  // Las URLs se piden al abrir el panel, no al cargar la app: firmar todas las
  // imágenes de todos los mazos en cada arranque sería pagar por lo que no se
  // mira. Las que ya se firmaron y siguen valiendo no se vuelven a pedir.
  useEffect(() => {
    if (!abierto) return undefined;
    const faltan = apuntes.map((a) => a.ruta).filter((r) => !urlDe(r));
    if (faltan.length === 0) return undefined;
    let vivo = true;
    setErrorCarga(false);
    firmarApuntes(faltan).then(
      (nuevas) => { if (vivo) setUrls((prev) => ({ ...prev, ...nuevas })); },
      (err) => {
        console.error("No se pudieron cargar los apuntes:", err);
        if (vivo) setErrorCarga(true);
      }
    );
    return () => { vivo = false; };
    // `urls` fuera a propósito: lo que cambia `urls` es esta misma petición.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, claveRutas, intento]);

  const elegirArchivos = async (e) => {
    const archivos = Array.from(e.target.files || []);
    // Vaciado para que elegir otra vez la misma imagen vuelva a avisar.
    e.target.value = "";
    if (archivos.length === 0) return;
    setProgreso({ hecho: 1, total: archivos.length });
    try {
      await onSubir(mazo, archivos, (hecho, total) => setProgreso({ hecho, total }));
    } finally {
      setProgreso(null);
    }
  };

  const borrar = async (apunte) => {
    const ok = await conBandera(setBorrando, () => onBorrar(apunte));
    if (ok) setConfirmar(null);
  };

  const cerrar = () => {
    setAbierto(false);
    setConfirmar(null);
  };

  const medir = (ruta, ancho, alto) => {
    if (guardarMedidaApunte(ruta, ancho, alto)) setMedidasVersion((n) => n + 1);
  };

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} style={styles.btnSecondary}>
        <FileText size={14} style={{ marginRight: 4 }} /> Apuntes{apuntes.length > 0 ? ` (${apuntes.length})` : ""}
      </button>
    );
  }

  const urlAmpliada = ampliado && urlDe(ampliado.apunte.ruta);
  return (
    <Card style={{ marginBottom: 14, borderLeft: "3px solid #8A5A9E", width: "100%" }}>
      <FieldLabel>Apuntes de este mazo</FieldLabel>
      <p style={{ fontSize: 12.5, color: TINTA_SUAVE, margin: "0 0 12px" }}>
        {apuntes.length === 0
          ? "Todavía no hay ninguna imagen. Añade la captura de la tabla de la que salen estas tarjetas y la tendrás aquí al repasar."
          : "La tabla de la que salen estas tarjetas. Tócala para verla en grande."}
      </p>
      {errorCarga && (
        <p style={{ fontSize: 13, color: ACENTO, margin: "0 0 12px" }}>
          No se han podido cargar las imágenes. Comprueba la conexión.{" "}
          <button type="button" onClick={() => setIntento((n) => n + 1)} style={{ ...styles.linkBtn, padding: 0 }}>Reintentar</button>
        </p>
      )}
      {apuntes.map((a) => (
        <figure key={a.id} style={{ margin: "0 0 16px" }}>
          <MiniaturaApunte
            url={urlDe(a.ruta)}
            medidas={medidaApunte(a.ruta)}
            alt={`Apunte del mazo ${mazo}`}
            error={errorCarga}
            onMedir={(ancho, alto) => medir(a.ruta, ancho, alto)}
            onAbrir={(img) => setAmpliado({ apunte: a, origen: img, medidas: [img.naturalWidth, img.naturalHeight] })}
          />
          <figcaption style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, marginTop: 6, fontSize: 13 }}>
            {confirmar === a.id ? (
              <>
                <span style={{ color: TINTA_SUAVE }}>¿Borrar esta imagen?</span>
                <button type="button" disabled={borrando} onClick={() => borrar(a)} style={{ ...styles.linkBtn, padding: 0 }}>
                  {borrando ? "Borrando…" : "Sí, borrar"}
                </button>
                <button type="button" onClick={() => setConfirmar(null)} style={{ ...styles.linkBtn, padding: 0, color: TINTA_SUAVE }}>No</button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirmar(a.id)} style={{ ...styles.linkBtn, padding: 0, color: TINTA_SUAVE, display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Trash2 size={13} /> Borrar imagen
              </button>
            )}
          </figcaption>
        </figure>
      ))}
      <input ref={selectorRef} type="file" accept="image/*" multiple onChange={elegirArchivos} style={{ display: "none" }} />
      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
        <button
          type="button"
          onClick={() => selectorRef.current && selectorRef.current.click()}
          disabled={!!progreso}
          style={{ ...styles.btnPrimary, flex: 1, opacity: progreso ? 0.6 : 1 }}
        >
          {progreso
            ? `Subiendo ${progreso.hecho} de ${progreso.total}…`
            : <><Plus size={15} style={{ marginRight: 4 }} /> Añadir imagen</>}
        </button>
        <button type="button" onClick={cerrar} style={styles.btnSecondary}>Cerrar</button>
      </div>
      {urlAmpliada && (
        <VisorApunte
          url={urlAmpliada}
          titulo={`Apunte del mazo ${mazo}`}
          origen={ampliado.origen}
          medidas={ampliado.medidas}
          onCerrar={() => setAmpliado(null)}
        />
      )}
    </Card>
  );
}

// La miniatura del panel. Su hueco se reserva con las medidas guardadas (o
// apaisado mientras no se conocen), y la imagen aparece con un fundido cuando
// ha llegado entera: nada se mueve de sitio al cargar.
function MiniaturaApunte({ url, medidas, alt, error, onMedir, onAbrir }) {
  const imgRef = useRef(null);
  const [cargada, setCargada] = useState(false);
  // Una imagen que el navegador ya tenía puede llegar antes de que se
  // enganche el aviso de carga.
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setCargada(true);
      onMedir(img.naturalWidth, img.naturalHeight);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);
  const proporcion = medidas ? medidas[0] / medidas[1] : 16 / 9;
  return (
    <button
      type="button"
      onClick={() => { if (cargada && imgRef.current) onAbrir(imgRef.current); }}
      aria-label="Ver la imagen en grande"
      style={{ display: "block", position: "relative", width: "100%", aspectRatio: String(proporcion), padding: 0, border: `1px solid ${RAYA}`, borderRadius: 10, overflow: "hidden", background: cargada ? "#ffffff" : "var(--bloque)", cursor: cargada ? "zoom-in" : "default", fontFamily: "inherit" }}
    >
      {url && (
        <img
          ref={imgRef}
          src={url}
          alt={alt}
          draggable={false}
          onLoad={(e) => {
            setCargada(true);
            onMedir(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight);
          }}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", opacity: cargada ? 1 : 0, transition: "opacity 0.2s ease" }}
        />
      )}
      {!cargada && (
        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: TINTA_SUAVE }}>
          {error ? "Sin cargar" : "Cargando…"}
        </span>
      )}
    </button>
  );
}

const MS_ABRIR_VISOR = 280;
const MS_CERRAR_VISOR = 220;
const MS_ASENTAR_VISOR = 240;
const CURVA_VISOR = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const MARGEN_VISOR = 12;

function prefiereSinMovimiento() {
  try {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  } catch {
    return false;
  }
}

// La imagen a pantalla completa, como en Fotos: se abre creciendo desde la
// miniatura, se amplía PELLIZCANDO (con dos dedos o con el trackpad), se
// mueve con un dedo cuando está ampliada y se cierra arrastrándola hacia
// arriba o hacia abajo. Tocarla no hace nada a propósito: el "toca para
// ampliar" de antes se cruzaba con el pellizco y lo hacía ir a tirones.
//
// Tres decisiones que no conviene deshacer:
//  1. Todo el gesto lo lleva la página (`touch-action: none` en toda la capa,
//     y `gesturestart` cancelado para Safari). Si se deja al navegador, el
//     pellizco amplía la PÁGINA entera, no la imagen, y la capa fija se
//     descoloca dejando ver lo de detrás (es lo que salía en el vídeo).
//  2. La imagen se mueve tocando `el.style` y como mucho una vez por
//     fotograma, sin estado de React: un render por cada `pointermove` no va
//     fluido (lo mismo que con las pestañas).
//  3. Va en un portal a `document.body`: un `transform` en un antepasado (el
//     `<main>` mientras pasa de pestaña) volvería relativo el `position:
//     fixed` y la capa no cubriría la pantalla.
function VisorApunte({ url, titulo, origen, medidas, onCerrar }) {
  const raizRef = useRef(null);
  const cabeceraRef = useRef(null);
  const escenarioRef = useRef(null);
  const imgRef = useRef(null);
  const cerrarRef = useRef(onCerrar);
  cerrarRef.current = onCerrar;
  const g = useRef(null);
  if (!g.current) {
    g.current = {
      natural: medidas && medidas[0] > 0 && medidas[1] > 0 ? medidas : null,
      base: null,
      escenario: null,
      vista: { escala: 1, x: 0, y: 0 },
      fondo: 1,
      punteros: new Map(),
      modo: null,
      inicio: null,
      historia: [],
      gesto: null,
      rueda: null,
      cerrando: false,
      marco: 0,
      pendiente: false,
      reposo: 0,
      temporizadores: [],
    };
  }

  const pintar = (ms = 0) => {
    const s = g.current;
    const img = imgRef.current;
    const raiz = raizRef.current;
    if (!img || !raiz) return;
    const v = s.vista;
    img.style.transition = ms > 0 ? `transform ${ms}ms ${CURVA_VISOR}` : "none";
    img.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.escala})`;
    // `will-change` solo mientras se mueve: con él puesto el navegador guarda
    // la imagen al tamaño de antes de ampliar y, quieta a ×4, la letra sale
    // borrosa. Al pararse se quita y se vuelve a dibujar nítida.
    img.style.willChange = "transform";
    clearTimeout(s.reposo);
    s.reposo = setTimeout(() => {
      if (imgRef.current && !s.punteros.size && !s.gesto && !s.rueda) imgRef.current.style.willChange = "auto";
    }, ms + 150);
    raiz.style.transition = ms > 0 ? `background-color ${ms}ms linear` : "none";
    raiz.style.backgroundColor = `rgba(12, 12, 13, ${(0.94 * s.fondo).toFixed(3)})`;
    if (cabeceraRef.current) {
      cabeceraRef.current.style.transition = ms > 0 ? `opacity ${ms}ms linear` : "none";
      cabeceraRef.current.style.opacity = String(s.fondo);
    }
  };

  // Calcula dónde va la imagen entera y la deja ahí (sin la vista aplicada).
  const colocar = () => {
    const s = g.current;
    const esc = escenarioRef.current;
    const img = imgRef.current;
    if (!esc || !img || !s.natural) return false;
    const escenario = { ancho: esc.clientWidth, alto: esc.clientHeight };
    const base = encajarImagen(escenario.ancho, escenario.alto, s.natural[0], s.natural[1], MARGEN_VISOR);
    if (!base) return false;
    s.escenario = escenario;
    s.base = base;
    img.style.left = `${base.x}px`;
    img.style.top = `${base.y}px`;
    img.style.width = `${base.ancho}px`;
    img.style.height = `${base.alto}px`;
    img.style.visibility = "visible";
    return true;
  };

  // La vista que deja la imagen justo encima de la miniatura (que la pinta
  // con `object-fit: contain`), para abrir y cerrar desde ella.
  const vistaDeLaMiniatura = () => {
    const s = g.current;
    if (!origen || !origen.isConnected || !s.base || !s.natural || !escenarioRef.current) return null;
    const r = origen.getBoundingClientRect();
    const dentro = encajarImagen(r.width, r.height, s.natural[0], s.natural[1]);
    if (!dentro) return null;
    const e = escenarioRef.current.getBoundingClientRect();
    return { escala: dentro.ancho / s.base.ancho, x: r.left + dentro.x - e.left - s.base.x, y: r.top + dentro.y - e.top - s.base.y };
  };

  const abrir = () => {
    const s = g.current;
    if (!colocar()) return;
    const desde = !prefiereSinMovimiento() && vistaDeLaMiniatura();
    if (desde) {
      s.vista = desde;
      s.fondo = 0;
      pintar(0);
      // Fija el punto de partida antes de animar hacia el final.
      imgRef.current.getBoundingClientRect();
    }
    s.vista = { escala: 1, x: 0, y: 0 };
    s.fondo = 1;
    pintar(desde ? MS_ABRIR_VISOR : 0);
  };

  // hacia: 0 = volver a la miniatura (botón, Escape); 1 / -1 = salir por
  // abajo / por arriba, siguiendo el arrastre.
  const cerrar = (hacia = 0) => {
    const s = g.current;
    if (s.cerrando) return;
    s.cerrando = true;
    cancelAnimationFrame(s.marco);
    if (prefiereSinMovimiento() || !s.base) {
      cerrarRef.current();
      return;
    }
    let destino = null;
    if (hacia) destino = { ...s.vista, y: s.vista.y + hacia * (s.escenario.alto * 0.75) };
    else destino = vistaDeLaMiniatura();
    if (destino) {
      s.vista = destino;
    } else if (raizRef.current) {
      raizRef.current.style.transition = `opacity ${MS_CERRAR_VISOR}ms linear`;
      raizRef.current.style.opacity = "0";
    }
    s.fondo = 0;
    pintar(MS_CERRAR_VISOR);
    s.temporizadores.push(setTimeout(() => cerrarRef.current(), MS_CERRAR_VISOR));
  };

  // Al soltar: lo que no está ampliado vuelve a su sitio y lo ampliado no
  // deja huecos.
  const asentar = () => {
    const s = g.current;
    if (!s.base) return;
    const v = s.vista.escala < 1.02 ? { escala: 1, x: 0, y: 0 } : encuadrarVista(s.vista, s.base, s.escenario);
    const cambia = v.escala !== s.vista.escala || Math.abs(v.x - s.vista.x) > 0.5 || Math.abs(v.y - s.vista.y) > 0.5 || s.fondo !== 1;
    s.vista = v;
    s.fondo = 1;
    if (cambia) pintar(MS_ASENTAR_VISOR);
  };

  useLayoutEffect(() => {
    if (g.current.natural) abrir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const alCargar = (e) => {
    const s = g.current;
    if (s.natural) return;
    s.natural = [e.currentTarget.naturalWidth, e.currentTarget.naturalHeight];
    abrir();
  };

  useEffect(() => {
    const s = g.current;
    const esc = escenarioRef.current;
    const raiz = raizRef.current;
    if (!esc || !raiz) return undefined;

    const relativo = (e) => {
      const r = esc.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const dosDedos = () => {
      const [a, b] = [...s.punteros.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    };
    const empezarUno = (p) => {
      s.inicio = { x: p.x, y: p.y, vista: { ...s.vista } };
      s.historia = [{ y: p.y, t: performance.now() }];
      s.modo = s.vista.escala > 1.01 ? "mover" : "decidir";
    };
    const empezarPellizco = () => {
      const { d, m } = dosDedos();
      s.inicio = { d: Math.max(d, 1), m, vista: { ...s.vista } };
      s.modo = "pellizco";
    };

    const aplicar = () => {
      s.pendiente = false;
      if (s.cerrando || !s.base) return;
      if (s.modo === "pellizco" && s.punteros.size >= 2) {
        const { d, m } = dosDedos();
        const escala = Math.min(ESCALA_MAX_VISOR, Math.max(ESCALA_MIN_GESTO_VISOR, (s.inicio.vista.escala * d) / s.inicio.d));
        let v = vistaDePellizco(s.inicio.vista, s.inicio.m, escala, m, s.base);
        if (escala >= 1) v = encuadrarVista(v, s.base, s.escenario, 1 / 3);
        s.vista = v;
        s.fondo = 1;
        pintar(0);
      } else if (s.modo === "mover" && s.punteros.size === 1) {
        const p = [...s.punteros.values()][0];
        s.vista = encuadrarVista(
          { escala: s.vista.escala, x: s.inicio.vista.x + p.x - s.inicio.x, y: s.inicio.vista.y + p.y - s.inicio.y },
          s.base, s.escenario, 1 / 3
        );
        pintar(0);
      } else if (s.modo === "cerrar" && s.punteros.size === 1) {
        const p = [...s.punteros.values()][0];
        const dy = p.y - s.inicio.y;
        s.vista = vistaDeArrastre(dy, s.escenario.alto, s.base);
        s.fondo = opacidadFondoVisor(dy, s.escenario.alto);
        pintar(0);
      }
    };
    const programar = () => {
      if (s.pendiente) return;
      s.pendiente = true;
      s.marco = requestAnimationFrame(aplicar);
    };

    const alBajar = (e) => {
      if (s.cerrando || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (e.target && e.target.closest && e.target.closest("button")) return;
      if (e.pointerType === "mouse") e.preventDefault();
      try { raiz.setPointerCapture(e.pointerId); } catch { /* sin captura también funciona */ }
      s.punteros.set(e.pointerId, relativo(e));
      if (s.punteros.size === 1) empezarUno(s.punteros.get(e.pointerId));
      else if (s.punteros.size === 2) empezarPellizco();
    };
    const alMover = (e) => {
      if (!s.punteros.has(e.pointerId) || s.cerrando) return;
      const p = relativo(e);
      s.punteros.set(e.pointerId, p);
      if (s.modo === "decidir") {
        const dx = p.x - s.inicio.x;
        const dy = p.y - s.inicio.y;
        if (Math.hypot(dx, dy) < 8) return;
        // Solo el arrastre vertical cierra; el horizontal no hace nada.
        s.modo = Math.abs(dy) > Math.abs(dx) ? "cerrar" : "nada";
      }
      if (s.modo === "cerrar") {
        const t = performance.now();
        s.historia.push({ y: p.y, t });
        while (s.historia.length > 2 && t - s.historia[0].t > 100) s.historia.shift();
      }
      programar();
    };
    const alSubir = (e) => {
      if (!s.punteros.has(e.pointerId)) return;
      const ultimo = relativo(e);
      s.punteros.delete(e.pointerId);
      if (s.cerrando) return;
      if (s.punteros.size === 1) {
        // Se ha levantado un dedo del pellizco: el que queda sigue moviendo.
        empezarUno([...s.punteros.values()][0]);
        if (s.modo === "decidir") s.modo = s.vista.escala > 1.01 ? "mover" : "nada";
        return;
      }
      if (s.punteros.size > 0) return;
      cancelAnimationFrame(s.marco);
      s.pendiente = false;
      const modo = s.modo;
      s.modo = null;
      if (modo === "cerrar") {
        const dy = ultimo.y - s.inicio.y;
        const h = s.historia;
        let velocidad = 0;
        if (h.length >= 2 && h[h.length - 1].t > h[0].t) velocidad = (h[h.length - 1].y - h[0].y) / (h[h.length - 1].t - h[0].t);
        // Si el dedo se ha parado antes de levantarse, ya no hay golpe.
        if (h.length && performance.now() - h[h.length - 1].t > 80) velocidad = 0;
        if (e.type !== "pointercancel" && cierraVisor({ dy, velocidad, alto: s.escenario.alto })) {
          cerrar(Math.sign(dy));
          return;
        }
      }
      asentar();
    };

    const alRueda = (e) => {
      e.preventDefault();
      if (s.cerrando || !s.base || s.punteros.size) return;
      const unidad = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? s.escenario.alto : 1;
      const dx = e.deltaX * unidad;
      const dy = e.deltaY * unidad;
      if (e.ctrlKey) {
        // Pellizco en el trackpad (Chrome y compañía lo mandan así).
        const escala = Math.min(ESCALA_MAX_VISOR, Math.max(1, s.vista.escala * Math.exp(-dy * 0.01)));
        s.vista = encuadrarVista(zoomAlrededor(s.vista, escala, relativo(e), s.base), s.base, s.escenario);
        pintar(0);
        return;
      }
      if (s.vista.escala > 1.01) {
        s.vista = encuadrarVista({ ...s.vista, x: s.vista.x - dx, y: s.vista.y - dy }, s.base, s.escenario);
        pintar(0);
        return;
      }
      // Sin ampliar, dos dedos en vertical arrastran para cerrar, igual que
      // el dedo. "Soltar" no es un evento con el trackpad, así que se cierra en
      // cuanto se pasa el umbral y, si no se llega, vuelve cuando se calla.
      if (Math.abs(dx) > Math.abs(dy) && !s.rueda) return;
      if (!s.rueda) s.rueda = { acumulado: 0, ignorar: false, temporizador: 0 };
      const r = s.rueda;
      clearTimeout(r.temporizador);
      r.temporizador = setTimeout(() => {
        s.rueda = null;
        if (!r.ignorar && !s.cerrando) asentar();
      }, 160);
      if (r.ignorar) return;
      r.acumulado -= dy; // la imagen va con los dedos
      s.vista = vistaDeArrastre(r.acumulado, s.escenario.alto, s.base);
      s.fondo = opacidadFondoVisor(r.acumulado, s.escenario.alto);
      pintar(0);
      if (cierraVisor({ dy: r.acumulado, alto: s.escenario.alto })) {
        r.ignorar = true;
        cerrar(Math.sign(r.acumulado));
      }
    };

    // Safari: pellizco con el trackpad. Con dos dedos en la pantalla también
    // llegan estos eventos, pero ese pellizco ya lo llevan los punteros.
    const centroDe = (e) => (Number.isFinite(e.clientX) && Number.isFinite(e.clientY)
      ? relativo(e)
      : { x: (s.escenario ? s.escenario.ancho : 0) / 2, y: (s.escenario ? s.escenario.alto : 0) / 2 });
    const alGestoInicio = (e) => {
      e.preventDefault();
      if (s.punteros.size >= 2 || !s.base || s.cerrando) return;
      s.gesto = { vista: { ...s.vista }, p: centroDe(e) };
    };
    const alGesto = (e) => {
      e.preventDefault();
      if (!s.gesto || s.punteros.size >= 2 || s.cerrando) return;
      const escala = Math.min(ESCALA_MAX_VISOR, Math.max(ESCALA_MIN_GESTO_VISOR, s.gesto.vista.escala * (e.scale || 1)));
      let v = zoomAlrededor(s.gesto.vista, escala, s.gesto.p, s.base);
      if (escala >= 1) v = encuadrarVista(v, s.base, s.escenario, 1 / 3);
      s.vista = v;
      pintar(0);
    };
    const alGestoFin = (e) => {
      e.preventDefault();
      if (!s.gesto) return;
      s.gesto = null;
      if (!s.punteros.size && !s.cerrando) asentar();
    };

    // Ni desplazar ni ampliar la página de detrás.
    const sinTocarLaPagina = (e) => { if (e.cancelable) e.preventDefault(); };
    const alPulsar = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cerrar(0);
      }
    };
    const alRedimensionar = () => {
      if (s.cerrando) return;
      if (colocar()) {
        s.vista = { escala: 1, x: 0, y: 0 };
        s.fondo = 1;
        pintar(0);
      }
    };

    raiz.addEventListener("pointerdown", alBajar);
    raiz.addEventListener("pointermove", alMover);
    raiz.addEventListener("pointerup", alSubir);
    raiz.addEventListener("pointercancel", alSubir);
    raiz.addEventListener("wheel", alRueda, { passive: false });
    raiz.addEventListener("touchmove", sinTocarLaPagina, { passive: false });
    raiz.addEventListener("gesturestart", alGestoInicio);
    raiz.addEventListener("gesturechange", alGesto);
    raiz.addEventListener("gestureend", alGestoFin);
    window.addEventListener("keydown", alPulsar);
    window.addEventListener("resize", alRedimensionar);
    return () => {
      raiz.removeEventListener("pointerdown", alBajar);
      raiz.removeEventListener("pointermove", alMover);
      raiz.removeEventListener("pointerup", alSubir);
      raiz.removeEventListener("pointercancel", alSubir);
      raiz.removeEventListener("wheel", alRueda);
      raiz.removeEventListener("touchmove", sinTocarLaPagina);
      raiz.removeEventListener("gesturestart", alGestoInicio);
      raiz.removeEventListener("gesturechange", alGesto);
      raiz.removeEventListener("gestureend", alGestoFin);
      window.removeEventListener("keydown", alPulsar);
      window.removeEventListener("resize", alRedimensionar);
      cancelAnimationFrame(s.marco);
      if (s.rueda) clearTimeout(s.rueda.temporizador);
      s.temporizadores.forEach(clearTimeout);
      clearTimeout(s.reposo);
    };
    // Se engancha una vez: lo que cambia vive en `g`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      ref={raizRef}
      data-sin-deslizar
      role="dialog"
      aria-label={titulo}
      style={{ position: "fixed", inset: 0, zIndex: 55, backgroundColor: "rgba(12, 12, 13, 0.94)", display: "flex", flexDirection: "column", overflow: "hidden", touchAction: "none", overscrollBehavior: "none", userSelect: "none", WebkitUserSelect: "none" }}
    >
      {/* La cabecera deja pasar los dedos: el gesto se puede empezar en cualquier sitio menos en el botón. */}
      <div ref={cabeceraRef} style={{ ...styles.pantallaCompletaCierre, position: "relative", zIndex: 2, paddingBottom: 10, pointerEvents: "none" }}>
        <button type="button" onClick={() => cerrar(0)} style={{ ...styles.botonCerrarPantalla, pointerEvents: "auto" }}>
          <X size={17} /> Cerrar
        </button>
      </div>
      <div ref={escenarioRef} style={{ position: "relative", flex: 1, minHeight: 0, touchAction: "none" }}>
        <img
          ref={imgRef}
          src={url}
          alt={titulo}
          draggable={false}
          onLoad={alCargar}
          style={{ position: "absolute", left: 0, top: 0, maxWidth: "none", visibility: "hidden", transformOrigin: "0 0", background: "#ffffff", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", pointerEvents: "none" }}
        />
      </div>
    </div>,
    document.body
  );
}

function FlashcardEditableCard({ f, onUpdate, onDelete, onCopiar, mazos, etiquetasExistentes }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [moviendo, setMoviendo] = useState(false);
  const [frontal, setFrontal] = useState(f.frontal);
  const [posterior, setPosterior] = useState(f.posterior);
  const [etiquetas, setEtiquetas] = useState(f.etiquetas || []);
  const [saving, setSaving] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [confirmarBorrar, setConfirmarBorrar] = useState(false);
  const otrosMazos = (mazos || []).filter((m) => m !== (f.mazo || "General"));
  const [mazoDestino, setMazoDestino] = useState(otrosMazos[0] || "");

  const guardar = async () => {
    if (!frontal.trim() || !posterior.trim()) return;
    const ok = await conBandera(setSaving, () =>
      onUpdate(f.id, { frontal: frontal.trim(), posterior: posterior.trim(), etiquetas })
    );
    if (ok) setEditing(false);
  };

  const mover = async () => {
    if (!mazoDestino) return;
    const ok = await conBandera(setSaving, () => onCopiar(f.id, mazoDestino));
    if (ok) setMoviendo(false);
  };

  const borrar = async () => {
    await conBandera(setBorrando, () => onDelete(f.id));
  };

  if (moviendo) {
    return (
      <Card style={{ marginBottom: 10, borderLeft: "3px solid #8A5A9E" }}>
        <FieldLabel>Copiar esta tarjeta a:</FieldLabel>
        <select value={mazoDestino} onChange={(e) => setMazoDestino(e.target.value)} style={{ ...styles.input, marginTop: 6, marginBottom: 8 }}>
          {otrosMazos.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <p style={{ fontSize: 12, color: TINTA_TENUE, margin: "0 0 10px", lineHeight: 1.45 }}>
          Se queda también donde está. Las dos comparten el repaso: lo que contestes en una cuenta en la otra.
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={mover} disabled={saving || !mazoDestino} style={{ ...styles.btnPrimary, flex: 1, opacity: saving ? 0.7 : 1 }}>
            {saving ? "Copiando..." : `Copiar a "${mazoDestino}"`}
          </button>
          <button type="button" onClick={() => setMoviendo(false)} style={styles.btnSecondary}>Cancelar</button>
        </div>
      </Card>
    );
  }

  if (editing) {
    return (
      <Card style={{ marginBottom: 10, borderLeft: "3px solid #C89B3C" }}>
        <FieldLabel>Frontal</FieldLabel>
        <textarea value={frontal} onChange={(e) => setFrontal(e.target.value)} style={{ ...styles.input, minHeight: 60 }} />
        <FieldLabel style={{ marginTop: 12 }}>Posterior</FieldLabel>
        <textarea value={posterior} onChange={(e) => setPosterior(e.target.value)} style={{ ...styles.input, minHeight: 60 }} />
        <FieldLabel style={{ marginTop: 12 }}>Etiquetas del tema</FieldLabel>
        <SelectorEtiquetas existentes={etiquetasExistentes} valor={etiquetas} onChange={setEtiquetas} />
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button type="button" onClick={guardar} disabled={saving} style={{ ...styles.btnPrimary, flex: 1 }}>{saving ? "Guardando..." : "Guardar cambios"}</button>
          <button type="button" onClick={() => { setFrontal(f.frontal); setPosterior(f.posterior); setEtiquetas(f.etiquetas || []); setEditing(false); }} style={styles.btnSecondary}>Cancelar</button>
        </div>
      </Card>
    );
  }

  return (
    <Card style={{ marginBottom: 10 }}>
      <button type="button" onClick={() => setOpen((o) => !o)} style={{ ...styles.expandBtn, width: "100%" }}>
        <div style={{ textAlign: "left", flex: 1 }}>
          <div style={{ fontSize: 11, color: "#8A5A9E", marginBottom: 4 }}>{f.mazo}</div>
          <div style={{ fontSize: 14, color: "var(--tinta)", lineHeight: 1.4 }}>{f.frontal}</div>
          {(f.etiquetas || []).length > 0 && (
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6 }}>
              {f.etiquetas.map((e) => <span key={e} style={styles.etiquetaTarjeta}>{e}</span>)}
            </div>
          )}
        </div>
        {open ? <ChevronDown size={16} color="#A2A2AB" /> : <ChevronRight size={16} color="#A2A2AB" />}
      </button>
      {open && (
        <div style={{ marginTop: 12 }}>
          <p style={{ fontSize: 14, color: CORRECTO, lineHeight: 1.5, fontWeight: 600, margin: 0 }}>{f.posterior}</p>
          <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" onClick={() => setEditing(true)} style={styles.btnSecondary}>
              <Pencil size={13} style={{ marginRight: 4 }} /> Editar
            </button>
            {otrosMazos.length > 0 && (
              <button type="button" onClick={() => setMoviendo(true)} style={styles.btnSecondary}>
                <Copy size={13} style={{ marginRight: 4 }} /> Copiar
              </button>
            )}
            {confirmarBorrar ? (
              <>
                <button type="button" onClick={borrar} disabled={borrando} style={{ ...styles.btnSecondary, color: ACENTO, borderColor: ACENTO }}>
                  {borrando ? "Borrando..." : "¿Seguro? Borrar"}
                </button>
                <button type="button" onClick={() => setConfirmarBorrar(false)} style={styles.btnSecondary}>Cancelar</button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirmarBorrar(true)} style={styles.btnSecondary}>
                <Trash2 size={13} style={{ marginRight: 4 }} /> Borrar
              </button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

function EstadisticaItem({ icono: Icono, color, valor, etiqueta, detalle, borde }) {
  return (
    <div style={{ flex: 1, textAlign: "center", padding: "0 10px", borderLeft: borde ? "1px solid var(--linea)" : "none" }}>
      <Icono size={18} color="currentColor" strokeWidth={1.7} style={{ color: color, marginBottom: 6 }} />
      <div style={styles.perfilStatNum}>{valor}</div>
      <div style={styles.perfilStatLabel}>{etiqueta}</div>
      {detalle && <div style={{ fontSize: 10.5, color: "var(--niebla)", marginTop: 3 }}>{detalle}</div>}
    </div>
  );
}

function PreguntasPlegables({ titulo, subtitulo, items, etiquetaItem, abiertaId, setAbiertaId, favoritos, onToggleFavorito }) {
  return (
    <div>
      <SectionTitle title={titulo} subtitle={subtitulo} />
      {items.map((f) => (
        <Card key={f.pregunta_id} style={{ marginBottom: 10, background: "var(--bloque)", boxShadow: "none" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
            <button type="button" onClick={() => setAbiertaId(abiertaId === f.pregunta_id ? null : f.pregunta_id)} style={{ ...styles.expandBtn, flex: 1 }}>
              <div style={{ textAlign: "left", flex: 1 }}>
                <div style={{ fontSize: 11, color: "var(--niebla)", marginBottom: 4 }}>
                  {etiquetaOrigen(f.pregunta)}{etiquetaItem ? ` · ${etiquetaItem(f)}` : ""}
                </div>
                <div style={{ fontSize: 14, color: "var(--tinta)", lineHeight: 1.4 }}>{f.pregunta.pregunta}</div>
              </div>
              {abiertaId === f.pregunta_id ? <ChevronDown size={16} color="#A2A2AB" /> : <ChevronRight size={16} color="#A2A2AB" />}
            </button>
            <FavoritoBtn pregunta={f.pregunta} favoritos={favoritos} onToggle={onToggleFavorito} />
          </div>
          {abiertaId === f.pregunta_id && (
            <div style={{ marginTop: 12 }}>
              {f.pregunta.opciones.map((op, oi) => (
                <div key={oi} style={{ ...styles.opcion, cursor: "default", ...(oi === f.pregunta.correcta ? styles.opcionCorrectaLegacy : {}) }}>
                  {oi === f.pregunta.correcta && <Check size={13} color="currentColor" style={{ color: CORRECTO }} />}
                  {op}
                </div>
              ))}
              {f.pregunta.explicacion && <p style={{ fontSize: 13, color: "var(--humo)", marginTop: 10, lineHeight: 1.5, whiteSpace: "pre-line" }}>{f.pregunta.explicacion}</p>}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

function FalloRepetible({ f, index, favoritos, onToggleFavorito }) {
  // Como en el prototipo de Perfil: el examen, el enunciado a la vista y, si
  // la has fallado, cuántas veces. Al abrirla se contesta ANTES de ver la
  // respuesta, y "Repetir de nuevo" la deja como estaba.
  const [abierta, setAbierta] = useState(false);
  const [elegida, setElegida] = useState(null);
  const q = f.pregunta;
  const P = DUELO;
  return (
    <div style={{ border: `1px solid ${P.linea}`, borderRadius: 14, background: "var(--bloque)", overflow: "hidden", marginBottom: 10, fontFamily: P.t, color: P.tinta }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "14px 12px 14px 15px" }}>
        <button type="button" onClick={() => { setAbierta((v) => !v); setElegida(null); }} style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "flex-start", gap: 12, background: "none", border: "none", padding: 0, textAlign: "left", cursor: "pointer", fontFamily: "inherit", color: "inherit" }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontWeight: 500, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: P.niebla, marginBottom: 6 }}>{etiquetaOrigen(q)} · Pregunta {index}</span>
            <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, letterSpacing: "-0.005em", whiteSpace: "pre-line" }}>{q.pregunta}</span>
            {f.veces != null && <span style={{ display: "block", marginTop: 7, fontSize: 11.5, color: P.mal }}>Fallada {f.veces} {f.veces === 1 ? "vez" : "veces"}</span>}
          </span>
          <ChevronRight size={15} color="currentColor" style={{ color: P.humo, flex: "none", marginTop: 3, transform: abierta ? "rotate(90deg)" : "none", transition: "transform .2s" }} />
        </button>
        <FavoritoBtn pregunta={q} favoritos={favoritos} onToggle={onToggleFavorito} />
      </div>
      {abierta && (
        <div style={{ padding: "0 15px 14px" }}>
          {q.opciones.map((op, i) => {
            const esBien = elegida !== null && i === q.correcta;
            const esMal = elegida !== null && i === elegida && i !== q.correcta;
            const tono = esBien ? { border: `1px solid ${P.bien}`, background: P.bienSuave, color: P.bien }
              : esMal ? { border: `1px solid ${P.mal}`, background: P.malSuave, color: P.mal }
              : { border: `1px solid ${P.linea}`, background: P.bloque, color: P.tinta };
            return (
              <button key={i} type="button" onClick={() => { if (elegida === null) setElegida(i); }} style={{ display: "flex", gap: 10, alignItems: "flex-start", width: "100%", textAlign: "left", padding: "11px 12px", borderRadius: 11, fontSize: 13.5, lineHeight: 1.4, marginTop: i ? 7 : 0, cursor: elegida === null ? "pointer" : "default", fontFamily: "inherit", ...tono }}>
                <span style={{ flex: "none", fontFamily: P.d, fontWeight: 800, fontSize: 11.5, textTransform: "uppercase", paddingTop: 2, color: esBien || esMal ? "inherit" : P.humo }}>{"abcd"[i]}</span>
                <span>{op}</span>
              </button>
            );
          })}
          {elegida !== null && (
            <button type="button" onClick={() => setElegida(null)} style={{ display: "block", width: "100%", marginTop: 12, background: "none", border: "none", textAlign: "center", fontSize: 12.5, color: P.humo, textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer", fontFamily: "inherit" }}>
              Repetir de nuevo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function EnRachaBadge() {
  // Quien está en racha AHORA mismo: un punto negro que late y la palabra.
  return (
    <span title="Racha en marcha" style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--humo)" }}>
      <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "var(--negro)", flex: "none" }} />en racha
    </span>
  );
}

// Una fila del ranking, en el lenguaje del rediseño: posición y cifra en
// Cabinet, nombre en Switzer, y la tuya marcada en gris claro.
function FilaRanking({ pos, nombre, valor, tu, enVivo, primera }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 14, padding: tu ? "14px 12px" : "14px 4px",
      borderTop: primera || tu ? "none" : "1px solid var(--linea)", borderRadius: tu ? 10 : 0,
      background: tu ? "var(--bloque)" : "transparent", fontFamily: "'Switzer', 'Helvetica Neue', Arial, sans-serif",
    }}>
      <span style={{ width: 22, fontFamily: "'Cabinet Grotesk', 'Arial Black', sans-serif", fontWeight: 800, fontSize: 15, color: pos === 1 ? "var(--negro)" : "var(--niebla)", fontVariantNumeric: "tabular-nums" }}>{pos}</span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, color: "var(--tinta)" }}>
        {nombre}{tu && <span style={{ fontWeight: 500, color: "var(--humo)" }}> · tú</span>}
      </span>
      {enVivo && <EnRachaBadge />}
      <span style={{ fontFamily: "'Cabinet Grotesk', 'Arial Black', sans-serif", fontWeight: 800, fontSize: 22, letterSpacing: "-0.03em", color: "var(--negro)", fontVariantNumeric: "tabular-nums", minWidth: 36, textAlign: "right" }}>{valor}</span>
    </div>
  );
}

function Ranking({ rachas, user }) {
  const [modo, setModo] = useState("quiz");
  const campoRecord = modo === "quiz" ? "racha_record" : "racha_duelos_record";
  const campoVivo = modo === "quiz" ? "racha_actual" : "racha_duelo_actual";

  const filas = [...rachas]
    .filter((r) => (r[campoRecord] || 0) > 0)
    .sort((a, b) => (b[campoRecord] || 0) - (a[campoRecord] || 0));

  const lunesActual = lunesDeLaSemana(new Date());
  const ligaSemanal = [...rachas]
    .filter((r) => r.semana_actual === lunesActual && (r.correctas_semana || 0) > 0)
    .sort((a, b) => (b.correctas_semana || 0) - (a.correctas_semana || 0));

  const pestana = (id, texto) => (
    <button type="button" onClick={() => setModo(id)} aria-pressed={modo === id} style={{
      background: "none", border: "none", padding: "4px 2px 10px", cursor: "pointer", fontFamily: "inherit",
      fontWeight: 600, fontSize: 14, color: modo === id ? "var(--tinta)" : "var(--niebla)",
      boxShadow: modo === id ? "inset 0 -1.5px 0 var(--negro)" : "none",
    }}>{texto}</button>
  );
  const etiqueta = { display: "block", fontWeight: 500, fontSize: 10.5, letterSpacing: "0.17em", textTransform: "uppercase", color: "var(--niebla)" };

  return (
    <div style={{ fontFamily: "'Switzer', 'Helvetica Neue', Arial, sans-serif" }}>
      <SectionTitle title="Ranking" />
      <div style={{ display: "flex", gap: 20, marginBottom: 6 }}>
        {pestana("quiz", "Modo relámpago")}
        {pestana("duelo", "Duelo")}
      </div>
      <p style={{ fontSize: 12.5, color: "var(--humo)", margin: "0 0 10px" }}>
        {modo === "quiz" ? "Mejor racha de aciertos seguidos en modo relámpago." : "Mejor racha de duelos ganados seguidos."}
      </p>
      {filas.length === 0
        ? <p style={{ fontSize: 13, color: "var(--niebla)", padding: "6px 2px" }}>Todavía no hay récords en este modo.</p>
        : filas.map((r, i) => (
          <FilaRanking key={r.name} pos={i + 1} nombre={r.name} valor={r[campoRecord]} tu={r.name === user.name} enVivo={(r[campoVivo] || 0) > 0} primera={i === 0} />
        ))}

      <div style={{ marginTop: 36 }}>
        <span style={etiqueta}>Se reinicia cada lunes</span>
        <h2 style={{ fontFamily: "'Cabinet Grotesk', 'Arial Black', sans-serif", fontWeight: 800, fontSize: 26, lineHeight: 0.95, letterSpacing: "-0.02em", textTransform: "uppercase", color: "var(--negro)", margin: "8px 0 6px" }}>Liga semanal</h2>
        <p style={{ fontSize: 12.5, color: "var(--humo)", margin: "0 0 10px" }}>Aciertos desde el lunes.</p>
        {ligaSemanal.length === 0
          ? <p style={{ fontSize: 13, color: "var(--niebla)", padding: "6px 2px" }}>Todavía nadie ha respondido esta semana.</p>
          : ligaSemanal.map((r, i) => (
            <FilaRanking key={r.name} pos={i + 1} nombre={r.name} valor={r.correctas_semana} tu={r.name === user.name} primera={i === 0} />
          ))}
      </div>
    </div>
  );
}

// La pantalla de carga: la misma que pinta index.html antes de que llegue el
// JavaScript (clases .carga* definidas allí), para que no haya salto.
// El logo: AUTO gordo (Cabinet 800) y PIR fino (Switzer 400). El contraste
// de pesos es el logo; no hace falta nada más alrededor.
function Marca({ tamano = 14, color = "var(--negro)" }) {
  return (
    <span aria-label="AUTOPIR" role="img" style={{ display: "inline-flex", alignItems: "baseline", fontSize: tamano, lineHeight: 1, letterSpacing: "0.1em", color, whiteSpace: "nowrap" }}>
      <span aria-hidden="true" style={{ fontFamily: "'Cabinet Grotesk', 'Arial Black', sans-serif", fontWeight: 800 }}>AUTO</span>
      <span aria-hidden="true" style={{ fontFamily: "'Switzer', 'Helvetica Neue', Arial, sans-serif", fontWeight: 400 }}>PIR</span>
    </span>
  );
}

function PantallaCarga() {
  return (
    <div className="carga" role="status" aria-label="Cargando">
      <div className="carga-marca" aria-hidden="true">
        {"AUTOPIR".split("").map((c, i) => (<span key={i} className={i >= 4 ? "fina" : undefined} style={{ animationDelay: `${i * 70}ms` }}>{c}</span>))}
      </div>
      <div className="carga-via"><i /></div>
    </div>
  );
}

function SectionTitle({ title, subtitle, action }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 16 }}>
      <div>
        <h2 style={{ fontFamily: "'Cabinet Grotesk', 'Arial Black', sans-serif", fontWeight: 800, fontSize: 26, lineHeight: 0.95, letterSpacing: "-0.02em", textTransform: "uppercase", color: "var(--negro)", margin: 0 }}>{title}</h2>
        {subtitle && <p style={{ fontSize: 13, color: "var(--humo)", margin: "6px 0 0" }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function Card({ children, style, className }) {
  return <div className={className} style={{ ...styles.card, ...style }}>{children}</div>;
}

function FieldLabel({ children, style }) {
  return <div style={{ fontSize: 12, color: "var(--humo)", marginBottom: 6, ...style }}>{children}</div>;
}

// Catálogo de colores e iconos que puede llevar un mazo. Lo que se guarda en
// la base es la CLAVE ("acento", "Brain"), no el valor: así la tabla no sabe
// nada de la paleta ni de lucide, y retirar una opción de aquí no deja una
// fila ilegible — ese mazo vuelve a su aspecto por defecto (hay prueba).
//
// Los colores son oscuros a propósito: el fondo de las tarjetas es crema, y un
// tono claro sobre crema no se distingue; además el texto de relleno va en
// blanco, así que un color claro sería ilegible. Los iconos están elegidos por
// las asignaturas del PIR, no por bonitos: Percent está porque el mazo que ya
// existe es el de porcentajes y prevalencias.
//
// DOS REGLAS PARA AÑADIR UN COLOR, y las dos están medidas en
// tests/colores-mazo.test.mjs, no miradas:
//   1. el blanco sobre él tiene que dar 4,5:1 o más (WCAG AA), que es lo que
//      obliga a que sean oscuros;
//   2. tiene que distinguirse de TODOS los demás (ΔE >= 18 en CIELAB), o dos
//      mazos con colores distintos se verían iguales en la lista, que es
//      justo lo que el color viene a resolver.
// Y una que no se puede medir: NO SE QUITA NINGUNA CLAVE de las que ya hay.
// `estiloDeMazo` valida contra este catálogo, así que retirar una dejaría sin
// color —en silencio— a los mazos que ya la tuvieran elegida.
//
// Los ocho primeros son los originales y se quedan en su orden: el orden es lo
// que ve "Ordenar por color", así que moverlos recolocaría mazos que el
// usuario ya tenía colocados. Los ocho de la segunda tanda van detrás, por
// familias (rojos, tierra, verdes, azules, morado, gris).
const COLORES_MAZO = {
  tinta: "#17171B",
  acento: "#A6362B",
  aviso: "#9C5A1F",
  oro: "#93711F",
  correcto: "#2E7D46",
  turquesa: "#1F6E6B",
  azul: "#2A5A8C",
  morado: "#6B3A7A",
  granate: "#7B2D3B",
  ciruela: "#8C2F63",
  cacao: "#6B4A2F",
  oliva: "#56652B",
  bosque: "#1F5637",
  marino: "#1B2F6E",
  berenjena: "#3D2448",
  pizarra: "#48555F",
};
// Primero los objetos de todos los días —los que uno usaría en un cuaderno— y
// al final los de tema. El orden importa porque es lo que se ve al abrir el
// selector, y la queja fue justo esa: "¿por qué haces iconos como una IA?".
// Un cerebro, una diana y una pieza de puzle para una app de psicología es lo
// que elige una máquina; un marcador o una etiqueta es lo que elige alguien.
// **No se quita ninguno de los que ya había**: `estiloDeMazo` valida contra
// este catálogo, así que retirar una clave dejaría sin icono a los mazos que
// ya la tuvieran puesta.
const ICONOS_MAZO = {
  Layers, BookOpen, Bookmark, FileText, Tag, Star,
  Flag, Clock, Pencil, Heart, Users, MessageCircle,
  Percent, Brain, Stethoscope, Baby, Puzzle, Activity, Target,
};
const CLAVES_ICONO_MAZO = Object.keys(ICONOS_MAZO);
const CLAVES_COLOR_MAZO = Object.keys(COLORES_MAZO);

const SOMBRA_SUAVE = "0 1px 2px rgba(30,28,24,0.07), 0 1px 6px rgba(30,28,24,0.05)";
const styles = {
  app: { overflowX: "clip", fontFamily: "'Switzer', 'Helvetica Neue', Arial, sans-serif", background: "var(--fondo)", minHeight: "100vh", color: TINTA, WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none", fontSize: 17 },
  center: { display: "flex", alignItems: "center", justifyContent: "center" },
  // Los cuatro lados por separado y no el atajo `padding`: mezclar el atajo
  // con un `paddingTop` suelto dispara el aviso de React sobre shorthand y
  // longhand al redibujar. `env(safe-area-inset-top)` reserva la franja del
  // reloj en modo pantalla de inicio; en navegador vale 0 y manda el 18.
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", paddingTop: huecoArriba(14), paddingRight: 20, paddingBottom: 4, paddingLeft: 24 },
  // Cabecera y pestañas van juntas y se quedan arriba al desplazar, como
  // antes del rediseño. La cabecera ya reserva la franja del reloj de iOS,
  // así que al quedarse pegadas las pestañas no se meten debajo de la hora.
  cabeceraFija: { position: "sticky", top: 0, zIndex: 40, background: "var(--fondo)" },
  nav: { display: "flex", justifyContent: "center", gap: 6, background: "var(--fondo)", borderBottom: `1px solid ${RAYA}`, paddingTop: 6, paddingRight: 12, paddingBottom: 10, paddingLeft: 12 },
  // Pestañas sin recuadro: entre una y otra solo una raya vertical fina que
  // no llega a la línea de abajo (`.nav-app button + button::before` en
  // index.html). El bloque sigue ahí, invisible: se ve al pasar el ratón
  // (hover, también en index.html) y en la pestaña abierta, que lo lleva
  // sombreado en gris.
  navBtn: { flex: "1 1 0", maxWidth: 150, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "transparent", color: "var(--humo)", border: "none", borderRadius: 10, padding: "10px 4px", fontSize: 11.5, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", cursor: "pointer", whiteSpace: "nowrap", transition: "background-color .15s, color .15s" },
  navBtnActivo: { background: "var(--pestana-activa)", color: "var(--negro)" },
  navBtnEncima: { background: "var(--pestana-hover)", color: "var(--tinta)" },
  navDot: { position: "absolute", top: 10, right: 6, width: 8, height: 8, borderRadius: "50%", background: ACENTO, animation: "dueloPulso 1.2s ease-in-out infinite" },
  tabsOrigen: { display: "flex", gap: 8, marginBottom: 14 },
  tabOrigenBtn: { flex: 1, padding: "11px 14px", borderRadius: 10, border: `1px solid ${RAYA}`, background: "var(--superficie)", color: TINTA_SUAVE, fontSize: 14, fontWeight: 600, cursor: "pointer" },
  tabOrigenActivo: { background: "var(--negro)", borderColor: "var(--negro)", color: "var(--sobre-negro)" },
  tabOrigenActivoIA: { background: "#8A5A9E", borderColor: "#8A5A9E", color: "#fff" },
  // `boxSizing` aquí no es cosmética: con `width: 100%` más padding y borde, y
  // sin un `border-box` global en el proyecto, cada fila sobresalía 31 px de su
  // caja y ensanchaba la página. Venía de antes de la rejilla; lo cazó la
  // comprobación de `scrollWidth` al volver a las filas.
  listaFotoMazos: { background: "linear-gradient(var(--velo-foto), var(--velo-foto)), url(/img/fondo-mazos.jpg) center/cover #2E2C27", borderRadius: 14, padding: 10, display: "flex", flexDirection: "column", gap: 2 },
  filaCarpeta: { boxSizing: "border-box", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", backgroundColor: "var(--velo)", border: "none", borderRadius: 12, padding: "15px 12px 15px 16px", cursor: "pointer", marginBottom: 6, WebkitBackdropFilter: "blur(9px)", backdropFilter: "blur(9px)" },
  filaCarpetaBoton: { display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0, background: "none", border: "none", padding: 0, margin: 0, font: "inherit", color: "inherit", cursor: "pointer", textAlign: "left" },
  filaCarpetaIcono: { display: "flex", alignItems: "center", justifyContent: "center", width: 20, flexShrink: 0, color: "var(--humo)" },
  filaCarpetaTitulo: { fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em", color: "var(--tinta)" },
  filaCarpetaSubtitulo: { fontSize: 12, color: "var(--humo)", marginTop: 2 },
  filaCarpetaBadge: { fontSize: 11.5, fontWeight: 600, color: "#3A3A43", padding: "0 2px", whiteSpace: "nowrap" },
  filaCarpetaIconBtn: { display: "flex", alignItems: "center", justifyContent: "center", width: 30, height: 30, borderRadius: 8, border: "none", background: "none", color: "var(--niebla)", cursor: "pointer", flexShrink: 0 },
  // Un mazo es una FILA, no un cuadro en una rejilla. La rejilla de cinco se
  // probó y se retiró a petición del usuario: "no me gusta cómo se ve la
  // interfaz, parece demasiado IA... sobre todo por los símbolos y la forma
  // de diferenciar cada uno". Veintiséis cuadros blancos iguales, con el
  // mismo glifo morado repetido dentro de una pastilla de color, decoran sin
  // informar — que es justo lo que hace que algo parezca generado. En fila,
  // lo que distingue a un mazo es su NOMBRE, que se lee entero; el icono y el
  // color quedan como marca discreta para quien se los haya puesto a mano.
  // El cuadro que sigue al dedo al arrastrar, y el hueco que deja detrás.
  tarjetaMazoFantasma: { position: "fixed", zIndex: 70, pointerEvents: "none", maxWidth: 220, padding: "8px 12px", background: "var(--superficie)", border: `1.5px solid ${RAYA_FUERTE}`, borderRadius: 12, boxShadow: "0 10px 24px rgba(30,28,24,0.22)", fontSize: 13.5, fontWeight: 700, color: TINTA, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", transform: "translate(-50%, -50%)", opacity: 0.95 },
  tarjetaMazoArrastrada: { opacity: 0.35 },
  // La carpeta (o la zona de sacar) sobre la que estás soltando.
  destinoActivo: { backgroundColor: "rgba(12,12,13,0.10)", boxShadow: "inset 0 0 0 1.5px var(--negro)" },
  zonaSacar: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "14px 10px", border: `2px dashed ${RAYA_FUERTE}`, borderRadius: 14, color: TINTA_SUAVE, fontSize: 13, fontWeight: 700, marginBottom: 10 },
  rachaDiasChip: { display: "flex", alignItems: "center", gap: 4, fontSize: 13, fontWeight: 700, color: TINTA_TENUE, background: "var(--bloque)", borderRadius: 20, padding: "5px 10px" },
  rachaDiasChipActiva: { color: ACENTO, background: ACENTO_SUAVE },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(30,28,24,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20 },
  dropdownCatcher: { position: "fixed", inset: 0, zIndex: 39 },
  logrosDropdown: { position: "absolute", top: "calc(100% + 10px)", right: 0, width: 320, maxWidth: "88vw", background: "var(--superficie)", border: "1px solid var(--linea)", borderRadius: 14, boxShadow: "0 16px 36px -26px rgba(0,0,0,.6)", padding: 16, zIndex: 40 },
  pantallaCompleta: { position: "fixed", inset: 0, background: "var(--fondo)", zIndex: 50, overflowY: "auto" },
  // `pantallaCompleta` va a `inset: 0`, o sea pegada al borde de la pantalla:
  // desde el icono de la pantalla de inicio el botón de cerrar caía DEBAJO del
  // reloj y la batería, y desde fuera eso es "he entrado en el Ranking y no
  // puedo salir". Mismo arreglo que en la barra de aviso.
  pantallaCompletaCierre: { display: "flex", justifyContent: "flex-end", paddingTop: huecoArriba(14), paddingRight: 18, paddingBottom: 0, paddingLeft: 18 },
  modalCard: { background: "var(--superficie)", borderRadius: 18, padding: 24, maxWidth: 340, width: "100%", boxShadow: "0 12px 40px rgba(30,28,24,0.20)" },
  escalaBtn: { flex: 1, padding: "10px 0", borderRadius: 10, border: `1.5px solid ${RAYA}`, background: "var(--superficie)", color: TINTA, fontWeight: 700, cursor: "pointer" },
  escalaBtnActivo: { borderColor: TINTA, background: TINTA, color: "var(--sobre-negro)" },
  colorSwatch: { width: 30, height: 30, borderRadius: "50%", border: "2px solid", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 },
  perfilStatNum: { fontSize: 24, fontFamily: "var(--font-display)", fontWeight: 600, color: TINTA },
  perfilStatLabel: { fontSize: 11, fontFamily: "'Switzer', 'Helvetica Neue', Arial, sans-serif", textTransform: "uppercase", letterSpacing: 0.5, color: TINTA_TENUE, marginTop: 3, lineHeight: 1.4 },
  linkBtn: { background: "none", border: "none", color: ACENTO, fontSize: 13, cursor: "pointer", padding: "10px 0", fontWeight: 600 },
  btnDificultad: { flex: "1 1 auto", minWidth: 110, padding: "16px 10px", borderRadius: 12, border: "1.5px solid", fontSize: 13.5, fontWeight: 700, cursor: "pointer", textAlign: "center" },
  insigniasGrid: { display: "flex", gap: 8, flexWrap: "wrap" },
  insigniaCard: { flex: "1 1 84px", minWidth: 78, textAlign: "center", background: "var(--superficie)", border: "1.5px solid", borderRadius: 14, padding: "12px 6px" },
  puntoVivo: { width: 8, height: 8, borderRadius: "50%", background: CORRECTO, animation: "dueloPulso 1.4s ease-in-out infinite" },
  h3Ranking: { fontFamily: "var(--font-display)", fontSize: 21, color: TINTA, margin: 0 },
  rankingColumnas: { display: "flex", gap: 24, flexWrap: "wrap", marginBottom: 4, alignItems: "stretch" },
  columnaRanking: { flex: 1, minWidth: 240, background: "var(--superficie)", border: `1.5px solid ${RAYA}`, borderRadius: 16, padding: "14px 14px 16px", boxShadow: SOMBRA_SUAVE },
  tablaRanking: { background: "var(--superficie)", border: "1px solid var(--linea)", borderRadius: 14, padding: "14px 14px 16px", boxShadow: "none" },
  enRachaBadge: { display: "flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 700, color: ORO, textTransform: "uppercase", letterSpacing: 0.3 },
  enRachaPunto: { position: "absolute", inset: 0, borderRadius: "50%", background: ORO },
  dueloAviso: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "calc(100% - 36px)", margin: "14px 18px 0", padding: "12px 16px", borderRadius: 14, border: "none", background: ACENTO, color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer", animation: "dueloPulso 1.6s ease-in-out infinite" },
  rachaAviso: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "calc(100% - 36px)", margin: "14px 18px 0", padding: "11px 16px", borderRadius: 12, border: "none", background: "var(--bloque)", color: "var(--tinta)", fontSize: 13, fontWeight: 500, cursor: "pointer" },
  main: { padding: "24px 22px 60px", maxWidth: 980, margin: "0 auto" },
  card: { background: "var(--superficie)", border: `1px solid ${RAYA}`, borderRadius: 14, padding: 22, boxShadow: "0 1px 2px rgba(0,0,0,0.04), 0 10px 26px -18px rgba(0,0,0,0.32)" },
  authCard: { textAlign: "left", borderRadius: 20, border: `1.5px solid ${RAYA}`, boxShadow: "0 18px 48px rgba(30,28,24,0.10)" },
  input: { width: "100%", padding: "13px 15px", borderRadius: 12, border: "1.5px solid var(--linea)", fontSize: 16, fontFamily: "inherit", color: TINTA, boxSizing: "border-box" },
  select: { width: "100%", padding: "13px 15px", borderRadius: 12, border: "1.5px solid var(--linea)", fontSize: 16, fontFamily: "inherit", color: TINTA, background: "var(--superficie)" },
  btnPrimary: { background: "var(--negro)", color: "var(--sobre-negro)", border: "none", borderRadius: 12, padding: "15px 22px", fontSize: 15, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" },
  botonCerrarPantalla: { background: "var(--superficie)", color: TINTA, border: `1.5px solid ${RAYA_FUERTE}`, borderRadius: 999, padding: "0 16px", height: 44, fontSize: 15, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7, fontFamily: "inherit" },
  btnSecondary: { background: "var(--superficie)", color: TINTA, border: `1.5px solid ${RAYA}`, borderRadius: 12, padding: "12px 18px", fontSize: 15, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center" },
  iconBtn: { background: "none", border: "none", cursor: "pointer", padding: 6, display: "inline-flex" },
  // Los iconos de la cabecera van juntos en una cápsula del gris de los
  // bloques, como un control segmentado; cada uno es un círculo que se
  // ilumina en blanco (la superficie) al pasar el ratón o al pulsar.
  capsulaIconos: { display: "flex", alignItems: "center", gap: 2, padding: 3, borderRadius: 999, background: "var(--bloque)", border: "1px solid var(--linea)" },
  botonIcono: { width: 32, height: 32, boxSizing: "border-box", padding: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", borderRadius: 999, cursor: "pointer", color: "var(--tinta)", transition: "background .18s ease, box-shadow .18s ease" },
  chip: { border: "1.5px solid", borderRadius: 22, padding: "9px 18px", fontSize: 16, cursor: "pointer" },
  chipEtiqueta: { border: `1.5px solid ${RAYA}`, borderRadius: 20, padding: "5px 12px", fontSize: 12.5, fontWeight: 600, background: "var(--superficie)", color: TINTA_SUAVE, cursor: "pointer" },
  chipEtiquetaActiva: { background: TINTA, borderColor: TINTA, color: "var(--sobre-negro)" },
  etiquetaTarjeta: { border: `1px solid ${RAYA}`, borderRadius: 20, padding: "2px 9px", fontSize: 11, fontWeight: 600, color: TINTA_SUAVE, background: "var(--bloque)" },
  option: { display: "block", width: "100%", textAlign: "left", padding: "16px 18px", borderRadius: 14, border: `1.5px solid ${RAYA}`, marginBottom: 10, fontSize: 18, cursor: "pointer", color: TINTA, background: "var(--superficie)" },
  runHeader: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  progressTrack: { height: 4, background: RAYA, borderRadius: 2, marginTop: 10 },
  progressFill: { height: 4, background: TINTA, borderRadius: 2, transition: "width .3s" },
  cuadroPregunta: { width: 40, height: 40, borderRadius: 12, border: "2px solid", fontSize: 14, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" },
  expandBtn: { display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", background: "none", border: "none", cursor: "pointer", padding: 0, textAlign: "left" },
  rankRow: { display: "flex", alignItems: "center", gap: 12, padding: "13px 16px", border: "1px solid var(--linea)", borderRadius: 12, marginBottom: 8, fontSize: 15, background: "var(--superficie)" },
  vsHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "14px 6px", borderBottom: `1px solid ${RAYA}` },
  choqueOverlay: { position: "relative", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, height: 64, marginBottom: 2 },
  choqueDestello: { position: "absolute", top: "50%", left: "50%", width: 30, height: 30, borderRadius: "50%", background: `radial-gradient(circle, ${ACENTO_SUAVE} 0%, transparent 70%)`, pointerEvents: "none" },
  celebracionOverlay: { position: "fixed", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 55 },
  daypoCard: { background: "var(--superficie)", border: `1.5px solid ${RAYA}`, borderRadius: 18, padding: 26, boxShadow: SOMBRA_SUAVE },
  daypoPregunta: { fontFamily: "var(--font-display)", fontWeight: 470, fontSize: 22, color: TINTA, lineHeight: 1.4, marginBottom: 20 },
  daypoOpcion: { display: "flex", alignItems: "center", gap: 14, width: "100%", boxSizing: "border-box", textAlign: "left", padding: "16px 18px", borderRadius: 14, border: `1.5px solid ${RAYA}`, marginBottom: 10, fontFamily: "'Switzer', 'Helvetica Neue', Arial, sans-serif", fontSize: 15.5, color: TINTA, background: "var(--superficie)", cursor: "pointer", WebkitAppearance: "none", appearance: "none", outline: "none" },
  daypoOpcionCorrecta: { borderColor: CORRECTO, borderWidth: 2, background: CORRECTO_SUAVE },
  daypoOpcionIncorrecta: { borderColor: ACENTO, borderWidth: 2, background: ACENTO_SUAVE },
  daypoLetra: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 28, height: 28, borderRadius: "50%", border: `1px solid ${RAYA}`, fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 600, flexShrink: 0, color: TINTA_SUAVE },
  daypoFeedback: { fontFamily: "'Switzer', 'Helvetica Neue', Arial, sans-serif", fontSize: 14.5, fontWeight: 600, padding: "13px 16px", borderRadius: 14, marginTop: 10 },
  daypoFeedbackOk: { background: CORRECTO_SUAVE, color: CORRECTO },
  daypoFeedbackMal: { background: ACENTO_SUAVE, color: ACENTO },
  // `boxSizing` no es cosmética: con `width: 100%` más padding y borde, y sin un
  // `border-box` global en el proyecto, cada fila medía 30 px más que su tarjeta
  // y se salía por la derecha (Banco, ruleta y Favoritas/Falladas de Perfil).
  opcion: { boxSizing: "border-box", display: "block", width: "100%", textAlign: "left", padding: "11px 14px", borderRadius: 10, border: `1px solid ${RAYA}`, marginBottom: 8, fontSize: 14, cursor: "pointer", color: TINTA },
  opcionCorrectaLegacy: { borderColor: CORRECTO, background: CORRECTO_SUAVE, display: "flex", alignItems: "center", gap: 8 },
};
