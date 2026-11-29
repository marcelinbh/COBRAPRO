import { describe,it,expect,vi } from 'vitest';
import { prepare74,readJournal74,send74,checkEntry74,separate74,selectEntry74,namespace74,cache74,Fence74,refreshToken74,busy74,bounded74 } from './vendasFinanceiro73Journal';
import { scenario74,KEY74,OWNER74,absent74,sealSnapshot74 } from '../../../server/services/vendasFinanceiro73.fixture74';
import { validateCheck74 } from '../../../shared/vendasFinanceiro73';
import { formRequest74,EMPTY74 } from './vendasFinanceiro73Form';
const scope={owner:OWNER74,sessionScope:'a'.repeat(64)},other={owner:2,sessionScope:'a'.repeat(64)},newSession={owner:OWNER74,sessionScope:'b'.repeat(64)};
function storage(){const map=new Map<string,string>();return {getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);},map};}
async function prepared(){const f=await scenario74(0),s=storage(),uuid=vi.fn(()=>KEY74);const e=await prepare74(s,scope,f.request,f.quote,'fixture-token',uuid);return {f,s,e,uuid};}
function deferred<T>(){let resolve!:(v:T)=>void,reject!:(e:unknown)=>void;const promise=new Promise<T>((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
describe('journal vendas74 — sem SQL, memória fixture inerte',()=>{
 it('valida antes de UUID; persiste pedido/hash/token antes da única escrita',async()=>{
  const f=await scenario74(0),s=storage(),uuid=vi.fn(()=>KEY74);await expect(prepare74(s,scope,{...f.request,owner:2},f.quote,'token',uuid)).rejects.toThrow();expect(uuid).not.toHaveBeenCalled();
  const e=await prepare74(s,scope,f.request,f.quote,'token',uuid);expect(uuid).toHaveBeenCalledTimes(1);const execute=vi.fn(async(input:any)=>{expect(readJournal74(s,scope).entradas[0].estado).toBe('enviada');expect(input).toEqual({chave:KEY74,request:f.request,token:'token'});return f.conclusion;});await send74(s,scope,e,execute);expect(execute).toHaveBeenCalledTimes(1);expect(readJournal74(s,scope).entradas[0].estado).toBe('concluida');
 });
 it('resultado perdido mantém incerto; conferência usa mesma UUID/request sem executar/UUID nova',async()=>{
  const {f,s,e,uuid}=await prepared(),execute=vi.fn(async()=>{throw Error('timeout');});await expect(send74(s,scope,e,execute)).rejects.toThrow();expect(readJournal74(s,scope).entradas[0].estado).toBe('incerta');
  const read=vi.fn(async(input:any)=>{expect(input).toEqual({chave:KEY74,request:f.request});return f.conclusion;});expect((await checkEntry74(s,scope,e,read)).estado).toBe('concluida');expect(execute).toHaveBeenCalledTimes(1);expect(uuid).toHaveBeenCalledTimes(1);expect(read).toHaveBeenCalledTimes(1);
 });
 it('ausente é somente leitura e não autorreplay; reenvio explícito conserva chave/pedido',async()=>{
  const {f,s,e,uuid}=await prepared();const write=vi.fn(async()=>f.conclusion),read=vi.fn(async()=>absent74(f.request));expect((await checkEntry74(s,scope,e,read)).estado).toBe('ausente');expect(write).not.toHaveBeenCalled();expect(uuid).toHaveBeenCalledTimes(1);expect(readJournal74(s,scope).entradas[0].estado).toBe('ausente');
  await refreshToken74(s,scope,e,f.quote,'new-fixture-token');await send74(s,scope,e,write);expect(write).toHaveBeenCalledWith({chave:KEY74,request:f.request,token:'new-fixture-token'});
 });
 it('singleflight é temporário: bloqueia concorrência da intenção, liberta após falha, sem lock geral',async()=>{
  const {f,s,e}=await prepared(),d=deferred<unknown>();const first=send74(s,scope,e,()=>d.promise);await new Promise(r=>setTimeout(r,0));expect(busy74(scope,e)).toBe(true);await expect(checkEntry74(s,scope,e,async()=>f.conclusion)).rejects.toThrow('andamento');
  separate74(s,scope);const newKey='12345678-1234-4234-8234-123456789aba';const second=await prepare74(s,scope,f.request,f.quote,'t',()=>newKey);expect(second.chave).toBe(newKey);
  d.reject(Error('timeout'));await expect(first).rejects.toThrow();expect(busy74(scope,e)).toBe(false);await expect(checkEntry74(s,scope,e,async()=>absent74(f.request))).resolves.toMatchObject({estado:'ausente'});
 });
 it('timeout finito liberta singleflight sem confirmar nem autoreenviar transporte pendurado',async()=>{
  const {s,e}=await prepared();vi.useFakeTimers();try{const entered=deferred<void>();const call=send74(s,scope,e,()=>{entered.resolve();return new Promise(()=>{});});const rejection=expect(call).rejects.toThrow('timeout');await entered.promise;await vi.advanceTimersByTimeAsync(30001);await rejection;expect(busy74(scope,e)).toBe(false);expect(readJournal74(s,scope).entradas[0].estado).toBe('incerta');}finally{vi.useRealTimers();}
 });
 it('owner+session namespace, sem migração/importação, cancelamento apenas separa seleção',async()=>{
  const {s,e}=await prepared();expect(namespace74(scope)).toBe(`vendas74:intent:${OWNER74}:${'a'.repeat(64)}`);expect(readJournal74(s,other).entradas).toEqual([]);expect(readJournal74(s,newSession).entradas).toEqual([]);
  separate74(s,scope);expect(readJournal74(s,scope).ativa).toBeNull();expect(readJournal74(s,scope).entradas[0]).toEqual(e);selectEntry74(s,scope,e.chave);expect(readJournal74(s,scope).ativa).toBe(KEY74);
 });
 it('não encerra journal com resposta antiga/outro owner/estado ausente ou prova inválida',async()=>{
  for(const patch of [(c:any)=>c.chave='12345678-1234-4234-8234-123456789aba',(c:any)=>c.owner=2,(c:any)=>delete c.estado,(c:any)=>c.resultado.efeitos.recebido='1.00']){const {f,s,e}=await prepared();const c=structuredClone(f.conclusion);patch(c);await expect(send74(s,scope,e,async()=>c)).rejects.toThrow();expect(readJournal74(s,scope).entradas[0].estado).toBe('incerta');}
 });
 it('persistência bloqueada impede envio e journal corrompido recusa',async()=>{
  const f=await scenario74(0),uuid=vi.fn(()=>KEY74),s={getItem:()=>null,setItem:()=>{throw Error('quota');}};await expect(prepare74(s,scope,f.request,f.quote,'token',uuid)).rejects.toThrow();
  const corrupt={getItem:()=>'{"owner":2}',setItem:vi.fn()};expect(()=>readJournal74(corrupt,scope)).toThrow();
 });
 it('guard ref invalida A→B→A e unmount; cache inclui owner/session/epoch/mount',()=>{
  const fence=new Fence74();fence.set('A');const a=fence.capture();expect(a()).toBe(true);fence.set('B');fence.set('A');expect(a()).toBe(false);const b=fence.capture();fence.dispose();expect(b()).toBe(false);fence.mount();expect(b()).toBe(false);
  expect(cache74(1,0,scope)).not.toBe(cache74(1,0,other));expect(cache74(1,0,scope)).not.toBe(cache74(1,0,newSession));expect(cache74(1,0,scope)).not.toBe(cache74(1,1,scope));expect(cache74(1,0,scope)).not.toBe(cache74(2,0,scope));
 });
 it('forms representam seis comandos sem JSON livre, sem soma float e sem reposição inferida',()=>{
  expect(formRequest74({...EMPTY74,comando:'abrir_estoque',produto:'1',quantidade:'3'})).toEqual({comando:'abrir_estoque',produto_id:1,quantidade:3});
  expect(formRequest74({...EMPTY74,itens:'1;1;0,29',conta:'1',valor:'0,29'})).toMatchObject({comando:'emitir',entrada:{valor:'0.29'}});
  expect(formRequest74({...EMPTY74,comando:'receber',venda:'1',conta:'1',valor:'0,10',alocacoes:'1;0,10'})).toMatchObject({comando:'receber'});
  for(const comando of ['renunciar','estornar'] as const)expect(formRequest74({...EMPTY74,comando,venda:'1',credito:'1',alocacoes:'1;0,10'})).toMatchObject({comando});
  expect(formRequest74({...EMPTY74,comando:'devolver',venda:'1',retornos:'1;1;nao'})).toMatchObject({comando:'devolver',itens:[{item_id:1,quantidade:1,repor_estoque:false}],reembolsos:[],efeito_aberto:{tipo:'manter'}});
  expect(()=>formRequest74({...EMPTY74,itens:'1;1;0,291',conta:'1',valor:'0,29'})).toThrow();
 });
 it.each(['ausente','conflito','invalido','timeout','conclusaoDiferente'])('R02 conclusão comprovada é monotônica contra %s, preservando intenção e prova byte a byte',async mode=>{
  const {f,s,e,uuid}=await prepared(),execute=vi.fn(async()=>f.conclusion);await send74(s,scope,e,execute);const before=s.getItem(namespace74(scope));expect(readJournal74(s,scope).entradas[0].conclusao).toEqual(f.conclusion);
  let response:any=await absent74(f.request);if(mode==='conflito')response.estado='conflito';if(mode==='invalido')response={estado:'concluida'};if(mode==='conclusaoDiferente'){response=structuredClone(f.conclusion);response.resultado.evento_id=2;response.resultado.snapshot.eventos[0].evento_id=2;response.resultado.snapshot=await sealSnapshot74(response.resultado.snapshot);response.resultado.snapshotHash=response.resultado.snapshot.snapshotHash;await expect(validateCheck74(response,OWNER74,e)).resolves.toMatchObject({estado:'concluida'});}
  const read=vi.fn(async()=>{if(mode==='timeout')throw Error('timeout');return response;});await expect(checkEntry74(s,scope,e,read)).rejects.toThrow();expect(s.getItem(namespace74(scope))).toBe(before);expect(readJournal74(s,scope).ativa).toBe(e.chave);expect(readJournal74(s,scope).entradas).toHaveLength(1);expect(uuid).toHaveBeenCalledOnce();expect(execute).toHaveBeenCalledOnce();expect(read).toHaveBeenCalledOnce();expect(busy74(scope,e)).toBe(false);
  await expect(send74(s,scope,e,execute)).rejects.toThrow('não reenviar');expect(execute).toHaveBeenCalledOnce();expect(s.getItem(namespace74(scope))).toBe(before);
 });
 it('R02 repetição por leitura da mesma conclusão mantém bytes e não remove intenção',async()=>{
  const {f,s,e}=await prepared();await checkEntry74(s,scope,e,async()=>f.conclusion);const before=s.getItem(namespace74(scope));await expect(checkEntry74(s,scope,e,async()=>structuredClone(f.conclusion))).resolves.toEqual(f.conclusion);expect(s.getItem(namespace74(scope))).toBe(before);
 });
 it.each(['ausente','conflito'])('R02 journal legado concluído sem prova embutida também não rebaixa para %s',async estado=>{
  const {f,s,e}=await prepared();const j=readJournal74(s,scope);j.entradas[0].estado='concluida';s.setItem(namespace74(scope),JSON.stringify(j));const before=s.getItem(namespace74(scope));await expect(checkEntry74(s,scope,e,async()=>({...await absent74(f.request),estado}))).rejects.toThrow('preservada');expect(s.getItem(namespace74(scope))).toBe(before);
 });
 it('R02 falha de leitura com caller antigo não sobrescreve conclusão persistida durante a espera',async()=>{
  const {f,s,e}=await prepared(),d=deferred<unknown>(),entered=deferred<void>();const call=checkEntry74(s,scope,e,()=>{entered.resolve();return d.promise;});const rejected=expect(call).rejects.toThrow();await entered.promise;const j=readJournal74(s,scope);j.entradas[0]={...j.entradas[0],estado:'concluida',conclusao:f.conclusion as any};s.setItem(namespace74(scope),JSON.stringify(j));const before=s.getItem(namespace74(scope));d.reject(Error('leitura perdeu resposta'));await rejected;expect(s.getItem(namespace74(scope))).toBe(before);expect(busy74(scope,e)).toBe(false);
 });
 it('R02 timeout real não aceita conclusão tardia como replay nem substitui a prova posterior',async()=>{
  const {f,s,e}=await prepared(),late=deferred<unknown>(),entered=deferred<void>(),execute=vi.fn(()=>{entered.resolve();return late.promise;});vi.useFakeTimers();try{const call=send74(s,scope,e,execute),rejected=expect(call).rejects.toThrow('timeout');await entered.promise;await vi.advanceTimersByTimeAsync(30001);await rejected;expect(readJournal74(s,scope).entradas[0].estado).toBe('incerta');await checkEntry74(s,scope,e,async()=>f.conclusion);const before=s.getItem(namespace74(scope));late.resolve({estado:'ausente'});await Promise.resolve();expect(s.getItem(namespace74(scope))).toBe(before);expect(execute).toHaveBeenCalledOnce();expect(busy74(scope,e)).toBe(false);}finally{vi.useRealTimers();}
 });

 it.each([0,1,2,3,4,5])('R02 prova original do comando fixture %s permanece imutável após conferir conflito',async index=>{
  const f=await scenario74(index),s=storage(),e=await prepare74(s,scope,f.request,f.quote,'fixture-token',()=>KEY74);await send74(s,scope,e,async()=>f.conclusion);const before=s.getItem(namespace74(scope));await expect(checkEntry74(s,scope,e,async()=>({...await absent74(f.request),estado:'conflito'}))).rejects.toThrow('preservada');expect(s.getItem(namespace74(scope))).toBe(before);expect(readJournal74(s,scope).entradas[0].conclusao).toEqual(f.conclusion);
 });

});
