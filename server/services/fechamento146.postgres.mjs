// Importado pelo runner PG17 do pai. Nunca inicia banco, instala deps ou lê env.
export const installation146={
 schema:'fechamento146',migration:'drizzle/0080_fechamento_diario146.sql',
 publicFunctions:['prever','consultar','listar','executar','conferir'].map(n=>'public.rpc_'+n+'_fechamento146'),
 addedTriggers:[],casTables:['public.caixa37_manifesto'],
 fixture:'Basta fixture145 básica do runner: owners14501/14502/14504, conta14501 e generation, com instalação até0078+0079+0080. run146 cria sua exclusão por RPCs reais; não exige run145. Não usar produção.',
};
export async function run146(ctx){
 const {db,sql,api,reject,assert,randomUUID,financial,verifyAll,createPeer,test,fixture145}=ctx;
 const uid=14501,other=14502,kid=14504,g=fixture145.generation,ss='a'.repeat(64);
 const today=(await sql("SELECT (clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date::text d LIMIT 1"))[0].d;
 const yesterday=(await sql("SELECT ((clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-1)::text d LIMIT 1"))[0].d;
 const tomorrow=(await sql("SELECT ((clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date+1)::text d LIMIT 1"))[0].d;
 const preview=(day=today,owner=uid,session=ss,conn=db)=>api('rpc_prever_fechamento146',[owner,g,day,session],conn);
 const history=(day=today,owner=uid)=>api('rpc_consultar_fechamento146',[owner,g,day,ss]);
 const counts=p=>p.snapshot.contas.map(c=>({contaId:c.contaId,valor:c.tipo==='caixa'&&c.esperado.startsWith('-')?'0.00':c.esperado,motivo:'Conferência manual sintética146'}));
 const closeRequest=(p,extra={})=>({acao:'fechar',data:p.data,sessionScope:ss,versaoEsperada:p.versao,estadoHash:p.estadoHash,contagens:counts(p),observacao:'Conferência sintética146',motivoRetrospectivo:p.data<today?'Declaração retrospectiva sintética146':'',confirmado:true,...extra});
 const exec=(key,req,conn=db)=>api('rpc_executar_fechamento146',[uid,g,key,JSON.stringify(req)],conn);
 const check=(key,req,conn=db)=>api('rpc_conferir_fechamento146',[uid,g,key,JSON.stringify(req)],conn);
 const reop=f=>({acao:'reabrir',data:f.fechamento.data,sessionScope:ss,versaoEsperada:f.evento.versao,fechamentoId:f.fechamento.id,motivo:'Nova conferência explícita sintética146',confirmado:true});
 const despesa=async(day,value='1.00')=>{const d=await api('rpc_criar_despesa_prospectiva',[uid,'Despesa sintética146','outros',value,day,null,randomUUID()]);return api('rpc_pagar_despesa_prospectiva',[uid,d.despesaId,uid,day,randomUUID()]);};
 const prepareExclusion=async()=>{
  // Setup próprio146: somente writers/RPCs reais sobre a fixture básica145.
  // Executado antes da primeira prévia; não depende de cenários/tombstones145.
  const who=fixture145.tenantA;assert.equal(who.uid,uid);assert.equal(who.clienteId,uid);assert.equal(who.contaId,14501);
  const due=(await sql("SELECT ((date_trunc('month',clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')+interval '2 month')::date+9)::text d LIMIT 1"))[0].d;
  const loan=await api('rpc_criar_emprestimo_multimodal',[who.uid,randomUUID(),who.clienteId,who.contaId,'mensal','mensal','100.00','10.00',1,today,today,[due],'Empréstimo sintético de reconciliação146',null,'0.0000','0.0000']);
  assert.equal(loan.success,true);assert.ok(Number.isSafeInteger(loan.id)&&loan.id>0);
  const quote=await api('rpc_cotar_emprestimos_excluidos145',[uid,g,loan.id]);
  assert.equal(quote.ownerId,uid);assert.equal(quote.generation,g);assert.equal(quote.contratoId,loan.id);assert.equal(quote.referencia,today);
  assert.deepEqual(JSON.parse(quote.snapshotCanonical),quote.snapshot);assert.ok(quote.snapshot.movimentos.length>0);
  assert.ok(quote.snapshot.movimentos.every(m=>m.conta_caixa_id===who.contaId&&m.contrato_id===loan.id));
  const request={contratoId:quote.contratoId,estadoHash:quote.estadoHash,referencia:quote.referencia,motivo:'Retirada operacional sintética de reconciliação146',destinoSaldo:'retirada_operacional',reconheceRetirada:true,reconheceSemDevolucao:true};
  const key=randomUUID(),before=await financial();
  const confirmed=await api('rpc_executar_emprestimos_excluidos145',[uid,g,key,JSON.stringify(request)]);
  assert.equal(confirmed.status,'confirmada');assert.equal(confirmed.ownerId,uid);assert.equal(confirmed.generation,g);assert.equal(confirmed.requestId,key);assert.deepEqual(confirmed.request,request);
  assert.equal(confirmed.exclusao.contratoId,loan.id);assert.deepEqual(confirmed.exclusao.snapshot,quote.snapshot);assert.equal(confirmed.exclusao.snapshotHash,ctx.hash(confirmed.exclusao.snapshotCanonical));
  assert.equal(confirmed.exclusao.impacto.caixaRealAlterado,false);assert.equal(await financial(),before,'exclusão sintética146 preserva financeiro físico');
  return confirmed.exclusao;
 };
 let p,req,rid,result,opened,excluded;
 await test('146-01-fluxo-real-contagem-diferenca',async()=>{
  excluded=await prepareExclusion();
  p=await preview();assert.ok(p.snapshot.contas.length>0);req=closeRequest(p);rid=randomUUID();const before=await financial();result=await exec(rid,req);
  assert.equal(result.status,'confirmada');assert.equal(result.evento.tipo,'fechar');assert.equal(await financial(),before);assert.equal(result.fechamento.snapshotHash,ctx.hash(result.fechamento.snapshotCanonical));
  const diff=result.fechamento.contagens[0];assert.equal(typeof diff.diferenca,'string');assert.equal((await history()).situacao,'fechado');
 });
 await test('146-02-uuid-replay-payload-imutavel',async()=>{
  assert.deepEqual(await exec(rid,req),result);assert.deepEqual(await check(rid,req),result);
  await reject(()=>exec(rid,{...req,observacao:'Outro payload para o mesmo UUID'}),'23505');
  const n=await sql('SELECT count(*)::integer n FROM fechamento146.fechamentos WHERE owner_id=$1 AND generation=$2 AND request_id=$3 LIMIT 1',[uid,g,rid]);assert.equal(n[0].n,1);
 });
 await test('146-03-reabrir-preserva-snapshot-sucessora',async()=>{
  const before=await financial(),reopen=reop(result);opened=await exec(randomUUID(),reopen);assert.equal(opened.evento.tipo,'reabrir');assert.deepEqual(opened.fechamento,result.fechamento);assert.equal(await financial(),before);
  const h=await history();assert.equal(h.situacao,'reaberto');assert.equal(h.fechamentos.length,1);assert.equal(h.eventos.length,2);assert.deepEqual(h.fechamentos[0].snapshot,result.fechamento.snapshot);
  const next=closeRequest(await preview());const second=await exec(randomUUID(),next);assert.notEqual(second.fechamento.id,result.fechamento.id);assert.equal(second.evento.versao,3);assert.equal((await history()).fechamentos.length,2);
  await reject(()=>sql('UPDATE fechamento146.fechamentos SET observacao=$1 WHERE id=$2',['Alterar',result.fechamento.id]),'42501');
  await reject(()=>sql('DELETE FROM fechamento146.eventos WHERE owner_id=$1',[uid]),'42501');
  await reject(()=>sql('TRUNCATE fechamento146.intencoes'),'42501');
  result=second;req=next;rid=second.requestId;
 });
 await test('146-04-contagem-exata-zero-desconhecido',async()=>{
  opened=await exec(randomUUID(),reop(result));const q=await preview(),r=closeRequest(q);
  for(const cs of [[],[...r.contagens,r.contagens[0]],r.contagens.map((c,i)=>i?c:{...c,valor:'1.001'}),r.contagens.map((c,i)=>i?c:{...c,valor:''}),r.contagens.map((c,i)=>i?c:{...c,valor:null}),r.contagens.map((c,i)=>i?c:{...c,contaId:2147483000})])await reject(()=>exec(randomUUID(),{...r,contagens:cs}),'22023');
  const zero=r.contagens.map(c=>({...c,valor:'0.00',motivo:'Zero explicitamente contado sintético146'}));result=await exec(randomUUID(),{...r,contagens:zero});assert.ok(result.fechamento.contagens.every(c=>c.valor==='0.00'));
  await reject(()=>exec(randomUUID(),{...reop(result),motivo:''}),'22023');
  // Carry de 25 para26 dígitos sem fixture/DML artificial: despesa nativa torna
  // o esperado operacional -1.00; contagem física continua positiva e válida.
  await exec(randomUUID(),reop(result));await despesa(today,'1001.00');
  const extremePreview=await preview(),account=extremePreview.snapshot.contas.find(c=>c.contaId===fixture145.tenantA.contaId);
  assert.ok(account);assert.equal(account.esperado,'-1.00');
  const extreme=closeRequest(extremePreview);extreme.contagens=extreme.contagens.map(c=>c.contaId===account.contaId?{...c,valor:'9999999999999999999999999.99',motivo:'Carry positivo exato sintético146'}:c);
  const extremeKey=randomUUID(),beforeExtreme=await financial();result=await exec(extremeKey,extreme);
  assert.equal(result.fechamento.contagens.find(c=>c.contaId===account.contaId).diferenca,'10000000000000000000000000.99');
  assert.equal(await financial(),beforeExtreme);assert.deepEqual(await exec(extremeKey,extreme),result);assert.deepEqual(await check(extremeKey,extreme),result);
  assert.deepEqual((await history()).fechamentos.at(-1),result.fechamento);
 });
 await test('146-05-resultado-incerto-fence',async()=>{
  await exec(randomUUID(),reop(result));const r=closeRequest(await preview()),key=randomUUID();await exec(key,r);const recovered=await check(key,r);assert.equal(recovered.status,'confirmada');result=recovered;
  const absent=randomUUID(),fence=await check(absent,r);assert.equal(fence.status,'nao_executada');await reject(()=>exec(absent,r),'23505');assert.deepEqual(await check(absent,r),fence);
 });
 await test('146-06-tenant-generation-session-perfil',async()=>{
  const foreign=await history(today,other);assert.equal(foreign.eventos.length,0);assert.equal(foreign.fechamentos.length,0);
  const q=await preview();await reject(()=>api('rpc_prever_fechamento146',[uid,g+1,today,ss]),'55000');await reject(()=>preview(today,kid),'42501');
  await reject(()=>exec(randomUUID(),{...reop(result),fechamentoId:randomUUID()}),'40001');
  const old=closeRequest(q);await exec(randomUUID(),reop(result));const next=await preview(today,uid,'b'.repeat(64));await reject(()=>exec(randomUUID(),{...closeRequest(next),sessionScope:ss}),'40001');
  await reject(()=>exec(randomUUID(),old),'40001');
 });
 await test('146-07-concorrencia-lock-CAS',async()=>{
  const q=await preview(),r=closeRequest(q),key=randomUUID(),peer=await createPeer();try{
   await peer.query('BEGIN');await peer.query('SELECT pg_advisory_xact_lock(22022,$1)',[uid]);await reject(()=>exec(key,r),'40001');await peer.query('ROLLBACK');
   const first=await exec(key,r);await reject(()=>exec(randomUUID(),r),'40001');assert.equal((await check(key,r)).fechamento.id,first.fechamento.id);result=first;
   await peer.query('BEGIN');await peer.query('SELECT pg_advisory_xact_lock(145145,$1)',[uid]);await reject(()=>preview(),'55P03');await peer.query('ROLLBACK');
  }finally{await peer.query('ROLLBACK').catch(()=>{});await peer.end();}
 });
 await test('146-08-evento-posterior-retrospectiva',async()=>{
  const saved=result.fechamento.snapshot;await despesa(tomorrow);assert.equal((await history()).situacao,'fechado');await despesa(today);assert.equal((await history()).situacao,'fechado_com_evento_posterior');assert.deepEqual((await history()).fechamentos.at(-1).snapshot,saved);
  await reject(()=>preview(tomorrow),'22023');const past=await preview(yesterday),r=closeRequest(past);await reject(()=>exec(randomUUID(),{...r,motivoRetrospectivo:''}),'22023');const pastClosed=await exec(randomUUID(),r);assert.equal(pastClosed.fechamento.motivoRetrospectivo,r.motivoRetrospectivo);
  await despesa(yesterday);assert.equal((await history(yesterday)).situacao,'fechado_com_evento_posterior');
 });
 await test('146-09-excluidos-ledger-whole-lista',async()=>{
  const q=await preview(),markers=await api('rpc_marcadores_emprestimos_excluidos145',[uid,g,0,500,null,null]);assert.ok(markers.itens.length>0);
  const ownMarker=markers.itens.find(m=>m.contratoId===excluded.contratoId);assert.ok(ownMarker,'marcador da exclusão criada pelo próprio run146');
  assert.deepEqual(ownMarker.transacaoIds,excluded.snapshot.movimentos.map(m=>m.id));assert.ok(ownMarker.transacaoIds.length>0);
  for(const id of ownMarker.transacaoIds){assert.ok(q.snapshot.omitidos.some(m=>m.id===id));assert.equal(q.snapshot.movimentos.some(m=>m.id===id),false);}
  const tids=new Set(markers.itens.flatMap(m=>m.transacaoIds));assert.ok(q.snapshot.omitidos.some(m=>tids.has(m.id)));assert.equal(q.snapshot.movimentos.some(m=>tids.has(m.id)),false);
  const h=await history();assert.deepEqual(h.fechamentos.at(-1).snapshot,result.fechamento.snapshot);
  const list=await api('rpc_listar_fechamento146',[uid,g,yesterday,today,0,1,ss]);assert.equal(list.total,2);assert.equal(list.itens.length,1);assert.equal(list.nextOffset,1);
  const next=await api('rpc_listar_fechamento146',[uid,g,yesterday,today,1,1,ss]);assert.equal(next.itens[0].data,yesterday);assert.equal(next.nextOffset,null);
  // Validação whole-owner é chamada mesmo na data vazia/remota; adulteração no
  // livro é exercida via função canônica e não desativando triggers predecessores.
  await ctx.rpc('public.caixa37_validar_livro',[uid]);
 });
 await test('146-10-ACL-privado-integridade-predecessores',async()=>{
  for(const role of ['anon','authenticated']){await sql('SET ROLE '+role);try{await reject(()=>sql('SELECT public.rpc_prever_fechamento146($1,$2,$3,$4)',[uid,g,today,ss]),'42501');}finally{await sql('RESET ROLE');}}
  await sql('SET ROLE service_role');try{await reject(()=>sql('SELECT id FROM fechamento146.fechamentos LIMIT 1'),'42501');await reject(()=>sql('SELECT fechamento146.hash($1::jsonb)',['{}']),'42501');}finally{await sql('RESET ROLE');}
  const acl=await sql("SELECT p.oid::regprocedure::text name,has_function_privilege('anon',p.oid,'EXECUTE') a,has_function_privilege('authenticated',p.oid,'EXECUTE') b FROM pg_proc p WHERE p.pronamespace='fechamento146'::regnamespace OR p.proname LIKE 'rpc_%fechamento146' ORDER BY p.oid LIMIT 100");for(const f of acl){assert.equal(f.a,false);assert.equal(f.b,false);}await verifyAll();await ctx.rpc('emprestimos_excluidos145.verificar');
 });
 return {status:'GREEN',cases:ctx.result.cases};
}
