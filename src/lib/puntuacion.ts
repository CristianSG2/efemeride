import type { Pista } from '../types'

export const ANO_MINIMO = 1850
/** Parte de los puntos que sigue en juego según las pistas gastadas. */
export const FACTORES = [1, 0.7, 0.4] as const
export const MAX_PISTAS = FACTORES.length - 1
/** Distancia en años a partir de la cual el evento no puntúa. */
export const DISTANCIA_SCORE_CERO = 30
export const SCORE_MAXIMO_EVENTO = 100

export function anoMaximo(): number {
  return new Date().getFullYear()
}

/** Lo máximo que se puede sacar habiendo pedido `pistas` pistas. */
export function valorMaximo(pistas: number): number {
  return Math.round(SCORE_MAXIMO_EVENTO * FACTORES[Math.min(pistas, MAX_PISTAS)])
}

export function calcularScore(anoReal: number, intento: number, pistas = 0): number {
  const cercania = Math.max(0, 1 - Math.abs(anoReal - intento) / DISTANCIA_SCORE_CERO)
  return Math.round(cercania * valorMaximo(pistas))
}

export function compararIntento(anoReal: number, intento: number): Pista {
  if (intento === anoReal) return 'acierto'
  return anoReal < intento ? 'mas-antiguo' : 'mas-reciente'
}

/** Tramo de años que sigue siendo posible después de los tanteos. */
export function rangoPosible(anoReal: number, tanteos: number[], min: number, max: number) {
  let desde = min
  let hasta = max
  for (const tanteo of tanteos) {
    if (anoReal < tanteo) hasta = Math.min(hasta, tanteo - 1)
    else if (anoReal > tanteo) desde = Math.max(desde, tanteo + 1)
  }
  return { desde, hasta }
}

/** Pistas gastadas en un evento: en uno resuelto, el último año no pide pista. */
export function pistasUsadas(intentos: number[], resuelto: boolean): number {
  return resuelto ? Math.max(0, intentos.length - 1) : intentos.length
}
