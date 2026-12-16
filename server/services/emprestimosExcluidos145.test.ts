import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { jsonbCanonical143 } from '../../shared/promessas143';
import { executarInput145, listarInput145, canonical145 } from '../../shared/emprestimosExcluidos145';
import { afirmarContratoOperacional145, chamarExcluidos145, executarExclusao145, hashPayload145, lerMarcadoresExclusoes145, particionarLedgerExcluidos145, validarExclusao145 } from './emprestimosExcluidos145';

const scope = { ownerId: 1, generation: 3, sessionScope: 'a'.repeat(64) };
const input = () => executarInput145.parse({ ...scope, requestId: '11111111-1111-4111-8111-111111111111', request: {
  contratoId: 41, estadoHash: 'b'.repeat(64), referencia: '2026-12-15', motivo: 'Retirada explícita', destinoSaldo: 'retirada_operacional', reconheceRetirada: true, reconheceSemDevolucao: true } });
const money = { capitalOriginal: '100.00', saldoObrigacaoRetirado: '80.00', entradasRetiradas: '30.00', saidasRetiradas: '100.00', liquidoRetirado: '-70.00', quantidadePagamentos: 1, caixaRealAlterado: false };
function exclusion() {
  const snapshot = { contrato: { id: 41, user_id: 1, status: 'ativo', valor_principal: 100 }, cliente: { id: 21, nome: 'Nome capturado', cpf: null },
    parcelas: [{ id: 51, user_id: 1, contrato_id: 41, cliente_id: 21, valor: 110, valor_pago: 30 }],
    movimentos: [{ id: 71, contrato_id: 41, parcela_id: 51, user_id: 1, tipo: 'entrada', valor: 30 }], pagamentos: [], estadoObrigacoes: { parcelas: [] },
    componentesPagamentos: 'nao_disponiveis_no_ledger' as const, autor: { id: 1, nome: 'Titular' } };
  const snapshotCanonical = canonical145(snapshot);
  return { id: '22222222-2222-4222-8222-222222222222', ownerId: 1, generation: 3, contratoId: 41, clienteId: 21, autorId: 1, autorNome: 'Titular', motivo: input().request.motivo,
    registradoEm: '2026-12-15T20:00:00+00:00', dataEfetiva: '2026-12-15', versao: 1 as const, snapshotHash: createHash('sha256').update(snapshotCanonical).digest('hex'), snapshotCanonical, snapshot, impacto: money };
}
const envelope = (data: unknown) => ({ data, error: null, status: 200 });
const page = (rows = [{ contratoId: 41, parcelaIds: [51], transacaoIds: [71] }]) => ({ ownerId: 1, generation: 3, corte: '2026-12-15T20:00:00+00:00', itens: rows, total: rows.length, nextAfter: null });

describe('Excluídos145 — contratos e provas runtime', () => {
  it('canonical de comparação aceita decimais físicos e preserva hash request143', () => { expect(canonical145({ taxa: 0.033, dinheiro: 1.25 })).toContain('0.033'); expect(canonical145(input().request)).toBe(jsonbCanonical143(input().request)); expect(() => canonical145({ x: Infinity })).toThrow(); });
  it('aceita confirmação explícita, motivo aparado e contrato ativo no snapshot', () => {
    expect(executarInput145.parse({ ...input(), request: { ...input().request, motivo: '  Motivo válido  ' } }).request.motivo).toBe('Motivo válido');
    expect(validarExclusao145(exclusion(), 1, 3).snapshot.contrato.status).toBe('ativo');
  });
  it.each(['reconheceRetirada','reconheceSemDevolucao'])('recusa consentimento ausente/falso: %s', key => {
    expect(() => executarInput145.parse({ ...input(), request: { ...input().request, [key]: false } })).toThrow();
  });
  it('recusa motivo curto, longo, nulo e controles', () => {
    for (const motivo of ['a', 'a'.repeat(501), null, 'abc\u0000']) expect(() => executarInput145.parse({ ...input(), request: { ...input().request, motivo } })).toThrow();
  });
  it('não permite payload financeiro adicional ou perda/devolução implícita', () => {
    for (const extra of [{ reembolso: true }, { status: 'quitado' }, { destinoSaldo: 'perda' }]) expect(() => executarInput145.parse({ ...input(), request: { ...input().request, ...extra } })).toThrow();
  });
  it('datas reais, intervalo invertido e cursor sem corte são recusados', () => {
    for (const extra of [{ inicio: '2026-02-29' }, { inicio: '2026-12-16', fim: '2026-12-15' }, { cursor: { registradoEm: '2026-12-15T20:00:00Z', id: exclusion().id } }]) expect(() => listarInput145.parse({ ...scope, ...extra })).toThrow();
  });
  it('valida hash com cópia física decimal, sem depender da ordem de chaves', () => {
    const e = exclusion(); e.snapshot.contrato = { valor_principal: 100, status: 'ativo', user_id: 1, id: 41 };
    expect(validarExclusao145(e, 1, 3).id).toBe(e.id);
  });
  it('recusa hash falso, cópia alterada, tenant e geração divergentes', () => {
    const e = exclusion();
    for (const bad of [{ ...e, snapshotHash: 'f'.repeat(64) }, { ...e, ownerId: 2 }, { ...e, generation: 4 }, { ...e, snapshot: { ...e.snapshot, cliente: { ...e.snapshot.cliente, nome: 'Alterado' } } }]) expect(() => validarExclusao145(bad, 1, 3)).toThrow();
  });
  it('recusa parcela ou movimento de tenant alheio mesmo com novo hash válido', () => {
    const e = exclusion(); e.snapshot.parcelas[0]!.user_id = 2; e.snapshotCanonical = canonical145(e.snapshot); e.snapshotHash = createHash('sha256').update(e.snapshotCanonical).digest('hex');
    expect(() => validarExclusao145(e, 1, 3)).toThrow();
  });
  it('confirma replay original retornado por RPC com request/hash exatos', async () => {
    const i = input(), result = { ...scope, sessionScope: undefined, status: 'confirmada', requestId: i.requestId, request: i.request, payloadHash: hashPayload145(i.request), exclusao: exclusion() };
    const { sessionScope: _, ...data } = result;
    const rpc = vi.fn(async (_name: string, _args: Record<string, unknown>) => envelope(data));
    expect((await executarExclusao145({ rpc }, 1, i)).status).toBe('confirmada');
    expect(rpc.mock.calls[0]?.[0]).toBe('rpc_executar_emprestimos_excluidos145');
  });
  it('fence terminal só é aceito por conferir, não como sucesso de executar', async () => {
    const i = input(), result = { ownerId: 1, generation: 3, status: 'nao_executada', requestId: i.requestId, request: i.request, payloadHash: hashPayload145(i.request) };
    const client = { rpc: async () => envelope(result) };
    expect((await executarExclusao145(client, 1, i, true)).status).toBe('nao_executada');
    await expect(executarExclusao145(client, 1, i)).rejects.toThrow();
  });
  it('requestId/payload/generation adulterados não encerram intenção', async () => {
    const i = input(), r = { ownerId: 1, generation: 3, status: 'nao_executada', requestId: i.requestId, request: i.request, payloadHash: hashPayload145(i.request) };
    for (const patch of [{ generation: 4 }, { requestId: exclusion().id }, { payloadHash: 'c'.repeat(64) }, { request: { ...i.request, motivo: 'Outro motivo' } }]) await expect(executarExclusao145({ rpc: async () => envelope({ ...r, ...patch }) }, 1, i, true)).rejects.toThrow();
  });
  it.each(['40001','55P03','40P01','23505'])('concorrência/conflito SQL%s não vira sucesso', async code => {
    await expect(chamarExcluidos145({ rpc: async () => ({ data: null, error: { code } }) }, 'rpc', {})).rejects.toMatchObject({ code: 'CONFLICT' });
  });
  it('timeout e envelope incompleto nunca viram vazio/sucesso', async () => {
    for (const client of [{ rpc: async () => { throw Error('timeout'); } }, { rpc: async () => ({ data: null }) }, { rpc: async () => ({ ...envelope([]), status: 500 }) }]) await expect(chamarExcluidos145(client, 'rpc', {})).rejects.toThrow();
  });
  it('empresa adulterada recusa antes de RPC', async () => {
    const rpc = vi.fn(); await expect(executarExclusao145({ rpc }, 2, input())).rejects.toThrow(); expect(rpc).not.toHaveBeenCalled();
  });
  it('lê marcadores reais com owner/generation e filtro nomeados', async () => {
    const rpc = vi.fn(async () => envelope(page())); const r = await lerMarcadoresExclusoes145({ rpc }, 1, [41, 41], 3);
    expect(r).toEqual(page().itens); expect(rpc).toHaveBeenCalledWith('rpc_marcadores_emprestimos_excluidos145', expect.objectContaining({ p_user_id: 1, p_generation: 3, p_contrato_ids: [41] }));
  });
  it('guarda de nova intenção recusa excluído e permite contrato sem marcador', async () => { await expect(afirmarContratoOperacional145({ rpc: async () => envelope(page()) },1,41,3)).rejects.toMatchObject({code:'PRECONDITION_FAILED'}); await expect(afirmarContratoOperacional145({rpc:async()=>envelope(page([]))},1,41,3)).resolves.toBeUndefined(); });
  it('filtro vazio ainda exige RPC autorizado', async () => {
    const rpc = vi.fn(async () => envelope(page([]))); expect(await lerMarcadoresExclusoes145({ rpc }, 1, [], 3)).toEqual([]); expect(rpc).toHaveBeenCalledTimes(1);
  });
  it('pagina com corte constante e total integral, não só primeira página', async () => {
    const first = Array.from({ length: 500 }, (_, n) => ({ contratoId: n+1, parcelaIds: [], transacaoIds: [] }));
    const rpc = vi.fn().mockResolvedValueOnce(envelope({ ...page(), itens: first, total: 501, nextAfter: 500 })).mockResolvedValueOnce(envelope({ ...page(), itens: [{ contratoId: 501, parcelaIds: [], transacaoIds: [] }], total: 501 }));
    expect(await lerMarcadoresExclusoes145({ rpc }, 1, undefined, 3)).toHaveLength(501);
    expect(rpc.mock.calls[1]?.[1]).toMatchObject({ p_after: 500, p_corte: page().corte });
  });
  it('falha em contagem, corte, tenant ou ordem de páginas não vira []', async () => {
    for (const patch of [{ total: 2 }, { ownerId: 2 }, { generation: 4 }, { itens: [{ contratoId: 41, parcelaIds: [], transacaoIds: [] }, { contratoId: 40, parcelaIds: [], transacaoIds: [] }] }]) await expect(lerMarcadoresExclusoes145({ rpc: async () => envelope({ ...page(), ...patch }) }, 1, undefined, 3)).rejects.toThrow();
  });
  it('retira TODOS movimentos por contrato, parcela ou ID sem alterar array original', () => {
    const rows = [{ id: 70, contrato_id: 41, tipo: 'saida' }, { id: 71, parcela_id: 51, tipo: 'entrada' }, { id: 72, tipo: 'entrada' }, { id: 73, tipo: 'entrada' }];
    const split = particionarLedgerExcluidos145(rows, [{ contratoId: 41, parcelaIds: [51], transacaoIds: [72] }]);
    expect(split.operacionais).toEqual([rows[3]]); expect(split.excluidos).toEqual(rows.slice(0, 3)); expect(rows).toHaveLength(4);
  });
});

describe('Excluídos145 — gates fonte SQL', () => {
  const sql = readFileSync(new URL('../../drizzle/0079_emprestimos_excluidos145.sql', import.meta.url), 'utf8');
  it('captura documento físico cpf_cnpj no DTO cpf sem inventar coluna antiga', () => { expect(sql).toContain("'cpf',to_jsonb(x)->>'cpf_cnpj'"); expect(sql).not.toContain("to_jsonb(x)->>'cpf'"); });
  it('snapshot/intenção append-only, commit conjunto, RLS e ACL service-only', () => {
    expect(sql).toContain('DEFERRABLE INITIALLY DEFERRED'); expect(sql).toContain('ENABLE ROW LEVEL SECURITY'); expect(sql).toContain('BEFORE UPDATE OR DELETE'); expect(sql).toContain('BEFORE TRUNCATE'); expect(sql).toContain('TO service_role');
  });
  it('nove fachadas nominais e quatro guardas públicas sem substituição de funções antigas', () => {
    expect(sql.match(/CREATE FUNCTION public\.rpc_/g)).toHaveLength(9);
    expect([...sql.matchAll(/CREATE FUNCTION public\.(rpc_[a-z0-9_]+)\(/g)].map(m => m[1]).sort()).toEqual([
      'rpc_cotar_emprestimos_excluidos145', 'rpc_executar_emprestimos_excluidos145', 'rpc_conferir_emprestimos_excluidos145',
      'rpc_detalhe_emprestimos_excluidos145', 'rpc_listar_emprestimos_excluidos145', 'rpc_marcadores_emprestimos_excluidos145',
      'rpc_salvar_garantias139_emprestimos_excluidos145', 'rpc_salvar_promessas143_emprestimos_excluidos145', 'rpc_executar_obrigacoes51_emprestimos_excluidos145',
    ].sort());
    expect(sql.match(/CREATE TRIGGER exclusoes145_guard BEFORE/g)).toHaveLength(4); expect(sql).not.toContain('CREATE OR REPLACE'); expect(sql).not.toContain('DISABLE TRIGGER');
  });
  it('não altera contratos, parcelas, ledger, contas ou cadastro na exclusão', () => {
    expect(sql).not.toMatch(/(?:INSERT INTO|UPDATE|DELETE FROM) public\.(?:contratos|parcelas|transacoes_caixa|contas_caixa|clientes)\b/);
    expect(sql).toContain("estado:=obrigacoes51.estado(uid,cid)"); expect(sql).toContain('pg_try_advisory_xact_lock(34035,cid)');
  });
  it('CAS só avança selos técnicos com deltas comparados, verifica nativos51/52', () => {
    expect(sql).toContain('reduced IS DISTINCT FROM w.raw35'); expect(sql).toContain('reduced IS DISTINCT FROM w.raw37'); expect(sql).toContain('reduced IS DISTINCT FROM w.raw60'); expect(sql).toContain('PERFORM inclusao52.verificar()'); expect(sql).not.toMatch(/UPDATE (?:obrigacoes51|inclusao52)\.manifesto/);
  });
  it('ativo não é recusado por status, devolução/perda não é inventada', () => {
    expect(sql).not.toMatch(/c\.status\s*(?:<>|IS DISTINCT FROM)\s*'ativo'/); expect(sql).toContain("'caixaRealAlterado',false"); expect(sql).toContain("'nao_executada'"); expect(sql).toContain('"retirada_operacional"');
  });
});
