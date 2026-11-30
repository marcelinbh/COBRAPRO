// @vitest-environment node
/**
 * Regressão81 do wire-schema confirmado em produção: owner TEXT e NUMERIC→TEXT
 * na projeção PostgREST. SDK real, transporte SOMENTE em memória; dados fictícios.
 * Não importa router/DB/ENV, não acessa banco e não cria histórico/pagamento.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { lerContratoHistorico78, type FonteHistorico78 } from './services/contratoHistoricoLeitura78';

const SELECT81 = 'id,user_id,contrato_id,tipo,descricao,valor_anterior::text,valor_novo::text,created_at';
const OWNER = 71, CONTRACT = 12;
const forbidden = vi.fn(() => { throw new Error('Fronteira81: sem rede externa ou escrita'); });
type Row = Record<string, unknown>;
const row = (extra: Row = {}): Row => ({
  id: 81, user_id: String(OWNER), contrato_id: CONTRACT, tipo: 'fixture81',
  descricao: 'Registro sintético, não é comprovante financeiro',
  valor_anterior: '9999999999.99', valor_novo: '-12.30',
  created_at: '2026-01-01T10:00:00+00:00', ...extra,
});
function source(rows: unknown[] = [row()], owner = OWNER, parent?: unknown[]) {
  const urls: URL[] = [], methods: string[] = [];
  const fetchMemory = vi.fn(async (address: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(address instanceof Request ? address.url : String(address));
    const method = (init?.method ?? (address instanceof Request ? address.method : 'GET')).toUpperCase();
    methods.push(method); urls.push(url);
    if (method !== 'GET' || init?.body != null || url.origin !== 'https://historico81.invalid') return forbidden();
    const table = url.pathname.split('/').at(-1);
    if (table !== 'contratos' && table !== 'contrato_historico') return forbidden();
    const body = table === 'contratos' ? (parent ?? [{ id: CONTRACT, user_id: owner }]) : rows;
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  });
  const sdk = createClient('https://historico81.invalid', 'fixture81-not-a-secret', {
    db: { retry: false }, accessToken: async () => 'fixture81-not-a-session',
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: fetchMemory },
  });
  return { client: sdk as unknown as FonteHistorico78, urls, methods, fetchMemory };
}
function assertQueries(urls: URL[], owner = OWNER) {
  expect(urls.map(url => url.pathname)).toEqual(['/rest/v1/contratos', '/rest/v1/contrato_historico']);
  expect(urls[0].searchParams.get('select')).toBe('id,user_id');
  expect(urls[0].searchParams.get('id')).toBe(`eq.${CONTRACT}`);
  expect(urls[0].searchParams.get('user_id')).toBe(`eq.${owner}`);
  expect(urls[0].searchParams.get('limit')).toBe('1');
  expect([...urls[0].searchParams.keys()].sort()).toEqual(['id', 'limit', 'select', 'user_id']);
  expect(urls[1].searchParams.get('select')).toBe(SELECT81);
  expect(urls[1].searchParams.get('user_id')).toBe(`eq.${owner}`);
  expect(urls[1].searchParams.get('contrato_id')).toBe(`eq.${CONTRACT}`);
  expect(urls[1].searchParams.get('order')).toBe('created_at.desc,id.desc');
  expect(urls[1].searchParams.get('limit')).toBe('100');
  expect([...urls[1].searchParams.keys()].sort()).toEqual(['contrato_id', 'limit', 'order', 'select', 'user_id']);
}
beforeEach(() => {
  forbidden.mockClear();
  vi.stubGlobal('fetch', forbidden);
});
afterEach(() => {
  try { expect(forbidden).not.toHaveBeenCalled(); } finally { vi.unstubAllGlobals(); }
});

describe('81 schema físico de Histórico sem alargar input ou coerção', () => {
  it('owner TEXT canônico e decimais TEXT chegam literalmente ao DTO público', async () => {
    const s = source();
    await expect(lerContratoHistorico78(s.client, OWNER, CONTRACT)).resolves.toEqual([{
      id: 81, tipo: 'fixture81', descricao: 'Registro sintético, não é comprovante financeiro',
      valorAnterior: '9999999999.99', valorNovo: '-12.30', createdAt: '2026-01-01T10:00:00+00:00',
    }]);
    assertQueries(s.urls); expect(s.methods).toEqual(['GET', 'GET']);
  });
  it.each([1, 72, 2147483647])('owner autorizado %s exige sua representação textual exata', async owner => {
    const s = source([row({ user_id: String(owner) })], owner);
    const result = await lerContratoHistorico78(s.client, owner, CONTRACT);
    expect(result).toHaveLength(1); expect(Object.keys(result[0]).sort()).toEqual(['createdAt', 'descricao', 'id', 'tipo', 'valorAnterior', 'valorNovo']);
    assertQueries(s.urls, owner);
  });
  it.each(['071', '+71', '71.0', '7.1e1', ' 71', '71 ', '', '72', '2147483648', 71, null, undefined])('owner wire %j é recusado sem normalizar/coagir', async value => {
    const s = source([row({ user_id: value })]);
    await expect(lerContratoHistorico78(s.client, OWNER, CONTRACT)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    assertQueries(s.urls);
  });
  it('lote válido+owner TEXT alheio é recusado inteiro, nunca filtrado silenciosamente', async () => {
    const s = source([row(), row({ id: 82, user_id: '72' })]);
    await expect(lerContratoHistorico78(s.client, OWNER, CONTRACT)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    assertQueries(s.urls);
  });
  it.each([['valor_anterior', 9999999999.99], ['valor_novo', 1.2], ['valor_anterior', {}], ['valor_novo', []]])('%s sem TEXT residual é recusado, sem String(number)/toFixed', async (field, value) => {
    const s = source([row({ [field as string]: value })]);
    await expect(lerContratoHistorico78(s.client, OWNER, CONTRACT)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    assertQueries(s.urls);
  });
  it.each([['0.00', null], [null, '-0.01'], [null, null], ['1234567890.10', '1234567890.00']])('mantém escala e NULL literais %j/%j sem interpretar valores', async (previous, next) => {
    const s = source([row({ valor_anterior: previous, valor_novo: next })]);
    const result = await lerContratoHistorico78(s.client, OWNER, CONTRACT);
    expect(result[0].valorAnterior).toBe(previous); expect(result[0].valorNovo).toBe(next);
    assertQueries(s.urls);
  });
  it('created_at NULL continua erro explícito, nunca data inventada', async () => {
    const s = source([row({ created_at: null })]);
    await expect(lerContratoHistorico78(s.client, OWNER, CONTRACT)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it('IDs repetidos continuam recusa integral', async () => {
    const s = source([row(), row()]);
    await expect(lerContratoHistorico78(s.client, OWNER, CONTRACT)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it('pai NUMERIC owner alheio bloqueia a consulta de Histórico', async () => {
    const s = source([row()], OWNER, [{ id: CONTRACT, user_id: 72 }]);
    await expect(lerContratoHistorico78(s.client, OWNER, CONTRACT)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(s.urls).toHaveLength(1);
  });
  it('pai textual não relaxa o contrato independente de contratos', async () => {
    const s = source([row()], OWNER, [{ id: CONTRACT, user_id: '71' }]);
    await expect(lerContratoHistorico78(s.client, OWNER, CONTRACT)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(s.urls).toHaveLength(1);
  });
  it('vazio confirmado próprio permanece [], não inventa registro', async () => {
    const s = source([]);
    await expect(lerContratoHistorico78(s.client, OWNER, CONTRACT)).resolves.toEqual([]);
    assertQueries(s.urls);
  });
  it.each(['71', 0, -1, 1.5, 2147483648])('owner externo inválido %j não chega à fonte', async owner => {
    const s = source();
    await expect(lerContratoHistorico78(s.client, owner as number, CONTRACT)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(s.fetchMemory).not.toHaveBeenCalled();
  });
});
