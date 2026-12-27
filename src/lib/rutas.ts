export type Vista =
  | { tipo: 'juego'; fecha: string | null }
  | { tipo: 'archivo' }
  | { tipo: 'estadisticas' }

/** Rutas hash: #/archivo, #/estadisticas, #/dia/YYYY-MM-DD y la raíz es hoy. */
export function vistaDesdeHash(): Vista {
  const hash = window.location.hash
  if (hash === '#/archivo') return { tipo: 'archivo' }
  if (hash === '#/estadisticas') return { tipo: 'estadisticas' }
  const dia = hash.match(/^#\/dia\/(\d{4}-\d{2}-\d{2})$/)
  return { tipo: 'juego', fecha: dia ? dia[1] : null }
}
