import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { adminProcedure, protectedProcedure, router } from './_core/trpc';
import { readDataGeneration131 } from './services/dataGeneration131';
import { DATA_GENERATION_HEADER131, DATA_GENERATION_KEY131, DATA_GENERATION_RELOAD131, parseDataGeneration131, parseGenerationHeader131, preservedMutations131, recoveryQueries131 } from '../shared/dataGeneration131';
import type { TrpcContext } from './_core/context';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { publicAuthUser84 } from './services/publicAuthUser84';

const h = vi.hoisted(() => ({ get: vi.fn(), from: vi.fn(), select: vi.fn(), eq: vi.fn(), is: vi.fn(), limit: vi.fn() }));
vi.mock('./db', () => ({ getSupabaseClientAsync: h.get }));
const chain = { select: h.select, eq: h.eq, is: h.is, limit: h.limit };
function state(generation = 1, maintenance = false) {
  h.get.mockResolvedValue({ from: h.from }); h.from.mockReturnValue(chain);
  for (const f of [h.select, h.eq, h.is]) f.mockReturnValue(chain);
  h.limit.mockResolvedValue({ data: [{ valor: JSON.stringify({ generation, maintenance }) }], error: null });
}
function context(header: unknown, user: unknown = { id: 7, role: 'user' }): TrpcContext {
  return { user, req: { headers: { cookie: 'opaque-local-cookie', [DATA_GENERATION_HEADER131]: header } }, res: {} } as TrpcContext;
}
beforeEach(() => { vi.clearAllMocks(); state(); });

describe('data generation131 reserved reader', () => {
  it('reads only valor, reserved key, NULL owner and LIMIT 2 using service helper', async () => {
    expect(await readDataGeneration131()).toEqual({ generation: 1, maintenance: false });
    expect(h.from).toHaveBeenCalledWith('configuracoes'); expect(h.select).toHaveBeenCalledWith('valor');
    expect(h.eq).toHaveBeenCalledWith('chave', DATA_GENERATION_KEY131); expect(h.is).toHaveBeenCalledWith('user_id', null); expect(h.limit).toHaveBeenCalledWith(2);
  });
  it.each([null, [], [{ valor: '{}' }], [{ valor: '{broken' }], [{ valor: { generation: 1, maintenance: false } }, { valor: { generation: 1, maintenance: false } }]])('missing/malformed/duplicate fails closed: %j', async data => {
    h.limit.mockResolvedValue({ data, error: null }); await expect(readDataGeneration131()).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('does not reuse the successful epoch after late provider failure or downgrade to zero', async () => {
    state(8); expect((await readDataGeneration131()).generation).toBe(8);
    h.get.mockRejectedValueOnce(Error('synthetic opaque provider failure'));
    await expect(readDataGeneration131()).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    h.limit.mockResolvedValue({ data: [{ valor: { generation: 0, maintenance: false } }], error: { message: 'opaque failure' } });
    await expect(readDataGeneration131()).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    h.get.mockResolvedValue(null); await expect(readDataGeneration131()).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it.each([{ generation: -1, maintenance: false }, { generation: 0.5, maintenance: false }, { generation: Number.MAX_SAFE_INTEGER + 1, maintenance: false }, { generation: '0', maintenance: false }, { generation: 0, maintenance: 'false' }, { generation: 0, maintenance: false, extra: 1 }])('strict JSON record rejects %j', value => {
    expect(() => parseDataGeneration131(value)).toThrow();
  });
  it('accepts zero/max safe integer and rejects noncanonical or duplicate header values', () => {
    expect(parseDataGeneration131({ generation: 0, maintenance: false }).generation).toBe(0);
    expect(parseGenerationHeader131(String(Number.MAX_SAFE_INTEGER))).toBe(Number.MAX_SAFE_INTEGER);
    for (const value of [undefined, '', '01', '-1', '1.0', '1e0', ' 1', ['1', '1'], '9007199254740992']) expect(parseGenerationHeader131(value)).toBeNull();
  });
});

describe('data generation131 actual authenticated middleware', () => {
  const handler = vi.fn(({ ctx }: { ctx: TrpcContext }) => ({ owner: ctx.user!.id, cookie: ctx.req.headers.cookie }));
  const testRouter = router({
    financial: protectedProcedure.input(z.object({ amount: z.number() }).strict()).mutation(handler),
    read: protectedProcedure.query(handler),
    vendasFinanceiro73: router({ conferir: protectedProcedure.query(handler) }),
    perfil: router({ update: protectedProcedure.mutation(handler) }),
    adminFinancial: adminProcedure.mutation(handler),
    tenant: protectedProcedure.use(({ ctx, next }) => { if (ctx.user.id !== 7) throw new TRPCError({ code: 'FORBIDDEN' }); return next(); }).mutation(handler),
  });
  beforeEach(() => { handler.mockClear(); });
  it.each([undefined, '', '0', '2', '01', ['1', '1']])('rejects old/unknown/invalid header %j BEFORE handler', async header => {
    await expect(testRouter.createCaller(context(header)).financial({ amount: 4 })).rejects.toMatchObject({ code: 'PRECONDITION_FAILED', message: DATA_GENERATION_RELOAD131 });
    expect(handler).not.toHaveBeenCalled();
  });
  it('generation zero is not a missing-header fallback', async () => {
    state(0); await expect(testRouter.createCaller(context(undefined)).financial({ amount: 4 })).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(await testRouter.createCaller(context('0')).financial({ amount: 4 })).toMatchObject({ owner: 7 });
  });
  it('keeps owner/cookie/strict schemas and never bypasses auth or tenant', async () => {
    expect(await testRouter.createCaller(context('1')).financial({ amount: 4 })).toEqual({ owner: 7, cookie: 'opaque-local-cookie' });
    handler.mockClear(); h.get.mockClear();
    await expect(testRouter.createCaller(context('1', null)).financial({ amount: 4 })).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(h.get).not.toHaveBeenCalled(); expect(handler).not.toHaveBeenCalled();
    await expect(testRouter.createCaller(context('1', { id: 8, role: 'user' })).tenant()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(testRouter.createCaller(context('1')).financial({ amount: 4, owner: 99 } as any)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });
  it('maintenance blocks valid current requests but preserved profile/read remains authenticated', async () => {
    state(1, true); await expect(testRouter.createCaller(context('1')).financial({ amount: 4 })).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(await testRouter.createCaller(context(undefined)).perfil.update()).toMatchObject({ owner: 7 });
    expect(await testRouter.createCaller(context(undefined)).read()).toMatchObject({ owner: 7 });
    await expect(testRouter.createCaller(context(undefined, null)).perfil.update()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });
  it('recovery queries reject old generation rather than presenting false absence', async () => {
    await expect(testRouter.createCaller(context('0')).vendasFinanceiro73.conferir()).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(handler).not.toHaveBeenCalled(); expect(await testRouter.createCaller(context('1')).vendasFinanceiro73.conferir()).toMatchObject({ owner: 7 });
    expect([...recoveryQueries131].sort()).toEqual(['reconciliacao115.consultar', 'vendasFinanceiro73.conferir']);
  });
  it('admin auth runs before generation provider; authenticated admin also needs current generation', async () => {
    await expect(testRouter.createCaller(context('1')).adminFinancial()).rejects.toMatchObject({ code: 'FORBIDDEN' }); expect(h.get).not.toHaveBeenCalled();
    await expect(testRouter.createCaller(context('0', { id: 7, role: 'admin' })).adminFinancial()).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(await testRouter.createCaller(context('1', { id: 7, role: 'admin' })).adminFinancial()).toMatchObject({ owner: 7 });
  });
  it('preserved allowlist is exact and excludes operational cash/finance names', () => {
    expect(preservedMutations131.has('auth.logout')).toBe(true); expect(preservedMutations131.has('caixa.criarConta')).toBe(false);
    expect(preservedMutations131.has('perfil.updateOther')).toBe(false); expect(preservedMutations131.has('assinaturas.registrarPagamento')).toBe(false);
  });
});

describe('data generation131 real auth.me DTO callback', () => {
  function callback() {
    const source = ts.createSourceFile('routers.ts', readFileSync(new URL('./routers.ts', import.meta.url), 'utf8'), 99, true);
    const statement = source.statements.filter(ts.isVariableStatement).flatMap(s => s.declarationList.declarations).find(d => d.name.getText(source) === 'appRouter')!;
    const obj = (expression: ts.Expression) => (expression as ts.CallExpression).arguments[0] as ts.ObjectLiteralExpression;
    const prop = (object: ts.ObjectLiteralExpression, name: string) => (object.properties.find(p => ts.isPropertyAssignment(p) && p.name.getText(source) === name) as ts.PropertyAssignment).initializer;
    const expression = prop(obj(prop(obj(statement.initializer!), 'auth')), 'me') as ts.CallExpression;
    const body = expression.arguments[0].getText(source);
    const load = "await import('./services/dataGeneration131')";
    expect(body.split(load)).toHaveLength(2);
    // Only module loading is injected; the real callback, sanitizer, reader and tRPC auth shape are unchanged.
    const code = ts.transpileModule(`const cb = (${body.replace(load, 'await loadGeneration()')});`, { compilerOptions: { target: 9, module: ts.ModuleKind.None } }).outputText;
    return new Function('publicAuthUser84', 'TRPCError', 'loadGeneration', code + ';return cb;')(
      publicAuthUser84, TRPCError, async () => ({ readDataGeneration131 }),
    ) as (opts: { ctx: { user: unknown; authUnavailable?: boolean } }) => Promise<any>;
  }
  it('adds only generation/maintenance after real user, preserves original fields and drops passwordHash', async () => {
    state(6, true);
    const user = Object.freeze({ id: 7, role: 'admin', email: 'synthetic@example.invalid', passwordHash: 'synthetic-only', sessionVersion: 9, idioma: 'es', tenant: { id: 7 }, physical_field: 'kept' });
    const result = await callback()({ ctx: { user } });
    const { passwordHash: _hash, ...old } = user;
    expect(result).toEqual({ ...old, dataGeneration131: 6, maintenance131: true }); expect(result).not.toHaveProperty('passwordHash');
    expect(user.passwordHash).toBe('synthetic-only'); expect(result.tenant).toBe(user.tenant); expect(h.get).toHaveBeenCalledTimes(1);
  });
  it('anonymous/unavailable auth never reaches the generation provider, even with forged cached fields', async () => {
    const me = callback(); expect(await me({ ctx: { user: null } })).toBeNull(); expect(h.get).not.toHaveBeenCalled();
    await expect(me({ ctx: { user: { id: 7, dataGeneration131: 999 }, authUnavailable: true } })).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' }); expect(h.get).not.toHaveBeenCalled();
  });
  it('authenticated DTO does not return a cached/fallback epoch when provider fails after prior success', async () => {
    const me = callback(); expect((await me({ ctx: { user: { id: 7 } } })).dataGeneration131).toBe(1);
    h.get.mockRejectedValueOnce(Error('opaque'));
    await expect(me({ ctx: { user: { id: 7, dataGeneration131: 0 } } })).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
});
