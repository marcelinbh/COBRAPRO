-- Histórico147: CANDIDATO one-shot PG17. Não aplicar automaticamente; ensaio PG posterior obrigatório.
-- Helpers/schema147 privados; única façade public service_role-only, sem SELECT de journals.
-- Único DML permanente: CAS37 da assinatura, com full old row e delta exato da nova façade.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='1500ms';
DO $pre147$
DECLARE nome text;
BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')::integer/10000<>17
 OR current_setting('transaction_isolation')<>'read committed'
 OR to_regnamespace('relatorios147') IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_proc WHERE proname='rpc_relatorios_historico147' LIMIT 1)
 THEN RAISE EXCEPTION '147 instalação/contexto incompatível' USING ERRCODE='55000'; END IF;
 IF (SELECT count(*) FROM pg_roles WHERE rolname IN('postgres','service_role','anon','authenticated'))<>4
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('service_role','anon','authenticated') AND (rolsuper OR rolcreaterole OR rolcanlogin))
 OR pg_has_role('anon','service_role','USAGE') OR pg_has_role('authenticated','service_role','USAGE')
 OR pg_has_role('service_role','postgres','USAGE')
 THEN RAISE EXCEPTION '147 roles incompatíveis' USING ERRCODE='55000'; END IF;
 FOREACH nome IN ARRAY ARRAY[
 'emprestimos_lista60.verificar()',
 'emprestimos_lista60.obrigacoes51__vinculos_leitura(integer,integer)',
 'emprestimos_lista60.public__ciclo_validar(integer,integer)',
 'emprestimos_lista60.public__ciclo_snapshot(integer)',
 'emprestimos_lista60.public__multimodal_validar(integer,integer)',
 'emprestimos_lista60.public__multimodal_snapshot(integer)',
 'emprestimos_lista60.public__multimodal_payload(integer,text,jsonb)',
 'emprestimos_lista60.public__multimodal_calcular(text,numeric,numeric,integer)',
 'emprestimos_lista60.public__multimodal_data(date,text,integer)',
 'emprestimos_lista60.public__multimodal_moeda(numeric)'
 ] LOOP
 IF NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=to_regprocedure(nome) AND provolatile IN('s','i') AND prosecdef
 AND proowner=(SELECT oid FROM pg_roles WHERE rolname='postgres'))
 THEN RAISE EXCEPTION '147 dependência readonly incompatível' USING ERRCODE='55000'; END IF;
 END LOOP;
 -- Verificadores predecessores intactos; contexto validado antes do witness/DDL/CAS.
 PERFORM public.caixa37_verificar();PERFORM public.multimodal_verificar();
 PERFORM emprestimos_lista60.verificar();
END $pre147$;
-- Pré-imagem37 literal do padrão0080: inclui corpos/config/ACL e catálogo público inteiro.
CREATE FUNCTION pg_temp.w147_37() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w147$
SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\'),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated'))));
$w147$;
-- oldbodyACL cobre também funções predecessoras privadas fora do catálogo público37.
-- As únicas exclusões novas são schema147 e a assinatura pública nominal, ausentes no preflight.
CREATE FUNCTION pg_temp.w147_oldbodyacl() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $old147$
 SELECT coalesce(jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid),'[]'::jsonb)
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname NOT LIKE 'pg\_%' ESCAPE '\' AND n.nspname NOT IN('information_schema','relatorios147')
 AND p.prokind IN('f','p','w') AND p.oid IS DISTINCT FROM to_regprocedure('public.rpc_relatorios_historico147(integer,bigint,integer[])')::oid
$old147$;
REVOKE ALL ON FUNCTION pg_temp.w147_37(),pg_temp.w147_oldbodyacl() FROM PUBLIC,anon,authenticated,service_role;
CREATE TEMP TABLE witness147 ON COMMIT DROP AS
 SELECT pg_temp.w147_37() raw37,(SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) seal37,
 pg_temp.w147_oldbodyacl() oldbodyacl;
REVOKE ALL ON TABLE pg_temp.witness147 FROM PUBLIC,anon,authenticated,service_role;
DO $preimage147$ BEGIN
 IF (SELECT seal37 IS NULL OR public.caixa37_hash(raw37) IS DISTINCT FROM seal37->>'assinatura'
 OR public.caixa37_hash(raw37) IS DISTINCT FROM public.caixa37_metadata() FROM pg_temp.witness147 LIMIT 1)
 THEN RAISE EXCEPTION '147 witness37 pré-imagem divergente' USING ERRCODE='55000'; END IF;
END $preimage147$;
CREATE SCHEMA relatorios147 AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA relatorios147 FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA relatorios147 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

CREATE FUNCTION relatorios147.exigir(ok boolean,motivo text) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION USING MESSAGE=motivo,ERRCODE='23514'; END IF;
END $$;
CREATE FUNCTION relatorios147.hash(j jsonb) RETURNS text
LANGUAGE sql IMMUTABLE STRICT SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT encode(sha256(convert_to(j::text,'UTF8')),'hex')
$$;
CREATE FUNCTION relatorios147.ids(linhas jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE ids jsonb;
BEGIN
 PERFORM relatorios147.exigir(jsonb_typeof(linhas)='array','snapshot_formato');
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(linhas) x
 WHERE jsonb_typeof(x)<>'object' OR jsonb_typeof(x->'id') IS DISTINCT FROM 'number'
 OR coalesce(x->>'id','') !~ '^[1-9][0-9]{0,18}$'),'snapshot_ids');
 PERFORM relatorios147.exigir((SELECT count(DISTINCT x->>'id') FROM jsonb_array_elements(linhas) x)=jsonb_array_length(linhas),'snapshot_ids_duplicados');
 SELECT coalesce(jsonb_agg(x->'id' ORDER BY (x->>'id')::numeric),'[]'::jsonb) INTO ids FROM jsonb_array_elements(linhas) x;
 RETURN ids;
END $$;
CREATE FUNCTION relatorios147.autorizar(uid integer,g bigint) RETURNS integer
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE estados jsonb;v jsonb;ks jsonb;k integer;
BEGIN
 IF uid IS NULL OR uid<=0 OR g IS NULL OR g NOT BETWEEN 0 AND 9007199254740991
 OR current_setting('server_version_num')::integer/10000<>17
 OR current_setting('transaction_isolation')<>'read committed'
 THEN RAISE EXCEPTION '147 escopo inválido' USING ERRCODE='42501'; END IF;
 SELECT coalesce(jsonb_agg(x.valor),'[]'::jsonb) INTO estados FROM
 (SELECT valor FROM public.configuracoes WHERE chave='__cobrapro_data_generation131' AND user_id IS NULL LIMIT 2) x;
 IF jsonb_array_length(estados)<>1 THEN RAISE EXCEPTION '147 geração indisponível' USING ERRCODE='55000'; END IF;
 BEGIN
 v:=CASE WHEN jsonb_typeof(estados->0)='string' THEN (estados->>0)::jsonb ELSE estados->0 END;
 EXCEPTION WHEN invalid_text_representation THEN
 RAISE EXCEPTION '147 geração inválida' USING ERRCODE='55000'; END;
 IF jsonb_typeof(v) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION '147 geração inválida' USING ERRCODE='55000'; END IF;
 IF NOT v ?& ARRAY['generation','maintenance'] OR (SELECT count(*) FROM jsonb_object_keys(v))<>2
 OR jsonb_typeof(v->'generation') IS DISTINCT FROM 'number' OR coalesce(v->>'generation','') !~ '^(0|[1-9][0-9]*)$'
 OR (v->>'generation')::numeric IS DISTINCT FROM g::numeric OR v->'maintenance' IS DISTINCT FROM 'false'::jsonb
 THEN RAISE EXCEPTION '147 geração/maintenance incompatível' USING ERRCODE='55000'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.users WHERE id=uid AND role::text IN('user','admin') LIMIT 1)
 THEN RAISE EXCEPTION '147 sessão inválida' USING ERRCODE='42501'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.id),'[]'::jsonb) INTO ks FROM
 (SELECT id,perfil,ativo FROM public.koletores WHERE user_id=uid ORDER BY id LIMIT 2) x;
 IF jsonb_array_length(ks)>1 OR (jsonb_array_length(ks)=1 AND
 (coalesce(ks->0->>'perfil','') NOT IN('admin','gerente','koletor') OR ks->0->'ativo' IS DISTINCT FROM 'true'::jsonb))
 THEN RAISE EXCEPTION '147 perfil não autorizado' USING ERRCODE='42501'; END IF;
 IF ks->0->>'perfil'='koletor' THEN k:=(ks->0->>'id')::integer; END IF;
 RETURN k;
END $$;

-- Árvore de posições financeiras explícitas, não JSONpath recursivo por qualquer id.
-- Arrays malformados e objetos no lugar de arrays conservam seus vínculos e emitem
-- sentinela de formato: descobrir primeiro, recusar depois, nunca ocultar pelo owner.
CREATE FUNCTION relatorios147.referencias_financeiras(j jsonb,contexto text) RETURNS TABLE(tipo text,valor text)
LANGUAGE sql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 WITH RECURSIVE pos(doc,ctx) AS (
 SELECT j,contexto
 UNION ALL
 SELECT filho.doc,filho.ctx FROM pos p CROSS JOIN LATERAL (
 SELECT a.value,CASE p.ctx WHEN 'parcelas' THEN 'parcela' WHEN 'ledger' THEN 'transacao'
 WHEN 'historico' THEN 'registro_historico' WHEN 'parcelas_ids' THEN 'parcela_ref' ELSE p.ctx END
 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p.doc)='array' THEN p.doc ELSE '[]'::jsonb END) a
 UNION ALL
 SELECT e.value,m.destino FROM jsonb_each(CASE WHEN jsonb_typeof(p.doc)='object' THEN p.doc ELSE '{}'::jsonb END) e
 JOIN LATERAL (VALUES
 ('contrato_id','contrato_ref'),('contratoId','contrato_ref'),('contrato_origem_id','contrato_ref'),
 ('parcela_id','parcela_ref'),('parcelaId','parcela_ref'),('novaParcelaId','parcela_ref'),
 ('transacao_id','transacao_ref'),('transacao_caixa_id','transacao_ref'),('transacaoCaixaId','transacao_ref'),('pernaId','transacao_ref'),
 ('historico_id','historico_ref'),('historicoId','historico_ref'),('parcelasIds','parcelas_ids'),
 ('payload','raiz'),('request','raiz'),('resultado','resultado'),('auditoria','raiz'),
 ('antes','raiz'),('depois','raiz'),('contrato','contrato'),('parcelas','parcelas'),
 ('ledger','ledger'),('historico','historico'),('origem','origem'),('cotacao','raiz'),('extra','raiz'),
 ('snapshot',CASE WHEN p.ctx IN('perna','transacao','ledger') THEN 'transacao'
 WHEN p.ctx IN('parcela','parcelas') THEN 'parcela' WHEN p.ctx IN('registro_historico','historico') THEN 'registro_historico'
 WHEN p.ctx='contrato' THEN 'contrato' ELSE 'raiz' END),
 ('id',CASE WHEN p.ctx IN('contrato','resultado','contrato_ref') THEN 'contrato_ref'
 WHEN p.ctx IN('parcelas','parcela','parcelas_ids','parcela_ref') THEN 'parcela_ref'
 WHEN p.ctx IN('ledger','transacao','transacao_ref') THEN 'transacao_ref'
 WHEN p.ctx IN('historico','registro_historico','historico_ref') THEN 'historico_ref' END)
 ) m(chave,destino) ON m.chave=e.key AND m.destino IS NOT NULL
 ) filho(doc,ctx)
 )
 SELECT CASE ctx WHEN 'contrato_ref' THEN 'contrato' WHEN 'contrato' THEN 'contrato' WHEN 'parcela_ref' THEN 'parcela'
 WHEN 'transacao_ref' THEN 'transacao' WHEN 'historico_ref' THEN 'historico'
 WHEN 'parcelas_ids' THEN 'parcela' WHEN 'parcela' THEN 'parcela' WHEN 'parcelas' THEN 'parcela'
 WHEN 'transacao' THEN 'transacao' WHEN 'ledger' THEN 'transacao' WHEN 'registro_historico' THEN 'historico' WHEN 'historico' THEN 'historico' END,doc #>> '{}'
 FROM pos WHERE ctx IN('contrato_ref','contrato','parcela_ref','transacao_ref','historico_ref','parcelas_ids','parcela','parcelas','transacao','ledger','registro_historico','historico')
 AND jsonb_typeof(doc) IN('number','string')
 UNION ALL
 SELECT 'formato','invalido' FROM pos WHERE
 (ctx IN('parcelas','ledger','historico','parcelas_ids') AND jsonb_typeof(doc) IS DISTINCT FROM 'array')
 OR (ctx IN('parcela','transacao','registro_historico') AND jsonb_typeof(doc) IS DISTINCT FROM 'object')
 OR (ctx IN('contrato_ref','parcela_ref','transacao_ref','historico_ref') AND jsonb_typeof(doc) NOT IN('number','string','null'))
 OR (ctx IN('operacao','raiz','resultado','contrato','origem','perna') AND jsonb_typeof(doc) NOT IN('object','null'))
$$;
CREATE FUNCTION relatorios147.vinculos_financeiros(cid integer) RETURNS TABLE(tipo text,valor text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT 'contrato',cid::text
 UNION ALL SELECT 'parcela',p.id::text FROM public.parcelas p WHERE p.contrato_id=cid
 UNION ALL SELECT 'transacao',t.id::text FROM public.transacoes_caixa t WHERE t.contrato_id=cid
 OR t.parcela_id IN(SELECT p.id FROM public.parcelas p WHERE p.contrato_id=cid)
 UNION ALL SELECT 'historico',h.id::text FROM public.contrato_historico h WHERE h.contrato_id=cid
$$;

-- Todas as referências são consideradas ANTES do filtro de owner; uma linha externa
-- que aponta para o contrato próprio invalida a prova, sem ser projetada no envelope.
CREATE FUNCTION relatorios147.operacoes(cid integer) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 WITH vinculos AS MATERIALIZED (SELECT tipo,valor FROM relatorios147.vinculos_financeiros(cid)), candidatos AS (
 SELECT to_jsonb(o)||jsonb_build_object('fonte','emprestimos_rpc_operacoes','family','prospectivo_criar') j
 FROM public.emprestimos_rpc_operacoes o WHERE
 EXISTS(SELECT 1 FROM relatorios147.referencias_financeiras(to_jsonb(o),'operacao') r JOIN vinculos v USING(tipo,valor))
 OR EXISTS(SELECT 1 FROM public.emprestimos_rpc_origens origem WHERE origem.operacao_id=o.id
 AND EXISTS(SELECT 1 FROM relatorios147.referencias_financeiras(to_jsonb(origem),'origem') r JOIN vinculos v USING(tipo,valor)))
 UNION ALL
 SELECT to_jsonb(o)||jsonb_build_object('fonte','ciclo_operacoes','family','prospectivo_receber')
 FROM public.ciclo_operacoes o WHERE
 EXISTS(SELECT 1 FROM relatorios147.referencias_financeiras(to_jsonb(o),'operacao') r JOIN vinculos v USING(tipo,valor))
 OR EXISTS(SELECT 1 FROM public.ciclo_pernas perna WHERE perna.operacao_id=o.id
 AND EXISTS(SELECT 1 FROM relatorios147.referencias_financeiras(to_jsonb(perna),'perna') r JOIN vinculos v USING(tipo,valor)))
 UNION ALL
 SELECT to_jsonb(o)||jsonb_build_object('fonte','multimodal_operacoes')
 FROM public.multimodal_operacoes o WHERE
 EXISTS(SELECT 1 FROM relatorios147.referencias_financeiras(to_jsonb(o),'operacao') r JOIN vinculos v USING(tipo,valor))
 OR EXISTS(SELECT 1 FROM public.multimodal_origens origem WHERE origem.operacao_id=o.id
 AND EXISTS(SELECT 1 FROM relatorios147.referencias_financeiras(to_jsonb(origem),'origem') r JOIN vinculos v USING(tipo,valor)))
 OR EXISTS(SELECT 1 FROM public.multimodal_pernas perna WHERE perna.operacao_id=o.id
 AND EXISTS(SELECT 1 FROM relatorios147.referencias_financeiras(to_jsonb(perna),'perna') r JOIN vinculos v USING(tipo,valor)))
 ), limitado AS (SELECT j FROM candidatos LIMIT 202)
 SELECT coalesce(jsonb_agg(j),'[]'::jsonb) FROM limitado
$$;

CREATE FUNCTION relatorios147.snapshot_validar(uid integer,cid integer,s jsonb,multi boolean) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE c jsonb;origem jsonb;p jsonb;t jsonb;h jsonb;ps jsonb;
BEGIN
 PERFORM relatorios147.exigir(jsonb_typeof(s)='object','snapshot_formato');
 PERFORM relatorios147.exigir(s ?& ARRAY['contrato','parcelas','ledger','historico','origem']
 AND (SELECT count(*) FROM jsonb_object_keys(s))=CASE WHEN multi THEN 6 ELSE 5 END,'snapshot_formato');
 c:=s->'contrato';
 PERFORM relatorios147.exigir(jsonb_typeof(c)='object' AND c->>'id'=cid::text AND c->>'user_id'=uid::text
 AND c->'contrato_origem_id'='null'::jsonb AND c->>'status' IN('ativo','quitado'),'snapshot_owner_raiz');
 PERFORM relatorios147.exigir(jsonb_typeof(s->'parcelas')='array' AND jsonb_typeof(s->'ledger')='array'
 AND jsonb_typeof(s->'historico')='array','snapshot_formato');
 PERFORM relatorios147.exigir(jsonb_array_length(s->'parcelas') BETWEEN 1 AND 60
 AND jsonb_array_length(s->'ledger') BETWEEN 1 AND 201 AND jsonb_array_length(s->'historico') BETWEEN 1 AND 201,'snapshot_limite');
 ps:=relatorios147.ids(s->'parcelas');
 PERFORM relatorios147.ids(s->'ledger'); PERFORM relatorios147.ids(s->'historico');
 PERFORM relatorios147.exigir(ps=relatorios147.ids((SELECT coalesce(jsonb_agg(to_jsonb(linha147)),'[]'::jsonb) FROM public.parcelas linha147 WHERE contrato_id=cid)),'snapshot_ids_fisicos');
 IF multi THEN
 SELECT to_jsonb(o) INTO origem FROM public.multimodal_origens o WHERE contrato_id=cid;
 PERFORM relatorios147.exigir(s->'renovacoes'='[]'::jsonb,'renovacao_fora_do_escopo');
 ELSE SELECT to_jsonb(o) INTO origem FROM public.emprestimos_rpc_origens o WHERE contrato_id=cid; END IF;
 PERFORM relatorios147.exigir(jsonb_typeof(origem)='object' AND origem->>'user_id'=uid::text AND s->'origem'=origem,'snapshot_origem');
 FOR p IN SELECT value FROM jsonb_array_elements(s->'parcelas') LOOP
 PERFORM relatorios147.exigir(p->>'user_id'=uid::text AND p->>'contrato_id'=cid::text
 AND p->'cliente_id'=c->'cliente_id' AND p->'koletor_id'=c->'koletor_id' AND p->'conta_caixa_id'=c->'conta_caixa_id','snapshot_parcela_owner');
 END LOOP;
 FOR t IN SELECT value FROM jsonb_array_elements(s->'ledger') LOOP
 PERFORM relatorios147.exigir(t->>'user_id'=uid::text AND t->>'contrato_id'=cid::text
 AND t->'conta_caixa_id'=c->'conta_caixa_id' AND (t->'parcela_id'='null'::jsonb OR ps @> jsonb_build_array(t->'parcela_id')),'snapshot_ledger_owner');
 END LOOP;
 FOR h IN SELECT value FROM jsonb_array_elements(s->'historico') LOOP
 PERFORM relatorios147.exigir(h->>'user_id'=uid::text AND h->>'contrato_id'=cid::text,'snapshot_historico_owner');
 END LOOP;
END $$;

CREATE FUNCTION relatorios147.operacao_validar(uid integer,op jsonb) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
BEGIN
 PERFORM relatorios147.exigir(op->>'user_id'=uid::text AND jsonb_typeof(op->'payload')='object'
 AND jsonb_typeof(op->'resultado')='object' AND jsonb_typeof(op->'auditoria')='object'
 AND op->>'concluida_em' IS NOT NULL AND isfinite((op->>'concluida_em')::timestamptz)
 AND (op->>'concluida_em')::timestamptz<=statement_timestamp()
 AND op->>'hash_payload'=relatorios147.hash(op->'payload')
 AND op->'auditoria'->'payload'=op->'payload' AND op->'auditoria'->>'hashPayload'=op->>'hash_payload'
 AND op->'auditoria'->'resultado'=op->'resultado' AND op->'resultado'->'success'='true'::jsonb
 AND op->'resultado'->>'operationId'=op->>'id' AND op->'payload'->>'userId'=uid::text,'operacao_owner_hash_resultado');
END $$;

CREATE FUNCTION relatorios147.origem_validar(uid integer,cid integer,op jsonb,s jsonb,multi boolean) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE c jsonb:=s->'contrato';v jsonb:=op->'payload';p jsonb;t jsonb;h jsonb;calc jsonb;ids jsonb;
 n integer;i integer:=0;total numeric;juros numeric;ref numeric;jr numeric;vl numeric;jl numeric;stamp timestamptz;hoje date;expected jsonb;
BEGIN
 PERFORM relatorios147.operacao_validar(uid,op);
 PERFORM relatorios147.snapshot_validar(uid,cid,s,multi);
 PERFORM relatorios147.exigir(s->'origem'->>'operacao_id'=op->>'id'
 AND jsonb_array_length(s->'ledger')=1 AND jsonb_array_length(s->'historico')=1,'origem_trilha');
 n:=(v->>'numeroParcelas')::integer;
 PERFORM relatorios147.exigir(n BETWEEN 1 AND 60 AND n=jsonb_array_length(s->'parcelas')
 AND jsonb_typeof(v->'vencimentos')='array' AND n=jsonb_array_length(v->'vencimentos'),'origem_agenda');
 stamp:=(c->>'createdAt')::timestamptz;
 PERFORM relatorios147.exigir(isfinite(stamp) AND stamp<=(op->>'concluida_em')::timestamptz
 AND c->'createdAt'=c->'updatedAt' AND c->>'status'='ativo','origem_instante');
 hoje:=CASE WHEN multi THEN (stamp AT TIME ZONE 'America/Sao_Paulo')::date
 ELSE coalesce((op->'auditoria'->>'dataCivilCriacaoBrt')::date,((op->>'created_at')::timestamptz AT TIME ZONE 'America/Sao_Paulo')::date) END;
 IF multi THEN
 PERFORM relatorios147.exigir(op->>'family'='multimodal_criar' AND op->'auditoria'->'antes'='null'::jsonb
 AND op->'auditoria'->'depois'=s AND v=emprestimos_lista60.public__multimodal_payload(uid,'multimodal_criar',op->'request')
 AND v->>'regra'='multimodal_v1','origem35_auditoria');
 calc:=emprestimos_lista60.public__multimodal_calcular(v->>'modalidade',(v->>'valorPrincipal')::numeric,(v->>'taxaJuros')::numeric,n);
 PERFORM relatorios147.exigir(op->'auditoria'->'extra'=calc,'origem35_calculo');
 total:=(calc->>'total')::numeric;juros:=(calc->>'juros')::numeric;ref:=(calc->>'referencia')::numeric;
 PERFORM relatorios147.exigir(s->'origem'->>'conta_id'=c->>'conta_caixa_id' AND s->'origem'->'cliente_id'=c->'cliente_id'
 AND s->'origem'->'koletor_id'=c->'koletor_id' AND s->'origem'->>'numero_inicial'=n::text
 AND s->'origem'->'modalidade'=c->'modalidade' AND s->'origem'->'tipo_taxa'=c->'tipo_taxa'
 AND s->'origem'->>'regra'='multimodal_v1','origem35_vinculos');
 ELSE
 PERFORM relatorios147.exigir(op->>'family'='prospectivo_criar' AND op->'auditoria'->>'acao'='criacao_emprestimo'
 AND op->'auditoria'->'jurosEmbutidos'='true'::jsonb AND op->'auditoria'->'contrato'=c
 AND op->'auditoria'->'parcelas'=s->'parcelas' AND v->>'regra'='mensal_simples_v1'
 AND v->>'encargos'='defaults_catalogo' AND c->>'modalidade'='mensal' AND c->>'tipo_taxa'='mensal'
 AND stamp=(op->>'created_at')::timestamptz AND (s->'origem'->>'created_at')::timestamptz=stamp
 AND s->'origem'->>'regra'='mensal_simples_v1','origem21_auditoria');
 juros:=round((v->>'valorPrincipal')::numeric*(v->>'taxaJuros')::numeric/100*n,2);
 total:=(v->>'valorPrincipal')::numeric+juros;ref:=round(total/n,2);jr:=round(juros/n,2);
 END IF;
 PERFORM relatorios147.exigir(c->>'cliente_id'=v->>'clienteId' AND c->>'conta_caixa_id'=v->>'contaCaixaId'
 AND c->>'modalidade'=v->>'modalidade' AND c->>'tipo_taxa'=v->>'tipoTaxa'
 AND (c->>'valor_principal')::numeric=(v->>'valorPrincipal')::numeric AND (c->>'taxa_juros')::numeric=(v->>'taxaJuros')::numeric
 AND c->>'num_parcelas'=n::text AND c->>'numero_parcelas'=n::text
 AND c->>'tipo_taxa'=CASE c->>'modalidade' WHEN 'diario' THEN 'diaria' WHEN 'tabela_price' THEN 'mensal' ELSE c->>'modalidade' END
 AND isfinite((c->>'data_inicio')::date) AND (c->>'data_inicio')::date BETWEEN DATE '1900-01-01' AND DATE '9999-12-31'
 AND (c->>'total_contrato')::numeric=total AND (c->>'valor_parcela')::numeric=ref
 AND (c->>'multa_atraso')::numeric=CASE WHEN multi THEN (v->>'multaAtraso')::numeric ELSE 2 END
 AND (c->>'juros_mora_diario')::numeric=CASE WHEN multi THEN (v->>'jurosMoraDiario')::numeric ELSE 0.033 END
 AND c->>'data_inicio'=v->>'dataInicio' AND v->>'dataInicio'=v->>'dataDesembolso'
 AND c->>'data_vencimento_primeira'=v->'vencimentos'->>0 AND c->>'data_vencimento'=v->'vencimentos'->>(n-1)
 AND (c->>'dia_vencimento')::integer=extract(day FROM (c->>'data_vencimento_primeira')::date)::integer
 AND c->'descricao'=v->'descricao' AND c->'observacoes'=v->'observacoes'
 AND (v->>'valorPrincipal')::numeric>0 AND (v->>'taxaJuros')::numeric BETWEEN 0 AND 999.99
 AND emprestimos_lista60.public__multimodal_moeda(total),'origem_header');
 FOR p IN SELECT value FROM jsonb_array_elements(s->'parcelas') ORDER BY (value->>'numero')::integer,(value->>'id')::integer LOOP
 i:=i+1;
 vl:=CASE WHEN multi THEN (calc->'linhas'->(i-1)->>'valor')::numeric WHEN i=n THEN total-ref*(n-1) ELSE ref END;
 jl:=CASE WHEN multi THEN (calc->'linhas'->(i-1)->>'juros')::numeric WHEN i=n THEN juros-jr*(n-1) ELSE jr END;
 PERFORM relatorios147.exigir(p->>'numero'=i::text AND p->>'numero_parcela'=i::text
 AND (p->>'valor')::numeric=vl AND (p->>'valor_original')::numeric=vl AND (p->>'valor_juros')::numeric=jl
 AND vl>0 AND jl BETWEEN 0 AND vl AND (p->>'valor_pago')::numeric=0 AND (p->>'saldo_residual')::numeric=0
 AND (p->>'valor_multa')::numeric=0 AND (p->>'valor_desconto')::numeric=0
 AND (p->>'multa_manual')::numeric=0 AND (p->>'multa_diaria_usada')::numeric=0
 AND p->'data_pagamento'='null'::jsonb AND p->'observacoes'='null'::jsonb
 AND (p->>'createdAt')::timestamptz=stamp AND (p->>'updatedAt')::timestamptz=stamp
 AND p->>'data_vencimento'=v->'vencimentos'->>(i-1)
 AND (p->>'data_vencimento')::date>=(c->>'data_inicio')::date
 AND (p->>'data_vencimento')::date=CASE WHEN multi THEN emprestimos_lista60.public__multimodal_data((c->>'data_vencimento_primeira')::date,c->>'modalidade',i-1)
 ELSE ((c->>'data_vencimento_primeira')::date+make_interval(months=>i-1))::date END
 AND (multi OR n=1 OR extract(day FROM (c->>'data_vencimento_primeira')::date)<=28)
 AND p->>'status'=CASE WHEN (p->>'data_vencimento')::date<hoje THEN 'atrasada' WHEN (p->>'data_vencimento')::date=hoje THEN 'vencendo_hoje' ELSE 'pendente' END,'origem_parcelas');
 END LOOP;
 t:=s->'ledger'->0;h:=s->'historico'->0;
 PERFORM relatorios147.exigir(t->>'id'=s->'origem'->>CASE WHEN multi THEN 'transacao_id' ELSE 'transacao_caixa_id' END
 AND t->'parcela_id'='null'::jsonb AND t->>'tipo'='saida' AND t->>'categoria'='emprestimo_liberado'
 AND (t->>'valor')::numeric=(v->>'valorPrincipal')::numeric AND t->>'data_transacao'=v->>'dataDesembolso'
 AND (t->>'createdAt')::timestamptz=stamp AND t->>'descricao'=CASE WHEN multi THEN 'Criação multimodal '||(op->>'id') ELSE 'Empréstimo RPC - Contrato #'||cid::text END
 AND h->>'tipo'='criacao' AND (h->>'valor_novo')::numeric=total AND h->'valor_anterior'='null'::jsonb
 AND (h->>'created_at')::timestamptz=stamp AND h->>'descricao'=CASE WHEN multi THEN 'Criação multimodal '||(op->>'id') ELSE 'Criação atômica mensal_simples_v1' END
 AND (multi OR h->>'id'=op->'auditoria'->>'historicoId'),'origem_ledger_historico');
 SELECT jsonb_agg(linha147->'id' ORDER BY (linha147->>'numero')::integer,(linha147->>'id')::integer) INTO ids FROM jsonb_array_elements(s->'parcelas') linha147;
 expected:=jsonb_build_object('success',true,'repetida',false,'id',cid,'operationId',op->>'id','parcelasIds',ids,'transacaoCaixaId',t->>'id',
 'valorParcela',ref::numeric(15,2)::text,'totalContrato',total::numeric(15,2)::text,'jurosTotal',juros::numeric(15,2)::text,
 'numeroParcelas',n,'dataDesembolso',(c->>'data_inicio')::date,'vencimentos',v->'vencimentos','status','ativo','regra',CASE WHEN multi THEN 'multimodal_v1' ELSE 'mensal_simples_v1' END);
 IF multi THEN expected:=expected||jsonb_build_object('modalidade',v->>'modalidade','tipoTaxa',v->>'tipoTaxa','multaAtraso',v->>'multaAtraso','jurosMoraDiario',v->>'jurosMoraDiario'); END IF;
 PERFORM relatorios147.exigir(op->'resultado'=expected,'origem_resultado_exato');
END $$;

CREATE FUNCTION relatorios147.recebimento_validar(uid integer,cid integer,op jsonb,s jsonb,multi boolean) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE a jsonb:=op->'auditoria';v jsonb:=op->'payload';b jsonb:=a->'depois';c jsonb:=s->'contrato';p jsonb;np jsonb;t jsonb;h jsonb;leg jsonb;
 q jsonb;expect_q jsonb;expected jsonb;res jsonb;pid integer;dia date;stamp timestamptz;cash numeric;due numeric;paid numeric;residual numeric;fine numeric;interest numeric;cs text;desc147 text;
BEGIN
 PERFORM relatorios147.operacao_validar(uid,op);
 PERFORM relatorios147.snapshot_validar(uid,cid,b,multi);
 PERFORM relatorios147.exigir(a->'antes'=s AND v->>'contratoId'=cid::text
 AND op->>'family'=CASE WHEN multi THEN 'multimodal_receber' ELSE 'prospectivo_receber' END,'recebimento_antes_family');
 IF multi THEN
 PERFORM relatorios147.exigir(v=emprestimos_lista60.public__multimodal_payload(uid,'multimodal_receber',op->'request'),'recebimento_payload35');
 ELSE
 PERFORM relatorios147.exigir(op->>'contrato_id'=cid::text AND op->>'parcela_id'=v->>'parcelaId'
 AND v->>'regra'='recebimento_defaults_brt_v1'
 AND (SELECT count(*) FROM jsonb_object_keys(v))=10,'recebimento_ids22');
 END IF;
 pid:=(v->>'parcelaId')::integer;dia:=(v->>'dataPagamento')::date;
 PERFORM relatorios147.exigir(isfinite(dia) AND dia BETWEEN DATE '1900-01-01' AND DATE '9999-12-31','recebimento_data');
 SELECT value INTO STRICT p FROM jsonb_array_elements(s->'parcelas') WHERE value->>'id'=pid::text;
 SELECT value INTO STRICT np FROM jsonb_array_elements(b->'parcelas') WHERE value->>'id'=pid::text;
 cash:=(v->>'valorRecebido')::numeric;due:=(v->>'totalExigido')::numeric;
 paid:=(p->>'valor_pago')::numeric+cash;residual:=due-cash;
 q:=a->CASE WHEN multi THEN 'extra' ELSE 'cotacao' END;
 IF p->>'status'='parcial' THEN
 fine:=(p->>'valor_multa')::numeric;interest:=(p->>'multa_diaria_usada')::numeric;
 PERFORM relatorios147.exigir((p->>'saldo_residual')::numeric>0 AND (p->>'valor_pago')::numeric>0
 AND (p->>'valor_original')::numeric+fine+interest-(p->>'valor_pago')::numeric=(p->>'saldo_residual')::numeric
 AND (p->>'valor_desconto')::numeric=0 AND due=(p->>'saldo_residual')::numeric,'recebimento_residual');
 ELSE
 PERFORM relatorios147.exigir(p->>'status' IN('pendente','atrasada','vencendo_hoje') AND (p->>'valor_pago')::numeric=0,'recebimento_parcela_estado');
 fine:=CASE WHEN dia>(p->>'data_vencimento')::date THEN round((p->>'valor_original')::numeric*(c->>'multa_atraso')::numeric/100,2) ELSE 0 END;
 interest:=round((p->>'valor_original')::numeric*(c->>'juros_mora_diario')::numeric/100*greatest(0,dia-(p->>'data_vencimento')::date),2);
 PERFORM relatorios147.exigir(due=(p->>'valor_original')::numeric+fine+interest,'recebimento_encargos');
 END IF;
 PERFORM relatorios147.exigir(emprestimos_lista60.public__multimodal_moeda(cash) AND cash>0
 AND emprestimos_lista60.public__multimodal_moeda(due) AND due>0
 AND ((v->>'modo'='integral' AND cash=due) OR (v->>'modo'='parcial' AND cash<due)),'recebimento_valor_modo');
 expect_q:=jsonb_build_object('elegivel',true,'contratoId',cid,'parcelaId',pid,'contaCaixaId',(c->>'conta_caixa_id')::integer,
 'totalExigido',due::numeric(15,2)::text,'multa',fine::numeric(15,2)::text,'mora',interest::numeric(15,2)::text,
 'jurosEmbutidos',(p->>'valor_juros')::numeric(15,2)::text,'valorPagoAcumulado',(p->>'valor_pago')::numeric(15,2)::text,
 'dataPagamento',dia,'vencimento',(p->>'data_vencimento')::date,'status',p->>'status','estadoHash',relatorios147.hash(s),
 'regra',CASE WHEN multi THEN 'recebimento_multimodal_brt_v1' ELSE 'recebimento_defaults_brt_v1' END);
 PERFORM relatorios147.exigir(q=expect_q AND v->>'estadoHash'=relatorios147.hash(s),'recebimento_cotacao_hash');
 IF multi THEN
 SELECT to_jsonb(l) INTO STRICT leg FROM public.multimodal_pernas l WHERE operacao_id=(op->>'id')::uuid;
 ELSE SELECT to_jsonb(l) INTO STRICT leg FROM public.ciclo_pernas l WHERE operacao_id=(op->>'id')::uuid;
 PERFORM relatorios147.exigir(leg->>'user_id'=uid::text AND leg->>'transacao_id'=a->>'pernaId','recebimento_perna22_owner'); END IF;
 SELECT to_jsonb(x) INTO STRICT t FROM public.transacoes_caixa x WHERE id=(leg->>'transacao_id')::integer;
 PERFORM relatorios147.exigir(t=leg->'snapshot' AND t->>'user_id'=uid::text AND t->>'contrato_id'=cid::text
 AND t->>'parcela_id'=pid::text AND t->'conta_caixa_id'=c->'conta_caixa_id' AND t->>'tipo'='entrada'
 AND t->>'categoria'='pagamento_parcela' AND (t->>'valor')::numeric=cash AND t->>'data_transacao'=dia::text,'recebimento_perna_exata');
 SELECT value INTO STRICT h FROM jsonb_array_elements(b->'historico') x(value)
 WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->'historico') anterior147 WHERE anterior147->>'id'=x.value->>'id');
 stamp:=(np->>'updatedAt')::timestamptz;
 -- Writer35: diagnosticar o vínculo civil específico antes da monotonicidade.
 -- Instante finito explícito; todas as verificações físicas/temporais abaixo permanecem.
 -- Não impor dia/stamp ao writer22: INSERTs default now(), updates clock_timestamp().
 IF multi THEN
 PERFORM relatorios147.exigir(isfinite(stamp) AND dia=(stamp AT TIME ZONE 'America/Sao_Paulo')::date,'recebimento35_dia_instante');
 END IF;
 PERFORM relatorios147.exigir(isfinite(stamp) AND stamp>=(c->>'updatedAt')::timestamptz
 AND stamp<=(op->>'concluida_em')::timestamptz
 AND (t->>'createdAt')::timestamptz<=(op->>'concluida_em')::timestamptz
 AND (h->>'created_at')::timestamptz<=(op->>'concluida_em')::timestamptz,'recebimento_instantes');
 desc147:=(CASE WHEN multi THEN 'Recebimento multimodal ' ELSE 'Recebimento prospectivo ' END)||(op->>'id');
 PERFORM relatorios147.exigir(t->>'descricao'=desc147 AND h->>'descricao'=desc147 AND h->>'tipo'='pagamento'
 AND (h->>'valor_anterior')::numeric=(p->>'valor_pago')::numeric AND (h->>'valor_novo')::numeric=paid
 AND (multi OR h->>'id'=a->>'historicoId')
 AND (NOT multi OR ((t->>'createdAt')::timestamptz=stamp AND (h->>'created_at')::timestamptz=stamp)),'recebimento_historico');
 expected:=s;
 p:=p||jsonb_build_object('valor_pago',paid,'valor_multa',fine,'multa_diaria_usada',interest,'saldo_residual',residual,
 'valor_desconto',0,'data_pagamento',dia,'status',CASE WHEN residual=0 THEN 'paga' ELSE 'parcial' END,'updatedAt',np->'updatedAt');
 IF multi THEN p:=p||jsonb_build_object('observacoes',v->'observacoes'); END IF;
 expected:=jsonb_set(expected,'{parcelas}',(SELECT jsonb_agg(CASE WHEN x->>'id'=pid::text THEN p ELSE x END
 ORDER BY CASE WHEN multi THEN 0 ELSE (x->>'numero')::integer END,(x->>'id')::integer) FROM jsonb_array_elements(s->'parcelas') x));
 cs:=CASE WHEN NOT EXISTS(SELECT 1 FROM jsonb_array_elements(expected->'parcelas') x WHERE x->>'status'<>'paga') THEN 'quitado' ELSE 'ativo' END;
 PERFORM relatorios147.exigir((b->'contrato'->>'updatedAt')::timestamptz>=stamp
 AND (b->'contrato'->>'updatedAt')::timestamptz<=(op->>'concluida_em')::timestamptz
 AND (NOT multi OR b->'contrato'->'updatedAt'=np->'updatedAt'),'recebimento_header_instante');
 c:=c||jsonb_build_object('status',cs,'updatedAt',b->'contrato'->'updatedAt');
 expected:=jsonb_set(expected,'{contrato}',c);
 -- Só INSERT de uma perna e um histórico. Igualdade completa rejeita delete/update/extra.
 expected:=jsonb_set(expected,'{ledger}',(SELECT jsonb_agg(x ORDER BY (x->>'id')::integer) FROM jsonb_array_elements(s->'ledger'||jsonb_build_array(t)) x));
 expected:=jsonb_set(expected,'{historico}',(SELECT jsonb_agg(x ORDER BY (x->>'id')::bigint) FROM jsonb_array_elements(s->'historico'||jsonb_build_array(h)) x));
 PERFORM relatorios147.exigir(expected=b,'recebimento_delta_exato');
 res:=jsonb_build_object('success',true,'repetida',false,'operationId',op->>'id','contratoId',cid,'parcelaId',pid,
 'transacaoCaixaId',t->>'id','contaCaixaId',(c->>'conta_caixa_id')::integer,'valorRecebido',cash::numeric(15,2)::text,
 'totalExigido',due::numeric(15,2)::text,'saldoResidual',residual::numeric(15,2)::text,'valorPagoAcumulado',paid::numeric(15,2)::text,
 'status',CASE WHEN residual=0 THEN 'paga' ELSE 'parcial' END,'contratoStatus',cs,'dataPagamento',dia,
 'regra',CASE WHEN multi THEN 'recebimento_multimodal_brt_v1' ELSE 'recebimento_defaults_brt_v1' END);
 PERFORM relatorios147.exigir(op->'resultado'=res,'recebimento_resultado_exato');
 RETURN b;
END $$;

CREATE FUNCTION relatorios147.contrato(uid integer,g bigint,cid integer) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE c public.contratos%ROWTYPE;family147 text:='desconhecida';multi boolean;prova_origem boolean:=false;
 atual jsonb;s jsonb;initial jsonb;ops jsonb;origin_op jsonb;op jsonb;used jsonb:='[]'::jsonb;out_ops jsonb:='[]'::jsonb;
 pids jsonb:='[]'::jsonb;tids jsonb:='[]'::jsonb;oid147 text;origin_id text;t jsonb;h jsonb;e jsonb;
 n integer;matches integer;stamp timestamptz;total integer;reason147 text;code147 text;dto jsonb;
BEGIN
 dto:=jsonb_build_object('ownerId',uid,'generation',g,'contratoId',cid,'familia',family147,
 'leituraIntegral',false,'origemComprovada',false,'cadeiaAteAtualComprovada',false,
 'parcelaIds',pids,'transacaoIds',tids,'operacaoIds',used,'estado','desconhecida','motivos',jsonb_build_array('origem_nao_comprovada'));
 BEGIN
 SELECT * INTO STRICT c FROM public.contratos WHERE id=cid AND user_id=uid;
 -- Referências completas, sem filtrar descendentes externos e sem projetar seus dados.
 PERFORM emprestimos_lista60.obrigacoes51__vinculos_leitura(uid,cid);
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM public.parcelas WHERE contrato_id=cid OFFSET 60 LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.transacoes_caixa WHERE contrato_id=cid OR parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid) OFFSET 201 LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.contrato_historico WHERE contrato_id=cid OFFSET 201 LIMIT 1),'limite_por_contrato');
 -- Tombstones de qualquer geração não voltam ao escopo financeiro operacional.
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM emprestimos_excluidos145.exclusoes WHERE contrato_id=cid LIMIT 1),'excluido145');
 -- Sem inferência de composto/sucessor pela taxa: toda evidência fora da coorte é recusada.
 PERFORM relatorios147.exigir(c.contrato_origem_id IS NULL
 AND NOT EXISTS(SELECT 1 FROM public.contratos WHERE contrato_origem_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM private47.cadeia WHERE cid IN(origem_id,sucessor_id) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.reparcelamento43_cadeia WHERE cid IN(origem_id,sucessor_id) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.reparcelamento43_estados WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM sucessores53.operacoes WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.renovacao_operacoes WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.renovacao_provas WHERE contrato_id=cid LIMIT 1),'sucessao_fora_do_escopo');
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM manutencao44.operacoes WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM obrigacoes51.operacoes WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM obrigacoes51.adicionais WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM inclusao52.adicionais WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM obrigacoes51.cancelamentos WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM obrigacoes51.encerramentos WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM obrigacoes51.arquivos WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM reconciliacao115.journal WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.multa36_origens WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.legados_estados WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.legados_operacoes WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.multimodal_renovacoes WHERE contrato_id=cid LIMIT 1),'familia_adaptada_fora_do_escopo');
 n:=(SELECT count(*) FROM public.emprestimos_rpc_origens WHERE contrato_id=cid)
 +(SELECT count(*) FROM public.multimodal_origens WHERE contrato_id=cid);
 PERFORM relatorios147.exigir(n=1 AND c.modalidade<>'cheque','origem_ausente_ou_sobreposta');
 multi:=EXISTS(SELECT 1 FROM public.multimodal_origens WHERE contrato_id=cid);
 family147:=CASE WHEN multi THEN 'multimodal35' ELSE 'prospectivo22' END;
 ops:=relatorios147.operacoes(cid);
 PERFORM relatorios147.exigir(jsonb_array_length(ops) BETWEEN 1 AND 201,'limite_operacoes');
 -- Valida as posições descobertas, inclusive anexos físicos, ANTES do owner.
 -- O scanner não descarta membro malformado; a cadeia inteira deve ser recusada.
 PERFORM relatorios147.exigir(NOT EXISTS(
 SELECT 1 FROM jsonb_array_elements(ops) x
 CROSS JOIN LATERAL relatorios147.referencias_financeiras(x,'operacao') r WHERE r.tipo='formato'
 UNION ALL
 SELECT 1 FROM public.ciclo_pernas l JOIN jsonb_array_elements(ops) x ON x->>'id'=l.operacao_id::text
 AND x->>'fonte'='ciclo_operacoes' CROSS JOIN LATERAL relatorios147.referencias_financeiras(to_jsonb(l),'perna') r WHERE r.tipo='formato'
 UNION ALL
 SELECT 1 FROM public.multimodal_pernas l JOIN jsonb_array_elements(ops) x ON x->>'id'=l.operacao_id::text
 AND x->>'fonte'='multimodal_operacoes' CROSS JOIN LATERAL relatorios147.referencias_financeiras(to_jsonb(l),'perna') r WHERE r.tipo='formato'
 UNION ALL
 SELECT 1 FROM public.emprestimos_rpc_origens o JOIN jsonb_array_elements(ops) x ON x->>'id'=o.operacao_id::text
 AND x->>'fonte'='emprestimos_rpc_operacoes' CROSS JOIN LATERAL relatorios147.referencias_financeiras(to_jsonb(o),'origem') r WHERE r.tipo='formato'
 UNION ALL
 SELECT 1 FROM public.multimodal_origens o JOIN jsonb_array_elements(ops) x ON x->>'id'=o.operacao_id::text
 AND x->>'fonte'='multimodal_operacoes' CROSS JOIN LATERAL relatorios147.referencias_financeiras(to_jsonb(o),'origem') r WHERE r.tipo='formato'
 ),'referencia_financeira_formato');
 PERFORM relatorios147.exigir(NOT EXISTS(
 WITH locais AS MATERIALIZED (SELECT tipo,valor FROM relatorios147.vinculos_financeiros(cid)), refs AS (
 SELECT r.tipo,r.valor FROM jsonb_array_elements(ops) x
 CROSS JOIN LATERAL relatorios147.referencias_financeiras(x,'operacao') r
 UNION ALL
 SELECT r.tipo,r.valor FROM public.ciclo_pernas l JOIN jsonb_array_elements(ops) x ON x->>'id'=l.operacao_id::text
 AND x->>'fonte'='ciclo_operacoes' CROSS JOIN LATERAL relatorios147.referencias_financeiras(to_jsonb(l),'perna') r
 UNION ALL
 SELECT r.tipo,r.valor FROM public.multimodal_pernas l JOIN jsonb_array_elements(ops) x ON x->>'id'=l.operacao_id::text
 AND x->>'fonte'='multimodal_operacoes' CROSS JOIN LATERAL relatorios147.referencias_financeiras(to_jsonb(l),'perna') r
 UNION ALL
 SELECT r.tipo,r.valor FROM public.emprestimos_rpc_origens o JOIN jsonb_array_elements(ops) x ON x->>'id'=o.operacao_id::text
 AND x->>'fonte'='emprestimos_rpc_operacoes' CROSS JOIN LATERAL relatorios147.referencias_financeiras(to_jsonb(o),'origem') r
 UNION ALL
 SELECT r.tipo,r.valor FROM public.multimodal_origens o JOIN jsonb_array_elements(ops) x ON x->>'id'=o.operacao_id::text
 AND x->>'fonte'='multimodal_operacoes' CROSS JOIN LATERAL relatorios147.referencias_financeiras(to_jsonb(o),'origem') r
 ) SELECT 1 FROM refs r WHERE r.tipo<>'formato' AND NOT EXISTS(SELECT 1 FROM locais v WHERE v.tipo=r.tipo AND v.valor=r.valor)
 ),'referencia_financeira_cruzada');
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ops) x WHERE x->>'user_id' IS DISTINCT FROM uid::text
 OR jsonb_typeof(x->'resultado') IS DISTINCT FROM 'object' OR jsonb_typeof(x->'auditoria') IS DISTINCT FROM 'object'
 OR x->>'concluida_em' IS NULL),'operacao_pendente_ou_owner');
 IF multi THEN
 atual:=emprestimos_lista60.public__multimodal_validar(uid,cid);
 origin_id:=atual->'origem'->>'operacao_id';
 SELECT value INTO STRICT origin_op FROM jsonb_array_elements(ops) WHERE value->>'id'=origin_id AND value->>'fonte'='multimodal_operacoes';
 s:=origin_op->'auditoria'->'depois';
 SELECT to_jsonb(x) INTO STRICT e FROM public.multimodal_estados x WHERE contrato_id=cid;
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ops) x WHERE x->>'fonte'<>'multimodal_operacoes'
 OR x->>'family' NOT IN('multimodal_criar','multimodal_receber')),'journal_sobreposto_ou_manutencao');
 ELSE
 atual:=emprestimos_lista60.public__ciclo_validar(uid,cid);
 origin_id:=atual->'origem'->>'operacao_id';
 SELECT value INTO STRICT origin_op FROM jsonb_array_elements(ops) WHERE value->>'id'=origin_id AND value->>'fonte'='emprestimos_rpc_operacoes';
 SELECT to_jsonb(x) INTO STRICT e FROM public.ciclo_estados x WHERE contrato_id=cid;
 -- Origem anterior à instalação22 nunca é promovida pela existência de journal/estado.
 PERFORM relatorios147.exigir(e->'origem_completa'='true'::jsonb,'origem22_sem_snapshot_integral');
 SELECT to_jsonb(x) INTO STRICT t FROM public.transacoes_caixa x WHERE id=(atual->'origem'->>'transacao_caixa_id')::integer;
 SELECT to_jsonb(x) INTO STRICT h FROM public.contrato_historico x WHERE id=(origin_op->'auditoria'->>'historicoId')::bigint;
 s:=jsonb_build_object('contrato',origin_op->'auditoria'->'contrato','parcelas',origin_op->'auditoria'->'parcelas',
 'ledger',jsonb_build_array(t),'historico',jsonb_build_array(h),'origem',atual->'origem');
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ops) x WHERE x->>'fonte' NOT IN('emprestimos_rpc_operacoes','ciclo_operacoes')),'journal_sobreposto');
 END IF;
 PERFORM relatorios147.origem_validar(uid,cid,origin_op,s,multi);
 -- A criação também exige perna35 imutável correspondente à saída inicial.
 IF multi THEN
 PERFORM relatorios147.exigir(EXISTS(SELECT 1 FROM public.multimodal_pernas l JOIN public.transacoes_caixa fisica147 ON fisica147.id=l.transacao_id
 WHERE l.operacao_id=origin_id::uuid AND l.snapshot=s->'ledger'->0 AND to_jsonb(fisica147)=l.snapshot
 AND l.transacao_id=(s->'origem'->>'transacao_id')::integer),'origem35_perna');
 END IF;
 initial:=s;prova_origem:=true;stamp:=(origin_op->>'concluida_em')::timestamptz;
 -- Criação integral permanece na prova interna, nunca em operacoes/operacaoIds do DTO.
 total:=jsonb_array_length(ops)-1;
 FOR n IN 1..total LOOP
 -- Igualdade completa antes→depois, não ORDER BY UUID nem timestamp como prova.
 SELECT count(*) INTO matches FROM jsonb_array_elements(ops) x WHERE x->>'id'<>origin_id
 AND NOT used @> jsonb_build_array(x->>'id') AND x->'auditoria'->'antes'=s;
 PERFORM relatorios147.exigir(matches=1,'cadeia_ramo_lacuna_ou_evento_extra');
 SELECT value INTO STRICT op FROM jsonb_array_elements(ops) x(value) WHERE value->>'id'<>origin_id
 AND NOT used @> jsonb_build_array(value->>'id') AND value->'auditoria'->'antes'=s;
 PERFORM relatorios147.exigir((op->>'concluida_em')::timestamptz>=stamp,'cadeia_instantes_invertidos');
 s:=relatorios147.recebimento_validar(uid,cid,op,s,multi);
 stamp:=(op->>'concluida_em')::timestamptz;used:=used||jsonb_build_array(op->>'id');
 out_ops:=out_ops||jsonb_build_array(jsonb_build_object('id',op->>'id','user_id',uid,'payload',op->'payload',
 'resultado',op->'resultado','auditoria',op->'auditoria','concluida_em',op->>'concluida_em',
 'fonte',op->>'fonte','family',op->>'family','hash_payload',op->>'hash_payload',
 'payload_canonico147',(op->'payload')::text,'ordem147',n));
 -- Texto JSONB PostgreSQL original: não recanonizar em JS nem recalcular hash do journal.
 END LOOP;
 PERFORM relatorios147.exigir(s=atual AND e->>'user_id'=uid::text AND e->'snapshot'=atual,'terminal_snapshot_fisico');
 IF multi THEN
 PERFORM relatorios147.exigir(e->>'hash_snapshot'=relatorios147.hash(atual)
 AND e->>'operacao_id'=CASE WHEN total=0 THEN origin_id ELSE used->>(total-1) END,'terminal35_estado');
 ELSE
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM public.ciclo_pernas l
 WHERE EXISTS(SELECT 1 FROM relatorios147.referencias_financeiras(to_jsonb(l),'perna') r
 JOIN relatorios147.vinculos_financeiros(cid) v USING(tipo,valor))
 AND NOT used @> jsonb_build_array(l.operacao_id::text)),'perna22_orfa');
 END IF;
 -- Todas pernas associadas ao contrato/parcelas devem estar na cadeia escolhida.
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM public.multimodal_pernas l
 WHERE EXISTS(SELECT 1 FROM relatorios147.referencias_financeiras(to_jsonb(l),'perna') r
 JOIN relatorios147.vinculos_financeiros(cid) v USING(tipo,valor))
 AND NOT used @> jsonb_build_array(l.operacao_id::text) AND (NOT multi OR l.operacao_id::text<>origin_id)),'perna35_orfa');
 pids:=relatorios147.ids(atual->'parcelas');tids:=relatorios147.ids(atual->'ledger');
 dto:=jsonb_build_object('ownerId',uid,'generation',g,'contratoId',cid,'familia',family147,
 'leituraIntegral',true,'origemComprovada',true,'cadeiaAteAtualComprovada',true,'parcelaIds',pids,
 'transacaoIds',tids,'operacaoIds',used,'estado','comprovada','motivos','[]'::jsonb);
 RETURN jsonb_build_object('contrato',dto,'operacoes',out_ops);
 EXCEPTION
 WHEN check_violation THEN
 GET STACKED DIAGNOSTICS reason147=MESSAGE_TEXT;
 -- Só mensagens fechadas emitidas por exigir; erros herdados não expõem detalhes.
 IF reason147 NOT IN('snapshot_formato','snapshot_ids','snapshot_ids_duplicados','snapshot_owner_raiz','snapshot_limite','snapshot_ids_fisicos',
 'renovacao_fora_do_escopo','snapshot_origem','snapshot_parcela_owner','snapshot_ledger_owner','snapshot_historico_owner',
 'operacao_owner_hash_resultado','origem_trilha','origem_agenda','origem_instante','origem35_auditoria','origem35_calculo','origem35_vinculos',
 'origem21_auditoria','origem_header','origem_parcelas','origem_ledger_historico','origem_resultado_exato','recebimento_antes_family',
 'recebimento_payload35','recebimento_ids22','recebimento_data','recebimento_residual','recebimento_parcela_estado','recebimento_encargos',
 'recebimento_valor_modo','recebimento_cotacao_hash','recebimento_perna22_owner','recebimento_perna_exata','recebimento_instantes',
 'recebimento35_dia_instante','referencia_financeira_formato','referencia_financeira_cruzada',
 'recebimento_historico','recebimento_header_instante','recebimento_delta_exato','recebimento_resultado_exato','limite_por_contrato',
 'excluido145','sucessao_fora_do_escopo','familia_adaptada_fora_do_escopo','origem_ausente_ou_sobreposta','limite_operacoes',
 'operacao_pendente_ou_owner','journal_sobreposto_ou_manutencao','origem22_sem_snapshot_integral','journal_sobreposto',
 'origem35_perna','cadeia_ramo_lacuna_ou_evento_extra','cadeia_instantes_invertidos','terminal_snapshot_fisico','terminal35_estado','perna22_orfa','perna35_orfa')
 THEN reason147:='verificador_readonly_recusou'; END IF;
 WHEN insufficient_privilege OR no_data_found OR too_many_rows OR data_exception THEN
 reason147:='evidencia_local_invalida';
 -- NÃO há WHEN OTHERS: classesXX, 57014/timeout, 55P03 e erros globais propagam.
 END;
 dto:=dto||jsonb_build_object('familia',family147,'origemComprovada',prova_origem,'motivos',jsonb_build_array(reason147));
 -- Falha em qualquer ponto descarta TODAS operações e IDs locais, sem prefixo permissível.
 RETURN jsonb_build_object('contrato',dto,'operacoes','[]'::jsonb);
END $$;

CREATE FUNCTION relatorios147.historico(p_user_id integer,p_generation bigint,p_contrato_ids integer[]) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE k integer;cid integer;r jsonb;items jsonb:='[]'::jsonb;ops jsonb:='[]'::jsonb;out147 jsonb;
BEGIN
 -- ACL: apenas service_role executa; owner/sessão vêm do backend autenticado, nunca browser.
 k:=relatorios147.autorizar(p_user_id,p_generation);
 IF p_contrato_ids IS NULL OR array_ndims(p_contrato_ids) IS DISTINCT FROM 1
 OR array_lower(p_contrato_ids,1) IS DISTINCT FROM 1 OR cardinality(p_contrato_ids) NOT BETWEEN 1 AND 50
 OR EXISTS(SELECT 1 FROM unnest(p_contrato_ids) x WHERE x IS NULL OR x<=0)
 OR (SELECT count(DISTINCT x) FROM unnest(p_contrato_ids) x)<>cardinality(p_contrato_ids)
 THEN RAISE EXCEPTION '147 seleção inválida; 1..50 IDs únicos' USING ERRCODE='22023'; END IF;
 -- Atomicidade do escopo: seleção mista falha inteira, sem distinguir IDs alheios/inexistentes.
 IF EXISTS(SELECT 1 FROM unnest(p_contrato_ids) x WHERE NOT EXISTS(SELECT 1 FROM public.contratos c
 WHERE c.id=x AND c.user_id=p_user_id AND (k IS NULL OR c.koletor_id=k)))
 THEN RAISE EXCEPTION '147 seleção fora do escopo' USING ERRCODE='42501'; END IF;
 PERFORM public.caixa37_verificar();PERFORM public.multimodal_verificar();
 PERFORM emprestimos_lista60.verificar();
 FOREACH cid IN ARRAY p_contrato_ids LOOP
 r:=relatorios147.contrato(p_user_id,p_generation,cid);
 items:=items||jsonb_build_array(r->'contrato');ops:=ops||(r->'operacoes');
 IF jsonb_array_length(ops)>1000
 THEN RAISE EXCEPTION '147 envelope excessivo; reduza seleção' USING ERRCODE='54000'; END IF;
 END LOOP;
 -- Uma operação física nunca cobre dois contratos nem duplica pai51+filhos.
 IF (SELECT count(DISTINCT x->>'id') FROM jsonb_array_elements(ops) x)<>jsonb_array_length(ops)
 THEN RAISE EXCEPTION '147 operação sobreposta na seleção' USING ERRCODE='55000'; END IF;
 out147:=jsonb_build_object('versao','historico147_v1','ownerId',p_user_id,'generation',p_generation,
 'contratos',items,'operacoes',ops);
 -- Conta UTF-8 do JSONB FINAL real, incluindo wrapper, escopo e payload canônico.
 IF octet_length(convert_to(out147::text,'UTF8'))>8000000
 THEN RAISE EXCEPTION '147 envelope excessivo; reduza seleção' USING ERRCODE='54000'; END IF;
 RETURN out147;
END $$;

CREATE FUNCTION public.rpc_relatorios_historico147(p_user_id integer,p_generation bigint,p_contrato_ids integer[]) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT relatorios147.historico(p_user_id,p_generation,p_contrato_ids)
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA relatorios147 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_relatorios_historico147(integer,bigint,integer[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_relatorios_historico147(integer,bigint,integer[]) TO service_role;
COMMENT ON FUNCTION public.rpc_relatorios_historico147(integer,bigint,integer[]) IS
 '147 backend-only: snapshots nunca browser; cobertura exige origem integral e cadeia exata. Candidato sem ensaio PG.';
DO $post147$
DECLARE rpc oid:='public.rpc_relatorios_historico147(integer,bigint,integer[])'::regprocedure::oid;
BEGIN
 -- ACLs novas explícitas; não concede USAGE/CREATE privados, SELECT de journals ou exposição PostgREST.
 PERFORM public.multimodal_verificar();
 PERFORM emprestimos_lista60.verificar();
 IF has_schema_privilege('anon','relatorios147','USAGE') OR has_schema_privilege('authenticated','relatorios147','USAGE')
 OR has_schema_privilege('service_role','relatorios147','USAGE')
 OR has_schema_privilege('anon','relatorios147','CREATE') OR has_schema_privilege('authenticated','relatorios147','CREATE')
 OR has_schema_privilege('service_role','relatorios147','CREATE')
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 WHERE p.pronamespace='relatorios147'::regnamespace AND a.grantee<>p.proowner)
 OR EXISTS(SELECT 1 FROM pg_proc p WHERE (p.pronamespace='relatorios147'::regnamespace OR p.oid=rpc)
 AND (p.proowner<>(SELECT oid FROM pg_roles WHERE rolname='postgres') OR NOT p.prosecdef OR p.provolatile NOT IN('s','i')
 OR p.proconfig IS DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC']))
 OR NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid=rpc AND p.provolatile='s' AND p.prokind='f'
 AND p.prorettype='jsonb'::regtype AND p.pronargdefaults=0 AND NOT p.proisstrict)
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 WHERE p.oid=rpc AND a.grantee<>p.proowner AND NOT(a.grantee=(SELECT oid FROM pg_roles WHERE rolname='service_role')
 AND a.grantor=p.proowner AND a.privilege_type='EXECUTE' AND NOT a.is_grantable))
 OR has_function_privilege('anon',rpc,'EXECUTE') OR has_function_privilege('authenticated',rpc,'EXECUTE')
 OR NOT has_function_privilege('service_role',rpc,'EXECUTE')
 THEN RAISE EXCEPTION '147 ACL nova incompatível' USING ERRCODE='55000'; END IF;
END $post147$;
DO $cas147$
DECLARE w record;post37 jsonb;reduced jsonb;funcs jsonb;rpc oid;n integer;assinatura147 text;
BEGIN
 SELECT * INTO STRICT w FROM pg_temp.witness147 LIMIT 1;
 rpc:='public.rpc_relatorios_historico147(integer,bigint,integer[])'::regprocedure::oid;
 post37:=pg_temp.w147_37();
 IF (SELECT count(*) FROM jsonb_array_elements(post37->'funcoes') x WHERE (x->>0)::oid=rpc LIMIT 1)<>1
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(w.raw37->'funcoes') x WHERE (x->>0)::oid=rpc LIMIT 1)
 OR jsonb_array_length(post37->'funcoes')<>jsonb_array_length(w.raw37->'funcoes')+1
 THEN RAISE EXCEPTION '147 delta37 nominal incorreto' USING ERRCODE='55000'; END IF;
 SELECT jsonb_agg(x ORDER BY ord) INTO funcs FROM jsonb_array_elements(post37->'funcoes') WITH ORDINALITY z(x,ord)
 WHERE (x->>0)::oid<>rpc;
 reduced:=jsonb_set(post37,'{funcoes}',funcs);
 -- Remover só o OID nominal novo deve recuperar integralmente a pré-imagem37.
 -- Nenhuma remoção/edição/ACL/config de função antiga, relation/trigger/policy/role é permitida.
 IF reduced IS DISTINCT FROM w.raw37 OR public.caixa37_hash(post37) IS DISTINCT FROM public.caixa37_metadata()
 OR pg_temp.w147_oldbodyacl() IS DISTINCT FROM w.oldbodyacl
 THEN RAISE EXCEPTION '147 deriva37/oldbodyACL fora da única façade' USING ERRCODE='55000'; END IF;
 assinatura147:=public.caixa37_hash(post37);
 UPDATE public.caixa37_manifesto SET assinatura=assinatura147
 WHERE id=1 AND to_jsonb(caixa37_manifesto)=w.seal37;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION '147 CAS37 full old row falhou' USING ERRCODE='55000'; END IF;
 IF (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1)
 IS DISTINCT FROM w.seal37||jsonb_build_object('assinatura',assinatura147)
 OR pg_temp.w147_37() IS DISTINCT FROM post37 OR pg_temp.w147_oldbodyacl() IS DISTINCT FROM w.oldbodyacl
 THEN RAISE EXCEPTION '147 pós-CAS37 divergente' USING ERRCODE='55000'; END IF;
 -- Única coluna persistente alterada é assinatura37; demais manifestos e financeiro intactos.
 PERFORM public.caixa37_verificar();PERFORM emprestimos_lista60.verificar();PERFORM public.multimodal_verificar();
END $cas147$;
COMMIT;
