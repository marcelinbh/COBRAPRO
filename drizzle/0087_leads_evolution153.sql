-- SQL153 / base9495286be4c7a6e16d17b7b51081a2445f61a1af.
-- CONTRATO153-REV01 SHA256 5288edde8dda2da9fc238a0a1c40b8b1638bc3690b7889d847d6d4301176f0be.
-- CANDIDATO AUTORAL NÃO EXECUTADO. PG17/UTF8/read committed, one-shot.
-- Não contém provider, scheduler, fila automática, writer financeiro ou DML151/152/122.
-- Backend autentica sessão humana fresh e instance->owner; sessionScope NÃO é cookie.
-- A fronteira COMMIT->rede é real: não existe exactly-once do provider neste protocolo.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL TimeZone='UTC';
SET LOCAL lock_timeout='1500ms';
DO $context153$
BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')::integer/10000<>17
 OR current_setting('server_encoding')<>'UTF8'
 OR current_setting('transaction_isolation')<>'read committed'
 OR to_regnamespace('leads_evolution153') IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_proc WHERE proname IN('rpc_leads_evolution153_comando','rpc_leads_evolution153_consultar','rpc_leads_evolution153_historico','rpc_leads_evolution153_recibo') LIMIT 1)
 OR to_regprocedure('leads151.autorizar(integer,bigint)') IS NULL
 OR to_regprocedure('leads_bridge152.preambulo(integer,bigint,boolean,text,uuid)') IS NULL
 OR to_regclass('leads151.leads') IS NULL OR to_regclass('leads_bridge152.vinculos') IS NULL
 OR to_regclass('leads_bridge152.journal') IS NULL OR to_regclass('public.whatsapp_outbox') IS NULL
 THEN RAISE EXCEPTION '153 contexto/base/one-shot incompatível' USING ERRCODE='55000'; END IF;
 IF (SELECT count(*) FROM pg_roles WHERE rolname IN('postgres','service_role','anon','authenticated') LIMIT 1)<>4
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('service_role','anon','authenticated') AND (rolsuper OR rolcreaterole OR rolcanlogin) LIMIT 1)
 OR pg_has_role('anon','service_role','USAGE') OR pg_has_role('authenticated','service_role','USAGE')
 OR pg_has_role('service_role','postgres','USAGE')
 THEN RAISE EXCEPTION '153 roles incompatíveis' USING ERRCODE='55000'; END IF;
END $context153$;
CREATE FUNCTION pg_temp.w153_37() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w151$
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
CREATE FUNCTION pg_temp.w153_60() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w151$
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
CREATE FUNCTION pg_temp.w153_oldwhole() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $old153$
 SELECT coalesce(jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid),'[]'::jsonb)
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname NOT LIKE 'pg\_%' ESCAPE '\' AND n.nspname NOT IN('information_schema','leads_evolution153')
 AND p.prokind IN('f','p','w') AND NOT(p.pronamespace='public'::regnamespace AND p.proname IN('rpc_leads_evolution153_comando','rpc_leads_evolution153_consultar','rpc_leads_evolution153_historico','rpc_leads_evolution153_recibo')) LIMIT 1
$old153$;
REVOKE ALL ON FUNCTION pg_temp.w153_37(),pg_temp.w153_60(),pg_temp.w153_oldwhole() FROM PUBLIC,anon,authenticated,service_role;
-- Instalação apenas. Locks excluem mudanças simultâneas de catálogo/manifesto.
LOCK TABLE public.users IN SHARE ROW EXCLUSIVE MODE NOWAIT;
LOCK TABLE public.caixa37_manifesto,emprestimos_lista60.manifesto IN ACCESS EXCLUSIVE MODE NOWAIT;
CREATE TEMP TABLE witness153 ON COMMIT DROP AS SELECT pg_temp.w153_37() raw37,pg_temp.w153_60() raw60,pg_temp.w153_oldwhole() oldwhole,
 (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) seal37,
 (SELECT to_jsonb(m) FROM emprestimos_lista60.manifesto m WHERE id=1 LIMIT 1) seal60 LIMIT 1;
REVOKE ALL ON TABLE pg_temp.witness153 FROM PUBLIC,anon,authenticated,service_role;
DO $preimage153$ BEGIN
 IF (SELECT seal37 IS NULL OR seal60 IS NULL OR public.caixa37_hash(raw37) IS DISTINCT FROM seal37->>'assinatura'
 OR public.caixa37_hash(raw37) IS DISTINCT FROM public.caixa37_metadata()
 OR public.caixa37_hash(raw60) IS DISTINCT FROM seal60->>'assinatura'
 OR public.caixa37_hash(raw60) IS DISTINCT FROM emprestimos_lista60.metadata() FROM pg_temp.witness153 LIMIT 1)
 THEN RAISE EXCEPTION '153 pré-imagem37/60 desconhecida; rollback sem adoção' USING ERRCODE='55000';END IF;
 PERFORM public.caixa37_verificar();PERFORM emprestimos_lista60.verificar();
END $preimage153$;
CREATE SCHEMA leads_evolution153 AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA leads_evolution153 FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA leads_evolution153 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA leads_evolution153 REVOKE ALL ON TABLES FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE leads_evolution153.intencoes(
 owner_id integer NOT NULL CONSTRAINT intencoes_c01153 CHECK(owner_id>0) CONSTRAINT intencoes_owner153 REFERENCES public.users(id),
 request_id uuid NOT NULL,generation bigint NOT NULL CONSTRAINT intencoes_c02153 CHECK(generation BETWEEN 0 AND 9007199254740991),
 session_scope text NOT NULL CONSTRAINT intencoes_c03153 CHECK(session_scope ~ '^[a-f0-9]{64}$'),lead_id uuid NOT NULL,
 versao_esperada integer NOT NULL CONSTRAINT intencoes_c04153 CHECK(versao_esperada BETWEEN 1 AND 2147483646),
 pedido_hash text NOT NULL CONSTRAINT intencoes_c05153 CHECK(pedido_hash ~ '^[a-f0-9]{64}$'),
 texto_hash text NOT NULL CONSTRAINT intencoes_c06153 CHECK(texto_hash ~ '^[a-f0-9]{64}$'),
 destino_hash text NOT NULL CONSTRAINT intencoes_c07153 CHECK(destino_hash ~ '^[a-f0-9]{64}$'),
 fonte_hash text NOT NULL CONSTRAINT intencoes_c08153 CHECK(fonte_hash ~ '^[a-f0-9]{64}$'),
 solicitacao_id uuid,versao_fonte integer CONSTRAINT intencoes_c09153 CHECK(versao_fonte>0),
 preparo_id uuid NOT NULL UNIQUE,criado_em timestamptz NOT NULL,expira_em timestamptz NOT NULL,
 estado text NOT NULL CONSTRAINT intencoes_c10153 CHECK(estado IN('preparado','enviando','nao_solicitado','desconhecido','aceito_evolution','entregue','lido','cancelado','recusado')),
 motivo text CONSTRAINT intencoes_c11153 CHECK(motivo IN('sem_whatsapp_privado','lead_indisponivel','versao_alterada','decisao_pendente','destino_alterado','preparo_expirado','lease_expirado','envio_bloqueado','provider_indisponivel','revalidacao_recusada','falha_antes_post','resultado_incerto','provider_sem_id','provider_colisao','cancelado_pelo_usuario')),
 attempt_id uuid,lease_ate timestamptz,fronteira_solicitada boolean NOT NULL DEFAULT false,
 fronteira_em timestamptz,finalizado_em timestamptz,disposition text CONSTRAINT intencoes_c12153 CHECK(disposition IN('aceito','nao_solicitado','incerto')),
 provider_message_id text CONSTRAINT intencoes_c13153 CHECK(char_length(provider_message_id) BETWEEN 1 AND 256 AND provider_message_id !~ '[\x01-\x20\x7F]'),
 atualizado_em timestamptz NOT NULL,revisao bigint NOT NULL CONSTRAINT intencoes_c14153 CHECK(revisao>0),
 finalizacao_hash text CONSTRAINT intencoes_c15153 CHECK(finalizacao_hash ~ '^[a-f0-9]{64}$'),
 CONSTRAINT intencoes_c16153 PRIMARY KEY(owner_id,request_id),CONSTRAINT intencoes_c17153 UNIQUE(owner_id,generation,request_id),
 CONSTRAINT intencoes_lead153 FOREIGN KEY(owner_id,generation,lead_id) REFERENCES leads151.leads(user_id,generation,id),
 CONSTRAINT intencoes_fonte153 FOREIGN KEY(owner_id,generation,solicitacao_id) REFERENCES leads_bridge152.vinculos(owner_id,generation,solicitacao_id),
 CONSTRAINT intencoes_c18153 CHECK((solicitacao_id IS NULL)=(versao_fonte IS NULL)),
 CONSTRAINT intencoes_c19153 CHECK(expira_em=criado_em+interval '10 minutes' AND atualizado_em>=criado_em),
 CONSTRAINT intencoes_c20153 CHECK((attempt_id IS NULL)=(lease_ate IS NULL)),
 CONSTRAINT intencoes_c21153 CHECK((fronteira_em IS NOT NULL)=fronteira_solicitada),
 CONSTRAINT intencoes_c22153 CHECK(NOT fronteira_solicitada OR attempt_id IS NOT NULL),
 CONSTRAINT intencoes_c23153 CHECK(estado<>'enviando' OR (attempt_id IS NOT NULL AND finalizado_em IS NULL)),
 CONSTRAINT intencoes_c24153 CHECK(estado<>'nao_solicitado' OR (NOT fronteira_solicitada AND disposition='nao_solicitado' AND finalizado_em IS NOT NULL)),
 CONSTRAINT intencoes_c25153 CHECK(estado NOT IN('aceito_evolution','entregue','lido') OR (fronteira_solicitada AND disposition='aceito' AND provider_message_id IS NOT NULL AND finalizado_em IS NOT NULL)),
 CONSTRAINT intencoes_c26153 CHECK(estado NOT IN('cancelado','recusado') OR NOT fronteira_solicitada),
 CONSTRAINT intencoes_c27153 CHECK(provider_message_id IS NULL OR fronteira_solicitada)
);
-- Não inclui sessão/UUID/versão: uma intenção incerta não pode ser contornada.
CREATE INDEX intencoes_semantica153 ON leads_evolution153.intencoes(owner_id,generation,lead_id,texto_hash,destino_hash);
CREATE UNIQUE INDEX intencoes_provider153 ON leads_evolution153.intencoes(provider_message_id) WHERE provider_message_id IS NOT NULL;
CREATE INDEX intencoes_historico153 ON leads_evolution153.intencoes(owner_id,generation,lead_id,criado_em DESC,request_id DESC);
CREATE TABLE leads_evolution153.eventos(
 id uuid CONSTRAINT eventos_c01153 PRIMARY KEY DEFAULT gen_random_uuid(),owner_id integer NOT NULL,generation bigint NOT NULL,
 request_id uuid NOT NULL,revisao bigint NOT NULL CONSTRAINT eventos_c02153 CHECK(revisao>0),instante timestamptz NOT NULL,
 estado text NOT NULL CONSTRAINT eventos_c03153 CHECK(estado IN('preparado','enviando','nao_solicitado','desconhecido','aceito_evolution','entregue','lido','cancelado','recusado')),
 attempt_id uuid,fronteira_solicitada boolean NOT NULL,
 CONSTRAINT eventos_c04153 UNIQUE(owner_id,generation,request_id,revisao),
 CONSTRAINT eventos_intencao153 FOREIGN KEY(owner_id,generation,request_id) REFERENCES leads_evolution153.intencoes(owner_id,generation,request_id)
);
CREATE TABLE leads_evolution153.recibos(
 owner_id integer NOT NULL CONSTRAINT recibos_c01153 CHECK(owner_id>0) CONSTRAINT recibos_owner153 REFERENCES public.users(id),
 generation bigint NOT NULL CONSTRAINT recibos_c02153 CHECK(generation BETWEEN 0 AND 9007199254740991),
 provider_message_id text NOT NULL CONSTRAINT recibos_c03153 CHECK(char_length(provider_message_id) BETWEEN 1 AND 256 AND provider_message_id !~ '[\x01-\x20\x7F]'),
 nivel smallint NOT NULL CONSTRAINT recibos_c04153 CHECK(nivel BETWEEN 1 AND 3),request_id uuid,
 criado_em timestamptz NOT NULL,atualizado_em timestamptz NOT NULL CONSTRAINT recibos_c05153 CHECK(atualizado_em>=criado_em),
 CONSTRAINT recibos_c06153 PRIMARY KEY(owner_id,generation,provider_message_id),CONSTRAINT recibos_c07153 UNIQUE(provider_message_id),
 CONSTRAINT recibos_intencao153 FOREIGN KEY(owner_id,generation,request_id) REFERENCES leads_evolution153.intencoes(owner_id,generation,request_id)
);
CREATE INDEX recibos_orfaos153 ON leads_evolution153.recibos(owner_id) WHERE request_id IS NULL;

CREATE FUNCTION leads_evolution153.imutavel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN RAISE EXCEPTION '153 exclusão/histórico imutável' USING ERRCODE='42501'; END $$;
CREATE FUNCTION leads_evolution153.guardar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 IF NEW.solicitacao_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM leads_bridge152.vinculos v WHERE v.owner_id=NEW.owner_id AND v.generation=NEW.generation AND v.solicitacao_id=NEW.solicitacao_id AND v.lead_id=NEW.lead_id AND v.versao_fonte>=NEW.versao_fonte LIMIT 1) THEN RAISE EXCEPTION '153 fonte/lead divergente' USING ERRCODE='23514';END IF;
 IF TG_OP='UPDATE' THEN
  IF ROW(NEW.owner_id,NEW.request_id,NEW.generation,NEW.session_scope,NEW.lead_id,NEW.versao_esperada,NEW.pedido_hash,NEW.texto_hash,NEW.destino_hash,NEW.fonte_hash,NEW.solicitacao_id,NEW.versao_fonte,NEW.preparo_id,NEW.criado_em,NEW.expira_em)
   IS DISTINCT FROM ROW(OLD.owner_id,OLD.request_id,OLD.generation,OLD.session_scope,OLD.lead_id,OLD.versao_esperada,OLD.pedido_hash,OLD.texto_hash,OLD.destino_hash,OLD.fonte_hash,OLD.solicitacao_id,OLD.versao_fonte,OLD.preparo_id,OLD.criado_em,OLD.expira_em)
  OR NEW.revisao<>OLD.revisao+1 OR NEW.atualizado_em<OLD.atualizado_em
  OR (OLD.fronteira_solicitada AND (NOT NEW.fronteira_solicitada OR NEW.attempt_id IS DISTINCT FROM OLD.attempt_id OR NEW.fronteira_em IS DISTINCT FROM OLD.fronteira_em))
  OR (OLD.provider_message_id IS NOT NULL AND NEW.provider_message_id IS DISTINCT FROM OLD.provider_message_id)
  OR (OLD.finalizacao_hash IS NOT NULL AND NEW.finalizacao_hash IS DISTINCT FROM OLD.finalizacao_hash AND NOT(OLD.estado='nao_solicitado' AND NOT OLD.fronteira_solicitada AND NEW.estado='enviando' AND NEW.attempt_id IS DISTINCT FROM OLD.attempt_id AND NEW.finalizacao_hash IS NULL))
  OR (OLD.estado='lido' AND NEW.estado<>'lido') OR (OLD.estado='entregue' AND NEW.estado NOT IN('entregue','lido'))
  OR (OLD.estado='aceito_evolution' AND NEW.estado NOT IN('aceito_evolution','entregue','lido'))
  OR (OLD.estado IN('cancelado','recusado') AND NEW.estado<>OLD.estado)
  OR (OLD.estado='desconhecido' AND NEW.estado NOT IN('desconhecido','aceito_evolution','entregue','lido'))
  OR (NEW.attempt_id IS DISTINCT FROM OLD.attempt_id AND NOT(OLD.estado IN('preparado','nao_solicitado') AND NOT OLD.fronteira_solicitada AND NEW.estado='enviando' AND NEW.atualizado_em<OLD.expira_em))
  OR (OLD.estado='enviando' AND NEW.estado NOT IN('enviando','nao_solicitado','desconhecido','aceito_evolution','entregue','lido','recusado'))
  THEN RAISE EXCEPTION '153 identidade/transição inválida' USING ERRCODE='23514'; END IF;
 ELSE
  IF NEW.revisao<>1 OR NEW.attempt_id IS NOT NULL OR NEW.fronteira_solicitada OR NEW.estado NOT IN('preparado','recusado')
  THEN RAISE EXCEPTION '153 criação inválida' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION leads_evolution153.journal() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 INSERT INTO leads_evolution153.eventos(owner_id,generation,request_id,revisao,instante,estado,attempt_id,fronteira_solicitada)
 VALUES(NEW.owner_id,NEW.generation,NEW.request_id,NEW.revisao,NEW.atualizado_em,NEW.estado,NEW.attempt_id,NEW.fronteira_solicitada);
 RETURN NULL;
END $$;
CREATE FUNCTION leads_evolution153.completo() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM leads_evolution153.eventos e WHERE e.owner_id=NEW.owner_id AND e.generation=NEW.generation AND e.request_id=NEW.request_id AND e.revisao=NEW.revisao AND e.instante=NEW.atualizado_em AND e.estado=NEW.estado AND e.attempt_id IS NOT DISTINCT FROM NEW.attempt_id AND e.fronteira_solicitada=NEW.fronteira_solicitada LIMIT 1)
 THEN RAISE EXCEPTION '153 intenção sem evento atômico' USING ERRCODE='23514'; END IF;
 RETURN NULL;
END $$;
CREATE FUNCTION leads_evolution153.guardar_recibo() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 IF TG_OP='UPDATE' AND (ROW(NEW.owner_id,NEW.generation,NEW.provider_message_id,NEW.criado_em) IS DISTINCT FROM ROW(OLD.owner_id,OLD.generation,OLD.provider_message_id,OLD.criado_em)
 OR NEW.nivel<OLD.nivel OR NEW.atualizado_em<OLD.atualizado_em OR (OLD.request_id IS NOT NULL AND NEW.request_id IS DISTINCT FROM OLD.request_id))
 THEN RAISE EXCEPTION '153 recibo regressivo/divergente' USING ERRCODE='23514'; END IF;
 IF NEW.request_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM leads_evolution153.intencoes i WHERE i.owner_id=NEW.owner_id AND i.generation=NEW.generation AND i.request_id=NEW.request_id AND i.provider_message_id=NEW.provider_message_id AND i.fronteira_solicitada LIMIT 1)
 THEN RAISE EXCEPTION '153 recibo sem vínculo exato' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER intencoes_guard153 BEFORE INSERT OR UPDATE ON leads_evolution153.intencoes FOR EACH ROW EXECUTE FUNCTION leads_evolution153.guardar();
CREATE TRIGGER intencoes_journal153 AFTER INSERT OR UPDATE ON leads_evolution153.intencoes FOR EACH ROW EXECUTE FUNCTION leads_evolution153.journal();
CREATE CONSTRAINT TRIGGER intencoes_completo153 AFTER INSERT OR UPDATE ON leads_evolution153.intencoes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION leads_evolution153.completo();
CREATE TRIGGER intencoes_delete153 BEFORE DELETE ON leads_evolution153.intencoes FOR EACH ROW EXECUTE FUNCTION leads_evolution153.imutavel();
CREATE TRIGGER intencoes_truncate153 BEFORE TRUNCATE ON leads_evolution153.intencoes FOR EACH STATEMENT EXECUTE FUNCTION leads_evolution153.imutavel();
CREATE TRIGGER eventos_immutable153 BEFORE UPDATE OR DELETE ON leads_evolution153.eventos FOR EACH ROW EXECUTE FUNCTION leads_evolution153.imutavel();
CREATE TRIGGER eventos_truncate153 BEFORE TRUNCATE ON leads_evolution153.eventos FOR EACH STATEMENT EXECUTE FUNCTION leads_evolution153.imutavel();
CREATE TRIGGER recibos_guard153 BEFORE INSERT OR UPDATE ON leads_evolution153.recibos FOR EACH ROW EXECUTE FUNCTION leads_evolution153.guardar_recibo();
CREATE TRIGGER recibos_delete153 BEFORE DELETE ON leads_evolution153.recibos FOR EACH ROW EXECUTE FUNCTION leads_evolution153.imutavel();
CREATE TRIGGER recibos_truncate153 BEFORE TRUNCATE ON leads_evolution153.recibos FOR EACH STATEMENT EXECUTE FUNCTION leads_evolution153.imutavel();
CREATE FUNCTION leads_evolution153.completo_recibo() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 IF NEW.request_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM leads_evolution153.intencoes i WHERE i.owner_id=NEW.owner_id AND i.generation=NEW.generation AND i.request_id=NEW.request_id AND i.provider_message_id=NEW.provider_message_id AND i.disposition='aceito' AND i.fronteira_solicitada AND (CASE i.estado WHEN 'lido' THEN 3 WHEN 'entregue' THEN 2 WHEN 'aceito_evolution' THEN 1 ELSE 0 END)>=NEW.nivel LIMIT 1)
 THEN RAISE EXCEPTION '153 associação/nível de recibo inconsistente' USING ERRCODE='23514';END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER recibos_completo153 AFTER INSERT OR UPDATE ON leads_evolution153.recibos DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION leads_evolution153.completo_recibo();
ALTER TABLE leads_evolution153.intencoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads_evolution153.intencoes NO FORCE ROW LEVEL SECURITY;
ALTER TABLE leads_evolution153.eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads_evolution153.eventos NO FORCE ROW LEVEL SECURITY;
ALTER TABLE leads_evolution153.recibos ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads_evolution153.recibos NO FORCE ROW LEVEL SECURITY;
-- Zero policies + NO FORCE: somente o owner confiável postgres contorna RLS nas SECURITY DEFINER; anon/authenticated/service_role sem DML nem USAGE, quatro RPCs só service_role.
REVOKE ALL ON ALL TABLES IN SCHEMA leads_evolution153 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION leads_evolution153.escopo(o bigint,g bigint,s text) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 IF o IS NULL OR o NOT BETWEEN 1 AND 2147483647 OR s IS NULL OR s !~ '^[a-f0-9]{64}$'
 THEN RAISE EXCEPTION '153 escopo inválido' USING ERRCODE='42501'; END IF;
 PERFORM leads151.autorizar(o::integer,g);
END $$;
CREATE FUNCTION leads_evolution153.preambulo(o bigint,g bigint,s text) RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 PERFORM leads_evolution153.escopo(o,g,s);
 -- Helpers152 existentes, sem redefinição: owner122->owner151->config/users/perfil.
 PERFORM leads_bridge152.preambulo(o::integer,g,true,'leads152',NULL);
 PERFORM pg_advisory_xact_lock(153153,o::integer);
 PERFORM leads_evolution153.escopo(o,g,s);
END $$;
CREATE FUNCTION leads_evolution153.texto(t jsonb) RETURNS text LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE x text;u integer;
BEGIN
 PERFORM leads151.exigir(jsonb_typeof(t)='string','texto153 inválido');x:=t#>>'{}';
 -- Comprimento UTF16 do JS: suplementares contam duas unidades, antes de trim.
 u:=char_length(x)+char_length(regexp_replace(x,U&'[^\+010000-\+10FFFF]','','g'));
 PERFORM leads151.exigir(u BETWEEN 1 AND 4000 AND x !~ '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]','texto153 inválido');
 x:=btrim(x,U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF');
 PERFORM leads151.exigir(char_length(x)>0,'texto153 vazio');RETURN x;
END $$;
CREATE FUNCTION leads_evolution153.pedido(o bigint,g bigint,q jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE lid uuid;v bigint;t text;h text;
BEGIN
 PERFORM leads151.chaves(q,ARRAY['leadId','versaoEsperada','texto']);
 lid:=leads151.uuid(q->'leadId');v:=leads151.inteiro(q->'versaoEsperada',1,2147483646);t:=leads_evolution153.texto(q->'texto');
 h:=encode(sha256(convert_to('leads_evolution153_v1'||chr(10)||o::text||chr(10)||g::text||chr(10)||lid::text||chr(10)||v::text||chr(10)||t,'UTF8')),'hex');
 RETURN jsonb_build_object('leadId',lid,'versaoEsperada',v,'pedidoHash',h,'textoHash',encode(sha256(convert_to(t,'UTF8')),'hex'));
END $$;
CREATE FUNCTION leads_evolution153.validar(q jsonb) RETURNS text LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE a text;ks text[];
BEGIN
 a:=q->>'acao';ks:=CASE a
 WHEN 'preparar' THEN ARRAY['acao','requestId','pedido']
 WHEN 'reivindicar' THEN ARRAY['acao','requestId','pedido','preparoId']
 WHEN 'fronteira' THEN ARRAY['acao','requestId','pedido','preparoId','attemptId']
 WHEN 'finalizar' THEN ARRAY['acao','requestId','pedido','preparoId','attemptId','disposition','messageId','motivo'] END;
 PERFORM leads151.exigir(ks IS NOT NULL AND jsonb_typeof(q->'acao')='string','ação153 inválida');PERFORM leads151.chaves(q,ks);
 PERFORM leads151.uuid(q->'requestId');
 IF a<>'preparar' THEN PERFORM leads151.uuid(q->'preparoId');END IF;
 IF a IN('fronteira','finalizar') THEN PERFORM leads151.uuid(q->'attemptId');END IF;
 IF a='finalizar' THEN
  PERFORM leads151.exigir(q->'disposition' IN('"aceito"'::jsonb,'"nao_solicitado"'::jsonb,'"incerto"'::jsonb),'disposition153 inválida');
  PERFORM leads151.exigir(q->'messageId'='null'::jsonb OR (jsonb_typeof(q->'messageId')='string' AND char_length(q->>'messageId') BETWEEN 1 AND 256 AND q->>'messageId' !~ '[\x01-\x20\x7F]'),'messageId153 inválido');
  PERFORM leads151.exigir(q->'motivo'='null'::jsonb OR q->'motivo' IN('"provider_indisponivel"'::jsonb,'"revalidacao_recusada"'::jsonb,'"falha_antes_post"'::jsonb,'"resultado_incerto"'::jsonb,'"provider_sem_id"'::jsonb,'"cancelado_pelo_usuario"'::jsonb),'motivo153 inválido');
  PERFORM leads151.exigir((q->>'disposition'='aceito' AND q->'messageId'<>'null'::jsonb AND q->'motivo'='null'::jsonb) OR (q->>'disposition'<>'aceito' AND q->'messageId'='null'::jsonb),'prova153 inválida');
 END IF;
 RETURN a;
END $$;
-- Fonte exclusivamente privada151. Nenhuma seleção de telefone/email/nome públicos122.
CREATE FUNCTION leads_evolution153.fonte(o integer,g bigint,lid uuid,vexp integer) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE r leads151.leads%ROWTYPE;v leads_bridge152.vinculos%ROWTYPE;sid uuid;linkid uuid;se text;le_rev timestamptz;
 sc timestamptz;sx timestamptz;sd timestamptz;sem_nome boolean;ef text;ref text;tel text;fh text;
BEGIN
 SELECT * INTO r FROM leads151.leads WHERE user_id=o AND generation=g AND id=lid LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION '153 lead não encontrado' USING ERRCODE='P0002'; END IF;
 IF r.estado<>'aberto' OR r.cliente_id IS NOT NULL THEN RETURN jsonb_build_object('ok',false,'motivo','lead_indisponivel');END IF;
 IF r.versao<>vexp THEN RETURN jsonb_build_object('ok',false,'motivo','versao_alterada');END IF;
 IF char_length(r.nome) NOT BETWEEN 2 AND 255 OR (r.origem='autocadastro' AND r.nome='Autocadastro pendente') THEN RETURN jsonb_build_object('ok',false,'motivo','decisao_pendente');END IF;
 SELECT * INTO v FROM leads_bridge152.vinculos WHERE owner_id=o AND generation=g AND lead_id=lid LIMIT 1;
 IF r.origem='autocadastro' THEN
  IF NOT FOUND THEN RAISE EXCEPTION '153 vínculo152 ausente' USING ERRCODE='55000';END IF;
  SELECT s.link_id,s.estado,s.criado_em,s.expira_em,s.decidido_em,(s.nome IS NULL) INTO linkid,se,sc,sx,sd,sem_nome FROM autocadastro122.solicitacoes s WHERE s.owner_id=o AND s.id=v.solicitacao_id LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION '153 fonte152 ausente' USING ERRCODE='55000';END IF;
  SELECT l.revogado_em INTO le_rev FROM autocadastro122.links l WHERE l.owner_id=o AND l.id=linkid LIMIT 1;
  IF NOT FOUND OR sc IS DISTINCT FROM v.criado_em_fonte OR sx IS DISTINCT FROM v.expira_em_fonte THEN RAISE EXCEPTION '153 proveniência152 divergente' USING ERRCODE='55000';END IF;
  ef:=CASE WHEN se<>'pendente' THEN se WHEN le_rev IS NOT NULL THEN 'revogado' WHEN clock_timestamp()>=sx OR sem_nome THEN 'expirado' ELSE 'pendente' END;
  ref:=CASE ef WHEN 'aprovado' THEN leads151.iso(sd) WHEN 'rejeitado' THEN leads151.iso(sd) WHEN 'revogado' THEN leads151.iso(le_rev) WHEN 'expirado' THEN leads151.iso(sx) END;
  -- Pendência pública não autoriza envio. Continuidade deve ter sido decidida152.
  IF ef IN('pendente','aprovado') OR ef IS DISTINCT FROM v.estado_observado OR v.decisao_necessaria
  OR v.decisao_continuidade IS DISTINCT FROM 'continuar_privado' OR v.cliente_canonico122_id IS NOT NULL OR v.cliente_continuidade_id IS NOT NULL
  OR NOT EXISTS(SELECT 1 FROM leads_bridge152.journal j WHERE j.owner_id=o AND j.generation=g AND j.solicitacao_id=v.solicitacao_id AND j.lead_id=lid AND j.classe='ocorrencia' AND j.tipo_origem=ef AND j.referencia_fonte=ref LIMIT 1)
  OR NOT EXISTS(SELECT 1 FROM leads_bridge152.journal j WHERE j.owner_id=o AND j.generation=g AND j.solicitacao_id=v.solicitacao_id AND j.lead_id=lid AND j.classe='ocorrencia' AND j.tipo_origem='continuidade_decidida' AND j.referencia_fonte=v.versao_fonte::text AND j.decisao_continuidade='continuar_privado' AND NOT j.decisao_necessaria LIMIT 1)
  THEN RETURN jsonb_build_object('ok',false,'motivo','decisao_pendente');END IF;
  sid:=v.solicitacao_id;fh:=encode(sha256(convert_to('autocadastro/'||sid||'/'||v.versao_fonte||'/'||ef||'/'||ref||'/continuar_privado','UTF8')),'hex');
 ELSE
  IF FOUND OR r.origem NOT IN('manual','outra') THEN RAISE EXCEPTION '153 origem/vínculo divergente' USING ERRCODE='55000';END IF;
  fh:=encode(sha256(convert_to(r.origem,'UTF8')),'hex');
 END IF;
 tel:=leads151.digitos(r.whatsapp);
 IF length(tel) IN(10,11) THEN tel:='55'||tel;END IF;
 IF r.whatsapp IS NULL OR r.whatsapp !~ '^[+0-9[:space:]().-]+$' OR tel !~ '^55[1-9][0-9][0-9]{8,9}$' THEN RETURN jsonb_build_object('ok',false,'motivo','sem_whatsapp_privado');END IF;
 RETURN jsonb_build_object('ok',true,'motivo',NULL,'destino',tel,'destinoHash',encode(sha256(convert_to(tel,'UTF8')),'hex'),'fonteHash',fh,'solicitacaoId',sid,'versaoFonte',CASE WHEN sid IS NOT NULL THEN v.versao_fonte ELSE NULL END);
END $$;
CREATE FUNCTION leads_evolution153.travar_fonte(o integer,g bigint,lid uuid) RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE sid uuid;lk uuid;
BEGIN
 SELECT solicitacao_id INTO sid FROM leads_bridge152.vinculos WHERE owner_id=o AND generation=g AND lead_id=lid LIMIT 1;
 IF sid IS NOT NULL THEN
  SELECT link_id INTO lk FROM autocadastro122.solicitacoes WHERE owner_id=o AND id=sid LIMIT 1;
  PERFORM 1 FROM autocadastro122.links WHERE owner_id=o AND id=lk LIMIT 1 FOR SHARE NOWAIT;
  PERFORM 1 FROM autocadastro122.solicitacoes WHERE owner_id=o AND id=sid AND link_id=lk LIMIT 1 FOR SHARE NOWAIT;
  PERFORM 1 FROM leads_bridge152.vinculos WHERE owner_id=o AND generation=g AND solicitacao_id=sid AND lead_id=lid LIMIT 1 FOR SHARE NOWAIT;
 END IF;
 PERFORM 1 FROM leads151.leads WHERE user_id=o AND generation=g AND id=lid LIMIT 1 FOR SHARE NOWAIT;
 IF NOT FOUND THEN RAISE EXCEPTION '153 lead não encontrado' USING ERRCODE='P0002';END IF;
END $$;
CREATE FUNCTION leads_evolution153.estado(i leads_evolution153.intencoes) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT CASE WHEN i.estado='enviando' AND i.lease_ate<=statement_timestamp() THEN 'desconhecido'
 WHEN i.estado IN('preparado','nao_solicitado') AND i.expira_em<=statement_timestamp() THEN 'recusado' ELSE i.estado END LIMIT 1
$$;
CREATE FUNCTION leads_evolution153.resultado(i leads_evolution153.intencoes,s text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT jsonb_build_object('versao','leads_evolution153_v1','ownerId',i.owner_id,'generation',i.generation,'sessionScope',s,'requestId',i.request_id,'pedidoHash',i.pedido_hash,'leadId',i.lead_id,'estado',leads_evolution153.estado(i),'preparoId',i.preparo_id,'messageId',i.provider_message_id,'instante',leads151.iso(i.criado_em),'motivo',CASE WHEN i.estado='enviando' AND i.lease_ate<=statement_timestamp() THEN 'lease_expirado' WHEN i.estado IN('preparado','nao_solicitado') AND i.expira_em<=statement_timestamp() THEN 'preparo_expirado' ELSE i.motivo END) LIMIT 1
$$;
CREATE FUNCTION leads_evolution153.preparacao(i leads_evolution153.intencoes,s text,f jsonb) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT jsonb_build_object('versao','leads_evolution153_v1','ownerId',i.owner_id,'generation',i.generation,'sessionScope',s,'requestId',i.request_id,'pedidoHash',i.pedido_hash,'leadId',i.lead_id,'versaoEsperada',i.versao_esperada,'preparoId',i.preparo_id,'expiraEm',leads151.iso(i.expira_em),'destinoMascarado',CASE WHEN leads_evolution153.estado(i)='preparado' AND f->'ok'='true'::jsonb THEN '+55 •••••• '||right(f->>'destino',4) ELSE NULL END,'estado',CASE WHEN leads_evolution153.estado(i)='preparado' AND f->'ok'='true'::jsonb THEN 'preparado' ELSE 'recusado' END,'motivo',CASE WHEN i.expira_em<=statement_timestamp() THEN 'preparo_expirado' WHEN f->'ok'<>'true'::jsonb THEN f->>'motivo' WHEN i.estado<>'preparado' THEN coalesce(i.motivo,'envio_bloqueado') ELSE i.motivo END) LIMIT 1
$$;
-- Colisão global conservadora entre famílias/owners/generations; não toca legado.
CREATE FUNCTION leads_evolution153.colisao(o integer,g bigint,m text,r uuid DEFAULT NULL) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT EXISTS(SELECT 1 FROM public.whatsapp_outbox w WHERE w.provider_message_id=m LIMIT 1)
 OR EXISTS(SELECT 1 FROM leads_evolution153.intencoes i WHERE i.provider_message_id=m AND (i.owner_id<>o OR i.generation<>g OR i.request_id IS DISTINCT FROM r) LIMIT 1)
 OR EXISTS(SELECT 1 FROM leads_evolution153.recibos x WHERE x.provider_message_id=m AND (x.owner_id<>o OR x.generation<>g OR (x.request_id IS NOT NULL AND x.request_id IS DISTINCT FROM r)) LIMIT 1) LIMIT 1
$$;

CREATE FUNCTION public.rpc_leads_evolution153_comando(p_owner bigint,p_generation bigint,p_session text,p_request jsonb) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE a text;pk jsonb;f jsonb;i leads_evolution153.intencoes%ROWTYPE;rc leads_evolution153.recibos%ROWTYPE;
 rid uuid;lid uuid;prep uuid;att uuid;vexp integer;t timestamptz;ok boolean;cl boolean:=false;dest text;
 blocked boolean;st text;mot text;disp text;m text;n smallint;had boolean;fh text;
BEGIN
 a:=leads_evolution153.validar(p_request);PERFORM leads_evolution153.preambulo(p_owner,p_generation,p_session);
 pk:=leads_evolution153.pedido(p_owner,p_generation,p_request->'pedido');rid:=leads151.uuid(p_request->'requestId');lid:=(pk->>'leadId')::uuid;vexp:=(pk->>'versaoEsperada')::integer;
 PERFORM leads_evolution153.travar_fonte(p_owner::integer,p_generation,lid);
 f:=leads_evolution153.fonte(p_owner::integer,p_generation,lid,vexp);
 SELECT * INTO i FROM leads_evolution153.intencoes WHERE owner_id=p_owner AND request_id=rid LIMIT 1 FOR UPDATE;had:=FOUND;
 IF had AND (i.generation<>p_generation OR i.lead_id<>lid OR i.versao_esperada<>vexp OR i.pedido_hash IS DISTINCT FROM pk->>'pedidoHash' OR i.texto_hash IS DISTINCT FROM pk->>'textoHash')
 THEN RAISE EXCEPTION '153 UUID/pedido/geração conflitante' USING ERRCODE='23505';END IF;
 -- Mesmo preparar não transfere posse de intenção entre sessões; consultar/historico sim.
 IF had AND i.session_scope IS DISTINCT FROM p_session THEN RAISE EXCEPTION '153 intenção pertence a outra sessão' USING ERRCODE='42501';END IF;
 IF a='preparar' THEN
  IF had THEN
   IF f->'ok'='true'::jsonb AND (i.destino_hash IS DISTINCT FROM f->>'destinoHash' OR i.fonte_hash IS DISTINCT FROM f->>'fonteHash') THEN f:=jsonb_build_object('ok',false,'motivo','destino_alterado');END IF;
   RETURN leads_evolution153.preparacao(i,p_session,f);
  END IF;
  t:=clock_timestamp();ok:=f->'ok'='true'::jsonb;
  blocked:=ok AND EXISTS(SELECT 1 FROM leads_evolution153.intencoes x WHERE x.owner_id=p_owner AND x.generation=p_generation AND x.lead_id=lid AND x.texto_hash=pk->>'textoHash' AND x.destino_hash=f->>'destinoHash' AND (x.fronteira_solicitada OR x.estado IN('enviando','desconhecido','aceito_evolution','entregue','lido')) LIMIT 1);
  INSERT INTO leads_evolution153.intencoes(owner_id,request_id,generation,session_scope,lead_id,versao_esperada,pedido_hash,texto_hash,destino_hash,fonte_hash,solicitacao_id,versao_fonte,preparo_id,criado_em,expira_em,estado,motivo,atualizado_em,revisao)
  VALUES(p_owner::integer,rid,p_generation,p_session,lid,vexp,pk->>'pedidoHash',pk->>'textoHash',coalesce(f->>'destinoHash',encode(sha256(convert_to('sem_destino153','UTF8')),'hex')),coalesce(f->>'fonteHash',encode(sha256(convert_to('sem_fonte153','UTF8')),'hex')),(f->>'solicitacaoId')::uuid,(f->>'versaoFonte')::integer,gen_random_uuid(),t,t+interval '10 minutes',CASE WHEN ok AND NOT blocked THEN 'preparado' ELSE 'recusado' END,CASE WHEN blocked THEN 'envio_bloqueado' ELSE f->>'motivo' END,t,1) RETURNING * INTO i;
  RETURN leads_evolution153.preparacao(i,p_session,f);
 END IF;
 IF NOT had THEN RAISE EXCEPTION '153 preparação não encontrada' USING ERRCODE='P0002';END IF;
 prep:=leads151.uuid(p_request->'preparoId');IF prep<>i.preparo_id THEN RAISE EXCEPTION '153 preparo conflitante' USING ERRCODE='23505';END IF;
 t:=clock_timestamp();ok:=f->'ok'='true'::jsonb AND i.destino_hash=f->>'destinoHash' AND i.fonte_hash=f->>'fonteHash';
 mot:=CASE WHEN f->'ok'<>'true'::jsonb THEN f->>'motivo' WHEN NOT ok THEN 'destino_alterado' END;
 IF a='reivindicar' THEN
  -- Expiração é projeção, nunca volta a preparado/nao_solicitado após um lease vencido.
  IF i.estado IN('preparado','nao_solicitado') AND NOT i.fronteira_solicitada AND t<i.expira_em THEN
   blocked:=EXISTS(SELECT 1 FROM leads_evolution153.intencoes x WHERE x.owner_id=p_owner AND x.generation=p_generation AND x.lead_id=lid AND x.request_id<>rid AND x.texto_hash=i.texto_hash AND x.destino_hash=i.destino_hash AND (x.fronteira_solicitada OR x.estado IN('enviando','desconhecido','aceito_evolution','entregue','lido')) LIMIT 1);
   IF ok AND NOT blocked THEN
    att:=gen_random_uuid();UPDATE leads_evolution153.intencoes SET estado='enviando',motivo=NULL,attempt_id=att,lease_ate=t+interval '60 seconds',finalizado_em=NULL,finalizacao_hash=NULL,disposition=NULL,atualizado_em=t,revisao=revisao+1 WHERE owner_id=p_owner AND request_id=rid AND estado IN('preparado','nao_solicitado') AND NOT fronteira_solicitada AND expira_em>t RETURNING * INTO i;
    cl:=FOUND;IF cl THEN dest:=f->>'destino';END IF;
   ELSE
    UPDATE leads_evolution153.intencoes SET estado='recusado',motivo=CASE WHEN blocked THEN 'envio_bloqueado' ELSE mot END,atualizado_em=t,revisao=revisao+1 WHERE owner_id=p_owner AND request_id=rid RETURNING * INTO i;
   END IF;
  END IF;
  RETURN jsonb_build_object('resultado',leads_evolution153.resultado(i,p_session),'claimed',cl,'attemptId',CASE WHEN cl THEN i.attempt_id ELSE NULL END,'destino',dest,'leaseAte',CASE WHEN cl THEN leads151.iso(i.lease_ate) ELSE NULL END);
 END IF;
 att:=leads151.uuid(p_request->'attemptId');IF i.attempt_id IS DISTINCT FROM att THEN RAISE EXCEPTION '153 attempt conflitante' USING ERRCODE='23505';END IF;
 IF a='fronteira' THEN
  -- Token one-use: replay após fronteira retorna false, mesmo com lease ainda válido.
  IF i.estado='enviando' AND NOT i.fronteira_solicitada AND i.finalizado_em IS NULL AND t<i.lease_ate AND t<i.expira_em THEN
   IF ok THEN
    -- Última fresh revalidação SQL, depois dos locks e imediatamente antes da marca durável.
    PERFORM leads_evolution153.escopo(p_owner,p_generation,p_session);
    f:=leads_evolution153.fonte(p_owner::integer,p_generation,lid,vexp);
    ok:=f->'ok'='true'::jsonb AND i.destino_hash=f->>'destinoHash' AND i.fonte_hash=f->>'fonteHash';
   END IF;
   IF ok AND clock_timestamp()<i.expira_em AND clock_timestamp()<i.lease_ate THEN
    UPDATE leads_evolution153.intencoes SET fronteira_solicitada=true,fronteira_em=clock_timestamp(),atualizado_em=clock_timestamp(),revisao=revisao+1 WHERE owner_id=p_owner AND request_id=rid AND attempt_id=att AND estado='enviando' AND NOT fronteira_solicitada AND finalizado_em IS NULL RETURNING * INTO i;
    cl:=FOUND;
   ELSE
    UPDATE leads_evolution153.intencoes SET estado='recusado',motivo=coalesce(mot,'revalidacao_recusada'),finalizado_em=t,atualizado_em=t,revisao=revisao+1 WHERE owner_id=p_owner AND request_id=rid RETURNING * INTO i;
   END IF;
  END IF;
  RETURN jsonb_build_object('autorizado',cl,'resultado',leads_evolution153.resultado(i,p_session));
 END IF;
 disp:=p_request->>'disposition';m:=p_request->>'messageId';
 fh:=encode(sha256(convert_to(jsonb_build_object('disposition',disp,'messageId',m,'motivo',p_request->>'motivo')::text,'UTF8')),'hex');
 IF i.finalizado_em IS NOT NULL THEN
  IF i.finalizacao_hash IS NULL AND i.estado='recusado' AND NOT i.fronteira_solicitada AND disp='nao_solicitado' THEN
   UPDATE leads_evolution153.intencoes SET disposition=disp,finalizacao_hash=fh,atualizado_em=greatest(t,atualizado_em),revisao=revisao+1 WHERE owner_id=p_owner AND request_id=rid AND attempt_id=att RETURNING * INTO i;
   RETURN leads_evolution153.resultado(i,p_session);
  END IF;
  IF i.finalizacao_hash IS DISTINCT FROM fh THEN RAISE EXCEPTION '153 finalização divergente' USING ERRCODE='23505';END IF;
  RETURN leads_evolution153.resultado(i,p_session);
 END IF;
 IF i.estado NOT IN('enviando','desconhecido') THEN RAISE EXCEPTION '153 finalização fora da tentativa' USING ERRCODE='23514';END IF;
 IF disp='aceito' AND NOT i.fronteira_solicitada THEN RAISE EXCEPTION '153 aceite sem fronteira' USING ERRCODE='23514';END IF;
 IF disp='nao_solicitado' AND NOT i.fronteira_solicitada AND t<i.lease_ate THEN
  IF t>=i.expira_em OR NOT ok THEN st:='recusado';mot:=CASE WHEN t>=i.expira_em THEN 'preparo_expirado' ELSE coalesce(mot,'revalidacao_recusada') END;
  ELSE st:=CASE WHEN p_request->>'motivo'='cancelado_pelo_usuario' THEN 'cancelado' ELSE 'nao_solicitado' END;mot:=coalesce(p_request->>'motivo','falha_antes_post');END IF;
 ELSIF disp='aceito' AND i.fronteira_solicitada THEN
  -- Não reenvia: finalização registra evidência da tentativa já autorizada. Mudança
  -- posterior da ficha não apaga um aceite; gates owner/perfil/generation seguem obrigatórios.
  PERFORM pg_advisory_xact_lock(hashtextextended('leads_evolution153/provider/'||m,0));
  LOCK TABLE public.whatsapp_outbox IN SHARE MODE NOWAIT;
  IF leads_evolution153.colisao(p_owner::integer,p_generation,m,rid) THEN st:='desconhecido';mot:='provider_colisao';m:=NULL;
  ELSE st:='aceito_evolution';mot:=NULL;
   SELECT * INTO rc FROM leads_evolution153.recibos WHERE owner_id=p_owner AND generation=p_generation AND provider_message_id=m LIMIT 1 FOR UPDATE;
   IF FOUND THEN st:=CASE rc.nivel WHEN 3 THEN 'lido' WHEN 2 THEN 'entregue' ELSE 'aceito_evolution' END;END IF;
  END IF;
 ELSE st:='desconhecido';mot:=CASE WHEN t>=i.lease_ate THEN 'lease_expirado' WHEN t>=i.expira_em AND NOT i.fronteira_solicitada THEN 'preparo_expirado' ELSE 'resultado_incerto' END;m:=NULL;
 END IF;
 UPDATE leads_evolution153.intencoes SET estado=st,motivo=mot,provider_message_id=m,disposition=disp,finalizado_em=t,finalizacao_hash=fh,atualizado_em=t,revisao=revisao+1 WHERE owner_id=p_owner AND request_id=rid AND attempt_id=att AND finalizado_em IS NULL RETURNING * INTO i;
 IF NOT FOUND THEN RAISE EXCEPTION '153 finalização CAS recusada' USING ERRCODE='23514';END IF;
 IF m IS NOT NULL AND rc.provider_message_id=m THEN
  UPDATE leads_evolution153.recibos SET request_id=rid,atualizado_em=greatest(t,atualizado_em) WHERE owner_id=p_owner AND generation=p_generation AND provider_message_id=m AND (request_id IS NULL OR request_id=rid);
 END IF;
 RETURN leads_evolution153.resultado(i,p_session);
END $$;

CREATE FUNCTION public.rpc_leads_evolution153_consultar(p_owner bigint,p_generation bigint,p_session text,p_request jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE pk jsonb;rid uuid;lid uuid;i leads_evolution153.intencoes%ROWTYPE;env jsonb;
BEGIN
 PERFORM leads_evolution153.escopo(p_owner,p_generation,p_session);
 PERFORM leads151.chaves(p_request,ARRAY['requestId','pedido']);rid:=leads151.uuid(p_request->'requestId');pk:=leads_evolution153.pedido(p_owner,p_generation,p_request->'pedido');lid:=(pk->>'leadId')::uuid;
 IF NOT EXISTS(SELECT 1 FROM leads151.leads l WHERE l.user_id=p_owner AND l.generation=p_generation AND l.id=lid LIMIT 1) THEN RAISE EXCEPTION '153 lead não encontrado' USING ERRCODE='P0002';END IF;
 env:=jsonb_build_object('versao','leads_evolution153_v1','ownerId',p_owner,'generation',p_generation,'sessionScope',p_session,'requestId',rid,'pedidoHash',pk->>'pedidoHash','leadId',lid);
 SELECT * INTO i FROM leads_evolution153.intencoes WHERE owner_id=p_owner AND request_id=rid LIMIT 1;
 IF NOT FOUND THEN RETURN env||jsonb_build_object('estado','ausente','resultado',NULL);END IF;
 IF i.generation<>p_generation OR i.lead_id<>lid OR i.pedido_hash IS DISTINCT FROM pk->>'pedidoHash' THEN RAISE EXCEPTION '153 UUID/pedido/geração conflitante' USING ERRCODE='23505';END IF;
 RETURN env||jsonb_build_object('estado','presente','resultado',leads_evolution153.resultado(i,p_session));
END $$;
CREATE FUNCTION public.rpc_leads_evolution153_historico(p_owner bigint,p_generation bigint,p_session text,p_request jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE lid uuid;ct timestamptz;ci uuid;it jsonb;nc jsonb;
BEGIN
 PERFORM leads_evolution153.escopo(p_owner,p_generation,p_session);PERFORM leads151.chaves(p_request,ARRAY['leadId','cursor','limite']);lid:=leads151.uuid(p_request->'leadId');PERFORM leads151.inteiro(p_request->'limite',25,25);
 IF NOT EXISTS(SELECT 1 FROM leads151.leads WHERE user_id=p_owner AND generation=p_generation AND id=lid LIMIT 1) THEN RAISE EXCEPTION '153 lead não encontrado' USING ERRCODE='P0002';END IF;
 IF p_request->'cursor'<>'null'::jsonb THEN
  PERFORM leads151.chaves(p_request->'cursor',ARRAY['instante','id']);ct:=leads151.instante(p_request->'cursor'->'instante',true);ci:=leads151.uuid(p_request->'cursor'->'id');
  IF NOT EXISTS(SELECT 1 FROM leads_evolution153.intencoes i WHERE i.owner_id=p_owner AND i.generation=p_generation AND i.lead_id=lid AND i.request_id=ci AND i.criado_em=ct LIMIT 1) THEN RAISE EXCEPTION '153 cursor não encontrado' USING ERRCODE='P0002';END IF;
 END IF;
 WITH page AS (SELECT i.*,row_number() OVER(ORDER BY i.criado_em DESC,i.request_id DESC) n FROM leads_evolution153.intencoes i WHERE i.owner_id=p_owner AND i.generation=p_generation AND i.lead_id=lid AND (ct IS NULL OR (i.criado_em,i.request_id)<(ct,ci)) ORDER BY i.criado_em DESC,i.request_id DESC LIMIT 26)
 SELECT coalesce(jsonb_agg(leads_evolution153.resultado(ROW(p.owner_id,p.request_id,p.generation,p.session_scope,p.lead_id,p.versao_esperada,p.pedido_hash,p.texto_hash,p.destino_hash,p.fonte_hash,p.solicitacao_id,p.versao_fonte,p.preparo_id,p.criado_em,p.expira_em,p.estado,p.motivo,p.attempt_id,p.lease_ate,p.fronteira_solicitada,p.fronteira_em,p.finalizado_em,p.disposition,p.provider_message_id,p.atualizado_em,p.revisao,p.finalizacao_hash)::leads_evolution153.intencoes,p_session) ORDER BY p.criado_em DESC,p.request_id DESC) FILTER(WHERE p.n<=25),'[]'::jsonb),
 CASE WHEN count(*)>25 THEN (SELECT jsonb_build_object('instante',leads151.iso(z.criado_em),'id',z.request_id) FROM page z WHERE z.n=25 LIMIT 1) ELSE NULL END INTO it,nc FROM page p LIMIT 1;
 RETURN jsonb_build_object('versao','leads_evolution153_v1','ownerId',p_owner,'generation',p_generation,'sessionScope',p_session,'leadId',lid,'itens',it,'proximoCursor',nc);
END $$;
CREATE FUNCTION public.rpc_leads_evolution153_recibo(p_owner bigint,p_generation bigint,p_message_id text,p_status text) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE i leads_evolution153.intencoes%ROWTYPE;rc leads_evolution153.recibos%ROWTYPE;n smallint;novo smallint;t timestamptz;had boolean;cont integer;st text;
BEGIN
 -- Sem sessão de navegador: backend já autenticou webhook e derivou instance->owner.
 -- Gates SQL owner/perfil/generation continuam fresh; não fabricar sessão do usuário.
 IF p_owner IS NULL OR p_owner NOT BETWEEN 1 AND 2147483647 OR p_message_id IS NULL OR (char_length(p_message_id) NOT BETWEEN 1 AND 256 OR p_message_id ~ '[\x01-\x20\x7F]') OR p_status IS NULL OR p_status NOT IN('aceito_evolution','entregue','lido') THEN RAISE EXCEPTION '153 recibo inválido' USING ERRCODE='22023';END IF;
 IF p_generation IS NULL OR p_generation NOT BETWEEN 0 AND 9007199254740991 THEN RAISE EXCEPTION '153 geração inválida' USING ERRCODE='22023';END IF;
 -- Mesma ordem122->151->153 dos comandos, sem impor perfilLeads ao legado.
 PERFORM pg_advisory_xact_lock(122122,p_owner::integer);
 PERFORM pg_advisory_xact_lock(151151,p_owner::integer);
 PERFORM pg_advisory_xact_lock(153153,p_owner::integer);
 PERFORM pg_advisory_xact_lock(hashtextextended('leads_evolution153/provider/'||p_message_id,0));
 LOCK TABLE public.whatsapp_outbox IN SHARE MODE NOWAIT;
 SELECT * INTO i FROM leads_evolution153.intencoes WHERE owner_id=p_owner AND generation=p_generation AND provider_message_id=p_message_id LIMIT 1 FOR UPDATE;had:=FOUND;
 -- ID exclusivamente legado: não criar órfão153 nem impor perfil de Leads ao
 -- caminho antigo. Autenticação, owner e geração fresh já pertencem ao dispatcher.
 -- Qualquer associação153 existente, inclusive outra empresa, nega esse atalho.
 IF NOT had AND EXISTS(SELECT 1 FROM public.whatsapp_outbox w WHERE w.user_id=p_owner AND w.provider_message_id=p_message_id LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM leads_evolution153.intencoes x WHERE x.provider_message_id=p_message_id LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM leads_evolution153.recibos x WHERE x.provider_message_id=p_message_id AND (x.owner_id<>p_owner OR x.generation<>p_generation OR x.request_id IS NOT NULL) LIMIT 1)
 THEN RETURN jsonb_build_object('tratado',false,'associado',false);END IF;
 IF leads_evolution153.colisao(p_owner::integer,p_generation,p_message_id,CASE WHEN had THEN i.request_id ELSE NULL END)
 THEN RAISE EXCEPTION '153 colisão de vínculo do provedor' USING ERRCODE='23505';END IF;
 PERFORM leads151.autorizar(p_owner::integer,p_generation);PERFORM leads_bridge152.preambulo(p_owner::integer,p_generation,true,'leads152',NULL);
 IF had AND (NOT i.fronteira_solicitada OR i.disposition IS DISTINCT FROM 'aceito' OR i.estado NOT IN('aceito_evolution','entregue','lido')) THEN RETURN jsonb_build_object('tratado',false,'associado',false);END IF;
 n:=CASE p_status WHEN 'lido' THEN 3 WHEN 'entregue' THEN 2 ELSE 1 END;t:=clock_timestamp();
 SELECT * INTO rc FROM leads_evolution153.recibos WHERE owner_id=p_owner AND generation=p_generation AND provider_message_id=p_message_id LIMIT 1 FOR UPDATE;
 IF FOUND THEN
  novo:=greatest(rc.nivel,n);UPDATE leads_evolution153.recibos SET nivel=novo,request_id=CASE WHEN had THEN i.request_id ELSE request_id END,atualizado_em=greatest(t,atualizado_em) WHERE owner_id=p_owner AND generation=p_generation AND provider_message_id=p_message_id;
 ELSE
  IF NOT had THEN
   SELECT count(*) INTO cont FROM (SELECT provider_message_id FROM leads_evolution153.recibos WHERE owner_id=p_owner AND request_id IS NULL LIMIT 256) x LIMIT 1;
   IF cont>=256 THEN RAISE EXCEPTION '153 limite de órfãos' USING ERRCODE='54000';END IF;
  END IF;
  novo:=n;INSERT INTO leads_evolution153.recibos(owner_id,generation,provider_message_id,nivel,request_id,criado_em,atualizado_em) VALUES(p_owner::integer,p_generation,p_message_id,novo,CASE WHEN had THEN i.request_id ELSE NULL END,t,t);
 END IF;
 IF had THEN
  st:=CASE greatest(novo,CASE i.estado WHEN 'lido' THEN 3 WHEN 'entregue' THEN 2 ELSE 1 END) WHEN 3 THEN 'lido' WHEN 2 THEN 'entregue' ELSE 'aceito_evolution' END;
  IF st<>i.estado THEN UPDATE leads_evolution153.intencoes SET estado=st,motivo=NULL,atualizado_em=greatest(t,atualizado_em),revisao=revisao+1 WHERE owner_id=p_owner AND generation=p_generation AND request_id=i.request_id;END IF;
 END IF;
 -- Órfão não consome ramo legado: associado:false deve preservar lookup/5xx/retry.
 RETURN jsonb_build_object('tratado',true,'associado',had);
END $$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA leads_evolution153 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL TABLES IN SCHEMA leads_evolution153 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA leads_evolution153 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_leads_evolution153_comando(bigint,bigint,text,jsonb),public.rpc_leads_evolution153_consultar(bigint,bigint,text,jsonb),public.rpc_leads_evolution153_historico(bigint,bigint,text,jsonb),public.rpc_leads_evolution153_recibo(bigint,bigint,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_leads_evolution153_comando(bigint,bigint,text,jsonb),public.rpc_leads_evolution153_consultar(bigint,bigint,text,jsonb),public.rpc_leads_evolution153_historico(bigint,bigint,text,jsonb),public.rpc_leads_evolution153_recibo(bigint,bigint,text,text) TO service_role;

-- Validar catálogo novo e fechar RI antes de CAS; sem desativar guards antigos.
SET CONSTRAINTS ALL IMMEDIATE;
DO $acl153$
DECLARE ids oid[]:=ARRAY['public.rpc_leads_evolution153_comando(bigint,bigint,text,jsonb)'::regprocedure::oid,'public.rpc_leads_evolution153_consultar(bigint,bigint,text,jsonb)'::regprocedure::oid,'public.rpc_leads_evolution153_historico(bigint,bigint,text,jsonb)'::regprocedure::oid,'public.rpc_leads_evolution153_recibo(bigint,bigint,text,text)'::regprocedure::oid];
BEGIN
 IF (SELECT count(*) FROM pg_class WHERE relnamespace='leads_evolution153'::regnamespace AND relkind IN('r','p') LIMIT 1)<>3
 OR EXISTS(SELECT 1 FROM pg_class WHERE relnamespace='leads_evolution153'::regnamespace AND relkind IN('r','p') AND (relowner<>'postgres'::regrole OR NOT relrowsecurity OR relforcerowsecurity) LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_policy WHERE polrelid IN('leads_evolution153.intencoes'::regclass,'leads_evolution153.eventos'::regclass,'leads_evolution153.recibos'::regclass) LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_namespace WHERE oid='leads_evolution153'::regnamespace AND nspowner<>'postgres'::regrole LIMIT 1)
 OR has_schema_privilege('anon','leads_evolution153','USAGE') OR has_schema_privilege('authenticated','leads_evolution153','USAGE') OR has_schema_privilege('service_role','leads_evolution153','USAGE')
 OR EXISTS(SELECT 1 FROM pg_class c,LATERAL aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a WHERE c.relnamespace='leads_evolution153'::regnamespace AND c.relkind IN('r','p') AND a.grantee<>c.relowner LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_proc p WHERE (p.pronamespace='leads_evolution153'::regnamespace OR p.oid=ANY(ids)) AND (p.proowner<>'postgres'::regrole OR NOT p.prosecdef OR NOT coalesce(p.proconfig,'{}'::text[]) @> ARRAY['search_path=pg_catalog, pg_temp']) LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.pronamespace='leads_evolution153'::regnamespace AND a.grantee<>p.proowner LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=ANY(ids) AND a.grantee<>p.proowner AND NOT(a.grantee='service_role'::regrole AND a.grantor=p.proowner AND a.privilege_type='EXECUTE' AND NOT a.is_grantable) LIMIT 1)
 OR EXISTS(SELECT 1 FROM unnest(ids) oid WHERE has_function_privilege('anon',oid,'EXECUTE') OR has_function_privilege('authenticated',oid,'EXECUTE') OR NOT has_function_privilege('service_role',oid,'EXECUTE') LIMIT 1)
 OR EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid=ANY(ids) AND (p.pronargdefaults<>0 OR p.prorettype<>'jsonb'::regtype OR p.provolatile<>CASE WHEN p.oid IN(ids[2],ids[3]) THEN 's'::"char" ELSE 'v'::"char" END OR p.proargnames IS DISTINCT FROM CASE WHEN p.oid=ids[4] THEN ARRAY['p_owner','p_generation','p_message_id','p_status'] ELSE ARRAY['p_owner','p_generation','p_session','p_request'] END) LIMIT 1)
 THEN RAISE EXCEPTION '153 owner/RLS/ACL/assinaturas divergentes' USING ERRCODE='55000';END IF;
END $acl153$;
DO $cas153$
DECLARE w record;post37 jsonb;post60 jsonb;reduced jsonb;funcs jsonb;trigs jsonb;ids oid[];tids oid[];n integer;s37 text;s60 text;
BEGIN
 SELECT * INTO STRICT w FROM pg_temp.witness153 LIMIT 1;
 ids:=ARRAY['public.rpc_leads_evolution153_comando(bigint,bigint,text,jsonb)'::regprocedure::oid,'public.rpc_leads_evolution153_consultar(bigint,bigint,text,jsonb)'::regprocedure::oid,'public.rpc_leads_evolution153_historico(bigint,bigint,text,jsonb)'::regprocedure::oid,'public.rpc_leads_evolution153_recibo(bigint,bigint,text,text)'::regprocedure::oid];
 -- Exatamente duas novas FK owner: intencoes.owner_id e recibos.owner_id -> users.id.
 IF (SELECT count(*) FROM pg_constraint k WHERE k.connamespace='leads_evolution153'::regnamespace AND k.contype='f' AND k.confrelid='public.users'::regclass LIMIT 1)<>2
 OR (SELECT count(*) FROM pg_constraint k WHERE k.connamespace='leads_evolution153'::regnamespace AND k.conname IN('intencoes_owner153','recibos_owner153') AND k.contype='f' AND k.confrelid='public.users'::regclass AND k.convalidated AND NOT k.condeferrable AND k.confupdtype='a' AND k.confdeltype='a'
 AND k.conkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=k.conrelid AND attname='owner_id' AND attnotnull LIMIT 1)]::smallint[]
 AND k.confkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid='public.users'::regclass AND attname='id' LIMIT 1)]::smallint[]
 AND (k.conname,k.conrelid) IN(('intencoes_owner153','leads_evolution153.intencoes'::regclass),('recibos_owner153','leads_evolution153.recibos'::regclass)) LIMIT 1)<>2
 THEN RAISE EXCEPTION '153 FKowner fora do plano nominal' USING ERRCODE='55000';END IF;
 SELECT array_agg(t.oid ORDER BY t.oid) INTO tids FROM pg_trigger t JOIN pg_constraint k ON k.oid=t.tgconstraint
 WHERE k.connamespace='leads_evolution153'::regnamespace AND k.conname IN('intencoes_owner153','recibos_owner153') AND k.confrelid='public.users'::regclass AND t.tgrelid='public.users'::regclass AND t.tgisinternal AND t.tgenabled='O' AND t.tgconstrrelid=k.conrelid AND t.tgfoid IN('pg_catalog."RI_FKey_noaction_del"()'::regprocedure,'pg_catalog."RI_FKey_noaction_upd"()'::regprocedure) LIMIT 1;
 IF cardinality(tids) IS DISTINCT FROM 4 THEN RAISE EXCEPTION '153 delta RIowner não é quatro triggers' USING ERRCODE='55000';END IF;
 post37:=pg_temp.w153_37();post60:=pg_temp.w153_60();
 IF (SELECT count(*) FROM jsonb_array_elements(post37->'funcoes') x WHERE (x->>0)::oid=ANY(ids) LIMIT 1)<>4
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(w.raw37->'funcoes') x WHERE (x->>0)::oid=ANY(ids) LIMIT 1)
 OR jsonb_array_length(post37->'funcoes')<>jsonb_array_length(w.raw37->'funcoes')+4
 OR (SELECT count(*) FROM jsonb_array_elements(post37->'triggers') x WHERE (x->0->>'oid')::oid=ANY(tids) LIMIT 1)<>4
 OR (SELECT count(*) FROM jsonb_array_elements(post60->'triggers') x WHERE (x->0->>'oid')::oid=ANY(tids) LIMIT 1)<>4
 THEN RAISE EXCEPTION '153 delta37/60 nominal incorreto' USING ERRCODE='55000';END IF;
 SELECT jsonb_agg(x ORDER BY ord) INTO funcs FROM jsonb_array_elements(post37->'funcoes') WITH ORDINALITY z(x,ord) WHERE NOT (x->>0)::oid=ANY(ids) LIMIT 1;
 SELECT jsonb_agg(x ORDER BY ord) INTO trigs FROM jsonb_array_elements(post37->'triggers') WITH ORDINALITY z(x,ord) WHERE NOT (x->0->>'oid')::oid=ANY(tids) LIMIT 1;
 reduced:=jsonb_set(jsonb_set(post37,'{funcoes}',funcs),'{triggers}',trigs);
 IF reduced IS DISTINCT FROM w.raw37 THEN RAISE EXCEPTION '153 deriva37 fora de quatro RPCs/quatro RIowner' USING ERRCODE='55000';END IF;
 SELECT jsonb_agg(x ORDER BY ord) INTO trigs FROM jsonb_array_elements(post60->'triggers') WITH ORDINALITY z(x,ord) WHERE NOT (x->0->>'oid')::oid=ANY(tids) LIMIT 1;
 reduced:=jsonb_set(post60,'{triggers}',trigs);
 IF reduced IS DISTINCT FROM w.raw60 OR public.caixa37_hash(post37) IS DISTINCT FROM public.caixa37_metadata() OR public.caixa37_hash(post60) IS DISTINCT FROM emprestimos_lista60.metadata() OR pg_temp.w153_oldwhole() IS DISTINCT FROM w.oldwhole
 THEN RAISE EXCEPTION '153 deriva60/oldwhole/pós-imagem; rollback' USING ERRCODE='55000';END IF;
 s37:=public.caixa37_hash(post37);s60:=public.caixa37_hash(post60);
 UPDATE public.caixa37_manifesto SET assinatura=s37 WHERE id=1 AND to_jsonb(caixa37_manifesto)=w.seal37;
 GET DIAGNOSTICS n=ROW_COUNT;IF n<>1 THEN RAISE EXCEPTION '153 CAS37 full old row falhou' USING ERRCODE='55000';END IF;
 UPDATE emprestimos_lista60.manifesto SET assinatura=s60 WHERE id=1 AND to_jsonb(manifesto)=w.seal60;
 GET DIAGNOSTICS n=ROW_COUNT;IF n<>1 THEN RAISE EXCEPTION '153 CAS60 full old row falhou' USING ERRCODE='55000';END IF;
 IF (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) IS DISTINCT FROM w.seal37||jsonb_build_object('assinatura',s37)
 OR (SELECT to_jsonb(m) FROM emprestimos_lista60.manifesto m WHERE id=1 LIMIT 1) IS DISTINCT FROM w.seal60||jsonb_build_object('assinatura',s60)
 OR pg_temp.w153_37() IS DISTINCT FROM post37 OR pg_temp.w153_60() IS DISTINCT FROM post60 OR pg_temp.w153_oldwhole() IS DISTINCT FROM w.oldwhole
 THEN RAISE EXCEPTION '153 pós-CAS nominal divergente' USING ERRCODE='55000';END IF;
 PERFORM public.caixa37_verificar();PERFORM emprestimos_lista60.verificar();
END $cas153$;
-- Nenhum ALTER/CREATE OR REPLACE de objeto legado; CASmanifestos somente instalação.
COMMIT;
