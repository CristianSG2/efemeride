import { SCORE_MAXIMO_EVENTO } from './puntuacion'
import { formatearFechaLarga } from './fechas'

export interface ResultadoEvento {
  score: number
  pistas: number
}

const CASILLAS = 5

export function barra(score: number): string {
  const llenas = Math.round((score / SCORE_MAXIMO_EVENTO) * CASILLAS)
  return '▰'.repeat(llenas) + '▱'.repeat(CASILLAS - llenas)
}

/** Texto compartible del día. No revela ningún año. */
export function generarTextoCompartir(
  fecha: string,
  resultados: ResultadoEvento[],
  scoreTotal: number,
  scoreMaximo: number,
): string {
  const filas = resultados.map(({ score, pistas }) => {
    const nota = pistas === 0 ? '' : pistas === 1 ? ' (1 pista)' : ` (${pistas} pistas)`
    return `${barra(score)} ${score}${nota}`
  })
  return [
    `Efeméride Diaria, ${formatearFechaLarga(fecha)}`,
    `${scoreTotal} de ${scoreMaximo} puntos`,
    ...filas,
    'efemeride.cristiansg.dev',
  ].join('\n')
}

export async function copiarAlPortapapeles(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}
