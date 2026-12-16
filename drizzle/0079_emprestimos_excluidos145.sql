--145: CANDIDATO one-shot PG17; nenhuma aplicação automática/remota.
-- Snapshot imutável e retirada OPERACIONAL: não estorna, não devolve, não apaga ledger.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='1500ms';
DO $pre145$ BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer/10000<>17
 OR current_setting('transaction_isolation')<>'read committed' OR to_regnamespace('emprestimos_excluidos145') IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname LIKE 'rpc_%emprestimos_excluidos145' LIMIT 1)
 THEN RAISE EXCEPTION '145 instalação/contexto incompatível' USING ERRCODE='55000'; END IF;
 PERFORM public.caixa37_verificar(); PERFORM inclusao52.verificar(); PERFORM emprestimos_lista60.verificar();
 PERFORM lista_controles67.verificar(); PERFORM garantias139.verificar(); PERFORM promessas143.verificar();
END $pre145$;
-- Catálogo fechado durante comparação/CAS. Nenhum corpo/ACL/config antigo é reescrito.
LOCK TABLE public.contratos,public.parcelas,public.transacoes_caixa,public.contrato_historico IN ACCESS EXCLUSIVE MODE;
CREATE FUNCTION pg_temp.w145_35() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w145$
SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.proname,pg_get_functiondef(p.oid),p.proowner,p.proacl) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace AND (p.proname LIKE 'multimodal\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%multimodal' ESCAPE '\' OR p.proname IN('ciclo_guardar','ciclo_autorizar','renovacao_consumir_capacidade','legados_guardar'))),
 'tabelas',(SELECT jsonb_agg(jsonb_build_array(c.relname,c.relowner,c.relacl,c.relrowsecurity,c.relforcerowsecurity) ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relname LIKE 'multimodal\_%' ESCAPE '\'),
 -- Superfície 0016 somente: presença/binding/def/enabled, source/signature/config,
 -- owner/ACL da função e colunas físicas usadas. Não sela perfil, linhas de users
 -- nem altera/ressela qualquer manifesto predecessor.
 'session_revocation',jsonb_build_object(
  'functions',(SELECT jsonb_agg(jsonb_build_array(p.pronamespace,p.proname,pg_get_function_identity_arguments(p.oid),p.prorettype,p.prokind,p.prosrc,p.proconfig,p.prosecdef,p.proowner,p.proacl,p.provolatile,p.proparallel,p.proisstrict,p.proleakproof,p.proargtypes,p.proallargtypes,p.proargnames,p.provariadic,p.proretset,p.pronargdefaults,p.proargdefaults) ORDER BY p.oid) FROM pg_proc p WHERE p.proname='revogar_sessoes_ao_alterar_senha'),
  'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t WHERE t.tgname='users_revogar_sessoes_ao_alterar_senha' OR t.tgfoid IN(SELECT oid FROM pg_proc WHERE proname='revogar_sessoes_ao_alterar_senha')),
  'columns',(SELECT jsonb_agg(jsonb_build_array(a.attnum,a.attname,a.atttypid,a.atttypmod,a.attnotnull,a.attacl,pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid='public.users'::regclass AND a.attnum>0 AND NOT a.attisdropped AND a.attname IN('passwordHash','password_hash','session_version')),
  'constraint',(SELECT jsonb_agg(jsonb_build_array(pg_get_constraintdef(k.oid),k.convalidated,k.condeferrable,k.condeferred) ORDER BY k.oid) FROM pg_constraint k WHERE k.conrelid='public.users'::regclass AND k.conname='users_session_version_nonnegative')),
 'colunas',(SELECT jsonb_agg(jsonb_build_array(a.attrelid,a.attnum,a.attname,format_type(a.atttypid,a.atttypmod),a.attnotnull,a.attacl,pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum JOIN pg_class c ON c.oid=a.attrelid WHERE a.attnum>0 AND NOT a.attisdropped AND c.relnamespace='public'::regnamespace AND (c.relname LIKE 'multimodal\_%' ESCAPE '\' OR c.relname IN('contratos','parcelas','transacoes_caixa','contrato_historico','contas_caixa','clientes','koletores','ciclo_autorizacoes','ciclo_despesas_autorizacoes','renovacao_capacidades','legados_capacidades','legados_operacoes'))),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relname LIKE 'multimodal\_%' ESCAPE '\'),
 'roles',(SELECT jsonb_agg(jsonb_build_array(r.oid,r.rolname,r.rolsuper,r.rolcreaterole,r.rolbypassrls) ORDER BY r.oid) FROM pg_roles r WHERE r.rolname IN(current_user,'service_role','anon','authenticated')),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY m.roleid,m.member,m.grantor) FROM pg_auth_members m WHERE m.member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated'))),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(k.conrelid,k.conname,pg_get_constraintdef(k.oid),k.convalidated,k.condeferrable,k.condeferred) ORDER BY k.oid) FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid WHERE c.relnamespace='public'::regnamespace AND (c.relname LIKE 'multimodal\_%' ESCAPE '\' OR c.relname IN('contratos','parcelas','transacoes_caixa','contrato_historico','contas_caixa','clientes','koletores','ciclo_autorizacoes','ciclo_despesas_autorizacoes','renovacao_capacidades','legados_capacidades','legados_operacoes'))),
 'external_acl',(SELECT jsonb_agg(jsonb_build_array(c.relname,c.relowner,c.relacl,c.relrowsecurity,c.relforcerowsecurity) ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relname IN('ciclo_autorizacoes','ciclo_despesas_autorizacoes','renovacao_capacidades','legados_capacidades','legados_operacoes')),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(t.tgname,pg_get_triggerdef(t.oid),t.tgenabled) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE NOT t.tgisinternal AND c.relnamespace='public'::regnamespace AND (c.relname LIKE 'multimodal\_%' ESCAPE '\' OR c.relname IN('contratos','parcelas','transacoes_caixa','contrato_historico','contas_caixa','clientes','koletores','ciclo_autorizacoes','ciclo_despesas_autorizacoes','renovacao_capacidades','legados_capacidades','legados_operacoes')))
 );
$w145$;
CREATE FUNCTION pg_temp.w145_37() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w145$
SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\'),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated'))));
$w145$;
CREATE FUNCTION pg_temp.w145_60() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w145$
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='emprestimos_lista60'::regnamespace OR p.oid='public.rpc_lista_emprestimos60(integer)'::regprocedure OR p.oid='extensions.digest(text,text)'::regprocedure),
 'namespaces',(SELECT jsonb_agg(to_jsonb(n) ORDER BY n.oid) FROM pg_namespace n WHERE n.nspname IN('emprestimos_lista60','extensions','public','obrigacoes51','private47','manutencao48','inclusao52','sucessores53')),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.oid IN(SELECT to_regclass(x) FROM unnest(ARRAY['inclusao52.adicionais','obrigacoes51.adicionais','obrigacoes51.arquivos','obrigacoes51.cancelamentos','obrigacoes51.encerramentos','obrigacoes51.operacoes','private47.cadeia','private47.cotacoes','private47.operacoes','private47.recebimentos','public.caixa37_capacidades','public.caixa37_contas','public.caixa37_operacoes','public.caixa37_pernas','public.ciclo_estados','public.clientes','public.contas_caixa','public.contrato_historico','public.contratos','public.emprestimos_rpc_operacoes','public.emprestimos_rpc_origens','public.koletores','public.legados_estados','public.multa36_encargos','public.multa36_estados','public.multa36_operacoes','public.multa36_origens','public.multa36_pernas','public.multa36_renovacoes','public.multimodal_estados','public.multimodal_operacoes','public.multimodal_origens','public.multimodal_pernas','public.multimodal_renovacoes','public.parcelas','public.reparcelamento43_cadeia','public.reparcelamento43_estados','public.reparcelamento43_operacoes','public.reparcelamento43_recebimentos','public.transacoes_caixa','public.users','sucessores53.operacoes','public.configuracoes']) x) OR c.relnamespace='emprestimos_lista60'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attnum>0 AND (c.oid IN(SELECT to_regclass(x) FROM unnest(ARRAY['inclusao52.adicionais','obrigacoes51.adicionais','obrigacoes51.arquivos','obrigacoes51.cancelamentos','obrigacoes51.encerramentos','obrigacoes51.operacoes','private47.cadeia','private47.cotacoes','private47.operacoes','private47.recebimentos','public.caixa37_capacidades','public.caixa37_contas','public.caixa37_operacoes','public.caixa37_pernas','public.ciclo_estados','public.clientes','public.contas_caixa','public.contrato_historico','public.contratos','public.emprestimos_rpc_operacoes','public.emprestimos_rpc_origens','public.koletores','public.legados_estados','public.multa36_encargos','public.multa36_estados','public.multa36_operacoes','public.multa36_origens','public.multa36_pernas','public.multa36_renovacoes','public.multimodal_estados','public.multimodal_operacoes','public.multimodal_origens','public.multimodal_pernas','public.multimodal_renovacoes','public.parcelas','public.reparcelamento43_cadeia','public.reparcelamento43_estados','public.reparcelamento43_operacoes','public.reparcelamento43_recebimentos','public.transacoes_caixa','public.users','sucessores53.operacoes','public.configuracoes']) x) OR c.relnamespace='emprestimos_lista60'::regnamespace)),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.conrelid IN(SELECT to_regclass(x) FROM unnest(ARRAY['inclusao52.adicionais','obrigacoes51.adicionais','obrigacoes51.arquivos','obrigacoes51.cancelamentos','obrigacoes51.encerramentos','obrigacoes51.operacoes','private47.cadeia','private47.cotacoes','private47.operacoes','private47.recebimentos','public.caixa37_capacidades','public.caixa37_contas','public.caixa37_operacoes','public.caixa37_pernas','public.ciclo_estados','public.clientes','public.contas_caixa','public.contrato_historico','public.contratos','public.emprestimos_rpc_operacoes','public.emprestimos_rpc_origens','public.koletores','public.legados_estados','public.multa36_encargos','public.multa36_estados','public.multa36_operacoes','public.multa36_origens','public.multa36_pernas','public.multa36_renovacoes','public.multimodal_estados','public.multimodal_operacoes','public.multimodal_origens','public.multimodal_pernas','public.multimodal_renovacoes','public.parcelas','public.reparcelamento43_cadeia','public.reparcelamento43_estados','public.reparcelamento43_operacoes','public.reparcelamento43_recebimentos','public.transacoes_caixa','public.users','sucessores53.operacoes','public.configuracoes']) x) OR k.connamespace='emprestimos_lista60'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p WHERE p.polrelid IN(SELECT to_regclass(x) FROM unnest(ARRAY['inclusao52.adicionais','obrigacoes51.adicionais','obrigacoes51.arquivos','obrigacoes51.cancelamentos','obrigacoes51.encerramentos','obrigacoes51.operacoes','private47.cadeia','private47.cotacoes','private47.operacoes','private47.recebimentos','public.caixa37_capacidades','public.caixa37_contas','public.caixa37_operacoes','public.caixa37_pernas','public.ciclo_estados','public.clientes','public.contas_caixa','public.contrato_historico','public.contratos','public.emprestimos_rpc_operacoes','public.emprestimos_rpc_origens','public.koletores','public.legados_estados','public.multa36_encargos','public.multa36_estados','public.multa36_operacoes','public.multa36_origens','public.multa36_pernas','public.multa36_renovacoes','public.multimodal_estados','public.multimodal_operacoes','public.multimodal_origens','public.multimodal_pernas','public.multimodal_renovacoes','public.parcelas','public.reparcelamento43_cadeia','public.reparcelamento43_estados','public.reparcelamento43_operacoes','public.reparcelamento43_recebimentos','public.transacoes_caixa','public.users','sucessores53.operacoes','public.configuracoes']) x) OR p.polrelid='emprestimos_lista60.manifesto'::regclass),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t WHERE t.tgrelid IN(SELECT to_regclass(x) FROM unnest(ARRAY['inclusao52.adicionais','obrigacoes51.adicionais','obrigacoes51.arquivos','obrigacoes51.cancelamentos','obrigacoes51.encerramentos','obrigacoes51.operacoes','private47.cadeia','private47.cotacoes','private47.operacoes','private47.recebimentos','public.caixa37_capacidades','public.caixa37_contas','public.caixa37_operacoes','public.caixa37_pernas','public.ciclo_estados','public.clientes','public.contas_caixa','public.contrato_historico','public.contratos','public.emprestimos_rpc_operacoes','public.emprestimos_rpc_origens','public.koletores','public.legados_estados','public.multa36_encargos','public.multa36_estados','public.multa36_operacoes','public.multa36_origens','public.multa36_pernas','public.multa36_renovacoes','public.multimodal_estados','public.multimodal_operacoes','public.multimodal_origens','public.multimodal_pernas','public.multimodal_renovacoes','public.parcelas','public.reparcelamento43_cadeia','public.reparcelamento43_estados','public.reparcelamento43_operacoes','public.reparcelamento43_recebimentos','public.transacoes_caixa','public.users','sucessores53.operacoes','public.configuracoes']) x)),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated','postgres')),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated')))
 );
$w145$;
CREATE TEMP TABLE witness145 ON COMMIT DROP AS SELECT
 pg_temp.w145_35() raw35,pg_temp.w145_37() raw37,pg_temp.w145_60() raw60,
 (SELECT to_jsonb(m) FROM public.multimodal_manifesto m WHERE id=1 LIMIT 1) seal35,
 (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) seal37,
 (SELECT to_jsonb(m) FROM emprestimos_lista60.manifesto m WHERE id=1 LIMIT 1) seal60;
DO $w145$ DECLARE w record; BEGIN
 SELECT * INTO STRICT w FROM witness145 LIMIT 1;
 IF public.caixa37_hash(w.raw35) IS DISTINCT FROM w.seal35->>'assinatura'
 OR public.caixa37_hash(w.raw37) IS DISTINCT FROM w.seal37->>'assinatura'
 OR public.caixa37_hash(w.raw60) IS DISTINCT FROM w.seal60->>'assinatura'
 THEN RAISE EXCEPTION '145 pré-imagem não corresponde aos selos; rollback sem adoção' USING ERRCODE='55000'; END IF;
END $w145$;
CREATE SCHEMA emprestimos_excluidos145;
REVOKE ALL ON SCHEMA emprestimos_excluidos145 FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA emprestimos_excluidos145 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE FUNCTION emprestimos_excluidos145.hash(j jsonb) RETURNS text LANGUAGE sql IMMUTABLE STRICT SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ SELECT encode(sha256(convert_to(j::text,'UTF8')),'hex') $$;
CREATE FUNCTION emprestimos_excluidos145.imutavel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ BEGIN RAISE EXCEPTION '145 cópia/trilha imutável' USING ERRCODE='42501'; END $$;
CREATE TABLE emprestimos_excluidos145.instalacao(id integer PRIMARY KEY CHECK(id=1),metadata_hash text NOT NULL CHECK(metadata_hash ~ '^[a-f0-9]{64}$'));
CREATE TABLE emprestimos_excluidos145.exclusoes(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),owner_id integer NOT NULL CHECK(owner_id>0),generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),
 contrato_id integer NOT NULL CHECK(contrato_id>0),cliente_id integer NOT NULL CHECK(cliente_id>0),koletor_id integer,
 autor_id integer NOT NULL CHECK(autor_id=owner_id),autor_nome text,motivo text NOT NULL CHECK(char_length(motivo) BETWEEN 3 AND 500 AND motivo=btrim(motivo)),
 registrado_em timestamptz NOT NULL DEFAULT clock_timestamp(),data_efetiva date NOT NULL,versao integer NOT NULL CHECK(versao=1),
 snapshot jsonb NOT NULL CHECK(jsonb_typeof(snapshot)='object'),snapshot_hash text NOT NULL CHECK(snapshot_hash=emprestimos_excluidos145.hash(snapshot)),
 impacto jsonb NOT NULL CHECK(jsonb_typeof(impacto)='object'),request_id uuid NOT NULL,
 UNIQUE(owner_id,generation,contrato_id),UNIQUE(owner_id,generation,request_id)
);
CREATE INDEX exclusoes145_lista ON emprestimos_excluidos145.exclusoes(owner_id,generation,registrado_em DESC,id DESC);
CREATE TABLE emprestimos_excluidos145.intencoes(
 owner_id integer NOT NULL CHECK(owner_id>0),generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),request_id uuid NOT NULL,
 request jsonb NOT NULL,payload_hash text NOT NULL CHECK(payload_hash=emprestimos_excluidos145.hash(request)),
 status text NOT NULL CHECK(status IN('confirmada','nao_executada')),exclusao_id uuid,
 registrado_em timestamptz NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(owner_id,generation,request_id),
 CHECK((status='confirmada')=(exclusao_id IS NOT NULL))
);
DO $private145$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['instalacao','exclusoes','intencoes'] LOOP
 EXECUTE format('ALTER TABLE emprestimos_excluidos145.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE TRIGGER imutavel145 BEFORE UPDATE OR DELETE ON emprestimos_excluidos145.%I FOR EACH ROW EXECUTE FUNCTION emprestimos_excluidos145.imutavel()',t);
 EXECUTE format('CREATE TRIGGER sem_truncate145 BEFORE TRUNCATE ON emprestimos_excluidos145.%I FOR EACH STATEMENT EXECUTE FUNCTION emprestimos_excluidos145.imutavel()',t);
 END LOOP;
END $private145$;
REVOKE ALL ON ALL TABLES IN SCHEMA emprestimos_excluidos145 FROM PUBLIC,anon,authenticated,service_role;
-- Snapshot e intenção confirmada devem existir juntos no MESMO commit.
CREATE FUNCTION emprestimos_excluidos145.commit_check() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 IF TG_TABLE_NAME='exclusoes' THEN
 IF NOT EXISTS(SELECT 1 FROM emprestimos_excluidos145.intencoes i WHERE i.owner_id=NEW.owner_id AND i.generation=NEW.generation AND i.request_id=NEW.request_id AND i.status='confirmada' AND i.exclusao_id=NEW.id AND (i.request->>'contratoId')::integer=NEW.contrato_id LIMIT 1)
 THEN RAISE EXCEPTION '145 snapshot sem intenção confirmada' USING ERRCODE='23514'; END IF;
 ELSIF NEW.status='confirmada' THEN
 IF NOT EXISTS(SELECT 1 FROM emprestimos_excluidos145.exclusoes e WHERE e.id=NEW.exclusao_id AND e.owner_id=NEW.owner_id AND e.generation=NEW.generation AND e.request_id=NEW.request_id LIMIT 1)
 THEN RAISE EXCEPTION '145 intenção sem snapshot' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER complete145 AFTER INSERT ON emprestimos_excluidos145.exclusoes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION emprestimos_excluidos145.commit_check();
CREATE CONSTRAINT TRIGGER complete145 AFTER INSERT ON emprestimos_excluidos145.intencoes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION emprestimos_excluidos145.commit_check();
CREATE FUNCTION emprestimos_excluidos145.autorizar(uid integer,g bigint,destrutivo boolean DEFAULT false) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='1500ms' AS $$
DECLARE states jsonb;v jsonb;ks jsonb;k integer;
BEGIN
 IF uid IS NULL OR uid<=0 OR g IS NULL OR g NOT BETWEEN 0 AND 9007199254740991 OR current_setting('server_version_num')::integer/10000<>17 OR current_setting('transaction_isolation')<>'read committed'
 THEN RAISE EXCEPTION '145 escopo inválido' USING ERRCODE='42501'; END IF;
 -- Mutex por owner: listagem/corte, execução e fence de não execução serializam.
 PERFORM pg_advisory_xact_lock(145145,uid);
 SELECT coalesce(jsonb_agg(x.valor),'[]'::jsonb) INTO states FROM
 (SELECT valor FROM public.configuracoes WHERE chave='__cobrapro_data_generation131' AND user_id IS NULL LIMIT 2 FOR SHARE NOWAIT) x LIMIT 1;
 IF jsonb_array_length(states)<>1 THEN RAISE EXCEPTION '145 geração indisponível' USING ERRCODE='55000'; END IF;
 BEGIN v:=CASE WHEN jsonb_typeof(states->0)='string' THEN (states->>0)::jsonb ELSE states->0 END;
 EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION '145 geração inválida' USING ERRCODE='55000'; END;
 IF jsonb_typeof(v) IS DISTINCT FROM 'object' OR NOT v ?& ARRAY['generation','maintenance'] OR (SELECT count(*) FROM jsonb_object_keys(v) LIMIT 1)<>2
 OR jsonb_typeof(v->'generation') IS DISTINCT FROM 'number' OR v->>'generation' !~ '^(0|[1-9][0-9]*)$' OR (v->>'generation')::numeric IS DISTINCT FROM g::numeric OR v->'maintenance' IS DISTINCT FROM 'false'::jsonb
 THEN RAISE EXCEPTION '145 geração/maintenance incompatível' USING ERRCODE='55000'; END IF;
 PERFORM 1 FROM public.users WHERE id=uid AND role::text IN('user','admin') LIMIT 1 FOR SHARE NOWAIT;
 IF NOT FOUND THEN RAISE EXCEPTION '145 sessão inválida' USING ERRCODE='42501'; END IF;
 LOCK TABLE public.koletores IN SHARE MODE NOWAIT;
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.id),'[]'::jsonb) INTO ks FROM
 (SELECT id,perfil,ativo FROM public.koletores WHERE user_id=uid ORDER BY id LIMIT 2) x LIMIT 1;
 IF jsonb_array_length(ks)>1 OR (jsonb_array_length(ks)=1 AND (coalesce(ks->0->>'perfil','') NOT IN('admin','gerente','koletor') OR ks->0->'ativo' IS DISTINCT FROM 'true'::jsonb))
 THEN RAISE EXCEPTION '145 perfil não autorizado' USING ERRCODE='42501'; END IF;
 IF ks->0->>'perfil'='koletor' THEN k:=(ks->0->>'id')::integer; END IF;
 IF destrutivo AND k IS NOT NULL THEN RAISE EXCEPTION '145 exclusão exige gestor' USING ERRCODE='42501'; END IF;
 RETURN k;
END $$;
CREATE FUNCTION emprestimos_excluidos145.capturar(uid integer,cid integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE c public.contratos%ROWTYPE;cl jsonb;ps jsonb;mov jsonb;pag jsonb;estado jsonb;autor jsonb;
BEGIN
 -- Mesmo protocolo 22022(contas) ->34034(owner)->34035(contrato)->rows dos writers34/35/51.
 -- A rotina51 valida origem/provas e todos vínculos do ledger antes da cópia.
 SELECT * INTO c FROM public.contratos WHERE id=cid AND user_id=uid LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION '145 contrato próprio indisponível' USING ERRCODE='42501'; END IF;
 IF c.modalidade='cheque' THEN RAISE EXCEPTION '145 cheques fora do escopo autorizado' USING ERRCODE='0A000'; END IF;
 estado:=obrigacoes51.estado(uid,cid);
 SELECT * INTO c FROM public.contratos WHERE id=cid AND user_id=uid LIMIT 1;
 IF EXISTS(SELECT 1 FROM emprestimos_excluidos145.exclusoes WHERE owner_id=uid AND contrato_id=cid LIMIT 1)
 THEN RAISE EXCEPTION '145 contrato já excluído' USING ERRCODE='40001'; END IF;
 IF EXISTS(SELECT 1 FROM public.multimodal_operacoes WHERE user_id=uid AND (request->>'contratoId')::integer=cid AND resultado IS NULL LIMIT 1)
 OR EXISTS(SELECT 1 FROM public.legados_operacoes WHERE contrato_id=cid AND resultado IS NULL LIMIT 1)
 OR EXISTS(SELECT 1 FROM obrigacoes51.operacoes WHERE contrato_id=cid AND resultado IS NULL LIMIT 1)
 THEN RAISE EXCEPTION '145 intenção financeira incompleta' USING ERRCODE='55000'; END IF;
 IF c.valor_principal IS NULL OR c.valor_principal<0 OR c.valor_principal::text IN('NaN','Infinity','-Infinity') OR c.valor_principal<>round(c.valor_principal,2)
 THEN RAISE EXCEPTION '145 capital original sem prova válida' USING ERRCODE='23514'; END IF;
 SELECT jsonb_build_object('id',x.id,'nome',x.nome,'cpf',to_jsonb(x)->>'cpf_cnpj') INTO cl FROM public.clientes x WHERE id=c.cliente_id AND user_id=uid LIMIT 1;
 IF cl IS NULL OR cl->>'nome' IS NULL THEN RAISE EXCEPTION '145 cliente mínimo indisponível' USING ERRCODE='42501'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY p.id),'[]'::jsonb) INTO ps FROM public.parcelas p WHERE contrato_id=cid LIMIT 1;
 -- Somente movimentos deste contrato/parcelas, NUNCA o livro inteiro das contas de uma prova antiga.
 SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.id),'[]'::jsonb) INTO mov FROM public.transacoes_caixa t
 WHERE t.contrato_id=cid OR t.parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid) LIMIT 1;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(mov) t WHERE t->>'tipo' NOT IN('entrada','saida') OR t->>'tipo' IS NULL OR t->>'valor' IS NULL
 OR (t->>'valor')::numeric<0 OR (t->>'valor')::numeric<>round((t->>'valor')::numeric,2) OR t->>'valor' IN('NaN','Infinity','-Infinity'))
 THEN RAISE EXCEPTION '145 movimento sem valor/tipo válido' USING ERRCODE='23514'; END IF;
 SELECT coalesce(jsonb_agg(t||jsonb_build_object('principal',NULL,'juros',NULL,'encargos',NULL,'forma',NULL,'autor',NULL) ORDER BY (t->>'id')::integer),'[]'::jsonb) INTO pag
 FROM jsonb_array_elements(mov) t WHERE t->>'tipo'='entrada' AND (t->>'parcela_id' IS NOT NULL OR t->>'categoria'='pagamento_parcela') LIMIT 1;
 SELECT jsonb_build_object('id',id,'nome',to_jsonb(u)->>'name') INTO autor FROM public.users u WHERE id=uid LIMIT 1;
 RETURN jsonb_build_object('contrato',to_jsonb(c),'cliente',cl,'parcelas',ps,'pagamentos',pag,'movimentos',mov,
 'estadoObrigacoes',estado,'componentesPagamentos','nao_disponiveis_no_ledger','autor',autor);
END $$;
CREATE FUNCTION emprestimos_excluidos145.impacto(s jsonb) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT jsonb_build_object('capitalOriginal',(s->'contrato'->>'valor_principal')::numeric(30,2)::text,
 'saldoObrigacaoRetirado',coalesce((SELECT sum((p->>'obrigacaoAtual')::numeric) FROM jsonb_array_elements(s->'estadoObrigacoes'->'parcelas') p),0)::numeric(30,2)::text,
 'entradasRetiradas',coalesce((SELECT sum((t->>'valor')::numeric) FROM jsonb_array_elements(s->'movimentos') t WHERE t->>'tipo'='entrada'),0)::numeric(30,2)::text,
 'saidasRetiradas',coalesce((SELECT sum((t->>'valor')::numeric) FROM jsonb_array_elements(s->'movimentos') t WHERE t->>'tipo'='saida'),0)::numeric(30,2)::text,
 'liquidoRetirado',coalesce((SELECT sum(CASE WHEN t->>'tipo'='entrada' THEN (t->>'valor')::numeric ELSE -(t->>'valor')::numeric END) FROM jsonb_array_elements(s->'movimentos') t),0)::numeric(30,2)::text,
 'quantidadePagamentos',jsonb_array_length(s->'pagamentos'),'caixaRealAlterado',false)
$$;
CREATE FUNCTION emprestimos_excluidos145.dto(e emprestimos_excluidos145.exclusoes) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT jsonb_build_object('id',e.id,'ownerId',e.owner_id,'generation',e.generation,'contratoId',e.contrato_id,'clienteId',e.cliente_id,
 'autorId',e.autor_id,'autorNome',e.autor_nome,'motivo',e.motivo,'registradoEm',e.registrado_em,'dataEfetiva',to_char(e.data_efetiva,'YYYY-MM-DD'),
 'versao',e.versao,'snapshotHash',e.snapshot_hash,'snapshot',e.snapshot,'snapshotCanonical',e.snapshot::text,'impacto',e.impacto)
$$;
CREATE FUNCTION emprestimos_excluidos145.validar_request(q jsonb) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE cid integer;d date;
BEGIN
 IF q IS NULL OR jsonb_typeof(q) IS DISTINCT FROM 'object' OR octet_length(q::text)>8000
 OR (SELECT count(*) FROM jsonb_object_keys(q) LIMIT 1)<>7 OR NOT q ?& ARRAY['contratoId','estadoHash','referencia','motivo','destinoSaldo','reconheceRetirada','reconheceSemDevolucao']
 OR jsonb_typeof(q->'contratoId') IS DISTINCT FROM 'number' OR q->>'contratoId' !~ '^[1-9][0-9]*$'
 OR jsonb_typeof(q->'estadoHash') IS DISTINCT FROM 'string' OR q->>'estadoHash' !~ '^[a-f0-9]{64}$'
 OR jsonb_typeof(q->'referencia') IS DISTINCT FROM 'string' OR q->>'referencia' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
 OR jsonb_typeof(q->'motivo') IS DISTINCT FROM 'string' OR char_length(q->>'motivo') NOT BETWEEN 3 AND 500 OR q->>'motivo'<>btrim(q->>'motivo') OR q->>'motivo' ~ '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]'
 OR q->'destinoSaldo' IS DISTINCT FROM '"retirada_operacional"'::jsonb OR q->'reconheceRetirada' IS DISTINCT FROM 'true'::jsonb OR q->'reconheceSemDevolucao' IS DISTINCT FROM 'true'::jsonb
 THEN RAISE EXCEPTION '145 pedido/consentimento inválido' USING ERRCODE='22023'; END IF;
 cid:=(q->>'contratoId')::integer;d:=(q->>'referencia')::date;
 IF cid<=0 OR NOT isfinite(d) OR d NOT BETWEEN DATE '0001-01-01' AND DATE '9999-12-31' OR to_char(d,'YYYY-MM-DD')<>q->>'referencia'
 THEN RAISE EXCEPTION '145 data/contrato inválido' USING ERRCODE='22023'; END IF;
 RETURN cid;
END $$;
CREATE FUNCTION emprestimos_excluidos145.resultado(i emprestimos_excluidos145.intencoes) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE e emprestimos_excluidos145.exclusoes%ROWTYPE;r jsonb;
BEGIN
 r:=jsonb_build_object('ownerId',i.owner_id,'generation',i.generation,'requestId',i.request_id,'request',i.request,'payloadHash',i.payload_hash,'status',i.status);
 IF i.status='confirmada' THEN
 SELECT * INTO e FROM emprestimos_excluidos145.exclusoes WHERE id=i.exclusao_id AND owner_id=i.owner_id AND generation=i.generation AND request_id=i.request_id LIMIT 1;
 IF NOT FOUND OR e.snapshot_hash IS DISTINCT FROM emprestimos_excluidos145.hash(e.snapshot) THEN RAISE EXCEPTION '145 prova terminal divergente' USING ERRCODE='55000'; END IF;
 r:=r||jsonb_build_object('exclusao',emprestimos_excluidos145.dto(e));
 END IF;
 RETURN r;
END $$;
-- Guardas aditivas: não mudam corpos antigos. Try-lock evita inversão com writers.
CREATE FUNCTION emprestimos_excluidos145.guardar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE a jsonb;b jsonb;cids integer[];cid integer;
BEGIN
 IF TG_OP<>'INSERT' THEN a:=to_jsonb(OLD); END IF; IF TG_OP<>'DELETE' THEN b:=to_jsonb(NEW); END IF;
 IF TG_TABLE_NAME='contratos' THEN cids:=ARRAY[(a->>'id')::integer,(b->>'id')::integer,(a->>'contrato_origem_id')::integer,(b->>'contrato_origem_id')::integer];
 ELSE cids:=ARRAY[(a->>'contrato_id')::integer,(b->>'contrato_id')::integer] || ARRAY(SELECT contrato_id FROM public.parcelas WHERE id IN((a->>'parcela_id')::integer,(b->>'parcela_id')::integer)); END IF;
 FOR cid IN SELECT DISTINCT x FROM unnest(cids) x WHERE x IS NOT NULL ORDER BY x LOOP
 IF NOT pg_try_advisory_xact_lock(34035,cid) THEN RAISE EXCEPTION '145 contrato concorrente' USING ERRCODE='40001'; END IF;
 -- READ COMMITTED após a trava do mesmo writer. Tombstone independe de generation atual para impedir reabertura física.
 IF EXISTS(SELECT 1 FROM emprestimos_excluidos145.exclusoes WHERE contrato_id=cid LIMIT 1)
 THEN RAISE EXCEPTION '145 contrato excluído; nova operação bloqueada' USING ERRCODE='55000'; END IF;
 END LOOP;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END $$;
CREATE TRIGGER exclusoes145_guard BEFORE INSERT OR UPDATE OR DELETE ON public.contratos FOR EACH ROW EXECUTE FUNCTION emprestimos_excluidos145.guardar();
CREATE TRIGGER exclusoes145_guard BEFORE INSERT OR UPDATE OR DELETE ON public.parcelas FOR EACH ROW EXECUTE FUNCTION emprestimos_excluidos145.guardar();
CREATE TRIGGER exclusoes145_guard BEFORE INSERT OR UPDATE OR DELETE ON public.transacoes_caixa FOR EACH ROW EXECUTE FUNCTION emprestimos_excluidos145.guardar();
CREATE TRIGGER exclusoes145_guard BEFORE INSERT OR UPDATE OR DELETE ON public.contrato_historico FOR EACH ROW EXECUTE FUNCTION emprestimos_excluidos145.guardar();
CREATE FUNCTION emprestimos_excluidos145.metadata() RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT emprestimos_excluidos145.hash(jsonb_build_object(
 'schema',(SELECT to_jsonb(n) FROM pg_namespace n WHERE nspname='emprestimos_excluidos145' LIMIT 1),
 'functions',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='emprestimos_excluidos145'::regnamespace OR (p.pronamespace='public'::regnamespace AND p.proname LIKE 'rpc_%emprestimos_excluidos145')),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='emprestimos_excluidos145'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='emprestimos_excluidos145'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='emprestimos_excluidos145'::regnamespace OR t.tgname='exclusoes145_guard'),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='emprestimos_excluidos145'::regnamespace),
 'indexes',(SELECT jsonb_agg(to_jsonb(i) ORDER BY i.indexrelid) FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='emprestimos_excluidos145'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='emprestimos_excluidos145'::regnamespace)))
$$;
CREATE FUNCTION emprestimos_excluidos145.verificar() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 IF current_setting('server_version_num')::integer/10000<>17 OR current_setting('transaction_isolation')<>'read committed'
 OR (SELECT metadata_hash FROM emprestimos_excluidos145.instalacao WHERE id=1 LIMIT 1) IS DISTINCT FROM emprestimos_excluidos145.metadata()
 THEN RAISE EXCEPTION '145 metadata/ACL/RLS/guardas incompatível' USING ERRCODE='55000'; END IF;
END $$;
CREATE FUNCTION public.rpc_cotar_emprestimos_excluidos145(p_user_id integer,p_generation bigint,p_contrato_id integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE s jsonb;d date;
BEGIN
 PERFORM emprestimos_excluidos145.verificar(); PERFORM emprestimos_excluidos145.autorizar(p_user_id,p_generation,true);
 s:=emprestimos_excluidos145.capturar(p_user_id,p_contrato_id);d:=(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date;
 RETURN jsonb_build_object('ownerId',p_user_id,'generation',p_generation,'contratoId',p_contrato_id,
 'estadoHash',emprestimos_excluidos145.hash(jsonb_build_object('snapshot',s,'generation',p_generation,'referencia',to_char(d,'YYYY-MM-DD'))),
 'referencia',to_char(d,'YYYY-MM-DD'),'impacto',emprestimos_excluidos145.impacto(s),'snapshot',s,'snapshotCanonical',s::text);
END $$;
CREATE FUNCTION public.rpc_executar_emprestimos_excluidos145(p_user_id integer,p_generation bigint,p_request_id uuid,p_request jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE cid integer;i emprestimos_excluidos145.intencoes%ROWTYPE;e emprestimos_excluidos145.exclusoes%ROWTYPE;s jsonb;d date;
BEGIN
 PERFORM emprestimos_excluidos145.verificar(); PERFORM emprestimos_excluidos145.autorizar(p_user_id,p_generation,true);
 cid:=emprestimos_excluidos145.validar_request(p_request);
 IF p_request_id IS NULL THEN RAISE EXCEPTION '145 UUID obrigatório' USING ERRCODE='22023'; END IF;
 SELECT * INTO i FROM emprestimos_excluidos145.intencoes WHERE owner_id=p_user_id AND generation=p_generation AND request_id=p_request_id LIMIT 1;
 IF FOUND THEN
 IF i.request IS DISTINCT FROM p_request OR i.payload_hash IS DISTINCT FROM emprestimos_excluidos145.hash(p_request) THEN RAISE EXCEPTION '145 UUID/payload conflitante' USING ERRCODE='23505'; END IF;
 IF i.status='nao_executada' THEN RAISE EXCEPTION '145 UUID terminalmente não executado' USING ERRCODE='23505'; END IF;
 RETURN emprestimos_excluidos145.resultado(i);
 END IF;
 s:=emprestimos_excluidos145.capturar(p_user_id,cid);d:=(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date;
 IF p_request->>'referencia' IS DISTINCT FROM to_char(d,'YYYY-MM-DD') OR p_request->>'estadoHash' IS DISTINCT FROM emprestimos_excluidos145.hash(jsonb_build_object('snapshot',s,'generation',p_generation,'referencia',to_char(d,'YYYY-MM-DD')))
 THEN RAISE EXCEPTION '145 prévia obsoleta; nenhuma exclusão' USING ERRCODE='40001'; END IF;
 INSERT INTO emprestimos_excluidos145.exclusoes(owner_id,generation,contrato_id,cliente_id,koletor_id,autor_id,autor_nome,motivo,data_efetiva,versao,snapshot,snapshot_hash,impacto,request_id)
 VALUES(p_user_id,p_generation,cid,(s->'cliente'->>'id')::integer,(s->'contrato'->>'koletor_id')::integer,p_user_id,s->'autor'->>'nome',p_request->>'motivo',d,1,s,emprestimos_excluidos145.hash(s),emprestimos_excluidos145.impacto(s),p_request_id) RETURNING * INTO e;
 INSERT INTO emprestimos_excluidos145.intencoes(owner_id,generation,request_id,request,payload_hash,status,exclusao_id)
 VALUES(p_user_id,p_generation,p_request_id,p_request,emprestimos_excluidos145.hash(p_request),'confirmada',e.id) RETURNING * INTO i;
 IF (clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date<>d THEN RAISE EXCEPTION '145 virada civil; rollback' USING ERRCODE='40001'; END IF;
 RETURN emprestimos_excluidos145.resultado(i);
END $$;
CREATE FUNCTION public.rpc_conferir_emprestimos_excluidos145(p_user_id integer,p_generation bigint,p_request_id uuid,p_request jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE cid integer;i emprestimos_excluidos145.intencoes%ROWTYPE;
BEGIN
 PERFORM emprestimos_excluidos145.verificar(); PERFORM emprestimos_excluidos145.autorizar(p_user_id,p_generation,true);
 cid:=emprestimos_excluidos145.validar_request(p_request);
 IF p_request_id IS NULL THEN RAISE EXCEPTION '145 UUID obrigatório' USING ERRCODE='22023'; END IF;
 SELECT * INTO i FROM emprestimos_excluidos145.intencoes WHERE owner_id=p_user_id AND generation=p_generation AND request_id=p_request_id LIMIT 1;
 IF FOUND THEN
 IF i.request IS DISTINCT FROM p_request OR i.payload_hash IS DISTINCT FROM emprestimos_excluidos145.hash(p_request) THEN RAISE EXCEPTION '145 UUID/payload conflitante' USING ERRCODE='23505'; END IF;
 RETURN emprestimos_excluidos145.resultado(i);
 END IF;
 -- Sob o mesmo mutex do executor. O fence é persistido; uma execução tardia deste UUID não passa.
 PERFORM 1 FROM public.contratos c JOIN public.clientes cl ON cl.id=c.cliente_id WHERE c.id=cid AND c.user_id=p_user_id AND cl.user_id=p_user_id LIMIT 1 FOR SHARE OF c,cl NOWAIT;
 IF NOT FOUND THEN RAISE EXCEPTION '145 contrato próprio indisponível' USING ERRCODE='42501'; END IF;
 INSERT INTO emprestimos_excluidos145.intencoes(owner_id,generation,request_id,request,payload_hash,status)
 VALUES(p_user_id,p_generation,p_request_id,p_request,emprestimos_excluidos145.hash(p_request),'nao_executada') RETURNING * INTO i;
 RETURN emprestimos_excluidos145.resultado(i);
END $$;
CREATE FUNCTION public.rpc_detalhe_emprestimos_excluidos145(p_user_id integer,p_generation bigint,p_exclusao_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE k integer;e emprestimos_excluidos145.exclusoes%ROWTYPE;
BEGIN
 PERFORM emprestimos_excluidos145.verificar();k:=emprestimos_excluidos145.autorizar(p_user_id,p_generation,false);
 SELECT * INTO e FROM emprestimos_excluidos145.exclusoes WHERE id=p_exclusao_id AND owner_id=p_user_id AND generation=p_generation AND (k IS NULL OR koletor_id=k) LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION '145 cópia própria indisponível' USING ERRCODE='42501'; END IF;
 IF e.snapshot_hash IS DISTINCT FROM emprestimos_excluidos145.hash(e.snapshot) THEN RAISE EXCEPTION '145 hash divergente' USING ERRCODE='55000'; END IF;
 RETURN jsonb_build_object('ownerId',p_user_id,'generation',p_generation,'exclusao',emprestimos_excluidos145.dto(e));
END $$;
CREATE FUNCTION emprestimos_excluidos145.item(e emprestimos_excluidos145.exclusoes) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT (emprestimos_excluidos145.dto(e)-ARRAY['snapshot','snapshotCanonical'])||jsonb_build_object('clienteNome',e.snapshot->'cliente'->>'nome',
 'documentoMascarado',CASE WHEN nullif(regexp_replace(coalesce(e.snapshot->'cliente'->>'cpf',''),'[^0-9]','','g'),'') IS NULL THEN NULL ELSE '***.***.***-'||right(regexp_replace(e.snapshot->'cliente'->>'cpf','[^0-9]','','g'),2) END,
 'statusAnterior',e.snapshot->'contrato'->>'status','dataInicio',e.snapshot->'contrato'->>'data_inicio','quantidadeParcelas',jsonb_array_length(e.snapshot->'parcelas'))
$$;
CREATE FUNCTION public.rpc_listar_emprestimos_excluidos145(p_user_id integer,p_generation bigint,p_filtros jsonb,p_limite integer DEFAULT 25,p_cursor jsonb DEFAULT NULL,p_corte timestamptz DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE k integer;corte timestamptz;rows jsonb;totals jsonb;nextc jsonb;query_text text;digits text;mot text;ini date;fim date;actor integer;curtime timestamptz;curid uuid;
BEGIN
 PERFORM emprestimos_excluidos145.verificar();k:=emprestimos_excluidos145.autorizar(p_user_id,p_generation,false);
 IF p_limite IS NULL OR p_limite NOT BETWEEN 1 AND 100 OR p_filtros IS NULL OR jsonb_typeof(p_filtros) IS DISTINCT FROM 'object'
 OR NOT p_filtros ?& ARRAY['busca','inicio','fim','autorId','motivo'] OR (SELECT count(*) FROM jsonb_object_keys(p_filtros) LIMIT 1)<>5
 OR jsonb_typeof(p_filtros->'busca') IS DISTINCT FROM 'string' OR char_length(p_filtros->>'busca')>200 OR jsonb_typeof(p_filtros->'motivo') IS DISTINCT FROM 'string' OR char_length(p_filtros->>'motivo')>500
 OR (jsonb_typeof(p_filtros->'inicio') IS DISTINCT FROM 'null' AND (jsonb_typeof(p_filtros->'inicio') IS DISTINCT FROM 'string' OR p_filtros->>'inicio' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'))
 OR (jsonb_typeof(p_filtros->'fim') IS DISTINCT FROM 'null' AND (jsonb_typeof(p_filtros->'fim') IS DISTINCT FROM 'string' OR p_filtros->>'fim' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'))
 OR (jsonb_typeof(p_filtros->'autorId') IS DISTINCT FROM 'null' AND (jsonb_typeof(p_filtros->'autorId') IS DISTINCT FROM 'number' OR p_filtros->>'autorId' !~ '^[1-9][0-9]*$'))
 THEN RAISE EXCEPTION '145 filtros inválidos' USING ERRCODE='22023'; END IF;
 query_text:=lower(btrim(p_filtros->>'busca'));digits:=regexp_replace(query_text,'[^0-9]','','g');mot:=lower(btrim(p_filtros->>'motivo'));
 ini:=(p_filtros->>'inicio')::date;fim:=(p_filtros->>'fim')::date;actor:=(p_filtros->>'autorId')::integer;
 IF ini>fim OR (ini IS NOT NULL AND (NOT isfinite(ini) OR to_char(ini,'YYYY-MM-DD')<>p_filtros->>'inicio')) OR (fim IS NOT NULL AND (NOT isfinite(fim) OR to_char(fim,'YYYY-MM-DD')<>p_filtros->>'fim'))
 THEN RAISE EXCEPTION '145 período inválido' USING ERRCODE='22023'; END IF;
 corte:=coalesce(p_corte,clock_timestamp());
 IF NOT isfinite(corte) OR corte>clock_timestamp() THEN RAISE EXCEPTION '145 corte inválido' USING ERRCODE='22023'; END IF;
 IF p_cursor IS NOT NULL THEN
 IF p_corte IS NULL OR jsonb_typeof(p_cursor) IS DISTINCT FROM 'object' OR NOT p_cursor ?& ARRAY['registradoEm','id'] OR (SELECT count(*) FROM jsonb_object_keys(p_cursor) LIMIT 1)<>2
 THEN RAISE EXCEPTION '145 cursor inválido' USING ERRCODE='22023'; END IF;
 curtime:=(p_cursor->>'registradoEm')::timestamptz;curid:=(p_cursor->>'id')::uuid;
 IF curtime IS NULL OR curid IS NULL OR NOT EXISTS(SELECT 1 FROM emprestimos_excluidos145.exclusoes e WHERE e.id=curid AND e.registrado_em=curtime AND e.owner_id=p_user_id AND e.generation=p_generation AND (k IS NULL OR e.koletor_id=k) AND e.registrado_em<=corte LIMIT 1)
 THEN RAISE EXCEPTION '145 cursor próprio indisponível' USING ERRCODE='42501'; END IF;
 END IF;
 WITH filtered AS MATERIALIZED (
 SELECT e.* FROM emprestimos_excluidos145.exclusoes e WHERE e.owner_id=p_user_id AND e.generation=p_generation AND (k IS NULL OR e.koletor_id=k) AND e.registrado_em<=corte
 AND (ini IS NULL OR e.data_efetiva>=ini) AND (fim IS NULL OR e.data_efetiva<=fim) AND (actor IS NULL OR e.autor_id=actor)
 AND (mot='' OR strpos(lower(e.motivo),mot)>0)
 AND (query_text='' OR strpos(lower(e.snapshot->'cliente'->>'nome'),query_text)>0 OR strpos(e.contrato_id::text,query_text)>0
 OR (digits<>'' AND strpos(regexp_replace(coalesce(e.snapshot->'cliente'->>'cpf',''),'[^0-9]','','g'),digits)>0))
 ), page AS (
 SELECT e.*,row_number() OVER(ORDER BY e.registrado_em DESC,e.id DESC) n FROM filtered e WHERE curtime IS NULL OR (e.registrado_em,e.id)<(curtime,curid) ORDER BY e.registrado_em DESC,e.id DESC LIMIT p_limite+1
 )
 SELECT (SELECT coalesce(jsonb_agg(emprestimos_excluidos145.item((SELECT x FROM emprestimos_excluidos145.exclusoes x WHERE x.id=p.id LIMIT 1)) ORDER BY p.registrado_em DESC,p.id DESC) FILTER(WHERE p.n<=p_limite),'[]'::jsonb) FROM page p),
 (SELECT jsonb_build_object('contratos',count(*),'capitalOriginal',coalesce(sum((impacto->>'capitalOriginal')::numeric),0)::numeric(30,2)::text,
 'recebimentosPreservados',coalesce(sum((impacto->>'entradasRetiradas')::numeric),0)::numeric(30,2)::text,
 'pagamentosPreservados',coalesce(sum((impacto->>'quantidadePagamentos')::bigint),0),'saidasPreservadas',coalesce(sum((impacto->>'saidasRetiradas')::numeric),0)::numeric(30,2)::text,
 'saldoRetirado',coalesce(sum((impacto->>'saldoObrigacaoRetirado')::numeric),0)::numeric(30,2)::text) FROM filtered),
 CASE WHEN (SELECT count(*) FROM page)>p_limite THEN (SELECT jsonb_build_object('registradoEm',registrado_em,'id',id) FROM page WHERE n=p_limite LIMIT 1) ELSE NULL END INTO rows,totals,nextc;
 RETURN jsonb_build_object('ownerId',p_user_id,'generation',p_generation,'corte',corte,'itens',rows,'totais',totals,'nextCursor',nextc);
END $$;
CREATE FUNCTION public.rpc_marcadores_emprestimos_excluidos145(p_user_id integer,p_generation bigint,p_after integer DEFAULT 0,p_limite integer DEFAULT 500,p_corte timestamptz DEFAULT NULL,p_contrato_ids integer[] DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE k integer;corte timestamptz;rows jsonb;n integer;total bigint;nextid integer;
BEGIN
 PERFORM emprestimos_excluidos145.verificar();k:=emprestimos_excluidos145.autorizar(p_user_id,p_generation,false);
 IF p_after IS NULL OR p_after<0 OR p_limite IS NULL OR p_limite NOT BETWEEN 1 AND 500 OR (p_contrato_ids IS NOT NULL AND (cardinality(p_contrato_ids)>500 OR array_position(p_contrato_ids,NULL) IS NOT NULL OR EXISTS(SELECT 1 FROM unnest(p_contrato_ids) id WHERE id<=0 LIMIT 1)))
 THEN RAISE EXCEPTION '145 paginação inválida' USING ERRCODE='22023'; END IF;
 corte:=coalesce(p_corte,clock_timestamp());
 IF NOT isfinite(corte) OR corte>clock_timestamp() THEN RAISE EXCEPTION '145 corte inválido' USING ERRCODE='22023'; END IF;
 WITH filtered AS MATERIALIZED(SELECT e.* FROM emprestimos_excluidos145.exclusoes e WHERE e.owner_id=p_user_id AND e.generation=p_generation AND (k IS NULL OR e.koletor_id=k) AND e.registrado_em<=corte AND (p_contrato_ids IS NULL OR e.contrato_id=ANY(p_contrato_ids))),
 page AS(SELECT e.*,row_number() OVER(ORDER BY contrato_id) n FROM filtered e WHERE contrato_id>p_after ORDER BY contrato_id LIMIT p_limite+1)
 SELECT (SELECT coalesce(jsonb_agg(jsonb_build_object('contratoId',contrato_id,'parcelaIds',coalesce((SELECT jsonb_agg((p->>'id')::integer ORDER BY (p->>'id')::integer) FROM jsonb_array_elements(snapshot->'parcelas') p),'[]'::jsonb),
 'transacaoIds',coalesce((SELECT jsonb_agg((t->>'id')::integer ORDER BY (t->>'id')::integer) FROM jsonb_array_elements(snapshot->'movimentos') t),'[]'::jsonb)) ORDER BY contrato_id) FILTER(WHERE page.n<=p_limite),'[]'::jsonb) FROM page),
 (SELECT count(*) FROM page),(SELECT count(*) FROM filtered),(SELECT contrato_id FROM page WHERE page.n=p_limite LIMIT 1) INTO rows,n,total,nextid;
 RETURN jsonb_build_object('ownerId',p_user_id,'generation',p_generation,'corte',corte,'itens',rows,'total',total,'nextAfter',CASE WHEN n>p_limite THEN nextid ELSE NULL END);
END $$;
-- FRAGMENTO para 0079 one-shot, ANTES dos REVOKE/GRANT/CAS145.
-- NÃO executar isoladamente após 0079: as novas RPCs integram o witness37/metadata145.
-- Nenhum corpo/ACL/config/trigger/journal/manifesto51/139/143 antigo é alterado.
-- Todos os chamadores de execução do aplicativo devem usar estas fachadas.
-- As RPCs originais conservam ACL por contrato; acesso service_role direto não é cercado aqui.
-- Ordem: mutex145(owner) -> autorização/locks originais -> tombstone -> RPC original.
-- Cada SELECT PL/pgSQL sob READ COMMITTED ganha snapshot novo após eventual espera.
CREATE FUNCTION public.rpc_salvar_garantias139_emprestimos_excluidos145(
 p_user_id integer,p_contrato_id integer,p_chave uuid,p_versao_esperada integer,p_garantias jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='1500ms' AS $$
BEGIN
 PERFORM emprestimos_excluidos145.verificar();
 IF p_user_id IS NULL OR p_user_id<=0 THEN RAISE EXCEPTION '145 owner inválido' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(145145,p_user_id);
 -- Mesma autorização/serialização139; não concede acesso por existência de tombstone.
 PERFORM garantias139.autorizar(p_user_id,true);
 PERFORM garantias139.contrato(p_user_id,p_contrato_id);
 IF EXISTS(SELECT 1 FROM emprestimos_excluidos145.exclusoes WHERE owner_id=p_user_id AND contrato_id=p_contrato_id LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM garantias139.journal WHERE owner_id=p_user_id AND chave=p_chave AND tipo='editar' AND contrato_id=p_contrato_id LIMIT 1)
 THEN RAISE EXCEPTION '145 contrato excluído; nova garantia bloqueada' USING ERRCODE='55000'; END IF;
 -- Mesmo UUID NÃO basta para confirmar: validar itens/CAS/tipo/request/hash/tenant é do original.
 -- O original retorna journal antes de qualquer DML em estado/journal quando é replay válido.
 RETURN public.rpc_salvar_garantias139(p_user_id,p_contrato_id,p_chave,p_versao_esperada,p_garantias);
END $$;

CREATE FUNCTION public.rpc_salvar_promessas143_emprestimos_excluidos145(
 p_user_id integer,p_generation bigint,p_contrato_id integer,p_request_id uuid,p_request jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
BEGIN
 PERFORM emprestimos_excluidos145.verificar();
 IF p_user_id IS NULL OR p_user_id<=0 THEN RAISE EXCEPTION '145 owner inválido' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(145145,p_user_id);
 PERFORM promessas143.verificar();
 -- Conserva geração, maintenance, perfil, atribuição, cliente e lifecycle143 originais.
 PERFORM promessas143.autorizar(p_user_id,p_generation,p_contrato_id,p_request_id);
 IF EXISTS(SELECT 1 FROM emprestimos_excluidos145.exclusoes WHERE owner_id=p_user_id AND contrato_id=p_contrato_id LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM promessas143.eventos WHERE owner_id=p_user_id AND generation=p_generation AND contrato_id=p_contrato_id AND request_id=p_request_id LIMIT 1)
 THEN RAISE EXCEPTION '145 contrato excluído; nova promessa bloqueada' USING ERRCODE='55000'; END IF;
 -- O original compara cliente, request inteiro e hash antes de retornar o evento histórico.
 RETURN public.rpc_salvar_promessas143(p_user_id,p_generation,p_contrato_id,p_request_id,p_request);
END $$;

CREATE FUNCTION public.rpc_executar_obrigacoes51_emprestimos_excluidos145(
 p_user_id integer,p_chave uuid,p_request jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE r jsonb;cid integer;
BEGIN
 PERFORM emprestimos_excluidos145.verificar();
 IF p_user_id IS NULL OR p_user_id<=0 OR p_chave IS NULL THEN RAISE EXCEPTION '51 owner/UUID obrigatórios' USING ERRCODE='22023'; END IF;
 PERFORM pg_advisory_xact_lock(145145,p_user_id);
 PERFORM obrigacoes51.verificar();r:=obrigacoes51.request(p_request);cid:=(r->>'contratoId')::integer;
 -- Mesmo mutex por intenção51, adquirido depois do owner145 e antes do lookup.
 PERFORM pg_advisory_xact_lock(hashtextextended('obrigacoes51:'||p_user_id::text||':'||p_chave::text,51));
 IF EXISTS(SELECT 1 FROM obrigacoes51.operacoes WHERE user_id=p_user_id AND chave=p_chave AND contrato_id=cid LIMIT 1) THEN
  -- Preserva replay51 antes da elegibilidade atual; original valida payload/hash/closure.
  RETURN public.rpc_executar_obrigacoes51(p_user_id,p_chave,p_request);
 END IF;
 -- Nova intenção precisa de tenant/cliente/perfil próprios; não antecipa locks financeiros51.
 PERFORM garantias139.autorizar(p_user_id,false);
 PERFORM garantias139.contrato(p_user_id,cid,false);
 IF EXISTS(SELECT 1 FROM emprestimos_excluidos145.exclusoes WHERE owner_id=p_user_id AND contrato_id=cid LIMIT 1)
 THEN RAISE EXCEPTION '145 contrato excluído; nova obrigação bloqueada' USING ERRCODE='55000'; END IF;
 -- Inclui cancelar (renúncia) e arquivar; também protege os demais ramos da execução51.
 -- 0051 não implementa desarquivar: não inventar operação nem sinalizar suporte inexistente.
 RETURN public.rpc_executar_obrigacoes51(p_user_id,p_chave,p_request);
END $$;
REVOKE ALL ON FUNCTION public.rpc_salvar_garantias139_emprestimos_excluidos145(integer,integer,uuid,integer,jsonb),public.rpc_salvar_promessas143_emprestimos_excluidos145(integer,bigint,integer,uuid,jsonb),public.rpc_executar_obrigacoes51_emprestimos_excluidos145(integer,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_salvar_garantias139_emprestimos_excluidos145(integer,integer,uuid,integer,jsonb),public.rpc_salvar_promessas143_emprestimos_excluidos145(integer,bigint,integer,uuid,jsonb),public.rpc_executar_obrigacoes51_emprestimos_excluidos145(integer,uuid,jsonb) TO service_role;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA emprestimos_excluidos145 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_cotar_emprestimos_excluidos145(integer,bigint,integer),public.rpc_executar_emprestimos_excluidos145(integer,bigint,uuid,jsonb),public.rpc_conferir_emprestimos_excluidos145(integer,bigint,uuid,jsonb),public.rpc_detalhe_emprestimos_excluidos145(integer,bigint,uuid),public.rpc_listar_emprestimos_excluidos145(integer,bigint,jsonb,integer,jsonb,timestamptz),public.rpc_marcadores_emprestimos_excluidos145(integer,bigint,integer,integer,timestamptz,integer[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_cotar_emprestimos_excluidos145(integer,bigint,integer),public.rpc_executar_emprestimos_excluidos145(integer,bigint,uuid,jsonb),public.rpc_conferir_emprestimos_excluidos145(integer,bigint,uuid,jsonb),public.rpc_detalhe_emprestimos_excluidos145(integer,bigint,uuid),public.rpc_listar_emprestimos_excluidos145(integer,bigint,jsonb,integer,jsonb,timestamptz),public.rpc_marcadores_emprestimos_excluidos145(integer,bigint,integer,integer,timestamptz,integer[]) TO service_role;
DO $cas145$
DECLARE w record;post35 jsonb;post37 jsonb;post60 jsonb;reduced jsonb;trigs jsonb;funcs jsonb;ids oid[];tids oid[];n integer;
BEGIN
 SELECT * INTO STRICT w FROM witness145 LIMIT 1;
 ids:=ARRAY['public.rpc_cotar_emprestimos_excluidos145(integer,bigint,integer)'::regprocedure::oid,
 'public.rpc_executar_emprestimos_excluidos145(integer,bigint,uuid,jsonb)'::regprocedure::oid,
 'public.rpc_conferir_emprestimos_excluidos145(integer,bigint,uuid,jsonb)'::regprocedure::oid,
 'public.rpc_detalhe_emprestimos_excluidos145(integer,bigint,uuid)'::regprocedure::oid,
 'public.rpc_listar_emprestimos_excluidos145(integer,bigint,jsonb,integer,jsonb,timestamptz)'::regprocedure::oid,
 'public.rpc_marcadores_emprestimos_excluidos145(integer,bigint,integer,integer,timestamptz,integer[])'::regprocedure::oid,
 'public.rpc_salvar_garantias139_emprestimos_excluidos145(integer,integer,uuid,integer,jsonb)'::regprocedure::oid,
 'public.rpc_salvar_promessas143_emprestimos_excluidos145(integer,bigint,integer,uuid,jsonb)'::regprocedure::oid,
 'public.rpc_executar_obrigacoes51_emprestimos_excluidos145(integer,uuid,jsonb)'::regprocedure::oid];
 SELECT array_agg(t.oid ORDER BY t.oid) INTO tids FROM pg_trigger t WHERE t.tgname='exclusoes145_guard' AND t.tgrelid IN('public.contratos'::regclass,'public.parcelas'::regclass,'public.transacoes_caixa'::regclass,'public.contrato_historico'::regclass) AND t.tgfoid='emprestimos_excluidos145.guardar()'::regprocedure AND t.tgenabled='O' AND NOT t.tgisinternal LIMIT 1;
 IF cardinality(ids)<>9 OR cardinality(tids)<>4 THEN RAISE EXCEPTION '145 delta nominal incorreto' USING ERRCODE='55000'; END IF;
 post35:=pg_temp.w145_35();post37:=pg_temp.w145_37();post60:=pg_temp.w145_60();
 --35 sela triggers públicos como [nome,def,enabled]; só quatro novos nomes entram.
 IF (SELECT count(*) FROM jsonb_array_elements(post35->'triggers') x WHERE x->>0='exclusoes145_guard' LIMIT 1)<>4
 THEN RAISE EXCEPTION '145 delta35 não são quatro guardas' USING ERRCODE='55000'; END IF;
 SELECT jsonb_agg(x ORDER BY ord) INTO trigs FROM jsonb_array_elements(post35->'triggers') WITH ORDINALITY z(x,ord) WHERE x->>0<>'exclusoes145_guard';
 reduced:=jsonb_set(post35,'{triggers}',trigs);
 IF reduced IS DISTINCT FROM w.raw35 THEN RAISE EXCEPTION '145 deriva35 fora das guardas aditivas' USING ERRCODE='55000'; END IF;
 --37 sela todos os pg_proc públicos e triggers físicos; nada além de nove RPCs/quatro triggers.
 IF (SELECT count(*) FROM jsonb_array_elements(post37->'funcoes') x WHERE (x->>0)::oid=ANY(ids) LIMIT 1)<>9
 OR (SELECT count(*) FROM jsonb_array_elements(post37->'triggers') x WHERE (x->0->>'oid')::oid=ANY(tids) LIMIT 1)<>4
 THEN RAISE EXCEPTION '145 delta37 nominal incorreto' USING ERRCODE='55000'; END IF;
 SELECT jsonb_agg(x ORDER BY ord) INTO funcs FROM jsonb_array_elements(post37->'funcoes') WITH ORDINALITY z(x,ord) WHERE NOT (x->>0)::oid=ANY(ids);
 SELECT jsonb_agg(x ORDER BY ord) INTO trigs FROM jsonb_array_elements(post37->'triggers') WITH ORDINALITY z(x,ord) WHERE NOT (x->0->>'oid')::oid=ANY(tids);
 reduced:=jsonb_set(jsonb_set(post37,'{funcoes}',funcs),'{triggers}',trigs);
 IF reduced IS DISTINCT FROM w.raw37 THEN RAISE EXCEPTION '145 deriva37 fora de nove RPCs/quatro guardas' USING ERRCODE='55000'; END IF;
 --60 observa os quatro triggers físicos, sem alterar seus leitores antigos.
 IF (SELECT count(*) FROM jsonb_array_elements(post60->'triggers') x WHERE (x->0->>'oid')::oid=ANY(tids) LIMIT 1)<>4
 THEN RAISE EXCEPTION '145 delta60 nominal incorreto' USING ERRCODE='55000'; END IF;
 SELECT jsonb_agg(x ORDER BY ord) INTO trigs FROM jsonb_array_elements(post60->'triggers') WITH ORDINALITY z(x,ord) WHERE NOT (x->0->>'oid')::oid=ANY(tids);
 reduced:=jsonb_set(post60,'{triggers}',trigs);
 IF reduced IS DISTINCT FROM w.raw60 THEN RAISE EXCEPTION '145 deriva60 fora das quatro guardas' USING ERRCODE='55000'; END IF;
 IF public.caixa37_hash(post35) IS DISTINCT FROM public.multimodal_metadata() OR public.caixa37_hash(post37) IS DISTINCT FROM public.caixa37_metadata() OR public.caixa37_hash(post60) IS DISTINCT FROM emprestimos_lista60.metadata()
 THEN RAISE EXCEPTION '145 witness pós-imagem incoerente' USING ERRCODE='55000'; END IF;
 UPDATE public.multimodal_manifesto SET assinatura=public.caixa37_hash(post35) WHERE id=1 AND to_jsonb(multimodal_manifesto)=w.seal35;
 GET DIAGNOSTICS n=ROW_COUNT;IF n<>1 THEN RAISE EXCEPTION '145 CAS35 falhou' USING ERRCODE='55000'; END IF;
 UPDATE public.caixa37_manifesto SET assinatura=public.caixa37_hash(post37) WHERE id=1 AND to_jsonb(caixa37_manifesto)=w.seal37;
 GET DIAGNOSTICS n=ROW_COUNT;IF n<>1 THEN RAISE EXCEPTION '145 CAS37 falhou' USING ERRCODE='55000'; END IF;
 UPDATE emprestimos_lista60.manifesto SET assinatura=public.caixa37_hash(post60) WHERE id=1 AND to_jsonb(manifesto)=w.seal60;
 GET DIAGNOSTICS n=ROW_COUNT;IF n<>1 THEN RAISE EXCEPTION '145 CAS60 falhou' USING ERRCODE='55000'; END IF;
 INSERT INTO emprestimos_excluidos145.instalacao VALUES(1,emprestimos_excluidos145.metadata());
 PERFORM public.caixa37_verificar();PERFORM inclusao52.verificar();PERFORM emprestimos_lista60.verificar();PERFORM lista_controles67.verificar();PERFORM garantias139.verificar();PERFORM promessas143.verificar();PERFORM emprestimos_excluidos145.verificar();
END $cas145$;
COMMIT;
