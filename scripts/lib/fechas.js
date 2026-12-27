export function formatearFecha(fecha) {
  const mm = String(fecha.getMonth() + 1).padStart(2, '0')
  const dd = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${mm}-${dd}`
}

export function leerFecha(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    throw new Error(`Fecha inválida: "${texto}". Formato esperado: YYYY-MM-DD`)
  }
  const [ano, mes, dia] = texto.split('-').map(Number)
  return new Date(ano, mes - 1, dia)
}

/** `dias` fechas consecutivas desde `inicio`. */
export function rango(inicio, dias) {
  return Array.from(
    { length: dias },
    (_, i) => new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i),
  )
}

/** "script.js 2026-07-01 --dias 4 --forzar" */
export function leerArgumentos(args) {
  const i = args.indexOf('--dias')
  const dias = i === -1 ? 1 : Number(args[i + 1])
  if (!Number.isInteger(dias) || dias < 1) throw new Error('--dias necesita un número mayor que 0')
  const texto = args.find((a, n) => !a.startsWith('--') && (i === -1 || n !== i + 1))
  return { inicio: texto ? leerFecha(texto) : new Date(), dias, forzar: args.includes('--forzar') }
}
