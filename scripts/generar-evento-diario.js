#!/usr/bin/env node
/**
 * Generador automático de packs. Es la red de seguridad: los packs curados
 * (npm run publicar) tienen preferencia y este script nunca los pisa.
 *
 *   npm run generar                          # hoy
 *   npm run generar -- 2026-07-01 --dias 4   # cuatro días desde esa fecha
 *   npm run generar -- 2026-07-01 --forzar   # regenerar uno existente
 */
import { pathToFileURL } from 'node:url'
import { guardarPack, imagenesPublicadas, leerJson, leerUsados, rutaPack } from './lib/almacen.js'
import {
  ANO_MINIMO,
  EVENTOS_POR_DIA,
  claveImagen,
  elegirVariados,
  enmascararAnos,
  esImagenInutil,
  esLugar,
  slugificar,
} from './lib/filtros.js'
import { formatearFecha, leerArgumentos, rango } from './lib/fechas.js'
import { eventosDelDia, visitas } from './lib/wikimedia.js'

export { enmascararAnos }

const TOP_ALEATORIO = 20

/**
 * Convierte un evento de la API en candidato, o null si no tiene una foto que
 * aporte algo: ni repetida, ni un logo o mapa, ni la postal de un país.
 */
export function aCandidato(evento, fotosUsadas, anoActual = new Date().getFullYear()) {
  if (typeof evento.year !== 'number' || evento.year < ANO_MINIMO || evento.year > anoActual) return null
  const pagina = (evento.pages ?? []).find(
    (p) =>
      p.thumbnail?.source &&
      p.content_urls?.desktop?.page &&
      !esLugar(p) &&
      !esImagenInutil(p.thumbnail.source, anoActual) &&
      !fotosUsadas.has(claveImagen(p.thumbnail.source)),
  )
  if (!pagina || !evento.text) return null
  return {
    id: `${slugificar(pagina.title)}-${evento.year}`,
    year: evento.year,
    texto: evento.text,
    textoPista: enmascararAnos(evento.text, anoActual),
    imageUrl: pagina.thumbnail.source,
    wikipediaUrl: pagina.content_urls.desktop.page,
    tituloPagina: pagina.title,
  }
}

function barajar(array) {
  const copia = [...array]
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia
}

async function generar(fecha) {
  const fechaISO = formatearFecha(fecha)
  const mm = String(fecha.getMonth() + 1).padStart(2, '0')
  const dd = String(fecha.getDate()).padStart(2, '0')

  const eventos = await eventosDelDia(mm, dd)
  const usados = await leerUsados()
  const fotosUsadas = await imagenesPublicadas(fechaISO)
  const vistos = new Set()
  const candidatos = []
  for (const evento of eventos) {
    const c = aCandidato(evento, fotosUsadas)
    if (!c || usados.has(c.id) || vistos.has(c.id)) continue
    vistos.add(c.id)
    candidatos.push(c)
  }
  console.log(`${fechaISO}: ${eventos.length} eventos, ${candidatos.length} con foto útil`)
  if (candidatos.length < EVENTOS_POR_DIA) {
    throw new Error(`Solo hay ${candidatos.length} candidatos válidos para ${fechaISO}`)
  }

  const porTitulo = await visitas(candidatos.map((c) => c.tituloPagina))
  for (const c of candidatos) c.popularityScore = porTitulo.get(c.tituloPagina)
  candidatos.sort((a, b) => b.popularityScore - a.popularityScore)

  // Al azar dentro de los más vistos, para que no salgan siempre los mismos.
  const orden = [...barajar(candidatos.slice(0, TOP_ALEATORIO)), ...candidatos.slice(TOP_ALEATORIO)]
  const seleccion = elegirVariados(orden)

  await guardarPack({
    date: fechaISO,
    events: seleccion.map((c) => {
      const evento = { ...c }
      delete evento.tituloPagina
      return evento
    }),
  })
  for (const e of seleccion) console.log(`  ${e.year}  ${e.texto.slice(0, 80)}`)
}

async function main() {
  const { inicio, dias, forzar } = leerArgumentos(process.argv.slice(2))
  const fallos = []
  for (const fecha of rango(inicio, dias)) {
    const fechaISO = formatearFecha(fecha)
    // Idempotente: lo que ya existe (curado o no) no se toca salvo con --forzar.
    if (!forzar && (await leerJson(rutaPack(fechaISO)))) {
      console.log(`${fechaISO}: ya existe`)
      continue
    }
    try {
      await generar(fecha)
    } catch (error) {
      // Un día que falla no impide preparar los demás.
      console.error(`${fechaISO}: ${error.message}`)
      fallos.push(fechaISO)
    }
  }
  if (fallos.length) process.exit(1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}
