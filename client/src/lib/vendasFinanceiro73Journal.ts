import { z } from 'zod';
import { canonical51, parse74, id74, hash74, uuid74, request74, requestHash74, validateQuote74, validateCheck74, conclusion74, type Request74, type Scope74, type Check74 } from '../../../shared/vendasFinanceiro73';
const entry74=z.object({chave:uuid74,request:request74,requestHash:hash74,token:z.string().min(1).max(4096),estado:z.enum(['preparada','enviada','incerta','ausente','conflito','concluida']),conclusao:conclusion74.optional()}).strict();
export type Entry74=z.infer<typeof entry74>;
const journal74=z.object({owner:id74,sessionScope:hash74,ativa:uuid74.nullable(),entradas:z.array(entry74).max(1024)}).strict();
export type Storage74=Pick<Storage,'getItem'|'setItem'>;
export function namespace74(s:Scope74){id74.parse(s.owner);hash74.parse(s.sessionScope);return `vendas74:intent:${s.owner}:${s.sessionScope}`;}
export function readJournal74(storage:Storage74,s:Scope74){const raw=storage.getItem(namespace74(s));if(raw===null)return {owner:s.owner,sessionScope:s.sessionScope,ativa:null,entradas:[]} as z.infer<typeof journal74>;const j=parse74(journal74,JSON.parse(raw));if(j.owner!==s.owner||j.sessionScope!==s.sessionScope||new Set(j.entradas.map(e=>e.chave)).size!==j.entradas.length||(j.ativa!==null&&!j.entradas.some(e=>e.chave===j.ativa)))throw Error('Journal divergente; preserve os dados.');for(const e of j.entradas)if(e.conclusao&&(e.estado!=='concluida'||e.conclusao.owner!==s.owner||e.conclusao.chave!==e.chave||e.conclusao.requestHash!==e.requestHash||canonical51(e.conclusao.request)!==canonical51(e.request)))throw Error('Prova local divergente; preserve os dados.');return j;}
function save(storage:Storage74,s:Scope74,j:z.infer<typeof journal74>){storage.setItem(namespace74(s),canonical51(parse74(journal74,j)));if(storage.getItem(namespace74(s))!==canonical51(j))throw Error('Journal não persistido. Nenhuma escrita financeira foi enviada.');}
function sameEntry(a:Entry74,b:Entry74){if(a.chave!==b.chave||a.requestHash!==b.requestHash||canonical51(a.request)!==canonical51(b.request))throw Error('Intenção alterada; preserve UUID e pedido.');}
function update(storage:Storage74,s:Scope74,e:Entry74,patch:Partial<Pick<Entry74,'estado'|'token'|'conclusao'>>){
 const j=readJournal74(storage,s),index=j.entradas.findIndex(v=>v.chave===e.chave);if(index<0)throw Error('Intenção não encontrada.');const previous=j.entradas[index];sameEntry(previous,e);
 // Re-read at the persistence boundary: stale callers cannot demote or replace proved completion.
 if(previous.estado==='concluida'&&((patch.estado&&patch.estado!=='concluida')||(previous.conclusao&&patch.conclusao&&canonical51(previous.conclusao)!==canonical51(patch.conclusao))))throw Error('Conclusão durável local preservada; conferência contraditória.');
 j.entradas[index]={...previous,...patch};save(storage,s,j);return j.entradas[index];
}
/** A transport that never settles must not impose a permanent UI latch. Timeout is NOT rollback. */
export function bounded74<T>(promise:PromiseLike<T>,ms=30000):Promise<T>{return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Resposta incerta por timeout. Preserve UUID e pedido.')),ms);Promise.resolve(promise).then(v=>{clearTimeout(timer);resolve(v);},e=>{clearTimeout(timer);reject(e);});});}
const flights=new Set<string>();
export function busy74(s:Scope74,e:Entry74){return flights.has(`${namespace74(s)}:${e.chave}`);}
async function single74<T>(s:Scope74,e:Entry74,f:()=>Promise<T>){const k=`${namespace74(s)}:${e.chave}`;if(flights.has(k))throw Error('Requisição desta intenção em andamento.');flights.add(k);try{return await f();}finally{flights.delete(k);}}
export async function prepare74(storage:Storage74,s:Scope74,request:unknown,quote:unknown,token:string,uuid:()=>string):Promise<Entry74>{
 const r=parse74(request74,request);const q=await validateQuote74(quote,s.owner,r);if(typeof token!=='string'||!token.length||token.length>4096)throw Error('Cotação sem token.');
 const j=readJournal74(storage,s);if(j.ativa!==null)throw Error('Separe explicitamente a intenção anterior antes de uma nova.');if(j.entradas.length>=1024)throw Error('Limite local do journal atingido. Preserve o histórico.');
 // All validation precedes UUID creation; no new UUID is ever made for uncertain replay.
 const e=parse74(entry74,{chave:uuid(),request:r,requestHash:q.requestHash,token,estado:'preparada'});if(j.entradas.some(x=>x.chave===e.chave))throw Error('UUID já presente.');
 j.entradas.push(e);j.ativa=e.chave;save(storage,s,j);return e;
}
export function selectEntry74(storage:Storage74,s:Scope74,chave:string){const j=readJournal74(storage,s);if(!j.entradas.some(e=>e.chave===chave))throw Error('Intenção ausente.');j.ativa=uuid74.parse(chave);save(storage,s,j);}
/** Cancels only the UI selection; never cancels/rolls back a financial transaction. */
export function separate74(storage:Storage74,s:Scope74){const j=readJournal74(storage,s);j.ativa=null;save(storage,s,j);}
export async function refreshToken74(storage:Storage74,s:Scope74,e:Entry74,quote:unknown,token:string){await validateQuote74(quote,s.owner,e.request);if(!token||token.length>4096)throw Error('Token inválido.');return update(storage,s,e,{token});}
export async function send74(storage:Storage74,s:Scope74,e:Entry74,execute:(input:{chave:string;request:Request74;token:string})=>Promise<unknown>){return single74(s,e,async()=>{
 const j=readJournal74(storage,s),current=j.entradas.find(x=>x.chave===e.chave);if(!current)throw Error('Intenção ausente.');sameEntry(current,e);
 if(current.estado==='concluida'||current.estado==='conflito')throw Error('Intenção encerrada ou conflitante; não reenviar.');
 if(current.requestHash!==await requestHash74(s.owner,current.request))throw Error('Journal corrompido.');
 update(storage,s,e,{estado:'enviada'});
 try{const c=await validateCheck74(await bounded74(execute({chave:e.chave,request:e.request,token:current.token})),s.owner,e);if(c.estado!=='concluida')throw Error('Sem conclusão durável.');update(storage,s,e,{estado:'concluida',conclusao:c});return c;}
 catch(err){if(readJournal74(storage,s).entradas.find(x=>x.chave===e.chave)?.estado!=='concluida')update(storage,s,e,{estado:'incerta'});throw err;}
 });}
export async function checkEntry74(storage:Storage74,s:Scope74,e:Entry74,read:(input:{chave:string;request:Request74})=>Promise<unknown>):Promise<Check74>{return single74(s,e,async()=>{
 const current=readJournal74(storage,s).entradas.find(x=>x.chave===e.chave);if(!current)throw Error('Intenção ausente.');sameEntry(current,e);if(e.requestHash!==await requestHash74(s.owner,e.request))throw Error('Journal corrompido.');
 try{const c=await validateCheck74(await bounded74(read({chave:e.chave,request:e.request})),s.owner,e);update(storage,s,e,c.estado==='concluida'?{estado:c.estado,conclusao:c}:{estado:c.estado});return c;}
 catch(err){if(readJournal74(storage,s).entradas.find(x=>x.chave===e.chave)?.estado!=='concluida')update(storage,s,e,{estado:'incerta'});throw err;}
 });}
/** A→B→A and unmount invalidate every async callback, even when scope text returns. */
export class Fence74 { private generation=0;private identity='';private live=true;set(identity:string){if(identity!==this.identity){this.identity=identity;this.generation++;}}capture(){const g=this.generation;return ()=>this.live&&g===this.generation;}dispose(){this.live=false;this.generation++;}mount(){this.live=true;this.generation++;} }
export function cache74(mount:number,epoch:number,scope:Scope74|null){return `vendas74:${mount}:${epoch}:${scope?namespace74(scope):'unconfirmed'}:`;}
