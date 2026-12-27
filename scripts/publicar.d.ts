import type { PackDiario } from '../src/types'

export function montarPack(
  fecha: string,
  seleccion: unknown,
  candidatos: unknown[],
  fotosUsadas: Set<string>,
): { pack: PackDiario; errores: string[] }
