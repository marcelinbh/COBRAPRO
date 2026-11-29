// FIXTURES INERTES CONTRACT74. Nada neste arquivo veio de SQL ou comprova instalação/bridge.
import { header74, digest74, requestHash74, type Request74 } from '../../shared/vendasFinanceiro73';
export const OWNER74=4682,DATE74='2026-11-28',KEY74='12345678-1234-4234-8234-123456789abc';
const hash='a'.repeat(64),oldKey='12345678-1234-4234-8234-123456789abd';
export function zeroEffects74(){return {recebido:'0.00',estornado:'0.00',reembolsado:'0.00',renunciado:'0.00',quantidades:[] as any[]};}
export async function sealSnapshot74(s:any){const {snapshotHash:_,...body}=s;return {...body,snapshotHash:await digest74(body)};}
export const REQUESTS74:Request74[]=[
 {comando:'abrir_estoque',produto_id:1,quantidade:3},
 {comando:'emitir',modalidade:'avista',cliente_id:null,itens:[{produto_id:1,quantidade:1,preco_unitario:'0.29'}],entrada:{conta_id:1,valor:'0.29'},agenda:[]},
 {comando:'receber',venda_id:1,conta_id:1,valor:'0.10',alocacoes:[{recebivel_id:1,valor:'0.10'}]},
 {comando:'renunciar',venda_id:1,alocacoes:[{recebivel_id:1,valor:'0.10'}]},
 {comando:'estornar',venda_id:1,credito_id:1,alocacoes:[{recebivel_id:1,valor:'0.10'}]},
 {comando:'devolver',venda_id:1,itens:[{item_id:1,quantidade:1,repor_estoque:true}],reembolsos:[{credito_id:1,alocacoes:[{recebivel_id:1,valor:'0.10'}]}],efeito_aberto:{tipo:'manter'}},
];
function credit(amount:string,estornado='0.00',reembolsado='0.00',disponivel=amount){return {credito_id:1,conta_id:1,transacao_id:1,valor_original:amount,estornado,reembolsado,disponivel_reversao:disponivel,alocacoes:[{recebivel_id:1,valor_original:amount,estornado,reembolsado,disponivel_reversao:disponivel}]};}
function empty(){return {...header74(OWNER74),data_referencia:DATE74,venda:null,produtos:[{produto_id:1,preco_unitario:'0.29',saldo_catalogo:3,saldo_vendas:3,aberto:true}],vinculos:[{tipo:'cliente',id:1,rowHash:hash},{tipo:'conta',id:1,rowHash:hash},{tipo:'produto',id:1,rowHash:hash}],itens:[],recebiveis:[],creditos:[],eventos:[]};}
function saleSnapshot(paid:boolean):any{
 const s:any=empty(),received=paid?'0.29':'0.00',open=paid?'0.00':'0.29';s.produtos[0].saldo_catalogo=2;s.produtos[0].saldo_vendas=2;
 s.venda={venda_id:1,cliente_id:paid?null:1,modalidade:paid?'avista':'parcelada',data_emissao:DATE74,estado:paid?'quitada':'ativa',totais:{total_emitido:'0.29',recebido_bruto:received,estornado:'0.00',reembolsado:'0.00',recebido_liquido:received,saldo_aberto:open,saldo_renunciado:'0.00',ajuste_devolucao:'0.00'}};
 s.itens=[{item_id:1,produto_id:1,quantidade:1,preco_unitario:'0.29',total:'0.29',quantidade_devolvida:0,quantidade_reposta:0}];
 s.recebiveis=[{recebivel_id:1,numero:paid?0:1,vencimento:DATE74,valor_original:'0.29',recebido_liquido:received,saldo_aberto:open,saldo_renunciado:'0.00',ajuste_devolucao:'0.00'}];s.creditos=paid?[credit('0.29')]:[];
 s.eventos=[{evento_id:1,chave:oldKey,comando:'emitir',data:DATE74,requestHash:hash,efeitos:{...zeroEffects74(),recebido:received,quantidades:[{item_id:1,produto_id:1,abertura:0,baixa:1,devolvida:0,reposta:0}]},credito_ids:paid?[1]:[],transacao_ids:paid?[1]:[]}];return s;
}
export async function scenario74(index:number){
 const request=REQUESTS74[index],requestHash=await requestHash74(OWNER74,request);let pre:any,post:any,efeitos:any=zeroEffects74(),pernas:any[]=[],eventId=2,creditIds:number[]=[],itemIds:number[]=[],receivableIds:number[]=[];
 switch(request.comando){
 case 'abrir_estoque':pre=empty();pre.produtos[0].aberto=false;pre.produtos[0].saldo_vendas=null;post=structuredClone(pre);post.produtos[0].aberto=true;post.produtos[0].saldo_vendas=3;eventId=1;efeitos.quantidades=[{item_id:null,produto_id:1,abertura:3,baixa:0,devolvida:0,reposta:0}];break;
 case 'emitir':pre=empty();post=saleSnapshot(true);post.eventos=[];eventId=1;creditIds=[1];itemIds=[1];receivableIds=[1];efeitos.recebido='0.29';efeitos.quantidades=[{item_id:null,produto_id:1,abertura:0,baixa:1,devolvida:0,reposta:0}];pernas=[{conta_id:1,tipo:'entrada',valor:'0.29',transacao_id:1,credito_ids:[1]}];break;
 case 'receber':pre=saleSnapshot(false);post=structuredClone(pre);post.venda.totais.recebido_bruto='0.10';post.venda.totais.recebido_liquido='0.10';post.venda.totais.saldo_aberto='0.19';post.recebiveis[0].recebido_liquido='0.10';post.recebiveis[0].saldo_aberto='0.19';post.creditos=[credit('0.10')];efeitos.recebido='0.10';creditIds=[1];receivableIds=[1];pernas=[{conta_id:1,tipo:'entrada',valor:'0.10',transacao_id:1,credito_ids:[1]}];break;
 case 'renunciar':pre=saleSnapshot(false);post=structuredClone(pre);post.venda.totais.saldo_aberto='0.19';post.venda.totais.saldo_renunciado='0.10';post.recebiveis[0].saldo_aberto='0.19';post.recebiveis[0].saldo_renunciado='0.10';efeitos.renunciado='0.10';receivableIds=[1];break;
 case 'estornar':pre=saleSnapshot(true);post=structuredClone(pre);post.venda.estado='ativa';post.venda.totais.recebido_liquido='0.19';post.venda.totais.estornado='0.10';post.venda.totais.saldo_aberto='0.10';post.recebiveis[0].recebido_liquido='0.19';post.recebiveis[0].saldo_aberto='0.10';post.creditos=[credit('0.29','0.10','0.00','0.19')];efeitos.estornado='0.10';creditIds=[1];receivableIds=[1];pernas=[{conta_id:1,tipo:'saida',valor:'0.10',transacao_id:2,credito_ids:[1]}];break;
 case 'devolver':pre=saleSnapshot(true);post=structuredClone(pre);post.venda.estado='encerrada';post.venda.totais.recebido_liquido='0.19';post.venda.totais.reembolsado='0.10';post.venda.totais.ajuste_devolucao='0.10';post.recebiveis[0].recebido_liquido='0.19';post.recebiveis[0].ajuste_devolucao='0.10';post.creditos=[credit('0.29','0.00','0.10','0.19')];post.itens[0].quantidade_devolvida=1;post.itens[0].quantidade_reposta=1;post.produtos[0].saldo_catalogo=3;post.produtos[0].saldo_vendas=3;efeitos.reembolsado='0.10';efeitos.quantidades=[{item_id:1,produto_id:1,abertura:0,baixa:0,devolvida:1,reposta:1}];creditIds=[1];itemIds=[1];receivableIds=[1];pernas=[{conta_id:1,tipo:'saida',valor:'0.10',transacao_id:2,credito_ids:[1]}];break;
 }
 const snapshot=await sealSnapshot74(pre);const quoteBody={...header74(OWNER74),request,requestHash,snapshot,efeitos,pernas:pernas.map(({conta_id,tipo,valor})=>({conta_id,tipo,valor}))};const quote={...quoteBody,hash_cotacao:await digest74(quoteBody)};
 const afterEffects=structuredClone(efeitos);if(request.comando==='emitir')afterEffects.quantidades[0].item_id=1;
 post.eventos.push({evento_id:eventId,chave:KEY74,comando:request.comando,data:DATE74,requestHash,efeitos:afterEffects,credito_ids:creditIds,transacao_ids:pernas.map(p=>p.transacao_id)});const final=await sealSnapshot74(post);
 const conclusion={...header74(OWNER74),chave:KEY74,request,requestHash,estado:'concluida',resultado:{...header74(OWNER74),venda_id:final.venda?.venda_id??null,evento_id:eventId,hash_cotacao:quote.hash_cotacao,efeitos:afterEffects,pernas,item_ids:itemIds,recebivel_ids:receivableIds,credito_ids:creditIds,snapshot:final,snapshotHash:final.snapshotHash}};
 return {request,quote,conclusion};
}
export async function openingQuote74(){return (await scenario74(0)).quote;}
export async function openingConclusion74(){return (await scenario74(0)).conclusion;}
export async function absent74(request:Request74){return {...header74(OWNER74),chave:KEY74,request,requestHash:await requestHash74(OWNER74,request),estado:'ausente'};}
