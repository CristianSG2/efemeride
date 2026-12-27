/** Acceso a las APIs de Wikimedia respetando sus límites de peticiones. */

export const USER_AGENT = 'EfemerideDiaria/2.0 (juego web; https://github.com/CristianSG2/efemeride)'

const REINTENTOS = 6
const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms))

/** GET con reintentos: ante un 429 o un 5xx espera lo que indique el servidor. */
export async function pedir(url) {
  for (let intento = 1; ; intento++) {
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

const aYYYYMMDD = (d) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`

/** Visitas del último mes completo anterior a `fecha` (nunca posterior a hoy). */
export async function visitas(titulo, fecha, hoy = new Date()) {
  const referencia = fecha > hoy ? hoy : fecha
  const fin = new Date(referencia.getFullYear(), referencia.getMonth(), 0)
  const inicio = new Date(fin.getFullYear(), fin.getMonth(), 1)
  const articulo = encodeURIComponent(titulo.replace(/ /g, '_'))
  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/es.wikipedia/all-access/user/${articulo}/monthly/${aYYYYMMDD(inicio)}/${aYYYYMMDD(fin)}`
  try {
    const datos = await pedirJson(url)
    return (datos.items ?? []).reduce((total, item) => total + (item.views ?? 0), 0)
  } catch (error) {
    if (error.status === 404) return 0
    throw error
  }
}

export async function enLotes(elementos, tamano, tarea) {
  const resultados = []
  for (let i = 0; i < elementos.length; i += tamano) {
    resultados.push(...(await Promise.all(elementos.slice(i, i + tamano).map(tarea))))
  }
  return resultados
}
