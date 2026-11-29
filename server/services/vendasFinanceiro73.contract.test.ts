import { describe,it,expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { money74,date74,request74,parse74,inputMoney74,cents74,amount74,canonical51,digest74,validateSnapshot74,validateQuote74,validateCheck74,validatePage74,header74,requestHash74, type Request74 } from '../../shared/vendasFinanceiro73';
import { scenario74,REQUESTS74,OWNER74,KEY74,sealSnapshot74,absent74 } from './vendasFinanceiro73.fixture74';
describe('CONTRACT74 APP — fixtures inertes, sem SQL',()=>{
 it('centavos exatos inclusive 0.29, max NUMERIC, sem floats/expoente/trim/arredondamento',()=>{
  expect(cents74('0.29')).toBe(29n);expect(inputMoney74('0,29')).toBe('0.29');expect(inputMoney74('12.3')).toBe('12.30');expect(amount74(cents74('9999999999999.99'))).toBe('9999999999999.99');
  for(const v of [0.29,'00.29','0.290','1e2',' 0.29','-1.00','10000000000000.00','1','0,29'])expect(money74.safeParse(v).success).toBe(false);
  for(const v of ['0','0.00','1.001',' 1','01','1e2'])expect(()=>inputMoney74(v)).toThrow();expect(()=>amount74(1000000000000000n)).toThrow();
 });
 it('DATE literal gregoriana inclusive anos 0001 e 0099; nunca timestamp',()=>{
  for(const s of ['0001-01-01','0099-12-31','2000-02-29','9999-12-31'])expect(date74.safeParse(s).success).toBe(true);
  for(const s of ['0000-01-01','1900-02-29','2026-02-29','2026-04-31','2026-11-28T00:00:00Z','2026-1-01'])expect(date74.safeParse(s).success).toBe(false);
 });
 it('canonical51/H equivalentes a SHA256 Node, strings monetárias preservadas',async()=>{const v={z:'0.29',a:[1,{y:2,x:1}]};expect(await digest74(v)).toBe(createHash('sha256').update(canonical51(v)).digest('hex'));});
 it.each(REQUESTS74.map((request,index)=>({request,index})))('schema e DTO do comando $request.comando, sem certificação SQL',async({request,index})=>{
  expect(parse74(request74,request)).toEqual(request);
  const f=await scenario74(index);await expect(validateQuote74(f.quote,OWNER74,request)).resolves.toEqual(f.quote);
  await expect(validateCheck74(f.conclusion,OWNER74,{chave:KEY74,request})).resolves.toEqual(f.conclusion);
  const absent=await absent74(request);await expect(validateCheck74(absent,OWNER74,{chave:KEY74,request})).resolves.toEqual(absent);
  const corrupt=structuredClone(f.conclusion) as any;delete corrupt.estado;await expect(validateCheck74(corrupt,OWNER74,{chave:KEY74,request})).rejects.toThrow();
 });
 it('todos os níveis fechados; rejeita owner, defaults, timestamps, extra e referências fora de ordem',()=>{
  for(const r of REQUESTS74)expect(()=>parse74(request74,{...r,owner:2})).toThrow();
  const r=structuredClone(REQUESTS74[1]) as any;r.itens[0].preco_unitario=0.29;expect(()=>parse74(request74,r)).toThrow();r.itens[0].preco_unitario='0.29';r.itens[0].owner=OWNER74;expect(()=>parse74(request74,r)).toThrow();
  expect(()=>parse74(request74,{comando:'emitir'})).toThrow();
  expect(()=>parse74(request74,{...REQUESTS74[2],valor:'0.20',alocacoes:[{recebivel_id:2,valor:'0.10'},{recebivel_id:1,valor:'0.10'}]})).toThrow();
  expect(()=>parse74(request74,{...REQUESTS74[2],valor:'0.20',alocacoes:[{recebivel_id:1,valor:'0.10'},{recebivel_id:1,valor:'0.10'}]})).toThrow();
 });
 it('rejeita getters/prototypes/sparse/ciclo antes de acessar e sem coerção',()=>{
  let touched=false;const getter={get comando(){touched=true;return 'abrir_estoque';}};expect(()=>parse74(request74,getter)).toThrow();expect(touched).toBe(false);
  expect(()=>parse74(request74,Object.assign(Object.create({}),REQUESTS74[0]))).toThrow();
  const r:any=structuredClone(REQUESTS74[1]);r.itens=new Array(1);expect(()=>parse74(request74,r)).toThrow();r.itens=[r];expect(()=>parse74(request74,r)).toThrow();
 });
 it('parcelada sem entrada/com entrada agenda exata; sem desconto nem soma flutuante',()=>{
  const r:Request74={comando:'emitir',modalidade:'parcelada',cliente_id:1,itens:[{produto_id:1,quantidade:3,preco_unitario:'0.29'}],entrada:null,agenda:[{vencimento:'2026-12-01',valor:'0.87'}]};expect(parse74(request74,r)).toEqual(r);
  expect(parse74(request74,{...r,entrada:{conta_id:1,valor:'0.29'},agenda:[{vencimento:'2026-12-01',valor:'0.58'}]})).toBeTruthy();
  expect(()=>parse74(request74,{...r,cliente_id:null})).toThrow();expect(()=>parse74(request74,{...r,agenda:[{vencimento:'2026-12-01',valor:'0.88'}]})).toThrow();
 });
 it('refusa um owner estrangeiro em qualquer DTO aninhado, hash inválido, estado ausente e efeitos contraditórios',async()=>{
  const f=await scenario74(1);for(const path of ['owner','resultOwner','snapshotOwner','missingState','effects','hash','extra']){
   const c=structuredClone(f.conclusion) as any;if(path==='owner')c.owner=2;if(path==='resultOwner')c.resultado.owner=2;if(path==='snapshotOwner')c.resultado.snapshot.owner=2;if(path==='missingState')delete c.resultado.snapshot.venda.estado;if(path==='effects')c.resultado.efeitos.recebido='0.00';if(path==='hash')c.resultado.snapshotHash='0'.repeat(64);if(path==='extra')c.resultado.snapshot.creditos[0].contato='PII';
   await expect(validateCheck74(c,OWNER74,{chave:KEY74,request:f.request})).rejects.toThrow();
  }
 });
 it('reconcilia snapshot e não aceita estado quitado como prova única de crédito',async()=>{
  const f=await scenario74(1),s:any=structuredClone(f.conclusion.resultado.snapshot);s.creditos=[];const sealed=await sealSnapshot74(s);await expect(validateSnapshot74(sealed,OWNER74)).rejects.toThrow();
  const bad:any=structuredClone(f.conclusion.resultado.snapshot);bad.venda.totais.recebido_liquido='0.28';await expect(validateSnapshot74(await sealSnapshot74(bad),OWNER74)).rejects.toThrow();
 });
 it('listagem não mascara erro como vazio, exige owner, ordem DESC, limite, hash e offset',async()=>{
  const body={...header74(OWNER74),limite:20,offset:0,itens:[],proximo_offset:null};const page={...body,snapshotHash:await digest74(body)};await expect(validatePage74(page,OWNER74,{limite:20,offset:0})).resolves.toEqual(page);
  await expect(validatePage74({...page,owner:2},OWNER74,{limite:20,offset:0})).rejects.toThrow();await expect(validatePage74(null,OWNER74,{limite:20,offset:0})).rejects.toThrow();
 });
 it('conferir é query protegida, só RPC; UI não depende do sucesso financeiro para Novo Produto',()=>{
  const router=readFileSync(new URL('../routers/vendasFinanceiro73.ts',import.meta.url),'utf8');expect(router).toContain('conferir:protectedProcedure.input(checkInput74).query');expect(router).not.toContain('.from(');
  const ui=readFileSync(new URL('../../client/src/pages/Vendas.tsx',import.meta.url),'utf8');expect(ui).toContain('<VendasFinanceiro73 owner={owner} />');expect(ui).toContain('disabled={cannotStart}');expect(ui).not.toContain('disabled={!available');
 });
});
