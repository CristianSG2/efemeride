import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { usePartidaDiaria } from '../hooks/usePartidaDiaria'
import { vistaDesdeHash } from '../lib/rutas'
import { formatearISO, hoyISO } from '../lib/fechas'
import type { PackDiario } from '../types'

const ANOS = [1900, 1950, 1970, 1990, 2010]

function packDe(fecha: string): PackDiario {
  return {
    date: fecha,
    events: ANOS.map((year, i) => ({
      id: `evento-${i}`,
      year,
      texto: `Evento de prueba ${i}`,
      textoPista: `Evento de prueba ${i}`,
      imageUrl: 'https://example.test/foto.jpg',
      wikipediaUrl: 'https://es.wikipedia.org/wiki/Prueba',
    })),
  }
}

function diasAtras(n: number): string {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() - n)
  return formatearISO(fecha)
}

const guardado = (clave: string) => JSON.parse(localStorage.getItem(clave) ?? 'null')
const sembrar = (clave: string, valor: unknown) => localStorage.setItem(clave, JSON.stringify(valor))

type Hook = { current: ReturnType<typeof usePartidaDiaria> }

function completarPack(result: Hook) {
  for (const ano of ANOS) act(() => result.current.plantarse(ano))
}

const jugar = (fecha = hoyISO(), esHoy = true) => {
  const pack = packDe(fecha)
  return renderHook(() => usePartidaDiaria(pack, esHoy))
}

beforeEach(() => {
  localStorage.clear()
})

describe('tantear y plantarse', () => {
  it('tantear gasta una pista sin resolver y se guarda', () => {
    const { result } = jugar()
    act(() => result.current.tantear(1880))

    expect(result.current.estado.eventos[0]).toMatchObject({ intentos: [1880], resuelto: false })
    expect(guardado(`efemeride:partida:${hoyISO()}`).eventos[0].intentos).toEqual([1880])
  })

  it('plantarse a la primera puntúa sobre 100', () => {
    const { result } = jugar()
    act(() => result.current.plantarse(1903))

    expect(result.current.estado.eventos[0]).toMatchObject({ resuelto: true, score: 90, real: 1900 })
    expect(result.current.eventoActualIndex).toBe(1)
  })

  it('cada pista rebaja lo que vale el disparo', () => {
    const { result } = jugar()
    act(() => result.current.tantear(1880))
    act(() => result.current.plantarse(1900))
    expect(result.current.estado.eventos[0].score).toBe(70)

    act(() => result.current.tantear(1900))
    act(() => result.current.tantear(1980))
    act(() => result.current.plantarse(1950))
    expect(result.current.estado.eventos[1].score).toBe(40)
  })

  it('no hay tercera pista', () => {
    const { result } = jugar()
    act(() => result.current.tantear(1860))
    act(() => result.current.tantear(1870))
    act(() => result.current.tantear(1880))

    expect(result.current.estado.eventos[0].intentos).toEqual([1860, 1870])
  })

  it('tantear el año exacto resuelve con lo que estaba en juego', () => {
    const { result } = jugar()
    act(() => result.current.tantear(1880))
    act(() => result.current.tantear(1900))

    expect(result.current.estado.eventos[0]).toMatchObject({ resuelto: true, score: 70 })
  })

  it('al recargar retoma donde estaba', () => {
    const primera = jugar()
    act(() => primera.result.current.plantarse(1900))
    act(() => primera.result.current.tantear(1930))
    primera.unmount()

    const segunda = jugar()
    expect(segunda.result.current.eventoActualIndex).toBe(1)
    expect(segunda.result.current.estado.eventos[1].intentos).toEqual([1930])
    expect(segunda.result.current.scoreTotal).toBe(100)
  })
})

describe('racha y récord', () => {
  it('completar hoy inaugura racha y récord', () => {
    const { result } = jugar()
    completarPack(result)

    expect(result.current.scoreTotal).toBe(500)
    expect(result.current.esNuevoRecord).toBe(true)
    expect(guardado('efemeride:progreso')).toMatchObject({
      version: 2,
      record: 500,
      racha: 1,
      mejorRacha: 1,
      ultimoDiaJugado: hoyISO(),
    })
  })

  it('conserva la racha de las reglas antiguas y aparta su récord', () => {
    sembrar('efemeride:progreso', { record: 430, racha: 40, ultimoDiaJugado: diasAtras(1) })
    const { result } = jugar()
    expect(result.current.racha).toBe(40)
    completarPack(result)

    expect(guardado('efemeride:progreso')).toMatchObject({
      racha: 41,
      mejorRacha: 41,
      record: 500,
      recordAnterior: 430,
    })
  })

  it('una racha rota se muestra a cero y vuelve a empezar en 1', () => {
    sembrar('efemeride:progreso', { record: 300, racha: 7, ultimoDiaJugado: diasAtras(3) })
    const { result } = jugar()
    expect(result.current.racha).toBe(0)
    completarPack(result)

    expect(result.current.racha).toBe(1)
    expect(guardado('efemeride:progreso').mejorRacha).toBe(7)
  })

  it('las partidas de archivo no tocan el progreso', () => {
    const progreso = { record: 300, racha: 3, ultimoDiaJugado: diasAtras(1) }
    sembrar('efemeride:progreso', progreso)
    const { result } = jugar(diasAtras(5), false)
    completarPack(result)

    expect(result.current.estado.completada).toBe(true)
    expect(guardado('efemeride:progreso')).toEqual(progreso)
  })

  it('jugar después de completar no hace nada', () => {
    const { result } = jugar()
    completarPack(result)
    act(() => result.current.plantarse(1900))

    expect(result.current.racha).toBe(1)
  })
})

describe('partidas guardadas con las reglas antiguas', () => {
  const vieja = (completada: boolean) => ({
    date: hoyISO(),
    eventos: ANOS.map(() => ({ intentos: [1880, 1900], resuelto: completada, score: completada ? 50 : null })),
    completada,
    registrada: completada,
    nuevoRecord: false,
  })

  it('una terminada se conserva', () => {
    sembrar(`efemeride:partida:${hoyISO()}`, vieja(true))
    expect(jugar().result.current.scoreTotal).toBe(250)
  })

  it('una a medias se empieza de nuevo', () => {
    sembrar(`efemeride:partida:${hoyISO()}`, vieja(false))
    expect(jugar().result.current.estado.eventos[0].intentos).toEqual([])
  })
})

describe('rutas', () => {
  it('reconoce día, archivo, estadísticas y raíz', () => {
    window.location.hash = '#/dia/2026-07-02'
    expect(vistaDesdeHash()).toEqual({ tipo: 'juego', fecha: '2026-07-02' })
    window.location.hash = '#/archivo'
    expect(vistaDesdeHash()).toEqual({ tipo: 'archivo' })
    window.location.hash = '#/estadisticas'
    expect(vistaDesdeHash()).toEqual({ tipo: 'estadisticas' })
    window.location.hash = ''
    expect(vistaDesdeHash()).toEqual({ tipo: 'juego', fecha: null })
  })
})
