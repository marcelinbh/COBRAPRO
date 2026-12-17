import { z } from 'zod';
import { dataRelatorio } from './reporting';

export const LIMITES149 = { contratos:20000,lote:50,parcelas:60,ledger:201,historico:201,operacoesContrato:201,operacoesEnvelope:1000,bytes:8000000,contas:262,livroContas:1000 } as const;
export const REGRA149 = 'recebimento_legado_sem_recalculo_v1';
const id=z.number().int().positive().max(2147483647);
const generation=z.number().int().nonnegative().safe();
const uuid=z.string().uuid();
const hash=z.string().regex(/^[0-9a-f]{64}$/);
const unicos=<T>(xs:T[])=>new Set(xs).size===xs.length;
const ids=(max:number)=>z.array(id).max(max).refine(unicos);
const operacoes=z.array(uuid).min(1).max(LIMITES149.operacoesContrato).refine(unicos);
const motivo=z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,99}$/);
const motivos=z.array(motivo).max(100).refine(unicos);
const civil=z.string().refine(v=>{try{return dataRelatorio(v)===v;}catch{return false;}});
/** Timestamptz nativo, com offset explícito; não confundir com DATE efetivo. */
export function instante149(raw:unknown):raw is string {
  if(typeof raw!=='string')return false;
  const m=/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(Z|[+-](\d{2}):(\d{2}))$/.exec(raw);
  if(!m||Number(m[2])>23||Number(m[3])>59||Number(m[4])>59||Number(m[6]??0)>15||Number(m[7]??0)>59)return false;
  try{return dataRelatorio(m[1])===m[1]&&Number.isFinite(Date.parse(raw));}catch{return false;}
}
const instante=z.string().refine(instante149);
const moeda=z.string().regex(/^(0|[1-9][0-9]{0,9})\.[0-9]{2}$/);
const linha=z.record(z.string(),z.unknown());
const snapshot=z.object({contrato:linha,parcelas:z.array(linha).min(1).max(LIMITES149.parcelas),ledger:z.array(linha).max(LIMITES149.ledger),historico:z.array(linha).max(LIMITES149.historico),contas:z.array(linha).min(1).max(LIMITES149.contas),livroContas:z.array(linha).max(LIMITES149.livroContas)}).strict();
export const payload149=z.object({userId:id,contratoId:id,parcelaId:id,contaCaixaId:id,valorRecebido:moeda,totalExigido:moeda,dataPagamento:civil,estadoHash:hash,regra:z.literal(REGRA149),observacoes:z.string().max(1000).nullable()}).strict();
export const cotacao149=z.object({elegivel:z.literal(true),regra:z.literal(REGRA149),contratoId:id,parcelaId:id,contaCaixaId:id,totalExigido:moeda,estadoHash:hash,dataPagamento:civil,validadeDataCivil:civil}).strict();
export const resultado149=z.object({success:z.literal(true),repetida:z.literal(false),operationId:uuid,contratoId:id,parcelaId:id,contaCaixaId:id,transacaoCaixaId:z.string().regex(/^[1-9]\d*$/).refine(v=>Number.isSafeInteger(Number(v))&&Number(v)<=2147483647),valorRecebido:moeda,totalExigido:moeda,valorPagoAcumulado:moeda,saldoResidual:z.literal('0.00'),status:z.literal('paga'),contratoStatus:z.enum(['ativo','atrasado','quitado']),dataPagamento:civil,regra:z.literal(REGRA149)}).strict();
/** DDL0034: auditoria separada, sem payload/hashPayload/family de147. */
export const operacao149=z.object({
  id:uuid,user_id:id,chave_idempotencia:uuid,hash_payload:hash,contrato_id:id,parcela_id:id,conta_id:id,
  payload:payload149,resultado:resultado149,concluida_em:instante,
  fonte:z.literal('legados_operacoes'),payload_canonico149:z.string().min(2).max(LIMITES149.bytes),
  auditoria:z.object({operacao_id:uuid,user_id:id,hash_payload:hash,antes:snapshot,depois:snapshot,cotacao:cotacao149,resultado:resultado149,transacao_id:id,historico_id:z.number().int().positive().safe(),created_at:instante}).strict(),
}).strict();
export const coberturaEventos149Schema=z.object({
  ownerId:id,generation,contratoId:id,familia:z.literal('legado34'),estadoEventos:z.literal('comprovada'),
  leituraIntegral:z.literal(true),cadeiaDesdeAncoraAteAtualComprovada:z.literal(true),todosRecebimentosObservadosAuditados:z.literal(true),
  origemComprovada:z.literal(false),composicao:z.literal('desconhecida'),rankingElegivel:z.literal(false),
  parcelaIds:ids(LIMITES149.parcelas).min(1),transacaoIds:ids(LIMITES149.ledger),operacaoIds:operacoes,recebimentoTransacaoIds:ids(LIMITES149.operacoesContrato).min(1),
  ancoraHashPg:hash,terminalHashPg:hash,motivos:z.tuple([]),limitacoes:z.tuple([z.literal('raiz_legada_nao_atestada'),z.literal('composicao_legada_desconhecida')]),
}).strict();
const rota149=z.discriminatedUnion('rota',[
  z.object({contratoId:id,rota:z.literal('delegar148'),coberturaEventos149:z.null(),motivos:z.tuple([])}).strict(),
  z.object({contratoId:id,rota:z.literal('recusada'),coberturaEventos149:z.null(),motivos:motivos.min(1)}).strict(),
  z.object({contratoId:id,rota:z.literal('legado34'),coberturaEventos149:coberturaEventos149Schema,motivos:z.tuple([])}).strict(),
]);
export const receipts149Schema=z.object({versao:z.literal('receipts149_v1'),ownerId:id,generation,contratos:z.array(rota149).min(1).max(LIMITES149.lote),operacoes34:z.array(operacao149).max(LIMITES149.operacoesEnvelope)}).strict();
export type Operacao149=z.infer<typeof operacao149>;
export type CoberturaEventos149=z.infer<typeof coberturaEventos149Schema>;
export type Receipts149=z.infer<typeof receipts149Schema>;
/** Somente sidecars aceitos; recusas não recebem IDs de evidência nem provas. */
export type Historico149=NonNullable<import('../server/services/relatorios147Avaliacao').Historico147>&{coberturaEventos149?:CoberturaEventos149[]};
