import type { EstadoPartida, ProgresoJugador } from '../types'
import { esDiaSiguiente } from './fechas'

export const CLAVE_PROGRESO = 'efemeride:progreso'
const PREFIJO_PARTIDA = 'efemeride:partida:'
export const clavePartida = (fecha: string) => `${PREFIJO_PARTIDA}${fecha}`

export function leerJSON<T>(clave: string): T | null {
  try {
    const crudo = localStorage.getItem(clave)
    return crudo ? (JSON.parse(crudo) as T) : null
  } catch {
    return null
  }
}

export function guardarJSON(clave: string, valor: unknown) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    // localStorage lleno o bloqueado: la partida sigue en memoria
  }
}

/**
 * Progreso guardado. El de las reglas antiguas conserva la racha, pero su
 * récord se aparta porque con las reglas nuevas es más difícil puntuar.
 */
export function leerProgreso(): ProgresoJugador {
  const guardado = leerJSON<Partial<ProgresoJugador>>(CLAVE_PROGRESO)
  const racha = guardado?.racha ?? 0
  const base = {
    version: 2 as const,
    racha,
    ultimoDiaJugado: guardado?.ultimoDiaJugado ?? null,
  }
  if (guardado?.version === 2) {
    return {
      ...base,
      record: guardado.record ?? 0,
      recordAnterior: guardado.recordAnterior,
      mejorRacha: Math.max(guardado.mejorRacha ?? 0, racha),
    }
  }
  return { ...base, record: 0, recordAnterior: guardado?.record, mejorRacha: racha }
}

/** La racha solo sigue viva si se jugó hoy o ayer. */
export function rachaVigente(progreso: ProgresoJugador, hoy: string): number {
  const ultimo = progreso.ultimoDiaJugado
  if (!ultimo) return 0
  return ultimo === hoy || esDiaSiguiente(ultimo, hoy) ? progreso.racha : 0
}

export function registrarDia(progreso: ProgresoJugador, hoy: string, score: number): ProgresoJugador {
  const racha =
    progreso.ultimoDiaJugado === hoy ? progreso.racha : rachaVigente(progreso, hoy) + 1
  return {
    ...progreso,
    record: Math.max(progreso.record, score),
    racha,
    mejorRacha: Math.max(progreso.mejorRacha, racha),
    ultimoDiaJugado: hoy,
  }
}

export function totalPartida(partida: EstadoPartida): number {
  return partida.eventos.reduce((total, e) => total + (e.score ?? 0), 0)
}

export function leerPartidas(): EstadoPartida[] {
  const partidas: EstadoPartida[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const clave = localStorage.key(i)
      if (!clave?.startsWith(PREFIJO_PARTIDA)) continue
      const partida = leerJSON<EstadoPartida>(clave)
      if (partida?.eventos) partidas.push(partida)
    }
  } catch {
    // almacenamiento bloqueado
  }
  return partidas.sort((a, b) => a.date.localeCompare(b.date))
}
