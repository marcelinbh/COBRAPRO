import { afterEach, describe, expect, it, vi } from 'vitest';
import { baixarRelatorio145, gerarExcel145, validarExportacao145 } from './exportar145';
import type { Resposta145 } from '../../../../shared/relatorios145';

const relatorio=(ownerId=901):Resposta145=>({versao:145,ownerId,generation:0,visao:'carteira',titulo:'Carteira a receber',referencia:'2026-12-15',geradoEm:'2026-12-15T23:00:00.000Z',snapshotId:'a'.repeat(64),filtrosAplicados:{},status:'validado',completo:true,exportavel:true,baseTemporal:'Seleção atual.',comoLer:[],pendencias:[],colunas:[{chave:'saldo',titulo:'Saldo',tipo:'moeda'}],linhas:Array.from({length:26},(_,i)=>({id:`owner:${ownerId}:linha:${i+1}`,valores:{saldo:i===25?'100000000000000000000000000.00':'0.00'}})),totais:[],grupos:[],totalLinhas:26,pagina:1,limite:100,proximaPagina:null});
const deferred=<T>()=>{let resolve!:(x:T)=>void;const promise=new Promise<T>(r=>resolve=r);return {promise,resolve};};
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});

function saidaFake(){
  const blobs:Blob[]=[];const downloads:string[]=[];
  vi.spyOn(URL,'createObjectURL').mockImplementation(blob=>{blobs.push(blob as Blob);return `blob:offline:${blobs.length}`;});
  vi.spyOn(URL,'revokeObjectURL').mockImplementation(()=>{});
  const anchor={href:'',download:'',click(){downloads.push(this.download);},remove:vi.fn()};
  vi.stubGlobal('document',{createElement:vi.fn(()=>anchor),body:{appendChild:vi.fn()}});
  // Apenas a limpeza diferida é síncrona no teste; o compressor ExcelJS é real.
  vi.spyOn(globalThis,'setTimeout').mockImplementation(((fn:()=>void)=>{fn();return 0;}) as typeof setTimeout);
  return {blobs,downloads};
}

describe('APP146: guardas de exportação e ExcelJS real sem cache',()=>{
  it.each(['owner','session','generation','filtro','ticket'])('revogação por %s durante writeBuffer real concluído impede Blob/URL/download',async motivo=>{
    const ExcelJS=await import('exceljs'),prototype=Object.getPrototypeOf(new ExcelJS.Workbook().xlsx);
    const original=prototype.writeBuffer,pronto=deferred<number>(),liberar=deferred<void>();
    vi.spyOn(prototype,'writeBuffer').mockImplementation(async function(this:unknown,...args:unknown[]){
      const bytes=await original.apply(this,args);pronto.resolve(bytes.byteLength);await liberar.promise;return bytes;
    });
    const {blobs,downloads}=saidaFake();let identidade=`${motivo}:inicial`,validacoes=0;
    const trabalho=baixarRelatorio145(relatorio(),'excel',()=>{validacoes++;return identidade===`${motivo}:inicial`;});
    expect(await pronto.promise).toBeGreaterThan(1000);expect(blobs).toEqual([]);expect(downloads).toEqual([]);
    identidade=`${motivo}:revogado`;liberar.resolve();await trabalho;
    expect(validacoes).toBe(1);expect(URL.createObjectURL).not.toHaveBeenCalled();expect(document.createElement).not.toHaveBeenCalled();expect(blobs).toEqual([]);expect(downloads).toEqual([]);
  });
  it('controle positivo após liquidação real baixa XLSX reaberto com linha26 e carry26, e chamadas novas não reaproveitam owner anterior',async()=>{
    const {blobs,downloads}=saidaFake();
    await baixarRelatorio145(relatorio(901),'excel',()=>true);await baixarRelatorio145(relatorio(902),'excel',()=>true);
    expect(blobs).toHaveLength(2);expect(downloads).toHaveLength(2);expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
    const ExcelJS=await import('exceljs');
    for(let i=0;i<2;i++){
      expect(blobs[i].type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      const w=new ExcelJS.Workbook();await w.xlsx.load(await blobs[i].arrayBuffer());const ws=w.getWorksheet('Seleção integral')!;
      expect(ws.rowCount).toBe(27);expect(ws.getRow(27).getCell(1).value).toBe(`owner:${901+i}:linha:26`);expect(ws.getRow(27).getCell(2).value).toBe('100000000000000000000000000.00');expect(ws.getRow(27).getCell(2).numFmt).toBe('@');
    }
  });
  it('exports novos constroem workbooks distintos sem cache de resposta nem mutação do snapshot',async()=>{
    const r=relatorio(),before=JSON.stringify(r),a=await gerarExcel145(r),b=await gerarExcel145(r);expect(a).not.toBe(b);expect(a.getWorksheet('Seleção integral')).not.toBe(b.getWorksheet('Seleção integral'));expect(JSON.stringify(r)).toBe(before);
  });
  it('não aceita snapshots substituídos, fonte indisponível, flag revogada ou seleção paginada',()=>{
    const r=relatorio();expect(()=>validarExportacao145(r,r.snapshotId)).not.toThrow();
    for(const patch of [{snapshotId:'b'.repeat(64)},{status:'indisponivel' as const},{exportavel:false},{linhas:r.linhas.slice(0,25)}])expect(()=>validarExportacao145({...r,...patch},r.snapshotId)).toThrow('leitura integral mudou');
  });
});

describe('APP146 P2: cabeçalhos neutros de composição no XLSX real',()=>{
  it('Detalhamentos e Agrupamentos são simétricos para registro, autor, motivo e corte, inclusive omitidos',async()=>{
    const r=relatorio(),fechamento='2026-12-15T20:00:11.000Z',movimento='2026-12-15T20:00:01.000Z',omitido='2026-12-15T20:00:05.000Z',corte='2026-12-15T20:00:10.000Z';
    r.visao='fechamento';r.colunas=[{chave:'registro',titulo:'Fechamento registrado em',tipo:'texto'},{chave:'autor',titulo:'Autor do fechamento (ID)',tipo:'numero'},{chave:'motivo',titulo:'Justificativa da diferença',tipo:'texto'},{chave:'corte',titulo:'Corte preservado (ISO / UTC)',tipo:'texto'}];
    const detalhes=(prefixo:string)=>[
      {id:prefixo+':mov:11',valores:{registro:movimento,autor:902,motivo:'Motivo do movimento',corte,tipo:'entrada'}},
      {id:prefixo+':omitido:12',valores:{registro:omitido,autor:903,motivo:'Motivo do omitido',corte,tipo:'omitido'}},
    ];
    r.linhas=[{id:'conta:5',valores:{registro:fechamento,autor:901,motivo:'Justificativa da conta',corte},detalhes:detalhes('atual')}];r.totalLinhas=1;
    r.grupos=[{id:'evento:1',valores:{registro:fechamento,autor:901,motivo:'Motivo do evento',corte},detalhes:[{id:'historico:conta:5',valores:{registro:fechamento,autor:901,motivo:'Justificativa da conta',corte},detalhes:detalhes('historico')}]}];
    const before=JSON.stringify(r),w=await gerarExcel145(r),bytes=await w.xlsx.writeBuffer(),ExcelJS=await import('exceljs'),real=new ExcelJS.Workbook();await real.xlsx.load(bytes);
    const selection=real.getWorksheet('Seleção integral')!,det=real.getWorksheet('Detalhamentos')!,hist=real.getWorksheet('Agrupamentos')!;
    const headers=(ws:typeof det)=>ws.getRow(1).values as string[];
    const value=(ws:typeof det,row:number,title:string)=>{const column=headers(ws).indexOf(title);expect(column).toBeGreaterThan(0);return ws.getRow(row).getCell(column).value;};
    expect(value(selection,2,'Fechamento registrado em')).toBe(fechamento);
    expect(value(selection,2,'Autor do fechamento (ID)')).toBe(901);
    expect(value(selection,2,'Justificativa da diferença')).toBe('Justificativa da conta');
    expect(det.rowCount).toBe(3);expect(hist.rowCount).toBe(5);
    for(const ws of [det,hist]){
      for(const title of ['Registrado em (ISO / UTC)','Autor (ID)','Motivo / justificativa','Corte preservado (ISO / UTC)','Tipo (evento / conta / movimento)'])expect(headers(ws)).toContain(title);
      expect(headers(ws)).not.toContain('Fechamento registrado em');
      expect(headers(ws)).not.toContain('Autor do fechamento (ID)');
      ws.eachRow((row,n)=>{
        const id=String(row.getCell(1).value),om=id.includes(':omitido:');if(!om&&!id.includes(':mov:'))return;
        expect(value(ws,n,'Registrado em (ISO / UTC)')).toBe(om?omitido:movimento);
        expect(value(ws,n,'Autor (ID)')).toBe(om?903:902);
        expect(value(ws,n,'Motivo / justificativa')).toBe(om?'Motivo do omitido':'Motivo do movimento');
        expect(value(ws,n,'Corte preservado (ISO / UTC)')).toBe(corte);
        expect(value(ws,n,'Tipo (evento / conta / movimento)')).toBe(om?'omitido':'entrada');
      });
    }
    expect(headers(det)).toEqual(headers(hist));expect(JSON.stringify(r)).toBe(before);
  });
});
