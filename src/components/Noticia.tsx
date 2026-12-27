import { useState } from 'react'
import type { MouseEvent } from 'react'
import type { EstadoEvento, EventoDiario } from '../types'
import {
  ANO_MINIMO,
  MAX_PISTAS,
  anoMaximo,
  compararIntento,
  pistasUsadas,
  rangoPosible,
  valorMaximo,
} from '../lib/puntuacion'
import { capitalizar, describirDistancia } from '../lib/presentacion'
import { Foto } from './Foto'
import { Regla } from './Regla'
import { SelectorAno } from './SelectorAno'
import styles from './Noticia.module.css'

interface Props {
  evento: EventoDiario
  estado: EstadoEvento
  onTantear: (ano: number) => void
  onPlantarse: (ano: number) => void
  onContinuar: () => void
  textoContinuar: string
}

/**
 * Una noticia en juego: foto, pie sin fechas y regla. Se puede tantear (pide
 * pista y baja lo que vale) o plantarse.
 */
export function Noticia({ evento, estado, onTantear, onPlantarse, onContinuar, textoContinuar }: Props) {
  const min = ANO_MINIMO
  const max = anoMaximo()
  const [elegido, setElegido] = useState(Math.round((min + max) / 2))

  const pistas = pistasUsadas(estado.intentos, estado.resuelto)
  const tanteos = estado.intentos.slice(0, pistas)
  const disparo = estado.resuelto ? estado.intentos[estado.intentos.length - 1] : null
  const { desde, hasta } = rangoPosible(evento.year, tanteos, min, max)
  const valor = Math.min(hasta, Math.max(desde, elegido))
  const ultimo = tanteos[tanteos.length - 1]

  // Un doble clic no debe gastar dos pistas ni plantarse sin querer.
  const unaVez = (accion: () => void) => (e: MouseEvent) => {
    if (e.detail <= 1) accion()
  }

  return (
    <article className={styles.noticia} data-resuelta={estado.resuelto || undefined}>
      <div className={styles.foto}>
        <Foto url={evento.imageUrl} />
      </div>

      <div className={styles.texto}>
        {estado.resuelto ? (
          <>
            {evento.titular && <h2 className={styles.titular}>{evento.titular}</h2>}
            <p className={styles.cuerpo}>{capitalizar(evento.texto)}</p>
            <a href={evento.wikipediaUrl} target="_blank" rel="noopener noreferrer">
              Leer en Wikipedia
            </a>
          </>
        ) : (
          <p className={styles.pie}>{capitalizar(evento.textoPista)}</p>
        )}
      </div>

      <div className={styles.jugada}>
        {estado.resuelto && disparo !== null ? (
          <div className={styles.solucion} role="status">
            <p className={styles.ano}>{evento.year}</p>
            <p className={styles.veredicto}>
              {describirDistancia(Math.abs(disparo - evento.year))}
              <strong> +{estado.score}</strong>
              <span> de {valorMaximo(pistas)}</span>
            </p>
            <button type="button" className={styles.principal} onClick={unaVez(onContinuar)}>
              {textoContinuar}
            </button>
          </div>
        ) : (
          <>
            <p className={styles.aviso} role="status">
              {ultimo === undefined
                ? '¿En qué año fue?'
                : compararIntento(evento.year, ultimo) === 'mas-antiguo'
                  ? `Es anterior a ${ultimo}`
                  : `Es posterior a ${ultimo}`}
            </p>
            <SelectorAno valor={valor} onCambio={setElegido} min={desde} max={hasta} />
            <div className={styles.botones}>
              <button type="button" className={styles.principal} onClick={unaVez(() => onPlantarse(valor))}>
                Plantarse en {valor}
                <small>vale hasta {valorMaximo(pistas)}</small>
              </button>
              {pistas < MAX_PISTAS ? (
                <button type="button" className={styles.secundario} onClick={unaVez(() => onTantear(valor))}>
                  Tantear {valor}
                  <small>da pista y deja en {valorMaximo(pistas + 1)}</small>
                </button>
              ) : (
                <p className={styles.sinPistas}>No quedan pistas</p>
              )}
            </div>
          </>
        )}
      </div>

      <div className={styles.regla}>
        <Regla
          min={min}
          max={max}
          selector={estado.resuelto ? undefined : { valor, desde, hasta, onCambio: setElegido }}
          tanteos={tanteos.map((ano) => ({ ano, real: evento.year }))}
          solucion={disparo === null ? undefined : { intento: disparo, real: evento.year }}
        />
      </div>
    </article>
  )
}
