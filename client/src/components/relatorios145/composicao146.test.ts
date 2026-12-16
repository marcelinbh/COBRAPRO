import { afterEach, describe, expect, it, vi } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { campoRelatorio145, gerarExcel145, gerarPdf145, linhasExportacao145, percorrerLinhas145, registrosExportacao145, textoCampo145, validarExportacao145 } from './exportar145';
import { decimal145, somar145, centavos145, type Resposta145, type Linha145 } from '../../../../shared/relatorios145';

// Apenas a fronteira de acesso da página é isolada para SSR: a composição,
// travessia, React, jsPDF/autoTable e ExcelJS são as implementações reais.
vi.mock('@/lib/useEscopoPrivado145',()=>({useEscopoPrivado145:vi.fn()}));
import { Composicao145 } from '../../pages/Relatorios';

const instante='2026-12-15T20:00:11.000Z',corte='2026-12-15T20:00:10.000Z';
const uuid=(n:number)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const historico=`historico:${uuid(201)}`;
// 26 algarismos antes da vírgula, com carry além de Number.MAX_SAFE_INTEGER.
const enorme='99999999999999999999999999.99';
const carry=somar145([enorme,'0.01']);
function movimento(prefixo:string,id=11):Linha145{
  return {id:`${prefixo}:mov:${id}`,contratoId:7,clienteId:21,valores:{data:'2026-12-15',registro:'2026-12-15T20:00:01.000Z',categoria:'pagamento_parcela',tipo:'entrada',valor:'10.01',contrato:7,parcela:8,recorte:'Operacional preservado no snapshot'}};
}
function relatorio():Resposta145{
  const atual:Linha145={id:'previa:conta:5',valores:{contaId:5,conta:'Caixa preservado',tipo:'caixa',saldoBase:'100.00',inicial:'105.00',entradas:'13.01',saidas:'2.00',final:'116.01',realEsperado:'126.01',omitidoLiquido:'10.00',conferido:null,diferenca:null,motivo:null,registro:null,corte:null,snapshotHash:'a'.repeat(64),identificadorExterno:'12345678901234567890123456',campoNovo:'<script>alert(1)</script>'},detalhes:[movimento('previa'),movimento('previa',16)]};
  const conta:Linha145={id:`${historico}:conta:5`,valores:{...atual.valores,final:'113.01',conferido:'0.00',diferenca:'-113.01',motivo:'Zero explicitamente declarado',situacao:'Reaberto — histórico preservado, não vigente',registro:instante,corte,autor:901,snapshotHash:'c'.repeat(64),versaoFechamento:1,fechamentoId:uuid(1),observacao:'Observação original 1',motivoRetrospectivo:'Declaração retrospectiva documentada'},detalhes:[movimento(historico),{id:`${historico}:omitido:12`,valores:{valor:'10.00',recorte:'Retirado da operação; livro real preservado',registro:'2026-12-15T20:00:05.000Z',data:'2026-12-14'}}]};
  const grupo=(n:number,tipo:string):Linha145=>({id:`evento:${uuid(200+n)}`,valores:{grupo:`Versão ${n}: ${tipo}`,eventoId:uuid(200+n),tipo,versao:n,fechamentoId:uuid(1),versaoFechamento:1,situacao:'Reaberto — histórico preservado, não vigente',autor:901,registro:n===1?instante:'2026-12-15T20:00:12.000Z',motivo:n===1?'':'Reabertura para nova conferência',requestId:uuid(100+n),sessaoHistorica:(n===1?'a':'b').repeat(64),snapshotHash:'c'.repeat(64),corte,quantidade:1,total:'113.01'},detalhes:n===1?[conta]:[]});
  return {versao:145,ownerId:901,generation:0,visao:'fechamento',titulo:'Fechamento do dia',referencia:'2026-12-15',geradoEm:'2026-12-15T23:00:00.000Z',snapshotId:'d'.repeat(64),filtrosAplicados:{data:'2026-12-15',contaId:5},status:'validado',completo:true,exportavel:true,baseTemporal:'Reaberto — prévia operacional; não há fechamento vigente. Contagens e diferenças desconhecidas.',comoLer:['O fechamento conserva seu snapshot original.'],pendencias:['Contagens anteriores são somente históricas.'],colunas:[{chave:'conta',titulo:'Conta',tipo:'texto'},{chave:'final',titulo:'Saldo esperado operacional',tipo:'moeda'},{chave:'conferido',titulo:'Contado / conferido declarado',tipo:'moeda'},{chave:'diferenca',titulo:'Diferença declarada − esperado',tipo:'moeda'},{chave:'motivo',titulo:'Justificativa da diferença',tipo:'texto'},{chave:'autor',titulo:'Autor do fechamento (ID)',tipo:'numero'},{chave:'registro',titulo:'Fechamento registrado em',tipo:'texto'}],linhas:[atual],grupos:[grupo(1,'fechar'),grupo(2,'reabrir')],totais:[{chave:'final',titulo:'Esperado operacional da seleção',tipo:'moeda',valor:'116.01'},{chave:'conferido',titulo:'Contado / conferido da seleção',tipo:'moeda',valor:null}],totalLinhas:1,pagina:1,limite:100,proximaPagina:null};
}
function textoPdf(doc:Awaited<ReturnType<typeof gerarPdf145>>){
  // Extrai o PDF efetivamente serializado via Poppler; não inspeciona mocks,
  // strings do modelo ou apenas magic bytes. Nenhum PDF é gravado no disco.
  return execFileSync('/usr/bin/pdftotext',['-layout','-','-'],{input:Buffer.from(doc.output('arraybuffer')),encoding:'utf8',maxBuffer:16*1024*1024});
}
const compacto=(s:string)=>s.replace(/\s+/g,'');
async function reabrir(r:Resposta145){const w=await gerarExcel145(r),bytes=await w.xlsx.writeBuffer(),ExcelJS=await import('exceljs'),real=new ExcelJS.Workbook();await real.xlsx.load(bytes);return real;}
const cabecalhos=(ws:any)=>ws.getRow(1).values as string[];
const celula=(ws:any,row:number,titulo:string)=>ws.getRow(row).getCell(cabecalhos(ws).indexOf(titulo)).value;
const linhaId=(ws:any,id:string)=>{let n=0;ws.eachRow((row:any,i:number)=>{if(row.getCell(1).value===id)n=i;});expect(n).toBeGreaterThan(1);return n;};
afterEach(()=>vi.unstubAllGlobals());

describe('APP146: composição rotulada, recursiva e sem perda',()=>{
  it('traversal conserva ordem, seções, caminhos e identidades de cada ocorrência sem mutar a fonte',()=>{
    const r=relatorio(),before=JSON.stringify(r),xs=registrosExportacao145(r);
    expect(xs).toHaveLength(8);expect(linhasExportacao145(r)).toHaveLength(8);
    const mov=xs.find(x=>x.linha.id===`${historico}:mov:11`)!;
    expect(mov).toMatchObject({secao:'Agrupamentos',nivel:2,paiId:`${historico}:conta:5`,posicao:[1,1,1]});
    expect(mov.caminho).toEqual([r.grupos[0].id,`${historico}:conta:5`,`${historico}:mov:11`]);
    expect(JSON.stringify(r)).toBe(before);
  });
  it('identidades repetidas sob pais distintos não são deduplicadas nem geram chaves React iguais',()=>{
    const part: Linha145={id:'mesmo-id',valores:{valor:'0.00'}};
    const xs=percorrerLinhas145([{id:'pai-a',valores:{},detalhes:[part,part]},{id:'pai-b',valores:{},detalhes:[part]}],'Agrupamentos');
    expect(xs).toHaveLength(5);expect(new Set(xs.map(x=>x.chave)).size).toBe(5);expect(xs.filter(x=>x.linha===part)).toHaveLength(3);
    expect(xs[2].posicao).toEqual([1,2]);expect(xs[4].paiId).toBe('pai-b');
  });
  it('ciclo falha fechado sem suprimir ramos válidos ou travar por recursão',()=>{
    const a:Linha145={id:'a',valores:{}};a.detalhes=[a];
    expect(()=>percorrerLinhas145([a],'Agrupamentos')).toThrow('cíclica');
    vi.stubGlobal('React',React);
    expect(renderToStaticMarkup(React.createElement(Composicao145,{linhas:[a],r:relatorio(),grupo:true}))).toContain('Composição inválida');
  });
  it('percorre profundidade de 200 sem call stack recursiva, conservando a folha',()=>{
    const raiz:Linha145={id:'raiz',valores:{}};let cursor=raiz;
    for(let i=0;i<200;i++){const child:Linha145={id:`n${i}`,valores:{}};cursor.detalhes=[child];cursor=child;}
    const xs=percorrerLinhas145([raiz],'Agrupamentos');expect(xs).toHaveLength(201);expect(xs.at(-1)?.nivel).toBe(200);
  });
  it('usa tipos declarados e catálogo explícito; nunca adivinha moeda por conteúdo, ID ou chave financeira desconhecida',()=>{
    const r=relatorio();expect(campoRelatorio145(r,'saldoBase').tipo).toBe('moeda');expect(campoRelatorio145(r,'data').tipo).toBe('data');
    expect(campoRelatorio145(r,'saldoEstimadoImaginado').tipo).toBeUndefined();expect(campoRelatorio145(r,'identificadorExterno').tipo).toBeUndefined();
    expect(campoRelatorio145(r,'identificadorExterno').titulo).toBe('Identificador Externo');
    expect(textoCampo145(null,'moeda')).toBe('Não comprovado');expect(textoCampo145('0.00','moeda')).toBe('R$ 0,00');expect(textoCampo145('2026-12-14','data')).toBe('14/12/2026');
    expect(campoRelatorio145(r,'registro',true).titulo).toBe('Evento registrado em (ISO / UTC)');expect(campoRelatorio145(r,'motivo',true).titulo).toBe('Motivo do evento');
    r.colunas.push({chave:'saldoBase',titulo:'Texto explícito',tipo:'texto'});expect(campoRelatorio145(r,'saldoBase').tipo).toBe('texto');
  });
  it('UI real SSR do grupo reabrir com detalhes=[] contém seus próprios metadados rotulados e íntegros',()=>{
    vi.stubGlobal('React',React);const r=relatorio(),g=r.grupos[1];
    const html=renderToStaticMarkup(React.createElement(Composicao145,{linhas:[g],r,grupo:true}));
    for(const term of ['Motivo do evento','Reabertura para nova conferência','Autor do evento (ID)','901','Evento registrado em','2026-12-15T20:00:12.000Z','Pedido (request ID)',uuid(102),'Sessão histórica','b'.repeat(64)])expect(html).toContain(term);
    expect(html).toContain('overflow-wrap:anywhere');expect(html).toContain('min-width:0');expect(html).toContain('max-width:100%');
    expect(html).not.toMatch(/text-overflow|line-clamp|hidden|ellipsis/);
  });
  it('UI real de grupo→conta→movimentos mantém zero, null, datas, corte, hash e IDs extensos sem HTML executável',()=>{
    vi.stubGlobal('React',React);const r=relatorio();r.grupos[0].detalhes![0].valores.final=carry;r.grupos[0].detalhes![0].valores.semProva=null;
    const html=renderToStaticMarkup(React.createElement(Composicao145,{linhas:[r.grupos[0]],r,grupo:true}));
    for(const term of ['R$ 0,00','0.00','Não comprovado','Zero explicitamente declarado',instante,corte,'15/12/2026','2026-12-15','14/12/2026','Retirado da operação',`${historico}:mov:11`,'c'.repeat(64),carry,'12345678901234567890123456','ID do registro pai'])expect(html).toContain(term);
    expect(html).toContain('&lt;script&gt;');expect(html).not.toContain('<script>');
    expect(html).toContain('nível 2');expect(html).toContain('Versão do fechamento referenciado');expect(html).not.toContain('Versão fechada vigente');
  });
  it('carry com 26 dígitos permanece decimal exato além de Number e é formatado sem perda',()=>{
    expect(carry).toBe('100000000000000000000000000.00');expect(decimal145(centavos145(carry))).toBe(carry);
    expect(textoCampo145(carry,'moeda')).toBe('R$ 100.000.000.000.000.000.000.000.000,00');
  });
  it('preserva em fonte as guardas de sessão/ticket/seq e o atalho146, sem cache novo',()=>{
    const source=readFileSync(new URL('../../pages/Relatorios.tsx',import.meta.url),'utf8');
    expect(source).toContain("visao==='fechamento'&&<Button");expect(source).toContain("navigate('/caixa/fechamento')");
    expect(source).toContain('validarExportacao145(result,snapshot)');expect(source).toContain('await escopo.conferir(ticket);if(!escopo.vigente(ticket)||live.current!==k||seq.current!==id)return;');
    expect(source).toContain('()=>escopo.vigente(ticket)&&live.current===k&&seq.current===id');expect(source).not.toMatch(/localStorage|sessionStorage|indexedDB/);
  });
});

describe('APP146: PDF e XLSX efetivos, reabertos e sem falsos totais',()=>{
  it('PDF serializado e extraído conserva histórico zero, motivo, instantes, corte, movimentos e contexto',async()=>{
    const r=relatorio(),before=JSON.stringify(r),doc=await gerarPdf145(r),text=textoPdf(doc),flat=compacto(text);
    for(const term of ['Agrupamentos','Seleção integral','Zero explicitamente declarado',instante,corte,'Reabertura para nova conferência',uuid(102),'b'.repeat(64),`${historico}:mov:11`,`${historico}:omitido:12`,'0.00','R$ 0,00','Não comprovado','15/12/2026','2026-12-15','14/12/2026','Retirado da operação; livro real preservado','Caminho (IDs)','ID do pai','Valor de origem (exato, quando formatado)','não devem ser somados',r.snapshotId])expect(flat).toContain(compacto(term));
    expect(doc.getNumberOfPages()).toBeGreaterThan(2);expect(JSON.stringify(r)).toBe(before);
  });
  it('XLSX reaberto conserva descendentes em Agrupamentos e detalhe atual em seção própria, sem promover zero histórico',async()=>{
    const r=relatorio(),before=JSON.stringify(r),w=await reabrir(r),atual=w.getWorksheet('Seleção integral')!,hist=w.getWorksheet('Agrupamentos')!,det=w.getWorksheet('Detalhamentos')!;
    expect(w.worksheets.map(x=>x.name)).toEqual(['Resumo','Seleção integral','Detalhamentos','Agrupamentos','Bases e cobertura']);
    expect(atual.rowCount).toBe(2);expect(det.rowCount).toBe(3);expect(hist.rowCount).toBe(6);
    expect(celula(atual,2,'Contado / conferido declarado')).toBe('Não comprovado');expect(celula(atual,2,'Diferença declarada − esperado')).toBe('Não comprovado');
    const conta=linhaId(hist,`${historico}:conta:5`),mov=linhaId(hist,`${historico}:mov:11`),reaberto=linhaId(hist,r.grupos[1].id);
    expect(celula(hist,conta,'Contado / conferido declarado')).toBe('0.00');expect(celula(hist,conta,'Diferença declarada − esperado')).toBe('-113.01');
    expect(celula(hist,conta,'Motivo / justificativa')).toBe('Zero explicitamente declarado');expect(celula(hist,conta,'Registrado em (ISO / UTC)')).toBe(instante);expect(celula(hist,conta,'Corte preservado (ISO / UTC)')).toBe(corte);
    expect(celula(hist,mov,'ID do pai')).toBe(`${historico}:conta:5`);expect(celula(hist,mov,'Nível')).toBe(2);expect(celula(hist,mov,'Caminho (IDs)')).toBe(JSON.stringify([r.grupos[0].id,`${historico}:conta:5`,`${historico}:mov:11`]));
    expect(celula(hist,mov,'Valor')).toBe('10.01');expect(celula(hist,mov,'Data efetiva')).toBe('15/12/2026');expect(celula(hist,mov,'Cliente vinculado (ID)')).toBe(21);expect(celula(hist,mov,'Contrato vinculado (ID)')).toBe(7);
    expect(celula(hist,reaberto,'Motivo / justificativa')).toBe('Reabertura para nova conferência');expect(celula(hist,reaberto,'Sessão histórica')).toBe('b'.repeat(64));expect(celula(hist,reaberto,'Pedido (request ID)')).toBe(uuid(102));
    expect(celula(hist,reaberto,'Papel (não somar composição)')).toBe('Grupo / evento de referência');expect(celula(hist,mov,'Papel (não somar composição)')).toBe('Detalhe de composição (não somar)');
    expect(JSON.stringify(r)).toBe(before);
  });
  it('XLSX e PDF conservam seleção26, carry26 e campos com nomes colidentes, inclusive folha além do primeiro nível',async()=>{
    const r=relatorio();r.linhas=Array.from({length:26},(_,i)=>({id:`linha:${i+1}`,valores:{conta:`Conta ${i+1}`,final:i===25?carry:'0.00',conferido:null,id:'ID de origem',secao:'seção de origem',caminho:'caminho de origem'},detalhes:i===25?[{id:'filho26',valores:{valor:enorme},detalhes:[{id:'neto26',valores:{valor:carry}}]}]:[]}));r.totalLinhas=26;
    validarExportacao145(r,r.snapshotId);const w=await reabrir(r),ws=w.getWorksheet('Seleção integral')!,det=w.getWorksheet('Detalhamentos')!;
    expect(ws.rowCount).toBe(27);const linha=linhaId(ws,'linha:26');expect(celula(ws,linha,'Saldo esperado operacional')).toBe(carry);expect(celula(ws,linha,'Id')).toBe('ID de origem');expect(celula(ws,linha,'Secao')).toBe('seção de origem');expect(celula(ws,linha,'Caminho')).toBe('caminho de origem');expect(celula(ws,linha,'Seção')).toBe('Seleção integral');
    expect(celula(det,linhaId(det,'neto26'),'Valor')).toBe(carry);expect(celula(det,linhaId(det,'filho26'),'Valor')).toBe(enorme);
    const text=compacto(textoPdf(await gerarPdf145(r)));for(const term of ['linha:26','neto26',carry,enorme,'ID de origem','seção de origem','caminho de origem'])expect(text).toContain(compacto(term));
  },20000);
  it('preserva textos longos de motivos em células reais, sem limitar ao cabeçalho ou cortar ao virar página',async()=>{
    const r=relatorio(),longa=`INICIO146 ${'Conferência documentada com justificativa preservada. '.repeat(180)} FIM146`;
    r.grupos[1].valores.motivo=longa;const text=compacto(textoPdf(await gerarPdf145(r)));expect(text).toContain('INICIO146');expect(text).toContain('FIM146');expect(text.match(/Conferênciadocumentadacomjustificativapreservada\./g)).toHaveLength(180);
    const w=await reabrir(r),ws=w.getWorksheet('Agrupamentos')!;expect(celula(ws,linhaId(ws,r.grupos[1].id),'Motivo / justificativa')).toBe(longa);
  },20000);
});

describe('APP146 P2: registro e contexto de movimentos não são fechamento',()=>{
  function rotulos(){
    const r=relatorio(),atual=r.linhas[0],conta=r.grupos[0].detalhes![0];
    atual.valores={...atual.valores,registro:instante,corte,autor:901,motivo:'Justificativa exclusiva da conta'};
    const omitido:Linha145={id:'previa:omitido:12',valores:{registro:'2026-12-15T20:00:05.000Z',valor:'10.00',recorte:'Retirado da operação; livro real preservado'}};
    atual.detalhes!.push(omitido);
    for(const raiz of [atual,conta])for(const l of raiz.detalhes!){
      const omitido=l.id.includes(':omitido:');
      l.valores={...l.valores,autor:omitido?903:902,motivo:omitido?'Motivo exclusivo do omitido':'Motivo exclusivo do movimento',tipo:omitido?'omitido':'entrada',corte:'2026-12-15T20:00:09.000Z'};
    }
    return r;
  }
  it('rótulos contextuais não substituem tipos explícitos de r.colunas, inclusive no evento',()=>{
    const r=rotulos();
    for(const tipo of ['texto','numero','data','moeda'] as const)for(const chave of ['registro','autor','motivo','tipo','versaoFechamento']){
      r.colunas=[{chave,titulo:'Título explícito da seleção',tipo}];
      expect(campoRelatorio145(r,chave).tipo).toBe(tipo);
      expect(campoRelatorio145(r,chave,true).tipo).toBe(tipo);
      expect(campoRelatorio145(r,chave,false,true).tipo).toBe(tipo);
    }
    const original=rotulos();
    expect(campoRelatorio145(original,'registro').titulo).toBe('Fechamento registrado em');
    expect(campoRelatorio145(original,'registro',true).titulo).toBe('Evento registrado em (ISO / UTC)');
    expect(campoRelatorio145(original,'registro',false,true)).toMatchObject({titulo:'Registrado em (ISO / UTC)',tipo:'texto'});
    expect(campoRelatorio145(original,'autor',false,true)).toMatchObject({titulo:'Autor (ID)',tipo:'numero'});
    expect(campoRelatorio145(original,'motivo',false,true).titulo).toBe('Motivo / justificativa');
    expect(campoRelatorio145(original,'tipo',false,true).titulo).toBe('Tipo (evento / conta / movimento)');
    expect(campoRelatorio145(original,'corte',false,true).titulo).toBe('Corte preservado (ISO / UTC)');
  });
  it.each([false,true])('SSR real vincula rótulos neutros a movimentos e omitidos; grupo=%s',grupo=>{
    vi.stubGlobal('React',React);const r=rotulos(),before=JSON.stringify(r);
    const html=renderToStaticMarkup(React.createElement(Composicao145,{linhas:grupo?r.grupos:r.linhas,r,grupo}));
    const sections=html.match(/<section\b[\s\S]*?<\/section>/g)!;
    for(const raiz of grupo?r.grupos[0].detalhes!:r.linhas)for(const l of raiz.detalhes!){
      const section=sections.find(s=>s.includes(`<dd>${l.id}</dd>`))!;
      expect(section).toContain('Registrado em (ISO / UTC)</dt><dd>'+l.valores.registro);
      expect(section).not.toContain('Fechamento registrado em');
      expect(section).toContain('Autor (ID)</dt><dd>'+l.valores.autor);
      expect(section).toContain('Motivo / justificativa</dt><dd>'+l.valores.motivo);
      expect(section).toContain('Corte preservado (ISO / UTC)</dt><dd>'+l.valores.corte);
      expect(section).toContain('Tipo (evento / conta / movimento)</dt><dd>'+l.valores.tipo);
    }
    const root=sections[0];
    expect(root).toContain((grupo?'Evento registrado em (ISO / UTC)':'Fechamento registrado em')+'</dt><dd>'+instante);
    expect(JSON.stringify(r)).toBe(before);
  });
  it('PDF serializado/Poppler RAM associa registro neutro ao movimento e omitido em ambas as seções',async()=>{
    const r=rotulos(),before=JSON.stringify(r),text=compacto(textoPdf(await gerarPdf145(r)));
    const nodes=registrosExportacao145(r);
    for(let i=0;i<nodes.length;i++){
      const {linha:l,nivel,secao}=nodes[i];
      const start=text.indexOf('IDdalinha'+compacto(l.id));expect(start).toBeGreaterThanOrEqual(0);
      const end=i+1<nodes.length?text.indexOf('Seção'+compacto(nodes[i+1].secao),start):text.indexOf('Basesdaleitura',start);
      expect(end).toBeGreaterThan(start);const node=text.slice(start,end);
      if(nivel===0){expect(node).toContain(compacto((secao==='Agrupamentos'?'Evento registrado em (ISO / UTC)':'Fechamento registrado em')+' [registro] '+l.valores.registro));continue;}
      expect(node).toContain(compacto('Registrado em (ISO / UTC) [registro] '+l.valores.registro));
      expect(node).not.toContain('Fechamentoregistradoem');
      if(l.id.includes(':mov:')||l.id.includes(':omitido:')){
        expect(node).toContain(compacto('Autor (ID) [autor] '+l.valores.autor));
        expect(node).toContain(compacto('Motivo / justificativa [motivo] '+l.valores.motivo));
        expect(node).toContain(compacto('Corte preservado (ISO / UTC) [corte] '+l.valores.corte));
      }
    }
    expect(JSON.stringify(r)).toBe(before);
  });
});
