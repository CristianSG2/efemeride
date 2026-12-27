import { useState } from 'react'
import type { EstadoPartida, PackDiario } from '../types'
import { ANO_MINIMO, SCORE_MAXIMO_EVENTO, anoMaximo, pistasUsadas } from '../lib/puntuacion'
import { copiarAlPortapapeles, generarTextoCompartir } from '../lib/compartir'
import { capitalizar, describirDistancia } from '../lib/presentacion'
import { Regla } from './Regla'
import styles from './ResumenDia.module.css'

interface Props {
  pack: PackDiario
  estado: EstadoPartida
  scoreTotal: number
  esNuevoRecord: boolean
  record: number
  racha: number
  esHoy: boolean
}

/** La portada del día: total, las cinco noticias sobre la regla y compartir. */
export function ResumenDia({ pack, estado, scoreTotal, esNuevoRecord, record, racha, esHoy }: Props) {
  const [copiado, setCopiado] = useState(false)
  const scoreMaximo = pack.events.length * SCORE_MAXIMO_EVENTO
  const reglasNuevas = estado.version === 2

  const filas = pack.events.map((evento, i) => {
    const e = estado.eventos[i]
    const disparo = e.intentos[e.intentos.length - 1]
    return {
      evento,
      numero: i + 1,
      disparo,
      score: e.score ?? 0,
      pistas: reglasNuevas ? pistasUsadas(e.intentos, true) : 0,
    }
  })

  const compartir = async () => {
    const texto = generarTextoCompartir(pack.date, filas, scoreTotal, scoreMaximo)
    if (await copiarAlPortapapeles(texto)) {
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    }
  }

  return (
    <section className={styles.resumen}>
      <div className={styles.cabecera}>
        <p className={styles.score}>
          {scoreTotal}
          <span> de {scoreMaximo}</span>
        </p>
        <div>
          {esHoy ? (
            <>
              {esNuevoRecord && <p className={styles.nuevoRecord}>Nuevo récord</p>}
              <dl className={styles.estadisticas}>
                <div>
                  <dt>Racha</dt>
                  <dd>
                    {racha} {racha === 1 ? 'día' : 'días'}
                  </dd>
                </div>
                <div>
                  <dt>Récord</dt>
                  <dd>{record}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className={styles.notaArchivo}>Edición de archivo: no cuenta para la racha ni el récord.</p>
          )}
        </div>
        <button type="button" className={styles.compartir} onClick={compartir}>
          {copiado ? 'Resultado copiado' : 'Copiar resultado'}
        </button>
      </div>

      <Regla
        min={ANO_MINIMO}
        max={anoMaximo()}
        marcas={filas.map((f) => ({ numero: f.numero, real: f.evento.year, intento: f.disparo }))}
      />

      <ol className={styles.noticias}>
        {filas.map(({ evento, numero, disparo, score, pistas }) => (
          <li key={evento.id}>
            <img src={evento.imageUrl} alt="" loading="lazy" />
            <div className={styles.cuerpo}>
              <h3>
                <span className={styles.numero}>{numero}</span>
                <span className={styles.ano}>{evento.year}</span>
                {evento.titular && <span className={styles.titular}>{evento.titular}</span>}
              </h3>
              <p>
                <a href={evento.wikipediaUrl} target="_blank" rel="noopener noreferrer">
                  {capitalizar(evento.texto)}
                </a>
              </p>
              <p className={styles.tiro}>
                {describirDistancia(Math.abs(disparo - evento.year))} ({disparo})
                {pistas > 0 && `, con ${pistas} ${pistas === 1 ? 'pista' : 'pistas'}`}
              </p>
            </div>
            <strong className={styles.puntos}>+{score}</strong>
          </li>
        ))}
      </ol>
    </section>
  )
}
