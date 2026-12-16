import { centavos145, somar145, dias145 } from '../../shared/relatorios145';
import type { Linha145, Consulta145 } from '../../shared/relatorios145';
import type { Caixa145, ProvaEvento145 } from './relatorios145Fontes';

export type Familia147 = 'prospectivo22'|'multimodal35';
export type CoberturaContrato147 = {
  ownerId:number;generation:number;contratoId:number;familia:string|null;
  leituraIntegral:boolean;origemComprovada:boolean;cadeiaAteAtualComprovada:boolean;
  parcelaIds:number[];transacaoIds:number[];operacaoIds:string[];
  estado:'comprovada'|'parcial'|'desconhecida';motivos:string[];
};
/** Campos opcionais permitem ler respostas anteriores sem promover sua evidência
 * por evento a cobertura contratual. Sem este envelope não há histórico completo. */
export type Historico147 = {
  provas:ProvaEvento145[];pendencias:string[];
  ownerId?:number;generation?:number;cobertura?:CoberturaContrato147[];
}|null;
export type Parcela147 = {id:number;contratoId:number;clienteId:number;status:string;arquivada?:boolean;aberto:string;dataVencimento:string};
export type Categoria147 = 'mau'|'atencao'|'bom'|'otimo'|'sem-historico';
export const REGRA_RANKING147 = 'pontualidade147-v1';
const rotulos:Record<Categoria147,string>={mau:'Mau',atencao:'Atenção',bom:'Bom',otimo:'Ótimo','sem-historico':'Sem histórico completo'};
export const efetiva147=(p:Parcela147)=>!p.arquivada&&!['cancelada','renovada','transferida'].includes(p.status);
const chave=(p:{contratoId:number;parcelaId?:number;id?:number})=>`${p.contratoId}:${p.parcelaId??p.id}`;
const inteiro=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>0;
const uuid=(s:unknown):s is string=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const familia=(s:unknown):s is Familia147=>s==='prospectivo22'||s==='multimodal35';
const unicos=<T>(xs:T[])=>new Set(xs).size===xs.length;

/** A obrigação atual e um evento isolado NÃO comprovam a história contratual.
 * A RPC147 deve provar origem, protocolo e cadeia inteira até a foto atual, sem
 * alargar SELECT dos journals. O avaliador ainda reconcilia IDs, ledger, datas e
 * ordem causal: a primeira quitação na lista nunca vira autoridade implícita. */
export function avaliarQuitacoes147(parcelas:Parcela147[],historico:Historico147,movimentos:Caixa145['movimentos']|null,hoje:string){
  const ps=parcelas.filter(efetiva147),motivos=new Set<string>();
  const quitacoes=new Map<string,NonNullable<ProvaEvento145['quitacao']>>();
  const proofs=historico?.provas??[],movs=movimentos??[];
  if(!historico||historico.pendencias.length||!movimentos)motivos.add('Histórico financeiro integral não confirmado.');
  const coberturas=new Map<number,CoberturaContrato147>();
  for(const cid of new Set(ps.map(p=>p.contratoId))){
    const cs=historico?.cobertura?.filter(c=>c.contratoId===cid)??[],c=cs[0];
    if(cs.length!==1||!c||!inteiro(historico?.ownerId)||!Number.isSafeInteger(historico?.generation)||c.ownerId!==historico?.ownerId||c.generation!==historico.generation||!familia(c.familia)||c.estado!=='comprovada'||c.leituraIntegral!==true||c.origemComprovada!==true||c.cadeiaAteAtualComprovada!==true||c.motivos.length||!c.parcelaIds.every(inteiro)||!c.transacaoIds.every(inteiro)||!c.operacaoIds.every(uuid)||!unicos(c.parcelaIds)||!unicos(c.transacaoIds)||!unicos(c.operacaoIds)){
      motivos.add('Origem e cadeia histórica até o estado atual não comprovadas para toda a seleção.');continue;
    }
    const locais=ps.filter(p=>p.contratoId===cid);
    const ms=movs.filter(m=>m.contrato_id===cid||c.parcelaIds.includes(m.parcela_id!));
    if(locais.some(p=>!c.parcelaIds.includes(p.id))||ms.some(m=>m.user_id!==c.ownerId||m.contrato_id!==cid)||ms.length!==c.transacaoIds.length||!unicos(ms.map(m=>m.id))||ms.some(m=>!c.transacaoIds.includes(m.id))){
      motivos.add('Cobertura histórica não reconcilia com o livro integral do contrato.');continue;
    }
    coberturas.set(cid,c);
  }
  const ids=new Set<number>();
  for(const h of proofs){if(ids.has(h.transacaoId))motivos.add('Evento histórico atribuído mais de uma vez.');ids.add(h.transacaoId);}
  for(const p of ps){
    const cobertura=coberturas.get(p.contratoId);
    const hs=proofs.filter(h=>chave(h)===chave(p));
    const ms=movs.filter(m=>m.parcela_id===p.id||m.contrato_id===p.contratoId&&m.categoria!=='emprestimo_liberado'&&m.parcela_id===null);
    const terminais=hs.filter(h=>h.quitacao!==null);
    if(terminais.length>1)motivos.add('Mais de uma quitação terminal para a mesma obrigação; reversões exigem classificação.');
    for(const m of ms){
      const h=hs.find(h=>h.transacaoId===m.id);
      if(m.tipo!=='entrada'||m.categoria!=='pagamento_parcela'||m.contrato_id!==p.contratoId||m.parcela_id!==p.id||!h)motivos.add('Movimento da obrigação sem adaptador histórico integral.');
    }
    for(const h of hs){
      const matches=movs.filter(m=>m.id===h.transacaoId);
      if(matches.length!==1||matches[0].tipo!=='entrada'||matches[0].categoria!=='pagamento_parcela'||matches[0].contrato_id!==p.contratoId||matches[0].parcela_id!==p.id)motivos.add('Prova histórica sem vínculo único de contrato, parcela e movimento.');
      if(!cobertura||h.familia147!==cobertura.familia||!uuid(h.operacaoId147)||!cobertura.operacaoIds.includes(h.operacaoId147))motivos.add('Evento sem vínculo ao protocolo e à cadeia contratual comprovada.');
    }
    const aberta=centavos145(p.aberto)>0n;
    if(aberta){if(terminais.length)motivos.add('Quitação histórica incompatível com obrigação atualmente aberta.');continue;}
    const h=terminais.length===1?terminais[0]:undefined,q=h?.quitacao;
    if(p.status!=='paga'||!q){motivos.add('Obrigação encerrada sem quitação terminal comprovada.');continue;}
    if(cobertura&&h?.operacaoId147){
      const terminal=cobertura.operacaoIds.indexOf(h.operacaoId147);
      if(terminal<0||hs.some(x=>!x.operacaoId147||cobertura.operacaoIds.indexOf(x.operacaoId147)>terminal))motivos.add('Evento posterior à quitação terminal sem reconciliação comprovada.');
    }
    try{
      const m=movs.find(m=>m.id===h.transacaoId);
      dias145(q.vencimento,q.data);
      if(q.data>hoje||q.vencimento!==p.dataVencimento||m?.data_transacao!==q.data){motivos.add('Data efetiva ou vencimento da quitação não reconcilia com a obrigação.');continue;}
      quitacoes.set(chave(p),q);
    }catch{motivos.add('Data histórica da quitação não confirmada.');}
  }
  if(!quitacoes.size)motivos.add('Não há amostra de quitação comprovada para afirmar histórico.');
  return {completo:motivos.size===0,quitacoes,motivos:[...motivos],universo:ps.length};
}

/** Coorte de vencimentos e atraso atual são universos distintos. O atraso
 * atual considera TODAS as obrigações operacionais do cliente, inclusive
 * vencimentos anteriores ao período. Futuras não contam na pontualidade. */
export function avaliarPontualidade147(amostra:Parcela147[],atuais:Parcela147[],historico:Historico147,movimentos:Caixa145['movimentos']|null,hoje:string){
  const ps=amostra.filter(p=>efetiva147(p)&&p.dataVencimento<=hoje);
  const prova=avaliarQuitacoes147(ps,historico,movimentos,hoje);
  const abertas=atuais.filter(p=>efetiva147(p)&&centavos145(p.aberto)>0n&&p.dataVencimento<hoje);
  const atual=Math.max(0,...abertas.map(p=>dias145(p.dataVencimento,hoje)));
  const dias=[...prova.quitacoes.values()].map(q=>Math.max(0,dias145(q.vencimento,q.data)));
  const pontuais=dias.filter(d=>d===0).length,atrasadas=dias.filter(d=>d>0);
  const completo=ps.length>0&&prova.completo;
  const percentual=completo?pontuais/ps.length*100:null;
  const media=completo?(atrasadas.length?atrasadas.reduce((a,b)=>a+b,0)/atrasadas.length:0):null;
  const maximo=completo?Math.max(0,...atrasadas):null;
  const categoria:Categoria147=!completo?'sem-historico':percentual!<50||atual>30||maximo!>30?'mau':maximo===0&&atual===0?'otimo':percentual!>=80&&media!<=3&&atual<=3?'bom':'atencao';
  const keys=new Set(ps.map(chave));
  const eventos=(historico?.provas??[]).filter(h=>keys.has(chave(h)));
  const multas=completo&&eventos.length>0&&eventos.every(h=>h.multa!==null)?somar145(eventos.map(h=>h.multa)):null;
  return {regra:REGRA_RANKING147,completo,categoria,classificacao:rotulos[categoria],amostra:ps.length,pontuais:completo?pontuais:null,pagasAtrasadas:completo?atrasadas.length:null,percentual,media,maximo,atual,atrasadasAgora:abertas.length,multas,quitacoes:prova.quitacoes,motivos:prova.motivos};
}

const pesos:Record<string,number>={'Ótimo':0,'Bom':1,'Atenção':2,'Mau':3};
function numeroNulo(a:unknown,b:unknown,desc=true):number{
  if(a===null||a===undefined)return b===null||b===undefined?0:1;
  if(b===null||b===undefined)return -1;
  return (Number(a)-Number(b))*(desc?-1:1);
}
export function compararRanking147(a:Linha145,b:Linha145,ordem:Consulta145['ordem']):number{
  const av=a.valores,bv=b.valores;
  const nome=()=>String(av.cliente??'').localeCompare(String(bv.cliente??''),'pt-BR')||(a.clienteId??0)-(b.clienteId??0);
  if(ordem==='nome')return nome();
  if(ordem==='mais-multa'){
    const x=av.multasPagas,y=bv.multasPagas;
    const c=x==null?(y==null?0:1):y==null?-1:centavos145(x)>centavos145(y)?-1:centavos145(x)<centavos145(y)?1:0;
    return c||numeroNulo(av.atual,bv.atual)||nome();
  }
  if(ordem==='piores'||ordem==='melhores'){
    const x=pesos[String(av.classificacao)],y=pesos[String(bv.classificacao)];
    const c=x===undefined?(y===undefined?0:1):y===undefined?-1:(x-y)*(ordem==='piores'?-1:1);
    return c||numeroNulo(av.atual,bv.atual,ordem==='piores')||numeroNulo(av.maximo,bv.maximo,ordem==='piores')||nome();
  }
  return numeroNulo(av.atual,bv.atual)||nome();
}
