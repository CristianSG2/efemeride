import type { PackDiario } from '../types'

async function cargarJSON<T>(ruta: string): Promise<T | null> {
  try {
    const res = await fetch(ruta)
    return res.ok ? ((await res.json()) as T) : null
  } catch {
    return null
  }
}

export function cargarPack(fecha: string): Promise<PackDiario | null> {
  return cargarJSON<PackDiario>(`/data/${fecha}.json`)
}

/** Fechas con pack, en orden ascendente. Puede incluir días futuros ya preparados. */
export async function cargarIndice(): Promise<string[]> {
  return (await cargarJSON<string[]>('/data/index.json')) ?? []
}

/**
 * Pide un thumbnail más ancho. Wikimedia solo sirve sin restricciones algunos
 * anchos estándar (330, 500, 960, 1280...), así que hay que usar uno de ellos.
 */
export function ampliarThumbnail(url: string, ancho: 500 | 960 | 1280 = 960): string {
  return url.replace(/\/((?:lang[a-z-]+-)?)\d+px-/, `/$1${ancho}px-`)
}
