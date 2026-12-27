/** Acceso a las APIs de Wikimedia respetando sus límites de peticiones. */

export const USER_AGENT = 'EfemerideDiaria/2.0 (juego web; https://github.com/CristianSG2/efemeride)'

const REINTENTOS = 8
const PAUSA_MS = 1000
const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms))

// Las peticiones salen de una en una y espaciadas, aunque se lancen en paralelo.
let turno = Promise.resolve()
function pedirTurno() {
  const anterior = turno
  turno = anterior.then(() => esperar(PAUSA_MS))
  return anterior
}

/** GET con reintentos: ante un 429 o un 5xx espera lo que indique el servidor. */
export async function pedir(url) {
  for (let intento = 1; ; intento++) {
    await pedirTurno()
    const res = await fetch(url, { headers: { 'user-agent': USER_AGENT } })
    if (res.ok) return res
    const reintentable = res.status === 429 || res.status >= 500
    if (!reintentable || intento >= REINTENTOS) {
      const error = new Error(`HTTP ${res.status} en ${url}`)
      error.status = res.status
      throw error
    }
    const indicado = Number(res.headers.get('retry-after'))
    await esperar((indicado > 0 ? indicado + 1 : 2 ** intento) * 1000)
  }
}

export const pedirJson = async (url) => (await pedir(url)).json()

export async function eventosDelDia(mes, dia) {
  const feed = await pedirJson(`https://es.wikipedia.org/api/rest_v1/feed/onthisday/events/${mes}/${dia}`)
  return feed.events ?? []
}

/**
 * Visitas de los últimos 30 días de muchos artículos a la vez (50 por
 * petición). Devuelve un Map con el título tal y como se pidió.
 */
export async function visitas(titulos) {
  const totales = new Map()
  const unicos = [...new Set(titulos)]
  for (let i = 0; i < unicos.length; i += 50) {
    const lote = unicos.slice(i, i + 50)
    const porPagina = new Map()
    const alias = new Map()
    let continuacion = {}
    do {
      const parametros = new URLSearchParams({
        action: 'query',
        format: 'json',
        formatversion: '2',
        prop: 'pageviews',
        pvipdays: '30',
        redirects: '1',
        titles: lote.join('|'),
        ...continuacion,
      })
      const datos = await pedirJson(`https://es.wikipedia.org/w/api.php?${parametros}`)
      for (const { from, to } of [...(datos.query?.normalized ?? []), ...(datos.query?.redirects ?? [])]) {
        alias.set(from, to)
      }
      for (const pagina of datos.query?.pages ?? []) {
        if (!pagina.pageviews) continue
        const total = Object.values(pagina.pageviews).reduce((suma, v) => suma + (v ?? 0), 0)
        porPagina.set(pagina.title, total)
      }
      continuacion = datos.continue ?? null
    } while (continuacion)

    for (const titulo of lote) {
      let destino = titulo
      for (let salto = 0; salto < 3 && alias.has(destino); salto++) destino = alias.get(destino)
      totales.set(titulo, porPagina.get(destino) ?? 0)
    }
  }
  return totales
}
