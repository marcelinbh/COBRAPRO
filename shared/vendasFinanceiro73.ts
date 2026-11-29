import { z } from 'zod';
import { canonical51 } from './obrigacoes51';
export { canonical51 };
export const FAMILY74 = 'vendas73_v1' as const;
export const COMMANDS74 = ['abrir_estoque','emitir','receber','renunciar','estornar','devolver'] as const;
export const MAX74 = 999999999999999n;
export const id74 = z.number().int().min(1).max(2147483647);
const qty0 = z.number().int().min(0).max(2147483647);
export const hash74 = z.string().regex(/^[a-f0-9]{64}$/);
export const uuid74 = z.string().regex(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/).refine(s=>s!=='00000000-0000-0000-0000-000000000000');
export const money74 = z.string().regex(/^(0|[1-9][0-9]{0,12})\.[0-9]{2}$/);
export const positive74 = money74.refine(s=>s!=='0.00');
export const date74 = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{
 const [y,m,d]=s.split('-').map(Number); const leap=y%4===0&&(y%100!==0||y%400===0);
 return y>=1&&y<=9999&&m>=1&&m<=12&&d>=1&&d<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m-1];
},'DATE civil inválida.');
export function cents74(s:string):bigint { return BigInt(money74.parse(s).replace('.','')); }
export function amount74(n:bigint):string { if(n<0n||n>MAX74)throw Error('Limite monetário excedido.');return `${n/100n}.${String(n%100n).padStart(2,'0')}`; }
export function inputMoney74(s:string):string { if(!/^(0|[1-9][0-9]{0,12})([,.][0-9]{1,2})?$/.test(s))throw Error('Valor inválido; use centavos sem arredondar.');const [a,b='']=s.replace(',','.').split('.');return positive74.parse(`${a}.${b.padEnd(2,'0')}`); }
/** Rejeita getters, sparse arrays, símbolos, ciclos e instâncias antes de qualquer acesso Zod. */
export function plain74(v:unknown,seen=new Set<object>(),depth=0):void {
 if(depth>40)throw Error('JSON muito profundo.');
 if(v===null||typeof v==='string'||typeof v==='boolean')return;
 if(typeof v==='number'){if(!Number.isSafeInteger(v))throw Error('Número não inteiro.');return;}
 if(typeof v!=='object')throw Error('JSON inválido.');
 if(seen.has(v))throw Error('JSON cíclico.');seen.add(v);
 const array=Array.isArray(v),proto=Object.getPrototypeOf(v);
 if(proto!==(array?Array.prototype:Object.prototype)&&!(proto===null&&!array))throw Error('Objeto não JSON.');
 const desc=Object.getOwnPropertyDescriptors(v); const keys=Reflect.ownKeys(v);
 if(array){if(keys.length!==(v as unknown[]).length+1)throw Error('Array não denso.');for(let i=0;i<(v as unknown[]).length;i++)if(!Object.hasOwn(v,i))throw Error('Array esparso.');}
 for(const key of keys){if(array&&key==='length')continue;if(typeof key!=='string')throw Error('Símbolo inválido.');const d=desc[key];if(!d.enumerable||!Object.hasOwn(d,'value'))throw Error('Acessor inválido.');plain74(d.value,seen,depth+1);}
 seen.delete(v);
}
export function parse74<T extends z.ZodTypeAny>(schema:T,value:unknown):z.infer<T> { plain74(value);return schema.parse(value); }
function ordered<T>(xs:T[],key:(x:T)=>number|string){for(let i=1;i<xs.length;i++)if(key(xs[i-1])>=key(xs[i]))throw Error('Ordem ou referência duplicada.');}
function sum(xs:string[]):bigint { const n=xs.reduce((a,s)=>a+cents74(s),0n);amount74(n);return n; }
const allocation=z.object({recebivel_id:id74,valor:positive74}).strict();
const allocations=z.array(allocation).min(1).max(121);
const entry=z.object({conta_id:id74,valor:positive74}).strict();
const requestBase=z.discriminatedUnion('comando',[
 z.object({comando:z.literal('abrir_estoque'),produto_id:id74,quantidade:id74}).strict(),
 z.object({comando:z.literal('emitir'),modalidade:z.enum(['avista','parcelada']),cliente_id:id74.nullable(),itens:z.array(z.object({produto_id:id74,quantidade:id74,preco_unitario:positive74}).strict()).min(1).max(100),entrada:entry.nullable(),agenda:z.array(z.object({vencimento:date74,valor:positive74}).strict()).max(120)}).strict(),
 z.object({comando:z.literal('receber'),venda_id:id74,conta_id:id74,valor:positive74,alocacoes:allocations}).strict(),
 z.object({comando:z.literal('renunciar'),venda_id:id74,alocacoes:allocations}).strict(),
 z.object({comando:z.literal('estornar'),venda_id:id74,credito_id:id74,alocacoes:allocations}).strict(),
 z.object({comando:z.literal('devolver'),venda_id:id74,itens:z.array(z.object({item_id:id74,quantidade:id74,repor_estoque:z.boolean()}).strict()).min(1).max(100),reembolsos:z.array(z.object({credito_id:id74,alocacoes:allocations}).strict()).max(32),efeito_aberto:z.discriminatedUnion('tipo',[z.object({tipo:z.literal('manter')}).strict(),z.object({tipo:z.literal('renunciar'),alocacoes:allocations}).strict()])}).strict(),
]);
export const request74=z.preprocess(v=>{plain74(v);return v;},requestBase).superRefine((r,c)=>{try{
 if(new TextEncoder().encode(canonical51(r)).length>65536)throw Error('Pedido excede 65536 bytes.');
 if('alocacoes' in r){ordered(r.alocacoes,a=>a.recebivel_id);const n=sum(r.alocacoes.map(a=>a.valor));if(r.comando==='receber'&&n!==cents74(r.valor))throw Error('Alocações não somam o recebimento.');}
 if(r.comando==='emitir'){
  ordered(r.itens,i=>i.produto_id);ordered(r.agenda,a=>a.vencimento);
  const total=r.itens.reduce((n,i)=>n+cents74(i.preco_unitario)*BigInt(i.quantidade),0n);amount74(total);
  const paid=r.entrada?cents74(r.entrada.valor):0n;const scheduled=sum(r.agenda.map(a=>a.valor));
  if(paid+scheduled!==total)throw Error('Entrada e agenda não somam o total.');
  if(r.modalidade==='avista'&&(!r.entrada||r.agenda.length||paid!==total))throw Error('À vista exige crédito integral.');
  if(r.modalidade==='parcelada'&&(!r.cliente_id||!r.agenda.length||paid>=total))throw Error('Parcelada exige cliente e agenda do restante.');
 }
 if(r.comando==='devolver'){ordered(r.itens,i=>i.item_id);ordered(r.reembolsos,x=>x.credito_id);for(const x of r.reembolsos){ordered(x.alocacoes,a=>a.recebivel_id);sum(x.alocacoes.map(a=>a.valor));}if(r.efeito_aberto.tipo==='renunciar'){ordered(r.efeito_aberto.alocacoes,a=>a.recebivel_id);sum(r.efeito_aberto.alocacoes.map(a=>a.valor));}}
 }catch(e){c.addIssue({code:z.ZodIssueCode.custom,message:e instanceof Error?e.message:'Pedido inválido.'});}});
export type Request74=z.infer<typeof request74>;
const header={familia:z.literal(FAMILY74),versao:z.literal(1),owner:id74};
const totals=z.object({total_emitido:money74,recebido_bruto:money74,estornado:money74,reembolsado:money74,recebido_liquido:money74,saldo_aberto:money74,saldo_renunciado:money74,ajuste_devolucao:money74}).strict();
const sale=z.object({venda_id:id74,cliente_id:id74.nullable(),modalidade:z.enum(['avista','parcelada']),data_emissao:date74,estado:z.enum(['ativa','quitada','encerrada']),totais:totals}).strict();
const product=z.object({produto_id:id74,preco_unitario:positive74,saldo_catalogo:qty0.nullable(),saldo_vendas:qty0.nullable(),aberto:z.boolean()}).strict();
const link=z.object({tipo:z.enum(['produto','cliente','conta']),id:id74,rowHash:hash74}).strict();
const item=z.object({item_id:id74,produto_id:id74,quantidade:id74,preco_unitario:positive74,total:positive74,quantidade_devolvida:qty0,quantidade_reposta:qty0}).strict();
const receivable=z.object({recebivel_id:id74,numero:z.number().int().min(0).max(120),vencimento:date74,valor_original:positive74,recebido_liquido:money74,saldo_aberto:money74,saldo_renunciado:money74,ajuste_devolucao:money74}).strict();
const creditAllocation=z.object({recebivel_id:id74,valor_original:positive74,estornado:money74,reembolsado:money74,disponivel_reversao:money74}).strict();
const credit=z.object({credito_id:id74,conta_id:id74,transacao_id:id74,valor_original:positive74,estornado:money74,reembolsado:money74,disponivel_reversao:money74,alocacoes:z.array(creditAllocation).min(1).max(121)}).strict();
const quantities=z.object({item_id:id74.nullable(),produto_id:id74,abertura:qty0,baixa:qty0,devolvida:qty0,reposta:qty0}).strict();
export const effects74=z.object({recebido:money74,estornado:money74,reembolsado:money74,renunciado:money74,quantidades:z.array(quantities).max(100)}).strict();
const legFields={conta_id:id74,tipo:z.enum(['entrada','saida']),valor:positive74};
const planned=z.object(legFields).strict();
const ids=z.array(id74).max(4096);
const leg=z.object({...legFields,transacao_id:id74,credito_ids:ids}).strict();
const event=z.object({evento_id:id74,chave:uuid74,comando:z.enum(COMMANDS74),data:date74,requestHash:hash74,efeitos:effects74,credito_ids:ids,transacao_ids:ids}).strict();
export const snapshot74=z.object({...header,data_referencia:date74,venda:sale.nullable(),produtos:z.array(product).max(100),vinculos:z.array(link).max(357),itens:z.array(item).max(100),recebiveis:z.array(receivable).max(121),creditos:z.array(credit).max(256),eventos:z.array(event).max(256),snapshotHash:hash74}).strict();
export const quote74=z.object({...header,request:request74,requestHash:hash74,snapshot:snapshot74,efeitos:effects74,pernas:z.array(planned).max(32),hash_cotacao:hash74}).strict();
export const result74=z.object({...header,venda_id:id74.nullable(),evento_id:id74,hash_cotacao:hash74,efeitos:effects74,pernas:z.array(leg).max(32),item_ids:ids,recebivel_ids:ids,credito_ids:ids,snapshot:snapshot74,snapshotHash:hash74}).strict();
const closureFields={...header,chave:uuid74,request:request74,requestHash:hash74};
export const conclusion74=z.object({...closureFields,estado:z.literal('concluida'),resultado:result74}).strict();
export const check74=z.discriminatedUnion('estado',[conclusion74,z.object({...closureFields,estado:z.literal('ausente')}).strict(),z.object({...closureFields,estado:z.literal('conflito')}).strict()]);
export const pageInput74=z.object({limite:z.number().int().min(1).max(100),offset:qty0}).strict();
export const detailInput74=z.object({venda_id:id74}).strict();
export const page74=z.object({...header,limite:z.number().int().min(1).max(100),offset:qty0,itens:z.array(sale.extend({snapshotHash:hash74}).strict()).max(100),proximo_offset:qty0.nullable(),snapshotHash:hash74}).strict();
export const capability74=z.object({familia:z.literal(FAMILY74),versao:z.literal(1),disponivel:z.literal(true),comandos:z.tuple([z.literal('abrir_estoque'),z.literal('emitir'),z.literal('receber'),z.literal('renunciar'),z.literal('estornar'),z.literal('devolver')])}).strict();
export const executeInput74=z.object({chave:uuid74,request:request74,token:z.string().min(1).max(4096)}).strict();
export const checkInput74=z.object({chave:uuid74,request:request74}).strict();
export type Quote74=z.infer<typeof quote74>;
export type Snapshot74=z.infer<typeof snapshot74>;
export type Conclusion74=z.infer<typeof conclusion74>;
export type Check74=z.infer<typeof check74>;
export type Scope74={owner:number;sessionScope:string};
export async function digest74(value:unknown):Promise<string> { plain74(value);const bytes=new TextEncoder().encode(canonical51(value));const out=await globalThis.crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(out),b=>b.toString(16).padStart(2,'0')).join(''); }
export function header74(owner:number){return {familia:FAMILY74,versao:1 as const,owner:id74.parse(owner)};}
export function requestHash74(owner:number,request:Request74){return digest74({...header74(owner),request:parse74(request74,request)});}
function ensure(ok:unknown):asserts ok {if(!ok)throw Error('Prova Vendas inválida ou divergente. Preserve UUID e pedido.');}
function same(a:unknown,b:unknown){ensure(canonical51(a)===canonical51(b));}
async function ownHash(v:Record<string,unknown>,key:string){const {[key]:h,...rest}=v;ensure(h===await digest74(rest));}
function totalValid(t:z.infer<typeof totals>){ensure(cents74(t.total_emitido)===sum([t.recebido_liquido,t.saldo_aberto,t.saldo_renunciado,t.ajuste_devolucao]));ensure(cents74(t.recebido_bruto)===sum([t.recebido_liquido,t.estornado,t.reembolsado]));}
function saleValid(v:z.infer<typeof sale>){totalValid(v.totais);ensure(v.estado===(cents74(v.totais.saldo_aberto)>0n?'ativa':cents74(v.totais.saldo_renunciado)+cents74(v.totais.ajuste_devolucao)>0n?'encerrada':'quitada'));}
export async function validateSnapshot74(value:unknown,owner:number,vendaId?:number):Promise<Snapshot74>{
 const s=parse74(snapshot74,value);ensure(s.owner===owner);await ownHash(s,'snapshotHash');
 if(vendaId!==undefined)ensure(s.venda?.venda_id===vendaId);
 ordered(s.produtos,p=>p.produto_id);ordered(s.itens,i=>i.item_id);ordered(s.recebiveis,r=>r.numero);ordered(s.creditos,c=>c.credito_id);ordered(s.eventos,e=>e.evento_id);
 for(let i=1;i<s.vinculos.length;i++){const a=s.vinculos[i-1],b=s.vinculos[i];ensure(a.tipo<b.tipo||(a.tipo===b.tipo&&a.id<b.id));}
 for(const p of s.produtos)ensure(p.aberto?(p.saldo_vendas!==null&&p.saldo_catalogo===p.saldo_vendas):p.saldo_vendas===null);
 for(const i of s.itens){ensure(cents74(i.total)===cents74(i.preco_unitario)*BigInt(i.quantidade));ensure(i.quantidade_reposta<=i.quantidade_devolvida&&i.quantidade_devolvida<=i.quantidade);}
 const rid=new Set(s.recebiveis.map(r=>r.recebivel_id));ensure(rid.size===s.recebiveis.length);
 for(const r of s.recebiveis)ensure(cents74(r.valor_original)===sum([r.recebido_liquido,r.saldo_aberto,r.saldo_renunciado,r.ajuste_devolucao]));
 for(const c of s.creditos){ordered(c.alocacoes,a=>a.recebivel_id);ensure(cents74(c.valor_original)===sum([c.estornado,c.reembolsado,c.disponivel_reversao]));for(const a of c.alocacoes){ensure(rid.has(a.recebivel_id));ensure(cents74(a.valor_original)===sum([a.estornado,a.reembolsado,a.disponivel_reversao]));}for(const k of ['valor_original','estornado','reembolsado','disponivel_reversao'] as const)ensure(cents74(c[k])===sum(c.alocacoes.map(a=>a[k])));}
 for(const r of s.recebiveis)ensure(cents74(r.recebido_liquido)===sum(s.creditos.flatMap(c=>c.alocacoes.filter(a=>a.recebivel_id===r.recebivel_id).map(a=>a.disponivel_reversao))));
 for(const e of s.eventos){ordered(e.credito_ids,x=>x);ordered(e.transacao_ids,x=>x);}
 if(s.venda){saleValid(s.venda);const t=s.venda.totais;ensure(cents74(t.total_emitido)===sum(s.itens.map(i=>i.total)));for(const k of ['recebido_liquido','saldo_aberto','saldo_renunciado','ajuste_devolucao'] as const)ensure(cents74(t[k])===sum(s.recebiveis.map(r=>r[k])));for(const [k,ck] of [['recebido_bruto','valor_original'],['estornado','estornado'],['reembolsado','reembolsado']] as const)ensure(cents74(t[k])===sum(s.creditos.map(c=>c[ck])));}else ensure(!s.itens.length&&!s.recebiveis.length&&!s.creditos.length);
 return s;
}
function validateEffects(r:Request74,e:z.infer<typeof effects74>,legs:z.infer<typeof planned>[],s:Snapshot74,after:boolean){
 let received=0n,reversed=0n,refunded=0n,waived=0n;
 if(r.comando==='emitir')received=r.entrada?cents74(r.entrada.valor):0n;
 if(r.comando==='receber')received=cents74(r.valor);
 if(r.comando==='estornar')reversed=sum(r.alocacoes.map(a=>a.valor));
 if(r.comando==='renunciar')waived=sum(r.alocacoes.map(a=>a.valor));
 if(r.comando==='devolver'){refunded=sum(r.reembolsos.flatMap(x=>x.alocacoes.map(a=>a.valor)));waived=r.efeito_aberto.tipo==='renunciar'?sum(r.efeito_aberto.alocacoes.map(a=>a.valor)):0n;}
 same([e.recebido,e.estornado,e.reembolsado,e.renunciado],[received,reversed,refunded,waived].map(amount74));
 const expected=new Map<number,{entrada:bigint;saida:bigint}>();const add=(id:number,t:'entrada'|'saida',n:bigint)=>{const x=expected.get(id)??{entrada:0n,saida:0n};x[t]+=n;expected.set(id,x);};
 if(r.comando==='emitir'&&r.entrada)add(r.entrada.conta_id,'entrada',received);
 if(r.comando==='receber')add(r.conta_id,'entrada',received);
 if(r.comando==='estornar'){const c=s.creditos.find(x=>x.credito_id===r.credito_id);ensure(c);add(c.conta_id,'saida',reversed);}
 if(r.comando==='devolver')for(const refund of r.reembolsos){const c=s.creditos.find(x=>x.credito_id===refund.credito_id);ensure(c);add(c.conta_id,'saida',sum(refund.alocacoes.map(a=>a.valor)));}
 const plannedLegs=[...expected].sort((a,b)=>a[0]-b[0]).flatMap(([conta_id,v])=>(['entrada','saida'] as const).filter(t=>v[t]>0n).map(tipo=>({conta_id,tipo,valor:amount74(v[tipo])})));
 same(legs.map(({conta_id,tipo,valor})=>({conta_id,tipo,valor})),plannedLegs);
 let expectedQty:z.infer<typeof quantities>[]=[];
 if(r.comando==='abrir_estoque')expectedQty=[{item_id:null,produto_id:r.produto_id,abertura:r.quantidade,baixa:0,devolvida:0,reposta:0}];
 if(r.comando==='emitir')expectedQty=r.itens.map(i=>{const item=after?s.itens.find(x=>x.produto_id===i.produto_id):undefined;if(after)ensure(item&&item.quantidade===i.quantidade&&item.preco_unitario===i.preco_unitario);return {item_id:item?.item_id??null,produto_id:i.produto_id,abertura:0,baixa:i.quantidade,devolvida:0,reposta:0};});
 if(r.comando==='devolver')expectedQty=r.itens.map(i=>{const item=s.itens.find(x=>x.item_id===i.item_id);ensure(item);return {item_id:i.item_id,produto_id:item.produto_id,abertura:0,baixa:0,devolvida:i.quantidade,reposta:i.repor_estoque?i.quantidade:0};});
 same(e.quantidades,expectedQty);
}
function refs74(r:Request74,s:Snapshot74,after:boolean){
 const links=new Set(s.vinculos.map(v=>`${v.tipo}:${v.id}`));const has=(t:string,id:number)=>ensure(links.has(`${t}:${id}`));
 if((r.comando==='abrir_estoque'||r.comando==='emitir')&&!after)ensure(s.venda===null);
 if(r.comando==='abrir_estoque'){const p=s.produtos.find(x=>x.produto_id===r.produto_id);ensure(p);has('produto',r.produto_id);ensure(after?(p.aberto&&p.saldo_vendas===r.quantidade&&p.saldo_catalogo===r.quantidade):(!p.aberto&&p.saldo_vendas===null));}
 if(r.comando==='emitir'){
  if(r.cliente_id!==null)has('cliente',r.cliente_id);if(r.entrada)has('conta',r.entrada.conta_id);
  for(const i of r.itens){has('produto',i.produto_id);const p=s.produtos.find(x=>x.produto_id===i.produto_id);ensure(p&&p.aberto&&p.preco_unitario===i.preco_unitario&&p.saldo_vendas!==null);if(!after)ensure(p.saldo_vendas>=i.quantidade);}
  if(after){ensure(s.venda&&s.venda.modalidade===r.modalidade&&s.venda.cliente_id===r.cliente_id&&s.venda.data_emissao===s.data_referencia&&s.itens.length===r.itens.length);ensure(s.recebiveis.length===r.agenda.length+(r.entrada?1:0));for(let i=0;i<r.agenda.length;i++){const x=s.recebiveis.find(x=>x.numero===i+1);ensure(x&&x.vencimento===r.agenda[i].vencimento&&x.valor_original===r.agenda[i].valor);}if(r.entrada){const x=s.recebiveis.find(x=>x.numero===0);ensure(x&&x.vencimento===s.data_referencia&&x.valor_original===r.entrada.valor&&x.recebido_liquido===r.entrada.valor&&s.creditos.length===1&&s.creditos[0].conta_id===r.entrada.conta_id&&s.creditos[0].valor_original===r.entrada.valor);}else ensure(!s.creditos.length);}
 }
 if('venda_id' in r)ensure(s.venda?.venda_id===r.venda_id);
 if(r.comando==='receber')has('conta',r.conta_id);
 if('alocacoes' in r)for(const a of r.alocacoes){const x=s.recebiveis.find(x=>x.recebivel_id===a.recebivel_id);ensure(x);if(!after&&(r.comando==='receber'||r.comando==='renunciar'))ensure(cents74(a.valor)<=cents74(x.saldo_aberto));if(after&&r.comando==='renunciar')ensure(cents74(a.valor)<=cents74(x.saldo_renunciado));}
 if(r.comando==='estornar'){ensure(s.venda&&s.venda.totais.saldo_renunciado==='0.00');const c=s.creditos.find(x=>x.credito_id===r.credito_id);ensure(c);has('conta',c.conta_id);for(const a of r.alocacoes){const x=c.alocacoes.find(x=>x.recebivel_id===a.recebivel_id);ensure(x&&cents74(a.valor)<=cents74(after?x.estornado:x.disponivel_reversao));}}
 if(r.comando==='devolver'){
  let physical=0n;for(const i of r.itens){const x=s.itens.find(x=>x.item_id===i.item_id);ensure(x);has('produto',x.produto_id);ensure(after?x.quantidade_devolvida>=i.quantidade:x.quantidade-x.quantidade_devolvida>=i.quantidade);if(after&&i.repor_estoque)ensure(x.quantidade_reposta>=i.quantidade);physical+=cents74(x.preco_unitario)*BigInt(i.quantidade);}
  const refund=sum(r.reembolsos.flatMap(x=>x.alocacoes.map(a=>a.valor)));const waiver=r.efeito_aberto.tipo==='renunciar'?sum(r.efeito_aberto.alocacoes.map(a=>a.valor)):0n;ensure(refund+waiver<=physical);
  for(const x of r.reembolsos){const c=s.creditos.find(c=>c.credito_id===x.credito_id);ensure(c);has('conta',c.conta_id);for(const a of x.alocacoes){const y=c.alocacoes.find(y=>y.recebivel_id===a.recebivel_id);ensure(y&&cents74(a.valor)<=cents74(after?y.reembolsado:y.disponivel_reversao));}}
  if(r.efeito_aberto.tipo==='renunciar')for(const a of r.efeito_aberto.alocacoes){const x=s.recebiveis.find(x=>x.recebivel_id===a.recebivel_id);ensure(x&&cents74(a.valor)<=cents74(after?x.saldo_renunciado:x.saldo_aberto));}
 }
}
export async function validateQuote74(value:unknown,owner:number,request:Request74):Promise<Quote74>{const q=parse74(quote74,value);ensure(q.owner===owner);same(q.request,request);ensure(q.requestHash===await requestHash74(owner,request));await validateSnapshot74(q.snapshot,owner,'venda_id' in request?request.venda_id:undefined);await ownHash(q,'hash_cotacao');if(request.comando==='emitir')for(const a of request.agenda)ensure(a.vencimento>=q.snapshot.data_referencia);refs74(request,q.snapshot,false);validateEffects(request,q.efeitos,q.pernas,q.snapshot,false);return q;}
export async function validateCheck74(value:unknown,owner:number,input:z.infer<typeof checkInput74>):Promise<Check74>{
 const c=parse74(check74,value);ensure(c.owner===owner&&c.chave===input.chave);same(c.request,input.request);ensure(c.requestHash===await requestHash74(owner,input.request));
 if(c.estado==='concluida'){
 const r=c.resultado;ensure(r.owner===owner);const s=await validateSnapshot74(r.snapshot,owner,'venda_id' in input.request?input.request.venda_id:undefined);ensure(r.snapshotHash===s.snapshotHash&&r.venda_id===(s.venda?.venda_id??null));
 ensure(input.request.comando==='abrir_estoque'?s.venda===null:s.venda!==null);
 refs74(input.request,s,true);validateEffects(input.request,r.efeitos,r.pernas,s,true);
 for(const xs of [r.item_ids,r.recebivel_ids,r.credito_ids])ordered(xs,x=>x);
 for(const i of r.item_ids)ensure(s.itens.some(x=>x.item_id===i));for(const i of r.recebivel_ids)ensure(s.recebiveis.some(x=>x.recebivel_id===i));for(const i of r.credito_ids)ensure(s.creditos.some(x=>x.credito_id===i));
 if(input.request.comando==='receber'){ensure(r.credito_ids.length===1);const cr=s.creditos.find(x=>x.credito_id===r.credito_ids[0]);ensure(cr&&cr.conta_id===input.request.conta_id&&cr.valor_original===input.request.valor);same(cr.alocacoes.map(a=>({recebivel_id:a.recebivel_id,valor:a.valor_original})),input.request.alocacoes);}
 if(input.request.comando==='estornar')same(r.credito_ids,[input.request.credito_id]);if(input.request.comando==='devolver')same(r.credito_ids,input.request.reembolsos.map(x=>x.credito_id));
 const ev=s.eventos.find(e=>e.evento_id===r.evento_id);ensure(ev&&ev.chave===c.chave&&ev.comando===input.request.comando&&ev.requestHash===c.requestHash);same(ev.efeitos,r.efeitos);same(ev.credito_ids,r.credito_ids);same(ev.transacao_ids,[...r.pernas.map(p=>p.transacao_id)].sort((a,b)=>a-b));
 for(const p of r.pernas){ordered(p.credito_ids,x=>x);for(const i of p.credito_ids)ensure(r.credito_ids.includes(i)&&s.creditos.some(x=>x.credito_id===i&&x.conta_id===p.conta_id));}
 }
 return c;
}
export async function validatePage74(value:unknown,owner:number,input:z.infer<typeof pageInput74>){const p=parse74(page74,value);ensure(p.owner===owner&&p.limite===input.limite&&p.offset===input.offset&&p.itens.length<=input.limite);for(let i=0;i<p.itens.length;i++){saleValid(p.itens[i]);if(i)ensure(p.itens[i-1].venda_id>p.itens[i].venda_id);}ensure(p.proximo_offset===null||(p.itens.length===p.limite&&p.proximo_offset===p.offset+p.itens.length));await ownHash(p,'snapshotHash');return p;}
