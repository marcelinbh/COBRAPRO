import { describe,it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { encerrarOcupacao146, iniciarOcupacao146, sincronizarOcupacao146, ocupada146, moedaFechamento146, type Operacao146 } from './ocupacaoFechamento146';

const deferred=()=>{let resolve!:()=>void,reject!:(error:Error)=>void;const promise=new Promise<void>((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const tipos=['load','executar','conferir'] as const;
describe('Fechamento146 — busy vinculado ao ticket e à operação',()=>{
 it.each(tipos)('%s: refetch/foco na mesma identidade não conserva busy do epoch revogado',tipo=>{
  const first={epoch:10,alive:true},revoked={epoch:11,alive:false},fresh={epoch:12,alive:true};
  let state=iniciarOcupacao146(sincronizarOcupacao146(null,first),first,tipo);
  const operation=state.operacao!;expect(ocupada146(operation,first)).toBe(true);
  first.alive=false;state=sincronizarOcupacao146(state,revoked);
  expect(state.operacao).toBeNull();expect(ocupada146(operation,revoked)).toBe(false);
  expect(iniciarOcupacao146(state,revoked,tipo)).toBe(state);
  state=sincronizarOcupacao146(state,fresh);expect(ocupada146(operation,fresh)).toBe(false);
  expect(iniciarOcupacao146(state,fresh,tipo).operacao).not.toBeNull();
 });
 for(const tipo of tipos)for(const outcome of ['resolve','reject'] as const){
  it(`${tipo}: finally antigo (${outcome}) não libera ${tipo} nova na mesma identidade`,async()=>{
   const old={epoch:20,alive:true},fresh={epoch:22,alive:true};
   let state=iniciarOcupacao146(sincronizarOcupacao146(null,old),old,tipo),busy=state.operacao;
   const prior=state.operacao!,waiting=deferred();
   const done=(async()=>{try{await waiting.promise;}catch{/* erro antigo não pinta sessão nova */}finally{
    state=encerrarOcupacao146(state,prior);busy=busy===prior?null:busy;
   }})();
   old.alive=false;state=sincronizarOcupacao146(state,{epoch:21,alive:false});
   state=sincronizarOcupacao146(state,fresh);state=iniciarOcupacao146(state,fresh,tipo);busy=state.operacao;
   const successor=state.operacao!;expect(successor).not.toBe(prior);
   if(outcome==='resolve')waiting.resolve();else waiting.reject(Error('abort/refetch'));
   await done;
   expect(state.operacao).toBe(successor);expect(busy).toBe(successor);expect(ocupada146(busy,fresh)).toBe(true);
   expect(iniciarOcupacao146(state,fresh,'load')).toBe(state);
   state=encerrarOcupacao146(state,successor);busy=busy===successor?null:busy;
   expect(state.operacao).toBeNull();expect(ocupada146(busy,fresh)).toBe(false);
  });
 }
 it('finally duplicado no mesmo ticket também não libera operação sucessora',()=>{
  const ticket={epoch:30,alive:true};let state=iniciarOcupacao146(sincronizarOcupacao146(null,ticket),ticket,'load');
  const old=state.operacao!;state=encerrarOcupacao146(state,old);state=iniciarOcupacao146(state,ticket,'conferir');
  expect(encerrarOcupacao146(state,old)).toBe(state);expect(state.operacao?.tipo).toBe('conferir');
 });
 it('ABA e mesmo número de epoch não substituem a identidade do objeto ticket',()=>{
  const a={epoch:40,alive:true},b={epoch:41,alive:true},a2={epoch:40,alive:true};
  let state=iniciarOcupacao146(sincronizarOcupacao146(null,a),a,'executar');const old=state.operacao!;
  state=sincronizarOcupacao146(state,b);state=sincronizarOcupacao146(state,a2);
  expect(ocupada146(old,a2)).toBe(false);expect(iniciarOcupacao146(state,a,'load')).toBe(state);
  state=iniciarOcupacao146(state,a2,'conferir');expect(encerrarOcupacao146(state,old)).toBe(state);
 });
 it('a página usa tokens no finally sem mexer em journal/UUID/payload nem hook145',()=>{
  const s=readFileSync('client/src/pages/Fechamento146.tsx','utf8');
  expect(s).toContain('lock.current=sincronizarOcupacao146(lock.current,escopo.ticket)');
  expect(s).toContain('setBusyOperation(current=>current===operation?null:current)');
  expect(s).toContain('finally{end(operation);}');expect(s).toContain('finally{if(operation)end(operation);}');
  expect(s.indexOf('journals146.set(sessionKey,intent)')).toBeLessThan(s.indexOf('rpc.executar.mutate(intent)'));
  expect(s).toContain('if(!escopo.vigente(ticket))return;\n   journals146.delete(sessionKey)');
  expect(s).toContain('key={escopo.ownerKey}');expect(s).toContain('flex min-h-11 min-w-11 cursor-pointer items-center font-medium');
 });
});

describe('Fechamento146 — formato monetário exato na tela',()=>{
 it.each([
  ['10000000000000000000000000.99','R$ 10.000.000.000.000.000.000.000.000,99'],
  ['-10000000000000000000000000.99','-R$ 10.000.000.000.000.000.000.000.000,99'],
  ['0.00','R$ 0,00'],
 ])('formata derivado %s sem float ou limite de entrada', (v,shown)=>expect(moedaFechamento146(v)).toBe(shown));
 it('não mascara valor inválido como zero',()=>expect(()=>moedaFechamento146('NaN')).toThrow());
});
