# Auditoría de fiabilidad del banco de preguntas PIR (17–18 dic. 2026)

**Motivo.** Una pregunta de PIR 16 (la 29) salía como acertada en la web y era errónea. Se pidió auditar todo el banco, encontrar el origen y evitar que se repita.

**Lo primero que hay que saber, y no se puede esconder: no se verificó contra las plantillas oficiales del Ministerio.** El usuario ya no las tiene y desde el contenedor no se alcanzan los hosts del Ministerio. Todo lo que sigue es un **cribado por contenido** (lectura pregunta por pregunta con criterio de psicólogo clínico, cotejos entre bancos y comprobaciones automáticas) más lo que el usuario confirmó. Eso detecta errores evidentes; **no certifica** que una clave sea la oficial.

## A. Cobertura

| Examen | Preguntas leídas | Origen de la clave | Claves cambiadas |
|---|---|---|---|
| PIR 15 | 223 | cuadernillo + clave del Ministerio (transcrito) | 2 (la 22 por el usuario; la 135 por la auditoría) |
| PIR 16 | 227 | idem | 14 (2 por el usuario desde la app; 12 por la auditoría) |
| PIR 18 | 235 | idem | 0 |
| PIR 19 | 180 | idem | 0 |
| PIR 20 | 198 | APIR (con explicaciones) | 0 |
| PIR 21–25 | unas 1.030 | volcado inicial de AMIR, sin explicaciones | 0 |

Comprobaciones automáticas adicionales: en PIR 20, 195 de 197 explicaciones que nombran una opción coinciden con la clave guardada (las 2 restantes eran erratas de la propia explicación); en CEDE, 1.734 de 1.755; en FONSECA, 100 de 100. Todas las coincidencias estrictas de enunciado entre bancos coinciden en la clave, salvo PIR 15 · 135.

Huecos de numeración: en PIR 15, 16, 18 y 19 los huecos coinciden con las anuladas oficiales declaradas en los ficheros de carga, con dos salvedades: a PIR 15 le faltan en la base las preguntas 112, 119 y 190 respecto al fichero, y PIR 16 · 97 la borró el usuario a mano el 17/12. En PIR 21–25 **no se pudo comprobar** si los huecos son anuladas.

## B. Discrepancias (claves cambiadas)

Detalle completo, con letra original y nueva y quién lo decidió, en `tests/claves-corregidas.json` (16 claves).

- **Decididas por el usuario (3):** PIR 15 · 22, PIR 16 · 29, PIR 16 · 114.
- **Certeza alta de la auditoría (6):** PIR 16 · 1, 2, 32, 101, 218 y PIR 15 · 135 (esta última confirmada además por la explicación de CEDE).
- **Propuestas por la auditoría y confirmadas por el usuario (7):** PIR 16 · 28, 30, 31, 34 (las eligió él tras ver el texto completo) y 49, 109, 204.

Con ambigüedad **sin decidir** (se dejan como están): PIR 16 · 5, 13, 66, 108, 136, 146 y PIR 15 · 115, 121, 128, 162, 179.

Dudas de PIR 21–25 (el usuario las revisó una a una y aceptó la clave actual): PIR 21 · 155, 161, 164, 200; PIR 22 · 153; PIR 23 · 75. Aceptar la clave no equivale a verificarla.

Erratas de texto arregladas (sin tocar claves): PIR 23 · 137 (fragmento "Pá" suelto) y PIR 21 · 120 (dos opciones idénticas; la B se sustituyó por un distractor redactado por la auditoría, **no es la opción original**, que se perdió).

## C. Origen

- **No es el código.** La corrección es `selected === q.correcta` (índice 0–3) y las opciones nunca se barajan; no hay tablas de claves aparte. El error está en el dato guardado (`preguntas.correcta`).
- Los errores encontrados parecen **desplazamientos de una posición** (la guardada es la verdadera de la pregunta siguiente), aislados o en tandas, compatible con un fallo al transcribir la hoja de respuestas. **Es una hipótesis**: sin la plantilla no se puede demostrar.
- Cada edición manual o por SQL no dejaba rastro, y por eso no se sabía cuándo ni por qué cambió una clave.

## D. Medidas

Hechas:
1. **Copias de seguridad** antes de tocar nada (`respaldo_20261217_*`: PIR 16 completo, PIR 15 completo, fallos de PIR 16, PIR 23 · 137, PIR 21 · 120). Borrarlas solo cuando se dé por bueno.
2. **Registro automático de cambios** (`supabase-registro-cambios-preguntas.sql`): cada cambio de `correcta`, `opciones` o `pregunta` queda en `preguntas_cambios` con antes y después (solo lo lee el administrador). Cuenta **desde el 17/12**: lo anterior está en las tablas de respaldo.
3. **Corrección del progreso** de las preguntas afectadas en la tirada en curso del usuario (PIR 16 · 30 y 114: se quitaron de `fallos` y se marcaron acertadas).
4. **Prueba de regresión** y comprobación contra la base (ver E).

Pendientes (necesitan material que no hay):
- **Tabla de respuestas oficiales** (convocatoria, número, respuesta, estado verificada/anulada/pendiente, fuente) y su cruce automático con `preguntas.correcta`. Sin las plantillas sería una tabla vacía.
- **Validación al importar** contra esa tabla.
- **Verificar PIR 20** (25 preguntas del examen de 2024 siguen colgadas; `supabase-arreglar-pir20-con-preguntas-de-2024.sql` **no se ha ejecutado**) y PIR 21–25.
- Tratamiento de preguntas anuladas en la app (hoy simplemente no están).

## E. Pruebas

- `tests/claves-corregidas.test.mjs` (dentro de `npm test`, 252 pasan): cada corrección apuntada es real respecto al fichero de carga, nadie cambia una clave del fichero sin apuntarla y la consulta SQL está sincronizada con el JSON. Se comprobó que **falla** si original y esperada coinciden.
- `supabase-comprobar-claves-corregidas.sql` (solo lectura): 0 discrepancias de 16 el 18/12/2026.
- Registro de cambios: probado en una transacción deshecha (cambiar la clave registra una fila con antes y después; cambiar la explicación no registra nada) y comprobado después que no quedó rastro.

**Limitación de las pruebas:** guardan que lo corregido siga como se corrigió. No dicen que lo corregido, ni lo no corregido, sea lo oficial.

## Cómo cerrar de verdad

Con las plantillas definitivas de cada convocatoria (o el cuadernillo y la hoja de respuestas), cargar la tabla oficial y cruzarla con la base: ahí sí se certifica. Hasta entonces, cualquier clave dudosa del banco debe tratarse como "revisada, no verificada".
