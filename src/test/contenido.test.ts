import { describe, expect, it } from 'vitest'
import { aCandidato, enmascararAnos } from '../../scripts/generar-evento-diario'
import { montarPack } from '../../scripts/publicar'
import { claveImagen, elegirVariados, esImagenInutil, esLugar } from '../../scripts/lib/filtros'

const foto = (nombre: string) => `https://thumb.wikimedia.org/w/thumb/a/${nombre}/330px-${nombre}?utm_source=x`
const pagina = (title: string, archivo: string, description = 'batalla naval') => ({
  title,
  description,
  thumbnail: { source: foto(archivo) },
  content_urls: { desktop: { page: `https://es.wikipedia.org/wiki/${title}` } },
})

describe('fotos', () => {
  it('reconoce el mismo archivo en cualquier tamaño', () => {
    expect(claveImagen(foto('Obelisco.jpg'))).toBe('obelisco.jpg')
    expect(claveImagen('https://x/langes-330px-Mapa_del_Chaco.svg.png')).toBe('mapa_del_chaco.svg')
  })

  it.each([
    'Flag_of_Spain.png',
    'Logo_ONU.png',
    'Mapa_de_Europa.jpg',
    'Europa_map.jpg',
    'WW2Montage.PNG',
    'Diagrama.svg.png',
    'Final_de_1966.jpg',
  ])('descarta %s', (nombre) => {
    expect(esImagenInutil(foto(nombre), 2026)).toBe(true)
  })

  it('acepta una foto corriente, aunque lleve "map" dentro de una palabra', () => {
    expect(esImagenInutil(foto('Mapuche_en_asamblea.jpg'), 2026)).toBe(false)
  })

  it('distingue los lugares por su descripción', () => {
    expect(esLugar({ description: 'país de América del Sur' })).toBe(true)
    expect(esLugar({ description: 'capital de Argentina' })).toBe(true)
    expect(esLugar({ description: 'guerra entre Bolivia y Paraguay' })).toBe(false)
  })
})

describe('candidato automático', () => {
  const evento = {
    year: 1966,
    text: 'en Londres se juega la final de 1966',
    pages: [pagina('Londres', 'Skyline.jpg', 'capital del Reino Unido'), pagina('Final', 'Partido.jpg')],
  }

  it('salta la postal de la ciudad y usa la foto del suceso', () => {
    expect(aCandidato(evento, new Set(), 2026)?.imageUrl).toBe(foto('Partido.jpg'))
  })

  it('no repite una foto ya publicada', () => {
    expect(aCandidato(evento, new Set(['partido.jpg']), 2026)).toBeNull()
  })

  it('enmascara también décadas y siglos', () => {
    expect(enmascararAnos('en los años ochenta del siglo XX, en 1984', 2026)).toBe(
      'en los años ▪▪ del siglo ▪▪, en ▪▪▪▪',
    )
  })

  it('reparte épocas antes de repetir', () => {
    const c = (year: number) => ({ year, imageUrl: foto(`${year}.jpg`), wikipediaUrl: String(year) })
    const elegidos = elegirVariados([1991, 1992, 1993, 1994, 1900, 1870, 1950].map(c))
    expect(elegidos.map((e) => e.year)).toEqual([1991, 1992, 1900, 1870, 1950])
  })
})

describe('publicar una selección curada', () => {
  const candidatos = [1870, 1920, 1960, 1995, 2005].map((year) => ({
    id: `n-${year}`,
    year,
    texto: `texto de ${year}`,
    wikipediaUrl: 'https://es.wikipedia.org/wiki/X',
    popularityScore: 1,
    fotos: [{ url: foto(`f${year}.jpg`) }],
  }))
  const seleccion = (pista: string) => ({
    events: candidatos.map((c) => ({ id: c.id, foto: 1, titular: 'Un titular', pista })),
  })

  it('monta un pack curado', () => {
    const { pack, errores } = montarPack('2027-01-01', seleccion('Una pista limpia'), candidatos, new Set())
    expect(errores).toEqual([])
    expect(pack.curado).toBe(true)
    expect(pack.events).toHaveLength(5)
  })

  it('rechaza pistas que fechan la noticia y fotos repetidas', () => {
    const { errores } = montarPack(
      '2027-01-01',
      seleccion('En los años veinte'),
      candidatos,
      new Set(['f1870.jpg']),
    )
    expect(errores).toContain('n-1870: esa foto ya ha salido')
    expect(errores).toContain('n-1870: pista menciona un siglo o una década')
  })
})
