import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { BarChart3, Download, RefreshCw, ArrowLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useEscopoPrivado145 } from '@/lib/useEscopoPrivado145';
import { CATALOGO145, consulta145, texto145, type Consulta145, type Resposta145, type Linha145, type Visao145 } from '../../../shared/relatorios145';
import { adicionarDiasRelatorio, hojeRelatorio } from '../../../shared/reporting';
import { baixarRelatorio145, validarExportacao145, campoRelatorio145, textoCampo145, percorrerLinhas145 } from '@/components/relatorios145/exportar145';
import { resultadoVisivel145, type ResultadoPrivado145 } from '@/components/relatorios145/estado145';

type Filtros145=Omit<Partial<Consulta145>,'ownerId'|'sessionScope'|'generation'|'visao'>;
function filtrosIniciais(visao:Visao145):Filtros145 {
  const hoje=hojeRelatorio(),permitidos=CATALOGO145.find(c=>c.visao===visao)!.filtros;
  return {...(permitidos.includes('inicio')?{inicio:`${hoje.slice(0,7)}-01`,fim:hoje}:{}),...(permitidos.includes('data')?{data:hoje}:{}),...(permitidos.includes('origem')?{origem:'emprestimo' as const}:{}),...(visao==='previsao'?{horizonte:30 as const,agrupamento:'dia' as const}:{}),...(visao==='terminando'?{restantes:5}:{}),...(visao==='cobranca'?{incluirAtrasados:true}:{})};
}
const nativeSelect='h-11 w-full rounded-md border border-input bg-background px-3 text-sm';
const quebraComposicao145={minWidth:0,maxWidth:'100%',overflowWrap:'anywhere' as const,whiteSpace:'pre-wrap' as const};
export function Composicao145({linhas,r,grupo=false}:{linhas:Linha145[];r:Resposta145;grupo?:boolean}){
  let registros:ReturnType<typeof percorrerLinhas145>;
  try{registros=percorrerLinhas145(linhas,grupo?'Agrupamentos':'Seleção integral');}
  catch{return <p role="alert">Composição inválida: referência cíclica. Atualize a leitura.</p>;}
  return <div className="space-y-3 pt-3 min-w-0" style={quebraComposicao145}>{registros.map(({linha:l,chave,nivel,paiId,posicao})=><section key={chave} className="rounded-lg border p-3 min-w-0" style={quebraComposicao145} aria-label={`${nivel===0?'Registro':'Detalhe'} ${posicao.join('.')}`}>
    <p className="text-xs font-medium">{nivel===0?(grupo?'Dados do grupo / evento':'Dados do registro'):`Detalhe ${posicao.join('.')} · nível ${nivel}`}</p>
    <dl className="mt-2 space-y-2 text-xs" style={quebraComposicao145}>
      <div><dt className="text-muted-foreground">ID da linha</dt><dd>{l.id}</dd></div>
      {paiId!==null&&<div><dt className="text-muted-foreground">ID do registro pai</dt><dd>{paiId}</dd></div>}
      {l.clienteId!==undefined&&<div><dt className="text-muted-foreground">Cliente vinculado (ID)</dt><dd>{l.clienteId}</dd></div>}
      {l.contratoId!==undefined&&<div><dt className="text-muted-foreground">Contrato vinculado (ID)</dt><dd>{l.contratoId}</dd></div>}
      {Object.entries(l.valores).map(([key,value])=>{const c=campoRelatorio145(r,key,grupo&&nivel===0,nivel>0);return <div key={key}><dt className="text-muted-foreground">{c.titulo}</dt><dd>{textoCampo145(value,c.tipo)}{(c.tipo==='data'||c.tipo==='moeda')&&value!==null&&<span className="text-muted-foreground"> (origem: {value})</span>}</dd></div>;})}
    </dl>
  </section>)}</div>;
}
function Tabela145({r}:{r:Resposta145}) {
  return <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b">{r.colunas.map(c=><th className="p-3 text-left whitespace-nowrap font-medium text-muted-foreground" key={c.chave}>{c.titulo}</th>)}<th className="p-3 text-left">Detalhes</th></tr></thead><tbody>{r.linhas.map(l=><LinhaTabela145 key={l.id} linha={l} r={r}/>)}</tbody></table></div>;
}
function LinhaTabela145({linha:l,r}:{linha:Linha145;r:Resposta145}) {
  return <tr className="border-b align-top hover:bg-muted/20">{r.colunas.map(c=><td className={`p-3 ${c.tipo==='moeda'?'whitespace-nowrap tabular-nums':''}`} key={c.chave}>{c.chave==='cliente'&&l.clienteId?<a className="text-primary underline-offset-4 hover:underline" href={`/clientes/${l.clienteId}`}>{texto145(l.valores[c.chave]??null,c.tipo)}</a>:c.chave==='contrato'&&l.contratoId?<a className="text-primary underline-offset-4 hover:underline" href={`/emprestimos/${l.contratoId}`}>{texto145(l.valores[c.chave]??null,c.tipo)}</a>:texto145(l.valores[c.chave]??null,c.tipo)}</td>)}<td className="p-3 min-w-44"><details className="min-w-0"><summary className="cursor-pointer text-primary">Ver composição</summary><Composicao145 linhas={[l]} r={r}/></details></td></tr>;
}

export default function Relatorios(){
  const escopo=useEscopoPrivado145('relatorios145');
  return <RelatoriosConteudo145 key={escopo.ownerKey} escopo={escopo}/>;
}

function RelatoriosConteudo145({escopo}:{escopo:ReturnType<typeof useEscopoPrivado145>}){
  const [location,navigate]=useLocation();
  const urlVisao=typeof window!=='undefined'?new URLSearchParams(window.location.search).get('visao'):null;
  const [visao,setVisao]=useState<Visao145|null>(CATALOGO145.some(c=>c.visao===urlVisao)?urlVisao as Visao145:null);
  const [filtros,setFiltros]=useState<Filtros145>(()=>filtrosIniciais(visao??'carteira'));
  const [r,setR]=useState<ResultadoPrivado145|null>(null),[carregando,setCarregando]=useState(false),[erro,setErro]=useState<string|null>(null),[exportando,setExportando]=useState(false);
  const seq=useRef(0),chave=JSON.stringify([escopo.scope,visao,filtros]),live=useRef(chave);live.current=chave;
  const exibivel=resultadoVisivel145(r,{epoch:escopo.epoch,key:chave,ownerId:escopo.scope.ownerId,generation:escopo.scope.generation,visao,ready:escopo.ready,vigente:escopo.vigente(),carregando,erro});
  useEffect(()=>{seq.current++;setR(null);setErro(null);setCarregando(false);setExportando(false);},[escopo.epoch]);
  useEffect(()=>{const value=new URLSearchParams(window.location.search).get('visao');if(value===null&&visao!==null){seq.current++;setVisao(null);setR(null);}else if(value&&CATALOGO145.some(c=>c.visao===value)&&value!==visao){seq.current++;setVisao(value as Visao145);setFiltros(filtrosIniciais(value as Visao145));setR(null);}},[location]);
  const alterar=(key:string,value:unknown)=>{seq.current++;setFiltros(f=>({...f,[key]:value}));setR(null);setErro(null);setCarregando(false);setExportando(false);};
  const abrir=(v:Visao145)=>{seq.current++;setVisao(v);setFiltros(filtrosIniciais(v));setR(null);setErro(null);setCarregando(false);setExportando(false);navigate(`/relatorios?visao=${v}`);};
  async function consultar(pagina=1,snapshotId?:string){
    if(!visao||!escopo.ready)return;
    const input=consulta145.safeParse({...escopo.scope,visao,...filtros,pagina,limite:25,...(snapshotId?{snapshotId}:{})});
    if(!input.success){setR(null);setErro(input.error.issues.map(x=>x.message).join(' '));return;}
    const id=++seq.current,k=live.current,ticket=escopo.ticket;setCarregando(true);setR(null);setErro(null);
    try{await escopo.conferir(ticket);const result=await escopo.ler(signal=>escopo.utils.client.relatorios145.consultar.query(input.data,{signal}),ticket);if(seq.current!==id||live.current!==k||!escopo.vigente(ticket))return;setR({epoch:ticket.epoch,key:k,result});}
    catch(e){if(seq.current===id&&live.current===k&&escopo.vigente(ticket))setErro(e instanceof Error?e.message:'Não foi possível confirmar a leitura.');}
    finally{if(seq.current===id&&live.current===k&&escopo.vigente(ticket))setCarregando(false);}
  }
  async function exportar(formato:'pdf'|'excel'){
    if(!exibivel||!visao||exportando)return;
    const snapshot=exibivel.snapshotId,k=live.current,ticket=escopo.ticket,id=seq.current;setExportando(true);
    try{
      await escopo.conferir(ticket);
      const result=await escopo.ler(signal=>escopo.utils.client.relatorios145.exportar.query({...escopo.scope,visao,...filtros,pagina:1,limite:100,snapshotId:snapshot},{signal}),ticket);
      validarExportacao145(result,snapshot);
      if(!escopo.vigente(ticket)||live.current!==k||seq.current!==id)return;
      // Revalidação de sessão ocorre antes de entregar arquivo com dados privados.
      await escopo.conferir(ticket);if(!escopo.vigente(ticket)||live.current!==k||seq.current!==id)return;
      await baixarRelatorio145(result,formato,()=>escopo.vigente(ticket)&&live.current===k&&seq.current===id);
    }catch(e){if(escopo.vigente(ticket)&&live.current===k)toast.error(e instanceof Error?e.message:'Não foi possível exportar.');}
    finally{if(seq.current===id&&live.current===k&&escopo.vigente(ticket))setExportando(false);}
  }
  const permitidos=visao?CATALOGO145.find(c=>c.visao===visao)!.filtros:[];
  function atalhos(tipo:'hoje'|'ontem'|'mes'|'anterior'|'ano'){
    const hoje=hojeRelatorio(),mes=`${hoje.slice(0,7)}-01`,fimAnterior=adicionarDiasRelatorio(mes,-1);
    const inicio=tipo==='hoje'?hoje:tipo==='ontem'?adicionarDiasRelatorio(hoje,-1):tipo==='mes'?mes:tipo==='anterior'?`${fimAnterior.slice(0,7)}-01`:`${hoje.slice(0,4)}-01-01`;
    const fim=tipo==='ontem'?inicio:tipo==='anterior'?fimAnterior:hoje;seq.current++;setFiltros(f=>({...f,inicio,fim}));setR(null);setErro(null);setCarregando(false);setExportando(false);
  }
  const selecionar=(key:string,label:string,options:{value:string;label:string}[],value=String(filtros[key as keyof Filtros145]??''))=><div key={key}><Label htmlFor={`r145-${key}`}>{label}</Label><select id={`r145-${key}`} className={nativeSelect} value={value} onChange={e=>alterar(key,['horizonte','restantes'].includes(key)?Number(e.target.value):e.target.value||undefined)}>{options.map(o=><option value={o.value} key={o.value}>{o.label}</option>)}</select></div>;

  if(!visao)return <div className="space-y-6 min-w-0 [&_input]:min-h-11 [&_select]:min-h-11 [&_button]:min-h-11 [&_summary]:min-h-11 [&_summary]:content-center [&_a]:inline-flex [&_a]:items-center [&_a]:min-h-11 [&_a]:min-w-11"><header><h1 className="cp-page143-title font-display text-3xl">RELATÓRIOS</h1><p className="text-sm text-muted-foreground mt-2">Carteira, recebimentos e resultados da sua operação, com filtros e detalhamento.</p></header><div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{CATALOGO145.map(c=><button key={c.visao} onClick={()=>abrir(c.visao)} className="rounded-xl border bg-card p-5 text-left hover:border-primary/50 hover:shadow-sm transition-all focus-visible:outline-primary"><div className="flex items-center gap-3"><span className="rounded-lg bg-primary/10 p-2 text-primary"><BarChart3 className="h-5 w-5"/></span><h2 className="font-medium flex-1">{c.titulo}</h2><ChevronRight className="w-4 h-4 text-muted-foreground"/></div><p className="mt-3 text-xs text-muted-foreground">Consultar filtros, totais e registros</p></button>)}</div></div>;
  return <div className="space-y-6 min-w-0 [&_input]:min-h-11 [&_select]:min-h-11 [&_button]:min-h-11 [&_summary]:min-h-11 [&_summary]:content-center [&_a]:inline-flex [&_a]:items-center [&_a]:min-h-11 [&_a]:min-w-11">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><Button variant="ghost" className="px-0 mb-2" onClick={()=>{seq.current++;setVisao(null);setR(null);navigate('/relatorios');}}><ArrowLeft className="w-4 h-4 mr-2"/>Todos os relatórios</Button><h1 className="cp-page143-title font-display text-2xl">{CATALOGO145.find(c=>c.visao===visao)!.titulo}</h1><p className="text-sm text-muted-foreground mt-1">Calendário civil de Brasília · leitura da empresa autenticada</p></div><div className="flex flex-wrap gap-2">{visao==='fechamento'&&<Button variant="outline" onClick={()=>navigate('/caixa/fechamento')}>Conferência diária</Button>}<Button variant="outline" onClick={()=>void exportar('pdf')} disabled={!exibivel?.exportavel||exportando}><Download className="h-4 w-4 mr-2"/>PDF</Button><Button variant="outline" onClick={()=>void exportar('excel')} disabled={!exibivel?.exportavel||exportando}><Download className="h-4 w-4 mr-2"/>Excel</Button></div></div>
    <Card><CardContent className="p-5 space-y-4"><div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {permitidos.includes('inicio')&&<><div><Label htmlFor="r145-inicio">Data inicial</Label><Input id="r145-inicio" type="date" value={filtros.inicio??''} onChange={e=>alterar('inicio',e.target.value)}/></div><div><Label htmlFor="r145-fim">Data final</Label><Input id="r145-fim" type="date" value={filtros.fim??''} onChange={e=>alterar('fim',e.target.value)}/></div></>}
      {permitidos.includes('data')&&<div><Label htmlFor="r145-data">Data</Label><Input id="r145-data" type="date" value={filtros.data??''} onChange={e=>alterar('data',e.target.value)}/></div>}
      {permitidos.includes('busca')&&<div><Label htmlFor="r145-busca">Cliente, documento ou contrato</Label><Input id="r145-busca" value={filtros.busca??''} onChange={e=>alterar('busca',e.target.value||undefined)} placeholder="Buscar na seleção"/></div>}
      {permitidos.includes('bairro')&&<div><Label htmlFor="r145-bairro">Bairro</Label><Input id="r145-bairro" value={filtros.bairro??''} onChange={e=>alterar('bairro',e.target.value||undefined)}/></div>}
      {permitidos.includes('modalidade')&&selecionar('modalidade','Frequência',[{value:'',label:'Todas'},...['diario','semanal','quinzenal','mensal','personalizado'].map(v=>({value:v,label:v.charAt(0).toUpperCase()+v.slice(1)}))])}
      {permitidos.includes('origem')&&selecionar('origem','Origem',[{value:'emprestimo',label:'Empréstimos'},{value:'venda',label:'Vendas'},{value:'tudo',label:'Tudo'}])}
      {permitidos.includes('horizonte')&&selecionar('horizonte','Horizonte',[7,15,30,60,90].map(v=>({value:String(v),label:`${v} dias`})))}
      {permitidos.includes('agrupamento')&&selecionar('agrupamento','Agrupar por',[{value:'dia',label:'Dia'},{value:'semana',label:'Semana'}])}
      {permitidos.includes('restantes')&&selecionar('restantes','Até quantas parcelas restantes',[1,2,3,4,5].map(v=>({value:String(v),label:String(v)})))}
      {permitidos.includes('bonsPagadores')&&<div><Label htmlFor="r145-bonsPagadores">Perfil de pagamento</Label><select id="r145-bonsPagadores" className={nativeSelect} aria-describedby="r147-regra-pagadores" value={filtros.bonsPagadores===true?'true':'false'} onChange={e=>alterar('bonsPagadores',e.target.value==='true')}><option value="false">Todos</option><option value="true">Somente bons pagadores</option></select></div>}
      {permitidos.includes('categoria')&&selecionar('categoria','Categoria do pagador',[{value:'todas',label:'Todas'},{value:'mau',label:'Mau'},{value:'atencao',label:'Atenção'},{value:'bom',label:'Bom'},{value:'otimo',label:'Ótimo'},{value:'sem-historico',label:'Sem histórico comprovado'}],filtros.categoria??'todas')}
      {permitidos.includes('faixa')&&selecionar('faixa','Faixa de atraso',[{value:'todas',label:'Todas'},{value:'1-7',label:'1–7 dias'},{value:'8-30',label:'8–30 dias'},{value:'31-60',label:'31–60 dias'},{value:'61+',label:'Acima de 60 dias'}],filtros.faixa??'todas')}
      {permitidos.includes('situacao')&&selecionar('situacao','Situação',[{value:'todas',label:'Todas'},{value:'vencido',label:'Vencido'},{value:'futuro',label:'A vencer'}],filtros.situacao??'todas')}
      {permitidos.includes('contaId')&&<div><Label htmlFor="r145-conta">Conta (ID opcional)</Label><Input id="r145-conta" type="number" min="1" value={filtros.contaId??''} onChange={e=>alterar('contaId',e.target.value?Number(e.target.value):undefined)}/></div>}
      {permitidos.includes('produtoId')&&<div><Label htmlFor="r145-produto">Produto (ID opcional)</Label><Input id="r145-produto" type="number" min="1" value={filtros.produtoId??''} onChange={e=>alterar('produtoId',e.target.value?Number(e.target.value):undefined)}/></div>}
      {permitidos.includes('ordem')&&selecionar('ordem','Ordenar',visao==='vendas'?[{value:'valor',label:'Maior valor'},{value:'quantidade',label:'Maior quantidade'}]:[{value:'piores',label:'Piores pagadores'},{value:'melhores',label:'Melhores pagadores'},{value:'mais-multa',label:'Maior multa'},{value:'maior-atraso',label:'Maior atraso atual'},{value:'nome',label:'Nome'}],filtros.ordem??(visao==='vendas'?'valor':'maior-atraso'))}
      {permitidos.includes('incluirAtrasados')&&<div><Label htmlFor="r145-mostrar">Mostrar</Label><select className={nativeSelect} id="r145-mostrar" value={filtros.incluirAtrasados===false?'hoje':'atrasados'} onChange={e=>alterar('incluirAtrasados',e.target.value==='atrasados')}><option value="atrasados">Data selecionada + atrasados</option><option value="hoje">Somente a data</option></select></div>}
    </div>{(permitidos.includes('categoria')||permitidos.includes('bonsPagadores'))&&<p id="r147-regra-pagadores" className="text-xs text-muted-foreground">Bons pagadores são apenas clientes com classificação Bom ou Ótimo comprovada. Clientes sem histórico ou com classificação desconhecida não são aprovados como bons pagadores. A classificação segue a regra versionada no servidor; estes filtros não alteram a pontuação (score) nem a lista de bloqueio (blacklist).</p>}<div className="flex flex-wrap justify-between gap-3"><div className="flex flex-wrap gap-2">{permitidos.includes('inicio')&&(['hoje','ontem','mes','anterior','ano'] as const).map((v,n)=><Button size="sm" variant="outline" key={v} onClick={()=>atalhos(v)}>{['Hoje','Ontem','Mês','Mês passado','Ano'][n]}</Button>)}</div><Button onClick={()=>void consultar()} disabled={!escopo.ready||carregando}><RefreshCw className={`h-4 w-4 mr-2 ${carregando?'animate-spin':''}`}/>{carregando?'Consultando…':'Consultar'}</Button></div></CardContent></Card>
    {!escopo.ready&&<p role={escopo.erro?'alert':'status'} className="text-sm text-muted-foreground">{escopo.erro?'Não foi possível confirmar a sessão. Recarregue para consultar.':'Confirmando acesso à empresa…'}</p>}
    {carregando&&<p role="status" className="text-sm text-muted-foreground">Lendo todas as páginas e conferindo vínculos…</p>}
    {erro&&<p role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">{erro}</p>}
    {exibivel&&<>
      {exibivel.status==='indisponivel'?<Card><CardContent className="p-5"><p role="alert" className="font-medium">Não foi possível confirmar esta leitura</p>{exibivel.pendencias.map(p=><p key={p} className="text-sm mt-2 text-muted-foreground">{p}</p>)}</CardContent></Card>:<>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">{exibivel.totais.map(t=><Card className="min-w-0" style={quebraComposicao145} key={t.chave}><CardContent className="p-5 min-w-0"><p className="text-xs text-muted-foreground">{t.titulo}</p><p className="font-display text-xl mt-2 tabular-nums">{texto145(t.valor,t.tipo)}</p>{t.motivo&&<p className="text-xs text-muted-foreground mt-2">{t.motivo}</p>}</CardContent></Card>)}</div>
        {exibivel.grupos.length>0&&<Card className="min-w-0"><CardHeader><CardTitle className="text-base">Agrupamentos</CardTitle></CardHeader><CardContent className="space-y-2 min-w-0" style={quebraComposicao145}><p className="text-xs text-muted-foreground">Grupos e detalhes são composição da leitura. Versões históricas e valores de referência não são totais adicionais; não os some à seleção.</p>{exibivel.grupos.map((g,i)=><details className="rounded-lg border p-3 min-w-0" key={JSON.stringify([i,g.id])}><summary className="cursor-pointer flex flex-wrap justify-between gap-3 min-w-0"><span className="min-w-0">{textoCampo145(g.valores.grupo??null)} · {g.valores.quantidade??'Não comprovado'} registros</span><span className="tabular-nums min-w-0">Referência: {texto145(g.valores.total??null,'moeda')}</span></summary><Composicao145 linhas={[g]} r={exibivel} grupo/></details>)}</CardContent></Card>}
        <Card><CardHeader><CardTitle className="text-base">Registros da seleção <span className="text-muted-foreground font-normal">({exibivel.totalLinhas})</span></CardTitle></CardHeader><CardContent>{exibivel.totalLinhas===0?<p className="text-sm text-muted-foreground">Nenhum registro encontrado nos filtros selecionados.</p>:<Tabela145 r={exibivel}/>}<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4"><p className="text-xs text-muted-foreground">Página {exibivel.pagina} · totais da seleção integral</p><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={exibivel.pagina<=1} onClick={()=>void consultar(exibivel.pagina-1,exibivel.snapshotId)}>Anterior</Button><Button size="sm" variant="outline" disabled={!exibivel.proximaPagina} onClick={()=>void consultar(exibivel.proximaPagina!,exibivel.snapshotId)}>Próxima</Button></div></div></CardContent></Card>
      </>}
      <Card><CardHeader><CardTitle className="text-base">Como ler</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground space-y-3"><p>{exibivel.baseTemporal}</p>{exibivel.comoLer.map(p=><p key={p}>{p}</p>)}{exibivel.status==='validado'&&exibivel.pendencias.map(p=><p key={p}>{p}</p>)}<p className="text-xs break-all">Referência: {exibivel.referencia} · Gerado: {exibivel.geradoEm}<br/>Leitura: {exibivel.snapshotId}</p></CardContent></Card>
    </>}
  </div>;
}
