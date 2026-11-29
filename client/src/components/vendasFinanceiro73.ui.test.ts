import { beforeEach,afterEach,describe,it,expect,vi } from 'vitest';
import ts from 'typescript';
import { source,compile,Hooks,treeNodes,text,deferred } from '../lib/r1BoundaryHarness';
import * as contract from '../../../shared/vendasFinanceiro73';
import * as journal from '../lib/vendasFinanceiro73Journal';
import { EMPTY74,formRequest74 } from '../lib/vendasFinanceiro73Form';
import { OWNER74,KEY74,scenario74,absent74 } from '../../../server/services/vendasFinanceiro73.fixture74';
const scope={owner:OWNER74,sessionScope:'a'.repeat(64)};
let props:{owner:number|null},hooks:Hooks,component:any,h:any,store:Map<string,string>;
const button=(tree:any,label:string)=>{const n=treeNodes(tree,n=>n.type==='Button'&&text(n).includes(label))[0];if(!n)throw Error('Botão ausente: '+label);return n;};
const input=(tree:any,id:string)=>treeNodes(tree,n=>n.props?.id===id)[0];
function render(){const tree=hooks.render(component,props);hooks.flush();return tree;}
async function drain(){for(let i=0;i<40;i++)await new Promise(r=>setTimeout(r,0));return render();}
function change(id:string,value:string){input(render(),id).props.onChange({target:{value}});render();}
function openForm(){change('vf74-command','abrir_estoque');change('vf74-produto','1');change('vf74-quantidade','3');}
async function quoted(){openForm();await button(render(),'Cotar operação').props.onClick();return render();}
async function confirmed(){await quoted();treeNodes(render(),n=>n.type==='input'&&n.props.type==='checkbox')[0].props.onChange({target:{checked:true}});return render();}
beforeEach(async()=>{
 props={owner:OWNER74};hooks=new Hooks();store=new Map();vi.stubGlobal('window',{localStorage:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v)}});vi.stubGlobal('fetch',vi.fn(()=>{throw Error('Rede proibida');}));
 const f=await scenario74(0);h={uuid:vi.fn(()=>KEY74),session:{data:scope,isFetching:false,isPending:false,isError:false,refetch:vi.fn()},capability:{data:{familia:'vendas73_v1',versao:1,disponivel:true,comandos:['abrir_estoque','emitir','receber','renunciar','estornar','devolver']},isFetching:false,isPending:false,isError:false,refetch:vi.fn()},quote:vi.fn(async()=>({cotacao:f.quote,token:'fixture-token'})),execute:vi.fn(async()=>f.conclusion),check:vi.fn(async()=>f.conclusion),list:vi.fn(),detail:vi.fn(),f,queryOptions:[]};
 const trpc={useUtils:()=>({client:{vendasFinanceiro73:{cotar:{query:h.quote},conferir:{query:h.check},listar:{query:h.list},detalhe:{query:h.detail}}}}),vendasFinanceiro73:{sessao:{useQuery:(_:any,o:any)=>{h.queryOptions.push(o);return h.session;}},capacidade:{useQuery:(_:any,o:any)=>{h.queryOptions.push(o);return h.capability;}},executar:{useMutation:(o:any)=>{h.mutationOptions=o;return {mutateAsync:h.execute};}}}};
 const ast=source('components/VendasFinanceiro73.tsx'),body=ast.statements.filter(n=>!ts.isImportDeclaration(n)).map(n=>n.getText(ast).replace(/^export\s+(?:default\s+)?/,'')).join('\n');
 component=compile(body+'\nreturn VendasFinanceiro73;',{...hooks.bindings(),crypto:{randomUUID:h.uuid},trpc,Button:'Button',Card:'Card',CardContent:'CardContent',Input:'Input',Label:'Label',Textarea:'Textarea',...contract,...journal,EMPTY74,formRequest74});render();
});
afterEach(()=>{hooks?.unmount();expect(fetch).not.toHaveBeenCalled();vi.unstubAllGlobals();});
describe('UI financeira real em boundary hooks controlado, não ReactDOM/browser e não SQL',()=>{
 it('capacidade ausente explica indisponibilidade sem lista vazia nem consulta/escrita automática',()=>{h.capability.isError=true;h.capability.data=undefined;const tree=render();expect(text(tree)).toContain('Capacidade financeira indisponível');expect(text(tree)).toContain('Novo Produto continuam disponíveis');expect(h.quote).not.toHaveBeenCalled();expect(h.execute).not.toHaveBeenCalled();expect(h.list).not.toHaveBeenCalled();});
 it('validação inválida não cota, não cria UUID/journal e não escreve; campos de todos os comandos existem',async()=>{
  openForm();change('vf74-quantidade','0');await button(render(),'Cotar operação').props.onClick();expect(h.quote).not.toHaveBeenCalled();expect(store.size).toBe(0);expect(h.execute).not.toHaveBeenCalled();expect(h.uuid).not.toHaveBeenCalled();expect(text(render())).toContain('Pedido inválido');expect(text(render())).toContain('Nenhuma execução enviada nesta ação');expect(text(render())).not.toContain('Resultado incerto');
  for(const [command,id] of [['emitir','itens'],['receber','alocacoes'],['renunciar','alocacoes'],['estornar','credito'],['devolver','retornos']]){change('vf74-command',command);expect(input(render(),'vf74-'+id)).toBeDefined();}
 });
 it('cotação não escreve e confirmação explícita executa uma vez; sucesso apenas após conclusão validada',async()=>{
  await quoted();expect(h.quote).toHaveBeenCalledOnce();expect(store.size).toBe(0);expect(h.execute).not.toHaveBeenCalled();expect(button(render(),'Confirmar execução').props.disabled).toBe(true);
  treeNodes(render(),n=>n.type==='input'&&n.props.type==='checkbox')[0].props.onChange({target:{checked:true}});const d=deferred();h.execute.mockReturnValue(d.promise);const send=button(render(),'Confirmar execução').props.onClick;const first=send();send();for(let i=0;i<100&&!h.execute.mock.calls.length;i++)await new Promise(r=>setTimeout(r,2));expect(h.execute).toHaveBeenCalledOnce();expect(text(render())).not.toContain('Conclusão durável validada');
  const actualKey=h.execute.mock.calls[0][0].chave,c=structuredClone(h.f.conclusion);c.chave=actualKey;c.resultado.snapshot.eventos[0].chave=actualKey;c.resultado.snapshot=await (await import('../../../server/services/vendasFinanceiro73.fixture74')).sealSnapshot74(c.resultado.snapshot);c.resultado.snapshotHash=c.resultado.snapshot.snapshotHash;d.resolve(c);await first;expect(text(render())).toContain('Conclusão durável validada');expect(h.mutationOptions.retry).toBe(false);
 });
 it('timeout mantém UUID; conferir ausente não reenvia e nova operação é separação explícita',async()=>{
  await confirmed();h.execute.mockRejectedValue(Error('timeout'));await button(render(),'Confirmar execução').props.onClick();const tree=render();expect(text(tree)).toContain('Resultado incerto');const entry=journal.readJournal74(window.localStorage,scope).entradas[0];expect(entry.estado).toBe('incerta');
  h.check.mockResolvedValue({...await absent74(entry.request),chave:entry.chave});await button(render(),'Conferir resultado').props.onClick();expect(h.check).toHaveBeenCalledWith({chave:entry.chave,request:entry.request});expect(h.execute).toHaveBeenCalledOnce();expect(text(render())).toContain('Conferência: ausente');
  button(render(),'Iniciar operação nova').props.onClick();expect(journal.readJournal74(window.localStorage,scope).ativa).toBeNull();expect(journal.readJournal74(window.localStorage,scope).entradas).toHaveLength(1);expect(input(render(),'vf74-itens')).toBeDefined();
 });
 it.each(['owner','session','ABA','unmount'])('cotação tardia após %s não popula UI atual nem permite envio',async mode=>{
  openForm();const d=deferred();h.quote.mockReturnValue(d.promise);const call=button(render(),'Cotar operação').props.onClick();
  if(mode==='unmount')hooks.unmount();else if(mode==='session'){h.session.data={...scope,sessionScope:'b'.repeat(64)};render();}else {props.owner=2;h.session.data={owner:2,sessionScope:'b'.repeat(64)};render();if(mode==='ABA'){props.owner=OWNER74;h.session.data=scope;render();}}
  d.resolve({cotacao:h.f.quote,token:'fixture-token'});await call;if(mode!=='unmount')expect(treeNodes(render(),n=>n.type==='Button'&&text(n).includes('Confirmar execução'))).toHaveLength(0);expect(h.execute).not.toHaveBeenCalled();expect(store.size).toBe(0);
 });
 it('handler ABA antigo e formulário cancelado não disparam comando ou cotação nova',async()=>{
  openForm();const stale=button(render(),'Cotar operação').props.onClick;button(render(),'Cancelar formulário').props.onClick();render();await stale();expect(h.quote).not.toHaveBeenCalled();
  openForm();const old=button(render(),'Cotar operação').props.onClick;props.owner=2;h.session.data={owner:2,sessionScope:'b'.repeat(64)};render();props.owner=OWNER74;h.session.data=scope;render();await old();expect(h.quote).not.toHaveBeenCalled();
 });
 it.each(['preco','alocacao'])('R02 validação local de %s informa zero execução/UUID sem cotar',async field=>{
  if(field==='preco'){change('vf74-itens','1;1;0,291');change('vf74-conta','1');change('vf74-valor','0,29');}
  else{change('vf74-command','receber');change('vf74-venda','1');change('vf74-conta','1');change('vf74-valor','0,10');change('vf74-alocacoes','1;0,11');}
  await button(render(),'Cotar operação').props.onClick();expect(text(render())).toContain('Pedido inválido');expect(text(render())).toContain('Nenhuma execução enviada nesta ação');expect(text(render())).not.toContain('Resultado incerto');expect(h.quote).not.toHaveBeenCalled();expect(h.uuid).not.toHaveBeenCalled();expect(h.execute).not.toHaveBeenCalled();expect(store.size).toBe(0);
 });
 it.each(['erro','dto'])('R02 falha de cotação %s é leitura, não execução incerta e gera zero UUID/exec',async mode=>{
  openForm();if(mode==='erro')h.quote.mockRejectedValue(Error('timeout da leitura'));else h.quote.mockResolvedValue({cotacao:{},token:'fixture-token'});
  await button(render(),'Cotar operação').props.onClick();expect(text(render())).toContain('Não foi possível validar a leitura ou cotação');expect(text(render())).not.toContain('Resultado incerto');expect(h.uuid).not.toHaveBeenCalled();expect(h.execute).not.toHaveBeenCalled();expect(h.quote).toHaveBeenCalledOnce();expect(store.size).toBe(0);
 });
 it.each(['erro','dto'])('R02 capacidade %s não é execução incerta nem gera UUID/envio',mode=>{
  if(mode==='erro'){h.capability.isError=true;h.capability.data=undefined;}else h.capability.data={};
  const tree=render();expect(text(tree)).toContain('Capacidade financeira indisponível');expect(text(tree)).not.toContain('Resultado incerto');expect(h.uuid).not.toHaveBeenCalled();expect(h.execute).not.toHaveBeenCalled();expect(h.quote).not.toHaveBeenCalled();expect(store.size).toBe(0);
 });
 it('R02 preparação local recusada antes da UUID não sinaliza execução incerta',async()=>{
  h.quote.mockResolvedValue({cotacao:h.f.quote,token:''});await confirmed();await button(render(),'Confirmar execução').props.onClick();expect(text(render())).toContain('Nenhuma execução enviada nesta ação');expect(text(render())).toContain('Pedido inválido ou preparação local indisponível');expect(text(render())).not.toContain('Resultado incerto');expect(h.uuid).not.toHaveBeenCalled();expect(h.execute).not.toHaveBeenCalled();expect(store.size).toBe(0);
 });
 it('R02 DTO inválido após dispatch conserva UUID/pedido, é incerto e não repete envio',async()=>{
  await confirmed();h.execute.mockResolvedValue({estado:'concluida'});await button(render(),'Confirmar execução').props.onClick();expect(text(render())).toContain('Resultado incerto não é sucesso nem rollback');expect(text(render())).not.toContain('Conclusão durável validada');expect(h.uuid).toHaveBeenCalledOnce();expect(h.execute).toHaveBeenCalledOnce();const before=journal.readJournal74(window.localStorage,scope).entradas[0];expect(before).toMatchObject({chave:KEY74,request:h.f.request,estado:'incerta'});render();expect(h.execute).toHaveBeenCalledOnce();expect(journal.readJournal74(window.localStorage,scope).entradas[0]).toEqual(before);
 });
 it.each(['list','detail'])('R02 erro de %s permanece leitura sem UUID/exec',async mode=>{
  if(mode==='list'){h.list.mockRejectedValue(Error('timeout da leitura'));await button(render(),'Ler vendas').props.onClick();}else{treeNodes(render(),n=>n.props?.['aria-label']==='ID da venda para ficha')[0].props.onChange({target:{value:'1'}});h.detail.mockRejectedValue(Error('leitura falhou'));await button(render(),'Ler ficha por ID').props.onClick();}
  expect(text(render())).toContain('Não foi possível validar a leitura ou cotação');expect(text(render())).not.toContain('Resultado incerto');expect(h.uuid).not.toHaveBeenCalled();expect(h.execute).not.toHaveBeenCalled();expect(store.size).toBe(0);
 });
 it.each(['owner','session','ABA','unmount'])('R02 dispatch tardio após %s persiste conclusão só no namespace original sem publicar na UI atual',async mode=>{
  await confirmed();const d=deferred(),entered=deferred();h.execute.mockImplementation(()=>{entered.resolve();return d.promise;});const call=button(render(),'Confirmar execução').props.onClick();await entered.promise;
  if(mode==='unmount')hooks.unmount();else if(mode==='session'){h.session.data={...scope,sessionScope:'b'.repeat(64)};render();}else{props.owner=2;h.session.data={owner:2,sessionScope:'b'.repeat(64)};render();if(mode==='ABA'){props.owner=OWNER74;h.session.data=scope;render();}}
  d.resolve(h.f.conclusion);await call;expect(journal.readJournal74(window.localStorage,scope).entradas[0].estado).toBe('concluida');expect(journal.readJournal74(window.localStorage,{owner:2,sessionScope:'b'.repeat(64)}).entradas).toEqual([]);expect(journal.readJournal74(window.localStorage,{...scope,sessionScope:'b'.repeat(64)}).entradas).toEqual([]);if(mode!=='unmount')expect(text(render())).not.toContain('Conclusão durável validada');expect(h.execute).toHaveBeenCalledOnce();expect(h.uuid).toHaveBeenCalledOnce();
 });
 it('R02 conferir contraditório após conclusão não rebaixa journal nem publica ausente como fato',async()=>{
  await confirmed();await button(render(),'Confirmar execução').props.onClick();const before=store.get(journal.namespace74(scope));expect(text(render())).toContain('Conclusão durável validada');h.check.mockResolvedValue(await absent74(h.f.request));await button(render(),'Conferir resultado').props.onClick();expect(store.get(journal.namespace74(scope))).toBe(before);expect(text(render())).toContain('Uma conclusão local comprovada permanece preservada');expect(text(render())).not.toContain('Conferência: ausente');expect(h.execute).toHaveBeenCalledOnce();expect(h.uuid).toHaveBeenCalledOnce();
 });

});
