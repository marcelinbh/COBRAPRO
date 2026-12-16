import { z } from 'zod';
import { createHash } from 'node:crypto';
import { canonical51 } from '../../shared/obrigacoes51';
import { centavos145,decimal145 } from '../../shared/relatorios145';
import { dataRelatorio } from '../../shared/reporting';
import { falha145,type Fonte145,type Caixa145,type ProvaEvento145,type Base145 } from './relatorios145Fontes';
import type { Historico147 } from './relatorios147Avaliacao';

const id=z.number().int().positive().max(2147483647);
const ids=z.array(id).max(100000).refine(xs=>new Set(xs).size===xs.length);
const cobertura=z.object({
  ownerId:id,generation:z.number().int().nonnegative(),contratoId:id,familia:z.string().nullable(),
  leituraIntegral:z.boolean(),origemComprovada:z.boolean(),cadeiaAteAtualComprovada:z.boolean(),
  parcelaIds:ids,transacaoIds:ids,operacaoIds:z.array(z.string().uuid()).max(100000).refine(xs=>new Set(xs).size===xs.length),
  estado:z.enum(['comprovada','parcial','desconhecida']),motivos:z.array(z.string().min(1).max(500)).max(100),
}).strict();
const opSchema=z.object({
  id:z.string().uuid(),user_id:id,payload:z.record(z.string(),z.unknown()),resultado:z.record(z.string(),z.unknown()).nullable(),
  auditoria:z.record(z.string(),z.unknown()).nullable(),concluida_em:z.string().nullable(),
  fonte:z.enum(['ciclo_operacoes','multimodal_operacoes','renovacao_operacoes']),family:z.string().nullable(),hash_payload:z.string().regex(/^[0-9a-f]{64}$/),payload_canonico147:z.string().min(2).max(8000000),
}).passthrough();
const envelope=z.object({versao:z.literal('historico148_v1'),ownerId:id,generation:z.number().int().nonnegative(),contratos:z.array(cobertura).max(20000),operacoes:z.array(opSchema).max(100000)}).strict();
export type ContextoHistorico148={generation:number;contratos:Base145['contratos'];parcelas:Base145['parcelas']};
const numeroId=(raw:unknown):number=>{if(typeof raw!=='number'&&(typeof raw!=='string'||!/^\d+$/.test(raw)))falha145('Identificador histórico inválido.');const n=Number(raw);if(!Number.isSafeInteger(n)||n<=0||n>2147483647)falha145('Identificador histórico fora da faixa.');return n;};

function instante147(raw:unknown):boolean{
  if(typeof raw!=='string')return false;
  const m=/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(Z|[+-](\d{2}):(\d{2}))$/.exec(raw);
  if(!m||Number(m[2])>23||Number(m[3])>59||Number(m[4])>59||Number(m[6]??0)>15||Number(m[7]??0)>59)return false;
  try{dataRelatorio(m[1]);return Number.isFinite(Date.parse(raw));}catch{return false;}
}
function payloadIntegro147(op:z.infer<typeof opSchema>):boolean{
  // O hash durável é SHA256 do JSONB::text PostgreSQL, NÃO canonical51 JS.
  // Validar os bytes originais e depois o conteúdo impede dois hashes falsos
  // iguais e impede texto válido que represente payload diferente.
  try{return createHash('sha256').update(op.payload_canonico147,'utf8').digest('hex')===op.hash_payload
    &&canonical51(JSON.parse(op.payload_canonico147))===canonical51(op.payload);}catch{return false;}
}

/** Uma única RPC service-only autoriza e valida os protocolos históricos.
 * A reconferência de conteúdo continua no serviço145. Nenhuma falha de RPC
 * tenta SELECT privado, writers antigos ou adoção de legado. Snapshots crus
 * terminam aqui: somente provas e cobertura normalizadas saem deste módulo. */
export async function lerHistorico148(fonte:Fonte145,uid:number,movimentos:Caixa145['movimentos'],contexto:ContextoHistorico148):Promise<NonNullable<Historico147>>{
  const contratoIds=contexto.contratos.map(c=>c.id).sort((a,b)=>a-b);
  if(!Number.isSafeInteger(uid)||uid<=0||!Number.isSafeInteger(contexto.generation)||contexto.generation<0||contratoIds.length>20000||new Set(contratoIds).size!==contratoIds.length||contexto.contratos.some(c=>c.user_id!==uid||!id.safeParse(c.id).success))falha145('Escopo histórico inválido.');
  // Seleção vazia confirmada não precisa acessar um journal nem fabricar evento.
  if(!contratoIds.length)return {ownerId:uid,generation:contexto.generation,cobertura:[],provas:[],pendencias:[]};
  const r:z.infer<typeof envelope>={versao:'historico148_v1',ownerId:uid,generation:contexto.generation,contratos:[],operacoes:[]};
  // GET permanece somente leitura; cinquenta IDs respeitam o limite da RPC. O serviço
  // reconfirma a coleção inteira, não apenas a última página ou sua contagem.
  for(let offset=0;offset<contratoIds.length;offset+=50){
    const pagina=contratoIds.slice(offset,offset+50);
    const raw=await fonte.rpc('rpc_relatorios_historico148',{p_user_id:uid,p_generation:contexto.generation,p_contrato_ids:pagina},{get:true});
    if(!raw||raw.error!==null)falha145('Fonte histórica não confirmada.');
    const parsed=envelope.safeParse(raw.data);if(!parsed.success)falha145('Resposta histórica sem cobertura validada.');
    const p=parsed.data;
    if(p.ownerId!==uid||p.generation!==contexto.generation||p.contratos.length!==pagina.length||p.contratos.some(c=>!pagina.includes(c.contratoId)))falha145('Página histórica de outra empresa, geração ou seleção.');
    r.contratos.push(...p.contratos);r.operacoes.push(...p.operacoes);
    if(r.operacoes.length>100000)falha145('Histórico excedeu o limite integral de operações.');
  }
  if(r.ownerId!==uid||r.generation!==contexto.generation||r.contratos.length!==contratoIds.length||new Set(r.contratos.map(c=>c.contratoId)).size!==contratoIds.length||r.contratos.some(c=>c.ownerId!==uid||c.generation!==contexto.generation||!contratoIds.includes(c.contratoId)))falha145('Fonte histórica de outra empresa ou geração.');
  const cs=new Map(r.contratos.map(c=>[c.contratoId,c]));
  for(const c of r.contratos){
    const ps=contexto.parcelas.filter(p=>p.contratoId===c.contratoId).map(p=>p.id);
    const ms=movimentos.filter(m=>m.contrato_id===c.contratoId||ps.includes(m.parcela_id!));
    // Desconhecida pode omitir IDs; nunca pode ganhar cobertura por omissão.
    if(c.estado==='comprovada'&&(c.familia!=='prospectivo22'&&c.familia!=='multimodal35'&&c.familia!=='prospectivo31'||!c.leituraIntegral||!c.origemComprovada||!c.cadeiaAteAtualComprovada||c.motivos.length||c.parcelaIds.length!==ps.length||ps.some(p=>!c.parcelaIds.includes(p))||ms.length!==c.transacaoIds.length||ms.some(m=>m.user_id!==uid||m.contrato_id!==c.contratoId||!c.transacaoIds.includes(m.id))))falha145('Cobertura histórica não reconcilia com a carteira e o livro integral.');
  }
  const provas:ProvaEvento145[]=[],seenOps=new Set<string>(),seenTx=new Set<number>();
  const ledger=new Map(movimentos.map(m=>[m.id,m]));
  if(ledger.size!==movimentos.length)falha145('Livro histórico com movimento duplicado.');
  for(const op of r.operacoes){
    if(op.user_id!==uid||seenOps.has(op.id))falha145('Operação histórica de outra empresa ou repetida.');seenOps.add(op.id);
    const a=op.auditoria as any,res=op.resultado as any;
    if(!res||!a||!instante147(op.concluida_em)||!payloadIntegro147(op)||canonical51(a.resultado)!==canonical51(res)||canonical51(a.payload)!==canonical51(op.payload)||a.hashPayload!==op.hash_payload)falha145('Journal financeiro sem conclusão íntegra.');
    const cid=numeroId(res.contratoId),c=cs.get(cid);
    if(!c||c.estado!=='comprovada'||!c.operacaoIds.includes(op.id))falha145('Operação fora da cadeia contratual comprovada.');
    if(op.fonte==='ciclo_operacoes'&&c.familia!=='prospectivo22'&&c.familia!=='prospectivo31'||op.fonte==='multimodal_operacoes'&&(c.familia!=='multimodal35'||op.family!=='multimodal_receber')||op.fonte==='renovacao_operacoes'&&(c.familia!=='prospectivo31'||op.family!==null))falha145('Família histórica sem adaptador de recebimento.');
    if(op.fonte==='renovacao_operacoes'){provas.push(renovacao148(op,c,ledger,seenTx,uid));continue;}
    if(res.novaParcelaId!==undefined&&res.novaParcelaId!==null)falha145('Sucessão exige adaptador histórico específico.');
    const tid=numeroId(res.transacaoCaixaId),pid=numeroId(res.parcelaId),m=ledger.get(tid);
    if(!m||seenTx.has(tid)||m.user_id!==uid||m.tipo!=='entrada'||m.categoria!=='pagamento_parcela'||cid!==m.contrato_id||pid!==m.parcela_id||numeroId(res.contaCaixaId)!==m.conta_caixa_id||res.dataPagamento!==m.data_transacao||centavos145(res.valorRecebido)!==centavos145(m.valor)||!c.transacaoIds.includes(tid)||!c.parcelaIds.includes(pid))falha145('Prova e movimento financeiro divergentes.');
    seenTx.add(tid);
    const q=a.cotacao??a.extra,before=a.antes?.parcelas?.find((p:any)=>p.id===pid),after=a.depois?.parcelas?.find((p:any)=>p.id===pid),contrato=a.antes?.contrato;
    if(!before||!after||contrato?.id!==cid||contrato?.user_id!==uid||before.user_id!==uid||after.user_id!==uid||before.contrato_id!==cid||after.contrato_id!==cid||!q||q.contratoId!==cid||q.parcelaId!==pid||q.dataPagamento!==res.dataPagamento)falha145('Snapshot da liquidação sem vínculo confirmado.');
    let capital:string|null=null,juros:string|null=null,multa:string|null=null,mora:string|null=null;
    if(res.status==='paga'&&after.status==='paga'&&centavos145(before.valor_pago)===0n&&centavos145(before.saldo_residual)===0n){
      juros=decimal145(centavos145(before.valor_juros));multa=decimal145(centavos145(q.multa));mora=decimal145(centavos145(q.mora));
      const original=centavos145(before.valor_original??before.valor),j=centavos145(juros);
      if(original<j)falha145('Composição histórica inválida.');capital=decimal145(original-j);
      if(centavos145(capital)+j+centavos145(multa)+centavos145(mora)!==centavos145(m.valor))falha145('Composição histórica não reconcilia com o recebimento.');
    }
    const quitacao=res.status==='paga'&&after.status==='paga'&&centavos145(after.saldo_residual)===0n?{data:dataRelatorio(res.dataPagamento),vencimento:dataRelatorio(q.vencimento??before.data_vencimento)}:null;
    provas.push({transacaoId:tid,contratoId:cid,parcelaId:pid,capital,juros,multa,mora,tipo:'Parcela',quitacao,fonte:op.fonte,operacaoId147:op.id,familia147:c.familia!});
  }
  for(const c of r.contratos)if(c.estado==='comprovada'&&c.operacaoIds.some(op=>!seenOps.has(op)))falha145('Cadeia contratual com operação ausente na resposta.');
  conferirCadeias31(r,contexto,ledger,uid);
  provas.sort((a,b)=>a.contratoId-b.contratoId||cs.get(a.contratoId)!.operacaoIds.indexOf(a.operacaoId147!)-cs.get(b.contratoId)!.operacaoIds.indexOf(b.operacaoId147!));
  return {ownerId:uid,generation:contexto.generation,cobertura:r.contratos,provas,pendencias:[]};
}

const REGRA31='renovacao_juros_mensal_brt_v1';
const exigir31=(ok:unknown):void=>{if(!ok)falha145('Renovação31 sem prova integral de transferência e recebimento.');};
const igual31=(a:unknown,b:unknown)=>canonical51(a)===canonical51(b);
const sem31=(o:Record<string,unknown>,chaves:string[])=>Object.fromEntries(Object.entries(o).filter(([k])=>!chaves.includes(k)));
function linhas31(raw:unknown):any[]{exigir31(Array.isArray(raw));return raw as any[];}
function unica31(raw:unknown,pid:number):any{const xs=linhas31(raw).filter(p=>p.id===pid);exigir31(xs.length===1);return xs[0];}
function moeda31(...xs:unknown[]):bigint{const n=centavos145(xs[0]);exigir31(xs.every(x=>centavos145(x)===n));return n;}
function perna31(t:any,m:Caixa145['movimentos'][number],uid:number):void{
  exigir31(t&&t.id===m.id&&t.user_id===uid&&t.contrato_id===m.contrato_id&&t.parcela_id===m.parcela_id&&t.conta_caixa_id===m.conta_caixa_id&&t.tipo===m.tipo&&t.categoria===m.categoria&&t.data_transacao===m.data_transacao);
  moeda31(t.valor,m.valor);dataRelatorio(t.data_transacao);
}

/** Prova nativa0031: principal TRANSFERIDO, nunca quitado ou desembolsado de novo.
 * Hashes de cotação/estado são vínculos nativos, não hashes canonical JS. */
function renovacao148(op:z.infer<typeof opSchema>,c:z.infer<typeof cobertura>,ledger:Map<number,Caixa145['movimentos'][number]>,seen:Set<number>,uid:number):ProvaEvento145{
  const a=op.auditoria as any,r=op.resultado as any,p=op.payload as any,q=a.cotacao,v=a.prova;
  const cid=numeroId(r.contratoId),pid=numeroId(r.parcelaId),sid=numeroId(r.sucessoraId),tid=numeroId(r.transacaoCaixaId),conta=numeroId(r.contaCaixaId),m=ledger.get(tid);
  exigir31(m&&!seen.has(tid)&&pid!==sid&&c.parcelaIds.includes(pid)&&c.parcelaIds.includes(sid)&&c.transacaoIds.includes(tid));
  if(op.contrato_id!==undefined)exigir31(op.contrato_id===cid);
  if(op.parcela_id!==undefined)exigir31(op.parcela_id===pid);
  exigir31(m!.user_id===uid&&m!.contrato_id===cid&&m!.parcela_id===pid&&m!.conta_caixa_id===conta&&m!.tipo==='entrada'&&m!.categoria==='renovacao_juros'&&m!.data_transacao===r.dataPagamento);
  dataRelatorio(r.dataPagamento);
  exigir31(r.success===true&&r.repetida===false&&r.operationId===op.id&&r.status==='renovada'&&r.contratoStatus==='ativo'&&r.regra===REGRA31&&r.novaParcelaId===undefined);
  exigir31(p.userId===uid&&p.contratoId===cid&&p.parcelaId===pid&&p.dataPagamento===r.dataPagamento&&p.regra===REGRA31);
  exigir31(q&&v&&q.elegivel===true&&q.contratoId===cid&&q.parcelaId===pid&&q.contaCaixaId===conta&&q.dataPagamento===r.dataPagamento&&q.regra===REGRA31);
  for(const k of ['estadoHash','cotacaoHash'])exigir31(typeof r[k]==='string'&&/^[0-9a-f]{64}$/.test(r[k])&&r[k]===p[k]&&r[k]===q[k]);
  exigir31(v.operacao_id===op.id&&v.user_id===uid&&v.contrato_id===cid&&v.parcela_anterior_id===pid&&v.parcela_sucessora_id===sid&&v.transacao_id===tid&&v.regra===REGRA31&&igual31(v.cotacao,q));
  const antes=a.antes,depois=a.depois,b=unica31(antes?.parcelas,pid),d=unica31(depois?.parcelas,pid),s=unica31(depois?.parcelas,sid),bc=antes.contrato,dc=depois.contrato;
  exigir31(linhas31(antes.parcelas).length===1&&linhas31(depois.parcelas).length===2&&bc?.id===cid&&bc.user_id===uid&&dc?.id===cid&&dc.user_id===uid&&bc.modalidade==='mensal'&&bc.tipo_taxa==='mensal'&&bc.status==='ativo'&&bc.num_parcelas===1&&bc.numero_parcelas===1&&bc.conta_caixa_id===conta&&dc.status==='ativo'&&dc.num_parcelas===2&&dc.numero_parcelas===2);
  exigir31([b,d,s].every(x=>x.user_id===uid&&x.contrato_id===cid&&x.cliente_id===bc.cliente_id)&&['pendente','atrasada','vencendo_hoje'].includes(b.status)&&d.status==='renovada'&&s.status==='pendente'&&b.data_pagamento===null&&d.data_pagamento===r.dataPagamento&&s.data_pagamento===null&&s.numero===2&&s.numero_parcela===2);
  const principal=moeda31(r.principalAntes,r.principalDepois,v.principal_antes,v.principal_depois,q.principalAntes,q.principalDepois,bc.valor_principal,dc.valor_principal,d.saldo_residual);
  const juros=moeda31(r.jurosPagos,v.juros_pagos,q.jurosEmbutidos,b.valor_juros,d.valor_juros,r.novoJuros,q.novoJuros,s.valor_juros);
  const multa=moeda31(r.multaPaga,v.multa_paga,q.multa,d.valor_multa),mora=moeda31(r.moraPaga,v.mora_paga,q.mora,d.multa_diaria_usada);
  const recebido=moeda31(r.valorRecebido,r.totalExigido,p.valorRecebido,p.totalExigido,q.totalExigido,v.valor_recebido,m!.valor,d.valor_pago);
  exigir31(principal>0n&&juros>0n&&multa>=0n&&mora>=0n&&recebido===juros+multa+mora);
  exigir31(moeda31(r.principalPago,v.principal_pago,q.principalPago)===0n);
  for(const k of ['valor_pago','saldo_residual','valor_desconto','valor_multa','multa_diaria_usada','multa_manual'])exigir31(centavos145(b[k])===0n);
  for(const k of ['valor_pago','saldo_residual','valor_multa','multa_diaria_usada'])exigir31(centavos145(s[k])===0n);
  exigir31(moeda31(b.valor,b.valor_original,s.valor,s.valor_original,r.novoTotal,q.novoTotal,dc.total_contrato,dc.valor_parcela)===principal+juros);
  dataRelatorio(q.vencimento);dataRelatorio(q.novoVencimento);
  const inicio=q.vencimento>r.dataPagamento?q.vencimento:r.dataPagamento;
  const mes=new Date(inicio+'T12:00:00Z');mes.setUTCDate(1);mes.setUTCMonth(mes.getUTCMonth()+1);
  const ultimo=new Date(mes);ultimo.setUTCMonth(ultimo.getUTCMonth()+1);ultimo.setUTCDate(0);
  mes.setUTCDate(Math.min(Number(inicio.slice(8)),ultimo.getUTCDate()));
  exigir31(q.vencimento===b.data_vencimento&&q.novoVencimento===mes.toISOString().slice(0,10)&&r.novoVencimento===q.novoVencimento&&s.data_vencimento===q.novoVencimento&&dc.data_vencimento===q.novoVencimento);
  exigir31(igual31(sem31(b,['valor_pago','valor_multa','multa_diaria_usada','saldo_residual','data_pagamento','status','updatedAt']),sem31(d,['valor_pago','valor_multa','multa_diaria_usada','saldo_residual','data_pagamento','status','updatedAt'])));
  const novos=['id','numero','numero_parcela','valor','valor_original','valor_juros','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','data_pagamento','data_vencimento','status','observacoes','createdAt','updatedAt'];
  exigir31(igual31(sem31(b,novos),sem31(s,novos)));
  const alterados=['num_parcelas','numero_parcelas','valor_parcela','total_contrato','data_vencimento','dia_vencimento','updatedAt'];
  exigir31(igual31(sem31(bc,alterados),sem31(dc,alterados)));
  const bl=linhas31(antes.ledger),dl=linhas31(depois.ledger),perna=unica31(dl,tid);
  exigir31(antes.origem&&antes.origem.user_id===uid&&antes.origem.contrato_id===cid&&igual31(antes.origem,depois.origem));
  exigir31(bl[0]?.user_id===uid&&bl[0]?.contrato_id===cid&&bl[0]?.parcela_id===null&&bl[0]?.conta_caixa_id===conta&&bl[0]?.tipo==='saida'&&bl[0]?.categoria==='emprestimo_liberado');
  moeda31(bl[0]?.valor,decimal145(principal));
  exigir31(bl.length===1&&dl.length===2&&!bl.some(x=>x.id===tid)&&igual31(dl.filter(x=>x.id!==tid),bl)&&igual31(v.perna_snapshot,perna));
  perna31(perna,m!,uid);
  const bh=linhas31(antes.historico),dh=linhas31(depois.historico),hs=dh.filter(h=>String(h.id)===a.historicoId);
  exigir31(typeof a.historicoId==='string'&&/^[1-9]\d*$/.test(a.historicoId)&&bh.length===1&&dh.length===2&&hs.length===1&&igual31(dh.filter(h=>String(h.id)!==a.historicoId),bh));
  exigir31(hs[0].contrato_id===cid&&hs[0].user_id===String(uid)&&hs[0].tipo==='renovacao'&&centavos145(hs[0].valor_anterior)===0n&&centavos145(hs[0].valor_novo)===recebido);
  seen.add(tid);
  return {transacaoId:tid,contratoId:cid,parcelaId:pid,capital:'0.00',juros:decimal145(juros),multa:decimal145(multa),mora:decimal145(mora),tipo:'Renovação de juros',quitacao:null,fonte:'renovacao_operacoes',operacaoId147:op.id,familia147:'prospectivo31'};
}

/** Uma única renovação é a primeira operação; recebimentos22 continuam na
 * sucessora. O terminal reconcilia a base e o ledger INTEIROS, antes dos filtros. */
function conferirCadeias31(r:z.infer<typeof envelope>,contexto:ContextoHistorico148,ledger:Map<number,Caixa145['movimentos'][number]>,uid:number):void{
  const ops=new Map(r.operacoes.map(op=>[op.id,op]));
  for(const c of r.contratos.filter(c=>c.estado==='comprovada'&&c.familia==='prospectivo31')){
    const cadeia=c.operacaoIds.map(id=>ops.get(id)!);exigir31(cadeia.length>0&&cadeia[0].fonte==='renovacao_operacoes'&&cadeia.filter(op=>op.fonte==='renovacao_operacoes').length===1);
    const sid=numeroId((cadeia[0].resultado as any).sucessoraId);
    for(let n=1;n<cadeia.length;n++){
      const op=cadeia[n],a=op.auditoria as any,prev=cadeia[n-1];
      exigir31(op.fonte==='ciclo_operacoes'&&op.family==='prospectivo_receber'&&numeroId((op.resultado as any).parcelaId)===sid&&igual31((prev.auditoria as any).depois,a.antes)&&Date.parse(op.concluida_em!)>=Date.parse(prev.concluida_em!));
    }
    const fim=(cadeia.at(-1)!.auditoria as any).depois,ps=linhas31(fim.parcelas),ms=linhas31(fim.ledger),bc=contexto.contratos.find(x=>x.id===c.contratoId)!;
    exigir31(ps.length===c.parcelaIds.length&&new Set(ps.map(x=>x.id)).size===ps.length&&ps.every(x=>x.user_id===uid&&x.contrato_id===c.contratoId&&c.parcelaIds.includes(x.id))&&ms.length===c.transacaoIds.length&&new Set(ms.map(x=>x.id)).size===ms.length);
    for(const m of ms){const real=ledger.get(m.id);exigir31(real&&c.transacaoIds.includes(m.id));perna31(m,real!,uid);}
    exigir31(fim.contrato?.id===bc.id&&fim.contrato.user_id===uid);
    for(const k of ['cliente_id','modalidade','status','tipo_taxa','numero_parcelas','data_inicio','contrato_origem_id'])if(k in bc)exigir31(igual31(bc[k],fim.contrato[k]));
    for(const k of ['valor_principal','total_contrato'])moeda31(bc[k],fim.contrato[k]);
    for(const p of contexto.parcelas.filter(x=>x.contratoId===c.contratoId)){
      const raw=unica31(ps,p.id);exigir31(raw.data_vencimento===p.dataVencimento&&(p.statusFinanceiroOriginal??p.status)===raw.status);
      moeda31(raw.valor,p.valor);moeda31(raw.valor_original,p.valorOriginal??p.valor);
      if(p.saldoResidual!==undefined)moeda31(raw.saldo_residual,p.saldoResidual);
    }
  }
}
