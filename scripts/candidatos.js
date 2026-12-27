#!/usr/bin/env node
/**
 * Reúne material para curar: eventos de cada día con varias fotos posibles,
 * descargadas para poder mirarlas.
 *
 *   npm run candidatos -- 2027-01-01 --dias 7
 *
 * Deja curacion/candidatos/FECHA.json y las fotos en curacion/img/FECHA/.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { RAIZ, escribirJson, imagenesPublicadas, leerJson, leerUsados } from './lib/almacen.js'
import { ANO_MINIMO, claveImagen, epoca, esImagenInutil, esLugar, slugificar } from './lib/filtros.js'
import { formatearFecha, leerArgumentos, rango } from './lib/fechas.js'
import { enLotes, eventosDelDia, pedir, pedirJson, visitas } from './lib/wikimedia.js'

const CURACION = path.join(RAIZ, 'curacion')
const POR_EPOCA = 5
const FOTOS_POR_CANDIDATO = 4

const conAncho = (url, ancho) => url.replace(/\/((?:lang[a-z-]+-)?)\d+px-/, `/$1${ancho}px-`)

/** Fotos del artículo del suceso, que suelen ser mejores que su miniatura. */
async function fotosDelArticulo(titulo) {
  try {
    const lista = await pedirJson(
      `https://es.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(titulo.replace(/ /g, '_'))}`,
    )
    return (lista.items ?? [])
      .filter((item) => item.type === 'image' && item.showInGallery !== false && item.srcset?.length)
      .map((item) => ({
        url: new URL(item.srcset[0].src, 'https://es.wikipedia.org').href,
        leyenda: item.caption?.text ?? '',
      }))
  } catch (error) {
    if (error.status === 404) return []
    throw error
  }
}

async function preparar(fecha) {
  const fechaISO = formatearFecha(fecha)
  const destino = path.join(CURACION, 'candidatos', `${fechaISO}.json`)
  if (await leerJson(destino)) return console.log(`${fechaISO}: candidatos ya reunidos`)

  const eventos = await eventosDelDia(
    String(fecha.getMonth() + 1).padStart(2, '0'),
    String(fecha.getDate()).padStart(2, '0'),
  )
  const usados = await leerUsados()
  const fotosUsadas = await imagenesPublicadas(fechaISO)
  const anoActual = new Date().getFullYear()

  const candidatos = []
  for (const evento of eventos) {
    if (evento.year < ANO_MINIMO || evento.year > anoActual || !evento.text) continue
    const paginas = (evento.pages ?? []).filter((p) => p.content_urls?.desktop?.page)
    const principal = paginas.find((p) => !esLugar(p)) ?? paginas[0]
    if (!principal) continue
    const id = `${slugificar(principal.title)}-${evento.year}`
    if (usados.has(id) || candidatos.some((c) => c.id === id)) continue
    candidatos.push({
      id,
      year: evento.year,
      texto: evento.text,
      wikipediaUrl: principal.content_urls.desktop.page,
      titulo: principal.title,
      paginas,
    })
  }

  await enLotes(candidatos, 2, async (c) => {
    c.popularityScore = await visitas(c.titulo, fecha)
  })
  candidatos.sort((a, b) => b.popularityScore - a.popularityScore)
  const finalistas = [0, 1, 2, 3].flatMap((n) => candidatos.filter((c) => epoca(c.year) === n).slice(0, POR_EPOCA))

  const carpeta = path.join(CURACION, 'img', fechaISO)
  await mkdir(carpeta, { recursive: true })
  await mkdir(path.dirname(destino), { recursive: true })

  for (const [n, c] of finalistas.entries()) {
    const deMiniatura = c.paginas
      .filter((p) => p.thumbnail?.source && !esLugar(p))
      .map((p) => ({ url: p.thumbnail.source, leyenda: p.title }))
    const posibles = [...(await fotosDelArticulo(c.titulo)), ...deMiniatura]
    const vistas = new Set()
    c.fotos = []
    for (const foto of posibles) {
      const clave = claveImagen(foto.url)
      if (vistas.has(clave) || fotosUsadas.has(clave) || esImagenInutil(foto.url, anoActual)) continue
      vistas.add(clave)
      const archivo = path.join(carpeta, `${n + 1}-${c.fotos.length + 1}.jpg`)
      try {
        const res = await pedir(conAncho(foto.url, 500))
        await writeFile(archivo, Buffer.from(await res.arrayBuffer()))
      } catch {
        continue
      }
      c.fotos.push({ ...foto, archivo: path.relative(RAIZ, archivo) })
      if (c.fotos.length === FOTOS_POR_CANDIDATO) break
    }
    delete c.paginas
    delete c.titulo
  }

  const conFoto = finalistas.filter((c) => c.fotos.length > 0)
  await escribirJson(destino, { date: fechaISO, candidatos: conFoto })
  console.log(`${fechaISO}: ${conFoto.length} candidatos con foto`)
}

const { inicio, dias } = leerArgumentos(process.argv.slice(2))
for (const fecha of rango(inicio, dias)) await preparar(fecha)
