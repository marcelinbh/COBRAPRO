import { z } from 'zod';
import { garantias139Schema, type Garantia139 } from './garantias139';
import { jsonMultimodalSeguro, validarEntradaCriacaoMultimodal, normalizarRecuperacaoMultimodal, type EntradaMultimodal } from './emprestimosMultimodalCalculo';
import { financialIntentRecoveryInput, assertRecoveryEvidence, type RecoveryRequest } from './financialIntentRecovery';

export type EntradaCriacaoGarantias139 = EntradaMultimodal & { garantias: Garantia139[] };
export type EntradaCadastro139 = EntradaMultimodal | EntradaCriacaoGarantias139;
export function temGarantias139(value: unknown): value is EntradaCriacaoGarantias139 {
  return value !== null && typeof value === 'object' && Object.hasOwn(value, 'garantias');
}
function validar139(value: unknown): EntradaCriacaoGarantias139 {
  if (!jsonMultimodalSeguro(value) || !temGarantias139(value)) throw new Error('Pedido de garantias inválido.');
  const { garantias, ...financeiro } = value;
  validarEntradaCriacaoMultimodal(financeiro);
  const itens = garantias139Schema.min(1).parse(garantias);
  return { ...financeiro, garantias: itens } as EntradaCriacaoGarantias139;
}
export const entradaCriacaoGarantias139Schema = z.preprocess((value, ctx) => {
  try { return validar139(value); }
  catch { ctx.addIssue({ code: 'custom', message: 'Preencha a descrição dos bens e confira o valor combinado.' }); return z.NEVER; }
}, z.custom<EntradaCriacaoGarantias139>(value => temGarantias139(value)));
export function financeiroCriacao139(value: EntradaCriacaoGarantias139): EntradaMultimodal {
  const { garantias: _garantias, ...financeiro } = entradaCriacaoGarantias139Schema.parse(value);
  return financeiro;
}
export function validarRecuperacaoGarantias139(value: unknown): RecoveryRequest {
  if (!jsonMultimodalSeguro(value)) throw new Error('Reconciliação de garantias inválida.');
  const request = financialIntentRecoveryInput.parse(value);
  if (request.family !== 'multimodal_criar' || Object.hasOwn(request.payload, 'idempotencyKey')) throw new Error('Família de garantias inválida.');
  entradaCriacaoGarantias139Schema.parse({ ...request.payload, idempotencyKey: request.idempotencyKey });
  return request;
}
export const recuperacaoGarantias139Schema = z.preprocess((value, ctx) => {
  try { return validarRecuperacaoGarantias139(value); }
  catch { ctx.addIssue({ code: 'custom', message: 'Preserve a intenção original de garantias.' }); return z.NEVER; }
}, financialIntentRecoveryInput);
/** A nova RPC prova o journal inicial de bens; o parser financeiro segue intacto. */
export function normalizarRecuperacaoGarantias139(value: unknown, ownerId: number, input: unknown) {
  const request = validarRecuperacaoGarantias139(input);
  if (!jsonMultimodalSeguro(value)) throw new Error('Reconciliação de garantias não comprovada.');
  const evidence = assertRecoveryEvidence(value, ownerId, request);
  const { garantias: _garantias, ...financeiro } = request.payload;
  const normalized = normalizarRecuperacaoMultimodal({ ...evidence, payload: financeiro }, ownerId, { ...request, payload: financeiro });
  return { ...normalized, payload: request.payload, payloadHash: evidence.payloadHash };
}
