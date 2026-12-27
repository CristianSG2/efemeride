import { useEffect, useState } from 'react'
import { cargarIndice } from '../lib/datos'
import { formatearFechaLarga, hoyISO, mesesDe } from '../lib/fechas'
import { clavePartida, leerJSON, totalPartida } from '../lib/progreso'
import type { EstadoPartida } from '../types'
import styles from './Archivo.module.css'

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/** Hemeroteca: un calendario por mes con las ediciones publicadas. */
export function Archivo() {
  const [fechas, setFechas] = useState<string[] | null>(null)

  useEffect(() => {
    cargarIndice().then(setFechas)
  }, [])

  if (!fechas) return null

  const hoy = hoyISO()
  const publicadas = fechas.filter((f) => f <= hoy)
  const disponibles = new Set(publicadas)

  if (publicadas.length === 0) {
    return <p className="vacio">Todavía no hay ediciones en el archivo.</p>
  }

  return (
    <section>
      <h2 className="titulo-seccion">Archivo</h2>
      <p className="nota-seccion">Jugar días pasados no cuenta para la racha ni el récord.</p>
      <div className={styles.meses}>
        {mesesDe(publicadas).map(({ clave, nombre, hueco, dias }) => (
          <div key={clave} className={styles.mes}>
            <h3>{nombre}</h3>
            <div className={styles.rejilla}>
              {DIAS_SEMANA.map((d) => (
                <span key={d} className={styles.semana} aria-hidden="true">
                  {d}
                </span>
              ))}
              {Array.from({ length: hueco }, (_, i) => (
                <span key={i} />
              ))}
              {dias.map((fecha) => {
                const dia = Number(fecha.slice(8))
                if (!disponibles.has(fecha)) {
                  return (
                    <span key={fecha} className={styles.sinPack}>
                      {dia}
                    </span>
                  )
                }
                const partida = leerJSON<EstadoPartida>(clavePartida(fecha))
                const total = partida?.completada ? totalPartida(partida) : null
                const estado = total !== null ? `${total} puntos` : partida ? 'a medias' : 'sin jugar'
                return (
                  <a
                    key={fecha}
                    className={styles.dia}
                    href={fecha === hoy ? '#/' : `#/dia/${fecha}`}
                    data-jugado={total !== null || undefined}
                    data-medias={(partida && total === null) || undefined}
                    data-hoy={fecha === hoy || undefined}
                    aria-label={`${formatearFechaLarga(fecha)}: ${estado}`}
                  >
                    <span>{dia}</span>
                    <small>{total ?? (partida ? '…' : '')}</small>
                  </a>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
