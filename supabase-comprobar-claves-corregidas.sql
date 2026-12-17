-- Comprobación de solo lectura: ¿siguen en la base las claves corregidas en la auditoría?
-- Devuelve las preguntas cuya clave NO es la esperada (0 filas = todo bien) y las
-- que han desaparecido. Generada a partir de tests/claves-corregidas.json: si se
-- apunta una corrección nueva allí, regenerar esta consulta (la prueba
-- tests/claves-corregidas.test.mjs falla si no están en sintonía).
-- Ojo: compara con lo apuntado, no con la plantilla oficial.
with esperadas(curso, tema, correcta) as (values
  ('PIR 15', 'Pregunta 22', 0),
  ('PIR 15', 'Pregunta 135', 2),
  ('PIR 16', 'Pregunta 1', 1),
  ('PIR 16', 'Pregunta 2', 2),
  ('PIR 16', 'Pregunta 28', 3),
  ('PIR 16', 'Pregunta 29', 0),
  ('PIR 16', 'Pregunta 30', 3),
  ('PIR 16', 'Pregunta 31', 2),
  ('PIR 16', 'Pregunta 32', 0),
  ('PIR 16', 'Pregunta 34', 0),
  ('PIR 16', 'Pregunta 49', 3),
  ('PIR 16', 'Pregunta 101', 0),
  ('PIR 16', 'Pregunta 109', 3),
  ('PIR 16', 'Pregunta 114', 0),
  ('PIR 16', 'Pregunta 204', 3),
  ('PIR 16', 'Pregunta 218', 3)
)
select e.curso, e.tema,
       chr(65 + e.correcta) as esperada,
       case when p.id is null then '(la pregunta ya no existe)' else chr(65 + p.correcta) end as en_la_base
from esperadas e
left join preguntas p on p.curso = e.curso and p.tema = e.tema
where p.id is null or p.correcta is distinct from e.correcta
order by e.curso, e.tema;
