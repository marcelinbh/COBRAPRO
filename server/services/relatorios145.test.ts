import { describe,it,expect,vi } from 'vitest';
import { consultarRelatorios145, type Dependencias145 } from './relatorios145';
import { CATALOGO145, consulta145, comparar145, faixa145, centavos145, decimal145, periodoAnterior145, type Resposta145 } from '../../shared/relatorios145';
import { lerProvas145, lerCaixa145, lerVendas145, type Fonte145 } from './relatorios145Fontes';
import { lerMarcadoresExclusoes145 } from './emprestimosExcluidos145';
import { coberturaComprovadaSintetica147, historicoSintetico147, uuidSintetico147, envelopeSintetico147, operacaoSintetica147, selarOperacaoSintetica147 } from './helperfixture147.testdata';
import { fonteRpcSintetica149 as fonteRpcSintetica147 } from './helperfixture149Gateway.testdata';

const f={} as Fonte145;
const scope={ownerId:41,sessionScope:'a'.repeat(64),generation:3};
const contrato=(id=1)=>({id,user_id:41,cliente_id:1,modalidade:'mensal',status:'ativo',valor_principal:'100.00',total_contrato:'120.00',data_inicio:'2026-12-01',contrato_origem_id:null});
const p=(id=1,extra:any={})=>({id,contratoId:1,clienteId:1,clienteNome:'Cliente Alfa',numeroParcela:id,modalidade:'mensal',status:'pendente',dataVencimento:'2026-12-15',aberto:'10.00',valor:'10.00',valorOriginal:'10.00',bairro:'Centro',endereco:'Rua 1, 20',arquivada:false,...extra});
const movimento=(id=1,extra:any={})=>({id,user_id:41,conta_caixa_id:1,tipo:'entrada',categoria:'pagamento_parcela',valor:'10.00',data_transacao:'2026-12-15',dataTransacao:'2026-12-15',registradoEm:'2026-12-15T12:00:00Z',contrato_id:1,parcela_id:1,...extra});
const base=(ps:any[]=[p()])=>({contratos:[contrato()],clientes:[{id:1,user_id:41,nome:'Cliente Alfa',cpf_cnpj:null}],parcelas:ps});
const caixa=(ms:any[]=[movimento()])=>({contas:[{id:1,user_id:41,nome:'Principal',tipo:'caixa',ativo:true,saldo:'20.00'}],movimentos:ms});
const deps=(extra:Dependencias145={}):Dependencias145=>({agora:()=>new Date('2026-12-16T01:00:00Z'),base:async()=>base(),caixa:async()=>caixa(),vendas:async()=>[],provas:async()=>({provas:[],pendencias:[]}),marcadores:async()=>[],...extra});
const q=(visao:string,extra:any={})=>({...scope,visao,...extra});
const total=(r:Resposta145,key:string)=>r.totais.find(t=>t.chave===key)?.valor;

describe('relatorios145: contrato, precisão e datas',()=>{
  it('mantém alvo das 14 visões sem criar mutações',()=>expect(CATALOGO145).toHaveLength(14));
  it('rejeita período invertido, data inexistente, filtro decorativo e owner injetado',()=>{
    for(const x of [q('recebimentos',{inicio:'2026-12-20',fim:'2026-12-01'}),q('carteira',{inicio:'2026-12-01'}),q('vencimentos',{data:'2026-02-30'}),q('perdas',{forma:'PIX'}),q('carteira',{empresaId:99}),q('ranking-atraso',{ordem:'valor'})])expect(consulta145.safeParse(x).success).toBe(false);
  });
  it('datas são civis e período anterior tem mesma duração',()=>expect(periodoAnterior145('2026-12-01','2026-12-15')).toEqual({inicio:'2026-11-16',fim:'2026-11-30'}));
  it('preserva decimal sem float e recusa null como zero',()=>{expect(decimal145(centavos145('9999999999999.99')+1n)).toBe('10000000000000.00');expect(()=>centavos145(null)).toThrow();});
  it.each([[0,null],[1,'1-7'],[7,'1-7'],[8,'8-30'],[30,'8-30'],[31,'31-60'],[60,'31-60'],[61,'61+']])('faixa %s é %s',(n,b)=>expect(faixa145(n as number)).toBe(b));
  it.each([['20.00','10.00','10.00',100,'subindo'],['10.00','20.00','-10.00',-50,'descendo'],['0.00','0.00','0.00',0,'estavel'],['1.00','0.00','1.00',null,'subindo'],['1.00','-1.00','2.00',null,'subindo'],[null,'0.00',null,null,null]])('comparação exata %s / %s',(a,b,d,p,dir)=>expect(comparar145(a,b)).toMatchObject({diferenca:d,percentual:p,direcao:dir}));
});

describe('relatorios145: carteira real projetada, filtros e totais',()=>{
  it('totais cobrem 1001 parcelas antes da página; exportação usa o mesmo snapshot',async()=>{
    const d=deps({base:async()=>base(Array.from({length:1001},(_,i)=>p(i+1)))});
    const r=await consultarRelatorios145(f,41,q('carteira',{origem:'emprestimo'}),false,d);
    expect(r).toMatchObject({status:'validado',referencia:'2026-12-15',totalLinhas:1001,proximaPagina:2});expect(r.linhas).toHaveLength(25);expect(total(r,'aberto')).toBe('10010.00');
    const e=await consultarRelatorios145(f,41,q('carteira',{origem:'emprestimo',snapshotId:r.snapshotId,limite:100}),true,d);expect(e.linhas).toHaveLength(1001);expect(e.snapshotId).toBe(r.snapshotId);
    const p2=await consultarRelatorios145(f,41,q('carteira',{origem:'emprestimo',snapshotId:r.snapshotId,pagina:2}),false,d);expect(p2.linhas[0].id).toBe('emprestimo:26');expect(p2.totais).toEqual(r.totais);
  });
  it('residual parcial não reapresenta original inteiro, hoje não está em atraso e faixa deduplica cliente',async()=>{
    const d=deps({base:async()=>base([p(1,{status:'parcial',aberto:'2.50',dataVencimento:'2026-12-08'}),p(2,{dataVencimento:'2026-12-07'}),p(3)])});
    const r=await consultarRelatorios145(f,41,q('inadimplencia',{origem:'emprestimo',faixa:'1-7'}),false,d);expect(r.totalLinhas).toBe(1);expect(total(r,'saldo')).toBe('2.50');expect(total(r,'clientes')).toBe(1);
    const all=await consultarRelatorios145(f,41,q('inadimplencia',{origem:'emprestimo'}),false,d);expect(all.totalLinhas).toBe(2);expect(total(all,'clientes')).toBe(1);
  });
  it('rota aplica data, bairro e busca e preserva endereço ausente',async()=>{
    const d=deps({base:async()=>base([p(1,{dataVencimento:'2026-12-14'}),p(2),p(3,{bairro:null,endereco:null})])});
    const r=await consultarRelatorios145(f,41,q('cobranca',{origem:'emprestimo',data:'2026-12-15',incluirAtrasados:false,bairro:'Centro',busca:'alfa'}),false,d);expect(r.totalLinhas).toBe(1);
    const all=await consultarRelatorios145(f,41,q('cobranca',{origem:'emprestimo'}),false,d);expect(all.totalLinhas).toBe(3);expect(all.linhas.some(l=>l.valores.endereco===null)).toBe(true);
  });
  it('terminando conta obrigações efetivas abertas, não canceladas nem transferidas',async()=>{
    const r=await consultarRelatorios145(f,41,q('terminando',{restantes:1}),false,deps({base:async()=>base([p(),p(2,{status:'renovada',aberto:'0.00'}),p(3,{status:'cancelada',aberto:'0.00'})])}));expect(r.totalLinhas).toBe(1);expect(r.linhas[0].valores.restantes).toBe(1);expect(r.linhas[0].valores.progresso).toBeNull();
  });
  it('previsão 7 dias inclui hoje a +6; antecipada zero não reaparece; atraso separado',async()=>{
    const d=deps({base:async()=>base([p(),p(2,{dataVencimento:'2026-12-21'}),p(3,{dataVencimento:'2026-12-22'}),p(4,{dataVencimento:'2026-12-14'}),p(5,{status:'paga',aberto:'0.00'})])});
    const r=await consultarRelatorios145(f,41,q('previsao',{origem:'emprestimo',horizonte:7,agrupamento:'semana'}),false,d);expect(r.totalLinhas).toBe(2);expect(total(r,'previsto')).toBe('20.00');expect(total(r,'atraso')).toBe('10.00');expect(total(r,'estimativa')).toBeNull();expect(total(r,'caixa')).toBe('50.00');
  });
  it('concessão distingue capital contratado de dinheiro liberado e transferência desconhecida',async()=>{
    const r=await consultarRelatorios145(f,41,q('emprestimos'),false,deps({caixa:async()=>caixa([movimento(1,{tipo:'saida',categoria:'emprestimo_liberado',valor:'60.00'})])}));expect(total(r,'capital')).toBe('100.00');expect(total(r,'liberado')).toBe('60.00');expect(total(r,'transferido')).toBeNull();
  });
});

describe('relatorios145: exclusões, falha fechada e isolamento',()=>{
  it('exclui movimentos por contrato OU parcela OU id sem mudar o ledger original',async()=>{
    const ms=[movimento(),movimento(2,{contrato_id:null,parcela_id:2}),movimento(3,{contrato_id:null,parcela_id:null}),movimento(4,{contrato_id:null,parcela_id:null})];
    const d=deps({caixa:async()=>caixa(ms),marcadores:async()=>[{contratoId:1,parcelaIds:[2],transacaoIds:[3]}]});
    const r=await consultarRelatorios145(f,41,q('recebimentos',{origem:'emprestimo'}),false,d);expect(r.totalLinhas).toBe(1);expect(r.linhas[0].id).toBe('caixa:4');expect(ms).toHaveLength(4);expect(r.comoLer.some(x=>x.includes('3 movimentos'))).toBe(true);
  });
  it('fonte de exclusões falha não vira carteira vazia nem zero',async()=>{
    const r=await consultarRelatorios145(f,41,q('carteira'),false,deps({marcadores:async()=>{throw Error('rpc indisponível');}}));expect(r.status).toBe('indisponivel');expect(r.totais).toEqual([]);expect(r.exportavel).toBe(false);
  });
  it('mudança de exclusões durante leitura revoga toda a resposta',async()=>{
    let n=0;const d=deps({marcadores:async()=>++n<3?[]:[{contratoId:1,parcelaIds:[],transacaoIds:[]}]});
    const r=await consultarRelatorios145(f,41,q('carteira'),false,d);expect(r.status).toBe('indisponivel');expect(r.linhas).toEqual([]);
  });
  it('falha da fonte principal não permite exportação; vendas Tudo falha fechada',async()=>{
    const d=deps({base:async()=>{throw Error('falha');},vendas:async()=>{throw Error('falha');}});
    const r=await consultarRelatorios145(f,41,q('carteira',{origem:'emprestimo'}),false,d);expect(r.status).toBe('indisponivel');expect(r.totais).toEqual([]);
    const all=await consultarRelatorios145(f,41,q('carteira',{origem:'tudo'}),false,d);expect(all.status).toBe('indisponivel');
  });
  it('rejeita empresa alheia e snapshot adulterado, de outra sessão ou modificado',async()=>{
    await expect(consultarRelatorios145(f,99,q('carteira'),false,deps())).rejects.toThrow(/empresa/);
    const r=await consultarRelatorios145(f,41,q('carteira'),false,deps());
    for(const x of [{snapshotId:'b'.repeat(64)},{sessionScope:'b'.repeat(64),snapshotId:r.snapshotId}])await expect(consultarRelatorios145(f,41,q('carteira',x),true,deps())).rejects.toThrow(/mudou/);
    await expect(consultarRelatorios145(f,41,q('carteira',{snapshotId:r.snapshotId}),true,deps({base:async()=>base([p(1,{aberto:'99.00'})])}))).rejects.toThrow(/mudou/);
  });
  it('reconferência detecta mudança de valor sem mudança de count',async()=>{
    let n=0;const r=await consultarRelatorios145(f,41,q('carteira'),false,deps({base:async()=>base([p(1,{aberto:++n===1?'10.00':'20.00'})])}));expect(r.status).toBe('indisponivel');
  });
});

describe('relatorios145: recebimentos, ranking e dependências reais',()=>{
  it('recebimento com total comprovado não inventa juros ou capital',async()=>{
    const r=await consultarRelatorios145(f,41,q('recebimentos',{origem:'emprestimo'}),false,deps());expect(total(r,'total')).toBe('10.00');expect(total(r,'capital')).toBeNull();expect(total(r,'juros')).toBeNull();expect(r.linhas[0].valores.forma).toBeNull();expect(r.linhas[0].valores.autor).toBeNull();
  });
  it('juros alocados e comparação anterior usam eventos por data efetiva',async()=>{
    const ms=[movimento(1),movimento(2,{data_transacao:'2026-11-30',dataTransacao:'2026-11-30'})];
    const provas=ms.map(m=>({transacaoId:m.id,contratoId:1,parcelaId:1,capital:m.id===1?'8.00':'9.00',juros:m.id===1?'2.00':'1.00',multa:'0.00',mora:'0.00',tipo:'Parcela',quitacao:null,fonte:'ciclo_operacoes',operacaoId147:uuidSintetico147(m.id),familia147:'prospectivo22'}));
    const historico=historicoSintetico147(provas,[coberturaComprovadaSintetica147(1,[1],[2,1],[uuidSintetico147(2),uuidSintetico147(1)])]);
    const r=await consultarRelatorios145(f,41,q('recebimentos',{origem:'emprestimo'}),false,deps({caixa:async()=>caixa(ms),provas:async()=>historico}));expect(total(r,'juros')).toBe('2.00');expect(total(r,'variacao')).toBe('1.00');
  });
  it('ranking não classifica quitação por status ou valor_pago acumulado',async()=>{
    const r=await consultarRelatorios145(f,41,q('ranking-atraso'),false,deps({base:async()=>base([p(1,{status:'paga',aberto:'0.00',dataVencimento:'2026-12-10',valor_pago:'10.00'})])}));expect(r.linhas[0].valores.classificacao).toBe('Sem histórico completo');expect(r.linhas[0].valores.pontuais).toBeNull();
  });
  it('ranking com quitação comprovada respeita denominador e regra analítica',async()=>{
    const historico=historicoSintetico147([{transacaoId:1,contratoId:1,parcelaId:1,capital:'8.00',juros:'2.00',multa:'0.00',mora:'0.00',tipo:'Parcela',quitacao:{data:'2026-12-10',vencimento:'2026-12-10'},fonte:'ciclo_operacoes',operacaoId147:uuidSintetico147(1),familia147:'prospectivo22'}],[coberturaComprovadaSintetica147(1,[1],[1],[uuidSintetico147(1)])]);
    const r=await consultarRelatorios145(f,41,q('ranking-atraso'),false,deps({base:async()=>base([p(1,{status:'paga',aberto:'0.00',dataVencimento:'2026-12-10'})]),caixa:async()=>caixa([movimento(1,{data_transacao:'2026-12-10',dataTransacao:'2026-12-10',registradoEm:'2026-12-10T12:00:00Z'})]),provas:async()=>historico}));expect(r.linhas[0].valores.classificacao).toBe('Ótimo');expect(r.linhas[0].valores.pontualidade).toBe('100.0% (1/1)');
  });
  it('fechamento exige fonte146 real, sem fallback ao Caixa vivo nem contagem presumida',async()=>{
    const lerCaixa=vi.fn(async()=>caixa());
    const r=await consultarRelatorios145(f,41,q('fechamento'),false,deps({caixa:lerCaixa}));expect(r.status).toBe('indisponivel');expect(r.exportavel).toBe(false);expect(r.linhas).toEqual([]);expect(r.totais).toEqual([]);expect(lerCaixa).not.toHaveBeenCalled();
  });
  it('perdas não converte cancelamento em evento financeiro; contador e comissão não calculam resultado fictício',async()=>{
    const r=await consultarRelatorios145(f,41,q('perdas'),false,deps());expect(r.status).toBe('indisponivel');expect(r.totais).toEqual([]);
    const contador=await consultarRelatorios145(f,41,q('contador'),false,deps());expect(total(contador,'resultado')).toBeNull();
    const comissoes=await consultarRelatorios145(f,41,q('carteiras-comissoes'),false,deps());expect(total(comissoes,'comissao')).toBeNull();expect(total(comissoes,'apagar')).toBeNull();
  });
});

/** O nome legado journalFonte não representa SELECT: só envelope RPC SINTÉTICO RAM. */
function journalFonte(ops:Record<string,any[]>,transacaoIds=[1]):Fonte145{
  const operacoes=Object.entries(ops).flatMap(([fonte,xs])=>xs.map(x=>({...x,fonte})));
  return fonteRpcSintetica147(envelopeSintetico147([coberturaComprovadaSintetica147(1,[1],transacaoIds,operacoes.map(x=>x.id))],operacoes)).fonte;
}
const op=operacaoSintetica147;
const contextoHistorico={generation:scope.generation,contratos:[contrato()],parcelas:[p(1,{status:'paga',aberto:'0.00'})]};
describe('relatorios145: adaptador real sobre envelope RPC sintético RAM',()=>{
  it('lê cotação PRESERVADA integral e reconcilia capital + juros com o ledger',async()=>{const r=await lerProvas145(journalFonte({ciclo_operacoes:[op()]}),41,[movimento()],contextoHistorico);expect(r.provas[0]).toMatchObject({capital:'8.00',juros:'2.00',multa:'0.00',mora:'0.00',quitacao:{data:'2026-12-15',vencimento:'2026-12-15'},operacaoId147:uuidSintetico147(1),familia147:'prospectivo22'});});
  it('parcial anterior impede ratear composição pelo contrato atual',async()=>{const x=op();x.auditoria.antes.parcelas[0].valor_pago='1.00';const r=await lerProvas145(journalFonte({ciclo_operacoes:[x]}),41,[movimento()],contextoHistorico);expect(r.provas[0].capital).toBeNull();expect(r.provas[0].juros).toBeNull();});
  it('falha ou divergência em prova não fabrica componentes',async()=>{
    const x=op();x.resultado.valorRecebido='99.00';selarOperacaoSintetica147(x);
    const fonte=journalFonte({ciclo_operacoes:[x]});
    await expect(lerProvas145(fonte,41,[movimento()],contextoHistorico)).rejects.toThrow(/divergentes/);
    const r=await consultarRelatorios145(fonte,41,q('recebimentos',{origem:'emprestimo'}),false,deps({provas:lerProvas145}));
    expect(total(r,'total')).toBe('10.00');expect(total(r,'capital')).toBeNull();expect(total(r,'juros')).toBeNull();expect(r.linhas[0].valores.capital).toBeNull();expect(r.pendencias.length).toBeGreaterThan(0);
  });
});

import { scenario74, OWNER74, sealSnapshot74 } from './vendasFinanceiro73.fixture74';
import { header74, digest74 } from '../../shared/vendasFinanceiro73';

describe('relatorios145: vendas73 integrais e separadas de empréstimos',()=>{
  it('paginação comercial passa pelos validadores reais e reconfirma todos os hashes',async()=>{
    const snapshot=(await scenario74(2)).conclusion.resultado.snapshot;
    const snapshots=[];
    for(let id=101;id>=1;id--)snapshots.push(await sealSnapshot74({...snapshot,venda:{...snapshot.venda!,venda_id:id}}));
    const calls:string[]=[];
    const fonte:Fonte145={from:()=>{throw Error('REST não esperado');},rpc:async(name,args,opts)=>{
      calls.push(name);expect(opts).toEqual({get:true});
      if(name==='rpc_vendas73_detalhe')return {data:snapshots.find(s=>s.venda!.venda_id===args.p_venda_id),error:null};
      expect(name).toBe('rpc_vendas73_listar');const offset=args.p_offset as number;
      const itens=snapshots.slice(offset,offset+100).map(s=>({...s.venda!,snapshotHash:s.snapshotHash}));
      const body={...header74(OWNER74),limite:100,offset,itens,proximo_offset:offset+100<snapshots.length?offset+100:null};
      return {data:{...body,snapshotHash:await digest74(body)},error:null};
    }};
    const xs=await lerVendas145(fonte,{owner:OWNER74,sessionScope:scope.sessionScope});expect(xs).toHaveLength(101);expect(calls.filter(n=>n==='rpc_vendas73_listar')).toHaveLength(4);expect(calls).not.toContain('rpc_vendas73_executar');
  });
  it('venda com entrada e reversão não duplica recebido nas parcelas',async()=>{
    const s=(await scenario74(4)).conclusion.resultado.snapshot;
    const own={ownerId:OWNER74,sessionScope:scope.sessionScope,generation:3};
    const d=deps({vendas:async()=>[s],base:async()=>({contratos:[],clientes:[],parcelas:[]}),caixa:async()=>caixa([movimento(1,{contrato_id:null,parcela_id:null,valor:'0.29',categoria:'venda_entrada',data_transacao:'2026-11-28'}),movimento(2,{contrato_id:null,parcela_id:null,tipo:'saida',valor:'0.10',categoria:'venda_estorno',data_transacao:'2026-11-28'})])});
    const r=await consultarRelatorios145(f,OWNER74,{...own,visao:'recebimentos',origem:'venda',inicio:'2026-11-28',fim:'2026-11-28'},false,d);
    expect(r.status).toBe('validado');expect(total(r,'total')).toBe('0.19');expect(total(r,'bruto')).toBe('0.29');expect(total(r,'reversoes')).toBe('-0.10');expect(r.linhas).toHaveLength(2);expect(r.linhas[0].valores.capital).toBeNull();
    const comercial=await consultarRelatorios145(f,OWNER74,{...own,visao:'vendas',inicio:'2026-11-28',fim:'2026-11-28',produtoId:1},false,d);expect(total(comercial,'vendido')).toBe('0.29');expect(total(comercial,'recebido')).toBe('0.19');expect(total(comercial,'pendente')).toBe('0.10');
  });
  it('vendas em carteira usa recebível comercial residual, sem capital emprestado',async()=>{
    const s=(await scenario74(2)).conclusion.resultado.snapshot;
    const r=await consultarRelatorios145(f,41,q('carteira',{origem:'venda'}),false,deps({vendas:async()=>[s]}));expect(total(r,'aberto')).toBe('0.19');expect(r.linhas[0].valores.origem).toBe('Venda');
  });
  it('falha na segunda operação RPC elimina provas antes processadas por essa fonte',async()=>{
    const a=op(),b=op({id:uuidSintetico147(2)});b.resultado={...b.resultado,transacaoCaixaId:'2',valorRecebido:'99.00'};selarOperacaoSintetica147(b);
    const fonte=journalFonte({ciclo_operacoes:[a,b]},[1,2]),ms=[movimento(),movimento(2)];
    await expect(lerProvas145(fonte,41,ms,contextoHistorico)).rejects.toThrow(/divergentes/);
    const r=await consultarRelatorios145(fonte,41,q('recebimentos',{origem:'emprestimo'}),false,deps({caixa:async()=>caixa(ms),provas:lerProvas145}));
    expect(total(r,'total')).toBe('20.00');expect(r.linhas.every(l=>l.valores.capital===null&&l.valores.juros===null)).toBe(true);expect(total(r,'capital')).toBeNull();expect(r.pendencias.length).toBeGreaterThan(0);
  });
});
