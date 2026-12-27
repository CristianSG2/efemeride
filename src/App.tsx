import { useEffect, useState } from 'react'
import type { PackDiario } from './types'
import { cargarPack } from './lib/datos'
import { formatearFechaLarga, hoyISO } from './lib/fechas'
import { vistaDesdeHash } from './lib/rutas'
import type { Vista } from './lib/rutas'
import { PantallaJuego } from './components/PantallaJuego'
import { Archivo } from './components/Archivo'
import { Estadisticas } from './components/Estadisticas'

export default function App() {
  const [vista, setVista] = useState<Vista>(vistaDesdeHash)
  const [cargado, setCargado] = useState<{ fecha: string; pack: PackDiario | null } | null>(null)

  useEffect(() => {
    const alCambiar = () => setVista(vistaDesdeHash())
    window.addEventListener('hashchange', alCambiar)
    return () => window.removeEventListener('hashchange', alCambiar)
  }, [])

  const hoy = hoyISO()
  const fecha = vista.tipo === 'juego' ? (vista.fecha ?? hoy) : null
  // Puede haber packs preparados con antelación: no se abren antes de su día.
  const futura = fecha !== null && fecha > hoy

  useEffect(() => {
    if (!fecha || futura) return
    let vigente = true
    cargarPack(fecha).then((pack) => vigente && setCargado({ fecha, pack }))
    return () => {
      vigente = false
    }
  }, [fecha, futura])

  const pack = cargado && cargado.fecha === fecha ? cargado.pack : undefined
  const esHoy = fecha === hoy

  return (
    <main>
      <header className="mancheta">
        <div>
          <h1>
            <a href="#/">Efeméride Diaria</a>
          </h1>
          <p>{formatearFechaLarga(fecha ?? hoy)}</p>
        </div>
        <nav aria-label="Secciones">
          <a href="#/" aria-current={esHoy ? 'page' : undefined}>
            Hoy
          </a>
          <a href="#/archivo" aria-current={vista.tipo === 'archivo' ? 'page' : undefined}>
            Archivo
          </a>
          <a href="#/estadisticas" aria-current={vista.tipo === 'estadisticas' ? 'page' : undefined}>
            Estadísticas
          </a>
        </nav>
      </header>

      {vista.tipo === 'archivo' ? (
        <Archivo />
      ) : vista.tipo === 'estadisticas' ? (
        <Estadisticas />
      ) : futura ? (
        <p className="vacio">Esa edición todavía no ha salido.</p>
      ) : pack === undefined ? null : pack ? (
        <PantallaJuego key={pack.date} pack={pack} esHoy={esHoy} />
      ) : (
        <p className="vacio">
          {esHoy ? 'La edición de hoy todavía no está lista. Vuelve en un rato.' : 'No hay edición para este día.'}
        </p>
      )}
    </main>
  )
}
