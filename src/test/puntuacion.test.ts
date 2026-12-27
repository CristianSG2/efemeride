import { describe, expect, it } from 'vitest'
import { calcularScore, compararIntento, rangoPosible } from '../lib/puntuacion'
import { barra, generarTextoCompartir } from '../lib/compartir'
import { calcularEstadisticas } from '../lib/estadisticas'
import { mesesDe } from '../lib/fechas'
import { ampliarThumbnail } from '../lib/datos'
import { capitalizar, describirDistancia } from '../lib/presentacion'
import type { EstadoPartida } from '../types'

describe('calcularScore', () => {
  it('va de 100 en el clavo a 0 a partir de 30 años', () => {
    expect(calcularScore(1969, 1969)).toBe(100)
    expect(calcularScore(1969, 1984)).toBe(50)
    expect(calcularScore(1969, 1999)).toBe(0)
    expect(calcularScore(1969, 1850)).toBe(0)
  })

  it('las pistas escalan el resultado', () => {
    expect(calcularScore(1969, 1969, 1)).toBe(70)
    expect(calcularScore(1969, 1969, 2)).toBe(40)
    expect(calcularScore(1969, 1984, 1)).toBe(35)
  })
})

describe('pistas', () => {
  it('compara en la dirección correcta', () => {
    expect(compararIntento(1969, 1980)).toBe('mas-antiguo')
    expect(compararIntento(1969, 1950)).toBe('mas-reciente')
    expect(compararIntento(1969, 1969)).toBe('acierto')
  })

  it('estrecha el tramo posible con cada tanteo', () => {
    expect(rangoPosible(1937, [1900, 1960], 1850, 2026)).toEqual({ desde: 1901, hasta: 1959 })
    expect(rangoPosible(1937, [], 1850, 2026)).toEqual({ desde: 1850, hasta: 2026 })
  })
})

describe('compartir', () => {
  it('no revela años del evento ni usa emojis', () => {
    const texto = generarTextoCompartir('2026-12-27', [{ score: 70, pistas: 1 }], 70, 500)
    expect(texto).toContain('▰▰▰▰▱ 70 (1 pista)')
    expect(texto).not.toMatch(/\p{Extended_Pictographic}/u)
    expect(barra(0)).toBe('▱▱▱▱▱')
    expect(barra(100)).toBe('▰▰▰▰▰')
  })
})

describe('estadísticas', () => {
  const partida = (date: string, version: 2 | undefined): EstadoPartida => ({
    version,
    date,
    completada: true,
    registrada: true,
    nuevoRecord: false,
    eventos: [
      { intentos: [1900], resuelto: true, score: 100, real: 1900 },
      { intentos: [1900, 1960], resuelto: true, score: 47, real: 1950 },
    ],
  })

  it('separa las partidas antiguas de las comparables', () => {
    const datos = calcularEstadisticas([partida('2026-01-01', undefined), partida('2026-01-02', 2)])
    expect(datos).toMatchObject({
      dias: 2,
      diasComparables: 1,
      media: 147,
      errorMedio: 5,
      enElClavo: 1,
      pistasPorEvento: 0.5,
    })
    expect(datos.tramos[1].dias).toBe(1)
  })
})

describe('utilidades', () => {
  it('monta los meses del más reciente al más antiguo, en semanas de lunes', () => {
    const meses = mesesDe(['2026-11-30', '2026-12-01'])
    expect(meses.map((m) => m.clave)).toEqual(['2026-12', '2026-11'])
    expect(meses[0].hueco).toBe(1) // 1 de diciembre de 2026 es martes
    expect(meses[0].dias).toHaveLength(31)
  })

  it('pide anchos estándar de Wikimedia, también en miniaturas con idioma', () => {
    expect(ampliarThumbnail('https://x/thumb/a/330px-Foto.jpg')).toBe('https://x/thumb/a/960px-Foto.jpg')
    expect(ampliarThumbnail('https://x/thumb/a/langes-330px-A.svg.png')).toBe(
      'https://x/thumb/a/langes-960px-A.svg.png',
    )
  })

  it('presenta textos y distancias', () => {
    expect(capitalizar('en Lima se inaugura')).toBe('En Lima se inaugura')
    expect(describirDistancia(0)).toBe('En el clavo')
    expect(describirDistancia(1)).toBe('A un año')
  })
})
