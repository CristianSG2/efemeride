#!/usr/bin/env node
/**
 * Reúne material para curar: eventos de cada día con varias fotos posibles,
 * descargadas para poder mirarlas.
 *
 *   npm run candidatos -- 2027-01-01 --dias 7
 *
 * Deja curacion/candidatos/FECHA.json y las fotos en curacion/img/FECHA/. Los
 * eventos que solo enlazan países o ciudades salen sin fotos: para esos se usa
 * npm run buscar.
 */
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { escribirJson, imagenesPublicadas, leerJson, leerUsados } from './lib/almacen.js'
import { ANO_MINIMO, epoca, esLugar, slugificar } from './lib/filtros.js'
import { formatearFecha, leerArgumentos, rango } from './lib/fechas.js'
import { CURACION, descargarFotos, fotosDelArticulo } from './lib/fotos.js'
import { eventosDelDia, visitas } from './lib/wikimedia.js'

const POR_EPOCA = 5
const FOTOS_POR_CANDIDATO = 3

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
    const concreta = paginas.find((p) => !esLugar(p))
    const principal = concreta ?? paginas[0]
    if (!principal) continue
    const id = `${slugificar(principal.title)}-${evento.year}`
    if (usados.has(id) || candidatos.some((c) => c.id === id)) continue
    candidatos.push({
      id,
      year: evento.year,
      texto: evento.text,
      wikipediaUrl: principal.content_urls.desktop.page,
      titulo: principal.title,
      concreta,
      otras: paginas.filter((p) => p !== concreta && !esLugar(p)),
      fotos: [],
    })
  }

  const porTitulo = await visitas(candidatos.map((c) => c.titulo))
  for (const c of candidatos) c.popularityScore = porTitulo.get(c.titulo)
  candidatos.sort((a, b) => b.popularityScore - a.popularityScore)
  const finalistas = [0, 1, 2, 3].flatMap((n) => candidatos.filter((c) => epoca(c.year) === n).slice(0, POR_EPOCA))

  for (const c of finalistas) {
    if (c.concreta) {
      const miniaturas = [c.concreta, ...c.otras]
        .filter((p) => p.thumbnail?.source)
        .map((p) => ({ url: p.thumbnail.source, leyenda: p.title }))
      // La miniatura del artículo principal primero; después, las de dentro.
      const posibles = [...miniaturas.slice(0, 1), ...(await fotosDelArticulo(c.titulo)), ...miniaturas.slice(1)]
      await descargarFotos(c, posibles, fechaISO, fotosUsadas, FOTOS_POR_CANDIDATO)
    }
    delete c.titulo
    delete c.concreta
    delete c.otras
  }

  await mkdir(path.dirname(destino), { recursive: true })
  await escribirJson(destino, { date: fechaISO, candidatos: finalistas })
  console.log(`${fechaISO}: ${finalistas.length} candidatos`)
}

const { inicio, dias } = leerArgumentos(process.argv.slice(2))
for (const fecha of rango(inicio, dias)) await preparar(fecha)
