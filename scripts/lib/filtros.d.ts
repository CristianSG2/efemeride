export function claveImagen(url: string): string
export function esImagenInutil(url: string, anoActual?: number): boolean
export function esLugar(pagina: { description?: string }): boolean
export function destripes(texto: string): string[]
export function elegirVariados<T extends { year: number; imageUrl: string; wikipediaUrl: string }>(
  candidatos: T[],
  cuantos?: number,
): T[]
