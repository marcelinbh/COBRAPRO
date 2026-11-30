// @vitest-environment node
/** PREPARADO, NÃO EXECUTADO. Query extraída do AST REAL; leitor/projeções reais.
 * Só source factory REST/RPC é memória. Nenhum mock do helper90 como oráculo. */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { initTRPC, TRPCError } from '@trpc/server';
import { z } from 'zod';
import { compile90, loader90, routerProperty90, original90, originalText90, candidateText90 } from './parcelasCobertura90.harness';
import { DAY, fixture, parcel, state, residual } from './parcelasCobertura90.rest-fixture';
const old = loader90(false), fresh = loader90(true);
const schema = old('shared/obrigacoes51.ts');
const { sessionScope51 } = old('server/services/obrigacoes51Rpc.ts');
const { COOKIE_NAME } = old('shared/const.ts');
const cookie = `${COOKIE_NAME}=UI01-SESSION-MEMORY`, scope = sessionScope51(41, cookie);
const trap = vi.fn(() => { throw Error('Rede/write/ENV proibido'); });
beforeEach(() => { trap.mockClear(); vi.useFakeTimers(); vi.setSystemTime(new Date('2026-11-26T12:00:00Z')); vi.stubGlobal('fetch', trap); });
afterEach(() => { expect(trap).not.toHaveBeenCalled(); vi.unstubAllGlobals(); vi.useRealTimers(); });
function endpoint(f = fixture(), user: any = { id: 41 }, header: string | undefined = cookie) {
  const t = initTRPC.context<any>().create();
  const protectedProcedure = t.procedure.use(({ ctx, next }) => {
    if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED' }); return next({ ctx });
  });
  const sourceCalls = vi.fn(async () => f);
  const bindings = { z, TRPCError, ...schema, sessionScope51, protectedProcedure,
    getSupabaseClientAsync: sourceCalls,
    listarParcelasCobertura90: fresh('server/services/parcelas90Leitura.ts').listarParcelasCobertura90,
    listarParcelasEfetivas51: old('server/services/parcelas51Leitura.ts').listarParcelasEfetivas51,
  };
  const real = compile90('return (' + routerProperty90('listCobertura90') + ');', bindings);
  const legacy = compile90('return (' + routerProperty90('list') + ');', bindings);
  const router = t.router({ listCobertura90: real, list: legacy });
  return { caller: router.createCaller({ user, req: { headers: { cookie: header } } }), sourceCalls, f };
}
const input = (extra = {}) => ({ sessionScope: scope, arquivo: 'todos', ...extra });
describe('Backend UI01: corpos reais e owner ctx antes da fonte', () => {
  it('originais próprios ROOT88 completos pinados; list financeira continua byte-exata', () => {
    expect(original90.head).toBe('0a53c11f82bb8ba7c5e305f3d053b660fde45c31');
    for (const p of Object.keys(original90.files)) originalText90(p);
    expect(routerProperty90('list')).toBe(routerProperty90('list', true));
    const candidate = candidateText90('server/routers.ts');
    expect(candidate).not.toMatch(/from ["']\/home\//);
  });
  it.each([
    undefined, {}, { sessionScope: 'a' }, { sessionScope: scope, ownerId: 41 },
    { sessionScope: scope, userId: 41 }, { sessionScope: scope, x: 1 },
    { sessionScope: scope, clienteId: 2147483648 }, { sessionScope: scope, contratoId: 0 },
    { sessionScope: scope, dataInicio: '2026-02-30' }, { sessionScope: scope, dataFim: 'texto' },
    { sessionScope: scope, arquivo: 'bad' }, { sessionScope: scope, status: null },
  ])('input estrito %j rejeitado antes da fonte/DB', async bad => {
    const e = endpoint(); await expect(e.caller.listCobertura90(bad as any)).rejects.toBeDefined();
    expect(e.sourceCalls).not.toHaveBeenCalled(); expect(e.f.queries).toEqual([]); expect(e.f.rpcCalls).toEqual([]);
  });
  it.each([['scope alheio', { id: 41 }, cookie, input({ sessionScope: 'b'.repeat(64) })],
    ['ctx alheio', { id: 42 }, cookie, input()], ['cookie ausente', { id: 41 }, '', input()],
    ['owner inválido', { id: 0 }, cookie, input()], ['não autenticado', null, cookie, input()]] as const)
  ('%s rejeitado antes de obter Supabase', async (_label, user, header, body) => {
    const e = endpoint(fixture(), user, header); await expect(e.caller.listCobertura90(body)).rejects.toBeDefined();
    expect(e.sourceCalls).not.toHaveBeenCalled(); expect(e.f.events).toEqual([]);
  });
  it('mixed A/B: original financeiro rejeita A; nova query retorna só B e cobertura pré-filtro', async () => {
    const legacy = endpoint(); await expect(legacy.caller.list({ arquivo: 'todos' })).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    const e = endpoint(), r = await e.caller.listCobertura90(input());
    expect(e.sourceCalls).toHaveBeenCalledTimes(1); expect(r.rows.map((p: any) => p.id)).toEqual([149]);
    expect(r.unavailableContracts).toEqual([{ contratoId: 1, reason: 'residual_parcial_ambiguo51', message: 'Contrato indisponível para leitura financeira; requer revisão. Não cadastre novamente a dívida.' }]);
    expect(r.coverage).toEqual({ scopedContracts: 2, validatedContracts: 1, unavailableContracts: 1, scopedParcelas: 2, validatedParcelas: 1, returnedParcelas: 1, complete: false, filterMembership: 'unknown' });
    expect(r.totals).toEqual({ scope: 'carteira_autorizada', state: 'unknown', global: null });
    expect(JSON.stringify(r)).not.toMatch(/A PRIVADO|999999|A-CONTATO|A-PIX/);
  });
  it('all A é parcial; empty legítimo é complete; filtro não esconde A', async () => {
    const a = fixture(); a.tables.contratos.pop(); a.tables.parcelas.pop();
    const all = await endpoint(a).caller.listCobertura90(input()); expect(all.rows).toEqual([]); expect(all.coverage.complete).toBe(false);
    const empty = fixture(false); empty.tables.contratos = []; empty.tables.parcelas = [];
    const r = await endpoint(empty).caller.listCobertura90(input()); expect(r.coverage.scopedContracts).toBe(0); expect(r.coverage.complete).toBe(true);
    const f = await endpoint().caller.listCobertura90(input({ status: 'cancelada', contratoId: 25 }));
    expect(f.rows).toEqual([]); expect(f.unavailableContracts).toHaveLength(1); expect(f.coverage.scopedParcelas).toBe(2); expect(f.coverage.filterMembership).toBe('unknown');
  });
  it('late fatal jamais devolve B acumulado', async () => {
    const f = fixture(); f.responses.set(1, n => n === 6 ? { data: null, error: { code: '42501', message: 'late fatal' }, status: 403 } : residual());
    await expect(endpoint(f).caller.listCobertura90(input())).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.queries.some(q => q.table === 'parcelas' && q.fields.includes('valor_original'))).toBe(true);
  });
  it.each(['2026-11-26T15:20:00Z', '2026-11-26T15:20:00+00:00'])('full DTO51 e timestamp %s preservados sem fórmula nova', async timestamp => {
    const make = () => { const f = fixture(false); f.tables.parcelas.push({ ...parcel(150, 25, 16), numero_parcela: 2, status: 'paga', valor_pago: '110.00', data_pagamento: timestamp }); return f; };
    const expected = await old('server/services/parcelas51Leitura.ts').listarParcelasEfetivas51(make(), 41, { arquivo: 'todos' }, old('server/services/businessDate.ts').dataHojeBrasilia());
    const actual = await endpoint(make()).caller.listCobertura90(input());
    expect(actual.rows).toEqual(expected); expect(actual.rows.find((p: any) => p.id === 150).dataPagamento).toBe(timestamp);
    expect(actual.totals.global).toBeNull(); expect(actual.coverage.complete).toBe(true);
  });
  it('optionais undefined são ausência antes da fonte, não novos owner inputs', async () => {
    const a = await endpoint().caller.listCobertura90(input());
    const b = await endpoint().caller.listCobertura90(input({ status: undefined, clienteId: undefined, contratoId: undefined, dataInicio: undefined, dataFim: undefined, modalidade: undefined }));
    expect(b).toEqual(a);
  });
});
