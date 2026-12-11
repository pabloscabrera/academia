// Lo que se responde sin cobertura se apunta aquí y se sube al volver la red.
//
// No se guarda una lista de acciones para repetirlas después, sino **la fila
// tal y como debe quedar**. Es lo que hace que esto sea seguro: repetir
// acciones obliga a saber contra qué estado se aplicaron —y dos respuestas
// encoladas leerían el mismo contador y se pisarían—, mientras que una fila
// ya calculada se sube tal cual y da el mismo resultado se suba una vez o
// tres. Cada respuesta nueva sobrescribe la fila encolada de esa pregunta,
// que ya lleva acumulado lo anterior.
//
// Contrapartida asumida: si la misma cuenta estudiara a la vez en dos
// dispositivos y uno estuviera sin red, al reconectar su fila pisaría la del
// otro. Para el uso real de esto (una persona, un móvil) no pasa, y la
// alternativa —resolver conflictos campo a campo— no compensa.

const clave = (nombre) => `pir-pendientes-${nombre}`;

export function colaVacia() {
  return { fallos: {}, preguntas_progreso: {}, flashcards_progreso: {}, flashcards_repasos: {}, rachas: null };
}

// Un fallo de red, no un rechazo del servidor. Un error de permisos o de
// datos no se encola: repetirlo más tarde fallaría igual y taparía el fallo
// de verdad.
//
// "tardando" cuenta como fallo de red a propósito: es el texto de nuestro
// propio plazo de espera (`conTiempoLimite`), y un servidor que no contesta es
// exactamente el caso que hay que encolar. Sin esta palabra, poner plazo a una
// escritura TIRA la respuesta en vez de guardarla para luego.
export function esFalloDeRed(error) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  const mensaje = (error && (error.message || error.msg)) || "";
  return /failed to fetch|networkerror|network request failed|load failed|fetch failed|timeout|tardando/i.test(mensaje);
}

export function leerCola(nombre) {
  try {
    const crudo = localStorage.getItem(clave(nombre));
    if (!crudo) return colaVacia();
    const datos = JSON.parse(crudo);
    return { ...colaVacia(), ...(datos || {}) };
  } catch {
    return colaVacia();
  }
}

export function escribirCola(nombre, cola) {
  try {
    if (contarCola(cola) === 0) localStorage.removeItem(clave(nombre));
    else localStorage.setItem(clave(nombre), JSON.stringify(cola));
  } catch {}
}

export function contarCola(cola) {
  if (!cola) return 0;
  return (
    Object.keys(cola.fallos || {}).length +
    Object.keys(cola.preguntas_progreso || {}).length +
    Object.keys(cola.flashcards_progreso || {}).length +
    Object.keys(cola.flashcards_repasos || {}).length +
    (cola.rachas ? 1 : 0)
  );
}

// Añade o reemplaza una fila. `rachas` es una sola fila por usuario, así que
// las tres funciones que la tocan van fundiendo sus campos sobre la misma.
export function conFila(cola, tabla, claveFila, fila) {
  if (tabla === "rachas") return { ...cola, rachas: { ...(cola.rachas || {}), ...fila } };
  return { ...cola, [tabla]: { ...(cola[tabla] || {}), [claveFila]: fila } };
}

export function sinFila(cola, tabla, claveFila) {
  if (tabla === "rachas") return { ...cola, rachas: null };
  const resto = { ...(cola[tabla] || {}) };
  delete resto[claveFila];
  return { ...cola, [tabla]: resto };
}

// Todo lo pendiente, en una lista plana para recorrerla al reconectar.
export function filasPendientes(cola) {
  const salida = [];
  ["fallos", "preguntas_progreso", "flashcards_progreso", "flashcards_repasos"].forEach((tabla) => {
    Object.entries(cola[tabla] || {}).forEach(([claveFila, fila]) => {
      salida.push({ tabla, claveFila, fila });
    });
  });
  if (cola.rachas) salida.push({ tabla: "rachas", claveFila: "rachas", fila: cola.rachas });
  return salida;
}

// Quita una fila de la cola SOLO si sigue siendo la misma que se acaba de
// subir. Mientras una subida está en el aire pueden llegar respuestas nuevas de
// la misma tarjeta o pregunta, que sobrescriben la fila encolada con un
// contador más alto: borrarla por clave dejaría esa respuesta sin subir y sin
// rastro. Si cambió, se deja para la siguiente vuelta.
export function sinFilaSiIgual(cola, tabla, claveFila, fila) {
  const guardada = tabla === "rachas" ? cola.rachas : (cola[tabla] || {})[claveFila];
  if (guardada === undefined || guardada === null) return cola;
  if (JSON.stringify(guardada) !== JSON.stringify(fila)) return cola;
  return sinFila(cola, tabla, claveFila);
}

// Por qué se encoló algo, en una frase que se pueda leer en un iPad sin
// consola. Es lo único que permite distinguir "el servidor no contestó" de "la
// conexión se cortó" de "no hay red" sin tener que adivinar.
export function motivoDeCola(error) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "el aparato dice que no hay conexión";
  const mensaje = (error && (error.message || error.msg)) || "";
  if (/tardando|timeout/i.test(mensaje)) return "el servidor no contestó a tiempo";
  if (/load failed|failed to fetch|network|fetch failed/i.test(mensaje)) return "la conexión se cortó a mitad";
  return mensaje ? mensaje.slice(0, 80) : "motivo desconocido";
}

export const CONFLICTO = {
  fallos: "name,pregunta_id",
  preguntas_progreso: "name,pregunta_id",
  flashcards_progreso: "name,flashcard_id",
  // Append-only: cada repaso es una fila nueva con su propio id, así que
  // reintentar la misma no duplica nada.
  flashcards_repasos: "id",
  rachas: "name",
};
