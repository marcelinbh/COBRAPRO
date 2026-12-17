import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { lerHistorico148, type ContextoHistorico148 } from './relatorios148Fonte';
import { lerProvas145, type Caixa145, type Fonte145 } from './relatorios145Fontes';
import { avaliarPontualidade147 } from './relatorios147Avaliacao';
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
  const rpc=vi.fn(async(_name:string,_args:Record<string,unknown>,_options?:{get?:boolean})=>({data:typeof data==='function'?data():structuredClone(data),error:null}));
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
const ler=(f:ReturnType<typeof fixture>,fonte=fonte148(f.raw).fonte)=>lerHistorico148(fonte,uid,f.movimentos,f.contexto);

describe('APP148 reader: protocolo31 e controles sem relaxamento',()=>{
  it('31 única produz uma perna, centavos exatos, capital zero e nenhuma quitação; snapshot cru termina no reader',async()=>{
    const f=fixture(),antes=structuredClone(f.raw),io=fonte148(f.raw),r=await ler(f,io.fonte);
    expect(r.provas).toEqual([{transacaoId:11,contratoId:1,parcelaId:1,capital:'0.00',juros:'10.01',multa:'0.01',mora:'0.02',tipo:'Renovação de juros',quitacao:null,fonte:'renovacao_operacoes',operacaoId147:uuid(31),familia147:'prospectivo31'}]);
    expect(Object.keys(r).sort()).toEqual(['cobertura','generation','ownerId','pendencias','provas']);expect(JSON.stringify(r)).not.toContain('perna_snapshot');expect(f.raw).toEqual(antes);
    expect(io.rpc).toHaveBeenCalledWith('rpc_relatorios_historico148',{p_user_id:uid,p_generation:generation,p_contrato_ids:[1]},{get:true});expect(io.from).not.toHaveBeenCalled();
  });
  it('31 +22 posterior conserva duas pernas distintas e ordena pela cadeia, não UUID ou resposta',async()=>{
    const f=fixture(true),r=await ler(f);expect(r.provas.map(p=>p.transacaoId)).toEqual([11,12]);
    expect(r.provas[1]).toMatchObject({capital:'100.00',juros:'10.01',multa:'0.00',mora:'0.00',quitacao:{data:'2027-01-15',vencimento:'2027-01-15'},fonte:'ciclo_operacoes',familia147:'prospectivo31'});
    expect(avaliarPontualidade147(f.contexto.parcelas,f.contexto.parcelas,r,f.movimentos,'2027-01-15')).toMatchObject({completo:false,categoria:'sem-historico',pontuais:null});
  });
  it.each(['prospectivo22','multimodal35'])('controle positivo %s mantém composição147',async familia=>{
    const op=operacaoSintetica147();if(familia==='multimodal35'){op.fonte='multimodal_operacoes';op.family='multimodal_receber';}
    const raw={versao:'historico148_v1',ownerId:uid,generation,contratos:[{...coberturaComprovadaSintetica147(1,[1],[1],[op.id]),familia}],operacoes:[op]};
    const ms:any[]=[{id:1,user_id:uid,contrato_id:1,parcela_id:1,conta_caixa_id:1,tipo:'entrada',categoria:'pagamento_parcela',valor:'10.00',data_transacao:'2026-12-15'}];
    const r=await lerHistorico148(fonte148(raw).fonte,uid,ms,{generation,contratos:[{id:1,user_id:uid}],parcelas:[{id:1,contratoId:1}]});
    expect(r.provas[0]).toMatchObject({capital:'8.00',juros:'2.00',familia147:familia});
  });
  it('22 parcial anterior mantém composição unknown; não estima capital por principal atual',async()=>{
    const op=operacaoSintetica147();op.auditoria.antes.parcelas[0].valor_pago='1.00';
    const raw={versao:'historico148_v1',ownerId:uid,generation,contratos:[coberturaComprovadaSintetica147(1,[1],[1],[op.id])],operacoes:[op]};
    const ms:any[]=[{id:1,user_id:uid,contrato_id:1,parcela_id:1,conta_caixa_id:1,tipo:'entrada',categoria:'pagamento_parcela',valor:'10.00',data_transacao:'2026-12-15'}];
    const r=await lerHistorico148(fonte148(raw).fonte,uid,ms,{generation,contratos:[{id:1,user_id:uid}],parcelas:[{id:1,contratoId:1}]});
    expect(r.provas[0]).toMatchObject({capital:null,juros:null,multa:null,mora:null});
  });
  it.each(['owner','generation','duplicado','unsafe-ID'])('escopo %s falha antes de RPC',async modo=>{
    const f=fixture(),io=fonte148(f.raw);
    if(modo==='owner')f.contexto.contratos[0].user_id=42;
    if(modo==='generation')f.contexto.generation=-1;
    if(modo==='duplicado')f.contexto.contratos.push({...f.contexto.contratos[0]});
    if(modo==='unsafe-ID')f.contexto.contratos[0].id=Number.MAX_SAFE_INTEGER+1;
    await expect(ler(f,io.fonte)).rejects.toThrow();expect(io.rpc).not.toHaveBeenCalled();expect(io.from).not.toHaveBeenCalled();
  });
  it('escopo contratual vazio não fabrica evento nem consulta journal',async()=>{
    const io=fonte148({});expect(await lerHistorico148(io.fonte,uid,[],{generation,contratos:[],parcelas:[]})).toEqual({ownerId:uid,generation,cobertura:[],provas:[],pendencias:[]});expect(io.rpc).not.toHaveBeenCalled();expect(io.from).not.toHaveBeenCalled();
  });
  it('unknown não vaza operação nem transforma recebimento bruto em componente zero',async()=>{
    const f=fixture();f.raw.contratos=[coberturaDesconhecidaSintetica147(1)];f.raw.operacoes=[];
    expect((await ler(f)).provas).toEqual([]);
    f.raw.operacoes=[f.op];await expect(ler(f)).rejects.toThrow();
  });
  it('delegação lerProvas145 passa por149 e usa148; sem contexto continua sem IO',async()=>{
    const f=fixture(),io=fonte148(f.raw);
    io.rpc.mockImplementation(async(name,args)=>{
      if(name==='rpc_relatorios_receipts149')return {data:delegacaoSintetica149(args),error:null};
      if(name!=='rpc_relatorios_historico148')throw Error('RPC inesperada');
      return {data:structuredClone(f.raw),error:null};
    });
    expect((await lerProvas145(io.fonte,uid,f.movimentos,f.contexto)).provas).toHaveLength(1);
    expect(io.rpc.mock.calls.map(c=>c[0])).toEqual(['rpc_relatorios_receipts149','rpc_relatorios_historico148']);
    for(const [,,options] of io.rpc.mock.calls)expect(options).toEqual({get:true});
    io.rpc.mockClear();
    expect((await lerProvas145(io.fonte,uid,f.movimentos)).provas).toEqual([]);expect(io.rpc).not.toHaveBeenCalled();expect(io.from).not.toHaveBeenCalled();
  });
});

describe('APP148 reader: adversariais bloqueiam a leitura inteira',()=>{
  const invalidos:[string,(f:ReturnType<typeof fixture>)=>void][]=[
    ['versão147',f=>{f.raw.versao='historico147_v1';}],['owner envelope',f=>{f.raw.ownerId=42;}],['geração',f=>{f.raw.generation=4;}],
    ['owner cobertura',f=>{f.raw.contratos[0].ownerId=42;}],['família34',f=>{f.raw.contratos[0].familia='capital34';}],
    ['cobertura ausente',f=>{f.raw.contratos=[];}],['parcela ausente',f=>{f.raw.contratos[0].parcelaIds=[1];}],['ledger omitido',f=>{f.raw.contratos[0].transacaoIds=[11];}],
    ['operação omitida',f=>{f.raw.operacoes=[];}],['cobertura duplicada',f=>{f.raw.contratos.push(f.raw.contratos[0]);}],['operação duplicada',f=>{f.raw.operacoes.push(f.op);}],
    ['owner operação',f=>{f.op.user_id=42;}],['hash falso coerente entre campos',f=>{f.op.hash_payload='f'.repeat(64);f.op.auditoria.hashPayload=f.op.hash_payload;}],
    ['payload PG omitido',f=>{delete f.op.payload_canonico147;}],['payload PG divergente',f=>{f.op.payload_canonico147='{}';f.op.hash_payload=createHash('sha256').update('{}').digest('hex');f.op.auditoria.hashPayload=f.op.hash_payload;}],
    ['resultado divergente',f=>{f.op.auditoria.resultado.principalPago='1.00';}],['timestamp sem offset',f=>{f.op.concluida_em='2026-12-15T12:00:00';}],
    ['family31 não nula',f=>{f.op.family='prospectivo_receber';}],['prova ausente',f=>{delete f.op.auditoria.prova;}],['cotação ausente',f=>{delete f.op.auditoria.cotacao;}],
    ['principal pago',f=>{f.op.resultado.principalPago='1.00';selar(f.op);}],['principal alterado',f=>{f.op.auditoria.prova.principal_depois='99.99';}],
    ['juros + encargos divergentes',f=>{f.op.auditoria.prova.mora_paga='0.03';}],['perna prova divergente',f=>{f.op.auditoria.prova.perna_snapshot.valor='10.05';}],
    ['perna ID',f=>{f.op.auditoria.prova.transacao_id=12;}],['sucessora ID unsafe',f=>{f.op.resultado.sucessoraId='9007199254740993';selar(f.op);}],
    ['antecessora não renovada',f=>{f.op.auditoria.depois.parcelas[0].status='paga';}],['sucessora outro owner',f=>{f.op.auditoria.depois.parcelas[1].user_id=42;}],
    ['cotacaoHash diferente',f=>{f.op.auditoria.cotacao.cotacaoHash='c'.repeat(64);}],['histórico ausente',f=>{f.op.auditoria.depois.historico=[];}],
    ['ledger duplicado',f=>{f.movimentos.push({...f.movimentos[0]});}],['owner ledger',f=>{f.movimentos[1].user_id=42;}],
    ['categoria errada',f=>{f.movimentos[1].categoria='pagamento_parcela';}],['foto atual mudou',f=>{f.contexto.parcelas[1].valor='110.02';}],
  ];
  it.each(invalidos)('%s',async(_nome,mudar)=>{const f=fixture();mudar(f);const io=fonte148(f.raw);await expect(ler(f,io.fonte)).rejects.toThrow();expect(io.rpc).toHaveBeenCalledTimes(1);expect(io.from).not.toHaveBeenCalled();});
  it.each(['cadeia invertida','lacuna snapshot','recebimento na antecessora','mesma transação'])('%s no22 posterior não relaxa31',async modo=>{
    const f=fixture(true),op=f.raw.operacoes[0];
    if(modo==='cadeia invertida')f.raw.contratos[0].operacaoIds.reverse();
    if(modo==='lacuna snapshot')op.auditoria.antes.contrato.status='quitado';
    if(modo==='recebimento na antecessora'){op.resultado.parcelaId=1;selar(op);}
    if(modo==='mesma transação'){op.resultado.transacaoCaixaId='11';selar(op);}
    await expect(ler(f)).rejects.toThrow();
  });
  it.each(['erro','nulo','rejeição'])('RPC %s jamais tenta fallback, journal ou writer',async modo=>{
    const f=fixture(),from=vi.fn(()=>{throw Error('SELECT proibido');}),rpc=vi.fn(async()=>{if(modo==='rejeição')throw Error('RPC recusada');return modo==='nulo'?null:{data:f.raw,error:{message:'ACL'}};});
    await expect(ler(f,{from,rpc} as Fonte145)).rejects.toThrow();expect(from).not.toHaveBeenCalled();expect(rpc).toHaveBeenCalledTimes(1);
  });
  it('101 contratos: GETs de50/50/1; a última página inválida não permite resultado parcial',async()=>{
    const contratos=Array.from({length:101},(_,i)=>({id:i+1,user_id:uid}));
    for(const invalida of [false,true]){
      const io=fonte148({});io.rpc.mockImplementation(async(_name,args)=>{const xs=args.p_contrato_ids as number[];return {data:{versao:'historico148_v1',ownerId:invalida&&xs[0]===101?42:uid,generation,contratos:xs.map(coberturaDesconhecidaSintetica147),operacoes:[]},error:null};});
      const chamada=lerHistorico148(io.fonte,uid,[],{generation,contratos:[...contratos].reverse(),parcelas:[]});
      if(invalida)await expect(chamada).rejects.toThrow();else expect((await chamada).cobertura).toHaveLength(101);
      expect(io.rpc.mock.calls.map(x=>(x[1].p_contrato_ids as number[]).length)).toEqual([50,50,1]);expect(io.from).not.toHaveBeenCalled();
      for(const [name,,options] of io.rpc.mock.calls){expect(name).toBe('rpc_relatorios_historico148');expect(options).toEqual({get:true});}
    }
  });
});
