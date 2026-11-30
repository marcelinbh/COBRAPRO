-- CobraPro SQL85 novo canônico; compilado offline, NÃO EXECUTADO/NÃO PASS FINAL.
-- r05 original NOT_CERTIFIED permanece intacto. Requer ensaio novo integral antes de release.
-- Janela EXTERNA declarada; locks managed ACCESS SHARE não excluem row writers.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL TimeZone='UTC';
SET LOCAL DateStyle='ISO,YMD';
SET LOCAL jit=off;
SET LOCAL lock_timeout='5000ms';
SET LOCAL statement_timeout='120000ms';
DO $ro85_window$
DECLARE w jsonb;
BEGIN
w:=current_setting('cobrapro.installation_window',true)::jsonb;
IF NOT coalesce((jsonb_typeof(w)='object' AND (w->>'backendPid')::int=pg_catalog.pg_backend_pid() AND w->>'database'=current_database() AND w->>'sessionUser'=session_user::text AND w->>'protocol'='MANAGED_DDL_ROLES_ALLOCATOR_EXTERNAL_WINDOW_BACKEND_TOKEN_V1' AND w->>'contractSHA256'='683bc31840f0445f09b187b0165eb7da006ea81d2cd60af7ad789e7a0bc51d5b' AND w->>'trustedPost74Identity'='SYNTHETIC20TO74-ARCHIVE18d552e761c6e31e7ead79166091f22c4e2b3297396e1804f0b9d32f56d037da' AND w->>'token' ~ '^[a-f0-9]{64}$' AND (w->>'externalWindowMaintained')::boolean AND (w->>'managedRowWritersExcluded')::boolean AND (w->>'catalogRoleDdlExcluded')::boolean AND (w->>'sequenceAllocatorsMaintenanceExcluded')::boolean AND (w->>'issuedAt')::timestamptz<=clock_timestamp() AND (w->>'expiresAt')::timestamptz>clock_timestamp() AND (w->>'expiresAt')::timestamptz-(w->>'issuedAt')::timestamptz<=make_interval(secs=>1800)),false) THEN RAISE EXCEPTION 'RO85 external installation window declaration required; no fabricated confirmation' USING ERRCODE='55000'; END IF;
-- Token is checked, not minted here. This gate DOES NOT prove exclusion of external actors.

END $ro85_window$;
DO $ro85_preflight$
BEGIN
IF NOT coalesce((current_user='postgres' AND session_user='postgres' AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=current_user AND (rolsuper OR rolbypassrls)) AND current_setting('server_version_num')='170006' AND current_setting('server_version')='17.6 (Ubuntu 17.6-1.pgdg24.04+1)' AND current_setting('server_encoding')='UTF8' AND current_setting('TimeZone')='UTC' AND current_setting('default_toast_compression')='pglz' AND current_setting('default_table_access_method')='heap' AND current_setting('transaction_isolation')='read committed' AND current_setting('transaction_read_only')='off' AND current_setting('search_path')='pg_catalog, pg_temp' AND current_setting('standard_conforming_strings')='on' AND current_setting('check_function_bodies')='on' AND (SELECT datlocprovider='i' AND datlocale='en-US' AND datcollate='C.UTF-8' AND datctype='C.UTF-8' AND datcollversion='153.121' FROM pg_catalog.pg_database WHERE datname=current_database()) AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE relnamespace=pg_catalog.pg_my_temp_schema()) AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_proc WHERE pronamespace=pg_catalog.pg_my_temp_schema()) AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_type WHERE typnamespace=pg_catalog.pg_my_temp_schema()) AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_namespace WHERE nspname='comprovantes35_ro') AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_proc WHERE proname='rpc_comprovantes35_ro') AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE relname IN('comprovantes35_ro','rpc_comprovantes35_ro')) AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_type WHERE typname IN('comprovantes35_ro','rpc_comprovantes35_ro'))),false) THEN RAISE EXCEPTION 'RO85 fresh SELECT resolution profile / nominal conflict / reapply' USING ERRCODE='55000'; END IF;

END $ro85_preflight$;
DO $ro85_surface$
DECLARE rels jsonb; profile jsonb; t jsonb; a jsonb; digest_record record;
BEGIN
SELECT row_to_json(z)::jsonb INTO rels FROM (SELECT count(*)::int AS n,coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name',x.name,'oid',c.oid,'kind',c.relkind,'owner',pg_catalog.pg_get_userbyid(c.relowner),'force',c.relforcerowsecurity,'partition',c.relispartition,'persistence',c.relpersistence,'am',c.relam,'rules',(SELECT count(*) FROM pg_catalog.pg_rewrite w WHERE w.ev_class=c.oid),'inherits',(SELECT count(*) FROM pg_catalog.pg_inherits i WHERE i.inhrelid=c.oid OR i.inhparent=c.oid),'columns',(SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name',a.attname,'num',a.attnum,'type',t.oid,'typeNamespace',n.nspname,'typeName',t.typname,'kind',t.typtype,'typmod',a.atttypmod,'collation',a.attcollation,'notNull',a.attnotnull,'acl',a.attacl,'typeinput',t.typinput::oid,'typeoutput',t.typoutput::oid,'typbasetype',t.typbasetype) ORDER BY a.attnum),'[]'::jsonb) FROM pg_catalog.pg_attribute a JOIN pg_catalog.pg_type t ON t.oid=a.atttypid JOIN pg_catalog.pg_namespace n ON n.oid=t.typnamespace WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped)) ORDER BY x.name COLLATE "C"),'[]'::jsonb) AS relations FROM pg_catalog.unnest(ARRAY['public.users','public.clientes','public.koletores','public.contas_caixa','public.contratos','public.parcelas','public.transacoes_caixa','public.contrato_historico','public.multimodal_origens','public.multimodal_operacoes','public.multimodal_pernas','public.multimodal_renovacoes','public.emprestimos_rpc_origens','public.legados_estados','public.multa36_origens','public.reparcelamento43_cadeia','private47.cadeia','obrigacoes51.encerramentos','obrigacoes51.cancelamentos','obrigacoes51.adicionais','inclusao52.adicionais']::text[]) x(name) LEFT JOIN pg_catalog.pg_class c ON c.oid=pg_catalog.to_regclass(x.name) LIMIT 1) z;
IF NOT coalesce(((rels->>'n')::int=21 AND jsonb_array_length(rels->'relations')=21),false) THEN RAISE EXCEPTION 'RO85 21 SELECT nominal relations' USING ERRCODE='55000'; END IF;
FOR t IN SELECT value FROM pg_catalog.jsonb_array_elements(rels->'relations') LOOP
IF NOT coalesce((t->>'oid' IS NOT NULL AND t->>'kind'='r' AND t->>'owner'='postgres' AND NOT (t->>'force')::boolean AND NOT (t->>'partition')::boolean AND t->>'persistence'='p' AND (t->>'am')::int=2 AND (t->>'rules')::int=0 AND (t->>'inherits')::int=0),false) THEN RAISE EXCEPTION 'RO85 SELECT simple table profile' USING ERRCODE='55000'; END IF;
FOR a IN SELECT value FROM pg_catalog.jsonb_array_elements(t->'columns') LOOP
IF NOT coalesce((a->>'typeNamespace'='pg_catalog' AND (a->>'type')::bigint<16384 AND a->>'typeName'=ANY(ARRAY['int2','int4','int8','text','varchar','bpchar','numeric','bool','uuid','jsonb','date','timestamp','timestamptz','_text','_varchar']) AND a->>'kind'='b' AND (a->>'typbasetype')::bigint=0 AND (a->>'typeinput')::bigint<16384 AND (a->>'typeoutput')::bigint<16384 AND (a->>'collation')::bigint<16384),false) THEN RAISE EXCEPTION 'RO85 SELECT builtin types IO collations' USING ERRCODE='55000'; END IF;
END LOOP; END LOOP;
SELECT row_to_json(z)::jsonb INTO profile FROM (SELECT
    (SELECT count(*)::int FROM pg_catalog.pg_proc p WHERE p.pronamespace='pg_catalog'::regnamespace AND p.oid>=16384) AS custom_pg_functions,
    (SELECT count(*)::int FROM pg_catalog.pg_operator o WHERE o.oprnamespace='pg_catalog'::regnamespace AND (o.oid>=16384 OR o.oprcode>=16384 OR o.oprrest>=16384 OR o.oprjoin>=16384)) AS custom_pg_operators,
    (SELECT count(*)::int FROM pg_catalog.pg_cast c WHERE c.castsource<16384 AND c.casttarget<16384 AND (c.oid>=16384 OR c.castfunc>=16384)) AS custom_builtin_casts,
    (SELECT count(*)::int FROM pg_catalog.pg_type t WHERE t.typnamespace='pg_catalog'::regnamespace AND t.oid>=16384) AS custom_pg_types,
    (SELECT count(*)::int FROM pg_catalog.pg_event_trigger WHERE evtenabled<>'D') AS event_hooks,
    (SELECT count(*)::int FROM pg_catalog.pg_foreign_table) AS foreign_tables,
    (SELECT count(*)::int FROM pg_catalog.pg_policy p WHERE p.polrelid=ANY(ARRAY(SELECT (value->>'oid')::oid FROM pg_catalog.jsonb_array_elements(rels->'relations')))) AS select_policies,
    (SELECT count(*)::int FROM pg_catalog.pg_aggregate a WHERE a.aggfnoid<16384 AND (a.aggtransfn>=16384 OR a.aggfinalfn>=16384 OR a.aggcombinefn>=16384 OR a.aggserialfn>=16384 OR a.aggdeserialfn>=16384 OR a.aggmtransfn>=16384 OR a.aggminvtransfn>=16384 OR a.aggmfinalfn>=16384)) AS custom_builtin_aggregates LIMIT 1) z;
IF NOT coalesce((NOT EXISTS(SELECT 1 FROM pg_catalog.jsonb_each_text(profile) p WHERE p.key<>'select_policies' AND p.value::int<>0)),false) THEN RAISE EXCEPTION 'RO85 SELECT builtin hooks profile' USING ERRCODE='55000'; END IF;
SELECT * INTO STRICT digest_record FROM (SELECT p.oid,p.prosrc,p.probin,p.prosecdef,p.provolatile,p.proisstrict,p.proparallel,l.lanname,e.extname,e.extversion,n.nspname,pg_catalog.pg_get_function_result(p.oid) AS result,pg_catalog.oidvectortypes(p.proargtypes) AS types FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_language l ON l.oid=p.prolang JOIN pg_catalog.pg_depend d ON d.classid='pg_proc'::regclass AND d.objid=p.oid AND d.refclassid='pg_extension'::regclass AND d.deptype='e' JOIN pg_catalog.pg_extension e ON e.oid=d.refobjid JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace WHERE p.oid=pg_catalog.to_regprocedure('extensions.digest(text,text)') LIMIT 1) z;
IF NOT coalesce((digest_record.prosrc='pg_digest' AND digest_record.probin='$libdir/pgcrypto' AND NOT digest_record.prosecdef AND digest_record.provolatile='i' AND digest_record.proisstrict AND digest_record.lanname='c' AND digest_record.extname='pgcrypto' AND digest_record.extversion='1.3' AND digest_record.nspname='extensions' AND digest_record.result='bytea' AND digest_record.types='text, text'),false) THEN RAISE EXCEPTION 'RO85 extensions.digest genuine C pgcrypto' USING ERRCODE='55000'; END IF;

END $ro85_surface$;

CREATE TEMP TABLE ro85_ctl(k text,v jsonb) ON COMMIT DROP;
CREATE TEMP TABLE ro85_own(classid oid,objid oid) ON COMMIT DROP;
CREATE TEMP TABLE ro85_cat(phase text,kind text,k text,h text) ON COMMIT DROP;
CREATE TEMP TABLE ro85_data(phase text,name text,v jsonb) ON COMMIT DROP;
CREATE TEMP TABLE ro85_seq(phase text,name text,v jsonb) ON COMMIT DROP;
CREATE TEMP TABLE ro85_allow(kind text,k text) ON COMMIT DROP;

INSERT INTO pg_temp.ro85_own
WITH roots AS(SELECT c.oid,c.reltoastrelid,c.reltype FROM pg_catalog.pg_class c WHERE c.relnamespace=pg_catalog.pg_my_temp_schema() AND c.relname=ANY(ARRAY['ro85_ctl','ro85_own','ro85_cat','ro85_data','ro85_seq','ro85_allow'])),
classes AS(SELECT oid FROM roots UNION SELECT reltoastrelid FROM roots WHERE reltoastrelid<>0 UNION SELECT i.indexrelid FROM pg_catalog.pg_index i WHERE i.indrelid IN(SELECT oid FROM roots UNION SELECT reltoastrelid FROM roots)),
types AS(SELECT t.oid FROM pg_catalog.pg_type t WHERE t.typrelid IN(SELECT oid FROM classes) UNION SELECT t.typarray FROM pg_catalog.pg_type t WHERE t.typrelid IN(SELECT oid FROM classes) AND t.typarray<>0)
SELECT 'pg_catalog.pg_class'::regclass::oid,oid FROM classes
UNION SELECT 'pg_catalog.pg_type'::regclass::oid,oid FROM types
UNION SELECT 'pg_catalog.pg_namespace'::regclass::oid,c.relnamespace FROM pg_catalog.pg_class c WHERE c.oid IN(SELECT oid FROM classes)
UNION SELECT 'pg_catalog.pg_constraint'::regclass::oid,k.oid FROM pg_catalog.pg_constraint k WHERE k.conrelid IN(SELECT oid FROM classes)
UNION SELECT 'pg_catalog.pg_attrdef'::regclass::oid,d.oid FROM pg_catalog.pg_attrdef d WHERE d.adrelid IN(SELECT oid FROM classes);
DO $ro85_locks$
DECLARE tables jsonb; oldrow jsonb; t jsonb; managed jsonb;
BEGIN

PERFORM pg_catalog.pg_advisory_xact_lock(20261126,51);
PERFORM pg_catalog.pg_advisory_xact_lock(20261126,54);
PERFORM pg_catalog.pg_advisory_xact_lock(20261128,74);
LOCK TABLE public.caixa37_manifesto IN SHARE ROW EXCLUSIVE MODE NOWAIT;
SELECT pg_catalog.to_jsonb(m) INTO STRICT oldrow FROM public.caixa37_manifesto m WHERE id=1 FOR UPDATE;
IF NOT coalesce((oldrow->>'id'='1' AND oldrow->>'assinatura' ~ '^[a-f0-9]{64}$'),false) THEN RAISE EXCEPTION 'RO85 old37 id=1 row' USING ERRCODE='55000'; END IF;

SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('oid',c.oid,'name',n.nspname||'.'||c.relname,'kind',c.relkind,'owner',pg_catalog.pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force',c.relforcerowsecurity) ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C"),'[]'::jsonb) INTO tables
FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind IN('r','p','m','f') AND n.nspname !~ '^pg_' AND n.nspname<>'information_schema';
IF NOT coalesce((jsonb_array_length(tables)=156 AND NOT EXISTS(SELECT 1 FROM pg_catalog.jsonb_array_elements(tables) x WHERE x->>'kind'<>'r')),false) THEN RAISE EXCEPTION 'RO85 ALL APP closed simple table count' USING ERRCODE='55000'; END IF;
managed:='{"auth.schema_migrations":"supabase_auth_admin","realtime.schema_migrations":"supabase_admin","storage.buckets_vectors":"supabase_storage_admin","storage.migrations":"supabase_storage_admin","storage.vector_indexes":"supabase_storage_admin"}'::jsonb;
IF NOT coalesce(((SELECT count(*) FROM pg_catalog.jsonb_array_elements(tables) x WHERE managed ? (x->>'name'))=5),false) THEN RAISE EXCEPTION 'RO85 five managed APP relations' USING ERRCODE='55000'; END IF;
FOR t IN SELECT value FROM pg_catalog.jsonb_array_elements(tables) LOOP
IF t->>'name'='public.caixa37_manifesto' THEN CONTINUE; END IF;
IF managed ? (t->>'name') THEN
IF NOT coalesce((t->>'owner'=managed->>(t->>'name') AND pg_catalog.has_table_privilege(current_user,(t->>'oid')::oid,'SELECT') AND NOT pg_catalog.has_table_privilege(current_user,(t->>'oid')::oid,'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') AND NOT pg_catalog.has_any_column_privilege(current_user,(t->>'oid')::oid,'INSERT,UPDATE,REFERENCES')),false) THEN RAISE EXCEPTION 'RO85 managed actual SELECT-only' USING ERRCODE='55000'; END IF;
EXECUTE pg_catalog.format('LOCK TABLE %I.%I IN ACCESS SHARE MODE NOWAIT',split_part(t->>'name','.',1),split_part(t->>'name','.',2));
ELSE
IF NOT coalesce((t->>'owner'='postgres'),false) THEN RAISE EXCEPTION 'RO85 unknown APP owner' USING ERRCODE='55000'; END IF;
EXECUTE pg_catalog.format('LOCK TABLE %I.%I IN SHARE MODE NOWAIT',split_part(t->>'name','.',1),split_part(t->>'name','.',2));
END IF; END LOOP;
INSERT INTO pg_temp.ro85_ctl VALUES('tables',tables),('oldrow',oldrow),('window',current_setting('cobrapro.installation_window')::jsonb);

END $ro85_locks$;
DO $ro85_window$
DECLARE w jsonb;
BEGIN
w:=current_setting('cobrapro.installation_window',true)::jsonb;
IF NOT coalesce((jsonb_typeof(w)='object' AND (w->>'backendPid')::int=pg_catalog.pg_backend_pid() AND w->>'database'=current_database() AND w->>'sessionUser'=session_user::text AND w->>'protocol'='MANAGED_DDL_ROLES_ALLOCATOR_EXTERNAL_WINDOW_BACKEND_TOKEN_V1' AND w->>'contractSHA256'='683bc31840f0445f09b187b0165eb7da006ea81d2cd60af7ad789e7a0bc51d5b' AND w->>'trustedPost74Identity'='SYNTHETIC20TO74-ARCHIVE18d552e761c6e31e7ead79166091f22c4e2b3297396e1804f0b9d32f56d037da' AND w->>'token' ~ '^[a-f0-9]{64}$' AND (w->>'externalWindowMaintained')::boolean AND (w->>'managedRowWritersExcluded')::boolean AND (w->>'catalogRoleDdlExcluded')::boolean AND (w->>'sequenceAllocatorsMaintenanceExcluded')::boolean AND (w->>'issuedAt')::timestamptz<=clock_timestamp() AND (w->>'expiresAt')::timestamptz>clock_timestamp() AND (w->>'expiresAt')::timestamptz-(w->>'issuedAt')::timestamptz<=make_interval(secs=>1800)),false) THEN RAISE EXCEPTION 'RO85 external installation window declaration required; no fabricated confirmation' USING ERRCODE='55000'; END IF;
IF NOT coalesce((w IS NOT DISTINCT FROM (SELECT v FROM pg_temp.ro85_ctl WHERE k='window')),false) THEN RAISE EXCEPTION 'RO85 backend token changed' USING ERRCODE='55000'; END IF;

END $ro85_window$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.legados_verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 IF (SELECT assinatura FROM public.legados_manifesto WHERE versao=1) IS DISTINCT FROM public.legados_metadata() THEN RAISE EXCEPTION ''METADATA_INCOMPATIVEL'' USING ERRCODE=''55000''; END IF;
END;
' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='4bb4925e1a76510f7f2f41a911892c6eb24ce26464c4e19699bbc4cb14bb49c3' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.legados_verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.legados_verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.multimodal_verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 IF (SELECT assinatura FROM public.multimodal_manifesto WHERE id=1) IS DISTINCT FROM public.multimodal_metadata() THEN RAISE EXCEPTION ''Metadata/ACL/trigger multimodal incompatível'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='7dc7acd5a53f51f5f16c2702ee1bcd77344aa9eec436bac7c880b1c25ac0a3b0' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.multimodal_verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.multimodal_verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.multa36_verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.multimodal_verificar(); PERFORM public.legados_verificar();
 IF (SELECT assinatura FROM public.multa36_manifesto WHERE id=1) IS DISTINCT FROM public.multa36_metadata() THEN RAISE EXCEPTION ''Metadata/ACL/controlguard36 desconhecido'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='dbfaceb9994018331bd7308590e9f4cb597c3475452713d9d0cd45c4bd2dd45f' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.multa36_verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.multa36_verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.caixa37_verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 IF current_setting(''server_version_num'')::int/10000<>17 OR current_setting(''transaction_isolation'')<>''read committed'' THEN RAISE EXCEPTION ''Caixa37 exige PG17/Read Committed'' USING ERRCODE=''55000''; END IF;
 PERFORM public.multa36_verificar();
 IF (SELECT assinatura FROM public.caixa37_manifesto WHERE id=1) IS DISTINCT FROM public.caixa37_metadata() THEN RAISE EXCEPTION ''Metadata37 desconhecido; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='9a5329cf96c4d571d59990cda6943906f77d3b7ff64b086a8a81971ac8abd581' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.caixa37_verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.caixa37_verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('telefone41.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar();
 IF (SELECT assinatura FROM telefone41.manifesto WHERE id=1) IS DISTINCT FROM telefone41.metadata() THEN RAISE EXCEPTION ''Selo41 divergente; nunca reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='61f4f5e1b59449ff701d301e38c014ae7e1bb073eee6dab0a508cd3651ae8f85' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name telefone41.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL telefone41.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('manutencao44.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar();
 IF (SELECT assinatura FROM manutencao44.manifesto WHERE id=1) IS DISTINCT FROM manutencao44.metadata() THEN RAISE EXCEPTION ''Selo44 divergente; nunca reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='e1a7f5b3c6a0b138e428e12505f4681005cdf1c0d00c3f028cc4b1a65a6953ad' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name manutencao44.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL manutencao44.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('caixa_manutencao45.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar();
 IF (SELECT assinatura FROM caixa_manutencao45.manifesto WHERE id=1) IS DISTINCT FROM caixa_manutencao45.metadata() THEN
  RAISE EXCEPTION ''Metadata45 desconhecida; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='7fede673d9cc0d3fa53f27d5ef6b187c629861905d6e19aca0876a6146af37f6' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name caixa_manutencao45.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL caixa_manutencao45.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('calendario46.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar(); PERFORM manutencao44.verificar(); PERFORM caixa_manutencao45.verificar();
 IF (SELECT assinatura FROM calendario46.manifesto WHERE id=1) IS DISTINCT FROM calendario46.metadata() THEN RAISE EXCEPTION ''46 metadata drift, no runtime reseal'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='09cb0dd93eaaee06fa0bbc13bd8ada7cbdad93d9c61c5c39934941fbd92da874' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name calendario46.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL calendario46.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('private47.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
DECLARE m private47.manifesto%ROWTYPE; e record; v jsonb;
BEGIN
 SELECT * INTO STRICT m FROM private47.manifesto WHERE id=1;
 IF m.assinatura IS DISTINCT FROM private47.metadata() THEN RAISE EXCEPTION ''47 metadata divergente; não reseal runtime'' USING ERRCODE=''55000''; END IF;
 FOR e IN SELECT key,value FROM jsonb_each(m.predecessoras) LOOP
 SELECT to_jsonb(p) INTO v FROM pg_proc p WHERE p.oid=e.key::oid;
 IF v IS DISTINCT FROM e.value THEN RAISE EXCEPTION ''47 predecessor divergente %'',e.key USING ERRCODE=''55000''; END IF;
 END LOOP;
 PERFORM public.caixa37_verificar();
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='e65c931a8772724ea92d6af2948132d78162d978dede8ea3e7395c644b5b4ad8' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name private47.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL private47.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('manutencao48.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar(); PERFORM manutencao44.verificar(); PERFORM caixa_manutencao45.verificar();
 IF (SELECT assinatura FROM manutencao48.manifesto WHERE id=1) IS DISTINCT FROM manutencao48.metadata() THEN RAISE EXCEPTION ''48 metadata drift; no runtime reseal'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='c2c544854349be8b9b7e3cd7428ff42064610ef96c5f85399ec4b3040166b031' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name manutencao48.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL manutencao48.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('despesas49.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar(); PERFORM despesa_cancelamento_v1.verificar(); PERFORM caixa_manutencao45.verificar();
 IF (SELECT assinatura FROM despesas49.manifesto WHERE id=1) IS DISTINCT FROM despesas49.metadata() THEN
 RAISE EXCEPTION ''Metadata49 divergente; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='85b4baeb80d7901d7bb98a39b34f1cf236095ee1866ab54f97b80b654460c144' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name despesas49.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL despesas49.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('obrigacoes51.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 -- inherited public.legados_verificar; identical function context pinned at installation

BEGIN
 IF (SELECT assinatura FROM public.legados_manifesto WHERE versao=1) IS DISTINCT FROM public.legados_metadata() THEN RAISE EXCEPTION ''METADATA_INCOMPATIVEL'' USING ERRCODE=''55000''; END IF;
END;-- inherited public.multimodal_verificar; identical function context pinned at installation

BEGIN
 IF (SELECT assinatura FROM public.multimodal_manifesto WHERE id=1) IS DISTINCT FROM public.multimodal_metadata() THEN RAISE EXCEPTION ''Metadata/ACL/trigger multimodal incompatível'' USING ERRCODE=''55000''; END IF;
END;-- inherited public.multa36_verificar; identical function context pinned at installation

BEGIN
  
 IF (SELECT assinatura FROM public.multa36_manifesto WHERE id=1) IS DISTINCT FROM public.multa36_metadata() THEN RAISE EXCEPTION ''Metadata/ACL/controlguard36 desconhecido'' USING ERRCODE=''55000''; END IF;
END;-- inherited public.caixa37_verificar; identical function context pinned at installation

BEGIN
 IF current_setting(''server_version_num'')::int/10000<>17 OR current_setting(''transaction_isolation'')<>''read committed'' THEN RAISE EXCEPTION ''Caixa37 exige PG17/Read Committed'' USING ERRCODE=''55000''; END IF;
 
 IF (SELECT assinatura FROM public.caixa37_manifesto WHERE id=1) IS DISTINCT FROM public.caixa37_metadata() THEN RAISE EXCEPTION ''Metadata37 desconhecido; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END;-- inherited manutencao44.verificar; identical function context pinned at installation

BEGIN
 
 IF (SELECT assinatura FROM manutencao44.manifesto WHERE id=1) IS DISTINCT FROM manutencao44.metadata() THEN RAISE EXCEPTION ''Selo44 divergente; nunca reseal runtime'' USING ERRCODE=''55000''; END IF;
END;-- inherited caixa_manutencao45.verificar; identical function context pinned at installation

BEGIN
 
 IF (SELECT assinatura FROM caixa_manutencao45.manifesto WHERE id=1) IS DISTINCT FROM caixa_manutencao45.metadata() THEN
  RAISE EXCEPTION ''Metadata45 desconhecida; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END;-- inherited calendario46.verificar; identical function context pinned at installation

BEGIN
   
 IF (SELECT assinatura FROM calendario46.manifesto WHERE id=1) IS DISTINCT FROM calendario46.metadata() THEN RAISE EXCEPTION ''46 metadata drift, no runtime reseal'' USING ERRCODE=''55000''; END IF;
END;-- inherited private47.verificar; identical function context pinned at installation

DECLARE m private47.manifesto%ROWTYPE; e record; v jsonb;
BEGIN
 SELECT * INTO STRICT m FROM private47.manifesto WHERE id=1;
 IF m.assinatura IS DISTINCT FROM private47.metadata() THEN RAISE EXCEPTION ''47 metadata divergente; não reseal runtime'' USING ERRCODE=''55000''; END IF;
 FOR e IN SELECT key,value FROM jsonb_each(m.predecessoras) LOOP
 SELECT to_jsonb(p) INTO v FROM pg_proc p WHERE p.oid=e.key::oid;
 IF v IS DISTINCT FROM e.value THEN RAISE EXCEPTION ''47 predecessor divergente %'',e.key USING ERRCODE=''55000''; END IF;
 END LOOP;
 
END;-- inherited manutencao48.verificar; identical function context pinned at installation

BEGIN
   
 IF (SELECT assinatura FROM manutencao48.manifesto WHERE id=1) IS DISTINCT FROM manutencao48.metadata() THEN RAISE EXCEPTION ''48 metadata drift; no runtime reseal'' USING ERRCODE=''55000''; END IF;
END;-- inherited despesas49.verificar; identical function context pinned at installation

BEGIN
  -- inherited despesa_cancelamento_v1.verificar; identical function context pinned at installation

BEGIN
 
 IF (SELECT assinatura FROM despesa_cancelamento_v1.manifesto WHERE id=1) IS DISTINCT FROM despesa_cancelamento_v1.metadata() THEN
 RAISE EXCEPTION ''Metadata38c divergente; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END; 
 IF (SELECT assinatura FROM despesas49.manifesto WHERE id=1) IS DISTINCT FROM despesas49.metadata() THEN
 RAISE EXCEPTION ''Metadata49 divergente; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END;
 IF (SELECT assinatura FROM obrigacoes51.manifesto WHERE id=1 LIMIT 1) IS DISTINCT FROM obrigacoes51.metadata() THEN RAISE EXCEPTION ''51 metadata incompatível; nunca reseal runtime'' USING ERRCODE=''55000'';END IF;
END;
' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='8f587261d12bad22e26b6a3381f2c8004c6ab950faf1a9c3dd5e6932778e7074' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name obrigacoes51.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL obrigacoes51.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('inclusao52.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc=' BEGIN PERFORM obrigacoes51.verificar();IF (SELECT assinatura FROM inclusao52.manifesto WHERE id=1 LIMIT 1) IS DISTINCT FROM inclusao52.metadata() THEN RAISE EXCEPTION ''52 catálogo divergente; sem reseal runtime'' USING ERRCODE=''55000'';END IF;END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='a37ebb05e7186063f0b2bd3594a8cbf28d3294cf3fe3bf99c4d8d0da46b23ce0' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name inclusao52.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL inclusao52.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('sucessores53.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM obrigacoes51.verificar();IF (SELECT assinatura FROM sucessores53.manifesto WHERE id=1) IS DISTINCT FROM sucessores53.metadata() THEN RAISE EXCEPTION ''53 metadata divergente; sem reseal runtime'' USING ERRCODE=''55000'';END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='68ba74200f5dc7f0269b2dc9251d753953330500b8d500760ca69f65d45a4d39' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name sucessores53.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL sucessores53.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('emprestimos_lista60.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 IF (SELECT assinatura FROM emprestimos_lista60.manifesto WHERE id=1) IS DISTINCT FROM emprestimos_lista60.metadata() THEN RAISE EXCEPTION ''60 integridade da leitura desconhecida'' USING ERRCODE=''55000'';END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='f427c84a4d57d8e01409fa9643d16b46572584024eb25f4c2d8e1c7d7a5256f1' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name emprestimos_lista60.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL emprestimos_lista60.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('lista_controles67.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 IF (SELECT assinatura FROM lista_controles67.manifesto WHERE id=1) IS DISTINCT FROM lista_controles67.metadata() THEN RAISE EXCEPTION ''67 organização desconhecida; sem resselo'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='f79353603754a0a2648b04325856cc6b3a6607adbf3797360ce7c9b67bd04f44' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name lista_controles67.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL lista_controles67.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('despesas68.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar(); PERFORM despesas49.verificar(); PERFORM obrigacoes51.verificar(); PERFORM inclusao52.verificar(); PERFORM sucessores53.verificar(); PERFORM emprestimos_lista60.verificar();
 IF (SELECT assinatura FROM despesas68.manifesto WHERE id=1) IS DISTINCT FROM despesas68.metadata() THEN RAISE EXCEPTION ''68 catálogo desconhecido; sem reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='63d5be08414851a3e339070e453102bd8d4915009fd056a3e6409d4fab8f5c1a' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name despesas68.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL despesas68.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('despesas69.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM despesas49.verificar(); PERFORM obrigacoes51.verificar(); PERFORM inclusao52.verificar(); PERFORM sucessores53.verificar(); PERFORM emprestimos_lista60.verificar();
 IF (SELECT assinatura FROM despesas69.manifesto WHERE id=1) IS DISTINCT FROM despesas69.metadata() THEN RAISE EXCEPTION ''Metadata69 divergente; sem reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='91567de21a02b8aef6c51125426f55e7ccc3daa689f71d4f8cdb4bda243d477a' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name despesas69.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL despesas69.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('vendas73.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc=' DECLARE m vendas73.manifesto%ROWTYPE;BEGIN
 PERFORM public.multimodal_verificar();PERFORM public.caixa37_verificar();PERFORM private47.verificar();
 SELECT * INTO m FROM vendas73.manifesto WHERE id=1;
 IF NOT FOUND OR m.assinatura IS DISTINCT FROM vendas73.metadata() THEN RAISE EXCEPTION ''73 selo/catálogo não admitido; sem runtime reseal'' USING ERRCODE=''55000'';END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='62c743f7b55cdb415b4693ce82a45e244ecdff6bfbf455c91ce74fe0635942c1' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name vendas73.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL vendas73.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.caixa37_metadata()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='text' AND fp.lanname='sql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
 SELECT public.caixa37_hash(jsonb_build_object(
 ''funcoes'',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace=''public''::regnamespace OR p.proname LIKE ''caixa37\_%'' ESCAPE ''\'' OR p.proname LIKE ''rpc\_%caixa37'' ESCAPE ''\''),
 ''relations'',(SELECT jsonb_agg(to_jsonb(c)-ARRAY[''relpages'',''reltuples'',''relallvisible'',''relallfrozen'',''relfrozenxid'',''relminmxid''] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace=''public''::regnamespace),
 ''attributes'',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace=''public''::regnamespace AND a.attnum>0),
 ''triggers'',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace=''public''::regnamespace),
 ''constraints'',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace=''public''::regnamespace),
 ''policies'',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace=''public''::regnamespace),
 ''roles'',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN(''service_role'',''anon'',''authenticated'',current_user)),
 ''memberships'',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN(''service_role'',''anon'',''authenticated'')))));
' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='088bced7e8df832b95b32a44f83c2d19450eaa076c487179df54b410dd224280' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.caixa37_metadata()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.caixa37_metadata()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.caixa37_hash(jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='j jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='text' AND fp.lanname='sql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc=' SELECT encode(extensions.digest(j::text,''sha256''),''hex'') ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='ad95c9ac0f3d569429a85b97b2ae3db0e8d022019eb2f330f19043bfc0030f4d' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.caixa37_hash(jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.caixa37_hash(jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_old37$
DECLARE prepayload37 jsonb; oldrow jsonb;
BEGIN
SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\'),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated')))) INTO prepayload37;
SELECT v INTO STRICT oldrow FROM pg_temp.ro85_ctl WHERE k='oldrow';
IF NOT coalesce((public.caixa37_hash(prepayload37)=oldrow->>'assinatura' AND public.caixa37_metadata()=oldrow->>'assinatura'),false) THEN RAISE EXCEPTION 'RO85 old37 source/seal before DDL no reseal' USING ERRCODE='55000'; END IF;
INSERT INTO pg_temp.ro85_ctl VALUES('payload37',prepayload37);

END $ro85_old37$;
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_namespace',n.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(n))::text,'sha256'),'hex') FROM pg_catalog.pg_namespace n WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_namespace'::regclass AND owned_temp.objid=n.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_class',c.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(c))::text,'sha256'),'hex') FROM pg_catalog.pg_class c WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=c.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_attribute',a.attrelid::text||':'||a.attnum::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(a))::text,'sha256'),'hex') FROM pg_catalog.pg_attribute a WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=a.attrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_proc',p.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(pg_catalog.to_jsonb(p),CASE WHEN p.prokind IN ('f','p') THEN pg_catalog.pg_get_functiondef(p.oid) ELSE NULL END))::text,'sha256'),'hex') FROM pg_catalog.pg_proc p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_proc'::regclass AND owned_temp.objid=p.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_constraint',c.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(pg_catalog.to_jsonb(c),pg_catalog.pg_get_constraintdef(c.oid)))::text,'sha256'),'hex') FROM pg_catalog.pg_constraint c WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_constraint'::regclass AND owned_temp.objid=c.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_attrdef',d.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(pg_catalog.to_jsonb(d),pg_catalog.pg_get_expr(d.adbin,d.adrelid)))::text,'sha256'),'hex') FROM pg_catalog.pg_attrdef d WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_attrdef'::regclass AND owned_temp.objid=d.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_trigger',t.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(pg_catalog.to_jsonb(t),pg_catalog.pg_get_triggerdef(t.oid)))::text,'sha256'),'hex') FROM pg_catalog.pg_trigger t WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_trigger'::regclass AND owned_temp.objid=t.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_policy',p.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(p))::text,'sha256'),'hex') FROM pg_catalog.pg_policy p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_policy'::regclass AND owned_temp.objid=p.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_rewrite',r.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(r))::text,'sha256'),'hex') FROM pg_catalog.pg_rewrite r WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_rewrite'::regclass AND owned_temp.objid=r.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_inherits',i.inhrelid::text||':'||i.inhseqno::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(i))::text,'sha256'),'hex') FROM pg_catalog.pg_inherits i WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=i.inhrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_index',i.indexrelid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(pg_catalog.to_jsonb(i),pg_catalog.pg_get_indexdef(i.indexrelid)))::text,'sha256'),'hex') FROM pg_catalog.pg_index i WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=i.indexrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_type',t.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(t))::text,'sha256'),'hex') FROM pg_catalog.pg_type t WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_type'::regclass AND owned_temp.objid=t.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_sequence',s.seqrelid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(s))::text,'sha256'),'hex') FROM pg_catalog.pg_sequence s WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=s.seqrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_language',l.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(l))::text,'sha256'),'hex') FROM pg_catalog.pg_language l WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_language'::regclass AND owned_temp.objid=l.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_cast',c.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(c))::text,'sha256'),'hex') FROM pg_catalog.pg_cast c WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_cast'::regclass AND owned_temp.objid=c.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_operator',o.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(o))::text,'sha256'),'hex') FROM pg_catalog.pg_operator o WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_operator'::regclass AND owned_temp.objid=o.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_aggregate',a.aggfnoid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(a))::text,'sha256'),'hex') FROM pg_catalog.pg_aggregate a WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_aggregate'::regclass AND owned_temp.objid=a.aggfnoid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_collation',c.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(c))::text,'sha256'),'hex') FROM pg_catalog.pg_collation c WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_collation'::regclass AND owned_temp.objid=c.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_extension',e.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(e))::text,'sha256'),'hex') FROM pg_catalog.pg_extension e WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_extension'::regclass AND owned_temp.objid=e.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_event_trigger',e.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(e))::text,'sha256'),'hex') FROM pg_catalog.pg_event_trigger e WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_event_trigger'::regclass AND owned_temp.objid=e.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_default_acl',a.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(a))::text,'sha256'),'hex') FROM pg_catalog.pg_default_acl a WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_default_acl'::regclass AND owned_temp.objid=a.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_roles',r.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(r.oid,r.rolname,r.rolsuper,r.rolinherit,r.rolcreaterole,r.rolcreatedb,r.rolcanlogin,r.rolreplication,r.rolbypassrls,r.rolconnlimit,r.rolvaliduntil,r.rolconfig))::text,'sha256'),'hex') FROM pg_catalog.pg_roles r WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_authid'::regclass AND owned_temp.objid=r.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_auth_members',m.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(m))::text,'sha256'),'hex') FROM pg_catalog.pg_auth_members m WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_auth_members'::regclass AND owned_temp.objid=m.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_db_role_setting',s.setdatabase::text||':'||s.setrole::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(s))::text,'sha256'),'hex') FROM pg_catalog.pg_db_role_setting s WHERE true;
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_database',d.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(d.oid,d.datname,d.datdba,d.encoding,d.datlocprovider,d.datistemplate,d.datallowconn,d.datconnlimit,d.dattablespace,d.datcollate,d.datctype,d.datlocale,d.datcollversion,d.datacl))::text,'sha256'),'hex') FROM pg_catalog.pg_database d WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_database'::regclass AND owned_temp.objid=d.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_tablespace',t.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(t))::text,'sha256'),'hex') FROM pg_catalog.pg_tablespace t WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_tablespace'::regclass AND owned_temp.objid=t.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_foreign_data_wrapper',w.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(w.oid,w.fdwname,w.fdwowner,w.fdwhandler,w.fdwvalidator,w.fdwacl))::text,'sha256'),'hex') FROM pg_catalog.pg_foreign_data_wrapper w WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_foreign_data_wrapper'::regclass AND owned_temp.objid=w.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_foreign_table',t.ftrelid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(t.ftrelid,t.ftserver))::text,'sha256'),'hex') FROM pg_catalog.pg_foreign_table t WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=t.ftrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_publication',p.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(p))::text,'sha256'),'hex') FROM pg_catalog.pg_publication p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_publication'::regclass AND owned_temp.objid=p.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_publication_rel',p.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(p))::text,'sha256'),'hex') FROM pg_catalog.pg_publication_rel p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_publication_rel'::regclass AND owned_temp.objid=p.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_publication_namespace',p.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(p))::text,'sha256'),'hex') FROM pg_catalog.pg_publication_namespace p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_publication_namespace'::regclass AND owned_temp.objid=p.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_partitioned_table',p.partrelid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(p))::text,'sha256'),'hex') FROM pg_catalog.pg_partitioned_table p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=p.partrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_depend',d.classid::text||':'||d.objid||':'||d.objsubid||':'||d.refclassid||':'||d.refobjid||':'||d.refobjsubid||':'||d.deptype::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(d))::text,'sha256'),'hex') FROM pg_catalog.pg_depend d WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own o WHERE (o.classid,o.objid)=(d.classid,d.objid));
INSERT INTO pg_temp.ro85_cat SELECT 'pre','pg_shdepend',d.dbid::text||':'||d.classid||':'||d.objid||':'||d.objsubid||':'||d.refclassid||':'||d.refobjid||':'||d.deptype::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(d))::text,'sha256'),'hex') FROM pg_catalog.pg_shdepend d WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own o WHERE (o.classid,o.objid)=(d.classid,d.objid) AND d.dbid=(SELECT oid FROM pg_catalog.pg_database WHERE datname=current_database()));
DO $ro85_catbounds$
BEGIN

IF EXISTS(SELECT 1 FROM pg_temp.ro85_cat WHERE phase='pre' GROUP BY kind
HAVING count(*)>CASE WHEN kind IN('pg_depend','pg_shdepend') THEN 25000 ELSE 16000 END)
OR (SELECT coalesce(sum(pg_catalog.octet_length(kind)+pg_catalog.octet_length(k)+pg_catalog.octet_length(h)),0) FROM pg_temp.ro85_cat WHERE phase='pre')>5000000
THEN RAISE EXCEPTION 'RO85 catalog witness exceeds approved bounds' USING ERRCODE='55000'; END IF;

END $ro85_catbounds$;
DO $ro85_data$
DECLARE t jsonb; shape jsonb; q text; d record; s record; settings jsonb;
BEGIN

FOR t IN SELECT value FROM pg_catalog.jsonb_array_elements((SELECT v FROM pg_temp.ro85_ctl WHERE k='tables')) LOOP
SELECT pg_catalog.jsonb_agg(pg_catalog.to_jsonb(a) ORDER BY a.attnum) INTO shape
FROM pg_catalog.pg_attribute a WHERE a.attrelid=(t->>'oid')::oid AND a.attnum>0;
q:=pg_catalog.format('WITH rows AS (SELECT pg_catalog.encode(extensions.digest(pg_catalog.jsonb_build_array($1,pg_catalog.to_jsonb(x))::text,''sha256''),''hex'') h FROM ONLY %s x),bag AS(SELECT h,count(*)::bigint n FROM rows GROUP BY h) SELECT coalesce(sum(n),0)::text n,count(*)::int distinct_rows,pg_catalog.encode(extensions.digest(coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(h,n::text) ORDER BY h COLLATE "C"),''[]''::jsonb)::text,''sha256''),''hex'') hash FROM bag',
pg_catalog.format('%I.%I',split_part(t->>'name','.',1),split_part(t->>'name','.',2)));
EXECUTE q INTO d USING shape;
IF d.n::bigint>10000 OR d.distinct_rows>10000 THEN RAISE EXCEPTION 'RO85 table row bound' USING ERRCODE='55000'; END IF;
INSERT INTO pg_temp.ro85_data VALUES('pre',t->>'name',pg_catalog.jsonb_build_object('oid',t->'oid','n',d.n,'distinct_rows',d.distinct_rows,'hash',d.hash,'shape',shape));
-- A única normalização de dados é assinatura em id=1 da relação37, nunca a coluna inteira.
IF t->>'name'='public.caixa37_manifesto' THEN
q:=replace(q,'pg_catalog.to_jsonb(x)','CASE WHEN x.id=1 THEN pg_catalog.to_jsonb(x)-''assinatura'' ELSE pg_catalog.to_jsonb(x) END');
EXECUTE q INTO d USING shape;
INSERT INTO pg_temp.ro85_data VALUES('pre','@37minusOneCell',pg_catalog.jsonb_build_object('oid',t->'oid','n',d.n,'distinct_rows',d.distinct_rows,'hash',d.hash,'shape',shape));
END IF;
END LOOP;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(name,setting,unit,vartype,context,source,boot_val,reset_val,pending_restart) ORDER BY name COLLATE "C"),'[]'::jsonb) INTO settings
FROM pg_catalog.pg_settings WHERE name=ANY(ARRAY['server_version_num','server_encoding','TimeZone','DateStyle','search_path','default_toast_compression','default_table_access_method','default_transaction_isolation','transaction_isolation','default_transaction_read_only','transaction_read_only','row_security','session_replication_role','shared_preload_libraries','local_preload_libraries','session_preload_libraries','jit','listen_addresses','statement_timeout','lock_timeout','standard_conforming_strings','check_function_bodies','xmloption','bytea_output','extra_float_digits']);
INSERT INTO pg_temp.ro85_data VALUES('pre','@settings',settings);
FOR s IN SELECT pg_catalog.jsonb_build_object('oid',c.oid,'name',n.nspname||'.'||c.relname,'definition',pg_catalog.to_jsonb(z),'owner',c.relowner,'acl',c.relacl) item
FROM pg_catalog.pg_sequence z JOIN pg_catalog.pg_class c ON c.oid=z.seqrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname !~ '^pg_' ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C" LOOP
EXECUTE pg_catalog.format('SELECT last_value::text last_value,log_cnt::text log_cnt,is_called FROM %s',pg_catalog.format('%I.%I',split_part(s.item->>'name','.',1),split_part(s.item->>'name','.',2))) INTO d;
INSERT INTO pg_temp.ro85_seq VALUES('pre',s.item->>'name',s.item||pg_catalog.jsonb_build_object('last_value',d.last_value,'log_cnt',d.log_cnt,'is_called',d.is_called));
END LOOP;
IF NOT coalesce(((SELECT count(*) FROM pg_temp.ro85_seq WHERE phase='pre')=28),false) THEN RAISE EXCEPTION 'RO85 APP sequence list exact' USING ERRCODE='55000'; END IF;
IF NOT coalesce(((SELECT coalesce(sum(pg_catalog.octet_length(v::text)),0) FROM pg_temp.ro85_data WHERE phase='pre')<=5000000),false) THEN RAISE EXCEPTION 'RO85 data snapshot byte bound' USING ERRCODE='55000'; END IF;

END $ro85_data$;
DO $ro85_originals$
BEGIN
PERFORM public.legados_verificar();
PERFORM public.multimodal_verificar();
PERFORM public.multa36_verificar();
PERFORM public.caixa37_verificar();
PERFORM telefone41.verificar();
PERFORM manutencao44.verificar();
PERFORM caixa_manutencao45.verificar();
PERFORM calendario46.verificar();
PERFORM private47.verificar();
PERFORM manutencao48.verificar();
PERFORM despesas49.verificar();
PERFORM obrigacoes51.verificar();
PERFORM inclusao52.verificar();
PERFORM sucessores53.verificar();
PERFORM emprestimos_lista60.verificar();
PERFORM lista_controles67.verificar();
PERFORM despesas68.verificar();
PERFORM despesas69.verificar();
PERFORM vendas73.verificar();
END $ro85_originals$;
DO $ro85_window$
DECLARE w jsonb;
BEGIN
w:=current_setting('cobrapro.installation_window',true)::jsonb;
IF NOT coalesce((jsonb_typeof(w)='object' AND (w->>'backendPid')::int=pg_catalog.pg_backend_pid() AND w->>'database'=current_database() AND w->>'sessionUser'=session_user::text AND w->>'protocol'='MANAGED_DDL_ROLES_ALLOCATOR_EXTERNAL_WINDOW_BACKEND_TOKEN_V1' AND w->>'contractSHA256'='683bc31840f0445f09b187b0165eb7da006ea81d2cd60af7ad789e7a0bc51d5b' AND w->>'trustedPost74Identity'='SYNTHETIC20TO74-ARCHIVE18d552e761c6e31e7ead79166091f22c4e2b3297396e1804f0b9d32f56d037da' AND w->>'token' ~ '^[a-f0-9]{64}$' AND (w->>'externalWindowMaintained')::boolean AND (w->>'managedRowWritersExcluded')::boolean AND (w->>'catalogRoleDdlExcluded')::boolean AND (w->>'sequenceAllocatorsMaintenanceExcluded')::boolean AND (w->>'issuedAt')::timestamptz<=clock_timestamp() AND (w->>'expiresAt')::timestamptz>clock_timestamp() AND (w->>'expiresAt')::timestamptz-(w->>'issuedAt')::timestamptz<=make_interval(secs=>1800)),false) THEN RAISE EXCEPTION 'RO85 external installation window declaration required; no fabricated confirmation' USING ERRCODE='55000'; END IF;
IF NOT coalesce((w IS NOT DISTINCT FROM (SELECT v FROM pg_temp.ro85_ctl WHERE k='window')),false) THEN RAISE EXCEPTION 'RO85 backend token changed' USING ERRCODE='55000'; END IF;

END $ro85_window$;
-- BEGIN BYTE-EXACT APPROVED R05 DDL PAYLOAD
CREATE SCHEMA comprovantes35_ro AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA comprovantes35_ro FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE comprovantes35_ro.manifesto(
 id integer PRIMARY KEY CHECK(id=1),
 assinatura text NOT NULL CHECK(assinatura ~ '^[a-f0-9]{64}$'),
 certified boolean NOT NULL CHECK(certified),
 fonte jsonb NOT NULL CHECK(jsonb_typeof(fonte)='object')
);
ALTER TABLE comprovantes35_ro.manifesto ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE comprovantes35_ro.manifesto FROM PUBLIC,anon,authenticated,service_role;
-- Sem policy, sem FORCE RLS: apenas owner confiavel do SECURITY DEFINER le o selo.

CREATE FUNCTION comprovantes35_ro.chaves(j jsonb, ks text[]) RETURNS void
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'object' THEN
  RAISE EXCEPTION 'RO35 objeto fechado inválido' USING ERRCODE='22023';
 END IF;
 IF (SELECT count(*) FROM jsonb_object_keys(j)) IS DISTINCT FROM cardinality(ks)
 OR EXISTS(SELECT 1 FROM jsonb_object_keys(j) k WHERE NOT k=ANY(ks)) THEN
  RAISE EXCEPTION 'RO35 campos desconhecidos/ausentes' USING ERRCODE='22023';
 END IF;
END $ro$;
CREATE FUNCTION comprovantes35_ro.id(j jsonb) RETURNS integer
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'number' OR coalesce(j::text,'') !~ '^[1-9][0-9]{0,9}$' THEN
  RAISE EXCEPTION 'RO35 ID numérico canônico obrigatório' USING ERRCODE='22023';
 END IF;
 IF j::text::numeric>2147483647 THEN RAISE EXCEPTION 'RO35 ID fora int32' USING ERRCODE='22023'; END IF;
 RETURN j::text::integer;
END $ro$;
CREATE FUNCTION comprovantes35_ro.uuid(j jsonb) RETURNS uuid
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'string'
 OR coalesce(j#>>'{}','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
  RAISE EXCEPTION 'RO35 UUID textual canônico obrigatório' USING ERRCODE='22023';
 END IF;
 RETURN (j#>>'{}')::uuid;
END $ro$;
CREATE FUNCTION comprovantes35_ro.moeda(j jsonb) RETURNS numeric
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'string'
 OR coalesce(j#>>'{}','') !~ '^(0|[1-9][0-9]{0,9})\.[0-9]{2}$' THEN
  RAISE EXCEPTION 'RO35 centavos textuais canônicos obrigatórios' USING ERRCODE='22023';
 END IF;
 RETURN (j#>>'{}')::numeric;
END $ro$;
CREATE FUNCTION comprovantes35_ro.numero(j jsonb) RETURNS numeric
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE v numeric;
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'number' OR coalesce(j::text,'') !~ '^(0|[1-9][0-9]*)(\.[0-9]+)?$' THEN
  RAISE EXCEPTION 'RO35 número físico não negativo obrigatório' USING ERRCODE='23514';
 END IF;
 v:=j::text::numeric;
 IF v>9999999999.99 OR v<>trunc(v,2) THEN
  RAISE EXCEPTION 'RO35 número físico fora centavos/faixa35' USING ERRCODE='23514';
 END IF;
 RETURN v;
END $ro$;
CREATE FUNCTION comprovantes35_ro.dia(j jsonb) RETURNS date
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE d date;
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'string' OR coalesce(j#>>'{}','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN
  RAISE EXCEPTION 'RO35 DATE textual canônica obrigatória' USING ERRCODE='22023';
 END IF;
 BEGIN d:=(j#>>'{}')::date;
 EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN
  RAISE EXCEPTION 'RO35 calendário inválido' USING ERRCODE='22023';
 END;
 IF NOT isfinite(d) OR d NOT BETWEEN DATE '1900-01-01' AND DATE '9999-12-31'
 OR d::text IS DISTINCT FROM j#>>'{}' THEN
  RAISE EXCEPTION 'RO35 DATE fora faixa civil35' USING ERRCODE='22023';
 END IF;
 RETURN d;
END $ro$;
CREATE FUNCTION comprovantes35_ro.instante(j jsonb) RETURNS timestamptz
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE t timestamptz;
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'string' THEN
  RAISE EXCEPTION 'RO35 timestamp histórico inválido' USING ERRCODE='23514';
 END IF;
 BEGIN t:=(j#>>'{}')::timestamptz;
 EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN
  RAISE EXCEPTION 'RO35 timestamp histórico inválido' USING ERRCODE='23514';
 END;
 IF NOT isfinite(t) OR to_jsonb(t) IS DISTINCT FROM j THEN
  RAISE EXCEPTION 'RO35 timestamp físico UTC não canônico' USING ERRCODE='23514';
 END IF;
 RETURN t;
END $ro$;
CREATE FUNCTION comprovantes35_ro.cursor_texto(t timestamptz) RETURNS text
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF t IS NULL OR NOT isfinite(t) OR extract(year FROM t) NOT BETWEEN 1900 AND 9999 THEN
  RAISE EXCEPTION 'RO35 timestamp de paginação inválido' USING ERRCODE='23514';
 END IF;
 RETURN to_char(t AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"');
END $ro$;
CREATE FUNCTION comprovantes35_ro.linha(j jsonb, rel oid) RETURNS void
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE ks text[];
BEGIN
 IF rel NOT IN('public.contratos'::regclass,'public.parcelas'::regclass,'public.transacoes_caixa'::regclass,'public.contrato_historico'::regclass) THEN
  RAISE EXCEPTION 'RO35 relação fora perfil nominal' USING ERRCODE='55000';
 END IF;
 SELECT array_agg(attname::text ORDER BY attnum) INTO ks FROM pg_attribute
 WHERE attrelid=rel AND attnum>0 AND NOT attisdropped;
 PERFORM comprovantes35_ro.chaves(j,ks);
END $ro$;

-- Clone puro EXATO de SQL35:174-175, apenas nome, STABLE e configuração fixada.
CREATE FUNCTION comprovantes35_ro.moeda35(v numeric) RETURNS boolean
STABLE LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
 SELECT v IS NOT NULL AND v::text NOT IN('NaN','Infinity','-Infinity') AND v=round(v,2) AND v BETWEEN 0 AND 9999999999.99;
$ro$;
-- Clone puro EXATO de SQL35:177-182 (também SQL60:123-128).
CREATE FUNCTION comprovantes35_ro.data35(p_primeira date,p_modalidade text,p_indice integer) RETURNS date
STABLE LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
 SELECT CASE WHEN p_modalidade IN('mensal','tabela_price') THEN
 ((date_trunc('month',p_primeira::timestamp)+make_interval(months=>p_indice))::date +
 (least(extract(day FROM p_primeira)::int,extract(day FROM date_trunc('month',p_primeira::timestamp)+make_interval(months=>p_indice+1)-interval '1 day')::int)-1))
 ELSE p_primeira+p_indice*CASE p_modalidade WHEN 'semanal' THEN 7 WHEN 'quinzenal' THEN 15 WHEN 'diario' THEN 1 END END;
$ro$;
-- Clone puro de SQL35:185-218; única chamada remapeada para moeda35 privada.
CREATE FUNCTION comprovantes35_ro.calcular35(p_modalidade text,p_principal numeric,p_taxa numeric,p_n integer) RETURNS jsonb
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE j numeric; tot numeric; ref numeric; jr numeric; vl numeric; jl numeric; saldo numeric; amort numeric;
 a numeric; b numeric:=10000; ap numeric:=1; bp numeric:=1; numer numeric; denom numeric; cents numeric; linhas jsonb:='[]'; i integer;
BEGIN
 IF p_modalidade IS NULL OR p_modalidade NOT IN('mensal','semanal','quinzenal','diario','tabela_price') OR p_n IS NULL OR p_n NOT BETWEEN 1 AND 60
 OR NOT comprovantes35_ro.moeda35(p_principal) OR p_principal<=0 OR NOT comprovantes35_ro.moeda35(p_taxa) OR p_taxa>999.99 THEN RAISE EXCEPTION 'RO35 cálculo fora perfil' USING ERRCODE='22023'; END IF;
 IF p_modalidade='tabela_price' THEN
 a:=10000+p_taxa*100;
 FOR i IN 1..p_n LOOP ap:=ap*a; bp:=bp*b; END LOOP;
 IF p_taxa=0 THEN numer:=p_principal*100; denom:=p_n;
 ELSE numer:=p_principal*100*(a-b)*ap; denom:=b*(ap-bp); END IF;
 cents:=div(2*numer+denom,2*denom); ref:=cents/100; saldo:=p_principal; tot:=0; j:=0;
 FOR i IN 1..p_n LOOP
 jl:=round(saldo*p_taxa/100,2); amort:=CASE WHEN i=p_n THEN saldo ELSE ref-jl END;
 vl:=amort+jl;
 IF amort<=0 OR amort>saldo OR vl<=0 THEN RAISE EXCEPTION 'RO35 Price inválido' USING ERRCODE='22023'; END IF;
 linhas:=linhas||jsonb_build_array(jsonb_build_object('valor',vl,'juros',jl,'principal',amort));
 saldo:=saldo-amort; tot:=tot+vl; j:=j+jl;
 END LOOP;
 IF saldo<>0 THEN RAISE EXCEPTION 'RO35 Price não fecha principal' USING ERRCODE='23514'; END IF;
 ELSE
 j:=round(p_principal*p_taxa/100*CASE WHEN p_modalidade='diario' THEN 1 ELSE p_n END,2);
 tot:=p_principal+j; ref:=round(tot/p_n,2); jr:=round(j/p_n,2);
 FOR i IN 1..p_n LOOP
 vl:=CASE WHEN i=p_n THEN tot-ref*(p_n-1) ELSE ref END;
 jl:=CASE WHEN i=p_n THEN j-jr*(p_n-1) ELSE jr END;
 IF vl<=0 OR jl<0 OR jl>vl THEN RAISE EXCEPTION 'RO35 rateio inválido' USING ERRCODE='22023'; END IF;
 linhas:=linhas||jsonb_build_array(jsonb_build_object('valor',vl,'juros',jl,'principal',vl-jl));
 END LOOP;
 END IF;
 IF NOT comprovantes35_ro.moeda35(tot) THEN RAISE EXCEPTION 'RO35 total fora faixa35' USING ERRCODE='22023'; END IF;
 RETURN jsonb_build_object('linhas',linhas,'total',tot,'juros',j,'referencia',ref);
END $ro$;

-- Normalização RO restrita de SQL35:228-247. Não chama multimodal_payload
-- (declarada VOLATILE), nem o clone60 com famílias adicionais46/48.
-- Admite apenas os requests COMPLETOS efetivamente produzidos por35 nativa.
CREATE FUNCTION comprovantes35_ro.payload35(uid integer,familia text,r jsonb) RETURNS jsonb
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE v jsonb; k text; n integer; d date;
BEGIN
 IF familia='multimodal_criar' THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY['clienteId','contaCaixaId','modalidade','tipoTaxa','valorPrincipal','taxaJuros','numeroParcelas','dataInicio','dataDesembolso','vencimentos','descricao','observacoes','multaAtraso','jurosMoraDiario']);
  PERFORM comprovantes35_ro.id(r->'clienteId'); PERFORM comprovantes35_ro.id(r->'contaCaixaId');
  n:=comprovantes35_ro.id(r->'numeroParcelas');
  IF n NOT BETWEEN 1 AND 60 OR jsonb_typeof(r->'modalidade') IS DISTINCT FROM 'string'
  OR r->>'modalidade' NOT IN('mensal','semanal','quinzenal','diario','tabela_price')
  OR r->'tipoTaxa' IS DISTINCT FROM to_jsonb(CASE r->>'modalidade' WHEN 'diario' THEN 'diaria' WHEN 'tabela_price' THEN 'mensal' ELSE r->>'modalidade' END) THEN
   RAISE EXCEPTION 'RO35 modalidade/taxa/agenda inválida' USING ERRCODE='23514';
  END IF;
  IF comprovantes35_ro.moeda(r->'valorPrincipal')<=0 OR comprovantes35_ro.moeda(r->'taxaJuros')>999.99 THEN
   RAISE EXCEPTION 'RO35 principal/taxa inválidos' USING ERRCODE='23514';
  END IF;
  FOREACH k IN ARRAY ARRAY['multaAtraso','jurosMoraDiario'] LOOP
   IF jsonb_typeof(r->k) IS DISTINCT FROM 'string' OR coalesce(r->>k,'') !~ '^(0|[1-9][0-9]{0,3})\.[0-9]{4}$' THEN
    RAISE EXCEPTION 'RO35 encargos textuais inválidos' USING ERRCODE='23514';
   END IF;
  END LOOP;
  d:=comprovantes35_ro.dia(r->'dataInicio');
  IF comprovantes35_ro.dia(r->'dataDesembolso') IS DISTINCT FROM d OR jsonb_typeof(r->'vencimentos') IS DISTINCT FROM 'array' THEN
   RAISE EXCEPTION 'RO35 agenda civil inválida' USING ERRCODE='23514';
  END IF;
  IF jsonb_array_length(r->'vencimentos')<>n THEN RAISE EXCEPTION 'RO35 agenda civil inválida' USING ERRCODE='23514'; END IF;
  FOR v IN SELECT value FROM jsonb_array_elements(r->'vencimentos') LOOP
   IF comprovantes35_ro.dia(v)<d THEN RAISE EXCEPTION 'RO35 agenda civil inválida' USING ERRCODE='23514'; END IF;
  END LOOP;
  FOREACH k IN ARRAY ARRAY['descricao','observacoes'] LOOP
   IF r->k IS DISTINCT FROM 'null'::jsonb AND jsonb_typeof(r->k) IS DISTINCT FROM 'string' THEN
    RAISE EXCEPTION 'RO35 texto histórico inválido' USING ERRCODE='23514';
   END IF;
  END LOOP;
  IF length(r->>'descricao')>2000 OR length(r->>'observacoes')>4000 THEN RAISE EXCEPTION 'RO35 texto histórico excede perfil' USING ERRCODE='23514'; END IF;
  RETURN jsonb_build_object('regra','multimodal_v1','userId',uid,'clienteId',(r->>'clienteId')::integer,'contaCaixaId',(r->>'contaCaixaId')::integer,
   'modalidade',r->>'modalidade','tipoTaxa',r->>'tipoTaxa','valorPrincipal',(r->>'valorPrincipal')::numeric(15,2)::text,'taxaJuros',(r->>'taxaJuros')::numeric(5,2)::text,
   'numeroParcelas',n,'dataInicio',d,'dataDesembolso',d,'vencimentos',r->'vencimentos','descricao',nullif(btrim(r->>'descricao'),''),'observacoes',nullif(btrim(r->>'observacoes'),''),
   'multaAtraso',(r->>'multaAtraso')::numeric(8,4)::text,'jurosMoraDiario',(r->>'jurosMoraDiario')::numeric(8,4)::text);
 ELSIF familia='multimodal_receber' THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY['contratoId','parcelaId','valorRecebido','totalExigido','dataPagamento','estadoHash','observacoes','modo']);
  PERFORM comprovantes35_ro.id(r->'contratoId'); PERFORM comprovantes35_ro.id(r->'parcelaId');
  IF comprovantes35_ro.moeda(r->'valorRecebido')<=0 OR comprovantes35_ro.moeda(r->'totalExigido')<=0
  OR jsonb_typeof(r->'estadoHash') IS DISTINCT FROM 'string' OR coalesce(r->>'estadoHash','') !~ '^[a-f0-9]{64}$'
  OR jsonb_typeof(r->'modo') IS DISTINCT FROM 'string' OR r->>'modo' NOT IN('integral','parcial')
  OR (r->'observacoes' IS DISTINCT FROM 'null'::jsonb AND jsonb_typeof(r->'observacoes') IS DISTINCT FROM 'string')
  OR length(r->>'observacoes')>1000 THEN RAISE EXCEPTION 'RO35 intenção histórica inválida' USING ERRCODE='23514'; END IF;
  d:=comprovantes35_ro.dia(r->'dataPagamento');
  RETURN jsonb_build_object('regra','recebimento_multimodal_brt_v1','userId',uid,'contratoId',(r->>'contratoId')::integer,'parcelaId',(r->>'parcelaId')::integer,
   'valorRecebido',(r->>'valorRecebido')::numeric(15,2)::text,'totalExigido',(r->>'totalExigido')::numeric(15,2)::text,
   'dataPagamento',d,'estadoHash',r->>'estadoHash','observacoes',nullif(btrim(r->>'observacoes'),''),'modo',r->>'modo');
 ELSE RAISE EXCEPTION 'RO35 família fora recorte' USING ERRCODE='55000';
 END IF;
END $ro$;

-- Valida forma e identidade de snapshots HISTORICOS. Nao compara estado financeiro atual.
CREATE FUNCTION comprovantes35_ro.snapshot35(uid integer,cid integer,cli integer,aid integer,origem jsonb,s jsonb) RETURNS void
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE j jsonb; k text; campo text; last_id bigint; row_id bigint; created timestamptz; updated timestamptz;
BEGIN
 PERFORM comprovantes35_ro.chaves(s,ARRAY['contrato','parcelas','ledger','historico','origem','renovacoes']);
 PERFORM comprovantes35_ro.linha(s->'contrato','public.contratos'::regclass);
 IF s->'origem' IS DISTINCT FROM origem OR s->'contrato'->'id' IS DISTINCT FROM to_jsonb(cid)
 OR s->'contrato'->'user_id' IS DISTINCT FROM to_jsonb(uid)
 OR s->'contrato'->'cliente_id' IS DISTINCT FROM to_jsonb(cli)
 OR s->'contrato'->'conta_caixa_id' IS DISTINCT FROM to_jsonb(aid)
 OR s->'contrato'->'koletor_id' IS DISTINCT FROM origem->'koletor_id'
 OR s->'renovacoes' IS DISTINCT FROM '[]'::jsonb THEN
  RAISE EXCEPTION 'RO35 snapshot fora origem nativa sem renovação' USING ERRCODE='23514';
 END IF;
 created:=comprovantes35_ro.instante(s->'contrato'->'createdAt');
 updated:=comprovantes35_ro.instante(s->'contrato'->'updatedAt');
 IF updated<created THEN RAISE EXCEPTION 'RO35 header temporal inválido' USING ERRCODE='23514'; END IF;
 FOREACH k IN ARRAY ARRAY['parcelas','ledger','historico'] LOOP
  IF jsonb_typeof(s->k) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'RO35 array histórico inválido' USING ERRCODE='23514'; END IF;
  last_id:=0;
  FOR j IN SELECT value FROM jsonb_array_elements(s->k) LOOP
   PERFORM comprovantes35_ro.linha(j,CASE k WHEN 'parcelas' THEN 'public.parcelas'::regclass WHEN 'ledger' THEN 'public.transacoes_caixa'::regclass ELSE 'public.contrato_historico'::regclass END);
   IF k='historico' THEN
    IF jsonb_typeof(j->'id') IS DISTINCT FROM 'number' OR coalesce(j->>'id','') !~ '^[1-9][0-9]{0,18}$' THEN RAISE EXCEPTION 'RO35 ID histórico inválido' USING ERRCODE='23514'; END IF;
    row_id:=(j->>'id')::bigint;
    IF j->'user_id' IS DISTINCT FROM to_jsonb(uid::text) OR j->'contrato_id' IS DISTINCT FROM to_jsonb(cid) THEN RAISE EXCEPTION 'RO35 histórico cruzado' USING ERRCODE='23514'; END IF;
   ELSE
    row_id:=comprovantes35_ro.id(j->'id');
    IF j->'user_id' IS DISTINCT FROM to_jsonb(uid) OR j->'contrato_id' IS DISTINCT FROM to_jsonb(cid)
    OR j->'conta_caixa_id' IS DISTINCT FROM to_jsonb(aid) THEN RAISE EXCEPTION 'RO35 snapshot cruzado' USING ERRCODE='23514'; END IF;
   END IF;
   IF row_id<=last_id THEN RAISE EXCEPTION 'RO35 IDs repetidos/ordem histórica inválida' USING ERRCODE='23514'; END IF;
   last_id:=row_id;
   IF k='historico' THEN
    PERFORM comprovantes35_ro.instante(j->'created_at');
   ELSE
    created:=comprovantes35_ro.instante(j->'createdAt');
    IF k='parcelas' THEN
     updated:=comprovantes35_ro.instante(j->'updatedAt');
     IF updated<created THEN RAISE EXCEPTION 'RO35 parcela temporal inválida' USING ERRCODE='23514'; END IF;
    END IF;
   END IF;
   IF k='parcelas' THEN
    IF j->'cliente_id' IS DISTINCT FROM to_jsonb(cli) OR j->'koletor_id' IS DISTINCT FROM origem->'koletor_id' THEN RAISE EXCEPTION 'RO35 parcela histórica cruzada' USING ERRCODE='23514'; END IF;
    PERFORM comprovantes35_ro.id(j->'numero'); PERFORM comprovantes35_ro.id(j->'numero_parcela');
    PERFORM comprovantes35_ro.dia(j->'data_vencimento');
    FOREACH campo IN ARRAY ARRAY['valor','valor_original','valor_juros','valor_pago','valor_multa','valor_desconto','saldo_residual','multa_manual','multa_diaria_usada'] LOOP
     PERFORM comprovantes35_ro.numero(j->campo);
    END LOOP;
   END IF;
  END LOOP;
 END LOOP;
END $ro$;

CREATE FUNCTION comprovantes35_ro.journal35(uid integer,o public.multimodal_operacoes,familia text) RETURNS void
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF o.id IS NULL OR o.user_id IS DISTINCT FROM uid OR o.family IS DISTINCT FROM familia
 OR o.request IS NULL OR o.payload IS NULL OR o.hash_payload IS NULL
 OR o.created_at IS NULL OR o.resultado IS NULL OR o.auditoria IS NULL OR o.concluida_em IS NULL
 OR NOT isfinite(o.created_at) OR NOT isfinite(o.concluida_em) OR o.concluida_em<o.created_at THEN
  RAISE EXCEPTION 'RO35 journal presente não concluído/coerente' USING ERRCODE='23514';
 END IF;
 PERFORM comprovantes35_ro.chaves(o.auditoria,ARRAY['payload','hashPayload','resultado','antes','depois','extra']);
 IF o.payload IS DISTINCT FROM comprovantes35_ro.payload35(uid,familia,o.request)
 OR o.hash_payload IS DISTINCT FROM encode(extensions.digest(o.payload::text,'sha256'),'hex')
 OR o.auditoria->'payload' IS DISTINCT FROM o.payload
 OR o.auditoria->'hashPayload' IS DISTINCT FROM to_jsonb(o.hash_payload)
 OR o.auditoria->'resultado' IS DISTINCT FROM o.resultado
 OR o.resultado->'success' IS DISTINCT FROM 'true'::jsonb
 OR o.resultado->'repetida' IS DISTINCT FROM 'false'::jsonb
 OR o.resultado->'operationId' IS DISTINCT FROM to_jsonb(o.id::text) THEN
  RAISE EXCEPTION 'RO35 journal/hash/auditoria inválidos' USING ERRCODE='23514';
 END IF;
END $ro$;

CREATE FUNCTION comprovantes35_ro.origem35(uid integer,cid integer,pid integer,cli integer) RETURNS jsonb
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE o public.multimodal_origens%ROWTYPE; op public.multimodal_operacoes%ROWTYPE;
 c public.contratos%ROWTYPE; leg public.multimodal_pernas%ROWTYPE; t jsonb;
 s jsonb; hc jsonb; p jsonb; h jsonb; calc jsonb; expected jsonb; psids jsonb:='[]';
 collector integer; n bigint; i integer:=0; stamp timestamptz; today date; firstd date; currentp public.parcelas%ROWTYPE;
BEGIN
 IF uid IS NULL OR uid<=0 OR cid IS NULL OR cid<=0 OR cli IS NULL OR cli<=0
 OR (pid IS NOT NULL AND pid<=0) OR NOT EXISTS(SELECT 1 FROM public.users WHERE id=uid) THEN
  RAISE EXCEPTION 'RO35 ficha indisponível' USING ERRCODE='42501';
 END IF;
 SELECT * INTO c FROM public.contratos WHERE id=cid AND user_id=uid;
 IF NOT FOUND OR c.cliente_id IS DISTINCT FROM cli
 OR NOT EXISTS(SELECT 1 FROM public.clientes WHERE id=cli AND user_id=uid) THEN
  RAISE EXCEPTION 'RO35 ficha indisponível' USING ERRCODE='42501';
 END IF;
 -- Perfil nominal observado em SQL60:1393-1395 + ambiguidade/inatividade35:489-491.
 SELECT count(*) INTO n FROM public.koletores WHERE user_id=uid;
 IF n>1 OR EXISTS(SELECT 1 FROM public.koletores WHERE user_id=uid AND
 (ativo IS DISTINCT FROM true OR perfil IS NULL OR perfil NOT IN('koletor','admin','gerente'))) THEN
  RAISE EXCEPTION 'RO35 escopo de cobrador inválido/ambíguo' USING ERRCODE='55000';
 END IF;
 SELECT CASE WHEN perfil='koletor' THEN id ELSE NULL END INTO collector FROM public.koletores WHERE user_id=uid;
 IF collector IS NOT NULL AND c.koletor_id IS DISTINCT FROM collector THEN RAISE EXCEPTION 'RO35 ficha indisponível' USING ERRCODE='42501'; END IF;
 SELECT * INTO o FROM public.multimodal_origens WHERE contrato_id=cid AND user_id=uid;
 IF NOT FOUND THEN RAISE EXCEPTION 'RO35 origem fora_do_recorte' USING ERRCODE='55000'; END IF;
 IF o.cliente_id IS DISTINCT FROM cli OR c.conta_caixa_id IS DISTINCT FROM o.conta_id
 OR c.koletor_id IS DISTINCT FROM o.koletor_id
 OR NOT EXISTS(SELECT 1 FROM public.contas_caixa WHERE id=o.conta_id AND user_id=uid AND ativo)
 OR (o.koletor_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.koletores WHERE id=o.koletor_id AND user_id=uid AND ativo))
 OR EXISTS(SELECT 1 FROM public.parcelas WHERE contrato_id=cid AND
 (user_id IS DISTINCT FROM uid OR cliente_id IS DISTINCT FROM cli OR conta_caixa_id IS DISTINCT FROM o.conta_id OR koletor_id IS DISTINCT FROM o.koletor_id))
 -- Inversa dos vínculos35:345-346 e60:639, sem cotação/saldo atuais.
 OR EXISTS(SELECT 1 FROM public.contrato_historico WHERE contrato_id=cid AND user_id IS DISTINCT FROM uid::text)
 OR EXISTS(SELECT 1 FROM public.transacoes_caixa t
  WHERE (t.conta_caixa_id=o.conta_id OR t.contrato_id=cid OR t.parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid))
  AND (t.user_id IS DISTINCT FROM uid
   OR NOT EXISTS(SELECT 1 FROM public.contas_caixa ac WHERE ac.id=t.conta_caixa_id AND ac.user_id=uid)
   OR (t.contrato_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.contratos co WHERE co.id=t.contrato_id AND co.user_id=uid))
   OR (t.parcela_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.parcelas p JOIN public.contratos co ON co.id=p.contrato_id
    WHERE p.id=t.parcela_id AND p.user_id=uid AND co.user_id=uid AND t.contrato_id=co.id))
   OR ((t.contrato_id=cid OR t.parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid)) AND t.conta_caixa_id IS DISTINCT FROM o.conta_id))) THEN
  RAISE EXCEPTION 'RO35 vínculo próprio incompleto' USING ERRCODE='42501';
 END IF;
 IF pid IS NOT NULL THEN
  SELECT * INTO currentp FROM public.parcelas WHERE id=pid AND contrato_id=cid AND user_id=uid;
  IF NOT FOUND OR currentp.cliente_id IS DISTINCT FROM cli OR currentp.conta_caixa_id IS DISTINCT FROM o.conta_id
  OR currentp.koletor_id IS DISTINCT FROM o.koletor_id THEN RAISE EXCEPTION 'RO35 parcela indisponível' USING ERRCODE='42501'; END IF;
 END IF;
 -- Exclusões por proveniência explícita, NUNCA por nome/modalidade/status ou prefixo.
 -- Estas relações só são lidas para RECUSAR. Não prova famílias43/47/51/36/renovar.
 IF c.contrato_origem_id IS NOT NULL
 OR EXISTS(SELECT 1 FROM public.emprestimos_rpc_origens WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.legados_estados WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.multa36_origens WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.multimodal_renovacoes WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.reparcelamento43_cadeia WHERE cid IN(origem_id,sucessor_id))
 OR EXISTS(SELECT 1 FROM private47.cadeia WHERE cid IN(origem_id,sucessor_id))
 OR EXISTS(SELECT 1 FROM obrigacoes51.encerramentos WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM obrigacoes51.cancelamentos WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM obrigacoes51.adicionais WHERE parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid))
 OR EXISTS(SELECT 1 FROM inclusao52.adicionais WHERE parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid)) THEN
  RAISE EXCEPTION 'RO35 origem fora_do_recorte/ambígua' USING ERRCODE='55000';
 END IF;
 SELECT * INTO op FROM public.multimodal_operacoes WHERE id=o.operacao_id AND user_id=uid;
 IF NOT FOUND THEN RAISE EXCEPTION 'RO35 origem sem journal próprio' USING ERRCODE='23514'; END IF;
 PERFORM comprovantes35_ro.journal35(uid,op,'multimodal_criar');
 s:=op.auditoria->'depois';
 PERFORM comprovantes35_ro.snapshot35(uid,cid,cli,o.conta_id,to_jsonb(o),s);
 IF op.auditoria->'antes' IS DISTINCT FROM 'null'::jsonb
 OR o.regra IS DISTINCT FROM 'multimodal_v1' OR o.numero_inicial NOT BETWEEN 1 AND 60
 OR op.payload->'clienteId' IS DISTINCT FROM to_jsonb(cli) OR op.payload->'contaCaixaId' IS DISTINCT FROM to_jsonb(o.conta_id)
 OR op.payload->'numeroParcelas' IS DISTINCT FROM to_jsonb(o.numero_inicial)
 OR op.payload->'modalidade' IS DISTINCT FROM to_jsonb(o.modalidade)
 OR op.payload->'tipoTaxa' IS DISTINCT FROM to_jsonb(o.tipo_taxa)
 OR jsonb_array_length(s->'parcelas')<>o.numero_inicial OR jsonb_array_length(s->'ledger')<>1
 OR jsonb_array_length(s->'historico')<>1 THEN RAISE EXCEPTION 'RO35 origem inicial incompleta' USING ERRCODE='23514'; END IF;
 -- Nenhuma parcela física própria adicional pode desaparecer do snapshot inicial.
 IF EXISTS(SELECT 1 FROM public.parcelas actual WHERE actual.contrato_id=cid
  AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->'parcelas') initial WHERE initial->'id'=to_jsonb(actual.id))) THEN
  RAISE EXCEPTION 'RO35 parcela física fora origem inicial' USING ERRCODE='23514';
 END IF;
 calc:=comprovantes35_ro.calcular35(o.modalidade,comprovantes35_ro.moeda(op.payload->'valorPrincipal'),comprovantes35_ro.moeda(op.payload->'taxaJuros'),o.numero_inicial);
 IF op.auditoria->'extra' IS DISTINCT FROM calc THEN RAISE EXCEPTION 'RO35 cálculo inicial divergente' USING ERRCODE='23514'; END IF;
 hc:=s->'contrato'; stamp:=comprovantes35_ro.instante(hc->'createdAt'); today:=(stamp AT TIME ZONE 'America/Sao_Paulo')::date;
 firstd:=comprovantes35_ro.dia(op.payload->'vencimentos'->0);
 -- Inversa integral dos defaults da rowshape35:129 e atribuições35:493-498.
 -- Campo físico novo/desconhecido não é aceito como default por catálogo runtime.
 expected:=jsonb_build_object('id',cid,'user_id',uid,'cliente_id',cli,'koletor_id',o.koletor_id,
 'modalidade',o.modalidade,'tipo_taxa',o.tipo_taxa,'valor_principal',comprovantes35_ro.moeda(op.payload->'valorPrincipal'),
 'taxa_juros',comprovantes35_ro.moeda(op.payload->'taxaJuros'),'num_parcelas',o.numero_inicial,'numero_parcelas',o.numero_inicial,
 'valor_parcela',(calc->>'referencia')::numeric,'total_contrato',(calc->>'total')::numeric,
 'data_inicio',comprovantes35_ro.dia(op.payload->'dataInicio'),'data_vencimento_primeira',firstd,
 'data_vencimento',comprovantes35_ro.dia(op.payload->'vencimentos'->(o.numero_inicial-1)),
 'dia_vencimento',extract(day FROM firstd)::integer,'conta_caixa_id',o.conta_id,
 'descricao',op.payload->'descricao','observacoes',op.payload->'observacoes',
 'multa_atraso',(op.payload->>'multaAtraso')::numeric,'juros_mora_diario',(op.payload->>'jurosMoraDiario')::numeric,
 'status','ativo','createdAt',stamp,'updatedAt',stamp,'contrato_origem_id',NULL,
 'contrato_assinado',false,'contrato_url',NULL,'etiquetas',NULL);
 IF expected IS DISTINCT FROM hc OR op.concluida_em<stamp OR stamp<op.created_at
 OR hc->'contrato_origem_id' IS DISTINCT FROM 'null'::jsonb
 OR (to_jsonb(c)-ARRAY['status','updatedAt']) IS DISTINCT FROM (hc-ARRAY['status','updatedAt']) THEN
  RAISE EXCEPTION 'RO35 origem/header inicial incoerente' USING ERRCODE='23514';
 END IF;
 FOR p IN SELECT value FROM jsonb_array_elements(s->'parcelas') LOOP
  i:=i+1;
  IF comprovantes35_ro.dia(op.payload->'vencimentos'->(i-1)) IS DISTINCT FROM comprovantes35_ro.data35(firstd,o.modalidade,i-1)
  OR (i>1 AND comprovantes35_ro.dia(op.payload->'vencimentos'->(i-1))<=comprovantes35_ro.dia(op.payload->'vencimentos'->(i-2))) THEN RAISE EXCEPTION 'RO35 agenda inicial divergente' USING ERRCODE='23514'; END IF;
  expected:=jsonb_build_object('id',comprovantes35_ro.id(p->'id'),'user_id',uid,'contrato_id',cid,'cliente_id',cli,'koletor_id',o.koletor_id,'conta_caixa_id',o.conta_id,
  'numero',i,'numero_parcela',i,'valor',(calc->'linhas'->(i-1)->>'valor')::numeric,'valor_original',(calc->'linhas'->(i-1)->>'valor')::numeric,
  'valor_juros',(calc->'linhas'->(i-1)->>'juros')::numeric,'valor_pago',0,'valor_multa',0,'valor_desconto',0,'saldo_residual',0,
  'data_vencimento',op.payload->'vencimentos'->(i-1),'data_pagamento',NULL,
  'status',CASE WHEN comprovantes35_ro.dia(op.payload->'vencimentos'->(i-1))<today THEN 'atrasada' WHEN comprovantes35_ro.dia(op.payload->'vencimentos'->(i-1))=today THEN 'vencendo_hoje' ELSE 'pendente' END,
  'createdAt',stamp,'updatedAt',stamp,'observacoes',NULL,'multa_manual',0,'multa_diaria_usada',0);
  IF expected IS DISTINCT FROM p OR p->'multa_manual' IS DISTINCT FROM '0'::jsonb OR p->'multa_diaria_usada' IS DISTINCT FROM '0'::jsonb THEN RAISE EXCEPTION 'RO35 parcela inicial divergente' USING ERRCODE='23514'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.parcelas actual WHERE actual.id=comprovantes35_ro.id(p->'id') AND actual.contrato_id=cid AND actual.user_id=uid
  AND (to_jsonb(actual)-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','updatedAt','observacoes'])=
  (p-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','updatedAt','observacoes'])) THEN
   RAISE EXCEPTION 'RO35 identidade de parcela inicial alterada' USING ERRCODE='23514';
  END IF;
  psids:=psids||jsonb_build_array(p->'id');
 END LOOP;
 -- LEFT/seleção separada: perna faltante não desaparece por join interno.
 SELECT * INTO leg FROM public.multimodal_pernas WHERE operacao_id=op.id;
 IF NOT FOUND THEN RAISE EXCEPTION 'RO35 origem sem perna' USING ERRCODE='23514'; END IF;
 SELECT to_jsonb(tx) INTO t FROM public.transacoes_caixa tx WHERE id=leg.transacao_id;
 IF t IS NULL OR leg.snapshot IS DISTINCT FROM t OR leg.transacao_id IS DISTINCT FROM o.transacao_id
 OR s->'ledger' IS DISTINCT FROM jsonb_build_array(t) THEN RAISE EXCEPTION 'RO35 perna inicial não exata' USING ERRCODE='23514'; END IF;
 expected:=jsonb_build_object('id',o.transacao_id,'user_id',uid,'conta_caixa_id',o.conta_id,'contrato_id',cid,'parcela_id',NULL,
 'tipo','saida','categoria','emprestimo_liberado','valor',comprovantes35_ro.moeda(op.payload->'valorPrincipal'),
 'descricao','Criação multimodal '||op.id::text,'data_transacao',op.payload->'dataDesembolso','createdAt',stamp);
 IF expected IS DISTINCT FROM t THEN RAISE EXCEPTION 'RO35 desembolso inicial divergente' USING ERRCODE='23514'; END IF;
 h:=s->'historico'->0;
 expected:=jsonb_build_object('id',(h->>'id')::bigint,'user_id',uid::text,'contrato_id',cid,'tipo','criacao','descricao','Criação multimodal '||op.id::text,
 'valor_anterior',NULL,'valor_novo',(calc->>'total')::numeric,'created_at',stamp);
 IF expected IS DISTINCT FROM h OR h->'valor_anterior' IS DISTINCT FROM 'null'::jsonb
 OR NOT EXISTS(SELECT 1 FROM public.contrato_historico actual WHERE actual.id=(h->>'id')::bigint AND to_jsonb(actual)=h) THEN
  RAISE EXCEPTION 'RO35 histórico inicial divergente' USING ERRCODE='23514';
 END IF;
 expected:=jsonb_build_object('success',true,'repetida',false,'id',cid,'operationId',op.id,'parcelasIds',psids,'transacaoCaixaId',t->>'id',
 'valorParcela',(calc->>'referencia')::numeric(15,2)::text,'totalContrato',(calc->>'total')::numeric(15,2)::text,
 'jurosTotal',(calc->>'juros')::numeric(15,2)::text,'numeroParcelas',o.numero_inicial,'dataDesembolso',op.payload->'dataDesembolso','vencimentos',op.payload->'vencimentos',
 'status','ativo','regra','multimodal_v1','modalidade',o.modalidade,'tipoTaxa',o.tipo_taxa,'multaAtraso',op.payload->'multaAtraso','jurosMoraDiario',op.payload->'jurosMoraDiario');
 IF op.resultado IS DISTINCT FROM expected THEN RAISE EXCEPTION 'RO35 resultado inicial não estrito' USING ERRCODE='23514'; END IF;
 IF pid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->'parcelas') j WHERE j->'id'=to_jsonb(pid)) THEN RAISE EXCEPTION 'RO35 parcela fora origem inicial' USING ERRCODE='55000'; END IF;
 RETURN to_jsonb(o);
EXCEPTION WHEN SQLSTATE '22023' OR invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format OR datetime_field_overflow THEN
 RAISE EXCEPTION 'RO35 origem malformada' USING ERRCODE='23514';
END $ro$;

CREATE FUNCTION comprovantes35_ro.provar(uid integer,journal_id uuid,cid integer,pid integer,cli integer) RETURNS jsonb
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE origem jsonb; op public.multimodal_operacoes%ROWTYPE; leg public.multimodal_pernas%ROWTYPE;
 b jsonb; a jsonb; p jsonb; np jsonb; c jsonb; q jsonb; t jsonb; h jsonb; expected jsonb; ps jsonb;
 original jsonb; origin_op public.multimodal_operacoes%ROWTYPE; x jsonb; aid integer; txid integer; stamp timestamptz;
 val numeric; total numeric; fine numeric; mora numeric; paid numeric; residual numeric; st text; mode text; d date;
BEGIN
 -- Helper owner-only: exclusivamente chamado por executar, que verifica o selo
 -- completo uma vez ANTES de ler/provar/descobrir nesta RPC STABLE.
 -- Nenhuma role APP tem USAGE/EXECUTE deste helper; checks de cada prova intactos.
 IF journal_id IS NULL OR pid IS NULL OR pid<=0 THEN RAISE EXCEPTION 'RO35 referência inválida' USING ERRCODE='22023'; END IF;
 origem:=comprovantes35_ro.origem35(uid,cid,pid,cli); aid:=(origem->>'conta_id')::integer;
 -- SOMENTE identidade do journal. chave NAO e consultada, projetada ou selecionada.
 SELECT * INTO op FROM public.multimodal_operacoes WHERE id=journal_id AND user_id=uid;
 IF NOT FOUND THEN
  RETURN jsonb_build_object('version','comprovante_recebimento35_v1','status','sem_prova','familia','multimodal_receber',
   'journalOperationId',journal_id,'contratoId',cid,'parcelaId',pid,'clienteId',cli,'reason','operacao_nao_localizada_no_escopo');
 END IF;
 PERFORM comprovantes35_ro.journal35(uid,op,'multimodal_receber');
 IF op.payload->'contratoId' IS DISTINCT FROM to_jsonb(cid) OR op.payload->'parcelaId' IS DISTINCT FROM to_jsonb(pid) THEN
  RAISE EXCEPTION 'RO35 referência/journal divergente' USING ERRCODE='23514';
 END IF;
 b:=op.auditoria->'antes'; a:=op.auditoria->'depois'; q:=op.auditoria->'extra';
 PERFORM comprovantes35_ro.snapshot35(uid,cid,cli,aid,origem,b);
 PERFORM comprovantes35_ro.snapshot35(uid,cid,cli,aid,origem,a);
 SELECT value INTO STRICT p FROM jsonb_array_elements(b->'parcelas') WHERE value->'id'=to_jsonb(pid);
 SELECT value INTO STRICT np FROM jsonb_array_elements(a->'parcelas') WHERE value->'id'=to_jsonb(pid);
 c:=b->'contrato';
 IF c->>'status' IS NULL OR c->>'status' NOT IN('ativo','quitado')
 OR p->>'status' IS NULL OR p->>'status' NOT IN('pendente','atrasada','vencendo_hoje','parcial') THEN
  RAISE EXCEPTION 'RO35 transição histórica fora recebimento35' USING ERRCODE='23514';
 END IF;
 -- Identidade da parcela inicial em ambos snapshots; nao usa valor_pago/status atuais.
 SELECT * INTO STRICT origin_op FROM public.multimodal_operacoes WHERE id=(origem->>'operacao_id')::uuid AND user_id=uid;
 SELECT value INTO STRICT original FROM jsonb_array_elements(origin_op.auditoria->'depois'->'parcelas') WHERE value->'id'=to_jsonb(pid);
 IF (p-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','observacoes','updatedAt']) IS DISTINCT FROM
 (original-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','observacoes','updatedAt'])
 OR (c-ARRAY['status','updatedAt']) IS DISTINCT FROM ((origin_op.auditoria->'depois'->'contrato')-ARRAY['status','updatedAt']) THEN
  RAISE EXCEPTION 'RO35 snapshots históricos não correspondem à origem' USING ERRCODE='23514';
 END IF;
 IF jsonb_array_length(b->'parcelas')<>jsonb_array_length(origin_op.auditoria->'depois'->'parcelas') THEN
  RAISE EXCEPTION 'RO35 quantidade histórica de parcelas fora origem' USING ERRCODE='23514';
 END IF;
 FOR x IN SELECT value FROM jsonb_array_elements(b->'parcelas') LOOP
  IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(origin_op.auditoria->'depois'->'parcelas') initial
   WHERE initial->'id'=x->'id' AND
   (initial-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','observacoes','updatedAt'])=
   (x-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','observacoes','updatedAt'])) THEN
   RAISE EXCEPTION 'RO35 identidade de parcela histórica fora origem' USING ERRCODE='23514';
  END IF;
 END LOOP;
 val:=comprovantes35_ro.moeda(op.payload->'valorRecebido'); total:=comprovantes35_ro.moeda(op.payload->'totalExigido');
 d:=comprovantes35_ro.dia(op.payload->'dataPagamento'); mode:=op.payload->>'modo';
 PERFORM comprovantes35_ro.chaves(q,ARRAY['elegivel','contratoId','parcelaId','contaCaixaId','totalExigido','multa','mora','jurosEmbutidos','valorPagoAcumulado','dataPagamento','vencimento','status','estadoHash','regra']);
 fine:=comprovantes35_ro.moeda(q->'multa'); mora:=comprovantes35_ro.moeda(q->'mora');
 -- Cotacao SELADA, nao chamada nem recalculada com a parcela atual/hoje.
 expected:=jsonb_build_object('elegivel',true,'contratoId',cid,'parcelaId',pid,'contaCaixaId',aid,
 'totalExigido',op.payload->'totalExigido','multa',q->'multa','mora',q->'mora',
 'jurosEmbutidos',comprovantes35_ro.numero(p->'valor_juros')::numeric(15,2)::text,
 'valorPagoAcumulado',comprovantes35_ro.numero(p->'valor_pago')::numeric(15,2)::text,
 'dataPagamento',d,'vencimento',comprovantes35_ro.dia(p->'data_vencimento'),'status',p->>'status',
 'estadoHash',encode(extensions.digest(b::text,'sha256'),'hex'),'regra','recebimento_multimodal_brt_v1');
 IF q IS DISTINCT FROM expected OR q->'estadoHash' IS DISTINCT FROM op.payload->'estadoHash'
 OR val<=0 OR total<=0 OR (mode='integral' AND val<>total) OR (mode='parcial' AND val>=total)
 OR comprovantes35_ro.numero(p->'valor_desconto')<>0 THEN RAISE EXCEPTION 'RO35 cotação histórica/valor/modo divergentes' USING ERRCODE='23514'; END IF;
 IF p->>'status'='parcial' THEN
  IF comprovantes35_ro.numero(p->'valor_pago')<=0 OR total IS DISTINCT FROM comprovantes35_ro.numero(p->'saldo_residual')
  OR fine IS DISTINCT FROM comprovantes35_ro.numero(p->'valor_multa') OR mora IS DISTINCT FROM comprovantes35_ro.numero(p->'multa_diaria_usada')
  OR total IS DISTINCT FROM comprovantes35_ro.numero(p->'valor_original')+fine+mora-comprovantes35_ro.numero(p->'valor_pago') THEN
   RAISE EXCEPTION 'RO35 residual histórico inconsistente' USING ERRCODE='23514';
  END IF;
 ELSE
  IF comprovantes35_ro.numero(p->'valor_pago')<>0 OR total IS DISTINCT FROM comprovantes35_ro.numero(p->'valor_original')+fine+mora THEN
   RAISE EXCEPTION 'RO35 total histórico inconsistente' USING ERRCODE='23514';
  END IF;
  -- Inversa pura dos encargos60:703-705 / cotacao35:535-542.
  -- Usa a DATE de extra/payload já igual, nunca cotacao atual, timestamp ou hoje.
  IF fine IS DISTINCT FROM (CASE WHEN d>comprovantes35_ro.dia(p->'data_vencimento')
   THEN round(comprovantes35_ro.numero(p->'valor_original')*(c->>'multa_atraso')::numeric/100,2) ELSE 0 END)
  OR mora IS DISTINCT FROM round(comprovantes35_ro.numero(p->'valor_original')*
   (c->>'juros_mora_diario')::numeric/100*greatest(0,d-comprovantes35_ro.dia(p->'data_vencimento')),2) THEN
   RAISE EXCEPTION 'RO35 equação histórica de encargos divergente' USING ERRCODE='23514';
  END IF;
 END IF;
 residual:=total-val; paid:=comprovantes35_ro.numero(p->'valor_pago')+val;
 IF NOT comprovantes35_ro.moeda35(paid) OR NOT comprovantes35_ro.moeda35(residual) THEN RAISE EXCEPTION 'RO35 soma/residual fora faixa35' USING ERRCODE='23514'; END IF;
 stamp:=comprovantes35_ro.instante(a->'contrato'->'updatedAt');
 -- SQL35:596,600,643 e SQL60:711-714 vinculam DATE histórica ao instante histórico BRT.
 -- NÃO usa hoje nem substitui a DATE do DTO por timestamp.
 IF op.concluida_em<stamp OR stamp<op.created_at
 OR stamp<comprovantes35_ro.instante(b->'contrato'->'updatedAt')
 OR stamp<comprovantes35_ro.instante(p->'updatedAt')
 OR (stamp AT TIME ZONE 'America/Sao_Paulo')::date IS DISTINCT FROM d THEN
  RAISE EXCEPTION 'RO35 selagem temporal/civil inválida' USING ERRCODE='23514';
 END IF;
 -- DATE do recibo permanece d do payload/resultado/perna. stamp nao a substitui.
 expected:=p||jsonb_build_object('valor_pago',paid,'valor_multa',fine,'multa_diaria_usada',mora,'saldo_residual',residual,
 'valor_desconto',0,'data_pagamento',d,'status',CASE WHEN residual=0 THEN 'paga' ELSE 'parcial' END,'updatedAt',stamp,
 'observacoes',op.payload->'observacoes');
 IF np IS DISTINCT FROM expected OR comprovantes35_ro.numero(np->'valor_pago')-comprovantes35_ro.numero(p->'valor_pago')<>val THEN
  RAISE EXCEPTION 'RO35 delta de parcela histórico não exato' USING ERRCODE='23514';
 END IF;
 SELECT jsonb_agg(CASE WHEN j->'id'=to_jsonb(pid) THEN np ELSE j END ORDER BY (j->>'id')::integer) INTO ps FROM jsonb_array_elements(b->'parcelas') j;
 st:=CASE WHEN NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ps) j WHERE j->>'status'<>'paga') THEN 'quitado' ELSE 'ativo' END;
 IF a->'contrato' IS DISTINCT FROM c||jsonb_build_object('status',st,'updatedAt',stamp) THEN RAISE EXCEPTION 'RO35 delta de contrato histórico não exato' USING ERRCODE='23514'; END IF;
 SELECT * INTO leg FROM public.multimodal_pernas WHERE operacao_id=journal_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'RO35 journal sem perna' USING ERRCODE='23514'; END IF;
 SELECT to_jsonb(tx) INTO t FROM public.transacoes_caixa tx WHERE id=leg.transacao_id;
 IF t IS NULL OR leg.snapshot IS DISTINCT FROM t THEN RAISE EXCEPTION 'RO35 perna física inteira divergente' USING ERRCODE='23514'; END IF;
 txid:=comprovantes35_ro.id(t->'id');
 IF txid IS DISTINCT FROM leg.transacao_id THEN RAISE EXCEPTION 'RO35 ID físico divergente' USING ERRCODE='23514'; END IF;
 expected:=jsonb_build_object('id',txid,'conta_caixa_id',aid,'tipo','entrada','categoria','pagamento_parcela',
 'descricao','Recebimento multimodal '||journal_id::text,'valor',val,'data_transacao',d,'contrato_id',cid,'parcela_id',pid,'createdAt',stamp,'user_id',uid);
 -- Igualdade inteira, inclusive timestamps e campos extras, nunca jsonb subset.
 IF t IS DISTINCT FROM expected
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(b->'ledger') j WHERE j->'id'=to_jsonb(txid))
 OR (SELECT count(*) FROM jsonb_array_elements(a->'ledger') j WHERE j->'id'=to_jsonb(txid))<>1
 OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(a->'ledger') j WHERE j=t) THEN
  RAISE EXCEPTION 'RO35 perna histórica não única/exata' USING ERRCODE='23514';
 END IF;
 -- Prefixo físico existente permanece exato; append posterior é permitido.
 FOR x IN SELECT value FROM jsonb_array_elements(b->'ledger') LOOP
  IF NOT EXISTS(SELECT 1 FROM public.transacoes_caixa actual WHERE actual.id=comprovantes35_ro.id(x->'id') AND to_jsonb(actual)=x) THEN
   RAISE EXCEPTION 'RO35 ledger histórico alterado' USING ERRCODE='23514';
  END IF;
 END LOOP;
 -- O prefixo do histórico, assim como o ledger, tem testemunho físico inteiro.
 FOR x IN SELECT value FROM jsonb_array_elements(b->'historico') LOOP
  IF NOT EXISTS(SELECT 1 FROM public.contrato_historico actual WHERE actual.id=(x->>'id')::bigint AND to_jsonb(actual)=x) THEN
   RAISE EXCEPTION 'RO35 prefixo histórico alterado/ausente' USING ERRCODE='23514';
  END IF;
 END LOOP;
 IF jsonb_array_length(a->'historico')<>jsonb_array_length(b->'historico')+1 THEN RAISE EXCEPTION 'RO35 delta de histórico inválido' USING ERRCODE='23514'; END IF;
 h:=a->'historico'->jsonb_array_length(b->'historico');
 expected:=jsonb_build_object('id',(h->>'id')::bigint,'contrato_id',cid,'user_id',uid::text,'tipo','pagamento',
 'descricao','Recebimento multimodal '||journal_id::text,'valor_anterior',paid-val,'valor_novo',paid,'created_at',stamp);
 IF h IS DISTINCT FROM expected OR NOT EXISTS(SELECT 1 FROM public.contrato_historico actual WHERE actual.id=(h->>'id')::bigint AND to_jsonb(actual)=h) THEN
  RAISE EXCEPTION 'RO35 evento histórico não exato' USING ERRCODE='23514';
 END IF;
 -- Inversa RO da transição35:582-644. Exatamente parcela, header, uma perna e evento.
 expected:=jsonb_set(jsonb_set(jsonb_set(jsonb_set(b,'{parcelas}',ps),'{contrato}',c||jsonb_build_object('status',st,'updatedAt',stamp)),
 '{ledger}',b->'ledger'||jsonb_build_array(t)),'{historico}',b->'historico'||jsonb_build_array(h));
 IF a IS DISTINCT FROM expected THEN RAISE EXCEPTION 'RO35 delta integral da auditoria divergente' USING ERRCODE='23514'; END IF;
 expected:=jsonb_build_object('success',true,'repetida',false,'operationId',journal_id,'contratoId',cid,'parcelaId',pid,
 'transacaoCaixaId',txid::text,'contaCaixaId',aid,'valorRecebido',op.payload->'valorRecebido','totalExigido',op.payload->'totalExigido',
 'saldoResidual',residual::numeric(15,2)::text,'valorPagoAcumulado',paid::numeric(15,2)::text,'dataPagamento',d,
 'status',CASE WHEN residual=0 THEN 'paga' ELSE 'parcial' END,'contratoStatus',st,'regra','recebimento_multimodal_brt_v1');
 IF op.resultado IS DISTINCT FROM expected THEN RAISE EXCEPTION 'RO35 resultado histórico não estrito/exato' USING ERRCODE='23514'; END IF;
 RETURN jsonb_build_object('version','comprovante_recebimento35_v1','status','comprovado','familia','multimodal_receber',
 'journalOperationId',journal_id,'contratoId',cid,'parcelaId',pid,'clienteId',cli,'transacaoCaixaId',txid::text,
 'contaCaixaId',aid,'modo',mode,'valorRecebido',op.payload->'valorRecebido','dataPagamento',op.payload->'dataPagamento');
EXCEPTION WHEN SQLSTATE '22023' OR no_data_found OR too_many_rows OR invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format OR datetime_field_overflow THEN
 RAISE EXCEPTION 'RO35 prova histórica malformada' USING ERRCODE='23514';
END $ro$;

CREATE FUNCTION comprovantes35_ro.executar(uid integer,r jsonb) RETURNS jsonb
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE cid integer; pid integer; cli integer; jid uuid; origem jsonb; anchor public.multimodal_operacoes%ROWTYPE;
 cur jsonb; after_time timestamptz; after_id uuid; page_no integer:=1; item jsonb; items jsonb:='[]';
 candidate record; proof jsonb; nr integer:=0; has_more boolean:=false; last_time timestamptz; last_id uuid;
 next_cur jsonb:='null'; sentinel jsonb:='null'; seen_tx text[]:='{}';
BEGIN
 PERFORM comprovantes35_ro.verificar();
 IF uid IS NULL OR uid<=0 THEN RAISE EXCEPTION 'RO35 owner real inválido' USING ERRCODE='22023'; END IF;
 IF jsonb_typeof(r) IS DISTINCT FROM 'object' OR r->'familia' IS DISTINCT FROM '"multimodal_receber"'::jsonb THEN
  RAISE EXCEPTION 'RO35 request fechado/família inválidos' USING ERRCODE='22023';
 END IF;
 IF r->'acao'='"ler"'::jsonb THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY['acao','familia','journalOperationId','contratoId','parcelaId','clienteId']);
  cid:=comprovantes35_ro.id(r->'contratoId'); pid:=comprovantes35_ro.id(r->'parcelaId'); cli:=comprovantes35_ro.id(r->'clienteId');
  jid:=comprovantes35_ro.uuid(r->'journalOperationId');
  RETURN comprovantes35_ro.provar(uid,jid,cid,pid,cli);
 ELSIF r->'acao'='"descobrir"'::jsonb THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY['acao','familia','contratoId','parcelaId','clienteId','pageSize','cursor']);
  cid:=comprovantes35_ro.id(r->'contratoId'); cli:=comprovantes35_ro.id(r->'clienteId');
  IF r->'parcelaId' IS DISTINCT FROM 'null'::jsonb THEN pid:=comprovantes35_ro.id(r->'parcelaId'); END IF;
  IF r->'pageSize' IS DISTINCT FROM '20'::jsonb THEN RAISE EXCEPTION 'RO35 pageSize obrigatório20' USING ERRCODE='22023'; END IF;
  origem:=comprovantes35_ro.origem35(uid,cid,pid,cli);
  cur:=r->'cursor';
  IF cur IS DISTINCT FROM 'null'::jsonb THEN
   PERFORM comprovantes35_ro.chaves(cur,ARRAY['afterCreatedAt','afterJournalOperationId','page']);
   page_no:=comprovantes35_ro.id(cur->'page');
   IF page_no NOT BETWEEN 1 AND 9 OR jsonb_typeof(cur->'afterCreatedAt') IS DISTINCT FROM 'string'
   OR coalesce(cur->>'afterCreatedAt','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$' THEN
    RAISE EXCEPTION 'RO35 cursor inválido' USING ERRCODE='22023';
   END IF;
   after_id:=comprovantes35_ro.uuid(cur->'afterJournalOperationId');
   BEGIN after_time:=(cur->>'afterCreatedAt')::timestamptz;
   EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN RAISE EXCEPTION 'RO35 cursor inválido' USING ERRCODE='22023'; END;
   IF comprovantes35_ro.cursor_texto(after_time) IS DISTINCT FROM cur->>'afterCreatedAt' THEN RAISE EXCEPTION 'RO35 cursor não canônico' USING ERRCODE='22023'; END IF;
   SELECT * INTO anchor FROM public.multimodal_operacoes WHERE id=after_id AND user_id=uid;
   IF NOT FOUND OR anchor.family IS DISTINCT FROM 'multimodal_receber' OR anchor.created_at IS DISTINCT FROM after_time
   OR anchor.payload->'contratoId' IS DISTINCT FROM to_jsonb(cid)
   OR (pid IS NOT NULL AND anchor.payload->'parcelaId' IS DISTINCT FROM to_jsonb(pid)) THEN
    RAISE EXCEPTION 'RO35 âncora fora ficha/filtro' USING ERRCODE='22023';
   END IF;
   BEGIN
    proof:=comprovantes35_ro.provar(uid,after_id,cid,comprovantes35_ro.id(anchor.payload->'parcelaId'),cli);
    IF proof->'status' IS DISTINCT FROM '"comprovado"'::jsonb THEN RAISE EXCEPTION 'RO35 âncora inválida' USING ERRCODE='22023'; END IF;
   EXCEPTION WHEN SQLSTATE '23514' THEN RAISE EXCEPTION 'RO35 âncora inválida' USING ERRCODE='22023'; END;
   page_no:=page_no+1;
  END IF;
  -- OR de referencias, inclusive perna ausente/fisica ou snapshot divergente.
  -- Nao filtrar resultado IS NOT NULL: candidato incompleto deve falhar a página.
  -- A disjunção da ficha e da parcela é deliberada: se qualquer fonte contradiz
  -- outra, provar rejeita; nunca escolhe a referencia favorável silenciosamente.
  FOR candidate IN
   SELECT o.id,o.created_at,o.payload
   FROM public.multimodal_operacoes o
   WHERE o.user_id=uid AND o.family='multimodal_receber'
    AND (o.request->>'contratoId'=cid::text OR o.payload->>'contratoId'=cid::text OR o.resultado->>'contratoId'=cid::text
     OR EXISTS(SELECT 1 FROM public.multimodal_pernas l LEFT JOIN public.transacoes_caixa t ON t.id=l.transacao_id WHERE l.operacao_id=o.id
      AND (l.snapshot->>'contrato_id'=cid::text OR t.contrato_id=cid)))
    AND (pid IS NULL OR o.request->>'parcelaId'=pid::text OR o.payload->>'parcelaId'=pid::text OR o.resultado->>'parcelaId'=pid::text
     OR EXISTS(SELECT 1 FROM public.multimodal_pernas l LEFT JOIN public.transacoes_caixa t ON t.id=l.transacao_id WHERE l.operacao_id=o.id
      AND (l.snapshot->>'parcela_id'=pid::text OR t.parcela_id=pid)))
    AND (after_id IS NULL OR (o.created_at,o.id)>(after_time,after_id))
   ORDER BY o.created_at,o.id LIMIT 21
  LOOP
   nr:=nr+1;
   BEGIN
    proof:=comprovantes35_ro.provar(uid,candidate.id,cid,CASE WHEN pid IS NULL THEN comprovantes35_ro.id(candidate.payload->'parcelaId') ELSE pid END,cli);
   EXCEPTION WHEN SQLSTATE '22023' THEN RAISE EXCEPTION 'RO35 candidato malformado' USING ERRCODE='23514'; END;
   IF proof->'status' IS DISTINCT FROM '"comprovado"'::jsonb
   OR (last_id IS NOT NULL AND (candidate.created_at,candidate.id)<=(last_time,last_id)) THEN
    RAISE EXCEPTION 'RO35 página/sentinela inválida' USING ERRCODE='23514';
   END IF;
   -- DTO SQL estrito backend132-149: TODOS os21 candidatos são provados.
   item:=(proof-ARRAY['version','status','familia'])||jsonb_build_object('createdAt',comprovantes35_ro.cursor_texto(candidate.created_at));
   IF item->>'transacaoCaixaId'=ANY(seen_tx) THEN RAISE EXCEPTION 'RO35 transação repetida na página/sentinela' USING ERRCODE='23514'; END IF;
   seen_tx:=array_append(seen_tx,item->>'transacaoCaixaId');
   IF nr=21 THEN has_more:=true; sentinel:=item; ELSE
    items:=items||jsonb_build_array(item); last_time:=candidate.created_at; last_id:=candidate.id;
   END IF;
  END LOOP;
  IF has_more AND page_no<10 THEN
   next_cur:=jsonb_build_object('afterCreatedAt',comprovantes35_ro.cursor_texto(last_time),'afterJournalOperationId',last_id,'page',page_no);
  END IF;
  RETURN jsonb_build_object('version','descoberta_comprovante35_v1','status','pagina','familia','multimodal_receber',
   'contratoId',cid,'clienteId',cli,'parcelaId',pid,'pageSize',20,'page',page_no,
   'hasMore',has_more,'items',items,'sentinel',sentinel,'nextCursor',next_cur,
   'continuation',CASE WHEN NOT has_more THEN 'fim' WHEN page_no=10 THEN 'limite' ELSE 'proxima' END);
 ELSE RAISE EXCEPTION 'RO35 ação desconhecida' USING ERRCODE='22023'; END IF;
END $ro$;

CREATE FUNCTION public.rpc_comprovantes35_ro(p_user_id integer,p_request jsonb) RETURNS jsonb
STABLE LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
 SELECT comprovantes35_ro.executar(p_user_id,p_request);
$ro$;

-- Inventario nominal do que e efetivamente lido. Inclusoes43/47/51/52 so recusam
-- proveniencia fora recorte; nao sao verificadores dessas familias.
-- ATENCAO: pg_depend abaixo e inventario SUPLEMENTAR, NAO closure transitiva
-- completa: PL/pgSQL/string SQL nao registra todas as chamadas/refs. Certificacao
-- exige mapa EXPLICITO independente + corpos esperados diretos de fonte analisada;
-- triggers/defaults/policies/operators/types/casts devem fechar ou RECUSAR.
-- Consulte CLOSURE-DESIGN.md; nenhum observado desconhecido vira expected.
CREATE FUNCTION comprovantes35_ro.catalogo() RETURNS jsonb
STABLE LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
 WITH RECURSIVE rels AS (
  SELECT c.oid FROM pg_class c WHERE c.relnamespace='comprovantes35_ro'::regnamespace
  OR c.oid IN(SELECT to_regclass(x) FROM unnest(ARRAY[
   'public.users','public.clientes','public.koletores','public.contas_caixa','public.contratos','public.parcelas',
   'public.transacoes_caixa','public.contrato_historico','public.multimodal_origens','public.multimodal_operacoes','public.multimodal_pernas',
   'public.multimodal_renovacoes','public.emprestimos_rpc_origens','public.legados_estados','public.multa36_origens',
   'public.reparcelamento43_cadeia','private47.cadeia','obrigacoes51.encerramentos','obrigacoes51.cancelamentos',
   'obrigacoes51.adicionais','inclusao52.adicionais']) x)
 ), roots AS (
  SELECT p.oid FROM pg_proc p WHERE p.pronamespace='comprovantes35_ro'::regnamespace
  OR p.oid=to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)')
  OR p.oid=to_regprocedure('extensions.digest(text,text)')
  OR p.oid IN(SELECT tgfoid FROM pg_trigger WHERE tgrelid IN(SELECT oid FROM rels))
 ), funcs(oid) AS (
  SELECT oid FROM roots UNION
  SELECT d.refobjid FROM funcs f JOIN pg_depend d ON d.classid='pg_proc'::regclass AND d.objid=f.oid
   AND d.refclassid='pg_proc'::regclass
 ), objects(classid,objid) AS (
  SELECT 'pg_proc'::regclass::oid,oid FROM funcs UNION SELECT 'pg_class'::regclass::oid,oid FROM rels
  UNION SELECT 'pg_trigger'::regclass::oid,oid FROM pg_trigger WHERE tgrelid IN(SELECT oid FROM rels)
  UNION SELECT 'pg_constraint'::regclass::oid,oid FROM pg_constraint WHERE conrelid IN(SELECT oid FROM rels)
  UNION SELECT 'pg_attrdef'::regclass::oid,oid FROM pg_attrdef WHERE adrelid IN(SELECT oid FROM rels)
  UNION SELECT 'pg_policy'::regclass::oid,oid FROM pg_policy WHERE polrelid IN(SELECT oid FROM rels)
  UNION SELECT 'pg_namespace'::regclass::oid,oid FROM pg_namespace WHERE nspname IN('comprovantes35_ro','public','extensions','private47','obrigacoes51','inclusao52')
  UNION SELECT 'pg_type'::regclass::oid,oid FROM pg_type WHERE typnamespace='comprovantes35_ro'::regnamespace
    OR oid IN(SELECT atttypid FROM pg_attribute WHERE attrelid IN(SELECT oid FROM rels))
 )
 SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.oid IN(SELECT oid FROM funcs)),
 'namespaces',(SELECT jsonb_agg(to_jsonb(n) ORDER BY oid) FROM pg_namespace n WHERE nspname IN('comprovantes35_ro','public','extensions','private47','obrigacoes51','inclusao52')),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.oid IN(SELECT oid FROM rels)),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid IN(SELECT oid FROM rels)),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE conrelid IN(SELECT oid FROM rels) OR connamespace='comprovantes35_ro'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p WHERE polrelid IN(SELECT oid FROM rels)),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t WHERE tgrelid IN(SELECT oid FROM rels)),
 'indexes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(i),pg_get_indexdef(i.indexrelid),to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid']) ORDER BY i.indexrelid) FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid WHERE i.indrelid IN(SELECT oid FROM rels)),
 'types',(SELECT jsonb_agg(to_jsonb(t) ORDER BY t.oid) FROM pg_type t WHERE typnamespace='comprovantes35_ro'::regnamespace OR oid IN(SELECT atttypid FROM pg_attribute WHERE attrelid IN(SELECT oid FROM rels))),
 'collations',(SELECT jsonb_agg(to_jsonb(c) ORDER BY c.oid) FROM pg_collation c WHERE c.oid IN(SELECT attcollation FROM pg_attribute WHERE attrelid IN(SELECT oid FROM rels))),
 'extension',(SELECT jsonb_agg(to_jsonb(e) ORDER BY e.oid) FROM pg_extension e WHERE e.extname='pgcrypto'),
 'roles',(SELECT jsonb_agg(to_jsonb(r) ORDER BY r.oid) FROM pg_roles r),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY m.roleid,m.member,m.grantor) FROM pg_auth_members m),
 'defaultacl',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.oid) FROM pg_default_acl d WHERE d.defaclnamespace IN(SELECT oid FROM pg_namespace WHERE nspname IN('comprovantes35_ro','public','extensions','private47','obrigacoes51','inclusao52')) OR d.defaclnamespace=0),
 'dependencies',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.classid,d.objid,d.objsubid,d.refclassid,d.refobjid,d.refobjsubid,d.deptype) FROM pg_depend d WHERE EXISTS(SELECT 1 FROM objects o WHERE (o.classid,o.objid)=(d.classid,d.objid) OR (o.classid,o.objid)=(d.refclassid,d.refobjid))),
 'sharedDependencies',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.dbid,d.classid,d.objid,d.objsubid,d.refclassid,d.refobjid,d.deptype) FROM pg_shdepend d WHERE d.dbid=(SELECT oid FROM pg_database WHERE datname=current_database()) AND EXISTS(SELECT 1 FROM objects o WHERE (o.classid,o.objid)=(d.classid,d.objid))),
 'settings',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.setdatabase,d.setrole) FROM pg_db_role_setting d),
 'database',(SELECT jsonb_build_array(oid,datname,datdba,encoding,datlocprovider,datcollate,datctype,datlocale,datcollversion,datacl) FROM pg_database WHERE datname=current_database()),
 'serverVersion',current_setting('server_version_num'));
$ro$;
CREATE FUNCTION comprovantes35_ro.metadata() RETURNS text
STABLE LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
 SELECT encode(extensions.digest(comprovantes35_ro.catalogo()::text,'sha256'),'hex');
$ro$;
CREATE FUNCTION comprovantes35_ro.verificar() RETURNS void
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE m comprovantes35_ro.manifesto%ROWTYPE; owner_id oid; svc oid; p record; n record;
BEGIN
 IF current_setting('server_version_num')::integer/10000<>17 OR current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'RO35 perfil PG17/Read Committed obrigatório' USING ERRCODE='55000';
 END IF;
 SELECT oid INTO owner_id FROM pg_roles WHERE rolname='postgres';
 SELECT oid INTO svc FROM pg_roles WHERE rolname='service_role';
 SELECT * INTO m FROM comprovantes35_ro.manifesto WHERE id=1;
 IF NOT FOUND OR m.certified IS DISTINCT FROM true OR m.assinatura IS DISTINCT FROM comprovantes35_ro.metadata()
 OR m.fonte->>'moduleSignature' IS DISTINCT FROM m.assinatura THEN
  RAISE EXCEPTION 'RO35 guarda ausente/NOT_CERTIFIED/drift' USING ERRCODE='55000';
 END IF;
 SELECT * INTO n FROM pg_namespace WHERE nspname='comprovantes35_ro';
 IF n.nspowner IS DISTINCT FROM owner_id OR EXISTS(SELECT 1 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a WHERE a.grantee<>owner_id) THEN
  RAISE EXCEPTION 'RO35 schema aberto/owner desconhecido' USING ERRCODE='55000';
 END IF;
 IF (SELECT count(*) FROM pg_class WHERE relnamespace=n.oid AND relkind='r')<>1
 OR EXISTS(SELECT 1 FROM pg_class c WHERE c.relnamespace=n.oid AND c.relkind='r' AND
 (c.relowner<>owner_id OR NOT c.relrowsecurity OR c.relforcerowsecurity
 OR EXISTS(SELECT 1 FROM pg_policy WHERE polrelid=c.oid)
 OR EXISTS(SELECT 1 FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a WHERE a.grantee<>owner_id)
 OR EXISTS(SELECT 1 FROM pg_attribute z,LATERAL aclexplode(z.attacl) a WHERE z.attrelid=c.oid AND a.grantee<>owner_id))) THEN
  RAISE EXCEPTION 'RO35 tabela/ACL/RLS incompatível' USING ERRCODE='55000';
 END IF;
 IF (SELECT count(*) FROM pg_proc WHERE proname='rpc_comprovantes35_ro')<>1 THEN
  RAISE EXCEPTION 'RO35 fachada overload/homônimo' USING ERRCODE='55000';
 END IF;
 FOR p IN SELECT * FROM pg_proc WHERE pronamespace=n.oid OR oid=to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)') LOOP
  IF p.proowner<>owner_id OR p.prokind<>'f' OR NOT p.prosecdef OR p.provolatile<>'s' OR p.proparallel<>'u'
  OR p.proisstrict OR p.proleakproof OR p.pronargdefaults<>0 OR p.proargdefaults IS NOT NULL
  OR p.proconfig IS DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC','DateStyle=ISO,YMD']::text[]
  OR EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee<>owner_id
   AND NOT(p.oid=to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)') AND a.grantee=svc AND a.privilege_type='EXECUTE' AND NOT a.is_grantable))
  OR (p.oid=to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)') AND NOT has_function_privilege(svc,p.oid,'EXECUTE')) THEN
   RAISE EXCEPTION 'RO35 função/corpo selado/ACL/config incompatível' USING ERRCODE='55000';
  END IF;
 END LOOP;
END $ro$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA comprovantes35_ro FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_comprovantes35_ro(integer,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_comprovantes35_ro(integer,jsonb) TO service_role;
-- Nenhum grant option. Nenhuma role de aplicação recebe USAGE do schema privado.

-- END BYTE-EXACT APPROVED R05 DDL PAYLOAD
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.chaves(jsonb,text[])');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='j jsonb, ks text[]' AND pg_catalog.oidvectortypes(fp.proargtypes)='jsonb, text[]' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM ''object'' THEN
  RAISE EXCEPTION ''RO35 objeto fechado inválido'' USING ERRCODE=''22023'';
 END IF;
 IF (SELECT count(*) FROM jsonb_object_keys(j)) IS DISTINCT FROM cardinality(ks)
 OR EXISTS(SELECT 1 FROM jsonb_object_keys(j) k WHERE NOT k=ANY(ks)) THEN
  RAISE EXCEPTION ''RO35 campos desconhecidos/ausentes'' USING ERRCODE=''22023'';
 END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='a7238902c1915e1fdaa36c7df814db08665ff88d0b4b198f0af6adafca9cf136' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.chaves(jsonb,text[])' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.chaves(jsonb,text[])' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.id(jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='j jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='integer' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM ''number'' OR coalesce(j::text,'''') !~ ''^[1-9][0-9]{0,9}$'' THEN
  RAISE EXCEPTION ''RO35 ID numérico canônico obrigatório'' USING ERRCODE=''22023'';
 END IF;
 IF j::text::numeric>2147483647 THEN RAISE EXCEPTION ''RO35 ID fora int32'' USING ERRCODE=''22023''; END IF;
 RETURN j::text::integer;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='5fa5aac06fe7d46c438c8355478fcb709c543da1f9461f7036b1a917243fcb19' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.id(jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.id(jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.uuid(jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='j jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='uuid' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM ''string''
 OR coalesce(j#>>''{}'','''') !~ ''^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'' THEN
  RAISE EXCEPTION ''RO35 UUID textual canônico obrigatório'' USING ERRCODE=''22023'';
 END IF;
 RETURN (j#>>''{}'')::uuid;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='9d3d25befa1c2a6b5ceff1ac5148591cd08a10e9f716c09c64ffb9463e5924a2' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.uuid(jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.uuid(jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.moeda(jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='j jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='numeric' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM ''string''
 OR coalesce(j#>>''{}'','''') !~ ''^(0|[1-9][0-9]{0,9})\.[0-9]{2}$'' THEN
  RAISE EXCEPTION ''RO35 centavos textuais canônicos obrigatórios'' USING ERRCODE=''22023'';
 END IF;
 RETURN (j#>>''{}'')::numeric;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='3006d94af7edc9b34cc3360d011bd605ca9e48c0855dbd424a3550e4e63241ba' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.moeda(jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.moeda(jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.numero(jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='j jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='numeric' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
DECLARE v numeric;
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM ''number'' OR coalesce(j::text,'''') !~ ''^(0|[1-9][0-9]*)(\.[0-9]+)?$'' THEN
  RAISE EXCEPTION ''RO35 número físico não negativo obrigatório'' USING ERRCODE=''23514'';
 END IF;
 v:=j::text::numeric;
 IF v>9999999999.99 OR v<>trunc(v,2) THEN
  RAISE EXCEPTION ''RO35 número físico fora centavos/faixa35'' USING ERRCODE=''23514'';
 END IF;
 RETURN v;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='f7683b01734aa129d3d66bf4d853bcc8367f641ea155d8c6f8d5e4b2dff67124' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.numero(jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.numero(jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.dia(jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='j jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='date' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
DECLARE d date;
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM ''string'' OR coalesce(j#>>''{}'','''') !~ ''^[0-9]{4}-[0-9]{2}-[0-9]{2}$'' THEN
  RAISE EXCEPTION ''RO35 DATE textual canônica obrigatória'' USING ERRCODE=''22023'';
 END IF;
 BEGIN d:=(j#>>''{}'')::date;
 EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN
  RAISE EXCEPTION ''RO35 calendário inválido'' USING ERRCODE=''22023'';
 END;
 IF NOT isfinite(d) OR d NOT BETWEEN DATE ''1900-01-01'' AND DATE ''9999-12-31''
 OR d::text IS DISTINCT FROM j#>>''{}'' THEN
  RAISE EXCEPTION ''RO35 DATE fora faixa civil35'' USING ERRCODE=''22023'';
 END IF;
 RETURN d;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='b0034d5a3d957f5bcaaadebd578ddb0bcf93de3161b44157a0849a935206a60f' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.dia(jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.dia(jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.instante(jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='j jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='timestamp with time zone' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
DECLARE t timestamptz;
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM ''string'' THEN
  RAISE EXCEPTION ''RO35 timestamp histórico inválido'' USING ERRCODE=''23514'';
 END IF;
 BEGIN t:=(j#>>''{}'')::timestamptz;
 EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN
  RAISE EXCEPTION ''RO35 timestamp histórico inválido'' USING ERRCODE=''23514'';
 END;
 IF NOT isfinite(t) OR to_jsonb(t) IS DISTINCT FROM j THEN
  RAISE EXCEPTION ''RO35 timestamp físico UTC não canônico'' USING ERRCODE=''23514'';
 END IF;
 RETURN t;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='9970693962bdcab5f323f2fddc4b8888c73ba7b5564c0522bb79004de97c3fee' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.instante(jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.instante(jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.cursor_texto(timestamp with time zone)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='t timestamp with time zone' AND pg_catalog.oidvectortypes(fp.proargtypes)='timestamp with time zone' AND pg_catalog.pg_get_function_result(fp.oid)='text' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
BEGIN
 IF t IS NULL OR NOT isfinite(t) OR extract(year FROM t) NOT BETWEEN 1900 AND 9999 THEN
  RAISE EXCEPTION ''RO35 timestamp de paginação inválido'' USING ERRCODE=''23514'';
 END IF;
 RETURN to_char(t AT TIME ZONE ''UTC'',''YYYY-MM-DD"T"HH24:MI:SS.US"Z"'');
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='107f1135a2c43aa1148d6f1136a0ff64bdfddcb4c83d50b49fc4a86344f8b103' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.cursor_texto(timestamp with time zone)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.cursor_texto(timestamp with time zone)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.linha(jsonb,oid)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='j jsonb, rel oid' AND pg_catalog.oidvectortypes(fp.proargtypes)='jsonb, oid' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
DECLARE ks text[];
BEGIN
 IF rel NOT IN(''public.contratos''::regclass,''public.parcelas''::regclass,''public.transacoes_caixa''::regclass,''public.contrato_historico''::regclass) THEN
  RAISE EXCEPTION ''RO35 relação fora perfil nominal'' USING ERRCODE=''55000'';
 END IF;
 SELECT array_agg(attname::text ORDER BY attnum) INTO ks FROM pg_attribute
 WHERE attrelid=rel AND attnum>0 AND NOT attisdropped;
 PERFORM comprovantes35_ro.chaves(j,ks);
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='0095fea0174dc719033f4962be9e5fb1eadaafef0c84a86f6886a29f81293653' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.linha(jsonb,oid)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.linha(jsonb,oid)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.moeda35(numeric)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='v numeric' AND pg_catalog.oidvectortypes(fp.proargtypes)='numeric' AND pg_catalog.pg_get_function_result(fp.oid)='boolean' AND fp.lanname='sql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
 SELECT v IS NOT NULL AND v::text NOT IN(''NaN'',''Infinity'',''-Infinity'') AND v=round(v,2) AND v BETWEEN 0 AND 9999999999.99;
' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='598fc912a15224ad6dd9bbfa33456c7f07190a329b6e2d373d979b812a42dbf9' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.moeda35(numeric)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.moeda35(numeric)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.data35(date,text,integer)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='p_primeira date, p_modalidade text, p_indice integer' AND pg_catalog.oidvectortypes(fp.proargtypes)='date, text, integer' AND pg_catalog.pg_get_function_result(fp.oid)='date' AND fp.lanname='sql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
 SELECT CASE WHEN p_modalidade IN(''mensal'',''tabela_price'') THEN
 ((date_trunc(''month'',p_primeira::timestamp)+make_interval(months=>p_indice))::date +
 (least(extract(day FROM p_primeira)::int,extract(day FROM date_trunc(''month'',p_primeira::timestamp)+make_interval(months=>p_indice+1)-interval ''1 day'')::int)-1))
 ELSE p_primeira+p_indice*CASE p_modalidade WHEN ''semanal'' THEN 7 WHEN ''quinzenal'' THEN 15 WHEN ''diario'' THEN 1 END END;
' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='de590009d69281ba942b0a74d8c3c60197e5cceee41bac6297c224d3ea323ccb' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.data35(date,text,integer)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.data35(date,text,integer)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.calcular35(text,numeric,numeric,integer)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='p_modalidade text, p_principal numeric, p_taxa numeric, p_n integer' AND pg_catalog.oidvectortypes(fp.proargtypes)='text, numeric, numeric, integer' AND pg_catalog.pg_get_function_result(fp.oid)='jsonb' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
DECLARE j numeric; tot numeric; ref numeric; jr numeric; vl numeric; jl numeric; saldo numeric; amort numeric;
 a numeric; b numeric:=10000; ap numeric:=1; bp numeric:=1; numer numeric; denom numeric; cents numeric; linhas jsonb:=''[]''; i integer;
BEGIN
 IF p_modalidade IS NULL OR p_modalidade NOT IN(''mensal'',''semanal'',''quinzenal'',''diario'',''tabela_price'') OR p_n IS NULL OR p_n NOT BETWEEN 1 AND 60
 OR NOT comprovantes35_ro.moeda35(p_principal) OR p_principal<=0 OR NOT comprovantes35_ro.moeda35(p_taxa) OR p_taxa>999.99 THEN RAISE EXCEPTION ''RO35 cálculo fora perfil'' USING ERRCODE=''22023''; END IF;
 IF p_modalidade=''tabela_price'' THEN
 a:=10000+p_taxa*100;
 FOR i IN 1..p_n LOOP ap:=ap*a; bp:=bp*b; END LOOP;
 IF p_taxa=0 THEN numer:=p_principal*100; denom:=p_n;
 ELSE numer:=p_principal*100*(a-b)*ap; denom:=b*(ap-bp); END IF;
 cents:=div(2*numer+denom,2*denom); ref:=cents/100; saldo:=p_principal; tot:=0; j:=0;
 FOR i IN 1..p_n LOOP
 jl:=round(saldo*p_taxa/100,2); amort:=CASE WHEN i=p_n THEN saldo ELSE ref-jl END;
 vl:=amort+jl;
 IF amort<=0 OR amort>saldo OR vl<=0 THEN RAISE EXCEPTION ''RO35 Price inválido'' USING ERRCODE=''22023''; END IF;
 linhas:=linhas||jsonb_build_array(jsonb_build_object(''valor'',vl,''juros'',jl,''principal'',amort));
 saldo:=saldo-amort; tot:=tot+vl; j:=j+jl;
 END LOOP;
 IF saldo<>0 THEN RAISE EXCEPTION ''RO35 Price não fecha principal'' USING ERRCODE=''23514''; END IF;
 ELSE
 j:=round(p_principal*p_taxa/100*CASE WHEN p_modalidade=''diario'' THEN 1 ELSE p_n END,2);
 tot:=p_principal+j; ref:=round(tot/p_n,2); jr:=round(j/p_n,2);
 FOR i IN 1..p_n LOOP
 vl:=CASE WHEN i=p_n THEN tot-ref*(p_n-1) ELSE ref END;
 jl:=CASE WHEN i=p_n THEN j-jr*(p_n-1) ELSE jr END;
 IF vl<=0 OR jl<0 OR jl>vl THEN RAISE EXCEPTION ''RO35 rateio inválido'' USING ERRCODE=''22023''; END IF;
 linhas:=linhas||jsonb_build_array(jsonb_build_object(''valor'',vl,''juros'',jl,''principal'',vl-jl));
 END LOOP;
 END IF;
 IF NOT comprovantes35_ro.moeda35(tot) THEN RAISE EXCEPTION ''RO35 total fora faixa35'' USING ERRCODE=''22023''; END IF;
 RETURN jsonb_build_object(''linhas'',linhas,''total'',tot,''juros'',j,''referencia'',ref);
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='790dc5b2f2fb88ea9f23b19d2a5da48bdf3320f5e2738fd71d6539d4ce0b6c70' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.calcular35(text,numeric,numeric,integer)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.calcular35(text,numeric,numeric,integer)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.payload35(integer,text,jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='uid integer, familia text, r jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='integer, text, jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='jsonb' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
DECLARE v jsonb; k text; n integer; d date;
BEGIN
 IF familia=''multimodal_criar'' THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY[''clienteId'',''contaCaixaId'',''modalidade'',''tipoTaxa'',''valorPrincipal'',''taxaJuros'',''numeroParcelas'',''dataInicio'',''dataDesembolso'',''vencimentos'',''descricao'',''observacoes'',''multaAtraso'',''jurosMoraDiario'']);
  PERFORM comprovantes35_ro.id(r->''clienteId''); PERFORM comprovantes35_ro.id(r->''contaCaixaId'');
  n:=comprovantes35_ro.id(r->''numeroParcelas'');
  IF n NOT BETWEEN 1 AND 60 OR jsonb_typeof(r->''modalidade'') IS DISTINCT FROM ''string''
  OR r->>''modalidade'' NOT IN(''mensal'',''semanal'',''quinzenal'',''diario'',''tabela_price'')
  OR r->''tipoTaxa'' IS DISTINCT FROM to_jsonb(CASE r->>''modalidade'' WHEN ''diario'' THEN ''diaria'' WHEN ''tabela_price'' THEN ''mensal'' ELSE r->>''modalidade'' END) THEN
   RAISE EXCEPTION ''RO35 modalidade/taxa/agenda inválida'' USING ERRCODE=''23514'';
  END IF;
  IF comprovantes35_ro.moeda(r->''valorPrincipal'')<=0 OR comprovantes35_ro.moeda(r->''taxaJuros'')>999.99 THEN
   RAISE EXCEPTION ''RO35 principal/taxa inválidos'' USING ERRCODE=''23514'';
  END IF;
  FOREACH k IN ARRAY ARRAY[''multaAtraso'',''jurosMoraDiario''] LOOP
   IF jsonb_typeof(r->k) IS DISTINCT FROM ''string'' OR coalesce(r->>k,'''') !~ ''^(0|[1-9][0-9]{0,3})\.[0-9]{4}$'' THEN
    RAISE EXCEPTION ''RO35 encargos textuais inválidos'' USING ERRCODE=''23514'';
   END IF;
  END LOOP;
  d:=comprovantes35_ro.dia(r->''dataInicio'');
  IF comprovantes35_ro.dia(r->''dataDesembolso'') IS DISTINCT FROM d OR jsonb_typeof(r->''vencimentos'') IS DISTINCT FROM ''array'' THEN
   RAISE EXCEPTION ''RO35 agenda civil inválida'' USING ERRCODE=''23514'';
  END IF;
  IF jsonb_array_length(r->''vencimentos'')<>n THEN RAISE EXCEPTION ''RO35 agenda civil inválida'' USING ERRCODE=''23514''; END IF;
  FOR v IN SELECT value FROM jsonb_array_elements(r->''vencimentos'') LOOP
   IF comprovantes35_ro.dia(v)<d THEN RAISE EXCEPTION ''RO35 agenda civil inválida'' USING ERRCODE=''23514''; END IF;
  END LOOP;
  FOREACH k IN ARRAY ARRAY[''descricao'',''observacoes''] LOOP
   IF r->k IS DISTINCT FROM ''null''::jsonb AND jsonb_typeof(r->k) IS DISTINCT FROM ''string'' THEN
    RAISE EXCEPTION ''RO35 texto histórico inválido'' USING ERRCODE=''23514'';
   END IF;
  END LOOP;
  IF length(r->>''descricao'')>2000 OR length(r->>''observacoes'')>4000 THEN RAISE EXCEPTION ''RO35 texto histórico excede perfil'' USING ERRCODE=''23514''; END IF;
  RETURN jsonb_build_object(''regra'',''multimodal_v1'',''userId'',uid,''clienteId'',(r->>''clienteId'')::integer,''contaCaixaId'',(r->>''contaCaixaId'')::integer,
   ''modalidade'',r->>''modalidade'',''tipoTaxa'',r->>''tipoTaxa'',''valorPrincipal'',(r->>''valorPrincipal'')::numeric(15,2)::text,''taxaJuros'',(r->>''taxaJuros'')::numeric(5,2)::text,
   ''numeroParcelas'',n,''dataInicio'',d,''dataDesembolso'',d,''vencimentos'',r->''vencimentos'',''descricao'',nullif(btrim(r->>''descricao''),''''),''observacoes'',nullif(btrim(r->>''observacoes''),''''),
   ''multaAtraso'',(r->>''multaAtraso'')::numeric(8,4)::text,''jurosMoraDiario'',(r->>''jurosMoraDiario'')::numeric(8,4)::text);
 ELSIF familia=''multimodal_receber'' THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY[''contratoId'',''parcelaId'',''valorRecebido'',''totalExigido'',''dataPagamento'',''estadoHash'',''observacoes'',''modo'']);
  PERFORM comprovantes35_ro.id(r->''contratoId''); PERFORM comprovantes35_ro.id(r->''parcelaId'');
  IF comprovantes35_ro.moeda(r->''valorRecebido'')<=0 OR comprovantes35_ro.moeda(r->''totalExigido'')<=0
  OR jsonb_typeof(r->''estadoHash'') IS DISTINCT FROM ''string'' OR coalesce(r->>''estadoHash'','''') !~ ''^[a-f0-9]{64}$''
  OR jsonb_typeof(r->''modo'') IS DISTINCT FROM ''string'' OR r->>''modo'' NOT IN(''integral'',''parcial'')
  OR (r->''observacoes'' IS DISTINCT FROM ''null''::jsonb AND jsonb_typeof(r->''observacoes'') IS DISTINCT FROM ''string'')
  OR length(r->>''observacoes'')>1000 THEN RAISE EXCEPTION ''RO35 intenção histórica inválida'' USING ERRCODE=''23514''; END IF;
  d:=comprovantes35_ro.dia(r->''dataPagamento'');
  RETURN jsonb_build_object(''regra'',''recebimento_multimodal_brt_v1'',''userId'',uid,''contratoId'',(r->>''contratoId'')::integer,''parcelaId'',(r->>''parcelaId'')::integer,
   ''valorRecebido'',(r->>''valorRecebido'')::numeric(15,2)::text,''totalExigido'',(r->>''totalExigido'')::numeric(15,2)::text,
   ''dataPagamento'',d,''estadoHash'',r->>''estadoHash'',''observacoes'',nullif(btrim(r->>''observacoes''),''''),''modo'',r->>''modo'');
 ELSE RAISE EXCEPTION ''RO35 família fora recorte'' USING ERRCODE=''55000'';
 END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='a0ce83fa625f51ed0afc500e547a87d09261d84fa0239811e9c51ff88267ef8e' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.payload35(integer,text,jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.payload35(integer,text,jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.snapshot35(integer,integer,integer,integer,jsonb,jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='uid integer, cid integer, cli integer, aid integer, origem jsonb, s jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='integer, integer, integer, integer, jsonb, jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
DECLARE j jsonb; k text; campo text; last_id bigint; row_id bigint; created timestamptz; updated timestamptz;
BEGIN
 PERFORM comprovantes35_ro.chaves(s,ARRAY[''contrato'',''parcelas'',''ledger'',''historico'',''origem'',''renovacoes'']);
 PERFORM comprovantes35_ro.linha(s->''contrato'',''public.contratos''::regclass);
 IF s->''origem'' IS DISTINCT FROM origem OR s->''contrato''->''id'' IS DISTINCT FROM to_jsonb(cid)
 OR s->''contrato''->''user_id'' IS DISTINCT FROM to_jsonb(uid)
 OR s->''contrato''->''cliente_id'' IS DISTINCT FROM to_jsonb(cli)
 OR s->''contrato''->''conta_caixa_id'' IS DISTINCT FROM to_jsonb(aid)
 OR s->''contrato''->''koletor_id'' IS DISTINCT FROM origem->''koletor_id''
 OR s->''renovacoes'' IS DISTINCT FROM ''[]''::jsonb THEN
  RAISE EXCEPTION ''RO35 snapshot fora origem nativa sem renovação'' USING ERRCODE=''23514'';
 END IF;
 created:=comprovantes35_ro.instante(s->''contrato''->''createdAt'');
 updated:=comprovantes35_ro.instante(s->''contrato''->''updatedAt'');
 IF updated<created THEN RAISE EXCEPTION ''RO35 header temporal inválido'' USING ERRCODE=''23514''; END IF;
 FOREACH k IN ARRAY ARRAY[''parcelas'',''ledger'',''historico''] LOOP
  IF jsonb_typeof(s->k) IS DISTINCT FROM ''array'' THEN RAISE EXCEPTION ''RO35 array histórico inválido'' USING ERRCODE=''23514''; END IF;
  last_id:=0;
  FOR j IN SELECT value FROM jsonb_array_elements(s->k) LOOP
   PERFORM comprovantes35_ro.linha(j,CASE k WHEN ''parcelas'' THEN ''public.parcelas''::regclass WHEN ''ledger'' THEN ''public.transacoes_caixa''::regclass ELSE ''public.contrato_historico''::regclass END);
   IF k=''historico'' THEN
    IF jsonb_typeof(j->''id'') IS DISTINCT FROM ''number'' OR coalesce(j->>''id'','''') !~ ''^[1-9][0-9]{0,18}$'' THEN RAISE EXCEPTION ''RO35 ID histórico inválido'' USING ERRCODE=''23514''; END IF;
    row_id:=(j->>''id'')::bigint;
    IF j->''user_id'' IS DISTINCT FROM to_jsonb(uid::text) OR j->''contrato_id'' IS DISTINCT FROM to_jsonb(cid) THEN RAISE EXCEPTION ''RO35 histórico cruzado'' USING ERRCODE=''23514''; END IF;
   ELSE
    row_id:=comprovantes35_ro.id(j->''id'');
    IF j->''user_id'' IS DISTINCT FROM to_jsonb(uid) OR j->''contrato_id'' IS DISTINCT FROM to_jsonb(cid)
    OR j->''conta_caixa_id'' IS DISTINCT FROM to_jsonb(aid) THEN RAISE EXCEPTION ''RO35 snapshot cruzado'' USING ERRCODE=''23514''; END IF;
   END IF;
   IF row_id<=last_id THEN RAISE EXCEPTION ''RO35 IDs repetidos/ordem histórica inválida'' USING ERRCODE=''23514''; END IF;
   last_id:=row_id;
   IF k=''historico'' THEN
    PERFORM comprovantes35_ro.instante(j->''created_at'');
   ELSE
    created:=comprovantes35_ro.instante(j->''createdAt'');
    IF k=''parcelas'' THEN
     updated:=comprovantes35_ro.instante(j->''updatedAt'');
     IF updated<created THEN RAISE EXCEPTION ''RO35 parcela temporal inválida'' USING ERRCODE=''23514''; END IF;
    END IF;
   END IF;
   IF k=''parcelas'' THEN
    IF j->''cliente_id'' IS DISTINCT FROM to_jsonb(cli) OR j->''koletor_id'' IS DISTINCT FROM origem->''koletor_id'' THEN RAISE EXCEPTION ''RO35 parcela histórica cruzada'' USING ERRCODE=''23514''; END IF;
    PERFORM comprovantes35_ro.id(j->''numero''); PERFORM comprovantes35_ro.id(j->''numero_parcela'');
    PERFORM comprovantes35_ro.dia(j->''data_vencimento'');
    FOREACH campo IN ARRAY ARRAY[''valor'',''valor_original'',''valor_juros'',''valor_pago'',''valor_multa'',''valor_desconto'',''saldo_residual'',''multa_manual'',''multa_diaria_usada''] LOOP
     PERFORM comprovantes35_ro.numero(j->campo);
    END LOOP;
   END IF;
  END LOOP;
 END LOOP;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='5788df2d9ce0491d84519abb5c0d0dbe1931a5a232fbbb907150310f635608e2' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.snapshot35(integer,integer,integer,integer,jsonb,jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.snapshot35(integer,integer,integer,integer,jsonb,jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.journal35(integer,public.multimodal_operacoes,text)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='uid integer, o public.multimodal_operacoes, familia text' AND pg_catalog.oidvectortypes(fp.proargtypes)='integer, public.multimodal_operacoes, text' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
BEGIN
 IF o.id IS NULL OR o.user_id IS DISTINCT FROM uid OR o.family IS DISTINCT FROM familia
 OR o.request IS NULL OR o.payload IS NULL OR o.hash_payload IS NULL
 OR o.created_at IS NULL OR o.resultado IS NULL OR o.auditoria IS NULL OR o.concluida_em IS NULL
 OR NOT isfinite(o.created_at) OR NOT isfinite(o.concluida_em) OR o.concluida_em<o.created_at THEN
  RAISE EXCEPTION ''RO35 journal presente não concluído/coerente'' USING ERRCODE=''23514'';
 END IF;
 PERFORM comprovantes35_ro.chaves(o.auditoria,ARRAY[''payload'',''hashPayload'',''resultado'',''antes'',''depois'',''extra'']);
 IF o.payload IS DISTINCT FROM comprovantes35_ro.payload35(uid,familia,o.request)
 OR o.hash_payload IS DISTINCT FROM encode(extensions.digest(o.payload::text,''sha256''),''hex'')
 OR o.auditoria->''payload'' IS DISTINCT FROM o.payload
 OR o.auditoria->''hashPayload'' IS DISTINCT FROM to_jsonb(o.hash_payload)
 OR o.auditoria->''resultado'' IS DISTINCT FROM o.resultado
 OR o.resultado->''success'' IS DISTINCT FROM ''true''::jsonb
 OR o.resultado->''repetida'' IS DISTINCT FROM ''false''::jsonb
 OR o.resultado->''operationId'' IS DISTINCT FROM to_jsonb(o.id::text) THEN
  RAISE EXCEPTION ''RO35 journal/hash/auditoria inválidos'' USING ERRCODE=''23514'';
 END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='5d8dd36f276d221179621171797f45b5cf40d1b2fff6ad4bfb08344e9a9fd76c' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.journal35(integer,public.multimodal_operacoes,text)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.journal35(integer,public.multimodal_operacoes,text)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.origem35(integer,integer,integer,integer)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='uid integer, cid integer, pid integer, cli integer' AND pg_catalog.oidvectortypes(fp.proargtypes)='integer, integer, integer, integer' AND pg_catalog.pg_get_function_result(fp.oid)='jsonb' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
DECLARE o public.multimodal_origens%ROWTYPE; op public.multimodal_operacoes%ROWTYPE;
 c public.contratos%ROWTYPE; leg public.multimodal_pernas%ROWTYPE; t jsonb;
 s jsonb; hc jsonb; p jsonb; h jsonb; calc jsonb; expected jsonb; psids jsonb:=''[]'';
 collector integer; n bigint; i integer:=0; stamp timestamptz; today date; firstd date; currentp public.parcelas%ROWTYPE;
BEGIN
 IF uid IS NULL OR uid<=0 OR cid IS NULL OR cid<=0 OR cli IS NULL OR cli<=0
 OR (pid IS NOT NULL AND pid<=0) OR NOT EXISTS(SELECT 1 FROM public.users WHERE id=uid) THEN
  RAISE EXCEPTION ''RO35 ficha indisponível'' USING ERRCODE=''42501'';
 END IF;
 SELECT * INTO c FROM public.contratos WHERE id=cid AND user_id=uid;
 IF NOT FOUND OR c.cliente_id IS DISTINCT FROM cli
 OR NOT EXISTS(SELECT 1 FROM public.clientes WHERE id=cli AND user_id=uid) THEN
  RAISE EXCEPTION ''RO35 ficha indisponível'' USING ERRCODE=''42501'';
 END IF;
 -- Perfil nominal observado em SQL60:1393-1395 + ambiguidade/inatividade35:489-491.
 SELECT count(*) INTO n FROM public.koletores WHERE user_id=uid;
 IF n>1 OR EXISTS(SELECT 1 FROM public.koletores WHERE user_id=uid AND
 (ativo IS DISTINCT FROM true OR perfil IS NULL OR perfil NOT IN(''koletor'',''admin'',''gerente''))) THEN
  RAISE EXCEPTION ''RO35 escopo de cobrador inválido/ambíguo'' USING ERRCODE=''55000'';
 END IF;
 SELECT CASE WHEN perfil=''koletor'' THEN id ELSE NULL END INTO collector FROM public.koletores WHERE user_id=uid;
 IF collector IS NOT NULL AND c.koletor_id IS DISTINCT FROM collector THEN RAISE EXCEPTION ''RO35 ficha indisponível'' USING ERRCODE=''42501''; END IF;
 SELECT * INTO o FROM public.multimodal_origens WHERE contrato_id=cid AND user_id=uid;
 IF NOT FOUND THEN RAISE EXCEPTION ''RO35 origem fora_do_recorte'' USING ERRCODE=''55000''; END IF;
 IF o.cliente_id IS DISTINCT FROM cli OR c.conta_caixa_id IS DISTINCT FROM o.conta_id
 OR c.koletor_id IS DISTINCT FROM o.koletor_id
 OR NOT EXISTS(SELECT 1 FROM public.contas_caixa WHERE id=o.conta_id AND user_id=uid AND ativo)
 OR (o.koletor_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.koletores WHERE id=o.koletor_id AND user_id=uid AND ativo))
 OR EXISTS(SELECT 1 FROM public.parcelas WHERE contrato_id=cid AND
 (user_id IS DISTINCT FROM uid OR cliente_id IS DISTINCT FROM cli OR conta_caixa_id IS DISTINCT FROM o.conta_id OR koletor_id IS DISTINCT FROM o.koletor_id))
 -- Inversa dos vínculos35:345-346 e60:639, sem cotação/saldo atuais.
 OR EXISTS(SELECT 1 FROM public.contrato_historico WHERE contrato_id=cid AND user_id IS DISTINCT FROM uid::text)
 OR EXISTS(SELECT 1 FROM public.transacoes_caixa t
  WHERE (t.conta_caixa_id=o.conta_id OR t.contrato_id=cid OR t.parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid))
  AND (t.user_id IS DISTINCT FROM uid
   OR NOT EXISTS(SELECT 1 FROM public.contas_caixa ac WHERE ac.id=t.conta_caixa_id AND ac.user_id=uid)
   OR (t.contrato_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.contratos co WHERE co.id=t.contrato_id AND co.user_id=uid))
   OR (t.parcela_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.parcelas p JOIN public.contratos co ON co.id=p.contrato_id
    WHERE p.id=t.parcela_id AND p.user_id=uid AND co.user_id=uid AND t.contrato_id=co.id))
   OR ((t.contrato_id=cid OR t.parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid)) AND t.conta_caixa_id IS DISTINCT FROM o.conta_id))) THEN
  RAISE EXCEPTION ''RO35 vínculo próprio incompleto'' USING ERRCODE=''42501'';
 END IF;
 IF pid IS NOT NULL THEN
  SELECT * INTO currentp FROM public.parcelas WHERE id=pid AND contrato_id=cid AND user_id=uid;
  IF NOT FOUND OR currentp.cliente_id IS DISTINCT FROM cli OR currentp.conta_caixa_id IS DISTINCT FROM o.conta_id
  OR currentp.koletor_id IS DISTINCT FROM o.koletor_id THEN RAISE EXCEPTION ''RO35 parcela indisponível'' USING ERRCODE=''42501''; END IF;
 END IF;
 -- Exclusões por proveniência explícita, NUNCA por nome/modalidade/status ou prefixo.
 -- Estas relações só são lidas para RECUSAR. Não prova famílias43/47/51/36/renovar.
 IF c.contrato_origem_id IS NOT NULL
 OR EXISTS(SELECT 1 FROM public.emprestimos_rpc_origens WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.legados_estados WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.multa36_origens WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.multimodal_renovacoes WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.reparcelamento43_cadeia WHERE cid IN(origem_id,sucessor_id))
 OR EXISTS(SELECT 1 FROM private47.cadeia WHERE cid IN(origem_id,sucessor_id))
 OR EXISTS(SELECT 1 FROM obrigacoes51.encerramentos WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM obrigacoes51.cancelamentos WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM obrigacoes51.adicionais WHERE parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid))
 OR EXISTS(SELECT 1 FROM inclusao52.adicionais WHERE parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid)) THEN
  RAISE EXCEPTION ''RO35 origem fora_do_recorte/ambígua'' USING ERRCODE=''55000'';
 END IF;
 SELECT * INTO op FROM public.multimodal_operacoes WHERE id=o.operacao_id AND user_id=uid;
 IF NOT FOUND THEN RAISE EXCEPTION ''RO35 origem sem journal próprio'' USING ERRCODE=''23514''; END IF;
 PERFORM comprovantes35_ro.journal35(uid,op,''multimodal_criar'');
 s:=op.auditoria->''depois'';
 PERFORM comprovantes35_ro.snapshot35(uid,cid,cli,o.conta_id,to_jsonb(o),s);
 IF op.auditoria->''antes'' IS DISTINCT FROM ''null''::jsonb
 OR o.regra IS DISTINCT FROM ''multimodal_v1'' OR o.numero_inicial NOT BETWEEN 1 AND 60
 OR op.payload->''clienteId'' IS DISTINCT FROM to_jsonb(cli) OR op.payload->''contaCaixaId'' IS DISTINCT FROM to_jsonb(o.conta_id)
 OR op.payload->''numeroParcelas'' IS DISTINCT FROM to_jsonb(o.numero_inicial)
 OR op.payload->''modalidade'' IS DISTINCT FROM to_jsonb(o.modalidade)
 OR op.payload->''tipoTaxa'' IS DISTINCT FROM to_jsonb(o.tipo_taxa)
 OR jsonb_array_length(s->''parcelas'')<>o.numero_inicial OR jsonb_array_length(s->''ledger'')<>1
 OR jsonb_array_length(s->''historico'')<>1 THEN RAISE EXCEPTION ''RO35 origem inicial incompleta'' USING ERRCODE=''23514''; END IF;
 -- Nenhuma parcela física própria adicional pode desaparecer do snapshot inicial.
 IF EXISTS(SELECT 1 FROM public.parcelas actual WHERE actual.contrato_id=cid
  AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->''parcelas'') initial WHERE initial->''id''=to_jsonb(actual.id))) THEN
  RAISE EXCEPTION ''RO35 parcela física fora origem inicial'' USING ERRCODE=''23514'';
 END IF;
 calc:=comprovantes35_ro.calcular35(o.modalidade,comprovantes35_ro.moeda(op.payload->''valorPrincipal''),comprovantes35_ro.moeda(op.payload->''taxaJuros''),o.numero_inicial);
 IF op.auditoria->''extra'' IS DISTINCT FROM calc THEN RAISE EXCEPTION ''RO35 cálculo inicial divergente'' USING ERRCODE=''23514''; END IF;
 hc:=s->''contrato''; stamp:=comprovantes35_ro.instante(hc->''createdAt''); today:=(stamp AT TIME ZONE ''America/Sao_Paulo'')::date;
 firstd:=comprovantes35_ro.dia(op.payload->''vencimentos''->0);
 -- Inversa integral dos defaults da rowshape35:129 e atribuições35:493-498.
 -- Campo físico novo/desconhecido não é aceito como default por catálogo runtime.
 expected:=jsonb_build_object(''id'',cid,''user_id'',uid,''cliente_id'',cli,''koletor_id'',o.koletor_id,
 ''modalidade'',o.modalidade,''tipo_taxa'',o.tipo_taxa,''valor_principal'',comprovantes35_ro.moeda(op.payload->''valorPrincipal''),
 ''taxa_juros'',comprovantes35_ro.moeda(op.payload->''taxaJuros''),''num_parcelas'',o.numero_inicial,''numero_parcelas'',o.numero_inicial,
 ''valor_parcela'',(calc->>''referencia'')::numeric,''total_contrato'',(calc->>''total'')::numeric,
 ''data_inicio'',comprovantes35_ro.dia(op.payload->''dataInicio''),''data_vencimento_primeira'',firstd,
 ''data_vencimento'',comprovantes35_ro.dia(op.payload->''vencimentos''->(o.numero_inicial-1)),
 ''dia_vencimento'',extract(day FROM firstd)::integer,''conta_caixa_id'',o.conta_id,
 ''descricao'',op.payload->''descricao'',''observacoes'',op.payload->''observacoes'',
 ''multa_atraso'',(op.payload->>''multaAtraso'')::numeric,''juros_mora_diario'',(op.payload->>''jurosMoraDiario'')::numeric,
 ''status'',''ativo'',''createdAt'',stamp,''updatedAt'',stamp,''contrato_origem_id'',NULL,
 ''contrato_assinado'',false,''contrato_url'',NULL,''etiquetas'',NULL);
 IF expected IS DISTINCT FROM hc OR op.concluida_em<stamp OR stamp<op.created_at
 OR hc->''contrato_origem_id'' IS DISTINCT FROM ''null''::jsonb
 OR (to_jsonb(c)-ARRAY[''status'',''updatedAt'']) IS DISTINCT FROM (hc-ARRAY[''status'',''updatedAt'']) THEN
  RAISE EXCEPTION ''RO35 origem/header inicial incoerente'' USING ERRCODE=''23514'';
 END IF;
 FOR p IN SELECT value FROM jsonb_array_elements(s->''parcelas'') LOOP
  i:=i+1;
  IF comprovantes35_ro.dia(op.payload->''vencimentos''->(i-1)) IS DISTINCT FROM comprovantes35_ro.data35(firstd,o.modalidade,i-1)
  OR (i>1 AND comprovantes35_ro.dia(op.payload->''vencimentos''->(i-1))<=comprovantes35_ro.dia(op.payload->''vencimentos''->(i-2))) THEN RAISE EXCEPTION ''RO35 agenda inicial divergente'' USING ERRCODE=''23514''; END IF;
  expected:=jsonb_build_object(''id'',comprovantes35_ro.id(p->''id''),''user_id'',uid,''contrato_id'',cid,''cliente_id'',cli,''koletor_id'',o.koletor_id,''conta_caixa_id'',o.conta_id,
  ''numero'',i,''numero_parcela'',i,''valor'',(calc->''linhas''->(i-1)->>''valor'')::numeric,''valor_original'',(calc->''linhas''->(i-1)->>''valor'')::numeric,
  ''valor_juros'',(calc->''linhas''->(i-1)->>''juros'')::numeric,''valor_pago'',0,''valor_multa'',0,''valor_desconto'',0,''saldo_residual'',0,
  ''data_vencimento'',op.payload->''vencimentos''->(i-1),''data_pagamento'',NULL,
  ''status'',CASE WHEN comprovantes35_ro.dia(op.payload->''vencimentos''->(i-1))<today THEN ''atrasada'' WHEN comprovantes35_ro.dia(op.payload->''vencimentos''->(i-1))=today THEN ''vencendo_hoje'' ELSE ''pendente'' END,
  ''createdAt'',stamp,''updatedAt'',stamp,''observacoes'',NULL,''multa_manual'',0,''multa_diaria_usada'',0);
  IF expected IS DISTINCT FROM p OR p->''multa_manual'' IS DISTINCT FROM ''0''::jsonb OR p->''multa_diaria_usada'' IS DISTINCT FROM ''0''::jsonb THEN RAISE EXCEPTION ''RO35 parcela inicial divergente'' USING ERRCODE=''23514''; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.parcelas actual WHERE actual.id=comprovantes35_ro.id(p->''id'') AND actual.contrato_id=cid AND actual.user_id=uid
  AND (to_jsonb(actual)-ARRAY[''status'',''valor_pago'',''valor_multa'',''multa_diaria_usada'',''saldo_residual'',''valor_desconto'',''data_pagamento'',''updatedAt'',''observacoes''])=
  (p-ARRAY[''status'',''valor_pago'',''valor_multa'',''multa_diaria_usada'',''saldo_residual'',''valor_desconto'',''data_pagamento'',''updatedAt'',''observacoes''])) THEN
   RAISE EXCEPTION ''RO35 identidade de parcela inicial alterada'' USING ERRCODE=''23514'';
  END IF;
  psids:=psids||jsonb_build_array(p->''id'');
 END LOOP;
 -- LEFT/seleção separada: perna faltante não desaparece por join interno.
 SELECT * INTO leg FROM public.multimodal_pernas WHERE operacao_id=op.id;
 IF NOT FOUND THEN RAISE EXCEPTION ''RO35 origem sem perna'' USING ERRCODE=''23514''; END IF;
 SELECT to_jsonb(tx) INTO t FROM public.transacoes_caixa tx WHERE id=leg.transacao_id;
 IF t IS NULL OR leg.snapshot IS DISTINCT FROM t OR leg.transacao_id IS DISTINCT FROM o.transacao_id
 OR s->''ledger'' IS DISTINCT FROM jsonb_build_array(t) THEN RAISE EXCEPTION ''RO35 perna inicial não exata'' USING ERRCODE=''23514''; END IF;
 expected:=jsonb_build_object(''id'',o.transacao_id,''user_id'',uid,''conta_caixa_id'',o.conta_id,''contrato_id'',cid,''parcela_id'',NULL,
 ''tipo'',''saida'',''categoria'',''emprestimo_liberado'',''valor'',comprovantes35_ro.moeda(op.payload->''valorPrincipal''),
 ''descricao'',''Criação multimodal ''||op.id::text,''data_transacao'',op.payload->''dataDesembolso'',''createdAt'',stamp);
 IF expected IS DISTINCT FROM t THEN RAISE EXCEPTION ''RO35 desembolso inicial divergente'' USING ERRCODE=''23514''; END IF;
 h:=s->''historico''->0;
 expected:=jsonb_build_object(''id'',(h->>''id'')::bigint,''user_id'',uid::text,''contrato_id'',cid,''tipo'',''criacao'',''descricao'',''Criação multimodal ''||op.id::text,
 ''valor_anterior'',NULL,''valor_novo'',(calc->>''total'')::numeric,''created_at'',stamp);
 IF expected IS DISTINCT FROM h OR h->''valor_anterior'' IS DISTINCT FROM ''null''::jsonb
 OR NOT EXISTS(SELECT 1 FROM public.contrato_historico actual WHERE actual.id=(h->>''id'')::bigint AND to_jsonb(actual)=h) THEN
  RAISE EXCEPTION ''RO35 histórico inicial divergente'' USING ERRCODE=''23514'';
 END IF;
 expected:=jsonb_build_object(''success'',true,''repetida'',false,''id'',cid,''operationId'',op.id,''parcelasIds'',psids,''transacaoCaixaId'',t->>''id'',
 ''valorParcela'',(calc->>''referencia'')::numeric(15,2)::text,''totalContrato'',(calc->>''total'')::numeric(15,2)::text,
 ''jurosTotal'',(calc->>''juros'')::numeric(15,2)::text,''numeroParcelas'',o.numero_inicial,''dataDesembolso'',op.payload->''dataDesembolso'',''vencimentos'',op.payload->''vencimentos'',
 ''status'',''ativo'',''regra'',''multimodal_v1'',''modalidade'',o.modalidade,''tipoTaxa'',o.tipo_taxa,''multaAtraso'',op.payload->''multaAtraso'',''jurosMoraDiario'',op.payload->''jurosMoraDiario'');
 IF op.resultado IS DISTINCT FROM expected THEN RAISE EXCEPTION ''RO35 resultado inicial não estrito'' USING ERRCODE=''23514''; END IF;
 IF pid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->''parcelas'') j WHERE j->''id''=to_jsonb(pid)) THEN RAISE EXCEPTION ''RO35 parcela fora origem inicial'' USING ERRCODE=''55000''; END IF;
 RETURN to_jsonb(o);
EXCEPTION WHEN SQLSTATE ''22023'' OR invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format OR datetime_field_overflow THEN
 RAISE EXCEPTION ''RO35 origem malformada'' USING ERRCODE=''23514'';
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='6a589befe680c199a14f5eba7dedb26656307a5c626f73b502ffae412ab74819' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.origem35(integer,integer,integer,integer)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.origem35(integer,integer,integer,integer)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.provar(integer,uuid,integer,integer,integer)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='uid integer, journal_id uuid, cid integer, pid integer, cli integer' AND pg_catalog.oidvectortypes(fp.proargtypes)='integer, uuid, integer, integer, integer' AND pg_catalog.pg_get_function_result(fp.oid)='jsonb' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
DECLARE origem jsonb; op public.multimodal_operacoes%ROWTYPE; leg public.multimodal_pernas%ROWTYPE;
 b jsonb; a jsonb; p jsonb; np jsonb; c jsonb; q jsonb; t jsonb; h jsonb; expected jsonb; ps jsonb;
 original jsonb; origin_op public.multimodal_operacoes%ROWTYPE; x jsonb; aid integer; txid integer; stamp timestamptz;
 val numeric; total numeric; fine numeric; mora numeric; paid numeric; residual numeric; st text; mode text; d date;
BEGIN
 -- Helper owner-only: exclusivamente chamado por executar, que verifica o selo
 -- completo uma vez ANTES de ler/provar/descobrir nesta RPC STABLE.
 -- Nenhuma role APP tem USAGE/EXECUTE deste helper; checks de cada prova intactos.
 IF journal_id IS NULL OR pid IS NULL OR pid<=0 THEN RAISE EXCEPTION ''RO35 referência inválida'' USING ERRCODE=''22023''; END IF;
 origem:=comprovantes35_ro.origem35(uid,cid,pid,cli); aid:=(origem->>''conta_id'')::integer;
 -- SOMENTE identidade do journal. chave NAO e consultada, projetada ou selecionada.
 SELECT * INTO op FROM public.multimodal_operacoes WHERE id=journal_id AND user_id=uid;
 IF NOT FOUND THEN
  RETURN jsonb_build_object(''version'',''comprovante_recebimento35_v1'',''status'',''sem_prova'',''familia'',''multimodal_receber'',
   ''journalOperationId'',journal_id,''contratoId'',cid,''parcelaId'',pid,''clienteId'',cli,''reason'',''operacao_nao_localizada_no_escopo'');
 END IF;
 PERFORM comprovantes35_ro.journal35(uid,op,''multimodal_receber'');
 IF op.payload->''contratoId'' IS DISTINCT FROM to_jsonb(cid) OR op.payload->''parcelaId'' IS DISTINCT FROM to_jsonb(pid) THEN
  RAISE EXCEPTION ''RO35 referência/journal divergente'' USING ERRCODE=''23514'';
 END IF;
 b:=op.auditoria->''antes''; a:=op.auditoria->''depois''; q:=op.auditoria->''extra'';
 PERFORM comprovantes35_ro.snapshot35(uid,cid,cli,aid,origem,b);
 PERFORM comprovantes35_ro.snapshot35(uid,cid,cli,aid,origem,a);
 SELECT value INTO STRICT p FROM jsonb_array_elements(b->''parcelas'') WHERE value->''id''=to_jsonb(pid);
 SELECT value INTO STRICT np FROM jsonb_array_elements(a->''parcelas'') WHERE value->''id''=to_jsonb(pid);
 c:=b->''contrato'';
 IF c->>''status'' IS NULL OR c->>''status'' NOT IN(''ativo'',''quitado'')
 OR p->>''status'' IS NULL OR p->>''status'' NOT IN(''pendente'',''atrasada'',''vencendo_hoje'',''parcial'') THEN
  RAISE EXCEPTION ''RO35 transição histórica fora recebimento35'' USING ERRCODE=''23514'';
 END IF;
 -- Identidade da parcela inicial em ambos snapshots; nao usa valor_pago/status atuais.
 SELECT * INTO STRICT origin_op FROM public.multimodal_operacoes WHERE id=(origem->>''operacao_id'')::uuid AND user_id=uid;
 SELECT value INTO STRICT original FROM jsonb_array_elements(origin_op.auditoria->''depois''->''parcelas'') WHERE value->''id''=to_jsonb(pid);
 IF (p-ARRAY[''status'',''valor_pago'',''valor_multa'',''multa_diaria_usada'',''saldo_residual'',''valor_desconto'',''data_pagamento'',''observacoes'',''updatedAt'']) IS DISTINCT FROM
 (original-ARRAY[''status'',''valor_pago'',''valor_multa'',''multa_diaria_usada'',''saldo_residual'',''valor_desconto'',''data_pagamento'',''observacoes'',''updatedAt''])
 OR (c-ARRAY[''status'',''updatedAt'']) IS DISTINCT FROM ((origin_op.auditoria->''depois''->''contrato'')-ARRAY[''status'',''updatedAt'']) THEN
  RAISE EXCEPTION ''RO35 snapshots históricos não correspondem à origem'' USING ERRCODE=''23514'';
 END IF;
 IF jsonb_array_length(b->''parcelas'')<>jsonb_array_length(origin_op.auditoria->''depois''->''parcelas'') THEN
  RAISE EXCEPTION ''RO35 quantidade histórica de parcelas fora origem'' USING ERRCODE=''23514'';
 END IF;
 FOR x IN SELECT value FROM jsonb_array_elements(b->''parcelas'') LOOP
  IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(origin_op.auditoria->''depois''->''parcelas'') initial
   WHERE initial->''id''=x->''id'' AND
   (initial-ARRAY[''status'',''valor_pago'',''valor_multa'',''multa_diaria_usada'',''saldo_residual'',''valor_desconto'',''data_pagamento'',''observacoes'',''updatedAt''])=
   (x-ARRAY[''status'',''valor_pago'',''valor_multa'',''multa_diaria_usada'',''saldo_residual'',''valor_desconto'',''data_pagamento'',''observacoes'',''updatedAt''])) THEN
   RAISE EXCEPTION ''RO35 identidade de parcela histórica fora origem'' USING ERRCODE=''23514'';
  END IF;
 END LOOP;
 val:=comprovantes35_ro.moeda(op.payload->''valorRecebido''); total:=comprovantes35_ro.moeda(op.payload->''totalExigido'');
 d:=comprovantes35_ro.dia(op.payload->''dataPagamento''); mode:=op.payload->>''modo'';
 PERFORM comprovantes35_ro.chaves(q,ARRAY[''elegivel'',''contratoId'',''parcelaId'',''contaCaixaId'',''totalExigido'',''multa'',''mora'',''jurosEmbutidos'',''valorPagoAcumulado'',''dataPagamento'',''vencimento'',''status'',''estadoHash'',''regra'']);
 fine:=comprovantes35_ro.moeda(q->''multa''); mora:=comprovantes35_ro.moeda(q->''mora'');
 -- Cotacao SELADA, nao chamada nem recalculada com a parcela atual/hoje.
 expected:=jsonb_build_object(''elegivel'',true,''contratoId'',cid,''parcelaId'',pid,''contaCaixaId'',aid,
 ''totalExigido'',op.payload->''totalExigido'',''multa'',q->''multa'',''mora'',q->''mora'',
 ''jurosEmbutidos'',comprovantes35_ro.numero(p->''valor_juros'')::numeric(15,2)::text,
 ''valorPagoAcumulado'',comprovantes35_ro.numero(p->''valor_pago'')::numeric(15,2)::text,
 ''dataPagamento'',d,''vencimento'',comprovantes35_ro.dia(p->''data_vencimento''),''status'',p->>''status'',
 ''estadoHash'',encode(extensions.digest(b::text,''sha256''),''hex''),''regra'',''recebimento_multimodal_brt_v1'');
 IF q IS DISTINCT FROM expected OR q->''estadoHash'' IS DISTINCT FROM op.payload->''estadoHash''
 OR val<=0 OR total<=0 OR (mode=''integral'' AND val<>total) OR (mode=''parcial'' AND val>=total)
 OR comprovantes35_ro.numero(p->''valor_desconto'')<>0 THEN RAISE EXCEPTION ''RO35 cotação histórica/valor/modo divergentes'' USING ERRCODE=''23514''; END IF;
 IF p->>''status''=''parcial'' THEN
  IF comprovantes35_ro.numero(p->''valor_pago'')<=0 OR total IS DISTINCT FROM comprovantes35_ro.numero(p->''saldo_residual'')
  OR fine IS DISTINCT FROM comprovantes35_ro.numero(p->''valor_multa'') OR mora IS DISTINCT FROM comprovantes35_ro.numero(p->''multa_diaria_usada'')
  OR total IS DISTINCT FROM comprovantes35_ro.numero(p->''valor_original'')+fine+mora-comprovantes35_ro.numero(p->''valor_pago'') THEN
   RAISE EXCEPTION ''RO35 residual histórico inconsistente'' USING ERRCODE=''23514'';
  END IF;
 ELSE
  IF comprovantes35_ro.numero(p->''valor_pago'')<>0 OR total IS DISTINCT FROM comprovantes35_ro.numero(p->''valor_original'')+fine+mora THEN
   RAISE EXCEPTION ''RO35 total histórico inconsistente'' USING ERRCODE=''23514'';
  END IF;
  -- Inversa pura dos encargos60:703-705 / cotacao35:535-542.
  -- Usa a DATE de extra/payload já igual, nunca cotacao atual, timestamp ou hoje.
  IF fine IS DISTINCT FROM (CASE WHEN d>comprovantes35_ro.dia(p->''data_vencimento'')
   THEN round(comprovantes35_ro.numero(p->''valor_original'')*(c->>''multa_atraso'')::numeric/100,2) ELSE 0 END)
  OR mora IS DISTINCT FROM round(comprovantes35_ro.numero(p->''valor_original'')*
   (c->>''juros_mora_diario'')::numeric/100*greatest(0,d-comprovantes35_ro.dia(p->''data_vencimento'')),2) THEN
   RAISE EXCEPTION ''RO35 equação histórica de encargos divergente'' USING ERRCODE=''23514'';
  END IF;
 END IF;
 residual:=total-val; paid:=comprovantes35_ro.numero(p->''valor_pago'')+val;
 IF NOT comprovantes35_ro.moeda35(paid) OR NOT comprovantes35_ro.moeda35(residual) THEN RAISE EXCEPTION ''RO35 soma/residual fora faixa35'' USING ERRCODE=''23514''; END IF;
 stamp:=comprovantes35_ro.instante(a->''contrato''->''updatedAt'');
 -- SQL35:596,600,643 e SQL60:711-714 vinculam DATE histórica ao instante histórico BRT.
 -- NÃO usa hoje nem substitui a DATE do DTO por timestamp.
 IF op.concluida_em<stamp OR stamp<op.created_at
 OR stamp<comprovantes35_ro.instante(b->''contrato''->''updatedAt'')
 OR stamp<comprovantes35_ro.instante(p->''updatedAt'')
 OR (stamp AT TIME ZONE ''America/Sao_Paulo'')::date IS DISTINCT FROM d THEN
  RAISE EXCEPTION ''RO35 selagem temporal/civil inválida'' USING ERRCODE=''23514'';
 END IF;
 -- DATE do recibo permanece d do payload/resultado/perna. stamp nao a substitui.
 expected:=p||jsonb_build_object(''valor_pago'',paid,''valor_multa'',fine,''multa_diaria_usada'',mora,''saldo_residual'',residual,
 ''valor_desconto'',0,''data_pagamento'',d,''status'',CASE WHEN residual=0 THEN ''paga'' ELSE ''parcial'' END,''updatedAt'',stamp,
 ''observacoes'',op.payload->''observacoes'');
 IF np IS DISTINCT FROM expected OR comprovantes35_ro.numero(np->''valor_pago'')-comprovantes35_ro.numero(p->''valor_pago'')<>val THEN
  RAISE EXCEPTION ''RO35 delta de parcela histórico não exato'' USING ERRCODE=''23514'';
 END IF;
 SELECT jsonb_agg(CASE WHEN j->''id''=to_jsonb(pid) THEN np ELSE j END ORDER BY (j->>''id'')::integer) INTO ps FROM jsonb_array_elements(b->''parcelas'') j;
 st:=CASE WHEN NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ps) j WHERE j->>''status''<>''paga'') THEN ''quitado'' ELSE ''ativo'' END;
 IF a->''contrato'' IS DISTINCT FROM c||jsonb_build_object(''status'',st,''updatedAt'',stamp) THEN RAISE EXCEPTION ''RO35 delta de contrato histórico não exato'' USING ERRCODE=''23514''; END IF;
 SELECT * INTO leg FROM public.multimodal_pernas WHERE operacao_id=journal_id;
 IF NOT FOUND THEN RAISE EXCEPTION ''RO35 journal sem perna'' USING ERRCODE=''23514''; END IF;
 SELECT to_jsonb(tx) INTO t FROM public.transacoes_caixa tx WHERE id=leg.transacao_id;
 IF t IS NULL OR leg.snapshot IS DISTINCT FROM t THEN RAISE EXCEPTION ''RO35 perna física inteira divergente'' USING ERRCODE=''23514''; END IF;
 txid:=comprovantes35_ro.id(t->''id'');
 IF txid IS DISTINCT FROM leg.transacao_id THEN RAISE EXCEPTION ''RO35 ID físico divergente'' USING ERRCODE=''23514''; END IF;
 expected:=jsonb_build_object(''id'',txid,''conta_caixa_id'',aid,''tipo'',''entrada'',''categoria'',''pagamento_parcela'',
 ''descricao'',''Recebimento multimodal ''||journal_id::text,''valor'',val,''data_transacao'',d,''contrato_id'',cid,''parcela_id'',pid,''createdAt'',stamp,''user_id'',uid);
 -- Igualdade inteira, inclusive timestamps e campos extras, nunca jsonb subset.
 IF t IS DISTINCT FROM expected
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(b->''ledger'') j WHERE j->''id''=to_jsonb(txid))
 OR (SELECT count(*) FROM jsonb_array_elements(a->''ledger'') j WHERE j->''id''=to_jsonb(txid))<>1
 OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(a->''ledger'') j WHERE j=t) THEN
  RAISE EXCEPTION ''RO35 perna histórica não única/exata'' USING ERRCODE=''23514'';
 END IF;
 -- Prefixo físico existente permanece exato; append posterior é permitido.
 FOR x IN SELECT value FROM jsonb_array_elements(b->''ledger'') LOOP
  IF NOT EXISTS(SELECT 1 FROM public.transacoes_caixa actual WHERE actual.id=comprovantes35_ro.id(x->''id'') AND to_jsonb(actual)=x) THEN
   RAISE EXCEPTION ''RO35 ledger histórico alterado'' USING ERRCODE=''23514'';
  END IF;
 END LOOP;
 -- O prefixo do histórico, assim como o ledger, tem testemunho físico inteiro.
 FOR x IN SELECT value FROM jsonb_array_elements(b->''historico'') LOOP
  IF NOT EXISTS(SELECT 1 FROM public.contrato_historico actual WHERE actual.id=(x->>''id'')::bigint AND to_jsonb(actual)=x) THEN
   RAISE EXCEPTION ''RO35 prefixo histórico alterado/ausente'' USING ERRCODE=''23514'';
  END IF;
 END LOOP;
 IF jsonb_array_length(a->''historico'')<>jsonb_array_length(b->''historico'')+1 THEN RAISE EXCEPTION ''RO35 delta de histórico inválido'' USING ERRCODE=''23514''; END IF;
 h:=a->''historico''->jsonb_array_length(b->''historico'');
 expected:=jsonb_build_object(''id'',(h->>''id'')::bigint,''contrato_id'',cid,''user_id'',uid::text,''tipo'',''pagamento'',
 ''descricao'',''Recebimento multimodal ''||journal_id::text,''valor_anterior'',paid-val,''valor_novo'',paid,''created_at'',stamp);
 IF h IS DISTINCT FROM expected OR NOT EXISTS(SELECT 1 FROM public.contrato_historico actual WHERE actual.id=(h->>''id'')::bigint AND to_jsonb(actual)=h) THEN
  RAISE EXCEPTION ''RO35 evento histórico não exato'' USING ERRCODE=''23514'';
 END IF;
 -- Inversa RO da transição35:582-644. Exatamente parcela, header, uma perna e evento.
 expected:=jsonb_set(jsonb_set(jsonb_set(jsonb_set(b,''{parcelas}'',ps),''{contrato}'',c||jsonb_build_object(''status'',st,''updatedAt'',stamp)),
 ''{ledger}'',b->''ledger''||jsonb_build_array(t)),''{historico}'',b->''historico''||jsonb_build_array(h));
 IF a IS DISTINCT FROM expected THEN RAISE EXCEPTION ''RO35 delta integral da auditoria divergente'' USING ERRCODE=''23514''; END IF;
 expected:=jsonb_build_object(''success'',true,''repetida'',false,''operationId'',journal_id,''contratoId'',cid,''parcelaId'',pid,
 ''transacaoCaixaId'',txid::text,''contaCaixaId'',aid,''valorRecebido'',op.payload->''valorRecebido'',''totalExigido'',op.payload->''totalExigido'',
 ''saldoResidual'',residual::numeric(15,2)::text,''valorPagoAcumulado'',paid::numeric(15,2)::text,''dataPagamento'',d,
 ''status'',CASE WHEN residual=0 THEN ''paga'' ELSE ''parcial'' END,''contratoStatus'',st,''regra'',''recebimento_multimodal_brt_v1'');
 IF op.resultado IS DISTINCT FROM expected THEN RAISE EXCEPTION ''RO35 resultado histórico não estrito/exato'' USING ERRCODE=''23514''; END IF;
 RETURN jsonb_build_object(''version'',''comprovante_recebimento35_v1'',''status'',''comprovado'',''familia'',''multimodal_receber'',
 ''journalOperationId'',journal_id,''contratoId'',cid,''parcelaId'',pid,''clienteId'',cli,''transacaoCaixaId'',txid::text,
 ''contaCaixaId'',aid,''modo'',mode,''valorRecebido'',op.payload->''valorRecebido'',''dataPagamento'',op.payload->''dataPagamento'');
EXCEPTION WHEN SQLSTATE ''22023'' OR no_data_found OR too_many_rows OR invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format OR datetime_field_overflow THEN
 RAISE EXCEPTION ''RO35 prova histórica malformada'' USING ERRCODE=''23514'';
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='ea97059de6ff14064866d7e03bc9337e2c5244b0b4114262b4715a7d692eeb0e' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.provar(integer,uuid,integer,integer,integer)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.provar(integer,uuid,integer,integer,integer)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.executar(integer,jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='uid integer, r jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='integer, jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='jsonb' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
DECLARE cid integer; pid integer; cli integer; jid uuid; origem jsonb; anchor public.multimodal_operacoes%ROWTYPE;
 cur jsonb; after_time timestamptz; after_id uuid; page_no integer:=1; item jsonb; items jsonb:=''[]'';
 candidate record; proof jsonb; nr integer:=0; has_more boolean:=false; last_time timestamptz; last_id uuid;
 next_cur jsonb:=''null''; sentinel jsonb:=''null''; seen_tx text[]:=''{}'';
BEGIN
 PERFORM comprovantes35_ro.verificar();
 IF uid IS NULL OR uid<=0 THEN RAISE EXCEPTION ''RO35 owner real inválido'' USING ERRCODE=''22023''; END IF;
 IF jsonb_typeof(r) IS DISTINCT FROM ''object'' OR r->''familia'' IS DISTINCT FROM ''"multimodal_receber"''::jsonb THEN
  RAISE EXCEPTION ''RO35 request fechado/família inválidos'' USING ERRCODE=''22023'';
 END IF;
 IF r->''acao''=''"ler"''::jsonb THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY[''acao'',''familia'',''journalOperationId'',''contratoId'',''parcelaId'',''clienteId'']);
  cid:=comprovantes35_ro.id(r->''contratoId''); pid:=comprovantes35_ro.id(r->''parcelaId''); cli:=comprovantes35_ro.id(r->''clienteId'');
  jid:=comprovantes35_ro.uuid(r->''journalOperationId'');
  RETURN comprovantes35_ro.provar(uid,jid,cid,pid,cli);
 ELSIF r->''acao''=''"descobrir"''::jsonb THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY[''acao'',''familia'',''contratoId'',''parcelaId'',''clienteId'',''pageSize'',''cursor'']);
  cid:=comprovantes35_ro.id(r->''contratoId''); cli:=comprovantes35_ro.id(r->''clienteId'');
  IF r->''parcelaId'' IS DISTINCT FROM ''null''::jsonb THEN pid:=comprovantes35_ro.id(r->''parcelaId''); END IF;
  IF r->''pageSize'' IS DISTINCT FROM ''20''::jsonb THEN RAISE EXCEPTION ''RO35 pageSize obrigatório20'' USING ERRCODE=''22023''; END IF;
  origem:=comprovantes35_ro.origem35(uid,cid,pid,cli);
  cur:=r->''cursor'';
  IF cur IS DISTINCT FROM ''null''::jsonb THEN
   PERFORM comprovantes35_ro.chaves(cur,ARRAY[''afterCreatedAt'',''afterJournalOperationId'',''page'']);
   page_no:=comprovantes35_ro.id(cur->''page'');
   IF page_no NOT BETWEEN 1 AND 9 OR jsonb_typeof(cur->''afterCreatedAt'') IS DISTINCT FROM ''string''
   OR coalesce(cur->>''afterCreatedAt'','''') !~ ''^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'' THEN
    RAISE EXCEPTION ''RO35 cursor inválido'' USING ERRCODE=''22023'';
   END IF;
   after_id:=comprovantes35_ro.uuid(cur->''afterJournalOperationId'');
   BEGIN after_time:=(cur->>''afterCreatedAt'')::timestamptz;
   EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN RAISE EXCEPTION ''RO35 cursor inválido'' USING ERRCODE=''22023''; END;
   IF comprovantes35_ro.cursor_texto(after_time) IS DISTINCT FROM cur->>''afterCreatedAt'' THEN RAISE EXCEPTION ''RO35 cursor não canônico'' USING ERRCODE=''22023''; END IF;
   SELECT * INTO anchor FROM public.multimodal_operacoes WHERE id=after_id AND user_id=uid;
   IF NOT FOUND OR anchor.family IS DISTINCT FROM ''multimodal_receber'' OR anchor.created_at IS DISTINCT FROM after_time
   OR anchor.payload->''contratoId'' IS DISTINCT FROM to_jsonb(cid)
   OR (pid IS NOT NULL AND anchor.payload->''parcelaId'' IS DISTINCT FROM to_jsonb(pid)) THEN
    RAISE EXCEPTION ''RO35 âncora fora ficha/filtro'' USING ERRCODE=''22023'';
   END IF;
   BEGIN
    proof:=comprovantes35_ro.provar(uid,after_id,cid,comprovantes35_ro.id(anchor.payload->''parcelaId''),cli);
    IF proof->''status'' IS DISTINCT FROM ''"comprovado"''::jsonb THEN RAISE EXCEPTION ''RO35 âncora inválida'' USING ERRCODE=''22023''; END IF;
   EXCEPTION WHEN SQLSTATE ''23514'' THEN RAISE EXCEPTION ''RO35 âncora inválida'' USING ERRCODE=''22023''; END;
   page_no:=page_no+1;
  END IF;
  -- OR de referencias, inclusive perna ausente/fisica ou snapshot divergente.
  -- Nao filtrar resultado IS NOT NULL: candidato incompleto deve falhar a página.
  -- A disjunção da ficha e da parcela é deliberada: se qualquer fonte contradiz
  -- outra, provar rejeita; nunca escolhe a referencia favorável silenciosamente.
  FOR candidate IN
   SELECT o.id,o.created_at,o.payload
   FROM public.multimodal_operacoes o
   WHERE o.user_id=uid AND o.family=''multimodal_receber''
    AND (o.request->>''contratoId''=cid::text OR o.payload->>''contratoId''=cid::text OR o.resultado->>''contratoId''=cid::text
     OR EXISTS(SELECT 1 FROM public.multimodal_pernas l LEFT JOIN public.transacoes_caixa t ON t.id=l.transacao_id WHERE l.operacao_id=o.id
      AND (l.snapshot->>''contrato_id''=cid::text OR t.contrato_id=cid)))
    AND (pid IS NULL OR o.request->>''parcelaId''=pid::text OR o.payload->>''parcelaId''=pid::text OR o.resultado->>''parcelaId''=pid::text
     OR EXISTS(SELECT 1 FROM public.multimodal_pernas l LEFT JOIN public.transacoes_caixa t ON t.id=l.transacao_id WHERE l.operacao_id=o.id
      AND (l.snapshot->>''parcela_id''=pid::text OR t.parcela_id=pid)))
    AND (after_id IS NULL OR (o.created_at,o.id)>(after_time,after_id))
   ORDER BY o.created_at,o.id LIMIT 21
  LOOP
   nr:=nr+1;
   BEGIN
    proof:=comprovantes35_ro.provar(uid,candidate.id,cid,CASE WHEN pid IS NULL THEN comprovantes35_ro.id(candidate.payload->''parcelaId'') ELSE pid END,cli);
   EXCEPTION WHEN SQLSTATE ''22023'' THEN RAISE EXCEPTION ''RO35 candidato malformado'' USING ERRCODE=''23514''; END;
   IF proof->''status'' IS DISTINCT FROM ''"comprovado"''::jsonb
   OR (last_id IS NOT NULL AND (candidate.created_at,candidate.id)<=(last_time,last_id)) THEN
    RAISE EXCEPTION ''RO35 página/sentinela inválida'' USING ERRCODE=''23514'';
   END IF;
   -- DTO SQL estrito backend132-149: TODOS os21 candidatos são provados.
   item:=(proof-ARRAY[''version'',''status'',''familia''])||jsonb_build_object(''createdAt'',comprovantes35_ro.cursor_texto(candidate.created_at));
   IF item->>''transacaoCaixaId''=ANY(seen_tx) THEN RAISE EXCEPTION ''RO35 transação repetida na página/sentinela'' USING ERRCODE=''23514''; END IF;
   seen_tx:=array_append(seen_tx,item->>''transacaoCaixaId'');
   IF nr=21 THEN has_more:=true; sentinel:=item; ELSE
    items:=items||jsonb_build_array(item); last_time:=candidate.created_at; last_id:=candidate.id;
   END IF;
  END LOOP;
  IF has_more AND page_no<10 THEN
   next_cur:=jsonb_build_object(''afterCreatedAt'',comprovantes35_ro.cursor_texto(last_time),''afterJournalOperationId'',last_id,''page'',page_no);
  END IF;
  RETURN jsonb_build_object(''version'',''descoberta_comprovante35_v1'',''status'',''pagina'',''familia'',''multimodal_receber'',
   ''contratoId'',cid,''clienteId'',cli,''parcelaId'',pid,''pageSize'',20,''page'',page_no,
   ''hasMore'',has_more,''items'',items,''sentinel'',sentinel,''nextCursor'',next_cur,
   ''continuation'',CASE WHEN NOT has_more THEN ''fim'' WHEN page_no=10 THEN ''limite'' ELSE ''proxima'' END);
 ELSE RAISE EXCEPTION ''RO35 ação desconhecida'' USING ERRCODE=''22023''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='c061bce14c08a80d48605ce1cee4e8d99c5a5839a2b3205ea8c10c9887ef270d' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.executar(integer,jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.executar(integer,jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='p_user_id integer, p_request jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='integer, jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='jsonb' AND fp.lanname='sql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
 SELECT comprovantes35_ro.executar(p_user_id,p_request);
' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='de86bd77c3220049bd5e3f28c040bb7d44aa43195b4e80c5e398d60122360aa3' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.rpc_comprovantes35_ro(integer,jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false],["service_role","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.rpc_comprovantes35_ro(integer,jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.catalogo()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='jsonb' AND fp.lanname='sql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
 WITH RECURSIVE rels AS (
  SELECT c.oid FROM pg_class c WHERE c.relnamespace=''comprovantes35_ro''::regnamespace
  OR c.oid IN(SELECT to_regclass(x) FROM unnest(ARRAY[
   ''public.users'',''public.clientes'',''public.koletores'',''public.contas_caixa'',''public.contratos'',''public.parcelas'',
   ''public.transacoes_caixa'',''public.contrato_historico'',''public.multimodal_origens'',''public.multimodal_operacoes'',''public.multimodal_pernas'',
   ''public.multimodal_renovacoes'',''public.emprestimos_rpc_origens'',''public.legados_estados'',''public.multa36_origens'',
   ''public.reparcelamento43_cadeia'',''private47.cadeia'',''obrigacoes51.encerramentos'',''obrigacoes51.cancelamentos'',
   ''obrigacoes51.adicionais'',''inclusao52.adicionais'']) x)
 ), roots AS (
  SELECT p.oid FROM pg_proc p WHERE p.pronamespace=''comprovantes35_ro''::regnamespace
  OR p.oid=to_regprocedure(''public.rpc_comprovantes35_ro(integer,jsonb)'')
  OR p.oid=to_regprocedure(''extensions.digest(text,text)'')
  OR p.oid IN(SELECT tgfoid FROM pg_trigger WHERE tgrelid IN(SELECT oid FROM rels))
 ), funcs(oid) AS (
  SELECT oid FROM roots UNION
  SELECT d.refobjid FROM funcs f JOIN pg_depend d ON d.classid=''pg_proc''::regclass AND d.objid=f.oid
   AND d.refclassid=''pg_proc''::regclass
 ), objects(classid,objid) AS (
  SELECT ''pg_proc''::regclass::oid,oid FROM funcs UNION SELECT ''pg_class''::regclass::oid,oid FROM rels
  UNION SELECT ''pg_trigger''::regclass::oid,oid FROM pg_trigger WHERE tgrelid IN(SELECT oid FROM rels)
  UNION SELECT ''pg_constraint''::regclass::oid,oid FROM pg_constraint WHERE conrelid IN(SELECT oid FROM rels)
  UNION SELECT ''pg_attrdef''::regclass::oid,oid FROM pg_attrdef WHERE adrelid IN(SELECT oid FROM rels)
  UNION SELECT ''pg_policy''::regclass::oid,oid FROM pg_policy WHERE polrelid IN(SELECT oid FROM rels)
  UNION SELECT ''pg_namespace''::regclass::oid,oid FROM pg_namespace WHERE nspname IN(''comprovantes35_ro'',''public'',''extensions'',''private47'',''obrigacoes51'',''inclusao52'')
  UNION SELECT ''pg_type''::regclass::oid,oid FROM pg_type WHERE typnamespace=''comprovantes35_ro''::regnamespace
    OR oid IN(SELECT atttypid FROM pg_attribute WHERE attrelid IN(SELECT oid FROM rels))
 )
 SELECT jsonb_build_object(
 ''functions'',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.oid IN(SELECT oid FROM funcs)),
 ''namespaces'',(SELECT jsonb_agg(to_jsonb(n) ORDER BY oid) FROM pg_namespace n WHERE nspname IN(''comprovantes35_ro'',''public'',''extensions'',''private47'',''obrigacoes51'',''inclusao52'')),
 ''relations'',(SELECT jsonb_agg(to_jsonb(c)-ARRAY[''relpages'',''reltuples'',''relallvisible'',''relallfrozen'',''relfrozenxid'',''relminmxid''] ORDER BY c.oid) FROM pg_class c WHERE c.oid IN(SELECT oid FROM rels)),
 ''attributes'',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid IN(SELECT oid FROM rels)),
 ''constraints'',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE conrelid IN(SELECT oid FROM rels) OR connamespace=''comprovantes35_ro''::regnamespace),
 ''policies'',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p WHERE polrelid IN(SELECT oid FROM rels)),
 ''triggers'',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t WHERE tgrelid IN(SELECT oid FROM rels)),
 ''indexes'',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(i),pg_get_indexdef(i.indexrelid),to_jsonb(c)-ARRAY[''relpages'',''reltuples'',''relallvisible'',''relallfrozen'',''relfrozenxid'',''relminmxid'']) ORDER BY i.indexrelid) FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid WHERE i.indrelid IN(SELECT oid FROM rels)),
 ''types'',(SELECT jsonb_agg(to_jsonb(t) ORDER BY t.oid) FROM pg_type t WHERE typnamespace=''comprovantes35_ro''::regnamespace OR oid IN(SELECT atttypid FROM pg_attribute WHERE attrelid IN(SELECT oid FROM rels))),
 ''collations'',(SELECT jsonb_agg(to_jsonb(c) ORDER BY c.oid) FROM pg_collation c WHERE c.oid IN(SELECT attcollation FROM pg_attribute WHERE attrelid IN(SELECT oid FROM rels))),
 ''extension'',(SELECT jsonb_agg(to_jsonb(e) ORDER BY e.oid) FROM pg_extension e WHERE e.extname=''pgcrypto''),
 ''roles'',(SELECT jsonb_agg(to_jsonb(r) ORDER BY r.oid) FROM pg_roles r),
 ''memberships'',(SELECT jsonb_agg(to_jsonb(m) ORDER BY m.roleid,m.member,m.grantor) FROM pg_auth_members m),
 ''defaultacl'',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.oid) FROM pg_default_acl d WHERE d.defaclnamespace IN(SELECT oid FROM pg_namespace WHERE nspname IN(''comprovantes35_ro'',''public'',''extensions'',''private47'',''obrigacoes51'',''inclusao52'')) OR d.defaclnamespace=0),
 ''dependencies'',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.classid,d.objid,d.objsubid,d.refclassid,d.refobjid,d.refobjsubid,d.deptype) FROM pg_depend d WHERE EXISTS(SELECT 1 FROM objects o WHERE (o.classid,o.objid)=(d.classid,d.objid) OR (o.classid,o.objid)=(d.refclassid,d.refobjid))),
 ''sharedDependencies'',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.dbid,d.classid,d.objid,d.objsubid,d.refclassid,d.refobjid,d.deptype) FROM pg_shdepend d WHERE d.dbid=(SELECT oid FROM pg_database WHERE datname=current_database()) AND EXISTS(SELECT 1 FROM objects o WHERE (o.classid,o.objid)=(d.classid,d.objid))),
 ''settings'',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.setdatabase,d.setrole) FROM pg_db_role_setting d),
 ''database'',(SELECT jsonb_build_array(oid,datname,datdba,encoding,datlocprovider,datcollate,datctype,datlocale,datcollversion,datacl) FROM pg_database WHERE datname=current_database()),
 ''serverVersion'',current_setting(''server_version_num''));
' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='65b8ab7c7fa662af6a6e3741805bb810e8a1dcf77bf2379e36838ddcf0bc052a' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.catalogo()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.catalogo()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.metadata()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='text' AND fp.lanname='sql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
 SELECT encode(extensions.digest(comprovantes35_ro.catalogo()::text,''sha256''),''hex'');
' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='568d1f7acfb99e049c27082a73bad0c28bd7a591351cb28edd211e458d00589a' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.metadata()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.metadata()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('comprovantes35_ro.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp","TimeZone=UTC","DateStyle=ISO,YMD"]'::jsonb AND fp.prosrc='
DECLARE m comprovantes35_ro.manifesto%ROWTYPE; owner_id oid; svc oid; p record; n record;
BEGIN
 IF current_setting(''server_version_num'')::integer/10000<>17 OR current_setting(''transaction_isolation'')<>''read committed'' THEN
  RAISE EXCEPTION ''RO35 perfil PG17/Read Committed obrigatório'' USING ERRCODE=''55000'';
 END IF;
 SELECT oid INTO owner_id FROM pg_roles WHERE rolname=''postgres'';
 SELECT oid INTO svc FROM pg_roles WHERE rolname=''service_role'';
 SELECT * INTO m FROM comprovantes35_ro.manifesto WHERE id=1;
 IF NOT FOUND OR m.certified IS DISTINCT FROM true OR m.assinatura IS DISTINCT FROM comprovantes35_ro.metadata()
 OR m.fonte->>''moduleSignature'' IS DISTINCT FROM m.assinatura THEN
  RAISE EXCEPTION ''RO35 guarda ausente/NOT_CERTIFIED/drift'' USING ERRCODE=''55000'';
 END IF;
 SELECT * INTO n FROM pg_namespace WHERE nspname=''comprovantes35_ro'';
 IF n.nspowner IS DISTINCT FROM owner_id OR EXISTS(SELECT 1 FROM aclexplode(coalesce(n.nspacl,acldefault(''n'',n.nspowner))) a WHERE a.grantee<>owner_id) THEN
  RAISE EXCEPTION ''RO35 schema aberto/owner desconhecido'' USING ERRCODE=''55000'';
 END IF;
 IF (SELECT count(*) FROM pg_class WHERE relnamespace=n.oid AND relkind=''r'')<>1
 OR EXISTS(SELECT 1 FROM pg_class c WHERE c.relnamespace=n.oid AND c.relkind=''r'' AND
 (c.relowner<>owner_id OR NOT c.relrowsecurity OR c.relforcerowsecurity
 OR EXISTS(SELECT 1 FROM pg_policy WHERE polrelid=c.oid)
 OR EXISTS(SELECT 1 FROM aclexplode(coalesce(c.relacl,acldefault(''r'',c.relowner))) a WHERE a.grantee<>owner_id)
 OR EXISTS(SELECT 1 FROM pg_attribute z,LATERAL aclexplode(z.attacl) a WHERE z.attrelid=c.oid AND a.grantee<>owner_id))) THEN
  RAISE EXCEPTION ''RO35 tabela/ACL/RLS incompatível'' USING ERRCODE=''55000'';
 END IF;
 IF (SELECT count(*) FROM pg_proc WHERE proname=''rpc_comprovantes35_ro'')<>1 THEN
  RAISE EXCEPTION ''RO35 fachada overload/homônimo'' USING ERRCODE=''55000'';
 END IF;
 FOR p IN SELECT * FROM pg_proc WHERE pronamespace=n.oid OR oid=to_regprocedure(''public.rpc_comprovantes35_ro(integer,jsonb)'') LOOP
  IF p.proowner<>owner_id OR p.prokind<>''f'' OR NOT p.prosecdef OR p.provolatile<>''s'' OR p.proparallel<>''u''
  OR p.proisstrict OR p.proleakproof OR p.pronargdefaults<>0 OR p.proargdefaults IS NOT NULL
  OR p.proconfig IS DISTINCT FROM ARRAY[''search_path=pg_catalog, pg_temp'',''TimeZone=UTC'',''DateStyle=ISO,YMD'']::text[]
  OR EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault(''f'',p.proowner))) a WHERE a.grantee<>owner_id
   AND NOT(p.oid=to_regprocedure(''public.rpc_comprovantes35_ro(integer,jsonb)'') AND a.grantee=svc AND a.privilege_type=''EXECUTE'' AND NOT a.is_grantable))
  OR (p.oid=to_regprocedure(''public.rpc_comprovantes35_ro(integer,jsonb)'') AND NOT has_function_privilege(svc,p.oid,''EXECUTE'')) THEN
   RAISE EXCEPTION ''RO35 função/corpo selado/ACL/config incompatível'' USING ERRCODE=''55000'';
  END IF;
 END LOOP;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='2977f79edad740e13127ff95a60c9cbaa9db9219c21be84d6e73c99013af78d6' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name comprovantes35_ro.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL comprovantes35_ro.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_structure$
DECLARE s jsonb; own oid; defs jsonb; tab jsonb; toast jsonb; pk jsonb; ti jsonb;
BEGIN
SELECT row_to_json(z)::jsonb INTO s FROM (SELECT n.oid AS schema_oid,n.nspowner,n.nspacl::text AS schema_acl,c.oid AS table_oid,c.reltype,c.reltoastrelid,c.relowner,c.relacl::text AS table_acl,c.relrowsecurity,c.relforcerowsecurity,c.relpersistence,c.relam,
    (SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('oid',x.oid::bigint,'name',x.relname,'kind',x.relkind,'namespace',x.relnamespace::bigint,'am',x.relam::bigint,'owner',x.relowner::bigint,'type',x.reltype::bigint,'parent',(SELECT i.indrelid::bigint FROM pg_catalog.pg_index i WHERE i.indexrelid=x.oid),'definition',CASE WHEN x.relkind='i' THEN pg_catalog.pg_get_indexdef(x.oid) END) ORDER BY x.oid),'[]'::jsonb) FROM pg_catalog.pg_class x WHERE x.relnamespace=n.oid OR x.oid=c.reltoastrelid OR x.oid IN(SELECT indexrelid FROM pg_catalog.pg_index WHERE indrelid=c.reltoastrelid)) AS classes,
    (SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('oid',t.oid::bigint,'name',t.typname,'kind',t.typtype,'relation',t.typrelid::bigint,'element',t.typelem::bigint,'array',t.typarray::bigint,'owner',t.typowner::bigint) ORDER BY t.oid),'[]'::jsonb) FROM pg_catalog.pg_type t WHERE t.typnamespace=n.oid) AS types,
    (SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('oid',k.oid::bigint,'name',k.conname,'kind',k.contype,'definition',pg_catalog.pg_get_constraintdef(k.oid),'relation',k.conrelid::bigint,'namespace',k.connamespace::bigint,'validated',k.convalidated,'deferrable',k.condeferrable,'deferred',k.condeferred,'parent',k.conparentid::bigint) ORDER BY k.conname),'[]'::jsonb) FROM pg_catalog.pg_constraint k WHERE k.connamespace=n.oid OR k.conrelid=c.oid) AS constraints,
    (SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(a.attname,pg_catalog.format_type(a.atttypid,a.atttypmod),a.attnotnull,a.attnum,a.attidentity,a.attgenerated,a.attacl) ORDER BY a.attnum),'[]'::jsonb) FROM pg_catalog.pg_attribute a WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped) AS columns,
    (SELECT count(*) FROM pg_catalog.pg_policy WHERE polrelid=c.oid) AS policies,
    (SELECT count(*) FROM pg_catalog.pg_trigger WHERE tgrelid=c.oid) AS triggers,
    (SELECT count(*) FROM pg_catalog.pg_rewrite WHERE ev_class=c.oid) AS rules,
    (SELECT count(*) FROM pg_catalog.pg_inherits WHERE inhrelid=c.oid OR inhparent=c.oid) AS inherits
    FROM pg_catalog.pg_namespace n JOIN pg_catalog.pg_class c ON c.relnamespace=n.oid AND c.relname='manifesto' WHERE n.nspname='comprovantes35_ro' LIMIT 1) z;
SELECT oid INTO STRICT own FROM pg_catalog.pg_roles WHERE rolname='postgres';
IF NOT coalesce(((s->>'nspowner')::oid=own AND (s->>'relowner')::oid=own AND s->>'schema_acl'='{postgres=UC/postgres}' AND s->>'table_acl'='{postgres=arwdDxtm/postgres}' AND (s->>'relrowsecurity')::boolean AND NOT (s->>'relforcerowsecurity')::boolean AND s->>'relpersistence'='p' AND (s->>'relam')::int=2 AND (s->>'policies')::int=0 AND (s->>'triggers')::int=0 AND (s->>'rules')::int=0 AND (s->>'inherits')::int=0),false) THEN RAISE EXCEPTION 'RO85 new schema/table closed structure ACL RLS' USING ERRCODE='55000'; END IF;
IF NOT coalesce((s->'columns'='[["id","integer",true,1,"","",null],["assinatura","text",true,2,"","",null],["certified","boolean",true,3,"","",null],["fonte","jsonb",true,4,"","",null]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 new table exact columns' USING ERRCODE='55000'; END IF;
defs:='{"manifesto_assinatura_check":"CHECK ((assinatura ~ ''^[a-f0-9]{64}$''::text))","manifesto_certified_check":"CHECK (certified)","manifesto_fonte_check":"CHECK ((jsonb_typeof(fonte) = ''object''::text))","manifesto_id_check":"CHECK ((id = 1))","manifesto_pkey":"PRIMARY KEY (id)"}'::jsonb;
IF NOT coalesce((jsonb_array_length(s->'constraints')=5 AND NOT EXISTS(SELECT 1 FROM pg_catalog.jsonb_array_elements(s->'constraints') x WHERE (defs->>(x->>'name')) IS DISTINCT FROM x->>'definition' OR x->>'relation' IS DISTINCT FROM s->>'table_oid' OR x->>'namespace' IS DISTINCT FROM s->>'schema_oid' OR NOT (x->>'validated')::boolean OR (x->>'deferrable')::boolean OR (x->>'deferred')::boolean OR (x->>'parent')::bigint<>0)),false) THEN RAISE EXCEPTION 'RO85 new exact constraint definitions' USING ERRCODE='55000'; END IF;
IF NOT coalesce((jsonb_array_length(s->'types')=2 AND EXISTS(SELECT 1 FROM pg_catalog.jsonb_array_elements(s->'types') x WHERE x->>'oid'=s->>'reltype' AND x->>'name'='manifesto' AND x->>'kind'='c' AND x->>'relation'=s->>'table_oid') AND EXISTS(SELECT 1 FROM pg_catalog.jsonb_array_elements(s->'types') x WHERE x->>'name'='_manifesto' AND x->>'kind'='b' AND x->>'element'=s->>'reltype') AND NOT EXISTS(SELECT 1 FROM pg_catalog.jsonb_array_elements(s->'types') x WHERE (x->>'owner')::oid<>own)),false) THEN RAISE EXCEPTION 'RO85 new rowtype/array closure' USING ERRCODE='55000'; END IF;
SELECT value INTO STRICT tab FROM pg_catalog.jsonb_array_elements(s->'classes') x(value) WHERE value->>'oid'=s->>'table_oid';
SELECT value INTO STRICT toast FROM pg_catalog.jsonb_array_elements(s->'classes') x(value) WHERE value->>'oid'=s->>'reltoastrelid';
SELECT value INTO STRICT pk FROM pg_catalog.jsonb_array_elements(s->'classes') x(value) WHERE value->>'name'='manifesto_pkey';
SELECT value INTO STRICT ti FROM pg_catalog.jsonb_array_elements(s->'classes') x(value) WHERE value->>'parent'=s->>'reltoastrelid';
IF NOT coalesce((jsonb_array_length(s->'classes')=4 AND tab->>'kind'='r' AND tab->>'namespace'=s->>'schema_oid' AND toast->>'kind'='t' AND (toast->>'am')::int=2 AND pk->>'kind'='i' AND pk->>'parent'=s->>'table_oid' AND (pk->>'am')::int=403 AND pk->>'definition'='CREATE UNIQUE INDEX manifesto_pkey ON comprovantes35_ro.manifesto USING btree (id)' AND ti->>'kind'='i' AND (ti->>'am')::int=403 AND ti->>'definition'='CREATE UNIQUE INDEX '||(ti->>'name')||' ON pg_toast.'||(toast->>'name')||' USING btree (chunk_id, chunk_seq)' AND NOT EXISTS(SELECT 1 FROM pg_catalog.jsonb_array_elements(s->'classes') x WHERE (x->>'owner')::oid<>own)),false) THEN RAISE EXCEPTION 'RO85 new class/index/TOAST parent whitelist' USING ERRCODE='55000'; END IF;
INSERT INTO pg_temp.ro85_allow VALUES('pg_namespace',s->>'schema_oid');
INSERT INTO pg_temp.ro85_allow SELECT 'pg_class',value->>'oid' FROM pg_catalog.jsonb_array_elements(s->'classes');
INSERT INTO pg_temp.ro85_allow SELECT 'pg_type',value->>'oid' FROM pg_catalog.jsonb_array_elements(s->'types');
INSERT INTO pg_temp.ro85_allow SELECT 'pg_constraint',value->>'oid' FROM pg_catalog.jsonb_array_elements(s->'constraints');
INSERT INTO pg_temp.ro85_allow VALUES('pg_index',pk->>'oid'),('pg_index',ti->>'oid');
INSERT INTO pg_temp.ro85_allow SELECT 'pg_attribute',a.attrelid::text||':'||a.attnum::text FROM pg_catalog.pg_attribute a WHERE a.attrelid IN(SELECT (value->>'oid')::oid FROM pg_catalog.jsonb_array_elements(s->'classes'));
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.chaves(jsonb,text[])')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.id(jsonb)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.uuid(jsonb)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.moeda(jsonb)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.numero(jsonb)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.dia(jsonb)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.instante(jsonb)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.cursor_texto(timestamp with time zone)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.linha(jsonb,oid)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.moeda35(numeric)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.data35(date,text,integer)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.calcular35(text,numeric,numeric,integer)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.payload35(integer,text,jsonb)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.snapshot35(integer,integer,integer,integer,jsonb,jsonb)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.journal35(integer,public.multimodal_operacoes,text)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.origem35(integer,integer,integer,integer)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.provar(integer,uuid,integer,integer,integer)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.executar(integer,jsonb)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.catalogo()')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.metadata()')::oid::text;
INSERT INTO pg_temp.ro85_allow SELECT 'pg_proc',pg_catalog.to_regprocedure('comprovantes35_ro.verificar()')::oid::text;
IF NOT coalesce(((SELECT count(*) FROM pg_catalog.pg_proc WHERE pronamespace=(s->>'schema_oid')::oid)=21 AND (SELECT count(*) FROM pg_temp.ro85_allow WHERE kind='pg_proc')=22),false) THEN RAISE EXCEPTION 'RO85 22 new nominal functions only' USING ERRCODE='55000'; END IF;
INSERT INTO pg_temp.ro85_ctl VALUES('structure',s);

END $ro85_structure$;
DO $ro85_authority$
DECLARE r jsonb;
BEGIN
SELECT roles INTO r FROM (SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name',r.rolname,'super',r.rolsuper,'bypass',r.rolbypassrls,'create',r.rolcreaterole,'member',pg_catalog.pg_has_role(r.oid,'postgres'::regrole,'MEMBER'),'setOwner',pg_catalog.pg_has_role(r.oid,'postgres'::regrole,'SET'),'usage',pg_catalog.has_schema_privilege(r.oid,'comprovantes35_ro','USAGE'),'facade',pg_catalog.has_function_privilege(r.oid,'public.rpc_comprovantes35_ro(integer,jsonb)','EXECUTE'),'helperCount',(SELECT count(*) FROM pg_catalog.pg_proc p WHERE p.pronamespace='comprovantes35_ro'::regnamespace AND pg_catalog.has_function_privilege(r.oid,p.oid,'EXECUTE'))) ORDER BY r.rolname),'[]'::jsonb) AS roles FROM pg_catalog.pg_roles r WHERE r.rolname IN('service_role','anon','authenticated') LIMIT 1) z;
IF NOT coalesce((jsonb_array_length(r)=3 AND NOT EXISTS(SELECT 1 FROM pg_catalog.jsonb_array_elements(r) x WHERE (x->>'super')::boolean OR (x->>'bypass')::boolean OR (x->>'create')::boolean OR (x->>'member')::boolean OR (x->>'setOwner')::boolean OR (x->>'usage')::boolean OR (x->>'helperCount')::int<>0 OR (x->>'facade')::boolean IS DISTINCT FROM (x->>'name'='service_role'))),false) THEN RAISE EXCEPTION 'RO85 effective role authority' USING ERRCODE='55000'; END IF;
IF NOT coalesce((NOT EXISTS(SELECT 1 FROM pg_catalog.pg_proc p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_allow a WHERE a.kind='pg_proc' AND a.k=p.oid::text) AND (p.prosrc ILIKE '%comprovantes35_ro%' OR p.prosrc ILIKE '%rpc_comprovantes35_ro%'))),false) THEN RAISE EXCEPTION 'RO85 unknown external trampoline reference' USING ERRCODE='55000'; END IF;

END $ro85_authority$;
DO $ro85_cas$
DECLARE oldrow jsonb; nowrow jsonb; beforepayload jsonb; derived jsonb; facade oid; finalhash text; modulehash text; certificate jsonb; nr integer;
BEGIN
SELECT v INTO STRICT oldrow FROM pg_temp.ro85_ctl WHERE k='oldrow';
SELECT v INTO STRICT beforepayload FROM pg_temp.ro85_ctl WHERE k='payload37';
facade:=pg_catalog.to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)')::oid;
SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE (p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\') AND p.oid <> facade),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated')))) INTO derived;
IF NOT coalesce((derived IS NOT DISTINCT FROM beforepayload AND public.caixa37_hash(derived)=oldrow->>'assinatura'),false) THEN RAISE EXCEPTION 'RO85 original37 payload minus ONE facade OID exact' USING ERRCODE='55000'; END IF;
finalhash:=public.caixa37_metadata();
IF NOT coalesce((finalhash ~ '^[a-f0-9]{64}$' AND finalhash<>oldrow->>'assinatura'),false) THEN RAISE EXCEPTION 'RO85 new37 hash genuine delta' USING ERRCODE='55000'; END IF;
certificate:='{"LAB10EvidenceSHA256":"4d408160208852f82dece0749af62a818b2072497743f181528ac8af60dd9069","approvedGenerationContractSHA256":"683bc31840f0445f09b187b0165eb7da006ea81d2cd60af7ad789e7a0bc51d5b","approvedSourceSHA256":"daadb829104426ba918db8e23068d7dab035102b086aa5fc379bbe49ac885035","classification":"LIMITED_RO35_ON_IDENTIFIED_TRUSTED_POST74","evidenceScope":"R08_NATIVE_PREPARATION_AND_SEPARATE_LAB10_RO35_NOT_WHOLE_FINAL_SQL","manifestSHA256":"a89fcb14ee8831c33cd13a0c4d232f72969b8902c0de03d34b622947e4a30a9a","manualClosureSHA256":"ef6ca421fffb82d38f47fdaeba94bcf121d7bf13d1a8e4b47f6bf1b4b7e3b954","nativePrepEvidenceSHA256":"4af28d9c5baf63554c7ec094ea95fa66dcfd61366f471bf9286f21dded41fc4e","notClaims":["FINAL_SQL_EXECUTED","PRODUCTION_CERTIFIED","CURRENT_DB84","PRODUCTION_CLONE","DBA_RESISTANCE","BALANCE37","UNIVERSAL_CAUSAL_REPLAY37","GLOBAL_AST","SECOND_1517_AUDIT","FINANCIAL_RUNTIME_ON_FULL_EMPTY_JOURNALS","GLOBAL_SERIALIZABLE_CONCURRENCY","EXTERNAL_WINDOW_CONFIRMED_BY_GENERATOR","SEQUENCE_LOG_CNT_PROVEN_BY_R08"],"payloadDdlSHA256":"67ebcd2b80f4fb12ad36a3eb6b1397f9aefaf47760268ef40ed2e0a648b458d9","sourcePrecertSHA256":"2f60ed82fdc83e95464533bc3bbcec9854b2dde9a61d3ffdbf0316d04c49b866","status":"SOURCE_GATED_INSTALL_TRANSACTION_ONLY_NOT_FINAL_TRIAL_CERT","trustedPost74Identity":"SYNTHETIC20TO74-ARCHIVE18d552e761c6e31e7ead79166091f22c4e2b3297396e1804f0b9d32f56d037da","version":"ro85_limited_source_closure_v1"}'::jsonb;
modulehash:=comprovantes35_ro.metadata();
IF NOT coalesce((modulehash ~ '^[a-f0-9]{64}$'),false) THEN RAISE EXCEPTION 'RO85 module metadata' USING ERRCODE='55000'; END IF;
certificate:=certificate||pg_catalog.jsonb_build_object('moduleSignature',modulehash);
INSERT INTO comprovantes35_ro.manifesto(id,assinatura,certified,fonte) VALUES(1,modulehash,true,certificate);
UPDATE public.caixa37_manifesto SET assinatura=finalhash WHERE id=1 AND pg_catalog.to_jsonb(caixa37_manifesto)=oldrow AND assinatura=oldrow->>'assinatura' RETURNING pg_catalog.to_jsonb(caixa37_manifesto) INTO nowrow;
GET DIAGNOSTICS nr=ROW_COUNT;
IF NOT coalesce((nr=1 AND nowrow=oldrow||pg_catalog.jsonb_build_object('assinatura',finalhash)),false) THEN RAISE EXCEPTION 'RO85 CAS exactly one entire original37 row signature only' USING ERRCODE='55000'; END IF;
INSERT INTO pg_temp.ro85_ctl VALUES('final37',pg_catalog.to_jsonb(finalhash)),('certificate',certificate);

END $ro85_cas$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.legados_verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 IF (SELECT assinatura FROM public.legados_manifesto WHERE versao=1) IS DISTINCT FROM public.legados_metadata() THEN RAISE EXCEPTION ''METADATA_INCOMPATIVEL'' USING ERRCODE=''55000''; END IF;
END;
' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='4bb4925e1a76510f7f2f41a911892c6eb24ce26464c4e19699bbc4cb14bb49c3' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.legados_verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.legados_verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.multimodal_verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 IF (SELECT assinatura FROM public.multimodal_manifesto WHERE id=1) IS DISTINCT FROM public.multimodal_metadata() THEN RAISE EXCEPTION ''Metadata/ACL/trigger multimodal incompatível'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='7dc7acd5a53f51f5f16c2702ee1bcd77344aa9eec436bac7c880b1c25ac0a3b0' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.multimodal_verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.multimodal_verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.multa36_verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.multimodal_verificar(); PERFORM public.legados_verificar();
 IF (SELECT assinatura FROM public.multa36_manifesto WHERE id=1) IS DISTINCT FROM public.multa36_metadata() THEN RAISE EXCEPTION ''Metadata/ACL/controlguard36 desconhecido'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='dbfaceb9994018331bd7308590e9f4cb597c3475452713d9d0cd45c4bd2dd45f' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.multa36_verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.multa36_verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.caixa37_verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 IF current_setting(''server_version_num'')::int/10000<>17 OR current_setting(''transaction_isolation'')<>''read committed'' THEN RAISE EXCEPTION ''Caixa37 exige PG17/Read Committed'' USING ERRCODE=''55000''; END IF;
 PERFORM public.multa36_verificar();
 IF (SELECT assinatura FROM public.caixa37_manifesto WHERE id=1) IS DISTINCT FROM public.caixa37_metadata() THEN RAISE EXCEPTION ''Metadata37 desconhecido; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='9a5329cf96c4d571d59990cda6943906f77d3b7ff64b086a8a81971ac8abd581' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.caixa37_verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.caixa37_verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('telefone41.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar();
 IF (SELECT assinatura FROM telefone41.manifesto WHERE id=1) IS DISTINCT FROM telefone41.metadata() THEN RAISE EXCEPTION ''Selo41 divergente; nunca reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='61f4f5e1b59449ff701d301e38c014ae7e1bb073eee6dab0a508cd3651ae8f85' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name telefone41.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL telefone41.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('manutencao44.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar();
 IF (SELECT assinatura FROM manutencao44.manifesto WHERE id=1) IS DISTINCT FROM manutencao44.metadata() THEN RAISE EXCEPTION ''Selo44 divergente; nunca reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='e1a7f5b3c6a0b138e428e12505f4681005cdf1c0d00c3f028cc4b1a65a6953ad' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name manutencao44.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL manutencao44.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('caixa_manutencao45.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar();
 IF (SELECT assinatura FROM caixa_manutencao45.manifesto WHERE id=1) IS DISTINCT FROM caixa_manutencao45.metadata() THEN
  RAISE EXCEPTION ''Metadata45 desconhecida; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='7fede673d9cc0d3fa53f27d5ef6b187c629861905d6e19aca0876a6146af37f6' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name caixa_manutencao45.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL caixa_manutencao45.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('calendario46.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar(); PERFORM manutencao44.verificar(); PERFORM caixa_manutencao45.verificar();
 IF (SELECT assinatura FROM calendario46.manifesto WHERE id=1) IS DISTINCT FROM calendario46.metadata() THEN RAISE EXCEPTION ''46 metadata drift, no runtime reseal'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='09cb0dd93eaaee06fa0bbc13bd8ada7cbdad93d9c61c5c39934941fbd92da874' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name calendario46.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL calendario46.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('private47.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
DECLARE m private47.manifesto%ROWTYPE; e record; v jsonb;
BEGIN
 SELECT * INTO STRICT m FROM private47.manifesto WHERE id=1;
 IF m.assinatura IS DISTINCT FROM private47.metadata() THEN RAISE EXCEPTION ''47 metadata divergente; não reseal runtime'' USING ERRCODE=''55000''; END IF;
 FOR e IN SELECT key,value FROM jsonb_each(m.predecessoras) LOOP
 SELECT to_jsonb(p) INTO v FROM pg_proc p WHERE p.oid=e.key::oid;
 IF v IS DISTINCT FROM e.value THEN RAISE EXCEPTION ''47 predecessor divergente %'',e.key USING ERRCODE=''55000''; END IF;
 END LOOP;
 PERFORM public.caixa37_verificar();
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='e65c931a8772724ea92d6af2948132d78162d978dede8ea3e7395c644b5b4ad8' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name private47.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL private47.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('manutencao48.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar(); PERFORM manutencao44.verificar(); PERFORM caixa_manutencao45.verificar();
 IF (SELECT assinatura FROM manutencao48.manifesto WHERE id=1) IS DISTINCT FROM manutencao48.metadata() THEN RAISE EXCEPTION ''48 metadata drift; no runtime reseal'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='c2c544854349be8b9b7e3cd7428ff42064610ef96c5f85399ec4b3040166b031' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name manutencao48.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL manutencao48.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('despesas49.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar(); PERFORM despesa_cancelamento_v1.verificar(); PERFORM caixa_manutencao45.verificar();
 IF (SELECT assinatura FROM despesas49.manifesto WHERE id=1) IS DISTINCT FROM despesas49.metadata() THEN
 RAISE EXCEPTION ''Metadata49 divergente; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='85b4baeb80d7901d7bb98a39b34f1cf236095ee1866ab54f97b80b654460c144' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name despesas49.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL despesas49.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('obrigacoes51.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 -- inherited public.legados_verificar; identical function context pinned at installation

BEGIN
 IF (SELECT assinatura FROM public.legados_manifesto WHERE versao=1) IS DISTINCT FROM public.legados_metadata() THEN RAISE EXCEPTION ''METADATA_INCOMPATIVEL'' USING ERRCODE=''55000''; END IF;
END;-- inherited public.multimodal_verificar; identical function context pinned at installation

BEGIN
 IF (SELECT assinatura FROM public.multimodal_manifesto WHERE id=1) IS DISTINCT FROM public.multimodal_metadata() THEN RAISE EXCEPTION ''Metadata/ACL/trigger multimodal incompatível'' USING ERRCODE=''55000''; END IF;
END;-- inherited public.multa36_verificar; identical function context pinned at installation

BEGIN
  
 IF (SELECT assinatura FROM public.multa36_manifesto WHERE id=1) IS DISTINCT FROM public.multa36_metadata() THEN RAISE EXCEPTION ''Metadata/ACL/controlguard36 desconhecido'' USING ERRCODE=''55000''; END IF;
END;-- inherited public.caixa37_verificar; identical function context pinned at installation

BEGIN
 IF current_setting(''server_version_num'')::int/10000<>17 OR current_setting(''transaction_isolation'')<>''read committed'' THEN RAISE EXCEPTION ''Caixa37 exige PG17/Read Committed'' USING ERRCODE=''55000''; END IF;
 
 IF (SELECT assinatura FROM public.caixa37_manifesto WHERE id=1) IS DISTINCT FROM public.caixa37_metadata() THEN RAISE EXCEPTION ''Metadata37 desconhecido; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END;-- inherited manutencao44.verificar; identical function context pinned at installation

BEGIN
 
 IF (SELECT assinatura FROM manutencao44.manifesto WHERE id=1) IS DISTINCT FROM manutencao44.metadata() THEN RAISE EXCEPTION ''Selo44 divergente; nunca reseal runtime'' USING ERRCODE=''55000''; END IF;
END;-- inherited caixa_manutencao45.verificar; identical function context pinned at installation

BEGIN
 
 IF (SELECT assinatura FROM caixa_manutencao45.manifesto WHERE id=1) IS DISTINCT FROM caixa_manutencao45.metadata() THEN
  RAISE EXCEPTION ''Metadata45 desconhecida; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END;-- inherited calendario46.verificar; identical function context pinned at installation

BEGIN
   
 IF (SELECT assinatura FROM calendario46.manifesto WHERE id=1) IS DISTINCT FROM calendario46.metadata() THEN RAISE EXCEPTION ''46 metadata drift, no runtime reseal'' USING ERRCODE=''55000''; END IF;
END;-- inherited private47.verificar; identical function context pinned at installation

DECLARE m private47.manifesto%ROWTYPE; e record; v jsonb;
BEGIN
 SELECT * INTO STRICT m FROM private47.manifesto WHERE id=1;
 IF m.assinatura IS DISTINCT FROM private47.metadata() THEN RAISE EXCEPTION ''47 metadata divergente; não reseal runtime'' USING ERRCODE=''55000''; END IF;
 FOR e IN SELECT key,value FROM jsonb_each(m.predecessoras) LOOP
 SELECT to_jsonb(p) INTO v FROM pg_proc p WHERE p.oid=e.key::oid;
 IF v IS DISTINCT FROM e.value THEN RAISE EXCEPTION ''47 predecessor divergente %'',e.key USING ERRCODE=''55000''; END IF;
 END LOOP;
 
END;-- inherited manutencao48.verificar; identical function context pinned at installation

BEGIN
   
 IF (SELECT assinatura FROM manutencao48.manifesto WHERE id=1) IS DISTINCT FROM manutencao48.metadata() THEN RAISE EXCEPTION ''48 metadata drift; no runtime reseal'' USING ERRCODE=''55000''; END IF;
END;-- inherited despesas49.verificar; identical function context pinned at installation

BEGIN
  -- inherited despesa_cancelamento_v1.verificar; identical function context pinned at installation

BEGIN
 
 IF (SELECT assinatura FROM despesa_cancelamento_v1.manifesto WHERE id=1) IS DISTINCT FROM despesa_cancelamento_v1.metadata() THEN
 RAISE EXCEPTION ''Metadata38c divergente; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END; 
 IF (SELECT assinatura FROM despesas49.manifesto WHERE id=1) IS DISTINCT FROM despesas49.metadata() THEN
 RAISE EXCEPTION ''Metadata49 divergente; não reseal runtime'' USING ERRCODE=''55000''; END IF;
END;
 IF (SELECT assinatura FROM obrigacoes51.manifesto WHERE id=1 LIMIT 1) IS DISTINCT FROM obrigacoes51.metadata() THEN RAISE EXCEPTION ''51 metadata incompatível; nunca reseal runtime'' USING ERRCODE=''55000'';END IF;
END;
' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='8f587261d12bad22e26b6a3381f2c8004c6ab950faf1a9c3dd5e6932778e7074' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name obrigacoes51.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL obrigacoes51.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('inclusao52.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc=' BEGIN PERFORM obrigacoes51.verificar();IF (SELECT assinatura FROM inclusao52.manifesto WHERE id=1 LIMIT 1) IS DISTINCT FROM inclusao52.metadata() THEN RAISE EXCEPTION ''52 catálogo divergente; sem reseal runtime'' USING ERRCODE=''55000'';END IF;END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='a37ebb05e7186063f0b2bd3594a8cbf28d3294cf3fe3bf99c4d8d0da46b23ce0' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name inclusao52.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL inclusao52.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('sucessores53.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM obrigacoes51.verificar();IF (SELECT assinatura FROM sucessores53.manifesto WHERE id=1) IS DISTINCT FROM sucessores53.metadata() THEN RAISE EXCEPTION ''53 metadata divergente; sem reseal runtime'' USING ERRCODE=''55000'';END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='68ba74200f5dc7f0269b2dc9251d753953330500b8d500760ca69f65d45a4d39' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name sucessores53.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL sucessores53.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('emprestimos_lista60.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 IF (SELECT assinatura FROM emprestimos_lista60.manifesto WHERE id=1) IS DISTINCT FROM emprestimos_lista60.metadata() THEN RAISE EXCEPTION ''60 integridade da leitura desconhecida'' USING ERRCODE=''55000'';END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='f427c84a4d57d8e01409fa9643d16b46572584024eb25f4c2d8e1c7d7a5256f1' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name emprestimos_lista60.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL emprestimos_lista60.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('lista_controles67.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='s' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 IF (SELECT assinatura FROM lista_controles67.manifesto WHERE id=1) IS DISTINCT FROM lista_controles67.metadata() THEN RAISE EXCEPTION ''67 organização desconhecida; sem resselo'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='f79353603754a0a2648b04325856cc6b3a6607adbf3797360ce7c9b67bd04f44' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name lista_controles67.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL lista_controles67.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('despesas68.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM public.caixa37_verificar(); PERFORM despesas49.verificar(); PERFORM obrigacoes51.verificar(); PERFORM inclusao52.verificar(); PERFORM sucessores53.verificar(); PERFORM emprestimos_lista60.verificar();
 IF (SELECT assinatura FROM despesas68.manifesto WHERE id=1) IS DISTINCT FROM despesas68.metadata() THEN RAISE EXCEPTION ''68 catálogo desconhecido; sem reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='63d5be08414851a3e339070e453102bd8d4915009fd056a3e6409d4fab8f5c1a' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name despesas68.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL despesas68.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('despesas69.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
BEGIN
 PERFORM despesas49.verificar(); PERFORM obrigacoes51.verificar(); PERFORM inclusao52.verificar(); PERFORM sucessores53.verificar(); PERFORM emprestimos_lista60.verificar();
 IF (SELECT assinatura FROM despesas69.manifesto WHERE id=1) IS DISTINCT FROM despesas69.metadata() THEN RAISE EXCEPTION ''Metadata69 divergente; sem reseal runtime'' USING ERRCODE=''55000''; END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='91567de21a02b8aef6c51125426f55e7ccc3daa689f71d4f8cdb4bda243d477a' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name despesas69.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL despesas69.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('vendas73.verificar()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='void' AND fp.lanname='plpgsql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc=' DECLARE m vendas73.manifesto%ROWTYPE;BEGIN
 PERFORM public.multimodal_verificar();PERFORM public.caixa37_verificar();PERFORM private47.verificar();
 SELECT * INTO m FROM vendas73.manifesto WHERE id=1;
 IF NOT FOUND OR m.assinatura IS DISTINCT FROM vendas73.metadata() THEN RAISE EXCEPTION ''73 selo/catálogo não admitido; sem runtime reseal'' USING ERRCODE=''55000'';END IF;
END ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='62c743f7b55cdb415b4693ce82a45e244ecdff6bfbf455c91ce74fe0635942c1' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name vendas73.verificar()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL vendas73.verificar()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.caixa37_metadata()');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='' AND pg_catalog.oidvectortypes(fp.proargtypes)='' AND pg_catalog.pg_get_function_result(fp.oid)='text' AND fp.lanname='sql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc='
 SELECT public.caixa37_hash(jsonb_build_object(
 ''funcoes'',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace=''public''::regnamespace OR p.proname LIKE ''caixa37\_%'' ESCAPE ''\'' OR p.proname LIKE ''rpc\_%caixa37'' ESCAPE ''\''),
 ''relations'',(SELECT jsonb_agg(to_jsonb(c)-ARRAY[''relpages'',''reltuples'',''relallvisible'',''relallfrozen'',''relfrozenxid'',''relminmxid''] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace=''public''::regnamespace),
 ''attributes'',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace=''public''::regnamespace AND a.attnum>0),
 ''triggers'',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace=''public''::regnamespace),
 ''constraints'',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace=''public''::regnamespace),
 ''policies'',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace=''public''::regnamespace),
 ''roles'',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN(''service_role'',''anon'',''authenticated'',current_user)),
 ''memberships'',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN(''service_role'',''anon'',''authenticated'')))));
' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='088bced7e8df832b95b32a44f83c2d19450eaa076c487179df54b410dd224280' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.caixa37_metadata()' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.caixa37_metadata()' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_function$
DECLARE fp record; acl jsonb;
BEGIN

SELECT p.*,n.nspname,l.lanname INTO STRICT fp
FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
JOIN pg_catalog.pg_language l ON l.oid=p.prolang
WHERE p.oid=pg_catalog.to_regprocedure('public.caixa37_hash(jsonb)');
IF NOT coalesce((pg_catalog.pg_get_userbyid(fp.proowner)='postgres' AND fp.prokind='f' AND fp.prosecdef=true AND fp.provolatile='v' AND fp.proparallel='u' AND NOT fp.proisstrict AND NOT fp.proleakproof AND fp.pronargdefaults=0 AND fp.proargdefaults IS NULL AND fp.provariadic=0 AND NOT fp.proretset AND fp.proargmodes IS NULL AND pg_catalog.pg_get_function_arguments(fp.oid)='j jsonb' AND pg_catalog.oidvectortypes(fp.proargtypes)='jsonb' AND pg_catalog.pg_get_function_result(fp.oid)='text' AND fp.lanname='sql' AND pg_catalog.to_jsonb(fp.proconfig)='["search_path=pg_catalog, pg_temp"]'::jsonb AND fp.prosrc=' SELECT encode(extensions.digest(j::text,''sha256''),''hex'') ' AND pg_catalog.encode(extensions.digest((fp.prosrc)::text,'sha256'),'hex')='ad95c9ac0f3d569429a85b97b2ae3db0e8d022019eb2f330f19043bfc0030f4d' AND (SELECT count(*)=1 FROM pg_catalog.pg_proc q WHERE q.pronamespace=fp.pronamespace AND q.proname=fp.proname)),false) THEN RAISE EXCEPTION 'RO85 source/body/attrs/name public.caixa37_hash(jsonb)' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(
pg_catalog.pg_get_userbyid(a.grantee),pg_catalog.pg_get_userbyid(a.grantor),
a.privilege_type,a.is_grantable) ORDER BY pg_catalog.pg_get_userbyid(a.grantee) COLLATE "C"),'[]'::jsonb)
INTO acl FROM pg_catalog.aclexplode(coalesce(fp.proacl,pg_catalog.acldefault('f',fp.proowner))) a;
IF NOT coalesce((acl='[["postgres","postgres","EXECUTE",false]]'::jsonb),false) THEN RAISE EXCEPTION 'RO85 source effective ACL public.caixa37_hash(jsonb)' USING ERRCODE='55000'; END IF;

END $ro85_function$;
DO $ro85_originals$
BEGIN
PERFORM public.legados_verificar();
PERFORM public.multimodal_verificar();
PERFORM public.multa36_verificar();
PERFORM public.caixa37_verificar();
PERFORM telefone41.verificar();
PERFORM manutencao44.verificar();
PERFORM caixa_manutencao45.verificar();
PERFORM calendario46.verificar();
PERFORM private47.verificar();
PERFORM manutencao48.verificar();
PERFORM despesas49.verificar();
PERFORM obrigacoes51.verificar();
PERFORM inclusao52.verificar();
PERFORM sucessores53.verificar();
PERFORM emprestimos_lista60.verificar();
PERFORM lista_controles67.verificar();
PERFORM despesas68.verificar();
PERFORM despesas69.verificar();
PERFORM vendas73.verificar();
END $ro85_originals$;
DO $ro85_newverifier$
BEGIN
PERFORM comprovantes35_ro.verificar();
END $ro85_newverifier$;
SET CONSTRAINTS ALL IMMEDIATE;
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_namespace',n.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(n))::text,'sha256'),'hex') FROM pg_catalog.pg_namespace n WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_namespace'::regclass AND owned_temp.objid=n.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_class',c.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(c))::text,'sha256'),'hex') FROM pg_catalog.pg_class c WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=c.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_attribute',a.attrelid::text||':'||a.attnum::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(a))::text,'sha256'),'hex') FROM pg_catalog.pg_attribute a WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=a.attrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_proc',p.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(pg_catalog.to_jsonb(p),CASE WHEN p.prokind IN ('f','p') THEN pg_catalog.pg_get_functiondef(p.oid) ELSE NULL END))::text,'sha256'),'hex') FROM pg_catalog.pg_proc p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_proc'::regclass AND owned_temp.objid=p.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_constraint',c.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(pg_catalog.to_jsonb(c),pg_catalog.pg_get_constraintdef(c.oid)))::text,'sha256'),'hex') FROM pg_catalog.pg_constraint c WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_constraint'::regclass AND owned_temp.objid=c.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_attrdef',d.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(pg_catalog.to_jsonb(d),pg_catalog.pg_get_expr(d.adbin,d.adrelid)))::text,'sha256'),'hex') FROM pg_catalog.pg_attrdef d WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_attrdef'::regclass AND owned_temp.objid=d.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_trigger',t.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(pg_catalog.to_jsonb(t),pg_catalog.pg_get_triggerdef(t.oid)))::text,'sha256'),'hex') FROM pg_catalog.pg_trigger t WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_trigger'::regclass AND owned_temp.objid=t.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_policy',p.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(p))::text,'sha256'),'hex') FROM pg_catalog.pg_policy p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_policy'::regclass AND owned_temp.objid=p.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_rewrite',r.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(r))::text,'sha256'),'hex') FROM pg_catalog.pg_rewrite r WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_rewrite'::regclass AND owned_temp.objid=r.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_inherits',i.inhrelid::text||':'||i.inhseqno::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(i))::text,'sha256'),'hex') FROM pg_catalog.pg_inherits i WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=i.inhrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_index',i.indexrelid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(pg_catalog.to_jsonb(i),pg_catalog.pg_get_indexdef(i.indexrelid)))::text,'sha256'),'hex') FROM pg_catalog.pg_index i WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=i.indexrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_type',t.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(t))::text,'sha256'),'hex') FROM pg_catalog.pg_type t WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_type'::regclass AND owned_temp.objid=t.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_sequence',s.seqrelid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(s))::text,'sha256'),'hex') FROM pg_catalog.pg_sequence s WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=s.seqrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_language',l.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(l))::text,'sha256'),'hex') FROM pg_catalog.pg_language l WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_language'::regclass AND owned_temp.objid=l.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_cast',c.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(c))::text,'sha256'),'hex') FROM pg_catalog.pg_cast c WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_cast'::regclass AND owned_temp.objid=c.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_operator',o.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(o))::text,'sha256'),'hex') FROM pg_catalog.pg_operator o WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_operator'::regclass AND owned_temp.objid=o.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_aggregate',a.aggfnoid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(a))::text,'sha256'),'hex') FROM pg_catalog.pg_aggregate a WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_aggregate'::regclass AND owned_temp.objid=a.aggfnoid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_collation',c.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(c))::text,'sha256'),'hex') FROM pg_catalog.pg_collation c WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_collation'::regclass AND owned_temp.objid=c.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_extension',e.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(e))::text,'sha256'),'hex') FROM pg_catalog.pg_extension e WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_extension'::regclass AND owned_temp.objid=e.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_event_trigger',e.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(e))::text,'sha256'),'hex') FROM pg_catalog.pg_event_trigger e WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_event_trigger'::regclass AND owned_temp.objid=e.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_default_acl',a.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(a))::text,'sha256'),'hex') FROM pg_catalog.pg_default_acl a WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_default_acl'::regclass AND owned_temp.objid=a.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_roles',r.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(r.oid,r.rolname,r.rolsuper,r.rolinherit,r.rolcreaterole,r.rolcreatedb,r.rolcanlogin,r.rolreplication,r.rolbypassrls,r.rolconnlimit,r.rolvaliduntil,r.rolconfig))::text,'sha256'),'hex') FROM pg_catalog.pg_roles r WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_authid'::regclass AND owned_temp.objid=r.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_auth_members',m.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(m))::text,'sha256'),'hex') FROM pg_catalog.pg_auth_members m WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_auth_members'::regclass AND owned_temp.objid=m.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_db_role_setting',s.setdatabase::text||':'||s.setrole::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(s))::text,'sha256'),'hex') FROM pg_catalog.pg_db_role_setting s WHERE true;
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_database',d.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(d.oid,d.datname,d.datdba,d.encoding,d.datlocprovider,d.datistemplate,d.datallowconn,d.datconnlimit,d.dattablespace,d.datcollate,d.datctype,d.datlocale,d.datcollversion,d.datacl))::text,'sha256'),'hex') FROM pg_catalog.pg_database d WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_database'::regclass AND owned_temp.objid=d.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_tablespace',t.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(t))::text,'sha256'),'hex') FROM pg_catalog.pg_tablespace t WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_tablespace'::regclass AND owned_temp.objid=t.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_foreign_data_wrapper',w.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(w.oid,w.fdwname,w.fdwowner,w.fdwhandler,w.fdwvalidator,w.fdwacl))::text,'sha256'),'hex') FROM pg_catalog.pg_foreign_data_wrapper w WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_foreign_data_wrapper'::regclass AND owned_temp.objid=w.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_foreign_table',t.ftrelid::text,pg_catalog.encode(extensions.digest((pg_catalog.jsonb_build_array(t.ftrelid,t.ftserver))::text,'sha256'),'hex') FROM pg_catalog.pg_foreign_table t WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=t.ftrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_publication',p.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(p))::text,'sha256'),'hex') FROM pg_catalog.pg_publication p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_publication'::regclass AND owned_temp.objid=p.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_publication_rel',p.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(p))::text,'sha256'),'hex') FROM pg_catalog.pg_publication_rel p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_publication_rel'::regclass AND owned_temp.objid=p.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_publication_namespace',p.oid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(p))::text,'sha256'),'hex') FROM pg_catalog.pg_publication_namespace p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_publication_namespace'::regclass AND owned_temp.objid=p.oid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_partitioned_table',p.partrelid::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(p))::text,'sha256'),'hex') FROM pg_catalog.pg_partitioned_table p WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own owned_temp WHERE owned_temp.classid='pg_catalog.pg_class'::regclass AND owned_temp.objid=p.partrelid);
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_depend',d.classid::text||':'||d.objid||':'||d.objsubid||':'||d.refclassid||':'||d.refobjid||':'||d.refobjsubid||':'||d.deptype::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(d))::text,'sha256'),'hex') FROM pg_catalog.pg_depend d WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own o WHERE (o.classid,o.objid)=(d.classid,d.objid));
INSERT INTO pg_temp.ro85_cat SELECT 'post','pg_shdepend',d.dbid::text||':'||d.classid||':'||d.objid||':'||d.objsubid||':'||d.refclassid||':'||d.refobjid||':'||d.deptype::text,pg_catalog.encode(extensions.digest((pg_catalog.to_jsonb(d))::text,'sha256'),'hex') FROM pg_catalog.pg_shdepend d WHERE NOT EXISTS(SELECT 1 FROM pg_temp.ro85_own o WHERE (o.classid,o.objid)=(d.classid,d.objid) AND d.dbid=(SELECT oid FROM pg_catalog.pg_database WHERE datname=current_database()));
DO $ro85_catbounds$
BEGIN

IF EXISTS(SELECT 1 FROM pg_temp.ro85_cat WHERE phase='post' GROUP BY kind
HAVING count(*)>CASE WHEN kind IN('pg_depend','pg_shdepend') THEN 25000 ELSE 16000 END)
OR (SELECT coalesce(sum(pg_catalog.octet_length(kind)+pg_catalog.octet_length(k)+pg_catalog.octet_length(h)),0) FROM pg_temp.ro85_cat WHERE phase='post')>5000000
THEN RAISE EXCEPTION 'RO85 catalog witness exceeds approved bounds' USING ERRCODE='55000'; END IF;

END $ro85_catbounds$;
DO $ro85_data$
DECLARE t jsonb; shape jsonb; q text; d record; s record; settings jsonb;
BEGIN

FOR t IN SELECT value FROM pg_catalog.jsonb_array_elements((SELECT v FROM pg_temp.ro85_ctl WHERE k='tables')) LOOP
SELECT pg_catalog.jsonb_agg(pg_catalog.to_jsonb(a) ORDER BY a.attnum) INTO shape
FROM pg_catalog.pg_attribute a WHERE a.attrelid=(t->>'oid')::oid AND a.attnum>0;
q:=pg_catalog.format('WITH rows AS (SELECT pg_catalog.encode(extensions.digest(pg_catalog.jsonb_build_array($1,pg_catalog.to_jsonb(x))::text,''sha256''),''hex'') h FROM ONLY %s x),bag AS(SELECT h,count(*)::bigint n FROM rows GROUP BY h) SELECT coalesce(sum(n),0)::text n,count(*)::int distinct_rows,pg_catalog.encode(extensions.digest(coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(h,n::text) ORDER BY h COLLATE "C"),''[]''::jsonb)::text,''sha256''),''hex'') hash FROM bag',
pg_catalog.format('%I.%I',split_part(t->>'name','.',1),split_part(t->>'name','.',2)));
EXECUTE q INTO d USING shape;
IF d.n::bigint>10000 OR d.distinct_rows>10000 THEN RAISE EXCEPTION 'RO85 table row bound' USING ERRCODE='55000'; END IF;
INSERT INTO pg_temp.ro85_data VALUES('post',t->>'name',pg_catalog.jsonb_build_object('oid',t->'oid','n',d.n,'distinct_rows',d.distinct_rows,'hash',d.hash,'shape',shape));
-- A única normalização de dados é assinatura em id=1 da relação37, nunca a coluna inteira.
IF t->>'name'='public.caixa37_manifesto' THEN
q:=replace(q,'pg_catalog.to_jsonb(x)','CASE WHEN x.id=1 THEN pg_catalog.to_jsonb(x)-''assinatura'' ELSE pg_catalog.to_jsonb(x) END');
EXECUTE q INTO d USING shape;
INSERT INTO pg_temp.ro85_data VALUES('post','@37minusOneCell',pg_catalog.jsonb_build_object('oid',t->'oid','n',d.n,'distinct_rows',d.distinct_rows,'hash',d.hash,'shape',shape));
END IF;
END LOOP;
SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(name,setting,unit,vartype,context,source,boot_val,reset_val,pending_restart) ORDER BY name COLLATE "C"),'[]'::jsonb) INTO settings
FROM pg_catalog.pg_settings WHERE name=ANY(ARRAY['server_version_num','server_encoding','TimeZone','DateStyle','search_path','default_toast_compression','default_table_access_method','default_transaction_isolation','transaction_isolation','default_transaction_read_only','transaction_read_only','row_security','session_replication_role','shared_preload_libraries','local_preload_libraries','session_preload_libraries','jit','listen_addresses','statement_timeout','lock_timeout','standard_conforming_strings','check_function_bodies','xmloption','bytea_output','extra_float_digits']);
INSERT INTO pg_temp.ro85_data VALUES('post','@settings',settings);
FOR s IN SELECT pg_catalog.jsonb_build_object('oid',c.oid,'name',n.nspname||'.'||c.relname,'definition',pg_catalog.to_jsonb(z),'owner',c.relowner,'acl',c.relacl) item
FROM pg_catalog.pg_sequence z JOIN pg_catalog.pg_class c ON c.oid=z.seqrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname !~ '^pg_' ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C" LOOP
EXECUTE pg_catalog.format('SELECT last_value::text last_value,log_cnt::text log_cnt,is_called FROM %s',pg_catalog.format('%I.%I',split_part(s.item->>'name','.',1),split_part(s.item->>'name','.',2))) INTO d;
INSERT INTO pg_temp.ro85_seq VALUES('post',s.item->>'name',s.item||pg_catalog.jsonb_build_object('last_value',d.last_value,'log_cnt',d.log_cnt,'is_called',d.is_called));
END LOOP;
IF NOT coalesce(((SELECT count(*) FROM pg_temp.ro85_seq WHERE phase='post')=28),false) THEN RAISE EXCEPTION 'RO85 APP sequence list exact' USING ERRCODE='55000'; END IF;
IF NOT coalesce(((SELECT coalesce(sum(pg_catalog.octet_length(v::text)),0) FROM pg_temp.ro85_data WHERE phase='post')<=5000000),false) THEN RAISE EXCEPTION 'RO85 data snapshot byte bound' USING ERRCODE='55000'; END IF;

END $ro85_data$;
DO $ro85_delta$
DECLARE d record; parts text[]; classid oid; objid oid; subid integer; refclassid oid; refobjid oid; refsubid integer; deptype text; fromkind text; tokind text; own oid; svc oid; facade oid; schemaid oid; oldrow jsonb; nowrow jsonb; finalnames jsonb;
BEGIN
SELECT oid INTO STRICT own FROM pg_catalog.pg_roles WHERE rolname='postgres';
SELECT oid INTO STRICT svc FROM pg_catalog.pg_roles WHERE rolname='service_role';
facade:=pg_catalog.to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)')::oid;
schemaid:='comprovantes35_ro'::regnamespace::oid;

-- EXCEPT ALL bidirecional: nenhuma linha velha removida, alterada ou multiplicidade perdida.
IF EXISTS((SELECT kind,k,h FROM pg_temp.ro85_cat WHERE phase='pre') EXCEPT ALL (SELECT kind,k,h FROM pg_temp.ro85_cat WHERE phase='post')) THEN
RAISE EXCEPTION 'RO85 old catalog row removed/altered' USING ERRCODE='55000'; END IF;
FOR d IN SELECT * FROM ((SELECT kind,k,h FROM pg_temp.ro85_cat WHERE phase='post') EXCEPT ALL (SELECT kind,k,h FROM pg_temp.ro85_cat WHERE phase='pre')) delta LOOP
IF d.kind NOT IN('pg_depend','pg_shdepend') THEN
IF NOT EXISTS(SELECT 1 FROM pg_temp.ro85_allow a WHERE a.kind=d.kind AND a.k=d.k) THEN RAISE EXCEPTION 'RO85 new object outside exact structural whitelist: %:%',d.kind,d.k USING ERRCODE='55000'; END IF;
ELSE
parts:=pg_catalog.string_to_array(d.k,':');
IF d.kind='pg_shdepend' THEN classid:=parts[2]::oid; objid:=parts[3]::oid; subid:=parts[4]::int; refclassid:=parts[5]::oid; refobjid:=parts[6]::oid; refsubid:=0; deptype:=parts[7];
ELSE classid:=parts[1]::oid; objid:=parts[2]::oid; subid:=parts[3]::int; refclassid:=parts[4]::oid; refobjid:=parts[5]::oid; refsubid:=parts[6]::int; deptype:=parts[7]; END IF;
SELECT c.relname INTO fromkind FROM pg_catalog.pg_class c WHERE c.oid=classid AND c.relnamespace='pg_catalog'::regnamespace;
SELECT c.relname INTO tokind FROM pg_catalog.pg_class c WHERE c.oid=refclassid AND c.relnamespace='pg_catalog'::regnamespace;
IF NOT EXISTS(SELECT 1 FROM pg_temp.ro85_allow a WHERE a.kind=fromkind AND a.k=objid::text) THEN RAISE EXCEPTION 'RO85 dependency from old/unknown object' USING ERRCODE='55000'; END IF;
IF d.kind='pg_shdepend' THEN
IF NOT coalesce((tokind='pg_authid' AND subid=0 AND ((refobjid=own AND deptype='o') OR (fromkind='pg_proc' AND objid=facade AND refobjid=svc AND deptype='a'))),false) THEN RAISE EXCEPTION 'RO85 unknown shared dependency' USING ERRCODE='55000'; END IF;
ELSIF fromkind='pg_proc' THEN
IF NOT coalesce((deptype='n' AND subid=0 AND refsubid=0 AND tokind IN('pg_namespace','pg_language','pg_type') AND (tokind<>'pg_namespace' OR refobjid IN(schemaid,2200))),false) THEN RAISE EXCEPTION 'RO85 unexpected textual function dependency' USING ERRCODE='55000'; END IF;
ELSE
IF NOT coalesce((deptype IN('n','a','i') AND fromkind IN('pg_class','pg_namespace','pg_type','pg_constraint') AND tokind IN('pg_class','pg_namespace','pg_type','pg_constraint') AND (EXISTS(SELECT 1 FROM pg_temp.ro85_allow a WHERE a.kind=tokind AND a.k=refobjid::text) OR (tokind='pg_type' AND refobjid<16384) OR (tokind='pg_namespace' AND refobjid=99))),false) THEN RAISE EXCEPTION 'RO85 unknown structural dependency' USING ERRCODE='55000'; END IF;
END IF;
END IF;
END LOOP;
IF EXISTS(SELECT 1 FROM pg_temp.ro85_allow a WHERE (SELECT count(*) FROM ((SELECT kind,k,h FROM pg_temp.ro85_cat WHERE phase='post') EXCEPT ALL (SELECT kind,k,h FROM pg_temp.ro85_cat WHERE phase='pre')) expected_delta WHERE expected_delta.kind=a.kind AND expected_delta.k=a.k)<>1) THEN RAISE EXCEPTION 'RO85 expected new object missing/duplicate' USING ERRCODE='55000'; END IF;
IF EXISTS((SELECT name,v FROM pg_temp.ro85_data WHERE phase='pre' AND name<>'public.caixa37_manifesto') EXCEPT ALL (SELECT name,v FROM pg_temp.ro85_data WHERE phase='post' AND name<>'public.caixa37_manifesto'))
OR EXISTS((SELECT name,v FROM pg_temp.ro85_data WHERE phase='post' AND name<>'public.caixa37_manifesto') EXCEPT ALL (SELECT name,v FROM pg_temp.ro85_data WHERE phase='pre' AND name<>'public.caixa37_manifesto')) THEN RAISE EXCEPTION 'RO85 old APP multiset/typeattrs/settings drift beyond one37cell' USING ERRCODE='55000'; END IF;
IF EXISTS((SELECT name,v FROM pg_temp.ro85_seq WHERE phase='pre') EXCEPT ALL (SELECT name,v FROM pg_temp.ro85_seq WHERE phase='post')) OR EXISTS((SELECT name,v FROM pg_temp.ro85_seq WHERE phase='post') EXCEPT ALL (SELECT name,v FROM pg_temp.ro85_seq WHERE phase='pre')) THEN RAISE EXCEPTION 'RO85 APP sequence definition/ACL/last_value/log_cnt/is_called drift' USING ERRCODE='55000'; END IF;
SELECT v INTO STRICT oldrow FROM pg_temp.ro85_ctl WHERE k='oldrow';
SELECT pg_catalog.to_jsonb(m) INTO STRICT nowrow FROM public.caixa37_manifesto m WHERE id=1;
IF (nowrow-'assinatura') IS DISTINCT FROM (oldrow-'assinatura') OR nowrow->>'assinatura' IS DISTINCT FROM (SELECT v#>>'{}' FROM pg_temp.ro85_ctl WHERE k='final37') THEN RAISE EXCEPTION 'RO85 final37 not single signature cell' USING ERRCODE='55000'; END IF;
SELECT coalesce(pg_catalog.jsonb_agg(n.nspname||'.'||c.relname ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C"),'[]'::jsonb) INTO finalnames FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind IN('r','p','m','f') AND n.nspname !~ '^pg_' AND n.nspname<>'information_schema';
IF finalnames IS DISTINCT FROM (SELECT pg_catalog.jsonb_agg(name ORDER BY name COLLATE "C") FROM (SELECT value->>'name' name FROM pg_catalog.jsonb_array_elements((SELECT v FROM pg_temp.ro85_ctl WHERE k='tables')) UNION ALL SELECT 'comprovantes35_ro.manifesto') q) THEN RAISE EXCEPTION 'RO85 APP list delta is not exactly new manifest' USING ERRCODE='55000'; END IF;
IF (SELECT count(*) FROM comprovantes35_ro.manifesto)<>1 THEN RAISE EXCEPTION 'RO85 exactly one new manifest row required' USING ERRCODE='55000'; END IF;
IF NOT EXISTS(SELECT 1 FROM comprovantes35_ro.manifesto m WHERE m.id=1 AND m.certified AND m.fonte=(SELECT v FROM pg_temp.ro85_ctl WHERE k='certificate') AND m.assinatura=m.fonte->>'moduleSignature') THEN RAISE EXCEPTION 'RO85 new manifest certificate row changed after all postverifiers' USING ERRCODE='55000'; END IF;

END $ro85_delta$;
DO $ro85_window$
DECLARE w jsonb;
BEGIN
w:=current_setting('cobrapro.installation_window',true)::jsonb;
IF NOT coalesce((jsonb_typeof(w)='object' AND (w->>'backendPid')::int=pg_catalog.pg_backend_pid() AND w->>'database'=current_database() AND w->>'sessionUser'=session_user::text AND w->>'protocol'='MANAGED_DDL_ROLES_ALLOCATOR_EXTERNAL_WINDOW_BACKEND_TOKEN_V1' AND w->>'contractSHA256'='683bc31840f0445f09b187b0165eb7da006ea81d2cd60af7ad789e7a0bc51d5b' AND w->>'trustedPost74Identity'='SYNTHETIC20TO74-ARCHIVE18d552e761c6e31e7ead79166091f22c4e2b3297396e1804f0b9d32f56d037da' AND w->>'token' ~ '^[a-f0-9]{64}$' AND (w->>'externalWindowMaintained')::boolean AND (w->>'managedRowWritersExcluded')::boolean AND (w->>'catalogRoleDdlExcluded')::boolean AND (w->>'sequenceAllocatorsMaintenanceExcluded')::boolean AND (w->>'issuedAt')::timestamptz<=clock_timestamp() AND (w->>'expiresAt')::timestamptz>clock_timestamp() AND (w->>'expiresAt')::timestamptz-(w->>'issuedAt')::timestamptz<=make_interval(secs=>1800)),false) THEN RAISE EXCEPTION 'RO85 external installation window declaration required; no fabricated confirmation' USING ERRCODE='55000'; END IF;
IF NOT coalesce((w IS NOT DISTINCT FROM (SELECT v FROM pg_temp.ro85_ctl WHERE k='window')),false) THEN RAISE EXCEPTION 'RO85 backend token changed' USING ERRCODE='55000'; END IF;

END $ro85_window$;
COMMIT;
