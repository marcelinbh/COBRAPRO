-- SQL151 / BASE149 94090440d5e7cd437dd1ba45476645975a161073.
-- CANDIDATO: não executado. One-shot PG17; SQL84/etapa150 não são dependências.
-- Comercial somente. Única escrita pública runtime: INSERT cadastral de cliente.
-- Instalação: CAS37 das duas RPCs + RI owners; CAS60 somente RI owners (revisão obrigatória).
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL TimeZone='UTC';
SET LOCAL lock_timeout='1500ms';
DO $pre151$ BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')::integer/10000<>17
 OR current_setting('server_encoding')<>'UTF8'
 OR current_setting('transaction_isolation')<>'read committed'
 OR to_regnamespace('leads151') IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_proc WHERE proname IN('rpc_leads151_consultar','rpc_leads151_comando') LIMIT 1)
 OR to_regprocedure('public.rpc_relatorios_receipts149(integer,bigint,integer[])') IS NULL
 THEN RAISE EXCEPTION '151 instalação/contexto/base incompatível' USING ERRCODE='55000'; END IF;
 IF (SELECT count(*) FROM pg_roles WHERE rolname IN('postgres','service_role','anon','authenticated') LIMIT 1)<>4
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('service_role','anon','authenticated') AND (rolsuper OR rolcreaterole OR rolcanlogin) LIMIT 1)
 OR pg_has_role('anon','service_role','USAGE') OR pg_has_role('authenticated','service_role','USAGE')
 OR pg_has_role('service_role','postgres','USAGE')
 THEN RAISE EXCEPTION '151 roles incompatíveis' USING ERRCODE='55000'; END IF;
 -- Somente instalação; nenhum writer/verificador financeiro é chamado pelas RPCs151.
 PERFORM public.caixa37_verificar(); PERFORM emprestimos_lista60.verificar();
END $pre151$;
-- WITNESSES151: projeções dos padrões83/79; LIMIT1 externo nos agregados.
CREATE FUNCTION pg_temp.w151_37() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w151$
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
CREATE FUNCTION pg_temp.w151_oldbodyacl() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $old151$
 SELECT coalesce(jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid),'[]'::jsonb)
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname NOT LIKE 'pg\_%' ESCAPE '\' AND n.nspname NOT IN('information_schema','leads151')
 AND p.prokind IN('f','p','w') AND NOT (p.pronamespace='public'::regnamespace AND p.proname IN('rpc_leads151_consultar','rpc_leads151_comando')) LIMIT 1
$old151$;
CREATE FUNCTION pg_temp.w151_60() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w151$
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
REVOKE ALL ON FUNCTION pg_temp.w151_37(),pg_temp.w151_60(),pg_temp.w151_oldbodyacl() FROM PUBLIC,anon,authenticated,service_role;
LOCK TABLE public.users IN SHARE ROW EXCLUSIVE MODE NOWAIT;
LOCK TABLE public.caixa37_manifesto,emprestimos_lista60.manifesto IN ACCESS EXCLUSIVE MODE NOWAIT;
CREATE TEMP TABLE witness151 ON COMMIT DROP AS SELECT
 pg_temp.w151_37() raw37,pg_temp.w151_60() raw60,pg_temp.w151_oldbodyacl() oldbodyacl,
 (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) seal37,
 (SELECT to_jsonb(m) FROM emprestimos_lista60.manifesto m WHERE id=1 LIMIT 1) seal60 LIMIT 1;
REVOKE ALL ON TABLE pg_temp.witness151 FROM PUBLIC,anon,authenticated,service_role;
DO $preimage151$ BEGIN
 IF (SELECT seal37 IS NULL OR seal60 IS NULL OR public.caixa37_hash(raw37) IS DISTINCT FROM seal37->>'assinatura'
 OR public.caixa37_hash(raw37) IS DISTINCT FROM public.caixa37_metadata()
 OR public.caixa37_hash(raw60) IS DISTINCT FROM seal60->>'assinatura'
 OR public.caixa37_hash(raw60) IS DISTINCT FROM emprestimos_lista60.metadata() FROM pg_temp.witness151 LIMIT 1)
 THEN RAISE EXCEPTION '151 pré-imagem37/60 desconhecida; nenhuma adoção' USING ERRCODE='55000'; END IF;
END $preimage151$;
CREATE SCHEMA leads151 AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA leads151 FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA leads151 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE FUNCTION leads151.exigir(ok boolean,msg text) RETURNS void LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION '151 %',msg USING ERRCODE='22023'; END IF; END $$;
CREATE FUNCTION leads151.chaves(q jsonb,ks text[]) RETURNS void LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 PERFORM leads151.exigir(q IS NOT NULL AND jsonb_typeof(q)='object' AND octet_length(q::text)<=24000,'objeto inválido');
 PERFORM leads151.exigir(q ?& ks AND (SELECT count(*) FROM jsonb_object_keys(q) LIMIT 1)=cardinality(ks),'propriedades inválidas');
END $$;
CREATE FUNCTION leads151.texto(j jsonb,mn integer,mx integer,nulo boolean DEFAULT false) RETURNS void LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 IF nulo AND j='null'::jsonb THEN RETURN; END IF;
 PERFORM leads151.exigir(jsonb_typeof(j)='string' AND char_length(j#>>'{}') BETWEEN mn AND mx
 AND j#>>'{}'=btrim(j#>>'{}') AND j#>>'{}' !~ '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]','texto inválido');
END $$;
CREATE FUNCTION leads151.uuid(j jsonb) RETURNS uuid LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 PERFORM leads151.exigir(jsonb_typeof(j)='string' AND j#>>'{}' ~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$','UUID inválido');
 RETURN (j#>>'{}')::uuid;
END $$;
CREATE FUNCTION leads151.inteiro(j jsonb,mn bigint,mx bigint) RETURNS bigint LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 PERFORM leads151.exigir(jsonb_typeof(j)='number' AND j#>>'{}' ~ '^(0|[1-9][0-9]*)$','inteiro inválido');
 PERFORM leads151.exigir((j#>>'{}')::numeric BETWEEN mn AND mx,'inteiro fora do limite');
 RETURN (j#>>'{}')::bigint;
END $$;
CREATE FUNCTION leads151.instante(j jsonb,utc boolean DEFAULT false) RETURNS timestamptz LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE t timestamptz;
BEGIN
 PERFORM leads151.texto(j,20,40);
 PERFORM leads151.exigir(j#>>'{}' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](\.[0-9]{1,6})?(Z|[+-]([01][0-9]|2[0-3]):[0-5][0-9])$'
 AND (NOT utc OR j#>>'{}' ~ '(Z|\+00:00)$'),'instante ISO inválido');
 t:=(j#>>'{}')::timestamptz;
 PERFORM leads151.exigir(isfinite(t) AND t>=TIMESTAMPTZ '0001-01-01 00:00:00+00' AND t<TIMESTAMPTZ '10000-01-01 00:00:00+00','instante fora do limite');
 RETURN t;
END $$;
CREATE FUNCTION leads151.iso(t timestamptz) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT to_char(t AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') LIMIT 1
$$;
CREATE FUNCTION leads151.digitos(t text) RETURNS text LANGUAGE sql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT regexp_replace(coalesce(t,''),'[^0-9]','','g') LIMIT 1
$$;
CREATE FUNCTION leads151.documento(t text) RETURNS boolean LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE d text:=leads151.digitos(t);w integer[];s integer;i integer;k integer;v integer;
BEGIN
 IF t IS NULL OR t='' THEN RETURN true; END IF;
 IF char_length(t)>64 OR t !~ '^[0-9[:space:]()./-]+$' OR length(d) NOT IN(11,14) OR d ~ '^([0-9])\1+$' THEN RETURN false; END IF;
 FOR k IN 1..2 LOOP
  IF length(d)=11 THEN
   w:=CASE k WHEN 1 THEN ARRAY[10,9,8,7,6,5,4,3,2] ELSE ARRAY[11,10,9,8,7,6,5,4,3,2] END;
  ELSE w:=CASE k WHEN 1 THEN ARRAY[5,4,3,2,9,8,7,6,5,4,3,2] ELSE ARRAY[6,5,4,3,2,9,8,7,6,5,4,3,2] END; END IF;
  s:=0;
  FOR i IN 1..cardinality(w) LOOP s:=s+substring(d,i,1)::integer*w[i]; END LOOP;
  v:=CASE WHEN s%11<2 THEN 0 ELSE 11-s%11 END;
  IF substring(d,cardinality(w)+1,1)::integer<>v THEN RETURN false; END IF;
 END LOOP;
 RETURN true;
END $$;
CREATE FUNCTION leads151.validar_dados(d jsonb) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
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
 PERFORM leads151.exigir(d->'origem' IN('"manual"'::jsonb,'"outra"'::jsonb),'origem inválida');
 PERFORM leads151.texto(d->'origemDescricao',1,120,true);
 PERFORM leads151.texto(d->'observacao',1,4000,true);
 PERFORM leads151.texto(d->'proximaDescricao',1,500,true);
 PERFORM leads151.exigir((d->'proximaDescricao'='null'::jsonb)=(d->'proximaEm'='null'::jsonb),'próxima ação incompleta');
 IF d->'proximaEm'<>'null'::jsonb THEN PERFORM leads151.instante(d->'proximaEm'); END IF;
END $$;
CREATE FUNCTION leads151.validar_comando(q jsonb) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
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
CREATE TABLE leads151.leads(
 id uuid PRIMARY KEY,user_id integer NOT NULL CONSTRAINT leads151_leads_owner_fk REFERENCES public.users(id),
 generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),
 nome text NOT NULL CHECK(char_length(nome) BETWEEN 2 AND 255),documento text,whatsapp text,email text,
 origem text NOT NULL CHECK(origem IN('manual','outra')),origem_descricao text,observacao text,proxima_descricao text,proxima_em timestamptz,
 etapa text NOT NULL CHECK(etapa IN('novo','em_contato','documentacao','em_analise')),
 estado text NOT NULL CHECK(estado IN('aberto','convertido','perdido','duplicado')),
 entrada_etapa timestamptz NOT NULL,created_at timestamptz NOT NULL,updated_at timestamptz NOT NULL,
 versao integer NOT NULL CHECK(versao>0),cliente_id integer,motivo text,justificativa text,tipo_alvo text,alvo_id text,
 UNIQUE(user_id,generation,id),CHECK((proxima_descricao IS NULL)=(proxima_em IS NULL)),
 CHECK((estado='convertido')=(cliente_id IS NOT NULL)),CHECK((estado='perdido')=(motivo IS NOT NULL)),
 CHECK(motivo IS NULL OR motivo IN('desistencia','sem_retorno','sem_interesse','nao_elegivel','outro')),
 CHECK((estado='duplicado')=(tipo_alvo IS NOT NULL AND alvo_id IS NOT NULL)),
 CHECK(tipo_alvo IS NULL OR tipo_alvo IN('lead','cliente')),
 CHECK(estado<>'duplicado' OR char_length(justificativa)>=3),
 CHECK(motivo IS DISTINCT FROM 'outro' OR char_length(justificativa)>=3),
 CHECK(created_at<=entrada_etapa AND entrada_etapa<=updated_at),
 CHECK(documento IS NULL OR (documento ~ '^([0-9]{11}|[0-9]{14})$' AND leads151.documento(documento)))
);
CREATE INDEX leads151_abertos ON leads151.leads(user_id,generation,etapa,entrada_etapa DESC,id DESC) WHERE estado='aberto';
CREATE INDEX leads151_encerrados ON leads151.leads(user_id,generation,updated_at DESC,id DESC) WHERE estado<>'aberto';
CREATE TABLE leads151.eventos(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id integer NOT NULL CONSTRAINT leads151_eventos_owner_fk REFERENCES public.users(id),
 generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),lead_id uuid NOT NULL,tipo text NOT NULL CHECK(tipo IN('criar','editar','mover','nota','perder','reabrir','duplicar','converter')),
 instante timestamptz NOT NULL,versao integer NOT NULL CHECK(versao>0),descricao text NOT NULL CHECK(char_length(descricao) BETWEEN 1 AND 4000),
 UNIQUE(user_id,generation,lead_id,versao),FOREIGN KEY(user_id,generation,lead_id) REFERENCES leads151.leads(user_id,generation,id)
);
CREATE INDEX leads151_historico ON leads151.eventos(user_id,generation,lead_id,instante DESC,id DESC);
CREATE TABLE leads151.recibos(
 user_id integer NOT NULL CONSTRAINT leads151_recibos_owner_fk REFERENCES public.users(id),request_id uuid NOT NULL,
 generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),request jsonb NOT NULL CHECK(jsonb_typeof(request)='object' AND octet_length(request::text)<=24000),
 lead_id uuid NOT NULL,evento_id uuid NOT NULL,resultado jsonb NOT NULL CHECK(jsonb_typeof(resultado)='object' AND octet_length(resultado::text)<=50000),PRIMARY KEY(user_id,request_id),
 FOREIGN KEY(user_id,generation,lead_id) REFERENCES leads151.leads(user_id,generation,id),
 FOREIGN KEY(evento_id) REFERENCES leads151.eventos(id)
);
CREATE FUNCTION leads151.imutavel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN RAISE EXCEPTION '151 histórico/recibo imutável, sem exclusão' USING ERRCODE='42501'; END $$;
CREATE TRIGGER leads151_eventos_immutable BEFORE UPDATE OR DELETE ON leads151.eventos FOR EACH ROW EXECUTE FUNCTION leads151.imutavel();
CREATE TRIGGER leads151_eventos_truncate BEFORE TRUNCATE ON leads151.eventos FOR EACH STATEMENT EXECUTE FUNCTION leads151.imutavel();
CREATE TRIGGER leads151_recibos_immutable BEFORE UPDATE OR DELETE ON leads151.recibos FOR EACH ROW EXECUTE FUNCTION leads151.imutavel();
CREATE TRIGGER leads151_recibos_truncate BEFORE TRUNCATE ON leads151.recibos FOR EACH STATEMENT EXECUTE FUNCTION leads151.imutavel();
CREATE TRIGGER leads151_leads_delete BEFORE DELETE ON leads151.leads FOR EACH ROW EXECUTE FUNCTION leads151.imutavel();
CREATE TRIGGER leads151_leads_truncate BEFORE TRUNCATE ON leads151.leads FOR EACH STATEMENT EXECUTE FUNCTION leads151.imutavel();
ALTER TABLE leads151.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads151.eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads151.recibos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA leads151 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA leads151 FROM PUBLIC,anon,authenticated,service_role;
-- Leitura real do protocolo143/145: chave131, objeto exato e ausência de maintenance.
-- Não chamar promessas143.autorizar: ela exige contrato e lê obrigações financeiras.
CREATE FUNCTION leads151.autorizar(uid integer,g bigint) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE estados jsonb;v jsonb;ks jsonb;papel text;
BEGIN
 IF uid IS NULL OR uid<=0 OR g IS NULL OR g NOT BETWEEN 0 AND 9007199254740991
 OR current_setting('server_version_num')::integer/10000<>17 OR current_setting('transaction_isolation')<>'read committed'
 THEN RAISE EXCEPTION '151 escopo inválido' USING ERRCODE='42501'; END IF;
 SELECT coalesce(jsonb_agg(x.valor),'[]'::jsonb) INTO estados FROM
 (SELECT valor FROM public.configuracoes WHERE chave='__cobrapro_data_generation131' AND user_id IS NULL LIMIT 2) x LIMIT 1;
 IF jsonb_array_length(estados)<>1 THEN RAISE EXCEPTION '151 geração indisponível' USING ERRCODE='55000'; END IF;
 BEGIN v:=CASE WHEN jsonb_typeof(estados->0)='string' THEN (estados->>0)::jsonb ELSE estados->0 END;
 EXCEPTION WHEN invalid_text_representation THEN RAISE EXCEPTION '151 geração inválida' USING ERRCODE='55000'; END;
 IF jsonb_typeof(v) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION '151 geração inválida' USING ERRCODE='55000'; END IF;
 IF NOT v ?& ARRAY['generation','maintenance'] OR (SELECT count(*) FROM jsonb_object_keys(v) LIMIT 1)<>2
 OR jsonb_typeof(v->'generation') IS DISTINCT FROM 'number' OR coalesce(v->>'generation','') !~ '^(0|[1-9][0-9]*)$'
 OR (v->>'generation')::numeric IS DISTINCT FROM g::numeric OR v->'maintenance' IS DISTINCT FROM 'false'::jsonb
 THEN RAISE EXCEPTION '151 geração/maintenance incompatível' USING ERRCODE='55000'; END IF;
 SELECT role::text INTO papel FROM public.users WHERE id=uid LIMIT 1;
 IF papel IS NULL OR papel NOT IN('user','admin') THEN RAISE EXCEPTION '151 sessão inválida' USING ERRCODE='42501'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.id),'[]'::jsonb) INTO ks FROM
 (SELECT id,perfil,ativo FROM public.koletores WHERE user_id=uid ORDER BY id LIMIT 2) x LIMIT 1;
 -- Mesmo protocolo143: sem vínculo koletor é o titular gestor; não muda role nem concede ADM.
 IF jsonb_array_length(ks)>1
 OR (jsonb_array_length(ks)=1 AND (coalesce(ks->0->>'perfil','') NOT IN('admin','gerente') OR ks->0->'ativo' IS DISTINCT FROM 'true'::jsonb))
 THEN RAISE EXCEPTION '151 exige gestor/ADM comprovado' USING ERRCODE='42501'; END IF;
END $$;
CREATE FUNCTION leads151.normal(t text) RETURNS text LANGUAGE sql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT translate(lower(coalesce(t,'')),'áàâãäéèêëíìîïóòôõöúùûüç','aaaaaeeeeiiiiooooouuuuc') LIMIT 1
$$;
CREATE FUNCTION leads151.corresponde(busca text,nome text,doc text,tel text,email text,doc2 text DEFAULT NULL,tel2 text DEFAULT NULL) RETURNS boolean LANGUAGE sql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT busca='' OR strpos(leads151.normal(nome),leads151.normal(busca))>0 OR strpos(leads151.normal(email),leads151.normal(busca))>0
 OR (busca ~ '^[+0-9[:space:]()./-]+$' AND leads151.digitos(busca)<>'' AND
 (strpos(leads151.digitos(doc),leads151.digitos(busca))>0 OR strpos(leads151.digitos(doc2),leads151.digitos(busca))>0
 OR strpos(leads151.digitos(tel),leads151.digitos(busca))>0 OR strpos(leads151.digitos(tel2),leads151.digitos(busca))>0)) LIMIT 1
$$;
CREATE FUNCTION leads151.vinculos(r leads151.leads) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE alvo leads151.leads%ROWTYPE;prox uuid;vistos uuid[]:=ARRAY[r.id];i integer;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.users WHERE id=r.user_id LIMIT 1) THEN RAISE EXCEPTION '151 registro não encontrado' USING ERRCODE='P0002'; END IF;
 IF r.cliente_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.clientes WHERE id=r.cliente_id AND user_id=r.user_id LIMIT 1)
 THEN RAISE EXCEPTION '151 cliente não encontrado' USING ERRCODE='P0002'; END IF;
 IF r.tipo_alvo='cliente' AND NOT EXISTS(SELECT 1 FROM public.clientes WHERE id=r.alvo_id::integer AND user_id=r.user_id LIMIT 1)
 THEN RAISE EXCEPTION '151 alvo não encontrado' USING ERRCODE='P0002'; END IF;
 IF r.tipo_alvo='lead' THEN
  prox:=r.alvo_id::uuid;
  FOR i IN 1..1000 LOOP
   IF prox=ANY(vistos) THEN RAISE EXCEPTION '151 ciclo de duplicidade' USING ERRCODE='22023'; END IF;
   vistos:=array_append(vistos,prox);
   SELECT l.* INTO alvo FROM leads151.leads l WHERE l.id=prox AND l.user_id=r.user_id AND l.generation=r.generation LIMIT 1;
   IF NOT FOUND THEN RAISE EXCEPTION '151 alvo não encontrado' USING ERRCODE='P0002'; END IF;
   IF alvo.cliente_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.clientes WHERE id=alvo.cliente_id AND user_id=r.user_id LIMIT 1)
   THEN RAISE EXCEPTION '151 alvo não encontrado' USING ERRCODE='P0002'; END IF;
   IF alvo.tipo_alvo='cliente' AND NOT EXISTS(SELECT 1 FROM public.clientes WHERE id=alvo.alvo_id::integer AND user_id=r.user_id LIMIT 1)
   THEN RAISE EXCEPTION '151 alvo não encontrado' USING ERRCODE='P0002'; END IF;
   IF alvo.tipo_alvo IS DISTINCT FROM 'lead' THEN RETURN; END IF;
   prox:=alvo.alvo_id::uuid;
  END LOOP;
  RAISE EXCEPTION '151 cadeia de duplicidade excessiva' USING ERRCODE='54000';
 END IF;
END $$;
CREATE FUNCTION leads151.registro(r leads151.leads) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 PERFORM leads151.vinculos(r);
 RETURN jsonb_build_object('id',r.id,'userId',r.user_id,'nome',r.nome,'documento',r.documento,'whatsapp',r.whatsapp,'email',r.email,
 'origem',r.origem,'origemDescricao',r.origem_descricao,'observacao',r.observacao,'proximaDescricao',r.proxima_descricao,'proximaEm',leads151.iso(r.proxima_em),
 'etapa',r.etapa,'estado',r.estado,'entradaEtapa',leads151.iso(r.entrada_etapa),'createdAt',leads151.iso(r.created_at),'updatedAt',leads151.iso(r.updated_at),
 'versao',r.versao,'clienteId',r.cliente_id,'motivo',r.motivo,'justificativa',r.justificativa,'tipoAlvo',r.tipo_alvo,'alvoId',r.alvo_id);
END $$;
CREATE FUNCTION leads151.evento(e leads151.eventos) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM leads151.leads l WHERE l.id=e.lead_id AND l.user_id=e.user_id AND l.generation=e.generation AND l.versao>=e.versao LIMIT 1)
 THEN RAISE EXCEPTION '151 auditoria fora do owner' USING ERRCODE='P0002'; END IF;
 RETURN jsonb_build_object('id',e.id,'leadId',e.lead_id,'userId',e.user_id,'tipo',e.tipo,'instante',leads151.iso(e.instante),'versao',e.versao,'descricao',e.descricao);
END $$;
CREATE FUNCTION leads151.guardar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.versao<>1 OR NEW.estado<>'aberto' OR NEW.etapa<>'novo' OR NEW.created_at<>NEW.updated_at OR NEW.entrada_etapa<>NEW.created_at
  THEN RAISE EXCEPTION '151 criação inválida' USING ERRCODE='23514'; END IF;
 ELSE
  IF NEW.id<>OLD.id OR NEW.user_id<>OLD.user_id OR NEW.generation<>OLD.generation OR NEW.created_at<>OLD.created_at
  OR NEW.versao::bigint<>OLD.versao::bigint+1 OR NEW.updated_at<OLD.updated_at OR OLD.estado IN('convertido','duplicado')
  OR (OLD.estado='perdido' AND NEW.estado<>'aberto')
  THEN RAISE EXCEPTION '151 transição imutável/inválida' USING ERRCODE='23514'; END IF;
 END IF;
 PERFORM leads151.validar_dados(jsonb_build_object('nome',NEW.nome,'documento',NEW.documento,'whatsapp',NEW.whatsapp,'email',NEW.email,
 'origem',NEW.origem,'origemDescricao',NEW.origem_descricao,'observacao',NEW.observacao,'proximaDescricao',NEW.proxima_descricao,'proximaEm',leads151.iso(NEW.proxima_em)));
 PERFORM leads151.vinculos(NEW);
 RETURN NEW;
END $$;
CREATE TRIGGER leads151_guard BEFORE INSERT OR UPDATE ON leads151.leads FOR EACH ROW EXECUTE FUNCTION leads151.guardar();
CREATE FUNCTION leads151.commit_check() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 IF TG_TABLE_NAME='leads' THEN
  IF NOT EXISTS(SELECT 1 FROM leads151.eventos e JOIN leads151.recibos r ON r.evento_id=e.id AND r.user_id=e.user_id AND r.generation=e.generation AND r.lead_id=e.lead_id
   WHERE e.user_id=NEW.user_id AND e.generation=NEW.generation AND e.lead_id=NEW.id AND e.versao=NEW.versao
   AND r.resultado->'registro'=leads151.registro(NEW) AND r.resultado->'evento'=leads151.evento(e) AND r.request=r.resultado->'request' LIMIT 1)
  THEN RAISE EXCEPTION '151 alteração sem evento/recibo atômico' USING ERRCODE='23514'; END IF;
 ELSIF TG_TABLE_NAME='eventos' THEN
  IF NOT EXISTS(SELECT 1 FROM leads151.recibos r WHERE r.evento_id=NEW.id AND r.user_id=NEW.user_id AND r.generation=NEW.generation AND r.lead_id=NEW.lead_id
   AND r.resultado->'evento'=leads151.evento(NEW) LIMIT 1)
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
CREATE CONSTRAINT TRIGGER leads151_complete AFTER INSERT OR UPDATE ON leads151.leads DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION leads151.commit_check();
CREATE CONSTRAINT TRIGGER leads151_complete AFTER INSERT ON leads151.eventos DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION leads151.commit_check();
CREATE CONSTRAINT TRIGGER leads151_complete AFTER INSERT ON leads151.recibos DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION leads151.commit_check();
CREATE FUNCTION leads151.recuperar(i leads151.recibos,uid integer,g bigint,q jsonb) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE l leads151.leads%ROWTYPE;e leads151.eventos%ROWTYPE;
BEGIN
 IF i.user_id IS DISTINCT FROM uid OR i.generation IS DISTINCT FROM g OR i.request IS DISTINCT FROM q
 THEN RAISE EXCEPTION '151 UUID/request/geração conflitante' USING ERRCODE='23505'; END IF;
 SELECT x.* INTO l FROM leads151.leads x WHERE x.id=i.lead_id AND x.user_id=uid AND x.generation=g LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION '151 registro não encontrado' USING ERRCODE='P0002'; END IF;
 PERFORM leads151.vinculos(l);
 SELECT x.* INTO e FROM leads151.eventos x WHERE x.id=i.evento_id AND x.user_id=uid AND x.generation=g AND x.lead_id=l.id LIMIT 1;
 IF NOT FOUND OR i.resultado->'evento' IS DISTINCT FROM leads151.evento(e) OR i.resultado->'request' IS DISTINCT FROM q
 OR i.resultado->>'ownerId' IS DISTINCT FROM uid::text OR i.resultado->>'generation' IS DISTINCT FROM g::text
 OR i.resultado->>'requestId' IS DISTINCT FROM i.request_id::text OR i.resultado->'registro'->>'userId' IS DISTINCT FROM uid::text
 OR i.resultado->'registro'->>'id' IS DISTINCT FROM l.id::text
 THEN RAISE EXCEPTION '151 recibo/auditoria inconsistente' USING ERRCODE='55000'; END IF;
 RETURN i.resultado;
END $$;
CREATE FUNCTION public.rpc_leads151_comando(p_user_id integer,p_generation bigint,p_request_id uuid,p_request jsonb) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE r leads151.leads%ROWTYPE;e leads151.eventos%ROWTYPE;i leads151.recibos%ROWTYPE;d jsonb;a text;
 lid uuid;cid integer;t timestamptz;descricao text;res jsonb;esperada integer;
BEGIN
 PERFORM leads151.validar_comando(p_request);
 IF p_request_id IS NULL THEN RAISE EXCEPTION '151 request UUID obrigatório' USING ERRCODE='22023'; END IF;
 PERFORM leads151.autorizar(p_user_id,p_generation);
 -- Mesmo owner serializa comandos/cadeias; mutex da intenção ANTES de qualquer mutation.
 PERFORM pg_advisory_xact_lock(151151,p_user_id);
 PERFORM pg_advisory_xact_lock(hashtextextended('leads151/receipt/'||p_user_id||'/'||p_request_id,0));
 -- Fence de geração/maintenance e perfil dura até COMMIT; nova leitura após travas.
 PERFORM 1 FROM public.configuracoes WHERE chave='__cobrapro_data_generation131' AND user_id IS NULL LIMIT 2 FOR SHARE NOWAIT;
 PERFORM 1 FROM public.users WHERE id=p_user_id LIMIT 1 FOR SHARE NOWAIT;
 LOCK TABLE public.koletores IN SHARE MODE NOWAIT;
 PERFORM leads151.autorizar(p_user_id,p_generation);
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
CREATE FUNCTION leads151.filtro(r leads151.leads,f jsonb,dia date) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT (f->>'origem'='todas' OR r.origem=f->>'origem')
 AND (f->>'inicio' IS NULL OR (r.created_at AT TIME ZONE 'America/Sao_Paulo')::date>=(f->>'inicio')::date)
 AND (f->>'fim' IS NULL OR (r.created_at AT TIME ZONE 'America/Sao_Paulo')::date<=(f->>'fim')::date)
 AND (f->>'proxima'='todas' OR (f->>'proxima'='sem_agendamento' AND r.proxima_em IS NULL)
 OR (f->>'proxima'='hoje' AND (r.proxima_em AT TIME ZONE 'America/Sao_Paulo')::date=dia)
 OR (f->>'proxima'='vencidas' AND (r.proxima_em AT TIME ZONE 'America/Sao_Paulo')::date<dia))
 AND leads151.corresponde(f->>'busca',r.nome,r.documento,r.whatsapp,r.email) LIMIT 1
$$;
CREATE FUNCTION public.rpc_leads151_consultar(p_user_id integer,p_generation bigint,p_request jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE a text;f jsonb;cur jsonb;ct timestamptz;ci uuid;lid uuid;r leads151.leads%ROWTYPE;
 i leads151.recibos%ROWTYPE;items jsonb;eventos jsonb;counts jsonb;nextc jsonb;n integer;off integer;
 env jsonb;v jsonb;k text;dia date:=(statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
 PERFORM leads151.autorizar(p_user_id,p_generation);
 PERFORM leads151.exigir(p_request IS NOT NULL AND jsonb_typeof(p_request)='object' AND octet_length(p_request::text)<=26000,'consulta inválida');
 a:=p_request->>'acao';env:=jsonb_build_object('versao','leads151_v1','ownerId',p_user_id,'generation',p_generation);
 CASE a
 WHEN 'resultado' THEN
  PERFORM leads151.chaves(p_request,ARRAY['acao','requestId','request']);
  ci:=leads151.uuid(p_request->'requestId');PERFORM leads151.validar_comando(p_request->'request');
  SELECT x.* INTO i FROM leads151.recibos x WHERE x.user_id=p_user_id AND x.request_id=ci LIMIT 1;
  IF FOUND THEN RETURN env||jsonb_build_object('status','confirmado','resultado',leads151.recuperar(i,p_user_id,p_generation,p_request->'request')); END IF;
  -- Ausente é só o snapshot lido; não é cancelamento/fence e NUNCA executa.
  RETURN env||jsonb_build_object('status','ausente','requestId',ci,'request',p_request->'request');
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
  PERFORM leads151.exigir(f->'origem' IN('"todas"'::jsonb,'"manual"'::jsonb,'"outra"'::jsonb)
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
    AND (p_request->>'etapa' IS NULL OR l.etapa=p_request->>'etapa') AND leads151.filtro(l,f,dia)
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
  FROM leads151.leads l WHERE l.user_id=p_user_id AND l.generation=p_generation AND leads151.filtro(l,f,dia) LIMIT 1;
  WITH page AS (
   SELECT l AS registro,l.id,CASE WHEN p_request->>'estado'='aberto' THEN l.entrada_etapa ELSE l.updated_at END instante,
    row_number() OVER(ORDER BY CASE WHEN p_request->>'estado'='aberto' THEN l.entrada_etapa ELSE l.updated_at END DESC,l.id DESC) n
   FROM leads151.leads l WHERE l.user_id=p_user_id AND l.generation=p_generation AND leads151.filtro(l,f,dia)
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
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA leads151 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_leads151_consultar(integer,bigint,jsonb),public.rpc_leads151_comando(integer,bigint,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_leads151_consultar(integer,bigint,jsonb),public.rpc_leads151_comando(integer,bigint,uuid,jsonb) TO service_role;
COMMENT ON FUNCTION public.rpc_leads151_consultar(integer,bigint,jsonb) IS '151 service-only, STABLE, comercial privado; sem writer/verificador financeiro runtime';
COMMENT ON FUNCTION public.rpc_leads151_comando(integer,bigint,uuid,jsonb) IS '151 service-only, transação comercial + recibo exato; converter cria/vincula cliente sem dívida';
DO $acl151$
DECLARE rpcs oid[]:=ARRAY['public.rpc_leads151_consultar(integer,bigint,jsonb)'::regprocedure::oid,'public.rpc_leads151_comando(integer,bigint,uuid,jsonb)'::regprocedure::oid];
BEGIN
 IF EXISTS(SELECT 1 FROM pg_namespace n WHERE n.oid='leads151'::regnamespace AND n.nspowner<>(SELECT oid FROM pg_roles WHERE rolname='postgres' LIMIT 1) LIMIT 1)
 OR has_schema_privilege('anon','leads151','USAGE') OR has_schema_privilege('authenticated','leads151','USAGE') OR has_schema_privilege('service_role','leads151','USAGE')
 OR has_schema_privilege('anon','leads151','CREATE') OR has_schema_privilege('authenticated','leads151','CREATE') OR has_schema_privilege('service_role','leads151','CREATE')
 OR EXISTS(SELECT 1 FROM pg_class c WHERE c.relnamespace='leads151'::regnamespace AND c.relkind IN('r','p')
  AND (NOT c.relrowsecurity OR c.relowner<>(SELECT oid FROM pg_roles WHERE rolname='postgres' LIMIT 1)) LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_class c,LATERAL aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
  WHERE c.relnamespace='leads151'::regnamespace AND c.relkind IN('r','p') AND a.grantee<>c.relowner LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_proc p WHERE (p.pronamespace='leads151'::regnamespace OR p.oid=ANY(rpcs))
  AND (p.proowner<>(SELECT oid FROM pg_roles WHERE rolname='postgres' LIMIT 1) OR NOT p.prosecdef
   OR NOT coalesce(p.proconfig,'{}'::text[]) @> ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC']) LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
  WHERE p.pronamespace='leads151'::regnamespace AND a.grantee<>p.proowner LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
  WHERE p.oid=ANY(rpcs) AND a.grantee<>p.proowner AND NOT(a.grantee=(SELECT oid FROM pg_roles WHERE rolname='service_role' LIMIT 1)
  AND a.grantor=p.proowner AND a.privilege_type='EXECUTE' AND NOT a.is_grantable) LIMIT 1)
 OR has_function_privilege('anon',rpcs[1],'EXECUTE') OR has_function_privilege('authenticated',rpcs[1],'EXECUTE')
 OR has_function_privilege('anon',rpcs[2],'EXECUTE') OR has_function_privilege('authenticated',rpcs[2],'EXECUTE')
 OR NOT has_function_privilege('service_role',rpcs[1],'EXECUTE') OR NOT has_function_privilege('service_role',rpcs[2],'EXECUTE')
 OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=rpcs[1] AND provolatile='s' AND prorettype='jsonb'::regtype AND pronargdefaults=0
  AND proargnames=ARRAY['p_user_id','p_generation','p_request'] LIMIT 1)
 OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=rpcs[2] AND provolatile='v' AND prorettype='jsonb'::regtype AND pronargdefaults=0
  AND proargnames=ARRAY['p_user_id','p_generation','p_request_id','p_request'] LIMIT 1)
 THEN RAISE EXCEPTION '151 owner/RLS/ACL/assinatura incompatível' USING ERRCODE='55000'; END IF;
END $acl151$;
DO $cas151$
DECLARE w record;post37 jsonb;post60 jsonb;reduced jsonb;funcs jsonb;trigs jsonb;ids oid[];tids oid[];n integer;s37 text;s60 text;
BEGIN
 SELECT * INTO STRICT w FROM pg_temp.witness151 LIMIT 1;
 ids:=ARRAY['public.rpc_leads151_consultar(integer,bigint,jsonb)'::regprocedure::oid,'public.rpc_leads151_comando(integer,bigint,uuid,jsonb)'::regprocedure::oid];
 -- Exatamente três FKs owner, em tabelas privadas específicas, uma coluna user_id -> users.id.
 IF (SELECT count(*) FROM pg_constraint k WHERE k.connamespace='leads151'::regnamespace
  AND k.conname IN('leads151_leads_owner_fk','leads151_eventos_owner_fk','leads151_recibos_owner_fk') AND k.contype='f'
  AND k.confrelid='public.users'::regclass AND k.convalidated AND NOT k.condeferrable AND k.confupdtype='a' AND k.confdeltype='a'
  AND k.conkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=k.conrelid AND attname='user_id' AND attnotnull LIMIT 1)]::smallint[]
  AND k.confkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid='public.users'::regclass AND attname='id' LIMIT 1)]::smallint[]
  AND (k.conname,k.conrelid) IN(('leads151_leads_owner_fk','leads151.leads'::regclass),('leads151_eventos_owner_fk','leads151.eventos'::regclass),('leads151_recibos_owner_fk','leads151.recibos'::regclass)) LIMIT 1)<>3
 THEN RAISE EXCEPTION '151 FKs owner fora do plano nominal' USING ERRCODE='55000'; END IF;
 SELECT array_agg(t.oid ORDER BY t.oid) INTO tids FROM pg_trigger t JOIN pg_constraint k ON k.oid=t.tgconstraint
 WHERE k.connamespace='leads151'::regnamespace AND k.conname IN('leads151_leads_owner_fk','leads151_eventos_owner_fk','leads151_recibos_owner_fk')
 AND k.confrelid='public.users'::regclass AND t.tgrelid='public.users'::regclass AND t.tgisinternal AND t.tgenabled='O'
 AND t.tgconstrrelid=k.conrelid AND t.tgfoid IN('pg_catalog."RI_FKey_noaction_del"()'::regprocedure,'pg_catalog."RI_FKey_noaction_upd"()'::regprocedure) LIMIT 1;
 IF cardinality(tids) IS DISTINCT FROM 6 THEN RAISE EXCEPTION '151 delta RI owner não é exatamente seis triggers' USING ERRCODE='55000'; END IF;
 post37:=pg_temp.w151_37();post60:=pg_temp.w151_60();
 IF (SELECT count(*) FROM jsonb_array_elements(post37->'funcoes') x WHERE (x->>0)::oid=ANY(ids) LIMIT 1)<>2
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(w.raw37->'funcoes') x WHERE (x->>0)::oid=ANY(ids) LIMIT 1)
 OR jsonb_array_length(post37->'funcoes')<>jsonb_array_length(w.raw37->'funcoes')+2
 OR (SELECT count(*) FROM jsonb_array_elements(post37->'triggers') x WHERE (x->0->>'oid')::oid=ANY(tids) LIMIT 1)<>6
 OR (SELECT count(*) FROM jsonb_array_elements(post60->'triggers') x WHERE (x->0->>'oid')::oid=ANY(tids) LIMIT 1)<>6
 THEN RAISE EXCEPTION '151 delta37/60 nominal incorreto' USING ERRCODE='55000'; END IF;
 SELECT jsonb_agg(x ORDER BY ord) INTO funcs FROM jsonb_array_elements(post37->'funcoes') WITH ORDINALITY z(x,ord) WHERE NOT (x->>0)::oid=ANY(ids) LIMIT 1;
 SELECT jsonb_agg(x ORDER BY ord) INTO trigs FROM jsonb_array_elements(post37->'triggers') WITH ORDINALITY z(x,ord) WHERE NOT (x->0->>'oid')::oid=ANY(tids) LIMIT 1;
 reduced:=jsonb_set(jsonb_set(post37,'{funcoes}',funcs),'{triggers}',trigs);
 IF reduced IS DISTINCT FROM w.raw37 THEN RAISE EXCEPTION '151 deriva37 fora de duas RPCs/seis RI owner' USING ERRCODE='55000'; END IF;
 SELECT jsonb_agg(x ORDER BY ord) INTO trigs FROM jsonb_array_elements(post60->'triggers') WITH ORDINALITY z(x,ord) WHERE NOT (x->0->>'oid')::oid=ANY(tids) LIMIT 1;
 reduced:=jsonb_set(post60,'{triggers}',trigs);
 IF reduced IS DISTINCT FROM w.raw60 OR public.caixa37_hash(post37) IS DISTINCT FROM public.caixa37_metadata()
 OR public.caixa37_hash(post60) IS DISTINCT FROM emprestimos_lista60.metadata() OR pg_temp.w151_oldbodyacl() IS DISTINCT FROM w.oldbodyacl
 THEN RAISE EXCEPTION '151 deriva60/oldbodyACL/pós-imagem; rollback' USING ERRCODE='55000'; END IF;
 s37:=public.caixa37_hash(post37);s60:=public.caixa37_hash(post60);
 UPDATE public.caixa37_manifesto SET assinatura=s37 WHERE id=1 AND to_jsonb(caixa37_manifesto)=w.seal37;
 GET DIAGNOSTICS n=ROW_COUNT;IF n<>1 THEN RAISE EXCEPTION '151 CAS37 full old row falhou' USING ERRCODE='55000'; END IF;
 UPDATE emprestimos_lista60.manifesto SET assinatura=s60 WHERE id=1 AND to_jsonb(manifesto)=w.seal60;
 GET DIAGNOSTICS n=ROW_COUNT;IF n<>1 THEN RAISE EXCEPTION '151 CAS60 full old row falhou' USING ERRCODE='55000'; END IF;
 IF (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) IS DISTINCT FROM w.seal37||jsonb_build_object('assinatura',s37)
 OR (SELECT to_jsonb(m) FROM emprestimos_lista60.manifesto m WHERE id=1 LIMIT 1) IS DISTINCT FROM w.seal60||jsonb_build_object('assinatura',s60)
 OR pg_temp.w151_37() IS DISTINCT FROM post37 OR pg_temp.w151_60() IS DISTINCT FROM post60 OR pg_temp.w151_oldbodyacl() IS DISTINCT FROM w.oldbodyacl
 THEN RAISE EXCEPTION '151 pós-CAS nominal divergente' USING ERRCODE='55000'; END IF;
 PERFORM public.caixa37_verificar();PERFORM emprestimos_lista60.verificar();
END $cas151$;
COMMIT;
