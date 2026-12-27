#!/usr/bin/env node
/**
 * Busca en Wikimedia Commons una foto mejor para un candidato.
 *
 *   npm run buscar -- 2027-01-01 tay-bridge-1879 "Tay Bridge disaster"
 */
import path from 'node:path'
import { escribirJson, imagenesPublicadas, leerJson } from './lib/almacen.js'
import { CURACION, buscarEnCommons, descargarFotos } from './lib/fotos.js'

const [fecha, id, ...palabras] = process.argv.slice(2)
if (!fecha || !id || palabras.length === 0) {
  console.error('Uso: npm run buscar -- FECHA ID "texto a buscar"')
  process.exit(1)
}

const ruta = path.join(CURACION, 'candidatos', `${fecha}.json`)
const material = await leerJson(ruta)
const candidato = material?.candidatos.find((c) => c.id === id)
if (!candidato) {
  console.error(`No hay ningún candidato "${id}" en ${fecha}`)
  process.exit(1)
}

const antes = candidato.fotos.length
const posibles = await buscarEnCommons(palabras.join(' '))
await descargarFotos(candidato, posibles, fecha, await imagenesPublicadas(fecha), 4)
await escribirJson(ruta, material)

for (const [i, foto] of candidato.fotos.slice(antes).entries()) {
  console.log(`foto ${antes + i + 1}: ${foto.archivo}\n  ${foto.leyenda}`)
}
if (candidato.fotos.length === antes) console.log('Sin fotos nuevas: prueba con otras palabras.')
