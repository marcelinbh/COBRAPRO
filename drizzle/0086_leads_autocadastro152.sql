-- SQL152: candidato autoral estático. Não aplicado/ensaiado; PG17 isolado pelo coordenador.
-- Base 99a2d74a3a99f8c49943879021d88fff15a87abf / CONTRATO152-REV01.json.
-- Uma transação, duas tabelas privadas, nenhuma reseal runtime ou escrita financeira.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL TimeZone='UTC';
SET LOCAL lock_timeout='1500ms';
DO $context152$ BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')::integer/10000<>17
 OR current_setting('server_encoding')<>'UTF8'
 OR current_setting('transaction_isolation')<>'read committed'
 OR to_regnamespace('leads_bridge152') IS NOT NULL
 OR to_regprocedure('public.rpc_privado_autocadastro152(integer,bigint,jsonb)') IS NOT NULL
 THEN RAISE EXCEPTION '152 contexto/base/one-shot incompatível' USING ERRCODE='55000'; END IF;
 IF (SELECT count(*) FROM pg_roles WHERE rolname IN('postgres','service_role','anon','authenticated') LIMIT 1)<>4
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('service_role','anon','authenticated') AND (rolsuper OR rolcreaterole OR rolcanlogin) LIMIT 1)
 OR pg_has_role('anon','service_role','USAGE') OR pg_has_role('authenticated','service_role','USAGE')
 OR pg_has_role('service_role','postgres','USAGE')
 THEN RAISE EXCEPTION '152 roles incompatíveis' USING ERRCODE='55000'; END IF;
 PERFORM public.caixa37_verificar(); PERFORM emprestimos_lista60.verificar();
END $context152$;
CREATE FUNCTION pg_temp.w152_37() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w151$
SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\' LIMIT 1),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace LIMIT 1),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0 LIMIT 1),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace LIMIT 1),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace LIMIT 1),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace LIMIT 1),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user) LIMIT 1),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated') LIMIT 3) LIMIT 1)) LIMIT 1;
$w151$;
CREATE FUNCTION pg_temp.w152_60() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w151$
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='emprestimos_lista60'::regnamespace OR p.oid='public.rpc_lista_emprestimos60(integer)'::regprocedure OR p.oid='extensions.digest(text,text)'::regprocedure LIMIT 1),
 'namespaces',(SELECT jsonb_agg(to_jsonb(n) ORDER BY n.oid) FROM pg_namespace n WHERE n.nspname IN('emprestimos_lista60','extensions','public','obrigacoes51','private47','manutencao48','inclusao52','sucessores53') LIMIT 1),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.oid IN(SELECT to_regclass(x) FROM unnest(ARRAY['inclusao52.adicionais','obrigacoes51.adicionais','obrigacoes51.arquivos','obrigacoes51.cancelamentos','obrigacoes51.encerramentos','obrigacoes51.operacoes','private47.cadeia','private47.cotacoes','private47.operacoes','private47.recebimentos','public.caixa37_capacidades','public.caixa37_contas','public.caixa37_operacoes','public.caixa37_pernas','public.ciclo_estados','public.clientes','public.contas_caixa','public.contrato_historico','public.contratos','public.emprestimos_rpc_operacoes','public.emprestimos_rpc_origens','public.koletores','public.legados_estados','public.multa36_encargos','public.multa36_estados','public.multa36_operacoes','public.multa36_origens','public.multa36_pernas','public.multa36_renovacoes','public.multimodal_estados','public.multimodal_operacoes','public.multimodal_origens','public.multimodal_pernas','public.multimodal_renovacoes','public.parcelas','public.reparcelamento43_cadeia','public.reparcelamento43_estados','public.reparcelamento43_operacoes','public.reparcelamento43_recebimentos','public.transacoes_caixa','public.users','sucessores53.operacoes','public.configuracoes']) x LIMIT 64) OR c.relnamespace='emprestimos_lista60'::regnamespace LIMIT 1),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attnum>0 AND (c.oid IN(SELECT to_regclass(x) FROM unnest(ARRAY['inclusao52.adicionais','obrigacoes51.adicionais','obrigacoes51.arquivos','obrigacoes51.cancelamentos','obrigacoes51.encerramentos','obrigacoes51.operacoes','private47.cadeia','private47.cotacoes','private47.operacoes','private47.recebimentos','public.caixa37_capacidades','public.caixa37_contas','public.caixa37_operacoes','public.caixa37_pernas','public.ciclo_estados','public.clientes','public.contas_caixa','public.contrato_historico','public.contratos','public.emprestimos_rpc_operacoes','public.emprestimos_rpc_origens','public.koletores','public.legados_estados','public.multa36_encargos','public.multa36_estados','public.multa36_operacoes','public.multa36_origens','public.multa36_pernas','public.multa36_renovacoes','public.multimodal_estados','public.multimodal_operacoes','public.multimodal_origens','public.multimodal_pernas','public.multimodal_renovacoes','public.parcelas','public.reparcelamento43_cadeia','public.reparcelamento43_estados','public.reparcelamento43_operacoes','public.reparcelamento43_recebimentos','public.transacoes_caixa','public.users','sucessores53.operacoes','public.configuracoes']) x LIMIT 64) OR c.relnamespace='emprestimos_lista60'::regnamespace) LIMIT 1),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.conrelid IN(SELECT to_regclass(x) FROM unnest(ARRAY['inclusao52.adicionais','obrigacoes51.adicionais','obrigacoes51.arquivos','obrigacoes51.cancelamentos','obrigacoes51.encerramentos','obrigacoes51.operacoes','private47.cadeia','private47.cotacoes','private47.operacoes','private47.recebimentos','public.caixa37_capacidades','public.caixa37_contas','public.caixa37_operacoes','public.caixa37_pernas','public.ciclo_estados','public.clientes','public.contas_caixa','public.contrato_historico','public.contratos','public.emprestimos_rpc_operacoes','public.emprestimos_rpc_origens','public.koletores','public.legados_estados','public.multa36_encargos','public.multa36_estados','public.multa36_operacoes','public.multa36_origens','public.multa36_pernas','public.multa36_renovacoes','public.multimodal_estados','public.multimodal_operacoes','public.multimodal_origens','public.multimodal_pernas','public.multimodal_renovacoes','public.parcelas','public.reparcelamento43_cadeia','public.reparcelamento43_estados','public.reparcelamento43_operacoes','public.reparcelamento43_recebimentos','public.transacoes_caixa','public.users','sucessores53.operacoes','public.configuracoes']) x LIMIT 64) OR k.connamespace='emprestimos_lista60'::regnamespace LIMIT 1),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p WHERE p.polrelid IN(SELECT to_regclass(x) FROM unnest(ARRAY['inclusao52.adicionais','obrigacoes51.adicionais','obrigacoes51.arquivos','obrigacoes51.cancelamentos','obrigacoes51.encerramentos','obrigacoes51.operacoes','private47.cadeia','private47.cotacoes','private47.operacoes','private47.recebimentos','public.caixa37_capacidades','public.caixa37_contas','public.caixa37_operacoes','public.caixa37_pernas','public.ciclo_estados','public.clientes','public.contas_caixa','public.contrato_historico','public.contratos','public.emprestimos_rpc_operacoes','public.emprestimos_rpc_origens','public.koletores','public.legados_estados','public.multa36_encargos','public.multa36_estados','public.multa36_operacoes','public.multa36_origens','public.multa36_pernas','public.multa36_renovacoes','public.multimodal_estados','public.multimodal_operacoes','public.multimodal_origens','public.multimodal_pernas','public.multimodal_renovacoes','public.parcelas','public.reparcelamento43_cadeia','public.reparcelamento43_estados','public.reparcelamento43_operacoes','public.reparcelamento43_recebimentos','public.transacoes_caixa','public.users','sucessores53.operacoes','public.configuracoes']) x LIMIT 64) OR p.polrelid='emprestimos_lista60.manifesto'::regclass LIMIT 1),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t WHERE t.tgrelid IN(SELECT to_regclass(x) FROM unnest(ARRAY['inclusao52.adicionais','obrigacoes51.adicionais','obrigacoes51.arquivos','obrigacoes51.cancelamentos','obrigacoes51.encerramentos','obrigacoes51.operacoes','private47.cadeia','private47.cotacoes','private47.operacoes','private47.recebimentos','public.caixa37_capacidades','public.caixa37_contas','public.caixa37_operacoes','public.caixa37_pernas','public.ciclo_estados','public.clientes','public.contas_caixa','public.contrato_historico','public.contratos','public.emprestimos_rpc_operacoes','public.emprestimos_rpc_origens','public.koletores','public.legados_estados','public.multa36_encargos','public.multa36_estados','public.multa36_operacoes','public.multa36_origens','public.multa36_pernas','public.multa36_renovacoes','public.multimodal_estados','public.multimodal_operacoes','public.multimodal_origens','public.multimodal_pernas','public.multimodal_renovacoes','public.parcelas','public.reparcelamento43_cadeia','public.reparcelamento43_estados','public.reparcelamento43_operacoes','public.reparcelamento43_recebimentos','public.transacoes_caixa','public.users','sucessores53.operacoes','public.configuracoes']) x LIMIT 64) LIMIT 1),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated','postgres') LIMIT 1),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated') LIMIT 3) LIMIT 1)
 ) LIMIT 1;
$w151$;
CREATE FUNCTION pg_temp.w152_old() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $old152$
 SELECT coalesce(jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid),'[]'::jsonb)
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname NOT LIKE 'pg\_%' ESCAPE '\' AND n.nspname NOT IN('information_schema','leads_bridge152')
 AND p.prokind IN('f','p','w') AND NOT p.oid=ANY(ARRAY['public.rpc_privado_autocadastro122(integer,jsonb)'::regprocedure::oid,'public.rpc_leads151_comando(integer,bigint,uuid,jsonb)'::regprocedure::oid,'public.rpc_leads151_consultar(integer,bigint,jsonb)'::regprocedure::oid,'leads151.validar_dados(jsonb)'::regprocedure::oid,'leads151.validar_comando(jsonb)'::regprocedure::oid,'leads151.guardar()'::regprocedure::oid,'leads151.commit_check()'::regprocedure::oid])
 AND NOT (p.pronamespace='public'::regnamespace AND p.proname='rpc_privado_autocadastro152' AND p.proargtypes='23 20 3802'::oidvector) LIMIT 1
$old152$;
REVOKE ALL ON FUNCTION pg_temp.w152_37(),pg_temp.w152_60(),pg_temp.w152_old() FROM PUBLIC,anon,authenticated,service_role;
LOCK TABLE public.caixa37_manifesto,emprestimos_lista60.manifesto IN ACCESS EXCLUSIVE MODE NOWAIT;
LOCK TABLE autocadastro122.links,autocadastro122.solicitacoes,autocadastro122.decisoes,leads151.leads,leads151.eventos,leads151.recibos IN ACCESS EXCLUSIVE MODE NOWAIT;
CREATE TEMP TABLE witness152 ON COMMIT DROP AS SELECT pg_temp.w152_37() raw37,pg_temp.w152_60() raw60,pg_temp.w152_old() oldbodyacl,
 (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) seal37,
 (SELECT to_jsonb(m) FROM emprestimos_lista60.manifesto m WHERE id=1 LIMIT 1) seal60 LIMIT 1;
REVOKE ALL ON TABLE pg_temp.witness152 FROM PUBLIC,anon,authenticated,service_role;
DO $preimage152$ BEGIN
 IF (SELECT seal37 IS NULL OR seal60 IS NULL OR public.caixa37_hash(raw37) IS DISTINCT FROM seal37->>'assinatura'
 OR public.caixa37_hash(raw37) IS DISTINCT FROM public.caixa37_metadata()
 OR public.caixa37_hash(raw60) IS DISTINCT FROM seal60->>'assinatura'
 OR public.caixa37_hash(raw60) IS DISTINCT FROM emprestimos_lista60.metadata() FROM pg_temp.witness152 LIMIT 1)
 THEN RAISE EXCEPTION '152 pré-imagem37/60 desconhecida' USING ERRCODE='55000'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid='public.rpc_privado_autocadastro122(integer,jsonb)'::regprocedure AND encode(sha256(convert_to(prosrc,'UTF8')),'hex')='d1035cc2f4e79be51a89b890b4c9813fa33c63b184698e62a99b8885c17ca509' AND proowner='postgres'::regrole AND prosecdef AND prokind='f' AND prolang=(SELECT oid FROM pg_language WHERE lanname='plpgsql' LIMIT 1) AND provolatile='v' AND prorettype='jsonb'::regtype AND pronargdefaults=0 AND proargnames IS NOT DISTINCT FROM ARRAY['p_user_id','p_pedido']::text[] AND proconfig IS NOT DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC','lock_timeout=1500ms']::text[] LIMIT 1) THEN RAISE EXCEPTION '152 corpo/propriedades anteriores incompatíveis: public.rpc_privado_autocadastro122(integer,jsonb)' USING ERRCODE='55000'; END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid='public.rpc_privado_autocadastro122(integer,jsonb)'::regprocedure AND a.grantee<>p.proowner AND NOT(a.grantee='service_role'::regrole AND a.grantor=p.proowner AND a.privilege_type='EXECUTE' AND NOT a.is_grantable) LIMIT 1) OR NOT has_function_privilege('service_role','public.rpc_privado_autocadastro122(integer,jsonb)','EXECUTE') THEN RAISE EXCEPTION '152 ACL fachada anterior incompatível: public.rpc_privado_autocadastro122(integer,jsonb)' USING ERRCODE='55000'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid='public.rpc_leads151_comando(integer,bigint,uuid,jsonb)'::regprocedure AND encode(sha256(convert_to(prosrc,'UTF8')),'hex')='37df149604a40aa3131ccbaf1e5ba9d42ec9774b650864cb31f9285ce6dd4517' AND proowner='postgres'::regrole AND prosecdef AND prokind='f' AND prolang=(SELECT oid FROM pg_language WHERE lanname='plpgsql' LIMIT 1) AND provolatile='v' AND prorettype='jsonb'::regtype AND pronargdefaults=0 AND proargnames IS NOT DISTINCT FROM ARRAY['p_user_id','p_generation','p_request_id','p_request']::text[] AND proconfig IS NOT DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC','lock_timeout=1500ms']::text[] LIMIT 1) THEN RAISE EXCEPTION '152 corpo/propriedades anteriores incompatíveis: public.rpc_leads151_comando(integer,bigint,uuid,jsonb)' USING ERRCODE='55000'; END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid='public.rpc_leads151_comando(integer,bigint,uuid,jsonb)'::regprocedure AND a.grantee<>p.proowner AND NOT(a.grantee='service_role'::regrole AND a.grantor=p.proowner AND a.privilege_type='EXECUTE' AND NOT a.is_grantable) LIMIT 1) OR NOT has_function_privilege('service_role','public.rpc_leads151_comando(integer,bigint,uuid,jsonb)','EXECUTE') THEN RAISE EXCEPTION '152 ACL fachada anterior incompatível: public.rpc_leads151_comando(integer,bigint,uuid,jsonb)' USING ERRCODE='55000'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid='public.rpc_leads151_consultar(integer,bigint,jsonb)'::regprocedure AND encode(sha256(convert_to(prosrc,'UTF8')),'hex')='44854f5fe978b3edf5da6798c3d8ef76fd0ff319c04c4fc630691c0eef4bc484' AND proowner='postgres'::regrole AND prosecdef AND prokind='f' AND prolang=(SELECT oid FROM pg_language WHERE lanname='plpgsql' LIMIT 1) AND provolatile='s' AND prorettype='jsonb'::regtype AND pronargdefaults=0 AND proargnames IS NOT DISTINCT FROM ARRAY['p_user_id','p_generation','p_request']::text[] AND proconfig IS NOT DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC']::text[] LIMIT 1) THEN RAISE EXCEPTION '152 corpo/propriedades anteriores incompatíveis: public.rpc_leads151_consultar(integer,bigint,jsonb)' USING ERRCODE='55000'; END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid='public.rpc_leads151_consultar(integer,bigint,jsonb)'::regprocedure AND a.grantee<>p.proowner AND NOT(a.grantee='service_role'::regrole AND a.grantor=p.proowner AND a.privilege_type='EXECUTE' AND NOT a.is_grantable) LIMIT 1) OR NOT has_function_privilege('service_role','public.rpc_leads151_consultar(integer,bigint,jsonb)','EXECUTE') THEN RAISE EXCEPTION '152 ACL fachada anterior incompatível: public.rpc_leads151_consultar(integer,bigint,jsonb)' USING ERRCODE='55000'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid='leads151.validar_dados(jsonb)'::regprocedure AND encode(sha256(convert_to(prosrc,'UTF8')),'hex')='5f395385f7b5199f48e779cc2e6f325e5bf94717709f42147f54a64e1de20a9e' AND proowner='postgres'::regrole AND prosecdef AND prokind='f' AND prolang=(SELECT oid FROM pg_language WHERE lanname='plpgsql' LIMIT 1) AND provolatile='s' AND prorettype='void'::regtype AND pronargdefaults=0 AND proargnames IS NOT DISTINCT FROM ARRAY['d']::text[] AND proconfig IS NOT DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC']::text[] LIMIT 1) THEN RAISE EXCEPTION '152 corpo/propriedades anteriores incompatíveis: leads151.validar_dados(jsonb)' USING ERRCODE='55000'; END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid='leads151.validar_dados(jsonb)'::regprocedure AND a.grantee<>p.proowner LIMIT 1) THEN RAISE EXCEPTION '152 ACL privada anterior incompatível: leads151.validar_dados(jsonb)' USING ERRCODE='55000'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid='leads151.validar_comando(jsonb)'::regprocedure AND encode(sha256(convert_to(prosrc,'UTF8')),'hex')='014cda20fbeefd79ea8723624ecd177f62ad423b6d99d57ff0cfd7e5a809f4c8' AND proowner='postgres'::regrole AND prosecdef AND prokind='f' AND prolang=(SELECT oid FROM pg_language WHERE lanname='plpgsql' LIMIT 1) AND provolatile='s' AND prorettype='void'::regtype AND pronargdefaults=0 AND proargnames IS NOT DISTINCT FROM ARRAY['q']::text[] AND proconfig IS NOT DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC']::text[] LIMIT 1) THEN RAISE EXCEPTION '152 corpo/propriedades anteriores incompatíveis: leads151.validar_comando(jsonb)' USING ERRCODE='55000'; END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid='leads151.validar_comando(jsonb)'::regprocedure AND a.grantee<>p.proowner LIMIT 1) THEN RAISE EXCEPTION '152 ACL privada anterior incompatível: leads151.validar_comando(jsonb)' USING ERRCODE='55000'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid='leads151.guardar()'::regprocedure AND encode(sha256(convert_to(prosrc,'UTF8')),'hex')='bd3a8e60946a0567d77194728d44ec88d96f440428e27ac3450ff15a9bdfd790' AND proowner='postgres'::regrole AND prosecdef AND prokind='f' AND prolang=(SELECT oid FROM pg_language WHERE lanname='plpgsql' LIMIT 1) AND provolatile='v' AND prorettype='trigger'::regtype AND pronargdefaults=0 AND proargnames IS NOT DISTINCT FROM NULL::text[] AND proconfig IS NOT DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC']::text[] LIMIT 1) THEN RAISE EXCEPTION '152 corpo/propriedades anteriores incompatíveis: leads151.guardar()' USING ERRCODE='55000'; END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid='leads151.guardar()'::regprocedure AND a.grantee<>p.proowner LIMIT 1) THEN RAISE EXCEPTION '152 ACL privada anterior incompatível: leads151.guardar()' USING ERRCODE='55000'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid='leads151.commit_check()'::regprocedure AND encode(sha256(convert_to(prosrc,'UTF8')),'hex')='d69affb3f854d96a9836c196cda5da8f0daac5a2107b249ad77c77af5601717d' AND proowner='postgres'::regrole AND prosecdef AND prokind='f' AND prolang=(SELECT oid FROM pg_language WHERE lanname='plpgsql' LIMIT 1) AND provolatile='v' AND prorettype='trigger'::regtype AND pronargdefaults=0 AND proargnames IS NOT DISTINCT FROM NULL::text[] AND proconfig IS NOT DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC']::text[] LIMIT 1) THEN RAISE EXCEPTION '152 corpo/propriedades anteriores incompatíveis: leads151.commit_check()' USING ERRCODE='55000'; END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid='leads151.commit_check()'::regprocedure AND a.grantee<>p.proowner LIMIT 1) THEN RAISE EXCEPTION '152 ACL privada anterior incompatível: leads151.commit_check()' USING ERRCODE='55000'; END IF;
END $preimage152$;


CREATE SCHEMA leads_bridge152 AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA leads_bridge152 FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA leads_bridge152 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
-- RI apenas entre fontes privadas. Nenhuma FK nova em users/clientes/financeiro.
ALTER TABLE autocadastro122.solicitacoes ADD CONSTRAINT solicitacoes_owner_id152 UNIQUE(owner_id,id);
ALTER TABLE leads151.leads DROP CONSTRAINT leads_origem_check;
ALTER TABLE leads151.leads ADD CONSTRAINT leads_origem_check CHECK(origem IN('manual','outra','autocadastro'));
CREATE TABLE leads_bridge152.vinculos(
 owner_id integer NOT NULL CHECK(owner_id>0),solicitacao_id uuid NOT NULL,
 generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),lead_id uuid,
 criado_em_fonte timestamptz NOT NULL,expira_em_fonte timestamptz NOT NULL,
 versao_fonte integer NOT NULL DEFAULT 1 CHECK(versao_fonte>0),decisao_necessaria boolean NOT NULL,
 decisao_continuidade text CHECK(decisao_continuidade IN('continuar_privado','revisado_sem_continuar')),
 cliente_canonico122_id integer CHECK(cliente_canonico122_id>0),cliente_continuidade_id integer CHECK(cliente_continuidade_id>0),
 estado_observado text NOT NULL CHECK(estado_observado IN('pendente','aprovado','rejeitado','expirado','revogado')),
 decidido_em_observado timestamptz,revogado_em_observado timestamptz,expiracao_observada boolean NOT NULL,
 PRIMARY KEY(owner_id,solicitacao_id),UNIQUE(owner_id,generation,solicitacao_id),
 CONSTRAINT vinculos_fonte152 FOREIGN KEY(owner_id,solicitacao_id) REFERENCES autocadastro122.solicitacoes(owner_id,id),
 CONSTRAINT vinculos_lead152 FOREIGN KEY(owner_id,generation,lead_id) REFERENCES leads151.leads(user_id,generation,id) DEFERRABLE INITIALLY DEFERRED,
 CHECK(expira_em_fonte>criado_em_fonte),CHECK((estado_observado='aprovado')=(cliente_canonico122_id IS NOT NULL))
);
CREATE UNIQUE INDEX vinculos_lead152 ON leads_bridge152.vinculos(owner_id,lead_id) WHERE lead_id IS NOT NULL;
CREATE TABLE leads_bridge152.journal(
 id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),owner_id integer NOT NULL CHECK(owner_id>0),
 canal text NOT NULL CHECK(canal IN('leads152','autocadastro122','sistema152')),chave uuid NOT NULL,
 generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),classe text NOT NULL CHECK(classe IN('recibo','ocorrencia')),
 solicitacao_id uuid NOT NULL,lead_id uuid,request jsonb,request_hash text CHECK(request_hash ~ '^[a-f0-9]{64}$'),resultado jsonb,
 desfecho text CHECK(desfecho IN('aplicado','ja_importado','convergente','sem_alteracao','decisao_necessaria','conflito_destino')),
 instante timestamptz NOT NULL DEFAULT clock_timestamp(),versao_fonte integer NOT NULL CHECK(versao_fonte>0),
 tipo_origem text CHECK(tipo_origem IN('importado','aprovado','rejeitado','expirado','revogado','continuidade_decidida')),
 referencia_fonte text,efetivo_em timestamptz,decisao_necessaria boolean NOT NULL,
 decisao_continuidade text CHECK(decisao_continuidade IN('continuar_privado','revisado_sem_continuar')),
 cliente_canonico122_id integer CHECK(cliente_canonico122_id>0),cliente_continuidade_id integer CHECK(cliente_continuidade_id>0),
 evento_origem_id uuid REFERENCES leads_bridge152.journal(id) DEFERRABLE INITIALLY DEFERRED,
 evento_lead_id uuid REFERENCES leads151.eventos(id) DEFERRABLE INITIALLY DEFERRED,
 operacao_lead text CHECK(operacao_lead IN('criar','converter')),versao_lead integer CHECK(versao_lead>0),registro_hash text CHECK(registro_hash ~ '^[a-f0-9]{64}$'),
 PRIMARY KEY(owner_id,canal,chave),
 FOREIGN KEY(owner_id,generation,solicitacao_id) REFERENCES leads_bridge152.vinculos(owner_id,generation,solicitacao_id),
 FOREIGN KEY(owner_id,generation,lead_id) REFERENCES leads151.leads(user_id,generation,id) DEFERRABLE INITIALLY DEFERRED,
 CHECK((classe='ocorrencia' AND canal='sistema152' AND request IS NULL AND request_hash IS NULL AND resultado IS NULL AND desfecho IS NULL
   AND lead_id IS NOT NULL AND tipo_origem IS NOT NULL AND referencia_fonte IS NOT NULL AND efetivo_em IS NOT NULL AND evento_origem_id IS NULL
   AND evento_lead_id IS NULL AND operacao_lead IS NULL AND versao_lead IS NULL AND registro_hash IS NULL)
 OR (classe='recibo' AND canal IN('leads152','autocadastro122') AND request IS NOT NULL AND jsonb_typeof(request)='object'
   AND octet_length(request::text)<=24000 AND request_hash IS NOT NULL AND resultado IS NOT NULL AND jsonb_typeof(resultado)='object'
   AND octet_length(resultado::text)<=50000 AND tipo_origem IS NULL AND referencia_fonte IS NULL AND efetivo_em IS NULL
   AND (canal<>'leads152' OR (lead_id IS NOT NULL AND desfecho IS NOT NULL AND versao_lead IS NOT NULL)))),
 CHECK((evento_lead_id IS NULL AND operacao_lead IS NULL AND registro_hash IS NULL)
 OR (evento_lead_id IS NOT NULL AND operacao_lead IS NOT NULL AND registro_hash IS NOT NULL AND lead_id IS NOT NULL AND versao_lead IS NOT NULL))
);
CREATE UNIQUE INDEX journal_ocorrencia152 ON leads_bridge152.journal(owner_id,solicitacao_id,tipo_origem,referencia_fonte) WHERE classe='ocorrencia';
CREATE INDEX journal_pagina152 ON leads_bridge152.journal(owner_id,generation,lead_id,instante DESC,id DESC) WHERE classe='ocorrencia';
ALTER TABLE leads_bridge152.vinculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads_bridge152.journal ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA leads_bridge152 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION leads_bridge152.geracao_atual() RETURNS bigint LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE a jsonb;v jsonb;g numeric;BEGIN
 SELECT coalesce(jsonb_agg(x.valor),'[]'::jsonb) INTO a FROM (SELECT valor FROM public.configuracoes WHERE chave='__cobrapro_data_generation131' AND user_id IS NULL LIMIT 2) x LIMIT 1;
 IF jsonb_array_length(a)<>1 THEN RAISE EXCEPTION '152 configuração indisponível' USING ERRCODE='55000'; END IF;
 BEGIN v:=CASE WHEN jsonb_typeof(a->0)='string' THEN (a->>0)::jsonb ELSE a->0 END;
 EXCEPTION WHEN invalid_text_representation THEN RAISE EXCEPTION '152 configuração inválida' USING ERRCODE='55000'; END;
 IF jsonb_typeof(v) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION '152 configuração inválida' USING ERRCODE='55000'; END IF;
 IF NOT v ?& ARRAY['generation','maintenance'] OR (SELECT count(*) FROM jsonb_object_keys(v) LIMIT 1)<>2
 OR jsonb_typeof(v->'generation') IS DISTINCT FROM 'number' OR coalesce(v->>'generation','') !~ '^(0|[1-9][0-9]*)$'
 OR v->'maintenance' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION '152 configuração/maintenance inválida' USING ERRCODE='55000'; END IF;
 g:=(v->>'generation')::numeric;
 IF g NOT BETWEEN 0 AND 9007199254740991 THEN RAISE EXCEPTION '152 geração inválida' USING ERRCODE='55000'; END IF;
 RETURN g::bigint;
END $$;
CREATE FUNCTION leads_bridge152.preambulo(uid integer,g bigint,explicita boolean,canal text,k uuid) RETURNS bigint LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE fresh bigint;BEGIN
 IF uid IS NULL OR uid<=0 OR explicita IS NULL OR canal IS NULL OR canal NOT IN('leads152','autocadastro122')
 OR (explicita AND (g IS NULL OR g NOT BETWEEN 0 AND 9007199254740991))
 OR current_setting('transaction_isolation')<>'read committed' OR current_setting('server_version_num')::integer/10000<>17
 THEN RAISE EXCEPTION '152 escopo inválido' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(122122,uid);
 PERFORM pg_advisory_xact_lock(151151,uid);
 IF k IS NOT NULL THEN PERFORM pg_advisory_xact_lock(hashtextextended(CASE canal WHEN 'leads152' THEN 'leads151/receipt/' ELSE 'leads_bridge152/receipt122/' END||uid||'/'||k,0)); END IF;
 PERFORM 1 FROM public.configuracoes WHERE chave='__cobrapro_data_generation131' AND user_id IS NULL LIMIT 2 FOR SHARE NOWAIT;
 PERFORM 1 FROM public.users WHERE id=uid LIMIT 1 FOR SHARE NOWAIT;
 LOCK TABLE public.koletores IN SHARE MODE NOWAIT;
 fresh:=leads_bridge152.geracao_atual();
 IF explicita AND g IS DISTINCT FROM fresh THEN RAISE EXCEPTION '152 geração concorrente' USING ERRCODE='55000'; END IF;
 PERFORM leads151.autorizar(uid,fresh);
 RETURN fresh;
END $$;
CREATE FUNCTION leads_bridge152.imutavel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN RAISE EXCEPTION '152 journal/identidade imutável' USING ERRCODE='42501'; END $$;
CREATE TRIGGER journal_imutavel152 BEFORE UPDATE OR DELETE ON leads_bridge152.journal FOR EACH ROW EXECUTE FUNCTION leads_bridge152.imutavel();
CREATE TRIGGER journal_sem_truncate152 BEFORE TRUNCATE ON leads_bridge152.journal FOR EACH STATEMENT EXECUTE FUNCTION leads_bridge152.imutavel();
CREATE FUNCTION leads_bridge152.guardar_vinculo() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 IF TG_OP='UPDATE' THEN
  IF NEW.owner_id<>OLD.owner_id OR NEW.solicitacao_id<>OLD.solicitacao_id OR NEW.generation<>OLD.generation
  OR NEW.criado_em_fonte<>OLD.criado_em_fonte OR NEW.expira_em_fonte<>OLD.expira_em_fonte
  OR (OLD.lead_id IS NOT NULL AND NEW.lead_id IS DISTINCT FROM OLD.lead_id)
  OR NEW.versao_fonte<OLD.versao_fonte OR NEW.versao_fonte::bigint>OLD.versao_fonte::bigint+1
  OR (OLD.cliente_canonico122_id IS NOT NULL AND NEW.cliente_canonico122_id IS DISTINCT FROM OLD.cliente_canonico122_id)
  OR (OLD.cliente_continuidade_id IS NOT NULL AND NEW.cliente_continuidade_id IS DISTINCT FROM OLD.cliente_continuidade_id)
  THEN RAISE EXCEPTION '152 identidade/versão/destino imutável' USING ERRCODE='23514'; END IF;
 END IF;
 IF NOT EXISTS(SELECT 1 FROM autocadastro122.solicitacoes s WHERE s.owner_id=NEW.owner_id AND s.id=NEW.solicitacao_id
 AND s.criado_em=NEW.criado_em_fonte AND s.expira_em=NEW.expira_em_fonte
 AND (NEW.cliente_canonico122_id IS NULL OR (s.estado='aprovado' AND s.cliente_id=NEW.cliente_canonico122_id)) LIMIT 1)
 THEN RAISE EXCEPTION '152 fonte divergente' USING ERRCODE='23514'; END IF;
 IF NEW.cliente_canonico122_id IS NOT NULL THEN
  PERFORM 1 FROM public.clientes c WHERE c.user_id=NEW.owner_id AND c.id=NEW.cliente_canonico122_id LIMIT 1 FOR SHARE NOWAIT;
  IF NOT FOUND THEN RAISE EXCEPTION '152 cliente canônico indisponível' USING ERRCODE='P0002'; END IF;
 END IF;
 IF NEW.cliente_continuidade_id IS NOT NULL THEN
  PERFORM 1 FROM public.clientes c WHERE c.user_id=NEW.owner_id AND c.id=NEW.cliente_continuidade_id LIMIT 1 FOR SHARE NOWAIT;
  IF NOT FOUND THEN RAISE EXCEPTION '152 cliente privado indisponível' USING ERRCODE='P0002'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER vinculos_guard152 BEFORE INSERT OR UPDATE ON leads_bridge152.vinculos FOR EACH ROW EXECUTE FUNCTION leads_bridge152.guardar_vinculo();
CREATE TRIGGER vinculos_delete152 BEFORE DELETE ON leads_bridge152.vinculos FOR EACH ROW EXECUTE FUNCTION leads_bridge152.imutavel();
CREATE TRIGGER vinculos_truncate152 BEFORE TRUNCATE ON leads_bridge152.vinculos FOR EACH STATEMENT EXECUTE FUNCTION leads_bridge152.imutavel();
CREATE FUNCTION leads_bridge152.metadata_solicitacao() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE g bigint;BEGIN
 -- Público já tomou owner122/usuário/link; não obter owner151/perfil/cliente aqui.
 PERFORM 1 FROM public.configuracoes WHERE chave='__cobrapro_data_generation131' AND user_id IS NULL LIMIT 2 FOR SHARE NOWAIT;
 g:=leads_bridge152.geracao_atual();
 IF NEW.estado<>'pendente' OR NEW.cliente_id IS NOT NULL THEN RAISE EXCEPTION '152 nova fonte inválida' USING ERRCODE='23514'; END IF;
 INSERT INTO leads_bridge152.vinculos(owner_id,solicitacao_id,generation,criado_em_fonte,expira_em_fonte,versao_fonte,decisao_necessaria,estado_observado,expiracao_observada)
 VALUES(NEW.owner_id,NEW.id,g,NEW.criado_em,NEW.expira_em,1,false,'pendente',false);
 RETURN NULL;
END $$;
CREATE TRIGGER metadata_solicitacao152 AFTER INSERT ON autocadastro122.solicitacoes FOR EACH ROW EXECUTE FUNCTION leads_bridge152.metadata_solicitacao();
CREATE FUNCTION leads_bridge152.registrar_ocorrencia(uid integer,g bigint,sid uuid,lid uuid,tipo text,ref text,efetivo timestamptz) RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE v leads_bridge152.vinculos%ROWTYPE;s autocadastro122.solicitacoes%ROWTYPE;l autocadastro122.links%ROWTYPE;eid uuid;nv integer;BEGIN
 SELECT * INTO v FROM leads_bridge152.vinculos WHERE owner_id=uid AND solicitacao_id=sid AND generation=g LIMIT 1;
 IF NOT FOUND OR (lid IS NOT NULL AND v.lead_id IS DISTINCT FROM lid) THEN RAISE EXCEPTION '152 fonte indisponível' USING ERRCODE='P0002'; END IF;
 SELECT id INTO eid FROM leads_bridge152.journal WHERE owner_id=uid AND solicitacao_id=sid AND classe='ocorrencia' AND tipo_origem=tipo AND referencia_fonte=ref LIMIT 1;
 IF FOUND THEN RETURN NULL; END IF;
 SELECT * INTO s FROM autocadastro122.solicitacoes WHERE owner_id=uid AND id=sid LIMIT 1;
 SELECT * INTO l FROM autocadastro122.links WHERE owner_id=uid AND id=s.link_id LIMIT 1;
 IF tipo IS NULL OR tipo NOT IN('importado','aprovado','rejeitado','expirado','revogado','continuidade_decidida') OR ref IS NULL OR efetivo IS NULL THEN RAISE EXCEPTION '152 ocorrência inválida' USING ERRCODE='23514'; END IF;
 IF (tipo='importado' AND (ref<>sid::text OR v.lead_id IS NULL))
 OR (tipo IN('aprovado','rejeitado') AND (s.estado<>tipo OR ref IS DISTINCT FROM leads151.iso(s.decidido_em) OR efetivo IS DISTINCT FROM s.decidido_em))
 OR (tipo='expirado' AND (s.estado<>'pendente' OR l.revogado_em IS NOT NULL OR clock_timestamp()<s.expira_em OR ref<>leads151.iso(s.expira_em) OR efetivo<>s.expira_em))
 OR (tipo='revogado' AND (s.estado<>'pendente' OR l.revogado_em IS NULL OR ref IS DISTINCT FROM leads151.iso(l.revogado_em) OR efetivo IS DISTINCT FROM l.revogado_em))
 OR (tipo='continuidade_decidida' AND (v.decisao_continuidade IS NULL OR ref<>v.versao_fonte::text))
 THEN RAISE EXCEPTION '152 referência de origem inválida' USING ERRCODE='23514'; END IF;
 IF v.lead_id IS NULL THEN
  -- Proveniência122 ainda sem importação: metadata privada, sem evento151 fictício.
  IF tipo IN('aprovado','rejeitado','expirado','revogado') THEN
   UPDATE leads_bridge152.vinculos SET estado_observado=tipo,
    cliente_canonico122_id=CASE WHEN tipo='aprovado' THEN s.cliente_id ELSE cliente_canonico122_id END,
    decidido_em_observado=CASE WHEN tipo IN('aprovado','rejeitado') THEN s.decidido_em ELSE decidido_em_observado END,
    revogado_em_observado=CASE WHEN tipo='revogado' THEN l.revogado_em ELSE revogado_em_observado END,
    expiracao_observada=expiracao_observada OR tipo='expirado',decisao_necessaria=tipo IN('rejeitado','expirado','revogado')
   WHERE owner_id=uid AND solicitacao_id=sid AND generation=g;
  END IF;
  RETURN NULL;
 END IF;
 nv:=CASE WHEN tipo IN('importado','continuidade_decidida') THEN v.versao_fonte ELSE v.versao_fonte+1 END;
 IF tipo NOT IN('importado','continuidade_decidida') THEN
  UPDATE leads_bridge152.vinculos SET versao_fonte=nv,estado_observado=tipo,
   cliente_canonico122_id=CASE WHEN tipo='aprovado' THEN s.cliente_id ELSE cliente_canonico122_id END,
   decidido_em_observado=CASE WHEN tipo IN('aprovado','rejeitado') THEN s.decidido_em ELSE decidido_em_observado END,
   revogado_em_observado=CASE WHEN tipo='revogado' THEN l.revogado_em ELSE revogado_em_observado END,
   expiracao_observada=expiracao_observada OR tipo='expirado',
   decisao_necessaria=tipo IN('rejeitado','expirado','revogado')
  WHERE owner_id=uid AND solicitacao_id=sid AND generation=g RETURNING * INTO v;
 END IF;
 INSERT INTO leads_bridge152.journal(owner_id,canal,chave,generation,classe,solicitacao_id,lead_id,versao_fonte,tipo_origem,referencia_fonte,efetivo_em,
 decisao_necessaria,decisao_continuidade,cliente_canonico122_id,cliente_continuidade_id)
 VALUES(uid,'sistema152',gen_random_uuid(),g,'ocorrencia',sid,v.lead_id,nv,tipo,ref,efetivo,
 v.decisao_necessaria,v.decisao_continuidade,v.cliente_canonico122_id,v.cliente_continuidade_id) RETURNING id INTO eid;
 RETURN eid;
END $$;
CREATE FUNCTION leads_bridge152.validar_comando(q jsonb) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE a text;BEGIN
 a:=q->>'acao';
 IF a='importar_autocadastro' THEN PERFORM leads151.chaves(q,ARRAY['acao','solicitacaoId']);PERFORM leads151.uuid(q->'solicitacaoId');
 ELSIF a='sincronizar_autocadastro' THEN PERFORM leads151.chaves(q,ARRAY['acao','id']);PERFORM leads151.uuid(q->'id');
 ELSIF a='decidir_continuidade_autocadastro' THEN
  PERFORM leads151.chaves(q,ARRAY['acao','id','versaoFonteEsperada','decisao','justificativa']);PERFORM leads151.uuid(q->'id');
  PERFORM leads151.inteiro(q->'versaoFonteEsperada',1,2147483646);
  PERFORM leads151.exigir(q->'decisao' IN('"continuar_privado"'::jsonb,'"revisado_sem_continuar"'::jsonb),'decisão inválida');
  PERFORM leads151.texto(q->'justificativa',3,1000);
 ELSE RAISE EXCEPTION '152 comando inválido' USING ERRCODE='22023'; END IF;
 PERFORM leads151.exigir(jsonb_typeof(q->'acao')='string','ação inválida');
END $$;


CREATE OR REPLACE FUNCTION leads151.validar_dados(d jsonb) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE t text;n text;
BEGIN
 PERFORM leads151.chaves(d,ARRAY['nome','documento','whatsapp','email','origem','origemDescricao','observacao','proximaDescricao','proximaEm']);
 PERFORM leads151.texto(d->'nome',2,255);
 PERFORM leads151.texto(d->'documento',1,64,true);
 PERFORM leads151.exigir(leads151.documento(d->>'documento'),'CPF/CNPJ inválido');
 PERFORM leads151.texto(d->'whatsapp',1,64,true); t:=d->>'whatsapp';n:=leads151.digitos(t);
 PERFORM leads151.exigir(t IS NULL OR (t ~ '^[+0-9[:space:]().-]+$' AND (length(n) IN(10,11) OR (left(n,2)='55' AND length(n) IN(12,13)))),'telefone inválido');
 PERFORM leads151.texto(d->'email',1,320,true);t:=d->>'email';
 PERFORM leads151.exigir(t IS NULL OR (left(t,1)<>'.' AND strpos(t,'..')=0 AND t ~ '^[A-Za-z0-9_''+.\-]*[A-Za-z0-9_+\-]@([A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$'),'email inválido');
 PERFORM leads151.exigir(d->'origem' IN('"manual"'::jsonb,'"outra"'::jsonb,'"autocadastro"'::jsonb),'origem inválida');
 PERFORM leads151.texto(d->'origemDescricao',1,120,true);
 PERFORM leads151.texto(d->'observacao',1,4000,true);
 PERFORM leads151.texto(d->'proximaDescricao',1,500,true);
 PERFORM leads151.exigir((d->'proximaDescricao'='null'::jsonb)=(d->'proximaEm'='null'::jsonb),'próxima ação incompleta');
 IF d->'proximaEm'<>'null'::jsonb THEN PERFORM leads151.instante(d->'proximaEm'); END IF;
END $$;

CREATE OR REPLACE FUNCTION leads151.validar_comando(q jsonb) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE a text;ks text[];
BEGIN
 PERFORM leads151.exigir(q IS NOT NULL AND jsonb_typeof(q)='object' AND octet_length(q::text)<=24000,'request inválido');
 a:=q->>'acao';
 ks:=CASE a
 WHEN 'criar' THEN ARRAY['acao','id','dados'] WHEN 'editar' THEN ARRAY['acao','id','versaoEsperada','dados']
 WHEN 'mover' THEN ARRAY['acao','id','versaoEsperada','etapa'] WHEN 'nota' THEN ARRAY['acao','id','versaoEsperada','texto']
 WHEN 'perder' THEN ARRAY['acao','id','versaoEsperada','motivo','justificativa']
 WHEN 'reabrir' THEN ARRAY['acao','id','versaoEsperada','etapa','justificativa']
 WHEN 'duplicar' THEN ARRAY['acao','id','versaoEsperada','tipoAlvo','alvoId','justificativa']
 WHEN 'converter' THEN ARRAY['acao','id','versaoEsperada','modo','clienteId','candidatosRevisados'] END;
 PERFORM leads151.exigir(ks IS NOT NULL AND jsonb_typeof(q->'acao')='string','ação inválida');
 PERFORM leads151.chaves(q,ks); PERFORM leads151.uuid(q->'id');
 IF a<>'criar' THEN PERFORM leads151.inteiro(q->'versaoEsperada',1,2147483646); END IF;
 IF a IN('criar','editar') THEN PERFORM leads151.validar_dados(q->'dados'); END IF;
 IF a='criar' THEN PERFORM leads151.exigir(q->'dados'->'origem' IN('"manual"'::jsonb,'"outra"'::jsonb),'criação somente manual/outra'); END IF;
 IF a IN('mover','reabrir') THEN PERFORM leads151.exigir(q->'etapa' IN('"novo"'::jsonb,'"em_contato"'::jsonb,'"documentacao"'::jsonb,'"em_analise"'::jsonb),'etapa inválida'); END IF;
 IF a='nota' THEN PERFORM leads151.texto(q->'texto',1,4000); END IF;
 IF a='perder' THEN
  PERFORM leads151.exigir(q->'motivo' IN('"desistencia"'::jsonb,'"sem_retorno"'::jsonb,'"sem_interesse"'::jsonb,'"nao_elegivel"'::jsonb,'"outro"'::jsonb),'motivo inválido');
  PERFORM leads151.texto(q->'justificativa',CASE WHEN q->>'motivo'='outro' THEN 3 ELSE 0 END,1000);
 END IF;
 IF a IN('reabrir','duplicar') THEN PERFORM leads151.texto(q->'justificativa',3,1000); END IF;
 IF a='duplicar' THEN
  PERFORM leads151.exigir(q->'tipoAlvo' IN('"lead"'::jsonb,'"cliente"'::jsonb),'tipo de alvo inválido');
  IF q->>'tipoAlvo'='lead' THEN
   PERFORM leads151.uuid(q->'alvoId'); PERFORM leads151.exigir(q->'id'<>q->'alvoId','autorreferência');
  ELSE
   PERFORM leads151.texto(q->'alvoId',1,10);
   PERFORM leads151.exigir(q->>'alvoId' ~ '^[1-9][0-9]{0,9}$','cliente inválido');
   PERFORM leads151.exigir((q->>'alvoId')::numeric<=2147483647,'cliente fora do limite');
  END IF;
 END IF;
 IF a='converter' THEN
  PERFORM leads151.exigir(q->'modo' IN('"criar"'::jsonb,'"vincular"'::jsonb) AND q->'candidatosRevisados'='true'::jsonb,'revisão/modo inválidos');
  IF q->>'modo'='criar' THEN PERFORM leads151.exigir(q->'clienteId'='null'::jsonb,'criação não recebe cliente');
  ELSE PERFORM leads151.inteiro(q->'clienteId',1,2147483647); END IF;
 END IF;
END $$;

CREATE OR REPLACE FUNCTION leads151.guardar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.versao<>1 OR NEW.estado<>'aberto' OR NEW.etapa<>'novo' OR NEW.created_at<>NEW.updated_at OR NEW.entrada_etapa<>NEW.created_at
  THEN RAISE EXCEPTION '151 criação inválida' USING ERRCODE='23514'; END IF;
 ELSE
  IF (OLD.origem='autocadastro' OR NEW.origem='autocadastro') AND NEW.origem IS DISTINCT FROM OLD.origem THEN RAISE EXCEPTION '152 origem imutável' USING ERRCODE='23514'; END IF;
  IF NEW.id<>OLD.id OR NEW.user_id<>OLD.user_id OR NEW.generation<>OLD.generation OR NEW.created_at<>OLD.created_at
  OR NEW.versao::bigint<>OLD.versao::bigint+1 OR NEW.updated_at<OLD.updated_at OR OLD.estado IN('convertido','duplicado')
  OR (OLD.estado='perdido' AND NEW.estado<>'aberto')
  THEN RAISE EXCEPTION '151 transição imutável/inválida' USING ERRCODE='23514'; END IF;
 END IF;
 PERFORM leads151.validar_dados(jsonb_build_object('nome',NEW.nome,'documento',NEW.documento,'whatsapp',NEW.whatsapp,'email',NEW.email,
 'origem',NEW.origem,'origemDescricao',NEW.origem_descricao,'observacao',NEW.observacao,'proximaDescricao',NEW.proxima_descricao,'proximaEm',leads151.iso(NEW.proxima_em)));
 IF NEW.origem='autocadastro' AND NOT EXISTS(SELECT 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=NEW.user_id AND v.generation=NEW.generation AND v.lead_id=NEW.id LIMIT 1) THEN RAISE EXCEPTION '152 associação ausente' USING ERRCODE='23514'; END IF;
 PERFORM leads151.vinculos(NEW);
 RETURN NEW;
END $$;

CREATE FUNCTION leads_bridge152.commit_check() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE e leads151.eventos%ROWTYPE;l leads151.leads%ROWTYPE;v leads_bridge152.vinculos%ROWTYPE;o leads_bridge152.journal%ROWTYPE;expected jsonb;s autocadastro122.solicitacoes%ROWTYPE;BEGIN
 SELECT * INTO v FROM leads_bridge152.vinculos WHERE owner_id=NEW.owner_id AND solicitacao_id=NEW.solicitacao_id AND generation=NEW.generation LIMIT 1;
 IF NOT FOUND OR (NEW.lead_id IS NOT NULL AND NEW.lead_id IS DISTINCT FROM v.lead_id) OR NEW.versao_fonte>v.versao_fonte
 THEN RAISE EXCEPTION '152 journal fora da associação' USING ERRCODE='23514'; END IF;
 IF NEW.classe='ocorrencia' THEN
  IF NEW.tipo_origem='importado' AND (NEW.lead_id IS NULL OR NEW.referencia_fonte<>NEW.solicitacao_id::text OR NEW.versao_fonte<>1) THEN RAISE EXCEPTION '152 ocorrência importação inválida' USING ERRCODE='23514'; END IF;
  IF NEW.tipo_origem='continuidade_decidida' AND (NEW.decisao_continuidade IS NULL OR NEW.referencia_fonte<>NEW.versao_fonte::text) THEN RAISE EXCEPTION '152 ocorrência continuidade inválida' USING ERRCODE='23514'; END IF;
  SELECT * INTO s FROM autocadastro122.solicitacoes WHERE owner_id=NEW.owner_id AND id=NEW.solicitacao_id LIMIT 1;
  IF NEW.tipo_origem IN('aprovado','rejeitado') AND (s.estado<>NEW.tipo_origem OR s.decidido_em IS DISTINCT FROM NEW.efetivo_em OR NEW.referencia_fonte IS DISTINCT FROM leads151.iso(s.decidido_em)
  OR NEW.cliente_canonico122_id IS DISTINCT FROM s.cliente_id) THEN RAISE EXCEPTION '152 ocorrência decisão inválida' USING ERRCODE='23514'; END IF;
  IF NEW.tipo_origem='expirado' AND (NEW.efetivo_em<>v.expira_em_fonte OR NEW.referencia_fonte<>leads151.iso(v.expira_em_fonte)) THEN RAISE EXCEPTION '152 ocorrência prazo inválida' USING ERRCODE='23514'; END IF;
  IF NEW.tipo_origem='revogado' AND NOT EXISTS(SELECT 1 FROM autocadastro122.links k WHERE k.owner_id=s.owner_id AND k.id=s.link_id AND k.revogado_em=NEW.efetivo_em AND NEW.referencia_fonte=leads151.iso(k.revogado_em) LIMIT 1) THEN RAISE EXCEPTION '152 ocorrência revogação inválida' USING ERRCODE='23514'; END IF;
  RETURN NULL;
 END IF;
 IF NEW.request_hash IS DISTINCT FROM autocadastro122.hash(NEW.request) THEN RAISE EXCEPTION '152 request hash divergente' USING ERRCODE='23514'; END IF;
 IF NEW.evento_origem_id IS NOT NULL THEN
  SELECT * INTO o FROM leads_bridge152.journal WHERE id=NEW.evento_origem_id AND classe='ocorrencia' AND canal='sistema152' AND owner_id=NEW.owner_id AND generation=NEW.generation AND solicitacao_id=NEW.solicitacao_id AND lead_id IS NOT DISTINCT FROM NEW.lead_id AND versao_fonte=NEW.versao_fonte LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION '152 origem sem referência exata' USING ERRCODE='23514'; END IF;
 END IF;
 IF NEW.canal='leads152' THEN
  IF NEW.request->>'acao'='converter' THEN PERFORM leads151.validar_comando(NEW.request); ELSE PERFORM leads_bridge152.validar_comando(NEW.request); END IF;
  expected:=jsonb_build_object('versao','leads_bridge152_v1','ownerId',NEW.owner_id,'generation',NEW.generation,'requestId',NEW.chave,'request',NEW.request,
   'solicitacaoId',NEW.solicitacao_id,'leadId',NEW.lead_id,'versaoFonte',NEW.versao_fonte,'desfecho',NEW.desfecho,
   'clienteId',coalesce(NEW.cliente_canonico122_id,NEW.cliente_continuidade_id),'clienteCanonico122Id',NEW.cliente_canonico122_id,'clienteContinuidadeId',NEW.cliente_continuidade_id,
   'estadoSolicitacao',NEW.resultado->>'estadoSolicitacao','eventoOrigemId',NEW.evento_origem_id,'eventoLeadId',NEW.evento_lead_id,'versaoLead',NEW.versao_lead);
  IF NEW.resultado IS DISTINCT FROM expected OR NEW.resultado->>'estadoSolicitacao' IS NULL OR NEW.resultado->>'estadoSolicitacao' NOT IN('pendente','aprovado','rejeitado')
  OR ((NEW.resultado->>'estadoSolicitacao'='aprovado') IS DISTINCT FROM (NEW.cliente_canonico122_id IS NOT NULL))
  OR (NEW.request->>'acao'='importar_autocadastro' AND NEW.request->>'solicitacaoId' IS DISTINCT FROM NEW.solicitacao_id::text)
  OR (NEW.request->>'acao'<>'importar_autocadastro' AND NEW.request->>'id' IS DISTINCT FROM NEW.lead_id::text)
  THEN RAISE EXCEPTION '152 envelope/request divergente' USING ERRCODE='23514'; END IF;
  IF NEW.desfecho<>'aplicado' AND NEW.evento_lead_id IS NOT NULL THEN RAISE EXCEPTION '152 recusa/convergência não muta lead' USING ERRCODE='23514'; END IF;
  IF NEW.desfecho='aplicado' AND NEW.request->>'acao' IN('importar_autocadastro','converter') AND NEW.evento_lead_id IS NULL THEN RAISE EXCEPTION '152 aplicado sem evento' USING ERRCODE='23514'; END IF;
  IF NEW.request->>'acao' IN('sincronizar_autocadastro','decidir_continuidade_autocadastro') AND NEW.evento_lead_id IS NOT NULL THEN RAISE EXCEPTION '152 origem não muta lead' USING ERRCODE='23514'; END IF;
 ELSE
  IF NOT autocadastro122.forma(NEW.request,ARRAY['chave','solicitacaoId','acao']) OR NEW.request->>'acao' NOT IN('aprovar','rejeitar')
  OR (NEW.request->>'chave')::uuid IS DISTINCT FROM NEW.chave OR (NEW.request->>'solicitacaoId')::uuid IS DISTINCT FROM NEW.solicitacao_id
  OR NOT autocadastro122.forma(NEW.resultado,ARRAY['solicitacaoId','estado','clienteId'])
  OR (NEW.resultado->>'solicitacaoId')::uuid IS DISTINCT FROM NEW.solicitacao_id
  OR NEW.resultado->>'estado' IS NULL OR NEW.resultado->>'estado' NOT IN('aprovado','rejeitado')
  OR NEW.resultado->'clienteId' IS DISTINCT FROM coalesce(to_jsonb(NEW.cliente_canonico122_id),'null'::jsonb)
  OR ((NEW.resultado->>'estado'='aprovado') IS DISTINCT FROM (NEW.cliente_canonico122_id IS NOT NULL))
  OR NOT EXISTS(SELECT 1 FROM autocadastro122.decisoes d WHERE d.owner_id=NEW.owner_id AND d.chave=NEW.chave AND d.request=NEW.request AND d.resultado=NEW.resultado LIMIT 1)
  THEN RAISE EXCEPTION '152 proveniência122 divergente' USING ERRCODE='23514'; END IF;
 END IF;
 IF NEW.evento_lead_id IS NOT NULL THEN
  SELECT * INTO e FROM leads151.eventos WHERE id=NEW.evento_lead_id AND user_id=NEW.owner_id AND generation=NEW.generation AND lead_id=NEW.lead_id AND versao=NEW.versao_lead AND tipo=NEW.operacao_lead LIMIT 1;
  IF NOT FOUND OR e.instante IS DISTINCT FROM NEW.instante OR NEW.desfecho IS DISTINCT FROM 'aplicado'
  OR (NEW.operacao_lead='criar' AND (NEW.canal<>'leads152' OR NEW.request->>'acao'<>'importar_autocadastro' OR e.versao<>1 OR e.descricao<>'Lead criado'))
  OR (NEW.operacao_lead='converter' AND (NEW.canal='leads152' AND (NEW.request->>'acao'<>'converter' OR e.versao::bigint<>(NEW.request->>'versaoEsperada')::bigint+1)))
  OR (NEW.operacao_lead='converter' AND NEW.canal='autocadastro122' AND NEW.request->>'acao'<>'aprovar')
  OR (NEW.operacao_lead='converter' AND e.descricao<>CASE WHEN NEW.canal='autocadastro122' THEN 'Lead convertido por aprovação autocadastro' ELSE 'Lead convertido por '||CASE NEW.request->>'modo' WHEN 'criar' THEN 'criação cadastral' ELSE 'vínculo ao cliente existente' END END)
  THEN RAISE EXCEPTION '152 prova/evento nominal divergente' USING ERRCODE='23514'; END IF;
  SELECT * INTO l FROM leads151.leads WHERE id=NEW.lead_id AND user_id=NEW.owner_id AND generation=NEW.generation LIMIT 1;
  IF NOT FOUND OR l.origem<>'autocadastro' OR l.versao<e.versao THEN RAISE EXCEPTION '152 prova fora do lead' USING ERRCODE='23514'; END IF;
  -- No commit da versão corrente, conferir a ficha; versões posteriores são provadas
  -- pelo NEW específico do trigger151. Recuperação histórica nunca rehash a ficha atual.
  IF l.versao=e.versao AND NEW.registro_hash IS DISTINCT FROM autocadastro122.hash(leads151.registro(l)) THEN RAISE EXCEPTION '152 hash técnico do commit divergente' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER journal_complete152 AFTER INSERT ON leads_bridge152.journal DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION leads_bridge152.commit_check();


CREATE OR REPLACE FUNCTION leads151.commit_check() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 IF TG_TABLE_NAME='leads' THEN
  IF NOT EXISTS(SELECT 1 FROM leads151.eventos e JOIN leads151.recibos r ON r.evento_id=e.id AND r.user_id=e.user_id AND r.generation=e.generation AND r.lead_id=e.lead_id
   WHERE e.user_id=NEW.user_id AND e.generation=NEW.generation AND e.lead_id=NEW.id AND e.versao=NEW.versao
   AND r.resultado->'registro'=leads151.registro(NEW) AND r.resultado->'evento'=leads151.evento(e) AND r.request=r.resultado->'request' LIMIT 1)
  AND NOT EXISTS(SELECT 1 FROM leads_bridge152.journal j JOIN leads151.eventos e ON e.id=j.evento_lead_id AND e.user_id=j.owner_id AND e.generation=j.generation AND e.lead_id=j.lead_id AND e.versao=j.versao_lead AND e.tipo=j.operacao_lead AND e.instante=j.instante
   WHERE j.classe='recibo' AND j.canal IN('leads152','autocadastro122') AND j.desfecho='aplicado' AND j.owner_id=NEW.user_id AND j.generation=NEW.generation AND j.lead_id=NEW.id AND j.versao_lead=NEW.versao AND j.operacao_lead IN('criar','converter')
   AND j.request_hash=autocadastro122.hash(j.request) AND j.registro_hash=autocadastro122.hash(leads151.registro(NEW))
   AND ((j.canal='leads152' AND j.resultado->>'versao'='leads_bridge152_v1' AND j.resultado->>'ownerId'=j.owner_id::text AND j.resultado->>'generation'=j.generation::text AND j.resultado->>'requestId'=j.chave::text AND j.resultado->'request'=j.request AND j.resultado->>'solicitacaoId'=j.solicitacao_id::text AND j.resultado->>'leadId'=j.lead_id::text AND j.resultado->>'eventoLeadId'=e.id::text AND j.resultado->>'versaoLead'=e.versao::text AND j.resultado->>'desfecho'='aplicado' AND ((j.operacao_lead='criar' AND j.request->>'acao'='importar_autocadastro') OR (j.operacao_lead='converter' AND j.request->>'acao'='converter')))
   OR (j.canal='autocadastro122' AND j.operacao_lead='converter' AND j.request->>'acao'='aprovar' AND (j.request->>'solicitacaoId')::uuid=j.solicitacao_id AND j.resultado->>'estado'='aprovado' AND (j.resultado->>'clienteId')::integer=NEW.cliente_id AND EXISTS(SELECT 1 FROM autocadastro122.decisoes d WHERE d.owner_id=j.owner_id AND d.chave=j.chave AND d.request=j.request AND d.resultado=j.resultado LIMIT 1))) LIMIT 1)
  THEN RAISE EXCEPTION '151 alteração sem evento/recibo atômico' USING ERRCODE='23514'; END IF;
 ELSIF TG_TABLE_NAME='eventos' THEN
  IF NOT EXISTS(SELECT 1 FROM leads151.recibos r WHERE r.evento_id=NEW.id AND r.user_id=NEW.user_id AND r.generation=NEW.generation AND r.lead_id=NEW.lead_id
   AND r.resultado->'evento'=leads151.evento(NEW) LIMIT 1)
  AND NOT EXISTS(SELECT 1 FROM leads_bridge152.journal j WHERE j.classe='recibo' AND j.canal IN('leads152','autocadastro122') AND j.desfecho='aplicado' AND j.owner_id=NEW.user_id AND j.generation=NEW.generation AND j.lead_id=NEW.lead_id AND j.evento_lead_id=NEW.id AND j.versao_lead=NEW.versao AND j.operacao_lead=NEW.tipo AND j.instante=NEW.instante AND j.operacao_lead IN('criar','converter') AND j.registro_hash IS NOT NULL AND j.request_hash=autocadastro122.hash(j.request)
   AND ((j.canal='leads152' AND j.resultado->>'versao'='leads_bridge152_v1' AND j.resultado->>'ownerId'=j.owner_id::text AND j.resultado->>'generation'=j.generation::text AND j.resultado->>'requestId'=j.chave::text AND j.resultado->'request'=j.request AND j.resultado->>'solicitacaoId'=j.solicitacao_id::text AND j.resultado->>'leadId'=NEW.lead_id::text AND j.resultado->>'eventoLeadId'=NEW.id::text AND j.resultado->>'versaoLead'=NEW.versao::text AND j.resultado->>'desfecho'='aplicado' AND ((j.operacao_lead='criar' AND j.request->>'acao'='importar_autocadastro') OR (j.operacao_lead='converter' AND j.request->>'acao'='converter')))
   OR (j.canal='autocadastro122' AND j.operacao_lead='converter' AND j.request->>'acao'='aprovar' AND (j.request->>'solicitacaoId')::uuid=j.solicitacao_id AND j.resultado->>'estado'='aprovado' AND EXISTS(SELECT 1 FROM autocadastro122.decisoes d WHERE d.owner_id=j.owner_id AND d.chave=j.chave AND d.request=j.request AND d.resultado=j.resultado LIMIT 1))) LIMIT 1)
  THEN RAISE EXCEPTION '151 evento sem recibo próprio' USING ERRCODE='23514'; END IF;
 ELSE
  PERFORM leads151.validar_comando(NEW.request);
  IF NEW.resultado->>'ownerId' IS DISTINCT FROM NEW.user_id::text OR NEW.resultado->>'generation' IS DISTINCT FROM NEW.generation::text
  OR NEW.resultado->>'requestId' IS DISTINCT FROM NEW.request_id::text OR NEW.resultado->'request' IS DISTINCT FROM NEW.request
  OR NEW.resultado->'registro'->>'userId' IS DISTINCT FROM NEW.user_id::text OR NEW.resultado->'registro'->>'id' IS DISTINCT FROM NEW.lead_id::text
  OR NOT EXISTS(SELECT 1 FROM leads151.eventos e WHERE e.id=NEW.evento_id AND e.user_id=NEW.user_id AND e.generation=NEW.generation AND e.lead_id=NEW.lead_id
   AND NEW.resultado->'evento'=leads151.evento(e) LIMIT 1)
  THEN RAISE EXCEPTION '151 recibo/auditoria divergente' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NULL;
END $$;

CREATE FUNCTION leads_bridge152.executar(uid integer,g bigint,k uuid,q jsonb) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
BEGIN
 IF q->>'acao'='converter' THEN PERFORM leads151.validar_comando(q); ELSE PERFORM leads_bridge152.validar_comando(q); END IF;
 RETURN leads_bridge152.decidir(uid,g,'leads152',k,q);
END $$;
CREATE FUNCTION leads_bridge152.decidir(uid integer,g bigint,canal text,k uuid,q jsonb) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
#variable_conflict use_column
DECLARE a text;sid uuid;lid uuid;linkid uuid;v leads_bridge152.vinculos%ROWTYPE;s autocadastro122.solicitacoes%ROWTYPE;
 l autocadastro122.links%ROWTYPE;r leads151.leads%ROWTYPE;e leads151.eventos%ROWTYPE;j leads_bridge152.journal%ROWTYPE;
 prior autocadastro122.decisoes%ROWTYPE;estado text;ref text;efetivo timestamptz;oid uuid;eid uuid;cid integer;dest integer;
 expected integer;desfecho text:='sem_alteracao';res jsonb;recover jsonb;rh text;op text;t timestamptz;nm text;tel text;em text;atualizado boolean:=false;
BEGIN
 IF k IS NULL OR canal IS NULL OR canal NOT IN('leads152','autocadastro122') THEN RAISE EXCEPTION '152 intenção inválida' USING ERRCODE='22023'; END IF;
 IF canal='leads152' THEN
  IF q->>'acao'='converter' THEN PERFORM leads151.validar_comando(q); ELSE PERFORM leads_bridge152.validar_comando(q); END IF;
 ELSE
  IF NOT autocadastro122.forma(q,ARRAY['chave','solicitacaoId','acao']) OR jsonb_typeof(q->'chave') IS DISTINCT FROM 'string'
  OR jsonb_typeof(q->'solicitacaoId') IS DISTINCT FROM 'string' OR q->>'acao' IS NULL OR q->>'acao' NOT IN('aprovar','rejeitar') OR (q->>'chave')::uuid IS DISTINCT FROM k
  THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
 END IF;
 PERFORM leads_bridge152.preambulo(uid,g,true,canal,k);
 IF canal='leads152' THEN
  recover:=leads_bridge152.recuperar(uid,g,k,q);
  IF recover->>'status'='confirmado' THEN RETURN recover->'resultado'; END IF;
 ELSE
  SELECT * INTO prior FROM autocadastro122.decisoes WHERE owner_id=uid AND chave=k LIMIT 1;
  IF FOUND THEN
   IF prior.request IS DISTINCT FROM q THEN RAISE EXCEPTION '122 conflito de chave' USING ERRCODE='23505'; END IF;
   SELECT * INTO j FROM leads_bridge152.journal WHERE owner_id=uid AND canal='autocadastro122' AND chave=k LIMIT 1;
   IF NOT FOUND OR j.generation<>g OR j.request IS DISTINCT FROM q OR j.resultado IS DISTINCT FROM prior.resultado OR j.request_hash IS DISTINCT FROM autocadastro122.hash(q)
   OR NOT EXISTS(SELECT 1 FROM leads_bridge152.vinculos v0 WHERE v0.owner_id=uid AND v0.solicitacao_id=j.solicitacao_id AND v0.generation=g LIMIT 1)
   THEN RAISE EXCEPTION '152 proveniência122 indisponível' USING ERRCODE='55000'; END IF;
   RETURN prior.resultado;
  END IF;
  IF EXISTS(SELECT 1 FROM leads_bridge152.journal WHERE owner_id=uid AND canal='autocadastro122' AND chave=k LIMIT 1) THEN RAISE EXCEPTION '152 recibo122 órfão' USING ERRCODE='55000'; END IF;
 END IF;
 a:=q->>'acao';
 IF canal='autocadastro122' OR a='importar_autocadastro' THEN sid:=(q->>'solicitacaoId')::uuid;
 ELSE
  lid:=(q->>'id')::uuid;
  SELECT solicitacao_id INTO sid FROM leads_bridge152.vinculos WHERE owner_id=uid AND generation=g AND lead_id=lid LIMIT 1;
 END IF;
 IF sid IS NULL THEN RAISE EXCEPTION '152 fonte indisponível' USING ERRCODE='P0002'; END IF;
 SELECT link_id INTO linkid FROM autocadastro122.solicitacoes WHERE owner_id=uid AND id=sid LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION '152 fonte indisponível' USING ERRCODE='P0002'; END IF;
 SELECT * INTO l FROM autocadastro122.links WHERE owner_id=uid AND id=linkid LIMIT 1 FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION '152 fonte indisponível' USING ERRCODE='P0002'; END IF;
 SELECT * INTO s FROM autocadastro122.solicitacoes WHERE owner_id=uid AND id=sid AND link_id=linkid LIMIT 1 FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION '152 fonte indisponível' USING ERRCODE='P0002'; END IF;
 SELECT * INTO v FROM leads_bridge152.vinculos WHERE owner_id=uid AND solicitacao_id=sid AND generation=g LIMIT 1 FOR UPDATE;
 IF NOT FOUND OR s.criado_em<>v.criado_em_fonte OR s.expira_em<>v.expira_em_fonte THEN RAISE EXCEPTION '152 proveniência da fonte indisponível' USING ERRCODE='55000'; END IF;
 lid:=v.lead_id;
 IF lid IS NOT NULL THEN
  SELECT * INTO r FROM leads151.leads WHERE id=lid AND user_id=uid AND generation=g LIMIT 1 FOR UPDATE NOWAIT;
  IF NOT FOUND OR r.origem<>'autocadastro' THEN RAISE EXCEPTION '152 associação indisponível' USING ERRCODE='P0002'; END IF;
  PERFORM leads151.vinculos(r);
 END IF;
 estado:=CASE WHEN s.estado<>'pendente' THEN s.estado WHEN l.revogado_em IS NOT NULL THEN 'revogado' WHEN clock_timestamp()>=s.expira_em OR s.nome IS NULL THEN 'expirado' ELSE 'pendente' END;
 ref:=CASE estado WHEN 'aprovado' THEN leads151.iso(s.decidido_em) WHEN 'rejeitado' THEN leads151.iso(s.decidido_em) WHEN 'revogado' THEN leads151.iso(l.revogado_em) WHEN 'expirado' THEN leads151.iso(s.expira_em) END;
 efetivo:=CASE estado WHEN 'aprovado' THEN s.decidido_em WHEN 'rejeitado' THEN s.decidido_em WHEN 'revogado' THEN l.revogado_em WHEN 'expirado' THEN s.expira_em END;
 -- A continuidade não sincroniza implicitamente; CAS/revisão antes de qualquer efeito.
 IF a='decidir_continuidade_autocadastro' THEN
  IF estado='pendente' OR estado='aprovado' THEN RAISE EXCEPTION '152 fonte não exige continuidade' USING ERRCODE='23514'; END IF;
  IF estado IS DISTINCT FROM v.estado_observado OR NOT EXISTS(SELECT 1 FROM leads_bridge152.journal WHERE owner_id=uid AND generation=g AND solicitacao_id=sid AND classe='ocorrencia' AND tipo_origem=estado AND referencia_fonte=ref LIMIT 1)
  OR v.versao_fonte<>(q->>'versaoFonteEsperada')::integer THEN RAISE EXCEPTION '152 sincronização/versão da fonte concorrente' USING ERRCODE='40001'; END IF;
  IF v.decisao_necessaria OR v.decisao_continuidade IS DISTINCT FROM q->>'decisao' THEN
   UPDATE leads_bridge152.vinculos SET versao_fonte=versao_fonte+1,decisao_continuidade=q->>'decisao',decisao_necessaria=false
   WHERE owner_id=uid AND solicitacao_id=sid AND generation=g AND versao_fonte=(q->>'versaoFonteEsperada')::integer RETURNING * INTO v;
   IF NOT FOUND THEN RAISE EXCEPTION '152 CAS continuidade recusado' USING ERRCODE='40001'; END IF;
   oid:=leads_bridge152.registrar_ocorrencia(uid,g,sid,lid,'continuidade_decidida',v.versao_fonte::text,clock_timestamp());desfecho:='aplicado';
  END IF;
 ELSIF a='importar_autocadastro' THEN
  IF lid IS NOT NULL THEN desfecho:='ja_importado';
  ELSE
   IF estado<>'pendente' OR l.revogado_em IS NOT NULL OR clock_timestamp()>=s.expira_em OR s.nome IS NULL THEN RAISE EXCEPTION '152 nova importação indisponível' USING ERRCODE='23514'; END IF;
   lid:=gen_random_uuid();t:=clock_timestamp();
   UPDATE leads_bridge152.vinculos SET lead_id=lid WHERE owner_id=uid AND solicitacao_id=sid AND generation=g AND lead_id IS NULL RETURNING * INTO v;
   IF NOT FOUND THEN RAISE EXCEPTION '152 associação concorrente' USING ERRCODE='40001'; END IF;
   INSERT INTO leads151.leads(id,user_id,generation,nome,documento,whatsapp,email,origem,origem_descricao,observacao,proxima_descricao,proxima_em,etapa,estado,entrada_etapa,created_at,updated_at,versao)
   VALUES(lid,uid,g,'Autocadastro pendente',NULL,NULL,NULL,'autocadastro',NULL,NULL,NULL,NULL,'novo','aberto',t,t,t,1) RETURNING * INTO r;
   INSERT INTO leads151.eventos(user_id,generation,lead_id,tipo,instante,versao,descricao) VALUES(uid,g,lid,'criar',t,1,'Lead criado') RETURNING * INTO e;
   eid:=e.id;op:='criar';rh:=autocadastro122.hash(leads151.registro(r));
   IF clock_timestamp()>=s.expira_em OR l.revogado_em IS NOT NULL THEN RAISE EXCEPTION '152 fonte venceu durante importação' USING ERRCODE='40001'; END IF;
   oid:=leads_bridge152.registrar_ocorrencia(uid,g,sid,lid,'importado',sid::text,s.criado_em);desfecho:='aplicado';
  END IF;
 ELSE
  -- A ocorrência é do estado efetivo, deduplicada pela referência original. Nunca fecha151.
  IF estado<>'pendente' THEN
   oid:=leads_bridge152.registrar_ocorrencia(uid,g,sid,lid,estado,ref,efetivo);
   SELECT * INTO v FROM leads_bridge152.vinculos WHERE owner_id=uid AND solicitacao_id=sid AND generation=g LIMIT 1;
  END IF;
  IF a='sincronizar_autocadastro' THEN
   IF oid IS NOT NULL THEN desfecho:='aplicado'; END IF;
  ELSE
   -- Reconhecer o destino canônico antes do CAS não autoriza alterar um lead final.
   dest:=CASE WHEN s.estado='aprovado' THEN s.cliente_id ELSE v.cliente_continuidade_id END;
   IF r.documento IS NOT NULL THEN PERFORM pg_advisory_xact_lock(hashtextextended('leads151/documento/'||uid||'/'||r.documento,0)); END IF;
   IF dest IS NOT NULL THEN
    PERFORM 1 FROM public.clientes c WHERE c.id=dest AND c.user_id=uid LIMIT 1 FOR SHARE NOWAIT;
    IF NOT FOUND THEN RAISE EXCEPTION '152 cliente não encontrado' USING ERRCODE='P0002'; END IF;
   END IF;
   IF canal='leads152' AND a='converter' AND dest IS NOT NULL AND q->>'modo'='vincular' AND (q->>'clienteId')::integer<>dest THEN desfecho:='conflito_destino';
   ELSIF canal='leads152' AND a='converter' AND dest IS NOT NULL AND r.estado='convertido' AND r.cliente_id=dest THEN desfecho:='convergente';
   ELSIF canal='leads152' AND a='converter' AND r.estado IN('perdido','duplicado','convertido') THEN desfecho:='decisao_necessaria';
   ELSIF canal='leads152' AND a='converter' AND s.estado<>'aprovado' AND estado<>'pendente' AND (v.decisao_necessaria OR v.decisao_continuidade IS DISTINCT FROM 'continuar_privado') THEN desfecho:='decisao_necessaria';
   ELSE
    IF canal='leads152' THEN
     expected:=(q->>'versaoEsperada')::integer;
     IF r.versao<>expected THEN RAISE EXCEPTION '151 versão concorrente' USING ERRCODE='40001'; END IF;
     IF r.estado<>'aberto' THEN RAISE EXCEPTION '151 estado final/transição recusada' USING ERRCODE='40001'; END IF;
    ELSE expected:=r.versao; END IF;
    IF canal='autocadastro122' AND s.estado='pendente' AND a='aprovar' AND (estado<>'pendente' OR clock_timestamp()>=s.expira_em OR s.nome IS NULL) THEN
     RAISE EXCEPTION '122 pendência indisponível' USING ERRCODE='23514';
    END IF;
    IF canal='autocadastro122' AND s.estado='pendente' AND a='rejeitar' THEN
     UPDATE autocadastro122.solicitacoes SET estado='rejeitado',cliente_id=NULL,decidido_em=clock_timestamp(),nome=NULL,telefone=NULL,email=NULL WHERE owner_id=uid AND id=sid AND estado='pendente' RETURNING * INTO s;
     IF NOT FOUND THEN RAISE EXCEPTION '122 concorrência' USING ERRCODE='40001'; END IF;
     oid:=leads_bridge152.registrar_ocorrencia(uid,g,sid,lid,'rejeitado',leads151.iso(s.decidido_em),s.decidido_em);
     desfecho:='aplicado';
    ELSIF (canal='autocadastro122' AND a='aprovar' AND s.estado='pendente') OR (canal='leads152' AND a='converter') THEN
     BEGIN
     cid:=dest;
     IF cid IS NULL THEN
      IF canal='leads152' AND q->>'modo'='vincular' THEN
       cid:=(q->>'clienteId')::integer;
       PERFORM 1 FROM public.clientes c WHERE c.id=cid AND c.user_id=uid LIMIT 1 FOR SHARE NOWAIT;
       IF NOT FOUND THEN RAISE EXCEPTION '151 cliente não encontrado' USING ERRCODE='P0002'; END IF;
      ELSIF canal='autocadastro122' THEN
       -- Limite original revalidado imediatamente antes de INSERT.
       IF l.revogado_em IS NOT NULL OR clock_timestamp()>=s.expira_em OR s.nome IS NULL THEN RAISE EXCEPTION '122 pendência indisponível' USING ERRCODE='23514'; END IF;
       INSERT INTO public.clientes(user_id,nome,telefone,email) VALUES(uid,s.nome,s.telefone,s.email) RETURNING id INTO cid;
       IF NOT EXISTS(SELECT 1 FROM public.clientes c WHERE c.id=cid AND c.user_id=uid AND c.nome=s.nome AND c.telefone IS NOT DISTINCT FROM s.telefone AND c.email IS NOT DISTINCT FROM s.email AND c.limite_credito=0 AND c.limite_disponivel=0 LIMIT 1)
       THEN RAISE EXCEPTION '152 cliente/default divergente' USING ERRCODE='55000'; END IF;
      ELSE
       IF r.documento IS NOT NULL AND EXISTS(SELECT 1 FROM public.clientes c WHERE c.user_id=uid AND (leads151.digitos(c.cpf_cnpj)=r.documento OR leads151.digitos(c.cnpj)=r.documento) LIMIT 1)
       THEN RAISE EXCEPTION '151 documento já cadastrado; escolha cliente existente' USING ERRCODE='23505'; END IF;
       IF estado='pendente' THEN
        IF l.revogado_em IS NOT NULL OR clock_timestamp()>=s.expira_em OR s.nome IS NULL THEN RAISE EXCEPTION '152 fonte venceu durante revisão' USING ERRCODE='P1520'; END IF;
        nm:=CASE WHEN r.nome<>'Autocadastro pendente' THEN r.nome ELSE s.nome END;tel:=s.telefone;em:=coalesce(r.email,s.email);
       ELSE
        IF r.nome='Autocadastro pendente' THEN RAISE EXCEPTION '152 nome privado obrigatório' USING ERRCODE='23514'; END IF;
        nm:=r.nome;tel:=NULL;em:=r.email;
       END IF;
       INSERT INTO public.clientes(user_id,nome,cpf_cnpj,telefone,whatsapp,email,observacoes) VALUES(uid,nm,r.documento,tel,r.whatsapp,em,r.observacao) RETURNING id INTO cid;
       IF NOT EXISTS(SELECT 1 FROM public.clientes c WHERE c.id=cid AND c.user_id=uid AND c.nome=nm AND c.cpf_cnpj IS NOT DISTINCT FROM r.documento AND c.telefone IS NOT DISTINCT FROM tel AND c.whatsapp IS NOT DISTINCT FROM r.whatsapp AND c.email IS NOT DISTINCT FROM em AND c.observacoes IS NOT DISTINCT FROM r.observacao AND c.limite_credito=0 AND c.limite_disponivel=0 LIMIT 1)
       THEN RAISE EXCEPTION '151 cliente/default financeiro divergente' USING ERRCODE='55000'; END IF;
      END IF;
      IF cid IS NULL OR cid<=0 THEN RAISE EXCEPTION '122 cliente sem confirmação' USING ERRCODE='23514'; END IF;
      IF estado='pendente' THEN
       -- Inclusive vínculo, não aprovar se o prazo cruzou durante a espera/criação.
       IF l.revogado_em IS NOT NULL OR clock_timestamp()>=s.expira_em OR s.nome IS NULL THEN RAISE EXCEPTION '152 fonte venceu durante decisão' USING ERRCODE='P1520'; END IF;
       UPDATE autocadastro122.solicitacoes SET estado='aprovado',cliente_id=cid,decidido_em=clock_timestamp(),nome=NULL,telefone=NULL,email=NULL WHERE owner_id=uid AND id=sid AND estado='pendente' RETURNING * INTO s;
       IF NOT FOUND THEN RAISE EXCEPTION '122 concorrência' USING ERRCODE='40001'; END IF;
       oid:=leads_bridge152.registrar_ocorrencia(uid,g,sid,lid,'aprovado',leads151.iso(s.decidido_em),s.decidido_em);
      ELSE
       UPDATE leads_bridge152.vinculos SET cliente_continuidade_id=cid WHERE owner_id=uid AND solicitacao_id=sid AND generation=g AND cliente_continuidade_id IS NULL RETURNING * INTO v;
       IF NOT FOUND THEN RAISE EXCEPTION '152 destino privado concorrente' USING ERRCODE='40001'; END IF;
      END IF;
     END IF;
     -- Aprovação122 só converte aberto. Perdido exige comando reabrir separado.
     IF lid IS NOT NULL AND r.estado='aberto' THEN
      t:=greatest(clock_timestamp(),r.updated_at);
      UPDATE leads151.leads SET estado='convertido',cliente_id=cid,updated_at=t,versao=versao+1 WHERE id=lid AND user_id=uid AND generation=g AND versao=expected AND estado='aberto' RETURNING * INTO r;
      IF NOT FOUND THEN RAISE EXCEPTION '151 CAS recusado' USING ERRCODE='40001'; END IF;
      INSERT INTO leads151.eventos(user_id,generation,lead_id,tipo,instante,versao,descricao)
      VALUES(uid,g,lid,'converter',t,r.versao,CASE WHEN canal='autocadastro122' THEN 'Lead convertido por aprovação autocadastro' ELSE 'Lead convertido por '||CASE q->>'modo' WHEN 'criar' THEN 'criação cadastral' ELSE 'vínculo ao cliente existente' END END) RETURNING * INTO e;
      eid:=e.id;op:='converter';rh:=autocadastro122.hash(leads151.registro(r));
     END IF;
     desfecho:='aplicado';
     EXCEPTION WHEN SQLSTATE 'P1520' THEN
      IF canal<>'leads152' THEN RAISE EXCEPTION '122 pendência indisponível' USING ERRCODE='23514'; END IF;
      -- O bloco interno desfaz cliente/fonte/lead/eventos; a intenção externa confirma
      -- somente a observação vencida, sem aprovação tardia ou cliente avulso.
      SELECT * INTO s FROM autocadastro122.solicitacoes WHERE owner_id=uid AND id=sid LIMIT 1;
      SELECT * INTO v FROM leads_bridge152.vinculos WHERE owner_id=uid AND solicitacao_id=sid AND generation=g LIMIT 1;
      SELECT * INTO r FROM leads151.leads WHERE user_id=uid AND generation=g AND id=lid LIMIT 1;
      t:=NULL;cid:=NULL;eid:=NULL;op:=NULL;rh:=NULL;
      estado:=CASE WHEN l.revogado_em IS NOT NULL THEN 'revogado' ELSE 'expirado' END;
      oid:=leads_bridge152.registrar_ocorrencia(uid,g,sid,lid,estado,leads151.iso(coalesce(l.revogado_em,s.expira_em)),coalesce(l.revogado_em,s.expira_em));
      desfecho:='decisao_necessaria';
     END;
    ELSIF canal='autocadastro122' AND s.estado='aprovado' AND a='aprovar' AND lid IS NOT NULL AND r.estado='aberto' THEN
     -- Fonte canônica aprovada; conversão de lead explicitamente reaberto.
     cid:=s.cliente_id;t:=greatest(clock_timestamp(),r.updated_at);
     UPDATE leads151.leads SET estado='convertido',cliente_id=cid,updated_at=t,versao=versao+1 WHERE id=lid AND user_id=uid AND generation=g AND versao=expected AND estado='aberto' RETURNING * INTO r;
     IF NOT FOUND THEN RAISE EXCEPTION '151 CAS recusado' USING ERRCODE='40001'; END IF;
     INSERT INTO leads151.eventos(user_id,generation,lead_id,tipo,instante,versao,descricao) VALUES(uid,g,lid,'converter',t,r.versao,'Lead convertido por aprovação autocadastro') RETURNING * INTO e;
     eid:=e.id;op:='converter';rh:=autocadastro122.hash(leads151.registro(r));desfecho:='aplicado';
    END IF;
   END IF;
  END IF;
 END IF;
 SELECT * INTO v FROM leads_bridge152.vinculos WHERE owner_id=uid AND solicitacao_id=sid AND generation=g LIMIT 1;
 IF canal='autocadastro122' THEN
  res:=jsonb_build_object('solicitacaoId',sid,'estado',s.estado,'clienteId',s.cliente_id);
  INSERT INTO autocadastro122.decisoes(owner_id,chave,request,resultado) VALUES(uid,k,q,res);
 ELSE
  res:=jsonb_build_object('versao','leads_bridge152_v1','ownerId',uid,'generation',g,'requestId',k,'request',q,'solicitacaoId',sid,'leadId',lid,
   'versaoFonte',v.versao_fonte,'desfecho',desfecho,'clienteId',coalesce(s.cliente_id,v.cliente_continuidade_id),'clienteCanonico122Id',s.cliente_id,
   'clienteContinuidadeId',v.cliente_continuidade_id,'estadoSolicitacao',s.estado,'eventoOrigemId',oid,'eventoLeadId',eid,'versaoLead',r.versao);
 END IF;
 INSERT INTO leads_bridge152.journal(owner_id,canal,chave,generation,classe,solicitacao_id,lead_id,request,request_hash,resultado,desfecho,instante,versao_fonte,
 decisao_necessaria,decisao_continuidade,cliente_canonico122_id,cliente_continuidade_id,evento_origem_id,evento_lead_id,operacao_lead,versao_lead,registro_hash)
 VALUES(uid,canal,k,g,'recibo',sid,lid,q,autocadastro122.hash(q),res,desfecho,coalesce(t,clock_timestamp()),v.versao_fonte,
 v.decisao_necessaria,v.decisao_continuidade,s.cliente_id,v.cliente_continuidade_id,oid,eid,op,r.versao,rh);
 RETURN res;
END $$;


CREATE FUNCTION leads_bridge152.executar122(p_user_id integer,p_generation bigint,p_pedido jsonb,p_explicita boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE uid integer:=p_user_id;a text;k uuid;lid uuid;sid uuid;act text;l autocadastro122.links%ROWTYPE;
 s autocadastro122.solicitacoes%ROWTYPE;prior autocadastro122.decisoes%ROWTYPE;req jsonb;r jsonb;rows jsonb;n integer;off integer;cid integer;g bigint;jj leads_bridge152.journal%ROWTYPE;BEGIN
 IF p_pedido IS NULL OR octet_length(p_pedido::text)>8192 THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
 a:=p_pedido->>'acao';
 IF a='decidir' THEN k:=(p_pedido->'intent'->>'chave')::uuid; ELSIF a='recuperar' AND p_pedido->>'tipo'='decisao' THEN k:=(p_pedido->>'chave')::uuid; END IF;
 g:=leads_bridge152.preambulo(uid,p_generation,p_explicita,'autocadastro122',k);
 IF a='emitir' THEN
  IF NOT autocadastro122.forma(p_pedido,ARRAY['acao','chave','tokenHash']) OR jsonb_typeof(p_pedido->'chave')<>'string' OR jsonb_typeof(p_pedido->'tokenHash')<>'string' OR (p_pedido->>'tokenHash') !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
  k:=(p_pedido->>'chave')::uuid;
  IF k IS NULL THEN RAISE EXCEPTION '122 chave obrigatória' USING ERRCODE='22023'; END IF;
  IF EXISTS(SELECT 1 FROM autocadastro122.links WHERE owner_id=uid AND emissao_chave=k LIMIT 1) THEN RAISE EXCEPTION '122 emissão já existe; consultar e revogar' USING ERRCODE='23505'; END IF;
  SELECT count(*) INTO n FROM (SELECT id FROM autocadastro122.links WHERE owner_id=uid AND revogado_em IS NULL AND expira_em>clock_timestamp() LIMIT 10) x LIMIT 1;
  IF n>=10 THEN RAISE EXCEPTION '122 limite de links' USING ERRCODE='23514'; END IF;
  INSERT INTO autocadastro122.links(owner_id,emissao_chave,token_hash) VALUES(uid,k,p_pedido->>'tokenHash') RETURNING * INTO l;
  RETURN jsonb_build_object('ownerId',uid,'status','issued','link',autocadastro122.link_json(l));
 ELSIF a='listar' THEN
  IF NOT autocadastro122.forma(p_pedido,ARRAY['acao']) THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
  SELECT coalesce(jsonb_agg(autocadastro122.link_json(x) ORDER BY x.emitido_em,x.id),'[]'::jsonb) INTO rows FROM (SELECT * FROM autocadastro122.links WHERE owner_id=uid AND expira_em>clock_timestamp() AND revogado_em IS NULL ORDER BY emitido_em,id LIMIT 10) x LIMIT 1;
  RETURN jsonb_build_object('ownerId',uid,'status','links','links',rows);
 ELSIF a='revogar' THEN
  IF NOT autocadastro122.forma(p_pedido,ARRAY['acao','linkId']) OR jsonb_typeof(p_pedido->'linkId') IS DISTINCT FROM 'string' THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
  lid:=(p_pedido->>'linkId')::uuid;
  SELECT * INTO l FROM autocadastro122.links WHERE owner_id=uid AND id=lid LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '122 indisponível' USING ERRCODE='42501'; END IF;
  UPDATE autocadastro122.links SET revogado_em=coalesce(revogado_em,clock_timestamp()) WHERE id=lid AND owner_id=uid RETURNING * INTO l;
  FOR s IN SELECT q.* FROM autocadastro122.solicitacoes q JOIN leads_bridge152.vinculos v ON v.owner_id=q.owner_id AND v.solicitacao_id=q.id AND v.generation=g AND v.lead_id IS NOT NULL WHERE q.owner_id=uid AND q.link_id=lid AND q.estado='pendente' ORDER BY q.id LIMIT 1000 FOR UPDATE OF q LOOP
   PERFORM 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=uid AND v.solicitacao_id=s.id LIMIT 1 FOR UPDATE;
   PERFORM leads_bridge152.registrar_ocorrencia(uid,g,s.id,NULL,'revogado',leads151.iso(l.revogado_em),l.revogado_em);
  END LOOP;
  RETURN jsonb_build_object('ownerId',uid,'status','revoked','linkId',lid);
 ELSIF a='pendentes' THEN
  IF NOT autocadastro122.forma(p_pedido,ARRAY['acao','offset']) OR jsonb_typeof(p_pedido->'offset') IS DISTINCT FROM 'number' OR (p_pedido->>'offset') !~ '^[0-9]{1,3}$' THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
  off:=(p_pedido->>'offset')::integer; IF off>500 THEN RAISE EXCEPTION '122 paginação' USING ERRCODE='22023'; END IF;
  -- Bounded on-demand PII expiry. Common lock order owner -> link -> request.
  FOR l IN SELECT * FROM autocadastro122.links x WHERE owner_id=uid AND EXISTS(SELECT 1 FROM autocadastro122.solicitacoes q WHERE q.link_id=x.id AND q.owner_id=uid AND q.expira_em<=clock_timestamp() AND q.nome IS NOT NULL LIMIT 1) ORDER BY id LIMIT 10 FOR UPDATE LOOP
   FOR s IN SELECT * FROM autocadastro122.solicitacoes WHERE owner_id=uid AND link_id=l.id AND expira_em<=clock_timestamp() AND nome IS NOT NULL AND EXISTS(SELECT 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=uid AND v.solicitacao_id=solicitacoes.id AND v.generation=g LIMIT 1) ORDER BY id LIMIT 100 FOR UPDATE LOOP
    IF s.estado='pendente' AND EXISTS(SELECT 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=uid AND v.solicitacao_id=s.id AND v.generation=g AND v.lead_id IS NOT NULL LIMIT 1) THEN
     PERFORM 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=uid AND v.solicitacao_id=s.id LIMIT 1 FOR UPDATE;
     PERFORM leads_bridge152.registrar_ocorrencia(uid,g,s.id,NULL,CASE WHEN l.revogado_em IS NULL THEN 'expirado' ELSE 'revogado' END,leads151.iso(coalesce(l.revogado_em,s.expira_em)),coalesce(l.revogado_em,s.expira_em));
    END IF;
    UPDATE autocadastro122.solicitacoes SET nome=NULL,telefone=NULL,email=NULL WHERE id=s.id;
   END LOOP;
  END LOOP;
  SELECT count(*) INTO n FROM (SELECT id FROM autocadastro122.solicitacoes WHERE owner_id=uid AND estado='pendente' AND expira_em>clock_timestamp() AND EXISTS(SELECT 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=uid AND v.solicitacao_id=solicitacoes.id AND v.generation=g LIMIT 1) LIMIT 500) x LIMIT 1;
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id,'linkId',x.link_id,'nome',x.nome,'telefone',x.telefone,'email',x.email,'expiraEm',x.expira_em) ORDER BY x.criado_em,x.id),'[]'::jsonb) INTO rows
  FROM (SELECT id,link_id,nome,telefone,email,expira_em,criado_em FROM autocadastro122.solicitacoes WHERE owner_id=uid AND estado='pendente' AND expira_em>clock_timestamp() AND EXISTS(SELECT 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=uid AND v.solicitacao_id=solicitacoes.id AND v.generation=g LIMIT 1) ORDER BY criado_em,id LIMIT 25 OFFSET off) x LIMIT 1;
  RETURN jsonb_build_object('ownerId',uid,'status','pending','offset',off,'total',n,'solicitacoes',rows);
 ELSIF a='recuperar' THEN
  IF NOT autocadastro122.forma(p_pedido,ARRAY['acao','chave','tipo']) OR jsonb_typeof(p_pedido->'chave') IS DISTINCT FROM 'string' OR coalesce(p_pedido->>'tipo','') NOT IN('emissao','decisao') THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
  k:=(p_pedido->>'chave')::uuid;
  IF p_pedido->>'tipo'='emissao' THEN
   SELECT * INTO l FROM autocadastro122.links WHERE owner_id=uid AND emissao_chave=k LIMIT 1;
   IF FOUND THEN RETURN jsonb_build_object('ownerId',uid,'status','issued','link',autocadastro122.link_json(l)); END IF;
  ELSE
   SELECT * INTO prior FROM autocadastro122.decisoes WHERE owner_id=uid AND chave=k LIMIT 1;
   IF FOUND THEN
    SELECT * INTO jj FROM leads_bridge152.journal WHERE owner_id=uid AND canal='autocadastro122' AND chave=k AND generation=g LIMIT 1;
    IF NOT FOUND OR jj.request IS DISTINCT FROM prior.request OR jj.resultado IS DISTINCT FROM prior.resultado OR jj.request_hash IS DISTINCT FROM autocadastro122.hash(prior.request) OR NOT EXISTS(SELECT 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=uid AND v.solicitacao_id=jj.solicitacao_id AND v.generation=g LIMIT 1) THEN RAISE EXCEPTION '152 proveniência122 indisponível' USING ERRCODE='55000'; END IF;
    RETURN jsonb_build_object('ownerId',uid,'status','confirmed','result',prior.resultado);
   END IF;
  END IF;
  RETURN jsonb_build_object('ownerId',uid,'status','not_found');
 ELSIF a='decidir' THEN
  req:=p_pedido->'intent';
  IF NOT autocadastro122.forma(p_pedido,ARRAY['acao','intent']) OR NOT autocadastro122.forma(req,ARRAY['chave','solicitacaoId','acao']) OR jsonb_typeof(req->'chave') IS DISTINCT FROM 'string' OR jsonb_typeof(req->'solicitacaoId') IS DISTINCT FROM 'string' OR coalesce(req->>'acao','') NOT IN('aprovar','rejeitar') THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
  k:=(req->>'chave')::uuid;
  r:=leads_bridge152.decidir(uid,g,'autocadastro122',k,req);
  RETURN jsonb_build_object('ownerId',uid,'status','confirmed','result',r);
 END IF;
 RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023';
END $$;

CREATE OR REPLACE FUNCTION public.rpc_leads151_comando(p_user_id integer,p_generation bigint,p_request_id uuid,p_request jsonb) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE r leads151.leads%ROWTYPE;e leads151.eventos%ROWTYPE;i leads151.recibos%ROWTYPE;d jsonb;a text;
 lid uuid;cid integer;t timestamptz;descricao text;res jsonb;esperada integer;
BEGIN
 IF p_request->>'acao' IN('importar_autocadastro','sincronizar_autocadastro','decidir_continuidade_autocadastro') THEN
  PERFORM leads_bridge152.validar_comando(p_request);
 ELSE PERFORM leads151.validar_comando(p_request); END IF;
 IF p_request_id IS NULL THEN RAISE EXCEPTION '151 request UUID obrigatório' USING ERRCODE='22023'; END IF;
 PERFORM leads_bridge152.preambulo(p_user_id,p_generation,true,'leads152',p_request_id);
 -- STABLE cross-check before dispatch, under the shared intention mutex.
 res:=leads_bridge152.recuperar(p_user_id,p_generation,p_request_id,p_request);
 IF res->>'status'='confirmado' THEN RETURN res->'resultado'; END IF;
 IF p_request->>'acao' IN('importar_autocadastro','sincronizar_autocadastro','decidir_continuidade_autocadastro')
 OR (p_request->>'acao'='converter' AND EXISTS(SELECT 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=p_user_id AND v.generation=p_generation AND v.lead_id=(p_request->>'id')::uuid LIMIT 1))
 THEN RETURN leads_bridge152.executar(p_user_id,p_generation,p_request_id,p_request); END IF;
 -- Other imported commands retain literal technical v1 receipts, but source locks precede lead locks.
 IF p_request->>'acao'<>'criar' THEN
  PERFORM 1 FROM autocadastro122.links l JOIN autocadastro122.solicitacoes s ON s.owner_id=l.owner_id AND s.link_id=l.id JOIN leads_bridge152.vinculos v ON v.owner_id=s.owner_id AND v.solicitacao_id=s.id WHERE v.owner_id=p_user_id AND v.generation=p_generation AND v.lead_id=(p_request->>'id')::uuid LIMIT 1 FOR UPDATE OF l;
  PERFORM 1 FROM autocadastro122.solicitacoes s JOIN leads_bridge152.vinculos v ON v.owner_id=s.owner_id AND v.solicitacao_id=s.id WHERE v.owner_id=p_user_id AND v.generation=p_generation AND v.lead_id=(p_request->>'id')::uuid LIMIT 1 FOR UPDATE OF s;
  PERFORM 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=p_user_id AND v.generation=p_generation AND v.lead_id=(p_request->>'id')::uuid LIMIT 1 FOR UPDATE;
 END IF;
 SELECT x.* INTO i FROM leads151.recibos x WHERE x.user_id=p_user_id AND x.request_id=p_request_id LIMIT 1;
 IF FOUND THEN RETURN leads151.recuperar(i,p_user_id,p_generation,p_request); END IF;
 a:=p_request->>'acao';lid:=(p_request->>'id')::uuid;
 IF a='criar' THEN
  IF EXISTS(SELECT 1 FROM leads151.leads WHERE id=lid LIMIT 1) THEN RAISE EXCEPTION '151 identificador indisponível' USING ERRCODE='23505'; END IF;
  d:=p_request->'dados';t:=clock_timestamp();
  INSERT INTO leads151.leads(id,user_id,generation,nome,documento,whatsapp,email,origem,origem_descricao,observacao,proxima_descricao,proxima_em,etapa,estado,entrada_etapa,created_at,updated_at,versao)
  VALUES(lid,p_user_id,p_generation,d->>'nome',nullif(leads151.digitos(d->>'documento'),''),nullif(leads151.digitos(d->>'whatsapp'),''),lower(d->>'email'),
   d->>'origem',d->>'origemDescricao',d->>'observacao',d->>'proximaDescricao',(d->>'proximaEm')::timestamptz,'novo','aberto',t,t,t,1) RETURNING * INTO r;
  descricao:='Lead criado';
 ELSE
  SELECT l.* INTO r FROM leads151.leads l WHERE l.id=lid AND l.user_id=p_user_id AND l.generation=p_generation LIMIT 1 FOR UPDATE NOWAIT;
  IF NOT FOUND THEN RAISE EXCEPTION '151 registro não encontrado' USING ERRCODE='P0002'; END IF;
  PERFORM leads151.vinculos(r);esperada:=(p_request->>'versaoEsperada')::integer;
  IF r.versao<>esperada THEN RAISE EXCEPTION '151 versão concorrente' USING ERRCODE='40001'; END IF;
  IF r.estado IN('convertido','duplicado') OR (a='reabrir' AND r.estado<>'perdido') OR (a<>'reabrir' AND r.estado<>'aberto')
  THEN RAISE EXCEPTION '151 estado final/transição recusada' USING ERRCODE='40001'; END IF;
  t:=greatest(clock_timestamp(),r.updated_at);
  CASE a
   WHEN 'editar' THEN
    d:=p_request->'dados';r.nome:=d->>'nome';r.documento:=nullif(leads151.digitos(d->>'documento'),'');
    r.whatsapp:=nullif(leads151.digitos(d->>'whatsapp'),'');r.email:=lower(d->>'email');r.origem:=d->>'origem';
    r.origem_descricao:=d->>'origemDescricao';r.observacao:=d->>'observacao';r.proxima_descricao:=d->>'proximaDescricao';r.proxima_em:=(d->>'proximaEm')::timestamptz;
    descricao:='Dados do lead atualizados';
   WHEN 'mover' THEN
    IF r.etapa=p_request->>'etapa' THEN RAISE EXCEPTION '151 lead já está na etapa' USING ERRCODE='22023'; END IF;
    r.etapa:=p_request->>'etapa';r.entrada_etapa:=t;descricao:='Etapa alterada para '||r.etapa;
   WHEN 'nota' THEN descricao:=p_request->>'texto';
   WHEN 'perder' THEN
    r.estado:='perdido';r.motivo:=p_request->>'motivo';r.justificativa:=nullif(p_request->>'justificativa','');
    descricao:='Lead perdido: '||r.motivo||CASE WHEN r.justificativa IS NULL THEN '' ELSE ' — '||r.justificativa END;
   WHEN 'reabrir' THEN
    r.estado:='aberto';r.motivo:=NULL;r.justificativa:=p_request->>'justificativa';r.etapa:=p_request->>'etapa';r.entrada_etapa:=t;
    descricao:='Lead reaberto: '||r.justificativa;
   WHEN 'duplicar' THEN
    r.estado:='duplicado';r.tipo_alvo:=p_request->>'tipoAlvo';r.alvo_id:=p_request->>'alvoId';r.justificativa:=p_request->>'justificativa';
    -- Checa alvo próprio, cadeia inteira limitada, autorreferência/ciclo antes de alterar.
    PERFORM leads151.vinculos(r);descricao:='Marcado como duplicado: '||r.justificativa;
   WHEN 'converter' THEN
    -- Mesmo documento normalizado, mesma empresa. Sem restrição CPF global.
    IF r.documento IS NOT NULL THEN
     PERFORM pg_advisory_xact_lock(hashtextextended('leads151/documento/'||p_user_id||'/'||r.documento,0));
    END IF;
    IF p_request->>'modo'='vincular' THEN
     cid:=(p_request->>'clienteId')::integer;
     PERFORM 1 FROM public.clientes c WHERE c.id=cid AND c.user_id=p_user_id LIMIT 1 FOR SHARE NOWAIT;
     IF NOT FOUND THEN RAISE EXCEPTION '151 cliente não encontrado' USING ERRCODE='P0002'; END IF;
     -- NÃO atualizar nenhum campo do cliente escolhido.
    ELSE
     IF r.documento IS NOT NULL AND EXISTS(SELECT 1 FROM public.clientes c WHERE c.user_id=p_user_id
      AND (leads151.digitos(c.cpf_cnpj)=r.documento OR leads151.digitos(c.cnpj)=r.documento) LIMIT 1)
     THEN RAISE EXCEPTION '151 documento já cadastrado; escolha cliente existente' USING ERRCODE='23505'; END IF;
     -- Campos/defaults reais schema.ts + confirmação do pai. Nenhum limite concedido.
     INSERT INTO public.clientes(user_id,nome,cpf_cnpj,whatsapp,email,observacoes)
     VALUES(p_user_id,r.nome,r.documento,r.whatsapp,r.email,r.observacao) RETURNING id INTO cid;
     IF NOT EXISTS(SELECT 1 FROM public.clientes c WHERE c.id=cid AND c.user_id=p_user_id
      AND c.nome=r.nome AND c.cpf_cnpj IS NOT DISTINCT FROM r.documento AND c.whatsapp IS NOT DISTINCT FROM r.whatsapp
      AND c.email IS NOT DISTINCT FROM r.email AND c.observacoes IS NOT DISTINCT FROM r.observacao
      AND c.limite_credito=0 AND c.limite_disponivel=0 LIMIT 1)
     THEN RAISE EXCEPTION '151 cliente/default financeiro divergente' USING ERRCODE='55000'; END IF;
    END IF;
    r.estado:='convertido';r.cliente_id:=cid;descricao:='Lead convertido por '||CASE p_request->>'modo' WHEN 'criar' THEN 'criação cadastral' ELSE 'vínculo ao cliente existente' END;
   ELSE RAISE EXCEPTION '151 ação inválida' USING ERRCODE='22023';
  END CASE;
  UPDATE leads151.leads l SET nome=r.nome,documento=r.documento,whatsapp=r.whatsapp,email=r.email,origem=r.origem,origem_descricao=r.origem_descricao,
   observacao=r.observacao,proxima_descricao=r.proxima_descricao,proxima_em=r.proxima_em,etapa=r.etapa,estado=r.estado,entrada_etapa=r.entrada_etapa,
   updated_at=t,versao=l.versao+1,cliente_id=r.cliente_id,motivo=r.motivo,justificativa=r.justificativa,tipo_alvo=r.tipo_alvo,alvo_id=r.alvo_id
  WHERE l.id=lid AND l.user_id=p_user_id AND l.generation=p_generation AND l.versao=esperada RETURNING l.* INTO r;
  IF NOT FOUND THEN RAISE EXCEPTION '151 CAS recusado' USING ERRCODE='40001'; END IF;
 END IF;
 INSERT INTO leads151.eventos(user_id,generation,lead_id,tipo,instante,versao,descricao)
 VALUES(p_user_id,p_generation,lid,a,t,r.versao,descricao) RETURNING * INTO e;
 res:=jsonb_build_object('versao','leads151_v1','ownerId',p_user_id,'generation',p_generation,'requestId',p_request_id,'request',p_request,
 'registro',leads151.registro(r),'evento',leads151.evento(e));
 INSERT INTO leads151.recibos(user_id,request_id,generation,request,lead_id,evento_id,resultado)
 VALUES(p_user_id,p_request_id,p_generation,p_request,lid,e.id,res);
 RETURN res;
END $$;

CREATE OR REPLACE FUNCTION public.rpc_leads151_consultar(p_user_id integer,p_generation bigint,p_request jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE a text;f jsonb;cur jsonb;ct timestamptz;ci uuid;lid uuid;r leads151.leads%ROWTYPE;
 i leads151.recibos%ROWTYPE;items jsonb;eventos jsonb;counts jsonb;nextc jsonb;n integer;off integer;
 env jsonb;v jsonb;k text;dia date:=(statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
 PERFORM leads151.autorizar(p_user_id,p_generation);
 PERFORM leads151.exigir(p_request IS NOT NULL AND jsonb_typeof(p_request)='object' AND octet_length(p_request::text)<=26000,'consulta inválida');
 a:=p_request->>'acao';env:=jsonb_build_object('versao','leads151_v1','ownerId',p_user_id,'generation',p_generation);
 CASE a
 WHEN 'fonte_autocadastro' THEN
  PERFORM leads151.chaves(p_request,ARRAY['acao','id','cursor']);
  RETURN leads_bridge152.fonte(p_user_id,p_generation,leads151.uuid(p_request->'id'),p_request->'cursor');
 WHEN 'resultado' THEN
  PERFORM leads151.chaves(p_request,ARRAY['acao','requestId','request']);
  ci:=leads151.uuid(p_request->'requestId');
  RETURN leads_bridge152.recuperar(p_user_id,p_generation,ci,p_request->'request');
 WHEN 'candidatos' THEN
  PERFORM leads151.chaves(p_request,ARRAY['acao','id','busca','offset']);
  lid:=leads151.uuid(p_request->'id');PERFORM leads151.texto(p_request->'busca',0,255);
  off:=leads151.inteiro(p_request->'offset',0,2147483622)::integer;
  SELECT l.* INTO r FROM leads151.leads l WHERE l.id=lid AND l.user_id=p_user_id AND l.generation=p_generation LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION '151 registro não encontrado' USING ERRCODE='P0002'; END IF;
  PERFORM leads151.vinculos(r);
  -- documento normalizado nos campos existentes; UI compara ao documento do lead.
  -- Prioriza igualdade sem inventar campo de output fora do contrato comum.
  SELECT coalesce(jsonb_agg(x.dto ORDER BY x.igual DESC,x.nome_ord,x.id) FILTER(WHERE x.n<=25),'[]'::jsonb),count(*)::integer INTO items,n FROM (
   SELECT c.id,leads151.normal(c.nome) nome_ord,
    (r.documento IS NOT NULL AND r.documento IN(leads151.digitos(c.cpf_cnpj),leads151.digitos(c.cnpj))) igual,
    jsonb_build_object('id',c.id,'nome',c.nome,
     'documento',nullif(leads151.digitos(CASE WHEN r.documento IS NOT NULL AND leads151.digitos(c.cnpj)=r.documento THEN c.cnpj ELSE coalesce(nullif(c.cpf_cnpj,''),c.cnpj) END),''),
     'telefone',coalesce(nullif(c.whatsapp,''),c.telefone),'email',c.email) dto,
    row_number() OVER(ORDER BY (r.documento IS NOT NULL AND r.documento IN(leads151.digitos(c.cpf_cnpj),leads151.digitos(c.cnpj))) DESC,leads151.normal(c.nome),c.id)-off n
   FROM public.clientes c WHERE c.user_id=p_user_id
   AND leads151.corresponde(p_request->>'busca',c.nome,c.cpf_cnpj,c.telefone,c.email,c.cnpj,c.whatsapp)
   ORDER BY (r.documento IS NOT NULL AND r.documento IN(leads151.digitos(c.cpf_cnpj),leads151.digitos(c.cnpj))) DESC,leads151.normal(c.nome),c.id
   OFFSET off LIMIT 26
  ) x LIMIT 1;
  RETURN env||jsonb_build_object('items',items,'hasMore',n>25,'offset',off);
 WHEN 'detalhe' THEN
  PERFORM leads151.chaves(p_request,ARRAY['acao','id','cursor']);lid:=leads151.uuid(p_request->'id');cur:=p_request->'cursor';
  SELECT l.* INTO r FROM leads151.leads l WHERE l.id=lid AND l.user_id=p_user_id AND l.generation=p_generation LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION '151 registro não encontrado' USING ERRCODE='P0002'; END IF;
  PERFORM leads151.vinculos(r);
  IF cur<>'null'::jsonb THEN
   PERFORM leads151.chaves(cur,ARRAY['instante','id']);ct:=leads151.instante(cur->'instante',true);ci:=leads151.uuid(cur->'id');
   IF NOT EXISTS(SELECT 1 FROM leads151.eventos e WHERE e.id=ci AND e.instante=ct AND e.user_id=p_user_id AND e.generation=p_generation AND e.lead_id=lid LIMIT 1)
   THEN RAISE EXCEPTION '151 cursor não encontrado' USING ERRCODE='P0002'; END IF;
  END IF;
  WITH page AS (
   SELECT e AS evento,e.id,e.instante,row_number() OVER(ORDER BY e.instante DESC,e.id DESC) n
   FROM leads151.eventos e WHERE e.user_id=p_user_id AND e.generation=p_generation AND e.lead_id=lid
   AND (ct IS NULL OR (e.instante,e.id)<(ct,ci)) ORDER BY e.instante DESC,e.id DESC LIMIT 26
  )
  SELECT coalesce(jsonb_agg(leads151.evento(p.evento) ORDER BY p.instante DESC,p.id DESC) FILTER(WHERE p.n<=25),'[]'::jsonb),
   CASE WHEN count(*)>25 THEN (SELECT jsonb_build_object('instante',leads151.iso(z.instante),'id',z.id) FROM page z WHERE z.n=25 LIMIT 1) ELSE NULL END
  INTO eventos,nextc FROM page p LIMIT 1;
  RETURN env||jsonb_build_object('registro',leads151.registro(r),'eventos',eventos,'nextCursor',nextc);
 WHEN 'listar' THEN
  PERFORM leads151.chaves(p_request,ARRAY['acao','estado','etapa','filtros','cursor']);
  PERFORM leads151.exigir(p_request->'estado' IN('"aberto"'::jsonb,'"encerrados"'::jsonb),'estado inválido');
  PERFORM leads151.exigir(p_request->'etapa' IN('null'::jsonb,'"novo"'::jsonb,'"em_contato"'::jsonb,'"documentacao"'::jsonb,'"em_analise"'::jsonb),'etapa inválida');
  f:=p_request->'filtros';cur:=p_request->'cursor';
  PERFORM leads151.chaves(f,ARRAY['busca','origem','inicio','fim','proxima']);PERFORM leads151.texto(f->'busca',0,255);
  PERFORM leads151.exigir(f->'origem' IN('"todas"'::jsonb,'"manual"'::jsonb,'"outra"'::jsonb,'"autocadastro"'::jsonb)
   AND f->'proxima' IN('"todas"'::jsonb,'"hoje"'::jsonb,'"vencidas"'::jsonb,'"sem_agendamento"'::jsonb),'filtro inválido');
  FOREACH k IN ARRAY ARRAY['inicio','fim'] LOOP
   v:=f->k;
   IF v<>'null'::jsonb THEN
    PERFORM leads151.texto(v,10,10);
    PERFORM leads151.exigir(v#>>'{}' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$','data civil inválida');
    PERFORM leads151.exigir((v#>>'{}')::date BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'
      AND to_char((v#>>'{}')::date,'YYYY-MM-DD')=v#>>'{}','data civil inválida');
   END IF;
  END LOOP;
  PERFORM leads151.exigir(f->>'inicio' IS NULL OR f->>'fim' IS NULL OR (f->>'inicio')::date<=(f->>'fim')::date,'período invertido');
  IF cur<>'null'::jsonb THEN
   PERFORM leads151.chaves(cur,ARRAY['instante','id']);ct:=leads151.instante(cur->'instante',true);ci:=leads151.uuid(cur->'id');
   IF NOT EXISTS(SELECT 1 FROM leads151.leads l WHERE l.id=ci AND l.user_id=p_user_id AND l.generation=p_generation
    AND CASE WHEN p_request->>'estado'='aberto' THEN l.estado='aberto' ELSE l.estado<>'aberto' END
    AND (p_request->>'etapa' IS NULL OR l.etapa=p_request->>'etapa') AND (leads151.filtro(l,f||jsonb_build_object('busca',''),dia) AND (leads151.corresponde(f->>'busca',l.nome,l.documento,l.whatsapp,l.email) OR leads_bridge152.corresponde_fonte(p_user_id,p_generation,l.id,f->>'busca')))
    AND CASE WHEN p_request->>'estado'='aberto' THEN l.entrada_etapa ELSE l.updated_at END=ct LIMIT 1)
   THEN RAISE EXCEPTION '151 cursor não encontrado' USING ERRCODE='P0002'; END IF;
  END IF;
  -- Contagem INTEGRAL do filtro comum, antes de etapa/estado/página/cursor.
  -- Agregado de cardinalidade única; nenhum prefixo substitui universo filtrado.
  SELECT jsonb_build_object('novo',count(*) FILTER(WHERE l.estado='aberto' AND l.etapa='novo'),
   'em_contato',count(*) FILTER(WHERE l.estado='aberto' AND l.etapa='em_contato'),
   'documentacao',count(*) FILTER(WHERE l.estado='aberto' AND l.etapa='documentacao'),
   'em_analise',count(*) FILTER(WHERE l.estado='aberto' AND l.etapa='em_analise'),
   'encerrados',count(*) FILTER(WHERE l.estado<>'aberto')) INTO counts
  FROM leads151.leads l WHERE l.user_id=p_user_id AND l.generation=p_generation AND (leads151.filtro(l,f||jsonb_build_object('busca',''),dia) AND (leads151.corresponde(f->>'busca',l.nome,l.documento,l.whatsapp,l.email) OR leads_bridge152.corresponde_fonte(p_user_id,p_generation,l.id,f->>'busca'))) LIMIT 1;
  WITH page AS (
   SELECT l AS registro,l.id,CASE WHEN p_request->>'estado'='aberto' THEN l.entrada_etapa ELSE l.updated_at END instante,
    row_number() OVER(ORDER BY CASE WHEN p_request->>'estado'='aberto' THEN l.entrada_etapa ELSE l.updated_at END DESC,l.id DESC) n
   FROM leads151.leads l WHERE l.user_id=p_user_id AND l.generation=p_generation AND (leads151.filtro(l,f||jsonb_build_object('busca',''),dia) AND (leads151.corresponde(f->>'busca',l.nome,l.documento,l.whatsapp,l.email) OR leads_bridge152.corresponde_fonte(p_user_id,p_generation,l.id,f->>'busca')))
   AND CASE WHEN p_request->>'estado'='aberto' THEN l.estado='aberto' ELSE l.estado<>'aberto' END
   AND (p_request->>'etapa' IS NULL OR l.etapa=p_request->>'etapa')
   AND (ct IS NULL OR (CASE WHEN p_request->>'estado'='aberto' THEN l.entrada_etapa ELSE l.updated_at END,l.id)<(ct,ci))
   ORDER BY CASE WHEN p_request->>'estado'='aberto' THEN l.entrada_etapa ELSE l.updated_at END DESC,l.id DESC LIMIT 26
  )
  SELECT coalesce(jsonb_agg(leads151.registro(p.registro) ORDER BY p.instante DESC,p.id DESC) FILTER(WHERE p.n<=25),'[]'::jsonb),
   CASE WHEN count(*)>25 THEN (SELECT jsonb_build_object('instante',leads151.iso(z.instante),'id',z.id) FROM page z WHERE z.n=25 LIMIT 1) ELSE NULL END
  INTO items,nextc FROM page p LIMIT 1;
  RETURN env||jsonb_build_object('items',items,'counts',counts,'nextCursor',nextc);
 ELSE RAISE EXCEPTION '151 ação de consulta inválida' USING ERRCODE='22023';
 END CASE;
END $$;

CREATE FUNCTION leads_bridge152.recuperar(uid integer,g bigint,k uuid,q jsonb) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE j leads_bridge152.journal%ROWTYPE;i leads151.recibos%ROWTYPE;res jsonb;env jsonb;bridge boolean;hasj boolean;hasi boolean;BEGIN
 PERFORM leads151.autorizar(uid,g);
 IF k IS NULL THEN RAISE EXCEPTION '152 request UUID obrigatório' USING ERRCODE='22023'; END IF;
 bridge:=coalesce(q->>'acao' IN('importar_autocadastro','sincronizar_autocadastro','decidir_continuidade_autocadastro','converter'),false);
 IF q->>'acao' IN('importar_autocadastro','sincronizar_autocadastro','decidir_continuidade_autocadastro') THEN PERFORM leads_bridge152.validar_comando(q); ELSE PERFORM leads151.validar_comando(q); END IF;
 SELECT * INTO j FROM leads_bridge152.journal WHERE owner_id=uid AND canal='leads152' AND chave=k LIMIT 1;hasj:=FOUND;
 SELECT * INTO i FROM leads151.recibos WHERE user_id=uid AND request_id=k LIMIT 1;hasi:=FOUND;
 IF hasj AND hasi THEN RAISE EXCEPTION '152 UUID presente em dois journals' USING ERRCODE='55000'; END IF;
 env:=jsonb_build_object('versao',CASE WHEN bridge THEN 'leads_bridge152_v1' ELSE 'leads151_v1' END,'ownerId',uid,'generation',g);
 IF hasj THEN
  IF j.classe<>'recibo' OR j.generation<>g OR j.request IS DISTINCT FROM q OR j.request_hash IS DISTINCT FROM autocadastro122.hash(q)
  OR NOT EXISTS(SELECT 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=uid AND v.generation=g AND v.solicitacao_id=j.solicitacao_id AND v.lead_id=j.lead_id LIMIT 1)
  OR j.resultado->>'ownerId' IS DISTINCT FROM uid::text OR j.resultado->>'generation' IS DISTINCT FROM g::text
  OR j.resultado->>'requestId' IS DISTINCT FROM k::text OR j.resultado->'request' IS DISTINCT FROM q
  OR j.resultado->>'leadId' IS DISTINCT FROM j.lead_id::text OR j.resultado->>'solicitacaoId' IS DISTINCT FROM j.solicitacao_id::text
  THEN RAISE EXCEPTION '152 UUID/request/geração conflitante' USING ERRCODE='23505'; END IF;
  -- Prova histórica conservada: conferir evento/hash armazenados, não ficha corrente.
  IF j.evento_lead_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM leads151.eventos e WHERE e.id=j.evento_lead_id AND e.user_id=uid AND e.generation=g AND e.lead_id=j.lead_id AND e.versao=j.versao_lead AND e.tipo=j.operacao_lead AND e.instante=j.instante LIMIT 1)
  THEN RAISE EXCEPTION '152 evento histórico inconsistente' USING ERRCODE='55000'; END IF;
  res:=j.resultado;
 ELSIF hasi THEN res:=leads151.recuperar(i,uid,g,q);
 ELSE RETURN env||jsonb_build_object('status','ausente','requestId',k,'request',q); END IF;
 RETURN env||jsonb_build_object('status','confirmado','resultado',res);
END $$;
CREATE FUNCTION leads_bridge152.corresponde_fonte(uid integer,g bigint,lid uuid,busca text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT EXISTS(SELECT 1 FROM leads_bridge152.vinculos v JOIN autocadastro122.solicitacoes s ON s.owner_id=v.owner_id AND s.id=v.solicitacao_id
 JOIN autocadastro122.links l ON l.owner_id=s.owner_id AND l.id=s.link_id
 WHERE v.owner_id=uid AND v.generation=g AND v.lead_id=lid AND s.estado='pendente' AND l.revogado_em IS NULL
 AND clock_timestamp()<v.expira_em_fonte AND s.nome IS NOT NULL
 AND leads151.corresponde(busca,s.nome,NULL,s.telefone,s.email) LIMIT 1) LIMIT 1
$$;
CREATE FUNCTION leads_bridge152.fonte(uid integer,g bigint,lid uuid,cur jsonb) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE v leads_bridge152.vinculos%ROWTYPE;s autocadastro122.solicitacoes%ROWTYPE;l autocadastro122.links%ROWTYPE;r leads151.leads%ROWTYPE;
 estado text;ref text;pendente boolean;ident jsonb;cliente jsonb;eventos jsonb;nextc jsonb;f jsonb;env jsonb;ct timestamptz;ci uuid;cid integer;BEGIN
 PERFORM leads151.autorizar(uid,g);
 SELECT * INTO r FROM leads151.leads WHERE user_id=uid AND generation=g AND id=lid LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION '151 registro não encontrado' USING ERRCODE='P0002'; END IF;
 PERFORM leads151.vinculos(r);
 IF cur IS NULL THEN RAISE EXCEPTION '152 cursor obrigatório' USING ERRCODE='22023'; END IF;
 env:=jsonb_build_object('versao','leads_bridge152_v1','ownerId',uid,'generation',g,'leadId',lid);
 SELECT * INTO v FROM leads_bridge152.vinculos WHERE owner_id=uid AND generation=g AND lead_id=lid LIMIT 1;
 IF NOT FOUND THEN
  IF r.origem='autocadastro' OR cur<>'null'::jsonb THEN RAISE EXCEPTION '152 fonte/cursor indisponível' USING ERRCODE='P0002'; END IF;
  RETURN env||jsonb_build_object('fonte',NULL,'cliente',NULL,'eventos','[]'::jsonb,'nextCursor',NULL);
 END IF;
 SELECT * INTO s FROM autocadastro122.solicitacoes WHERE owner_id=uid AND id=v.solicitacao_id LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION '152 fonte indisponível' USING ERRCODE='P0002'; END IF;
 SELECT * INTO l FROM autocadastro122.links WHERE owner_id=uid AND id=s.link_id LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION '152 fonte indisponível' USING ERRCODE='P0002'; END IF;
 estado:=CASE WHEN s.estado<>'pendente' THEN s.estado WHEN l.revogado_em IS NOT NULL THEN 'revogado' WHEN clock_timestamp()>=v.expira_em_fonte OR s.nome IS NULL THEN 'expirado' ELSE 'pendente' END;
 ref:=CASE estado WHEN 'aprovado' THEN leads151.iso(s.decidido_em) WHEN 'rejeitado' THEN leads151.iso(s.decidido_em) WHEN 'revogado' THEN leads151.iso(l.revogado_em) WHEN 'expirado' THEN leads151.iso(v.expira_em_fonte) END;
 pendente:=estado IS DISTINCT FROM v.estado_observado OR (estado<>'pendente' AND NOT EXISTS(SELECT 1 FROM leads_bridge152.journal j WHERE j.owner_id=uid AND j.generation=g AND j.solicitacao_id=v.solicitacao_id AND j.classe='ocorrencia' AND j.tipo_origem=estado AND j.referencia_fonte=ref LIMIT 1));
 IF estado='pendente' AND clock_timestamp()<v.expira_em_fonte AND s.nome IS NOT NULL THEN
  -- Validação122 sem modificar o output: o payload normalizado deve ser igual.
  ident:=jsonb_build_object('nome',s.nome,'telefone',s.telefone,'email',s.email);
  IF autocadastro122.payload(jsonb_strip_nulls(ident)) IS DISTINCT FROM ident THEN RAISE EXCEPTION '152 identificação122 inválida' USING ERRCODE='55000'; END IF;
 END IF;
 cid:=coalesce(s.cliente_id,v.cliente_continuidade_id);
 IF cid IS NOT NULL THEN
  SELECT jsonb_build_object('id',c.id,'nome',c.nome,'documento',nullif(leads151.digitos(coalesce(nullif(c.cpf_cnpj,''),c.cnpj)),''),'telefone',coalesce(nullif(c.whatsapp,''),c.telefone),'email',c.email)
  INTO cliente FROM public.clientes c WHERE c.user_id=uid AND c.id=cid LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION '152 cliente não encontrado' USING ERRCODE='P0002'; END IF;
 END IF;
 IF cur<>'null'::jsonb THEN
  PERFORM leads151.chaves(cur,ARRAY['instante','id']);ct:=leads151.instante(cur->'instante',true);ci:=leads151.uuid(cur->'id');
  IF NOT EXISTS(SELECT 1 FROM leads_bridge152.journal j WHERE j.owner_id=uid AND j.generation=g AND j.lead_id=lid AND j.classe='ocorrencia' AND j.id=ci AND j.instante=ct LIMIT 1) THEN RAISE EXCEPTION '152 cursor não encontrado' USING ERRCODE='P0002'; END IF;
 END IF;
 WITH page AS (
  SELECT j.*,row_number() OVER(ORDER BY j.instante DESC,j.id DESC) n FROM leads_bridge152.journal j WHERE j.owner_id=uid AND j.generation=g AND j.lead_id=lid AND j.classe='ocorrencia'
  AND (ct IS NULL OR (j.instante,j.id)<(ct,ci)) ORDER BY j.instante DESC,j.id DESC LIMIT 26)
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',p.id,'solicitacaoId',p.solicitacao_id,'leadId',p.lead_id,'tipo',p.tipo_origem,
 'instante',leads151.iso(p.instante),'efetivoEm',leads151.iso(p.efetivo_em),'versaoFonte',p.versao_fonte,'decisaoNecessaria',p.decisao_necessaria,
 'decisaoContinuidade',p.decisao_continuidade,'clienteCanonico122Id',p.cliente_canonico122_id,'clienteContinuidadeId',p.cliente_continuidade_id) ORDER BY p.instante DESC,p.id DESC) FILTER(WHERE p.n<=25),'[]'::jsonb),
 CASE WHEN count(*)>25 THEN (SELECT jsonb_build_object('instante',leads151.iso(z.instante),'id',z.id) FROM page z WHERE z.n=25 LIMIT 1) ELSE NULL END INTO eventos,nextc FROM page p LIMIT 1;
 f:=jsonb_build_object('ownerId',uid,'generation',g,'solicitacaoId',v.solicitacao_id,'leadId',lid,'versaoFonte',v.versao_fonte,
 'criadoEmFonte',leads151.iso(v.criado_em_fonte),'expiraEmFonte',leads151.iso(v.expira_em_fonte),'estadoOrigem',estado,
 'decisaoNecessaria',v.decisao_necessaria OR (pendente AND estado IN('rejeitado','expirado','revogado')),
 'decisaoContinuidade',v.decisao_continuidade,'clienteCanonico122Id',s.cliente_id,'clienteContinuidadeId',v.cliente_continuidade_id,
 'identificacao',ident,'sincronizacaoPendente',pendente);
 -- Checagem final de relógio elimina exposição se a janela cruzou durante a consulta.
 IF clock_timestamp()>=v.expira_em_fonte THEN
  f:=jsonb_set(f,'{identificacao}','null'::jsonb);
  IF estado='pendente' THEN
   f:=f||jsonb_build_object('estadoOrigem','expirado','sincronizacaoPendente',true,'decisaoNecessaria',true);
  END IF;
 END IF;
 RETURN env||jsonb_build_object('fonte',f,'cliente',cliente,'eventos',eventos,'nextCursor',nextc);
END $$;
CREATE OR REPLACE FUNCTION public.rpc_privado_autocadastro122(p_user_id integer,p_pedido jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
BEGIN RETURN leads_bridge152.executar122(p_user_id,NULL,p_pedido,false); END $$;
CREATE FUNCTION public.rpc_privado_autocadastro152(p_user_id integer,p_generation bigint,p_pedido jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
BEGIN RETURN leads_bridge152.executar122(p_user_id,p_generation,p_pedido,true); END $$;
-- Backfill one-shot limitado: não importar, recalcular prazos, copiar PII ou reescrever122.
DO $backfill152$
DECLARE g bigint;s autocadastro122.solicitacoes%ROWTYPE;d autocadastro122.decisoes%ROWTYPE;sid uuid;v leads_bridge152.vinculos%ROWTYPE;n integer;BEGIN
 PERFORM 1 FROM public.configuracoes WHERE chave='__cobrapro_data_generation131' AND user_id IS NULL LIMIT 2 FOR SHARE NOWAIT;
 g:=leads_bridge152.geracao_atual();
 SELECT count(*) INTO n FROM (SELECT id FROM autocadastro122.solicitacoes LIMIT 10001) x LIMIT 1;
 IF n>10000 THEN RAISE EXCEPTION '152 backfill fontes excede limite nominal10000' USING ERRCODE='55000'; END IF;
 SELECT count(*) INTO n FROM (SELECT chave FROM autocadastro122.decisoes LIMIT 50001) x LIMIT 1;
 IF n>50000 THEN RAISE EXCEPTION '152 backfill recibos excede limite nominal50000' USING ERRCODE='55000'; END IF;
 FOR s IN SELECT * FROM autocadastro122.solicitacoes ORDER BY owner_id,id LIMIT 10000 LOOP
  IF NOT EXISTS(SELECT 1 FROM public.users WHERE id=s.owner_id LIMIT 1) OR NOT EXISTS(SELECT 1 FROM autocadastro122.links WHERE owner_id=s.owner_id AND id=s.link_id LIMIT 1)
  THEN RAISE EXCEPTION '152 backfill fonte/owner inválido' USING ERRCODE='23514'; END IF;
  INSERT INTO leads_bridge152.vinculos(owner_id,solicitacao_id,generation,criado_em_fonte,expira_em_fonte,versao_fonte,decisao_necessaria,
   estado_observado,cliente_canonico122_id,decidido_em_observado,revogado_em_observado,expiracao_observada)
  SELECT s.owner_id,s.id,g,s.criado_em,s.expira_em,1,s.estado<>'aprovado' AND (s.estado='rejeitado' OR l.revogado_em IS NOT NULL OR clock_timestamp()>=s.expira_em),
   CASE WHEN s.estado<>'pendente' THEN s.estado WHEN l.revogado_em IS NOT NULL THEN 'revogado' WHEN clock_timestamp()>=s.expira_em THEN 'expirado' ELSE 'pendente' END,
   s.cliente_id,s.decidido_em,l.revogado_em,clock_timestamp()>=s.expira_em
  FROM autocadastro122.links l WHERE l.id=s.link_id AND l.owner_id=s.owner_id LIMIT 1;
 END LOOP;
 FOR d IN SELECT * FROM autocadastro122.decisoes ORDER BY owner_id,chave LIMIT 50000 LOOP
  IF NOT autocadastro122.forma(d.request,ARRAY['chave','solicitacaoId','acao']) OR NOT autocadastro122.forma(d.resultado,ARRAY['solicitacaoId','estado','clienteId'])
  THEN RAISE EXCEPTION '152 backfill intenção122 inválida' USING ERRCODE='23514'; END IF;
  sid:=(d.request->>'solicitacaoId')::uuid;
  SELECT * INTO v FROM leads_bridge152.vinculos WHERE owner_id=d.owner_id AND solicitacao_id=sid AND generation=g LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION '152 backfill proveniência122 inválida' USING ERRCODE='23514'; END IF;
  INSERT INTO leads_bridge152.journal(owner_id,canal,chave,generation,classe,solicitacao_id,request,request_hash,resultado,instante,versao_fonte,
   decisao_necessaria,decisao_continuidade,cliente_canonico122_id)
  VALUES(d.owner_id,'autocadastro122',d.chave,g,'recibo',sid,d.request,autocadastro122.hash(d.request),d.resultado,d.registrado_em,1,
   v.decisao_necessaria,NULL,(d.resultado->>'clienteId')::integer);
 END LOOP;
END $backfill152$;


REVOKE ALL ON ALL FUNCTIONS IN SCHEMA leads_bridge152 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_privado_autocadastro122(integer,jsonb),public.rpc_leads151_comando(integer,bigint,uuid,jsonb),public.rpc_leads151_consultar(integer,bigint,jsonb),public.rpc_privado_autocadastro152(integer,bigint,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_privado_autocadastro122(integer,jsonb),public.rpc_leads151_comando(integer,bigint,uuid,jsonb),public.rpc_leads151_consultar(integer,bigint,jsonb),public.rpc_privado_autocadastro152(integer,bigint,jsonb) TO service_role;


DO $acl152$
DECLARE ids oid[]:=ARRAY['public.rpc_privado_autocadastro122(integer,jsonb)'::regprocedure::oid,'public.rpc_privado_autocadastro152(integer,bigint,jsonb)'::regprocedure::oid,
 'public.rpc_leads151_comando(integer,bigint,uuid,jsonb)'::regprocedure::oid,'public.rpc_leads151_consultar(integer,bigint,jsonb)'::regprocedure::oid];BEGIN
 IF (SELECT count(*) FROM pg_class WHERE relnamespace='leads_bridge152'::regnamespace AND relkind IN('r','p') LIMIT 1)<>2
 OR EXISTS(SELECT 1 FROM pg_class c WHERE c.relnamespace='leads_bridge152'::regnamespace AND c.relkind IN('r','p') AND (NOT c.relrowsecurity OR c.relowner<>'postgres'::regrole) LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_namespace WHERE oid='leads_bridge152'::regnamespace AND nspowner<>'postgres'::regrole LIMIT 1)
 OR has_schema_privilege('anon','leads_bridge152','USAGE') OR has_schema_privilege('authenticated','leads_bridge152','USAGE') OR has_schema_privilege('service_role','leads_bridge152','USAGE')
 OR EXISTS(SELECT 1 FROM pg_class c,LATERAL aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a WHERE c.relnamespace='leads_bridge152'::regnamespace AND c.relkind IN('r','p') AND a.grantee<>c.relowner LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_proc p WHERE (p.pronamespace='leads_bridge152'::regnamespace OR p.oid=ANY(ids))
 AND (p.proowner<>'postgres'::regrole OR NOT p.prosecdef OR NOT coalesce(p.proconfig,'{}'::text[]) @> ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC']) LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.pronamespace='leads_bridge152'::regnamespace AND a.grantee<>p.proowner LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=ANY(ids) AND a.grantee<>p.proowner AND NOT(a.grantee='service_role'::regrole AND a.grantor=p.proowner AND a.privilege_type='EXECUTE' AND NOT a.is_grantable) LIMIT 1)
 OR EXISTS(SELECT 1 FROM unnest(ids) oid WHERE has_function_privilege('anon',oid,'EXECUTE') OR has_function_privilege('authenticated',oid,'EXECUTE') OR NOT has_function_privilege('service_role',oid,'EXECUTE') LIMIT 1)
 OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=ids[1] AND proargnames=ARRAY['p_user_id','p_pedido'] AND pronargdefaults=0 AND prorettype='jsonb'::regtype LIMIT 1)
 OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=ids[2] AND proargnames=ARRAY['p_user_id','p_generation','p_pedido'] AND pronargdefaults=0 AND prorettype='jsonb'::regtype LIMIT 1)
 OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=ids[3] AND proargnames=ARRAY['p_user_id','p_generation','p_request_id','p_request'] AND provolatile='v' AND pronargdefaults=0 AND prorettype='jsonb'::regtype LIMIT 1)
 OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=ids[4] AND proargnames=ARRAY['p_user_id','p_generation','p_request'] AND provolatile='s' AND pronargdefaults=0 AND prorettype='jsonb'::regtype LIMIT 1)
 THEN RAISE EXCEPTION '152 owner/RLS/ACL/assinatura divergente' USING ERRCODE='55000'; END IF;
 IF (SELECT count(*) FROM pg_constraint WHERE connamespace='leads_bridge152'::regnamespace AND contype='f' AND confrelid IN('public.users'::regclass,'public.clientes'::regclass) LIMIT 1)<>0
 OR NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='vinculos_fonte152' AND conrelid='leads_bridge152.vinculos'::regclass AND confrelid='autocadastro122.solicitacoes'::regclass AND convalidated AND NOT condeferrable AND confdeltype='a' AND confupdtype='a' LIMIT 1)
 OR NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='vinculos_lead152' AND conrelid='leads_bridge152.vinculos'::regclass AND confrelid='leads151.leads'::regclass AND convalidated AND condeferrable AND condeferred AND confdeltype='a' AND confupdtype='a' LIMIT 1)
 OR (SELECT count(*) FROM pg_trigger WHERE tgrelid IN('leads_bridge152.vinculos'::regclass,'leads_bridge152.journal'::regclass,'autocadastro122.solicitacoes'::regclass) AND NOT tgisinternal AND tgname IN('vinculos_guard152','vinculos_delete152','vinculos_truncate152','journal_imutavel152','journal_sem_truncate152','journal_complete152','metadata_solicitacao152') AND tgenabled='O' LIMIT 1)<>7
 THEN RAISE EXCEPTION '152 RI/triggers privados fora do plano' USING ERRCODE='55000'; END IF;
END $acl152$;
-- Completar validações diferidas antes de selar metadata. Nenhum trigger é desativado.
SET CONSTRAINTS ALL IMMEDIATE;
DO $cas152$
DECLARE w record;post37 jsonb;post60 jsonb;reduced jsonb;funcs jsonb;oldids oid[];newid oid;n integer;plan text;BEGIN
 SELECT * INTO STRICT w FROM pg_temp.witness152 LIMIT 1;
 oldids:=ARRAY['public.rpc_privado_autocadastro122(integer,jsonb)'::regprocedure::oid,'public.rpc_leads151_comando(integer,bigint,uuid,jsonb)'::regprocedure::oid,'public.rpc_leads151_consultar(integer,bigint,jsonb)'::regprocedure::oid];
 newid:='public.rpc_privado_autocadastro152(integer,bigint,jsonb)'::regprocedure::oid;
 post37:=pg_temp.w152_37();post60:=pg_temp.w152_60();
 IF (SELECT count(*) FROM jsonb_array_elements(w.raw37->'funcoes') x WHERE (x->>0)::oid=ANY(oldids) LIMIT 1)<>3
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(w.raw37->'funcoes') x WHERE (x->>0)::oid=newid LIMIT 1)
 OR (SELECT count(*) FROM jsonb_array_elements(post37->'funcoes') x WHERE (x->>0)::oid=ANY(oldids||newid) LIMIT 1)<>4
 OR jsonb_array_length(post37->'funcoes')<>jsonb_array_length(w.raw37->'funcoes')+1
 THEN RAISE EXCEPTION '152 delta37 nominal três substituídas/uma nova inválido' USING ERRCODE='55000'; END IF;
 -- Reconstruir pré-imagem pelo OID: nova removida, três substituídas restauradas
 -- integralmente ao catálogo/DDL anterior; todas as outras entradas ficam intactas.
 SELECT jsonb_agg(CASE WHEN (x->>0)::oid=ANY(oldids) THEN (SELECT y FROM jsonb_array_elements(w.raw37->'funcoes') y WHERE y->0=x->0 LIMIT 1) ELSE x END ORDER BY ord)
 INTO funcs FROM jsonb_array_elements(post37->'funcoes') WITH ORDINALITY z(x,ord) WHERE (x->>0)::oid<>newid LIMIT 1;
 reduced:=jsonb_set(post37,'{funcoes}',funcs);
 IF reduced IS DISTINCT FROM w.raw37 OR post60 IS DISTINCT FROM w.raw60
 OR pg_temp.w152_old() IS DISTINCT FROM w.oldbodyacl
 OR public.caixa37_hash(post37) IS DISTINCT FROM public.caixa37_metadata()
 OR public.caixa37_hash(post60) IS DISTINCT FROM emprestimos_lista60.metadata()
 OR (SELECT to_jsonb(m) FROM emprestimos_lista60.manifesto m WHERE id=1 LIMIT 1) IS DISTINCT FROM w.seal60
 THEN RAISE EXCEPTION '152 deriva fora do plano/delta60 não zero' USING ERRCODE='55000'; END IF;
 plan:=public.caixa37_hash(post37);
 UPDATE public.caixa37_manifesto SET assinatura=plan WHERE id=1 AND to_jsonb(caixa37_manifesto)=w.seal37;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION '152 CAS37 full old row falhou' USING ERRCODE='55000'; END IF;
 IF (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) IS DISTINCT FROM w.seal37||jsonb_build_object('assinatura',plan)
 OR (SELECT to_jsonb(m) FROM emprestimos_lista60.manifesto m WHERE id=1 LIMIT 1) IS DISTINCT FROM w.seal60
 OR pg_temp.w152_37() IS DISTINCT FROM post37 OR pg_temp.w152_60() IS DISTINCT FROM post60 OR pg_temp.w152_old() IS DISTINCT FROM w.oldbodyacl
 THEN RAISE EXCEPTION '152 pós-CAS nominal divergente' USING ERRCODE='55000'; END IF;
 PERFORM public.caixa37_verificar();PERFORM emprestimos_lista60.verificar();
END $cas152$;
COMMIT;

