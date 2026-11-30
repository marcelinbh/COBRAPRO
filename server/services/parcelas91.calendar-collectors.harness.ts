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


export { fixture, newList, newLoad, source, ORIGINAL_PINS, DAY, residual, parcel, noSensitiveA };
