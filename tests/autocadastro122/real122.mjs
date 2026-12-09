// Hook REAL122. NÃO executado pelo autor. Apenas dados sintéticos e predecessoras REAIS.
// Pode ser chamado também pelo harness de catálogo completo do pai após 74+75 byte-exatos.
import pg from 'pg';
import { createHash } from 'node:crypto';
import { prepare122 } from './guardas-clientes122.mjs';
export async function run({db,sql,rpc,reject,assert,save,financial,result,config,read,hash,candidate,randomUUID}) {
 assert.equal(result.mode,'green');assert.equal(process.argv[3],'private');assert.equal(result.regressions51,31);
 assert.equal(result.real115?.status,'GREEN','75 real deve preceder122 sem transformar seus bytes');
 assert.equal(hash(read(candidate+'/drizzle/0075_reconciliacao_vinculos.sql')),'8668d8133b6a80daf2517a0495e4ddda3b28e459d6134f6350f0f8421fe393d0');
 const inheritedFullGate=process.env.R2_REQUIRE_VENDAS73_122==='1';
 if(inheritedFullGate)assert.ok((await sql("SELECT to_regprocedure('vendas73.guardar()') present LIMIT 1"))[0].present,'gate completo exige vendas73 real previamente instalada, nunca stub');
 const role=(await sql('SELECT rolsuper,rolbypassrls FROM pg_roles WHERE rolname=current_user LIMIT 1'))[0];assert.deepEqual(role,{rolsuper:false,rolbypassrls:false});
 // Auditoria adicional incondicional: existência isolada de guardar() não prova convivência.
 // Runner115 sem74 deve bloquear; este hook não instala/substitui/re-sela predecessoras.
 const clientGuards122=await prepare122({sql,assert,read,hash,candidate,save,result});
 const check=async()=>{await rpc('public.caixa37_verificar');await rpc('obrigacoes51.verificar');};await check();
 const snapshots=async()=>({
  functions:(await sql("SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid)::text j FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname !~ '^pg_' AND n.nspname NOT IN('information_schema','extensions','autocadastro122') LIMIT 1"))[0].j,
  triggers:(await sql("SELECT jsonb_agg(jsonb_build_array(t.oid,to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid)::text j FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname !~ '^pg_' AND n.nspname NOT IN('information_schema','extensions','autocadastro122') LIMIT 1"))[0].j,
 });
 const canonicalFinancial=async()=>(await sql("SELECT jsonb_build_object('contas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contas_caixa x LIMIT 1),'ledger',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.transacoes_caixa x LIMIT 1),'contratos',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contratos x LIMIT 1),'parcelas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.parcelas x LIMIT 1),'historico',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contrato_historico x LIMIT 1))::text j LIMIT 1"))[0].j;
 const allData=async()=>{const rows=await sql("SELECT quote_ident(n.nspname)||'.'||quote_ident(c.relname) name FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind='r' AND n.nspname !~ '^pg_' AND n.nspname NOT IN('information_schema','extensions','autocadastro122') ORDER BY c.oid LIMIT 1000");assert.ok(rows.length<1000);const o={};for(const r of rows)o[r.name]=(await sql(`SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY to_jsonb(x)::text),'[]'::jsonb)::text j FROM ${r.name} x LIMIT 1`))[0].j;return o;};
 const ddl=read(candidate+'/drizzle/0076_autocadastro_clientes.sql');save('122-source-exact.sql',ddl);
 const before=await snapshots(),f0=await canonicalFinancial(),data0=await allData();
 await sql('BEGIN');await sql("ALTER FUNCTION public.caixa37_hash(jsonb) SET search_path=public");await reject(()=>sql(ddl));await sql('ROLLBACK');
 assert.equal((await sql("SELECT to_regnamespace('autocadastro122') n LIMIT 1"))[0].n,null);assert.equal(await canonicalFinancial(),f0);
 await sql('BEGIN');await sql('CREATE FUNCTION public.unexpected122() RETURNS integer LANGUAGE sql AS $$ SELECT 1 $$');await reject(()=>sql(ddl));await sql('ROLLBACK');
 await sql(ddl);await check();
 const data1=await allData();const oldSeal=JSON.parse(data0['public.caixa37_manifesto']);const newSeal=JSON.parse(data1['public.caixa37_manifesto']);assert.equal(oldSeal.length,1);assert.equal(newSeal.length,1);assert.notEqual(oldSeal[0].assinatura,newSeal[0].assinatura);delete oldSeal[0].assinatura;delete newSeal[0].assinatura;assert.deepEqual(newSeal,oldSeal);delete data0['public.caixa37_manifesto'];delete data1['public.caixa37_manifesto'];assert.deepEqual(data1,data0,'install only CAS37; ALL other predecessor data byte-exact');
 const after=await snapshots();assert.equal(after.triggers,before.triggers,'old triggers byte-exact');
 const oldFunctions=JSON.parse(before.functions),newFunctions=JSON.parse(after.functions);for(const row of oldFunctions)assert.deepEqual(newFunctions.find(n=>n[0]===row[0]),row,'old function byte-exact including ACL');assert.equal(newFunctions.length-oldFunctions.length,3);assert.equal(await canonicalFinancial(),f0,'install preserves PG canonical NUMERIC text');
 const witness=(await sql('SELECT id,antes37,depois37,funcoes_novas,financeiro_hash FROM autocadastro122.instalacao ORDER BY id LIMIT 2'));assert.equal(witness.length,1);assert.equal(witness[0].funcoes_novas.length,3);assert.equal(new Set(witness[0].funcoes_novas).size,3);
 await reject(()=>sql(ddl),'55000');await sql('ROLLBACK');await check();
 const acl=await sql("SELECT n.nspname,c.relname,c.relrowsecurity,has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') permitted FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='autocadastro122' AND c.relkind='r' ORDER BY c.relname LIMIT 20");assert.equal(acl.length,5);for(const row of acl){assert.equal(row.relrowsecurity,true);assert.equal(row.permitted,false);}
 const peer=new pg.Client(config);await peer.connect();await peer.query("SET TimeZone='UTC'; SET statement_timeout='20s'");
 const api=async(name,args=[],connection=db)=>{await connection.query('SET ROLE service_role');try{return (await connection.query(`SELECT public.rpc_${name}_autocadastro122(${args.map((_,i)=>'$'+(i+1)).join(',')}) r`,args)).rows[0].r;}finally{await connection.query('RESET ROLE');}};
 const priv=(uid,pedido,connection)=>api('privado',[uid,pedido],connection);
 const pub=(h,chave,payload)=>api('publico',['submeter',h,chave,payload]);
 const mint=()=>createHash('sha256').update(randomUUID()).digest('hex');
 const issue=async(uid=12201)=>{const h=mint(),chave=randomUUID();return {h,chave,response:await priv(uid,{acao:'emitir',chave,tokenHash:h})};};
 const pending=(uid=12201)=>priv(uid,{acao:'pendentes',offset:0});
 await sql("INSERT INTO public.users(id,role) VALUES(12201,'user'),(12202,'admin'),(12203,'user')");
 // Employee ownership NEVER disqualifies an owner. Other fields from physical fixture are synthetic only.
 await sql("INSERT INTO public.koletores(id,user_id,nome,perfil,ativo) VALUES(12201,12201,'Empregado sintético122','koletor',true)");
 const runtimeFinancial=await canonicalFinancial();
 try {
  const link=await issue(),h=link.h,lid=link.response.link.id;assert.equal(link.response.status,'issued');assert.ok(!JSON.stringify(link.response).includes(h));
  await reject(()=>priv(0,{acao:'listar'}),'42501');await reject(()=>priv(-1,{acao:'listar'}),'42501');await reject(()=>priv(2147483647,{acao:'listar'}),'42501');assert.equal((await issue(12202)).response.status,'issued','admin is valid owner for122');
  await reject(()=>priv(12201,{acao:'emitir',chave:link.chave,tokenHash:mint()}),'23505');assert.equal((await priv(12201,{acao:'recuperar',tipo:'emissao',chave:link.chave})).link.id,lid);
  assert.deepEqual(await api('publico',['contexto',h,null,null]),{status:'ready'});assert.deepEqual(await api('publico',['contexto',mint(),null,null]),{status:'unavailable'});
  const key=randomUUID(),payload={nome:'Pessoa sintética122',telefone:'+55 11 90000-0000',email:'synthetic122@example.invalid'};
  assert.deepEqual(await pub(h,key,payload),{status:'received'});assert.deepEqual(await pub(h,key,payload),{status:'received'});assert.deepEqual(await pub(h,key,{...payload,nome:'Pessoa alterada122'}),{status:'conflict'});
  for(const bad of [{nome:'x'}, {...payload,score:999},{...payload,user_id:12203},{...payload,nome:'a\ncontrole'}, {...payload,email:'invalido'},{...payload,telefone:'1'.repeat(21)},{...payload,email:'a'.repeat(321)}])assert.deepEqual(await pub(h,randomUUID(),bad),{status:'invalid'});
  const ps=await pending();assert.equal(ps.total,1);const sid=ps.solicitacoes[0].id;assert.equal(ps.solicitacoes[0].nome,payload.nome);assert.equal((await pending(12203)).total,0);
  const intent={chave:randomUUID(),solicitacaoId:sid,acao:'aprovar'};
  await reject(()=>priv(12203,{acao:'decidir',intent}),'42501');
  await clientGuards122.check('before-approval');
  const approvalDataBefore=await allData(),approvalFinancialBefore=await canonicalFinancial();
  const [r1,r2]=await Promise.all([priv(12201,{acao:'decidir',intent}),priv(12201,{acao:'decidir',intent},peer)]);assert.deepEqual(r1,r2);assert.equal(r1.result.estado,'aprovado');const cid=r1.result.clienteId;
  const client=(await sql('SELECT id,user_id,nome,telefone,email,ativo,tipo_cliente FROM public.clientes WHERE id=$1 LIMIT 1',[cid]))[0];assert.equal(client.user_id,12201);assert.equal(client.nome,payload.nome);assert.equal(client.ativo,true);assert.equal(client.tipo_cliente,'emprestimo');
  assert.equal(client.telefone,payload.telefone);assert.equal(client.email,payload.email);
  // Filtra apenas o novo ID no PG: igualdade canônica mantém escala NUMERIC e NULL.
  const priorClients=(await sql("SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY to_jsonb(x)::text),'[]'::jsonb)::text j FROM public.clientes x WHERE id<>$1 LIMIT 1",[cid]))[0].j;
  assert.equal(priorClients,approvalDataBefore['public.clientes'],'aprovação não altera clientes preexistentes');
  const approvalDataAfter=await allData();delete approvalDataBefore['public.clientes'];delete approvalDataAfter['public.clientes'];
  assert.deepEqual(approvalDataAfter,approvalDataBefore,'aprovação não adota/escreve nenhum predecessor exceto INSERT Cliente');
  assert.equal((await sql('SELECT count(*)::int n FROM public.clientes WHERE id=$1 LIMIT 1',[cid]))[0].n,1,'duas aprovações concorrentes, um Cliente');
  assert.equal(await canonicalFinancial(),approvalFinancialBefore,'aprovação preserva financeiro canônico');
  await clientGuards122.check('after-approval');
  result.pg12202.approval={sameUUIDConcurrent:true,oneClient:true,allPredecessorDataExceptNewClientExact:true,financialCanonicalExact:true,allFiveGuardsAndClientTriggersExact:true};
  assert.deepEqual(await priv(12201,{acao:'recuperar',tipo:'decisao',chave:intent.chave}),r1);assert.deepEqual(await priv(12201,{acao:'decidir',intent:{...intent,chave:randomUUID()}}),r1);
  await reject(()=>priv(12201,{acao:'decidir',intent:{...intent,acao:'rejeitar'}}),'23505');
  const row=(await sql('SELECT nome,telefone,email,estado FROM autocadastro122.solicitacoes WHERE id=$1 LIMIT 1',[sid]))[0];assert.deepEqual(row,{nome:null,telefone:null,email:null,estado:'aprovado'});
  await priv(12201,{acao:'revogar',linkId:lid});assert.deepEqual(await pub(h,key,payload),{status:'unavailable'});assert.deepEqual(await priv(12201,{acao:'decidir',intent}),r1,'approved replay survives revocation');
  await sql('DELETE FROM public.clientes WHERE id=$1',[cid]);assert.deepEqual(await priv(12201,{acao:'decidir',intent}),r1,'deleted client NEVER recreated');assert.equal((await sql('SELECT count(*)::int n FROM public.clientes WHERE id=$1 LIMIT 1',[cid]))[0].n,0);
  const l2=await issue();await pub(l2.h,randomUUID(),{nome:'Rejeição sintética122'});let p=(await pending()).solicitacoes[0];const rejectIntent={chave:randomUUID(),solicitacaoId:p.id,acao:'rejeitar'};const rejected=await priv(12201,{acao:'decidir',intent:rejectIntent});assert.equal(rejected.result.estado,'rejeitado');assert.equal(rejected.result.clienteId,null);assert.deepEqual(await priv(12201,{acao:'decidir',intent:{...rejectIntent,chave:randomUUID(),acao:'aprovar'}}),rejected);
  await pub(l2.h,randomUUID(),{nome:'Revogação sintética122'});p=(await pending()).solicitacoes[0];await priv(12201,{acao:'revogar',linkId:l2.response.link.id});await reject(()=>priv(12201,{acao:'decidir',intent:{chave:randomUUID(),solicitacaoId:p.id,acao:'aprovar'}}),'23514');
  const l3=await issue();await pub(l3.h,randomUUID(),{nome:'Expiração sintética122'});p=(await pending()).solicitacoes.find(x=>x.linkId===l3.response.link.id);await sql("UPDATE autocadastro122.solicitacoes SET expira_em=clock_timestamp()-interval '1 second' WHERE id=$1",[p.id]);await reject(()=>priv(12201,{acao:'decidir',intent:{chave:randomUUID(),solicitacaoId:p.id,acao:'aprovar'}}),'23514');await pending();assert.equal((await sql('SELECT nome FROM autocadastro122.solicitacoes WHERE id=$1 LIMIT 1',[p.id]))[0].nome,null);
  await sql("UPDATE autocadastro122.links SET expira_em=clock_timestamp()-interval '1 second' WHERE id=$1",[l3.response.link.id]);assert.deepEqual(await pub(l3.h,randomUUID(),{nome:'Expirado122'}),{status:'unavailable'});
  // Limits fixtures change ONLY private122 counters, never any financial/source seal.
  const rollbackLink=await issue();await pub(rollbackLink.h,randomUUID(),{nome:'Rollback sintético122'});const rollbackRequest=(await pending()).solicitacoes.find(x=>x.linkId===rollbackLink.response.link.id);const rollbackIntent={chave:randomUUID(),solicitacaoId:rollbackRequest.id,acao:'aprovar'};
  const clientsBefore=(await sql('SELECT count(*)::int n FROM public.clientes LIMIT 1'))[0].n;
  // Failure AFTER INSERT/status but BEFORE journal commit. Private fixture trigger only, removed exactly.
  await sql("CREATE FUNCTION autocadastro122.test_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'synthetic rollback122' USING ERRCODE='23514'; END $$; CREATE TRIGGER synthetic_fail122 BEFORE INSERT ON autocadastro122.decisoes FOR EACH ROW EXECUTE FUNCTION autocadastro122.test_fail()");
  await reject(()=>priv(12201,{acao:'decidir',intent:rollbackIntent}),'23514');
  assert.equal((await sql('SELECT count(*)::int n FROM public.clientes LIMIT 1'))[0].n,clientsBefore);assert.equal((await sql('SELECT estado FROM autocadastro122.solicitacoes WHERE id=$1 LIMIT 1',[rollbackRequest.id]))[0].estado,'pendente');
  assert.equal((await priv(12201,{acao:'recuperar',tipo:'decisao',chave:rollbackIntent.chave})).status,'not_found');
  await sql('DROP TRIGGER synthetic_fail122 ON autocadastro122.decisoes; DROP FUNCTION autocadastro122.test_fail()');
  assert.equal((await priv(12201,{acao:'decidir',intent:rollbackIntent})).result.estado,'aprovado','same UUID after known rollback remains safe');
  const l4=await issue();await sql("UPDATE autocadastro122.links SET contexto_janela=date_trunc('minute',clock_timestamp()),contexto_n=30 WHERE id=$1",[l4.response.link.id]);assert.deepEqual(await api('publico',['contexto',l4.h,null,null]),{status:'limited'});
  await sql("UPDATE autocadastro122.links SET contexto_n=0,envio_dia=(clock_timestamp() AT TIME ZONE 'UTC')::date,envio_n=100 WHERE id=$1",[l4.response.link.id]);assert.deepEqual(await pub(l4.h,randomUUID(),{nome:'Limitado122'}),{status:'limited'});
  await sql("UPDATE autocadastro122.links SET contexto_n=0,envio_n=0 WHERE id=$1",[l4.response.link.id]);
  // 500 live pending requests caps the owner even with new UUIDs/tokens. Remove fixture-only rows afterwards.
  await sql("INSERT INTO autocadastro122.solicitacoes(owner_id,link_id,chave,payload_hash,nome) SELECT 12201,$1,gen_random_uuid(),repeat('a',64),'Cap sintético122' FROM generate_series(1,500-(SELECT count(*)::int FROM autocadastro122.solicitacoes WHERE owner_id=12201 AND estado='pendente' AND expira_em>clock_timestamp()))",[l4.response.link.id]);
  assert.equal((await pending()).total,500);assert.deepEqual(await pub(l4.h,randomUUID(),{nome:'Acima do teto122'}),{status:'limited'});
  assert.equal((await priv(12201,{acao:'pendentes',offset:25})).solicitacoes.length,25);
  await sql("DELETE FROM autocadastro122.solicitacoes WHERE owner_id=12201 AND nome='Cap sintético122'");
  let activeLinks=(await priv(12201,{acao:'listar'})).links.length;while(activeLinks++<10)await issue();await reject(()=>issue(),'23514');
  await sql("UPDATE autocadastro122.ingresso SET janela=date_trunc('minute',clock_timestamp()),n=999 WHERE id=1");const ingress=await Promise.all([api('ingresso'),api('ingresso',[],peer)]);assert.equal(ingress.filter(x=>x.permitido).length,1);assert.deepEqual(await api('ingresso'),{permitido:false});
  assert.equal(await canonicalFinancial(),runtimeFinancial,'ALL runtime actions leave financial rows byte-exact');assert.equal((await snapshots()).triggers,before.triggers);await check();
  await clientGuards122.check('final');result.pg12202.status='EXECUTED_REAL_GUARDS_APPROVAL_BY_PARENT_ONLY';save('pg122-02-evidence.json',result.pg12202);
  result.real122={status:'EXECUTED_BY_PARENT_ONLY',productionSQLSha256:hash(ddl),singleRunnerCluster:true,regressions51:31,threeFacades:true,allOldFunctionsIntact:true,oldTriggersIntact:true,financialCanonicalExact:true,witness,acl,
   vendas73Present:(await sql("SELECT to_regprocedure('vendas73.guardar()') IS NOT NULL present LIMIT 1"))[0].present};
  save('real122-evidence.json',result.real122);
 } finally {await peer.end();}
}
