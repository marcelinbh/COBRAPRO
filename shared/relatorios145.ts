import { z } from 'zod';
import { adicionarDiasRelatorio, dataRelatorio } from './reporting';

export const VISOES145 = ['cobranca','terminando','ranking-atraso','previsao','recebimentos','emprestimos','vendas','carteira','vencimentos','carteiras-comissoes','contador','fechamento','perdas','inadimplencia'] as const;
export type Visao145 = typeof VISOES145[number];
export const CATEGORIAS147 = ['todas','mau','atencao','bom','otimo','sem-historico'] as const;
export const ORDENS_RANKING147 = ['piores','melhores','mais-multa','maior-atraso','nome'] as const;
const filtros: Record<Visao145, readonly string[]> = {
  cobranca:['data','busca','bairro','incluirAtrasados','modalidade','origem'],
  terminando:['busca','restantes','modalidade','bonsPagadores'],
  'ranking-atraso':['inicio','fim','busca','ordem','categoria'],
  previsao:['horizonte','agrupamento','modalidade','origem'],
  recebimentos:['inicio','fim','busca','contaId','modalidade','origem'],
  emprestimos:['inicio','fim','busca','modalidade'],
  vendas:['inicio','fim','produtoId','busca','ordem'],
  carteira:['busca','modalidade','origem','situacao'],
  vencimentos:['data','busca','origem'],
  'carteiras-comissoes':['inicio','fim'], contador:['inicio','fim'],
  fechamento:['data','contaId'], perdas:['inicio','fim'],
  inadimplencia:['busca','faixa','origem','modalidade'],
};
const titulos: Record<Visao145,string> = {
  cobranca:'Cobrança do dia / rota', terminando:'Contratos terminando', 'ranking-atraso':'Ranking de atraso', previsao:'Previsão de entrada', recebimentos:'Recebimentos', emprestimos:'Empréstimos concedidos', vendas:'Vendas de produtos', carteira:'Carteira a receber', vencimentos:'Vencimentos do dia', 'carteiras-comissoes':'Por carteira / comissões', contador:'Para o contador', fechamento:'Fechamento do dia', perdas:'Perdas', inadimplencia:'Inadimplência',
};
export const CATALOGO145 = VISOES145.map(visao=>({visao,titulo:titulos[visao],filtros:filtros[visao]}));
const civil = z.string().refine(v=>{try { return dataRelatorio(v)===v; } catch { return false; }},'Informe uma data civil válida.');
const id=z.number().int().positive().max(2147483647);
export const escopo145=z.object({ownerId:id,sessionScope:z.string().regex(/^[a-f0-9]{64}$/),generation:z.number().int().nonnegative().safe()}).strict();
const consultaBase145=escopo145.extend({
  visao:z.enum(VISOES145),inicio:civil.optional(),fim:civil.optional(),data:civil.optional(),
  busca:z.string().trim().max(150).optional(),modalidade:z.string().trim().min(1).max(40).optional(),
  origem:z.enum(['emprestimo','venda','tudo']).optional(),bairro:z.string().trim().max(100).optional(),
  incluirAtrasados:z.boolean().optional(),restantes:z.number().int().min(1).max(5).optional(),
  faixa:z.enum(['todas','1-7','8-30','31-60','61+']).optional(),situacao:z.enum(['todas','vencido','futuro']).optional(),
  horizonte:z.union([z.literal(7),z.literal(15),z.literal(30),z.literal(60),z.literal(90)]).optional(),
  agrupamento:z.enum(['dia','semana']).optional(),contaId:id.optional(),produtoId:id.optional(),
  ordem:z.enum(['nome','maior-atraso','valor','quantidade','piores','melhores','mais-multa']).optional(),
  categoria:z.enum(CATEGORIAS147).optional(),bonsPagadores:z.boolean().optional(),
  pagina:z.number().int().min(1).max(100000).default(1),limite:z.number().int().min(1).max(100).default(25),
  snapshotId:z.string().regex(/^[a-f0-9]{64}$/).optional(),
}).strict();
export const consulta145=consultaBase145.superRefine((v,c)=>{
  const globais=['ownerId','sessionScope','generation','visao','pagina','limite','snapshotId'];
  for(const key of Object.keys(v)) if(!globais.includes(key)&&!filtros[v.visao].includes(key)) c.addIssue({code:'custom',path:[key],message:'Filtro não aplicado nesta visão.'});
  if(v.inicio&&v.fim&&v.inicio>v.fim)c.addIssue({code:'custom',path:['fim'],message:'A data final deve ser igual ou posterior à inicial.'});
  if((v.inicio===undefined)!==(v.fim===undefined))c.addIssue({code:'custom',path:['inicio'],message:'Informe as duas datas do período.'});
  if(v.ordem&&!(v.visao==='vendas'?['valor','quantidade']:ORDENS_RANKING147 as readonly string[]).includes(v.ordem))c.addIssue({code:'custom',path:['ordem'],message:'Ordenação não aplicada nesta visão.'});
});
export type Consulta145=z.infer<typeof consulta145>;
export type Celula145=string|number|null;
export type Linha145={id:string;valores:Record<string,Celula145>;detalhes?:Linha145[];contratoId?:number;clienteId?:number};
export type Coluna145={chave:string;titulo:string;tipo?:'moeda'|'data'|'numero'|'texto'};
export type Indicador145={chave:string;titulo:string;valor:Celula145;tipo?:Coluna145['tipo'];motivo?:string};
export type Resposta145={versao:145;ownerId:number;generation:number;visao:Visao145;titulo:string;filtrosAplicados:Record<string,unknown>;referencia:string;geradoEm:string;snapshotId:string;status:'validado'|'indisponivel';completo:boolean;exportavel:boolean;baseTemporal:string;comoLer:string[];pendencias:string[];colunas:Coluna145[];linhas:Linha145[];totais:Indicador145[];grupos:Linha145[];totalLinhas:number;pagina:number;limite:number;proximaPagina:number|null};

/** Decimal assinado exato, sem coerção de null, arredondamento ou float acumulado. */
export function centavos145(v:unknown):bigint {
  const s=typeof v==='number'?String(v):v;
  if(typeof s!=='string'||! /^-?\d+(?:\.\d{1,2})?$/.test(s))throw Error('Valor monetário não comprovado.');
  const neg=s.startsWith('-'),[i,d='']=(neg?s.slice(1):s).split('.');
  return (BigInt(i)*100n+BigInt(d.padEnd(2,'0')))*(neg?-1n:1n);
}
export function decimal145(n:bigint):string {const a=n<0n?-n:n;return `${n<0n?'-':''}${a/100n}.${String(a%100n).padStart(2,'0')}`;}
export function somar145(xs:readonly unknown[]):string{return decimal145(xs.reduce<bigint>((a,x)=>a+centavos145(x),0n));}
export function dias145(inicio:string,fim:string):number {dataRelatorio(inicio);dataRelatorio(fim);return (Date.parse(fim+'T12:00:00Z')-Date.parse(inicio+'T12:00:00Z'))/86400000;}
export function faixa145(dias:number):string|null{return dias<=0?null:dias<=7?'1-7':dias<=30?'8-30':dias<=60?'31-60':'61+';}
export function periodoAnterior145(inicio:string,fim:string){const n=dias145(inicio,fim)+1;if(n<1)throw Error('Período inválido.');return {inicio:adicionarDiasRelatorio(inicio,-n),fim:adicionarDiasRelatorio(inicio,-1)};}
export function comparar145(atual:string|null,anterior:string|null){
  if(atual===null||anterior===null)return {diferenca:null,percentual:null,direcao:null,motivo:'Composição histórica sem prova integral.'};
  const a=centavos145(atual),b=centavos145(anterior),d=a-b;
  return {diferenca:decimal145(d),percentual:b>0n?Number(d*10000n/b)/100:a===0n&&b===0n?0:null,direcao:d>0n?'subindo':d<0n?'descendo':'estavel',motivo:b<0n?'Base anterior negativa; percentual não comparável.':b===0n&&a!==0n?'Sem base percentual.':undefined};
}
export function texto145(value:Celula145,tipo?:Coluna145['tipo']):string {
  if(value===null)return 'Não comprovado';
  if(tipo==='moeda') { const n=centavos145(value),abs=n<0n?-n:n;return `${n<0n?'-':''}R$ ${(abs/100n).toLocaleString('pt-BR')},${String(abs%100n).padStart(2,'0')}`; }
  if(tipo==='data'&&typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value))return value.split('-').reverse().join('/');
  return String(value);
}
