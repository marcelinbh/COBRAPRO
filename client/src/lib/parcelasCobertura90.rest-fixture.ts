import { expect } from 'vitest';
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

export { DAY, fixture, parcel, state, residual };
export type { Fixture };
