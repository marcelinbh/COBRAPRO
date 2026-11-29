import { TRPCError } from '@trpc/server';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { ENV } from '../_core/env';
import { dataHojeBrasilia } from './businessDate';
import { canonical51, capability74, parse74, request74, executeInput74, checkInput74, pageInput74, detailInput74, validateQuote74, validateCheck74, validatePage74, validateSnapshot74, requestHash74, hash74, id74, type Scope74 } from '../../shared/vendasFinanceiro73';
export const facades74={capacidade:'rpc_vendas73_capacidade',cotar:'rpc_vendas73_cotar',executar:'rpc_vendas73_executar',conferir:'rpc_vendas73_conferir',listar:'rpc_vendas73_listar',detalhe:'rpc_vendas73_detalhe'} as const;
export type Client74={rpc(name:string,args:Record<string,unknown>,options?:{get?:boolean}):PromiseLike<unknown>};
type Options74={secret?:string;now?:number};
const neutral='Vendas indisponível ou resultado não confirmado. Preserve UUID e pedido; conferir é somente leitura. Sem fallback financeiro.';
function fail(code:'PRECONDITION_FAILED'|'INTERNAL_SERVER_ERROR'|'CONFLICT'|'BAD_REQUEST'|'UNAUTHORIZED'='INTERNAL_SERVER_ERROR'):never {throw new TRPCError({code,message:neutral});}
const knownErrors:Record<string,'PRECONDITION_FAILED'|'CONFLICT'|'BAD_REQUEST'>={
 '42501':'PRECONDITION_FAILED','22023':'BAD_REQUEST','22P02':'BAD_REQUEST','22007':'BAD_REQUEST','22008':'BAD_REQUEST',
 '23514':'CONFLICT','23505':'CONFLICT','40001':'CONFLICT','55P03':'CONFLICT','40P01':'CONFLICT',
 '0A000':'PRECONDITION_FAILED','55000':'PRECONDITION_FAILED','42883':'PRECONDITION_FAILED','PGRST202':'PRECONDITION_FAILED',
};
/** Transport fields are not domain state. Native success:false errors are preserved as failures. */
export function unwrap74(value:unknown):unknown {
 if(!value||typeof value!=='object'||Array.isArray(value))return fail();
 const r=value as Record<string,unknown>;
 const allowed=new Set(['data','error','success','status','statusText','count']);
 if(Reflect.ownKeys(r).some(k=>typeof k!=='string'||!allowed.has(k)))return fail();
 for(const k of Reflect.ownKeys(r)){const d=Object.getOwnPropertyDescriptor(r,k);if(!d||!Object.hasOwn(d,'value'))return fail();}
 if(!Object.hasOwn(r,'error')||!Object.hasOwn(r,'data'))return fail();
 if(r.success!==undefined&&typeof r.success!=='boolean')return fail();
 if(r.status!==undefined&&(!Number.isInteger(r.status)||Number(r.status)<100||Number(r.status)>599))return fail();
 if(r.statusText!==undefined&&typeof r.statusText!=='string')return fail();
 if(r.count!==undefined&&r.count!==null&&(!Number.isSafeInteger(r.count)||Number(r.count)<0))return fail();
 if(r.error!==null){
  if(r.data!==null||r.success===true||!r.error||typeof r.error!=='object'||Array.isArray(r.error)||(r.status!==undefined&&Number(r.status)>=200&&Number(r.status)<=299))return fail();
  const err=r.error as Record<string,unknown>;const code=typeof err.code==='string'?err.code:'';
  throw new TRPCError({code:knownErrors[code]??'INTERNAL_SERVER_ERROR',message:neutral});
 }
 if(r.success===false||r.data===null||r.data===undefined||(r.status!==undefined&&(Number(r.status)<200||Number(r.status)>299)))return fail();
 return r.data;
}
async function call74(client:Client74,kind:keyof typeof facades74,args:Record<string,unknown>){
 // PostgREST GET query parameters need explicit JSON spelling for jsonb. SDK object coercion is not JSON.
 const wire=kind!=='executar'&&Object.hasOwn(args,'p_request')?{...args,p_request:canonical51(args.p_request)}:args;
 let raw:unknown;try{raw=await client.rpc(facades74[kind],wire,kind==='executar'?undefined:{get:true});}catch{return fail();}return unwrap74(raw);
}
function scope74(scope:Scope74){id74.parse(scope.owner);hash74.parse(scope.sessionScope);return scope;}
function signing74(options:Options74){const secret=options.secret??ENV.cookieSecret;const now=options.now??Date.now();if(secret.length<32||!Number.isSafeInteger(now)||now<0)return fail('PRECONDITION_FAILED');return {secret,now};}
const tokenSchema74=z.object({contrato:z.literal('CONTRACT74'),familia:z.literal('vendas73_v1'),versao:z.literal(1),owner:id74,sessionScope:hash74,requestHash:hash74,hash_cotacao:hash74,iat:z.number().int().nonnegative().safe(),exp:z.number().int().nonnegative().safe()}).strict();
function mac74(body:string,secret:string){return createHmac('sha256',secret).update(`vendas74:${body}`).digest();}
export function sign74(payload:z.infer<typeof tokenSchema74>,secret:string){const p=parse74(tokenSchema74,payload);if(secret.length<32)fail('PRECONDITION_FAILED');const body=Buffer.from(canonical51(p)).toString('base64url');return `${body}.${mac74(body,secret).toString('base64url')}`;}
export async function verifyToken74(token:string,scope:Scope74,request:unknown,options:Options74={}){
 scope74(scope);const r=parse74(request74,request),{secret,now}=signing74(options);
 if(token.length>4096||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]{43}$/.test(token))return fail('PRECONDITION_FAILED');
 const [body,sig]=token.split('.');const actual=Buffer.from(sig,'base64url'),expected=mac74(body,secret);
 if(actual.length!==expected.length||sig!==actual.toString('base64url')||!timingSafeEqual(actual,expected))return fail('PRECONDITION_FAILED');
 let payload:z.infer<typeof tokenSchema74>;try{const bytes=Buffer.from(body,'base64url');if(bytes.toString('base64url')!==body)return fail('PRECONDITION_FAILED');payload=parse74(tokenSchema74,JSON.parse(bytes.toString('utf8')));if(Buffer.from(canonical51(payload)).toString('base64url')!==body)return fail('PRECONDITION_FAILED');}catch{return fail('PRECONDITION_FAILED');}
 if(payload.owner!==scope.owner||payload.sessionScope!==scope.sessionScope||payload.requestHash!==await requestHash74(scope.owner,r)||payload.exp!==payload.iat+300000||payload.iat>now||now>=payload.exp)return fail('PRECONDITION_FAILED');
 return payload;
}
async function proof74<T>(f:()=>Promise<T>):Promise<T>{try{return await f();}catch(e){if(e instanceof TRPCError)throw e;return fail();}}
export async function capacidadeVendas74(client:Client74){return proof74(async()=>parse74(capability74,await call74(client,'capacidade',{})));}
export async function cotarVendas74(client:Client74,scope:Scope74,input:unknown,options:Options74={}){
 scope74(scope);const request=parse74(request74,input);const {secret}=signing74(options);
 const q=await proof74(async()=>validateQuote74(await call74(client,'cotar',{p_user_id:scope.owner,p_request:request}),scope.owner,request));
 const {now}=signing74(options);if(q.snapshot.data_referencia!==dataHojeBrasilia(new Date(now)))return fail('CONFLICT');
 const token=sign74({contrato:'CONTRACT74',familia:'vendas73_v1',versao:1,owner:scope.owner,sessionScope:scope.sessionScope,requestHash:q.requestHash,hash_cotacao:q.hash_cotacao,iat:now,exp:now+300000},secret);
 return {cotacao:q,token};
}
export async function executarVendas74(client:Client74,scope:Scope74,input:unknown,options:Options74={}){
 scope74(scope);const v=parse74(executeInput74,input);
 // Validate immediately before the only transactional RPC. Never retry on any failure.
 const payload=await verifyToken74(v.token,scope,v.request,options);
 const c=await proof74(async()=>validateCheck74(await call74(client,'executar',{p_user_id:scope.owner,p_chave:v.chave,p_request:v.request,p_hash_cotacao:payload.hash_cotacao}),scope.owner,{chave:v.chave,request:v.request}));
 // A replay may return the original historical quote hash, not the newly signed quote.
 if(c.estado!=='concluida')return fail();return c;
}
export async function conferirVendas74(client:Client74,scope:Scope74,input:unknown){scope74(scope);const v=parse74(checkInput74,input);return proof74(async()=>validateCheck74(await call74(client,'conferir',{p_user_id:scope.owner,p_chave:v.chave,p_request:v.request}),scope.owner,v));}
export async function listarVendas74(client:Client74,scope:Scope74,input:unknown){scope74(scope);const v=parse74(pageInput74,input);return proof74(async()=>validatePage74(await call74(client,'listar',{p_user_id:scope.owner,p_limite:v.limite,p_offset:v.offset}),scope.owner,v));}
export async function detalheVendas74(client:Client74,scope:Scope74,input:unknown){scope74(scope);const v=parse74(detailInput74,input);return proof74(async()=>validateSnapshot74(await call74(client,'detalhe',{p_user_id:scope.owner,p_venda_id:v.venda_id}),scope.owner,v.venda_id));}
