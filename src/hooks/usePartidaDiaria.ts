import { useCallback, useEffect, useState } from 'react'
import type { EstadoEvento, EstadoPartida, PackDiario, ProgresoJugador } from '../types'
import { MAX_PISTAS, calcularScore } from '../lib/puntuacion'
import { hoyISO } from '../lib/fechas'
import {
  CLAVE_PROGRESO,
  clavePartida,
  guardarJSON,
  leerJSON,
  leerProgreso,
  rachaVigente,
  registrarDia,
  totalPartida,
} from '../lib/progreso'

function partidaNueva(pack: PackDiario): EstadoPartida {
  return {
    version: 2,
    date: pack.date,
    eventos: pack.events.map((): EstadoEvento => ({ intentos: [], resuelto: false, score: null })),
    completada: false,
    registrada: false,
    nuevoRecord: false,
  }
}

/**
 * Las partidas terminadas con las reglas antiguas se conservan tal cual; las
 * que quedaron a medias se empiezan de nuevo.
 */
function cargarPartida(pack: PackDiario): EstadoPartida {
  const guardada = leerJSON<EstadoPartida>(clavePartida(pack.date))
  const valida =
    guardada &&
    guardada.eventos.length === pack.events.length &&
    (guardada.version === 2 || guardada.completada)
  return valida ? guardada : partidaNueva(pack)
}

/**
 * Estado de la partida de un día. Solo el día real (`esHoy`) actualiza racha y
 * récord; el archivo nunca toca el progreso global.
 */
export function usePartidaDiaria(pack: PackDiario, esHoy: boolean) {
  const [estado, setEstado] = useState<EstadoPartida>(() => cargarPartida(pack))
  const [progreso, setProgreso] = useState<ProgresoJugador>(leerProgreso)

  // Por fecha y no por identidad: recrear el pack en cada render no recarga.
  useEffect(() => {
    setEstado((actual) => (actual.date === pack.date ? actual : cargarPartida(pack)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack.date])

  const jugar = useCallback(
    (ano: number, definitivo: boolean) => {
      if (estado.completada) return
      const indice = estado.eventos.findIndex((e) => !e.resuelto)
      if (indice === -1) return

      const actual = estado.eventos[indice]
      const pistas = actual.intentos.length
      const real = pack.events[indice].year
      if (!definitivo && pistas >= MAX_PISTAS) return

      const intentos = [...actual.intentos, ano]
      const resuelto = definitivo || ano === real
      const nuevoEvento: EstadoEvento = resuelto
        ? { intentos, resuelto, score: calcularScore(real, ano, pistas), real }
        : { intentos, resuelto, score: null }
      const eventos = estado.eventos.map((e, i) => (i === indice ? nuevoEvento : e))
      const completada = eventos.every((e) => e.resuelto)
      const nueva: EstadoPartida = { ...estado, eventos, completada }

      if (completada && esHoy && !estado.registrada) {
        const total = totalPartida(nueva)
        const nuevoProgreso = registrarDia(progreso, hoyISO(), total)
        nueva.registrada = true
        nueva.nuevoRecord = total > progreso.record
        setProgreso(nuevoProgreso)
        guardarJSON(CLAVE_PROGRESO, nuevoProgreso)
      }

      guardarJSON(clavePartida(pack.date), nueva)
      setEstado(nueva)
    },
    [pack, estado, progreso, esHoy],
  )

  return {
    estado,
    /** Primer evento sin resolver; -1 si la partida está completa. */
    eventoActualIndex: estado.eventos.findIndex((e) => !e.resuelto),
    tantear: useCallback((ano: number) => jugar(ano, false), [jugar]),
    plantarse: useCallback((ano: number) => jugar(ano, true), [jugar]),
    scoreTotal: totalPartida(estado),
    esNuevoRecord: estado.nuevoRecord,
    racha: rachaVigente(progreso, hoyISO()),
    record: progreso.record,
  }
}
