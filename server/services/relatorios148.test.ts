import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { consultarRelatorios145, type Dependencias145 } from './relatorios145';
import { lerProvas145, type Caixa145, type Fonte145 } from './relatorios145Fontes';
import type { ContextoHistorico148 } from './relatorios148Fonte';
import { coberturaComprovadaSintetica147, coberturaDesconhecidaSintetica147, operacaoSintetica147, uuidSintetico147 } from './helperfixture147.testdata';
import { delegacaoSintetica149 } from './helperfixture149Gateway.testdata';

// RAM SINTÉTICA: exerce o módulo real e o formato0031, não atesta SQL/produção.
const uid=41,generation=3,regra='renovacao_juros_mensal_brt_v1';
const uuid=uuidSintetico147;
function selar(op:any){
  // Texto deliberadamente distinto do canonical51: somente bytes originais valem.
  op.payload_canonico147=JSON.stringify(op.payload,null,1);
  op.hash_payload=createHash('sha256').update(op.payload_canonico147,'utf8').digest('hex');
  op.auditoria.payload=structuredClone(op.payload);op.auditoria.resultado=structuredClone(op.resultado);op.auditoria.hashPayload=op.hash_payload;return op;
}
function fonte148(data:unknown|(()=>unknown)){
  const from=vi.fn(()=>{throw Error('SELECT proibido');});
  const rpc=vi.fn(async(name:string,args:Record<string,unknown>,_options?:{get?:boolean})=>{
    if(name==='rpc_relatorios_receipts149')return {data:delegacaoSintetica149(args),error:null};
    if(name!=='rpc_relatorios_historico148')throw Error('RPC inesperada');
    return {data:typeof data==='function'?data():structuredClone(data),error:null};
  });
  return {from,rpc,fonte:{from,rpc} as Fonte145};
}
function fixture(posterior=false){
  const contrato:any={id:1,user_id:uid,cliente_id:1,modalidade:'mensal',tipo_taxa:'mensal',status:'ativo',valor_principal:'100.00',total_contrato:'110.01',valor_parcela:'110.01',num_parcelas:1,numero_parcelas:1,conta_caixa_id:1,data_inicio:'2026-11-15',data_vencimento:'2026-12-15',dia_vencimento:15,contrato_origem_id:null};
  const b:any={id:1,user_id:uid,contrato_id:1,cliente_id:1,conta_caixa_id:1,numero:1,numero_parcela:1,status:'pendente',valor:'110.01',valor_original:'110.01',valor_juros:'10.01',valor_pago:'0.00',saldo_residual:'0.00',valor_multa:'0.00',multa_diaria_usada:'0.00',valor_desconto:'0.00',multa_manual:'0.00',data_pagamento:null,data_vencimento:'2026-12-15',observacoes:null};
  const origem={id:10,user_id:uid,contrato_id:1,parcela_id:null,conta_caixa_id:1,tipo:'saida',categoria:'emprestimo_liberado',valor:'100.00',data_transacao:'2026-11-15'};
  const perna={...origem,id:11,parcela_id:1,tipo:'entrada',categoria:'renovacao_juros',valor:'10.04',data_transacao:'2026-12-15'};
  const antes:any={contrato,parcelas:[b],ledger:[origem],historico:[{id:1,contrato_id:1,user_id:'41',tipo:'criacao'}],origem:{contrato_id:1,user_id:uid}};
  const depois=structuredClone(antes);Object.assign(depois.contrato,{num_parcelas:2,numero_parcelas:2,data_vencimento:'2027-01-15'});
  Object.assign(depois.parcelas[0],{status:'renovada',valor_pago:'10.04',saldo_residual:'100.00',valor_multa:'0.01',multa_diaria_usada:'0.02',data_pagamento:'2026-12-15'});
  depois.parcelas.push({...b,id:2,numero:2,numero_parcela:2,data_vencimento:'2027-01-15'});depois.ledger.push(perna);
  depois.historico.push({id:2,contrato_id:1,user_id:'41',tipo:'renovacao',valor_anterior:'0.00',valor_novo:'10.04'});
  const q:any={elegivel:true,contratoId:1,parcelaId:1,contaCaixaId:1,jurosEmbutidos:'10.01',multa:'0.01',mora:'0.02',totalExigido:'10.04',principalAntes:'100.00',principalDepois:'100.00',principalPago:'0.00',novoJuros:'10.01',novoTotal:'110.01',novoVencimento:'2027-01-15',vencimento:'2026-12-15',dataPagamento:'2026-12-15',estadoHash:'a'.repeat(64),cotacaoHash:'b'.repeat(64),regra};
  const resultado:any={success:true,repetida:false,operationId:uuid(31),contratoId:1,parcelaId:1,sucessoraId:2,transacaoCaixaId:'11',contaCaixaId:1,valorRecebido:'10.04',totalExigido:'10.04',jurosPagos:'10.01',multaPaga:'0.01',moraPaga:'0.02',principalPago:'0.00',principalAntes:'100.00',principalDepois:'100.00',status:'renovada',contratoStatus:'ativo',novoTotal:'110.01',novoJuros:'10.01',novoVencimento:'2027-01-15',dataPagamento:'2026-12-15',estadoHash:q.estadoHash,cotacaoHash:q.cotacaoHash,regra};
  const prova={operacao_id:uuid(31),user_id:uid,contrato_id:1,parcela_anterior_id:1,parcela_sucessora_id:2,transacao_id:11,principal_antes:'100.00',principal_depois:'100.00',principal_pago:'0.00',juros_pagos:'10.01',multa_paga:'0.01',mora_paga:'0.02',valor_recebido:'10.04',cotacao:structuredClone(q),perna_snapshot:structuredClone(perna),regra};
  const op:any=selar({id:uuid(31),user_id:uid,fonte:'renovacao_operacoes',family:null,concluida_em:'2026-12-15T12:00:00Z',payload:{userId:uid,contratoId:1,parcelaId:1,valorRecebido:'10.04',totalExigido:'10.04',dataPagamento:'2026-12-15',estadoHash:q.estadoHash,cotacaoHash:q.cotacaoHash,regra},resultado,auditoria:{antes,depois,cotacao:q,prova,historicoId:'2'}});
  const cobertura={...coberturaComprovadaSintetica147(1,[1,2],[10,11],[op.id]),familia:'prospectivo31'};
  const raw:any={versao:'historico148_v1',ownerId:uid,generation,contratos:[cobertura],operacoes:[op]};
  let terminal=depois;
  if(posterior){
    const fim=structuredClone(depois),m={...perna,id:12,parcela_id:2,categoria:'pagamento_parcela',valor:'110.01',data_transacao:'2027-01-15'};
    fim.contrato.status='quitado';Object.assign(fim.parcelas[1],{status:'paga',valor_pago:'110.01',data_pagamento:'2027-01-15'});fim.ledger.push(m);
    const receb=operacaoSintetica147({id:uuid(22)});receb.family='prospectivo_receber';receb.concluida_em='2027-01-15T12:00:00Z';
    receb.payload={contratoId:1,parcelaId:2,valorRecebido:'110.01',dataPagamento:'2027-01-15'};
    receb.resultado={operationId:receb.id,contratoId:1,parcelaId:2,transacaoCaixaId:'12',contaCaixaId:1,valorRecebido:'110.01',dataPagamento:'2027-01-15',status:'paga'};
    receb.auditoria={antes:structuredClone(depois),depois:fim,cotacao:{contratoId:1,parcelaId:2,dataPagamento:'2027-01-15',vencimento:'2027-01-15',multa:'0.00',mora:'0.00'}};
    raw.operacoes.unshift(selar(receb));cobertura.operacaoIds.push(receb.id);cobertura.transacaoIds.push(12);terminal=fim;
  }
  const contexto:ContextoHistorico148={generation,contratos:[structuredClone(terminal.contrato)],parcelas:terminal.parcelas.map((p:any)=>({id:p.id,contratoId:1,clienteId:1,clienteNome:'Pessoa sintética',numeroParcela:p.numero_parcela,status:p.status,statusFinanceiroOriginal:p.status,dataVencimento:p.data_vencimento,valor:p.valor,valorOriginal:p.valor_original,saldoResidual:p.saldo_residual,aberto:p.status==='pendente'?'110.01':'0.00'}))};
  const movimentos:Caixa145['movimentos']=terminal.ledger.map((m:any)=>({...m,dataTransacao:m.data_transacao,registradoEm:m.data_transacao+'T12:00:00Z'}));
  return {raw,contexto,movimentos,op};
}

const S={ownerId:uid,generation,sessionScope:'a'.repeat(64)};
const total=(r:any,k:string)=>r.totais.find((t:any)=>t.chave===k)?.valor;
function servico(posterior=false){
  const f=fixture(posterior),io=fonte148(f.raw);
  const deps:Dependencias145={
    base:async()=>({...f.contexto,clientes:[{id:1,user_id:uid,nome:'Pessoa sintética',cpf_cnpj:'01234567890'}]}),
    caixa:async()=>({movimentos:f.movimentos,contas:[{id:1,user_id:uid,nome:'Principal',tipo:'caixa',saldo:'0.00',ativo:true}]}),
    vendas:async()=>[],marcadores:async()=>[],provas:lerProvas145,agora:()=>new Date('2027-01-15T18:00:00Z'),
  };
  const consultar=(extra:any={},exportar=false)=>consultarRelatorios145(io.fonte,uid,{...S,visao:'recebimentos',origem:'emprestimo',inicio:'2026-12-15',fim:'2027-01-15',...extra},exportar,deps);
  return {...f,...io,deps,consultar};
}

describe('APP148 serviço145: entradas de empréstimos e prova real148',()=>{
  it('31 única conta uma vez em linhas/grupos/totais/bruto e não reaparece como concessão',async()=>{
    const f=servico(),r=await f.consultar();expect(r.status).toBe('validado');expect(r.totalLinhas).toBe(1);
    expect(r.linhas[0]).toMatchObject({id:'caixa:11',valores:{tipo:'Renovação de juros',capital:'0.00',juros:'10.01',multa:'0.01',mora:'0.02',valor:'10.04',origem:'Empréstimo'}});
    expect(r.grupos[0].valores).toMatchObject({grupo:'2026-12-15',quantidade:1,total:'10.04'});
    for(const [k,v] of Object.entries({pagamentos:1,capital:'0.00',juros:'10.01',multa:'0.01',mora:'0.02',total:'10.04',bruto:'10.04',reversoes:'0.00'}))expect(total(r,k)).toBe(v);
    expect(r.comoLer.join(' ')).toContain('sem devolver principal');expect(JSON.stringify(r)).not.toContain('perna_snapshot');
    const emprestimos=await consultarRelatorios145(f.fonte,uid,{...S,visao:'emprestimos',inicio:'2026-12-15',fim:'2027-01-15'},false,f.deps);
    expect(emprestimos.totalLinhas).toBe(0);expect(total(emprestimos,'capital')).toBe('0.00');
    expect(f.rpc).toHaveBeenCalledTimes(4);expect(f.from).not.toHaveBeenCalled();
    expect(f.rpc.mock.calls.map(c=>c[0])).toEqual(['rpc_relatorios_receipts149','rpc_relatorios_historico148','rpc_relatorios_receipts149','rpc_relatorios_historico148']);
    for(const [name,,options] of f.rpc.mock.calls){expect(['rpc_relatorios_receipts149','rpc_relatorios_historico148']).toContain(name);expect(options).toEqual({get:true});}
  });
  it('31 +22 posterior conserva duas pernas e não duplica principal; ranking147 continua conservador',async()=>{
    const f=servico(true),r=await f.consultar();expect(r.linhas.map(l=>l.id)).toEqual(['caixa:11','caixa:12']);
    expect(total(r,'pagamentos')).toBe(2);expect(total(r,'capital')).toBe('100.00');expect(total(r,'juros')).toBe('20.02');expect(total(r,'total')).toBe('120.05');expect(total(r,'bruto')).toBe('120.05');
    expect(r.grupos.map(g=>g.valores.total)).toEqual(['10.04','110.01']);
    const ranking=await consultarRelatorios145(f.fonte,uid,{...S,visao:'ranking-atraso',inicio:'2026-12-01',fim:'2027-01-15'},false,f.deps);
    expect(ranking.linhas[0].valores).toMatchObject({classificacao:'Sem histórico completo',pontuais:null,multasPagas:null});expect(total(ranking,'semHistorico')).toBe(1);
  });
  it.each(['contador','carteiras-comissoes'])('%s inclui31 nos recebimentos mas não em liberações/resultado',async visao=>{
    const f=servico(true),r=await consultarRelatorios145(f.fonte,uid,{...S,visao,inicio:'2026-12-15',fim:'2027-01-15'},false,f.deps);
    expect(r.totalLinhas).toBe(2);expect(total(r,'recebido')).toBe('120.05');expect(total(r,'capital')).toBe('100.00');expect(total(r,'juros')).toBe('20.02');expect(total(r,'multa')).toBe('0.01');expect(total(r,'liberado')).toBe('0.00');expect(total(r,'resultado')).toBeNull();
    if(visao==='contador')expect(r.grupos.find(g=>g.valores.grupo==='renovacao_juros')?.valores.total).toBe('10.04');else expect(r.grupos[0].valores.total).toBe('120.05');
  });
  it('período anterior contíguo igual usa31 e os mesmos filtros de conta/modalidade/busca',async()=>{
    const f=servico(true),r=await f.consultar({inicio:'2026-12-16',fim:'2027-01-15',contaId:1,modalidade:'mensal',busca:'SINTETICA'});
    expect(r.totalLinhas).toBe(1);expect(total(r,'juros')).toBe('10.01');expect(total(r,'variacao')).toBe('0.00');expect(r.totais.find(x=>x.chave==='variacao')?.motivo).toContain('2026-11-15 a 2026-12-15');
    for(const filtro of [{contaId:2},{modalidade:'semanal'},{busca:'inexistente'}]){
      const vazio=await f.consultar({inicio:'2026-12-16',fim:'2027-01-15',...filtro});expect(vazio.totalLinhas).toBe(0);expect(total(vazio,'total')).toBe('0.00');expect(total(vazio,'variacao')).toBe('0.00');
    }
  });
  it('conta/modalidade/busca não recortam a base e ledger usados para provar31; origem venda exclui31',async()=>{
    const f=servico(true),r=await f.consultar({inicio:'2027-01-15',fim:'2027-01-15',contaId:1,modalidade:'mensal',busca:'01234567890'});
    expect(r.totalLinhas).toBe(1);expect(total(r,'capital')).toBe('100.00');expect(f.rpc.mock.calls.every(x=>JSON.stringify(x[1].p_contrato_ids)==='[1]')).toBe(true);
    const venda=await f.consultar({origem:'venda'});expect(venda.totalLinhas).toBe(0);expect(total(venda,'total')).toBe('0.00');expect(total(venda,'variacao')).toBeNull();
  });
  it('unknown preserva o bruto31 com composição null, sem inferir capital34/53 ou perda51',async()=>{
    const f=servico();f.raw.contratos=[coberturaDesconhecidaSintetica147(1)];f.raw.operacoes=[];
    const r=await f.consultar();expect(r.totalLinhas).toBe(1);expect(r.linhas[0].valores).toMatchObject({tipo:'Renovação de juros',capital:null,juros:null,multa:null,mora:null,valor:'10.04'});
    expect(total(r,'capital')).toBeNull();expect(total(r,'juros')).toBeNull();expect(total(r,'total')).toBe('10.04');
  });
  it('tombstones retiram as pernas após a prova integral sem reescrever o ledger',async()=>{
    const f=servico(true);f.deps.marcadores=async()=>[{contratoId:1,parcelaIds:[1,2],transacaoIds:[10,11,12]} as any];
    const r=await f.consultar();expect(r.totalLinhas).toBe(0);expect(total(r,'total')).toBe('0.00');expect(total(r,'bruto')).toBe('0.00');expect(r.comoLer.join(' ')).toContain('Livro real preservado, sem estorno');expect(f.rpc).toHaveBeenCalledTimes(4);expect(f.movimentos).toHaveLength(3);
  });
  it('exportação integral usa snapshot da tela; componentes alterados mudam a identidade',async()=>{
    const f=servico(true),tela=await f.consultar({limite:1});expect(tela.totalLinhas).toBe(2);expect(tela.linhas).toHaveLength(1);
    const exported=await f.consultar({limite:1,snapshotId:tela.snapshotId},true);expect(exported.snapshotId).toBe(tela.snapshotId);expect(exported.linhas).toHaveLength(2);expect(total(exported,'total')).toBe('120.05');
    const {validarExportacao145,gerarExcel145}=await import('../../client/src/components/relatorios145/exportar145');expect(()=>validarExportacao145(exported,tela.snapshotId)).not.toThrow();
    const workbook=await gerarExcel145(exported);expect(workbook.getWorksheet('Seleção integral')!.rowCount).toBe(3);const bytes=await workbook.xlsx.writeBuffer();expect(bytes.byteLength).toBeGreaterThan(0);
    f.raw.contratos=[coberturaDesconhecidaSintetica147(1)];f.raw.operacoes=[];await expect(f.consultar({snapshotId:tela.snapshotId},true)).rejects.toThrow(/leitura mudou/i);
  });
  it('falha só na reconferência do histórico elimina composição parcial mas preserva bruto',async()=>{
    const f=servico();let n=0;f.rpc.mockImplementation(async(name,args)=>{if(name==='rpc_relatorios_receipts149')return {data:delegacaoSintetica149(args),error:null};if(name!=='rpc_relatorios_historico148')throw Error('RPC inesperada');const data=structuredClone(f.raw);if(++n===2)data.operacoes[0].auditoria.prova.mora_paga='0.03';return {data,error:null};});
    const r=await f.consultar();expect(r.totalLinhas).toBe(1);expect(total(r,'total')).toBe('10.04');expect(total(r,'capital')).toBeNull();expect(total(r,'juros')).toBeNull();expect(r.pendencias.join(' ')).toContain('Histórico de alocações não confirmado');expect(f.from).not.toHaveBeenCalled();
  });
});
