import { describe, expect, it, vi } from 'vitest';
import { consultarRelatorios145, type Dependencias145 } from './relatorios145';
import { lerProvas145, type Fonte145 } from './relatorios145Fontes';
import { avaliarPontualidade147 } from './relatorios147Avaliacao';
import type { Historico149, CoberturaEventos149 } from '../../shared/relatorios149';
import { uuidSintetico147 as uuid } from './helperfixture147.testdata';

// Integração real145 -> lerProvas145 ->149, mock SOMENTE RPC/base/ledger públicos.
// Não é ensaio PG, descoberta SQL ou oráculo financeiro positivo34. Os casos de
// sidecar usam DTO já normalizado na fronteira de dependência145, NÃO receipt
// financeiro34 inventado; testam apenas identidade/consumo conservador do DTO.
const uid=41,generation=3,S={ownerId:uid,generation,sessionScope:'a'.repeat(64)};
const total=(r:any,k:string)=>r.totais.find((x:any)=>x.chave===k)?.valor;
function servico(){
  const base:any={contratos:[{id:1,user_id:uid,cliente_id:1,status:'quitado',modalidade:'mensal',tipo_taxa:'mensal',valor_principal:'99.00',total_contrato:'110.00',data_inicio:'2026-10-15',contrato_origem_id:null}],clientes:[{id:1,user_id:uid,nome:'Pessoa sintética',cpf_cnpj:'01234567890'}],parcelas:[{id:1,contratoId:1,clienteId:1,clienteNome:'Pessoa sintética',numeroParcela:1,status:'paga',statusFinanceiroOriginal:'paga',dataVencimento:'2026-11-15',valor:'55.00',valorOriginal:'55.00',saldoResidual:'0.00',aberto:'0.00'},{id:2,contratoId:1,clienteId:1,clienteNome:'Pessoa sintética',numeroParcela:2,status:'paga',statusFinanceiroOriginal:'paga',dataVencimento:'2026-12-15',valor:'55.00',valorOriginal:'55.00',saldoResidual:'0.00',aberto:'0.00'}]};
  const movimentos:any[]=[{id:10,user_id:uid,contrato_id:1,parcela_id:1,conta_caixa_id:1,tipo:'entrada',categoria:'pagamento_parcela',valor:'55.00',data_transacao:'2026-11-15',registradoEm:'2026-11-16T02:59:59Z'},{id:11,user_id:uid,contrato_id:1,parcela_id:2,conta_caixa_id:2,tipo:'entrada',categoria:'pagamento_parcela',valor:'55.00',data_transacao:'2026-12-15',registradoEm:'2026-12-16T02:59:59Z'}];
  const caixa={movimentos,contas:[{id:1,user_id:uid,nome:'Principal',tipo:'caixa',saldo:'0.00',ativo:true},{id:2,user_id:uid,nome:'Secundária',tipo:'caixa',saldo:'0.00',ativo:true}]};
  const raw:any={versao:'receipts149_v1',ownerId:uid,generation,contratos:[{contratoId:1,rota:'recusada',coberturaEventos149:null,motivos:['referencia_legada_nao_confirmada']}],operacoes34:[]};
  const from=vi.fn(()=>{throw Error('SELECT privado proibido');}),rpc=vi.fn(async(_name:string,_args:Record<string,unknown>,_options?:{get?:boolean})=>({data:structuredClone(raw),error:null}));
  const fonte={from,rpc} as Fonte145;
  const deps:Dependencias145={base:async()=>structuredClone(base),caixa:async()=>structuredClone(caixa),vendas:async()=>[],marcadores:async()=>[],provas:lerProvas145,agora:()=>new Date('2026-12-16T18:00:00Z')};
  const consultar=(extra:any={},exportar=false)=>consultarRelatorios145(fonte,uid,Object.fromEntries(Object.entries({...S,visao:'recebimentos',origem:'emprestimo',inicio:'2026-11-15',fim:'2026-12-15',...extra}).filter(([,v])=>v!==undefined)),exportar,deps);
  return {base,movimentos,caixa,raw,from,rpc,fonte,deps,consultar};
}
/** Premissa de transporte NORMALIZADO, não prova financeira nem fixture SQL.
 * Nenhum snapshot, cotação, hash_payload ou auditoria34 é fabricado aqui. */
function dtoConsumidor():Historico149{
  const c:CoberturaEventos149={ownerId:uid,generation,contratoId:1,familia:'legado34',estadoEventos:'comprovada',leituraIntegral:true,cadeiaDesdeAncoraAteAtualComprovada:true,todosRecebimentosObservadosAuditados:true,origemComprovada:false,composicao:'desconhecida',rankingElegivel:false,parcelaIds:[1,2],transacaoIds:[10,11],operacaoIds:[uuid(341),uuid(342)],recebimentoTransacaoIds:[10,11],ancoraHashPg:'a'.repeat(64),terminalHashPg:'b'.repeat(64),motivos:[],limitacoes:['raiz_legada_nao_atestada','composicao_legada_desconhecida']};
  return {ownerId:uid,generation,pendencias:[],coberturaEventos149:[c],cobertura:[{ownerId:uid,generation,contratoId:1,familia:'legado34',estado:'parcial',leituraIntegral:true,origemComprovada:false,cadeiaAteAtualComprovada:false,parcelaIds:[1,2],transacaoIds:[10,11],operacaoIds:[uuid(341),uuid(342)],motivos:['raiz_legada_nao_atestada']}],provas:[10,11].map((tid,n)=>({transacaoId:tid,contratoId:1,parcelaId:n+1,operacaoId147:uuid(341+n),familia147:'legado34',capital:null,juros:null,multa:'0.00',mora:'0.00',tipo:'Baixa integral legada auditada',quitacao:{data:n?'2026-12-15':'2026-11-15',vencimento:n?'2026-12-15':'2026-11-15'},fonte:'legados_operacoes'}))};
}

describe('APP149 consumidor real145 com recusas e ledger independentes',()=>{
  it('recusa preserva bruto e uma única linha por entrada; unknown nunca vira capital/juros/encargos zero',async()=>{
    const f=servico(),r=await f.consultar();expect(r.status).toBe('validado');expect(r.totalLinhas).toBe(2);expect(r.linhas.map(x=>x.id)).toEqual(['caixa:10','caixa:11']);
    for(const k of ['capital','juros','multa','mora','variacao'])expect(total(r,k)).toBeNull();expect(total(r,'bruto')).toBe('110.00');expect(total(r,'total')).toBe('110.00');expect(total(r,'pagamentos')).toBe(2);
    expect(r.linhas[1].valores).toMatchObject({data:'2026-12-15',registro:'2026-12-16T02:59:59Z',forma:null,autor:null});
    expect(f.rpc).toHaveBeenCalledTimes(2);for(const [name,args,options] of f.rpc.mock.calls){expect(name).toBe('rpc_relatorios_receipts149');expect(args).toEqual({p_user_id:uid,p_generation:generation,p_contrato_ids:[1]});expect(options).toEqual({get:true});}expect(f.from).not.toHaveBeenCalled();
    expect(JSON.stringify(r)).not.toMatch(/operacoes34|payload_canonico149|referencia_legada_nao_confirmada/);
  });
  it('período anterior contíguo e filtro conta/modalidade/busca não inventam variação conhecida',async()=>{
    const f=servico(),r=await f.consultar({inicio:'2026-11-16',fim:'2026-12-15',contaId:2,modalidade:'mensal',busca:'SINTETICA'});
    expect(r.totalLinhas).toBe(1);expect(total(r,'total')).toBe('55.00');expect(total(r,'juros')).toBeNull();expect(total(r,'variacao')).toBeNull();expect(r.totais.find(x=>x.chave==='variacao')?.motivo).toContain('2026-10-17 a 2026-11-15');
    expect(f.rpc.mock.calls.every(x=>JSON.stringify(x[1].p_contrato_ids)==='[1]')).toBe(true);expect(f.movimentos).toHaveLength(2);
  });
  it('paginação não corta totais e exportação usa seleção integral com mesmo snapshot',async()=>{
    const f=servico(),tela=await f.consultar({limite:1});expect(tela.linhas).toHaveLength(1);expect(tela.totalLinhas).toBe(2);expect(total(tela,'total')).toBe('110.00');
    const exportado=await f.consultar({limite:1,snapshotId:tela.snapshotId},true);expect(exportado.snapshotId).toBe(tela.snapshotId);expect(exportado.linhas).toHaveLength(2);expect(exportado.exportavel).toBe(true);expect(total(exportado,'capital')).toBeNull();
  });
  it('falha ownerB na reconferência149 não publica prefixo de composição; bruto continua livro independente',async()=>{
    const f=servico();let n=0;f.rpc.mockImplementation(async()=>({data:{...f.raw,ownerId:++n===2?42:uid},error:null}));
    const r=await f.consultar();expect(total(r,'total')).toBe('110.00');expect(total(r,'capital')).toBeNull();expect(total(r,'multa')).toBeNull();expect(r.pendencias.join(' ')).toContain('Histórico de alocações não confirmado');expect(f.from).not.toHaveBeenCalled();
  });
  it('tombstone atua depois de ler149 para TODO CID e não reescreve livro real',async()=>{
    const f=servico();f.deps.marcadores=async()=>[{contratoId:1,parcelaIds:[1,2],transacaoIds:[10,11]}] as any;
    const r=await f.consultar();expect(r.totalLinhas).toBe(0);expect(total(r,'total')).toBe('0.00');expect(r.comoLer.join(' ')).toContain('Livro real preservado, sem estorno');expect(f.movimentos).toHaveLength(2);expect(f.rpc).toHaveBeenCalledTimes(2);expect(f.rpc.mock.calls.every(x=>JSON.stringify(x[1].p_contrato_ids)==='[1]')).toBe(true);
  });
  it.each(['contador','carteiras-comissoes'])('%s mantém bruto e não estima composição/resultado',async visao=>{
    const f=servico(),r=await f.consultar({visao,origem:undefined});expect(total(r,'recebido')).toBe('110.00');expect(total(r,'capital')).toBeNull();expect(total(r,'juros')).toBeNull();expect(total(r,'resultado')).toBeNull();expect(r.totalLinhas).toBe(2);
  });
});

describe('APP149 consumo de DTO normalizado: identidade, não aprovação financeira34',()=>{
  it('componentes desconhecidos e variação dependente continuam null; multa/mora do DTO não duplicam bruto',async()=>{
    const f=servico(),h=dtoConsumidor();f.deps.provas=async()=>structuredClone(h);
    const r=await f.consultar();expect(total(r,'total')).toBe('110.00');expect(total(r,'bruto')).toBe('110.00');expect(total(r,'capital')).toBeNull();expect(total(r,'juros')).toBeNull();expect(total(r,'variacao')).toBeNull();expect(total(r,'multa')).toBe('0.00');expect(total(r,'mora')).toBe('0.00');
    expect(r.linhas.every(x=>x.valores.tipo==='Baixa integral legada auditada')).toBe(true);expect(r.comoLer.join(' ')).toContain('não a origem da concessão');expect(r.comoLer.join(' ')).toContain('mesmo com valor_juros zero');expect(r.linhas).toHaveLength(2);
    expect(JSON.stringify(r)).not.toMatch(/ancoraHashPg|terminalHashPg|payload_canonico149|estadoEventos/);
  });
  it('mudança SOMENTE do sidecar altera hashsnapshot e invalida exportação/paginação anterior',async()=>{
    const f=servico(),h=dtoConsumidor();f.deps.provas=async()=>structuredClone(h);
    const a=await f.consultar({limite:1});h.coberturaEventos149![0].terminalHashPg='c'.repeat(64);
    const b=await f.consultar({limite:1});expect(b.snapshotId).not.toBe(a.snapshotId);expect(b.linhas).toEqual(a.linhas);expect(b.totais).toEqual(a.totais);
    await expect(f.consultar({snapshotId:a.snapshotId},true)).rejects.toThrow(/leitura mudou/i);
  });
  it('mudança só na segunda reconferência do sidecar elimina toda composição, não conserva prefixo',async()=>{
    const f=servico();let n=0;f.deps.provas=async()=>{const h=dtoConsumidor();if(++n===2)h.coberturaEventos149![0].ancoraHashPg='c'.repeat(64);return h;};
    const r=await f.consultar();expect(total(r,'total')).toBe('110.00');expect(total(r,'multa')).toBeNull();expect(r.pendencias.join(' ')).toContain('Histórico de alocações não confirmado');
  });
  it('quitação documental34 e strong events sidecar não promovem ranking147',async()=>{
    const f=servico(),h=dtoConsumidor();const a=avaliarPontualidade147(f.base.parcelas,f.base.parcelas,h,f.movimentos,'2026-12-16');expect(a).toMatchObject({completo:false,categoria:'sem-historico',pontuais:null,multas:null});
    f.deps.provas=async()=>h;const r=await f.consultar({visao:'ranking-atraso',origem:undefined});expect(r.linhas[0].valores).toMatchObject({classificacao:'Sem histórico completo',pontuais:null,multasPagas:null});
  });
  it('composição null não muda com principal atual e não gera concessão em período dos receipts',async()=>{
    const f=servico();f.base.contratos[0].valor_principal='9999.00';f.deps.provas=async()=>dtoConsumidor();const r=await f.consultar();expect(total(r,'capital')).toBeNull();expect(total(r,'juros')).toBeNull();expect(total(r,'total')).toBe('110.00');
    const e=await f.consultar({visao:'emprestimos',origem:undefined});expect(e.totalLinhas).toBe(0);expect(f.movimentos).toHaveLength(2);
  });
});
