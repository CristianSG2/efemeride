/** Evento de un pack diario (data/YYYY-MM-DD.json). */
export interface EventoDiario {
  id: string
  year: number
  /** Texto original del evento; solo se muestra en la revelación. */
  texto: string
  /** Pie de foto sin fechas; visible mientras se juega. */
  textoPista: string
  imageUrl: string
  wikipediaUrl: string
  popularityScore?: number
  /** Titular de periódico, solo en packs curados. Se muestra en la revelación. */
  titular?: string
}

export interface PackDiario {
  date: string
  events: EventoDiario[]
  /** true si las fotos y textos se han revisado uno a uno. */
  curado?: boolean
}

/** Resultado de comparar un año con el real. */
export type Pista = 'acierto' | 'mas-antiguo' | 'mas-reciente'

/** Progreso sobre un evento concreto del pack. */
export interface EstadoEvento {
  /** Años probados en orden: los tanteos y, si está resuelto, el definitivo al final. */
  intentos: number[]
  resuelto: boolean
  score: number | null
  /** Año real, guardado al resolver para las estadísticas. */
  real?: number
}

/** Partida de un día. Se guarda por fecha en localStorage. */
export interface EstadoPartida {
  /** Ausente en las partidas de las reglas antiguas (3 intentos sin penalización). */
  version?: 2
  date: string
  eventos: EstadoEvento[]
  completada: boolean
  /** true si ya actualizó racha y récord (solo el día real). */
  registrada: boolean
  nuevoRecord: boolean
}

/** Progreso global, compartido entre días. */
export interface ProgresoJugador {
  version: 2
  record: number
  /** Récord conseguido con las reglas antiguas, que no es comparable. */
  recordAnterior?: number
  racha: number
  mejorRacha: number
  /** Último día real completado; el archivo no cuenta. */
  ultimoDiaJugado: string | null
}
