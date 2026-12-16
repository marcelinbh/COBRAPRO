import { TRPCError } from '@trpc/server';
import { createHash } from 'node:crypto';
import { canonical51 } from '../../shared/obrigacoes51';
import { centavos145, decimal145 } from '../../shared/relatorios145';
import { dataRelatorio, abertoCentavosRelatorio } from '../../shared/reporting';
import { listarFinancialReporting, lerDividasFinancialReporting, lerLedgerFinancialReporting } from '../financialReporting';
import { detalheVendas74, listarVendas74 } from './vendasFinanceiro73Rpc';
import type { Snapshot74, Scope74 } from '../../shared/vendasFinanceiro73';
import { consultar146, prever146 } from './fechamento146';
import { diaInput146, canonical146 } from '../../shared/fechamento146';
import type { Consulta146, Previa146 } from '../../shared/fechamento146';

export type Fonte145 = {from:(table:string)=>any;rpc:(name:string,args:Record<string,unknown>,options?:{get?:boolean})=>PromiseLike<any>};
export const hash145=(v:unknown)=>createHash('sha256').update(canonical51(v)).digest('hex');
export function falha145(message='Não foi possível confirmar a fonte completa do relatório.'):never {throw new TRPCError({code:'PRECONDITION_FAILED',message});}
export type Base145={contratos:any[];clientes:any[];parcelas:any[]};
const contratosCols='id, user_id, cliente_id, modalidade, status, valor_principal, taxa_juros, tipo_taxa, numero_parcelas, total_contrato, data_inicio, contrato_origem_id';
export async function lerBase145(fonte:Fonte145,uid:number,hoje:string):Promise<Base145>{
  const [contratos,clientes,dividas]=await Promise.all([
    listarFinancialReporting(fonte,'contratos',contratosCols,uid),
    listarFinancialReporting(fonte,'clientes','id, user_id, nome, cpf_cnpj, endereco, numero, bairro, cidade, estado',uid),
    lerDividasFinancialReporting(fonte,uid,hoje),
  ]);
  const cm=new Map(clientes.map(c=>[c.id,c])),ct=new Map(contratos.map(c=>[c.id,c]));
  for(const c of clientes)if(typeof c.nome!=='string'||!c.nome.trim())falha145('Cadastro de cliente inválido na fonte.');
  for(const c of contratos){if(!cm.has(c.cliente_id)||typeof c.modalidade!=='string'||typeof c.status!=='string')falha145('Vínculo de contrato não confirmado.');centavos145(c.valor_principal);centavos145(c.total_contrato);dataRelatorio(c.data_inicio);}
  const parcelas=dividas.parcelas.map(p=>{
    const c=ct.get(p.contratoId),cl=cm.get(p.clienteId);
    if(!c||!cl||c.cliente_id!==p.clienteId)falha145('Vínculo de parcela não confirmado.');
    return {...p,clienteNome:cl.nome,modalidade:c.modalidade,bairro:cl.bairro??null,endereco:[cl.endereco,cl.numero,cl.cidade,cl.estado].filter(Boolean).join(', ')||null,aberto:decimal145(BigInt(abertoCentavosRelatorio(p)))};
  });
  return {contratos,clientes,parcelas};
}
export async function lerCaixa145(fonte:Fonte145,uid:number){
  const [ledger,contas,registros]=await Promise.all([
    lerLedgerFinancialReporting(fonte,uid),
    listarFinancialReporting(fonte,'contas_caixa','id, user_id, nome, tipo, saldo, ativo',uid),
    listarFinancialReporting(fonte,'transacoes_caixa','id, user_id, createdAt',uid),
  ]);
  const registrados=new Map(registros.map(r=>[r.id,r.createdAt]));
  if(registros.length!==ledger.movimentos.length)falha145('O Caixa mudou durante a leitura. Atualize o relatório.');
  for(const c of contas){centavos145(c.saldo);if(typeof c.ativo!=='boolean'||typeof c.nome!=='string')falha145('Conta sem saldo-base validado.');}
  return {contas,movimentos:ledger.movimentos.map(m=>{const registro=registrados.get(m.id);if(typeof registro!=='string'||!Number.isFinite(Date.parse(registro)))falha145('Instante do lançamento não confirmado.');return {...m,registradoEm:registro};})};
}
export type Caixa145=Awaited<ReturnType<typeof lerCaixa145>>;

export type FechamentoFonte145={consulta:Consulta146;previa:Previa146};
export type EscopoFechamento145=Pick<Consulta146,'ownerId'|'generation'|'sessionScope'|'data'>;
/** Somente as fachadas146: envelope, escopo, SHA do canonical SQL, universo e
 * contagens passam pelos mesmos validadores da página própria. Cada RPC146
 * valida o livro WHOLE-owner antes do corte temporal/exclusões (SQL0080). */
export async function lerFechamento145(fonte:Fonte145,uid:number,raw:EscopoFechamento145):Promise<FechamentoFonte145>{
  const i=diaInput146.parse(raw);
  const consulta=await consultar146(fonte,uid,i),previa=await prever146(fonte,uid,i);
  const leitura={consulta,previa};validarFonteFechamento145(leitura,uid,i);
  return leitura;
}
/** Completa o vínculo entre as duas leituras sem corrigir/fabricar DTOs146.
 * Sessões HISTÓRICAS podem diferir da atual; o envelope de ambas as consultas
 * deve corresponder à sessão/owner/geração que fez esta leitura. */
export function validarFonteFechamento145(leitura:FechamentoFonte145,uid:number,raw:unknown):void{
  const i=diaInput146.parse(raw),{consulta:c,previa:p}=leitura;
  for(const r of [c,p])if(uid!==i.ownerId||r.ownerId!==uid||r.generation!==i.generation||r.sessionScope!==i.sessionScope||r.data!==i.data)falha145('Escopo do fechamento mudou. Atualize o relatório.');
  if(c.versao!==p.versao||c.situacao!==p.situacao||c.eventos.length!==c.versao||c.fechamentos.length!==Math.ceil(c.versao/2))falha145('Histórico de fechamento mudou durante a leitura.');
  const fechamentos=new Map(c.fechamentos.map(f=>[f.id,f])),usados=new Set<string>();
  for(const [n,e] of c.eventos.entries()){
    const f=fechamentos.get(e.fechamentoId);
    if(!f||e.versao!==n+1||e.ownerId!==uid||e.generation!==i.generation||e.data!==i.data||e.autorId!==uid)falha145('Histórico de fechamento sem vínculo confirmado.');
    if(n%2===0){
      if(e.tipo!=='fechar'||usados.has(f.id)||f.versao!==e.versao||f.requestId!==e.requestId||f.sessionScope!==e.sessionScope)falha145('Versão de fechamento sem evento único.');
      usados.add(f.id);
    }else if(e.tipo!=='reabrir'||e.fechamentoId!==c.eventos[n-1]?.fechamentoId||e.motivo.length<10)falha145('Reabertura sem vínculo confirmado.');
  }
  if(fechamentos.size!==c.fechamentos.length||usados.size!==fechamentos.size)falha145('Versão de fechamento sem história completa.');
  const ultimo=c.eventos.at(-1);
  const situacao=!ultimo?'aberto':ultimo.tipo==='reabrir'?'reaberto':canonical146(fechamentos.get(ultimo.fechamentoId)!.snapshot)===canonical146(p.snapshot)?'fechado':'fechado_com_evento_posterior';
  if(c.situacao!==situacao)falha145('Situação do fechamento não reconcilia com a prévia atual.');
}
/** Corte da PRÉVIA é clock_timestamp(), não conteúdo. Cortes/instantes dos
 * fechamentos e eventos persistidos continuam parte da identidade. */
export function identidadeFechamento145({consulta,previa}:FechamentoFonte145):string{
  const {corte:_,...estado}=previa;
  return hash145({consulta,previa:estado});
}

/** As listagens73 não têm count: esgotar cursor, validar hashes e reler TODAS
 * as páginas. Mudanças em detalhes/última página bloqueiam a agregação. */
export async function lerVendas145(fonte:Fonte145,scope:Scope74):Promise<Snapshot74[]>{
  const paginas: {offset:number;hash:string}[]=[],vendas:Snapshot74[]=[];const ids=new Set<number>();
  let offset=0;
  for(let n=0;n<200;n++){
    const p=await listarVendas74(fonte,scope,{limite:100,offset});paginas.push({offset,hash:p.snapshotHash});
    for(const item of p.itens){if(ids.has(item.venda_id))falha145('Venda duplicada durante paginação.');ids.add(item.venda_id);const s=await detalheVendas74(fonte,scope,{venda_id:item.venda_id});if(s.snapshotHash!==item.snapshotHash)falha145('Venda alterada durante a leitura.');vendas.push(s);}
    if(p.proximo_offset===null){for(const anterior of paginas){const p2=await listarVendas74(fonte,scope,{limite:100,offset:anterior.offset});if(p2.snapshotHash!==anterior.hash)falha145('Vendas alteradas durante a leitura.');}return vendas;}
    offset=p.proximo_offset;
  }
  return falha145('Limite de leitura comercial atingido; nenhum total parcial foi calculado.');
}

export type ProvaEvento145={transacaoId:number;contratoId:number;parcelaId:number;capital:string|null;juros:string|null;multa:string|null;mora:string|null;tipo:string;quitacao:{data:string;vencimento:string}|null;fonte:string};
/** Leitor de journals com UUID: somente SELECTs próprios, ordem estável/count,
 * sem expor snapshots crus. Não reaproveita leitor que exige id numérico. */
async function journals145(fonte:Fonte145,tabela:string,uid:number){
  const out:any[]=[];const seen=new Set<string>();let total:number|undefined;
  for(let page=0;page<200;page++){
    const r=await fonte.from(tabela).select('id, user_id, payload, resultado, auditoria, concluida_em',{count:'exact'}).eq('user_id',uid).order('id',{ascending:true}).range(page*500,page*500+499);
    if(!r||r.error!==null||!Array.isArray(r.data)||!Number.isSafeInteger(r.count)||r.count<0||(total!==undefined&&r.count!==total)||r.data.length!==Math.min(500,r.count-out.length))falha145('Histórico financeiro sem leitura integral.');
    total=r.count;
    for(const op of r.data){if(op.user_id!==uid||typeof op.id!=='string'||seen.has(op.id))falha145('Vínculo do histórico financeiro divergente.');seen.add(op.id);out.push(op);}
    if(out.length===total)return out;
  }
  return falha145('Histórico financeiro excedeu o limite de leitura.');
}
/** Composição somente se provada pela cotação PRESERVADA, antes/depois e perna.
 * Integral na primeira liquidação tem composição autoritativa do snapshot;
 * parciais sem alocação explícita permanecem desconhecidos, nunca rateados. */
export async function lerProvas145(fonte:Fonte145,uid:number,movimentos:Caixa145['movimentos']):Promise<{provas:ProvaEvento145[];pendencias:string[]}>{
  const provas:ProvaEvento145[]=[],pendencias:string[]=[];const ledger=new Map(movimentos.map(m=>[m.id,m]));
  for(const tabela of ['ciclo_operacoes','multimodal_operacoes']){
    const inicioDaFonte=provas.length;
    try{
      const ops=await journals145(fonte,tabela,uid);
      for(const op of ops){
        if(op.resultado===null&&op.auditoria===null&&op.concluida_em===null)continue;
        const r=op.resultado,a=op.auditoria,q=a?.cotacao??a?.extra;
        if(!r||!a||typeof op.concluida_em!=='string'||canonical51(a.resultado)!==canonical51(r)||canonical51(a.payload)!==canonical51(op.payload))falha145('Journal financeiro sem conclusão íntegra.');
        const tid=Number(r.transacaoCaixaId),m=ledger.get(tid);if(!m||m.categoria!=='pagamento_parcela')continue;
        if(m.user_id!==uid||m.tipo!=='entrada'||r.contratoId!==m.contrato_id||r.parcelaId!==m.parcela_id||r.contaCaixaId!==m.conta_caixa_id||r.dataPagamento!==m.data_transacao||centavos145(r.valorRecebido)!==centavos145(m.valor))falha145('Prova e movimento financeiro divergentes.');
        const before=a.antes?.parcelas?.find((p:any)=>p.id===r.parcelaId),after=a.depois?.parcelas?.find((p:any)=>p.id===r.parcelaId),c=a.antes?.contrato;
        if(!before||!after||c?.id!==r.contratoId||c?.user_id!==uid||before.user_id!==uid||after.user_id!==uid||before.contrato_id!==r.contratoId||after.contrato_id!==r.contratoId||!q||q.contratoId!==r.contratoId||q.parcelaId!==r.parcelaId||q.dataPagamento!==r.dataPagamento)falha145('Snapshot da liquidação sem vínculo confirmado.');
        const renovacao=!!r.novaParcelaId;
        let capital:string|null=null,juros:string|null=null,multa:string|null=null,mora:string|null=null;
        if(renovacao||((r.status==='paga')&&centavos145(before.valor_pago)===0n&&centavos145(before.saldo_residual)===0n)){
          juros=decimal145(centavos145(renovacao?q.juros:before.valor_juros));multa=decimal145(centavos145(q.multa));mora=decimal145(centavos145(q.mora));
          const original=centavos145(before.valor_original??before.valor),j=centavos145(juros);
          if(original<j)falha145('Composição histórica inválida.');capital=renovacao?'0.00':decimal145(original-j);
          if(centavos145(capital)+j+centavos145(multa)+centavos145(mora)!==centavos145(m.valor))falha145('Composição histórica não reconcilia com o recebimento.');
        }
        const quitacao=r.status==='paga'&&after.status==='paga'&&centavos145(after.saldo_residual)===0n?{data:dataRelatorio(r.dataPagamento),vencimento:dataRelatorio(q.vencimento??before.data_vencimento)}:null;
        provas.push({transacaoId:tid,contratoId:r.contratoId,parcelaId:r.parcelaId,capital,juros,multa,mora,tipo:renovacao?'Prorrogação com juros':'Parcela',quitacao,fonte:tabela});
      }
    }catch{provas.splice(inicioDaFonte);pendencias.push(`Alocações históricas de ${tabela} não confirmadas; composição e pontualidade dependentes não calculadas.`);}
  }
  const ids=new Set<number>();for(const p of provas){if(ids.has(p.transacaoId))falha145('Evento atribuído a mais de uma fonte histórica.');ids.add(p.transacaoId);}
  return {provas,pendencias};
}
