// SQL139: derivado privado de pg122; mudanças somente neste arquivo, bootstrap pré-selos e hook139 pós76.
// DERIVADO122 de tests/composition-obrigacoes/pg115.mjs SHA256=0a1975e27337b0c743628a7ac73f0090ff4d9719036c577b87745a5732a98a3a
// PG122-03: execução local isolada autorizada; mesmo isolamento e 31 regressões.
// Derivado byte-exato de pg-profile5253.mjs; SHA256 original: 26cebe9d18273e5bea4b01b5fee67a1cccc806d7e887a58212563f0cb0ba6924.
// Fixtures reais74 antes dos selos; predecessoras58/60/67/68/69 e74 integrais, sem reseal ad hoc.
// PG122-02 permanece como proveniência histórica do bloqueio de escopo já autorizado pelo pai.
// Executar somente green private, env-i, HOME temporário e unshare user/net sem rede externa.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {randomUUID,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import pg from 'pg';
import {exact74Fixture122,install74_122,verifiers74_122} from '../autocadastro122/real74-122.mjs';
const repo=fs.realpathSync(process.cwd()),candidate=repo,bin=process.env.PG17_BIN??'/usr/lib/postgresql/17/bin';
assert.equal(process.env.NODE_ENV,'test');assert.equal(process.env.DOTENV_CONFIG_PATH,'/dev/null');assert.equal(process.env.R2_LOCAL_PG51,'1');
assert.equal(process.env.R2_REQUIRE_VENDAS73_122,'1','gate completo122 incondicional');
const temp=fs.realpathSync(os.tmpdir()),tempRelative=path.relative(repo,temp);
assert.ok(tempRelative==='..' || tempRelative.startsWith('..'+path.sep) || path.isAbsolute(tempRelative),'TMPDIR must be outside repository');
const artifactParent=fs.realpathSync(process.env.PG122_ARTIFACT_DIR??temp);
const base=fs.mkdtempSync(path.join(artifactParent,'cobrapro51-artifacts-')),out=path.join(base,'logs');fs.mkdirSync(out,{mode:0o700});
const profile=process.argv[3];assert.equal(profile,'private','122 permite somente NOSUPERUSER NOBYPASSRLS; sem baseline/reseal supabase');const mode=process.argv[2];assert.equal(mode,'green','122 hook requer 31 regressões51 + 115 real');const root=fs.mkdtempSync(path.join(temp,'cp51-'));fs.chmodSync(root,0o700);fs.mkdirSync(root+'/socket',{mode:0o700});
console.log('ARTIFACTS51 '+base);
const pinnedSources=JSON.parse(fs.readFileSync(new URL('../composition-obrigacoes/predecessor-sources.json',import.meta.url),'utf8'));

const env={PATH:'/usr/bin:/bin',HOME:process.env.HOME,LANG:'C.UTF-8'},run=(name,args)=>execFileSync(bin+'/'+name,args,{env,encoding:'utf8'}),read=p=>fs.readFileSync(p,'utf8'),hash=s=>createHash('sha256').update(s).digest('hex');
const sources=[],result={mode,startedAt:new Date().toISOString(),results:[],errors:[],sources,namespace:{net:fs.readlinkSync('/proc/self/ns/net'),mnt:fs.readlinkSync('/proc/self/ns/mnt'),pid:fs.readlinkSync('/proc/self/ns/pid')},root};
const save=(n,v)=>{if(n==='result-green.json' || n==='cross46-48-47-proof.json' || n.startsWith('139-') || n.startsWith('postgres-')) { let text=typeof v==='string'?v:JSON.stringify(v,null,2)+'\n'; if(n.startsWith('postgres-') && Buffer.byteLength(text)>=1800000) { const raw=text; text='SQL139 bounded native log: originalBytes='+Buffer.byteLength(raw)+' sha256='+hash(raw)+'; preceding lines omitted, final tail follows\n'+raw.slice(-800000); result.logRetention={originalBytes:Buffer.byteLength(raw),originalSha256:hash(raw),boundedTail:true}; } assert.ok(Buffer.byteLength(text)<1800000,'bounded artifact '+n); fs.writeFileSync(out+'/'+n,text); }};
let started=false,db,bootstrap;
const sql=async(q,v=[])=>(await db.query(q,v)).rows,rpc=async(n,v=[])=>(await sql(`SELECT ${n}(${v.map((_,i)=>'$'+(i+1)).join(',')}) r`,v))[0].r;
const reject=async(fn,code)=>{let e;try{await fn();}catch(x){e=x;}assert.ok(e,'expected SQL refusal '+code);if(code)assert.equal(e.code,code,e.message);return e;};
const scenario=async(n,fn)=>{await fn();result.results.push(n);console.log('PASS51 '+n);};
const financial=async()=>(await sql("SELECT jsonb_build_object('contas',(SELECT jsonb_agg(to_jsonb(a) ORDER BY id) FROM contas_caixa a),'ledger',(SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM transacoes_caixa t),'contratos',(SELECT jsonb_agg(to_jsonb(c) ORDER BY id) FROM contratos c),'parcelas',(SELECT jsonb_agg(to_jsonb(p) ORDER BY id) FROM parcelas p),'historico',(SELECT jsonb_agg(to_jsonb(h) ORDER BY id) FROM contrato_historico h)) s LIMIT 1"))[0].s;
const verify=async()=>{for(const f of ['public.legados_verificar','public.multimodal_verificar','public.multa36_verificar','public.caixa37_verificar','manutencao44.verificar','caixa_manutencao45.verificar','calendario46.verificar','private47.verificar','manutencao48.verificar','despesas49.verificar'])await rpc(f);};
result.testSources=Object.fromEntries(['pg51.mjs','scenarios51.mjs','statefix51.mjs'].map(f=>[f,hash(read(candidate+'/tests/composition-obrigacoes/'+f))]));
result.readSources=Object.fromEntries(['shared/obrigacoes51.ts','shared/obrigacoes51Projection.ts','server/services/obrigacoes51Rpc.ts'].map(f=>[f,hash(read(candidate+'/'+f))]));

// Private order gate: current catalogs, exact predecessor preservation, no installer edits.
const pins54=JSON.parse(read(candidate+'/tests/composition-obrigacoes/pins54.json'));
const pins52=JSON.parse(read(candidate+'/tests/composition-obrigacoes/pins52.json'));
const pins53=JSON.parse(read(candidate+'/tests/sucessores53/function-deltas.json'));
const captureOrder=async()=>({
 functions:await sql("SELECT p.oid,n.nspname||'.'||p.proname name,to_jsonb(p) snapshot FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname !~ '^pg_' AND n.nspname NOT IN('information_schema','extensions') ORDER BY p.oid LIMIT 20000"),
 catalog:await sql("SELECT 'class' kind,c.oid,to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] snapshot FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname !~ '^pg_' AND n.nspname NOT IN('information_schema','extensions') UNION ALL SELECT 'trigger',oid,to_jsonb(t) FROM pg_trigger t UNION ALL SELECT 'constraint',oid,to_jsonb(c) FROM pg_constraint c UNION ALL SELECT 'policy',oid,to_jsonb(p) FROM pg_policy p UNION ALL SELECT 'default',oid,to_jsonb(d) FROM pg_attrdef d UNION ALL SELECT 'index',indexrelid,to_jsonb(i) FROM pg_index i ORDER BY kind,oid LIMIT 20000"),
 attributes:await sql("SELECT a.attrelid,a.attnum,to_jsonb(a) snapshot FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname !~ '^pg_' AND n.nspname NOT IN('information_schema','extensions') ORDER BY a.attrelid,a.attnum LIMIT 20000")
});
const assertOrderDelta=(before,after,allowed,label)=>{
 const changed=[];
 for(const old of before.functions){const current=after.functions.find(x=>x.oid===old.oid);assert.ok(current,label+' missing function '+old.name);if(allowed.has(old.name)){assert.deepEqual({...current.snapshot,prosrc:null},{...old.snapshot,prosrc:null},label+' only prosrc '+old.name);if(current.snapshot.prosrc!==old.snapshot.prosrc)changed.push(old.name);}else assert.deepEqual(current,old,label+' exact predecessor '+old.name);}
 assert.deepEqual(changed.sort(),[...allowed].sort(),label+' exact old function delta');
 for(const old of before.catalog)assert.deepEqual(after.catalog.find(x=>x.kind===old.kind&&x.oid===old.oid),old,label+' exact old catalog '+old.kind+':'+old.oid);
 for(const old of before.attributes)assert.deepEqual(after.attributes.find(x=>x.attrelid===old.attrelid&&x.attnum===old.attnum),old,label+' exact old attribute');
 const verifier=after.functions.find(x=>x.name==='obrigacoes51.verificar');assert.equal(hash(verifier.snapshot.prosrc),pins54.compiledBodySha256,label+' compiled54 verifier preserved');
 result.order545253??=[];result.order545253.push({stage:label,verifier51Sha256:hash(verifier.snapshot.prosrc),changedOldFunctions:changed,predecessorFunctionsExactExceptExplicitProsrc:true,predecessorRelationsAttributesTriggersConstraintsPoliciesDefaultsIndexesExact:true,predecessorCounts:{functions:before.functions.length,catalog:before.catalog.length,attributes:before.attributes.length}});
 save('order-'+label+'.json',{before,after,proof:result.order545253.at(-1)});
};
const assertCompiled54=async label=>{const row=(await sql("SELECT encode(extensions.digest(prosrc,'sha256'),'hex') sha,to_jsonb(p) snapshot FROM pg_proc p WHERE oid='obrigacoes51.verificar()'::regprocedure LIMIT 1"))[0];assert.equal(row.sha,pins54.compiledBodySha256,label);await rpc('obrigacoes51.verificar');return row;};

const profileTools=await import('../installer-profile/profile-tools.mjs');

try{
 for(const [file,expected] of Object.entries(pinnedSources))assert.equal(hash(read(path.join(repo,file))),expected,file+' BYTE-EXACT certified input');
 run('initdb',['-D',root+'/data','-U','bootstrap51','-A','trust','--locale-provider=icu','--icu-locale=en-US','--locale=C.UTF-8','-E','UTF8']);
 run('pg_ctl',['-D',root+'/data','-l',root+'/postgres.log','-o',`-k ${root}/socket -p 55751 -c listen_addresses='' -c unix_socket_permissions=0700 -c shared_buffers=16MB -c min_wal_size=32MB -c max_wal_size=64MB -c autovacuum=off -c default_toast_compression=pglz -c default_table_access_method=heap -c timezone=UTC`,'-w','start']);started=true;
 const config={host:root+'/socket',port:55751,user:'postgres',database:'postgres'};
 bootstrap=new pg.Client({...config,user:'bootstrap51'});await bootstrap.connect();await bootstrap.query('CREATE ROLE postgres LOGIN NOSUPERUSER NOBYPASSRLS CREATEDB CREATEROLE; ALTER DATABASE postgres OWNER TO postgres; ALTER SCHEMA public OWNER TO postgres; CREATE ROLE anon NOLOGIN NOSUPERUSER NOBYPASSRLS; CREATE ROLE authenticated NOLOGIN NOSUPERUSER NOBYPASSRLS; CREATE ROLE service_role NOLOGIN NOSUPERUSER NOBYPASSRLS; GRANT anon,authenticated,service_role TO postgres WITH SET TRUE');
 await bootstrap.query(exact74Fixture122('tests/autocadastro122/managed-r11-fixtures122.sql',{read,hash,assert,candidate,result}));await bootstrap.end();bootstrap=null;
 db=new pg.Client(config);await db.connect();await sql("SET TimeZone='UTC'; SET search_path=public,pg_catalog; SET statement_timeout='90s'; SET jit=off");
 const load=async(p,transform=x=>x)=>{const s=read(repo+'/'+p);assert.equal(hash(s),pinnedSources[p],p+' BYTE-EXACT predecessor source');sources.push({path:p,sha256:hash(s)});await sql(transform(s));console.log('FIXTURE INSTALL '+p);};
 for(const f of ['tests/postgres-loans/fixture.sql','tests/postgres-financial-coexistence/fixture.sql','tests/postgres-caixa37/fixture.sql'])await load(f,s=>s.replace('ALTER ROLE service_role NOSUPERUSER BYPASSRLS;','').replace(/CREATE ROLE (?:service_role|anon|authenticated)[^;]*;/g,''));
 await load('tests/release-restantes/fixtures/cheques40.sql');await load('tests/release-restantes/fixtures/telefone41.sql');
 // BEGIN REAL115_SYNTHETIC_FIXTURE: extensão PRIVADA sintética, sem documentação produtiva.
 // Apenas duas colunas preparadas ANTES de qualquer selo34–53; não é migração/repair histórico nem reseal.
 await sql('ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role varchar(20); ALTER TABLE public.koletores ADD COLUMN IF NOT EXISTS perfil varchar(20)');
 await sql("UPDATE public.users SET role='user' WHERE id=1; INSERT INTO public.users(id,role) VALUES(13901,'user'),(13902,'admin'),(13903,'koletor'); INSERT INTO public.clientes(id,user_id,nome) VALUES(13901,13901,'Cliente139'),(13902,13902,'Estrangeiro139'),(13903,NULL,'Nulo139')");
 // BEGIN SQL139_PROFILE_FIXTURE: IDs exclusivos antes de TODOS os selos, guardas intactas.
 await sql("INSERT INTO public.users(id,role) VALUES(13904,'admin'),(13905,'admin'),(13906,'user'),(13907,'admin'),(13908,'user'),(13909,'user'),(13914,'admin'),(13915,'user'); INSERT INTO public.clientes(id,user_id,nome) SELECT i,i,'Perfil139-'||i FROM unnest(ARRAY[13904,13905,13906,13907,13908,13909,13914,13915]) i; INSERT INTO public.contas_caixa(id,user_id,nome,saldo,ativo) VALUES(13904,13904,'Caixa perfil139',1000,true),(13905,13905,'Caixa gestor139',1000,true)");
 await sql("INSERT INTO public.koletores(id,user_id,nome,perfil,ativo) VALUES(13904,13904,'Koletor real139','koletor',true),(13906,13906,'Admin perfil139','admin',true),(13907,13907,'Gerente perfil139','gerente',true),(13908,13908,'AmbíguoA139','koletor',true),(13918,13908,'AmbíguoB139','admin',true),(13909,13909,'Null test139','admin',true),(13914,13914,'Invalid test139','admin',true),(13915,13915,'Gestor ambíguoA139','admin',true),(13925,13915,'Gestor ambíguoB139','gerente',false)");
 await sql("INSERT INTO public.contratos(id,user_id,cliente_id,koletor_id,conta_caixa_id,modalidade,tipo_taxa,valor_principal,valor_parcela,total_contrato,num_parcelas,numero_parcelas,data_inicio,data_vencimento,status,multa_atraso,juros_mora_diario) SELECT i,CASE WHEN i=13957 THEN NULL WHEN i=13944 THEN 13904 WHEN i=13945 THEN 13904 WHEN i=13946 THEN 13904 ELSE i-13940+13904 END,CASE WHEN i=13957 THEN 13904 WHEN i IN(13944,13945,13946) THEN 13904 ELSE i-13940+13904 END,CASE WHEN i=13944 THEN 13904 WHEN i=13945 THEN 13906 ELSE NULL END,NULL,'mensal','mensal',100,100,100,1,1,'2026-01-01','2026-02-01','ativo',0,0 FROM unnest(ARRAY[13940,13941,13942,13943,13944,13945,13946,13957]) i");
 result.fixtureProfile139={privateOnly:true,beforeAllPredecessorSeals:true,oldGuardsUnmodified:true,profileSource:'public.koletores.user_id/perfil',financialFixtures:'new synthetic IDs only'};
 // END SQL139_PROFILE_FIXTURE
 result.fixtureExtension115={privateOnly:true,synthetic:true,productionDocumentation:false,beforeAllPredecessorSeals:true,columns:['users.role IF NOT EXISTS','koletores.perfil IF NOT EXISTS']};
 // END REAL115_SYNTHETIC_FIXTURE
 const fixture122=await sql("SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='clientes' AND column_name IN('nome','telefone','email','user_id') ORDER BY column_name LIMIT 4"); assert.equal(fixture122.length,4);
 result.fixtureExtension122={privateOnly:true,synthetic:true,beforeAllPredecessorSeals:true,extraDDL:false,fieldsVerified:fixture122.map(x=>x.column_name)};
 await load('drizzle/0009_assinaturas.sql',s=>s.slice(0,s.indexOf('-- Adicionar coluna contagem_renovacoes')));await sql('ALTER TABLE assinaturas ADD COLUMN user_id integer; ALTER TABLE pagamentos_assinatura ADD COLUMN user_id integer');
 await sql("INSERT INTO assinaturas(id,user_id,cliente_id,servico,valor_mensal,data_inicio,conta_caixa_id,status) VALUES(42,1,1,'Fixture51',29.90,'2026-01-01',1,'ativa'); INSERT INTO contratos(id,user_id,cliente_id,conta_caixa_id,modalidade,tipo_taxa,valor_principal,valor_parcela,total_contrato,num_parcelas,numero_parcelas,data_inicio,data_vencimento,status,multa_atraso,juros_mora_diario) VALUES(920,1,1,6,'mensal','mensal',100,100,100,1,1,'2026-01-01','2026-02-01','ativo',2,0.033); INSERT INTO parcelas(id,contrato_id,user_id,cliente_id,conta_caixa_id,numero,numero_parcela,valor,valor_original,valor_juros,valor_pago,data_vencimento,status) VALUES(920,920,1,1,6,1,1,100,100,0,0,'2026-02-01','pendente')");
 await sql("INSERT INTO public.contratos(id,user_id,cliente_id,conta_caixa_id,modalidade,tipo_taxa,valor_principal,valor_parcela,total_contrato,num_parcelas,numero_parcelas,data_inicio,data_vencimento,status,multa_atraso,juros_mora_diario) SELECT i,13901,CASE i WHEN 13910 THEN 13901 WHEN 13911 THEN 13902 WHEN 13912 THEN 13903 ELSE 13903 END,1,'mensal','mensal',100,100,100,1,1,'2026-01-01','2026-02-01','ativo',0,0 FROM generate_series(13910,13913) i");
 // Dedicated NEW legacy fixtures51, before all sealing. Not historical repair.
 await sql("INSERT INTO contratos(id,user_id,cliente_id,koletor_id,conta_caixa_id,modalidade,tipo_taxa,valor_principal,valor_parcela,total_contrato,num_parcelas,numero_parcelas,data_inicio,data_vencimento,status,multa_atraso,juros_mora_diario) SELECT i,1,1,1,6,'mensal','mensal',100,50,100,2,2,'2026-11-01','2027-02-10','ativo',2,0.033 FROM generate_series(951,954) i; INSERT INTO parcelas(id,contrato_id,user_id,cliente_id,koletor_id,conta_caixa_id,numero,numero_parcela,valor,valor_original,valor_juros,valor_pago,data_vencimento,status) SELECT i*10+j,i,1,1,1,6,j,j,50,50,0,0,make_date(2027,j,10),'pendente' FROM generate_series(951,954) i CROSS JOIN generate_series(1,2) j");
 // New synthetic read-only legacy fixtures, created BEFORE predecessor seals (no remediation).
 await sql("INSERT INTO contratos(id,user_id,cliente_id,koletor_id,conta_caixa_id,modalidade,tipo_taxa,valor_principal,valor_parcela,total_contrato,num_parcelas,numero_parcelas,data_inicio,data_vencimento,status,multa_atraso,juros_mora_diario) SELECT i,1,1,1,6,CASE WHEN i=957 THEN 'cheque' ELSE 'mensal' END,'mensal',CASE WHEN i=956 THEN 512 ELSE 100 END,CASE WHEN i=956 THEN 1 ELSE 50 END,CASE WHEN i=956 THEN 512 ELSE 100 END,CASE WHEN i=956 THEN 512 ELSE 2 END,CASE WHEN i=956 THEN 512 ELSE 2 END,'2026-11-01','2027-02-10','ativo',2,0.033 FROM generate_series(955,959) i; INSERT INTO parcelas(id,contrato_id,user_id,cliente_id,koletor_id,conta_caixa_id,numero,numero_parcela,valor,valor_original,valor_juros,valor_pago,data_vencimento,status) SELECT i*1000+j,i,1,1,1,6,j,j,CASE WHEN i=956 THEN 1 ELSE 50 END,CASE WHEN i=956 THEN 1 ELSE 50 END,0,0,'2027-02-10','pendente' FROM generate_series(955,959) i CROSS JOIN LATERAL generate_series(1,CASE WHEN i=956 THEN 512 ELSE 2 END) j; UPDATE parcelas SET saldo_residual=1 WHERE contrato_id=958 AND numero=1");
 await sql("INSERT INTO contratos(id,user_id,cliente_id,koletor_id,conta_caixa_id,modalidade,tipo_taxa,valor_principal,valor_parcela,total_contrato,num_parcelas,numero_parcelas,data_inicio,data_vencimento,status,multa_atraso,juros_mora_diario) VALUES(960,1,1,1,6,'mensal','mensal',100,100,100,1,1,'2026-11-01','2027-02-10','ativo',0,0); INSERT INTO parcelas(id,contrato_id,user_id,cliente_id,koletor_id,conta_caixa_id,numero,numero_parcela,valor,valor_original,valor_juros,valor_pago,data_vencimento,status) VALUES(960001,960,1,1,1,6,1,1,9999999999999.99,9999999999999.99,0,0,'2027-02-10','pendente')");
 await sql("INSERT INTO contratos(id,user_id,cliente_id,koletor_id,conta_caixa_id,modalidade,tipo_taxa,valor_principal,valor_parcela,total_contrato,num_parcelas,numero_parcelas,data_inicio,data_vencimento_primeira,dia_vencimento,data_vencimento,status,multa_atraso,juros_mora_diario) SELECT i,1,1,1,6,'mensal','mensal',100,50,100,2,2,'2026-11-01','2027-01-10',10,'2027-02-10','ativo',0,0 FROM generate_series(961,962) i; INSERT INTO parcelas(id,contrato_id,user_id,cliente_id,koletor_id,conta_caixa_id,numero,numero_parcela,valor,valor_original,valor_juros,valor_pago,data_vencimento,status) SELECT i*1000+j,i,1,1,1,6,j,j,50,50,0,0,make_date(2027,j,10),'pendente' FROM generate_series(961,962) i CROSS JOIN generate_series(1,2) j");
	 for(const file of ['tests/autocadastro122/products-fixture122.sql','tests/controles67/fixtures67.sql'])await sql(exact74Fixture122(file,{read,hash,assert,candidate,result}));
	 result.fixture74_122={privateOnly:true,synthetic:true,beforeAllPredecessorSeals:true,productsAndEtiquetasFromReal74:true};
	 // Seeds predecessoras usam IDs explícitos; reservar faixa sintética acima dos futuros IDs115.
	 // Somente estado SERIAL da fixture antes de TODOS os selos; sem DDL, guarda ou reseal.
	 const clientSequenceBefore122=(await sql('SELECT last_value::text,is_called FROM public.clientes_id_seq LIMIT 1'))[0];
	 const clientMaxBefore122=(await sql('SELECT max(id)::text id FROM public.clientes LIMIT 1'))[0].id;
	 assert.ok(Number(clientMaxBefore122)<1220000);assert.ok(Number(clientSequenceBefore122.last_value)<1220000);
	 await sql("SELECT setval(pg_get_serial_sequence('public.clientes','id'),1220000,true) value LIMIT 1");
	 result.fixtureClientSequence122={privateOnly:true,synthetic:true,beforeAllPredecessorSeals:true,sequence:'public.clientes_id_seq',before:clientSequenceBefore122,maxSeedId:clientMaxBefore122,reservedAfterExplicitReal115Seeds:1115003,lastValue:'1220000',firstGeneratedId:1220001,noTableRowsChanged:true,noDDL:true};
	 const physical=JSON.parse(read(repo+'/tests/calendario46/physical-frozen.json'))[0];
	 for(const shape of physical.table_shape)if((await sql('SELECT to_regclass($1) present LIMIT 1',[shape.relation]))[0].present&&shape.kind==='r'&&shape.rls)await sql(`ALTER TABLE ${shape.relation} ENABLE ROW LEVEL SECURITY`);
	 const migrations=['0020_rpc_despesas_prospectivas','0021_rpc_emprestimos_prospectivos','0022_rpc_ciclo_emprestimos_prospectivos','0025_integrar_rpc_despesas_ciclo','0031_rpc_renovacao_juros_prospectiva','0033_rpc_reconciliacao_intencoes_financeiras','0034_rpc_recebimento_legado_validado','0035_rpc_ciclo_emprestimos_multimodal','0036_rpc_multa_manual_fixa','0036a_multa_metadata_estavel','0037_rpc_aporte_transferencia_caixa','0042_assinaturas_recebimento_atomico','0041_telefone_atomico','0040_cheques_transacionais','0043_reparcelamento_execucao','0044_manutencao_emprestimos','0038c_cancelamento_pendente_isolado','0045_caixa_manutencao_observacao_auditada','0049_manutencao_despesas','0046_calendario25_governado','0047_reparcelamento_atual','0048_manutencao25_governada'];
 for(const m of migrations)await load('drizzle/'+m+'.sql');
 await sql('INSERT INTO public.legados_estados(contrato_id,user_id,snapshot) SELECT 962,1,public.legados_snapshot(962)');
 await import('../installer-profile/synthetic-baseline.mjs').then(m=>m.construct({profile,config,sql,financial,captureOrder,assert,save,result}));
 result.role=(await sql("SELECT current_user,session_user,rolsuper,rolbypassrls,current_setting('listen_addresses') listen,current_setting('server_version') version FROM pg_roles WHERE rolname=current_user LIMIT 1"))[0];assert.equal(result.role.rolsuper,false);assert.equal(result.role.rolbypassrls,profile==='supabase');assert.equal(result.role.listen,'');
 await verify();save('baseline-constraints.json',await sql("SELECT conname,pg_get_constraintdef(oid) definition FROM pg_constraint WHERE conrelid='private47.cadeia'::regclass ORDER BY conname LIMIT 100"));save('baseline-functions.json',await sql("SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) args,p.prosrc,p.proconfig,p.prosecdef,p.proacl,pg_get_userbyid(p.proowner) owner FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname !~ '^pg_' AND n.nspname NOT IN('information_schema','extensions') ORDER BY n.nspname,p.proname,args LIMIT 1000"));
 if(mode==='baseline'){result.status='BASELINE_OK';console.log('BASELINE GREEN (no new capability tested)');}
 else{
  const ddl=read(candidate+'/drizzle/0051_composicao_obrigacoes.sql');result.ddlSha256=hash(ddl);assert.equal(result.ddlSha256,'4df5a5b8fe7b3f0ed88be71e9376779e79a3c24f5a043fc64f7813dda6c18365','certified statefix DDL bytes');
  const before=await financial();
  // First prove strict preflight rejection under concrete drift and no partial DDL commit.
  await sql('BEGIN');await sql('ALTER FUNCTION manutencao48.proposta(jsonb) SET search_path=public');await reject(()=>sql(ddl),'55000');await sql('ROLLBACK');assert.equal((await sql("SELECT to_regnamespace('obrigacoes51') x LIMIT 1"))[0].x,null);assert.deepEqual(await financial(),before);result.results.push('DDL RED predecessor search_path drift rollback');
  const tampered=ddl.replace("CREATE FUNCTION obrigacoes51.hash(j jsonb)","CREATE FUNCTION obrigacoes51.hash(j jsonb)").replace("SELECT encode(extensions.digest(j::text,'sha256'),'hex')", "SELECT encode(extensions.digest(j::text,'sha256'),'hex') /* unapproved successor */");assert.notEqual(tampered,ddl);await reject(()=>sql(tampered),'55000');await sql('ROLLBACK');assert.equal((await sql("SELECT to_regnamespace('obrigacoes51') x LIMIT 1"))[0].x,null);assert.deepEqual(await financial(),before);result.results.push('DDL RED successor exact body hash rollback');
  await sql(ddl);assert.deepEqual(await financial(),before,'DDL altered financial rows');result.results.push('DDL GREEN strict one-shot install no financial DML');await verify();await rpc('obrigacoes51.verificar');

 const before54Order=await captureOrder(),before54Financial=await financial(),ddl54=read(candidate+'/drizzle/0054_verificacao_obrigacoes_deduplicada.sql');
 result.ddl54Sha256=hash(ddl54);assert.equal(result.ddl54Sha256,pins54.compiledDDLSha256);await sql(ddl54);assert.deepEqual(await financial(),before54Financial);
 assertOrderDelta(before54Order,await captureOrder(),new Set(['obrigacoes51.verificar']),'after54');
 let before52Order=await captureOrder();
 const profileCtx={db,sql,rpc,reject,assert,save,financial,result,config,read,hash,candidate,profile,captureOrder};
 await profileTools.beforeInstall(profileCtx,52);

  if(mode==='green'){
 const ddl52=read(candidate+'/drizzle/0052_inclusao_expandida.sql'),before52=await financial();result.ddl52Sha256=hash(ddl52);save('financial-pre52.json',before52);save('pre52-functions.json',await sql("SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) args,p.prosrc,p.proconfig,p.prosecdef,p.proacl,pg_get_userbyid(p.proowner) owner FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname !~ '^pg_' AND n.nspname NOT IN('information_schema','extensions') ORDER BY n.nspname,p.proname,args LIMIT 1000"));
 await sql('BEGIN');await sql('ALTER FUNCTION obrigacoes51.cotacao(integer,integer,jsonb,timestamptz) SET search_path=public');await reject(()=>sql(ddl52),'55000');await sql('ROLLBACK');assert.equal((await sql("SELECT to_regnamespace('inclusao52') x LIMIT 1"))[0].x,null);assert.deepEqual(await financial(),before52);
 const tampered52=ddl52.replace("RAISE EXCEPTION '52 capability OLD/NEW/owner/op/xid/locks divergente'","RAISE EXCEPTION '52 capability adulterada'");assert.notEqual(tampered52,ddl52);await reject(()=>sql(tampered52),'55000');await sql('ROLLBACK');assert.equal((await sql("SELECT to_regnamespace('inclusao52') x LIMIT 1"))[0].x,null);assert.deepEqual(await financial(),before52);
 await sql(ddl52);assert.deepEqual(await financial(),before52,'52 install changed financial data');save('financial-post52.json',await financial());await verify();await rpc('obrigacoes51.verificar');save('capacidade52.json',await rpc('public.rpc_capacidade_inclusao52'));result.install52={noFinancialDML:true,predecessorDriftRefused:true,successorTamperRefused:true};
 assertOrderDelta(before52Order,await captureOrder(),new Set(pins52.allowlist),'after52');await assertCompiled54('after52');
 await reject(()=>sql(ddl52),'55000');await sql('ROLLBACK');await sql('BEGIN');await sql('ALTER TABLE inclusao52.adicionais DISABLE TRIGGER commit52');await reject(()=>rpc('public.rpc_capacidade_inclusao52'),'55000');await reject(()=>rpc('public.rpc_capacidade_obrigacoes51'),'25P02');await sql('ROLLBACK');await rpc('public.rpc_capacidade_inclusao52');result.install52.runtimeDriftFailClosed=true;
 save('post52-functions.json',await sql("SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) args,p.prosrc,p.proconfig,p.prosecdef,p.proacl,pg_get_userbyid(p.proowner) owner FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname !~ '^pg_' AND n.nspname NOT IN('information_schema','extensions') ORDER BY n.nspname,p.proname,args LIMIT 1000"));
 }
 if(mode==='green'){
  const ctx={db,sql,rpc,reject,scenario,randomUUID,assert,save,financial,verify,result,config,candidate,out},start53=result.results.length;
  const chain=await import('../sucessores53/red53.mjs').then(m=>m.scenarios(ctx));
 const before53Order=await captureOrder();await profileTools.beforeInstall(profileCtx,53);
  await import('../sucessores53/green53.mjs').then(m=>m.scenarios({...ctx,chain}));
 assertOrderDelta(before53Order,await captureOrder(),new Set(['private47.validar','public.multimodal_guardar']),'after53');await assertCompiled54('after53');
  result.results53=result.results.splice(start53);assert.equal(result.results53.length,11);
  result.ddl53Sha256=hash(read(candidate+'/drizzle/0053_sucessores_financeiros.sql'));await rpc('inclusao52.verificar');
  save('post53-functions.json',await sql("SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) args,p.prosrc,p.proconfig,p.prosecdef,p.proacl,pg_get_userbyid(p.proowner) owner FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname !~ '^pg_' AND n.nspname NOT IN('information_schema','extensions') ORDER BY n.nspname,p.proname,args LIMIT 1000"));
 }
 if(mode==='green'){await import('../composition-obrigacoes/inclusao52.mjs').then(m=>m.inclusao52({db,sql,rpc,reject,scenario,randomUUID,assert,save,financial,verify,result,config,candidate,out}));}
 await import('../composition-obrigacoes/scenarios51.mjs').then(m=>m.scenarios({db,sql,rpc,reject,scenario,randomUUID,assert,save,financial,verify,result,config,candidate,out}));
  await import('../composition-obrigacoes/statefix51.mjs').then(m=>m.statefix({db,sql,rpc,reject,scenario,randomUUID,assert,save,financial,verify,result,config,candidate,out}));
  assert.equal(result.results.filter(x=>!x.startsWith('append_')).length,31);result.regressions51=31;if(mode==='red'){await import('../composition-obrigacoes/inclusao52.mjs').then(m=>m.inclusao52({db,sql,rpc,reject,scenario,randomUUID,assert,save,financial,verify,result,config,candidate,out}));}
  if(mode==='green')await import('../composition-obrigacoes/adversarial52.mjs').then(m=>m.adversarial52({sql,rpc,reject,randomUUID,assert,save,financial,result,config}));
  await install74_122({sql,rpc,financial,assert,save,result,read,hash,candidate});
  await import('../reconciliacao115/real115.mjs').then(m=>m.run({db,sql,rpc,reject,assert,save,financial,result,config,read,hash,candidate,randomUUID}));
  result.pg12203Harness={composition:'real51-54-52-53-58-60-67-68-69-74-75-76',installs74:true,installsFocalGuard73:false,adHocReseal:false};
  await import('../autocadastro122/real122.mjs').then(m=>m.run({db,sql,rpc,reject,assert,save,financial,result,config,read,hash,candidate,randomUUID}));
  await import('./real139.mjs').then(m=>m.run({db,sql,rpc,reject,assert,save,financial,result,config,read,hash,candidate,randomUUID}));
  for(const f of verifiers74_122)await rpc(f);result.final19Verifiers=true;result.final19VerifierNames=[...verifiers74_122];
  await assertCompiled54('final-after-autocadastro122');result.status='GREEN';console.log('GREEN51 executable SQL scenarios; TS is tested separately by Vitest');
 }
}catch(e){result.status='RED';result.errors.push({message:e.message,code:e.code,where:e.where,detail:e.detail,stack:e.stack});console.error(e);process.exitCode=1;}
finally{
 if(db)await db.end().catch(()=>{});if(bootstrap)await bootstrap.end().catch(()=>{});
 try {
  if(started){
   run('pg_ctl',['-D',root+'/data','-m','immediate','-w','stop']);
   let status;try{run('pg_ctl',['-D',root+'/data','status']);status=0;}catch(e){status=e.status;}
   const pidAbsent=!fs.existsSync(root+'/data/postmaster.pid');
   result.cleanup={stopped:status===3,status,pidAbsent,privateSocket:true,socketMode:fs.statSync(root+'/socket').mode&0o777};
   assert.equal(status,3);assert.equal(pidAbsent,true);assert.equal(result.cleanup.socketMode,0o700);
  }
  if(fs.existsSync(root+'/postgres.log'))save('postgres-'+mode+'.log',read(root+'/postgres.log'));
 }catch(e){result.status='RED';result.errors.push({message:e.message,stage:'cleanup'});process.exitCode=1;}
 finally{fs.rmSync(root,{recursive:true,force:true});result.cleanup={...result.cleanup,rootRemoved:!fs.existsSync(root)};save('result-'+mode+'.json',result);console.log('RESULT51 '+out+'/result-'+mode+'.json');}
}
