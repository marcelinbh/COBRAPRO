// @vitest-environment node
/** PREPARADO90, NÃO EXECUTADO. Original ROOT88 integral pinado acompanha o teste.
 * Sem ENV90original, paths de workspace ou cwd. Não modifica originais88/87/86.
 * Futuro gate: compila APENAS os módulos puros allowlisted em memória, sem APP,
 * db/env/router/SQL/rede; helpers51 e leitor90 REAIS, nenhum mock de projeção. */
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';

const APP = new URL('../../', import.meta.url);
const ORIGINAL = JSON.parse(readFileSync(new URL('./parcelas90.original-fullfiles.json', import.meta.url), 'utf8')) as {
  head: string; files: Record<string, { sha256: string; mode: string; content: string }>;
};
const ORIGINAL_PINS: Record<string, string> = {
  'server/services/obrigacoes51Leitura.ts': '389be748c7ee314d4e0b77df21d53226d78adea22a840fefda24a13aa28d2a32',
  'server/services/parcelas51Leitura.ts': '0e29f0fc9206efc79893426cf6f05fc979ed45e0a9b0d1c8cb7ffdbb55869ee6',
  'server/services/emprestimosLeitura.ts': '25108e952077c1a35516c310779b3274503fa78fb41cd0987379418b97faff22',
  'server/services/businessDate.ts': '9f3328f39ea7685f073ef89eda1caabdbd1d0638a9b346433d6ec87c3fd76e3b',
  'shared/obrigacoes51.ts': '03b1495714a393d6ffa863362698065a21852bbf922c71c139cc8d96704e17ec',
  'shared/obrigacoes51Projection.ts': '4d4ead76055663cd9389101bc1c5db51e00a5f579c3e179e0b201929400339ab',
  'shared/parcelasCalendar.ts': 'acf696dd86b6fa12f6174ff3cc1a7acea15c7acb92813b238dd03328b112ed6f',
};
const infra = createRequire(new URL('package.json', APP));
const ts: typeof import('typescript') = infra('typescript');
const OLD = 'server/services/parcelas51Leitura.ts', NEW = 'server/services/parcelas90Leitura.ts';
const HELPER = 'server/services/obrigacoes51Leitura.ts', DTO = 'shared/parcelas90Leitura.ts';
const OVERRIDES = new Set([NEW, HELPER, DTO]);
const PURE = new Set([...Object.keys(ORIGINAL.files), ...OVERRIDES]);
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
function source(rel: string, candidate: boolean) {
  if (candidate && OVERRIDES.has(rel)) {
    const b = readFileSync(new URL(rel, APP), 'utf8'); // Ausência é erro, não skip.
    if (rel === HELPER) expect(b.startsWith(ORIGINAL.files[rel].content)).toBe(true);
    return b;
  }
  const p = ORIGINAL.files[rel];
  expect(p, `Fonte integral original requerida ${rel}`).toBeDefined();
  expect(p.sha256).toBe(ORIGINAL_PINS[rel]);
  expect(hash(p.content)).toBe(ORIGINAL_PINS[rel]); expect(p.mode).toBe('0644');
  return p.content;
}
/** Carrega CORPOS INTEGRAIS, sem substituir funções locais por bindings de teste.
 * Mesma realm para que verificações Object.prototype originais permaneçam reais. */
function loader(candidate: boolean) {
  const cache = new Map<string, any>();
  const load = (rel: string): any => {
    if (!PURE.has(rel)) throw Error(`Import local proibido90: ${rel}`);
    if (cache.has(rel)) return cache.get(rel);
    const result = ts.transpileModule(source(rel, candidate), { compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
    }, fileName: rel, reportDiagnostics: true });
    expect(result.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
    const module = { exports: {} as any }; cache.set(rel, module.exports);
    const requireLocal = (specifier: string) => {
      if (specifier === 'zod') return infra('zod');
      if (specifier === '@trpc/server') return { TRPCError: infra('@trpc/server').TRPCError };
      if (!specifier.startsWith('.')) throw Error(`Import externo proibido90: ${specifier}`);
      let next = path.posix.normalize(path.posix.join(rel.split('/').slice(0, -1).join('/'), specifier));
      if (!next.endsWith('.ts')) next += '.ts';
      return load(next);
    };
    new Function('require', 'module', 'exports', result.outputText)(requireLocal, module, module.exports);
    cache.set(rel, module.exports); return module.exports;
  };
  return load;
}
const oldLoad = loader(false), newLoad = loader(true);
const DAY = '2026-11-26';
const residual = () => ({ data: null, error: { code: '23514', message: '51 residual parcial ambíguo', details: null, hint: null }, status: 400 });
type Query = { table: string; fields: string; filters: [string, string, any][]; start: number; end: number; exact: unknown; orders: string[] };
type Fixture = {
  tables: Record<string, any[]>; queries: Query[]; events: any[]; rpcCalls: { cid: number; n: number }[];
  responses: Map<number, (n: number, f: Fixture) => any>;
  beforeQuery?: (q: Query, f: Fixture) => any;
  afterQuery?: (q: Query, result: any, f: Fixture) => void;
  from(table: string): any; rpc(name: string, args: any): Promise<any>;
};
const contract = (id: number, cliente_id: number, modalidade: string) => ({ id, user_id: 41, cliente_id, koletor_id: null,
  modalidade, status: 'ativo', numero_parcelas: 1, taxa_juros: '10.00', tipo_taxa: 'mensal', valor_principal: '100.00' });
const parcel = (id: number, contrato_id: number, cliente_id: number) => ({ id, user_id: 41, contrato_id, cliente_id,
  numero_parcela: 1, valor_original: '110.00', valor_pago: '0.00', valor_juros: '10.00', valor_multa: '0.00',
  saldo_residual: '0.00', data_vencimento: DAY, data_pagamento: null, status: 'pendente' });
function state(cid: number, f: Fixture) {
  const rows = f.tables.parcelas.filter(p => p.contrato_id === cid);
  const isOpen = (s: string) => ['pendente', 'parcial', 'atrasada', 'atrasado', 'vencendo_hoje'].includes(s);
  return { versao: 'obrigacoes51_v1', userId: 41, contratoId: cid,
    statusObrigacao: rows.some(p => isOpen(p.status)) ? 'ativo' : rows.some(p => p.status === 'cancelada') ? 'encerrado_por_cancelamento' : 'quitado',
    arquivado: false, obrigacaoAdicional: '0.00', parcelas: rows.map(p => ({ parcelaId: p.id, statusFinanceiroOriginal: p.status,
      statusObrigacao: isOpen(p.status) ? 'aberta' : ['paga', 'pago'].includes(p.status) ? 'paga' : p.status === 'renovada' ? 'transferida' : 'cancelada',
      obrigacaoAtual: isOpen(p.status) ? '110.00' : '0.00', componenteAdicional: '0.00', arquivada: false })) };
}
function fixture(includeA = true): Fixture {
  const tables: Record<string, any[]> = { koletores: [], contratos: [contract(25, 16, 'diario')],
    clientes: [{ id: 16, user_id: 41, nome: 'B COMPROVADO', whatsapp: 'B-CONTATO', chave_pix: null }],
    parcelas: [parcel(149, 25, 16)] };
  if (includeA) {
    tables.contratos.unshift(contract(1, 2, 'mensal'));
    tables.clientes.unshift({ id: 2, user_id: 41, nome: 'A PRIVADO', whatsapp: 'A-CONTATO', chave_pix: 'A-PIX' });
    tables.parcelas.unshift({ ...parcel(3, 1, 2), valor_original: '999999.99' });
  }
  const counts = new Map<number, number>();
  const f: Fixture = { tables, queries: [], events: [], rpcCalls: [], responses: new Map([[1, () => residual()]]),
    from(table: string) {
      const q: Query = { table, fields: '', filters: [], start: 0, end: 999, exact: undefined, orders: [] };
      const b: any = {
        select(fields: string, opts: any) { q.fields = fields; q.exact = opts?.count; return b; },
        order(key: string) { q.orders.push(key); return b; },
        async range(start: number, end: number) {
          q.start = start; q.end = end;
          f.queries.push(structuredClone(q)); f.events.push({ kind: 'REST', ...structuredClone(q) });
          const injected = f.beforeQuery?.(q, f); if (injected !== undefined) return injected;
          const rows = (tables[table] ?? []).filter(r => q.filters.every(([method, key, value]) => method === 'eq' ? r[key] === value : value.includes(r[key])))
            .sort((a, b) => { for (const k of q.orders) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1; return 0; });
          const fields = q.fields.split(',').map(s => s.trim());
          const result = { data: rows.slice(start, end + 1).map(r => Object.fromEntries(fields.filter(k => k in r).map(k => [k, r[k]]))), count: rows.length, error: null, status: 200 };
          f.afterQuery?.(q, result, f); return result;
        },
      };
      for (const method of ['eq', 'in']) b[method] = (key: string, value: any) => { q.filters.push([method, key, structuredClone(value)]); return b; };
      for (const method of ['insert', 'update', 'upsert', 'delete']) b[method] = () => { throw Error(`Write proibido90: ${method}`); };
      return b;
    },
    async rpc(name, args) {
      expect(name).toBe('rpc_estado_obrigacoes51'); expect(args.p_user_id).toBe(41);
      const cid = args.p_contrato_id, n = (counts.get(cid) ?? 0) + 1; counts.set(cid, n);
      f.rpcCalls.push({ cid, n }); f.events.push({ kind: 'RPC', cid, n });
      return f.responses.has(cid) ? f.responses.get(cid)!(n, f) : { data: state(cid, f), error: null, status: 200 };
    },
  };
  return f;
}
const oldList = (f: Fixture, filter = {}) => oldLoad(OLD).listarParcelasEfetivas51(f, 41, filter, DAY);
const newList = (f: Fixture, filter = {}) => newLoad(NEW).listarParcelasCobertura90(f, 41, filter, DAY);
function noSensitiveA(f: Fixture) {
  for (const q of f.queries.filter(q => /valor_|nome|whatsapp|chave_pix/.test(q.fields))) {
    const targets = q.table === 'clientes' ? f.tables.clientes.filter(c => c.id === 2) : q.table === 'contratos' ? f.tables.contratos.filter(c => c.id === 1) : f.tables.parcelas.filter(p => p.contrato_id === 1);
    for (const target of targets) expect(q.filters.some(([m, k, v]) => m === 'eq' ? target[k] !== v : !v.includes(target[k])), JSON.stringify(q)).toBe(true);
  }
}
function partial(r: any, valid = 1, returned = valid) {
  expect(r.version).toBe('parcelas_read_coverage90_v1'); expect(r.userId).toBe(41); expect(r.dataReferencia).toBe(DAY);
  expect(r.unavailableContracts).toEqual([{ contratoId: 1, reason: 'residual_parcial_ambiguo51', message: 'Contrato indisponível para leitura financeira; requer revisão. Não cadastre novamente a dívida.' }]);
  expect(r.coverage).toMatchObject({ scopedContracts: valid + 1, validatedContracts: valid, unavailableContracts: 1, complete: false, filterMembership: 'unknown', returnedParcelas: returned });
  expect(r.totals).toEqual({ scope: 'carteira_autorizada', state: 'unknown', global: null });
  expect(r.warning).toContain('Totais globais desconhecidos');
  expect(JSON.stringify(r)).not.toMatch(/999999|A PRIVADO|A-CONTATO|A-PIX|"parcelaId":3|"clienteId":2/);
}
beforeEach(() => { vi.stubGlobal('fetch', vi.fn(() => { throw Error('Rede proibida90'); })); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('90 fontes integrais ROOT88 e caracterização estrita preservada', () => {
  it('pins e modo originais; adição é um sufixo, exports antigos byte-exatos', () => {
    expect(ORIGINAL.head).toBe('0a53c11f82bb8ba7c5e305f3d053b660fde45c31');
    expect(Object.keys(ORIGINAL.files).sort()).toEqual(Object.keys(ORIGINAL_PINS).sort());
    for (const rel of Object.keys(ORIGINAL.files)) source(rel, false);
    const candidate = source(HELPER, true), original = source(HELPER, false);
    expect(candidate.slice(0, original.length)).toBe(original);
    expect(candidate.slice(original.length)).toContain('export async function lerProjecaoListaResidual90(');
    expect((statSync(new URL(HELPER, APP)).mode & 0o777).toString(8)).toBe('644');
  });
  it('RED causal: original ROOT88 rejeita A residual e não retorna B', async () => {
    const f = fixture(); await expect(oldList(f)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.rpcCalls).toEqual([{ cid: 1, n: 1 }]);
    expect(f.queries.some(q => q.table === 'parcelas' && q.fields === 'id, user_id, contrato_id, cliente_id' && !q.filters.some(([, k]) => k === 'user_id'))).toBe(true);
  });
  it('helper estrito do candidato continua recusando A; lista antiga não ganha tolerância90', async () => {
    const f = fixture(), m = [{ id: 3, user_id: 41, contrato_id: 1, cliente_id: 2 }];
    await expect(newLoad(HELPER).lerProjecaoVinculada51(f, 41, 1, m, async () => m)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    const legacy = fixture();
    await expect(newLoad(OLD).listarParcelasEfetivas51(legacy, 41, {}, DAY)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(legacy.rpcCalls).toEqual([{ cid: 1, n: 1 }]);
  });
});

describe('90 GREEN futuro: leitor e helpers reais, somente adapters em memória', () => {
  it('A residual estável libera SOMENTE B; seis RPC de cada lado e zero PII/dinheiro A', async () => {
    const f = fixture(), r = await newList(f); partial(r); noSensitiveA(f);
    expect(r.rows.map((p: any) => p.id)).toEqual([149]);
    expect(r.coverage).toMatchObject({ scopedParcelas: 2, validatedParcelas: 1, returnedParcelas: 1 });
    expect(f.rpcCalls.filter(c => c.cid === 1)).toHaveLength(6); expect(f.rpcCalls.filter(c => c.cid === 25)).toHaveLength(6);
  });
  it('todos recusados != vazio próprio: global desconhecido e nenhuma consulta sensível', async () => {
    const f = fixture(); f.tables.contratos.pop(); f.tables.parcelas.pop();
    const r = await newList(f); partial(r, 0, 0); expect(r.rows).toEqual([]); noSensitiveA(f);
    expect(f.queries.filter(q => /valor_|nome|whatsapp|chave_pix/.test(q.fields))).toEqual([]);
  });
  it('completo equivale DTO51 campo a campo; nunca inventa agregado; vazio legítimo completo', async () => {
    const expected = await oldList(fixture(false)), r = await newList(fixture(false));
    expect(r.rows).toEqual(expected); expect(r.coverage.complete).toBe(true); expect(r.warning).toBeNull();
    expect(r.totals).toEqual({ scope: 'carteira_autorizada', state: 'not_calculated', global: null });
    const f = fixture(false); f.tables.contratos = []; f.tables.parcelas = [];
    const empty = await newList(f); expect(empty.rows).toEqual([]); expect(empty.coverage).toEqual({ scopedContracts: 0, validatedContracts: 0, unavailableContracts: 0, scopedParcelas: 0, validatedParcelas: 0, returnedParcelas: 0, complete: true, filterMembership: 'known' });
    expect(empty.warning).toBeNull(); expect(f.rpcCalls).toEqual([]);
  });
  it.each([
    { contratoId: 25, modalidade: 'diario', arquivo: 'todos' }, { clienteId: 16 },
    { status: 'cancelada' }, { dataInicio: '2027-01-01' }, { dataFim: '2026-01-01' }, { arquivo: 'historico' }, { modalidade: 'inexistente' },
  ])('filtro %j só B após provas, não esconde A/cobertura', async filter => {
    const f = fixture(), r = await newList(f, filter); partial(r, 1, r.rows.length); noSensitiveA(f);
    expect(r.coverage.scopedParcelas).toBe(2); expect(r.coverage.validatedParcelas).toBe(1);
    const first = f.queries.find(q => q.table === 'contratos')!;
    expect(first.filters).toEqual([['eq', 'user_id', 41]]);
    for (const q of f.queries.filter(q => q.table === 'parcelas' && q.fields === 'id, user_id, contrato_id, cliente_id')) expect(q.filters.some(([, k]) => ['user_id', 'status', 'data_vencimento'].includes(k))).toBe(false);
  });
  it('snapshot dos filtros antes de await, sem alteração por caller', async () => {
    const f = fixture(), filter = { contratoId: 25 };
    f.responses.set(1, () => { filter.contratoId = 1; return residual(); });
    const r = await newList(f, filter); expect(r.rows.map((p: any) => p.id)).toEqual([149]);
  });
  it('irmãs pagas/canceladas/transferidas/arquivadas e componente adicional usam DTO51 real', async () => {
    const make = () => {
      const f = fixture(false);
      f.tables.parcelas.push({ ...parcel(150, 25, 16), numero_parcela: 2, status: 'paga', valor_pago: '110.00' },
        { ...parcel(151, 25, 16), numero_parcela: 3, status: 'cancelada' },
        { ...parcel(152, 25, 16), numero_parcela: 4, status: 'renovada' });
      f.responses.set(25, () => { const p = state(25, f); p.obrigacaoAdicional = '7.00'; p.parcelas[0].componenteAdicional = '7.00'; p.parcelas[0].obrigacaoAtual = '117.00'; p.parcelas[2].arquivada = true; return { data: p, error: null, status: 200 }; });
      return f;
    };
    const f = make(), r = await newList(f, { arquivo: 'todos' });
    expect(r.rows).toEqual(await oldList(make(), { arquivo: 'todos' })); expect(r.coverage.validatedParcelas).toBe(4);
    expect(r.rows.find((p: any) => p.id === 150)).toMatchObject({ statusObrigacao: 'paga', valorPago: '110.00' });
    expect(r.rows.find((p: any) => p.id === 151)).toMatchObject({ statusObrigacao: 'cancelada', arquivada: true });
    expect(r.rows.find((p: any) => p.id === 152)).toMatchObject({ statusObrigacao: 'transferida', status: 'renovada' });
  });
});

const fatalRpc: [string, () => any][] = [
  ['timeout', () => { throw Error('timeout'); }],
  ['42501 pinado', () => ({ data: null, error: { code: '42501', message: '51 vínculos próprios completos obrigatórios; sem saneamento' }, status: 403 })],
  ...['51 obrigação registrada ambígua', '51 valores registrados inválidos', '51 aliases/baixa registrada ambíguos', '51 residual parcial ambíguo '].map(message => [message, () => ({ ...residual(), error: { code: '23514', message } })] as [string, () => any]),
  ['catalogo', () => ({ data: null, error: { code: 'PGRST202' }, status: 404 })],
  ['status503', () => ({ ...residual(), status: 503 })], ['sem status', () => { const { status: _, ...r } = residual(); return r; }],
  ['status403', () => ({ ...residual(), status: 403 })], ['statusNaN', () => ({ ...residual(), status: NaN })],
  ['data não null', () => ({ ...residual(), data: {} })], ['success true', () => ({ ...residual(), success: true })],
  ['count0', () => ({ ...residual(), count: 0 })], ['details string', () => ({ ...residual(), error: { ...residual().error, details: 'sql detalhe' } })],
  ['hint string', () => ({ ...residual(), error: { ...residual().error, hint: 'sql hint' } })],
  ['extra envelope', () => ({ ...residual(), extra: true })], ['extra erro', () => ({ ...residual(), error: { ...residual().error, extra: true } })],
  ['symbol envelope', () => ({ ...residual(), [Symbol('x')]: 1 })],
  ['symbol erro', () => ({ ...residual(), error: { ...residual().error, [Symbol('x')]: 1 } })],
  ['prototype envelope', () => Object.assign(Object.create({ inherited: true }), residual())],
  ['prototype erro', () => ({ ...residual(), error: Object.assign(Object.create({ inherited: true }), residual().error) })],
];
describe('90 somente residual exato; todos demais erros GLOBAIS', () => {
  it.each(fatalRpc)('%s não produz placeholder ou B', async (_label, response) => {
    const f = fixture(); f.responses.set(1, response); await expect(newList(f)).rejects.toBeDefined(); noSensitiveA(f);
  });
  it('residual mínimo sem details/hint e objetos null-prototype permanecem na única allowlist', async () => {
    const f = fixture(); f.responses.set(1, () => Object.assign(Object.create(null), {
      data: null, status: 400, error: Object.assign(Object.create(null), { code: '23514', message: '51 residual parcial ambíguo' }),
    }));
    const r = await newList(f); partial(r); noSensitiveA(f);
  });
  it.each(['error', 'data', 'code', 'message'])('accessor %s não é executado', async key => {
    const f = fixture(); let calls = 0; const r = residual();
    Object.defineProperty(['code', 'message'].includes(key) ? r.error : r, key, { enumerable: true, get() { calls++; return key === 'code' ? '23514' : null; } });
    f.responses.set(1, () => r); await expect(newList(f)).rejects.toBeDefined(); expect(calls).toBe(0);
  });
  it.each(['valid', 'network', 'other23514', 'differentText'])('A segunda prova %s é fatal', async kind => {
    const f = fixture(); f.responses.set(1, n => {
      if (n === 1) return residual(); if (kind === 'network') throw Error('offline');
      if (kind === 'valid') return { data: state(1, f), error: null, status: 200 };
      return { ...residual(), error: { code: '23514', message: kind === 'other23514' ? '51 valores registrados inválidos' : '51 residual parcial ambíguo ' } };
    });
    await expect(newList(f)).rejects.toBeDefined();
  });
  it.each([3, 5, 6])('A muda na RPC tardia %i, após reconferência, invalida B inteiro', async threshold => {
    const f = fixture(); f.responses.set(1, n => n < threshold ? residual() : { data: state(1, f), error: null, status: 200 });
    await expect(newList(f)).rejects.toBeDefined();
  });
  it.each(['value', 'status', 'archive', 'residual'])('B prova %s muda após dados: não vira placeholder', async kind => {
    const f = fixture(); f.responses.set(25, n => {
      const p = state(25, f);
      if (n >= 3) {
        if (kind === 'residual') return residual();
        if (kind === 'value') p.parcelas[0].obrigacaoAtual = '111.00';
        if (kind === 'status') p.parcelas[0].statusFinanceiroOriginal = 'atrasada';
        if (kind === 'archive') p.parcelas[0].arquivada = true;
      }
      return { data: p, error: null, status: 200 };
    });
    await expect(newList(f)).rejects.toBeDefined();
  });
  it.each(['owner', 'customerMissing', 'parentCustomer', 'metadataCustomer', 'foreignSibling'])('%s fatal antes de RPC mesmo filtro B', async kind => {
    const f = fixture();
    if (kind === 'owner') f.tables.parcelas[0].user_id = 99;
    if (kind === 'customerMissing') f.tables.clientes.shift();
    if (kind === 'parentCustomer') f.tables.contratos[0].cliente_id = null;
    if (kind === 'metadataCustomer') f.tables.parcelas[0].cliente_id = 16;
    if (kind === 'foreignSibling') f.tables.parcelas.push({ ...parcel(4, 1, 2), user_id: 99, status: 'paga' });
    await expect(newList(f, { contratoId: 25 })).rejects.toBeDefined(); expect(f.rpcCalls).toEqual([]);
  });
  it.each(['koletores', 'contratos', 'clientes', 'parcelas'])('row owner inválido em %s apesar do adapter ignorar ownerfilter', async table => {
    const f = fixture(); f.beforeQuery = q => {
      if (q.table !== table) return undefined;
      const row = table === 'koletores' ? { id: 7, user_id: 41, perfil: 'admin', ativo: true } : f.tables[table][0];
      const data = Object.fromEntries(q.fields.split(',').map(k => k.trim()).map(k => [k, row[k]]));
      data.user_id = 99;
      return { data: [data], count: 1, error: null, status: 200 };
    };
    await expect(newList(f)).rejects.toBeDefined(); expect(f.rpcCalls).toEqual([]);
  });
  it.each(['duplicate', 'profile', 'timeout'])('coletor %s não alarga escopo', async kind => {
    const f = fixture(); f.tables.koletores.push({ id: 7, user_id: 41, perfil: kind === 'profile' ? 'invalido' : 'koletor', ativo: true });
    if (kind === 'duplicate') f.tables.koletores.push({ id: 8, user_id: 41, perfil: 'admin', ativo: true });
    if (kind === 'timeout') f.beforeQuery = q => { if (q.table === 'koletores') throw Error('timeout'); };
    await expect(newList(f)).rejects.toBeDefined(); expect(f.rpcCalls).toEqual([]);
  });
  it('escopo koletor corrente e nenhum orphan scan global', async () => {
    const f = fixture(); f.tables.koletores.push({ id: 7, user_id: 41, perfil: 'koletor', ativo: true });
    f.tables.contratos[0].koletor_id = 8; f.tables.contratos[1].koletor_id = 7;
    f.tables.parcelas.push({ ...parcel(900, 999, 999), user_id: 99 });
    const r = await newList(f); expect(r.coverage.scopedContracts).toBe(1); expect(r.coverage.complete).toBe(true);
    for (const q of f.queries.filter(q => q.table === 'parcelas')) expect(q.filters).toContainEqual(['in', 'contrato_id', [25]]);
  });
  it('adapter que devolve pai fora koletor é fatal, não filtrado em apresentação', async () => {
    const f = fixture(); f.tables.koletores.push({ id: 7, user_id: 41, perfil: 'koletor', ativo: true });
    f.beforeQuery = q => q.table === 'contratos' ? { data: [Object.fromEntries(q.fields.split(',').map(k => k.trim()).map(k => [k, f.tables.contratos[0][k]]))], count: 1, error: null, status: 200 } : undefined;
    await expect(newList(f)).rejects.toBeDefined(); expect(f.rpcCalls).toEqual([]);
  });
});

describe('90 paginação/envelopes REST e recursos sempre fatais', () => {
  it.each(['error', 'nullCount', 'cap', 'short', 'status503', 'extra', 'duplicate', 'wrongParent', 'missingField', 'timeout'])('REST %s nunca vira parcial', async kind => {
    const f = fixture(); f.beforeQuery = q => {
      if (q.table !== 'parcelas') return undefined;
      if (kind === 'timeout') throw Error('timeout');
      const data: any[] = [{ id: 3, user_id: 41, contrato_id: 1, cliente_id: 2 }];
      const r: any = { data, count: 1, error: null, status: 200 };
      if (kind === 'error') r.error = { code: '42501' };
      if (kind === 'nullCount') r.count = null;
      if (kind === 'cap') r.count = 20000;
      if (kind === 'short') r.count = 2;
      if (kind === 'status503') r.status = 503;
      if (kind === 'extra') r.extra = true;
      if (kind === 'duplicate') { r.data.push({ ...data[0] }); r.count = 2; }
      if (kind === 'wrongParent') data[0].contrato_id = 999;
      if (kind === 'missingField') delete data[0].user_id;
      return r;
    };
    await expect(newList(f)).rejects.toBeDefined(); expect(f.rpcCalls).toEqual([]);
  });
  it('getter em envelope/linha/array REST nunca executa', async () => {
    for (const level of ['envelope', 'row', 'array']) {
      const f = fixture(); let count = 0;
      f.beforeQuery = q => {
        if (q.table !== 'koletores') return undefined;
        const row = { id: 7, user_id: 41, perfil: 'admin', ativo: true }, data = [row];
        const r = { data, count: 1, error: null, status: 200 };
        Object.defineProperty(level === 'envelope' ? r : level === 'row' ? row : data, level === 'envelope' ? 'data' : level === 'row' ? 'id' : '0', { enumerable: true, get() { count++; return level === 'row' ? 7 : data; } });
        return r;
      };
      await expect(newList(f)).rejects.toBeDefined(); expect(count).toBe(0);
    }
  });
  function many() {
    const f = fixture(false); f.tables.parcelas = Array.from({ length: 1001 }, (_, i) => parcel(1000 + i, 25, 16)); return f;
  }
  it('1001 irmãs: páginas completas de metadados e dinheiro, nunca cap silencioso', async () => {
    const f = many(), r = await newList(f); expect(r.rows).toHaveLength(1001); expect(r.coverage.validatedParcelas).toBe(1001);
    expect(f.queries.some(q => q.table === 'parcelas' && q.start === 1000)).toBe(true);
  });
  it.each(['countChanges', 'repeatedPage', 'lateTimeout'])('página final %s rejeita TUDO', async kind => {
    const f = many(); f.beforeQuery = q => {
      if (q.table !== 'parcelas' || q.start !== 1000) return undefined;
      if (kind === 'lateTimeout') throw Error('última página');
      return { data: [{ id: 1000, user_id: 41, contrato_id: 25, cliente_id: 16 }], count: kind === 'countChanges' ? 1002 : 1001, error: null, status: 200 };
    };
    await expect(newList(f)).rejects.toBeDefined(); expect(f.rpcCalls).toEqual([]);
  });
  it.each([0, -1, 1.1, NaN, Infinity, 2147483648, '41', null])('uid %s inválido antes de I/O', async uid => {
    const f = fixture(); await expect(newLoad(NEW).listarParcelasCobertura90(f, uid, {}, DAY)).rejects.toBeDefined(); expect(f.queries).toEqual([]); expect(f.rpcCalls).toEqual([]);
  });
  it.each(['2026-02-30', '2026-1-01', '1899-12-31', 'x'])('hoje %s inválido antes de I/O', async today => {
    const f = fixture(); await expect(newLoad(NEW).listarParcelasCobertura90(f, 41, {}, today)).rejects.toBeDefined(); expect(f.queries).toEqual([]);
  });
  it('fonte ausente é erro, nunca carteira vazia', async () => {
    await expect(newLoad(NEW).listarParcelasCobertura90(null, 41, {}, DAY)).rejects.toBeDefined();
  });
  it.each([{ contratoId: 0 }, { clienteId: 2147483648 }, { arquivo: 'x' }, { dataInicio: '2026-02-30' }, { unknown: true }])('filtro malformado %j recusa antes de I/O', async filter => {
    const f = fixture(); await expect(newList(f, filter)).rejects.toBeDefined(); expect(f.queries).toEqual([]); expect(f.rpcCalls).toEqual([]);
  });
});

describe('90 snapshots próprios e mudanças observáveis globais', () => {
  it.each(['collector', 'parent', 'customer', 'addSibling', 'removeSibling', 'metadataOwner'])('mudança global tardia %s cancela B', async kind => {
    const f = fixture(); let changed = false;
    f.afterQuery = q => {
      if (changed || q.table !== 'parcelas' || !q.fields.includes('valor_original')) return;
      changed = true;
      if (kind === 'collector') f.tables.koletores.push({ id: 7, user_id: 41, perfil: 'admin', ativo: true });
      if (kind === 'parent') f.tables.contratos[0].koletor_id = 7;
      if (kind === 'customer') f.tables.clientes[0].user_id = 99;
      if (kind === 'addSibling') f.tables.parcelas.push(parcel(4, 1, 2));
      if (kind === 'removeSibling') f.tables.parcelas.shift();
      if (kind === 'metadataOwner') f.tables.parcelas[0].user_id = 99;
    };
    await expect(newList(f)).rejects.toBeDefined();
  });
  it('valor REST B muda na reconferência física sem alterar RPC: fatal, não recalcula saldo', async () => {
    const f = fixture(); let reads = 0;
    f.beforeQuery = q => { if (q.table === 'parcelas' && q.fields.includes('valor_original') && ++reads === 2) f.tables.parcelas[1].valor_pago = '7.00'; };
    await expect(newList(f)).rejects.toBeDefined();
  });
  it('mutar objeto metadata do adapter após await não troca seleção congelada', async () => {
    const f = fixture(); let captured: any;
    f.afterQuery = (q, r) => { if (!captured && q.table === 'parcelas' && q.fields === 'id, user_id, contrato_id, cliente_id') captured = r.data; };
    f.responses.set(1, () => { captured[0].cliente_id = 999; return residual(); });
    const r = await newList(f); partial(r); expect(r.rows[0].id).toBe(149);
  });
  it('helper90 copia seleção ANTES de await; mutação caller não redefine cliente provado', async () => {
    const m = [{ id: 3, user_id: 41, contrato_id: 1, cliente_id: 2 }];
    const f = fixture(); f.responses.set(1, () => { m[0].cliente_id = 16; return residual(); });
    await expect(newLoad(HELPER).lerProjecaoListaResidual90(f, 41, 1, m, async () => m)).rejects.toBeDefined();
  });
  it('omissão de irmã na RPC, falha de bijeção física e status divergente são globais', async () => {
    for (const kind of ['missingProof', 'missingPhysical', 'statusMismatch']) {
      const f = fixture(false); f.tables.parcelas.push({ ...parcel(150, 25, 16), status: 'paga', valor_pago: '110.00' });
      if (kind === 'missingProof') f.responses.set(25, () => { const p = state(25, f); p.parcelas.pop(); return { data: p, error: null, status: 200 }; });
      if (kind === 'missingPhysical') f.beforeQuery = q => q.table === 'parcelas' && q.fields.includes('valor_original') ? { data: [], count: 0, error: null, status: 200 } : undefined;
      if (kind === 'statusMismatch') f.afterQuery = (q, r) => { if (q.table === 'parcelas' && q.fields.includes('valor_original')) r.data[0].status = 'paga'; };
      await expect(newList(f)).rejects.toBeDefined();
    }
  });
  it('reordenar metadados sem mudança é aceito: comparação por ID, canonical51 financeiro real preservado', async () => {
    const f = fixture();
    f.afterQuery = (q, r) => { if (q.table === 'parcelas' && q.fields === 'id, user_id, contrato_id, cliente_id') r.data.reverse(); };
    const r = await newList(f); partial(r); expect(r.rows[0].id).toBe(149);
  });
  it('falha global terminal depois de B provado nunca publica resultado acumulado', async () => {
    const f = fixture(); let collectorReads = 0;
    f.beforeQuery = q => {
      if (q.table === 'koletores' && ++collectorReads === 4) return { data: [], count: 0, error: null, status: 503 };
    };
    await expect(newList(f)).rejects.toBeDefined(); expect(f.rpcCalls.some(c => c.cid === 25 && c.n === 6)).toBe(true);
  });
  it('reordenar parcelas na RPC falha fechado sob canonical51 real (não é igualdade de conjuntos)', async () => {
    // canonical51 preserva ordem de arrays: uma mudança de ordem na RPC é mudança
    // observável e falha fechado. Metadados REST são comparados por ID, não ordem.
    const f = fixture(false); f.tables.parcelas.push({ ...parcel(150, 25, 16), status: 'paga', valor_pago: '110.00' });
    f.responses.set(25, n => { const p = state(25, f); if (n >= 2) p.parcelas.reverse(); return { data: p, error: null, status: 200 }; });
    await expect(newList(f)).rejects.toBeDefined();
  });
});

/** ADIÇÃO FINAL02: conserva todo o prefixo01. Payload51 literal fixo, sem
 * projetor/candidato/state() como oráculo, inclusive ao alterar campos físicos. */
function paidTimestampFixture(iso: unknown, includeA = false): Fixture {
  const f = fixture(includeA);
  f.tables.parcelas.push({ ...parcel(150, 25, 16), numero_parcela: 2,
    status: 'paga', valor_pago: '110.00', data_pagamento: iso });
  const proof = {
    versao: 'obrigacoes51_v1', userId: 41, contratoId: 25, statusObrigacao: 'ativo',
    arquivado: false, obrigacaoAdicional: '0.00', parcelas: [
      { parcelaId: 149, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta',
        obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
      { parcelaId: 150, statusFinanceiroOriginal: 'paga', statusObrigacao: 'paga',
        obrigacaoAtual: '0.00', componenteAdicional: '0.00', arquivada: true },
    ],
  };
  f.responses.set(25, () => ({ data: structuredClone(proof), error: null, status: 200 }));
  return f;
}
function dto51FieldByField(actual: any[], expected: any[]) {
  expect(actual).toHaveLength(expected.length);
  expected.forEach((row, i) => {
    expect(Object.keys(actual[i]).sort()).toEqual(Object.keys(row).sort());
    for (const key of Object.keys(row)) expect(actual[i][key], `DTO51[${i}].${key}`).toEqual(row[key]);
  });
}
const FILTER_KEYS02 = ['status', 'clienteId', 'contratoId', 'dataInicio', 'dataFim', 'modalidade', 'arquivo'] as const;
const allUndefined02 = (): Record<string, any> => Object.fromEntries(FILTER_KEYS02.map(k => [k, undefined]));
const PAID_ISO02 = [
  '2026-11-26T15:20:00Z', '2026-11-26T15:20:00.123Z',
  '2026-11-26T15:20:00+00:00', '2026-11-26T23:30:00.123456-03:00',
  '2026-11-26T00:20:00+05:30', '2024-02-29T12:00:00Z',
];

describe('FINAL02 R90-01 timestamp pago real, DTO51 e provas PRÉ-filtro', () => {
  it.each(PAID_ISO02)('preserva %s byte a byte e compara TODOS os campos com o leitor51 original', async iso => {
    const f = paidTimestampFixture(iso), r = await newList(f, { arquivo: 'todos' });
    const expected = await oldList(paidTimestampFixture(iso), { arquivo: 'todos' });
    dto51FieldByField(r.rows, expected);
    expect(r.rows.map((p: any) => p.id)).toEqual([149, 150]);
    expect(r.rows.find((p: any) => p.id === 150)).toMatchObject({ dataPagamento: iso, valorPago: '110.00', statusObrigacao: 'paga', arquivada: true });
    expect(r.coverage).toMatchObject({ scopedParcelas: 2, validatedParcelas: 2, returnedParcelas: 2, complete: true });
    expect(f.rpcCalls.filter(c => c.cid === 25)).toHaveLength(6);
  });
  it.each(PAID_ISO02)('irmã paga %s só sai após provas, por status ou arquivo; A permanece indisponível', async iso => {
    for (const filter of [{ arquivo: 'operacional' }, { arquivo: 'todos', status: 'vencendo_hoje' }]) {
      const f = paidTimestampFixture(iso, true), r = await newList(f, filter);
      dto51FieldByField(r.rows, await oldList(paidTimestampFixture(iso), filter));
      partial(r, 1, 1); noSensitiveA(f);
      expect(r.rows.map((p: any) => p.id)).toEqual([149]);
      expect(r.coverage).toMatchObject({ scopedParcelas: 3, validatedParcelas: 2, returnedParcelas: 1 });
      expect(f.rpcCalls.filter(c => c.cid === 1)).toHaveLength(6);
      expect(f.rpcCalls.filter(c => c.cid === 25)).toHaveLength(6);
      const physical = f.queries.filter(q => q.table === 'parcelas' && q.fields.includes('data_pagamento'));
      expect(physical).toHaveLength(2);
      for (const q of physical) expect(q.filters).toEqual([['eq', 'user_id', 41], ['in', 'contrato_id', [25]]]);
      expect(f.tables.parcelas.find(p => p.id === 150).data_pagamento).toBe(iso);
    }
  });
  it.each([
    '2026-11-26', '2026-02-30T12:00:00Z', '2026-02-29T12:00:00Z', '1900-02-29T12:00:00Z',
    '0000-01-01T00:00:00Z', '2026-00-26T12:00:00Z', '2026-13-26T12:00:00Z',
    '2026-11-00T12:00:00Z', '2026-11-31T12:00:00Z', '2026-11-26T24:00:00Z',
    '2026-11-26T12:60:00Z', '2026-11-26T12:00:60Z', '2026-11-26T12:00:00',
    '2026-11-26T12:00:00+24:00', '2026-11-26T12:00:00-03:60', '2026-11-26T12:00:00+0300',
    '2026-11-26 12:00:00+00:00', '2026-11-26T12:00:00.Z', '2026-11-26T12:00:00.1234567Z',
    '2026-11-26T12:00:00Z\n', ' 2026-11-26T12:00:00Z', 'infinity', '', 0, undefined,
  ])('timestamp malformado %j é fatal global mesmo se a irmã seria removida', async iso => {
    const f = paidTimestampFixture(iso, true);
    await expect(newList(f, { status: 'vencendo_hoje', arquivo: 'operacional' })).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    noSensitiveA(f);
  });
  it.each(['2026-11-26T15:20:01Z', '2026-11-26T15:20:00+00:00', 'inválido'])('timestamp alterado para %s na releitura física é fatal, mesmo instante equivalente', async changed => {
    const f = paidTimestampFixture('2026-11-26T15:20:00Z', true); let physicalReads = 0;
    f.beforeQuery = q => {
      if (q.table === 'parcelas' && q.fields.includes('data_pagamento') && ++physicalReads === 2)
        f.tables.parcelas.find(p => p.id === 150).data_pagamento = changed;
    };
    await expect(newList(f, { status: 'vencendo_hoje', arquivo: 'operacional' })).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(physicalReads).toBe(2); expect(f.rpcCalls.filter(c => c.cid === 25)).toHaveLength(4); noSensitiveA(f);
  });
  it.each(['dataInicio', 'dataFim'])('filtro DATE %s não passa a aceitar timestamp', async key => {
    const f = fixture();
    await expect(newList(f, { [key]: '2026-11-26T15:20:00Z' })).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.queries).toEqual([]); expect(f.rpcCalls).toEqual([]);
  });
});

describe('FINAL02 R90-02 arrays fechados; tipos semânticos são gate FUTURO separado', () => {
  it.each(['sparse', 'extra', 'symbol', 'nonEnumerable', 'prototype', 'tooLong'])('array REST %s permanece fatal', async kind => {
    const f = fixture();
    f.beforeQuery = q => {
      if (q.table !== 'koletores') return undefined;
      const row = { id: 7, user_id: 41, perfil: 'admin', ativo: true };
      const data: any[] = kind === 'sparse' ? new Array(1) : [row];
      if (kind === 'extra') Object.defineProperty(data, 'extra', { value: undefined, enumerable: true });
      if (kind === 'symbol') Object.defineProperty(data, Symbol('x'), { value: 1 });
      if (kind === 'nonEnumerable') Object.defineProperty(data, '0', { value: row, enumerable: false });
      if (kind === 'prototype') Object.setPrototypeOf(data, null);
      if (kind === 'tooLong') data.length = 1001;
      return { data, count: kind === 'tooLong' ? 1001 : 1, error: null, status: 200 };
    };
    await expect(newList(f)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.rpcCalls).toEqual([]);
  });
  it('fronteiras 0 e 1000 linhas continuam válidas, sem novo cast de descritores', async () => {
    const empty = fixture(false); empty.tables.contratos = []; empty.tables.parcelas = [];
    expect((await newList(empty)).coverage.complete).toBe(true);
    const f = fixture(false); f.tables.parcelas = Array.from({ length: 1000 }, (_, i) => parcel(1000 + i, 25, 16));
    f.responses.set(25, () => ({ data: {
      versao: 'obrigacoes51_v1', userId: 41, contratoId: 25, statusObrigacao: 'ativo',
      arquivado: false, obrigacaoAdicional: '0.00', parcelas: [
        { parcelaId: 1000, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1001, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1002, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1003, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1004, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1005, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1006, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1007, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1008, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1009, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1010, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1011, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1012, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1013, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1014, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1015, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1016, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1017, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1018, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1019, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1020, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1021, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1022, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1023, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1024, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1025, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1026, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1027, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1028, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1029, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1030, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1031, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1032, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1033, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1034, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1035, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1036, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1037, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1038, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1039, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1040, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1041, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1042, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1043, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1044, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1045, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1046, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1047, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1048, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1049, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1050, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1051, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1052, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1053, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1054, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1055, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1056, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1057, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1058, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1059, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1060, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1061, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1062, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1063, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1064, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1065, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1066, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1067, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1068, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1069, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1070, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1071, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1072, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1073, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1074, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1075, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1076, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1077, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1078, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1079, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1080, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1081, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1082, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1083, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1084, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1085, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1086, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1087, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1088, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1089, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1090, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1091, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1092, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1093, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1094, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1095, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1096, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1097, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1098, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1099, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1100, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1101, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1102, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1103, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1104, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1105, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1106, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1107, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1108, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1109, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1110, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1111, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1112, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1113, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1114, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1115, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1116, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1117, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1118, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1119, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1120, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1121, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1122, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1123, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1124, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1125, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1126, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1127, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1128, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1129, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1130, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1131, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1132, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1133, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1134, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1135, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1136, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1137, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1138, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1139, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1140, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1141, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1142, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1143, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1144, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1145, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1146, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1147, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1148, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1149, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1150, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1151, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1152, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1153, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1154, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1155, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1156, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1157, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1158, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1159, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1160, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1161, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1162, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1163, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1164, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1165, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1166, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1167, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1168, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1169, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1170, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1171, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1172, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1173, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1174, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1175, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1176, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1177, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1178, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1179, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1180, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1181, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1182, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1183, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1184, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1185, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1186, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1187, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1188, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1189, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1190, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1191, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1192, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1193, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1194, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1195, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1196, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1197, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1198, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1199, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1200, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1201, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1202, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1203, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1204, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1205, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1206, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1207, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1208, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1209, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1210, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1211, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1212, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1213, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1214, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1215, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1216, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1217, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1218, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1219, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1220, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1221, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1222, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1223, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1224, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1225, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1226, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1227, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1228, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1229, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1230, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1231, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1232, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1233, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1234, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1235, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1236, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1237, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1238, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1239, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1240, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1241, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1242, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1243, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1244, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1245, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1246, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1247, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1248, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1249, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1250, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1251, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1252, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1253, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1254, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1255, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1256, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1257, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1258, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1259, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1260, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1261, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1262, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1263, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1264, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1265, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1266, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1267, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1268, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1269, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1270, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1271, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1272, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1273, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1274, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1275, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1276, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1277, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1278, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1279, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1280, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1281, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1282, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1283, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1284, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1285, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1286, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1287, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1288, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1289, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1290, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1291, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1292, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1293, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1294, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1295, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1296, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1297, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1298, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1299, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1300, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1301, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1302, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1303, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1304, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1305, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1306, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1307, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1308, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1309, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1310, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1311, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1312, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1313, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1314, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1315, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1316, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1317, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1318, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1319, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1320, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1321, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1322, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1323, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1324, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1325, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1326, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1327, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1328, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1329, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1330, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1331, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1332, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1333, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1334, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1335, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1336, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1337, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1338, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1339, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1340, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1341, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1342, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1343, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1344, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1345, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1346, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1347, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1348, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1349, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1350, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1351, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1352, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1353, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1354, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1355, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1356, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1357, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1358, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1359, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1360, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1361, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1362, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1363, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1364, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1365, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1366, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1367, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1368, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1369, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1370, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1371, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1372, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1373, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1374, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1375, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1376, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1377, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1378, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1379, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1380, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1381, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1382, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1383, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1384, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1385, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1386, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1387, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1388, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1389, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1390, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1391, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1392, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1393, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1394, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1395, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1396, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1397, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1398, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1399, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1400, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1401, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1402, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1403, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1404, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1405, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1406, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1407, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1408, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1409, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1410, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1411, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1412, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1413, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1414, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1415, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1416, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1417, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1418, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1419, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1420, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1421, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1422, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1423, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1424, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1425, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1426, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1427, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1428, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1429, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1430, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1431, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1432, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1433, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1434, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1435, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1436, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1437, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1438, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1439, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1440, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1441, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1442, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1443, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1444, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1445, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1446, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1447, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1448, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1449, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1450, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1451, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1452, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1453, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1454, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1455, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1456, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1457, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1458, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1459, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1460, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1461, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1462, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1463, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1464, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1465, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1466, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1467, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1468, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1469, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1470, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1471, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1472, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1473, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1474, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1475, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1476, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1477, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1478, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1479, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1480, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1481, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1482, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1483, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1484, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1485, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1486, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1487, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1488, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1489, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1490, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1491, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1492, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1493, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1494, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1495, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1496, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1497, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1498, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1499, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1500, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1501, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1502, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1503, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1504, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1505, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1506, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1507, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1508, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1509, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1510, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1511, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1512, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1513, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1514, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1515, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1516, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1517, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1518, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1519, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1520, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1521, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1522, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1523, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1524, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1525, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1526, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1527, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1528, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1529, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1530, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1531, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1532, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1533, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1534, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1535, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1536, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1537, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1538, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1539, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1540, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1541, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1542, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1543, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1544, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1545, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1546, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1547, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1548, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1549, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1550, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1551, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1552, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1553, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1554, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1555, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1556, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1557, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1558, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1559, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1560, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1561, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1562, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1563, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1564, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1565, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1566, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1567, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1568, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1569, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1570, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1571, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1572, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1573, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1574, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1575, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1576, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1577, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1578, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1579, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1580, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1581, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1582, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1583, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1584, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1585, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1586, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1587, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1588, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1589, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1590, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1591, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1592, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1593, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1594, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1595, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1596, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1597, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1598, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1599, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1600, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1601, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1602, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1603, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1604, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1605, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1606, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1607, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1608, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1609, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1610, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1611, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1612, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1613, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1614, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1615, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1616, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1617, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1618, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1619, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1620, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1621, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1622, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1623, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1624, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1625, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1626, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1627, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1628, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1629, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1630, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1631, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1632, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1633, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1634, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1635, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1636, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1637, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1638, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1639, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1640, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1641, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1642, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1643, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1644, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1645, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1646, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1647, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1648, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1649, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1650, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1651, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1652, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1653, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1654, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1655, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1656, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1657, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1658, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1659, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1660, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1661, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1662, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1663, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1664, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1665, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1666, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1667, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1668, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1669, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1670, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1671, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1672, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1673, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1674, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1675, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1676, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1677, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1678, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1679, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1680, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1681, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1682, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1683, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1684, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1685, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1686, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1687, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1688, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1689, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1690, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1691, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1692, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1693, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1694, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1695, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1696, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1697, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1698, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1699, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1700, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1701, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1702, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1703, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1704, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1705, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1706, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1707, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1708, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1709, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1710, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1711, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1712, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1713, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1714, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1715, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1716, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1717, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1718, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1719, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1720, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1721, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1722, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1723, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1724, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1725, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1726, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1727, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1728, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1729, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1730, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1731, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1732, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1733, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1734, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1735, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1736, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1737, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1738, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1739, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1740, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1741, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1742, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1743, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1744, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1745, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1746, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1747, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1748, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1749, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1750, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1751, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1752, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1753, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1754, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1755, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1756, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1757, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1758, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1759, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1760, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1761, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1762, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1763, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1764, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1765, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1766, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1767, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1768, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1769, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1770, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1771, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1772, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1773, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1774, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1775, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1776, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1777, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1778, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1779, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1780, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1781, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1782, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1783, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1784, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1785, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1786, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1787, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1788, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1789, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1790, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1791, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1792, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1793, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1794, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1795, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1796, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1797, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1798, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1799, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1800, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1801, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1802, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1803, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1804, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1805, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1806, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1807, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1808, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1809, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1810, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1811, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1812, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1813, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1814, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1815, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1816, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1817, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1818, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1819, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1820, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1821, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1822, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1823, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1824, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1825, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1826, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1827, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1828, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1829, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1830, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1831, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1832, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1833, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1834, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1835, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1836, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1837, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1838, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1839, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1840, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1841, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1842, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1843, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1844, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1845, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1846, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1847, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1848, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1849, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1850, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1851, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1852, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1853, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1854, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1855, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1856, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1857, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1858, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1859, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1860, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1861, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1862, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1863, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1864, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1865, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1866, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1867, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1868, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1869, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1870, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1871, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1872, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1873, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1874, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1875, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1876, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1877, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1878, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1879, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1880, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1881, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1882, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1883, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1884, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1885, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1886, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1887, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1888, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1889, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1890, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1891, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1892, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1893, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1894, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1895, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1896, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1897, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1898, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1899, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1900, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1901, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1902, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1903, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1904, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1905, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1906, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1907, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1908, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1909, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1910, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1911, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1912, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1913, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1914, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1915, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1916, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1917, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1918, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1919, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1920, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1921, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1922, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1923, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1924, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1925, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1926, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1927, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1928, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1929, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1930, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1931, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1932, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1933, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1934, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1935, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1936, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1937, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1938, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1939, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1940, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1941, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1942, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1943, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1944, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1945, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1946, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1947, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1948, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1949, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1950, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1951, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1952, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1953, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1954, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1955, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1956, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1957, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1958, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1959, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1960, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1961, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1962, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1963, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1964, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1965, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1966, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1967, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1968, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1969, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1970, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1971, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1972, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1973, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1974, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1975, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1976, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1977, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1978, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1979, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1980, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1981, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1982, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1983, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1984, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1985, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1986, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1987, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1988, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1989, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1990, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1991, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1992, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1993, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1994, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1995, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1996, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1997, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1998, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
        { parcelaId: 1999, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false },
      ],
    }, error: null, status: 200 }));
    const r = await newList(f); expect(r.rows).toHaveLength(1000);
    expect(r.coverage.validatedParcelas).toBe(1000);
  });
});

describe('FINAL02 R90-03 undefined próprio equivale à ausência antes de await', () => {
  it.each(FILTER_KEYS02)('%s undefined próprio: DTO51 original, cobertura B e placeholder A iguais à ausência', async key => {
    const filter = Object.freeze({ [key]: undefined });
    expect(Object.hasOwn(filter, key)).toBe(true);
    const oldAbsent = await oldList(paidTimestampFixture(PAID_ISO02[0]));
    dto51FieldByField(await oldList(paidTimestampFixture(PAID_ISO02[0]), filter), oldAbsent);
    const complete = await newList(paidTimestampFixture(PAID_ISO02[0]), filter);
    dto51FieldByField(complete.rows, oldAbsent); expect(complete.rows.map((p: any) => p.id)).toEqual([149]);
    const absentFixture = paidTimestampFixture(PAID_ISO02[0], true), ownFixture = paidTimestampFixture(PAID_ISO02[0], true);
    const absent = await newList(absentFixture), own = await newList(ownFixture, filter);
    expect(own).toEqual(absent); partial(own); noSensitiveA(ownFixture);
    expect(own.coverage).toMatchObject({ scopedParcelas: 3, validatedParcelas: 2, returnedParcelas: 1 });
    expect(ownFixture.queries).toEqual(absentFixture.queries); expect(ownFixture.rpcCalls).toEqual(absentFixture.rpcCalls);
    expect(Object.hasOwn(filter, key)).toBe(true); expect(filter[key]).toBeUndefined();
  });
  it.each([
    { status: undefined, modalidade: undefined, contratoId: undefined, arquivo: 'operacional' },
    allUndefined02(),
  ])('objeto semelhante ROOT88/todos undefined %j conserva default e entrada imutável', async filter => {
    const originalDescriptors = Object.getOwnPropertyDescriptors(filter);
    Object.freeze(filter); const frozenDescriptors = Object.getOwnPropertyDescriptors(filter);
    const f = paidTimestampFixture(PAID_ISO02[0], true), r = await newList(f, filter);
    expect(r).toEqual(await newList(paidTimestampFixture(PAID_ISO02[0], true)));
    dto51FieldByField(r.rows, await oldList(paidTimestampFixture(PAID_ISO02[0]), filter));
    partial(r); noSensitiveA(f);
    expect(Object.keys(filter)).toEqual(Object.keys(originalDescriptors));
    expect(Object.getOwnPropertyDescriptors(filter)).toEqual(frozenDescriptors);
  });
  it.each([...FILTER_KEYS02, 'todos'] as const)('mutação de %s originalmente undefined no primeiro await não troca filtro copiado', async key => {
    const filter: Record<string, any> = key === 'todos' ? allUndefined02() : { [key]: undefined };
    const before = paidTimestampFixture(PAID_ISO02[0], true);
    const expected = await newList(before);
    const f = paidTimestampFixture(PAID_ISO02[0], true); let mutated = false;
    f.afterQuery = q => {
      if (mutated || q.table !== 'koletores') return;
      mutated = true;
      const changes: Record<string, any> = { status: 'cancelada', clienteId: 2, contratoId: 1,
        dataInicio: '2027-01-01', dataFim: '2026-01-01', modalidade: 'inexistente', arquivo: 'historico' };
      for (const changed of key === 'todos' ? FILTER_KEYS02 : [key]) filter[changed] = changes[changed];
      // Também extras posteriores são caller-only; a cópia pré-await já foi fechada.
      filter.extraDepoisAwait = true;
    };
    const r = await newList(f, filter); expect(mutated).toBe(true); expect(r).toEqual(expected);
    expect(f.queries).toEqual(before.queries); expect(f.rpcCalls).toEqual(before.rpcCalls); partial(r); noSensitiveA(f);
  });
  it.each(FILTER_KEYS02)('%s null/accessor ainda rejeita antes de I/O e nunca chama getter', async key => {
    const nullFixture = fixture();
    await expect(newList(nullFixture, { [key]: null })).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(nullFixture.queries).toEqual([]); expect(nullFixture.rpcCalls).toEqual([]);
    const accessorFixture = fixture(); let getterCalls = 0;
    const filter = Object.defineProperty({}, key, { enumerable: true, get() { getterCalls++; return undefined; } });
    await expect(newList(accessorFixture, filter)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(getterCalls).toBe(0); expect(accessorFixture.queries).toEqual([]); expect(accessorFixture.rpcCalls).toEqual([]);
  });
  it.each([{ unknown: undefined }, { ...allUndefined02(), unknown: undefined }, { ...allUndefined02(), [Symbol('x')]: undefined }])('extras undefined %j não viram ausência permitida', async filter => {
    const f = fixture(); await expect(newList(f, filter)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.queries).toEqual([]); expect(f.rpcCalls).toEqual([]);
  });
});
