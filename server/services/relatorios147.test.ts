import {describe,it,expect} from 'vitest';
import {consultarRelatorios145,type Dependencias145} from './relatorios145';
import {avaliarPontualidade147,avaliarQuitacoes147,compararRanking147} from './relatorios147Avaliacao';
import {consulta145} from '../../shared/relatorios145';
import type {Base145,Caixa145,Fonte145,ProvaEvento145} from './relatorios145Fontes';
import {coberturaComprovadaSintetica147,historicoSintetico147,uuidSintetico147} from './helperfixture147.testdata';

const S={ownerId:41,generation:3,sessionScope:'a'.repeat(64)},hoje='2026-12-15';
const fonte={from:()=>{throw Error('IO proibido');},rpc:async()=>{throw Error('IO proibido');}} as Fonte145;
const c=(id=1,cid=1)=>({id,user_id:41,cliente_id:cid,modalidade:'mensal',status:'ativo',valor_principal:'100.00',total_contrato:'110.00',data_inicio:'2026-12-01',contrato_origem_id:null});
const p=(id=1,cid=1,extra:any={})=>({id,contratoId:cid,clienteId:cid,clienteNome:`Pessoa ${cid}`,numeroParcela:id,status:'paga',arquivada:false,aberto:'0.00',valor:'10.00',valorOriginal:'10.00',dataVencimento:'2026-12-10',...extra});
const h=(id=1,cid=1,extra:Partial<ProvaEvento145>={}):ProvaEvento145=>({transacaoId:id,parcelaId:id,contratoId:cid,capital:'8.00',juros:'2.00',multa:'0.00',mora:'0.00',quitacao:{data:'2026-12-10',vencimento:'2026-12-10'},tipo:'Parcela',fonte:'ciclo_operacoes',operacaoId147:uuidSintetico147(extra.transacaoId??id),familia147:'prospectivo22',...extra});
const mov=(proof:ProvaEvento145):Caixa145['movimentos'][number]=>({id:proof.transacaoId,user_id:41,conta_caixa_id:1,tipo:'entrada',categoria:'pagamento_parcela',valor:'10.00',data_transacao:proof.quitacao?.data??'2026-12-10',dataTransacao:proof.quitacao?.data??'2026-12-10',registradoEm:(proof.quitacao?.data??'2026-12-10')+'T12:00:00Z',contrato_id:proof.contratoId,parcela_id:proof.parcelaId});
/** Premissa explícita de origem/protocolo/cadeia SINTÉTICA RAM sobre TODO o
 * universo declarado de parcelas e ledger. Não é atestado SQL/produção. */
function historicoCoberto(ps:any[],hs:ProvaEvento145[],ms=hs.map(mov)){
  const cobertura=[...new Set<number>(ps.map(x=>x.contratoId))].map(cid=>coberturaComprovadaSintetica147(
    cid,ps.filter(x=>x.contratoId===cid).map(x=>x.id),ms.filter(x=>x.contrato_id===cid).map(x=>x.id),
    [...hs].filter(x=>x.contratoId===cid).sort((a,b)=>(a.quitacao?.data??'2026-12-10').localeCompare(b.quitacao?.data??'2026-12-10')||a.transacaoId-b.transacaoId).map(x=>x.operacaoId147!),
  ));
  return historicoSintetico147(hs,cobertura);
}
function fixture(ps:any[],hs:ProvaEvento145[]){
  const ids=[...new Set(ps.map(x=>x.clienteId))];
  const base:Base145={contratos:[...new Set(ps.map(x=>x.contratoId))].map(id=>c(id,ps.find(x=>x.contratoId===id)!.clienteId)),clientes:ids.map(id=>({id,user_id:41,nome:`Pessoa ${id}`,cpf_cnpj:null})),parcelas:ps};
  const movimentos=hs.map(mov),historico=historicoCoberto(ps,hs,movimentos);
  const deps:Dependencias145={base:async()=>base,caixa:async()=>({contas:[],movimentos}),provas:async()=>historico,marcadores:async()=>[],vendas:async()=>[],agora:()=>new Date('2026-12-15T18:00:00Z')};
  return {base,deps,movimentos,historico};
}
const ranking=(d:Dependencias145,extra:any={})=>consultarRelatorios145(fonte,41,{...S,visao:'ranking-atraso',inicio:'2026-12-01',fim:hoje,...extra},false,d);
const total=(r:any,k:string)=>r.totais.find((x:any)=>x.chave===k)?.valor;

describe('relatorios147 contrato dos filtros',()=>{
 it.each(['mau','atencao','bom','otimo','sem-historico','todas'])('aceita categoria %s somente no ranking',categoria=>{
   expect(consulta145.safeParse({...S,visao:'ranking-atraso',categoria}).success).toBe(true);
   expect(consulta145.safeParse({...S,visao:'carteira',categoria}).success).toBe(false);
 });
 it.each(['piores','melhores','mais-multa','nome','maior-atraso'])('ordem %s não é decorativa',ordem=>expect(consulta145.safeParse({...S,visao:'ranking-atraso',ordem}).success).toBe(true));
 it('bons pagadores exige boolean e somente terminando',()=>{
   expect(consulta145.safeParse({...S,visao:'terminando',bonsPagadores:false}).success).toBe(true);
   for(const x of [{visao:'terminando',bonsPagadores:'false'},{visao:'ranking-atraso',bonsPagadores:true},{visao:'vendas',ordem:'piores'},{visao:'ranking-atraso',categoria:'vip'}])expect(consulta145.safeParse({...S,...x}).success).toBe(false);
 });
});

describe('relatorios147 quitação e coorte',()=>{
 it('prova terminal válida com cobertura explícita continua positiva; zero é diferente de ausência',()=>{
   const proof=h(),ms=[mov(proof)],r=avaliarPontualidade147([p()],[p()],historicoCoberto([p()],[proof]),ms,hoje);
   expect(r).toMatchObject({completo:true,categoria:'otimo',pontuais:1,pagasAtrasadas:0,media:0,maximo:0,multas:'0.00'});
   expect(avaliarPontualidade147([p(1,1,{status:'pendente',aberto:'10.00'})],[],{provas:[],pendencias:[]},[],hoje)).toMatchObject({completo:false,categoria:'sem-historico',pontuais:null,media:null,maximo:null,multas:null});
 });
 it('reversão no ledger não classificada não pode manter quitação comprovada',()=>{
   const proof=h(),ms=[mov(proof),{...mov(proof),id:2,tipo:'saida',categoria:'estorno'}];
   expect(avaliarQuitacoes147([p()],historicoCoberto([p()],[proof],ms),ms,hoje).completo).toBe(false);
 });
 it('quitação de obrigação reaberta ou data futura não aprova',()=>{
   const proof=h(),reaberta=p(1,1,{status:'pendente',aberto:'1.00'});expect(avaliarQuitacoes147([reaberta],historicoCoberto([reaberta],[proof]),[mov(proof)],hoje).completo).toBe(false);
   const future=h(1,1,{quitacao:{data:'2026-12-16',vencimento:'2026-12-10'}});
   expect(avaliarQuitacoes147([p()],historicoCoberto([p()],[future]),[mov(future)],hoje).completo).toBe(false);
 });
 it('vencimento divergente não reconcilia automaticamente por status pago',()=>{
   const proof=h(1,1,{quitacao:{data:'2026-12-10',vencimento:'2026-12-09'}});
   expect(avaliarQuitacoes147([p()],historicoCoberto([p()],[proof]),[mov(proof)],hoje).completo).toBe(false);
 });
 it('atraso atual inclui obrigação fora da coorte e desconhecido não é zero',async()=>{
   const proof=h(),fx=fixture([p(),p(2,1,{dataVencimento:'2026-10-01',status:'pendente',aberto:'10.00'})],[proof]);
   const r=await ranking(fx.deps);expect(r.linhas[0].valores).toMatchObject({amostra:1,atrasadasAgora:1,classificacao:'Mau',pontuais:1});
   expect(Number(r.linhas[0].valores.atual)).toBeGreaterThan(30);
 });
 it('busca por contrato não esconde risco em outro contrato do mesmo cliente',async()=>{
   const proof=h(),fx=fixture([p(),p(2,1,{contratoId:22,dataVencimento:'2026-10-01',status:'pendente',aberto:'10.00'})],[proof]);
   const r=await ranking(fx.deps,{busca:'1'});expect(r.linhas[0].valores.classificacao).toBe('Mau');expect(r.linhas[0].valores.amostra).toBe(1);
 });
 it('canceladas, transferidas, arquivadas e futuras não viram pagamentos na amostra',async()=>{
   const proof=h(),fx=fixture([p(),p(2,1,{status:'cancelada'}),p(3,1,{status:'renovada'}),p(4,1,{arquivada:true}),p(5,1,{dataVencimento:'2026-12-20',status:'pendente',aberto:'10.00'})],[proof]);
   const r=await ranking(fx.deps);expect(r.linhas[0].valores).toMatchObject({amostra:1,pontuais:1,classificacao:'Ótimo'});
 });
});

describe('relatorios147: cobertura explícita e ordem causal adversariais',()=>{
 it('uma quitação isolada sem envelope de cobertura continua desconhecida, inclusive multas',()=>{
   const proof=h(),r=avaliarPontualidade147([p()],[p()],{provas:[proof],pendencias:[]},[mov(proof)],hoje);
   expect(r).toMatchObject({completo:false,categoria:'sem-historico',pontuais:null,pagasAtrasadas:null,percentual:null,media:null,maximo:null,multas:null});
 });
 it.each(['owner','generation','CID','ausente','familia','leitura','origem','cadeia','parcela','movimento','duplicada','operacaoUUID','protocolo','proofUUIDausente','proofFamiliaausente','opnaocoberta'])(
   'cobertura %s inválida não aprova evento terminal válido',modo=>{
     const proof=h(),historico=historicoCoberto([p()],[proof]),cobertura=historico.cobertura![0];
     switch(modo){
       case 'owner':historico.ownerId=42;break;
       case 'generation':historico.generation=4;break;
       case 'CID':cobertura.contratoId=2;break;
       case 'ausente':delete historico.cobertura;break;
       case 'familia':cobertura.familia='legado-nao-registrado';break;
       case 'leitura':cobertura.leituraIntegral=false;break;
       case 'origem':cobertura.origemComprovada=false;break;
       case 'cadeia':cobertura.cadeiaAteAtualComprovada=false;break;
       case 'parcela':cobertura.parcelaIds=[];break;
       case 'movimento':cobertura.transacaoIds=[];break;
       case 'duplicada':historico.cobertura!.push(structuredClone(cobertura));break;
       case 'operacaoUUID':cobertura.operacaoIds=['unsafe-ID'];break;
       case 'protocolo':proof.familia147='multimodal35';break;
       case 'proofUUIDausente':delete proof.operacaoId147;break;
       case 'proofFamiliaausente':delete proof.familia147;break;
       case 'opnaocoberta':proof.operacaoId147=uuidSintetico147(999);break;
     }
     const r=avaliarPontualidade147([p()],[p()],historico,[mov(proof)],hoje);
     expect(r.completo).toBe(false);expect(r.categoria).toBe('sem-historico');expect(r.percentual).toBeNull();expect(r.multas).toBeNull();
   },
 );
 it.each(['parcelaIds','transacaoIds','operacaoIds'] as const)('IDs duplicados em %s não comprovam cobertura',campo=>{
   const proof=h(),historico=historicoCoberto([p()],[proof]),cobertura=historico.cobertura![0];
   if(campo==='operacaoIds')cobertura.operacaoIds.push(cobertura.operacaoIds[0]);
   else cobertura[campo].push(cobertura[campo][0]);
   expect(avaliarQuitacoes147([p()],historico,[mov(proof)],hoje).completo).toBe(false);
 });
 it('operação posterior à única quitação terminal não é apagada por quitacao null',()=>{
   const terminal=h(),posterior=h(2,1,{parcelaId:1,quitacao:null});
   const hs=[terminal,posterior],ms=hs.map(mov),historico=historicoCoberto([p()],hs,ms);
   expect(historico.cobertura![0].operacaoIds).toEqual([terminal.operacaoId147,posterior.operacaoId147]);
   for(const provas of [hs,[posterior,terminal]]){
     const r=avaliarPontualidade147([p()],[p()],{...historico,provas},ms,hoje);
     expect(r).toMatchObject({completo:false,categoria:'sem-historico',pontuais:null,multas:null});
     expect(r.motivos.some(m=>/posterior à quitação/.test(m))).toBe(true);
   }
 });
 it('sem cobertura não libera multas por composição conhecida no serviço',async()=>{
   const {deps}=fixture([p()],[h()]);deps.provas=async()=>({provas:[h()],pendencias:[]});
   const r=await ranking(deps);expect(r.linhas[0].valores.multasPagas).toBeNull();expect(total(r,'multas')).toBeNull();
 });
 it('snapshot e detalhes são estáveis quando parcelas da mesma pessoa chegam reordenadas',async()=>{
   const ps=[p(2,1),p()],hs=[h(2,1),h()];
   const original=structuredClone(ps),a=await ranking(fixture(ps,hs).deps,{ordem:'nome'});
   const b=await ranking(fixture([...ps].reverse(),[...hs].reverse()).deps,{ordem:'nome',snapshotId:a.snapshotId});
   expect(a.snapshotId).toBe(b.snapshotId);expect(a.linhas).toEqual(b.linhas);expect(a.totais).toEqual(b.totais);
   expect(a.linhas[0].detalhes?.map(x=>x.id)).toEqual(['emprestimo:1','emprestimo:2']);expect(ps).toEqual(original);
 });
});

describe('relatorios147 filtros e totais antes da paginação',()=>{
 it('101 linhas atravessam exportação integral, guard de cardinalidade e Excel real sem corte100',async()=>{
   const ps=Array.from({length:101},(_,i)=>p(i+1,i+1)),hs=ps.map(x=>h(x.id,x.clienteId));
   const {deps}=fixture(ps,hs),r=await ranking(deps,{categoria:'otimo',limite:25,ordem:'nome'});
   expect(r.linhas).toHaveLength(25);expect(r.totalLinhas).toBe(101);
   const exported=await consultarRelatorios145(fonte,41,{...S,visao:'ranking-atraso',inicio:'2026-12-01',fim:hoje,categoria:'otimo',ordem:'nome',pagina:1,limite:100,snapshotId:r.snapshotId},true,deps);
   expect(exported.linhas).toHaveLength(101);expect(exported.totalLinhas).toBe(101);expect(exported.snapshotId).toBe(r.snapshotId);
   const {validarExportacao145,gerarExcel145}=await import('../../client/src/components/relatorios145/exportar145');
   expect(()=>validarExportacao145(exported,r.snapshotId)).not.toThrow();
   expect(()=>validarExportacao145({...exported,linhas:exported.linhas.slice(0,100)},r.snapshotId)).toThrow(/integral/);
   const workbook=await gerarExcel145(exported);
   expect(workbook.getWorksheet('Seleção integral')!.rowCount).toBe(102);
   expect(workbook.getWorksheet('Detalhamentos')!.rowCount).toBe(102);
   const bytes=await workbook.xlsx.writeBuffer();expect(bytes.byteLength).toBeGreaterThan(0);
 });
 it('categoria usa avaliação e muda totais/export integral com mesmo snapshot',async()=>{
   const ps=Array.from({length:30},(_,i)=>p(i+1,i+1)),hs=ps.map(x=>h(x.id,x.clienteId));
   ps.push(p(31,31,{status:'pendente',aberto:'10.00'}));
   const {deps}=fixture(ps,hs),r=await ranking(deps,{categoria:'otimo',limite:5,ordem:'melhores'});
   expect(r.totalLinhas).toBe(30);expect(r.linhas).toHaveLength(5);expect(total(r,'clientes')).toBe(30);expect(total(r,'parcelas')).toBe(30);expect(total(r,'semHistorico')).toBe(1);
   const exported=await consultarRelatorios145(fonte,41,{...S,visao:'ranking-atraso',inicio:'2026-12-01',fim:hoje,categoria:'otimo',ordem:'melhores',snapshotId:r.snapshotId},true,deps);
   expect(exported.linhas).toHaveLength(30);expect(exported.snapshotId).toBe(r.snapshotId);expect(exported.completo).toBe(false); // Multas dispensadas não foram classificadas.
   const unknown=await ranking(deps,{categoria:'sem-historico'});expect(unknown.totalLinhas).toBe(1);expect(total(unknown,'pontuais')).toBeNull();
 });
 it('bons pagadores só seleciona Bom/Ótimo comprovados; saldo/futuras não criam quitação',async()=>{
   const ps=[p(),p(2,1,{status:'pendente',aberto:'10.00',dataVencimento:'2026-12-20'}),p(3,2,{status:'pendente',aberto:'10.00'})],hs=[h()];
   const {deps}=fixture(ps,hs),r=await consultarRelatorios145(fonte,41,{...S,visao:'terminando',bonsPagadores:true,restantes:1},false,deps);
   expect(r.totalLinhas).toBe(1);expect(r.linhas[0].clienteId).toBe(1);expect(r.linhas[0].valores).toMatchObject({progresso:'1 / 2 com quitação comprovada',restantes:1,classificacao:'Ótimo',termino:'2026-12-20'});expect(total(r,'semHistorico')).toBe(1);
   const all=await consultarRelatorios145(fonte,41,{...S,visao:'terminando',bonsPagadores:false,restantes:1},false,deps);expect(all.totalLinhas).toBe(2);
 });
 it('último vencimento ignora transferida futura mas conserva nos detalhes',async()=>{
   const {deps}=fixture([p(),p(2,1,{status:'pendente',aberto:'10.00',dataVencimento:'2026-12-20'}),p(3,1,{status:'renovada',dataVencimento:'2030-01-01'})],[h()]);
   const r=await consultarRelatorios145(fonte,41,{...S,visao:'terminando'},false,deps);expect(r.linhas[0].valores.termino).toBe('2026-12-20');expect(r.linhas[0].detalhes).toHaveLength(3);
 });
 it('ordens têm desconhecidos no fim para métricas históricas e ID de desempate',()=>{
   const l=(id:number,classificacao:string,multasPagas:string|null,atual=0)=>({id:`cliente:${id}`,clienteId:id,valores:{cliente:'Mesmo nome',classificacao,multasPagas,atual,maximo:0}});
   const xs=[l(3,'Sem histórico completo',null,90),l(2,'Mau','2.00'),l(1,'Ótimo','10.00')];
   expect([...xs].sort((a,b)=>compararRanking147(a,b,'piores')).map(x=>x.clienteId)).toEqual([2,1,3]);
   expect([...xs].sort((a,b)=>compararRanking147(a,b,'melhores')).map(x=>x.clienteId)).toEqual([1,2,3]);
   expect([...xs].sort((a,b)=>compararRanking147(a,b,'mais-multa')).map(x=>x.clienteId)).toEqual([1,2,3]);
   expect([l(2,'Ótimo','0.00'),l(1,'Ótimo','0.00')].sort((a,b)=>compararRanking147(a,b,'nome')).map(x=>x.clienteId)).toEqual([1,2]);
 });
});
