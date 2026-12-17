import { TRPCError } from '@trpc/server';
import { CATALOGO145, consulta145, centavos145, decimal145, somar145, dias145, faixa145, periodoAnterior145, comparar145, type Consulta145, type Resposta145, type Linha145, type Indicador145, type Coluna145 } from '../../shared/relatorios145';
import { adicionarDiasRelatorio, hojeRelatorio } from '../../shared/reporting';
import { calcularSaldoAtualDecimal } from '../../shared/caixa';
import { hash145, lerBase145, lerCaixa145, lerProvas145, lerVendas145, lerFechamento145, validarFonteFechamento145, identidadeFechamento145, falha145, type FechamentoFonte145, type Fonte145, type Base145, type Caixa145, type ProvaEvento145 } from './relatorios145Fontes';
import type { Snapshot74 } from '../../shared/vendasFinanceiro73';
import type { Tombstone145 } from '../../shared/emprestimosExcluidos145';
import type { Fechamento146, Snapshot146 } from '../../shared/fechamento146';
import { avaliarQuitacoes147, avaliarPontualidade147, efetiva147, compararRanking147, REGRA_RANKING147 } from './relatorios147Avaliacao';
import type { Historico149 } from '../../shared/relatorios149';

type Leitura<T>={ok:true;dados:T}|{ok:false;motivo:string};
async function seguro<T>(fn:()=>Promise<T>):Promise<Leitura<T>> {try{return {ok:true,dados:await fn()};}catch{return {ok:false,motivo:'Fonte não confirmada. Atualize a consulta para tentar novamente.'};}}
/** Reconferência observável, não uma promessa de snapshot SQL/isolamento serializável. */
async function conferir145<T>(fn:()=>Promise<T>):Promise<T>{const a=await fn(),b=await fn();if(hash145(a)!==hash145(b))falha145('A fonte mudou durante a leitura. Atualize o relatório.');return b;}
export type Dependencias145={
  base?:(f:Fonte145,uid:number,hoje:string)=>Promise<Base145>;caixa?:(f:Fonte145,uid:number)=>Promise<Caixa145>;
  vendas?:(f:Fonte145,scope:{owner:number;sessionScope:string})=>Promise<Snapshot74[]>;
  provas?:typeof lerProvas145;
  marcadores?:(f:Fonte145,uid:number,generation:number)=>Promise<Tombstone145[]>;
  fechamento?:typeof lerFechamento145;
  agora?:()=>Date;
};
const moeda=(chave:string,titulo:string,valor:string|null,motivo?:string):Indicador145=>({chave,titulo,valor,tipo:'moeda',...(motivo?{motivo}:{})});
const numero=(chave:string,titulo:string,valor:number|null,motivo?:string):Indicador145=>({chave,titulo,valor,tipo:'numero',...(motivo?{motivo}:{})});
const col=(chave:string,titulo:string,tipo:Coluna145['tipo']='texto'):Coluna145=>({chave,titulo,tipo});
const linha=(id:string,valores:Linha145['valores'],extra:Partial<Linha145>={}):Linha145=>({id,valores,...extra});
const periodo=(d:string,i:Consulta145)=>d>=i.inicio!&&d<=i.fim!;
const sum=(xs:any[],key:string)=>somar145(xs.map(x=>x[key]));
function agrupar(xs:Linha145[],chave:string,valor:string):Linha145[]{const grupos=new Map<string,Linha145[]>();for(const x of xs){const k=String(x.valores[chave]??'Não informado');const g=grupos.get(k)??[];g.push(x);grupos.set(k,g);}return [...grupos].sort(([a],[b])=>a.localeCompare(b)).map(([k,g])=>linha(`grupo:${k}`,{grupo:k,quantidade:g.length,total:somar145(g.map(x=>x.valores[valor]))},{detalhes:g}));}
function filtrarBusca(texto:string,i:Consulta145){return !i.busca||texto.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().includes(i.busca.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase());}
const pendenciaComposicao='Capital, juros remuneratórios, multa e mora exigem alocação histórica comprovada. Componentes desconhecidos não são zero.';

export async function consultarRelatorios145(fonte:Fonte145|null,uid:number,entrada:unknown,exportar=false,deps:Dependencias145={}):Promise<Resposta145>{
  const parsed=consulta145.safeParse(entrada);if(!parsed.success)throw new TRPCError({code:'BAD_REQUEST',message:'Filtros inválidos para esta visão. Confira o período e os campos selecionados.'});
  const input=parsed.data;if(input.ownerId!==uid)throw new TRPCError({code:'FORBIDDEN',message:'Relatório indisponível para esta empresa.'});
  const agora=deps.agora?.()??new Date(),hoje=hojeRelatorio(agora);
  const i:Consulta145={...input,inicio:input.inicio??`${hoje.slice(0,7)}-01`,fim:input.fim??hoje};
  const permitidos=CATALOGO145.find(c=>c.visao===i.visao)!.filtros;
  const filtragem=Object.fromEntries(Object.entries(i).filter(([k,v])=>permitidos.includes(k)&&v!==undefined));
  const out:Resposta145={versao:145,ownerId:uid,generation:i.generation,visao:i.visao,titulo:CATALOGO145.find(c=>c.visao===i.visao)!.titulo,filtrosAplicados:filtragem,referencia:hoje,geradoEm:agora.toISOString(),snapshotId:'',status:'validado',completo:true,exportavel:true,baseTemporal:'Estado atual; calendário civil de Brasília.',comoLer:['Consulta somente leitura. Não registra pagamentos, renovações, perdas ou fechamento.','Totais calculados sobre toda a seleção, antes da paginação. Snapshot por conteúdo com reconferência das fontes; não é posição histórica da carteira.'],pendencias:[],colunas:[],linhas:[],totais:[],grupos:[],totalLinhas:0,pagina:i.pagina,limite:i.limite,proximaPagina:null};
  if(!fonte)throw new TRPCError({code:'SERVICE_UNAVAILABLE',message:'Fonte de relatórios indisponível.'});
  const precisaBase=!['vendas','fechamento','perdas'].includes(i.visao);
  const precisaCaixa=['recebimentos','emprestimos','previsao','cobranca','carteira','vencimentos','carteiras-comissoes','contador','ranking-atraso','terminando'].includes(i.visao);
  const precisaVendas=['vendas','contador','recebimentos','carteira','previsao','vencimentos','inadimplencia','cobranca'].includes(i.visao)&&i.origem!=='emprestimo';
  let fechamentoIdentidade:string|undefined;
  const lerFechamento=async()=>{const escopo={ownerId:uid,generation:i.generation,sessionScope:i.sessionScope,data:i.data??hoje};const r=await (deps.fechamento??lerFechamento145)(fonte,uid,escopo);validarFonteFechamento145(r,uid,escopo);return r;};
  const marcador=deps.marcadores??(async(f:Fonte145,owner:number,generation:number)=>{const {lerMarcadoresExclusoes145}=await import('./emprestimosExcluidos145');return lerMarcadoresExclusoes145(f,owner,undefined,generation);});
  const [b,c,v,t]=await Promise.all([
    precisaBase?seguro(()=>conferir145(()=> (deps.base??lerBase145)(fonte,uid,hoje))):null,
    precisaCaixa?seguro(()=>conferir145(()=> (deps.caixa??lerCaixa145)(fonte,uid))):null,
    precisaVendas?seguro(()=> (deps.vendas??lerVendas145)(fonte,{owner:uid,sessionScope:i.sessionScope})):null,
    seguro(()=>conferir145(()=>marcador(fonte,uid,i.generation))),
  ]);
  const indisponivel=(motivo:string)=>{out.status='indisponivel';out.completo=false;out.exportavel=false;out.pendencias.push(motivo);};
  if(!t.ok){indisponivel('Não foi possível confirmar os contratos excluídos da operação.');return finalizar145(out,i,uid,exportar);}
  const tombstones=t.dados,excluidos=new Set(tombstones.map(x=>x.contratoId)),parcelasExcluidas=new Set(tombstones.flatMap(x=>x.parcelaIds)),movsExcluidos=new Set(tombstones.flatMap(x=>x.transacaoIds));
  const base=b?.ok?b.dados:null,caixa=c?.ok?c.dados:null,vendas=v?.ok?v.dados:null;
  const erroBase=()=>{indisponivel('Carteira e vínculos efetivos51 não confirmados. Nenhum saldo foi calculado.');};
  const erroCaixa=()=>{indisponivel('Livro-caixa completo não confirmado. Nenhuma movimentação foi presumida.');};
  const detalhesPendentes=(p:string)=>{out.completo=false;if(!out.pendencias.includes(p))out.pendencias.push(p);};
  if(precisaVendas&&!vendas){if(i.origem==='venda'||i.origem==='tudo'||i.visao==='vendas'){indisponivel('Agenda e eventos de vendas73 não confirmados.');return finalizar145(out,i,uid,exportar);}detalhesPendentes('Cobertura desta seleção: empréstimos. Vendas73 não confirmadas; selecione a origem para exigir leitura comercial integral.');}
  const movimentosReais=caixa?.movimentos??[];
  const removido=(m:any)=>excluidos.has(m.contrato_id)||parcelasExcluidas.has(m.parcela_id)||movsExcluidos.has(m.id);
  const movimentos=movimentosReais.filter(m=>!removido(m));
  const omitidos=movimentosReais.filter(removido);
  if(caixa&&omitidos.length)out.comoLer.push(`Recorte operacional: ${omitidos.length} movimentos de contratos excluídos retirados; entradas ${sum(omitidos.filter(m=>m.tipo==='entrada'),'valor')}, saídas ${sum(omitidos.filter(m=>m.tipo==='saida'),'valor')}. Livro real preservado, sem estorno.`);
  const contratos=(base?.contratos??[]).filter(c=>!excluidos.has(c.id));
  const cm=new Map((base?.clientes??[]).map(c=>[c.id,c])),ct=new Map((base?.contratos??[]).map(c=>[c.id,c]));
  const contratoTexto=(c:any)=>`${cm.get(c.cliente_id)?.nome??''} ${cm.get(c.cliente_id)?.cpf_cnpj??''} ${c.id}`;
  const permitido=(c:any)=>!!c&&(!i.modalidade||c.modalidade===i.modalidade);
  const parcsEmp=(base?.parcelas??[]).filter(p=>!excluidos.has(p.contratoId)&&!parcelasExcluidas.has(p.id)&&permitido(ct.get(p.contratoId))&&filtrarBusca(`${p.clienteNome} ${cm.get(p.clienteId)?.cpf_cnpj??''} ${p.contratoId}`,i)).map(p=>({...p,origem:'emprestimo',original:decimal145(centavos145(p.valorOriginal??p.valor)),recebidoAlocado:null,ajustes:null}));
  const parcsVenda=(vendas??[]).flatMap(s=>s.recebiveis.map(r=>({id:`v${r.recebivel_id}`,contratoId:s.venda!.venda_id,clienteId:s.venda!.cliente_id,clienteNome:cm.get(s.venda!.cliente_id)?.nome??(s.venda!.cliente_id===null?'Consumidor não identificado':`Cliente #${s.venda!.cliente_id}`),modalidade:s.venda!.modalidade,numeroParcela:r.numero,status:centavos145(r.saldo_aberto)>0n?'aberta':'encerrada',dataVencimento:r.vencimento,aberto:r.saldo_aberto,origem:'venda',original:r.valor_original,recebidoAlocado:r.recebido_liquido,ajustes:somar145([r.saldo_renunciado,r.ajuste_devolucao]),bairro:null,endereco:null,arquivada:false}))).filter(p=>filtrarBusca(`${p.clienteNome} ${p.contratoId}`,i)&&(!i.modalidade||p.modalidade===i.modalidade));
  const parcelas:any[]=[...(i.origem==='venda'?[]:parcsEmp),...(i.origem==='emprestimo'?[]:parcsVenda)];
  const abertas=parcelas.filter(p=>!p.arquivada&&centavos145(p.aberto)>0n);
  const parcLinha=(p:any)=>linha(`${p.origem}:${p.id}`,{cliente:p.clienteNome,contrato:String(p.contratoId),parcela:p.numeroParcela,origem:p.origem==='venda'?'Venda':'Empréstimo',data:p.dataVencimento,dias:Math.max(0,dias145(p.dataVencimento,hoje)),bairro:p.bairro,endereco:p.endereco,saldo:p.aberto,original:p.original,recebido:p.recebidoAlocado,ajustes:p.ajustes,capital:null,juros:null,multa:null,mora:null,status:p.status},{contratoId:p.origem==='emprestimo'?p.contratoId:undefined,clienteId:p.clienteId??undefined});
  const colsParcela=[col('cliente','Cliente'),col('contrato','Contrato / venda'),col('parcela','Parcela','numero'),col('origem','Origem'),col('data','Vencimento','data'),col('dias','Dias vencidos','numero'),col('saldo','Saldo registrado','moeda')];
  let historico:Historico149|null=null;
  if(caixa&&['recebimentos','ranking-atraso','terminando','contador','carteiras-comissoes'].includes(i.visao)){
    const contexto=base?{generation:i.generation,contratos:base.contratos,parcelas:base.parcelas}:undefined;
    const h=await seguro(()=>conferir145(()=>(deps.provas??lerProvas145)(fonte,uid,movimentosReais,contexto)));
    if(h.ok&&(h.dados.ownerId===undefined||h.dados.ownerId===uid)&&(h.dados.generation===undefined||h.dados.generation===i.generation))historico=h.dados;else detalhesPendentes('Histórico de alocações não confirmado.');
    historico?.pendencias.forEach(detalhesPendentes);
  }
  const provas=new Map((historico?.provas??[]).map(p=>[p.transacaoId,p]));
  if(historico?.coberturaEventos149?.length)out.comoLer.push('Baixa integral legada auditada comprova o recebimento desde a âncora documental até o estado atual, não a origem da concessão. Capital e juros permanecem desconhecidos mesmo com valor_juros zero; multa e mora zero referem-se apenas ao evento exato. Quitação documental não aprova ranking nem histórico global.');
  const recebimentosSelecionados=(intervalo:Pick<Consulta145,'inicio'|'fim'>=i)=>movimentos.filter(m=>m.tipo==='entrada'&&(m.categoria==='pagamento_parcela'||m.categoria==='renovacao_juros')&&periodo(m.data_transacao,{...i,...intervalo})&&(!i.contaId||m.conta_caixa_id===i.contaId)&&(!i.modalidade||ct.get(m.contrato_id)?.modalidade===i.modalidade)&&(!i.busca||filtrarBusca(ct.has(m.contrato_id)?contratoTexto(ct.get(m.contrato_id)):`${m.contrato_id??''}`,i)));
  const totalComponente=(ms:typeof movimentos,key:'capital'|'juros'|'multa'|'mora'):string|null=>ms.length===0?historico&&!historico.pendencias.length?'0.00':null:ms.every(m=>provas.get(m.id)?.[key]!==null&&provas.get(m.id)?.[key]!==undefined)?somar145(ms.map(m=>provas.get(m.id)![key])):null;

  if(['cobranca','vencimentos','carteira','inadimplencia','previsao'].includes(i.visao)){
    if(i.origem!=='venda'&&!base){erroBase();return finalizar145(out,i,uid,exportar);}
    out.colunas=colsParcela;let ps=abertas;
    if(i.visao==='cobranca'){
      const data=i.data??hoje;ps=ps.filter(p=>(i.incluirAtrasados!==false?p.dataVencimento<=data:p.dataVencimento===data)&&(!i.bairro||(p.bairro??'').toLowerCase().includes(i.bairro.toLowerCase())));
      ps.sort((a,b)=>(a.bairro??'').localeCompare(b.bairro??'')||(a.endereco??'').localeCompare(b.endereco??'')||a.contratoId-b.contratoId||String(a.id).localeCompare(String(b.id)));
      out.colunas=[...colsParcela,col('bairro','Bairro'),col('endereco','Endereço')];
      out.totais=[numero('clientes','Clientes a visitar',new Set(ps.map(p=>p.clienteId===null?`v:${p.contratoId}`:p.clienteId)).size),numero('parcelas','Parcelas',ps.length),moeda('vence','Vence na data',sum(ps.filter(p=>p.dataVencimento===data),'aberto')),moeda('vencido','Saldo vencido',sum(ps.filter(p=>p.dataVencimento<data),'aberto')),moeda('cobrar','Saldo registrado a cobrar',sum(ps,'aberto')),moeda('recebido','Entrou no Caixa na data',caixa?sum(movimentos.filter(m=>m.tipo==='entrada'&&(m.categoria==='pagamento_parcela'||m.categoria==='renovacao_juros')&&m.data_transacao===data),'valor'):null,'Recebimentos de empréstimos por data efetiva; independente dos vencimentos da rota.')];
      out.comoLer.push('Rota ordenada por bairro e endereço; endereço ausente não retira a cobrança. O PDF inclui coluna para anotações, sem registrar pagamento.');
    }
    if(i.visao==='vencimentos'){
      const data=i.data??hoje;ps=parcelas.filter(p=>p.dataVencimento===data&&!p.arquivada);
      out.colunas=[...colsParcela,col('original','Agenda registrada','moeda'),col('recebido','Recebido alocado','moeda'),col('ajustes','Ajustes não monetários','moeda')];
      out.totais=[numero('parcelas','Parcelas na agenda',ps.length),moeda('agenda','Agenda registrada',sum(ps,'original')),moeda('pendente','Pendente residual atual',sum(ps,'aberto')),moeda('alocado','Recebido alocado às parcelas',ps.every(p=>p.recebidoAlocado!==null)?sum(ps,'recebidoAlocado'):null,'Ledger não contém alocação integral de todas as famílias.'),moeda('caixa','Recebimento no Caixa na data',caixa?sum(movimentos.filter(m=>m.tipo==='entrada'&&(m.categoria==='pagamento_parcela'||m.categoria==='renovacao_juros')&&m.data_transacao===data),'valor'):null)];
      out.comoLer.push('Antecipação pertence à parcela, não necessariamente ao Caixa da data. Renúncias/transferências não são pagamentos. Agenda menos recebido não é forçada a igualar pendente.');
    }
    if(i.visao==='carteira'){
      ps=ps.filter(p=>!i.situacao||i.situacao==='todas'||(i.situacao==='vencido'?p.dataVencimento<hoje:p.dataVencimento>=hoje));
      const total=sum(ps,'aberto'),atraso=sum(ps.filter(p=>p.dataVencimento<hoje),'aberto');
      out.totais=[moeda('aberto','Total aberto atual',total),moeda('atraso','Vencido',atraso),moeda('futuro','A vencer',sum(ps.filter(p=>p.dataVencimento>=hoje),'aberto')),numero('clientes','Clientes distintos',new Set(ps.map(p=>p.clienteId??`v:${p.contratoId}`)).size),{chave:'percentual',titulo:'Atraso / aberto da seleção',valor:centavos145(total)>0n?`${Number(centavos145(atraso)*10000n/centavos145(total))/100}%`:null,motivo:'Denominador: saldo aberto da mesma seleção.'},numero('novos','Novos contratos nos últimos 7 dias',contratos.filter(c=>permitido(c)&&filtrarBusca(contratoTexto(c),i)&&c.data_inicio>=adicionarDiasRelatorio(hoje,-6)&&c.data_inicio<=hoje).length)];
      out.comoLer.push('Meses agrupam o saldo aberto atual por vencimento. Não representam carteira histórica. Clientes por mês não são aditivos.');
    }
    if(i.visao==='inadimplencia'){
      ps=ps.filter(p=>p.dataVencimento<hoje&&(!i.faixa||i.faixa==='todas'||faixa145(dias145(p.dataVencimento,hoje))===i.faixa));
      out.totais=[numero('clientes','Clientes inadimplentes',new Set(ps.map(p=>p.clienteId??`v:${p.contratoId}`)).size),numero('parcelas','Parcelas vencidas',ps.length),moeda('saldo','Saldo residual registrado',sum(ps,'aberto')),moeda('capital','Principal residual',null,pendenciaComposicao),moeda('multa','Multa e mora até hoje',null,'A projeção51 comprova obrigação registrada, não nova cotação de encargos de todas as famílias.')];
      out.comoLer.push('Faixas por dias civis: 1–7, 8–30, 31–60 e acima de 60. Vencendo hoje não está atrasado. Parcial usa somente residual comprovado.');
    }
    if(i.visao==='previsao'){
      const fim=adicionarDiasRelatorio(hoje,(i.horizonte??30)-1);ps=ps.filter(p=>p.dataVencimento>=hoje&&p.dataVencimento<=fim);
      const previsto=sum(ps,'aberto');
      let saldo:string|null=null;
      if(caixa)saldo=somar145(caixa.contas.filter(c=>c.ativo).map(c=>calcularSaldoAtualDecimal(c.saldo,movimentos.filter(m=>m.conta_caixa_id===c.id&&m.data_transacao<=hoje).map(m=>({tipo:m.tipo as 'entrada'|'saida',valor:m.valor})))));
      out.totais=[moeda('previsto','Previsto contratual registrado',previsto),moeda('atraso','Atraso atual, fora da previsão',sum(abertas.filter(p=>p.dataVencimento<hoje),'aberto')),moeda('caixa','Caixa operacional projetado',saldo===null?null:somar145([saldo,previsto])),moeda('estimativa','Estimativa histórica',null,'Exige 30 parcelas com alocação completa e observação até vencimento +7 dias.')];
      out.comoLer.push(`Horizonte inclusivo: ${hoje} a ${fim}. Caixa projetado não desconta despesas futuras nem novas concessões. Antecipações já recebidas não reaparecem. Multas futuras não são previstas.`);
      detalhesPendentes('Estimativa histórica não calculada: cobertura completa das alocações de 90 dias ainda não confirmada.');
    }
    out.linhas=ps.map(parcLinha);
    if(i.visao==='carteira')out.grupos=agrupar(out.linhas.map(x=>({...x,valores:{...x.valores,mes:String(x.valores.data).slice(0,7)}})),'mes','saldo');
    if(i.visao==='previsao')out.grupos=agrupar(out.linhas.map(x=>({...x,valores:{...x.valores,grupo:i.agrupamento==='semana'?adicionarDiasRelatorio(hoje,Math.floor(dias145(hoje,String(x.valores.data))/7)*7):x.valores.data}})),'grupo','saldo');
    detalhesPendentes('Composição residual e encargos atualizados não têm cobertura integral na projeção registrada51; não são estimados pela taxa atual.');
  }
  else if(i.visao==='emprestimos'||i.visao==='terminando'){
    if(!base){erroBase();return finalizar145(out,i,uid,exportar);}
    let cs=contratos.filter(c=>c.status!=='cancelado'&&permitido(c)&&filtrarBusca(contratoTexto(c),i));
    if(i.visao==='emprestimos')cs=cs.filter(c=>periodo(c.data_inicio,i));
    else cs=cs.filter(c=>{const n=parcsEmp.filter(p=>p.contratoId===c.id&&efetiva147(p)&&centavos145(p.aberto)>0n).length;return n>0&&n<=(i.restantes??5);});
    // Bons pagadores avalia o cliente inteiro, não somente o contrato prestes
    // a terminar. O campo busca não recorta o universo de risco desse cliente.
    const universo=(base.parcelas??[]).filter(p=>!excluidos.has(p.contratoId)&&!parcelasExcluidas.has(p.id));
    const avaliacoes=new Map<number,ReturnType<typeof avaliarPontualidade147>>();
    if(i.visao==='terminando')for(const cid of new Set(cs.map(c=>c.cliente_id))){
      const ps=universo.filter(p=>p.clienteId===cid);
      avaliacoes.set(cid,avaliarPontualidade147(ps.filter(p=>p.dataVencimento<=hoje),ps,historico,caixa?movimentos:null,hoje));
    }
    const semHistorico=cs.filter(c=>!avaliacoes.get(c.cliente_id)?.completo).length;
    if(i.visao==='terminando'&&i.bonsPagadores)cs=cs.filter(c=>['bom','otimo'].includes(avaliacoes.get(c.cliente_id)!.categoria));
    cs.sort((a,b)=>String(cm.get(a.cliente_id)?.nome??'').localeCompare(String(cm.get(b.cliente_id)?.nome??''),'pt-BR')||a.id-b.id);
    out.baseTemporal=i.visao==='emprestimos'?'Data de início contratual (não data presumida de desembolso).':'Obrigações abertas efetivas atuais; canceladas e transferidas não contam como pagas.';
    out.colunas=[col('cliente','Cliente'),col('contrato','Contrato'),col('data','Início contratual','data'),col('modalidade','Frequência'),col('capital','Capital contratado','moeda'),col('liberado','Dinheiro novo no ledger','moeda'),col('transferido','Saldo transferido','moeda'),col('saldo','Aberto atual','moeda'),col('restantes','Parcelas restantes','numero'),col('progresso','Progresso por quitação comprovada'),col('termino','Último vencimento efetivo','data'),...(i.visao==='terminando'?[col('classificacao','Classificação do cliente')]:[]),col('status','Estado')];
    out.linhas=cs.map(c=>{
      const ps=parcsEmp.filter(p=>p.contratoId===c.id).sort((a,b)=>a.numeroParcela-b.numeroParcela||a.id-b.id),efetivas=ps.filter(efetiva147),ab=efetivas.filter(p=>centavos145(p.aberto)>0n);
      const prova=avaliarQuitacoes147(efetivas,historico,caixa?movimentos:null,hoje);
      if(i.visao==='terminando'&&!prova.completo)detalhesPendentes('Progresso histórico sem prova terminal integral nesta seleção; ausência de journal não significa zero quitações.');
      const liberacoes=caixa?movimentos.filter(m=>m.contrato_id===c.id&&m.tipo==='saida'&&m.categoria==='emprestimo_liberado'):null;
      return linha(`contrato:${c.id}`,{cliente:cm.get(c.cliente_id)?.nome??null,contrato:String(c.id),data:c.data_inicio,modalidade:c.modalidade,capital:decimal145(centavos145(c.valor_principal)),liberado:liberacoes?.length?sum(liberacoes,'valor'):null,transferido:null,saldo:sum(ab,'aberto'),restantes:ab.length,progresso:prova.completo?`${prova.quitacoes.size} / ${prova.universo} com quitação comprovada`:null,termino:efetivas.map(p=>p.dataVencimento).sort().at(-1)??null,...(i.visao==='terminando'?{classificacao:avaliacoes.get(c.cliente_id)?.classificacao??'Sem histórico completo'}:{}),status:c.status},{contratoId:c.id,clienteId:c.cliente_id,detalhes:ps.map(parcLinha)});
    });
    out.totais=[numero('contratos','Contratos da seleção',cs.length),moeda('capital','Capital contratado',sum(cs,'valor_principal')),moeda('liberado','Dinheiro novo liberado',out.linhas.every(l=>l.valores.liberado!==null)?somar145(out.linhas.map(l=>l.valores.liberado)):null,'Somente saídas com vínculo explícito; ausência não prova desembolso zero.'),moeda('transferido','Saldo transferido a sucessores',null,'Exige fonte autoritativa da origem/sucessão, não valor principal atual.')];
    detalhesPendentes('Juros contratados originais, saldo transferido e data de desembolso exigem snapshots de concessão; não inferidos por taxa atual.');
    if(i.visao==='terminando'){
      out.totais.push(numero('semHistorico','Candidatos sem classificação comprovada',semHistorico,'Contagem anterior ao filtro de bons pagadores; não é soma adicional à seleção.'));
      out.comoLer.push(`Bons pagadores: clientes Bom ou Ótimo pela regra ${REGRA_RANKING147}, com todos os vencimentos até hoje e toda a carteira operacional atual. Sem histórico não aprova o filtro; não altera score ou blacklist.`,`Progresso exige quitação terminal única por contrato e parcela. Último vencimento usa obrigações efetivas; canceladas e transferidas ficam somente nos detalhes.`);
    }
  }
  else if(i.visao==='ranking-atraso'){
    if(!base){erroBase();return finalizar145(out,i,uid,exportar);}
    const ps=parcsEmp.filter(p=>p.dataVencimento<=hoje&&periodo(p.dataVencimento,i)&&efetiva147(p));
    const universo=(base.parcelas??[]).filter(p=>!excluidos.has(p.contratoId)&&!parcelasExcluidas.has(p.id));
    const candidatos=[...new Set(ps.map(p=>p.clienteId))].map(cid=>{
      const xs=ps.filter(p=>p.clienteId===cid).sort((a,b)=>a.dataVencimento.localeCompare(b.dataVencimento)||a.contratoId-b.contratoId||a.id-b.id),atual=universo.filter(p=>p.clienteId===cid);
      const a=avaliarPontualidade147(xs,atual,historico,caixa?movimentos:null,hoje);
      return {categoria:a.categoria,linha:linha(`cliente:${cid}`,{cliente:cm.get(cid)?.nome??null,amostra:a.amostra,pontuais:a.pontuais,pagasAtrasadas:a.pagasAtrasadas,pontualidade:a.percentual===null?null:`${a.percentual.toFixed(1)}% (${a.pontuais}/${a.amostra})`,media:a.media,maximo:a.maximo,atual:a.atual,atrasadasAgora:a.atrasadasAgora,multasPagas:a.multas,multasDispensadas:null,classificacao:a.classificacao,cobertura:a.completo?'Quitações da amostra comprovadas':'Histórico incompleto',regra:a.regra},{clienteId:cid,detalhes:xs.map(parcLinha)})};
    });
    const selecionados=candidatos.filter(x=>!i.categoria||i.categoria==='todas'||x.categoria===i.categoria);
    out.colunas=[col('cliente','Cliente'),col('amostra','Parcelas avaliadas','numero'),col('pontuais','Quitações pontuais','numero'),col('pagasAtrasadas','Quitações atrasadas','numero'),col('pontualidade','Pontualidade'),col('media','Média de dias pagos em atraso','numero'),col('maximo','Máximo pago em atraso','numero'),col('atual','Maior atraso atual — carteira inteira','numero'),col('atrasadasAgora','Parcelas atrasadas agora — carteira inteira','numero'),col('multasPagas','Multas recebidas da amostra','moeda'),col('multasDispensadas','Multas dispensadas','moeda'),col('classificacao','Classificação'),col('cobertura','Cobertura histórica')];
    out.linhas=selecionados.map(x=>x.linha).sort((a,b)=>compararRanking147(a,b,i.ordem));
    const n=(key:string)=>out.linhas.every(l=>l.valores[key]!==null)?out.linhas.reduce((s,l)=>s+Number(l.valores[key]),0):null;
    const amostra=out.linhas.reduce((s,l)=>s+Number(l.valores.amostra),0),pontuais=n('pontuais');
    out.totais=[numero('clientes','Clientes avaliados',out.linhas.length),numero('parcelas','Parcelas vencidas da amostra',amostra),numero('pontuais','Quitações pontuais',pontuais),{chave:'pontualidade',titulo:'Pontualidade da seleção',valor:pontuais===null||!amostra?null:`${(pontuais/amostra*100).toFixed(1)}% (${pontuais}/${amostra})`},numero('atrasadasAgora','Parcelas atrasadas agora — carteira inteira',n('atrasadasAgora')),moeda('multas','Multas recebidas da amostra',out.linhas.every(l=>l.valores.multasPagas!==null)?somar145(out.linhas.map(l=>l.valores.multasPagas)):null),numero('semHistorico','Candidatos sem classificação comprovada',candidatos.filter(x=>x.categoria==='sem-historico').length,'Anterior ao filtro de categoria; não somar à seleção.')];
    out.comoLer.push(`Regra ${REGRA_RANKING147}: Mau se pontualidade <50% ou atraso atual/máximo pago >30 dias; Ótimo sem atraso passado/atual; Bom se ≥80%, média ≤3 e atual ≤3; Atenção nos demais. Sem prova completa não classificar. Renegociação isolada não define Mau; não modifica score ou blacklist.`,`Amostra por vencimento até hoje, dentro do período. Atraso atual considera toda a carteira operacional do cliente, mesmo fora do período e da busca por contrato. Categorias e totais são calculados antes da paginação. Multas usam somente eventos comprovados das parcelas da amostra, não cotação de hoje. Valores desconhecidos ficam no fim da ordenação por multa.`);
    detalhesPendentes('Multas dispensadas e famílias históricas sem adaptador não são presumidas. A leitura operacional pode ser exportada com os desconhecidos e as bases explícitas, mas não é atestado de histórico financeiro completo.');
  }
  else if(i.visao==='recebimentos'){
    if(!caixa){erroCaixa();return finalizar145(out,i,uid,exportar);}
    const ms=i.origem==='venda'?[]:recebimentosSelecionados();
    if((i.busca||i.modalidade)&&!base){erroBase();return finalizar145(out,i,uid,exportar);}
    out.baseTemporal='Data efetiva do evento no livro-caixa; registro técnico separado.';
    out.colunas=[col('data','Data efetiva','data'),col('registro','Registrado em (UTC/offset)'),col('cliente','Cliente'),col('contrato','Contrato / venda'),col('parcela','Parcela'),col('origem','Origem'),col('tipo','Evento'),col('capital','Capital devolvido','moeda'),col('juros','Juros remuneratórios','moeda'),col('multa','Multa','moeda'),col('mora','Mora','moeda'),col('valor','Valor do evento','moeda'),col('conta','Conta'),col('forma','Forma'),col('autor','Autor')];
    out.linhas=ms.map(m=>{const p=provas.get(m.id),c=ct.get(m.contrato_id);return linha(`caixa:${m.id}`,{data:m.data_transacao,registro:m.registradoEm,cliente:c?cm.get(c.cliente_id)?.nome??null:null,contrato:m.contrato_id===null?null:String(m.contrato_id),parcela:m.parcela_id===null?null:String(m.parcela_id),origem:'Empréstimo',tipo:p?.tipo??(m.categoria==='renovacao_juros'?'Renovação de juros':'Pagamento de parcela'),capital:p?.capital??null,juros:p?.juros??null,multa:p?.multa??null,mora:p?.mora??null,valor:decimal145(centavos145(m.valor)),conta:caixa.contas.find(c=>c.id===m.conta_caixa_id)?.nome??null,forma:null,autor:null},{contratoId:m.contrato_id??undefined,clienteId:c?.cliente_id});});
    if(i.origem!=='emprestimo'&&vendas){
      for(const s of vendas){const sale=s.venda!;if(i.modalidade&&sale.modalidade!==i.modalidade)continue;if(!filtrarBusca(`${cm.get(sale.cliente_id)?.nome??''} ${sale.venda_id}`,i))continue;
        for(const e of s.eventos.filter(e=>periodo(e.data,i)&&centavos145(e.efeitos.recebido)+centavos145(e.efeitos.estornado)+centavos145(e.efeitos.reembolsado)>0n)){
          const movs=movimentos.filter(m=>e.transacao_ids.includes(m.id)&&(!i.contaId||m.conta_caixa_id===i.contaId));if(i.contaId&&!movs.length)continue;
          if(movs.length!==e.transacao_ids.length&& !i.contaId){indisponivel('Evento comercial sem vínculo integral ao Caixa operacional.');continue;}
          const valor=decimal145(centavos145(e.efeitos.recebido)-centavos145(e.efeitos.estornado)-centavos145(e.efeitos.reembolsado));
          const valorMov=decimal145(movs.reduce((n,m)=>n+(m.tipo==='entrada'?1n:-1n)*centavos145(m.valor),0n));
          if(!i.contaId&&valor!==valorMov){indisponivel('Evento comercial e Caixa divergentes.');continue;}
          out.linhas.push(linha(`venda:${sale.venda_id}:evento:${e.evento_id}`,{data:e.data,registro:movs[0]?.registradoEm??null,cliente:cm.get(sale.cliente_id)?.nome??(sale.cliente_id===null?'Consumidor não identificado':`Cliente #${sale.cliente_id}`),contrato:String(sale.venda_id),parcela:null,origem:'Venda',tipo:e.comando==='emitir'?'Entrada de venda':e.comando,capital:null,juros:null,multa:null,mora:null,valor:i.contaId?valorMov:valor,conta:movs.map(m=>caixa.contas.find(c=>c.id===m.conta_caixa_id)?.nome??String(m.conta_caixa_id)).join(', '),forma:null,autor:null}));
        }
      }
    }
    out.linhas.sort((a,b)=>String(a.valores.data).localeCompare(String(b.valores.data))||a.id.localeCompare(b.id));
    const juros=totalComponente(ms,'juros'),prev=periodoAnterior145(i.inicio!,i.fim!),anteriores=i.origem==='venda'?[]:recebimentosSelecionados(prev);
    const comp=comparar145(juros,totalComponente(anteriores,'juros'));
    const positivos=out.linhas.filter(l=>centavos145(l.valores.valor)>=0n),negativos=out.linhas.filter(l=>centavos145(l.valores.valor)<0n);
    out.comoLer.push('O total cobre entradas de parcelas e renovações de juros de empréstimos e eventos comerciais73; estornos de empréstimos sem adaptador não integram esse total. Não é um líquido financeiro universal.');
    out.totais=[numero('pagamentos','Eventos da seleção',out.linhas.length),moeda('capital','Capital devolvido — empréstimos',totalComponente(ms,'capital')),moeda('juros','Juros remuneratórios — empréstimos',juros),moeda('multa','Multas recebidas — empréstimos',totalComponente(ms,'multa')),moeda('mora','Mora recebida — empréstimos',totalComponente(ms,'mora')),moeda('total','Total dos eventos cobertos',somar145(out.linhas.map(l=>l.valores.valor))),moeda('variacao','Variação dos juros comprovados',i.origem==='venda'?null:comp.diferenca,`${prev.inicio} a ${prev.fim}; ${comp.direcao??'Sem direção comprovada'}; ${comp.percentual===null?'Sem base percentual':comp.percentual+'%'}.`)];
    out.totais.push(moeda('bruto','Entradas dos eventos cobertos',somar145(positivos.map(l=>l.valores.valor))),moeda('reversoes','Estornos / reembolsos comerciais',somar145(negativos.map(l=>l.valores.valor))));
    out.grupos=agrupar(out.linhas,'data','valor');detalhesPendentes(pendenciaComposicao);detalhesPendentes('O ledger não registra forma nem autor. Estornos de empréstimos não possuem adaptador de classificação integral; total apresentado é de entradas pagamento_parcela, renovacao_juros e eventos73, não líquido universal de estornos.');
    out.comoLer.push('Renovação de juros recebe juros e encargos, sem devolver principal, quitar a obrigação ou gerar novo desembolso. Entrada de venda é evento próprio e não é adicionada novamente às parcelas. Juros comprovados não significam lucro. Comparação usa intervalo anterior contíguo de igual duração, com os mesmos filtros.');
  }
  else if(i.visao==='vendas'){
    if(!vendas){indisponivel('Fonte comercial73 não confirmada.');return finalizar145(out,i,uid,exportar);}
    const ss=vendas.filter(s=>periodo(s.venda!.data_emissao,i)&&(!i.produtoId||s.itens.some(p=>p.produto_id===i.produtoId))&&filtrarBusca(`${s.venda!.venda_id} ${s.itens.map(p=>p.produto_id).join(' ')}`,i));
    out.baseTemporal='Data de emissão comercial. Recebido e aberto representam o estado atual das vendas emitidas no período.';
    out.colunas=[col('contrato','Venda'),col('data','Emissão','data'),col('cliente','Cliente'),col('modalidade','Plano'),col('produtos','Produtos (IDs)'),col('unidades','Unidades vendidas','numero'),col('devolvidas','Unidades devolvidas','numero'),col('valor','Valor emitido','moeda'),col('entrada','Entrada líquida','moeda'),col('recebido','Recebido líquido','moeda'),col('pendente','Pendente atual','moeda'),col('estornado','Estornado','moeda'),col('reembolsado','Reembolsado','moeda'),col('devolucao','Ajuste de devolução','moeda'),col('status','Estado')];
    out.linhas=ss.map(s=>{const sale=s.venda!,t=sale.totais;return linha(`venda:${sale.venda_id}`,{contrato:String(sale.venda_id),data:sale.data_emissao,cliente:sale.cliente_id===null?'Consumidor não identificado':`Cliente #${sale.cliente_id}`,modalidade:sale.modalidade,produtos:s.itens.map(p=>String(p.produto_id)).join(', '),unidades:s.itens.reduce((n,p)=>n+p.quantidade,0),devolvidas:s.itens.reduce((n,p)=>n+p.quantidade_devolvida,0),valor:t.total_emitido,entrada:somar145(s.recebiveis.filter(r=>r.numero===0).map(r=>r.recebido_liquido)),recebido:t.recebido_liquido,pendente:t.saldo_aberto,estornado:t.estornado,reembolsado:t.reembolsado,devolucao:t.ajuste_devolucao,status:sale.estado},{detalhes:s.recebiveis.map(r=>linha(`recebivel:${r.recebivel_id}`,{parcela:r.numero,data:r.vencimento,original:r.valor_original,recebido:r.recebido_liquido,saldo:r.saldo_aberto,ajustes:somar145([r.saldo_renunciado,r.ajuste_devolucao])}))});});
    out.totais=[numero('vendas','Vendas',ss.length),numero('clientes','Clientes identificados',new Set(ss.map(s=>s.venda!.cliente_id).filter(x=>x!==null)).size),numero('unidades','Unidades vendidas',ss.flatMap(s=>s.itens).reduce((n,p)=>n+p.quantidade,0)),moeda('vendido','Valor emitido',somar145(ss.map(s=>s.venda!.totais.total_emitido))),moeda('recebido','Recebido líquido',somar145(ss.map(s=>s.venda!.totais.recebido_liquido))),moeda('pendente','Pendente atual',somar145(ss.map(s=>s.venda!.totais.saldo_aberto)))];
    const itens=ss.flatMap(s=>s.itens);out.grupos=[...new Set(itens.map(p=>p.produto_id))].map(pid=>{const xs=itens.filter(p=>p.produto_id===pid);return linha(`produto:${pid}`,{grupo:`Produto #${pid}`,quantidade:xs.reduce((n,p)=>n+p.quantidade,0),total:somar145(xs.map(p=>p.total))});}).sort((a,b)=>i.ordem==='quantidade'?Number(b.valores.quantidade)-Number(a.valores.quantidade):centavos145(a.valores.total)<centavos145(b.valores.total)?1:-1);
    out.comoLer.push('Entrada + agenda = preço dos itens, conforme regra73. Juros de financiamento não configurados. Produto filtra vendas que o contêm; totais são da venda inteira, sem rateio dos demais itens. Devoluções, reembolsos e estornos permanecem separados.');
  }
  else if(i.visao==='fechamento'){
    const leitura=await seguro(lerFechamento);
    if(!leitura.ok){indisponivel('Fechamento146 e livro-caixa integral não confirmados. Nenhuma contagem ou saldo foi presumido.');return finalizar145(out,i,uid,exportar);}
    fechamentoIdentidade=identidadeFechamento145(leitura.dados);
    preencherFechamento145(out,i,leitura.dados);
  }
  else if(i.visao==='carteiras-comissoes'||i.visao==='contador'){
    if(!caixa){erroCaixa();return finalizar145(out,i,uid,exportar);}
    const ms=movimentos.filter(m=>periodo(m.data_transacao,i)),recebidos=ms.filter(m=>m.tipo==='entrada'&&(m.categoria==='pagamento_parcela'||m.categoria==='renovacao_juros')),liberados=ms.filter(m=>m.tipo==='saida'&&m.categoria==='emprestimo_liberado');
    out.colunas=[col('data','Data efetiva','data'),col('conta','Conta'),col('categoria','Categoria registrada'),col('tipo','Direção'),col('valor','Valor','moeda')];
    out.linhas=ms.map(m=>linha(`caixa:${m.id}`,{data:m.data_transacao,conta:caixa.contas.find(c=>c.id===m.conta_caixa_id)?.nome??null,categoria:m.categoria,tipo:m.tipo,valor:decimal145(centavos145(m.valor))}));
    out.totais=[moeda('recebido','Recebimentos de empréstimos',sum(recebidos,'valor')),moeda('capital','Capital devolvido comprovado',totalComponente(recebidos,'capital')),moeda('juros','Juros remuneratórios comprovados',totalComponente(recebidos,'juros')),moeda('multa','Multas comprovadas',totalComponente(recebidos,'multa')),moeda('liberado','Saídas de concessão no Caixa',sum(liberados,'valor')),moeda('resultado','Resultado operacional',null,'Não calculado sem composição, despesas/categorias e perdas integralmente reconciliadas.')];
    if(i.visao==='carteiras-comissoes'){
      out.totais.push(moeda('aberto','Aberto atual — Principal',base?sum(abertas,'aberto'):null),moeda('atraso','Vencido atual — Principal',base?sum(abertas.filter(p=>p.dataVencimento<hoje),'aberto'):null),moeda('comissao','Comissão devida',null,'Regra de comissão sobre juros por carteira não configurada.'),moeda('apagar','Comissão a pagar',null,'Razão de comissão e repasses vinculados não configurados.'));
      out.grupos=[linha('principal',{grupo:'Principal',quantidade:base?new Set(abertas.map(p=>p.clienteId)).size:null,total:sum(recebidos,'valor')},{detalhes:out.linhas})];
      detalhesPendentes('Comissão por carteira não é comissão de cobrador sobre recebimento total nem comissão de indicação. Nenhuma regra é presumida.');
    }else{
      out.baseTemporal='Pacote operacional de conferência por data efetiva; não é apuração tributária.';
      out.grupos=agrupar(out.linhas,'categoria','valor');
      out.comoLer.push('Capital recuperado não é receita. IOF e regime tributário não configurados; nenhuma alíquota ou imposto é presumido.');
      detalhesPendentes('Perdas explícitas, agenda de competência comprovada, composição integral e resultado contábil não confirmados.');
      if(vendas)out.totais.push(moeda('vendas','Vendas emitidas no período',somar145(vendas.filter(s=>periodo(s.venda!.data_emissao,i)).map(s=>s.venda!.totais.total_emitido))));
    }
    detalhesPendentes(pendenciaComposicao);
  }
  else if(i.visao==='perdas'){
    indisponivel('Reconhecimento explícito de perda não possui fonte persistida na base atual. Cancelamento, arquivo e exclusão operacional não são prova de perda.');
    out.colunas=[col('data','Data efetiva','data'),col('contrato','Contrato'),col('capital','Principal irrecuperável','moeda'),col('juros','Juros renunciados','moeda'),col('motivo','Motivo')];
  }
  if(out.status==='validado'&&out.linhas.length===0)out.comoLer.push('Nenhum registro na seleção após leitura integral das fontes principais.');
  // Revalidar exclusões ao fim evita devolver dados retirados durante o trabalho.
  const [tFinal,fFinal]=await Promise.all([seguro(()=>marcador(fonte,uid,i.generation)),fechamentoIdentidade===undefined?null:seguro(lerFechamento)]);
  if(!tFinal.ok||hash145(tFinal.dados)!==hash145(tombstones)){out.linhas=[];out.totais=[];out.grupos=[];indisponivel('Exclusões operacionais mudaram durante a leitura. Atualize o relatório.');}
  if(fechamentoIdentidade!==undefined&&(!fFinal?.ok||identidadeFechamento145(fFinal.dados)!==fechamentoIdentidade))indisponivel('Estado ou histórico do fechamento mudou durante a leitura. Atualize o relatório.');
  return finalizar145(out,i,uid,exportar,fechamentoIdentidade,historico?.coberturaEventos149);
}

/** A seleção vigente vem do ÚLTIMO EVENTO, nunca da ordem de fechamentos.
 * Reabrir deixa somente a prévia atual nas linhas principais; snapshots e
 * declarações anteriores permanecem no histórico, sem recorte por tombstones atuais. */
function preencherFechamento145(out:Resposta145,i:Consulta145,{consulta:c,previa:p}:FechamentoFonte145):void{
  const ultimo=c.eventos.at(-1),vigente=ultimo?.tipo==='fechar'?c.fechamentos.find(f=>f.id===ultimo.fechamentoId):undefined;
  const s=vigente?.snapshot??p.snapshot;
  const selecionada=(a:Snapshot146['contas'][number])=>!i.contaId||a.contaId===i.contaId;
  const movimentosSnapshot=(snapshot:Snapshot146,contaId:number,prefixo:string):Linha145[]=>[
    ...snapshot.movimentos.filter(m=>m.contaId===contaId).map(m=>linha(`${prefixo}:mov:${m.id}`,{data:m.data,registro:m.registradoEm,categoria:m.categoria,tipo:m.tipo,valor:m.valor,contrato:m.contratoId,parcela:m.parcelaId,recorte:'Operacional preservado no snapshot'})),
    ...snapshot.omitidos.filter(m=>m.contaId===contaId).map(m=>linha(`${prefixo}:omitido:${m.id}`,{data:m.data,registro:m.registradoEm,categoria:m.categoria,tipo:m.tipo,valor:m.valor,contrato:m.contratoId,parcela:m.parcelaId,recorte:'Retirado da operação; livro real preservado'})),
  ];
  const contaLinha=(snapshot:Snapshot146,a:Snapshot146['contas'][number],f:Fechamento146|undefined,prefixo:string,situacao:string):Linha145=>{
    const contagem=f?.contagens.find(x=>x.contaId===a.contaId);
    return linha(`${prefixo}:conta:${a.contaId}`,{contaId:a.contaId,conta:a.nome,tipo:a.tipo,ativo:a.ativo?'Sim':'Não',saldoBase:a.saldoBase,inicial:a.abertura,entradas:a.entradas,saidas:a.saidas,final:a.esperado,realEsperado:a.realEsperado,omitidoLiquido:a.omitidoLiquido,conferido:contagem?.valor??null,diferenca:contagem?.diferenca??null,motivo:contagem?.motivo??null,situacao,fechamentoId:f?.id??null,versaoFechamento:f?.versao??null,autor:f?.autorId??null,registro:f?.registradoEm??null,corte:f?.corte??null,snapshotHash:f?.snapshotHash??p.snapshotHash,observacao:f?.observacao??null,motivoRetrospectivo:f?.motivoRetrospectivo??null},{detalhes:movimentosSnapshot(snapshot,a.contaId,prefixo)});
  };
  const rotulos={aberto:'Aberto — prévia operacional; não há fechamento concluído',reaberto:'Reaberto — prévia operacional; não há fechamento vigente',fechado:'Fechado — snapshot persistido',fechado_com_evento_posterior:'Fechado com evento posterior — snapshot persistido preservado'};
  const situacao=rotulos[c.situacao];
  out.colunas=[col('conta','Conta'),col('tipo','Tipo'),col('inicial','Saldo inicial operacional','moeda'),col('entradas','Entradas','moeda'),col('saidas','Saídas','moeda'),col('final','Saldo esperado operacional','moeda'),col('conferido','Contado / conferido declarado','moeda'),col('diferenca','Diferença declarada − esperado','moeda'),col('motivo','Justificativa da diferença'),col('situacao','Situação do dia'),col('versaoFechamento','Versão fechada vigente','numero'),col('autor','Autor do fechamento (ID)','numero'),col('registro','Fechamento registrado em'),col('observacao','Observação'),col('motivoRetrospectivo','Motivo retrospectivo'),col('snapshotHash','SHA256 do snapshot preservado')];
  out.linhas=s.contas.filter(selecionada).map(a=>contaLinha(s,a,vigente,vigente?`fechamento:${vigente.id}`:'previa',situacao));
  out.totais=[moeda('inicial','Inicial operacional da seleção',somar145(out.linhas.map(l=>l.valores.inicial))),moeda('entradas','Entradas da seleção',somar145(out.linhas.map(l=>l.valores.entradas))),moeda('saidas','Saídas da seleção',somar145(out.linhas.map(l=>l.valores.saidas))),moeda('final','Esperado operacional da seleção',somar145(out.linhas.map(l=>l.valores.final))),moeda('conferido','Contado / conferido da seleção',vigente?somar145(out.linhas.map(l=>l.valores.conferido)):null,'Somente declarações explícitas da versão vigente; reabertura não reaproveita contagem anterior.'),moeda('diferenca','Diferença da seleção',vigente?somar145(out.linhas.map(l=>l.valores.diferenca)):null),numero('versao','Última versão de evento do dia',c.versao),numero('versoesFechadas','Versões fechadas preservadas',c.fechamentos.length),numero('versoesReabertas','Versões reabertas preservadas',c.eventos.filter(e=>e.tipo==='reabrir').length),{chave:'situacao',titulo:'Situação do dia',valor:situacao},{chave:'ultimoEvento',titulo:'Último evento',valor:ultimo?.tipo??null},numero('autorUltimoEvento','Autor do último evento (ID)',ultimo?.autorId??null),{chave:'registroUltimoEvento',titulo:'Último evento registrado em',valor:ultimo?.registradoEm??null},{chave:'motivoUltimoEvento',titulo:'Motivo do último evento',valor:ultimo?.motivo??null}];
  out.grupos=c.eventos.map(e=>{
    const f=c.fechamentos.find(f=>f.id===e.fechamentoId)!;
    const reabertura=c.eventos.find(x=>x.tipo==='reabrir'&&x.fechamentoId===f.id);
    const estadoVersao=reabertura?'Reaberto — histórico preservado, não vigente':situacao;
    const contas=f.snapshot.contas.filter(selecionada);
    return linha(`evento:${e.id}`,{grupo:`Versão ${e.versao}: ${e.tipo}`,eventoId:e.id,tipo:e.tipo,versao:e.versao,fechamentoId:f.id,versaoFechamento:f.versao,situacao:estadoVersao,autor:e.autorId,registro:e.registradoEm,motivo:e.motivo,motivoReabertura:reabertura?.motivo??null,autorReabertura:reabertura?.autorId??null,registroReabertura:reabertura?.registradoEm??null,requestId:e.requestId,sessaoHistorica:e.sessionScope,snapshotHash:f.snapshotHash,corte:f.corte,observacao:f.observacao,motivoRetrospectivo:f.motivoRetrospectivo,quantidade:contas.length,total:somar145(contas.map(a=>a.esperado))},{detalhes:e.tipo==='fechar'?contas.map(a=>contaLinha(f.snapshot,a,f,`historico:${e.id}`,estadoVersao)):[]});
  });
  out.baseTemporal=vigente?`Fechamento146 persistido de ${c.data}, versão ${vigente.versao}. Situação atual: ${situacao}.`:`Prévia operacional146 de ${c.data}. ${situacao}. Contagens e diferenças desconhecidas.`;
  out.comoLer.push('Consulta às fontes146 de produção, somente leitura. Relatórios não fecha, não reabre e não ajusta dinheiro.','Saldo-base + movimentos operacionais anteriores = inicial; inicial + entradas − saídas = esperado. Diferença = contado declarado − esperado operacional. Transferências não são receita consolidada.','Cada versão fechada conserva seu universo de contas, movimentos, retiradas operacionais, corte e declarações originais. Tombstones atuais não reescrevem versões históricas.','A situação com evento posterior compara o conteúdo relevante até o dia na consulta146. Não há notificação proativa; a prévia viva nunca substitui o snapshot persistido.');
  if(!vigente)out.pendencias.push(c.situacao==='reaberto'?'Última versão foi reaberta. Contagens anteriores são somente históricas; não há fechamento vigente.':'Dia aberto sem histórico: não há fechamento concluído. Contagem/conferência e diferença não declaradas.');
}

function finalizar145(out:Resposta145,i:Consulta145,uid:number,exportar:boolean,fechamentoIdentidade?:string,coberturaEventos149?:Historico149['coberturaEventos149']):Resposta145{
  out.totalLinhas=out.linhas.length;
  if(out.status==='indisponivel'){out.exportavel=false;out.completo=false;out.linhas=[];out.totais=[];out.grupos=[];out.totalLinhas=0;}
  const {geradoEm:_,snapshotId:__,pagina:___,limite:____,proximaPagina:_____,...conteudo}=out;
  out.snapshotId=hash145({uid,generation:i.generation,sessionScope:i.sessionScope,conteudo,...(fechamentoIdentidade===undefined?{}:{fechamentoIdentidade}),...(coberturaEventos149?.length?{coberturaEventos149}:{})});
  if(i.snapshotId&&i.snapshotId!==out.snapshotId)throw new TRPCError({code:'CONFLICT',message:'A leitura mudou. Atualize o relatório antes de paginar ou exportar.'});
  if(exportar&&(!i.snapshotId||!out.exportavel))throw new TRPCError({code:'PRECONDITION_FAILED',message:'Exportação exige leitura integral validada e o snapshot da tela.'});
  out.proximaPagina=!exportar&&i.pagina*i.limite<out.totalLinhas?i.pagina+1:null;
  if(!exportar)out.linhas=out.linhas.slice((i.pagina-1)*i.limite,i.pagina*i.limite);
  return out;
}
