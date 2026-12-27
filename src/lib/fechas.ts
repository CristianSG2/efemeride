/** Fecha local en formato YYYY-MM-DD. */
export function formatearISO(fecha: Date): string {
  const mm = String(fecha.getMonth() + 1).padStart(2, '0')
  const dd = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${mm}-${dd}`
}

export function hoyISO(): string {
  return formatearISO(new Date())
}

/** "2026-07-02" → "2 de julio de 2026" */
export function formatearFechaLarga(iso: string): string {
  const [ano, mes, dia] = iso.split('-').map(Number)
  return new Date(ano, mes - 1, dia).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** true si `actual` es exactamente el día siguiente a `anterior`. */
export function esDiaSiguiente(anterior: string, actual: string): boolean {
  const [ano, mes, dia] = anterior.split('-').map(Number)
  return formatearISO(new Date(ano, mes - 1, dia + 1)) === actual
}

export interface Mes {
  clave: string
  /** "diciembre de 2026" */
  nombre: string
  /** Casillas vacías antes del día 1 en una semana que empieza en lunes. */
  hueco: number
  /** Todos los días del mes en YYYY-MM-DD. */
  dias: string[]
}

/** Meses que tocan las fechas dadas, del más reciente al más antiguo. */
export function mesesDe(fechas: string[]): Mes[] {
  const claves = [...new Set(fechas.map((f) => f.slice(0, 7)))].sort().reverse()
  return claves.map((clave) => {
    const [ano, mes] = clave.split('-').map(Number)
    const primero = new Date(ano, mes - 1, 1)
    const total = new Date(ano, mes, 0).getDate()
    return {
      clave,
      nombre: primero.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }),
      hueco: (primero.getDay() + 6) % 7,
      dias: Array.from({ length: total }, (_, i) => `${clave}-${String(i + 1).padStart(2, '0')}`),
    }
  })
}
