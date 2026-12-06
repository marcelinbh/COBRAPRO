import React from 'react';
import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ states: {} as Record<string, any>, calls: [] as Array<{name:string;options:any}>, mutate: vi.fn() }));
vi.mock('../client/src/lib/trpc', () => {
  const query = (name: string) => ({ useQuery: (_: unknown, options: any) => { mocks.calls.push({name,options}); return mocks.states[name]; } });
  return {trpc: {
    auth: {me:query('auth')}, useUtils:()=>({client:{}}), Provider:({children}:any)=>children,
    dashboard:Object.fromEntries(['perfilSegura108','carteiraSegura108','resumoCaixa','fluxoMensal','tendenciaJuros','scoreNegocio'].map(name=>[name,query(name)])),
    whatsapp:{relatorioDiario:{useMutation:()=>({mutate:mocks.mutate,isPending:false})}},
  }};
});
vi.mock('react-i18next',()=>({useTranslation:()=>({t:(key:string)=>key,i18n:{language:'pt'}})}));
vi.mock('wouter',()=>({useLocation:()=>['/dashboard',vi.fn()]}));
vi.mock('sonner',()=>({toast:{success:vi.fn(),error:vi.fn()}}));
vi.mock('recharts',()=>({ResponsiveContainer:({children}:any)=>React.createElement('div',null,children),AreaChart:()=>React.createElement('span',null,'chart-flow'),BarChart:()=>React.createElement('span',null,'chart-trend'),Area:()=>null,Bar:()=>null,XAxis:()=>null,YAxis:()=>null,CartesianGrid:()=>null,Tooltip:()=>null}));
import Dashboard108 from '../client/src/pages/Dashboard108';
import { shouldIsolateReadOnlyQuery } from '../client/src/lib/readOnlyTransport';
const metrics={totalReceber:100,totalInadimplente:25,qtdInadimplentes:1,jurosPendentes:2,qtdVenceHoje:1,valorVenceHoje:75};
const portfolio=()=>({version:'dashboard_carteira108_v1',userId:41,dataReferencia:'2026-12-03',coverage:{scopedContracts:2,validatedContracts:1,unavailableContracts:1,complete:false,label:'validados somente'},kpis:{...metrics},parcelasHoje:[{id:1,contratoId:1,clienteNome:'PRÓPRIO108',numeroParcela:1,totalParcelas:1,valorOriginal:'987654.32',valorAtualizado:75,dataVencimento:'2026-12-03'}],parcelasAtrasadas:[],atencao:{venceSemana:{qtd:1,valor:75},atrasados30:{qtd:0,valor:0}}});
const state=(data:any)=>({data,isPending:false,isLoading:false,isFetching:false,isError:false,refetch:vi.fn()});
const render=()=>renderToStaticMarkup(React.createElement(Dashboard108));
beforeEach(()=>{
 vi.stubGlobal('React',React);mocks.calls=[];mocks.mutate.mockReset();
 mocks.states={auth:state({id:41}),perfilSegura108:state({userId:41,perfil:'gestor'}),carteiraSegura108:state(portfolio()),resumoCaixa:state({saldoTotal:4321,capitalCirculacao:500,recebidoHoje:20,contratosAtivos:2}),fluxoMensal:state([]),tendenciaJuros:state([]),scoreNegocio:state({score:87,taxaRecebimento:80,inadimplencia:20,totalRecebido:222,denominador:333,dataReferencia:'2026-12-03',base:'SCORE_CACHE108'})};
});
afterEach(()=>vi.unstubAllGlobals());
describe('Dashboard108 entrada ativa: cobertura explícita, sem escrita',()=>{
 it('rota ativa usa108, preservando o Dashboard anterior como regressão histórica',()=>{
  expect(fs.readFileSync(new URL('../client/src/App.tsx',import.meta.url),'utf8')).toContain('import Dashboard from "./pages/Dashboard108";');
 });
 it('parcial mantém partes confirmadas, Caixa e aviso; não publica score/saúde globais',()=>{
  const html=render();expect(html).toContain('2 contratos detectados, 1 validados e 1 indisponíveis');expect(html).toContain('Subtotais');expect(html).toContain('4.321,00');expect(html).toContain('PRÓPRIO108');expect(html).not.toContain('SCORE_CACHE108');expect(html).not.toContain('dashboard.portfolioHealth');expect(html).toContain('Não representam toda a carteira');expect(html).toContain('Indisponível');expect(mocks.mutate).not.toHaveBeenCalled();
 });
 it('parcela de hoje mostra obrigação atual, não o valor original do contrato',()=>{
  const html=render();expect(html).toContain('75,00');expect(html).not.toContain('987.654,32');
 });
 it('subconjunto vazio com carteira parcial nunca afirma ausência global de dívida',()=>{
  const p=portfolio();p.parcelasHoje=[];const html=(()=>{mocks.states.carteiraSegura108.data=p;return render();})();expect(html).toContain('pode haver pendências nos registros indisponíveis');expect(html).not.toContain('Sem valores em aberto na carteira.');expect(html).not.toContain('common.noData');
 });
 it('todos indisponíveis deixam valores desconhecidos em vez de dívida zero',()=>{
  Object.assign(mocks.states.carteiraSegura108.data,{kpis:null,atencao:null,parcelasHoje:[],coverage:{scopedContracts:2,validatedContracts:0,unavailableContracts:2,complete:false}});
  const html=render();expect(html).toContain('Dívidas e totais continuam desconhecidos');expect(html).toContain('Não confirmado');expect(html).not.toContain('Subtotais');expect(html).not.toContain('Sem valores em aberto');expect(html).not.toContain('SCORE_CACHE108');
 });
 it('completa permite saúde e score apenas com Caixa validado',()=>{
  mocks.states.carteiraSegura108.data.coverage={scopedContracts:1,validatedContracts:1,unavailableContracts:0,complete:true};const html=render();expect(html).toContain('25.0%');expect(html).toContain('SCORE_CACHE108');expect(html).not.toContain('Subtotais');expect(mocks.calls.find(c=>c.name==='scoreNegocio')?.options.enabled).toBe(true);
 });
 it('vazio confirmado difere de erro e de cobertura parcial',()=>{
  Object.assign(mocks.states.carteiraSegura108.data,{kpis:{totalReceber:0,totalInadimplente:0,qtdInadimplentes:0,jurosPendentes:0,qtdVenceHoje:0,valorVenceHoje:0},parcelasHoje:[],atencao:{venceSemana:{qtd:0,valor:0},atrasados30:{qtd:0,valor:0}},coverage:{scopedContracts:0,validatedContracts:0,unavailableContracts:0,complete:true}});
  const html=render();expect(html).toContain('Sem valores em aberto na carteira.');expect(html).not.toContain('Carteira parcial');
 });
 it.each(['isFetching','isLoading','isPending','isError'])('%s esconde dados financeiros antigos da carteira',flag=>{
  mocks.states.carteiraSegura108[flag]=true;mocks.states.carteiraSegura108.error={message:'FALHA_LEITURA108'};
  const html=render();expect(html).not.toContain('PRÓPRIO108');expect(html).not.toContain('SCORE_CACHE108');expect(html).not.toContain('Subtotais');expect(html).not.toContain('dashboard.portfolioHealth');expect(html).toContain('4.321,00');
 });
 it('resposta de outro owner não publica nome, subtotal nem score',()=>{
  mocks.states.carteiraSegura108.data.userId=99;mocks.states.carteiraSegura108.data.parcelasHoje[0].clienteNome='ALHEIO108';
  const html=render();expect(html).not.toContain('ALHEIO108');expect(html).not.toContain('Subtotais');expect(html).not.toContain('SCORE_CACHE108');expect(html).toContain('Não foi possível confirmar a consulta da carteira desta sessão; isso não comprova ausência ou perda de registros.');
 });
 it.each(['isFetching','isPending','isLoading','isError'])('sessão %s não monta filho nem inicia consultas financeiras',flag=>{
  mocks.states.auth[flag]=true;const html=render();expect(html).toContain(flag==='isError'?'Não foi possível confirmar a sessão; dados financeiros permanecem ocultos. Reconsulte a sessão.':'Confirmando a sessão para consultar os dados da sua empresa. A confirmação ainda em andamento não confirma saída da conta.');expect(mocks.calls.map(c=>c.name)).toEqual(['auth']);expect(html).not.toContain('PRÓPRIO108');
 });
 it.each([null,undefined,0,-1,2.2,'41',2147483648])('sessão inválida %s não faz leitura financeira',id=>{
  mocks.states.auth.data={id};render();expect(mocks.calls.map(c=>c.name)).toEqual(['auth']);
 });
 it('Caixa falho oculta saldo antigo sem apagar carteira confirmada',()=>{
  mocks.states.resumoCaixa.isError=true;const html=render();expect(html).not.toContain('4.321,00');expect(html).toContain('PRÓPRIO108');expect(html).toContain('Caixa indisponível');expect(mocks.calls.find(c=>c.name==='scoreNegocio')?.options.enabled).toBe(false);expect(mocks.calls.find(c=>c.name==='fluxoMensal')?.options.enabled).toBe(false);
 });
 it('Caixa em refetch oculta seu cache e desliga score',()=>{
  mocks.states.resumoCaixa.isFetching=true;expect(render()).not.toContain('4.321,00');expect(mocks.calls.find(c=>c.name==='scoreNegocio')?.options.enabled).toBe(false);
 });
 it('carteira incompleta não inicia score e uma leitura substitui quatro consultas antigas',()=>{
  render();expect(mocks.calls.filter(c=>c.name==='carteiraSegura108')).toHaveLength(1);expect(mocks.calls.some(c=>['kpis','parcelasHoje','parcelasAtrasadas','precisaAtencao'].includes(c.name))).toBe(false);expect(mocks.calls.find(c=>c.name==='scoreNegocio')?.options.enabled).toBe(false);const opt=mocks.calls.find(c=>c.name==='carteiraSegura108')!.options;expect(opt).toMatchObject({retry:false,gcTime:0,refetchOnMount:'always',refetchOnWindowFocus:false});
 });
 it('koletor não recebe globais, score ou subtotais de gestor',()=>{
  mocks.states.perfilSegura108.data.perfil='koletor';const html=render();expect(html).not.toContain('Subtotais');expect(html).not.toContain('dashboard.businessScore');expect(html).not.toContain('4.321,00');
 });
 it('nova query é isolada; mutação de mesmo nome não ganha transporte de leitura',()=>{
  expect(shouldIsolateReadOnlyQuery({type:'query',path:'dashboard.carteiraSegura108'})).toBe(true);expect(shouldIsolateReadOnlyQuery({type:'mutation',path:'dashboard.carteiraSegura108'})).toBe(false);expect(shouldIsolateReadOnlyQuery({type:'query',path:'dashboard.carteiraSegura108.extra'})).toBe(false);
 });
 it.each(['isFetching','isLoading','isPending','isError'])('perfil %s não autoriza nenhum global ou consulta de gestor',flag=>{
  mocks.states.perfilSegura108[flag]=true;const html=render();
  expect(html).toContain(flag==='isError'?'Não foi possível confirmar a leitura do perfil da sessão; dados globais não apresentados.':'Aguardando a leitura do perfil da sessão; dados globais não apresentados.');expect(html).toContain('PRÓPRIO108');
  for(const label of ['4.321,00','dashboard.dailySummary','chart-flow','chart-trend','Subtotais','SCORE_CACHE108','dashboard.portfolioHealth'])expect(html).not.toContain(label);
  for(const name of ['resumoCaixa','fluxoMensal','tendenciaJuros','scoreNegocio'])expect(mocks.calls.find(c=>c.name===name)?.options.enabled).toBe(false);
 });
 it.each([null,undefined,{userId:99,perfil:'gestor'},{userId:41,perfil:'outro'}])('perfil ausente, inválido ou de outro owner não é gestor: %j',data=>{
  mocks.states.perfilSegura108.data=data;const html=render();expect(html).not.toContain('4.321,00');expect(html).not.toContain('dashboard.dailySummary');expect(mocks.calls.find(c=>c.name==='resumoCaixa')?.options.enabled).toBe(false);
 });
 it('koletor com carteira completa não recebe resumo, fluxo, tendência, KPIs ou consultas globais',()=>{
  mocks.states.perfilSegura108.data.perfil='koletor';mocks.states.carteiraSegura108.data.coverage.complete=true;const html=render();
  for(const label of ['4.321,00','20,00','dashboard.dailySummary','dashboard.activeContracts2','chart-flow','chart-trend','SCORE_CACHE108','25.0%'])expect(html).not.toContain(label);
  expect(html).toContain('PRÓPRIO108');for(const name of ['resumoCaixa','fluxoMensal','tendenciaJuros','scoreNegocio'])expect(mocks.calls.find(c=>c.name===name)?.options.enabled).toBe(false);
 });
 it.each(['isFetching','isError','isPending','isLoading'])('Caixa %s revoga gráfico, tendência, saúde, score e total global completos',flag=>{
  mocks.states.carteiraSegura108.data.coverage.complete=true;mocks.states.resumoCaixa[flag]=true;const html=render();
  for(const label of ['4.321,00','chart-flow','chart-trend','dashboard.portfolioHealth','SCORE_CACHE108','Sem valores em aberto na carteira.','25.0%','Tentar fluxo','Tentar tendência'])expect(html).not.toContain(label);
  expect(html).toContain('Caixa validado necessário');expect(html).toContain('PRÓPRIO108');
 });
 it('perfil108 também é leitura isolada literal, nunca mutação ou prefixo',()=>{
  expect(shouldIsolateReadOnlyQuery({type:'query',path:'dashboard.perfilSegura108'})).toBe(true);expect(shouldIsolateReadOnlyQuery({type:'mutation',path:'dashboard.perfilSegura108'})).toBe(false);expect(shouldIsolateReadOnlyQuery({type:'query',path:'dashboard.perfilSegura108.extra'})).toBe(false);
 });
});
