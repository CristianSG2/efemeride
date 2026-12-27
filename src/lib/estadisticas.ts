import type { EstadoPartida } from '../types'
import { pistasUsadas } from './puntuacion'
import { totalPartida } from './progreso'

export interface Tramo {
  desde: number
  hasta: number
  dias: number
}

export interface Epoca {
  nombre: string
  eventos: number
  /** Media de años de error del disparo definitivo. */
  error: number
}

export interface Estadisticas {
  /** Días completados, con cualquier reglamento. */
  dias: number
  /** Días completados con las reglas actuales: la base del resto de cifras. */
  diasComparables: number
  media: number
  errorMedio: number
  enElClavo: number
  pistasPorEvento: number
  tramos: Tramo[]
  epocas: Epoca[]
}

const EPOCAS = [
  { nombre: 'Antes de 1900', desde: 0, hasta: 1899 },
  { nombre: '1900 a 1945', desde: 1900, hasta: 1945 },
  { nombre: '1946 a 1989', desde: 1946, hasta: 1989 },
  { nombre: '1990 en adelante', desde: 1990, hasta: 9999 },
]

const media = (valores: number[]) =>
  valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : 0

export function calcularEstadisticas(partidas: EstadoPartida[]): Estadisticas {
  const completas = partidas.filter((p) => p.completada)
  const comparables = completas.filter((p) => p.version === 2)
  const eventos = comparables.flatMap((p) => p.eventos).filter((e) => e.real !== undefined)
  const errores = eventos.map((e) => ({
    real: e.real!,
    error: Math.abs(e.intentos[e.intentos.length - 1] - e.real!),
  }))
  const totales = comparables.map(totalPartida)

  return {
    dias: completas.length,
    diasComparables: comparables.length,
    media: Math.round(media(totales)),
    errorMedio: Math.round(media(errores.map((e) => e.error)) * 10) / 10,
    enElClavo: errores.filter((e) => e.error === 0).length,
    pistasPorEvento:
      Math.round(media(eventos.map((e) => pistasUsadas(e.intentos, e.resuelto))) * 10) / 10,
    tramos: [0, 100, 200, 300, 400].map((desde) => {
      const hasta = desde === 400 ? 500 : desde + 99
      return { desde, hasta, dias: totales.filter((t) => t >= desde && t <= hasta).length }
    }),
    epocas: EPOCAS.map((epoca) => {
      const propios = errores.filter((e) => e.real >= epoca.desde && e.real <= epoca.hasta)
      return {
        nombre: epoca.nombre,
        eventos: propios.length,
        error: Math.round(media(propios.map((e) => e.error)) * 10) / 10,
      }
    }),
  }
}
