---
description: Curar a mano (mirando las fotos) los packs de los próximos días
argument-hint: "[YYYY-MM-DD] [número de días]"
---

Prepara packs curados de Efeméride Diaria. Argumentos: $ARGUMENTS (sin
argumentos, los 7 días siguientes al último pack curado, nunca hoy ni antes).

1. `npm run candidatos -- FECHA --dias N`. Si Wikimedia responde 429, el script
   ya espera y reintenta: no lo paralelices.
2. Para cada fecha lee `curacion/candidatos/FECHA.json` y **mira las fotos** de
   `curacion/img/FECHA/` antes de elegir.
3. Escribe `curacion/seleccion/FECHA.json` con 5 noticias:
   `{ "events": [ { "id": "...", "foto": 1, "titular": "...", "pista": "..." } ] }`
4. `npm run publicar -- FECHA --dias N` y corrige lo que rechace.
5. Enséñame las pistas y titulares antes de commitear.

## Cómo elegir

- La foto tiene que enseñar **el suceso** o a sus protagonistas en él, con
  detalles de época que permitan razonar (ropa, coches, calidad de la imagen).
  Fuera postales de ciudades, retratos de estudio sin contexto, edificios
  actuales, placas, monumentos conmemorativos y cualquier cosa con la fecha
  escrita a la vista.
- Sucesos que una pareja española pueda reconocer o deducir hablando. Varía
  temas (no todo guerras ni fútbol) y épocas: como mucho dos del mismo periodo.
- Si un día no da para 5 buenas, baja la exigencia en popularidad antes que en
  la foto.

## Cómo escribir

- `pista`: pie de foto de una o dos frases que sitúe qué se ve y qué pasa, sin
  años, décadas, siglos, aniversarios, cargos ni nombres de gobernantes que
  fechen la respuesta por sí solos.
- `titular`: titular de periódico corto (máximo 90 caracteres), sin el año. Se
  ve al revelar.
- Nada de rayas largas ni emojis. No inventes datos que no estén en el texto
  del candidato o en su artículo.

## Commits

Conventional Commits (`chore: packs curados del X al Y`), sin ninguna línea
`Co-Authored-By` ni mención a Claude o Anthropic, y `git log -1` antes de
cualquier push.
