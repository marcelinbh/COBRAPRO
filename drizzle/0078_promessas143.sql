-- Ownership: AUTHOR-promessas / 143. DDL CANDIDATO, nunca aplicação automática.
-- Promessa/acordo operacional: cumprida NÃO recebe dinheiro nem quita parcelas.
-- Instalação PG17 pelo owner, uma vez; somente 3 RPCs públicas e CAS do selo de metadata37.
-- Não cria FK/triggers em tabelas financeiras, não toca ledger/configuração nem dívida.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='1500ms';
DO $pre143$ BEGIN
 IF current_setting('server_version_num')::integer/10000<>17 OR current_setting('transaction_isolation')<>'read committed'
 OR current_user<>'postgres' OR to_regnamespace('promessas143') IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname IN('rpc_listar_promessas143','rpc_salvar_promessas143','rpc_consultar_intencao_promessas143') LIMIT 1)
 THEN RAISE EXCEPTION '143 instalação/contexto incompatível' USING ERRCODE='55000'; END IF;
 PERFORM public.caixa37_verificar(); PERFORM obrigacoes51.verificar(); PERFORM lista_controles67.verificar();
END $pre143$;
CREATE FUNCTION pg_temp.w143_metadata37() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $$
 SELECT jsonb_build_object(
  'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\'),
  'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
  'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
  'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
  'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
  'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
  'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
  'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member,grantor) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated')))
 )
$$;
CREATE TEMP TABLE witness143_install ON COMMIT DROP AS SELECT pg_temp.w143_metadata37() raw37, to_jsonb(m) seal FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1;

CREATE SCHEMA promessas143;
CREATE TABLE promessas143.instalacao(id integer PRIMARY KEY CHECK(id=1), metadata_hash text NOT NULL CHECK(metadata_hash ~ '^[a-f0-9]{64}$'));
REVOKE ALL ON promessas143.instalacao FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON SCHEMA promessas143 FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA promessas143 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE FUNCTION promessas143.hash(j jsonb) RETURNS text LANGUAGE sql IMMUTABLE STRICT SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ SELECT encode(sha256(convert_to(j::text,'UTF8')),'hex') $$;
CREATE FUNCTION promessas143.imutavel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ BEGIN RAISE EXCEPTION '143 append-only, sem exclusão' USING ERRCODE='42501'; END $$;
ALTER TABLE promessas143.instalacao ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER instalacao143_imutavel BEFORE UPDATE OR DELETE ON promessas143.instalacao FOR EACH ROW EXECUTE FUNCTION promessas143.imutavel();
CREATE TRIGGER instalacao143_sem_truncate BEFORE TRUNCATE ON promessas143.instalacao FOR EACH STATEMENT EXECUTE FUNCTION promessas143.imutavel();
CREATE TABLE promessas143.registros(
 id uuid PRIMARY KEY,owner_id integer NOT NULL CHECK(owner_id>0),generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),
 contrato_id integer NOT NULL CHECK(contrato_id>0),cliente_id integer NOT NULL CHECK(cliente_id>0),
 tipo text NOT NULL CHECK(tipo IN('promessa','acordo')),data_prometida date NOT NULL CHECK(data_prometida BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
 descricao text NOT NULL CHECK(char_length(descricao) BETWEEN 1 AND 1000 AND descricao=btrim(descricao) AND descricao !~ '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]'),
 estado text NOT NULL CHECK(estado IN('pendente','cumprida','descumprida','cancelada')),revisao integer NOT NULL CHECK(revisao>0),
 criado_por integer NOT NULL CHECK(criado_por=owner_id),criado_em timestamptz NOT NULL DEFAULT clock_timestamp(),atualizado_em timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(owner_id,generation,contrato_id,id)
);
CREATE INDEX registros143_scope ON promessas143.registros(owner_id,generation,contrato_id,id);
CREATE TABLE promessas143.eventos(
 ordem integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY CHECK(ordem>0),owner_id integer NOT NULL CHECK(owner_id>0),
 generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),contrato_id integer NOT NULL CHECK(contrato_id>0),registro_id uuid NOT NULL,
 request_id uuid NOT NULL,request jsonb NOT NULL,request_hash text NOT NULL CHECK(request_hash ~ '^[a-f0-9]{64}$'),
 anterior jsonb,registro jsonb NOT NULL,actor_id integer NOT NULL CHECK(actor_id=owner_id),registrado_em timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(owner_id,generation,request_id)
);
CREATE UNIQUE INDEX eventos143_revision ON promessas143.eventos(owner_id,generation,registro_id,((registro->>'revisao')::integer));
CREATE INDEX eventos143_scope ON promessas143.eventos(owner_id,generation,contrato_id,ordem);
CREATE TRIGGER eventos143_imutavel BEFORE UPDATE OR DELETE ON promessas143.eventos FOR EACH ROW EXECUTE FUNCTION promessas143.imutavel();
CREATE TRIGGER eventos143_sem_truncate BEFORE TRUNCATE ON promessas143.eventos FOR EACH STATEMENT EXECUTE FUNCTION promessas143.imutavel();
CREATE FUNCTION promessas143.dto(r promessas143.registros) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT jsonb_build_object('id',r.id,'ownerId',r.owner_id,'generation',r.generation,'contratoId',r.contrato_id,'clienteId',r.cliente_id,
 'tipo',r.tipo,'dataPrometida',to_char(r.data_prometida,'YYYY-MM-DD'),'descricao',r.descricao,'estado',r.estado,'revisao',r.revisao,
 'criadoPor',r.criado_por,'criadoEm',r.criado_em,'atualizadoEm',r.atualizado_em);
$$;
CREATE FUNCTION promessas143.evento(e promessas143.eventos) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT jsonb_build_object('ordem',e.ordem,'requestId',e.request_id,'payloadHash',e.request_hash,'request',e.request,'anterior',e.anterior,'registro',e.registro,'actorId',e.actor_id,'registradoEm',e.registrado_em);
$$;
CREATE FUNCTION promessas143.resultado(e promessas143.eventos) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT jsonb_build_object('ownerId',e.owner_id,'generation',e.generation,'contratoId',e.contrato_id,'requestId',e.request_id,'payloadHash',e.request_hash,'request',e.request,'evento',promessas143.evento(e));
$$;
CREATE FUNCTION promessas143.guardar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.revisao<>1 OR NEW.estado<>'pendente' THEN RAISE EXCEPTION '143 criação inválida' USING ERRCODE='23514'; END IF;
 ELSE
  IF OLD.estado<>'pendente' OR NEW.id<>OLD.id OR NEW.owner_id<>OLD.owner_id OR NEW.generation<>OLD.generation OR NEW.contrato_id<>OLD.contrato_id
  OR NEW.cliente_id<>OLD.cliente_id OR NEW.criado_por<>OLD.criado_por OR NEW.criado_em<>OLD.criado_em OR NEW.revisao::bigint<>OLD.revisao::bigint+1
  THEN RAISE EXCEPTION '143 transição inválida' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION promessas143.commit_registro() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM promessas143.eventos e WHERE e.owner_id=NEW.owner_id AND e.generation=NEW.generation AND e.contrato_id=NEW.contrato_id
 AND e.registro_id=NEW.id AND e.registro=promessas143.dto(NEW) AND e.request_hash=promessas143.hash(e.request)
 AND (TG_OP='INSERT' AND e.anterior IS NULL OR TG_OP='UPDATE' AND e.anterior=promessas143.dto(OLD)) LIMIT 1)
 THEN RAISE EXCEPTION '143 agregado sem evento no mesmo commit' USING ERRCODE='23514'; END IF;
 RETURN NULL;
END $$;
CREATE TRIGGER registro143_guard BEFORE INSERT OR UPDATE ON promessas143.registros FOR EACH ROW EXECUTE FUNCTION promessas143.guardar();
CREATE TRIGGER registro143_sem_delete BEFORE DELETE ON promessas143.registros FOR EACH ROW EXECUTE FUNCTION promessas143.imutavel();
CREATE TRIGGER registro143_sem_truncate BEFORE TRUNCATE ON promessas143.registros FOR EACH STATEMENT EXECUTE FUNCTION promessas143.imutavel();
CREATE CONSTRAINT TRIGGER registro143_complete AFTER INSERT OR UPDATE ON promessas143.registros DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION promessas143.commit_registro();
ALTER TABLE promessas143.registros ENABLE ROW LEVEL SECURITY;
ALTER TABLE promessas143.eventos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA promessas143 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA promessas143 FROM PUBLIC,anon,authenticated,service_role;

-- Perfil139 exato: zero=gestor; uma admin/gerente=gestor; koletor atribuído. NULL/ambíguo/inativo recusa.
CREATE FUNCTION promessas143.autorizar(uid integer,g bigint,cid integer,rid uuid DEFAULT NULL) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='1500ms' AS $$
DECLARE ks jsonb;k integer;cli integer;states jsonb;v jsonb;closed boolean;
BEGIN
 IF uid IS NULL OR uid<=0 OR cid IS NULL OR cid<=0 OR g IS NULL OR g NOT BETWEEN 0 AND 9007199254740991
 OR current_setting('server_version_num')::integer/10000<>17 OR current_setting('transaction_isolation')<>'read committed'
 THEN RAISE EXCEPTION '143 escopo inválido' USING ERRCODE='42501'; END IF;
 -- Serializa intenção/recovery do owner; ausência nunca ultrapassa um writer143 admitido.
 PERFORM pg_advisory_xact_lock(143143,uid);
 -- Lock compartilhado na linha131 dura até commit; nada escreve em configurações.
 SELECT coalesce(jsonb_agg(x.valor),'[]'::jsonb) INTO states FROM
 (SELECT valor FROM public.configuracoes WHERE chave='__cobrapro_data_generation131' AND user_id IS NULL LIMIT 2 FOR SHARE NOWAIT) x LIMIT 1;
 IF jsonb_array_length(states)<>1 THEN RAISE EXCEPTION '143 geração indisponível' USING ERRCODE='55000'; END IF;
 BEGIN v:=CASE WHEN jsonb_typeof(states->0)='string' THEN (states->>0)::jsonb ELSE states->0 END;
 EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION '143 geração inválida' USING ERRCODE='55000'; END;
 IF jsonb_typeof(v) IS DISTINCT FROM 'object' OR NOT v ?& ARRAY['generation','maintenance'] OR
 (SELECT count(*) FROM jsonb_object_keys(v) LIMIT 1)<>2 OR jsonb_typeof(v->'generation') IS DISTINCT FROM 'number'
 OR v->>'generation' !~ '^(0|[1-9][0-9]*)$' OR (v->>'generation')::numeric IS DISTINCT FROM g::numeric
 OR v->'maintenance' IS DISTINCT FROM 'false'::jsonb
 THEN RAISE EXCEPTION '143 geração/maintenance incompatível' USING ERRCODE='55000'; END IF;
 PERFORM 1 FROM public.users WHERE id=uid AND role::text IN('user','admin') LIMIT 1 FOR SHARE NOWAIT;
 IF NOT FOUND THEN RAISE EXCEPTION '143 sessão inválida' USING ERRCODE='42501'; END IF;
 LOCK TABLE public.koletores IN SHARE MODE NOWAIT;
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.id),'[]'::jsonb) INTO ks FROM
 (SELECT id,perfil,ativo FROM public.koletores WHERE user_id=uid ORDER BY id LIMIT 2) x LIMIT 1;
 IF jsonb_array_length(ks)>1 OR (jsonb_array_length(ks)=1 AND
 (coalesce(ks->0->>'perfil','') NOT IN('admin','gerente','koletor') OR ks->0->'ativo' IS DISTINCT FROM 'true'::jsonb))
 THEN RAISE EXCEPTION '143 perfil não autorizado' USING ERRCODE='42501'; END IF;
 IF ks->0->>'perfil'='koletor' THEN k:=(ks->0->>'id')::integer; END IF;
 SELECT c.cliente_id INTO cli
 FROM public.contratos c JOIN public.clientes cl ON cl.id=c.cliente_id
 WHERE c.id=cid AND c.user_id=uid AND cl.user_id=uid AND (k IS NULL OR c.koletor_id=k) LIMIT 1 FOR SHARE OF c,cl NOWAIT;
 IF NOT FOUND OR cli IS NULL OR cli<=0 THEN RAISE EXCEPTION '143 contrato/cliente próprio não confirmado' USING ERRCODE='42501'; END IF;
 -- Nova leitura READ COMMITTED após adquirir a mesma trava de linha que o writer51.
 SELECT (c.status IS DISTINCT FROM 'ativo' OR EXISTS(SELECT 1 FROM obrigacoes51.encerramentos z WHERE z.contrato_id=c.id LIMIT 1) OR EXISTS(SELECT 1 FROM obrigacoes51.arquivos a WHERE a.contrato_id=c.id AND a.parcela_id IS NULL LIMIT 1)) INTO closed
 FROM public.contratos c WHERE c.id=cid AND c.user_id=uid LIMIT 1;
 IF closed AND (rid IS NULL OR NOT EXISTS(SELECT 1 FROM promessas143.eventos e WHERE e.owner_id=uid AND e.generation=g AND e.contrato_id=cid AND e.request_id=rid LIMIT 1)) THEN
  RAISE EXCEPTION '143 contrato encerrado/arquivado; nova escrita recusada' USING ERRCODE='55000';
 END IF;
 RETURN cli;
END $$;
CREATE FUNCTION promessas143.validar(q jsonb,cid integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE n integer;d date;
BEGIN
 IF q IS NULL OR jsonb_typeof(q) IS DISTINCT FROM 'object' OR octet_length(q::text)>16000 THEN RAISE EXCEPTION '143 request inválido' USING ERRCODE='22023'; END IF;
 SELECT count(*) INTO n FROM jsonb_object_keys(q) LIMIT 1;
 IF NOT q ?& ARRAY['acao','contratoId','tipo','dataPrometida','descricao'] OR q->>'acao' NOT IN('criar','alterar')
 OR jsonb_typeof(q->'acao') IS DISTINCT FROM 'string' OR jsonb_typeof(q->'contratoId') IS DISTINCT FROM 'number' OR q->>'contratoId' IS DISTINCT FROM cid::text
 OR jsonb_typeof(q->'tipo') IS DISTINCT FROM 'string' OR q->>'tipo' NOT IN('promessa','acordo')
 OR jsonb_typeof(q->'dataPrometida') IS DISTINCT FROM 'string' OR q->>'dataPrometida' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
 OR jsonb_typeof(q->'descricao') IS DISTINCT FROM 'string' OR char_length(q->>'descricao') NOT BETWEEN 1 AND 1000
 OR q->>'descricao'<>btrim(q->>'descricao') OR q->>'descricao' ~ '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]'
 OR (q->>'acao'='criar' AND n<>5) OR (q->>'acao'='alterar' AND (n<>8 OR NOT q ?& ARRAY['id','revisaoEsperada','estado']))
 THEN RAISE EXCEPTION '143 propriedades inválidas' USING ERRCODE='22023'; END IF;
 d:=(q->>'dataPrometida')::date;
 IF d NOT BETWEEN DATE '0001-01-01' AND DATE '9999-12-31' OR to_char(d,'YYYY-MM-DD')<>q->>'dataPrometida' THEN RAISE EXCEPTION '143 data civil inválida' USING ERRCODE='22023'; END IF;
 IF q->>'acao'='alterar' THEN
  IF jsonb_typeof(q->'id') IS DISTINCT FROM 'string' OR q->>'id' !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
  OR jsonb_typeof(q->'revisaoEsperada') IS DISTINCT FROM 'number' OR q->>'revisaoEsperada' !~ '^[1-9][0-9]*$'
  OR (q->>'revisaoEsperada')::numeric NOT BETWEEN 1 AND 2147483646 OR jsonb_typeof(q->'estado') IS DISTINCT FROM 'string'
  OR q->>'estado' NOT IN('pendente','cumprida','descumprida','cancelada') THEN RAISE EXCEPTION '143 CAS/estado inválido' USING ERRCODE='22023'; END IF;
 END IF;
END $$;
CREATE FUNCTION promessas143.metadata() RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT promessas143.hash(jsonb_build_object(
  'schema',(SELECT to_jsonb(n) FROM pg_namespace n WHERE n.oid='promessas143'::regnamespace LIMIT 1),
  'functions',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='promessas143'::regnamespace OR (p.pronamespace='public'::regnamespace AND p.proname IN('rpc_salvar_promessas143','rpc_consultar_intencao_promessas143','rpc_listar_promessas143'))),
  'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='promessas143'::regnamespace),
  'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='promessas143'::regnamespace AND a.attnum>0),
  'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='promessas143'::regnamespace),
  'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='promessas143'::regnamespace),
  'indexes',(SELECT jsonb_agg(to_jsonb(i) ORDER BY i.indexrelid) FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='promessas143'::regnamespace),
  'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='promessas143'::regnamespace),
  'sequences',(SELECT jsonb_agg(to_jsonb(c) ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='promessas143'::regnamespace AND c.relkind='S'),
  'roles',(SELECT jsonb_agg(to_jsonb(r) ORDER BY r.oid) FROM pg_roles r WHERE r.rolname IN('postgres','anon','authenticated','service_role')),
  'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY m.roleid,m.member,m.grantor) FROM pg_auth_members m),
  'schema_acl',(SELECT n.nspacl FROM pg_namespace n WHERE n.oid='promessas143'::regnamespace),
  'relation_acls',(SELECT jsonb_agg(jsonb_build_array(c.oid,c.relacl) ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='promessas143'::regnamespace),
  'function_acls',(SELECT jsonb_agg(jsonb_build_array(p.oid,p.proacl,p.proconfig) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='promessas143'::regnamespace OR (p.pronamespace='public'::regnamespace AND p.proname IN('rpc_salvar_promessas143','rpc_consultar_intencao_promessas143','rpc_listar_promessas143')))
 ))
$$;
CREATE FUNCTION promessas143.verificar() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 IF current_setting('server_version_num')::integer/10000<>17 OR current_setting('transaction_isolation')<>'read committed'
 OR (SELECT metadata_hash FROM promessas143.instalacao WHERE id=1 LIMIT 1) IS DISTINCT FROM promessas143.metadata()
 THEN RAISE EXCEPTION '143 metadata/ACL/RLS/config incompatível' USING ERRCODE='55000'; END IF;
END $$;
CREATE FUNCTION public.rpc_salvar_promessas143(p_user_id integer,p_generation bigint,p_contrato_id integer,p_request_id uuid,p_request jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE cli integer;e promessas143.eventos%ROWTYPE;r promessas143.registros%ROWTYPE;old jsonb;
BEGIN
 PERFORM promessas143.verificar(); cli:=promessas143.autorizar(p_user_id,p_generation,p_contrato_id,p_request_id); PERFORM promessas143.validar(p_request,p_contrato_id);
 IF p_request_id IS NULL THEN RAISE EXCEPTION '143 UUID obrigatório' USING ERRCODE='22023'; END IF;
 SELECT * INTO e FROM promessas143.eventos WHERE owner_id=p_user_id AND generation=p_generation AND request_id=p_request_id LIMIT 1;
 IF FOUND THEN
  IF e.contrato_id<>p_contrato_id OR (e.registro->>'clienteId')::integer IS DISTINCT FROM cli OR e.request IS DISTINCT FROM p_request OR e.request_hash IS DISTINCT FROM promessas143.hash(p_request)
  THEN RAISE EXCEPTION '143 UUID/payload conflitante' USING ERRCODE='23505'; END IF;
  RETURN promessas143.resultado(e);
 END IF;
 IF p_request->>'acao'='criar' THEN
  INSERT INTO promessas143.registros(id,owner_id,generation,contrato_id,cliente_id,tipo,data_prometida,descricao,estado,revisao,criado_por)
  VALUES(gen_random_uuid(),p_user_id,p_generation,p_contrato_id,cli,p_request->>'tipo',(p_request->>'dataPrometida')::date,p_request->>'descricao','pendente',1,p_user_id) RETURNING * INTO r;
 ELSE
  SELECT * INTO r FROM promessas143.registros WHERE id=(p_request->>'id')::uuid AND owner_id=p_user_id AND generation=p_generation AND contrato_id=p_contrato_id LIMIT 1 FOR UPDATE NOWAIT;
  IF NOT FOUND OR r.cliente_id<>cli THEN RAISE EXCEPTION '143 registro próprio indisponível' USING ERRCODE='42501'; END IF;
  IF r.estado<>'pendente' OR r.revisao<>(p_request->>'revisaoEsperada')::integer THEN RAISE EXCEPTION '143 revisão/estado concorrente' USING ERRCODE='40001'; END IF;
  old:=promessas143.dto(r);
  UPDATE promessas143.registros SET tipo=p_request->>'tipo',data_prometida=(p_request->>'dataPrometida')::date,descricao=p_request->>'descricao',
    estado=p_request->>'estado',revisao=revisao+1,atualizado_em=clock_timestamp()
  WHERE id=r.id AND owner_id=p_user_id AND generation=p_generation AND contrato_id=p_contrato_id AND revisao=(p_request->>'revisaoEsperada')::integer RETURNING * INTO r;
  IF NOT FOUND THEN RAISE EXCEPTION '143 CAS recusado' USING ERRCODE='40001'; END IF;
 END IF;
 INSERT INTO promessas143.eventos(owner_id,generation,contrato_id,registro_id,request_id,request,request_hash,anterior,registro,actor_id)
 VALUES(p_user_id,p_generation,p_contrato_id,r.id,p_request_id,p_request,promessas143.hash(p_request),old,promessas143.dto(r),p_user_id) RETURNING * INTO e;
 RETURN promessas143.resultado(e);
END $$;
CREATE FUNCTION public.rpc_consultar_intencao_promessas143(p_user_id integer,p_generation bigint,p_contrato_id integer,p_request_id uuid,p_request jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE e promessas143.eventos%ROWTYPE;cli integer;
BEGIN
 PERFORM promessas143.verificar(); cli:=promessas143.autorizar(p_user_id,p_generation,p_contrato_id,p_request_id); PERFORM promessas143.validar(p_request,p_contrato_id);
 IF p_request_id IS NULL THEN RAISE EXCEPTION '143 UUID obrigatório' USING ERRCODE='22023'; END IF;
 SELECT * INTO e FROM promessas143.eventos WHERE owner_id=p_user_id AND generation=p_generation AND request_id=p_request_id LIMIT 1;
 IF FOUND THEN
  IF e.contrato_id<>p_contrato_id OR (e.registro->>'clienteId')::integer IS DISTINCT FROM cli OR e.request IS DISTINCT FROM p_request OR e.request_hash IS DISTINCT FROM promessas143.hash(p_request)
  THEN RAISE EXCEPTION '143 UUID/payload conflitante' USING ERRCODE='23505'; END IF;
  RETURN promessas143.resultado(e)||jsonb_build_object('status','confirmada');
 END IF;
 -- Não é fence de não-execução: timeout/ausência não permite descartar o pedido.
 RETURN jsonb_build_object('status','nao_confirmada','ownerId',p_user_id,'generation',p_generation,'contratoId',p_contrato_id,'requestId',p_request_id,'request',p_request,'payloadHash',promessas143.hash(p_request));
END $$;
CREATE FUNCTION public.rpc_listar_promessas143(p_user_id integer,p_generation bigint,p_contrato_id integer,p_cursor uuid DEFAULT NULL,p_eventos_cursor integer DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE cli integer;rows jsonb;events jsonb;nr integer;ne integer;next_r uuid;next_e integer;
BEGIN
 PERFORM promessas143.verificar(); cli:=promessas143.autorizar(p_user_id,p_generation,p_contrato_id,NULL);
 IF p_eventos_cursor IS NOT NULL AND p_eventos_cursor<=0 THEN RAISE EXCEPTION '143 cursor inválido' USING ERRCODE='22023'; END IF;
 -- Mutex do owner também bloqueia writers143: agregado/eventos coerentes no snapshot lido.
 SELECT coalesce(jsonb_agg(x.dto ORDER BY x.id) FILTER(WHERE x.n<=20),'[]'::jsonb),count(*)::integer,
 (array_agg(x.id ORDER BY x.id) FILTER(WHERE x.n=20))[1] INTO rows,nr,next_r FROM
 (SELECT r.id,promessas143.dto(r) dto,row_number() OVER(ORDER BY r.id) n FROM promessas143.registros r
 WHERE r.owner_id=p_user_id AND r.generation=p_generation AND r.contrato_id=p_contrato_id AND (p_cursor IS NULL OR r.id>p_cursor) ORDER BY r.id LIMIT 21) x LIMIT 1;
 SELECT coalesce(jsonb_agg(x.dto ORDER BY x.ordem) FILTER(WHERE x.n<=20),'[]'::jsonb),count(*)::integer,
 (array_agg(x.ordem ORDER BY x.ordem) FILTER(WHERE x.n=20))[1] INTO events,ne,next_e FROM
 (SELECT e.ordem,promessas143.evento(e) dto,row_number() OVER(ORDER BY e.ordem) n FROM promessas143.eventos e
 WHERE e.owner_id=p_user_id AND e.generation=p_generation AND e.contrato_id=p_contrato_id AND (p_eventos_cursor IS NULL OR e.ordem>p_eventos_cursor) ORDER BY e.ordem LIMIT 21) x LIMIT 1;
 IF EXISTS(SELECT 1 FROM promessas143.registros WHERE owner_id=p_user_id AND generation=p_generation AND contrato_id=p_contrato_id AND cliente_id<>cli LIMIT 1)
 THEN RAISE EXCEPTION '143 vínculo alterado' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('ownerId',p_user_id,'generation',p_generation,'contratoId',p_contrato_id,'clienteId',cli,'registros',rows,'eventos',events,
 'nextCursor',CASE WHEN nr>20 THEN next_r ELSE NULL END,'nextEventosCursor',CASE WHEN ne>20 THEN next_e ELSE NULL END);
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA promessas143 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_salvar_promessas143(integer,bigint,integer,uuid,jsonb),public.rpc_consultar_intencao_promessas143(integer,bigint,integer,uuid,jsonb),public.rpc_listar_promessas143(integer,bigint,integer,uuid,integer) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_salvar_promessas143(integer,bigint,integer,uuid,jsonb),public.rpc_consultar_intencao_promessas143(integer,bigint,integer,uuid,jsonb),public.rpc_listar_promessas143(integer,bigint,integer,uuid,integer) TO service_role;

DO $cas143$
DECLARE ids oid[];pre jsonb;post jsonb;reduced jsonb;prev jsonb;n integer;new_count integer;
BEGIN
 ids:=ARRAY['public.rpc_salvar_promessas143(integer,bigint,integer,uuid,jsonb)'::regprocedure::oid,'public.rpc_consultar_intencao_promessas143(integer,bigint,integer,uuid,jsonb)'::regprocedure::oid,'public.rpc_listar_promessas143(integer,bigint,integer,uuid,integer)'::regprocedure::oid];
 SELECT raw37,seal INTO STRICT pre,prev FROM witness143_install LIMIT 1;
 IF public.caixa37_hash(pre) IS DISTINCT FROM prev->>'assinatura' THEN RAISE EXCEPTION '143 pré-imagem37 desconhecida; nenhuma adoção' USING ERRCODE='55000'; END IF;
 post:=pg_temp.w143_metadata37();
 SELECT count(*) INTO new_count FROM jsonb_array_elements(coalesce(post->'funcoes','[]'::jsonb)) x WHERE (x->>0)::oid=ANY(ids);
 IF new_count<>3 THEN RAISE EXCEPTION '143 delta de RPCs não é exatamente três' USING ERRCODE='55000'; END IF;
 SELECT coalesce(jsonb_agg(x ORDER BY (x->>0)::oid),'[]'::jsonb) INTO reduced FROM jsonb_array_elements(coalesce(post->'funcoes','[]'::jsonb)) x WHERE NOT ((x->>0)::oid=ANY(ids));
 IF jsonb_set(post,'{funcoes}',reduced) IS DISTINCT FROM pre THEN RAISE EXCEPTION '143 deriva metadata37 fora das três RPCs; rollback' USING ERRCODE='55000'; END IF;
 UPDATE public.caixa37_manifesto SET assinatura=public.caixa37_hash(post) WHERE id=1 AND to_jsonb(caixa37_manifesto)=prev;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION '143 CAS do selo37 falhou; rollback' USING ERRCODE='55000'; END IF;
 INSERT INTO promessas143.instalacao VALUES(1,promessas143.metadata());
 PERFORM public.caixa37_verificar(); PERFORM obrigacoes51.verificar(); PERFORM lista_controles67.verificar();
END $cas143$;
COMMIT;
