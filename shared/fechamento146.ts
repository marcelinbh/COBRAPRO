import { z } from 'zod';
import { id145, generation145, hash145, uuid145, data145, instante145, dinheiro145, canonical145 } from './emprestimosExcluidos145';
export { canonical145 as canonical146 };
export const texto146 = (min:number,max:number) => z.string().min(min).max(max).refine(s=>s===s.trim()&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s),'Texto deve estar aparado e sem controles.');
const rev146=z.number().int().nonnegative().max(2147483646);
export const escopo146=z.object({ownerId:id145,generation:generation145,sessionScope:hash145}).strict();
export const diaInput146=escopo146.extend({data:data145}).strict();
export const listarInput146=escopo146.extend({inicio:data145,fim:data145,offset:z.number().int().min(0).max(1000000).default(0),limite:z.number().int().min(1).max(100).default(25)}).strict().refine(v=>v.inicio<=v.fim,'Período invertido.');
/** Resultado exato de soma/subtração do ledger: não é domínio de entrada (25 dígitos). */
export const derivado146=z.string().regex(/^-?(0|[1-9][0-9]*)\.[0-9]{2}$/);
export const contagem146=z.object({contaId:id145,valor:dinheiro145,motivo:texto146(0,1000)}).strict();
const fechar146=z.object({acao:z.literal('fechar'),data:data145,sessionScope:hash145,versaoEsperada:rev146,estadoHash:hash145,contagens:z.array(contagem146).min(1).max(1000),observacao:texto146(0,1000),motivoRetrospectivo:texto146(0,1000),confirmado:z.literal(true)}).strict();
const reabrir146=z.object({acao:z.literal('reabrir'),data:data145,sessionScope:hash145,versaoEsperada:rev146,fechamentoId:uuid145,motivo:texto146(10,1000),confirmado:z.literal(true)}).strict();
export const request146=z.discriminatedUnion('acao',[fechar146,reabrir146]);
export const executarInput146=escopo146.extend({requestId:uuid145,request:request146}).strict().refine(v=>v.request.sessionScope===v.sessionScope,'Sessão do pedido divergente.');
export const conta146=z.object({contaId:id145,nome:z.string().min(1),tipo:z.enum(['caixa','banco','digital']),ativo:z.boolean(),saldoBase:dinheiro145,abertura:derivado146,entradas:derivado146,saidas:derivado146,esperado:derivado146,realEsperado:derivado146,omitidoLiquido:derivado146}).strict();
export const movimento146=z.object({id:id145,contaId:id145,tipo:z.enum(['entrada','saida']),categoria:z.string().nullable(),valor:dinheiro145,data:data145,contratoId:id145.nullable(),parcelaId:id145.nullable(),registradoEm:instante145}).strict();
export const snapshot146=z.object({ownerId:id145,generation:generation145,data:data145,contas:z.array(conta146).max(1000),movimentos:z.array(movimento146),omitidos:z.array(movimento146)}).strict();
export const situacao146=z.enum(['aberto','fechado','reaberto','fechado_com_evento_posterior']);
export const previa146=escopo146.extend({data:data145,versao:rev146,estadoHash:hash145,snapshot:snapshot146,snapshotHash:hash145,snapshotCanonical:z.string(),corte:instante145,situacao:situacao146}).strict();
export const declaracao146=contagem146.extend({esperado:derivado146,diferenca:derivado146}).strict();
export const fechamento146=z.object({id:uuid145,ownerId:id145,generation:generation145,data:data145,versao:rev146,autorId:id145,requestId:uuid145,sessionScope:hash145,registradoEm:instante145,corte:instante145,snapshot:snapshot146,snapshotHash:hash145,snapshotCanonical:z.string(),contagens:z.array(declaracao146),observacao:texto146(0,1000),motivoRetrospectivo:texto146(0,1000)}).strict();
export const evento146=z.object({id:uuid145,ownerId:id145,generation:generation145,data:data145,versao:rev146,autorId:id145,requestId:uuid145,sessionScope:hash145,tipo:z.enum(['fechar','reabrir']),fechamentoId:uuid145,motivo:texto146(0,1000),registradoEm:instante145}).strict();
export const consulta146=escopo146.extend({data:data145,versao:rev146,situacao:situacao146,fechamentos:z.array(fechamento146),eventos:z.array(evento146)}).strict();
export const lista146=escopo146.extend({inicio:data145,fim:data145,offset:rev146,limite:z.number().int().positive(),total:rev146,nextOffset:rev146.nullable(),itens:z.array(z.object({data:data145,versao:rev146,tipo:z.enum(['fechar','reabrir']),fechamentoId:uuid145,registradoEm:instante145}).strict())}).strict();
const recibo146=z.object({ownerId:id145,generation:generation145,requestId:uuid145,request:request146,payloadHash:hash145}).strict();
export const resultado146=z.discriminatedUnion('status',[recibo146.extend({status:z.literal('confirmada'),evento:evento146,fechamento:fechamento146}).strict(),recibo146.extend({status:z.literal('nao_executada')}).strict()]);
export type Request146=z.infer<typeof request146>;
export type Previa146=z.infer<typeof previa146>;
export type Fechamento146=z.infer<typeof fechamento146>;
export type Consulta146=z.infer<typeof consulta146>;
export type Intencao146=z.infer<typeof executarInput146>;
export type Snapshot146=z.infer<typeof snapshot146>;
export function centavos146(v:string):bigint {derivado146.parse(v);const neg=v[0]==='-', [i,d]=(neg?v.slice(1):v).split('.');return (BigInt(i!)*100n+BigInt(d!))*(neg?-1n:1n);}
export function decimal146(n:bigint):string {const a=n<0n?-n:n;return `${n<0n?'-':''}${a/100n}.${String(a%100n).padStart(2,'0')}`;}
export function normalizarContagem146(v:string):string {const s=v.trim().replace(',','.');if(!/^-?(0|[1-9][0-9]{0,24})(?:\.[0-9]{1,2})?$/.test(s))throw Error('Informe o valor; use no máximo duas casas decimais.');const [i,d='']=s.split('.');return dinheiro145.parse(i+'.'+d.padEnd(2,'0'));}
/** Validação estrutural de universo e reconciliação disponível também ao cliente. */
export function validarSnapshot146(raw:unknown,uid:number,generation:number,data:string):Snapshot146 {
 const s=snapshot146.parse(raw);if(s.ownerId!==uid||s.generation!==generation||s.data!==data)throw Error('Snapshot de outro escopo.');
 const accounts=new Map(s.contas.map(c=>[c.contaId,c]));if(accounts.size!==s.contas.length)throw Error('Conta duplicada.');
 const ids=new Set<number>();
 for(const m of [...s.movimentos,...s.omitidos]){if(ids.has(m.id)||!accounts.has(m.contaId)||m.data>data||centavos146(m.valor)<=0n)throw Error('Movimento inválido.');ids.add(m.id);}
 for(const c of s.contas){let opening=centavos146(c.saldoBase),en=0n,out=0n,om=0n;
  for(const m of s.movimentos.filter(m=>m.contaId===c.contaId)){const v=centavos146(m.valor)*(m.tipo==='entrada'?1n:-1n);if(m.data<data)opening+=v;else if(m.tipo==='entrada')en+=v;else out-=v;}
  for(const m of s.omitidos.filter(m=>m.contaId===c.contaId))om+=centavos146(m.valor)*(m.tipo==='entrada'?1n:-1n);
  if(opening!==centavos146(c.abertura)||en!==centavos146(c.entradas)||out!==centavos146(c.saidas)||opening+en-out!==centavos146(c.esperado)||om!==centavos146(c.omitidoLiquido)||opening+en-out+om!==centavos146(c.realEsperado))throw Error('Saldo operacional não reconcilia.');
 }
 return s;
}
export function validarContagens146(s:Snapshot146,contagens:unknown){const cs=z.array(contagem146).parse(contagens);const byId=new Map(cs.map(c=>[c.contaId,c]));if(cs.length!==s.contas.length||byId.size!==cs.length||!cs.length)throw Error('Informe todas as contas exatamente uma vez.');return s.contas.map(c=>{const count=byId.get(c.contaId);if(!count)throw Error('Conta ausente.');const n=centavos146(count.valor),d=n-centavos146(c.esperado);if(c.tipo==='caixa'&&n<0n)throw Error('Contagem física não pode ser negativa.');if(d!==0n&&count.motivo.length<10)throw Error('Justifique a diferença desta conta (10–1000 caracteres).');return {...count,esperado:c.esperado,diferenca:decimal146(d)};});}
