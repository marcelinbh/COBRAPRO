import { parse74, request74, inputMoney74, type Request74 } from '../../../shared/vendasFinanceiro73';
export type Form74={comando:Request74['comando'];modalidade:'avista'|'parcelada';produto:string;quantidade:string;cliente:string;conta:string;valor:string;venda:string;credito:string;itens:string;agenda:string;alocacoes:string;retornos:string;reembolsos:string;renuncia:string;efeito:'manter'|'renunciar'};
export const EMPTY74:Form74={comando:'emitir',modalidade:'avista',produto:'',quantidade:'',cliente:'',conta:'',valor:'',venda:'',credito:'',itens:'',agenda:'',alocacoes:'',retornos:'',reembolsos:'',renuncia:'',efeito:'manter'};
function integer(s:string){if(!/^[1-9][0-9]{0,9}$/.test(s))throw Error('ID/quantidade deve ser inteiro positivo.');return Number(s);}
function lines(s:string,n:number){if(!s)return [];return s.split('\n').map(line=>{const cols=line.split(';');if(cols.length!==n||cols.some(c=>!c.length||c!==c.trim()))throw Error('Linha inválida: confira campos separados por ponto e vírgula.');return cols;});}
function alloc(s:string){return lines(s,2).map(([id,valor])=>({recebivel_id:integer(id),valor:inputMoney74(valor)}));}
export function formRequest74(f:Form74):Request74{
 let r:unknown;
 switch(f.comando){
 case 'abrir_estoque':r={comando:f.comando,produto_id:integer(f.produto),quantidade:integer(f.quantidade)};break;
 case 'emitir':r={comando:f.comando,modalidade:f.modalidade,cliente_id:f.cliente?integer(f.cliente):null,itens:lines(f.itens,3).map(([produto,quantidade,preco])=>({produto_id:integer(produto),quantidade:integer(quantidade),preco_unitario:inputMoney74(preco)})),entrada:f.valor?{conta_id:integer(f.conta),valor:inputMoney74(f.valor)}:null,agenda:lines(f.agenda,2).map(([vencimento,valor])=>({vencimento,valor:inputMoney74(valor)}))};break;
 case 'receber':r={comando:f.comando,venda_id:integer(f.venda),conta_id:integer(f.conta),valor:inputMoney74(f.valor),alocacoes:alloc(f.alocacoes)};break;
 case 'renunciar':r={comando:f.comando,venda_id:integer(f.venda),alocacoes:alloc(f.alocacoes)};break;
 case 'estornar':r={comando:f.comando,venda_id:integer(f.venda),credito_id:integer(f.credito),alocacoes:alloc(f.alocacoes)};break;
 case 'devolver':{
 const refunds=lines(f.reembolsos,3).map(([credito,recebivel,valor])=>({credito_id:integer(credito),recebivel_id:integer(recebivel),valor:inputMoney74(valor)}));
 const reembolsos:{credito_id:number;alocacoes:ReturnType<typeof alloc>}[]=[];
 for(const x of refunds){let row=reembolsos.at(-1);if(!row||row.credito_id!==x.credito_id){row={credito_id:x.credito_id,alocacoes:[]};reembolsos.push(row);}row.alocacoes.push({recebivel_id:x.recebivel_id,valor:x.valor});}
 r={comando:f.comando,venda_id:integer(f.venda),itens:lines(f.retornos,3).map(([item,quantidade,repor])=>{if(repor!=='sim'&&repor!=='nao')throw Error('Reposição deve ser sim ou nao.');return {item_id:integer(item),quantidade:integer(quantidade),repor_estoque:repor==='sim'};}),reembolsos,efeito_aberto:f.efeito==='manter'?{tipo:'manter'}:{tipo:'renunciar',alocacoes:alloc(f.renuncia)}};break;
 }
 }
 return parse74(request74,r);
}
