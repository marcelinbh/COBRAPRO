export const DATA_GENERATION_KEY131 = '__cobrapro_data_generation131';
export const DATA_GENERATION_HEADER131 = 'x-cobrapro-generation131';
export const DATA_GENERATION_RELOAD131 = 'A base foi atualizada. Recarregue esta página antes de continuar.';
export const DATA_GENERATION_MAINTENANCE131 = 'A base está temporariamente em manutenção. Recarregue esta página antes de continuar.';
export const DATA_GENERATION_UNAVAILABLE131 = 'Não foi possível confirmar a base. Recarregue esta página antes de continuar.';
export type DataGeneration131 = Readonly<{ generation: number; maintenance: boolean }>;

export function validGeneration131(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
export function parseDataGeneration131(value: unknown): DataGeneration131 {
  const data: unknown = typeof value === 'string' ? JSON.parse(value) : value;
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error(DATA_GENERATION_UNAVAILABLE131);
  const record = data as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length !== 2 || !keys.includes('generation') || !keys.includes('maintenance') ||
      !validGeneration131(record.generation) || typeof record.maintenance !== 'boolean') {
    throw Error(DATA_GENERATION_UNAVAILABLE131);
  }
  return Object.freeze({ generation: record.generation, maintenance: record.maintenance });
}
export function parseGenerationHeader131(value: unknown): number | null {
  if (typeof value !== 'string' || !/^(0|[1-9][0-9]*)$/.test(value)) return null;
  const number = Number(value);
  return validGeneration131(number) ? number : null;
}

// Exempt only these preserved account/profile operations. Authentication and owner guards still run.
export const preservedMutations131 = new Set([
  'auth.logout', 'auth.salvarIdioma',
  'perfil.update', 'perfil.salvarPix', 'perfil.uploadLogo', 'perfil.removerLogo', 'perfil.alterarSenha',
  'configuracoes.save', 'configuracoes.updateTemplate', 'onboarding.complete',
]);
// These queries look up an exact operational intent; stale absence must never authorize replay.
export const recoveryQueries131 = new Set(['vendasFinanceiro73.conferir', 'reconciliacao115.consultar']);
export function needsGeneration131(path: string, type: string): boolean {
  return type === 'mutation' ? !preservedMutations131.has(path) : recoveryQueries131.has(path);
}
export function isGenerationMessage131(value: unknown): boolean {
  return value === DATA_GENERATION_RELOAD131 || value === DATA_GENERATION_MAINTENANCE131 || value === DATA_GENERATION_UNAVAILABLE131;
}
