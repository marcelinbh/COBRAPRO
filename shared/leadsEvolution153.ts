// Etapa153: contrato de texto manual. Nenhum destino bruto ou texto no journal externo.
import { z } from 'zod';
import { scope151, uuid151, texto151, instanteUtc151, cursor151, type Scope151 } from './leads151';

export const pedido153 = z.object({
  leadId: uuid151,
  versaoEsperada: z.number().int().min(1).max(2147483646),
  // max é aplicado ANTES de trim; o provider não pode truncar um pedido aceito.
  texto: texto151(4000, 1),
}).strict();
export const prepararInput153 = scope151.extend({ requestId: uuid151, pedido: pedido153 }).strict();
export const confirmarInput153 = prepararInput153.extend({ preparoId: uuid151, confirmado: z.literal(true) }).strict();
export const resultadoInput153 = prepararInput153;
export const historicoInput153 = scope151.extend({ leadId: uuid151, cursor: cursor151.nullable(), limite: z.literal(25) }).strict();
const estado153 = z.enum(['preparado', 'enviando', 'nao_solicitado', 'desconhecido', 'aceito_evolution', 'entregue', 'lido', 'cancelado', 'recusado']);
const base153 = scope151.extend({ versao: z.literal('leads_evolution153_v1') }).strict();
const hash153 = z.string().regex(/^[a-f0-9]{64}$/);
// Códigos técnicos seguros, não mensagens/stack/PII recebidos de serviços externos.
const motivo153 = z.enum(['sem_whatsapp_privado', 'lead_indisponivel', 'versao_alterada', 'decisao_pendente', 'destino_alterado', 'preparo_expirado', 'lease_expirado', 'envio_bloqueado', 'provider_indisponivel', 'revalidacao_recusada', 'falha_antes_post', 'resultado_incerto', 'provider_sem_id', 'provider_colisao', 'cancelado_pelo_usuario']).nullable();
const messageId153 = z.string().min(1).max(256).refine(v => v === v.trim() && !/[\u0000-\u0020\u007f]/.test(v));
export const preparacao153 = base153.extend({
  requestId: uuid151, pedidoHash: hash153, leadId: uuid151,
  versaoEsperada: z.number().int().min(1).max(2147483646), preparoId: uuid151,
  expiraEm: instanteUtc151,
  destinoMascarado: z.string().min(1).max(64).refine(v => /^\+55 [*•][*•\s\-]*\d{4}$/.test(v)).nullable(),
  estado: z.enum(['preparado', 'recusado']), motivo: motivo153,
}).strict();
export const resultado153 = base153.extend({
  requestId: uuid151, pedidoHash: hash153, leadId: uuid151, estado: estado153,
  preparoId: uuid151.nullable(), messageId: messageId153.nullable(),
  instante: instanteUtc151.nullable(), motivo: motivo153,
}).strict().superRefine((v, ctx) => {
  if (['aceito_evolution', 'entregue', 'lido'].includes(v.estado) && (v.messageId === null || v.instante === null)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Aceite sem referência rastreável.' });
  }
});
export const leituraResultado153 = base153.extend({
  requestId: uuid151, pedidoHash: hash153, leadId: uuid151,
  estado: z.enum(['presente', 'ausente']), resultado: resultado153.nullable(),
}).strict().refine(v => (v.estado === 'presente') === (v.resultado !== null), 'Leitura inconsistente.');
export const historico153 = base153.extend({
  leadId: uuid151, itens: z.array(resultado153).max(25), proximoCursor: cursor151.nullable(),
}).strict();

export type Pedido153 = z.infer<typeof pedido153>;
export type PrepararInput153 = z.infer<typeof prepararInput153>;
export type ConfirmarInput153 = z.infer<typeof confirmarInput153>;
export type ResultadoInput153 = z.infer<typeof resultadoInput153>;
export type HistoricoInput153 = z.infer<typeof historicoInput153>;
export type Preparacao153 = z.infer<typeof preparacao153>;
export type Resultado153 = z.infer<typeof resultado153>;
export type LeituraResultado153 = z.infer<typeof leituraResultado153>;
export type Historico153 = z.infer<typeof historico153>;
export type Estado153 = z.infer<typeof estado153>;

/** SHA256 UTF8 no backend/SQL. Sem LF final, requestId ou sessionScope no hash. */
export function serializarPedido153(scope: Scope151, pedido: Pedido153): string {
  const s = scope151.parse(scope), p = pedido153.parse(pedido);
  return ['leads_evolution153_v1', String(s.ownerId), String(s.generation),
    p.leadId, String(p.versaoEsperada), p.texto].join('\n');
}
