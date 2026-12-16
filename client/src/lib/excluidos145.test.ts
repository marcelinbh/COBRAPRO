import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { canonical145, executarInput145, listarInput145, type Exclusao145, type Intencao145 } from '../../../shared/emprestimosExcluidos145';
import { moedaExcl145, textoExcl145, dataExcl145, shaExcl145, validarCopia145, validarConfirmacao145 } from './excluidos145';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const id = 'a0000000-0000-4000-8000-000000000145';
function fixture(): Exclusao145 {
  const snapshot = { contrato: { id: 31, user_id: 901, cliente_id: 71, valor_principal: '1000.00' },
    cliente: { id: 71, nome: 'Cliente fictício do ensaio145', cpf: null },
    parcelas: [{ id: 101, contrato_id: 31, user_id: 901, cliente_id: 71, valor_original: '1100.00' }],
    pagamentos: [{ id: 501, user_id: 901, contrato_id: 31, parcela_id: 101, valor: '300.00' }],
    movimentos: [{ id: 500, user_id: 901, contrato_id: 31, parcela_id: null, valor: '1000.00' },
      { id: 501, user_id: 901, contrato_id: null, parcela_id: 101, valor: '300.00' }],
    estadoObrigacoes: { saldo: '800.00' }, componentesPagamentos: 'nao_disponiveis_no_ledger' as const,
    autor: { id: 901, nome: 'Titular fictício' } };
  const snapshotCanonical = canonical145(snapshot);
  return { id, ownerId: 901, generation: 1, contratoId: 31, clienteId: 71, autorId: 901, autorNome: 'Titular fictício',
    motivo: 'Contrato registrado em duplicidade', registradoEm: '2026-12-15T20:00:00.000Z', dataEfetiva: '2026-12-15', versao: 1,
    snapshotHash: hash(snapshotCanonical), snapshotCanonical, snapshot,
    impacto: { capitalOriginal: '1000.00', saldoObrigacaoRetirado: '800.00', entradasRetiradas: '300.00', saidasRetiradas: '1000.00',
      liquidoRetirado: '-700.00', quantidadePagamentos: 1, caixaRealAlterado: false } };
}
function intention(): Intencao145 {
  return executarInput145.parse({ ownerId: 901, sessionScope: 'a'.repeat(64), generation: 1, requestId: 'b0000000-0000-4000-8000-000000000145',
    request: { contratoId: 31, estadoHash: 'b'.repeat(64), referencia: '2026-12-15', motivo: 'Contrato registrado em duplicidade',
      destinoSaldo: 'retirada_operacional', reconheceRetirada: true, reconheceSemDevolucao: true } });
}
function confirmation(input = intention(), copy = fixture()) {
  return { ownerId: input.ownerId, generation: input.generation, requestId: input.requestId, request: input.request,
    payloadHash: hash(canonical145(input.request)), exclusao: copy };
}
function resign(copy: Exclusao145) {
  copy.snapshotCanonical = canonical145(copy.snapshot); copy.snapshotHash = hash(copy.snapshotCanonical); return copy;
}

describe('excluídos145: apresentação exata', () => {
  it.each([['0.00', 'R$ 0,00'], ['1234.56', 'R$ 1.234,56'], ['-700.00', '- R$ 700,00'],
    ['9999999999999999999999999.99', 'R$ 9.999.999.999.999.999.999.999.999,99']])('formata %s sem conversão binária', (raw, expected) => {
    expect(moedaExcl145(raw)).toBe(expected);
  });
  it.each([null, undefined, 0, 1.25, '1.2', '1,20', '01.00', 'NaN', '1e3', ''])('não inventa dinheiro para %s', raw => {
    expect(moedaExcl145(raw)).toBe('Não registrado');
  });
  it('preserva zero, distingue ausências e mantém referência civil sem deslocamento de fuso', () => {
    expect(textoExcl145(0)).toBe('0'); expect(textoExcl145(null)).toBe('Não registrado');
    expect(dataExcl145('2026-12-15')).toBe('15/12/2026');
    expect(dataExcl145('2026-12-16T01:00:00Z')).toContain('15/12/2026');
  });
  it('usa os mesmos bytes UTF-8 e a mesma forma canônica do contrato compartilhado', async () => {
    const value = canonical145({ nome: 'Conceição', total: '0.00', nested: { z: 1, a: 2 } });
    expect(await shaExcl145(value)).toBe(hash(value));
    expect(canonical145({ zz: 1, a: 2 })).toBe(canonical145({ a: 2, zz: 1 }));
  });
});

describe('excluídos145: cópia e confirmação privadas', () => {
  it('aceita cópia íntegra da própria empresa e movimento vinculado somente à parcela', async () => {
    const value = fixture(); expect(await validarCopia145(value, 901, 1, id)).toEqual(value);
  });
  it.each([[902, 1, id], [901, 2, id], [901, 1, 'c0000000-0000-4000-8000-000000000145']] as const)('recusa owner, geração ou ID divergente', async (owner, generation, selected) => {
    await expect(validarCopia145(fixture(), owner, generation, selected)).rejects.toThrow();
  });
  it('recusa conteúdo alterado, mesmo quando o JSON sintaticamente válido é recebido', async () => {
    const copy = fixture(); copy.snapshot.cliente.nome = 'Nome alterado';
    await expect(validarCopia145(copy, 901, 1)).rejects.toThrow('integridade');
  });
  it('recusa hash errado e JSON canônico inválido', async () => {
    const a = fixture(); a.snapshotHash = 'f'.repeat(64);
    await expect(validarCopia145(a, 901, 1)).rejects.toThrow();
    const b = fixture(); b.snapshotCanonical = '{';
    await expect(validarCopia145(b, 901, 1)).rejects.toThrow();
  });
  it.each(['contrato', 'cliente', 'autor', 'parcela', 'movimento'] as const)('recusa vínculo %s mesmo com hash válido', async kind => {
    const copy = fixture();
    if (kind === 'contrato') copy.snapshot.contrato.id = 99;
    if (kind === 'cliente') copy.snapshot.cliente.id = 99;
    if (kind === 'autor') copy.snapshot.autor.id = 99;
    if (kind === 'parcela') copy.snapshot.parcelas[0]!.user_id = 902;
    if (kind === 'movimento') copy.snapshot.movimentos[1]!.parcela_id = 102;
    await expect(validarCopia145(resign(copy), 901, 1)).rejects.toThrow('vínculos');
  });
  it('confirma exclusivamente a intenção e os identificadores originais', async () => {
    expect((await validarConfirmacao145(confirmation(), intention())).id).toBe(id);
  });
  it.each(['owner', 'generation', 'uuid', 'payload', 'request'] as const)('recusa confirmação com %s divergente', async field => {
    const reply = confirmation();
    if (field === 'owner') reply.ownerId = 902;
    if (field === 'generation') reply.generation = 2;
    if (field === 'uuid') reply.requestId = 'd0000000-0000-4000-8000-000000000145';
    if (field === 'payload') reply.payloadHash = 'e'.repeat(64);
    if (field === 'request') reply.request = { ...reply.request, motivo: 'Outro motivo' };
    await expect(validarConfirmacao145(reply, intention())).rejects.toThrow('pedido');
  });
  it.each(['contrato', 'motivo', 'data'] as const)('recusa cópia válida de %s diferente da intenção', async field => {
    const copy = fixture();
    if (field === 'contrato') { copy.contratoId = 32; copy.snapshot.contrato.id = 32; copy.snapshot.parcelas.forEach(p => p.contrato_id = 32); copy.snapshot.movimentos[0]!.contrato_id = 32; }
    if (field === 'motivo') copy.motivo = 'Motivo diferente da intenção';
    if (field === 'data') copy.dataEfetiva = '2026-12-16';
    await expect(validarConfirmacao145(confirmation(intention(), resign(copy)), intention())).rejects.toThrow('intenção');
  });
});

describe('excluídos145: pedidos estritos', () => {
  it('exige as duas confirmações e não aceita autoridade adicional em input', () => {
    const input = intention();
    expect(executarInput145.safeParse({ ...input, request: { ...input.request, reconheceSemDevolucao: false } }).success).toBe(false);
    expect(executarInput145.safeParse({ ...input, role: 'admin' }).success).toBe(false);
  });
  it('valida datas reais, período e corte obrigatório da paginação', () => {
    const scope = { ownerId: 901, sessionScope: 'a'.repeat(64), generation: 1 };
    expect(listarInput145.safeParse({ ...scope, inicio: '2026-02-30' }).success).toBe(false);
    expect(listarInput145.safeParse({ ...scope, inicio: '2026-12-16', fim: '2026-12-15' }).success).toBe(false);
    expect(listarInput145.safeParse({ ...scope, cursor: { registradoEm: '2026-12-15T20:00:00Z', id } }).success).toBe(false);
    expect(listarInput145.safeParse({ ...scope, busca: '', inicio: null, fim: null }).success).toBe(true);
  });
});

// Regressão: a coluna física saldo_residual não representa a dívida integral aberta.
describe('excluídos145: saldo efetivo da cópia', () => {
  function comProjecao() {
    const copy = fixture();
    copy.snapshot.parcelas[0]!.saldo_residual = 0;
    copy.snapshot.estadoObrigacoes = { versao: 'obrigacoes51_v1', userId: 901, contratoId: 31,
      statusObrigacao: 'ativo', arquivado: false, obrigacaoAdicional: '0.00', parcelas: [{ parcelaId: 101,
        statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '800.00',
        componenteAdicional: '0.00', arquivada: false }] };
    return copy;
  }
  it('mostra obrigação capturada mesmo quando residual físico é zero', async () => {
    const { saldoParcelaExcl145 } = await import('./excluidos145');
    expect(saldoParcelaExcl145(comProjecao(), 101)).toBe('800.00');
  });
  it('preserva zero efetivo confirmado', async () => {
    const { saldoParcelaExcl145 } = await import('./excluidos145');
    const copy = comProjecao();
    (copy.snapshot.estadoObrigacoes.parcelas as any[])[0].obrigacaoAtual = '0.00';
    expect(saldoParcelaExcl145(copy, 101)).toBe('0.00');
  });
  it.each(['owner', 'contrato', 'parcela', 'duplicada', 'dinheiro', 'ausente'])('não infere saldo na projeção %s', async kind => {
    const { saldoParcelaExcl145 } = await import('./excluidos145');
    const copy = comProjecao(), state = copy.snapshot.estadoObrigacoes;
    if (kind === 'owner') state.userId = 902;
    if (kind === 'contrato') state.contratoId = 32;
    if (kind === 'parcela') (state.parcelas as any[])[0].parcelaId = 102;
    if (kind === 'duplicada') (state.parcelas as any[]).push({ ...(state.parcelas as any[])[0] });
    if (kind === 'dinheiro') (state.parcelas as any[])[0].obrigacaoAtual = 800;
    if (kind === 'ausente') copy.snapshot.estadoObrigacoes = {};
    expect(saldoParcelaExcl145(copy, 101)).toBeNull();
  });
});
