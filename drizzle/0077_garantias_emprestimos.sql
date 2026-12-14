-- 139: garantias opcionais descritivas; NÃO alteram dívida, cálculo ou cobrança.
-- CANDIDATO PARA SQL REVIEW. Não aplicar automaticamente. Nenhuma dívida/pagamento.
-- Instalação one-shot; nenhum DML financeiro e nenhuma alteração de guarda/hash antigo.
-- p_user_id é exclusivamente o uid da sessão validada pelo servidor, nunca input do cliente.
BEGIN;
SET LOCAL search_path = pg_catalog, pg_temp;
SET LOCAL lock_timeout = '1500ms';
DO $install$
BEGIN
  IF current_setting('server_version_num')::integer / 10000 <> 17
     OR current_setting('transaction_isolation') <> 'read committed'
     OR current_user IN ('anon','authenticated','service_role') THEN
    RAISE EXCEPTION '139 instalação exige owner, PG17 e Read Committed' USING ERRCODE='55000';
  END IF;
  IF to_regnamespace('garantias139') IS NOT NULL THEN
    RAISE EXCEPTION '139 já instalada; não adotar journal existente' USING ERRCODE='55000';
  END IF;
END
$install$;

-- Avanço de METADATA DE INSTALAÇÃO, não de prova financeira/histórico de cliente.
-- A pré-imagem tem de ser válida e o único delta público permitido são as quatro
-- RPCs nominais abaixo. Nenhum corpo/ACL/trigger antigo é alterado ou re-selado.
CREATE FUNCTION pg_temp.w139_metadata37() RETURNS jsonb LANGUAGE sql
SET search_path=pg_catalog,pg_temp AS $raw139$

 SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\'),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated'))));
$raw139$;
CREATE TEMP TABLE w139_install ON COMMIT DROP AS
SELECT pg_temp.w139_metadata37() AS raw37,
 (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) AS selo37,
 jsonb_build_object(
 'contratos',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contratos x LIMIT 1),
 'parcelas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.parcelas x LIMIT 1),
 'contas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contas_caixa x LIMIT 1),
 'ledger',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.transacoes_caixa x LIMIT 1),
 'historico',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contrato_historico x LIMIT 1)) AS financeiro,
 (SELECT to_jsonb(m) FROM obrigacoes51.manifesto m WHERE id=1 LIMIT 1) AS selo51,
 jsonb_build_object('users',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.users x LIMIT 1),
 'clientes',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.clientes x LIMIT 1),
 'koletores',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.koletores x LIMIT 1)) AS identidades
LIMIT 1;
DO $pre139$ BEGIN
 PERFORM public.caixa37_verificar();
 PERFORM obrigacoes51.verificar();
 PERFORM lista_controles67.verificar();
 IF public.caixa37_hash((SELECT raw37 FROM w139_install LIMIT 1)) IS DISTINCT FROM
    (SELECT selo37->>'assinatura' FROM w139_install LIMIT 1) THEN
   RAISE EXCEPTION '139 pré-imagem37 desconhecida; nenhuma adoção' USING ERRCODE='55000';
 END IF;
END $pre139$;


CREATE SCHEMA garantias139;
REVOKE ALL ON SCHEMA garantias139 FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA garantias139 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE FUNCTION garantias139.hash(j jsonb) RETURNS text LANGUAGE sql IMMUTABLE STRICT SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ SELECT encode(sha256(convert_to(j::text,'UTF8')),'hex') $$;
CREATE FUNCTION garantias139.imutavel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ BEGIN RAISE EXCEPTION '139 journal/instalação imutável' USING ERRCODE='42501'; END $$;
CREATE FUNCTION garantias139.validar(j jsonb) RETURNS void LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE x jsonb;
BEGIN
 IF j IS NULL OR octet_length(j::text)>150000 OR jsonb_typeof(j) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION '139 array inválido' USING ERRCODE='22023'; END IF;
 IF jsonb_array_length(j)>20 THEN RAISE EXCEPTION '139 máximo 20 garantias' USING ERRCODE='22023'; END IF;
 FOR x IN SELECT value FROM jsonb_array_elements(j) LOOP
  IF jsonb_typeof(x) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION '139 item inválido' USING ERRCODE='22023'; END IF;
  IF NOT x ?& ARRAY['descricao','valorCombinado','observacoes'] OR (SELECT count(*) FROM jsonb_object_keys(x) LIMIT 1)<>3
   OR jsonb_typeof(x->'descricao') IS DISTINCT FROM 'string' OR jsonb_typeof(x->'observacoes') IS DISTINCT FROM 'string'
   OR char_length(x->>'descricao') NOT BETWEEN 1 AND 500 OR btrim(x->>'descricao')='' OR char_length(x->>'observacoes')>1000
   OR (jsonb_typeof(x->'valorCombinado') IS DISTINCT FROM 'null' AND (jsonb_typeof(x->'valorCombinado') IS DISTINCT FROM 'string' OR (x->>'valorCombinado') !~ '^(0|[1-9][0-9]{0,9})\.[0-9]{2}$'))
  THEN RAISE EXCEPTION '139 propriedades/limites inválidos' USING ERRCODE='22023'; END IF;
 END LOOP;
END $$;
CREATE TABLE garantias139.estado (
 owner_id integer NOT NULL CHECK(owner_id>0), contrato_id integer NOT NULL CHECK(contrato_id>0),
 versao integer NOT NULL CHECK(versao>=0), itens jsonb NOT NULL CHECK(jsonb_typeof(itens)='array'), PRIMARY KEY(owner_id,contrato_id), UNIQUE(contrato_id)
);
-- Sem FK para tabelas públicas: nenhum trigger ou catálogo financeiro é acrescentado.
CREATE TABLE garantias139.journal (
 owner_id integer NOT NULL CHECK(owner_id>0), chave uuid NOT NULL, tipo text NOT NULL CHECK(tipo IN('criar','editar','recuperar')),
 contrato_id integer, request jsonb NOT NULL, request_hash text NOT NULL CHECK(request_hash ~ '^[a-f0-9]{64}$'),
 itens_iniciais jsonb, itens_hash text, resultado jsonb NOT NULL,
 PRIMARY KEY(owner_id,chave), CHECK(contrato_id IS NULL OR contrato_id>0),
 CHECK((tipo='criar')=(itens_iniciais IS NOT NULL)), CHECK((tipo='criar')=(itens_hash IS NOT NULL)),
 CHECK(tipo='recuperar' OR contrato_id IS NOT NULL)
);
CREATE TABLE garantias139.instalacao (
 id integer PRIMARY KEY CHECK(id=1), antes37 text NOT NULL, depois37 text NOT NULL, funcoes_novas jsonb NOT NULL,
 financeiro_hash text NOT NULL, metadata_hash text NOT NULL, registrado_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TRIGGER journal_imutavel BEFORE UPDATE OR DELETE ON garantias139.journal FOR EACH ROW EXECUTE FUNCTION garantias139.imutavel();
CREATE TRIGGER journal_sem_truncate BEFORE TRUNCATE ON garantias139.journal FOR EACH STATEMENT EXECUTE FUNCTION garantias139.imutavel();
CREATE TRIGGER instalacao_imutavel BEFORE UPDATE OR DELETE ON garantias139.instalacao FOR EACH ROW EXECUTE FUNCTION garantias139.imutavel();
CREATE TRIGGER instalacao_sem_truncate BEFORE TRUNCATE ON garantias139.instalacao FOR EACH STATEMENT EXECUTE FUNCTION garantias139.imutavel();
ALTER TABLE garantias139.estado ENABLE ROW LEVEL SECURITY;
ALTER TABLE garantias139.journal ENABLE ROW LEVEL SECURITY;
ALTER TABLE garantias139.instalacao ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA garantias139 FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION garantias139.guardar_estado() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 IF TG_OP IN('DELETE','TRUNCATE') THEN RAISE EXCEPTION '139 estado não removível' USING ERRCODE='42501'; END IF;
 PERFORM garantias139.validar(NEW.itens);
 IF TG_OP='UPDATE' AND (NEW.owner_id IS DISTINCT FROM OLD.owner_id OR NEW.contrato_id IS DISTINCT FROM OLD.contrato_id OR NEW.versao::bigint IS DISTINCT FROM OLD.versao::bigint+1)
 THEN RAISE EXCEPTION '139 transição de estado inválida' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION garantias139.commit_estado() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM garantias139.journal j WHERE j.owner_id=NEW.owner_id AND j.contrato_id=NEW.contrato_id AND
 ((NEW.versao=0 AND j.tipo='criar' AND j.itens_iniciais=NEW.itens) OR
 (j.tipo='editar' AND j.resultado=jsonb_build_object('ownerId',NEW.owner_id,'contratoId',NEW.contrato_id,'versao',NEW.versao,'garantias',NEW.itens))) LIMIT 1)
 THEN RAISE EXCEPTION '139 estado sem journal correspondente' USING ERRCODE='23514'; END IF;
 RETURN NULL;
END $$;
CREATE TRIGGER estado_guard BEFORE INSERT OR UPDATE OR DELETE ON garantias139.estado FOR EACH ROW EXECUTE FUNCTION garantias139.guardar_estado();
CREATE TRIGGER estado_sem_truncate BEFORE TRUNCATE ON garantias139.estado FOR EACH STATEMENT EXECUTE FUNCTION garantias139.guardar_estado();
CREATE CONSTRAINT TRIGGER estado_complete AFTER INSERT OR UPDATE ON garantias139.estado DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION garantias139.commit_estado();
CREATE FUNCTION garantias139.metadata() RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT garantias139.hash(jsonb_build_object(
 'namespace',(SELECT to_jsonb(n) FROM pg_namespace n WHERE n.oid='garantias139'::regnamespace LIMIT 1),
 'functions',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='garantias139'::regnamespace OR (p.pronamespace='public'::regnamespace AND p.proname IN('rpc_criar_garantias139','rpc_estado_garantias139','rpc_salvar_garantias139','rpc_reconciliar_garantias139'))),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='garantias139'::regnamespace),
 'columns',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='garantias139'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='garantias139'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='garantias139'::regnamespace),
 'indexes',(SELECT jsonb_agg(to_jsonb(i) ORDER BY indexrelid) FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='garantias139'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='garantias139'::regnamespace)));
$$;
CREATE FUNCTION garantias139.verificar() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE x record;
BEGIN
 IF current_setting('server_version_num')::integer/10000<>17 OR current_setting('transaction_isolation')<>'read committed'
 OR (SELECT metadata_hash FROM garantias139.instalacao WHERE id=1 LIMIT 1) IS DISTINCT FROM garantias139.metadata()
 THEN RAISE EXCEPTION '139 metadata/ACL/trigger incompatível' USING ERRCODE='55000'; END IF;
 IF EXISTS(SELECT 1 FROM garantias139.journal j WHERE j.request_hash IS DISTINCT FROM garantias139.hash(j.request)
 OR (j.tipo='criar' AND (j.itens_hash IS DISTINCT FROM garantias139.hash(j.itens_iniciais) OR j.itens_iniciais IS DISTINCT FROM j.request->'garantias'
 OR j.contrato_id IS DISTINCT FROM (j.resultado->>'id')::integer OR j.resultado->'success' IS DISTINCT FROM 'true'::jsonb)) LIMIT 1)
 THEN RAISE EXCEPTION '139 journal inconsistente' USING ERRCODE='55000'; END IF;
 FOR x IN SELECT owner_id,contrato_id,versao,itens FROM garantias139.estado LOOP
  PERFORM garantias139.validar(x.itens);
  IF NOT EXISTS(SELECT 1 FROM garantias139.journal j WHERE j.owner_id=x.owner_id AND j.contrato_id=x.contrato_id AND
   ((x.versao=0 AND j.tipo='criar' AND j.itens_iniciais=x.itens) OR
   (j.tipo='editar' AND j.request->'garantias'=x.itens AND (j.request->>'versaoEsperada')::bigint+1=x.versao AND
    j.resultado=jsonb_build_object('ownerId',x.owner_id,'contratoId',x.contrato_id,'versao',x.versao,'garantias',x.itens))) LIMIT 1)
  THEN RAISE EXCEPTION '139 estado/journal divergente' USING ERRCODE='55000'; END IF;
 END LOOP;
END $$;
-- Perfil autoritativo de perfilSegura108: zero linhas=gestor; uma admin/gerente=gestor;
-- uma koletor exige atribuição exata. Nunca filtrar ativo para ocultar ambiguidade/NULL.
CREATE FUNCTION garantias139.perfil(uid integer,bloquear boolean) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='1500ms' AS $$
DECLARE ks jsonb; k integer;
BEGIN
 IF uid IS NULL OR uid<=0 THEN RAISE EXCEPTION '139 indisponível' USING ERRCODE='42501'; END IF;
 -- SHARE também impede phantom no caso zero linhas; NOWAIT recusa disputa, sem fallback.
 -- Na criação/recovery só ocorre DEPOIS do core, preservando seus locks conta/cliente/K.
 IF bloquear THEN LOCK TABLE public.koletores IN SHARE MODE NOWAIT; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.id),'[]'::jsonb) INTO ks
 FROM (SELECT id,perfil FROM public.koletores WHERE user_id=uid ORDER BY id LIMIT 2) x LIMIT 1;
 IF jsonb_array_length(ks)>1 OR (jsonb_array_length(ks)=1 AND
    coalesce(ks->0->>'perfil','') NOT IN('admin','gerente','koletor'))
 THEN RAISE EXCEPTION '139 indisponível' USING ERRCODE='42501'; END IF;
 IF ks->0->>'perfil'='koletor' THEN
  k:=(ks->0->>'id')::integer;
  IF k IS NULL OR k<=0 THEN RAISE EXCEPTION '139 indisponível' USING ERRCODE='42501'; END IF;
  RETURN k;
 END IF;
 RETURN NULL; -- Somente zero linhas ou uma admin/gerente comprovada.
END $$;
CREATE FUNCTION garantias139.autorizar(uid integer,escrita boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='1500ms' AS $$
BEGIN
 PERFORM garantias139.verificar();
 IF uid IS NULL OR uid<=0 THEN RAISE EXCEPTION '139 indisponível' USING ERRCODE='42501'; END IF;
 IF escrita THEN PERFORM pg_advisory_xact_lock(139139,uid); END IF;
 PERFORM 1 FROM public.users WHERE id=uid AND role::text IN('user','admin') LIMIT 1 FOR SHARE NOWAIT;
 IF NOT FOUND THEN RAISE EXCEPTION '139 indisponível' USING ERRCODE='42501'; END IF;
 PERFORM garantias139.perfil(uid,false); -- Pré-check sem antecipar locks financeiros do core.
END $$;
CREATE FUNCTION garantias139.contrato(uid integer,cid integer,bloquear boolean DEFAULT true) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE kid integer;
BEGIN
 IF uid IS NULL OR uid<=0 OR cid IS NULL OR cid<=0 THEN RAISE EXCEPTION '139 indisponível' USING ERRCODE='42501'; END IF;
 kid:=garantias139.perfil(uid,bloquear);
 IF bloquear THEN
  PERFORM 1 FROM public.contratos c JOIN public.clientes cli ON cli.id=c.cliente_id
  WHERE c.id=cid AND c.user_id=uid AND cli.user_id=uid AND (kid IS NULL OR c.koletor_id=kid)
  LIMIT 1 FOR SHARE OF c,cli NOWAIT;
 ELSE
  -- Replay preflight sem lock de parent antes da barreira/ordem antiga; rechecado com lock após core.
  PERFORM 1 FROM public.contratos c JOIN public.clientes cli ON cli.id=c.cliente_id
  WHERE c.id=cid AND c.user_id=uid AND cli.user_id=uid AND (kid IS NULL OR c.koletor_id=kid) LIMIT 1;
 END IF;
 IF NOT FOUND THEN RAISE EXCEPTION '139 indisponível' USING ERRCODE='42501'; END IF;
END $$;
CREATE FUNCTION garantias139.ler(uid integer,cid integer) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT jsonb_build_object('ownerId',uid,'contratoId',cid,'versao',coalesce((SELECT versao FROM garantias139.estado WHERE owner_id=uid AND contrato_id=cid LIMIT 1),0),'garantias',coalesce((SELECT itens FROM garantias139.estado WHERE owner_id=uid AND contrato_id=cid LIMIT 1),'[]'::jsonb));
$$;
CREATE FUNCTION public.rpc_estado_garantias139(p_user_id integer,p_contrato_id integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='1500ms' AS $$
BEGIN
 PERFORM garantias139.autorizar(p_user_id,false); PERFORM garantias139.contrato(p_user_id,p_contrato_id);
 RETURN garantias139.ler(p_user_id,p_contrato_id);
END $$;
CREATE FUNCTION public.rpc_criar_garantias139(
 p_user_id integer,p_chave_idempotencia uuid,p_cliente_id integer,p_conta_caixa_id integer,p_modalidade text,p_tipo_taxa text,
 p_valor_principal numeric,p_taxa_juros numeric,p_numero_parcelas integer,p_data_inicio date,p_data_desembolso date,p_vencimentos date[],
 p_descricao text,p_observacoes text,p_multa_atraso numeric,p_juros_mora_diario numeric,p_garantias jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE j garantias139.journal%ROWTYPE;r jsonb;cid integer;req jsonb;has_j boolean;
BEGIN
 PERFORM garantias139.autorizar(p_user_id,true);
 PERFORM garantias139.validar(p_garantias);
 IF jsonb_array_length(p_garantias)=0 OR p_chave_idempotencia IS NULL THEN RAISE EXCEPTION '139 wrapper exige garantias e chave' USING ERRCODE='22023'; END IF;
 -- Mesma barreira/fence autoritativa do core, reentrante; nunca trancar pais financeiros antes do core.
 PERFORM public.multimodal_barreira(p_user_id,'multimodal_criar',p_chave_idempotencia,true);
 SELECT * INTO j FROM garantias139.journal WHERE owner_id=p_user_id AND chave=p_chave_idempotencia LIMIT 1;
 has_j:=FOUND;
 IF has_j AND (j.tipo<>'criar' OR j.itens_iniciais IS DISTINCT FROM p_garantias OR j.itens_hash IS DISTINCT FROM garantias139.hash(p_garantias))
 THEN RAISE EXCEPTION '139 UUID divergente' USING ERRCODE='23505'; END IF;
 IF has_j THEN PERFORM garantias139.contrato(p_user_id,j.contrato_id,false); END IF;
 -- EXATAMENTE os 16 argumentos antigos, inalterados, mesma transação; resultado antigo byte-exato.
 r:=public.rpc_criar_emprestimo_multimodal(p_user_id,p_chave_idempotencia,p_cliente_id,p_conta_caixa_id,p_modalidade,p_tipo_taxa,
 p_valor_principal,p_taxa_juros,p_numero_parcelas,p_data_inicio,p_data_desembolso,p_vencimentos,p_descricao,p_observacoes,p_multa_atraso,p_juros_mora_diario);
 cid:=(r->>'id')::integer;
 PERFORM garantias139.contrato(p_user_id,cid);
 IF NOT EXISTS(SELECT 1 FROM public.contratos WHERE id=cid AND cliente_id=p_cliente_id AND user_id=p_user_id LIMIT 1)
 THEN RAISE EXCEPTION '139 indisponível' USING ERRCODE='42501'; END IF;
 IF has_j THEN
  IF j.contrato_id IS DISTINCT FROM cid OR (j.resultado-'repetida') IS DISTINCT FROM (r-'repetida') THEN RAISE EXCEPTION '139 bridge divergente' USING ERRCODE='23505'; END IF;
  RETURN r; -- Nunca resetar estado após uma edição.
 END IF;
 IF r->'repetida' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION '139 UUID financeiro antigo sem bridge' USING ERRCODE='23505'; END IF;
 req:=jsonb_build_object('garantias',p_garantias);
 INSERT INTO garantias139.estado(owner_id,contrato_id,versao,itens) VALUES(p_user_id,cid,0,p_garantias);
 INSERT INTO garantias139.journal(owner_id,chave,tipo,contrato_id,request,request_hash,itens_iniciais,itens_hash,resultado)
 VALUES(p_user_id,p_chave_idempotencia,'criar',cid,req,garantias139.hash(req),p_garantias,garantias139.hash(p_garantias),r);
 RETURN r;
END $$;
CREATE FUNCTION public.rpc_salvar_garantias139(p_user_id integer,p_contrato_id integer,p_chave uuid,p_versao_esperada integer,p_garantias jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='1500ms' AS $$
DECLARE j garantias139.journal%ROWTYPE;req jsonb;r jsonb;v integer;n integer;
BEGIN
 PERFORM garantias139.autorizar(p_user_id,true); PERFORM garantias139.contrato(p_user_id,p_contrato_id);
 PERFORM garantias139.validar(p_garantias);
 IF p_chave IS NULL OR p_versao_esperada IS NULL OR p_versao_esperada NOT BETWEEN 0 AND 2147483646 THEN RAISE EXCEPTION '139 edição inválida' USING ERRCODE='22023'; END IF;
 req:=jsonb_build_object('contratoId',p_contrato_id,'versaoEsperada',p_versao_esperada,'garantias',p_garantias);
 SELECT * INTO j FROM garantias139.journal WHERE owner_id=p_user_id AND chave=p_chave LIMIT 1;
 IF FOUND THEN
  IF j.tipo<>'editar' OR j.request IS DISTINCT FROM req THEN RAISE EXCEPTION '139 UUID divergente' USING ERRCODE='23505'; END IF;
  RETURN j.resultado;
 END IF;
 SELECT versao INTO v FROM garantias139.estado WHERE owner_id=p_user_id AND contrato_id=p_contrato_id LIMIT 1 FOR UPDATE;
 IF NOT FOUND THEN
  IF p_versao_esperada<>0 THEN RAISE EXCEPTION '139 versão concorrente' USING ERRCODE='40001'; END IF;
  INSERT INTO garantias139.estado(owner_id,contrato_id,versao,itens) VALUES(p_user_id,p_contrato_id,1,p_garantias);
 ELSE
  UPDATE garantias139.estado SET versao=versao+1,itens=p_garantias WHERE owner_id=p_user_id AND contrato_id=p_contrato_id AND versao=p_versao_esperada;
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>1 THEN RAISE EXCEPTION '139 versão concorrente' USING ERRCODE='40001'; END IF;
 END IF;
 r:=garantias139.ler(p_user_id,p_contrato_id);
 INSERT INTO garantias139.journal(owner_id,chave,tipo,contrato_id,request,request_hash,resultado) VALUES(p_user_id,p_chave,'editar',p_contrato_id,req,garantias139.hash(req),r);
 RETURN r;
END $$;
CREATE FUNCTION public.rpc_reconciliar_garantias139(p_user_id integer,p_family text,p_chave uuid,p_request jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='1500ms' AS $$
DECLARE r jsonb;j garantias139.journal%ROWTYPE;cid integer;g jsonb;
BEGIN
 PERFORM garantias139.autorizar(p_user_id,true);
 IF p_family IS DISTINCT FROM 'multimodal_criar' OR p_chave IS NULL OR p_request IS NULL OR jsonb_typeof(p_request) IS DISTINCT FROM 'object' OR octet_length(p_request::text)>170000
 THEN RAISE EXCEPTION '139 recuperação inválida' USING ERRCODE='22023'; END IF;
 g:=p_request->'garantias';PERFORM garantias139.validar(g);
 IF jsonb_array_length(g)=0 THEN RAISE EXCEPTION '139 recuperação exige garantias' USING ERRCODE='22023'; END IF;
 SELECT * INTO j FROM garantias139.journal WHERE owner_id=p_user_id AND chave=p_chave LIMIT 1;
 IF FOUND AND ((j.tipo='criar' AND j.itens_iniciais IS DISTINCT FROM g) OR (j.tipo='recuperar' AND j.request IS DISTINCT FROM p_request) OR j.tipo='editar')
 THEN RAISE EXCEPTION '139 UUID divergente' USING ERRCODE='23505'; END IF;
 IF j.tipo='criar' THEN PERFORM garantias139.contrato(p_user_id,j.contrato_id,false); END IF;
 r:=public.rpc_reconciliar_multimodal(p_user_id,p_family,p_chave,p_request-'garantias');
 IF r->>'status'='confirmed' THEN
  cid:=(r->'result'->>'id')::integer;
  PERFORM garantias139.contrato(p_user_id,cid);
  IF j.tipo IS DISTINCT FROM 'criar' OR j.owner_id IS DISTINCT FROM p_user_id OR j.chave IS DISTINCT FROM p_chave OR j.contrato_id IS DISTINCT FROM cid
   OR j.itens_iniciais IS DISTINCT FROM g OR j.itens_hash IS DISTINCT FROM garantias139.hash(g) OR j.resultado IS DISTINCT FROM r->'result'
  THEN RAISE EXCEPTION '139 criação sem bridge inicial comprovado' USING ERRCODE='23505'; END IF;
 ELSIF r->>'status'='not_executed' THEN
  PERFORM garantias139.perfil(p_user_id,true); -- Perfil estável também no fence sem contrato.
  IF j.tipo IS NOT NULL AND j.tipo<>'recuperar' THEN RAISE EXCEPTION '139 fence/bridge divergente' USING ERRCODE='23505'; END IF;
 ELSE RAISE EXCEPTION '139 evidência core desconhecida' USING ERRCODE='55000'; END IF;
 -- Apenas payload e hash externos mudam. Result/proof/fence/quote e demais campos exatos.
 r:=jsonb_set(jsonb_set(r,'{payload}',p_request),'{payloadHash}',to_jsonb(garantias139.hash(p_request)));
 IF r->>'status'='not_executed' AND j.tipo IS NULL THEN
  INSERT INTO garantias139.journal(owner_id,chave,tipo,request,request_hash,resultado) VALUES(p_user_id,p_chave,'recuperar',p_request,garantias139.hash(p_request),r);
 END IF;
 RETURN r;
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA garantias139 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_criar_garantias139(integer,uuid,integer,integer,text,text,numeric,numeric,integer,date,date,date[],text,text,numeric,numeric,jsonb),public.rpc_estado_garantias139(integer,integer),public.rpc_salvar_garantias139(integer,integer,uuid,integer,jsonb),public.rpc_reconciliar_garantias139(integer,text,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_criar_garantias139(integer,uuid,integer,integer,text,text,numeric,numeric,integer,date,date,date[],text,text,numeric,numeric,jsonb),public.rpc_estado_garantias139(integer,integer),public.rpc_salvar_garantias139(integer,integer,uuid,integer,jsonb),public.rpc_reconciliar_garantias139(integer,text,uuid,jsonb) TO service_role;
DO $cas139$
DECLARE prev jsonb; post jsonb; reduced jsonb; funcs jsonb; ids oid[]; seal jsonb;
 plan text; n integer; fin jsonb;
BEGIN
 SELECT raw37,selo37 INTO STRICT prev,seal FROM w139_install LIMIT 1;
 ids:=ARRAY[
 'public.rpc_criar_garantias139(integer,uuid,integer,integer,text,text,numeric,numeric,integer,date,date,date[],text,text,numeric,numeric,jsonb)'::regprocedure::oid,
 'public.rpc_estado_garantias139(integer,integer)'::regprocedure::oid,
 'public.rpc_salvar_garantias139(integer,integer,uuid,integer,jsonb)'::regprocedure::oid,
 'public.rpc_reconciliar_garantias139(integer,text,uuid,jsonb)'::regprocedure::oid];
 post:=pg_temp.w139_metadata37();
 SELECT jsonb_agg(value ORDER BY ord) INTO funcs
 FROM jsonb_array_elements(post->'funcoes') WITH ORDINALITY x(value,ord)
 WHERE NOT (value->>0)::oid=ANY(ids);
 reduced:=jsonb_set(post,'{funcoes}',funcs);
 IF cardinality(ids)<>4 OR reduced IS DISTINCT FROM prev
  OR (SELECT count(*) FROM jsonb_array_elements(post->'funcoes') x
      WHERE (x->>0)::oid=ANY(ids) LIMIT 1)<>4 THEN
   RAISE EXCEPTION '139 delta37 fora das quatro RPCs novas; rollback' USING ERRCODE='55000';
 END IF;
 fin:=jsonb_build_object(
 'contratos',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contratos x LIMIT 1),
 'parcelas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.parcelas x LIMIT 1),
 'contas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contas_caixa x LIMIT 1),
 'ledger',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.transacoes_caixa x LIMIT 1),
 'historico',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contrato_historico x LIMIT 1));
 IF fin IS DISTINCT FROM (SELECT financeiro FROM w139_install LIMIT 1) THEN
   RAISE EXCEPTION '139 instalação alterou dados financeiros; rollback' USING ERRCODE='55000';
 END IF;
 plan:=public.caixa37_hash(post);
 IF plan IS DISTINCT FROM public.caixa37_metadata() THEN
   RAISE EXCEPTION '139 pós-imagem37 incoerente; rollback' USING ERRCODE='55000';
 END IF;
 UPDATE public.caixa37_manifesto SET assinatura=plan WHERE id=1 AND to_jsonb(caixa37_manifesto)=seal;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION '139 CAS37 falhou; rollback' USING ERRCODE='55000'; END IF;
 INSERT INTO garantias139.instalacao(id,antes37,depois37,funcoes_novas,financeiro_hash,metadata_hash)
 VALUES(1,seal->>'assinatura',plan,to_jsonb(ids),garantias139.hash(fin),garantias139.metadata());
 IF (SELECT to_jsonb(m) FROM obrigacoes51.manifesto m WHERE id=1 LIMIT 1) IS DISTINCT FROM (SELECT selo51 FROM w139_install LIMIT 1)
 OR jsonb_build_object('users',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.users x LIMIT 1),
 'clientes',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.clientes x LIMIT 1),
 'koletores',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.koletores x LIMIT 1)) IS DISTINCT FROM (SELECT identidades FROM w139_install LIMIT 1) THEN
 RAISE EXCEPTION '139 instalação alterou identidades/selo51' USING ERRCODE='55000'; END IF;
 PERFORM public.caixa37_verificar();
 PERFORM obrigacoes51.verificar();
 PERFORM lista_controles67.verificar();
 PERFORM garantias139.verificar();
END $cas139$;

COMMIT;
