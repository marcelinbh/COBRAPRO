-- 115: reparo documental EXPLÍCITO de pai sem conta. NÃO é adesão/prova de origem.
-- Não executar automaticamente nem preencher evidência a partir das candidatas.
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
    RAISE EXCEPTION '115 instalação exige owner, PG17 e Read Committed' USING ERRCODE='55000';
  END IF;
  IF to_regnamespace('reconciliacao115') IS NOT NULL THEN
    RAISE EXCEPTION '115 já instalada; não adotar journal existente' USING ERRCODE='55000';
  END IF;
END
$install$;

-- Avanço de METADATA DE INSTALAÇÃO, não de prova financeira/histórico de cliente.
-- A pré-imagem tem de ser válida e o único delta público permitido são as cinco
-- RPCs nominais abaixo. Nenhum corpo/ACL/trigger antigo é alterado ou re-selado.
CREATE FUNCTION pg_temp.w115_metadata37() RETURNS jsonb LANGUAGE sql
SET search_path=pg_catalog,pg_temp AS $raw115$

 SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\'),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated'))));
$raw115$;
CREATE TEMP TABLE w115_install ON COMMIT DROP AS
SELECT pg_temp.w115_metadata37() AS raw37,
 (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) AS selo37,
 jsonb_build_object(
 'contratos',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contratos x LIMIT 1),
 'parcelas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.parcelas x LIMIT 1),
 'contas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contas_caixa x LIMIT 1),
 'ledger',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.transacoes_caixa x LIMIT 1),
 'historico',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contrato_historico x LIMIT 1)) AS financeiro
LIMIT 1;
DO $pre115$ BEGIN
 PERFORM public.caixa37_verificar();
 IF public.caixa37_hash((SELECT raw37 FROM w115_install LIMIT 1)) IS DISTINCT FROM
    (SELECT selo37->>'assinatura' FROM w115_install LIMIT 1) THEN
   RAISE EXCEPTION '115 pré-imagem37 desconhecida; nenhuma adoção' USING ERRCODE='55000';
 END IF;
END $pre115$;

CREATE SCHEMA reconciliacao115;
REVOKE ALL ON SCHEMA reconciliacao115 FROM PUBLIC, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA reconciliacao115 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

CREATE FUNCTION reconciliacao115.hash(j jsonb) RETURNS text
LANGUAGE sql IMMUTABLE STRICT SECURITY DEFINER SET search_path=pg_catalog,pg_temp
AS $$ SELECT pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(j::text,'UTF8')),'hex') $$;

CREATE TABLE reconciliacao115.journal (
  operation_id uuid PRIMARY KEY,
  owner_id integer NOT NULL CHECK(owner_id>0),
  chave uuid NOT NULL,
  ator_id integer NOT NULL CHECK(ator_id=owner_id),
  contrato_id integer NOT NULL CHECK(contrato_id>0),
  conta_id integer NOT NULL CHECK(conta_id>0),
  request jsonb NOT NULL,
  request_hash text NOT NULL CHECK(request_hash ~ '^[a-f0-9]{64}$'),
  estado_hash text NOT NULL CHECK(estado_hash ~ '^[a-f0-9]{64}$'),
  motivo text NOT NULL CHECK(char_length(btrim(motivo)) BETWEEN 20 AND 500),
  evidencia text NOT NULL CHECK(char_length(btrim(evidencia)) BETWEEN 20 AND 1000),
  antes jsonb NOT NULL,
  depois jsonb NOT NULL,
  resultado jsonb NOT NULL,
  registrado_em timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE(owner_id,chave),
  CHECK(request_hash=reconciliacao115.hash(request)),
  CHECK(estado_hash=reconciliacao115.hash(antes)),
  CHECK(resultado->>'status'='confirmed'),
  CHECK((resultado->>'operationId')::uuid=operation_id)
);
ALTER TABLE reconciliacao115.journal ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON reconciliacao115.journal FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION reconciliacao115.imutavel() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
  RAISE EXCEPTION '115 journal append-only' USING ERRCODE='42501';
END $$;
CREATE TRIGGER journal_imutavel BEFORE UPDATE OR DELETE ON reconciliacao115.journal
FOR EACH ROW EXECUTE FUNCTION reconciliacao115.imutavel();
CREATE TRIGGER journal_sem_truncate BEFORE TRUNCATE ON reconciliacao115.journal
FOR EACH STATEMENT EXECUTE FUNCTION reconciliacao115.imutavel();

CREATE TABLE reconciliacao115.fences (
  owner_id integer NOT NULL CHECK(owner_id>0),
  chave uuid NOT NULL,
  request jsonb NOT NULL,
  request_hash text NOT NULL CHECK(request_hash ~ '^[a-f0-9]{64}$'),
  ator_id integer NOT NULL CHECK(ator_id=owner_id),
  registrado_em timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(owner_id,chave),
  CHECK(request_hash=reconciliacao115.hash(request))
);
ALTER TABLE reconciliacao115.fences ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON reconciliacao115.fences FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER fences_imutaveis BEFORE UPDATE OR DELETE ON reconciliacao115.fences
FOR EACH ROW EXECUTE FUNCTION reconciliacao115.imutavel();
CREATE TRIGGER fences_sem_truncate BEFORE TRUNCATE ON reconciliacao115.fences
FOR EACH STATEMENT EXECUTE FUNCTION reconciliacao115.imutavel();

CREATE FUNCTION reconciliacao115.request(uid integer,cid integer,aid integer,h text,m text,e text)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
  IF cid IS NULL OR cid<=0 OR aid IS NULL OR aid<=0 OR h IS NULL OR h !~ '^[a-f0-9]{64}$'
    OR m IS NULL OR char_length(btrim(m)) NOT BETWEEN 20 AND 500 OR char_length(m)>500
    OR e IS NULL OR char_length(btrim(e)) NOT BETWEEN 20 AND 1000 OR char_length(e)>1000
    OR m ~ '[[:cntrl:]]' OR e ~ '[[:cntrl:]]' THEN
    RAISE EXCEPTION '115 ids/hash, motivo 20..500 e referência documental 20..1000 obrigatórios' USING ERRCODE='22023';
  END IF;
  RETURN jsonb_build_object('ownerId',uid,'contratoId',cid,'contaId',aid,
    'estadoHash',h,'motivo',m,'evidencia',e);
END $$;

CREATE FUNCTION reconciliacao115.autorizar(uid integer) RETURNS integer
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE perfis jsonb;
BEGIN
  IF uid IS NULL OR uid<=0 THEN
    RAISE EXCEPTION '115 sessão inválida' USING ERRCODE='22023';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM public.users u WHERE u.id=uid AND u.role::text='user' LIMIT 1) THEN
    RAISE EXCEPTION '115 responsável indisponível; ADM fora deste fluxo' USING ERRCODE='42501';
  END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(k) ORDER BY k.id),'[]'::jsonb) INTO perfis
  FROM (SELECT k.id,k.perfil FROM public.koletores k WHERE k.user_id=uid AND k.ativo ORDER BY k.id LIMIT 2) k LIMIT 1;
  IF jsonb_array_length(perfis)>1 OR
     (jsonb_array_length(perfis)=1 AND coalesce(perfis->0->>'perfil','') NOT IN('admin','gerente')) THEN
    RAISE EXCEPTION '115 perfil não gestor ou ambíguo' USING ERRCODE='42501';
  END IF;
  RETURN uid;
END $$;

-- Todas as leituras são limitadas e recusam overflow, nunca truncam uma prova.
-- Usa nomes físicos: contas_caixa.nome/ativo. to_jsonb preserva aliases legados,
-- campos desconhecidos e NULL (inclusive valor_pago), sem converter NULL em zero.
CREATE FUNCTION reconciliacao115.inspecionar(uid integer,cid integer,aid integer) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE c jsonb; ps jsonb; ts jsonb; hs jsonb; ac jsonb; cli jsonb; ks jsonb;
  own jsonb; perfis jsonb; s jsonb; candidatas jsonb; motivo text;
  protegido boolean; identidade boolean; conta_ruim boolean; divergente boolean;
  n integer; nnull integer;
BEGIN
  SELECT to_jsonb(x) INTO c FROM public.contratos x WHERE x.id=cid AND x.user_id=uid LIMIT 1;
  IF c IS NULL THEN
    RAISE EXCEPTION '115 contrato indisponível' USING ERRCODE='42501';
  END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.id),'[]'::jsonb) INTO ps
  FROM (SELECT p.* FROM public.parcelas p WHERE p.contrato_id=cid ORDER BY p.id LIMIT 1001) x LIMIT 1;
  n:=jsonb_array_length(ps);
  IF n>1000 THEN RAISE EXCEPTION '115 limite de parcelas excedido' USING ERRCODE='54000'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.id),'[]'::jsonb) INTO ts
  FROM (SELECT t.* FROM public.transacoes_caixa t
    WHERE t.contrato_id=cid OR t.parcela_id IN
      (SELECT p.id FROM public.parcelas p WHERE p.contrato_id=cid ORDER BY p.id LIMIT 1001)
    ORDER BY t.id LIMIT 5001) x LIMIT 1;
  SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.id),'[]'::jsonb) INTO hs
  FROM (SELECT h.* FROM public.contrato_historico h WHERE h.contrato_id=cid ORDER BY h.id LIMIT 5001) x LIMIT 1;
  IF jsonb_array_length(ts)>5000 OR jsonb_array_length(hs)>5000 THEN
    RAISE EXCEPTION '115 limite de eventos excedido' USING ERRCODE='54000';
  END IF;
  SELECT to_jsonb(x) INTO ac FROM public.contas_caixa x WHERE x.id=aid AND x.user_id=uid LIMIT 1;
  SELECT to_jsonb(x) INTO cli FROM public.clientes x WHERE x.id=(c->>'cliente_id')::integer AND x.user_id=uid LIMIT 1;
  SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.id),'[]'::jsonb) INTO ks FROM
    (SELECT k.id,k.user_id,k.ativo FROM public.koletores k
     WHERE k.id IN((c->>'koletor_id')::integer,(cli->>'koletor_id')::integer) ORDER BY k.id LIMIT 3) x LIMIT 1;
  SELECT jsonb_build_object('id',u.id,'role',u.role::text) INTO own FROM public.users u WHERE u.id=uid LIMIT 1;
  SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.id),'[]'::jsonb) INTO perfis FROM
    (SELECT k.id,k.user_id,k.perfil,k.ativo FROM public.koletores k WHERE k.user_id=uid AND k.ativo ORDER BY k.id LIMIT 2) x LIMIT 1;
  SELECT count(*)::integer INTO nnull FROM jsonb_array_elements(ps) p WHERE p->>'conta_caixa_id' IS NULL LIMIT 1;
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',a.id,'nome',a.nome) ORDER BY a.id),'[]'::jsonb) INTO candidatas
  FROM (SELECT a.id,a.nome FROM public.contas_caixa a WHERE a.user_id=uid AND a.ativo AND
    (EXISTS(SELECT 1 FROM jsonb_array_elements(ps) p WHERE (p->>'conta_caixa_id')::integer=a.id LIMIT 1)
     OR EXISTS(SELECT 1 FROM jsonb_array_elements(ts) t WHERE (t->>'conta_caixa_id')::integer=a.id LIMIT 1))
    ORDER BY a.id LIMIT 501) a LIMIT 1;
  IF jsonb_array_length(candidatas)>500 THEN RAISE EXCEPTION '115 limite de contas excedido' USING ERRCODE='54000'; END IF;

  protegido:=
    EXISTS(SELECT 1 FROM public.legados_estados x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.multa36_origens x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.multimodal_origens x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.emprestimos_rpc_origens x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.ciclo_estados x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.multimodal_estados x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.multa36_estados x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.reparcelamento43_estados x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.reparcelamento43_cadeia x WHERE cid IN(x.origem_id,x.sucessor_id) LIMIT 1) OR
    EXISTS(SELECT 1 FROM private47.cadeia x WHERE cid IN(x.origem_id,x.sucessor_id) LIMIT 1) OR
    EXISTS(SELECT 1 FROM obrigacoes51.encerramentos x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM obrigacoes51.cancelamentos x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM obrigacoes51.adicionais x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM obrigacoes51.arquivos x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.renovacao_provas x WHERE x.contrato_id=cid LIMIT 1) OR
    EXISTS(SELECT 1 FROM sucessores53.operacoes x WHERE x.contrato_id=cid LIMIT 1) OR
    c->>'contrato_origem_id' IS NOT NULL OR
    EXISTS(SELECT 1 FROM public.contratos x WHERE x.contrato_origem_id=cid LIMIT 1) OR
    c->>'status' IN('cancelado','renegociado') OR c->>'modalidade'='reparcelamento' OR
    EXISTS(SELECT 1 FROM jsonb_array_elements(ps) p WHERE p->>'status' IN('cancelada','cancelado','renovada')
      OR coalesce((p->>'contagem_renovacoes')::integer,0)>0 LIMIT 1) OR
    EXISTS(SELECT 1 FROM jsonb_array_elements(hs) h
      WHERE h->>'tipo' ~* '(reparcel|renov|cancel|encerr|multa|obrigac|sucess)' LIMIT 1) OR
    EXISTS(SELECT 1 FROM jsonb_array_elements(ts) t
      WHERE t->>'operacao_financeira_id' IS NOT NULL
        OR (t->>'categoria'='emprestimo_liberado' AND t->>'parcela_id' IS NULL) LIMIT 1);

  identidade:=cli IS NULL OR coalesce(cli->>'ativo','false')<>'true' OR
    EXISTS(SELECT 1 FROM jsonb_array_elements(ks) k WHERE (k->>'user_id')::integer IS DISTINCT FROM uid OR k->>'ativo' IS DISTINCT FROM 'true' LIMIT 1) OR
    ((c->>'koletor_id') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ks) k WHERE k->>'id'=c->>'koletor_id' LIMIT 1)) OR
    ((cli->>'koletor_id') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ks) k WHERE k->>'id'=cli->>'koletor_id' LIMIT 1)) OR
    -- Não adotar implicitamente um cobrador diferente, ainda que da mesma empresa.
    (cli->>'koletor_id' IS NOT NULL AND cli->>'koletor_id' IS DISTINCT FROM c->>'koletor_id') OR
    EXISTS(SELECT 1 FROM jsonb_array_elements(ps) p
      WHERE (p->>'user_id')::integer IS DISTINCT FROM uid
         OR p->>'cliente_id' IS DISTINCT FROM c->>'cliente_id'
         OR p->>'koletor_id' IS DISTINCT FROM c->>'koletor_id' LIMIT 1) OR
    EXISTS(SELECT 1 FROM jsonb_array_elements(ts) t
      WHERE (t->>'user_id')::integer IS DISTINCT FROM uid
        OR (t->>'contrato_id' IS NOT NULL AND (t->>'contrato_id')::integer<>cid)
        OR (t->>'cliente_id' IS NOT NULL AND t->>'cliente_id' IS DISTINCT FROM c->>'cliente_id')
        OR (t->>'parcela_id' IS NOT NULL AND NOT EXISTS
          (SELECT 1 FROM jsonb_array_elements(ps) p WHERE p->>'id'=t->>'parcela_id' LIMIT 1)) LIMIT 1) OR
    EXISTS(SELECT 1 FROM jsonb_array_elements(hs) h WHERE h->>'user_id' IS DISTINCT FROM uid::text LIMIT 1);

  -- Conta escolhida não pode ter referências de outro owner, mesmo fora deste pai.
  conta_ruim:=aid IS NOT NULL AND (ac IS NULL OR ac->>'ativo' IS DISTINCT FROM 'true' OR
    EXISTS(SELECT 1 FROM public.contratos x WHERE x.conta_caixa_id=aid AND x.user_id IS DISTINCT FROM uid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.parcelas x WHERE x.conta_caixa_id=aid AND x.user_id IS DISTINCT FROM uid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.contratos x LEFT JOIN public.clientes cl ON cl.id=x.cliente_id
      LEFT JOIN public.koletores k ON k.id=x.koletor_id WHERE x.conta_caixa_id=aid AND
      (cl.user_id IS DISTINCT FROM uid OR (x.koletor_id IS NOT NULL AND k.user_id IS DISTINCT FROM uid)) LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.parcelas x LEFT JOIN public.contratos co ON co.id=x.contrato_id
      LEFT JOIN public.clientes cl ON cl.id=x.cliente_id LEFT JOIN public.koletores k ON k.id=x.koletor_id
      WHERE x.conta_caixa_id=aid AND (co.user_id IS DISTINCT FROM uid OR cl.user_id IS DISTINCT FROM uid
        OR x.cliente_id IS DISTINCT FROM co.cliente_id OR x.koletor_id IS DISTINCT FROM co.koletor_id
        OR (x.koletor_id IS NOT NULL AND k.user_id IS DISTINCT FROM uid)) LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.transacoes_caixa x
      WHERE (x.conta_caixa_id=aid OR (to_jsonb(x)->>'conta_destino_id')::integer=aid)
        AND x.user_id IS DISTINCT FROM uid LIMIT 1) OR
    EXISTS(SELECT 1 FROM public.transacoes_caixa x
      LEFT JOIN public.contratos co ON co.id=x.contrato_id LEFT JOIN public.parcelas p ON p.id=x.parcela_id
      LEFT JOIN public.clientes tc ON tc.id=(to_jsonb(x)->>'cliente_id')::integer
      LEFT JOIN public.contratos pc ON pc.id=p.contrato_id
      WHERE (x.conta_caixa_id=aid OR (to_jsonb(x)->>'conta_destino_id')::integer=aid) AND
        ((x.contrato_id IS NOT NULL AND co.user_id IS DISTINCT FROM uid)
         OR (to_jsonb(x)->>'cliente_id' IS NOT NULL AND tc.user_id IS DISTINCT FROM uid)
         OR (x.parcela_id IS NOT NULL AND (p.user_id IS DISTINCT FROM uid
           OR pc.user_id IS DISTINCT FROM uid
           OR (x.contrato_id IS NOT NULL AND p.contrato_id IS DISTINCT FROM x.contrato_id)))) LIMIT 1));
  divergente:=EXISTS(SELECT 1 FROM jsonb_array_elements(ps) p WHERE p->>'conta_caixa_id' IS NOT NULL AND
       (aid IS NULL OR (p->>'conta_caixa_id')::integer<>aid) LIMIT 1) OR
    EXISTS(SELECT 1 FROM jsonb_array_elements(ts) t WHERE
       t->>'conta_caixa_id' IS NULL OR (aid IS NOT NULL AND (t->>'conta_caixa_id')::integer<>aid) LIMIT 1);
  -- Na lista (aid NULL), distinguir uma candidata coerente de vínculos múltiplos.
  IF aid IS NULL THEN
    divergente:=jsonb_array_length(candidatas)>1 OR
      EXISTS(SELECT 1 FROM jsonb_array_elements(ps) p WHERE p->>'conta_caixa_id' IS NOT NULL AND NOT EXISTS
        (SELECT 1 FROM jsonb_array_elements(candidatas) a WHERE a->>'id'=p->>'conta_caixa_id' LIMIT 1) LIMIT 1) OR
      EXISTS(SELECT 1 FROM jsonb_array_elements(ts) t WHERE NOT EXISTS
        (SELECT 1 FROM jsonb_array_elements(candidatas) a WHERE a->>'id'=t->>'conta_caixa_id' LIMIT 1) LIMIT 1);
  END IF;
  motivo:=CASE
    WHEN c->>'conta_caixa_id' IS NOT NULL THEN 'pai_ja_vinculado'
    WHEN protegido THEN 'coorte_ou_evento_protegido'
    WHEN identidade THEN 'identidade_conflitante'
    WHEN n=0 THEN 'sem_parcelas'
    WHEN conta_ruim THEN 'conta_indisponivel_ou_owner_conflitante'
    WHEN divergente THEN 'contas_conflitantes'
    -- Candidatas são referências, não prova. Ausência de referência não bloqueia
    -- documento original trazido pelo responsável: a conta continua explícita,
    -- própria/ativa, sem substituir qualquer vínculo não-NULL ou ledger.
    -- Tanto com como sem candidatas, motivo/evidência são obrigatórios no POST.
    ELSE 'selecao_e_documentacao_humana_obrigatorias' END;
  s:=jsonb_build_object('owner',own,'perfis',perfis,'contrato',c,'parcelas',ps,
    'ledger',ts,'historico',hs,'contaEscolhida',ac,'cliente',cli,'koletores',ks,
    'guardas',jsonb_build_object('protegido',coalesce(protegido,false),'identidadeConflitante',identidade,
      'contaConflitante',conta_ruim,'vinculosDivergentes',divergente));
  RETURN jsonb_build_object('snapshot',s,'candidatas',candidatas,'protegido',coalesce(protegido,false),
    'motivo',motivo,'elegivel',aid IS NOT NULL AND motivo='selecao_e_documentacao_humana_obrigatorias',
    'parcelasVincular',nnull);
END $$;

CREATE FUNCTION public.rpc_lista_reconciliacao115(p_user_id integer,p_offset integer DEFAULT 0,p_limit integer DEFAULT 50)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE uid integer; total integer; contas jsonb; contratos jsonb:='[]'::jsonb; r record; d jsonb;
BEGIN
  uid:=reconciliacao115.autorizar(p_user_id);
  IF p_offset IS NULL OR p_offset<0 OR p_offset>20000 OR p_limit IS NULL OR p_limit<1 OR p_limit>100 THEN
    RAISE EXCEPTION '115 paginação inválida (offset 0..20000; limit 1..100)' USING ERRCODE='22023';
  END IF;
  SELECT count(*)::integer INTO total FROM
    (SELECT c.id FROM public.contratos c WHERE c.user_id=uid AND c.conta_caixa_id IS NULL LIMIT 20001) x LIMIT 1;
  IF total>20000 THEN RAISE EXCEPTION '115 lista excede 20000 pais' USING ERRCODE='54000'; END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',a.id,'nome',a.nome) ORDER BY a.id),'[]'::jsonb) INTO contas
  FROM (SELECT a.id,a.nome FROM public.contas_caixa a WHERE a.user_id=uid AND a.ativo ORDER BY a.id LIMIT 501) a LIMIT 1;
  IF jsonb_array_length(contas)>500 THEN RAISE EXCEPTION '115 catálogo excede 500 contas' USING ERRCODE='54000'; END IF;
  FOR r IN SELECT c.id FROM public.contratos c WHERE c.user_id=uid AND c.conta_caixa_id IS NULL
    ORDER BY c.id LIMIT p_limit OFFSET p_offset LOOP
    d:=reconciliacao115.inspecionar(uid,r.id,NULL);
    contratos:=contratos||jsonb_build_array(jsonb_build_object('contratoId',r.id,'contaAtualId',NULL,
      'candidatas',d->'candidatas','estado',CASE WHEN (d->>'protegido')::boolean THEN 'protegido'
        WHEN d->>'motivo'='selecao_e_documentacao_humana_obrigatorias' THEN 'pendente' ELSE 'conflito' END,
      'motivo',d->>'motivo'));
  END LOOP;
  RETURN jsonb_build_object('ownerId',uid,'total',total,'offset',p_offset,'limit',p_limit,'contratos',contratos,'contas',contas);
END $$;

CREATE FUNCTION public.rpc_cotar_reconciliacao115(p_user_id integer,p_contrato_id integer,p_conta_id integer)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE uid integer; d jsonb;
BEGIN
  uid:=reconciliacao115.autorizar(p_user_id);
  IF p_contrato_id IS NULL OR p_contrato_id<=0 OR p_conta_id IS NULL OR p_conta_id<=0 THEN
    RAISE EXCEPTION '115 ids inválidos' USING ERRCODE='22023';
  END IF;
  d:=reconciliacao115.inspecionar(uid,p_contrato_id,p_conta_id);
  RETURN jsonb_build_object('ownerId',uid,'contratoId',p_contrato_id,'contaId',p_conta_id,
    'estadoHash',reconciliacao115.hash(d->'snapshot'),'elegivel',d->'elegivel','motivo',d->>'motivo',
    'parcelasVincular',d->'parcelasVincular');
END $$;

CREATE FUNCTION public.rpc_reconciliar_vinculo115(p_user_id integer,p_chave uuid,p_contrato_id integer,
  p_conta_id integer,p_estado_hash text,p_motivo text,p_evidencia text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp
SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE uid integer; req jsonb; rh text; prior reconciliacao115.journal%ROWTYPE;
  fence reconciliacao115.fences%ROWTYPE;
  d jsonb; antes jsonb; depois jsonb; esperado jsonb; ps jsonb; result jsonb; op uuid;
  n integer; cliente integer; koletor integer;
BEGIN
  uid:=reconciliacao115.autorizar(p_user_id);
  IF current_setting('transaction_isolation')<>'read committed' THEN
    RAISE EXCEPTION '115 exige Read Committed' USING ERRCODE='55000';
  END IF;
  IF p_chave IS NULL THEN RAISE EXCEPTION '115 UUID obrigatório' USING ERRCODE='22023'; END IF;
  req:=reconciliacao115.request(uid,p_contrato_id,p_conta_id,p_estado_hash,p_motivo,p_evidencia);
  rh:=reconciliacao115.hash(req);
  -- Namespace separado; lock UID+UUID bounded. Replay vem ANTES de cotar hoje.
  PERFORM pg_advisory_xact_lock(hashtextextended('reconciliacao115:'||uid::text||':'||p_chave::text,0));
  SELECT j.* INTO prior FROM reconciliacao115.journal j WHERE j.owner_id=uid AND j.chave=p_chave LIMIT 1;
  IF FOUND THEN
    IF prior.request_hash IS DISTINCT FROM rh OR prior.request IS DISTINCT FROM req THEN
      RAISE EXCEPTION '115 UUID já utilizado com payload divergente' USING ERRCODE='23505';
    END IF;
    RETURN prior.resultado||jsonb_build_object('repetida',true);
  END IF;
  SELECT f.* INTO fence FROM reconciliacao115.fences f WHERE f.owner_id=uid AND f.chave=p_chave LIMIT 1;
  IF FOUND THEN
    IF fence.request_hash IS DISTINCT FROM rh OR fence.request IS DISTINCT FROM req THEN
      RAISE EXCEPTION '115 UUID encerrado com payload divergente' USING ERRCODE='23505';
    END IF;
    RAISE EXCEPTION '115 intenção definitivamente não executada; UUID encerrado' USING ERRCODE='55000';
  END IF;
  -- Ordem compatível com guardas existentes; nunca desabilitar/substituir triggers.
  IF NOT pg_try_advisory_xact_lock(22022,p_conta_id) THEN RAISE EXCEPTION '115 conta concorrente' USING ERRCODE='40001'; END IF;
  IF NOT pg_try_advisory_xact_lock(34034,uid) THEN RAISE EXCEPTION '115 owner concorrente' USING ERRCODE='40001'; END IF;
  IF NOT pg_try_advisory_xact_lock(34035,p_contrato_id) THEN RAISE EXCEPTION '115 contrato concorrente' USING ERRCODE='40001'; END IF;
  PERFORM 1 FROM public.contas_caixa a WHERE a.id=p_conta_id AND a.user_id=uid LIMIT 1 FOR UPDATE NOWAIT;
  PERFORM 1 FROM public.users u WHERE u.id=uid LIMIT 1 FOR UPDATE NOWAIT;
  PERFORM 1 FROM public.koletores k WHERE k.user_id=uid AND k.ativo ORDER BY k.id LIMIT 2 FOR UPDATE NOWAIT;
  SELECT c.cliente_id,c.koletor_id INTO cliente,koletor FROM public.contratos c
    WHERE c.id=p_contrato_id AND c.user_id=uid LIMIT 1 FOR UPDATE NOWAIT;
  IF NOT FOUND THEN RAISE EXCEPTION '115 contrato indisponível' USING ERRCODE='42501'; END IF;
  PERFORM 1 FROM public.clientes c WHERE c.id=cliente LIMIT 1 FOR UPDATE NOWAIT;
  PERFORM 1 FROM public.koletores k WHERE k.id=koletor LIMIT 1 FOR UPDATE NOWAIT;
  PERFORM 1 FROM public.koletores k WHERE k.id IN
    (SELECT c.koletor_id FROM public.clientes c WHERE c.id=cliente LIMIT 1) LIMIT 1 FOR UPDATE NOWAIT;
  -- Limite inspecionado antes de adquirir qualquer conjunto potencialmente excessivo.
  d:=reconciliacao115.inspecionar(uid,p_contrato_id,p_conta_id);
  PERFORM 1 FROM public.parcelas p WHERE p.contrato_id=p_contrato_id ORDER BY p.id LIMIT 1001 FOR UPDATE NOWAIT;
  -- Revalidar autorização, snapshot e hash DEPOIS de todos os locks.
  PERFORM reconciliacao115.autorizar(uid);
  d:=reconciliacao115.inspecionar(uid,p_contrato_id,p_conta_id);
  antes:=d->'snapshot';
  IF reconciliacao115.hash(antes) IS DISTINCT FROM p_estado_hash THEN
    RAISE EXCEPTION '115 cotação alterada; não reutilizar aceite em outro estado' USING ERRCODE='40001';
  END IF;
  IF NOT (d->>'elegivel')::boolean THEN
    RAISE EXCEPTION '115 reparo recusado: %',d->>'motivo' USING ERRCODE='23514';
  END IF;
  UPDATE public.contratos SET conta_caixa_id=p_conta_id
    WHERE id=p_contrato_id AND user_id=uid AND conta_caixa_id IS NULL;
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>1 THEN RAISE EXCEPTION '115 pai mudou concorrentemente' USING ERRCODE='40001'; END IF;
  UPDATE public.parcelas SET conta_caixa_id=p_conta_id
    WHERE contrato_id=p_contrato_id AND user_id=uid AND conta_caixa_id IS NULL;
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>(d->>'parcelasVincular')::integer THEN RAISE EXCEPTION '115 parcelas mudaram' USING ERRCODE='40001'; END IF;
  depois:=reconciliacao115.inspecionar(uid,p_contrato_id,p_conta_id)->'snapshot';
  esperado:=jsonb_set(antes,'{contrato,conta_caixa_id}',to_jsonb(p_conta_id),false);
  SELECT coalesce(jsonb_agg(CASE WHEN x.p->>'conta_caixa_id' IS NULL
    THEN jsonb_set(x.p,'{conta_caixa_id}',to_jsonb(p_conta_id),false) ELSE x.p END ORDER BY x.ord),'[]'::jsonb)
    INTO ps FROM jsonb_array_elements(antes->'parcelas') WITH ORDINALITY x(p,ord) LIMIT 1;
  esperado:=jsonb_set(esperado,'{parcelas}',ps,false);
  IF depois IS DISTINCT FROM esperado THEN
    RAISE EXCEPTION '115 alteração além dos vínculos permitidos; rollback integral' USING ERRCODE='23514';
  END IF;
  op:=gen_random_uuid();
  result:=jsonb_build_object('ownerId',uid,'contratoId',p_contrato_id,'contaId',p_conta_id,
    'operationId',op,'status','confirmed','repetida',false);
  INSERT INTO reconciliacao115.journal(operation_id,owner_id,chave,ator_id,contrato_id,conta_id,
    request,request_hash,estado_hash,motivo,evidencia,antes,depois,resultado)
    VALUES(op,uid,p_chave,uid,p_contrato_id,p_conta_id,req,rh,p_estado_hash,p_motivo,p_evidencia,antes,depois,result);
  RETURN result;
EXCEPTION WHEN lock_not_available OR deadlock_detected THEN
  RAISE EXCEPTION '115 concorrência/timeout; retry do mesmo UUID e payload' USING ERRCODE='40001';
END $$;

CREATE FUNCTION public.rpc_encerrar_reconciliacao115(p_user_id integer,p_chave uuid,p_contrato_id integer,
  p_conta_id integer,p_estado_hash text,p_motivo text,p_evidencia text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp
SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE uid integer; req jsonb; rh text; prior reconciliacao115.journal%ROWTYPE;
  fence reconciliacao115.fences%ROWTYPE;
BEGIN
  uid:=reconciliacao115.autorizar(p_user_id);
  IF p_chave IS NULL THEN RAISE EXCEPTION '115 UUID obrigatório' USING ERRCODE='22023'; END IF;
  IF current_setting('transaction_isolation')<>'read committed' THEN
    RAISE EXCEPTION '115 exige Read Committed' USING ERRCODE='55000';
  END IF;
  req:=reconciliacao115.request(uid,p_contrato_id,p_conta_id,p_estado_hash,p_motivo,p_evidencia);
  rh:=reconciliacao115.hash(req);
  PERFORM pg_advisory_xact_lock(hashtextextended('reconciliacao115:'||uid::text||':'||p_chave::text,0));
  SELECT j.* INTO prior FROM reconciliacao115.journal j WHERE j.owner_id=uid AND j.chave=p_chave LIMIT 1;
  IF FOUND THEN
    IF prior.request_hash IS DISTINCT FROM rh OR prior.request IS DISTINCT FROM req THEN
      RAISE EXCEPTION '115 UUID já utilizado com payload divergente' USING ERRCODE='23505';
    END IF;
    RETURN jsonb_build_object('ownerId',uid,'status','confirmed','result',prior.resultado);
  END IF;
  SELECT f.* INTO fence FROM reconciliacao115.fences f WHERE f.owner_id=uid AND f.chave=p_chave LIMIT 1;
  IF FOUND THEN
    IF fence.request_hash IS DISTINCT FROM rh OR fence.request IS DISTINCT FROM req THEN
      RAISE EXCEPTION '115 UUID encerrado com payload divergente' USING ERRCODE='23505';
    END IF;
  ELSE
    -- Fence é prova de não execução deste UUID, não aceite, cotação ou reparo.
    INSERT INTO reconciliacao115.fences(owner_id,chave,request,request_hash,ator_id)
      VALUES(uid,p_chave,req,rh,uid);
  END IF;
  RETURN jsonb_build_object('ownerId',uid,'status','not_executed');
EXCEPTION WHEN lock_not_available OR deadlock_detected THEN
  RAISE EXCEPTION '115 encerramento concorrente; resultado ainda desconhecido' USING ERRCODE='40001';
END $$;

CREATE FUNCTION public.rpc_consultar_reconciliacao115(p_user_id integer,p_chave uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp
SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE uid integer; r jsonb;
BEGIN
  uid:=reconciliacao115.autorizar(p_user_id);
  IF p_chave IS NULL THEN RAISE EXCEPTION '115 UUID obrigatório' USING ERRCODE='22023'; END IF;
  IF current_setting('transaction_isolation')<>'read committed' THEN
    RAISE EXCEPTION '115 exige Read Committed' USING ERRCODE='55000';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('reconciliacao115:'||uid::text||':'||p_chave::text,0));
  SELECT j.resultado INTO r FROM reconciliacao115.journal j WHERE j.owner_id=uid AND j.chave=p_chave LIMIT 1;
  IF FOUND THEN RETURN jsonb_build_object('ownerId',uid,'status','confirmed','result',r); END IF;
  IF EXISTS(SELECT 1 FROM reconciliacao115.fences f WHERE f.owner_id=uid AND f.chave=p_chave LIMIT 1) THEN
    RETURN jsonb_build_object('ownerId',uid,'status','not_executed');
  END IF;
  -- NÃO cria fence, aceite ou operação. Ausência não prova não execução futura:
  -- depois de not_found, o servidor só pode repetir MESMO UUID + MESMO payload.
  RETURN jsonb_build_object('ownerId',uid,'status','not_found');
EXCEPTION WHEN lock_not_available OR deadlock_detected THEN
  RAISE EXCEPTION '115 consulta concorrente; resultado ainda desconhecido' USING ERRCODE='40001';
END $$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA reconciliacao115 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_lista_reconciliacao115(integer,integer,integer),
  public.rpc_cotar_reconciliacao115(integer,integer,integer),
  public.rpc_reconciliar_vinculo115(integer,uuid,integer,integer,text,text,text),
  public.rpc_encerrar_reconciliacao115(integer,uuid,integer,integer,text,text,text),
  public.rpc_consultar_reconciliacao115(integer,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_lista_reconciliacao115(integer,integer,integer),
  public.rpc_cotar_reconciliacao115(integer,integer,integer),
  public.rpc_reconciliar_vinculo115(integer,uuid,integer,integer,text,text,text),
  public.rpc_encerrar_reconciliacao115(integer,uuid,integer,integer,text,text,text),
  public.rpc_consultar_reconciliacao115(integer,uuid) TO service_role;

-- Testemunho imutável da única transição técnica da instalação. Só CAS37, depois
-- de reconstruir a pré-imagem completa removendo EXATAMENTE as cinco novas RPCs.
CREATE TABLE reconciliacao115.instalacao (
 id integer PRIMARY KEY CHECK(id=1), antes37 text NOT NULL, depois37 text NOT NULL,
 funcoes_novas jsonb NOT NULL, financeiro_hash text NOT NULL,
 registrado_em timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE reconciliacao115.instalacao ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON reconciliacao115.instalacao FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER instalacao_imutavel BEFORE UPDATE OR DELETE ON reconciliacao115.instalacao
FOR EACH ROW EXECUTE FUNCTION reconciliacao115.imutavel();
CREATE TRIGGER instalacao_sem_truncate BEFORE TRUNCATE ON reconciliacao115.instalacao
FOR EACH STATEMENT EXECUTE FUNCTION reconciliacao115.imutavel();
DO $cas115$
DECLARE prev jsonb; post jsonb; reduced jsonb; funcs jsonb; ids oid[]; seal jsonb;
 plan text; n integer; fin jsonb;
BEGIN
 SELECT raw37,selo37 INTO STRICT prev,seal FROM w115_install LIMIT 1;
 ids:=ARRAY[
 'public.rpc_lista_reconciliacao115(integer,integer,integer)'::regprocedure::oid,
 'public.rpc_cotar_reconciliacao115(integer,integer,integer)'::regprocedure::oid,
 'public.rpc_reconciliar_vinculo115(integer,uuid,integer,integer,text,text,text)'::regprocedure::oid,
 'public.rpc_encerrar_reconciliacao115(integer,uuid,integer,integer,text,text,text)'::regprocedure::oid,
 'public.rpc_consultar_reconciliacao115(integer,uuid)'::regprocedure::oid];
 post:=pg_temp.w115_metadata37();
 SELECT jsonb_agg(value ORDER BY ord) INTO funcs
 FROM jsonb_array_elements(post->'funcoes') WITH ORDINALITY x(value,ord)
 WHERE NOT (value->>0)::oid=ANY(ids);
 reduced:=jsonb_set(post,'{funcoes}',funcs);
 IF cardinality(ids)<>5 OR reduced IS DISTINCT FROM prev
  OR (SELECT count(*) FROM jsonb_array_elements(post->'funcoes') x
      WHERE (x->>0)::oid=ANY(ids) LIMIT 1)<>5 THEN
   RAISE EXCEPTION '115 delta37 fora das cinco RPCs novas; rollback' USING ERRCODE='55000';
 END IF;
 fin:=jsonb_build_object(
 'contratos',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contratos x LIMIT 1),
 'parcelas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.parcelas x LIMIT 1),
 'contas',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contas_caixa x LIMIT 1),
 'ledger',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.transacoes_caixa x LIMIT 1),
 'historico',(SELECT jsonb_agg(to_jsonb(x) ORDER BY id) FROM public.contrato_historico x LIMIT 1));
 IF fin IS DISTINCT FROM (SELECT financeiro FROM w115_install LIMIT 1) THEN
   RAISE EXCEPTION '115 instalação alterou dados financeiros; rollback' USING ERRCODE='55000';
 END IF;
 plan:=public.caixa37_hash(post);
 IF plan IS DISTINCT FROM public.caixa37_metadata() THEN
   RAISE EXCEPTION '115 pós-imagem37 incoerente; rollback' USING ERRCODE='55000';
 END IF;
 UPDATE public.caixa37_manifesto SET assinatura=plan WHERE id=1 AND to_jsonb(caixa37_manifesto)=seal;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION '115 CAS37 falhou; rollback' USING ERRCODE='55000'; END IF;
 INSERT INTO reconciliacao115.instalacao(id,antes37,depois37,funcoes_novas,financeiro_hash)
 VALUES(1,seal->>'assinatura',plan,to_jsonb(ids),reconciliacao115.hash(fin));
 PERFORM public.caixa37_verificar();
END $cas115$;

COMMIT;
