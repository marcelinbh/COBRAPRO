import { TRPCError } from '@trpc/server';
import type { ClienteEmprestimosRpc } from './emprestimosRpc';
import { chamarMultimodal, validarCriacaoMultimodal } from './emprestimosMultimodalRpc';
import { normalizarResultadoCriacaoMultimodal } from '../../shared/emprestimosMultimodalCalculo';
import { entradaCriacaoGarantias139Schema, financeiroCriacao139, validarRecuperacaoGarantias139, normalizarRecuperacaoGarantias139 } from '../../shared/criacaoGarantias139';
import { estadoGarantias139Schema, consultaGarantias139Schema, salvarGarantias139Schema } from '../../shared/garantias139';
import { canonicalIntent } from '../../shared/financialIntentRecovery';

export async function criarGarantias139(client: ClienteEmprestimosRpc, ownerId: number, input: unknown) {
  const envelope = entradaCriacaoGarantias139Schema.parse(input);
  const financeira = financeiroCriacao139(envelope);
  const { entrada: i, calculo: c, multaAtraso, jurosMoraDiario } = validarCriacaoMultimodal(ownerId, financeira);
  const value = await chamarMultimodal(client, 'rpc_criar_garantias139', {
    p_user_id: ownerId, p_chave_idempotencia: i.idempotencyKey, p_cliente_id: i.clienteId, p_conta_caixa_id: i.contaCaixaId,
    p_modalidade: i.modalidade, p_tipo_taxa: i.tipoTaxa, p_valor_principal: c.valorPrincipal, p_taxa_juros: c.taxaJuros,
    p_numero_parcelas: i.numeroParcelas, p_data_inicio: i.dataInicio, p_data_desembolso: i.dataDesembolso, p_vencimentos: i.vencimentos,
    p_descricao: i.descricao?.trim() || null, p_observacoes: i.observacoes?.trim() || null,
    p_multa_atraso: multaAtraso, p_juros_mora_diario: jurosMoraDiario, p_garantias: envelope.garantias,
  });
  try { return normalizarResultadoCriacaoMultimodal(value, financeira); }
  catch { throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Criação com garantias sem confirmação. Preserve UUID e pedido originais.' }); }
}
function estado139(value: unknown, ownerId: number, contratoId: number) {
  const parsed = estadoGarantias139Schema.safeParse(value);
  if (!parsed.success || parsed.data.ownerId !== ownerId || parsed.data.contratoId !== contratoId) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Garantias não confirmadas para este empréstimo.' });
  return parsed.data;
}
export async function lerGarantias139(client: ClienteEmprestimosRpc, ownerId: number, input: unknown) {
  const i = consultaGarantias139Schema.parse(input);
  if (i.ownerId !== ownerId) throw new TRPCError({ code: 'CONFLICT', message: 'Empresa mudou; consulte novamente.' });
  const value = await chamarMultimodal(client, 'rpc_estado_garantias139', { p_user_id: ownerId, p_contrato_id: i.contratoId });
  return estado139(value, ownerId, i.contratoId);
}
export async function salvarGarantias139(client: ClienteEmprestimosRpc, ownerId: number, input: unknown) {
  const i = salvarGarantias139Schema.parse(input);
  if (i.ownerId !== ownerId) throw new TRPCError({ code: 'CONFLICT', message: 'Empresa mudou; preserve o pedido.' });
  const value = await chamarMultimodal(client, 'rpc_salvar_garantias139_emprestimos_excluidos145', { p_user_id: ownerId, p_contrato_id: i.contratoId, p_chave: i.chave, p_versao_esperada: i.versaoEsperada, p_garantias: i.garantias });
  const result = estado139(value, ownerId, i.contratoId);
  if (result.versao !== i.versaoEsperada + 1 || canonicalIntent(result.garantias) !== canonicalIntent(i.garantias)) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Alteração de garantias não confirmada. Preserve o mesmo pedido.' });
  return result;
}
export async function reconciliarGarantias139(client: ClienteEmprestimosRpc, ownerId: number, input: unknown) {
  const i = validarRecuperacaoGarantias139(input);
  const value = await chamarMultimodal(client, 'rpc_reconciliar_garantias139', { p_user_id: ownerId, p_family: i.family, p_chave: i.idempotencyKey, p_request: i.payload });
  try { return normalizarRecuperacaoGarantias139(value, ownerId, i); }
  catch { throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Reconciliação com garantias não comprovada; preserve UUID e pedido.' }); }
}
