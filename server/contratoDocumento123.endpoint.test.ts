import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import { TRPCError } from '@trpc/server';
import { protectedProcedure, router } from './_core/trpc';
import { int32_51 } from '../shared/obrigacoes51';
import { documentoInput123 } from '../shared/contratoDocumento123';
import { sessionScope51 } from './services/obrigacoes51Rpc';
import { COOKIE_NAME } from '../shared/const';
import type { TrpcContext } from './_core/context';

function fixture(owner = 41, token: string | null = 'sintetico-A') {
  const text = readFileSync(new URL('./routers.ts', import.meta.url), 'utf8');
  const ast = ts.createSourceFile('routers.ts', text, ts.ScriptTarget.Latest, true);
  const found: ts.PropertyAssignment[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isPropertyAssignment(n) && n.name.getText(ast) === 'documento123') found.push(n);
    ts.forEachChild(n, visit);
  };
  visit(ast); expect(found).toHaveLength(1);
  const getSupabaseClientAsync = vi.fn().mockResolvedValue({ fixture: 'source123' });
  const lerDocumento123 = vi.fn().mockImplementation(async (_source, ownerId, contratoId, sessionScope) => ({ ownerId, contratoId, sessionScope }));
  const bindings = { protectedProcedure, TRPCError, int32_51, documentoInput123, sessionScope51, getSupabaseClientAsync, lerDocumento123 };
  // Initializer INTEGRAL real; sem importar router monolítico/DB/ENV.
  const js = ts.transpileModule(`return (${found[0].initializer.getText(ast)});`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  const procedure = new Function(...Object.keys(bindings), js)(...Object.values(bindings));
  expect(procedure._def.type).toBe('query');
  const ctx = { user: { id: owner }, req: { headers: token === null ? {} : { cookie: `${COOKIE_NAME}=${token}` } }, res: {} } as TrpcContext;
  const call = (input: unknown, context = ctx) => router({ documento123: procedure }).createCaller(context).documento123(input as any);
  return { call, ctx, getSupabaseClientAsync, lerDocumento123 };
}
const input = (token = 'sintetico-A') => ({ contratoId: 1, sessionScope: sessionScope51(41, `${COOKIE_NAME}=${token}`) });

describe('documento123 endpoint real protegido', () => {
  it('sem usuário/cookie, scope de outro cookie/owner ou owner extra não adquire fonte', async () => {
    const f = fixture();
    await expect(f.call(input(), { ...f.ctx, user: null })).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    await expect(f.call(input('sintetico-B'))).rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(f.call({ ...input(), sessionScope: sessionScope51(42, `${COOKIE_NAME}=sintetico-A`) })).rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(f.call({ ...input(), ownerId: 41 })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    await expect(f.call(input(), { ...f.ctx, req: { headers: {} } as any })).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(f.getSupabaseClientAsync).not.toHaveBeenCalled(); expect(f.lerDocumento123).not.toHaveBeenCalled();
  });
  it('owner provém exclusivamente do contexto e usa uma única fonte', async () => {
    const f = fixture();
    await expect(f.call(input())).resolves.toEqual({ ownerId: 41, contratoId: 1, sessionScope: input().sessionScope });
    expect(f.getSupabaseClientAsync).toHaveBeenCalledOnce();
    expect(f.lerDocumento123).toHaveBeenCalledWith({ fixture: 'source123' }, 41, 1, input().sessionScope);
  });
  it('indisponibilidade de fonte não devolve documento vazio', async () => {
    const f = fixture(); f.getSupabaseClientAsync.mockRejectedValue(Error('sintético'));
    await expect(f.call(input())).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(f.lerDocumento123).not.toHaveBeenCalled();
  });
});
