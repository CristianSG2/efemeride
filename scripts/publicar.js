#!/usr/bin/env node
/**
 * Valida las selecciones curadas y las convierte en packs.
 *
 *   npm run publicar -- 2027-01-01 --dias 7
 *
 * Lee curacion/seleccion/FECHA.json:
 *   { "events": [ { "id": "...", "foto": 1, "titular": "...", "pista": "..." } ] }
 * "foto" es la posición (desde 1) en la lista de fotos del candidato.
 */
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { RAIZ, guardarPack, imagenesPublicadas, leerJson, rutaPack } from './lib/almacen.js'
import { EVENTOS_POR_DIA, claveImagen, destripes } from './lib/filtros.js'
import { formatearFecha, leerArgumentos, rango } from './lib/fechas.js'

/** Monta el pack y devuelve también todo lo que impide publicarlo. */
export function montarPack(fecha, seleccion, candidatos, fotosUsadas) {
  const errores = []
  const porId = new Map(candidatos.map((c) => [c.id, c]))
  const fotos = new Set(fotosUsadas)
  const events = []

  if (seleccion.events?.length !== EVENTOS_POR_DIA) errores.push(`hacen falta ${EVENTOS_POR_DIA} noticias`)

  for (const elegido of seleccion.events ?? []) {
    const c = porId.get(elegido.id)
    const foto = c?.fotos[elegido.foto - 1]
    if (!c || !foto) {
      errores.push(`${elegido.id}: no existe ese candidato o esa foto`)
      continue
    }
    const fallo = (motivo) => errores.push(`${elegido.id}: ${motivo}`)
    if (events.some((e) => e.id === c.id)) fallo('noticia repetida')
    if (fotos.has(claveImagen(foto.url))) fallo('esa foto ya ha salido')
    fotos.add(claveImagen(foto.url))
    for (const campo of ['titular', 'pista']) {
      if (!elegido[campo]?.trim()) fallo(`falta ${campo}`)
      else for (const motivo of destripes(elegido[campo])) fallo(`${campo} ${motivo}`)
    }
    if ((elegido.titular?.length ?? 0) > 90) fallo('titular de más de 90 caracteres')
    if ((elegido.pista?.length ?? 0) > 280) fallo('pista de más de 280 caracteres')

    events.push({
      id: c.id,
      year: c.year,
      titular: elegido.titular,
      textoPista: elegido.pista,
      texto: elegido.texto ?? c.texto,
      imageUrl: foto.url,
      wikipediaUrl: c.wikipediaUrl,
      popularityScore: c.popularityScore,
    })
  }

  return { pack: { date: fecha, curado: true, events }, errores }
}

async function main() {
  const { inicio, dias, forzar } = leerArgumentos(process.argv.slice(2))
  const hoy = formatearFecha(new Date())
  let fallos = 0

  for (const fecha of rango(inicio, dias).map(formatearFecha)) {
    const seleccion = await leerJson(path.join(RAIZ, 'curacion', 'seleccion', `${fecha}.json`))
    if (!seleccion) {
      console.log(`${fecha}: sin selección`)
      continue
    }
    // Cambiar un día ya abierto rompería partidas empezadas.
    if (!forzar && fecha <= hoy && (await leerJson(rutaPack(fecha)))) {
      console.log(`${fecha}: ya publicado, no se toca (usa --forzar)`)
      continue
    }
    const material = await leerJson(path.join(RAIZ, 'curacion', 'candidatos', `${fecha}.json`))
    const { pack, errores } = montarPack(
      fecha,
      seleccion,
      material?.candidatos ?? [],
      await imagenesPublicadas(fecha),
    )
    if (errores.length) {
      fallos++
      console.error(`${fecha}:\n  ${errores.join('\n  ')}`)
      continue
    }
    await guardarPack(pack)
    console.log(`${fecha}: publicado`)
  }
  if (fallos) process.exit(1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
