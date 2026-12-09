-- 122: autocadastro mínimo pendente, aprovação explícita pelo owner ctx.user.id.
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
    RAISE EXCEPTION '122 instalação exige owner, PG17 e Read Committed' USING ERRCODE='55000';
  END IF;
  IF to_regnamespace('autocadastro122') IS NOT NULL THEN
    RAISE EXCEPTION '122 já instalada; não adotar journal existente' USING ERRCODE='55000';
  END IF;
END
$install$;

-- Avanço de METADATA DE INSTALAÇÃO, não de prova financeira/histórico de cliente.
-- A pré-imagem tem de ser válida e o único delta público permitido são as três
-- RPCs nominais abaixo. Nenhum corpo/ACL/trigger antigo é alterado ou re-selado.
CREATE FUNCTION pg_temp.w122_metadata37() RETURNS jsonb LANGUAGE sql
SET search_path=pg_catalog,pg_temp AS $raw122$

 SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\'),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated'))));
$raw122$;
CREATE TEMP TABLE w122_install ON COMMIT DROP AS
SELECT pg_temp.w122_metadata37() AS raw37,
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
DO $pre122$ BEGIN
 PERFORM public.caixa37_verificar();
 PERFORM obrigacoes51.verificar();
 IF public.caixa37_hash((SELECT raw37 FROM w122_install LIMIT 1)) IS DISTINCT FROM
    (SELECT selo37->>'assinatura' FROM w122_install LIMIT 1) THEN
   RAISE EXCEPTION '122 pré-imagem37 desconhecida; nenhuma adoção' USING ERRCODE='55000';
 END IF;
END $pre122$;

CREATE SCHEMA autocadastro122;
REVOKE ALL ON SCHEMA autocadastro122 FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA autocadastro122 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE FUNCTION autocadastro122.hash(j jsonb) RETURNS text LANGUAGE sql IMMUTABLE STRICT SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ SELECT encode(sha256(convert_to(j::text,'UTF8')),'hex') $$;
CREATE FUNCTION autocadastro122.imutavel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ BEGIN RAISE EXCEPTION '122 imutável' USING ERRCODE='42501'; END $$;
CREATE TABLE autocadastro122.ingresso(id integer PRIMARY KEY CHECK(id=1), janela timestamptz NOT NULL, n integer NOT NULL CHECK(n BETWEEN 0 AND 1000));
INSERT INTO autocadastro122.ingresso VALUES(1,date_trunc('minute',clock_timestamp()),0);
CREATE TABLE autocadastro122.links(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id integer NOT NULL CHECK(owner_id>0), emissao_chave uuid NOT NULL,
 token_hash text NOT NULL UNIQUE CHECK(token_hash ~ '^[a-f0-9]{64}$'), emitido_em timestamptz NOT NULL DEFAULT clock_timestamp(),
 expira_em timestamptz NOT NULL DEFAULT (clock_timestamp()+interval '7 days'), revogado_em timestamptz,
 contexto_janela timestamptz NOT NULL DEFAULT date_trunc('minute',clock_timestamp()), contexto_n integer NOT NULL DEFAULT 0 CHECK(contexto_n BETWEEN 0 AND 30),
 envio_dia date NOT NULL DEFAULT (clock_timestamp() AT TIME ZONE 'UTC')::date, envio_n integer NOT NULL DEFAULT 0 CHECK(envio_n BETWEEN 0 AND 100),
 UNIQUE(owner_id,emissao_chave), UNIQUE(owner_id,id)
);
CREATE TABLE autocadastro122.solicitacoes(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id integer NOT NULL CHECK(owner_id>0), link_id uuid NOT NULL,
 chave uuid NOT NULL, payload_hash text NOT NULL CHECK(payload_hash ~ '^[a-f0-9]{64}$'),
 nome varchar(255), telefone varchar(20), email varchar(320), criado_em timestamptz NOT NULL DEFAULT clock_timestamp(),
 expira_em timestamptz NOT NULL DEFAULT (clock_timestamp()+interval '30 days'),
 estado text NOT NULL DEFAULT 'pendente' CHECK(estado IN('pendente','aprovado','rejeitado')), cliente_id integer,
 decidido_em timestamptz, UNIQUE(link_id,chave),
 FOREIGN KEY(owner_id,link_id) REFERENCES autocadastro122.links(owner_id,id),
 CHECK((estado='aprovado')=(cliente_id IS NOT NULL)), CHECK(cliente_id IS NULL OR cliente_id>0)
);
CREATE INDEX solicitacoes_owner_pending122 ON autocadastro122.solicitacoes(owner_id,estado,expira_em,id);
CREATE TABLE autocadastro122.decisoes(
 owner_id integer NOT NULL CHECK(owner_id>0), chave uuid NOT NULL, request jsonb NOT NULL, resultado jsonb NOT NULL,
 registrado_em timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY(owner_id,chave)
);
CREATE TRIGGER decisoes_imutavel BEFORE UPDATE OR DELETE ON autocadastro122.decisoes FOR EACH ROW EXECUTE FUNCTION autocadastro122.imutavel();
CREATE TRIGGER decisoes_sem_truncate BEFORE TRUNCATE ON autocadastro122.decisoes FOR EACH STATEMENT EXECUTE FUNCTION autocadastro122.imutavel();
ALTER TABLE autocadastro122.ingresso ENABLE ROW LEVEL SECURITY;
ALTER TABLE autocadastro122.links ENABLE ROW LEVEL SECURITY;
ALTER TABLE autocadastro122.solicitacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE autocadastro122.decisoes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA autocadastro122 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION autocadastro122.autorizar(uid integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION '122 isolamento' USING ERRCODE='55000'; END IF;
 IF uid IS NULL OR uid<=0 THEN RAISE EXCEPTION '122 sessão inválida' USING ERRCODE='42501'; END IF;
 -- Owner namespace common to ALL new writers. No inference from employee rows or plans.
 PERFORM pg_advisory_xact_lock(122122,uid);
 PERFORM 1 FROM public.users WHERE id=uid AND role::text IN('user','admin') LIMIT 1 FOR SHARE NOWAIT;
 IF NOT FOUND THEN RAISE EXCEPTION '122 sessão inválida' USING ERRCODE='42501'; END IF;
END $$;
CREATE FUNCTION autocadastro122.forma(j jsonb, obrigatorias text[], opcionais text[] DEFAULT ARRAY[]::text[]) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=pg_catalog,pg_temp AS $$
 SELECT coalesce(jsonb_typeof(j)='object' AND j ?& obrigatorias AND NOT EXISTS(SELECT 1 FROM jsonb_object_keys(CASE WHEN jsonb_typeof(j)='object' THEN j ELSE '{}'::jsonb END) k WHERE NOT k=ANY(obrigatorias||opcionais) LIMIT 1),false)
$$;
CREATE FUNCTION autocadastro122.payload(j jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $payload122$
DECLARE n text;t text;e text;BEGIN
 IF NOT autocadastro122.forma(j,ARRAY['nome'],ARRAY['telefone','email']) OR jsonb_typeof(j->'nome') IS DISTINCT FROM 'string'
 OR (j ? 'telefone' AND jsonb_typeof(j->'telefone') IS DISTINCT FROM 'string') OR (j ? 'email' AND jsonb_typeof(j->'email') IS DISTINCT FROM 'string') THEN RETURN NULL; END IF;
 n:=btrim(j->>'nome');t:=nullif(btrim(j->>'telefone'),'');e:=nullif(btrim(j->>'email'),'');
 IF char_length(n) NOT BETWEEN 2 AND 255 OR char_length(t)>20 OR char_length(e)>320
 OR (j->>'nome') ~ '[[:cntrl:]]' OR (j->>'telefone') ~ '[[:cntrl:]]' OR (j->>'email') ~ '[[:cntrl:]]'
 OR (t IS NOT NULL AND t !~ '^\+?[0-9 ()-]{3,20}$')
 OR (e IS NOT NULL AND e !~ $email$^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+$$email$) THEN RETURN NULL; END IF;
 RETURN jsonb_build_object('nome',n,'telefone',t,'email',e);
END $payload122$;
CREATE FUNCTION autocadastro122.link_json(l autocadastro122.links) RETURNS jsonb LANGUAGE sql STABLE SET search_path=pg_catalog,pg_temp AS $$ SELECT jsonb_build_object('id',l.id,'emissaoChave',l.emissao_chave,'expiraEm',l.expira_em,'revogadoEm',l.revogado_em) $$;

CREATE FUNCTION public.rpc_ingresso_autocadastro122() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='1500ms' AS $$
DECLARE w timestamptz:=date_trunc('minute',clock_timestamp()); n integer;BEGIN
 UPDATE autocadastro122.ingresso SET n=CASE WHEN janela=w THEN ingresso.n+1 ELSE 1 END,janela=w WHERE id=1 AND (janela<>w OR ingresso.n<1000) RETURNING ingresso.n INTO n;
 RETURN jsonb_build_object('permitido',FOUND);
END $$;

CREATE FUNCTION public.rpc_publico_autocadastro122(p_acao text,p_token_hash text,p_chave uuid,p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE l autocadastro122.links%ROWTYPE;s autocadastro122.solicitacoes%ROWTYPE;j jsonb;uid integer;n integer;
 w timestamptz:=date_trunc('minute',clock_timestamp());d date:=(clock_timestamp() AT TIME ZONE 'UTC')::date;BEGIN
 IF octet_length(coalesce(p_payload::text,''))>8192 OR p_acao IS NULL OR p_acao NOT IN('contexto','submeter') OR p_token_hash IS NULL OR p_token_hash !~ '^[a-f0-9]{64}$' THEN RETURN '{"status":"invalid"}'; END IF;
 SELECT owner_id INTO uid FROM autocadastro122.links WHERE token_hash=p_token_hash LIMIT 1;
 IF NOT FOUND THEN RETURN '{"status":"unavailable"}'; END IF;
 BEGIN PERFORM autocadastro122.autorizar(uid); EXCEPTION WHEN insufficient_privilege THEN RETURN '{"status":"unavailable"}'; END;
 SELECT * INTO l FROM autocadastro122.links WHERE token_hash=p_token_hash AND owner_id=uid LIMIT 1 FOR UPDATE;
 IF NOT FOUND OR l.revogado_em IS NOT NULL OR l.expira_em<=clock_timestamp() THEN RETURN '{"status":"unavailable"}'; END IF;
 IF l.contexto_janela=w AND l.contexto_n>=30 THEN RETURN '{"status":"limited"}'; END IF;
 UPDATE autocadastro122.links SET contexto_janela=w,contexto_n=CASE WHEN contexto_janela=w THEN contexto_n+1 ELSE 1 END WHERE id=l.id;
 IF p_acao='contexto' THEN
  IF p_chave IS NOT NULL OR p_payload IS NOT NULL THEN RETURN '{"status":"invalid"}'; END IF;
  RETURN '{"status":"ready"}';
 END IF;
 j:=autocadastro122.payload(p_payload);
 IF p_chave IS NULL OR j IS NULL THEN RETURN '{"status":"invalid"}'; END IF;
 SELECT * INTO s FROM autocadastro122.solicitacoes WHERE link_id=l.id AND chave=p_chave LIMIT 1 FOR UPDATE;
 IF FOUND THEN
  IF s.payload_hash IS DISTINCT FROM autocadastro122.hash(j) THEN RETURN '{"status":"conflict"}'; END IF;
  RETURN '{"status":"received"}';
 END IF;
 IF l.envio_dia=d AND l.envio_n>=100 THEN RETURN '{"status":"limited"}'; END IF;
 SELECT count(*) INTO n FROM (SELECT id FROM autocadastro122.solicitacoes WHERE owner_id=uid AND estado='pendente' AND expira_em>clock_timestamp() LIMIT 500) x LIMIT 1;
 IF n>=500 THEN RETURN '{"status":"limited"}'; END IF;
 INSERT INTO autocadastro122.solicitacoes(owner_id,link_id,chave,payload_hash,nome,telefone,email)
 VALUES(uid,l.id,p_chave,autocadastro122.hash(j),j->>'nome',j->>'telefone',j->>'email');
 UPDATE autocadastro122.links SET envio_dia=d,envio_n=CASE WHEN envio_dia=d THEN envio_n+1 ELSE 1 END WHERE id=l.id;
 RETURN '{"status":"received"}';
END $$;

CREATE FUNCTION public.rpc_privado_autocadastro122(p_user_id integer,p_pedido jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE uid integer:=p_user_id;a text;k uuid;lid uuid;sid uuid;act text;l autocadastro122.links%ROWTYPE;
 s autocadastro122.solicitacoes%ROWTYPE;prior autocadastro122.decisoes%ROWTYPE;req jsonb;r jsonb;rows jsonb;n integer;off integer;cid integer;BEGIN
 PERFORM autocadastro122.autorizar(uid);
 IF p_pedido IS NULL OR octet_length(p_pedido::text)>8192 THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
 a:=p_pedido->>'acao';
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
  UPDATE autocadastro122.links SET revogado_em=coalesce(revogado_em,clock_timestamp()) WHERE id=lid AND owner_id=uid;
  RETURN jsonb_build_object('ownerId',uid,'status','revoked','linkId',lid);
 ELSIF a='pendentes' THEN
  IF NOT autocadastro122.forma(p_pedido,ARRAY['acao','offset']) OR jsonb_typeof(p_pedido->'offset') IS DISTINCT FROM 'number' OR (p_pedido->>'offset') !~ '^[0-9]{1,3}$' THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
  off:=(p_pedido->>'offset')::integer; IF off>500 THEN RAISE EXCEPTION '122 paginação' USING ERRCODE='22023'; END IF;
  -- Bounded on-demand PII expiry. Common lock order owner -> link -> request.
  FOR l IN SELECT * FROM autocadastro122.links x WHERE owner_id=uid AND EXISTS(SELECT 1 FROM autocadastro122.solicitacoes q WHERE q.link_id=x.id AND q.owner_id=uid AND q.expira_em<=clock_timestamp() AND q.nome IS NOT NULL LIMIT 1) ORDER BY id LIMIT 10 FOR UPDATE LOOP
   FOR s IN SELECT * FROM autocadastro122.solicitacoes WHERE owner_id=uid AND link_id=l.id AND expira_em<=clock_timestamp() AND nome IS NOT NULL ORDER BY id LIMIT 100 FOR UPDATE LOOP
    UPDATE autocadastro122.solicitacoes SET nome=NULL,telefone=NULL,email=NULL WHERE id=s.id;
   END LOOP;
  END LOOP;
  SELECT count(*) INTO n FROM (SELECT id FROM autocadastro122.solicitacoes WHERE owner_id=uid AND estado='pendente' AND expira_em>clock_timestamp() LIMIT 500) x LIMIT 1;
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id,'linkId',x.link_id,'nome',x.nome,'telefone',x.telefone,'email',x.email,'expiraEm',x.expira_em) ORDER BY x.criado_em,x.id),'[]'::jsonb) INTO rows
  FROM (SELECT id,link_id,nome,telefone,email,expira_em,criado_em FROM autocadastro122.solicitacoes WHERE owner_id=uid AND estado='pendente' AND expira_em>clock_timestamp() ORDER BY criado_em,id LIMIT 25 OFFSET off) x LIMIT 1;
  RETURN jsonb_build_object('ownerId',uid,'status','pending','offset',off,'total',n,'solicitacoes',rows);
 ELSIF a='recuperar' THEN
  IF NOT autocadastro122.forma(p_pedido,ARRAY['acao','chave','tipo']) OR jsonb_typeof(p_pedido->'chave') IS DISTINCT FROM 'string' OR coalesce(p_pedido->>'tipo','') NOT IN('emissao','decisao') THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
  k:=(p_pedido->>'chave')::uuid;
  IF p_pedido->>'tipo'='emissao' THEN
   SELECT * INTO l FROM autocadastro122.links WHERE owner_id=uid AND emissao_chave=k LIMIT 1;
   IF FOUND THEN RETURN jsonb_build_object('ownerId',uid,'status','issued','link',autocadastro122.link_json(l)); END IF;
  ELSE
   SELECT * INTO prior FROM autocadastro122.decisoes WHERE owner_id=uid AND chave=k LIMIT 1;
   IF FOUND THEN RETURN jsonb_build_object('ownerId',uid,'status','confirmed','result',prior.resultado); END IF;
  END IF;
  RETURN jsonb_build_object('ownerId',uid,'status','not_found');
 ELSIF a='decidir' THEN
  req:=p_pedido->'intent';
  IF NOT autocadastro122.forma(p_pedido,ARRAY['acao','intent']) OR NOT autocadastro122.forma(req,ARRAY['chave','solicitacaoId','acao']) OR jsonb_typeof(req->'chave') IS DISTINCT FROM 'string' OR jsonb_typeof(req->'solicitacaoId') IS DISTINCT FROM 'string' OR coalesce(req->>'acao','') NOT IN('aprovar','rejeitar') THEN RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023'; END IF;
  k:=(req->>'chave')::uuid;sid:=(req->>'solicitacaoId')::uuid;act:=req->>'acao';
  SELECT * INTO prior FROM autocadastro122.decisoes WHERE owner_id=uid AND chave=k LIMIT 1;
  IF FOUND THEN
   IF prior.request IS DISTINCT FROM req THEN RAISE EXCEPTION '122 conflito de chave' USING ERRCODE='23505'; END IF;
   RETURN jsonb_build_object('ownerId',uid,'status','confirmed','result',prior.resultado);
  END IF;
  SELECT link_id INTO lid FROM autocadastro122.solicitacoes WHERE owner_id=uid AND id=sid LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION '122 indisponível' USING ERRCODE='42501'; END IF;
  SELECT * INTO l FROM autocadastro122.links WHERE owner_id=uid AND id=lid LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '122 indisponível' USING ERRCODE='42501'; END IF;
  SELECT * INTO s FROM autocadastro122.solicitacoes WHERE owner_id=uid AND id=sid AND link_id=lid LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION '122 indisponível' USING ERRCODE='42501'; END IF;
  IF s.estado='pendente' THEN
   IF act='aprovar' AND (l.revogado_em IS NOT NULL OR s.expira_em<=clock_timestamp() OR s.nome IS NULL) THEN RAISE EXCEPTION '122 pendência indisponível' USING ERRCODE='23514'; END IF;
   IF act='aprovar' THEN
    -- Explicit allowlist only. Legacy INSERT triggers remain enabled and authoritative.
    INSERT INTO public.clientes(user_id,nome,telefone,email) VALUES(uid,s.nome,s.telefone,s.email) RETURNING id INTO cid;
    IF cid IS NULL OR cid<=0 THEN RAISE EXCEPTION '122 cliente sem confirmação' USING ERRCODE='23514'; END IF;
   END IF;
   UPDATE autocadastro122.solicitacoes SET estado=CASE WHEN act='aprovar' THEN 'aprovado' ELSE 'rejeitado' END,cliente_id=cid,decidido_em=clock_timestamp(),nome=NULL,telefone=NULL,email=NULL WHERE id=sid AND owner_id=uid AND estado='pendente' RETURNING * INTO s;
   IF NOT FOUND THEN RAISE EXCEPTION '122 concorrência' USING ERRCODE='40001'; END IF;
  END IF;
  -- A request already decided by ANOTHER key yields its historical result, never another INSERT.
  r:=jsonb_build_object('solicitacaoId',sid,'estado',s.estado,'clienteId',s.cliente_id);
  INSERT INTO autocadastro122.decisoes(owner_id,chave,request,resultado) VALUES(uid,k,req,r);
  RETURN jsonb_build_object('ownerId',uid,'status','confirmed','result',r);
 END IF;
 RAISE EXCEPTION '122 pedido inválido' USING ERRCODE='22023';
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA autocadastro122 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_ingresso_autocadastro122(),public.rpc_publico_autocadastro122(text,text,uuid,jsonb),public.rpc_privado_autocadastro122(integer,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_ingresso_autocadastro122(),public.rpc_publico_autocadastro122(text,text,uuid,jsonb),public.rpc_privado_autocadastro122(integer,jsonb) TO service_role;

-- Testemunho imutável da única transição técnica da instalação. Só CAS37, depois
-- de reconstruir a pré-imagem completa removendo EXATAMENTE as três novas RPCs.
CREATE TABLE autocadastro122.instalacao (
 id integer PRIMARY KEY CHECK(id=1), antes37 text NOT NULL, depois37 text NOT NULL,
 funcoes_novas jsonb NOT NULL, financeiro_hash text NOT NULL,
 registrado_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE autocadastro122.instalacao ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON autocadastro122.instalacao FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER instalacao_imutavel BEFORE UPDATE OR DELETE ON autocadastro122.instalacao
FOR EACH ROW EXECUTE FUNCTION autocadastro122.imutavel();
CREATE TRIGGER instalacao_sem_truncate BEFORE TRUNCATE ON autocadastro122.instalacao
FOR EACH STATEMENT EXECUTE FUNCTION autocadastro122.imutavel();
DO $cas122$
DECLARE prev jsonb; post jsonb; reduced jsonb; funcs jsonb; ids oid[]; seal jsonb;
 plan text; n integer; fin jsonb;
BEGIN
 SELECT raw37,selo37 INTO STRICT prev,seal FROM w122_install LIMIT 1;
 ids:=ARRAY[
 'public.rpc_ingresso_autocadastro122()'::regprocedure::oid,
 'public.rpc_publico_autocadastro122(text,text,uuid,jsonb)'::regprocedure::oid,
 'public.rpc_privado_autocadastro122(integer,jsonb)'::regprocedure::oid];
 post:=pg_temp.w122_metadata37();
 SELECT jsonb_agg(value ORDER BY ord) INTO funcs
 FROM jsonb_array_elements(post->'funcoes') WITH ORDINALITY x(value,ord)
 WHERE NOT (value->>0)::oid=ANY(ids);
 reduced:=jsonb_set(post,'{funcoes}',funcs);
 IF cardinality(ids)<>3 OR reduced IS DISTINCT FROM prev
  OR (SELECT count(*) FROM jsonb_array_elements(post->'funcoes') x
      WHERE (x->>0)::oid=ANY(ids) LIMIT 1)<>3 THEN
   RAISE EXCEPTION '122 delta37 fora das três RPCs novas; rollback' USING ERRCODE='55000';
 END IF;
 fin:=jsonb_build_object(
 'contratos',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contratos x LIMIT 1),
 'parcelas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.parcelas x LIMIT 1),
 'contas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contas_caixa x LIMIT 1),
 'ledger',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.transacoes_caixa x LIMIT 1),
 'historico',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contrato_historico x LIMIT 1));
 IF fin IS DISTINCT FROM (SELECT financeiro FROM w122_install LIMIT 1) THEN
   RAISE EXCEPTION '122 instalação alterou dados financeiros; rollback' USING ERRCODE='55000';
 END IF;
 plan:=public.caixa37_hash(post);
 IF plan IS DISTINCT FROM public.caixa37_metadata() THEN
   RAISE EXCEPTION '122 pós-imagem37 incoerente; rollback' USING ERRCODE='55000';
 END IF;
 UPDATE public.caixa37_manifesto SET assinatura=plan WHERE id=1 AND to_jsonb(caixa37_manifesto)=seal;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION '122 CAS37 falhou; rollback' USING ERRCODE='55000'; END IF;
 INSERT INTO autocadastro122.instalacao(id,antes37,depois37,funcoes_novas,financeiro_hash)
 VALUES(1,seal->>'assinatura',plan,to_jsonb(ids),autocadastro122.hash(fin));
 IF (SELECT to_jsonb(m) FROM obrigacoes51.manifesto m WHERE id=1 LIMIT 1) IS DISTINCT FROM (SELECT selo51 FROM w122_install LIMIT 1)
 OR jsonb_build_object('users',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.users x LIMIT 1),
 'clientes',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.clientes x LIMIT 1),
 'koletores',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.koletores x LIMIT 1)) IS DISTINCT FROM (SELECT identidades FROM w122_install LIMIT 1) THEN
 RAISE EXCEPTION '122 instalação alterou identidades/selo51' USING ERRCODE='55000'; END IF;
 PERFORM public.caixa37_verificar();
 PERFORM obrigacoes51.verificar();
END $cas122$;

COMMIT;
