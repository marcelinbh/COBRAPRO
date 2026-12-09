// PG122-02: auditoria de convivência, NÃO instalador74 nem composição focal guard73.
// Só deve ser chamada em um catálogo previamente composto. Nenhum DDL/reseal neste módulo.
export const qualification122='REQUIRES_PRECOMPOSED_REAL74_CLIENT_GUARDS';
const guards=[
 {signature:'public.legados_guardar()',trigger:'a_legados_protocolo_clientes',source:'drizzle/0052_inclusao_expandida.sql',sourceSha256:'9ef96a0b0daed0e3994a3ae70ab5d29365000724d9be6224c617725312c11556',bodySha256:'16549fd46e41abbbff304dd3fd3df3f18a10758dd640407798cad56ebcec2537',config:['search_path=pg_catalog, pg_temp']},
 {signature:'public.multa36_guardar()',trigger:'multa36_guard_clientes',source:'drizzle/0040_cheques_transacionais.sql',sourceSha256:'d829fa99f81b3ec0f023480cad0cdb80a5c704e58c6aed532fc2ad10ec91d1af',bodySha256:'e285a390238600532f88b8cc560a87d070105eb49402915d1521445122719349',config:['search_path=pg_catalog, pg_temp']},
 {signature:'public.multimodal_guardar()',trigger:'multimodal_cliente',source:'drizzle/0053_sucessores_financeiros.sql',sourceSha256:'052b904b86c8c49a0d348653dd92088b424aabde73ca6a10a35845a19e99dee4',bodySha256:'9ffd539c65c24271b1b779237fee9162bfc36e93a0735928dcf7f977987e1c24',config:['search_path=pg_catalog, pg_temp','TimeZone=UTC']},
 {signature:'public.reparcelamento43_guardar()',trigger:'z_reparcelamento43_guard',source:'drizzle/0043_reparcelamento_execucao.sql',sourceSha256:'8d4bc41efa0ae6917e2f685b2d3e7f6ee293f75a9aef5e07be736cc80d1fc4c7',bodySha256:'6b9eba6639089a2593acf54236d3bf2d377d8884122529eb65ec79fba9aa050b',config:['search_path=pg_catalog, pg_temp']},
 {signature:'vendas73.guardar()',trigger:'vendas73_guard',source:'drizzle/0074_vendas_produtos.sql',sourceSha256:'e12563924fdc88b432cda1ea89c1dbb756193671f0339a1c61a5bec16ee31f79',bodySha256:'d6d7f71a89c14b09893ac78de38402424da1467a246f91f28308f6545d4ef577',config:['search_path=pg_catalog, pg_temp','TimeZone=UTC']},
];
const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function sources122({assert,read,hash,candidate}) {
 const sources=guards.map(g=>{
  const source=read(candidate+'/'+g.source);assert.equal(hash(source),g.sourceSha256,g.source+' fonte integral exata');
  const name=g.signature.slice(0,-2);
  const matches=[...source.matchAll(new RegExp('CREATE(?: OR REPLACE)? FUNCTION '+escapeRE(name)+'\\(\\)','g'))];
  assert.equal(matches.length,1,g.signature+' definição nominal única na fonte');
  const start=matches[0].index,tail=source.slice(start),delimiter=tail.match(/\bAS (\$[A-Za-z0-9_]*\$)/);
  assert.ok(delimiter,g.signature+' dollar-quote nominal');
  const bodyStart=start+delimiter.index+delimiter[0].length,bodyEnd=source.indexOf(delimiter[1]+';',bodyStart);
  assert.ok(bodyEnd>bodyStart,g.signature+' fechamento literal');
  const body=source.slice(bodyStart,bodyEnd);assert.equal(hash(body),g.bodySha256,g.signature+' hash prosrc fonte');
  return {...g,ddlSha256:hash(source.slice(start,bodyEnd+delimiter[1].length+1)),body};
 });
 const vendas=sources.find(g=>g.signature==='vendas73.guardar()');
 // Corpo integral pinado acima. Em INSERT: a permanece SQL NULL; TG_TABLE_NAME é clientes.
 // O ramo clientes só consulta public.vendas com cliente_id=(a->>'id')::int = SQL NULL.
 // Não há DML, consumir/active, writer de ledger nem adoção financeira nesse ramo.
 const branch="ELSIF TG_TABLE_NAME='clientes' THEN\n  IF EXISTS(SELECT 1 FROM public.vendas WHERE cliente_id=(a->>'id')::int) AND (TG_OP='DELETE' OR a->'id' IS DISTINCT FROM b->'id' OR a->'user_id' IS DISTINCT FROM b->'user_id') THEN RAISE EXCEPTION '73 identidade cliente protegida' USING ERRCODE='42501';END IF;\n ";
 assert.equal(vendas.body.split("ELSIF TG_TABLE_NAME='clientes' THEN").length,2);
 assert.equal(vendas.body.slice(vendas.body.indexOf("ELSIF TG_TABLE_NAME='clientes' THEN"),vendas.body.indexOf('\n ELSE\n',vendas.body.indexOf("ELSIF TG_TABLE_NAME='clientes' THEN"))),branch.trimEnd());
 assert.ok(vendas.body.includes("IF TG_OP<>'INSERT' THEN a:=to_jsonb(OLD);END IF;IF TG_OP<>'DELETE' THEN b:=to_jsonb(NEW);END IF;"));
 assert.ok(vendas.body.endsWith("IF TG_OP='DELETE' THEN RETURN OLD;END IF;RETURN NEW;\nEND "));
 const source=read(candidate+'/'+vendas.source);
 for(const statement of ["EXECUTE format('CREATE TRIGGER vendas73_guard BEFORE INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION vendas73.guardar()',t);","EXECUTE format('CREATE TRIGGER vendas73_truncate BEFORE TRUNCATE ON public.%I FOR EACH STATEMENT EXECUTE FUNCTION vendas73.guardar()',t);"]){assert.ok(source.includes(statement),'template nominal74 exato');}
 assert.ok(source.includes("FOREACH t IN ARRAY ARRAY['transacoes_caixa','produtos','contas_caixa','clientes'] LOOP"));
 return {sources,insert73:{bodySha256:vendas.bodySha256,branchSha256:hash(branch.trimEnd()),oldIsSQLNullOnInsert:true,clientBranchHasNoFinancialDMLOrHelperCall:true,controlFlow:'INSERT/clientes -> a SQL NULL -> EXISTS não encontra cliente_id=NULL -> RETURN NEW',scope:'somente INSERT de clientes; não certifica UPDATE/DELETE/TRUNCATE nem instalação74'}};
}
export async function capture122(sql) {
 return {
  functions:await sql("SELECT n.nspname||'.'||p.proname||'()' signature,p.oid,to_jsonb(p) metadata,pg_get_functiondef(p.oid) definition,l.lanname language,pg_get_userbyid(p.proowner) owner,p.prorettype::regtype::text returns FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang WHERE p.oid=ANY(ARRAY(SELECT to_regprocedure(x) FROM unnest($1::text[]) x)) ORDER BY p.oid LIMIT 6",[guards.map(g=>g.signature)]),
  triggers:await sql("SELECT t.oid,t.tgname name,t.tgfoid,t.tgtype,t.tgenabled,t.tgisinternal,t.tgnargs,t.tgattr::text attributes,encode(t.tgargs,'hex') arguments,t.tgqual::text condition,t.tgconstraint,to_jsonb(t) metadata,pg_get_triggerdef(t.oid) definition FROM pg_trigger t WHERE t.tgrelid='public.clientes'::regclass ORDER BY t.oid LIMIT 1000"),
 };
}
export function assert122(snapshot,{assert,hash,sources}) {
 assert.equal(snapshot.functions.length,5,'PG122-02 exige CINCO guardas clientes REAIS; runner115 isolado não compõe74, sem stub/fallback');
 assert.ok(snapshot.triggers.length<1000,'inventário clientes completo');
 for(const g of sources){
  const f=snapshot.functions.find(x=>x.signature===g.signature);assert.ok(f,g.signature+' obrigatória');
  assert.equal(hash(f.metadata.prosrc),g.bodySha256,g.signature+' corpo igual fonte produtiva pinada');
  assert.equal(f.metadata.prosrc,g.body,g.signature+' corpo literal integral, não stub');
  assert.equal(f.owner,'postgres');assert.equal(f.language,'plpgsql');assert.equal(f.returns,'trigger');
  assert.equal(f.metadata.prosecdef,true);assert.equal(f.metadata.prokind,'f');assert.equal(f.metadata.pronargs,0);
  assert.equal(f.metadata.provolatile,'v');assert.equal(f.metadata.proleakproof,false);assert.deepEqual(f.metadata.proconfig,g.config);
  assert.deepEqual(f.metadata.proacl,['postgres=X/postgres'],g.signature+' ACL sem EXECUTE runtime direto');
  for(const [name,type] of [[g.trigger,31],...(g.signature==='vendas73.guardar()'?[['vendas73_truncate',34]]:[])]){
   const t=snapshot.triggers.find(x=>x.name===name);assert.ok(t,name+' nominal obrigatório');
   assert.equal(String(t.tgfoid),String(f.oid),name+' binding exato');assert.equal(t.tgtype,type,name+' timing/level/events exatos');
   assert.equal(t.tgenabled,'O');assert.equal(t.tgisinternal,false);assert.equal(t.tgnargs,0);assert.equal(t.attributes,'');assert.equal(t.arguments,'');assert.equal(t.condition,null);assert.equal(Number(t.tgconstraint),0);
  }
 }
 return true;
}
export function inverse122(snapshot,ctx) {
 // Inversas da auditoria em cópias de captura. NÃO mexem em guards/catálogo SQL.
 // Não equivalem a um ataque SQL efetivamente executado nem a cenários de negócio73.
 const checks=[];
 const refuses=(name,mutate)=>{const copy=structuredClone(snapshot);mutate(copy);ctx.assert.throws(()=>assert122(copy,ctx),name);checks.push(name);};
 refuses('missing-vendas73-function',s=>{s.functions=s.functions.filter(f=>f.signature!=='vendas73.guardar()');});
 refuses('stub-vendas73-function',s=>{s.functions.find(f=>f.signature==='vendas73.guardar()').metadata.prosrc='BEGIN RETURN NEW; END';});
 for(const g of guards){
  refuses('missing-'+g.trigger,s=>{s.triggers=s.triggers.filter(t=>t.name!==g.trigger);});
  refuses('disabled-'+g.trigger,s=>{s.triggers.find(t=>t.name===g.trigger).tgenabled='D';});
  refuses('no-insert-'+g.trigger,s=>{s.triggers.find(t=>t.name===g.trigger).tgtype&=~4;});
  refuses('wrong-binding-'+g.trigger,s=>{s.triggers.find(t=>t.name===g.trigger).tgfoid=0;});
  refuses('changed-body-'+g.signature,s=>{s.functions.find(f=>f.signature===g.signature).metadata.prosrc+='\n';});
 }
 refuses('missing-vendas73-truncate',s=>{s.triggers=s.triggers.filter(t=>t.name!=='vendas73_truncate');});
 refuses('runtime-execute-vendas73',s=>{s.functions.find(f=>f.signature==='vendas73.guardar()').metadata.proacl.push('service_role=X/postgres');});
 return {scope:'somente auditoria sobre cópias; sem DDL/DML',cases:checks};
}
export async function prepare122({sql,assert,read,hash,candidate,save,result}) {
 const proof=sources122({assert,read,hash,candidate});
 result.pg12202={status:'PENDING_CATALOG_GUARD_AUDIT',qualification:qualification122,full74InstalledByThisHook:false,focalGuard73InstalledByThisHook:false,sourceProof:proof.sources.map(({body,...g})=>g),insert73:proof.insert73};
 const snapshot=await capture122(sql),ctx={assert,hash,sources:proof.sources};
 try{assert122(snapshot,ctx);}catch(error){result.pg12202.status='BLOCKED_MISSING_OR_CHANGED_REAL_CLIENT_GUARDS';save('pg122-02-blocked.json',{...result.pg12202,snapshot});throw error;}
 const inverses=inverse122(snapshot,ctx);result.pg12202={...result.pg12202,status:'CATALOG_AUDITED_NOT_YET_APPROVED',inverses};save('pg122-02-guards-before.json',snapshot);
 return {snapshot,proof,check:async label=>{const after=await capture122(sql);assert122(after,ctx);assert.deepEqual(after,snapshot,label+' cinco guardas e todos triggers clientes byte-exatos');save('pg122-02-guards-'+label+'.json',after);}};
}
