import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TrpcContext } from './_core/context';
import { createClient } from '@supabase/supabase-js';
import { MySqlDialect } from 'drizzle-orm/mysql-core';
const mocks = vi.hoisted(() => ({ getDb: vi.fn(), getSupabaseClientAsync: vi.fn(), resetDb: vi.fn() }));
vi.mock('./db', () => mocks);
import { appRouter } from './routers';
const context = (owner = 71): TrpcContext => ({ user: { id: owner, openId: 'reader75', name: 'Empresa teste', email: 'teste@example.com', loginMethod: 'email', role: 'user', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }, req: { headers: {} } as TrpcContext['req'], res: {} as TrpcContext['res'] });
type Response = { data?: any; error?: any };
function fake(responses: Response[], reject = false) {
  const calls: unknown[][] = []; let index = 0;
  const chain: any = {};
  for (const method of ['from', 'select', 'order', 'eq', 'maybeSingle', 'single']) chain[method] = (...args: any[]) => { calls.push([method, ...args]); return chain; };
  chain.then = (resolve: any, fail: any) => (reject ? Promise.reject(Error('network fixture')) : Promise.resolve(responses[index++] ?? { data: [], error: null })).then(resolve, fail);
  return { client: { from: chain.from }, calls };
}
const methods = ['list', 'listar', 'buscarPorId', 'parcelas'] as const;
function request(method: typeof methods[number]) {
  const c = appRouter.createCaller(context());
  return method === 'list' ? c.contratos.list() : method === 'listar' ? c.vendasTelefone.listar() : method === 'buscarPorId' ? c.vendasTelefone.buscarPorId({ id: 12 }) : c.vendasTelefone.parcelas({ vendaId: 12 });
}

describe('Leitores75: erro não vira carteira vazia', () => {
  beforeEach(() => { mocks.getDb.mockResolvedValue(null); mocks.getSupabaseClientAsync.mockReset(); });
  it.each(methods)('%s recusa cliente indisponível', async method => {
    mocks.getSupabaseClientAsync.mockResolvedValue(null);
    await expect(request(method)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it.each(['listar', 'buscarPorId', 'parcelas'] as const)('%s recusa envelope de erro mesmo com dados', async method => {
    const f = fake([{ data: [{ id: 12 }], error: { code: '57014', message: 'fixture unavailable' } }]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(request(method)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(f.calls).toContainEqual(['eq', 'user_id', 71]);
  });
  it.each(['listar', 'buscarPorId', 'parcelas'] as const)('%s transforma rejeição de rede em erro controlado', async method => {
    const f = fake([], true); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(request(method)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it('lista de telefone vazia confirmada continua vazia', async () => {
    const f = fake([{ data: [], error: null }]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(request('listar')).resolves.toEqual([]); expect(f.calls).toContainEqual(['eq', 'user_id', 71]);
  });
  it('venda realmente ausente retorna null, não busca registros alheios', async () => {
    const f = fake([{ data: null, error: null }]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(request('buscarPorId')).resolves.toBeNull(); expect(f.calls).toContainEqual(['eq', 'id', 12]); expect(f.calls).toContainEqual(['eq', 'user_id', 71]);
  });
  it('parcelas exigem venda própria; ausência não é confundida com erro', async () => {
    const f = fake([{ data: null, error: null }]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(request('parcelas')).resolves.toEqual([]); expect(f.calls.filter(c => c[0] === 'from')).toEqual([['from', 'vendas_telefone']]);
  });
  it('falha na segunda consulta de parcelas não retorna lista vazia', async () => {
    const f = fake([{ data: { id: 12 }, error: null }, { data: null, error: { message: 'fixture' } }]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(request('parcelas')).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it('parcelas próprias retornam linhas originais com dois filtros por empresa', async () => {
    const rows = [{ id: 21, venda_id: 12, user_id: 71, valor: '4.00' }];
    const f = fake([{ data: { id: 12 }, error: null }, { data: rows, error: null }]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(request('parcelas')).resolves.toEqual(rows); expect(f.calls.filter(c => c[0] === 'eq' && c[1] === 'user_id')).toHaveLength(2);
  });
  it.each(['listar', 'parcelas'] as const)('%s recusa sucesso sem dados válidos', async method => {
    const f = fake(method === 'parcelas' ? [{ data: { id: 12 }, error: null }, { data: null, error: null }] : [{ data: null, error: null }]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(request(method)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it('contratos REST com erro não simula lista vazia', async () => {
    const f = fake([{ data: null, error: null }, { data: null, error: { message: 'fixture' } }]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(request('list')).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it('contratos realmente vazios mantêm os filtros de status/modalidade', async () => {
    const f = fake([{ data: null, error: null }, { data: [], error: null }]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(appRouter.createCaller(context()).contratos.list({ status: 'ativo', modalidade: 'mensal' })).resolves.toEqual([]);
    expect(f.calls).toContainEqual(['eq', 'user_id', 71]); expect(f.calls).toContainEqual(['eq', 'status', 'ativo']); expect(f.calls).toContainEqual(['eq', 'modalidade', 'mensal']);
    expect(f.calls).toContainEqual(['eq', 'clientes.user_id', 71]);
  });
  it('segunda empresa usa seus próprios filtros, não o owner anterior', async () => {
    const f = fake([{ data: null, error: null }, { data: [], error: null }]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(appRouter.createCaller(context(72)).contratos.list()).resolves.toEqual([]);
    expect(f.calls).toContainEqual(['eq', 'user_id', 72]); expect(f.calls).toContainEqual(['eq', 'clientes.user_id', 72]);
    expect(f.calls).not.toContainEqual(['eq', 'user_id', 71]);
  });
  it('SDK real envia filtro de empresa para contrato e cliente embutido', async () => {
    const urls: URL[] = [];
    const client = createClient('http://127.0.0.1:9999', 'fixture-reader75', { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: async input => {
      urls.push(new URL(String(input))); return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
    } } });
    mocks.getSupabaseClientAsync.mockResolvedValue(client);
    await expect(appRouter.createCaller(context(72)).contratos.list()).resolves.toEqual([]);
    const query = urls.find(url => url.pathname.endsWith('/contratos'))!;
    expect(query.searchParams.get('user_id')).toBe('eq.72'); expect(query.searchParams.get('clientes.user_id')).toBe('eq.72');
    expect(query.searchParams.get('select')).toContain('clientes!inner(nome)');
  });
  it('Drizzle primário restringe contrato e cliente à identidade atual', async () => {
    const predicates: any[] = [], chain: any = {};
    for (const method of ['select','from','innerJoin','orderBy']) chain[method] = () => chain;
    chain.where = (predicate: any) => { predicates.push(predicate); return chain; };
    chain.then = (resolve: any, reject: any) => Promise.resolve([]).then(resolve, reject);
    mocks.getDb.mockResolvedValue({ select: chain.select });
    const profile = fake([{ data: null, error: null }]); mocks.getSupabaseClientAsync.mockResolvedValue(profile.client);
    await expect(appRouter.createCaller(context(72)).contratos.list()).resolves.toEqual([]);
    const predicate = new MySqlDialect().sqlToQuery(predicates[0]);
    expect(predicate.sql).toContain('`contratos`.`user_id`'); expect(predicate.sql).toContain('`clientes`.`user_id`'); expect(predicate.params).toEqual([72,72]);
    expect(mocks.getSupabaseClientAsync).toHaveBeenCalledOnce();
    expect(profile.calls.filter(call => call[0] === 'from')).toEqual([['from','koletores']]); expect(profile.calls).toContainEqual(['eq','user_id',72]);
  });
  it.each([0, -1, 1.5, 2147483648])('ID de venda inválido %s é recusado antes da consulta', async id => {
    await expect(appRouter.createCaller(context()).vendasTelefone.buscarPorId({ id })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(mocks.getSupabaseClientAsync).not.toHaveBeenCalled();
  });
});
