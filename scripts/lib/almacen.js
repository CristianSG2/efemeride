/** Lectura y escritura de data/: packs, índice y eventos ya usados. */
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { claveImagen } from './filtros.js'

export const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
export const DATA_DIR = path.join(RAIZ, 'data')
const RUTA_USADOS = path.join(DATA_DIR, 'used-events.json')
const RUTA_INDICE = path.join(DATA_DIR, 'index.json')

export const rutaPack = (fecha, dir = DATA_DIR) => path.join(dir, `${fecha}.json`)

export async function leerJson(ruta, porDefecto = null) {
  try {
    return JSON.parse(await readFile(ruta, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return porDefecto
    throw error
  }
}

export const escribirJson = (ruta, valor) => writeFile(ruta, JSON.stringify(valor, null, 2) + '\n')

export const leerUsados = async () => new Set(await leerJson(RUTA_USADOS, []))

export async function fechasConPack() {
  return (await readdir(DATA_DIR))
    .filter((nombre) => /^\d{4}-\d{2}-\d{2}\.json$/.test(nombre))
    .map((nombre) => nombre.replace('.json', ''))
    .sort()
}

/** Imágenes que ya han salido en algún pack distinto de `salvo`. */
export async function imagenesPublicadas(salvo) {
  const claves = new Set()
  for (const fecha of await fechasConPack()) {
    if (fecha === salvo) continue
    const pack = await leerJson(rutaPack(fecha))
    for (const evento of pack.events) claves.add(claveImagen(evento.imageUrl))
  }
  return claves
}

/** Guarda un pack y deja al día el índice y la lista de usados. */
export async function guardarPack(pack) {
  const anterior = await leerJson(rutaPack(pack.date))
  const usados = await leerUsados()
  for (const evento of anterior?.events ?? []) usados.delete(evento.id)
  for (const evento of pack.events) usados.add(evento.id)
  await escribirJson(rutaPack(pack.date), pack)
  await escribirJson(RUTA_USADOS, [...usados])
  await escribirJson(RUTA_INDICE, await fechasConPack())
}
