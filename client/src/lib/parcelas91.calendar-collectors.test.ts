// @vitest-environment node
/** PREPARADO91, NÃO EXECUTADO. Fronteiras reais/AST RO, não nova prova financeira. */
import { describe, expect, it } from 'vitest';
import { boundaries91 } from './parcelas91.calendar-collectors.harness';
import { MIXED90, FULL90, ALL_A90, EMPTY90, B90, OWNER90, TODAY90 } from './calendario90.fixture';
const PARTIAL91 = { ...MIXED90, validatedContractCollectors: [{ contratoId: 202, koletorId: 301 }] };
const FULL91 = { ...FULL90, validatedContractCollectors: [{ contratoId: 202, koletorId: 301 }] };
function validate91(data: unknown) {
  const b = boundaries91(); return [b.parcelas.coberturaPropria90(data, OWNER90), b.calendar.coberturaCalendario90(data, OWNER90, TODAY90)];
}
describe('Extensão collectors91 — estrita quando presente, ausência mantém protocolo90 v1', () => {
  it.each([MIXED90, FULL90, ALL_A90, EMPTY90])('absence mantém objeto90 sem extensão %j', data => {
    const accepted = validate91(data); expect(accepted[0]).toBe(data); expect(accepted[1]).toBe(data);
  });
  it.each([PARTIAL91, FULL91, { ...FULL91, validatedContractCollectors: [{ contratoId: 202, koletorId: null }] },
    { ...ALL_A90, validatedContractCollectors: [] }, { ...EMPTY90, validatedContractCollectors: [] }])('full/partial/null/Aall/empty aceitam campo próprio %j', data => {
    const accepted = validate91(data); expect(accepted[0]).toBe(data); expect(accepted[1]).toBe(data);
    expect(data.version).toBe('parcelas_read_coverage90_v1');
  });
  it('B zero rows pré-filtro: length é contratos B, não rows nem contratos das rows', () => {
    const data = { ...FULL91, rows: [], coverage: { ...FULL91.coverage, returnedParcelas: 0 } };
    expect(validate91(data)).toEqual([data, data]);
    const physicalZero = { ...EMPTY90, validatedContractCollectors: [{ contratoId: 333, koletorId: null }],
      coverage: { ...EMPTY90.coverage, scopedContracts: 1, validatedContracts: 1 } };
    expect(validate91(physicalZero)).toEqual([physicalZero, physicalZero]);
  });
  it('B múltiplo com zero rows secundárias, counts completos e disjoint A', () => {
    const data = { ...PARTIAL91, validatedContractCollectors: [{ contratoId: 202, koletorId: 301 }, { contratoId: 303, koletorId: null }],
      coverage: { ...PARTIAL91.coverage, scopedContracts: 3, validatedContracts: 2 } };
    expect(validate91(data)).toEqual([data, data]);
    expect(data.rows[0]).not.toHaveProperty('koletorId');
  });
  const badMetadata91: unknown[] = [undefined, null, {}, '301', 301, [],
    [{ contratoId: 202 }], [{ koletorId: 301 }], [{ contratoId: null, koletorId: 301 }],
    [{ contratoId: 0, koletorId: 301 }], [{ contratoId: -1, koletorId: 301 }],
    [{ contratoId: 2147483648, koletorId: 301 }], [{ contratoId: '202', koletorId: 301 }],
    [{ contratoId: 202, koletorId: '301' }], [{ contratoId: 202, koletorId: undefined }],
    [{ contratoId: 202, koletorId: 0 }], [{ contratoId: 202, koletorId: -1 }],
    [{ contratoId: 202, koletorId: 1.5 }], [{ contratoId: 202, koletorId: NaN }],
    [{ contratoId: 202, koletorId: Infinity }], [{ contratoId: 202, koletorId: 2147483648 }],
    [{ contratoId: 202, koletorId: 301, nome: 'não permitido' }],
    [{ contratoId: 202, koletorId: 301, userId: OWNER90 }],
    [{ contratoId: 202, koletorId: 301 }, { contratoId: 202, koletorId: null }],
    [{ contratoId: 333, koletorId: 301 }], [{ contratoId: 101, koletorId: 301 }],
    [{ contratoId: 202, koletorId: 301 }, { contratoId: 333, koletorId: null }],
  ];
  it.each(badMetadata91.map((value, i) => [i, value]))('malformed if present #%s é erro global, não compatibilidade silenciosa', (_i, value) => {
    expect(validate91({ ...PARTIAL91, validatedContractCollectors: value })).toEqual([null, null]);
  });
  it('duplicate IDs com length correto ainda recusados', () => {
    const data = { ...PARTIAL91, validatedContractCollectors: [{ contratoId: 202, koletorId: 301 }, { contratoId: 202, koletorId: null }],
      coverage: { ...PARTIAL91.coverage, scopedContracts: 3, validatedContracts: 2 } };
    expect(validate91(data)).toEqual([null, null]);
  });
  it('A disjoint com length correto, rowsB membership obrigatório, version permanece v1', () => {
    const data = { ...PARTIAL91, validatedContractCollectors: [{ contratoId: 202, koletorId: 301 }, { contratoId: 101, koletorId: null }],
      coverage: { ...PARTIAL91.coverage, scopedContracts: 3, validatedContracts: 2 } };
    expect(validate91(data)).toEqual([null, null]);
    expect(validate91({ ...PARTIAL91, rows: [{ ...B90, contratoId: 303 }] })).toEqual([null, null]);
    expect(validate91({ ...PARTIAL91, version: 'parcelas_read_coverage91_v1' })).toEqual([null, null]);
  });
  it('Aall com metadata[] é aceite parcial e nunca vazio confirmado', () => {
    const data = { ...ALL_A90, validatedContractCollectors: [], coverage: { ...ALL_A90.coverage, scopedParcelas: 0 } };
    expect(validate91(data)).toEqual([data, data]);
    expect(boundaries91().calendar.criterioCalendario90(data, 0)).toEqual({ desconhecido: true, vazioConfirmado: false, contagemGlobal: null, totalGlobal: null });
  });
  it('extensão não relaxa antigos checks owner/counts/A/rows/global/PII', () => {
    for (const bad of [{ ...PARTIAL91, userId: 42 }, { ...PARTIAL91, totals: { ...PARTIAL91.totals, global: 110 } },
      { ...PARTIAL91, coverage: { ...PARTIAL91.coverage, returnedParcelas: 2 } },
      { ...PARTIAL91, rows: [{ ...B90, contratoId: 101 }] },
      { ...PARTIAL91, unavailableContracts: [{ ...PARTIAL91.unavailableContracts[0], koletorId: 301 }] }]) {
      expect(validate91(bad)).toEqual([null, null]);
    }
  });
});
