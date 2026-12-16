import { describe,it,expect,vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { canonical146, centavos146, decimal146, derivado146, executarInput146, normalizarContagem146, validarContagens146, validarSnapshot146, type Snapshot146 } from '../../shared/fechamento146';
import { chamar146, consultar146, executar146, hash146, prever146, validarFechamento146 } from './fechamento146';
const scope={ownerId:1,generation:3,sessionScope:'a'.repeat(64)},data='2026-12-15',requestId='11111111-1111-4111-8111-111111111111',id='22222222-2222-4222-8222-222222222222';
const snapshot=():Snapshot146=>({ownerId:1,generation:3,data,contas:[{contaId:5,nome:'Caixa',tipo:'caixa',ativo:true,saldoBase:'100.00',abertura:'100.00',entradas:'10.01',saidas:'0.00',esperado:'110.01',realEsperado:'120.01',omitidoLiquido:'10.00'}],movimentos:[{id:11,contaId:5,tipo:'entrada',categoria:'pagamento_parcela',valor:'10.01',data,contratoId:7,parcelaId:8,registradoEm:'2026-12-15T20:00:00+00:00'}],omitidos:[{id:12,contaId:5,tipo:'entrada',categoria:'pagamento_parcela',valor:'10.00',data,contratoId:9,parcelaId:10,registradoEm:'2026-12-15T20:00:00+00:00'}]});
const input=()=>executarInput146.parse({...scope,requestId,request:{acao:'fechar',data,sessionScope:scope.sessionScope,versaoEsperada:0,estadoHash:hash146({snapshot:snapshot(),versao:0,sessionScope:scope.sessionScope}),contagens:[{contaId:5,valor:'110.01',motivo:''}],observacao:'',motivoRetrospectivo:'',confirmado:true}});
const closed=()=>{const s=snapshot();return {id,ownerId:1,generation:3,data,versao:1,autorId:1,requestId,sessionScope:scope.sessionScope,registradoEm:'2026-12-15T20:01:00+00:00',corte:'2026-12-15T20:00:00+00:00',snapshot:s,snapshotHash:hash146(s),snapshotCanonical:canonical146(s),contagens:[{contaId:5,valor:'110.01',motivo:'',esperado:'110.01',diferenca:'0.00'}],observacao:'',motivoRetrospectivo:''};};
const event=()=>({id:'33333333-3333-4333-8333-333333333333',ownerId:1,generation:3,data,versao:1,autorId:1,requestId,sessionScope:scope.sessionScope,tipo:'fechar' as const,fechamentoId:id,motivo:'',registradoEm:'2026-12-15T20:01:00+00:00'});
const result=()=>({ownerId:1,generation:3,requestId,request:input().request,payloadHash:hash146(input().request),status:'confirmada',evento:event(),fechamento:closed()});
const envelope=(data:unknown)=>({data,error:null,status:200});
describe('Fechamento146 — contratos reais e provas',()=>{
 it.each([['0','0.00'],['0,0','0.00'],['123,45','123.45'],['-12.1','-12.10'],['9999999999999999999999999.99','9999999999999999999999999.99']])('normaliza contagem exata %s', (a,b)=>expect(normalizarContagem146(a)).toBe(b));
 it.each(['',' ','1.001','1,2,3','1e3','NaN','Infinity','1.234,00','01.00'])('não converte desconhecido/inválido em zero %s',v=>expect(()=>normalizarContagem146(v)).toThrow());
 it('exige consentimento e vincula sessão dentro do payload',()=>{const i=input();expect(()=>executarInput146.parse({...i,request:{...i.request,confirmado:false}})).toThrow();expect(()=>executarInput146.parse({...i,request:{...i.request,sessionScope:'b'.repeat(64)}})).toThrow();});
 it('não permite campos financeiros extras',()=>expect(()=>executarInput146.parse({...input(),request:{...input().request,ajustarSaldo:true}})).toThrow());
 it('reabertura exige motivo explícito',()=>{const q={acao:'reabrir',data,sessionScope:scope.sessionScope,versaoEsperada:1,fechamentoId:id,motivo:'',confirmado:true};expect(()=>executarInput146.parse({...scope,requestId,request:q})).toThrow();});
 it('valida whole snapshot e os dois saldos exatos',()=>expect(validarSnapshot146(snapshot(),1,3,data).contas[0]?.esperado).toBe('110.01'));
 it('diferença usa operacional e não saldo real',()=>{const r=validarContagens146(snapshot(),[{contaId:5,valor:'120.01',motivo:'Conferência com diferença'}]);expect(r[0]?.diferenca).toBe('10.00');});
 it('zero explícito válido e diferença exige motivo',()=>{expect(validarContagens146(snapshot(),[{contaId:5,valor:'0.00',motivo:'Zero contado explicitamente'}])[0]?.diferenca).toBe('-110.01');expect(()=>validarContagens146(snapshot(),[{contaId:5,valor:'0.00',motivo:''}])).toThrow();});
 it('bloqueia conta ausente, duplicada, alheia e contagem física negativa',()=>{for(const cs of [[],[{contaId:6,valor:'0.00',motivo:'Justificativa válida'}],[{contaId:5,valor:'-1.00',motivo:'Justificativa válida'}],[{contaId:5,valor:'110.01',motivo:''},{contaId:5,valor:'110.01',motivo:''}]])expect(()=>validarContagens146(snapshot(),cs)).toThrow();});
 it('banco permite saldo conferido negativo',()=>{const s=snapshot();s.contas[0]!.tipo='banco';expect(validarContagens146(s,[{contaId:5,valor:'-1.00',motivo:'Saldo bancário negativo'}])[0]?.diferenca).toBe('-111.01');});
 it.each(['saldoBase','abertura','entradas','saidas','esperado','realEsperado','omitidoLiquido'])('recusa reconciliação adulterada %s',key=>{const s=snapshot();(s.contas[0] as any)[key]='111.00';expect(()=>validarSnapshot146(s,1,3,data)).toThrow();});
 it('recusa tenant, generation, duplicidade e movimento futuro',()=>{const s=snapshot();for(const bad of [{...s,ownerId:2},{...s,generation:4},{...s,contas:[...s.contas,...s.contas]},{...s,movimentos:[...s.movimentos,...s.movimentos]},{...s,movimentos:s.movimentos.map(m=>({...m,data:'2026-12-16'}))}])expect(()=>validarSnapshot146(bad,1,3,data)).toThrow();});
 it('valida snapshot imutável e não estima diferença',()=>{expect(validarFechamento146(closed(),1,3,data).id).toBe(id);for(const patch of [{snapshotHash:'f'.repeat(64)},{ownerId:2},{generation:4},{autorId:2},{snapshotCanonical:'{}'},{contagens:[{...closed().contagens[0],diferenca:'1.00'}]}])expect(()=>validarFechamento146({...closed(),...patch},1,3,data)).toThrow();});
 it('executar confirma apenas recibo e evento ligados ao UUID/hash/sessão',async()=>{const rpc=vi.fn(async()=>envelope(result()));expect((await executar146({rpc},1,input())).status).toBe('confirmada');expect(rpc.mock.calls.length).toBe(1);});
 it('conferir é mutation RPC própria, não repete execução',async()=>{const r=result(),rpc=vi.fn(async()=>envelope(r));await executar146({rpc},1,input(),true);expect((rpc.mock.calls[0] as unknown[])[0]).toBe('rpc_conferir_fechamento146');});
 it('fence não executado só encerra conferir',async()=>{const r={ownerId:1,generation:3,requestId,request:input().request,payloadHash:hash146(input().request),status:'nao_executada'};expect((await executar146({rpc:async()=>envelope(r)},1,input(),true)).status).toBe('nao_executada');await expect(executar146({rpc:async()=>envelope(r)},1,input())).rejects.toThrow();});
 it('recusa payload, UUID, tenant, evento e hash divergentes',async()=>{for(const patch of [{ownerId:2},{generation:4},{requestId:id},{payloadHash:'f'.repeat(64)},{request:{...input().request,observacao:'Outro pedido'}},{evento:{...event(),sessionScope:'b'.repeat(64)}},{evento:{...event(),versao:3}},{fechamento:{...closed(),requestId:id}}])await expect(executar146({rpc:async()=>envelope({...result(),...patch})},1,input())).rejects.toThrow();});
 it('prévia valida envelope, referência e hash atual',async()=>{const s=snapshot(),p={...scope,data,versao:0,estadoHash:hash146({snapshot:s,versao:0,sessionScope:scope.sessionScope}),snapshot:s,snapshotCanonical:canonical146(s),snapshotHash:hash146(s),corte:'2026-12-15T20:00:00+00:00',situacao:'aberto'};expect((await prever146({rpc:async()=>envelope(p)},1,{...scope,data})).data).toBe(data);await expect(prever146({rpc:async()=>envelope({...p,sessionScope:'b'.repeat(64)})},1,{...scope,data})).rejects.toThrow();});
 it('histórico fechado preserva cadeia e rejeita salto de versão',async()=>{const h={...scope,data,versao:1,situacao:'fechado',fechamentos:[closed()],eventos:[event()]};expect((await consultar146({rpc:async()=>envelope(h)},1,{...scope,data})).versao).toBe(1);await expect(consultar146({rpc:async()=>envelope({...h,eventos:[{...event(),versao:2}]})},1,{...scope,data})).rejects.toThrow();});
 it.each([null,{data:null,error:undefined},{data:{},error:null,status:500},{data:{},error:null,extra:'unexpected'}])('envelope incompleto não confirma',async raw=>await expect(chamar146({rpc:async()=>raw},'x',{})).rejects.toThrow());
 it.each([['40001','CONFLICT'],['23505','CONFLICT'],['42501','FORBIDDEN'],['22023','BAD_REQUEST'],['55000','PRECONDITION_FAILED']])('mapeia erro SQL %s sem sucesso presumido',async(c,code)=>await expect(chamar146({rpc:async()=>({data:null,error:{code:c}})},'x',{})).rejects.toMatchObject({code}));
 it('timeout conserva incerteza e não executa fallback',async()=>await expect(chamar146({rpc:async()=>{throw Error('timeout');}},'x',{})).rejects.toThrow('Preserve UUID'));
 it('SQL é aditivo privado, witness nominal e sem novos triggers públicos',()=>{const s=readFileSync('drizzle/0080_fechamento_diario146.sql','utf8');expect(s).not.toMatch(/CREATE(?: OR REPLACE)? FUNCTION public\.(?!rpc_\w+_fechamento146)/);expect(s).not.toMatch(/CREATE TABLE public\.|ALTER TABLE public\.|CREATE OR REPLACE|REFERENCES public\./);expect(s).toContain('pg_temp.w146_37()');expect(s).toContain('reduced IS DISTINCT FROM w.raw37');expect(s).toContain('emprestimos_excluidos145.autorizar(uid,g,true)');expect(s).toContain('caixa37_validar_livro(uid)');expect(s).toContain('status=\'confirmada\'');});
 it('frontend protege epoch/ticket antes de mostrar e mantém intenção antes de enviar',()=>{const s=readFileSync('client/src/pages/Fechamento146.tsx','utf8');expect(s).toContain('loaded?.epoch===escopo.epoch');expect(s).toContain('live.current.epoch===ticket.epoch');expect(s.indexOf('journals146.set(sessionKey,intent)')).toBeLessThan(s.indexOf('rpc.executar.mutate(intent)'));expect(s).not.toMatch(/(?:localStorage|sessionStorage)\./);});
});

const max146='9999999999999999999999999.99';
function extreme146(expected:string,value:string){
 const s=snapshot();s.contas=[{...s.contas[0]!,tipo:'banco',saldoBase:expected,abertura:expected,entradas:'0.00',saidas:'0.00',esperado:expected,realEsperado:expected,omitidoLiquido:'0.00'}];s.movimentos=[];s.omitidos=[];
 const f={...closed(),snapshot:s,snapshotHash:hash146(s),snapshotCanonical:canonical146(s),contagens:validarContagens146(s,[{contaId:5,valor:value,motivo:'Declaração extrema explícita146'}])};
 const i=executarInput146.parse({...input(),request:{...input().request,estadoHash:hash146({snapshot:s,versao:0,sessionScope:scope.sessionScope}),contagens:f.contagens.map(({contaId,valor,motivo})=>({contaId,valor,motivo}))}});
 return {s,f,i,r:{...result(),request:i.request,payloadHash:hash146(i.request),fechamento:f}};
}
describe('Fechamento146 — derivados exatos fora do domínio de entrada145',()=>{
 it.each([
  ['1.00','-'+max146,'-10000000000000000000000000.99'],
  ['-1.00',max146,'10000000000000000000000000.99'],
  ['0.00','0.00','0.00'],
 ])('esperado %s, declarado %s: carry/zero permanece legível no recibo, replay, conferir e consultar',async(expected,value,difference)=>{
  const {f,i,r}=extreme146(expected,value);expect(f.contagens[0]!.diferenca).toBe(difference);
  expect(validarFechamento146(f,1,3,data)).toEqual(f);
  const rpc=vi.fn(async()=>envelope(r));
  expect(await executar146({rpc},1,i)).toEqual(r);expect(await executar146({rpc},1,i)).toEqual(r);expect(await executar146({rpc},1,i,true)).toEqual(r);
  expect(rpc.mock.calls).toHaveLength(3);
  const h={...scope,data,versao:1,situacao:'fechado',fechamentos:[f],eventos:[event()]};
  const read=await consultar146({rpc:async()=>envelope(h)},1,{...scope,data});expect(read.fechamentos[0]!.contagens[0]!.diferenca).toBe(difference);
 });
 it('soma do ledger pode ter 26 dígitos e diferença de zero declarado continua exata',async()=>{
  const {s}=extreme146(max146,'0.00');
  s.movimentos=[{...snapshot().movimentos[0]!,valor:max146}];
  const sum=decimal146(centavos146(max146)+centavos146(max146));
  Object.assign(s.contas[0]!,{entradas:max146,esperado:sum,realEsperado:sum});
  expect(sum).toBe('19999999999999999999999999.98');expect(validarSnapshot146(s,1,3,data)).toEqual(s);
  const cs=validarContagens146(s,[{contaId:5,valor:'0.00',motivo:'Zero com total extenso do ledger'}]);expect(cs[0]!.diferenca).toBe('-19999999999999999999999999.98');
  const f={...closed(),snapshot:s,snapshotHash:hash146(s),snapshotCanonical:canonical146(s),contagens:cs};
  expect(validarFechamento146(f,1,3,data)).toEqual(f);
 });
 it('derivado pode ter mais de 26 dígitos sem ampliar entrada145',()=>{
  const huge='1'+'0'.repeat(80)+'.01';expect(decimal146(centavos146(huge))).toBe(huge);expect(derivado146.parse('-'+huge)).toBe('-'+huge);
  expect(()=>normalizarContagem146(huge)).toThrow();expect(()=>executarInput146.parse({...input(),request:{...input().request,contagens:[{contaId:5,valor:huge,motivo:'Não ampliar entrada145'}]}})).toThrow();
 });
 it.each(['01.00','1e26','1.001','NaN','Infinity','1,00',' 1.00'])('derivado ainda rejeita formato não exato %s',value=>expect(()=>derivado146.parse(value)).toThrow());
 it('SQL exige DATE antes de objetos/DML/CAS e retém lock contra troca concorrente de tipo',()=>{
  const s=readFileSync('drizzle/0080_fechamento_diario146.sql','utf8'),guard=s.indexOf("a.atttypid='pg_catalog.date'::regtype");
  expect(guard).toBeGreaterThan(0);expect(s.indexOf('LOCK TABLE public.transacoes_caixa IN ACCESS SHARE MODE')).toBeLessThan(guard);
  for(const token of ['CREATE FUNCTION','CREATE SCHEMA','INSERT INTO','UPDATE public.caixa37_manifesto'])expect(guard).toBeLessThan(s.indexOf(token));
  expect(s).toContain("146 requer public.transacoes_caixa.data_transacao do tipo físico DATE");
  expect(s.slice(guard,s.indexOf('END $pre146$'))).toContain("ERRCODE='55000'");
 });
});

describe('Fechamento146 — compatibilidade extrema com adaptador de relatórios145',()=>{
 it.each([
  ['1.00','-'+max146,'-10000000000000000000000000.99'],
  ['-1.00',max146,'10000000000000000000000000.99'],
  ['0.00','0.00','0.00'],
 ])('relatório, exportação integral, XLSX reaberto e texto/PDF preservam %s / %s',async(expected,value,difference)=>{
  const {consultarRelatorios145}=await import('./relatorios145');
  const {texto145}=await import('../../shared/relatorios145');
  const {gerarExcel145,gerarPdf145,validarExportacao145}=await import('../../client/src/components/relatorios145/exportar145');
  const {moedaFechamento146}=await import('../../client/src/lib/ocupacaoFechamento146');
  const {s,f}=extreme146(expected,value);
  const h={...scope,data,versao:1,situacao:'fechado',fechamentos:[f],eventos:[event()]};
  const p={...scope,data,versao:1,situacao:'fechado',snapshot:s,snapshotHash:hash146(s),snapshotCanonical:canonical146(s),estadoHash:hash146({snapshot:s,versao:1,sessionScope:scope.sessionScope}),corte:'2026-12-15T20:00:00Z'};
  const fonte={from:():never=>{throw Error('Não usar REST');},rpc:async(name:string)=>{
   if(name==='rpc_consultar_fechamento146')return envelope(h);if(name==='rpc_prever_fechamento146')return envelope(p);
   if(name==='rpc_marcadores_emprestimos_excluidos145')return envelope({ownerId:1,generation:3,corte:'2026-12-15T20:00:00Z',total:0,itens:[],nextAfter:null});
   throw Error('RPC inesperada: '+name);
  }};
  const query={...scope,visao:'fechamento',data},deps={agora:()=>new Date('2026-12-15T23:00:00Z')};
  const r=await consultarRelatorios145(fonte,1,query,false,deps);
  expect(r.status).toBe('validado');expect(r.exportavel).toBe(true);expect(r.linhas[0]!.valores.diferenca).toBe(difference);
  expect(r.totais.find(t=>t.chave==='diferenca')?.valor).toBe(difference);
  expect(texto145(difference,'moeda')).toBe(moedaFechamento146(difference));
  const exported=await consultarRelatorios145(fonte,1,{...query,snapshotId:r.snapshotId},true,deps);
  validarExportacao145(exported,r.snapshotId);
  const workbook=await gerarExcel145(exported),bytes=await workbook.xlsx.writeBuffer();
  const ExcelJS=await import('exceljs'),reopened=new ExcelJS.Workbook();await reopened.xlsx.load(bytes);
  const rows=reopened.getWorksheet('Seleção integral')!;
  const header=rows.getRow(1).values as unknown[];const column=header.indexOf('Diferença declarada − esperado');
  expect(column).toBeGreaterThan(0);expect(rows.getRow(2).getCell(column).value).toBe(difference);
  const pdf=await gerarPdf145(exported),pdfText=pdf.output();
  expect(pdfText).toContain('%PDF');expect(pdfText).toContain(texto145(difference,'moeda').replace(/^(-?)R\$ /,'$1R$ '));
 });
});
