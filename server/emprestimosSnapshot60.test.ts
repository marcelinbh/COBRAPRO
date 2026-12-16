import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
const dbMock = vi.hoisted(() => ({ getDb: vi.fn(), getSupabaseClientAsync: vi.fn(), resetDb: vi.fn() }));
vi.mock('./db', () => dbMock);
import { appRouter } from './routers';
import { LOCAL_REASONS60 } from './services/snapshot60-reader';

import { RPC67 } from './services/snapshot67-reader';
import { DATA_GENERATION_KEY131 } from '../shared/dataGeneration131';
import { mapearSnapshot67 } from './services/snapshot67-reader';
const fixture = () => JSON.parse(readFileSync(new URL('./services/fixtures/snapshot60-whole03.json', import.meta.url), 'utf8'));
const caller = (user: any = { id: 1 }) => appRouter.createCaller({ user, req: { headers: {} }, res: {} } as any).contratos;
function backend(response: unknown = { data: { versao: 'lista_emprestimos67_v1', userId: 1, lista60: fixture(), organizacao67: { state: 'unavailable', scope: 'ALLscope' } }, error: null, status: 200, count: null, statusText: 'OK' }) {
  const rpc = vi.fn(async () => response);
  const from = vi.fn(() => { throw new Error('REST proibido na lista60'); });
  // rpc/from continuam sendo os spies originais da fonte67: uma chamada única
  // e nenhum REST de carteira. O transporte de controle é separado e auditado.
  const configs = [{ user_id: null as number | null, chave: DATA_GENERATION_KEY131, valor: JSON.stringify({ generation: 8, maintenance: false }) }];
  const generationRead = vi.fn(async (filters: [string, unknown][]) => ({ data: configs
    .filter(r => filters.every(([k, v]) => r[k as keyof typeof r] === v)).slice(0, 2).map(r => ({ valor: r.valor })), error: null, status: 200 }));
  const controlFrom = vi.fn((table: string) => {
    if (table !== 'configuracoes') return from();
    const filters: [string, unknown][] = [];
    const q = {
      select: (fields: string) => { expect(fields).toBe('valor'); return q; },
      eq: (k: string, v: unknown) => { filters.push([k, v]); return q; },
      is: (k: string, v: unknown) => { filters.push([k, v]); return q; },
      limit: async (n: number) => { expect(n).toBe(2); expect(filters).toEqual([['chave', DATA_GENERATION_KEY131], ['user_id', null]]); return generationRead(filters); },
    }; return q;
  });
  const markersRpc = vi.fn(async (name: string, args: Record<string, unknown>) => {
    expect(name).toBe('rpc_marcadores_emprestimos_excluidos145');
    expect([1, 99]).toContain(args.p_user_id); // 99 deve alcançar a recusa original do snapshot owner1.
    expect(args).toEqual({ p_user_id: args.p_user_id, p_generation: 8, p_after: 0, p_limite: 500, p_corte: null, p_contrato_ids: null });
    return { data: { ownerId: args.p_user_id, generation: 8, corte: '2026-11-26T12:00:00Z', total: 0, itens: [], nextAfter: null }, error: null, status: 200 };
  });
  const transport = { from: controlFrom, rpc: async (name: string, args: Record<string, unknown>) => {
    if (name === 'rpc_marcadores_emprestimos_excluidos145') return markersRpc(name, args);
    return (rpc as any)(name, args);
  } };
  const client = { rpc, from, configs, generationRead, markersRpc, controlFrom, transport };
  dbMock.getSupabaseClientAsync.mockResolvedValue(transport);
  return client;
}
beforeEach(() => {
  vi.resetAllMocks();
  dbMock.getDb.mockImplementation(() => { throw new Error('Drizzle proibido na lista60'); });
});

describe('Caller real lista60: snapshot único e scope exclusivamente da sessão', () => {
  it('SQL privado atravessa a procedure sem REST, leitura strict, fanout ou writer', async () => {
    const client = backend();
    const result = await caller().listLeituraSegura();
    expect(result.version).toBe('loan_list_read_v1');
    expect(result.userId).toBe(1);
    expect(result.coverage).toEqual({ scopedContracts: 15, validatedContracts: 14, unavailableContracts: 1, complete: false, label: 'validados somente' });
    expect(result.items.find(row => row.id === 958)).toEqual({ kind: 'unavailable', id: 958, message: 'Empréstimo indisponível: não foi possível confirmar seus vínculos.' });
    expect(client.rpc.mock.calls).toEqual([[RPC67, { p_user_id: 1 }]]);
    expect(client.from).not.toHaveBeenCalled();
    expect(dbMock.getDb).not.toHaveBeenCalled();
  });

  it.each([null, { id: 0 }, { id: '1' }, { id: 1.5 }, { id: 2147483648 }])('owner inválido %j não alcança backend', async user => {
    await expect(caller(user).listLeituraSegura()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(dbMock.getSupabaseClientAsync).not.toHaveBeenCalled();
  });

  it('nenhum owner/filtro/contrato fornecido pelo caller é aceito', async () => {
    await expect((caller().listLeituraSegura as any)({ userId: 99, contratoId: 1, arquivo: 'todos' })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(dbMock.getSupabaseClientAsync).not.toHaveBeenCalled();
  });

  it('owner divergente no snapshot é falha global, nunca recusa local', async () => {
    const client = backend();
    await expect(caller({ id: 99 }).listLeituraSegura()).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(client.rpc.mock.calls).toEqual([[RPC67, { p_user_id: 99 }]]);
    expect(client.from).not.toHaveBeenCalled();
  });

  it.each(['57014', '42501', 'P0001', 'timeout'])('erro SQL %s não faz retry nem degrada a placeholder/REST', async code => {
    const client = backend({ data: null, error: { code }, status: 500 });
    await expect(caller().listLeituraSegura()).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(client.rpc).toHaveBeenCalledTimes(1); expect(client.from).not.toHaveBeenCalled();
  });

  it.each(LOCAL_REASONS60)('só allowlist local %s vira placeholder estrito e total indisponível', async reason => {
    const snapshot = fixture(); snapshot.items = [{ kind: 'unavailable', id: 1, reason }];
    const client = backend({ data: { versao: 'lista_emprestimos67_v1', userId: 1, lista60: snapshot, organizacao67: { state: 'unavailable', scope: 'ALLscope' } }, error: null });
    const result = await caller().listLeituraSegura();
    expect(result.totals.values).toBeNull(); expect(result.coverage.complete).toBe(false);
    expect(Object.keys(result.items[0]).sort()).toEqual(['id', 'kind', 'message']);
    expect(client.rpc).toHaveBeenCalledTimes(1); expect(client.from).not.toHaveBeenCalled();
  });

  it('backend ausente/erro de inicialização não confirma carteira vazia', async () => {
    dbMock.getSupabaseClientAsync.mockResolvedValue(null);
    await expect(caller().listLeituraSegura()).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    dbMock.getSupabaseClientAsync.mockRejectedValue(new Error('offline'));
    await expect(caller().listLeituraSegura()).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(dbMock.getDb).not.toHaveBeenCalled();
  });
});

describe('Transporte adjacente do caller60: controles reais131/145 separados da carteira67', () => {
  it('identidade sem exclusões preserva a projeção67 inteira e audita TODAS as chamadas de controle', async () => {
    const raw = { versao: 'lista_emprestimos67_v1', userId: 1, lista60: fixture(), organizacao67: { state: 'unavailable', scope: 'ALLscope' } };
    const untouched = structuredClone(raw), client = backend({ data: raw, error: null });
    expect(await caller().listLeituraSegura()).toEqual(mapearSnapshot67(untouched, 1));
    expect(raw).toEqual(untouched);
    expect(client.rpc.mock.calls).toEqual([[RPC67, { p_user_id: 1 }]]);
    expect(client.from).not.toHaveBeenCalled();
    expect(client.controlFrom.mock.calls).toEqual([['configuracoes'], ['configuracoes']]);
    expect(client.generationRead).toHaveBeenCalledTimes(2);
    expect(client.markersRpc.mock.calls).toEqual(Array.from({ length: 2 }, () => [
      'rpc_marcadores_emprestimos_excluidos145',
      { p_user_id: 1, p_generation: 8, p_after: 0, p_limite: 500, p_corte: null, p_contrato_ids: null },
    ]));
    expect(dbMock.getDb).not.toHaveBeenCalled();
  });

  it.each(['ausente', 'ownerPrivado', 'duplicada', 'maintenance'])('geração real %s recusa o caller antes do snapshot67', async mode => {
    const client = backend();
    if (mode === 'ausente') client.configs.splice(0);
    if (mode === 'ownerPrivado') client.configs[0].user_id = 1;
    if (mode === 'duplicada') client.configs.push({ ...client.configs[0] });
    if (mode === 'maintenance') client.configs[0].valor = JSON.stringify({ generation: 8, maintenance: true });
    await expect(caller().listLeituraSegura()).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(client.rpc).not.toHaveBeenCalled();
    expect(client.from).not.toHaveBeenCalled();
    expect(client.markersRpc).not.toHaveBeenCalled();
    expect(client.generationRead).toHaveBeenCalledTimes(1);
  });

  it.each(['inicial', 'final'])('marcadores sem total confirmado na revisão %s impedem resposta, não carteira vazia', async phase => {
    const client = backend();
    const healthy = client.markersRpc.getMockImplementation()!;
    const broken = async (name: string, args: Record<string, unknown>) => {
      const result = await healthy(name, args);
      return { ...result, data: { ...result.data, total: 1 } };
    };
    if (phase === 'inicial') client.markersRpc.mockImplementationOnce(broken);
    else client.markersRpc.mockImplementationOnce(healthy).mockImplementationOnce(broken);
    await expect(caller().listLeituraSegura()).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(client.rpc).toHaveBeenCalledTimes(phase === 'inicial' ? 0 : 1);
    expect(client.from).not.toHaveBeenCalled();
    expect(client.markersRpc).toHaveBeenCalledTimes(phase === 'inicial' ? 1 : 2);
  });
});
