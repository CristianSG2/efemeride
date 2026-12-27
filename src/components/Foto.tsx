import { useRef, useState } from 'react'
import { ampliarThumbnail } from '../lib/datos'
import styles from './Foto.module.css'

/** Foto de la noticia, sin recortes y ampliable para mirarla entre dos. */
export function Foto({ url }: { url: string }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  // Si la versión ampliada falla (original más pequeño), se usa la del pack.
  const [fallida, setFallida] = useState(false)
  const src = fallida ? url : ampliarThumbnail(url)

  return (
    <figure className={styles.marco}>
      <button type="button" className={styles.boton} onClick={() => dialogo.current?.showModal()} aria-label="Ampliar la foto">
        <img className={styles.foto} src={src} onError={() => setFallida(true)} alt="Fotografía de la noticia" />
      </button>
      <dialog ref={dialogo} className={styles.lupa} onClick={() => dialogo.current?.close()}>
        <img src={src} alt="Fotografía de la noticia ampliada" />
      </dialog>
    </figure>
  )
}
