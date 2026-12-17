import { createHash } from 'node:crypto';
import { canonical51 } from '../../shared/obrigacoes51';
import { centavos145 } from '../../shared/relatorios145';
import { dataRelatorio, hojeRelatorio } from '../../shared/reporting';
import { receipts149Schema, LIMITES149, instante149, type Receipts149, type Operacao149, type CoberturaEventos149, type Historico149 } from '../../shared/relatorios149';
import { falha145, type Fonte145, type Caixa145, type ProvaEvento145 } from './relatorios145Fontes';
import { lerHistorico148, type ContextoHistorico148 } from './relatorios148Fonte';
import type { CoberturaContrato147 } from './relatorios147Avaliacao';

export type ContextoHistorico149=ContextoHistorico148;
const exigir=(ok:unknown):void=>{if(!ok)falha145('Recebimento legado sem prova integral reconciliada.');};
const igual=(a:unknown,b:unknown)=>canonical51(a)===canonical51(b);
const sem=(o:Record<string,unknown>,ks:string[])=>Object.fromEntries(Object.entries(o).filter(([k])=>!ks.includes(k)));
const int=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0&&v<=2147483647;
const unique=<T>(xs:T[])=>new Set(xs).size===xs.length;
const mesmos=<T>(a:T[],b:T[])=>a.length===b.length&&unique(a)&&unique(b)&&a.every(x=>b.includes(x));
const uuidKey=(s:string)=>s.toLowerCase();
const core=(s:Operacao149['auditoria']['antes'])=>({contrato:s.contrato,parcelas:s.parcelas,ledger:s.ledger,historico:s.historico});
const chaveCore=(s:Operacao149['auditoria']['antes'])=>canonical51(core(s));
const unica=(xs:Record<string,unknown>[],id:number)=>{const ys=xs.filter(x=>x.id===id);exigir(ys.length===1);return ys[0];};
function moeda(...xs:unknown[]):bigint{const n=centavos145(xs[0]);exigir(n>=0n&&n<=999999999999n&&xs.every(x=>centavos145(x)===n));return n;}
function civil(raw:unknown):void{exigir(typeof raw==='string');dataRelatorio(raw as string);}
/** Normalização textual exata: o sinal não passa pela parte inteira (-0). */
function decimalNativo(raw:unknown):string{
  const s=String(raw);exigir(/^[+-]?\d+(?:\.\d+)?$/.test(s));
  const [inteiro,fracao='']=s.replace(/^[+-]/,'').split('.');
  const i=inteiro.replace(/^0+/,'')||'0',d=fracao.replace(/0+$/,'');
  const sinal=s.startsWith('-')&&(i!=='0'||d!=='')?'-':'';
  return `${sinal}${i}${d?'.'+d:''}`;
}
/** Helper interno149 da reconferência terminal; não é RPC nem endpoint. */
export function decimaisIguais149(a:unknown,b:unknown):boolean{return decimalNativo(a)===decimalNativo(b);}
function tempos(row:Record<string,unknown>):void{for(const k of ['createdAt','updatedAt','created_at','updated_at'])if(k in row&&row[k]!==null)exigir(instante149(row[k]));}
function somenteEscritos(row:Record<string,unknown>,campos:string[]):void{exigir(campos.every(k=>k in row)&&Object.entries(row).every(([k,v])=>campos.includes(k)||v===null));}
/** Date.parse só preserva ms; o timestamptz nativo preserva até seis casas. */
function micros(raw:unknown):bigint{exigir(instante149(raw));const s=raw as string,f=/\.(\d{1,6})(?:Z|[+-]\d{2}:\d{2})$/.exec(s)?.[1]??'';return BigInt(Date.parse(s))*1000n+BigInt(f.padEnd(6,'0').slice(3));}
/** SHA do texto ORIGINAL PostgreSQL, seguido de igualdade semântica. Não usa
 * canonical51 como hash durável nem aceita dois campos adulterados iguais. */
export function payloadIntegro149(op:Pick<Operacao149,'payload_canonico149'|'hash_payload'|'payload'>):boolean{
  try{return createHash('sha256').update(op.payload_canonico149,'utf8').digest('hex')===op.hash_payload&&igual(JSON.parse(op.payload_canonico149),op.payload);}catch{return false;}
}
function perna(t:Record<string,unknown>,m:Caixa145['movimentos'][number],uid:number):void{
  exigir(t.id===m.id&&t.user_id===uid&&m.user_id===uid);
  for(const k of ['contrato_id','parcela_id','conta_caixa_id','tipo','categoria','data_transacao'] as const)exigir(t[k]===m[k]);
  moeda(t.valor,m.valor);civil(t.data_transacao);tempos(t);
  if('descricao' in m)exigir(t.descricao===m.descricao);
  if('registradoEm' in m)exigir(micros(m.registradoEm)===micros(t.createdAt));
}
function snapshot(s:Operacao149['auditoria']['antes'],uid:number,cid:number):void{
  const c=s.contrato;exigir(c.id===cid&&c.user_id===uid&&int(c.cliente_id)&&c.modalidade==='mensal'&&c.tipo_taxa==='mensal'&&c.contrato_origem_id===null&&['ativo','atrasado','quitado'].includes(c.status as string));tempos(c);civil(c.data_inicio);
  moeda(c.valor_principal);moeda(c.total_contrato);
  exigir(instante149(c.createdAt)&&instante149(c.updatedAt));
  for(const row of [c,...s.parcelas])for(const k of ['conta_caixa_id','koletor_id'])exigir(row[k]===null||int(row[k]));
  exigir(unique(s.parcelas.map(p=>p.id))&&unique(s.ledger.map(t=>t.id))&&unique(s.historico.map(h=>h.id))&&unique(s.contas.map(a=>a.id))&&unique(s.livroContas.map(t=>t.id)));
  for(const xs of [s.parcelas,s.ledger,s.historico,s.contas,s.livroContas])exigir(xs.every((x,n)=>n===0||typeof x.id==='number'&&typeof xs[n-1].id==='number'&&Number(xs[n-1].id)<x.id));
  const numeros:number[]=[];
  for(const p of s.parcelas){
    exigir(int(p.id)&&p.user_id===uid&&p.contrato_id===cid&&p.cliente_id===c.cliente_id&&int(p.numero)&&p.numero===p.numero_parcela);numeros.push(p.numero as number);
    exigir(moeda(p.valor)>0n);if(p.valor_original!==null)moeda(p.valor_original,p.valor);
    civil(p.data_vencimento);tempos(p);
    exigir(instante149(p.createdAt)&&instante149(p.updatedAt));
    for(const k of ['valor_juros','valor_multa','valor_desconto','multa_manual','multa_diaria_usada','saldo_residual'])exigir(moeda(p[k])===0n);
    if('contagem_renovacoes' in p)exigir(p.contagem_renovacoes===0);
    const ms=s.ledger.filter(t=>t.parcela_id===p.id);
    if(['pendente','atrasada','atrasado','vencendo_hoje'].includes(p.status as string))exigir(!ms.length&&(p.valor_pago===null||moeda(p.valor_pago)===0n)&&p.data_pagamento===null);
    else {exigir(['paga','pago'].includes(p.status as string)&&ms.length===1);civil(p.data_pagamento);moeda(p.valor_pago,p.valor,ms[0]?.valor);exigir(ms.every(t=>t.tipo==='entrada'&&t.categoria==='pagamento_parcela'&&t.data_transacao===p.data_pagamento));}
  }
  exigir(unique(numeros));
  const contas=new Map(s.contas.map(a=>[a.id,a]));
  for(const a of s.contas){exigir(int(a.id)&&a.user_id===uid&&a.ativo===true);const saldo=centavos145(a.saldo);exigir(saldo>=-999999999999n&&saldo<=999999999999n);tempos(a);exigir(instante149(a.createdAt)&&instante149(a.updatedAt));}
  const necessarias=[c.conta_caixa_id,...s.parcelas.map(p=>p.conta_caixa_id),...s.ledger.map(t=>t.conta_caixa_id)].filter(x=>x!==null);
  exigir(necessarias.every(x=>int(x)&&contas.has(x)));
  for(const t of [...s.ledger,...s.livroContas]){
    exigir(int(t.id)&&t.user_id===uid&&int(t.conta_caixa_id)&&contas.has(t.conta_caixa_id)&&['entrada','saida'].includes(t.tipo as string)&&moeda(t.valor)>0n);civil(t.data_transacao);tempos(t);
    exigir(instante149(t.createdAt));
    for(const k of ['contrato_id','parcela_id'])exigir(t[k]===null||int(t[k]));
  }
  for(const t of s.ledger){
    exigir(t.contrato_id===cid&&(t.parcela_id===null||s.parcelas.some(p=>p.id===t.parcela_id))&&igual(unica(s.livroContas,t.id as number),t));
    if(t.parcela_id===null)exigir(t.tipo==='saida'&&t.categoria==='emprestimo_liberado'&&t.conta_caixa_id===c.conta_caixa_id&&t.data_transacao===c.data_inicio&&moeda(t.valor,c.valor_principal)>0n);
    else exigir(t.tipo==='entrada'&&t.categoria==='pagamento_parcela');
  }
  for(const h of s.historico){exigir(typeof h.id==='number'&&Number.isSafeInteger(h.id)&&h.id>0&&h.user_id===String(uid)&&h.contrato_id===cid&&['criacao','pagamento'].includes(h.tipo as string)&&instante149(h.created_at));tempos(h);}
}
function evento(op:Operacao149,c:CoberturaEventos149,ledger:Map<number,Caixa145['movimentos'][number]>,uid:number):ProvaEvento145{
  const a=op.auditoria,p=op.payload,r=op.resultado,q=a.cotacao,cid=c.contratoId,pid=op.parcela_id,tid=a.transacao_id;
  exigir(op.user_id===uid&&op.contrato_id===cid&&a.user_id===uid&&a.operacao_id===op.id&&a.hash_payload===op.hash_payload&&payloadIntegro149(op)&&igual(a.resultado,r));
  exigir(r.operationId===op.id&&r.contratoId===cid&&r.parcelaId===pid&&r.contaCaixaId===op.conta_id&&r.transacaoCaixaId===String(tid));
  exigir(p.userId===uid&&p.contratoId===cid&&p.parcelaId===pid&&p.contaCaixaId===op.conta_id&&p.dataPagamento===r.dataPagamento&&q.contratoId===cid&&q.parcelaId===pid&&q.contaCaixaId===op.conta_id&&q.dataPagamento===r.dataPagamento&&q.validadeDataCivil===r.dataPagamento&&q.estadoHash===p.estadoHash);
  exigir(micros(a.created_at)<=micros(op.concluida_em));
  const b=a.antes,d=a.depois;snapshot(b,uid,cid);snapshot(d,uid,cid);
  const bp=unica(b.parcelas,pid),dp=unica(d.parcelas,pid),m=ledger.get(tid);
  exigir(m&&c.parcelaIds.includes(pid)&&c.transacaoIds.includes(tid)&&c.recebimentoTransacaoIds.includes(tid));
  const total=moeda(p.valorRecebido,p.totalExigido,r.valorRecebido,r.totalExigido,r.valorPagoAcumulado,q.totalExigido,bp.valor,dp.valor,dp.valor_pago,m!.valor);exigir(total>0n);
  exigir(['ativo','atrasado'].includes(b.contrato.status as string)&&['pendente','atrasada','atrasado','vencendo_hoje'].includes(bp.status as string)&&!b.ledger.some(t=>t.parcela_id===pid));
  exigir(dp.status==='paga'&&dp.data_pagamento===r.dataPagamento&&moeda(dp.saldo_residual)===0n);
  const mudou=['valor_pago','saldo_residual','status','data_pagamento','updatedAt'];
  exigir(igual(sem(bp,mudou),sem(dp,mudou))&&igual(b.parcelas.filter(x=>x.id!==pid),d.parcelas.filter(x=>x.id!==pid)));
  const todos=d.parcelas.every(x=>['paga','pago'].includes(x.status as string));
  exigir(r.contratoStatus===(todos?'quitado':b.contrato.status)&&d.contrato.status===r.contratoStatus&&igual(sem(b.contrato,['status','updatedAt']),sem(d.contrato,['status','updatedAt'])));
  if(!todos)exigir(igual(b.contrato,d.contrato));
  exigir(micros(dp.updatedAt)<=micros(a.created_at)&&micros(dp.updatedAt)>=micros(bp.updatedAt)&&micros(dp.updatedAt)>=micros(b.contrato.updatedAt));
  if(todos)exigir(micros(d.contrato.updatedAt)<=micros(a.created_at)&&micros(d.contrato.updatedAt)>=micros(dp.updatedAt));
  const t=unica(d.ledger,tid),h=unica(d.historico,a.historico_id);
  exigir(!b.ledger.some(x=>x.id===tid)&&d.ledger.length===b.ledger.length+1&&igual(d.ledger.filter(x=>x.id!==tid),b.ledger));
  exigir(t.user_id===uid&&t.contrato_id===cid&&t.parcela_id===pid&&t.conta_caixa_id===op.conta_id&&t.tipo==='entrada'&&t.categoria==='pagamento_parcela'&&t.data_transacao===r.dataPagamento&&t.descricao==='Recebimento legado '+op.id);moeda(t.valor,r.valorRecebido);perna(t,m!,uid);
  somenteEscritos(t,['id','user_id','conta_caixa_id','contrato_id','parcela_id','tipo','categoria','valor','descricao','data_transacao','createdAt']);
  exigir(!b.historico.some(x=>x.id===a.historico_id)&&d.historico.length===b.historico.length+1&&igual(d.historico.filter(x=>x.id!==a.historico_id),b.historico));
  exigir(h.user_id===String(uid)&&h.contrato_id===cid&&h.tipo==='pagamento'&&h.descricao==='Recebimento legado '+op.id&&moeda(h.valor_anterior)===0n);moeda(h.valor_novo,r.valorRecebido);
  somenteEscritos(h,['id','user_id','contrato_id','tipo','descricao','valor_anterior','valor_novo','created_at']);
  exigir(micros(t.createdAt)<=micros(dp.updatedAt)&&micros(h.created_at)===micros(t.createdAt));
  exigir(r.dataPagamento>=hojeRelatorio(new Date(t.createdAt as string))&&r.dataPagamento<=hojeRelatorio(new Date(dp.updatedAt as string)));
  exigir(igual(b.contas,d.contas)&&b.contas.some(x=>x.id===op.conta_id));
  exigir(mesmos(b.contas.map(x=>x.id),[...new Set([op.conta_id,b.contrato.conta_caixa_id,...b.parcelas.map(x=>x.conta_caixa_id),...b.ledger.map(x=>x.conta_caixa_id)].filter(x=>x!==null))]));
  exigir(d.livroContas.length===b.livroContas.length+1&&!b.livroContas.some(x=>x.id===tid)&&igual(d.livroContas.filter(x=>x.id!==tid),b.livroContas)&&igual(unica(d.livroContas,tid),t));
  return {transacaoId:tid,contratoId:cid,parcelaId:pid,capital:null,juros:null,multa:'0.00',mora:'0.00',tipo:'Baixa integral legada auditada',quitacao:{data:r.dataPagamento,vencimento:dataRelatorio(bp.data_vencimento as string)},fonte:'legados_operacoes',operacaoId147:op.id,familia147:'legado34'};
}
function terminal(c:CoberturaEventos149,ops:Operacao149[],ctx:ContextoHistorico149,movs:Caixa145['movimentos'],uid:number):void{
  exigir(ops.length>0&&igual(ops.map(x=>x.id),c.operacaoIds)&&igual(ops.map(x=>x.auditoria.transacao_id),c.recebimentoTransacaoIds));
  // A ordem é a cadeia central completa; extras de conta variam entre eventos.
  const inicios=ops.map(x=>chaveCore(x.auditoria.antes)),fins=ops.map(x=>chaveCore(x.auditoria.depois));
  exigir(unique(inicios)&&unique(fins)&&!fins.includes(inicios[0])&&!inicios.includes(fins.at(-1)!));
  for(let n=1;n<ops.length;n++){
    const alterada=unica(ops[n].auditoria.depois.parcelas,ops[n].parcela_id);
    exigir(fins[n-1]===inicios[n]&&micros(ops[n].concluida_em)>=micros(ops[n-1].concluida_em)&&micros(alterada.updatedAt)>=micros(ops[n-1].concluida_em));
  }
  const fim=ops.at(-1)!.auditoria.depois,ps=ctx.parcelas.filter(p=>p.contratoId===c.contratoId),bc=ctx.contratos.find(x=>x.id===c.contratoId),ms=movs.filter(m=>m.contrato_id===c.contratoId||c.parcelaIds.includes(m.parcela_id!));
  exigir(bc&&mesmos(fim.parcelas.map(x=>x.id as number),c.parcelaIds)&&mesmos(ps.map(x=>x.id),c.parcelaIds)&&mesmos(fim.ledger.map(x=>x.id as number),c.transacaoIds)&&mesmos(ms.map(x=>x.id),c.transacaoIds));
  for(const m of ms){exigir(m.user_id===uid&&m.contrato_id===c.contratoId);perna(unica(fim.ledger,m.id),m,uid);}
  // Bijeção de TODAS entradas observadas, inclusive as anteriores à âncora.
  const entradas=fim.ledger.filter(t=>t.tipo==='entrada');exigir(mesmos(entradas.map(x=>x.id as number),c.recebimentoTransacaoIds));
  const pagamentos=fim.historico.filter(h=>h.tipo==='pagamento');exigir(mesmos(pagamentos.map(x=>x.id as number),ops.map(x=>x.auditoria.historico_id)));
  for(const p of ps){const raw=unica(fim.parcelas,p.id);exigir(raw.cliente_id===p.clienteId&&raw.numero_parcela===p.numeroParcela&&raw.data_vencimento===p.dataVencimento&&raw.status===(p.statusFinanceiroOriginal??p.status));moeda(raw.valor,p.valor);if(p.valorOriginal!==undefined&&p.valorOriginal!==null)moeda(raw.valor_original,p.valorOriginal);if(p.saldoResidual!==undefined)moeda(raw.saldo_residual,p.saldoResidual);if(p.valorMulta!==undefined)moeda(raw.valor_multa,p.valorMulta);if(p.componenteAdicional!==undefined)exigir(moeda(p.componenteAdicional)===0n);exigir(!p.arquivada&&p.status!=='cancelada'&&p.status!=='transferida');}
  for(const p of ps){const raw=unica(fim.parcelas,p.id),aberto=['paga','pago'].includes(raw.status as string)?0n:moeda(raw.valor);if(p.aberto!==undefined)exigir(moeda(p.aberto)===aberto);if(p.obrigacaoAtual!==undefined)exigir(moeda(p.obrigacaoAtual)===aberto);}
  // A base145 é uma projeção pública: comparar todos os campos físicos presentes,
  // sem inventar os omitidos nem exigir que o caller tenha SELECT privado.
  for(const k of ['id','user_id','cliente_id','modalidade','status','valor_principal','tipo_taxa','numero_parcelas','total_contrato','data_inicio','contrato_origem_id'])exigir(k in bc!&&k in fim.contrato);
  for(const [k,v] of Object.entries(bc!))if(k in fim.contrato){if(['valor_principal','total_contrato'].includes(k))exigir(centavos145(v)===centavos145(fim.contrato[k]));else if(k==='taxa_juros')exigir(decimaisIguais149(v,fim.contrato[k]));else exigir(igual(v,fim.contrato[k]));}
  exigir(bc!.id===fim.contrato.id&&bc!.user_id===uid);
  // ancoraHashPg/terminalHashPg e estadoHash são selados e reconstruídos pela
  // RPC149 em PG. O envelope não transporta ::text dos snapshots/projeções; não
  // fingir que uma serialização JS recria esses bytes ou origina a concessão.
}
const recusada=(uid:number,generation:number,cid:number,motivos:string[]):CoberturaContrato147=>({ownerId:uid,generation,contratoId:cid,familia:null,leituraIntegral:false,origemComprovada:false,cadeiaAteAtualComprovada:false,parcelaIds:[],transacaoIds:[],operacaoIds:[],estado:'desconhecida',motivos});

/** Toda seleção passa pelo scanner149 ANTES de qualquer delegação148. Nenhum
 * erro tenta journals privados, fallback REST, cotação, adoção ou writer. */
export async function lerHistorico149(fonte:Fonte145,uid:number,movimentos:Caixa145['movimentos'],contexto:ContextoHistorico149):Promise<Historico149>{
  const generation=contexto.generation,cids=contexto.contratos.map(c=>c.id).sort((a,b)=>a-b);
  exigir(int(uid)&&Number.isSafeInteger(generation)&&generation>=0&&cids.length<=LIMITES149.contratos&&unique(cids)&&contexto.contratos.every(c=>int(c.id)&&c.user_id===uid));
  exigir(unique(contexto.parcelas.map(p=>p.id))&&contexto.parcelas.every(p=>int(p.id)&&cids.includes(p.contratoId)));
  exigir(unique(movimentos.map(m=>m.id))&&movimentos.every(m=>int(m.id)&&m.user_id===uid&&int(m.conta_caixa_id)&&(m.contrato_id===null||int(m.contrato_id))&&(m.parcela_id===null||int(m.parcela_id))));
  const out:Historico149={ownerId:uid,generation,cobertura:[],coberturaEventos149:[],provas:[],pendencias:[]};
  if(!cids.length){exigir(!contexto.parcelas.length);return out;}
  const rotas:Receipts149['contratos']=[],operacoes:Operacao149[]=[];
  for(let offset=0;offset<cids.length;offset+=LIMITES149.lote){
    const pagina=cids.slice(offset,offset+LIMITES149.lote);
    const raw=await fonte.rpc('rpc_relatorios_receipts149',{p_user_id:uid,p_generation:generation,p_contrato_ids:pagina},{get:true});
    if(!raw||raw.error!==null)falha145('Fonte de receipts legados não confirmada.');
    exigir(Buffer.byteLength(JSON.stringify(raw.data)??'','utf8')<=LIMITES149.bytes);
    const parsed=receipts149Schema.safeParse(raw.data);if(!parsed.success)falha145('Envelope de receipts legados inválido.');const p=parsed.data;
    exigir(p.ownerId===uid&&p.generation===generation&&mesmos(p.contratos.map(c=>c.contratoId),pagina));
    for(const op of p.operacoes34)exigir(p.contratos.some(c=>c.contratoId===op.contrato_id&&c.rota==='legado34'));
    rotas.push(...p.contratos);operacoes.push(...p.operacoes34);exigir(operacoes.length<=100000);
  }
  exigir(mesmos(rotas.map(c=>c.contratoId),cids)&&unique(operacoes.map(x=>uuidKey(x.id)))&&unique(operacoes.map(x=>uuidKey(x.chave_idempotencia)))&&unique(operacoes.map(x=>x.auditoria.transacao_id))&&unique(operacoes.map(x=>x.auditoria.historico_id)));
  const ledger=new Map(movimentos.map(m=>[m.id,m])),opMap=new Map(operacoes.map(op=>[op.id,op]));
  for(const r of rotas){
    const locais=operacoes.filter(op=>op.contrato_id===r.contratoId);
    if(r.rota!=='legado34'){exigir(!locais.length);if(r.rota==='recusada')out.cobertura!.push(recusada(uid,generation,r.contratoId,r.motivos));continue;}
    const c=r.coberturaEventos149;exigir(c.ownerId===uid&&c.generation===generation&&c.contratoId===r.contratoId&&mesmos(locais.map(x=>x.id),c.operacaoIds));
    const cadeia=c.operacaoIds.map(id=>opMap.get(id)!);exigir(cadeia.every(x=>x&&x.contrato_id===c.contratoId));
    // Acumular localmente: nenhum prefixo aceito sai caso o último receipt falhe.
    const provas=cadeia.map(op=>evento(op,c,ledger,uid));terminal(c,cadeia,contexto,movimentos,uid);
    out.provas.push(...provas);out.coberturaEventos149!.push(c);
    out.cobertura!.push({ownerId:uid,generation,contratoId:c.contratoId,familia:'legado34',estado:'parcial',leituraIntegral:true,origemComprovada:false,cadeiaAteAtualComprovada:false,parcelaIds:c.parcelaIds,transacaoIds:c.transacaoIds,operacaoIds:c.operacaoIds,motivos:['raiz_legada_nao_atestada']});
  }
  const delegados=new Set(rotas.filter(r=>r.rota==='delegar148').map(r=>r.contratoId));
  if(delegados.size){
    const contratos=contexto.contratos.filter(c=>delegados.has(c.id)),parcelas=contexto.parcelas.filter(p=>delegados.has(p.contratoId)),pids=new Set(parcelas.map(p=>p.id));
    // OR preserva referências cruzadas: o reader148 deve recusá-las, não escondê-las.
    const ms=movimentos.filter(m=>delegados.has(m.contrato_id!)||pids.has(m.parcela_id!));
    const h=await lerHistorico148(fonte,uid,ms,{generation,contratos,parcelas});
    exigir(h.ownerId===uid&&h.generation===generation&&mesmos((h.cobertura??[]).map(c=>c.contratoId),[...delegados])&&h.provas.every(p=>delegados.has(p.contratoId)));
    out.cobertura!.push(...h.cobertura!);out.provas.push(...h.provas);out.pendencias.push(...h.pendencias);
  }
  exigir(unique(out.provas.map(p=>p.transacaoId))&&unique(out.provas.filter(p=>p.operacaoId147).map(p=>uuidKey(p.operacaoId147!))));
  out.cobertura!.sort((a,b)=>a.contratoId-b.contratoId);out.coberturaEventos149!.sort((a,b)=>a.contratoId-b.contratoId);
  const ordem=new Map(out.cobertura!.map(c=>[c.contratoId,c.operacaoIds]));out.provas.sort((a,b)=>a.contratoId-b.contratoId||(ordem.get(a.contratoId)?.indexOf(a.operacaoId147!)??-1)-(ordem.get(b.contratoId)?.indexOf(b.operacaoId147!)??-1));
  return out;
}
