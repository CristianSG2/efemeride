import { useEffect, useState } from 'react'
import { compararIntento } from '../lib/puntuacion'
import styles from './Regla.module.css'

export interface Marca {
  numero: number
  real: number
  intento: number
}

interface Props {
  min: number
  max: number
  /** Si hay selector: año elegido y tramo todavía posible. */
  selector?: { valor: number; desde: number; hasta: number; onCambio: (ano: number) => void }
  /** Años probados y descartados, con el año real para saber hacia dónde apuntan. */
  tanteos?: { ano: number; real: number }[]
  /** Disparo y solución de una noticia resuelta. */
  solucion?: { intento: number; real: number }
  /** Resumen del día: todas las noticias sobre la misma regla. */
  marcas?: Marca[]
}

const DECADA = 10

/** La solución sale desde el disparo y viaja hasta el año real: se ve la distancia. */
function Solucion({ intento, real, pos }: { intento: number; real: number; pos: (a: number) => number }) {
  const [llegado, setLlegado] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setLlegado(true), 60)
    return () => clearTimeout(id)
  }, [])
  const destino = llegado ? real : intento
  return (
    <>
      <span
        className={styles.distancia}
        style={{
          left: `${pos(Math.min(intento, destino))}%`,
          width: `${Math.abs(pos(destino) - pos(intento))}%`,
        }}
      />
      <span className={styles.disparo} style={{ left: `${pos(intento)}%` }} />
      <span className={styles.real} style={{ left: `${pos(destino)}%` }}>
        <span className={styles.realAno}>{real}</span>
      </span>
    </>
  )
}

/**
 * Regla de imprenta de 1850 a hoy. Sirve a la vez de selector y de memoria:
 * lo que las pistas descartan queda tachado.
 */
export function Regla({ min, max, selector, tanteos = [], solucion, marcas }: Props) {
  const pos = (ano: number) => ((ano - min) / (max - min)) * 100
  const decadas: number[] = []
  for (let a = Math.ceil(min / DECADA) * DECADA; a <= max; a += DECADA) decadas.push(a)

  return (
    <div className={styles.regla} data-marcas={marcas ? '' : undefined}>
      <div className={styles.pista}>
        {decadas.map((a) => (
          <span
            key={a}
            className={styles.decada}
            data-mayor={a % 50 === 0 || undefined}
            data-par={a % 20 === 0 || undefined}
            style={{ left: `${pos(a)}%` }}
          >
            <span>{a}</span>
          </span>
        ))}

        {selector && selector.desde > min && (
          <span className={styles.tachado} style={{ left: 0, width: `${pos(selector.desde - 0.5)}%` }} />
        )}
        {selector && selector.hasta < max && (
          <span className={styles.tachado} style={{ left: `${pos(selector.hasta + 0.5)}%`, right: 0 }} />
        )}

        {tanteos.map(({ ano, real }, i) => (
          <span
            key={ano}
            className={styles.tanteo}
            data-alto={i % 2 === 1 || undefined}
            style={{ left: `${pos(ano)}%` }}
          >
            {!solucion && (
              <span>
              {compararIntento(real, ano) === 'mas-antiguo' ? `‹ ${ano}` : `${ano} ›`}
              </span>
            )}
          </span>
        ))}

        {/* Cada noticia en su propio renglón para que los errores no se pisen. */}
        {marcas?.map((m, i) => {
          const alto = `calc(100% + ${(marcas.length - 1 - i) * 1.5 + 0.4}rem)`
          return (
            <span key={m.numero}>
              <span
                className={styles.fallo}
                style={{
                  left: `${pos(Math.min(m.real, m.intento))}%`,
                  width: `${Math.abs(pos(m.real) - pos(m.intento))}%`,
                  bottom: alto,
                }}
              />
              <span className={styles.falloFin} style={{ left: `${pos(m.intento)}%`, bottom: alto }} />
              <span
                className={styles.numero}
                style={{ left: `${pos(m.real)}%`, bottom: alto }}
                title={`Noticia ${m.numero}: fue en ${m.real}, dijisteis ${m.intento}`}
              >
                {m.numero}
              </span>
            </span>
          )
        })}

        {solucion && <Solucion {...solucion} pos={pos} />}
        {selector && <span className={styles.aguja} style={{ left: `${pos(selector.valor)}%` }} />}
      </div>

      {selector && (
        <input
          type="range"
          className={styles.entrada}
          min={min}
          max={max}
          step={1}
          value={selector.valor}
          aria-label="Deslizador de año"
          onChange={(e) =>
            selector.onCambio(Math.min(selector.hasta, Math.max(selector.desde, Number(e.target.value))))
          }
        />
      )}
    </div>
  )
}
