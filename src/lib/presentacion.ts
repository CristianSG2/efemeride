export function describirDistancia(anos: number): string {
  if (anos === 0) return 'En el clavo'
  return anos === 1 ? 'A un año' : `A ${anos} años`
}

/** La efeméride de Wikipedia sigue a "1974:", así que suele empezar en minúscula. */
export function capitalizar(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es-ES') + texto.slice(1)
}
