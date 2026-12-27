/** Reglas puras sobre eventos, imágenes y textos. Sin red ni disco. */

export const ANO_MINIMO = 1850
export const EVENTOS_POR_DIA = 5

const simplificar = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Nombre del archivo original, igual para cualquier tamaño de miniatura. */
export function claveImagen(url) {
  const nombre = url.split('?')[0].split('/').pop() ?? ''
  let limpio = nombre.replace(/^(lang[a-z-]+-)?\d+px-/, '')
  try {
    limpio = decodeURIComponent(limpio)
  } catch {
    // escapes malformados: se compara tal cual
  }
  // los SVG y TIFF se sirven con una segunda extensión añadida
  return limpio.replace(/\.(svg|tiff?)\.(png|jpg)$/i, '.$1').toLowerCase()
}

const IMAGEN_INUTIL = [
  // dibujos vectoriales: logos, mapas, diagramas
  /\.svg$/,
  /flag|bandera|coat[_ ]of[_ ]arms|escudo|seal[_ ]of|emblem|logo|logotipo/,
  /(^|[_ \-.(])(map|mapa|locator|location|orthographic)([_ \-.)]|$)|mapa[_ ]de|in[_ ]its[_ ]region/,
  // mosaicos de varias fotos: no representan nada concreto
  /montage|montaje|collage|collague|mosaic/,
]

/** true si la imagen no sirve como foto de una noticia o delata el año. */
export function esImagenInutil(url, anoActual = new Date().getFullYear()) {
  const nombre = simplificar(claveImagen(url))
  if (IMAGEN_INUTIL.some((patron) => patron.test(nombre))) return true
  for (const [digitos] of nombre.matchAll(/(?<!\d)\d{4}(?!\d)/g)) {
    const ano = Number(digitos)
    if (ano >= ANO_MINIMO && ano <= anoActual) return true
  }
  return false
}

const DESCRIPCION_DE_LUGAR =
  /^(pais|estado (soberano|de|federado|insular)|ciudad|capital|municipio|comuna|provincia|departamento|region|comunidad autonoma|continente|isla|archipielago|distrito|localidad|poblacion|pueblo|megaciudad|principal ciudad|republica|reino|territorio|entidad federativa|area metropolitana|nacion)\b/

/** true si la página es un país o ciudad: su foto es una postal, no la noticia. */
export function esLugar(pagina) {
  return DESCRIPCION_DE_LUGAR.test(simplificar(pagina.description ?? ''))
}

/** Quita del texto lo que fecha el evento: años, décadas y siglos. */
export function enmascararAnos(texto, anoActual = new Date().getFullYear()) {
  return texto
    .replace(/(?<!\d)\d{4}(?!\d)/g, (digitos) => {
      const ano = Number(digitos)
      return ano >= ANO_MINIMO && ano <= anoActual ? '▪▪▪▪' : digitos
    })
    .replace(/\b(años) (veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)\b/gi, '$1 ▪▪')
    .replace(/\b(siglo) [IVX]+\b/gi, '$1 ▪▪')
}

/** Motivos por los que un texto escrito a mano destriparía la fecha. */
export function destripes(texto) {
  const motivos = []
  if (/(?<!\d)(18[5-9]\d|19\d\d|20\d\d)(?!\d)/.test(texto)) motivos.push('contiene un año')
  if (/\bsiglo\b|\bd[eé]cada\b|\baños (veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)\b/i.test(texto))
    motivos.push('menciona un siglo o una década')
  if (/aniversario|centenario/i.test(texto)) motivos.push('menciona un aniversario')
  return motivos
}

export function epoca(ano) {
  if (ano < 1900) return 0
  if (ano < 1946) return 1
  return ano < 1990 ? 2 : 3
}

export function slugificar(texto) {
  return simplificar(texto)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Elige hasta `cuantos` candidatos (ya ordenados por interés) sin repetir
 * artículo y con un máximo de dos por época. Si no llega, relaja la época.
 */
export function elegirVariados(candidatos, cuantos = EVENTOS_POR_DIA) {
  const elegidos = []
  const caben = (c, maxPorEpoca) =>
    !elegidos.some((e) => e.wikipediaUrl === c.wikipediaUrl || claveImagen(e.imageUrl) === claveImagen(c.imageUrl)) &&
    elegidos.filter((e) => epoca(e.year) === epoca(c.year)).length < maxPorEpoca
  for (const maximo of [2, cuantos]) {
    for (const c of candidatos) {
      if (elegidos.length < cuantos && !elegidos.includes(c) && caben(c, maximo)) elegidos.push(c)
    }
  }
  return elegidos
}
