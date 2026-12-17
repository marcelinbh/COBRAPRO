import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { decimaisIguais149, lerHistorico149, payloadIntegro149, type ContextoHistorico149 } from './relatorios149Fonte';
import { lerProvas145, type Fonte145 } from './relatorios145Fontes';
import { receipts149Schema, operacao149, coberturaEventos149Schema, instante149, REGRA149 } from '../../shared/relatorios149';
import { coberturaComprovadaSintetica147, coberturaDesconhecidaSintetica147, operacaoSintetica147, uuidSintetico147 as uuid } from './helperfixture147.testdata';

// Mocks somente na fronteira RPC. Exports APP149/148/145 reais. RAM não é PG,
// não valida descoberta SQL/ACL/estadoHash nativo nem cria oráculo positivo34.
const uid=41,generation=3;
const rota=(contratoId:number,delegar=false)=>({contratoId,rota:delegar?'delegar148':'recusada',coberturaEventos149:null,motivos:delegar?[]:['referencia_legada_nao_confirmada']});
const env=(contratos:any[],operacoes34:any[]=[])=>({versao:'receipts149_v1',ownerId:uid,generation,contratos,operacoes34});
function io149(handler:(name:string,args:Record<string,unknown>)=>unknown){
  const from=vi.fn(()=>{throw Error('SELECT privado proibido');});
  const rpc=vi.fn(async(name:string,args:Record<string,unknown>,_options?:{get?:boolean})=>({data:structuredClone(handler(name,args)),error:null}));
  return {from,rpc,fonte:{from,rpc} as Fonte145};
}
const ctx=(ids=[1]):ContextoHistorico149=>({generation,contratos:ids.map(id=>({id,user_id:uid})),parcelas:[]});
const sidecar=()=>({ownerId:uid,generation,contratoId:1,familia:'legado34',estadoEventos:'comprovada',leituraIntegral:true,cadeiaDesdeAncoraAteAtualComprovada:true,todosRecebimentosObservadosAuditados:true,origemComprovada:false,composicao:'desconhecida',rankingElegivel:false,parcelaIds:[1],transacaoIds:[1],operacaoIds:[uuid(34)],recebimentoTransacaoIds:[1],ancoraHashPg:'a'.repeat(64),terminalHashPg:'b'.repeat(64),motivos:[],limitacoes:['raiz_legada_nao_atestada','composicao_legada_desconhecida']});
/** Documento intencionalmente INCOMPLETO: passa pelo formato das linhas mas não
 * contém estado financeiro nativo; só serve como contramodelo de falsa promoção. */
function documentoIncompleto34():any{
  const payload={userId:uid,contratoId:1,parcelaId:1,contaCaixaId:1,valorRecebido:'10.00',totalExigido:'10.00',dataPagamento:'2026-12-15',estadoHash:'c'.repeat(64),regra:REGRA149,observacoes:null};
  const resultado={success:true,repetida:false,operationId:uuid(34),contratoId:1,parcelaId:1,contaCaixaId:1,transacaoCaixaId:'1',valorRecebido:'10.00',totalExigido:'10.00',valorPagoAcumulado:'10.00',saldoResidual:'0.00',status:'paga',contratoStatus:'quitado',dataPagamento:'2026-12-15',regra:REGRA149};
  const payload_canonico149=JSON.stringify(payload,null,1),hash_payload=createHash('sha256').update(payload_canonico149).digest('hex');
  const snap={contrato:{id:1,user_id:uid},parcelas:[{id:1}],ledger:[],historico:[],contas:[{id:1}],livroContas:[]};
  return {id:uuid(34),user_id:uid,chave_idempotencia:uuid(340),hash_payload,contrato_id:1,parcela_id:1,conta_id:1,payload,resultado,concluida_em:'2026-12-16T02:59:59.000001Z',fonte:'legados_operacoes',payload_canonico149,auditoria:{operacao_id:uuid(34),user_id:uid,hash_payload,antes:structuredClone(snap),depois:structuredClone(snap),cotacao:{elegivel:true,regra:REGRA149,contratoId:1,parcelaId:1,contaCaixaId:1,totalExigido:'10.00',estadoHash:payload.estadoHash,dataPagamento:'2026-12-15',validadeDataCivil:'2026-12-15'},resultado:structuredClone(resultado),transacao_id:1,historico_id:1,created_at:'2026-12-16T02:59:59Z'}};
}
function controle31(){
  // Controle0031 sintético herdado do protocolo148; NÃO é um receipt34.
  const regra='renovacao_juros_mensal_brt_v1';
  const contrato={id:3,user_id:uid,cliente_id:3,modalidade:'mensal',tipo_taxa:'mensal',status:'ativo',valor_principal:'100.00',total_contrato:'110.01',valor_parcela:'110.01',num_parcelas:1,numero_parcelas:1,conta_caixa_id:3,data_inicio:'2026-11-15',data_vencimento:'2026-12-15',dia_vencimento:15,contrato_origem_id:null};
  const b={id:3,user_id:uid,contrato_id:3,cliente_id:3,conta_caixa_id:3,numero:1,numero_parcela:1,status:'pendente',valor:'110.01',valor_original:'110.01',valor_juros:'10.01',valor_pago:'0.00',saldo_residual:'0.00',valor_multa:'0.00',multa_diaria_usada:'0.00',valor_desconto:'0.00',multa_manual:'0.00',data_pagamento:null,data_vencimento:'2026-12-15',observacoes:null};
  const origem={id:30,user_id:uid,contrato_id:3,parcela_id:null,conta_caixa_id:3,tipo:'saida',categoria:'emprestimo_liberado',valor:'100.00',data_transacao:'2026-11-15'};
  const perna={...origem,id:31,parcela_id:3,tipo:'entrada',categoria:'renovacao_juros',valor:'10.04',data_transacao:'2026-12-15'};
  const antes:any={contrato,parcelas:[b],ledger:[origem],historico:[{id:30,contrato_id:3,user_id:String(uid),tipo:'criacao'}],origem:{contrato_id:3,user_id:uid}};
  const depois=structuredClone(antes);Object.assign(depois.contrato,{num_parcelas:2,numero_parcelas:2,data_vencimento:'2027-01-15'});
  Object.assign(depois.parcelas[0],{status:'renovada',valor_pago:'10.04',saldo_residual:'100.00',valor_multa:'0.01',multa_diaria_usada:'0.02',data_pagamento:'2026-12-15'});
  depois.parcelas.push({...b,id:4,numero:2,numero_parcela:2,data_vencimento:'2027-01-15'});depois.ledger.push(perna);depois.historico.push({id:31,contrato_id:3,user_id:String(uid),tipo:'renovacao',valor_anterior:'0.00',valor_novo:'10.04'});
  const q={elegivel:true,contratoId:3,parcelaId:3,contaCaixaId:3,jurosEmbutidos:'10.01',multa:'0.01',mora:'0.02',totalExigido:'10.04',principalAntes:'100.00',principalDepois:'100.00',principalPago:'0.00',novoJuros:'10.01',novoTotal:'110.01',novoVencimento:'2027-01-15',vencimento:'2026-12-15',dataPagamento:'2026-12-15',estadoHash:'a'.repeat(64),cotacaoHash:'b'.repeat(64),regra};
  const resultado={success:true,repetida:false,operationId:uuid(31),contratoId:3,parcelaId:3,sucessoraId:4,transacaoCaixaId:'31',contaCaixaId:3,valorRecebido:'10.04',totalExigido:'10.04',jurosPagos:'10.01',multaPaga:'0.01',moraPaga:'0.02',principalPago:'0.00',principalAntes:'100.00',principalDepois:'100.00',status:'renovada',contratoStatus:'ativo',novoTotal:'110.01',novoJuros:'10.01',novoVencimento:'2027-01-15',dataPagamento:'2026-12-15',estadoHash:q.estadoHash,cotacaoHash:q.cotacaoHash,regra};
  const prova={operacao_id:uuid(31),user_id:uid,contrato_id:3,parcela_anterior_id:3,parcela_sucessora_id:4,transacao_id:31,principal_antes:'100.00',principal_depois:'100.00',principal_pago:'0.00',juros_pagos:'10.01',multa_paga:'0.01',mora_paga:'0.02',valor_recebido:'10.04',cotacao:structuredClone(q),perna_snapshot:structuredClone(perna),regra};
  const payload={userId:uid,contratoId:3,parcelaId:3,valorRecebido:'10.04',totalExigido:'10.04',dataPagamento:'2026-12-15',estadoHash:q.estadoHash,cotacaoHash:q.cotacaoHash,regra};
  const payload_canonico147=JSON.stringify(payload,null,1),hash_payload=createHash('sha256').update(payload_canonico147).digest('hex');
  const op={id:uuid(31),user_id:uid,fonte:'renovacao_operacoes',family:null,concluida_em:'2026-12-15T12:00:00Z',payload,resultado,hash_payload,payload_canonico147,auditoria:{antes,depois,cotacao:q,prova,historicoId:'31',payload:structuredClone(payload),resultado:structuredClone(resultado),hashPayload:hash_payload}};
  return {op,raw:{versao:'historico148_v1',ownerId:uid,generation,contratos:[{...coberturaComprovadaSintetica147(3,[3,4],[30,31],[op.id]),familia:'prospectivo31'}],operacoes:[op]},contexto:{generation,contratos:[depois.contrato],parcelas:depois.parcelas.map((p:any)=>({id:p.id,contratoId:3,clienteId:3,numeroParcela:p.numero_parcela,status:p.status,dataVencimento:p.data_vencimento,valor:p.valor,valorOriginal:p.valor_original,saldoResidual:p.saldo_residual}))},movimentos:depois.ledger};
}

describe('APP149 scanner e delegação: exports reais, transporte simulado',()=>{
  it('recusada não delega nem vaza IDs/operações; sem contexto145 mantém pendência e zero IO',async()=>{
    const io=io149(()=>env([rota(1)]));const r=await lerHistorico149(io.fonte,uid,[],ctx());
    expect(r).toMatchObject({ownerId:uid,generation,provas:[],coberturaEventos149:[],cobertura:[{contratoId:1,estado:'desconhecida',parcelaIds:[],transacaoIds:[],operacaoIds:[]}]});
    expect(io.rpc).toHaveBeenCalledTimes(1);expect(io.rpc).toHaveBeenCalledWith('rpc_relatorios_receipts149',{p_user_id:uid,p_generation:generation,p_contrato_ids:[1]},{get:true});
    io.rpc.mockClear();expect(await lerProvas145(io.fonte,uid,[])).toMatchObject({provas:[],pendencias:[expect.any(String)]});expect(io.rpc).not.toHaveBeenCalled();expect(io.from).not.toHaveBeenCalled();
  });
  it('seleção vazia confirmada não fabrica operação nem consulta journal',async()=>{
    const io=io149(()=>{throw Error('IO inesperado');});expect(await lerHistorico149(io.fonte,uid,[],ctx([]))).toMatchObject({provas:[],cobertura:[],coberturaEventos149:[]});expect(io.rpc).not.toHaveBeenCalled();
  });
  it.each(['prospectivo22','multimodal35'])('controle %s é delegado só depois de149; composição148 intacta',async familia=>{
    const op=operacaoSintetica147();if(familia==='multimodal35'){op.fonte='multimodal_operacoes';op.family='multimodal_receber';}
    const antiga={versao:'historico148_v1',ownerId:uid,generation,contratos:[{...coberturaComprovadaSintetica147(1,[1],[1],[op.id]),familia}],operacoes:[op]};
    const io=io149(name=>name==='rpc_relatorios_receipts149'?env([rota(1,true)]):antiga);
    const r=await lerHistorico149(io.fonte,uid,[{id:1,user_id:uid,contrato_id:1,parcela_id:1,conta_caixa_id:1,tipo:'entrada',categoria:'pagamento_parcela',valor:'10.00',data_transacao:'2026-12-15'}] as any,{...ctx(),parcelas:[{id:1,contratoId:1}]});
    expect(r.provas[0]).toMatchObject({capital:'8.00',juros:'2.00',familia147:familia});expect(r.coberturaEventos149).toEqual([]);
    expect(io.rpc.mock.calls.map(x=>x[0])).toEqual(['rpc_relatorios_receipts149','rpc_relatorios_historico148']);expect(io.from).not.toHaveBeenCalled();
  });
  it('controle31 real148 recebe apenas seu contexto coerente em seleção mista recusada',async()=>{
    const c=controle31(),io=io149((name,args)=>name==='rpc_relatorios_receipts149'?env((args.p_contrato_ids as number[]).map(cid=>rota(cid,cid===3))):c.raw);
    const r=await lerHistorico149(io.fonte,uid,[...c.movimentos,{id:90,user_id:uid,contrato_id:9,parcela_id:9,conta_caixa_id:9,tipo:'entrada',categoria:'pagamento_parcela',valor:'77.00',data_transacao:'2026-12-15'}],{generation,contratos:[...c.contexto.contratos,{id:9,user_id:uid}],parcelas:[...c.contexto.parcelas,{id:9,contratoId:9}]});
    expect(r.provas).toHaveLength(1);expect(r.provas[0]).toMatchObject({familia147:'prospectivo31',capital:'0.00',juros:'10.01',quitacao:null});
    expect(io.rpc.mock.calls[1][1].p_contrato_ids).toEqual([3]);expect(r.cobertura!.find(x=>x.contratoId===9)).toMatchObject({estado:'desconhecida',operacaoIds:[]});
  });
  it('51 contratos são GET [50,1] e última página ownerB invalida tudo, sem prefixo',async()=>{
    for(const adulterar of [false,true]){
      const io=io149((_name,args)=>{const ids=args.p_contrato_ids as number[];return {...env(ids.map(cid=>rota(cid))),ownerId:adulterar&&ids[0]===51?42:uid};});
      const p=lerHistorico149(io.fonte,uid,[],ctx(Array.from({length:51},(_,i)=>51-i)));
      if(adulterar)await expect(p).rejects.toThrow();else expect((await p).cobertura).toHaveLength(51);
      expect(io.rpc.mock.calls.map(c=>(c[1].p_contrato_ids as number[]).length)).toEqual([50,1]);expect(io.rpc.mock.calls.every(c=>c[0]==='rpc_relatorios_receipts149'&&c[2]?.get===true)).toBe(true);expect(io.from).not.toHaveBeenCalled();
    }
  });
  it.each(['ownerB','generationUnsafe','cidDuplicado','parcelaDuplicada','ledgerDuplicado'])('%s é recusado antes do transporte',async modo=>{
    const c=ctx(),ms:any[]=[];
    if(modo==='ownerB')c.contratos[0].user_id=42;if(modo==='generationUnsafe')c.generation=Number.MAX_SAFE_INTEGER+1;if(modo==='cidDuplicado')c.contratos.push({...c.contratos[0]});if(modo==='parcelaDuplicada')c.parcelas=[{id:1,contratoId:1},{id:1,contratoId:1}];if(modo==='ledgerDuplicado')ms.push({id:1},{id:1});
    const io=io149(()=>env([rota(1)]));await expect(lerHistorico149(io.fonte,uid,ms,c)).rejects.toThrow();expect(io.rpc).not.toHaveBeenCalled();
  });
  it.each(['ownerB','generation','cidExtra','duplicada','campoExtra','overflow','receiptRecusada'])('envelope %s não permite fallback nem delegação',async modo=>{
    const r:any=env([rota(1,true)]);
    if(modo==='ownerB')r.ownerId=42;if(modo==='generation')r.generation=4;if(modo==='cidExtra')r.contratos=[rota(2)];if(modo==='duplicada')r.contratos.push(rota(1));if(modo==='campoExtra')r.operacoes=[];if(modo==='overflow')r.extra='x'.repeat(8000001);if(modo==='receiptRecusada'){r.contratos=[rota(1)];r.operacoes34=[documentoIncompleto34()];}
    const io=io149(()=>r);await expect(lerHistorico149(io.fonte,uid,[],ctx())).rejects.toThrow();expect(io.rpc).toHaveBeenCalledTimes(1);expect(io.from).not.toHaveBeenCalled();
  });
  it.each(['erro','nulo','throw'])('transporte %s jamais usa SELECT/cotador/writer',async modo=>{
    const from=vi.fn(),rpc=vi.fn(async()=>{if(modo==='throw')throw Error('ACL');return modo==='nulo'?null:{data:env([rota(1)]),error:{message:'ACL'}};});
    await expect(lerHistorico149({from,rpc} as Fonte145,uid,[],ctx())).rejects.toThrow();expect(from).not.toHaveBeenCalled();expect(rpc).toHaveBeenCalledTimes(1);
  });
  it('lado aceito sem receipt é recusado; documento incompleto com hash coerente também não vira positivo34',async()=>{
    for(const ops of [[],[documentoIncompleto34()]]){
      const io=io149(()=>env([{contratoId:1,rota:'legado34',coberturaEventos149:sidecar(),motivos:[]}],ops));await expect(lerHistorico149(io.fonte,uid,[],ctx())).rejects.toThrow();expect(io.rpc).toHaveBeenCalledTimes(1);expect(io.from).not.toHaveBeenCalled();
    }
  });
  it('lerProvas145 agora consulta149; recusa não delega implicitamente para148',async()=>{
    const io=io149(()=>env([rota(1)]));expect((await lerProvas145(io.fonte,uid,[],ctx())).provas).toEqual([]);expect(io.rpc.mock.calls.map(c=>c[0])).toEqual(['rpc_relatorios_receipts149']);
  });
});

describe('APP149 reconferência decimal: regra terminal real, sem fixture financeira34',()=>{
  it.each([
    ['-0.50','0.50'],
    ['-0.5000','0.5000'],
    ['-0.5','+0.5'],
    ['-0.0001','0.0001'],
    ['-0.0001','-0.0002'],
    ['-0.0001','0.0000'],
    ['-1.50','1.5000'],
    ['9007199254740992.0001','9007199254740992.0002'],
    ['0.50000000000000000001','0.50000000000000000002'],
  ])('distingue taxa base %s de terminal %s sem perder sinal ou precisão',(base,terminal)=>{
    expect(decimaisIguais149(base,terminal)).toBe(false);
    expect(decimaisIguais149(terminal,base)).toBe(false);
  });
  it.each([
    ['0.5','0.5000'],
    ['+0.50','000.5000'],
    ['-0.5','-0.5000'],
    ['-000.0500','-0.05'],
    ['-1.50','-01.5000'],
    ['1','1.0000'],
    ['-0','0'],
    ['-0.0000','+0.0000'],
    ['-000.0000','000'],
    ['9007199254740992.0001','09007199254740992.0001000'],
  ])('normaliza taxas equivalentes %s e %s sem arredondar',(base,terminal)=>{
    expect(decimaisIguais149(base,terminal)).toBe(true);
    expect(decimaisIguais149(terminal,base)).toBe(true);
  });
  it.each(['',' ',' 0.5','0.5 ','.5','0.','1e-1','NaN','Infinity','--0.5',null,undefined])('decimal inválido %s mantém falha fechada',raw=>{
    expect(()=>decimaisIguais149(raw,'0.5')).toThrow();
    expect(()=>decimaisIguais149('0.5',raw)).toThrow();
  });
});

describe('APP149 schemas e SHA original: unidades estruturais, não aprovação PG34',()=>{
  it('hasha bytes recebidos e depois confere JSON; igualdade de hashes falsos não basta',()=>{
    const op=documentoIncompleto34();expect(payloadIntegro149(op)).toBe(true);
    const semEspacos=JSON.stringify(op.payload);expect(semEspacos).not.toBe(op.payload_canonico149);expect(payloadIntegro149({...op,payload_canonico149:semEspacos})).toBe(false);
    expect(payloadIntegro149({...op,hash_payload:'f'.repeat(64)})).toBe(false);
    const texto='{}';expect(payloadIntegro149({...op,payload_canonico149:texto,hash_payload:createHash('sha256').update(texto).digest('hex')})).toBe(false);
  });
  it('schema segue DDL34 completo e não aceita nomes147 ou omissão de coluna nativa',()=>{
    const op:any=documentoIncompleto34();expect(operacao149.safeParse(op).success).toBe(true); // formato, não evidência financeira
    for(const campo of ['chave_idempotencia','contrato_id','parcela_id','conta_id','payload_canonico149']){const x=structuredClone(op);delete x[campo];expect(operacao149.safeParse(x).success).toBe(false);}
    for(const campo of ['payload','hashPayload']){const x=structuredClone(op);x.auditoria[campo]={};expect(operacao149.safeParse(x).success).toBe(false);}
    expect(operacao149.safeParse({...op,family:null}).success).toBe(false);expect(operacao149.safeParse({...op,auditoria:{...op.auditoria,historico_id:Number.MAX_SAFE_INTEGER+1}}).success).toBe(false);
  });
  it('sidecar exato nunca aprova origem, composição nem ranking e proíbe IDs duplicados',()=>{
    expect(coberturaEventos149Schema.safeParse(sidecar()).success).toBe(true);
    for(const patch of [{origemComprovada:true},{rankingElegivel:true},{composicao:'capital'},{parcelaIds:[1,1]},{operacaoIds:[uuid(34),uuid(34)]},{campoExtra:true}])expect(coberturaEventos149Schema.safeParse({...sidecar(),...patch}).success).toBe(false);
    expect(receipts149Schema.safeParse(env([rota(1,true)],[])).success).toBe(true);expect(receipts149Schema.safeParse(env([rota(1),...Array.from({length:50},(_,i)=>rota(i+2))])).success).toBe(false);
  });
  it('instante com offset é distinto de data civil efetiva; invalida datas normalizadas pelo JS',()=>{
    expect(instante149('2026-12-16T02:59:59.999999Z')).toBe(true);expect(instante149('2026-12-15T23:59:59-03:00')).toBe(true);
    for(const s of ['2026-12-15','2026-12-15T12:00:00','2026-02-30T12:00:00Z','2026-12-15T24:00:00Z','Infinity','2026-12-15T12:60:00Z'])expect(instante149(s)).toBe(false);
  });
  it('concluída no dia UTC seguinte não altera data efetiva documentada',()=>{
    const op=documentoIncompleto34();expect(operacao149.safeParse(op).success).toBe(true);expect(op.payload.dataPagamento).toBe('2026-12-15');expect(op.concluida_em.startsWith('2026-12-16')).toBe(true);
  });
  it('duplicidade de rota, receipt em delegar e ownerB de operação nunca devolvem evidência',async()=>{
    const op=documentoIncompleto34();op.user_id=42;const raw=env([{contratoId:1,rota:'legado34',coberturaEventos149:sidecar(),motivos:[]}],[op]);const io=io149(()=>raw);await expect(lerHistorico149(io.fonte,uid,[],ctx())).rejects.toThrow();expect(io.from).not.toHaveBeenCalled();
  });
  it('delegação desconhecida148 não promove prova de origem nem composição',async()=>{
    const io=io149(name=>name==='rpc_relatorios_receipts149'?env([rota(1,true)]):{versao:'historico148_v1',ownerId:uid,generation,contratos:[coberturaDesconhecidaSintetica147(1)],operacoes:[]});
    const r=await lerHistorico149(io.fonte,uid,[],ctx());expect(r.provas).toEqual([]);expect(r.cobertura![0].estado).toBe('desconhecida');expect(r.coberturaEventos149).toEqual([]);
  });
});
