import { useState } from 'react'
import styles from './SelectorAno.module.css'

interface Props {
  valor: number
  onCambio: (ano: number) => void
  min: number
  max: number
}

/** Cifra grande editable con ajuste fino de un año. */
export function SelectorAno({ valor, onCambio, min, max }: Props) {
  // Mientras se teclea se permite texto a medias ("19"); al salir se ajusta.
  const [borrador, setBorrador] = useState<string | null>(null)
  const fijar = (ano: number) => {
    setBorrador(null)
    onCambio(Math.min(max, Math.max(min, ano)))
  }

  return (
    <div className={styles.selector}>
      <button type="button" className={styles.paso} onClick={() => fijar(valor - 1)} disabled={valor <= min} aria-label="Un año antes">
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        maxLength={4}
        className={styles.cifra}
        value={borrador ?? String(valor)}
        aria-label="Año"
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const texto = e.target.value.replace(/\D/g, '')
          setBorrador(texto)
          const ano = Number(texto)
          if (texto.length === 4 && ano >= min && ano <= max) onCambio(ano)
        }}
        onBlur={() => fijar(borrador ? Number(borrador) : valor)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'ArrowUp') fijar(valor + 1)
          if (e.key === 'ArrowDown') fijar(valor - 1)
        }}
      />
      <button type="button" className={styles.paso} onClick={() => fijar(valor + 1)} disabled={valor >= max} aria-label="Un año después">
        +
      </button>
    </div>
  )
}
