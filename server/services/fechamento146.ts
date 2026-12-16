import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { canonical146, consulta146, diaInput146, executarInput146, fechamento146, lista146, listarInput146, previa146, resultado146, validarContagens146, validarSnapshot146, type Fechamento146, type Intencao146 } from '../../shared/fechamento146';
export type Client146={rpc(name:string,args:Record<string,unknown>):PromiseLike<unknown>};
const envelope146=z.object({data:z.unknown(),error:z.unknown(),status:z.number().int().optional(),statusText:z.string().optional(),count:z.null().optional(),success:z.literal(true).optional()}).strict();
const falha146=():never=>{throw new TRPCError({code:'INTERNAL_SERVER_ERROR',message:'Fechamento sem confirmação. Preserve UUID e pedido exatos; confira a intenção original.'});};
export const hash146=(v:unknown)=>createHash('sha256').update(canonical146(v)).digest('hex');
export async function chamar146(client:Client146|null,name:string,args:Record<string,unknown>){
 if(!client)throw new TRPCError({code:'PRECONDITION_FAILED',message:'Fonte de fechamento indisponível.'});
 let raw;try{raw=await client.rpc(name,args);}catch{return falha146();}
 const parsed=envelope146.safeParse(raw);if(!parsed.success)return falha146();const r=parsed.data;
 if(r.error!==null){const error=z.object({code:z.string(),message:z.string().optional(),details:z.string().nullable().optional(),hint:z.string().nullable().optional()}).strict().safeParse(r.error);if(!error.success)return falha146();const c=error.data.code;
 throw new TRPCError({code:['40001','23505','55P03','40P01'].includes(c)?'CONFLICT':c==='42501'?'FORBIDDEN':['22023','22007','22008','22P02','23514'].includes(c)?'BAD_REQUEST':['55000','42883','42P01','PGRST202','54000'].includes(c)?'PRECONDITION_FAILED':'INTERNAL_SERVER_ERROR',message:'Pedido não confirmado. Confira a intenção original e atualize a prévia antes de novo fechamento.'});}
 if(r.status!==undefined&&(r.status<200||r.status>=300))return falha146();return r.data;
}
function escopo146(uid:number,i:{ownerId:number}){if(!Number.isSafeInteger(uid)||uid<=0||i.ownerId!==uid)throw new TRPCError({code:'CONFLICT',message:'Empresa mudou. Preserve o pedido original.'});}
function canonicalSnapshot146(s:unknown,canonical:string,hash:string){try{if(createHash('sha256').update(canonical).digest('hex')!==hash||!isDeepStrictEqual(JSON.parse(canonical),s))return falha146();}catch{return falha146();}}
export function validarFechamento146(raw:unknown,uid:number,g:number,data:string):Fechamento146{
 const f=fechamento146.parse(raw);escopo146(uid,f);if(f.generation!==g||f.data!==data||f.autorId!==uid||f.versao<1)return falha146();
 canonicalSnapshot146(f.snapshot,f.snapshotCanonical,f.snapshotHash);validarSnapshot146(f.snapshot,uid,g,data);
 const cs=validarContagens146(f.snapshot,f.contagens.map(({contaId,valor,motivo})=>({contaId,valor,motivo})));
 if(canonical146(cs)!==canonical146(f.contagens))return falha146();return f;
}
export async function prever146(client:Client146|null,uid:number,raw:unknown){const i=diaInput146.parse(raw);escopo146(uid,i);
 const p=previa146.parse(await chamar146(client,'rpc_prever_fechamento146',{p_user_id:uid,p_generation:i.generation,p_data:i.data,p_session_scope:i.sessionScope}));
 if(p.ownerId!==uid||p.generation!==i.generation||p.sessionScope!==i.sessionScope||p.data!==i.data)return falha146();
 canonicalSnapshot146(p.snapshot,p.snapshotCanonical,p.snapshotHash);validarSnapshot146(p.snapshot,uid,i.generation,i.data);
 if(hash146({snapshot:p.snapshot,versao:p.versao,sessionScope:i.sessionScope})!==p.estadoHash)return falha146();return p;
}
export async function consultar146(client:Client146|null,uid:number,raw:unknown){const i=diaInput146.parse(raw);escopo146(uid,i);
 const r=consulta146.parse(await chamar146(client,'rpc_consultar_fechamento146',{p_user_id:uid,p_generation:i.generation,p_data:i.data,p_session_scope:i.sessionScope}));
 if(r.ownerId!==uid||r.generation!==i.generation||r.sessionScope!==i.sessionScope||r.data!==i.data||r.eventos.length!==r.versao)return falha146();
 const fs=new Map(r.fechamentos.map(f=>[f.id,validarFechamento146(f,uid,i.generation,i.data)]));if(fs.size!==r.fechamentos.length)return falha146();
 for(const [n,e] of r.eventos.entries()){if(e.ownerId!==uid||e.generation!==i.generation||e.data!==i.data||e.autorId!==uid||e.versao!==n+1||!fs.has(e.fechamentoId)||(n%2===0?e.tipo!=='fechar':e.tipo!=='reabrir'))return falha146();const f=fs.get(e.fechamentoId)!;if(e.tipo==='fechar'&&(f.versao!==e.versao||f.requestId!==e.requestId||f.sessionScope!==e.sessionScope))return falha146();if(e.tipo==='reabrir'&&(e.motivo.length<10||e.fechamentoId!==r.eventos[n-1]?.fechamentoId))return falha146();}
 const last=r.eventos.at(-1);if(!last?r.situacao!=='aberto':last.tipo==='reabrir'?r.situacao!=='reaberto':!['fechado','fechado_com_evento_posterior'].includes(r.situacao))return falha146();return r;
}
export async function listar146(client:Client146|null,uid:number,raw:unknown){const i=listarInput146.parse(raw);escopo146(uid,i);
 const r=lista146.parse(await chamar146(client,'rpc_listar_fechamento146',{p_user_id:uid,p_generation:i.generation,p_inicio:i.inicio,p_fim:i.fim,p_offset:i.offset,p_limite:i.limite,p_session_scope:i.sessionScope}));
 if(r.ownerId!==uid||r.generation!==i.generation||r.sessionScope!==i.sessionScope||r.inicio!==i.inicio||r.fim!==i.fim||r.offset!==i.offset||r.limite!==i.limite||r.itens.length!==Math.min(i.limite,Math.max(0,r.total-i.offset))||r.nextOffset!==(i.offset+r.itens.length<r.total?i.offset+r.itens.length:null))return falha146();
 for(const [n,x] of r.itens.entries())if(x.data<i.inicio||x.data>i.fim||(n>0&&x.data>=r.itens[n-1]!.data))return falha146();return r;
}
export function validarResultado146(raw:unknown,uid:number,i:Intencao146,conferir=false){const r=resultado146.parse(raw);
 if(r.ownerId!==uid||r.generation!==i.generation||r.requestId!==i.requestId||canonical146(r.request)!==canonical146(i.request)||r.payloadHash!==hash146(i.request))return falha146();
 if(r.status==='nao_executada'){if(!conferir)return falha146();return r;}
 const e=r.evento,f=validarFechamento146(r.fechamento,uid,i.generation,i.request.data);
 if(e.ownerId!==uid||e.generation!==i.generation||e.autorId!==uid||e.data!==i.request.data||e.requestId!==i.requestId||e.sessionScope!==i.sessionScope||e.tipo!==i.request.acao||e.versao!==i.request.versaoEsperada+1||e.fechamentoId!==f.id)return falha146();
 if(i.request.acao==='fechar'){if(f.versao!==e.versao||f.requestId!==i.requestId||f.sessionScope!==i.sessionScope||f.observacao!==i.request.observacao||f.motivoRetrospectivo!==i.request.motivoRetrospectivo||canonical146(f.contagens.map(({contaId,valor,motivo})=>({contaId,valor,motivo})).sort((a,b)=>a.contaId-b.contaId))!==canonical146([...i.request.contagens].sort((a,b)=>a.contaId-b.contaId))||hash146({snapshot:f.snapshot,versao:i.request.versaoEsperada,sessionScope:i.sessionScope})!==i.request.estadoHash)return falha146();}
 else if(f.id!==i.request.fechamentoId||e.motivo!==i.request.motivo||f.versao>=e.versao)return falha146();return r;
}
export async function executar146(client:Client146|null,uid:number,raw:unknown,conferir=false){const i=executarInput146.parse(raw);escopo146(uid,i);return validarResultado146(await chamar146(client,conferir?'rpc_conferir_fechamento146':'rpc_executar_fechamento146',{p_user_id:uid,p_generation:i.generation,p_request_id:i.requestId,p_request:i.request}),uid,i,conferir);}
