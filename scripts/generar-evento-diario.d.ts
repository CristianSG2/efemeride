/** Declaraciones para importar el job (JS puro) desde los tests de Vitest. */
export function enmascararAnos(texto: string, anoActual?: number): string
export function aCandidato(
  evento: unknown,
  fotosUsadas: Set<string>,
  anoActual?: number,
): { id: string; year: number; imageUrl: string; wikipediaUrl: string; textoPista: string } | null
