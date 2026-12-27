import { useRef, useState } from 'react'
import { ampliarThumbnail } from '../lib/datos'
import styles from './Foto.module.css'

/** Foto de la noticia, sin recortes y ampliable para mirarla entre dos. */
export function Foto({ url }: { url: string }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  // Wikimedia no amplía más allá del original: se prueba de mayor a menor.
  const [fallos, setFallos] = useState(0)
  const opciones = [ampliarThumbnail(url), ampliarThumbnail(url, 500), url]
  const src = opciones[Math.min(fallos, opciones.length - 1)]

  return (
    <figure className={styles.marco}>
      <button type="button" className={styles.boton} onClick={() => dialogo.current?.showModal()} aria-label="Ampliar la foto">
        <img className={styles.foto} src={src} onError={() => setFallos((n) => n + 1)} alt="Fotografía de la noticia" />
      </button>
      <dialog ref={dialogo} className={styles.lupa} onClick={() => dialogo.current?.close()}>
        <img src={src} alt="Fotografía de la noticia ampliada" />
      </dialog>
    </figure>
  )
}
