import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../db', () => ({ getSupabaseClientAsync: vi.fn() }));
import { COOKIE_NAME } from '../../shared/const';
import { payload122, publicSubmit122, privateRequest122 } from '../../shared/autocadastro122';
import { conferirSessao122, ingresso122, mintToken122, privado122, publico122, sessionScope122, tokenHash122, type Client122 } from './autocadastro122Rpc';
const key = '11111111-1111-4111-8111-111111111111';
const linkId = '22222222-2222-4222-8222-222222222222';
const sid = '33333333-3333-4333-8333-333333333333';
const link = { id: linkId, emissaoChave: key, expiraEm: '2026-12-15T12:00:00Z', revogadoEm: null };
const client = (data: unknown, error: { code?: string } | null = null) => ({ rpc: vi.fn(async () => ({ data, error })) });
beforeEach(() => vi.clearAllMocks());
describe('contrato122 fechado', () => {
  it('allowlist, limites e controles', () => {
    expect(payload122.parse({ nome: '  Pessoa sintética  ', telefone: '', email: '' })).toEqual({ nome: 'Pessoa sintética', telefone: '', email: '' });
    expect(payload122.safeParse({ nome: 'AB', user_id: 9 }).success).toBe(false);
    for (const value of [{ nome: 'A' }, { nome: 'x'.repeat(256) }, { nome: 'A\nB' }, { nome: 'AB', email: 'invalido' }, { nome: 'AB', email: 'a'.repeat(321) }, { nome: 'AB', telefone: '1'.repeat(21) }]) expect(payload122.safeParse(value).success).toBe(false);
    for (const extra of ['score', 'limiteCredito', 'chavePix', 'foto', 'documento', 'ownerId']) expect(payload122.safeParse({ nome: 'AB', [extra]: 'x' }).success).toBe(false);
    expect(privateRequest122.safeParse({ acao: 'decidir', intent: { chave: key, solicitacaoId: sid, acao: 'aprovar', ownerId: 9 } }).success).toBe(false);
    expect(publicSubmit122.safeParse({ token: mintToken122(), chave: key, payload: { nome: 'Pessoa' } }).success).toBe(true);
  });
  it('segredo CSPRNG32 canônico e hash não reversível', () => {
    const a = mintToken122(), b = mintToken122(); expect(a).not.toBe(b); expect(Buffer.from(a, 'base64url')).toHaveLength(32);
    expect(tokenHash122(a)).toMatch(/^[a-f0-9]{64}$/); expect(tokenHash122(a)).not.toBe(a);
    expect(() => tokenHash122('x'.repeat(44))).toThrow();
  });
  it('escopo por sessão e owner, anti ABA de sessão diferente', () => {
    const cookie = `${COOKIE_NAME}=synthetic-a`, scope = sessionScope122(5, cookie);
    expect(() => conferirSessao122(5, cookie, scope)).not.toThrow();
    expect(() => conferirSessao122(6, cookie, scope)).toThrow();
    expect(() => conferirSessao122(5, `${COOKIE_NAME}=synthetic-b`, scope)).toThrow();
    expect(() => sessionScope122(-1, cookie)).toThrow(); expect(() => sessionScope122(5, undefined)).toThrow();
  });
});
describe('RPC122 sem fallback e respostas vinculadas', () => {
  it('ingresso é uma RPC própria e negativa é valor confirmado', async () => {
    const c = client({ permitido: false }); expect(await ingresso122(c as Client122)).toBe(false);
    expect(c.rpc).toHaveBeenCalledTimes(1); expect(c.rpc).toHaveBeenCalledWith('rpc_ingresso_autocadastro122', {});
  });
  it('público não recebe UID nem retorna carteira/PII', async () => {
    const token = mintToken122(), c = client({ status: 'received' });
    expect(await publico122(c as Client122, 'submeter', token, key, { nome: 'Teste' })).toEqual({ status: 'received' });
    expect(c.rpc).toHaveBeenCalledWith('rpc_publico_autocadastro122', { p_acao: 'submeter', p_token_hash: tokenHash122(token), p_chave: key, p_payload: { nome: 'Teste' } });
    expect(JSON.stringify(c.rpc.mock.calls)).not.toContain(token);
    await expect(publico122(client({ status: 'received', ownerId: 5 }) as Client122, 'submeter', token, key, { nome: 'Teste' })).rejects.toMatchObject({ message: expect.not.stringContaining('ownerId') });
  });
  it('emissão guarda só hash, retorna token só uma vez e não automaticamente repete', async () => {
    const c = client({ ownerId: 5, status: 'issued', link });
    const result = await privado122(c as Client122, 5, { acao: 'emitir', chave: key });
    expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const args = (c.rpc.mock.calls as unknown[][])[0][1] as { p_user_id: number; p_pedido: { tokenHash: string } };
    expect(args.p_user_id).toBe(5); expect(args.p_pedido.tokenHash).toBe(tokenHash122(result.token!)); expect(JSON.stringify(args)).not.toContain(result.token!);
    const recovered = await privado122(c as Client122, 5, { acao: 'recuperar', tipo: 'emissao', chave: key }); expect(recovered).not.toHaveProperty('token');
  });
  it('mesma decisão é enviada sem transformar UUID nem payload', async () => {
    const intent = { chave: key, solicitacaoId: sid, acao: 'aprovar' as const };
    const c = client({ ownerId: 5, status: 'confirmed', result: { solicitacaoId: sid, estado: 'aprovado', clienteId: 17 } });
    await privado122(c as Client122, 5, { acao: 'decidir', intent });
    expect(c.rpc).toHaveBeenCalledTimes(1); expect(c.rpc).toHaveBeenCalledWith('rpc_privado_autocadastro122', { p_user_id: 5, p_pedido: { acao: 'decidir', intent } });
    await expect(privado122(client({ ownerId: 6, status: 'confirmed', result: { solicitacaoId: sid, estado: 'aprovado', clienteId: 17 } }) as Client122, 5, { acao: 'decidir', intent })).rejects.toThrow();
  });
  it('erros nunca ecoam payload, detalhe, stack SQL ou causam segunda chamada', async () => {
    const rpc = vi.fn(async () => { throw new Error('CANARIO122+email@example.invalid'); });
    await expect(privado122({ rpc }, 5, { acao: 'listar' })).rejects.toMatchObject({ message: expect.not.stringContaining('CANARIO122') }); expect(rpc).toHaveBeenCalledTimes(1);
    for (const code of ['42501', '23505', '55000', '40001', 'PGRST202']) {
      const c = client(null, { code }); await expect(privado122(c as Client122, 5, { acao: 'listar' })).rejects.toMatchObject({ message: expect.not.stringContaining(code) }); expect(c.rpc).toHaveBeenCalledTimes(1);
    }
  });
});
