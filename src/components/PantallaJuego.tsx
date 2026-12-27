import { useEffect, useState } from 'react'
import type { PackDiario } from '../types'
import { usePartidaDiaria } from '../hooks/usePartidaDiaria'
import { ampliarThumbnail } from '../lib/datos'
import { Noticia } from './Noticia'
import { ResumenDia } from './ResumenDia'
import styles from './PantallaJuego.module.css'

interface Props {
  pack: PackDiario
  esHoy: boolean
}

/** Muestra una noticia cada vez y cierra con la portada del día. */
export function PantallaJuego({ pack, esHoy }: Props) {
  const { estado, eventoActualIndex, tantear, plantarse, scoreTotal, esNuevoRecord, racha, record } =
    usePartidaDiaria(pack, esHoy)
  const [visible, setVisible] = useState(() => Math.max(0, eventoActualIndex))
  const [mostrarResumen, setMostrarResumen] = useState(estado.completada)

  // La foto siguiente se pide ya para que no haya espera al pasar.
  useEffect(() => {
    const siguiente = pack.events[visible + 1]
    if (siguiente) new Image().src = ampliarThumbnail(siguiente.imageUrl)
  }, [pack, visible])

  if (mostrarResumen) {
    return (
      <ResumenDia
        pack={pack}
        estado={estado}
        scoreTotal={scoreTotal}
        esNuevoRecord={esNuevoRecord}
        record={record}
        racha={racha}
        esHoy={esHoy}
      />
    )
  }

  const esUltimo = visible === pack.events.length - 1
  const continuar = () => {
    if (esUltimo) setMostrarResumen(true)
    else setVisible(visible + 1)
    window.scrollTo?.({ top: 0 })
  }

  return (
    <div>
      <div className={styles.marcador}>
        <ol aria-label="Noticias del día">
          {pack.events.map((evento, i) => (
            <li key={evento.id} aria-current={i === visible ? 'step' : undefined}>
              {estado.eventos[i].resuelto ? estado.eventos[i].score : i + 1}
            </li>
          ))}
        </ol>
        <p>
          Total <strong>{scoreTotal}</strong>
        </p>
      </div>
      <Noticia
        key={pack.events[visible].id}
        evento={pack.events[visible]}
        estado={estado.eventos[visible]}
        onTantear={tantear}
        onPlantarse={plantarse}
        onContinuar={continuar}
        textoContinuar={esUltimo ? 'Ver la portada' : 'Siguiente noticia'}
      />
    </div>
  )
}
