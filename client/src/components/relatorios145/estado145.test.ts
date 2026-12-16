import { describe,it,expect } from 'vitest';
import { resultadoVisivel145 } from './estado145';
import type { Resposta145 } from '../../../../shared/relatorios145';
const result={ownerId:41,generation:3,visao:'carteira'} as Resposta145;
const envelope={epoch:10,key:'sessaoA:filtroA',result};
const atual={epoch:10,key:'sessaoA:filtroA',ownerId:41,generation:3,visao:'carteira' as const,ready:true,vigente:true,carregando:false,erro:null};
describe('relatorios145: barreira síncrona de identidade da UI',()=>{
  it('exibe somente resposta do epoch e filtro exatos',()=>expect(resultadoVisivel145(envelope,atual)).toBe(result));
  it.each([{epoch:11},{key:'sessaoB:filtroA'},{key:'sessaoA:filtroB'},{ownerId:99},{generation:4},{ready:false},{vigente:false},{carregando:true},{erro:'falha'}])('recusa resposta antiga antes de qualquer useEffect: %j',patch=>expect(resultadoVisivel145(envelope,{...atual,...patch})).toBeNull());
  it('ABA não recupera resposta da sessão anterior mesmo com mesma empresa, geração e filtro',()=>expect(resultadoVisivel145(envelope,{...atual,epoch:12})).toBeNull());
});
