import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { consultarRelatorios145, type Dependencias145 } from './relatorios145';
import { lerFechamento145, identidadeFechamento145, type Fonte145 } from './relatorios145Fontes';
import { hash146 } from './fechamento146';
import { canonical146, validarContagens146, validarSnapshot146, type Consulta146, type Fechamento146, type Previa146, type Snapshot146 } from '../../shared/fechamento146';
import type { Resposta145 } from '../../shared/relatorios145';
import type { Tombstone145 } from '../../shared/emprestimosExcluidos145';

const scope={ownerId:41,generation:3,sessionScope:'a'.repeat(64)},data='2026-12-15';
const uuid=(n:number)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const instant=(n:number)=>new Date(Date.parse('2026-12-15T20:00:00Z')+n*1000).toISOString();
const clone=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
const q=(extra:Record<string,unknown>={})=>({...scope,visao:'fechamento',data,...extra});
const d:Dependencias145={agora:()=>new Date('2026-12-15T23:00:00Z')};
const total=(r:Resposta145,key:string)=>r.totais.find(t=>t.chave===key)?.valor;
function snapshot():Snapshot146{
  return {ownerId:scope.ownerId,generation:scope.generation,data,
    contas:[
      {contaId:5,nome:'Caixa preservado',tipo:'caixa',ativo:true,saldoBase:'100.00',abertura:'105.00',entradas:'10.01',saidas:'2.00',esperado:'113.01',realEsperado:'123.01',omitidoLiquido:'10.00'},
      {contaId:6,nome:'Banco preservado',tipo:'banco',ativo:false,saldoBase:'20.00',abertura:'20.00',entradas:'2.00',saidas:'0.00',esperado:'22.00',realEsperado:'22.00',omitidoLiquido:'0.00'},
    ],movimentos:[
      {id:11,contaId:5,tipo:'entrada',categoria:'pagamento_parcela',valor:'10.01',data,contratoId:7,parcelaId:8,registradoEm:instant(1)},
      {id:13,contaId:5,tipo:'entrada',categoria:'receita',valor:'5.00',data:'2026-12-14',contratoId:null,parcelaId:null,registradoEm:instant(2)},
      {id:14,contaId:5,tipo:'saida',categoria:'despesa',valor:'2.00',data,contratoId:null,parcelaId:null,registradoEm:instant(3)},
      {id:15,contaId:6,tipo:'entrada',categoria:'receita',valor:'2.00',data,contratoId:null,parcelaId:null,registradoEm:instant(4)},
    ],omitidos:[{id:12,contaId:5,tipo:'entrada',categoria:'pagamento_parcela',valor:'10.00',data,contratoId:9,parcelaId:10,registradoEm:instant(5)}],
  };
}
function fechado(s=snapshot(),versao=1,zero=false):Fechamento146{
  return {id:uuid(versao),...scope,data,versao,autorId:scope.ownerId,requestId:uuid(100+versao),registradoEm:instant(10+versao),corte:instant(9+versao),snapshot:clone(s),snapshotHash:hash146(s),snapshotCanonical:canonical146(s),contagens:validarContagens146(s,s.contas.map(a=>({contaId:a.contaId,valor:zero&&a.contaId===5?'0.00':a.esperado,motivo:zero&&a.contaId===5?'Zero explicitamente declarado':''}))),observacao:`Observação original ${versao}`,motivoRetrospectivo:'Declaração retrospectiva documentada'};
}
function fecharEvento(f:Fechamento146):Consulta146['eventos'][number]{
  return {id:uuid(200+f.versao),...scope,data,versao:f.versao,autorId:scope.ownerId,requestId:f.requestId,sessionScope:f.sessionScope,tipo:'fechar',fechamentoId:f.id,motivo:'',registradoEm:f.registradoEm};
}
function reabrirEvento(f:Fechamento146):Consulta146['eventos'][number]{
  return {...fecharEvento(f),id:uuid(201+f.versao),versao:f.versao+1,requestId:uuid(101+f.versao),sessionScope:'b'.repeat(64),tipo:'reabrir',motivo:'Reabertura para nova conferência',registradoEm:instant(11+f.versao)};
}
/** RAM só substitui transporte/armazenamento. Nenhum mock de consultar146,
 * prever146, envelope, canonical ou validadores produtivos. */
class Ram146 implements Fonte145{
  atual=snapshot();fechamentos:Fechamento146[]=[];eventos:Consulta146['eventos']=[];
  marcadores:Tombstone145[]=[{contratoId:9,parcelaIds:[10],transacaoIds:[12]}];
  calls:{name:string;args:Record<string,unknown>}[]=[];
  consultaN=0;previaN=0;marcadorN=0;
  alterar?:(name:string,body:any,ram:Ram146)=>unknown;
  from():never{throw Error('Fechamento deve usar RPC146, não Caixa REST/live');}
  situacao():Consulta146['situacao']{
    const last=this.eventos.at(-1);if(!last)return 'aberto';if(last.tipo==='reabrir')return 'reaberto';
    return canonical146(this.fechamentos.find(f=>f.id===last.fechamentoId)!.snapshot)===canonical146(this.atual)?'fechado':'fechado_com_evento_posterior';
  }
  fechar(f=fechado(this.atual)){this.fechamentos.push(clone(f));this.eventos.push(fecharEvento(f));return this;}
  reabrir(){this.eventos.push(reabrirEvento(this.fechamentos.at(-1)!));return this;}
  eventoPosterior(){
    this.atual.movimentos.push({id:16,contaId:5,tipo:'entrada',categoria:'receita',valor:'3.00',data,contratoId:null,parcelaId:null,registradoEm:instant(30)});
    const a=this.atual.contas[0]!;a.entradas='13.01';a.esperado='116.01';a.realEsperado='126.01';return this;
  }
  async rpc(name:string,args:Record<string,unknown>){
    this.calls.push({name,args:clone(args)});
    const expected=name==='rpc_marcadores_emprestimos_excluidos145'?{p_user_id:41,p_generation:3,p_after:0,p_limite:500,p_corte:null,p_contrato_ids:null}:{p_user_id:41,p_generation:3,p_data:data,p_session_scope:scope.sessionScope};
    expect(args).toEqual(expected);
    let body:unknown;
    if(name==='rpc_consultar_fechamento146'){
      this.consultaN++;body={...scope,data,versao:this.eventos.length,situacao:this.situacao(),fechamentos:clone(this.fechamentos),eventos:clone(this.eventos)} satisfies Consulta146;
    }else if(name==='rpc_prever_fechamento146'){
      this.previaN++;body={...scope,data,versao:this.eventos.length,situacao:this.situacao(),snapshot:clone(this.atual),snapshotHash:hash146(this.atual),snapshotCanonical:canonical146(this.atual),estadoHash:hash146({snapshot:this.atual,versao:this.eventos.length,sessionScope:scope.sessionScope}),corte:instant(100+this.previaN)} satisfies Previa146;
    }else if(name==='rpc_marcadores_emprestimos_excluidos145'){
      this.marcadorN++;body={ownerId:41,generation:3,corte:instant(1000+this.marcadorN),total:this.marcadores.length,itens:clone(this.marcadores),nextAfter:null};
    }else throw Error(`RPC de escrita/proibida: ${name}`);
    return this.alterar?this.alterar(name,body,this):{data:body,error:null,status:200};
  }
}
const consultar=(ram:Ram146,extra:Record<string,unknown>={},exportar=false,deps=d)=>consultarRelatorios145(ram,41,q(extra),exportar,deps);
const indisponivel=(r:Resposta145)=>{expect(r).toMatchObject({status:'indisponivel',completo:false,exportavel:false,totalLinhas:0});expect(r.linhas).toEqual([]);expect(r.totais).toEqual([]);expect(r.grupos).toEqual([]);};

describe('Relatórios145 → fechamento146 por transporte produtivo',()=>{
  it('prévia aberta reconcilia até o dia sem inventar contagem e usa apenas leitura146',async()=>{
    const ram=new Ram146(),r=await consultar(ram);
    expect(r).toMatchObject({status:'validado',exportavel:true,totalLinhas:2});
    expect(r.baseTemporal).toContain('Prévia operacional146');expect(r.baseTemporal).toContain('não há fechamento concluído');
    expect(total(r,'inicial')).toBe('125.00');expect(total(r,'entradas')).toBe('12.01');expect(total(r,'saidas')).toBe('2.00');expect(total(r,'final')).toBe('135.01');
    expect(total(r,'conferido')).toBeNull();expect(total(r,'diferenca')).toBeNull();expect(r.linhas.every(l=>l.valores.conferido===null&&l.valores.diferenca===null)).toBe(true);
    expect(total(r,'versao')).toBe(0);expect(r.grupos).toEqual([]);
    expect(ram.consultaN).toBe(2);expect(ram.previaN).toBe(2);expect(ram.marcadorN).toBe(3);
    expect(new Set(ram.calls.map(c=>c.name))).toEqual(new Set(['rpc_consultar_fechamento146','rpc_prever_fechamento146','rpc_marcadores_emprestimos_excluidos145']));
  });
  it('versão fechada usa declarações, motivos, autor, corte e detalhes do snapshot imutável',async()=>{
    const ram=new Ram146(),f=fechado();f.contagens=validarContagens146(f.snapshot,[{contaId:5,valor:'114.01',motivo:'Diferença conferida explicitamente'},{contaId:6,valor:'22.00',motivo:''}]);ram.fechar(f);
    const before=clone(ram.fechamentos),r=await consultar(ram);
    expect(r.linhas[0].valores).toMatchObject({inicial:'105.00',final:'113.01',conferido:'114.01',diferenca:'1.00',motivo:'Diferença conferida explicitamente',autor:41,registro:f.registradoEm,corte:f.corte,snapshotHash:f.snapshotHash,observacao:f.observacao,motivoRetrospectivo:f.motivoRetrospectivo,versaoFechamento:1});
    expect(total(r,'conferido')).toBe('136.01');expect(total(r,'diferenca')).toBe('1.00');expect(r.grupos).toHaveLength(1);
    expect(r.linhas[0].detalhes).toHaveLength(4);expect(r.linhas[0].detalhes!.find(l=>l.id.endsWith('omitido:12'))?.valores.recorte).toContain('Retirado');
    expect(r.grupos[0].detalhes![0].valores.final).toBe('113.01');expect(ram.fechamentos).toEqual(before);
  });
  it('contagem zero explícita persiste como zero, diferença exata e motivo originais',async()=>{
    const ram=new Ram146().fechar(fechado(snapshot(),1,true)),r=await consultar(ram,{contaId:5});
    expect(r.linhas[0].valores).toMatchObject({conferido:'0.00',diferenca:'-113.01',motivo:'Zero explicitamente declarado'});
    expect(total(r,'conferido')).toBe('0.00');expect(total(r,'diferenca')).toBe('-113.01');
  });
  it('zero comprovado de movimentos não se confunde com fonte ausente',async()=>{
    const ram=new Ram146();ram.atual={...snapshot(),movimentos:[],omitidos:[],contas:snapshot().contas.map(a=>({...a,abertura:a.saldoBase,entradas:'0.00',saidas:'0.00',esperado:a.saldoBase,realEsperado:a.saldoBase,omitidoLiquido:'0.00'}))};
    const r=await consultar(ram);expect(r.status).toBe('validado');expect(total(r,'entradas')).toBe('0.00');expect(total(r,'conferido')).toBeNull();
  });
  it('exportação de prévia validada continua explicitamente prévia e sem contagem declarada',async()=>{
    const ram=new Ram146(),r=await consultar(ram),e=await consultar(ram,{snapshotId:r.snapshotId},true);
    expect(e.snapshotId).toBe(r.snapshotId);expect(e.baseTemporal).toContain('não há fechamento concluído');expect(total(e,'conferido')).toBeNull();
  });
  it('reabertura nunca transforma versão anterior em fechamento atual',async()=>{
    const ram=new Ram146().fechar().reabrir().eventoPosterior(),r=await consultar(ram,{contaId:5});
    expect(r.linhas[0].id).toBe('previa:conta:5');expect(r.linhas[0].valores).toMatchObject({final:'116.01',conferido:null,diferenca:null,autor:null,registro:null,versaoFechamento:null});
    expect(total(r,'versao')).toBe(2);expect(total(r,'versoesReabertas')).toBe(1);expect(total(r,'conferido')).toBeNull();expect(r.baseTemporal).toContain('não há fechamento vigente');
    expect(r.grupos).toHaveLength(2);expect(r.grupos[0].detalhes![0].valores).toMatchObject({final:'113.01',conferido:'113.01',situacao:'Reaberto — histórico preservado, não vigente'});
    expect(r.grupos[1].valores).toMatchObject({tipo:'reabrir',motivo:'Reabertura para nova conferência',autor:41,registro:ram.eventos[1].registradoEm});expect(total(r,'motivoUltimoEvento')).toBe('Reabertura para nova conferência');
  });
  it('sucessor selecionado pelo último evento mesmo com fechamentos fora de ordem',async()=>{
    const ram=new Ram146().fechar().reabrir().eventoPosterior(),f3=fechado(ram.atual,3);ram.fechar(f3);ram.fechamentos.reverse();
    const r=await consultar(ram,{contaId:5});expect(r.linhas[0].valores).toMatchObject({final:'116.01',conferido:'116.01',versaoFechamento:3,fechamentoId:f3.id,registro:f3.registradoEm});
    expect(total(r,'versoesFechadas')).toBe(2);expect(total(r,'versoesReabertas')).toBe(1);expect(r.grupos.map(g=>g.valores.versao)).toEqual([1,2,3]);expect(r.grupos[0].detalhes![0].valores.final).toBe('113.01');
  });
  it('evento posterior informa situação sem reescrever nome, valor, snapshot ou contagem histórica',async()=>{
    const ram=new Ram146().fechar().eventoPosterior();ram.atual.contas[0].nome='Nome vivo alterado';const original=clone(ram.fechamentos[0]);
    const r=await consultar(ram,{contaId:5});expect(r.linhas[0].valores).toMatchObject({conta:'Caixa preservado',final:'113.01',conferido:'113.01',snapshotHash:original.snapshotHash});expect(r.linhas[0].valores.situacao).toContain('evento posterior');
    expect(r.linhas[0].detalhes!.some(l=>l.id.endsWith('mov:16'))).toBe(false);expect(ram.fechamentos[0]).toEqual(original);expect(r.baseTemporal).toContain('persistido');
  });
  it('histórico de sessões antigas é preservado sem aceitar envelope da sessão antiga',async()=>{
    const ram=new Ram146(),f=fechado();f.sessionScope='c'.repeat(64);ram.fechar(f).reabrir();const r=await consultar(ram);
    expect(r.status).toBe('validado');expect(r.grupos[0].valores.sessaoHistorica).toBe('c'.repeat(64));expect(r.grupos[1].valores.sessaoHistorica).toBe('b'.repeat(64));
  });
  it('contaId filtra linhas, totais e detalhes históricos antes da paginação',async()=>{
    const ram=new Ram146().fechar();const r=await consultar(ram,{contaId:6,limite:1});
    expect(r).toMatchObject({totalLinhas:1,proximaPagina:null});expect(r.linhas[0].valores.contaId).toBe(6);expect(total(r,'final')).toBe('22.00');expect(total(r,'conferido')).toBe('22.00');expect(total(r,'diferenca')).toBe('0.00');
    expect(r.grupos[0].valores.total).toBe('22.00');expect(r.grupos[0].detalhes).toHaveLength(1);expect(r.grupos[0].detalhes![0].detalhes!.every(l=>l.id.endsWith('mov:15'))).toBe(true);
    const all=await consultar(ram,{limite:1});expect(all.totalLinhas).toBe(2);expect(all.linhas).toHaveLength(1);expect(all.proximaPagina).toBe(2);expect(total(all,'final')).toBe('135.01');
    const p2=await consultar(ram,{limite:1,pagina:2,snapshotId:all.snapshotId});expect(p2.linhas[0].valores.contaId).toBe(6);expect(p2.totais).toEqual(all.totais);
    const e=await consultar(ram,{snapshotId:all.snapshotId},true);expect(e.linhas).toHaveLength(2);expect(e.snapshotId).toBe(all.snapshotId);
  });
  it('conta sem linha atual mantém histórico da conta removida, sem promover contagem antiga',async()=>{
    const ram=new Ram146().fechar().reabrir();ram.atual.contas=ram.atual.contas.filter(a=>a.contaId!==6);ram.atual.movimentos=ram.atual.movimentos.filter(m=>m.contaId!==6);
    const r=await consultar(ram,{contaId:6});expect(r.linhas).toEqual([]);expect(total(r,'conferido')).toBeNull();expect(r.grupos[0].detalhes).toHaveLength(1);expect(r.grupos[0].detalhes![0].valores.conferido).toBe('22.00');
  });
  it('conta inexistente é seleção vazia comprovada, não falta de fonte',async()=>{
    const r=await consultar(new Ram146().fechar(),{contaId:999});expect(r.status).toBe('validado');expect(r.linhas).toEqual([]);expect(total(r,'final')).toBe('0.00');expect(r.grupos.every(g=>g.detalhes!.length===0)).toBe(true);
  });
  it('RPCs reais são exigidas mesmo se o adapter legado do Caixa está disponível',async()=>{
    const ram=new Ram146().fechar();let live=0;const r=await consultar(ram,{},false,{...d,caixa:async()=>{live++;throw Error('não ler Caixa vivo');}});expect(r.status).toBe('validado');expect(live).toBe(0);
  });
  it('snapshot146 válido de universo sem contas dá prévia vazia comprovada',async()=>{
    const ram=new Ram146();ram.atual={...snapshot(),contas:[],movimentos:[],omitidos:[]};const r=await consultar(ram);expect(r.status).toBe('validado');expect(r.linhas).toEqual([]);expect(total(r,'conferido')).toBeNull();
  });
});

describe('Relatórios145 → fechamento146 falha fechada na fronteira RPC',()=>{
  it.each(['ownerId','generation','sessionScope','data'])('recusa escopo %s divergente na consulta antes e depois',async key=>{
    for(const late of [false,true]){const ram=new Ram146().fechar();ram.alterar=(name,body)=>{if(name==='rpc_consultar_fechamento146'&&(!late||ram.consultaN===2))body[key]=key==='ownerId'?42:key==='generation'?4:key==='data'?'2026-12-14':'f'.repeat(64);return {data:body,error:null};};indisponivel(await consultar(ram));}
  });
  it.each(['ownerId','generation','sessionScope','data'])('recusa escopo %s divergente na prévia antes e depois',async key=>{
    for(const late of [false,true]){const ram=new Ram146().fechar();ram.alterar=(name,body)=>{if(name==='rpc_prever_fechamento146'&&(!late||ram.previaN===2))body[key]=key==='ownerId'?42:key==='generation'?4:key==='data'?'2026-12-14':'f'.repeat(64);return {data:body,error:null};};indisponivel(await consultar(ram));}
  });
  it('owner externo falha antes de qualquer transporte',async()=>{const ram=new Ram146();await expect(consultarRelatorios145(ram,42,q(),false,d)).rejects.toMatchObject({code:'FORBIDDEN'});expect(ram.calls).toEqual([]);});
  it.each(['rpc_consultar_fechamento146','rpc_prever_fechamento146','rpc_marcadores_emprestimos_excluidos145'])('erro de %s não vira []/zero/exportável',async rpc=>{
    const ram=new Ram146().fechar();ram.alterar=(name,body)=>name===rpc?{data:null,error:{code:'55000',message:'Livro inválido em movimento futuro ou excluído'}}:{data:body,error:null};
    indisponivel(await consultar(ram,{contaId:6}));await expect(consultar(ram,{},true)).rejects.toThrow();
  });
  it.each([null,{data:null,error:undefined},{data:{},error:null,status:500},{data:{},error:null,extra:'unexpected'}])('envelope inválido nunca confirma leitura %#',async envelope=>{
    const ram=new Ram146();ram.alterar=(name,body)=>name==='rpc_consultar_fechamento146'?envelope:{data:body,error:null};indisponivel(await consultar(ram));
  });
  it('timeout não faz fallback nem chama comando financeiro',async()=>{
    const ram=new Ram146();ram.alterar=(name,body)=>{if(name==='rpc_consultar_fechamento146')throw Error('timeout');return {data:body,error:null};};indisponivel(await consultar(ram));expect(ram.calls.some(c=>/executar|conferir/.test(c.name))).toBe(false);
  });
  it.each(['snapshotHash','snapshotCanonical','contagem','reconciliacao','autor','tenantSnapshot','generationSnapshot'])('recusa prova persistida adulterada: %s',async key=>{
    const ram=new Ram146().fechar(),f=ram.fechamentos[0];
    if(key==='snapshotHash')f.snapshotHash='f'.repeat(64);if(key==='snapshotCanonical')f.snapshotCanonical='{}';if(key==='contagem')f.contagens[0].diferenca='1.00';if(key==='autor')f.autorId=42;
    if(key==='tenantSnapshot')f.snapshot.ownerId=42;if(key==='generationSnapshot')f.snapshot.generation=4;if(key==='reconciliacao')f.snapshot.contas[0].esperado='9.00';
    if(['tenantSnapshot','generationSnapshot','reconciliacao'].includes(key)){f.snapshotCanonical=canonical146(f.snapshot);f.snapshotHash=hash146(f.snapshot);}
    indisponivel(await consultar(ram));
  });
  it.each(['snapshotHash','snapshotCanonical','estadoHash','reconciliacao'])('recusa prova da prévia adulterada: %s',async key=>{
    const ram=new Ram146();ram.alterar=(name,body)=>{if(name==='rpc_prever_fechamento146'){if(key==='reconciliacao'){body.snapshot.contas[0].esperado='1.00';body.snapshotCanonical=canonical146(body.snapshot);body.snapshotHash=hash146(body.snapshot);body.estadoHash=hash146({snapshot:body.snapshot,versao:body.versao,sessionScope:body.sessionScope});}else body[key]=key==='snapshotCanonical'?'{}':'f'.repeat(64);}return {data:body,error:null};};indisponivel(await consultar(ram));
  });
  it.each(['semEvento','duplicada','fechamentoNaoReferenciado','reaberturaErrada','versaoErrada','situacaoErrada'])('cadeia divergente não produz versão atual: %s',async key=>{
    const ram=new Ram146().fechar();if(key==='semEvento')ram.eventos=[];if(key==='duplicada')ram.fechamentos.push(clone(ram.fechamentos[0]));if(key==='fechamentoNaoReferenciado')ram.fechamentos.push(fechado(snapshot(),3));if(key==='reaberturaErrada'){ram.reabrir();ram.eventos[1].fechamentoId=uuid(999);}if(key==='versaoErrada')ram.eventos[0].versao=3;
    ram.alterar=(name,body)=>{if(key==='situacaoErrada'&&name==='rpc_consultar_fechamento146')body.situacao='aberto';return {data:body,error:null};};indisponivel(await consultar(ram));
  });
  it('consulta e prévia precisam referir mesma revisão e situação',async()=>{
    const ram=new Ram146().fechar();ram.alterar=(name,body)=>{if(name==='rpc_prever_fechamento146')ram.reabrir();return {data:body,error:null};};indisponivel(await consultar(ram));
  });
  it('declaração de fechado com snapshot vivo diferente não passa mesmo com hashes válidos',async()=>{
    const ram=new Ram146().fechar().eventoPosterior();ram.alterar=(name,body)=>{if(name.endsWith('_fechamento146'))body.situacao='fechado';return {data:body,error:null};};indisponivel(await consultar(ram));
  });
  it('divergência validada no livro WHOLE-owner é propagada sem recorte por conta',async()=>{
    const sql=readFileSync('drizzle/0080_fechamento_diario146.sql','utf8');expect(sql.indexOf('caixa37_validar_livro(uid)')).toBeLessThan(sql.indexOf('t.data_transacao<=d'));expect(sql).toContain('emprestimos_excluidos145.autorizar(uid,g,true)');
    const ram=new Ram146().fechar();ram.alterar=(name,body)=>name==='rpc_consultar_fechamento146'?{data:null,error:{code:'23514',message:'Whole-owner inválido fora da data/conta selecionada'}}:{data:body,error:null};indisponivel(await consultar(ram,{contaId:6}));
  });
});

describe('Relatórios145 → fechamento146 identidade por conteúdo e reconferência',()=>{
  it('clock volátil da prévia e geradoEm não alteram snapshotId nem impedem exportação',async()=>{
    const ram=new Ram146().fechar(),a=await lerFechamento145(ram,41,{...scope,data}),b=await lerFechamento145(ram,41,{...scope,data});expect(a.previa.corte).not.toBe(b.previa.corte);expect(identidadeFechamento145(a)).toBe(identidadeFechamento145(b));
    const r=await consultar(ram),e=await consultar(ram,{snapshotId:r.snapshotId},true,{agora:()=>new Date('2026-12-15T23:59:00Z')});expect(e.snapshotId).toBe(r.snapshotId);
  });
  it.each(['reabrir','sucessor','posterior','maisPosterior','motivoHistorico','cortePersistido','mudancaForaDoFiltro'])('exportação perde validade quando muda %s',async key=>{
    const ram=new Ram146().fechar();if(key==='maisPosterior')ram.eventoPosterior();const r=await consultar(ram,{contaId:6});
    if(key==='reabrir')ram.reabrir();if(key==='sucessor'){ram.reabrir();ram.fechar(fechado(ram.atual,3));}if(key==='posterior')ram.eventoPosterior();if(key==='maisPosterior')ram.atual.contas[0].nome='Segunda alteração com mesma situação';if(key==='motivoHistorico')ram.fechamentos[0].observacao='Observação histórica alterada';if(key==='cortePersistido')ram.fechamentos[0].corte=instant(50);if(key==='mudancaForaDoFiltro')ram.atual.contas[0].nome='Conta fora do filtro alterada';
    await expect(consultar(ram,{contaId:6,snapshotId:r.snapshotId},true)).rejects.toMatchObject({code:'CONFLICT'});
  });
  it('mudança de filtro, sessão ou geração não reutiliza snapshot de outra seleção',async()=>{
    const ram=new Ram146().fechar(),r=await consultar(ram,{contaId:5});await expect(consultar(ram,{contaId:6,snapshotId:r.snapshotId},true)).rejects.toMatchObject({code:'CONFLICT'});
    for(const patch of [{sessionScope:'b'.repeat(64)},{generation:4}]){const fonte:Fonte145={from:()=>{throw Error('não usar REST');},rpc:async()=>({data:null,error:{code:'55000'}})};await expect(consultarRelatorios145(fonte,41,q({...patch,snapshotId:r.snapshotId}),true,d)).rejects.toMatchObject({code:'CONFLICT'});}
  });
  it('sem snapshot da tela export não é autorizado',async()=>{await expect(consultar(new Ram146().fechar(),{},true)).rejects.toMatchObject({code:'PRECONDITION_FAILED'});});
  it('reabertura durante reconferência revoga a resposta inteira',async()=>{
    const ram=new Ram146().fechar();ram.alterar=(name,body)=>{if(name==='rpc_consultar_fechamento146'&&ram.consultaN===1)ram.reabrir();return {data:body,error:null};};indisponivel(await consultar(ram));
  });
  it('conteúdo muda durante reconferência mesmo sem mudar situação, contagem de eventos ou conta filtrada',async()=>{
    const ram=new Ram146().fechar().eventoPosterior();ram.alterar=(name,body)=>{if(name==='rpc_consultar_fechamento146'&&ram.consultaN===2)ram.atual.contas[0].nome='Nova mudança fora da seleção';return {data:body,error:null};};indisponivel(await consultar(ram,{contaId:6}));
  });
  it('histórico muda durante reconferência sem alteração de totais e revoga resposta',async()=>{
    const ram=new Ram146().fechar().reabrir();ram.alterar=(name,body)=>{if(name==='rpc_consultar_fechamento146'&&ram.consultaN===2)body.eventos[1].motivo='Novo motivo histórico registrado';return {data:body,error:null};};indisponivel(await consultar(ram));
  });
  it('erro tardio na RPC146 revoga resposta/export já lidos',async()=>{
    const ram=new Ram146().fechar();ram.alterar=(name,body)=>name==='rpc_prever_fechamento146'&&ram.previaN===2?{data:null,error:{code:'42501'}}:{data:body,error:null};indisponivel(await consultar(ram));
  });
  it('tombstones atuais reconferidos não reescrevem snapshot antigo, mas mudança durante leitura revoga',async()=>{
    const ram=new Ram146().fechar();ram.marcadores.unshift({contratoId:7,parcelaIds:[8],transacaoIds:[11]});
    ram.atual.omitidos.unshift(ram.atual.movimentos.shift()!);Object.assign(ram.atual.contas[0],{entradas:'0.00',esperado:'103.00',omitidoLiquido:'20.01'});
    const r=await consultar(ram,{contaId:5});expect(r.linhas[0].valores.final).toBe('113.01');expect(r.linhas[0].detalhes!.some(l=>l.id.endsWith('mov:11'))).toBe(true);expect(r.linhas[0].valores.situacao).toContain('evento posterior');
    ram.alterar=(name,body)=>{if(name==='rpc_marcadores_emprestimos_excluidos145'&&ram.marcadorN===6){body.itens=[];body.total=0;}return {data:body,error:null};};indisponivel(await consultar(ram));
  });
  it('snapshot válido reconciliado usa SHA/canonical produtivo e não objeto fictício',()=>{
    const s=snapshot(),f=fechado(s);expect(validarSnapshot146(s,41,3,data)).toEqual(s);expect(JSON.parse(f.snapshotCanonical)).toEqual(s);expect(f.snapshotHash).toBe(hash146(s));
  });
});
