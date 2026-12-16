import { texto145, type Resposta145, type Linha145, type Coluna145, type Celula145 } from '../../../../shared/relatorios145';

// Tipos explícitos dos campos de composição145/146. Nunca inferir dinheiro pelo
// conteúdo numérico, nome parcial de chave ou grandeza de um identificador.
const camposComposicao145:Record<string,Omit<Coluna145,'chave'>>={
  grupo:{titulo:'Grupo'},quantidade:{titulo:'Quantidade de registros',tipo:'numero'},total:{titulo:'Valor de referência do grupo (não somar)',tipo:'moeda'},
  contaId:{titulo:'Conta (ID)',tipo:'numero'},ativo:{titulo:'Conta ativa'},
  saldoBase:{titulo:'Saldo-base preservado',tipo:'moeda'},realEsperado:{titulo:'Saldo esperado do livro real',tipo:'moeda'},omitidoLiquido:{titulo:'Líquido retirado da operação',tipo:'moeda'},
  saldo:{titulo:'Saldo',tipo:'moeda'},valor:{titulo:'Valor',tipo:'moeda'},original:{titulo:'Valor original',tipo:'moeda'},recebido:{titulo:'Valor recebido',tipo:'moeda'},ajustes:{titulo:'Ajustes',tipo:'moeda'},
  data:{titulo:'Data efetiva',tipo:'data'},registro:{titulo:'Registrado em (ISO / UTC)'},corte:{titulo:'Corte preservado (ISO / UTC)'},
  fechamentoId:{titulo:'Fechamento referenciado (ID)'},versaoFechamento:{titulo:'Versão do fechamento referenciado',tipo:'numero'},
  eventoId:{titulo:'Evento (ID)'},versao:{titulo:'Versão do evento',tipo:'numero'},requestId:{titulo:'Pedido (request ID)'},sessaoHistorica:{titulo:'Sessão histórica'},
  snapshotHash:{titulo:'SHA256 do snapshot preservado'},motivoReabertura:{titulo:'Motivo da reabertura'},autorReabertura:{titulo:'Autor da reabertura (ID)',tipo:'numero'},registroReabertura:{titulo:'Reabertura registrada em (ISO / UTC)'},
  motivoRetrospectivo:{titulo:'Motivo retrospectivo'},observacao:{titulo:'Observação'},recorte:{titulo:'Recorte do movimento'},categoria:{titulo:'Categoria'},
};
const rotulosComposicao145:Record<string,string>={autor:'Autor (ID)',registro:'Registrado em (ISO / UTC)',motivo:'Motivo / justificativa',tipo:'Tipo (evento / conta / movimento)'};
export function campoRelatorio145(r:Resposta145,chave:string,grupo=false,composicao=false):Coluna145{
  const evento:Record<string,Omit<Coluna145,'chave'>>={autor:{titulo:'Autor do evento (ID)',tipo:'numero'},registro:{titulo:'Evento registrado em (ISO / UTC)'},motivo:{titulo:'Motivo do evento'},tipo:{titulo:'Tipo de evento'}};
  const legivel=chave.replace(/([a-z\d])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' ');
  const definido=(grupo?evento[chave]:composicao&&rotulosComposicao145[chave]?{titulo:rotulosComposicao145[chave]}:undefined)??(chave==='versaoFechamento'?camposComposicao145[chave]:undefined);
  // Colunas da resposta são a fonte de tipos. As exceções são rótulos de
  // contexto: uma versão histórica não é uma "versão vigente".
  const coluna=r.colunas.find(c=>c.chave===chave);
  return {chave,...(coluna??definido??camposComposicao145[chave]??{titulo:legivel.charAt(0).toUpperCase()+legivel.slice(1)}),...(definido?{titulo:definido.titulo}:{})};
}
export function textoCampo145(valor:Celula145,tipo?:Coluna145['tipo']):string{
  return valor===''?'Texto vazio (informado)':texto145(valor,tipo);
}
export type RegistroExportacao145={linha:Linha145;secao:'Seleção integral'|'Agrupamentos';caminho:string[];posicao:number[];nivel:number;paiId:string|null;chave:string};
export function percorrerLinhas145(linhas:Linha145[],secao:RegistroExportacao145['secao']):RegistroExportacao145[]{
  const out:RegistroExportacao145[]=[];
  type Pendente={linha:Linha145;caminho:string[];posicao:number[];ancestrais:Set<Linha145>};
  const pilha:Pendente[]=linhas.map((linha,i)=>({linha,caminho:[],posicao:[i+1],ancestrais:new Set<Linha145>()})).reverse();
  while(pilha.length){
    const {linha,caminho,posicao,ancestrais}=pilha.pop()!;
    if(ancestrais.has(linha))throw Error('Composição cíclica: não é possível conservar a leitura integral.');
    const atual=[...caminho,linha.id],nivel=caminho.length;
    out.push({linha,secao,caminho:atual,posicao,nivel,paiId:caminho.at(-1)??null,chave:JSON.stringify([secao,posicao,atual])});
    const proximos=new Set(ancestrais);proximos.add(linha);
    for(let i=(linha.detalhes?.length??0)-1;i>=0;i--)pilha.push({linha:linha.detalhes![i],caminho:atual,posicao:[...posicao,i+1],ancestrais:proximos});
  }
  return out;
}
export function registrosExportacao145(r:Resposta145):RegistroExportacao145[]{
  return [...percorrerLinhas145(r.linhas,'Seleção integral'),...percorrerLinhas145(r.grupos,'Agrupamentos')];
}
export function linhasExportacao145(r:Resposta145):Linha145[]{return registrosExportacao145(r).map(x=>x.linha);}
export function validarExportacao145(r:Resposta145,snapshot:string){if(r.status!=='validado'||!r.exportavel||r.snapshotId!==snapshot||r.linhas.length!==r.totalLinhas)throw Error('A leitura integral mudou. Atualize o relatório.');}
const notaComposicao145='Seleção integral e Agrupamentos são seções distintas. Detalhes e versões podem repetir dados: composição e valores de referência não são totais adicionais e não devem ser somados. Somente os indicadores do Resumo representam totais da seleção.';
// Uma célula maior que a página não depende da divisão interna de autoTable.
// Partes preservam todos os caracteres, inclusive espaços e tokens sem quebra.
function partesPdf145(texto:string):string[]{
  const partes:string[]=[];
  while(texto.length>600){const frase=texto.lastIndexOf('. ',598),espaco=texto.lastIndexOf(' ',600),fim=frase>300?frase+2:espaco>300?espaco+1:600;partes.push(texto.slice(0,fim));texto=texto.slice(fim);}
  partes.push(texto);return partes;
}
export async function gerarPdf145(r:Resposta145){
  const registros=registrosExportacao145(r);
  const [{default:jsPDF},{default:autoTable}]=await Promise.all([import('jspdf'),import('jspdf-autotable')]);
  const doc=new jsPDF({orientation:'landscape'});
  doc.setFontSize(17);doc.text(`CobraPro | ${r.titulo}`,14,18);
  doc.setFontSize(8);doc.text(`Referência Brasília: ${r.referencia} | Gerado: ${r.geradoEm} | Empresa #${r.ownerId}`,14,25);
  // Cabeçalhos e bases também fluem por tabela para não sobrepor texto longo.
  autoTable(doc,{startY:31,body:[[r.baseTemporal],[notaComposicao145]],styles:{fontSize:8,overflow:'linebreak'}});
  const proximoY=()=>(doc as unknown as {lastAutoTable:{finalY:number}}).lastAutoTable.finalY+7;
  autoTable(doc,{startY:proximoY(),head:[['Indicador','Valor / base']],body:r.totais.map(t=>[t.titulo,`${texto145(t.valor,t.tipo)}${t.motivo?' — '+t.motivo:''}`]),styles:{fontSize:8}});
  // Uma tabela estreita por nó, em vez de dezenas de colunas heterogêneas:
  // identidades, caminhos e cada célula permanecem legíveis entre páginas.
  for(const registro of registros){
    const {linha:l,secao,nivel,caminho,posicao,paiId}=registro;
    const body:string[][]=[
      ['Seção',secao,''],['Papel',nivel===0?(secao==='Agrupamentos'?'Grupo / evento (referência, não somar)':'Registro da seleção'):'Detalhe de composição (não somar)',''],
      ['Posição / nível',`${posicao.join('.')} / ${nivel}`,''],['Caminho (IDs)',caminho.join(' > '),''],['ID da linha',l.id,''],['ID do pai',paiId??'Raiz da seção',''],
    ];
    if(l.clienteId!==undefined)body.push(['Cliente vinculado (ID)',String(l.clienteId),'']);
    if(l.contratoId!==undefined)body.push(['Contrato vinculado (ID)',String(l.contratoId),'']);
    for(const [key,value] of Object.entries(l.valores)){
      const campo=campoRelatorio145(r,key,secao==='Agrupamentos'&&nivel===0,nivel>0);
      const leitura=textoCampo145(value,campo.tipo),origem=value===null?'null (desconhecido)':String(value);
      body.push([`${campo.titulo} [${key}]`,leitura,origem===leitura?'':origem]);
    }
    if(r.visao==='cobranca'&&secao==='Seleção integral'&&nivel===0)body.push(['Anotação de rota','','']);
    const paginado=body.flatMap(([rotulo,leitura,origem])=>{
      const a=partesPdf145(leitura),b=partesPdf145(origem);
      return Array.from({length:Math.max(a.length,b.length)},(_,i)=>[i===0?rotulo:`${rotulo} (continuação ${i+1})`,a[i]??'',b[i]??'']);
    });
    autoTable(doc,{startY:proximoY(),head:[['Campo / contexto','Valor de leitura (exato se não formatado)','Valor de origem (exato, quando formatado)']],body:paginado,styles:{fontSize:8,overflow:'linebreak',cellPadding:2},columnStyles:{0:{cellWidth:68},1:{cellWidth:101},2:{cellWidth:100}},rowPageBreak:'avoid',margin:{left:14,right:14}});
  }
  doc.addPage();doc.setFontSize(10);doc.text('Bases da leitura',14,18);
  const notas=[`Filtros: ${JSON.stringify(r.filtrosAplicados)}`,`Snapshot: ${r.snapshotId}`,notaComposicao145,...r.comoLer,...r.pendencias];
  autoTable(doc,{startY:24,head:[['Como ler e cobertura']],body:notas.map(x=>[x]),styles:{fontSize:8,overflow:'linebreak'}});
  return doc;
}
export async function gerarExcel145(r:Resposta145){
  const registros=registrosExportacao145(r);
  const ExcelJS=await import('exceljs');const workbook=new ExcelJS.Workbook();
  workbook.creator='CobraPro';workbook.created=new Date(r.geradoEm);
  const resumo=workbook.addWorksheet('Resumo');resumo.columns=[{header:'Indicador',key:'indicador',width:48},{header:'Valor',key:'valor',width:28},{header:'Base / motivo',key:'motivo',width:90}];
  r.totais.forEach(t=>resumo.addRow({indicador:t.titulo,valor:t.valor===null?'Não comprovado':String(t.valor),motivo:t.motivo??''}));
  const criar=(nome:string,entradas:RegistroExportacao145[])=>{
    const ws=workbook.addWorksheet(nome),keys=new Set(r.colunas.map(c=>c.chave));for(const {linha:l} of entradas)for(const key of Object.keys(l.valores))keys.add(key);
    // Índices de células, não chaves de objeto, evitam colisão de campos da
    // fonte (id, secao, caminho...) com as colunas de identidade adicionadas.
    const colunas=[...keys].map(k=>campoRelatorio145(r,k,false,nome!=='Seleção integral'));
    ws.columns=[{header:'ID da linha',width:52},...colunas.map(c=>({header:c.titulo,width:c.tipo==='moeda'?28:38})),
      ...['Seção','Papel (não somar composição)','Caminho (IDs)','Posição na seção','Nível','ID do pai','Cliente vinculado (ID)','Contrato vinculado (ID)','Chaves dos campos (ordem das colunas)'].map(header=>({header,width:48}))];
    for(const {linha:l,secao,caminho,posicao,nivel,paiId} of entradas){
      const row=ws.addRow([l.id,...colunas.map(c=>{
        if(!Object.prototype.hasOwnProperty.call(l.valores,c.chave))return 'Campo ausente nesta linha';
        const v=l.valores[c.chave];return v===null?'Não comprovado':c.tipo==='moeda'?String(v):c.tipo==='data'?textoCampo145(v,c.tipo):v;
      }),secao,nivel===0?(secao==='Agrupamentos'?'Grupo / evento de referência':'Registro da seleção'):'Detalhe de composição (não somar)',JSON.stringify(caminho),posicao.join('.'),nivel,paiId??'',l.clienteId??'',l.contratoId??'',JSON.stringify(colunas.map(c=>c.chave))]);
      row.alignment={vertical:'top',wrapText:true};
      // Datas/instantes e dinheiro são texto, sem perda por float, timezone ou
      // notação científica; o valor exato em centavos não vira número Excel.
      colunas.forEach((c,i)=>{if(c.tipo==='moeda'||c.tipo==='data')row.getCell(i+2).numFmt='@';});
    }
    ws.views=[{state:'frozen',ySplit:1}];ws.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,ws.rowCount),column:ws.columnCount}};
    return ws;
  };
  criar('Seleção integral',registros.filter(x=>x.secao==='Seleção integral'&&x.nivel===0));
  criar('Detalhamentos',registros.filter(x=>x.secao==='Seleção integral'&&x.nivel>0));
  if(r.grupos.length)criar('Agrupamentos',registros.filter(x=>x.secao==='Agrupamentos'));
  const bases=workbook.addWorksheet('Bases e cobertura');bases.columns=[{header:'Descrição',key:'texto',width:130}];
  [`CobraPro — ${r.titulo}`,`Empresa #${r.ownerId}`,`Referência Brasília ${r.referencia}`,`Gerado ${r.geradoEm}`,`Snapshot ${r.snapshotId}`,r.baseTemporal,`Filtros ${JSON.stringify(r.filtrosAplicados)}`,...r.comoLer,...r.pendencias,notaComposicao145,'Valores monetários são decimais textuais exatos para preservar centavos; desconhecidos não são zero. Datas civis usam dia/mês/ano; instantes preservam o ISO/UTC recebido.'].forEach(texto=>bases.addRow({texto}));
  for(const ws of workbook.worksheets){ws.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}};ws.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF164E63'}};}
  return workbook;
}
export async function baixarRelatorio145(r:Resposta145,formato:'pdf'|'excel',vigente:()=>boolean=()=>true){
  const nome=`cobrapro-${r.visao}-${r.referencia}`;
  if(formato==='pdf'){const pdf=await gerarPdf145(r);if(vigente())pdf.save(`${nome}.pdf`);return;}
  const bytes=await (await gerarExcel145(r)).xlsx.writeBuffer();
  if(!vigente())return;
  const blob=new Blob([new Uint8Array(bytes)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=`${nome}.xlsx`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
