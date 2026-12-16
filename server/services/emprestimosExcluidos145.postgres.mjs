// Ensaio privado145: importado somente pelo runner coordenado, nunca inicia PG.
export const installation145 = {
 schema:'emprestimos_excluidos145',
 publicFunctions:['rpc_cotar_emprestimos_excluidos145','rpc_executar_emprestimos_excluidos145','rpc_conferir_emprestimos_excluidos145','rpc_detalhe_emprestimos_excluidos145','rpc_listar_emprestimos_excluidos145','rpc_marcadores_emprestimos_excluidos145','rpc_salvar_garantias139_emprestimos_excluidos145','rpc_salvar_promessas143_emprestimos_excluidos145','rpc_executar_obrigacoes51_emprestimos_excluidos145'].map(n=>'public.'+n),
 addedTriggers:['contratos','parcelas','transacoes_caixa','contrato_historico'].map(table=>({schema:'public',table,name:'exclusoes145_guard',function:'emprestimos_excluidos145.guardar'})),
 casTables:['public.caixa37_manifesto','public.multimodal_manifesto','emprestimos_lista60.manifesto'],
};
export async function run145(ctx) {
 const {db,sql,api,reject,assert,randomUUID,financial,verifyAll,createPeer,test,fixture145}=ctx;
 const g=fixture145.generation,uid=14501,other=14502,kid=14504;
 const today=(await sql("SELECT (clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date::text d LIMIT 1"))[0].d;
 const future=(await sql("SELECT ((clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date+30)::text d LIMIT 1"))[0].d;
 const create=async(owner=uid)=>api('rpc_criar_emprestimo_multimodal',[owner,randomUUID(),owner,owner,'mensal','mensal','100.00','10.00',1,today,today,[future],null,null,'0.0000','0.0000']);
 const parcel=async cid=>(await sql('SELECT id FROM public.parcelas WHERE contrato_id=$1 ORDER BY id LIMIT 1',[cid]))[0].id;
 const quote=cid=>api('rpc_cotar_emprestimos_excluidos145',[uid,g,cid]);
 const request=q=>({contratoId:q.contratoId,estadoHash:q.estadoHash,referencia:q.referencia,motivo:'Retirada operacional sintética145',destinoSaldo:'retirada_operacional',reconheceRetirada:true,reconheceSemDevolucao:true});
 const execute=(rid,req,conn=db)=>api('rpc_executar_emprestimos_excluidos145',[uid,g,rid,JSON.stringify(req)],conn);
 const confer=(rid,req,conn=db)=>api('rpc_conferir_emprestimos_excluidos145',[uid,g,rid,JSON.stringify(req)],conn);
 const payquote=(cid,pid)=>api('rpc_cotar_emprestimo_multimodal',[uid,cid,pid]);
 const pay=(cid,pid,q,amount='30.00',conn=db)=>api('rpc_receber_emprestimo_multimodal',[uid,randomUUID(),cid,pid,amount,q.totalExigido,q.dataPagamento,q.estadoHash,'parcial',null],conn);
 const journalProofs=journalProofs145(ctx,{uid,g,today,future,create,quote,request,execute});
 let loan,q,req,rid,confirmed,pid;
 await test('ativo-parcial',async()=>{
  await sql('UPDATE public.clientes SET cpf_cnpj=$1 WHERE id=$2',['12345678909',uid]);loan=await create();pid=await parcel(loan.id);const pq=await payquote(loan.id,pid);await pay(loan.id,pid,pq);
  q=await quote(loan.id);assert.equal(q.snapshot.cliente.cpf,'12345678909');assert.equal(q.snapshot.contrato.status,'ativo');assert.equal(q.impacto.capitalOriginal,'100.00');assert.equal(q.impacto.entradasRetiradas,'30.00');assert.equal(q.impacto.saidasRetiradas,'100.00');assert.equal(q.impacto.saldoObrigacaoRetirado,'80.00');assert.equal(q.impacto.quantidadePagamentos,1);
  req=request(q);rid=randomUUID();const before=await financial();confirmed=await execute(rid,req);assert.equal(confirmed.status,'confirmada');assert.equal(await financial(),before);assert.equal(confirmed.exclusao.snapshotHash,ctx.hash(confirmed.exclusao.snapshotCanonical));
 });
 await test('snapshot-imutavel',async()=>{
  const snap=confirmed.exclusao.snapshot;await sql('UPDATE public.clientes SET nome=$1,cpf_cnpj=NULL WHERE id=$2',['Cliente editado após cópia145',uid]);
  const detail=await api('rpc_detalhe_emprestimos_excluidos145',[uid,g,confirmed.exclusao.id]);assert.deepEqual(detail.exclusao.snapshot,snap);assert.notEqual(detail.exclusao.snapshot.cliente.nome,'Cliente editado após cópia145');assert.equal(detail.exclusao.snapshot.cliente.cpf,'12345678909');
  await reject(()=>sql('UPDATE emprestimos_excluidos145.exclusoes SET motivo=$1 WHERE id=$2',['Reescrever',confirmed.exclusao.id]),'42501');
  await reject(()=>sql('DELETE FROM emprestimos_excluidos145.exclusoes WHERE id=$1',[confirmed.exclusao.id]),'42501');
  await reject(()=>sql('TRUNCATE emprestimos_excluidos145.exclusoes'),'42501');
 });
 await test('tenant-ab',async()=>{
  await reject(()=>api('rpc_detalhe_emprestimos_excluidos145',[other,g,confirmed.exclusao.id]),'42501');
  const foreign=await api('rpc_marcadores_emprestimos_excluidos145',[other,g,0,500,null,null]);assert.equal(foreign.total,0);assert.deepEqual(foreign.itens,[]);
  await reject(()=>api('rpc_cotar_emprestimos_excluidos145',[other,g,loan.id]),'42501');
  await reject(()=>api('rpc_marcadores_emprestimos_excluidos145',[uid,g+1,0,500,null,null]),'55000');
  await journalProofs.tenant(loan.id,other);
 });
 await test('uuid-replay-conflito',async()=>{
  assert.deepEqual(await execute(rid,req),confirmed);assert.deepEqual(await confer(rid,req),confirmed);
  await reject(()=>execute(rid,{...req,motivo:'Outro motivo conflitante'}),'23505');
  const count=await sql('SELECT count(*)::integer n FROM emprestimos_excluidos145.exclusoes WHERE owner_id=$1 AND contrato_id=$2 LIMIT 1',[uid,loan.id]);assert.equal(count[0].n,1);
  await journalProofs.replay();
 });
 await test('concorrencia-pagamento-exclusao',async()=>{
  const l=await create(),p=await parcel(l.id),old=await quote(l.id),r=request(old),key=randomUUID();
  const peer=await createPeer();try {
   await peer.query('BEGIN');await peer.query('SELECT pg_advisory_xact_lock(34035,$1)',[l.id]);
   await reject(()=>execute(key,r),'55P03');await peer.query('ROLLBACK');
   const pq=await payquote(l.id,p);await pay(l.id,p,pq,'10.00');await reject(()=>execute(key,r),'40001');
   const fresh=request(await quote(l.id)),nextPay=await payquote(l.id,p);await peer.query('BEGIN');await execute(key,fresh,peer);
   // Mesmo owner mutex exclui nova intenção; writer financeiro disputa locks nativos do contrato/conta.
   await db.query("SET statement_timeout='1800ms'");await reject(()=>pay(l.id,p,nextPay,'10.00'),'57014');
   await db.query("SET statement_timeout='90s'");await peer.query('COMMIT');
   await reject(()=>pay(l.id,p,nextPay,'10.00'),'55000');
  }finally{await db.query("SET statement_timeout='90s'").catch(()=>{});await peer.query('ROLLBACK').catch(()=>{});await peer.end();}
  await journalProofs.atomic();
 });
 await test('resultado-incerto-conferir',async()=>{
  const l=await create(),qnull=await quote(l.id);assert.equal(qnull.snapshot.cliente.cpf,null);const r=request(qnull),key=randomUUID();await execute(key,r); // resposta deliberadamente descartada pelo chamador
  const recovered=await confer(key,r);assert.equal(recovered.status,'confirmada');assert.equal(recovered.requestId,key);
  const l2=await create(),r2=request(await quote(l2.id)),key2=randomUUID();const fence=await confer(key2,r2);assert.equal(fence.status,'nao_executada');
  await reject(()=>execute(key2,r2),'23505');assert.deepEqual(await confer(key2,r2),fence);
 });
 await test('perfil-koletor',async()=>{
  const l=await create(kid);await reject(()=>api('rpc_cotar_emprestimos_excluidos145',[kid,g,l.id]),'42501');
  const markers=await api('rpc_marcadores_emprestimos_excluidos145',[kid,g,0,500,null,null]);assert.equal(markers.ownerId,kid);assert.deepEqual(markers.itens,[]);
  await reject(()=>api('rpc_detalhe_emprestimos_excluidos145',[kid,g,confirmed.exclusao.id]),'42501');
 });
 await test('acl-anon-auth',async()=>{
  for(const role of ['anon','authenticated']){await sql('SET ROLE '+role);try{await reject(()=>sql('SELECT public.rpc_marcadores_emprestimos_excluidos145($1,$2)',[uid,g]),'42501');}finally{await sql('RESET ROLE');}}
  await sql('SET ROLE service_role');try{await reject(()=>sql('SELECT id FROM emprestimos_excluidos145.exclusoes LIMIT 1'),'42501');}finally{await sql('RESET ROLE');}
  const acl=await sql("SELECT p.oid::regprocedure::text name,has_function_privilege('anon',p.oid,'EXECUTE') a,has_function_privilege('authenticated',p.oid,'EXECUTE') b FROM pg_proc p WHERE p.pronamespace='emprestimos_excluidos145'::regnamespace OR p.proname LIKE 'rpc_%emprestimos_excluidos145' ORDER BY p.oid LIMIT 100");for(const f of acl){assert.equal(f.a,false);assert.equal(f.b,false);}
 });
 await test('retirada-operacional',async()=>{
  const markers=await api('rpc_marcadores_emprestimos_excluidos145',[uid,g,0,500,null,[loan.id]]);assert.equal(markers.total,1);const t=markers.itens[0];assert.equal(t.contratoId,loan.id);assert.deepEqual(t.parcelaIds,[pid]);assert.equal(t.transacaoIds.length,2);
  const ledger=await sql('SELECT id,tipo,valor::text valor,contrato_id,parcela_id FROM public.transacoes_caixa WHERE contrato_id=$1 ORDER BY id LIMIT 100',[loan.id]);assert.equal(ledger.length,2);const operational=ledger.filter(row=>!t.transacaoIds.includes(row.id)&&row.contrato_id!==t.contratoId&&!t.parcelaIds.includes(row.parcela_id));assert.deepEqual(operational,[]);assert.equal(confirmed.exclusao.impacto.caixaRealAlterado,false);
  const filters={busca:'',inicio:null,fim:null,autorId:null,motivo:''};const list=await api('rpc_listar_emprestimos_excluidos145',[uid,g,JSON.stringify(filters),1,null,null]);assert.ok(list.totais.contratos>=3);assert.equal(list.itens.length,1);assert.ok(list.nextCursor);
  const next=await api('rpc_listar_emprestimos_excluidos145',[uid,g,JSON.stringify(filters),1,JSON.stringify(list.nextCursor),list.corte]);assert.deepEqual(next.totais,list.totais);assert.notEqual(next.itens[0].id,list.itens[0].id);
  const exact=await api('rpc_listar_emprestimos_excluidos145',[uid,g,JSON.stringify({...filters,busca:String(loan.id)}),100,null,null]);assert.ok(exact.itens.some(x=>x.contratoId===loan.id));const byCpf=await api('rpc_listar_emprestimos_excluidos145',[uid,g,JSON.stringify({...filters,busca:'123.456.789-09'}),100,null,null]);assert.equal(byCpf.totais.contratos,1);assert.equal(byCpf.itens[0].contratoId,loan.id);assert.equal(byCpf.itens[0].documentoMascarado,'***.***.***-09');
 });
 await test('integridade-precedentes',async()=>{await verifyAll();await ctx.rpc('emprestimos_excluidos145.verificar');let blocked=false;try{await sql('UPDATE public.parcelas SET status=$1 WHERE id=$2',['pendente',pid]);}catch(e){assert.ok(['55000','42501','23514'].includes(e.code));blocked=true;}assert.equal(blocked,true);await verifyAll();});
 return {status:'GREEN',cases:ctx.result.cases};
}

// Helper puro de ensaio; chamado APENAS no hook/run145 do runner coordenado.
// Sem cluster, rede, env, mocks, escrita de tombstone ou mudança de selo/guarda.
function journalProofs145(ctx, helpers) {
 const {db,sql,api,reject,assert,randomUUID,financial,createPeer}=ctx;
 const {uid,g,today,future,create,quote,request,execute}=helpers;
 const names={garantia:'rpc_salvar_garantias139_emprestimos_excluidos145',promessa:'rpc_salvar_promessas143_emprestimos_excluidos145',obrigacao:'rpc_executar_obrigacoes51_emprestimos_excluidos145'};
 const goods=[{descricao:'Bem sintético145',valorCombinado:null,observacoes:''}];
 const promise=cid=>({acao:'criar',contratoId:cid,tipo:'promessa',dataPrometida:future,descricao:'Promessa sintética de proteção145'});
 const cancel={acao:'cancelar',alvo:{tipo:'contrato'},reconhecoSemEstorno:true};
 const archive={acao:'arquivar',alvo:{tipo:'contrato'}};
 const req51=async(cid,proposta=cancel)=>{const q=await api('rpc_cotar_obrigacoes51',[uid,cid,JSON.stringify(proposta)]);return {contratoId:cid,proposta,estadoHash:q.estadoHash,dataCalculo:q.dataCalculo,motivo:'Metadados reais de proteção145'};};
 const send139=(cid,key,conn=db,versao=0,itens=goods,owner=uid)=>api(names.garantia,[owner,cid,key,versao,JSON.stringify(itens)],conn);
 const send143=(cid,key,conn=db,q=promise(cid),owner=uid)=>api(names.promessa,[owner,g,cid,key,JSON.stringify(q)],conn);
 const send51=(key,q,conn=db,owner=uid)=>api(names.obrigacao,[owner,key,JSON.stringify(q)],conn);
 const privateState=async cid=>(await sql(`SELECT jsonb_build_object(
 '139estado',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.contrato_id) FROM garantias139.estado x WHERE x.contrato_id=$1 LIMIT 1),
 '139journal',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.chave) FROM garantias139.journal x WHERE x.contrato_id=$1 LIMIT 1),
 '143registros',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.id) FROM promessas143.registros x WHERE x.contrato_id=$1 LIMIT 1),
 '143eventos',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.ordem) FROM promessas143.eventos x WHERE x.contrato_id=$1 LIMIT 1),
 '51operacoes',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.id) FROM obrigacoes51.operacoes x WHERE x.contrato_id=$1 LIMIT 1),
 '51cancelamentos',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.parcela_id) FROM obrigacoes51.cancelamentos x WHERE x.contrato_id=$1 LIMIT 1),
 '51encerramentos',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.contrato_id) FROM obrigacoes51.encerramentos x WHERE x.contrato_id=$1 LIMIT 1),
 '51arquivos',(SELECT jsonb_agg(to_jsonb(x) ORDER BY x.parcela_id NULLS FIRST) FROM obrigacoes51.arquivos x WHERE x.contrato_id=$1 LIMIT 1))::text j LIMIT 1`,[cid]))[0].j;
 const fake51=cid=>({contratoId:cid,proposta:cancel,estadoHash:'a'.repeat(64),dataCalculo:today,motivo:'Pedido novo recusado145'});
 async function tenant(cid,other) {
  await reject(()=>send139(cid,randomUUID(),db,0,goods,other),'42501');
  await reject(()=>send143(cid,randomUUID(),db,promise(cid),other),'42501');
  await reject(()=>send51(randomUUID(),fake51(cid),db,other),'42501');
 }
 async function replay() {
  const l=await create(),cid=l.id,k139=randomUUID(),k143=randomUUID(),k51=randomUUID(),ka=randomUUID();
  const fin=await financial();
  const r139=await send139(cid,k139),q143=promise(cid),r143=await send143(cid,k143,db,q143);
  const q51=await req51(cid),r51=await send51(k51,q51);
  assert.equal(r51.status,'confirmed');assert.equal(r51.resultado.acao,'cancelar');assert.equal(r51.resultado.valorRecebido,'0.00');
  const qa=await req51(cid,archive),ra=await send51(ka,qa);assert.equal(ra.resultado.acao,'arquivar');
  assert.equal(await financial(),fin,'journals139/143/renúncia/arquivo51 não alteram financeiro');
  await execute(randomUUID(),request(await quote(cid)));
  const frozen=await privateState(cid);
  assert.deepEqual(await send139(cid,k139),r139);
  assert.deepEqual(await send143(cid,k143,db,q143),r143);
  assert.deepEqual(await send51(k51,q51),r51);assert.deepEqual(await send51(ka,qa),ra);
  // Recovery continua diretamente nas RPCs antigas, inclusive depois da exclusão.
  assert.deepEqual(await api('rpc_consultar_intencao_promessas143',[uid,g,cid,k143,JSON.stringify(q143)]),{...r143,status:'confirmada'});
  assert.deepEqual(await api('rpc_conferir_obrigacoes51',[uid,k51,JSON.stringify(q51)]),r51);
  assert.deepEqual(await api('rpc_estado_garantias139',[uid,cid]),r139);
  await reject(()=>send139(cid,k139,db,0,[]),'23505');
  await reject(()=>send143(cid,k143,db,{...q143,descricao:'Payload conflitante145'}),'23505');
  await reject(()=>send51(k51,{...q51,motivo:'Payload conflitante145'}),'23505');
  await reject(()=>send139(cid,randomUUID(),db,1),'55000');
  await reject(()=>send143(cid,randomUUID()),'55000');
  await reject(()=>send51(randomUUID(),q51),'55000');
  await reject(()=>send51(randomUUID(),qa),'55000');
  assert.equal(await privateState(cid),frozen,'nenhum journal novo ou agregado mudou após tombstone');
  assert.equal(await financial(),fin,'replay/recusa mantém financeiro físico byte-exato');
  await tenant(cid,14502);
  return {cid,k139,k143,k51,ka};
 }
 async function atomic() {
  // Escritor primeiro: exclusão NÃO pode confirmar até o commit do journal.
  for(const family of ['garantia','promessa','obrigacao']) {
   const l=await create(),cid=l.id,k=randomUUID(),q51=await req51(cid),deleteReq=request(await quote(cid)),deleteKey=randomUUID();
   const peer=await createPeer();
   try {
    await peer.query('BEGIN');
    const result=family==='garantia'?await send139(cid,k,peer):family==='promessa'?await send143(cid,k,peer):await send51(k,q51,peer);
    assert.ok(result);
    await reject(()=>execute(deleteKey,deleteReq),'55P03');
    await peer.query('COMMIT');
    // Cotação é reobtida pois renúncia51 muda estadoObrigacoes (nunca ledger).
    await execute(deleteKey,request(await quote(cid)));
    const frozen=await privateState(cid);
    await reject(()=>family==='garantia'?send139(cid,randomUUID(),db,1):family==='promessa'?send143(cid,randomUUID()):send51(randomUUID(),q51),'55000');
    assert.equal(await privateState(cid),frozen,family+' writer-first/commit');
   } finally {await peer.query('ROLLBACK').catch(()=>{});await peer.end();}
  }
  // Exclusão primeiro: as três intenções esperam no owner145 e não passam após commit.
  const l=await create(),cid=l.id,q51=await req51(cid),deleteReq=request(await quote(cid)),peer=await createPeer();
  const frozen=await privateState(cid),keys=[randomUUID(),randomUUID(),randomUUID()];
  try {
   await peer.query('BEGIN');await execute(randomUUID(),deleteReq,peer);
   await reject(()=>send139(cid,keys[0]),'55P03');await reject(()=>send143(cid,keys[1]),'55P03');await reject(()=>send51(keys[2],q51),'55P03');
   await peer.query('COMMIT');
   await reject(()=>send139(cid,keys[0]),'55000');await reject(()=>send143(cid,keys[1]),'55000');await reject(()=>send51(keys[2],q51),'55000');
   assert.equal(await privateState(cid),frozen,'exclusion-first impede três novos journals');
  } finally {await peer.query('ROLLBACK').catch(()=>{});await peer.end();}
  // Rollback de exclusão não transforma UUID recusado por lock em fence: pode executar.
  const l2=await create(),c2=l2.id,kr=randomUUID(),r2=request(await quote(c2)),p2=await createPeer();
  try {
   await p2.query('BEGIN');await execute(randomUUID(),r2,p2);
   await reject(()=>send139(c2,kr),'55P03');await p2.query('ROLLBACK');
   assert.equal((await send139(c2,kr)).versao,1);
  } finally {await p2.query('ROLLBACK').catch(()=>{});await p2.end();}
 }
 return {tenant,replay,atomic};
}
