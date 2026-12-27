/** Fotos posibles para una noticia: del artículo o buscadas en Commons. */
import { access, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { RAIZ } from './almacen.js'
import { claveImagen, esImagenInutil, slugificar } from './filtros.js'
import { pedir, pedirJson } from './wikimedia.js'

export const CURACION = path.join(RAIZ, 'curacion')

const conAncho = (url, ancho) => url.replace(/\/((?:lang[a-z-]+-)?)\d+px-/, `/$1${ancho}px-`)
const sinHtml = (texto) => texto.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()

async function consultarImagenes(servidor, parametros) {
  const consulta = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    iiextmetadatafilter: 'ImageDescription',
    iiurlwidth: '330',
    ...parametros,
  })
  const url = `https://${servidor}/w/api.php?${consulta}`
  let datos = await pedirJson(url)
  // El buscador responde 200 con un error dentro cuando está saturado.
  for (let intento = 1; datos.error?.code === 'cirrussearch-too-busy-error' && intento < 6; intento++) {
    await new Promise((ok) => setTimeout(ok, intento * 10_000))
    datos = await pedirJson(url)
  }
  if (datos.error) throw new Error(`${datos.error.code}: ${datos.error.info}`)
  return (datos.query?.pages ?? [])
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .map((pagina) => pagina.imageinfo?.[0])
    // solo fotografías con tamaño suficiente: fuera iconos y dibujos
    .filter((info) => info?.mime === 'image/jpeg' && info.width >= 500 && info.thumburl)
    .map((info) => ({
      url: info.thumburl,
      leyenda: sinHtml(String(info.extmetadata?.ImageDescription?.value ?? '')).slice(0, 200),
    }))
}

export const fotosDelArticulo = (titulo) =>
  consultarImagenes('es.wikipedia.org', {
    redirects: '1',
    titles: titulo.replace(/_/g, ' '),
    generator: 'images',
    gimlimit: '40',
  })

export const buscarEnCommons = (texto) =>
  consultarImagenes('commons.wikimedia.org', {
    generator: 'search',
    gsrsearch: texto,
    gsrnamespace: '6',
    gsrlimit: '20',
  })

const existe = (ruta) =>
  access(ruta).then(
    () => true,
    () => false,
  )

/**
 * Descarga hasta `cuantas` fotos útiles y las añade a `candidato.fotos`. Lo ya
 * descargado en una pasada anterior se aprovecha.
 */
export async function descargarFotos(candidato, posibles, fecha, fotosUsadas, cuantas) {
  const carpeta = path.join(CURACION, 'img', fecha)
  await mkdir(carpeta, { recursive: true })
  const vistas = new Set(candidato.fotos.map((f) => claveImagen(f.url)))
  let nuevas = 0
  for (const foto of posibles) {
    if (nuevas === cuantas) break
    const clave = claveImagen(foto.url)
    if (vistas.has(clave) || fotosUsadas.has(clave) || esImagenInutil(foto.url)) continue
    vistas.add(clave)
    const archivo = path.join(carpeta, `${slugificar(clave).slice(0, 80)}.jpg`)
    if (!(await existe(archivo))) {
      try {
        const res = await pedir(conAncho(foto.url, 330))
        await writeFile(archivo, Buffer.from(await res.arrayBuffer()))
      } catch (error) {
        console.warn(`  no se pudo descargar ${clave}: ${error.message.slice(0, 120)}`)
        continue
      }
    }
    candidato.fotos.push({ ...foto, archivo: path.relative(RAIZ, archivo) })
    nuevas++
  }
  return nuevas
}
