import { describe,it,expect,vi,afterEach } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { cotarVendas74,executarVendas74,conferirVendas74,listarVendas74,detalheVendas74,capacidadeVendas74,unwrap74,verifyToken74,sign74 } from './vendasFinanceiro73Rpc';
import { sessionScope51 } from './obrigacoes51Rpc';
import { scenario74,OWNER74,KEY74,REQUESTS74,absent74 } from './vendasFinanceiro73.fixture74';
import { header74,digest74 } from '../../shared/vendasFinanceiro73';
const SECRET='fixture74-inerte-nao-credencial-com-32-caracteres';
const now=Date.parse('2026-11-28T15:00:00Z'),options={secret:SECRET,now};
const scope={owner:OWNER74,sessionScope:sessionScope51(OWNER74,'app_session_id=fixture74-session')};
afterEach(()=>vi.unstubAllGlobals());
function sdk74(outputs:Record<string,unknown>,failure?:{code:string;status:number},patch?:(r:any)=>void){
 const requests:{name:string;method:string;args:any}[]=[],envelopes:any[]=[];
 const external=vi.fn(()=>{throw Error('EXTERNAL NETWORK FORBIDDEN');});vi.stubGlobal('fetch',external);
 const fetch=vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{const url=new URL(String(input));expect(url.origin).toBe('https://fixture74.invalid');const name=url.pathname.split('/').at(-1)!;const method=init?.method??'GET';let args:any={};if(method==='POST')args=JSON.parse(String(init?.body));else for(const [k,v] of url.searchParams)args[k]=['p_user_id','p_limite','p_offset','p_venda_id'].includes(k)?Number(v):k==='p_request'?JSON.parse(v):v;requests.push({name,method,args});const body=failure?{code:failure.code,message:'fixture SQL error NOT REAL',hint:null,details:null}:outputs[name];return new Response(JSON.stringify(body),{status:failure?.status??200,headers:{'content-type':'application/json'}});});
 const real=createClient('https://fixture74.invalid','fixture74-not-a-credential',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch}});
 const client={rpc:async(name:string,args:Record<string,unknown>,opts?:{get?:boolean})=>{const r=await real.rpc(name,args,opts);envelopes.push(structuredClone(r));patch?.(r);return r;}};
 return {client,requests,envelopes,external,fetch};
}
describe('wrappers CONTRACT74 com SDK real e fixtures inertes, sem SQL',()=>{
 it.each(REQUESTS74.map((r,index)=>({index,command:r.comando})))('cota e executa $command uma única RPC transacional, owner derivado de contexto',async({index})=>{
  const f=await scenario74(index);const sdk=sdk74({rpc_vendas73_cotar:f.quote,rpc_vendas73_executar:f.conclusion});
  const q=await cotarVendas74(sdk.client,scope,f.request,options);
  expect(q.cotacao).toEqual(f.quote);const token=await verifyToken74(q.token,scope,f.request,options);expect(token.sessionScope).toBe(scope.sessionScope);expect(token.exp-token.iat).toBe(300000);
  const c=await executarVendas74(sdk.client,scope,{chave:KEY74,request:f.request,token:q.token},options);expect(c.estado).toBe('concluida');
  expect(sdk.requests).toEqual([{name:'rpc_vendas73_cotar',method:'GET',args:{p_user_id:OWNER74,p_request:f.request}},{name:'rpc_vendas73_executar',method:'POST',args:{p_user_id:OWNER74,p_chave:KEY74,p_request:f.request,p_hash_cotacao:f.quote.hash_cotacao}}]);expect(sdk.envelopes.every(r=>r.success===true&&r.error===null&&r.status===200)).toBe(true);expect(sdk.external).not.toHaveBeenCalled();
 });
 it.each(['42501','22023','23514','23505','40001','0A000','55000'])('success:false nativo %s permanece falha, nunca data/vazio',async code=>{
  const sdk=sdk74({}, {code,status:code==='42501'?403:400});await expect(capacidadeVendas74(sdk.client)).rejects.toThrow('Vendas indisponível');expect(sdk.envelopes[0]).toMatchObject({success:false,data:null,error:{code}});expect(sdk.requests).toHaveLength(1);expect(sdk.external).not.toHaveBeenCalled();
 });
 it('envelope contraditório/desconhecido e DTO vazio nunca confirmam',()=>{
  const valid={success:true,error:null,data:{x:1},status:200,statusText:'OK',count:null};expect(unwrap74(valid)).toEqual({x:1});
  for(const r of [{...valid,success:false},{...valid,error:{code:'40001'}},{...valid,status:409},{...valid,data:null},{...valid,extra:1},{...valid,success:'true'},{data:[],error:null,status:0},null])expect(()=>unwrap74(r)).toThrow();
 });
 it('capacidade, listar, detalhe e conferir são GET sem POST; ausência não executa nem cria intenção',async()=>{
  const f=await scenario74(1),absent=await absent74(f.request);const body={...header74(OWNER74),limite:20,offset:0,itens:[],proximo_offset:null};const page={...body,snapshotHash:await digest74(body)};
  const sdk=sdk74({rpc_vendas73_capacidade:{familia:'vendas73_v1',versao:1,disponivel:true,comandos:['abrir_estoque','emitir','receber','renunciar','estornar','devolver']},rpc_vendas73_conferir:absent,rpc_vendas73_listar:page,rpc_vendas73_detalhe:f.conclusion.resultado.snapshot});
  await capacidadeVendas74(sdk.client);await listarVendas74(sdk.client,scope,{limite:20,offset:0});await detalheVendas74(sdk.client,scope,{venda_id:1});expect((await conferirVendas74(sdk.client,scope,{chave:KEY74,request:f.request})).estado).toBe('ausente');expect(sdk.requests.every(r=>r.method==='GET')).toBe(true);expect(sdk.requests.map(r=>r.name)).not.toContain('rpc_vendas73_executar');
 });
 it('expiração não impede conferir; outra sessão/owner não usa token; TTL não arredondado',async()=>{
  const f=await scenario74(0),sdk=sdk74({rpc_vendas73_cotar:f.quote,rpc_vendas73_conferir:f.conclusion});const q=await cotarVendas74(sdk.client,scope,f.request,options);
  for(const [s,o] of [[scope,{...options,now:now+300000}],[scope,{...options,now:now-1}],[{...scope,owner:2},options],[{...scope,sessionScope:'b'.repeat(64)},options]] as const)await expect(verifyToken74(q.token,s,f.request,o)).rejects.toThrow();
  await expect(verifyToken74(q.token,scope,{...f.request,quantidade:2},options)).rejects.toThrow();await expect(verifyToken74(q.token+'x',scope,f.request,options)).rejects.toThrow();
  const payload=await verifyToken74(q.token,scope,f.request,options);await expect(verifyToken74(sign74({...payload,exp:payload.exp+1},SECRET),scope,f.request,options)).rejects.toThrow();
  expect((await conferirVendas74(sdk.client,scope,{chave:KEY74,request:f.request})).estado).toBe('concluida');
 });
 it('owner extra e token inválido recusados antes da RPC; sem retry em timeout',async()=>{
  const f=await scenario74(0),rpc=vi.fn();await expect(executarVendas74({rpc},scope,{chave:KEY74,request:f.request,token:'bad',owner:2},options)).rejects.toThrow();expect(rpc).not.toHaveBeenCalled();
  const sdk=sdk74({rpc_vendas73_cotar:f.quote});const q=await cotarVendas74(sdk.client,scope,f.request,options);rpc.mockRejectedValue(Error('timeout'));await expect(executarVendas74({rpc},scope,{chave:KEY74,request:f.request,token:q.token},options)).rejects.toThrow();expect(rpc).toHaveBeenCalledTimes(1);
 });
 it('resposta antiga/foreign/missing estado nunca encerra intenção nova',async()=>{
  const f=await scenario74(0);for(const patch of [(c:any)=>c.chave='12345678-1234-4234-8234-123456789abb',(c:any)=>c.owner=2,(c:any)=>delete c.estado]){const c=structuredClone(f.conclusion);patch(c);const sdk=sdk74({rpc_vendas73_conferir:c});await expect(conferirVendas74(sdk.client,scope,{chave:KEY74,request:f.request})).rejects.toThrow();}
 });
});
