import { beforeEach,describe,it,expect,vi } from 'vitest';
import type { TrpcContext } from '../_core/context';
const m=vi.hoisted(()=>({generation:vi.fn(),db:vi.fn(),consulta:vi.fn()}));
vi.mock('../services/dataGeneration131',()=>({assertDataGeneration131:m.generation}));
vi.mock('../db',()=>({getSupabaseClientAsync:m.db}));
vi.mock('../services/relatorios145',()=>({consultarRelatorios145:m.consulta}));
import { relatorios145Router } from './relatorios145';
import { sessionScope51 } from '../services/obrigacoes51Rpc';
import { COOKIE_NAME } from '../../shared/const';
import { DATA_GENERATION_HEADER131 } from '../../shared/dataGeneration131';
const cookie=`${COOKIE_NAME}=session-fixture145`;
const scope={ownerId:41,sessionScope:sessionScope51(41,cookie),generation:3};
const ctx=(extra:Record<string,unknown>={})=>({user:{id:41,role:'user'},req:{headers:{cookie,[DATA_GENERATION_HEADER131]:'3'}},res:{},...extra} as unknown as TrpcContext);
beforeEach(()=>{m.generation.mockReset();m.generation.mockResolvedValue(undefined);m.db.mockReset();m.db.mockResolvedValue({fonte:'fixture'});m.consulta.mockReset();m.consulta.mockResolvedValue({versao:145});});
describe('router145: leitura privada sem mutação',()=>{
  it('namespace tem apenas queries e o catálogo requer sessão válida',async()=>{
    const r=await relatorios145Router.createCaller(ctx()).catalogo(scope);expect(r.itens).toHaveLength(14);expect(m.generation).toHaveBeenCalled();
    for(const p of Object.values(relatorios145Router._def.procedures))expect(p._def.type).toBe('query');
  });
  it('owner vem do contexto e exportação usa o mesmo serviço integral',async()=>{
    const caller=relatorios145Router.createCaller(ctx());await caller.consultar({...scope,visao:'carteira'});expect(m.consulta).toHaveBeenCalledWith({fonte:'fixture'},41,expect.objectContaining({visao:'carteira'}));
    await caller.exportar({...scope,visao:'carteira',snapshotId:'a'.repeat(64)});expect(m.consulta).toHaveBeenLastCalledWith({fonte:'fixture'},41,expect.anything(),true);
  });
  it('sem autenticação não consulta fonte',async()=>{await expect(relatorios145Router.createCaller(ctx({user:null})).catalogo(scope)).rejects.toThrow();expect(m.db).not.toHaveBeenCalled();});
  it('outra empresa, sessão ou geração é rejeitada antes de dados',async()=>{
    for(const i of [{...scope,ownerId:99},{...scope,sessionScope:'b'.repeat(64)},{...scope,generation:4}])await expect(relatorios145Router.createCaller(ctx()).consultar({...i,visao:'carteira'})).rejects.toThrow();
    expect(m.consulta).not.toHaveBeenCalled();expect(m.db).not.toHaveBeenCalled();
  });
  it('falha da leitura de geração não vira zero nem catálogo autorizado',async()=>{m.generation.mockRejectedValue(Error('base indisponível'));await expect(relatorios145Router.createCaller(ctx()).consultar({...scope,visao:'carteira'})).rejects.toThrow('base indisponível');expect(m.consulta).not.toHaveBeenCalled();});
});
