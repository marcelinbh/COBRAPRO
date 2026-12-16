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
  fonte:z.enum(['ciclo_operacoes','multimodal_operacoes']),family:z.string().nullable(),hash_payload:z.string().regex(/^[0-9a-f]{64}$/),payload_canonico147:z.string().min(2).max(8000000),
}).passthrough();
const envelope=z.object({versao:z.literal('historico147_v1'),ownerId:id,generation:z.number().int().nonnegative(),contratos:z.array(cobertura).max(20000),operacoes:z.array(opSchema).max(100000)}).strict();
export type ContextoHistorico147={generation:number;contratos:Base145['contratos'];parcelas:Base145['parcelas']};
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
export async function lerHistorico147(fonte:Fonte145,uid:number,movimentos:Caixa145['movimentos'],contexto:ContextoHistorico147):Promise<NonNullable<Historico147>>{
  const contratoIds=contexto.contratos.map(c=>c.id).sort((a,b)=>a-b);
  if(!Number.isSafeInteger(uid)||uid<=0||!Number.isSafeInteger(contexto.generation)||contexto.generation<0||contratoIds.length>20000||new Set(contratoIds).size!==contratoIds.length||contexto.contratos.some(c=>c.user_id!==uid||!id.safeParse(c.id).success))falha145('Escopo histórico inválido.');
  // Seleção vazia confirmada não precisa acessar um journal nem fabricar evento.
  if(!contratoIds.length)return {ownerId:uid,generation:contexto.generation,cobertura:[],provas:[],pendencias:[]};
  const r:z.infer<typeof envelope>={versao:'historico147_v1',ownerId:uid,generation:contexto.generation,contratos:[],operacoes:[]};
  // GET permanece somente leitura; cinquenta IDs respeitam o limite da RPC. O serviço
  // reconfirma a coleção inteira, não apenas a última página ou sua contagem.
  for(let offset=0;offset<contratoIds.length;offset+=50){
    const pagina=contratoIds.slice(offset,offset+50);
    const raw=await fonte.rpc('rpc_relatorios_historico147',{p_user_id:uid,p_generation:contexto.generation,p_contrato_ids:pagina},{get:true});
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
    if(c.estado==='comprovada'&&(c.familia!=='prospectivo22'&&c.familia!=='multimodal35'||!c.leituraIntegral||!c.origemComprovada||!c.cadeiaAteAtualComprovada||c.motivos.length||c.parcelaIds.length!==ps.length||ps.some(p=>!c.parcelaIds.includes(p))||ms.length!==c.transacaoIds.length||ms.some(m=>m.user_id!==uid||m.contrato_id!==c.contratoId||!c.transacaoIds.includes(m.id))))falha145('Cobertura histórica não reconcilia com a carteira e o livro integral.');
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
    if(op.fonte==='ciclo_operacoes'&&c.familia!=='prospectivo22'||op.fonte==='multimodal_operacoes'&&(c.familia!=='multimodal35'||op.family!=='multimodal_receber'))falha145('Família histórica sem adaptador de recebimento.');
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
  provas.sort((a,b)=>a.contratoId-b.contratoId||cs.get(a.contratoId)!.operacaoIds.indexOf(a.operacaoId147!)-cs.get(b.contratoId)!.operacaoIds.indexOf(b.operacaoId147!));
  return {ownerId:uid,generation:contexto.generation,cobertura:r.contratos,provas,pendencias:[]};
}
