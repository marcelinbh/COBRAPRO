import { describe, expect, it, vi } from 'vitest';
vi.mock('../db', () => ({ getSupabaseClientAsync: vi.fn() }));
import { getSupabaseClientAsync } from '../db';
import { COOKIE_NAME } from '../../shared/const';
import { autocadastro122Router, humano122 } from './autocadastro122';
import { sessionScope122 } from '../services/autocadastro122Rpc';
const ctx = (user: any, cookie = `${COOKIE_NAME}=synthetic122`) => ({ user, req: { headers: { cookie } }, res: { setHeader: vi.fn() } } as any);
describe('autorização122 sem entitlement inventado', () => {
  it.each([null, { id: 0, role: 'user' }, { id: -1, role: 'user', isCron: true }, { id: 8, role: 'user', isCron: true }, { id: 8, role: 'employee' }, { id: 2147483648, role: 'user' }])('nega antes de backend %j', async user => {
    vi.clearAllMocks();
    await expect(autocadastro122Router.createCaller(ctx(user)).sessao()).rejects.toThrow();
    expect(getSupabaseClientAsync).not.toHaveBeenCalled();
  });
  it.each(['user', 'admin'])('aceita owner humano %s, sem heurística de koletor/plano', async role => {
    expect(humano122({ id: 8, role })).toBe(8);
    const response = await autocadastro122Router.createCaller(ctx({ id: 8, role })).sessao();
    expect(response.ownerId).toBe(8); expect(response.sessionScope).toBe(sessionScope122(8, `${COOKIE_NAME}=synthetic122`));
  });
  it('nega escopo A->B antes de adquirir cliente, inclusive em leitura', async () => {
    vi.clearAllMocks();const c = autocadastro122Router.createCaller(ctx({ id: 9, role: 'user' }));
    await expect(c.executar({ sessionScope: sessionScope122(8, `${COOKIE_NAME}=synthetic122`), pedido: { acao: 'listar' } })).rejects.toThrow();
    expect(getSupabaseClientAsync).not.toHaveBeenCalled();
  });
  it('mesmo owner com cookie novo não reutiliza intenção da sessão antiga', async () => {
    vi.clearAllMocks();const c = autocadastro122Router.createCaller(ctx({ id: 8, role: 'admin' }, `${COOKIE_NAME}=synthetic122-new`));
    await expect(c.executar({ sessionScope: sessionScope122(8, `${COOKIE_NAME}=synthetic122`), pedido: { acao: 'listar' } })).rejects.toThrow();
    expect(getSupabaseClientAsync).not.toHaveBeenCalled();
  });
});
