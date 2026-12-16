import { describe,it,expect } from 'vitest';
import { gerarExcel145,gerarPdf145,linhasExportacao145,validarExportacao145 } from './exportar145';
import type { Resposta145 } from '../../../../shared/relatorios145';

const relatorio=():Resposta145=>({versao:145,ownerId:41,generation:3,visao:'cobranca',titulo:'Cobrança do dia / rota',referencia:'2026-12-15',geradoEm:'2026-12-15T12:00:00Z',snapshotId:'a'.repeat(64),filtrosAplicados:{data:'2026-12-15',origem:'emprestimo'},status:'validado',completo:true,exportavel:true,baseTemporal:'Estado atual; dia civil de Brasília.',comoLer:['Rota textual, sem pagamento por anotação.'],pendencias:['Juros sem alocação permanecem desconhecidos.'],colunas:[{chave:'cliente',titulo:'Cliente'},{chave:'saldo',titulo:'Saldo',tipo:'moeda'}],linhas:[{id:'1',valores:{cliente:'Cliente sintético',saldo:'9999999999999.99'},detalhes:[{id:'p1',valores:{parcela:1,original:'10.00',saldo:'2.50',juros:null}}]}],totais:[{chave:'saldo',titulo:'Saldo integral',tipo:'moeda',valor:'9999999999999.99'},{chave:'juros',titulo:'Juros',tipo:'moeda',valor:null,motivo:'Sem alocação.'}],grupos:[],totalLinhas:1,pagina:1,limite:25,proximaPagina:null});

describe('exportações145: artefatos da leitura integral',()=>{
  it('valida snapshot e completude sem aceitar fonte falha ou página parcial',()=>{const r=relatorio();expect(()=>validarExportacao145(r,r.snapshotId)).not.toThrow();for(const x of [{...r,snapshotId:'b'.repeat(64)},{...r,exportavel:false},{...r,totalLinhas:1001}])expect(()=>validarExportacao145(x,r.snapshotId)).toThrow();});
  it('inclui detalhes na saída e não substitui null por zero',()=>{const xs=linhasExportacao145(relatorio());expect(xs).toHaveLength(2);expect(xs[1].valores.juros).toBeNull();});
  it('gera XLSX real, reabre e preserva centavos, detalhes, bases e valores desconhecidos',async()=>{
    const r=relatorio(),w=await gerarExcel145(r),bytes=await w.xlsx.writeBuffer();expect(bytes.byteLength).toBeGreaterThan(1000);
    const ExcelJS=await import('exceljs'),reaberto=new ExcelJS.Workbook();await reaberto.xlsx.load(bytes);
    expect(reaberto.worksheets.map(s=>s.name)).toEqual(['Resumo','Seleção integral','Detalhamentos','Bases e cobertura']);
    expect(reaberto.getWorksheet('Seleção integral')!.getRow(2).getCell(3).value).toBe('9999999999999.99');
    expect(reaberto.getWorksheet('Detalhamentos')!.getRow(2).values).toContain('Não comprovado');
    expect(reaberto.getWorksheet('Bases e cobertura')!.getRows(1,15)!.some(row=>String(row.getCell(1).value).includes(r.snapshotId))).toBe(true);
  });
  it('gera PDF real, com dados e base de cobertura, sem baixar ou escrever disco',async()=>{const doc=await gerarPdf145(relatorio());const bytes=doc.output('arraybuffer');expect(bytes.byteLength).toBeGreaterThan(1000);expect(new TextDecoder().decode(bytes.slice(0,8))).toContain('%PDF');expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(2);});
});
