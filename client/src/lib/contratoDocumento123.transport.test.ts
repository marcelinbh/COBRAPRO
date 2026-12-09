import { describe, expect, it } from 'vitest';
import { shouldIsolateReadOnlyQuery } from './readOnlyTransport';

describe('documento123 transporte somente query', () => {
  it('isola exatamente nova query e mantém writers/aliases no caminho original', () => {
    expect(shouldIsolateReadOnlyQuery({ type: 'query', path: 'contratos.documento123' })).toBe(true);
    for (const type of ['mutation', 'subscription'] as const)
      expect(shouldIsolateReadOnlyQuery({ type, path: 'contratos.documento123' })).toBe(false);
    for (const path of ['contratos.documento123extra', 'x.contratos.documento123', 'contratos.gerarPDF', 'contratos.byId', 'parcelas.list', 'auth.logout'])
      expect(shouldIsolateReadOnlyQuery({ type: 'query', path })).toBe(false);
  });
});
