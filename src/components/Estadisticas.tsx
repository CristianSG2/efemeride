import { useState } from 'react'
import { calcularEstadisticas } from '../lib/estadisticas'
import { hoyISO } from '../lib/fechas'
import { leerPartidas, leerProgreso, rachaVigente } from '../lib/progreso'
import styles from './Estadisticas.module.css'

const decimal = (n: number) => n.toLocaleString('es-ES')

interface Barra {
  etiqueta: string
  valor: number
  texto: string
}

/** Barras horizontales de una sola serie, con el valor escrito al lado. */
function Barras({ titulo, filas }: { titulo: string; filas: Barra[] }) {
  const tope = Math.max(1, ...filas.map((f) => f.valor))
  return (
    <section className={styles.grafico}>
      <h3>{titulo}</h3>
      <dl>
        {filas.map((f) => (
          <div key={f.etiqueta}>
            <dt>{f.etiqueta}</dt>
            <dd>
              <span className={styles.barra} style={{ width: `${(f.valor / tope) * 70}%` }} />
              {f.texto}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Historial acumulado a partir de las partidas guardadas en este navegador. */
export function Estadisticas() {
  const [datos] = useState(() => {
    const progreso = leerProgreso()
    return {
      progreso,
      racha: rachaVigente(progreso, hoyISO()),
      ...calcularEstadisticas(leerPartidas()),
    }
  })
  const { progreso, racha } = datos

  if (datos.dias === 0) {
    return (
      <p className="vacio">
        Todavía no hay partidas terminadas en este navegador. <a href="#/">Jugar la edición de hoy</a>
      </p>
    )
  }

  const cifras: [string, string][] = [
    ['Días jugados', String(datos.dias)],
    ['Racha actual', String(racha)],
    ['Mejor racha', String(progreso.mejorRacha)],
    ['Récord', String(progreso.record)],
    ['Media por día', String(datos.media)],
    ['Error medio en años', decimal(datos.errorMedio)],
    ['En el clavo', String(datos.enElClavo)],
    ['Pistas por noticia', decimal(datos.pistasPorEvento)],
  ]

  return (
    <section className={styles.estadisticas}>
      <h2 className="titulo-seccion">Estadísticas</h2>
      <p className="nota-seccion">
        {datos.diasComparables < datos.dias
          ? 'Los puntos, errores y pistas solo cuentan las partidas con las reglas nuevas.'
          : 'Guardadas en este navegador.'}
        {progreso.recordAnterior ? ` Récord con las reglas antiguas: ${progreso.recordAnterior}.` : ''}
      </p>
      <dl className={styles.cifras}>
        {cifras.map(([nombre, valor]) => (
          <div key={nombre}>
            <dt>{nombre}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      {datos.diasComparables > 0 && (
        <div className={styles.graficos}>
          <Barras
            titulo="Días según los puntos"
            filas={datos.tramos.map((t) => ({
              etiqueta: `${t.desde} a ${t.hasta}`,
              valor: t.dias,
              texto: String(t.dias),
            }))}
          />
          <Barras
            titulo="Años de error según la época (menos es mejor)"
            filas={datos.epocas.map((e) => ({
              etiqueta: e.nombre,
              valor: e.error,
              texto: e.eventos ? decimal(e.error) : 'sin datos',
            }))}
          />
        </div>
      )}
    </section>
  )
}
