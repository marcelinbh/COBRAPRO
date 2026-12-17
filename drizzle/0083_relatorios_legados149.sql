-- SQL149: candidato one-shot PG17, NÃO executado/qualificado/publicado.
-- Receipts34 integrais: âncora opaca, nunca origem/capital/juros/ranking.
-- Runtime somente leitura. Único DML persistente: CAS37 nominal na instalação.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='1500ms';
DO $pre149$
DECLARE nome text;
BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')::integer/10000<>17
 OR current_setting('server_encoding')<>'UTF8'
 OR current_setting('transaction_isolation')<>'read committed'
 OR to_regnamespace('relatorios149') IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_proc WHERE proname='rpc_relatorios_receipts149' LIMIT 1)
 THEN RAISE EXCEPTION '149 instalação/contexto incompatível' USING ERRCODE='55000'; END IF;
 IF (SELECT count(*) FROM pg_roles WHERE rolname IN('postgres','service_role','anon','authenticated'))<>4
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('service_role','anon','authenticated') AND (rolsuper OR rolcreaterole OR rolcanlogin))
 OR pg_has_role('anon','service_role','USAGE') OR pg_has_role('authenticated','service_role','USAGE')
 OR pg_has_role('service_role','postgres','USAGE')
 THEN RAISE EXCEPTION '149 roles incompatíveis' USING ERRCODE='55000'; END IF;
 FOREACH nome IN ARRAY ARRAY[
 'relatorios147.exigir(boolean,text)','relatorios147.hash(jsonb)','relatorios147.ids(jsonb)',
 'relatorios147.autorizar(integer,bigint)','relatorios147.vinculos_financeiros(integer)',
 'relatorios148.referencias(jsonb,text)','relatorios148.operacoes(integer)',
 'relatorios148.anexos(integer,jsonb)','relatorios148.historico(integer,bigint,integer[])',
 'emprestimos_lista60.verificar()','emprestimos_lista60.public__legados_snapshot(integer)',
 'emprestimos_lista60.public__caixa37_validar_op(uuid)'
 ] LOOP
 IF NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=to_regprocedure(nome) AND provolatile IN('s','i') AND prosecdef
 AND proowner=(SELECT oid FROM pg_roles WHERE rolname='postgres'))
 THEN RAISE EXCEPTION '149 dependência readonly incompatível' USING ERRCODE='55000'; END IF;
 END LOOP;
 PERFORM public.caixa37_verificar();PERFORM public.multimodal_verificar();PERFORM emprestimos_lista60.verificar();
END $pre149$;
CREATE FUNCTION pg_temp.w149_37() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w149$
SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\'),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated'))));
$w149$;
CREATE FUNCTION pg_temp.w149_oldbodyacl() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $old149$
 SELECT coalesce(jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid),'[]'::jsonb)
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname NOT LIKE 'pg\_%' ESCAPE '\' AND n.nspname NOT IN('information_schema','relatorios149')
 AND p.prokind IN('f','p','w') AND p.oid IS DISTINCT FROM to_regprocedure('public.rpc_relatorios_receipts149(integer,bigint,integer[])')::oid
$old149$;
REVOKE ALL ON FUNCTION pg_temp.w149_37(),pg_temp.w149_oldbodyacl() FROM PUBLIC,anon,authenticated,service_role;
CREATE TEMP TABLE witness149 ON COMMIT DROP AS
 SELECT pg_temp.w149_37() raw37,(SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) seal37,
 pg_temp.w149_oldbodyacl() oldbodyacl;
REVOKE ALL ON TABLE pg_temp.witness149 FROM PUBLIC,anon,authenticated,service_role;
DO $preimage149$ BEGIN
 IF (SELECT seal37 IS NULL OR public.caixa37_hash(raw37) IS DISTINCT FROM seal37->>'assinatura'
 OR public.caixa37_hash(raw37) IS DISTINCT FROM public.caixa37_metadata() FROM pg_temp.witness149 LIMIT 1)
 THEN RAISE EXCEPTION '149 witness37 pré-imagem divergente' USING ERRCODE='55000'; END IF;
END $preimage149$;
CREATE SCHEMA relatorios149 AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA relatorios149 FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA relatorios149 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

CREATE FUNCTION relatorios149.central(s jsonb) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT jsonb_build_object('contrato',s->'contrato','parcelas',s->'parcelas','ledger',s->'ledger','historico',s->'historico')
$$;
CREATE FUNCTION relatorios149.moeda(v numeric) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT v IS NOT NULL AND v::text NOT IN('NaN','Infinity','-Infinity') AND v=round(v,2) AND abs(v)<=9999999999.99
$$;
-- Posições financeiras34. Contextos contas/livroContas NÃO são o universo
-- contratual: outros contratos da mesma conta não descobrem receipts locais.
-- Árvore própria34: contas/livroContas excluídos; sem prova/algoritmo31.
CREATE FUNCTION relatorios149.referencias(j jsonb) RETURNS TABLE(tipo text,valor text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 WITH RECURSIVE pos(doc,ctx) AS (
 SELECT j,'raiz'::text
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
 ('parcela_anterior_id','parcela_ref'),('parcela_sucessora_id','parcela_ref'),('sucessoraId','parcela_ref'),
 ('transacao_id','transacao_ref'),('transacao_caixa_id','transacao_ref'),('transacaoCaixaId','transacao_ref'),('pernaId','transacao_ref'),
 ('historico_id','historico_ref'),('historicoId','historico_ref'),('parcelasIds','parcelas_ids'),
 ('payload','raiz'),('request','raiz'),('resultado','resultado'),('auditoria','raiz'),
 ('financeiro','raiz'),('base','raiz'),('linha_inicial','parcela'),('proposta','raiz'),
 ('antes','raiz'),('depois','raiz'),('contrato','contrato'),('parcelas','parcelas'),
 ('ledger','ledger'),('historico','historico'),('origem','origem'),('cotacao','raiz'),('extra','raiz'),
 ('prova','prova'),('perna_snapshot','transacao'),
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
 OR (ctx IN('operacao','raiz','resultado','contrato','origem','perna','prova') AND jsonb_typeof(doc) NOT IN('object','null'))
$$;
CREATE FUNCTION relatorios149.toca(j jsonb,cid integer) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT EXISTS(SELECT 1 FROM relatorios149.referencias(j) r
 JOIN relatorios147.vinculos_financeiros(cid) v ON r.tipo=v.tipo AND
 CASE WHEN length(r.valor)<=40 AND btrim(r.valor) ~ '^[+]?[0-9]+(\.0+)?$'
 THEN r.valor::numeric=v.valor::numeric ELSE r.valor=v.valor END)
$$;
CREATE FUNCTION relatorios149.operacoes(cid integer) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT coalesce(jsonb_agg(j),'[]'::jsonb) FROM (
 SELECT to_jsonb(o)||jsonb_build_object('fonte','legados_operacoes','payload_canonico149',o.payload::text) j
 FROM public.legados_operacoes o WHERE relatorios149.toca(to_jsonb(o),cid)
 OR EXISTS(SELECT 1 FROM public.legados_auditoria a WHERE a.operacao_id=o.id AND relatorios149.toca(to_jsonb(a),cid))
 LIMIT 202) candidatos
$$;
CREATE FUNCTION relatorios149.auditorias(cid integer,ops jsonb) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT coalesce(jsonb_agg(j),'[]'::jsonb) FROM (
 SELECT to_jsonb(a) j FROM public.legados_auditoria a WHERE relatorios149.toca(to_jsonb(a),cid)
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(ops) o WHERE o->>'id'=a.operacao_id::text)
 LIMIT 202) candidatos
$$;

-- Quatro campos exatos, IDs completos e tipos nativos. As linhas imutáveis de
-- ledger/histórico são conferidas INTEIRAS no físico, não por cinco campos.
CREATE FUNCTION relatorios149.snapshot_validar(uid integer,cid integer,s jsonb) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE c jsonb;p jsonb;t jsonb;h jsonb;ps jsonb;n integer;
BEGIN
 PERFORM relatorios147.exigir(jsonb_typeof(s)='object' AND s ?& ARRAY['contrato','parcelas','ledger','historico']
 AND (SELECT count(*) FROM jsonb_object_keys(s))=4,'snapshot149_formato');
 c:=s->'contrato';
 PERFORM relatorios147.exigir(c=to_jsonb(jsonb_populate_record(NULL::public.contratos,c))
 AND c->>'id'=cid::text AND c->>'user_id'=uid::text AND c->'contrato_origem_id'='null'::jsonb
 AND c->>'modalidade'='mensal' AND c->>'tipo_taxa'='mensal'
 AND c->>'status' IN('ativo','atrasado','quitado')
 AND isfinite((c->>'createdAt')::timestamptz) AND isfinite((c->>'updatedAt')::timestamptz)
 AND EXISTS(SELECT 1 FROM public.clientes x WHERE x.id=(c->>'cliente_id')::integer AND x.user_id=uid)
 AND (c->'koletor_id'='null'::jsonb OR EXISTS(SELECT 1 FROM public.koletores x WHERE x.id=(c->>'koletor_id')::integer AND x.user_id=uid)), 'snapshot149_contrato');
 PERFORM relatorios147.exigir(jsonb_typeof(s->'parcelas')='array' AND jsonb_typeof(s->'ledger')='array'
 AND jsonb_typeof(s->'historico')='array','snapshot149_arrays');
 PERFORM relatorios147.exigir(jsonb_array_length(s->'parcelas') BETWEEN 1 AND 60
 AND jsonb_array_length(s->'ledger')<=201 AND jsonb_array_length(s->'historico')<=201,'limite149_snapshot');
 ps:=relatorios147.ids(s->'parcelas');PERFORM relatorios147.ids(s->'ledger');PERFORM relatorios147.ids(s->'historico');
 PERFORM relatorios147.exigir(ps=relatorios147.ids((SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) FROM public.parcelas x WHERE x.contrato_id=cid)), 'snapshot149_parcelas_universo');
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM relatorios149.referencias(s) r
 WHERE r.tipo='formato' OR NOT EXISTS(SELECT 1 FROM relatorios147.vinculos_financeiros(cid) v WHERE v.tipo=r.tipo AND v.valor=r.valor)), 'snapshot149_referencias');
 PERFORM relatorios147.exigir((SELECT coalesce(jsonb_agg(x ORDER BY (x->>'id')::integer),'[]'::jsonb) FROM jsonb_array_elements(s->'parcelas') x)=s->'parcelas'
 AND (SELECT coalesce(jsonb_agg(x ORDER BY (x->>'id')::integer),'[]'::jsonb) FROM jsonb_array_elements(s->'ledger') x)=s->'ledger'
 AND (SELECT coalesce(jsonb_agg(x ORDER BY (x->>'id')::bigint),'[]'::jsonb) FROM jsonb_array_elements(s->'historico') x)=s->'historico', 'snapshot149_ordem_nativa');
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->'parcelas') x GROUP BY x->>'numero' HAVING count(*)>1),'snapshot149_alias_duplicado');
 FOR p IN SELECT value FROM jsonb_array_elements(s->'parcelas') LOOP
 PERFORM relatorios147.exigir(p=to_jsonb(jsonb_populate_record(NULL::public.parcelas,p))
 AND p->>'user_id'=uid::text AND p->>'contrato_id'=cid::text AND p->'cliente_id'=c->'cliente_id'
 AND (p->'koletor_id'='null'::jsonb OR EXISTS(SELECT 1 FROM public.koletores x WHERE x.id=(p->>'koletor_id')::integer AND x.user_id=uid))
 AND (p->>'numero')::integer>0 AND p->'numero_parcela'=p->'numero'
 AND relatorios149.moeda((p->>'valor')::numeric) AND (p->>'valor')::numeric>0
 AND (p->'valor_original'='null'::jsonb OR p->'valor_original'=p->'valor')
 AND (p->>'saldo_residual')::numeric=0 AND (p->>'valor_juros')::numeric=0
 AND (p->>'valor_multa')::numeric=0 AND (p->>'valor_desconto')::numeric=0
 AND (p->>'multa_manual')::numeric=0 AND (p->>'multa_diaria_usada')::numeric=0
 AND (NOT p ? 'contagem_renovacoes' OR (p->>'contagem_renovacoes')::integer=0)
 AND isfinite((p->>'data_vencimento')::date) AND (p->>'data_vencimento')::date BETWEEN DATE '1900-01-01' AND DATE '9999-12-31'
 AND isfinite((p->>'createdAt')::timestamptz) AND isfinite((p->>'updatedAt')::timestamptz), 'snapshot149_parcela');
 SELECT count(*) INTO n FROM jsonb_array_elements(s->'ledger') x WHERE x->'parcela_id'=p->'id';
 IF p->>'status' IN('pendente','atrasada','atrasado','vencendo_hoje') THEN
 PERFORM relatorios147.exigir(n=0 AND (p->'valor_pago'='null'::jsonb OR (p->>'valor_pago')::numeric=0)
 AND p->'data_pagamento'='null'::jsonb,'snapshot149_aberta');
 ELSE
 PERFORM relatorios147.exigir(p->>'status' IN('paga','pago') AND n=1 AND p->'valor_pago'=p->'valor'
 AND isfinite((p->>'data_pagamento')::date)
 AND EXISTS(SELECT 1 FROM jsonb_array_elements(s->'ledger') x WHERE x->'parcela_id'=p->'id'
 AND x->>'tipo'='entrada' AND x->>'categoria'='pagamento_parcela' AND x->'valor'=p->'valor'
 AND x->'data_transacao'=p->'data_pagamento'),'snapshot149_paga');
 END IF;
 END LOOP;
 FOR t IN SELECT value FROM jsonb_array_elements(s->'ledger') LOOP
 PERFORM relatorios147.exigir(t=to_jsonb(jsonb_populate_record(NULL::public.transacoes_caixa,t))
 AND EXISTS(SELECT 1 FROM public.transacoes_caixa x WHERE x.id=(t->>'id')::integer AND to_jsonb(x)=t)
 AND t->>'user_id'=uid::text AND t->>'contrato_id'=cid::text
 AND EXISTS(SELECT 1 FROM public.contas_caixa x WHERE x.id=(t->>'conta_caixa_id')::integer AND x.user_id=uid)
 AND relatorios149.moeda((t->>'valor')::numeric) AND (t->>'valor')::numeric>0
 AND isfinite((t->>'data_transacao')::date) AND isfinite((t->>'createdAt')::timestamptz)
 AND CASE WHEN t->'parcela_id'='null'::jsonb THEN t->>'tipo'='saida' AND t->>'categoria'='emprestimo_liberado'
 AND t->'conta_caixa_id'=c->'conta_caixa_id' AND t->'valor'=c->'valor_principal' AND t->'data_transacao'=c->'data_inicio'
 ELSE ps @> jsonb_build_array(t->'parcela_id') AND t->>'tipo'='entrada' AND t->>'categoria'='pagamento_parcela' END, 'snapshot149_ledger');
 END LOOP;
 FOR h IN SELECT value FROM jsonb_array_elements(s->'historico') LOOP
 PERFORM relatorios147.exigir(h=to_jsonb(jsonb_populate_record(NULL::public.contrato_historico,h))
 AND EXISTS(SELECT 1 FROM public.contrato_historico x WHERE x.id=(h->>'id')::bigint AND to_jsonb(x)=h)
 AND h->>'user_id'=uid::text AND h->>'contrato_id'=cid::text AND h->>'tipo' IN('criacao','pagamento')
 AND isfinite((h->>'created_at')::timestamptz),'snapshot149_historico');
 END LOOP;
END $$;

-- Contexto por evento, jamais concatenado à cadeia central. Valida todas as
-- linhas históricas nativas; nenhuma recotação/clock/writer/lock financeiro.
CREATE FUNCTION relatorios149.contexto_validar(uid integer,cid integer,s jsonb,aid integer) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE ids integer[];a jsonb;t jsonb;c jsonb:=s->'contrato';core jsonb:=relatorios149.central(s);oid37 uuid;
BEGIN
 PERFORM relatorios147.exigir(jsonb_typeof(s)='object' AND s ?& ARRAY['contrato','parcelas','ledger','historico','contas','livroContas']
 AND (SELECT count(*) FROM jsonb_object_keys(s))=6,'contexto149_formato');
 PERFORM relatorios149.snapshot_validar(uid,cid,core);
 PERFORM relatorios147.exigir(jsonb_typeof(s->'contas')='array' AND jsonb_typeof(s->'livroContas')='array','contexto149_arrays');
 PERFORM relatorios147.exigir(jsonb_array_length(s->'contas') BETWEEN 1 AND 262
 AND jsonb_array_length(s->'livroContas')<=1000,'limite149_contexto');
 ids:=ARRAY[aid,(c->>'conta_caixa_id')::integer]
 ||ARRAY(SELECT (x->>'conta_caixa_id')::integer FROM jsonb_array_elements(s->'parcelas') x)
 ||ARRAY(SELECT (x->>'conta_caixa_id')::integer FROM jsonb_array_elements(s->'ledger') x);
 PERFORM relatorios147.exigir(relatorios147.ids(s->'contas')=(SELECT coalesce(jsonb_agg(v ORDER BY v),'[]'::jsonb)
 FROM (SELECT DISTINCT v FROM unnest(ids) v WHERE v IS NOT NULL) x),'contexto149_contas_universo');
 -- Limite integral do livro ATUAL antes de qualquer materialização extra;
 -- append de outro contrato é permitido, overflow não vira prefixo válido.
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM public.transacoes_caixa tx149
 WHERE tx149.conta_caixa_id=ANY(ids) OFFSET 1000 LIMIT 1),'limite149_livro_atual');
 PERFORM relatorios147.ids(s->'livroContas');
 PERFORM relatorios147.exigir((SELECT jsonb_agg(x ORDER BY (x->>'id')::integer) FROM jsonb_array_elements(s->'contas') x)=s->'contas'
 AND (SELECT coalesce(jsonb_agg(x ORDER BY (x->>'id')::integer),'[]'::jsonb) FROM jsonb_array_elements(s->'livroContas') x)=s->'livroContas','contexto149_ordem');
 FOR a IN SELECT value FROM jsonb_array_elements(s->'contas') LOOP
 PERFORM relatorios147.exigir(a=to_jsonb(jsonb_populate_record(NULL::public.contas_caixa,a))
 AND a->>'user_id'=uid::text AND a->'ativo'='true'::jsonb AND relatorios149.moeda((a->>'saldo')::numeric)
 AND isfinite((a->>'createdAt')::timestamptz) AND isfinite((a->>'updatedAt')::timestamptz)
 AND EXISTS(SELECT 1 FROM public.contas_caixa x WHERE x.id=(a->>'id')::integer AND x.user_id=uid
 AND to_jsonb(x)->'saldo'=a->'saldo')
 AND NOT EXISTS(SELECT 1 FROM public.emprestimos_rpc_origens o JOIN public.contratos x ON x.id=o.contrato_id WHERE x.conta_caixa_id=(a->>'id')::integer)
 AND NOT EXISTS(SELECT 1 FROM public.ciclo_estados e JOIN public.contratos x ON x.id=e.contrato_id WHERE x.conta_caixa_id=(a->>'id')::integer),'contexto149_conta');
 END LOOP;
 FOR t IN SELECT value FROM jsonb_array_elements(s->'livroContas') LOOP
 PERFORM relatorios147.exigir(t=to_jsonb(jsonb_populate_record(NULL::public.transacoes_caixa,t))
 AND t->>'user_id'=uid::text AND (t->>'conta_caixa_id')::integer=ANY(ids)
 AND relatorios149.moeda((t->>'valor')::numeric) AND (t->>'valor')::numeric>0
 AND t->>'tipo' IN('entrada','saida') AND isfinite((t->>'data_transacao')::date)
 AND isfinite((t->>'createdAt')::timestamptz)
 AND EXISTS(SELECT 1 FROM public.transacoes_caixa x WHERE x.id=(t->>'id')::integer AND to_jsonb(x)=t)
 AND (t->'contrato_id'='null'::jsonb OR EXISTS(SELECT 1 FROM public.contratos x WHERE x.id=(t->>'contrato_id')::integer AND x.user_id=uid))
 AND (t->'parcela_id'='null'::jsonb OR EXISTS(SELECT 1 FROM public.parcelas p JOIN public.contratos x ON x.id=p.contrato_id
 WHERE p.id=(t->>'parcela_id')::integer AND p.user_id=uid AND x.user_id=uid AND p.cliente_id=x.cliente_id AND p.contrato_id=(t->>'contrato_id')::integer)), 'contexto149_livro');
 -- Operações37 no livro são somente contexto e usam o clone STABLE60
 -- completo, incluindo cotação/hash/provas congeladas/delta/pins nativos.
 IF t->'parcela_id'='null'::jsonb AND t->'contrato_id'='null'::jsonb THEN
 SELECT cp.operacao_id INTO STRICT oid37 FROM public.caixa37_pernas cp
 JOIN public.caixa37_operacoes co ON co.id=cp.operacao_id
 WHERE cp.transacao_id=(t->>'id')::integer AND cp.user_id=uid AND co.user_id=uid AND cp.snapshot=t;
 PERFORM emprestimos_lista60.public__caixa37_validar_op(oid37);
 ELSE
 PERFORM relatorios147.exigir(NOT(t->>'tipo'='entrada' AND t->'parcela_id'='null'::jsonb),'contexto149_entrada_avulsa');
 END IF;
 END LOOP;
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM public.transacoes_caixa tx149
 WHERE tx149.conta_caixa_id=ANY(ids) AND (tx149.user_id IS DISTINCT FROM uid
 OR NOT EXISTS(SELECT 1 FROM public.contas_caixa ac149 WHERE ac149.id=tx149.conta_caixa_id AND ac149.user_id=uid)
 OR (tx149.contrato_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.contratos co149 WHERE co149.id=tx149.contrato_id AND co149.user_id=uid))
 OR (tx149.parcela_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.parcelas pp149 JOIN public.contratos co149 ON co149.id=pp149.contrato_id
 WHERE pp149.id=tx149.parcela_id AND pp149.user_id=uid AND co149.user_id=uid AND pp149.contrato_id=tx149.contrato_id AND pp149.cliente_id=co149.cliente_id)))), 'contexto149_livro_atual_owner');
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->'ledger') local_tx
 WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->'livroContas') x WHERE x=local_tx)), 'contexto149_ledger_no_livro');
END $$;

CREATE FUNCTION relatorios149.receipt_validar(uid integer,cid integer,op jsonb) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE a jsonb:=op->'auditoria';v jsonb:=op->'payload';s jsonb:=a->'antes';b jsonb:=a->'depois';
 c jsonb:=s->'contrato';p jsonb;np jsonb;t jsonb;h jsonb;q jsonb;ampliado jsonb;expected jsonb;res jsonb;
 cliente jsonb;koletores jsonb;pid integer;aid integer;dia date;cash numeric;done boolean;
 stamp timestamptz;fim timestamptz;audit_stamp timestamptz;
BEGIN
 -- to_jsonb(row) e casts de composite nativo preservam PK/UUID/tipos/campos.
 PERFORM relatorios147.exigir(op-ARRAY['fonte','payload_canonico149','auditoria']=to_jsonb(jsonb_populate_record(NULL::public.legados_operacoes,op))
 AND a=to_jsonb(jsonb_populate_record(NULL::public.legados_auditoria,a))
 AND op->>'fonte'='legados_operacoes' AND op->>'user_id'=uid::text AND op->>'contrato_id'=cid::text
 AND (op->>'id')::uuid IS NOT NULL AND (op->>'chave_idempotencia')::uuid IS NOT NULL
 AND a->>'operacao_id'=op->>'id' AND a->>'user_id'=uid::text
 AND op->>'payload_canonico149'=v::text AND op->>'hash_payload'=relatorios147.hash(v)
 AND a->>'hash_payload'=op->>'hash_payload' AND a->'resultado'=op->'resultado', 'receipt149_journal_audit');
 pid:=(op->>'parcela_id')::integer;aid:=(op->>'conta_id')::integer;
 PERFORM relatorios149.contexto_validar(uid,cid,s,aid);
 PERFORM relatorios149.contexto_validar(uid,cid,b,aid);
 SELECT value INTO STRICT p FROM jsonb_array_elements(s->'parcelas') WHERE value->>'id'=pid::text;
 SELECT value INTO STRICT np FROM jsonb_array_elements(b->'parcelas') WHERE value->>'id'=pid::text;
 SELECT to_jsonb(x) INTO STRICT t FROM public.transacoes_caixa x WHERE x.id=(a->>'transacao_id')::integer;
 SELECT to_jsonb(x) INTO STRICT h FROM public.contrato_historico x WHERE x.id=(a->>'historico_id')::bigint;
 cash:=(p->>'valor')::numeric;dia:=(v->>'dataPagamento')::date;
 stamp:=(np->>'updatedAt')::timestamptz;fim:=(op->>'concluida_em')::timestamptz;audit_stamp:=(a->>'created_at')::timestamptz;
 PERFORM relatorios147.exigir(c->>'status' IN('ativo','atrasado') AND p->>'status' IN('pendente','atrasada','atrasado','vencendo_hoje')
 AND (p->'valor_pago'='null'::jsonb OR (p->>'valor_pago')::numeric=0) AND p->'data_pagamento'='null'::jsonb
 AND (p->>'saldo_residual')::numeric=0
 AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->'ledger') x WHERE x->'parcela_id'=p->'id')
 AND cash>0 AND relatorios149.moeda(cash) AND isfinite(dia) AND dia BETWEEN DATE '1900-01-01' AND DATE '9999-12-31'
 AND isfinite(stamp) AND isfinite(fim) AND isfinite(audit_stamp)
 AND stamp>=(p->>'updatedAt')::timestamptz AND stamp>=(c->>'updatedAt')::timestamptz
 AND audit_stamp>=stamp AND fim>=audit_stamp
 -- INSERTs usam início de transação, podem preceder o relógio dos UPDATEs.
 AND isfinite((t->>'createdAt')::timestamptz) AND (t->>'createdAt')::timestamptz<=stamp
 AND (h->>'created_at')::timestamptz=(t->>'createdAt')::timestamptz
 -- hj é lido ANTES dos writes; não exigir diaBRT(conclusão)=dia efetivo.
 AND dia<=(stamp AT TIME ZONE 'America/Sao_Paulo')::date
 AND dia>=((t->>'createdAt')::timestamptz AT TIME ZONE 'America/Sao_Paulo')::date,'receipt149_integral_instantes');
 SELECT jsonb_build_object('id',x.id,'user_id',x.user_id) INTO STRICT cliente
 FROM public.clientes x WHERE x.id=(c->>'cliente_id')::integer AND x.user_id=uid;
 SELECT jsonb_agg(jsonb_build_object('id',x.id,'user_id',x.user_id) ORDER BY x.id) INTO koletores
 FROM public.koletores x WHERE x.id=(c->>'koletor_id')::integer
 OR x.id IN(SELECT (p149->>'koletor_id')::integer FROM jsonb_array_elements(s->'parcelas') p149);
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(coalesce(koletores,'[]'::jsonb)) x WHERE x->>'user_id' IS DISTINCT FROM uid::text),'receipt149_koletores');
 -- Mesma expressão0052:638..644, com contexto histórico preservado e projeções
 -- nativas id/user_id verificáveis. jsonb_agg vazio é SQL NULL -> JSON null.
 ampliado:=relatorios149.central(s)||jsonb_build_object('cliente',cliente,'contas',s->'contas','koletores',koletores,
 'livroContas',s->'livroContas','regra','recebimento_legado_sem_recalculo_v1','contaDestino',aid,'diaBrt',dia);
 q:=jsonb_build_object('elegivel',true,'regra','recebimento_legado_sem_recalculo_v1','contratoId',cid,'parcelaId',pid,'contaCaixaId',aid,
 'totalExigido',cash::numeric(12,2)::text,'estadoHash',relatorios147.hash(ampliado),'dataPagamento',dia,'validadeDataCivil',dia);
 expected:=jsonb_build_object('userId',uid,'contratoId',cid,'parcelaId',pid,'contaCaixaId',aid,
 'valorRecebido',cash::numeric(12,2)::text,'totalExigido',cash::numeric(12,2)::text,
 'dataPagamento',dia,'estadoHash',relatorios147.hash(ampliado),'regra','recebimento_legado_sem_recalculo_v1','observacoes',v->'observacoes');
 PERFORM relatorios147.exigir(v=expected AND a->'cotacao'=q AND (v->'observacoes'='null'::jsonb
 OR (jsonb_typeof(v->'observacoes')='string' AND length(v->>'observacoes')<=1000)), 'receipt149_cotacao_payload_exatos');
 -- Projetar TODA a perna/histórico via composite nativo. Os campos não
 -- escritos pelo writer devem ser NULL; defaults temporais são preservados.
 expected:=to_jsonb(jsonb_populate_record(NULL::public.transacoes_caixa,jsonb_build_object(
 'id',(a->>'transacao_id')::integer,'user_id',uid,'conta_caixa_id',aid,'contrato_id',cid,'parcela_id',pid,
 'tipo','entrada','categoria','pagamento_parcela','valor',cash,'descricao','Recebimento legado '||(op->>'id'),
 'data_transacao',dia,'createdAt',t->'createdAt')));
 PERFORM relatorios147.exigir(t=expected,'receipt149_perna_inteira');
 expected:=to_jsonb(jsonb_populate_record(NULL::public.contrato_historico,jsonb_build_object(
 'id',(a->>'historico_id')::bigint,'user_id',uid::text,'contrato_id',cid,'tipo','pagamento',
 'descricao','Recebimento legado '||(op->>'id'),'valor_anterior',0,'valor_novo',cash,'created_at',h->'created_at')));
 PERFORM relatorios147.exigir(h=expected,'receipt149_historico_inteiro');
 expected:=s;
 expected:=jsonb_set(expected,'{parcelas}',(SELECT jsonb_agg(CASE WHEN x->>'id'=pid::text THEN
 x||jsonb_build_object('valor_pago',cash,'saldo_residual',0,'status','paga','data_pagamento',dia,'updatedAt',np->'updatedAt')
 ELSE x END ORDER BY (x->>'id')::integer) FROM jsonb_array_elements(s->'parcelas') x));
 expected:=jsonb_set(expected,'{ledger}',(SELECT jsonb_agg(x ORDER BY (x->>'id')::integer) FROM jsonb_array_elements(s->'ledger'||jsonb_build_array(t)) x));
 expected:=jsonb_set(expected,'{historico}',(SELECT jsonb_agg(x ORDER BY (x->>'id')::bigint) FROM jsonb_array_elements(s->'historico'||jsonb_build_array(h)) x));
 SELECT NOT EXISTS(SELECT 1 FROM jsonb_array_elements(expected->'parcelas') x WHERE x->>'status' NOT IN('paga','pago')
 OR x->>'user_id' IS DISTINCT FROM uid::text OR (x->>'saldo_residual')::numeric IS DISTINCT FROM 0::numeric
 OR x->'valor_pago' IS DISTINCT FROM x->'valor'
 OR (x->>'valor_pago')::numeric IS DISTINCT FROM (SELECT sum((l->>'valor')::numeric) FROM jsonb_array_elements(expected->'ledger') l WHERE l->'parcela_id'=x->'id')
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(expected->'ledger') l WHERE l->'parcela_id'=x->'id'
 AND (l->>'user_id' IS DISTINCT FROM uid::text OR l->>'contrato_id' IS DISTINCT FROM cid::text
 OR l->>'tipo' IS DISTINCT FROM 'entrada' OR l->>'categoria' IS DISTINCT FROM 'pagamento_parcela'))) INTO done;
 IF done THEN
 PERFORM relatorios147.exigir(isfinite((b->'contrato'->>'updatedAt')::timestamptz)
 AND (b->'contrato'->>'updatedAt')::timestamptz>=stamp AND (b->'contrato'->>'updatedAt')::timestamptz<=audit_stamp,'receipt149_closure_instante');
 expected:=jsonb_set(expected,'{contrato}',c||jsonb_build_object('status','quitado','updatedAt',b->'contrato'->'updatedAt'));
 END IF;
 expected:=jsonb_set(expected,'{livroContas}',(SELECT jsonb_agg(x ORDER BY (x->>'id')::integer) FROM jsonb_array_elements(s->'livroContas'||jsonb_build_array(t)) x));
 PERFORM relatorios147.exigir(expected=b,'receipt149_delta_todos_campos');
 res:=jsonb_build_object('success',true,'repetida',false,'operationId',(op->>'id')::uuid,'contratoId',cid,'parcelaId',pid,
 'contaCaixaId',aid,'transacaoCaixaId',t->>'id','valorRecebido',cash::numeric(12,2)::text,'totalExigido',cash::numeric(12,2)::text,
 'valorPagoAcumulado',cash::numeric(12,2)::text,'saldoResidual','0.00','status','paga',
 'contratoStatus',CASE WHEN done THEN 'quitado' ELSE c->>'status' END,'dataPagamento',dia,'regra','recebimento_legado_sem_recalculo_v1');
 PERFORM relatorios147.exigir(op->'resultado'=res AND a->'resultado'=res,'receipt149_resultado_exato');
END $$;

CREATE FUNCTION relatorios149.contrato(uid integer,g bigint,cid integer,k integer) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE ops jsonb;audits jsonb;op jsonb;estado jsonb;atual jsonb;s jsonb;initial jsonb;
 used jsonb:='[]'::jsonb;out_ops jsonb:='[]'::jsonb;txids jsonb:='[]'::jsonb;sidecar jsonb;
 matches integer;starts integer;total integer;i integer;stamp timestamptz;ps jsonb;renov149 boolean;
BEGIN
 -- Scanner34 INCONDICIONAL: nenhum filtro de owner, nenhuma delegação148 antes.
 ops:=relatorios149.operacoes(cid);audits:=relatorios149.auditorias(cid,ops);
 -- Autorização da seleção não é uma recusa histórica local e deve propagar.
 IF NOT EXISTS(SELECT 1 FROM public.contratos c WHERE c.id=cid AND c.user_id=uid AND (k IS NULL OR c.koletor_id=k))
 THEN RAISE EXCEPTION '149 seleção fora do escopo' USING ERRCODE='42501'; END IF;
 BEGIN
 IF ops='[]'::jsonb AND audits='[]'::jsonb
 AND NOT EXISTS(SELECT 1 FROM public.legados_estados x WHERE x.contrato_id=cid OR relatorios149.toca(x.snapshot,cid)) THEN
 RETURN jsonb_build_object('contrato',jsonb_build_object('contratoId',cid,'rota','delegar148',
 'coberturaEventos149',NULL,'motivos','[]'::jsonb),'operacoes34','[]'::jsonb);
 END IF;
 total:=jsonb_array_length(ops);
 PERFORM relatorios147.exigir(total BETWEEN 1 AND 201 AND jsonb_array_length(audits)=total,'limite149_operacoes_audits');
 PERFORM relatorios147.exigir(octet_length(convert_to((ops||audits)::text,'UTF8'))<=8000000,'limite149_bytes_locais');
 PERFORM relatorios147.exigir((SELECT count(DISTINCT x->>'id') FROM jsonb_array_elements(ops) x)=total
 AND (SELECT count(DISTINCT x->>'chave_idempotencia') FROM jsonb_array_elements(ops) x)=total
 AND (SELECT count(DISTINCT x->>'operacao_id') FROM jsonb_array_elements(audits) x)=total
 AND (SELECT count(DISTINCT x->>'transacao_id') FROM jsonb_array_elements(audits) x)=total
 AND (SELECT count(DISTINCT x->>'historico_id') FROM jsonb_array_elements(audits) x)=total,'descoberta149_duplicada');
 -- O contexto de conta/livro não transforma referências de outros contratos em
 -- cadeia local. Somente as posições financeiras CENTRAIS devem ser locais.
 PERFORM relatorios147.exigir(NOT EXISTS(
 WITH docs AS (SELECT x doc FROM jsonb_array_elements(ops) x UNION ALL SELECT x FROM jsonb_array_elements(audits) x)
 SELECT 1 FROM docs d CROSS JOIN LATERAL relatorios149.referencias(d.doc) r
 WHERE r.tipo='formato' OR NOT EXISTS(SELECT 1 FROM relatorios147.vinculos_financeiros(cid) v WHERE v.tipo=r.tipo AND v.valor=r.valor)), 'descoberta149_referencia_cruzada');
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(audits) x
 WHERE x->>'user_id' IS DISTINCT FROM uid::text OR (SELECT count(*) FROM jsonb_array_elements(ops) o WHERE o->>'id'=x->>'operacao_id')<>1)
 AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ops) x WHERE x->>'user_id' IS DISTINCT FROM uid::text
 OR x->>'contrato_id' IS DISTINCT FROM cid::text OR (SELECT count(*) FROM jsonb_array_elements(audits) a WHERE a->>'operacao_id'=x->>'id')<>1), 'descoberta149_orfao_owner');
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM public.parcelas WHERE contrato_id=cid OFFSET 60 LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.transacoes_caixa WHERE contrato_id=cid OR parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid) OFFSET 201 LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.contrato_historico WHERE contrato_id=cid OFFSET 201 LIMIT 1),'limite149_fisico');
 -- Opcional no DDL34:202..205 e DDL52:593..596. Nunca resolver a relação
 -- ausente em SELECT estático, criar stub ou remover a exclusão quando presente.
 IF to_regclass('public.parcelas_renovacoes') IS NOT NULL THEN
 EXECUTE 'SELECT EXISTS(SELECT 1 FROM public.parcelas_renovacoes WHERE contrato_id=$1 LIMIT 1)'
 INTO renov149 USING cid;
 PERFORM relatorios147.exigir(NOT renov149,'familia149_fora_do_escopo');
 END IF;
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM emprestimos_excluidos145.exclusoes WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.contratos WHERE contrato_origem_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM private47.cadeia WHERE cid IN(origem_id,sucessor_id) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.reparcelamento43_cadeia WHERE cid IN(origem_id,sucessor_id) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.reparcelamento43_estados WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM sucessores53.operacoes x WHERE x.contrato_id=cid OR relatorios149.toca(to_jsonb(x),cid))
 AND NOT EXISTS(SELECT 1 FROM manutencao44.operacoes x WHERE x.contrato_id=cid OR relatorios149.toca(to_jsonb(x),cid))
 AND NOT EXISTS(SELECT 1 FROM obrigacoes51.operacoes x WHERE x.contrato_id=cid OR relatorios149.toca(to_jsonb(x),cid))
 -- Anexos51/52 têm vínculos contrato/parcela independentes; linha_inicial
 -- dos adicionais é posição nativa de parcela. Sem filtro owner ou journal pai.
 AND NOT EXISTS(SELECT 1 FROM obrigacoes51.adicionais x WHERE relatorios149.toca(to_jsonb(x),cid) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM inclusao52.adicionais x WHERE relatorios149.toca(to_jsonb(x),cid) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM obrigacoes51.cancelamentos x WHERE relatorios149.toca(to_jsonb(x),cid) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM obrigacoes51.encerramentos x WHERE relatorios149.toca(to_jsonb(x),cid) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM obrigacoes51.arquivos x WHERE relatorios149.toca(to_jsonb(x),cid) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM reconciliacao115.journal WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.multa36_origens WHERE contrato_id=cid LIMIT 1)
 -- DDL35:157..162 nomeia os IDs de parcela como anterior_id/nova_id.
 AND NOT EXISTS(SELECT 1 FROM public.multimodal_renovacoes x
 WHERE relatorios149.toca(to_jsonb(x)||jsonb_build_object('parcela_anterior_id',x.anterior_id,'parcela_sucessora_id',x.nova_id),cid) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.ciclo_estados WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.multimodal_estados WHERE contrato_id=cid LIMIT 1)
 -- Exclusão própria149 de journals21/22/35/31, inclusive pendentes e sem
 -- origem/anexo: +CID, 00CID, espaços e CID.0 só descobrem para RECUSAR.
 -- Os helpers148 seguem como exclusão adicional, nunca como único scanner.
 AND NOT EXISTS(SELECT 1 FROM public.emprestimos_rpc_operacoes x WHERE relatorios149.toca(to_jsonb(x),cid) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.ciclo_operacoes x WHERE relatorios149.toca(to_jsonb(x),cid) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.multimodal_operacoes x WHERE relatorios149.toca(to_jsonb(x),cid) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.renovacao_operacoes x WHERE relatorios149.toca(to_jsonb(x),cid) LIMIT 1)
 -- snapshot de perna22/35 é transação nativa (DDL22:48..53/35:155..156).
 -- Enquadrar seu id por perna_snapshot; não interpretar UUID do anexo como ID.
 AND NOT EXISTS(SELECT 1 FROM public.ciclo_pernas x
 WHERE relatorios149.toca(to_jsonb(x)||jsonb_build_object('perna_snapshot',x.snapshot),cid) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.multimodal_pernas x
 WHERE relatorios149.toca(to_jsonb(x)||jsonb_build_object('perna_snapshot',x.snapshot),cid) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.renovacao_provas x WHERE relatorios149.toca(to_jsonb(x),cid) LIMIT 1)
 AND relatorios148.operacoes(cid)='[]'::jsonb
 AND NOT EXISTS(SELECT 1 FROM relatorios148.anexos(cid,'[]'::jsonb))
 AND NOT EXISTS(SELECT 1 FROM public.emprestimos_rpc_origens x WHERE x.contrato_id=cid OR relatorios149.toca(to_jsonb(x),cid))
 AND NOT EXISTS(SELECT 1 FROM public.multimodal_origens x WHERE x.contrato_id=cid OR relatorios149.toca(to_jsonb(x),cid)), 'familia149_fora_do_escopo');
 atual:=emprestimos_lista60.public__legados_snapshot(cid);
 PERFORM relatorios149.snapshot_validar(uid,cid,atual);
 SELECT to_jsonb(x) INTO STRICT estado FROM public.legados_estados x WHERE x.contrato_id=cid;
 PERFORM relatorios147.exigir(estado->>'user_id'=uid::text AND estado->'snapshot'=atual
 AND NOT EXISTS(SELECT 1 FROM public.legados_estados x WHERE x.contrato_id<>cid AND relatorios149.toca(x.snapshot,cid)), 'terminal149_estado');
 -- Descoberta por todos anexos primeiro; só agora montar receipts completos.
 SELECT jsonb_agg(o||jsonb_build_object('auditoria',a) ORDER BY o->>'id') INTO ops
 FROM jsonb_array_elements(ops) o JOIN jsonb_array_elements(audits) a ON a->>'operacao_id'=o->>'id';
 FOR op IN SELECT value FROM jsonb_array_elements(ops) LOOP
 PERFORM relatorios149.receipt_validar(uid,cid,op);
 END LOOP;
 -- Uma única âncora sem predecessor. Comparação EXATAMENTE dos quatro campos;
 -- UUID e relógio não escolhem ordem. Cada journal é consumido uma vez.
 SELECT count(*) INTO starts FROM jsonb_array_elements(ops) o
 WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ops) prev
 WHERE relatorios149.central(prev->'auditoria'->'depois')=relatorios149.central(o->'auditoria'->'antes'));
 PERFORM relatorios147.exigir(starts=1,'cadeia149_ancora_nao_unica');
 SELECT relatorios149.central(o->'auditoria'->'antes') INTO STRICT s FROM jsonb_array_elements(ops) o
 WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ops) prev
 WHERE relatorios149.central(prev->'auditoria'->'depois')=relatorios149.central(o->'auditoria'->'antes'));
 initial:=s;
 -- Âncora opaca não pode conter pagamento já observado sem audit34. Isto
 -- descarta TODA a prova local, não apenas o receipt antigo não reconciliado.
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(initial->'ledger') x WHERE x->>'tipo'='entrada')
 AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(initial->'historico') x WHERE x->>'tipo'='pagamento'), 'ancora149_recebimento_nao_auditado');
 FOR i IN 1..total LOOP
 SELECT count(*) INTO matches FROM jsonb_array_elements(ops) x
 WHERE NOT used @> jsonb_build_array(x->>'id') AND relatorios149.central(x->'auditoria'->'antes')=s;
 PERFORM relatorios147.exigir(matches=1,'cadeia149_ramo_lacuna_ciclo');
 SELECT value INTO STRICT op FROM jsonb_array_elements(ops) x(value)
 WHERE NOT used @> jsonb_build_array(value->>'id') AND relatorios149.central(value->'auditoria'->'antes')=s;
 IF stamp IS NOT NULL THEN
 PERFORM relatorios147.exigir((op->>'concluida_em')::timestamptz>=stamp
 AND EXISTS(SELECT 1 FROM jsonb_array_elements(op->'auditoria'->'depois'->'parcelas') p
 WHERE p->>'id'=op->>'parcela_id' AND (p->>'updatedAt')::timestamptz>=stamp),'cadeia149_instantes');
 END IF;
 stamp:=(op->>'concluida_em')::timestamptz;
 s:=relatorios149.central(op->'auditoria'->'depois');
 used:=used||jsonb_build_array(op->>'id');
 txids:=txids||jsonb_build_array(op->'auditoria'->'transacao_id');
 out_ops:=out_ops||jsonb_build_array(op);
 END LOOP;
 PERFORM relatorios147.exigir(s=atual AND s=estado->'snapshot' AND jsonb_array_length(used)=total,'terminal149_cadeia');
 -- Bijeção TODAS entradas e TODOS históricos pagamento, inclusive âncora.
 PERFORM relatorios147.exigir((SELECT count(*) FROM jsonb_array_elements(atual->'ledger') x WHERE x->>'tipo'='entrada')=total
 AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(atual->'ledger') x WHERE x->>'tipo'='entrada'
 AND (SELECT count(*) FROM jsonb_array_elements(audits) a WHERE a->'transacao_id'=x->'id')<>1)
 AND (SELECT count(*) FROM jsonb_array_elements(atual->'historico') x WHERE x->>'tipo'='pagamento')=total
 AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(atual->'historico') x WHERE x->>'tipo'='pagamento'
 AND (SELECT count(*) FROM jsonb_array_elements(audits) a WHERE a->'historico_id'=x->'id')<>1),'terminal149_bijecao');
 -- Snapshot60 é conferido novamente contra projeção física integral explícita.
 PERFORM relatorios147.exigir(atual=jsonb_build_object(
 'contrato',(SELECT to_jsonb(c) FROM public.contratos c WHERE c.id=cid),
 'parcelas',(SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY p.id),'[]'::jsonb) FROM public.parcelas p WHERE p.contrato_id=cid),
 'ledger',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.id),'[]'::jsonb) FROM public.transacoes_caixa t WHERE t.contrato_id=cid OR t.parcela_id IN(SELECT p.id FROM public.parcelas p WHERE p.contrato_id=cid)),
 'historico',(SELECT coalesce(jsonb_agg(to_jsonb(h) ORDER BY h.id),'[]'::jsonb) FROM public.contrato_historico h WHERE h.contrato_id=cid)), 'terminal149_fisico_integral');
 sidecar:=jsonb_build_object('ownerId',uid,'generation',g,'contratoId',cid,'familia','legado34','estadoEventos','comprovada',
 'leituraIntegral',true,'cadeiaDesdeAncoraAteAtualComprovada',true,'todosRecebimentosObservadosAuditados',true,
 'origemComprovada',false,'composicao','desconhecida','rankingElegivel',false,
 'parcelaIds',relatorios147.ids(atual->'parcelas'),'transacaoIds',relatorios147.ids(atual->'ledger'),
 'operacaoIds',used,'recebimentoTransacaoIds',txids,'ancoraHashPg',relatorios147.hash(initial),'terminalHashPg',relatorios147.hash(atual),
 'motivos','[]'::jsonb,'limitacoes',jsonb_build_array('raiz_legada_nao_atestada','composicao_legada_desconhecida'));
 RETURN jsonb_build_object('contrato',jsonb_build_object('contratoId',cid,'rota','legado34',
 'coberturaEventos149',sidecar,'motivos','[]'::jsonb),'operacoes34',out_ops);
 EXCEPTION WHEN check_violation OR insufficient_privilege OR no_data_found OR too_many_rows OR data_exception THEN
 -- Sem evidência estrangeira, ID aceito, snapshot cru ou prefixo já validado.
 RETURN jsonb_build_object('contrato',jsonb_build_object('contratoId',cid,'rota','recusada',
 'coberturaEventos149',NULL,'motivos',jsonb_build_array('evidencia149_invalida')),'operacoes34','[]'::jsonb);
 -- XX, 57014, 55P03 e falha global não viram recusa local/fallback.
 END;
END $$;

CREATE FUNCTION relatorios149.receipts(p_user_id integer,p_generation bigint,p_contrato_ids integer[]) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE k integer;cid integer;r jsonb;items jsonb:='[]'::jsonb;ops jsonb:='[]'::jsonb;out149 jsonb;
BEGIN
 k:=relatorios147.autorizar(p_user_id,p_generation);
 IF p_contrato_ids IS NULL OR array_ndims(p_contrato_ids) IS DISTINCT FROM 1
 OR array_lower(p_contrato_ids,1) IS DISTINCT FROM 1 OR cardinality(p_contrato_ids) NOT BETWEEN 1 AND 50
 OR EXISTS(SELECT 1 FROM unnest(p_contrato_ids) x WHERE x IS NULL OR x<=0)
 OR (SELECT count(DISTINCT x) FROM unnest(p_contrato_ids) x)<>cardinality(p_contrato_ids)
 THEN RAISE EXCEPTION '149 seleção inválida; 1..50 IDs únicos' USING ERRCODE='22023'; END IF;
 PERFORM public.caixa37_verificar();PERFORM public.multimodal_verificar();PERFORM emprestimos_lista60.verificar();
 FOREACH cid IN ARRAY p_contrato_ids LOOP
 r:=relatorios149.contrato(p_user_id,p_generation,cid,k);
 items:=items||jsonb_build_array(r->'contrato');ops:=ops||(r->'operacoes34');
 IF jsonb_array_length(ops)>1000 THEN RAISE EXCEPTION '149 envelope excessivo; reduza seleção' USING ERRCODE='54000'; END IF;
 END LOOP;
 IF (SELECT count(DISTINCT x->>'id') FROM jsonb_array_elements(ops) x)<>jsonb_array_length(ops)
 OR (SELECT count(DISTINCT x->'auditoria'->>'transacao_id') FROM jsonb_array_elements(ops) x)<>jsonb_array_length(ops)
 OR (SELECT count(DISTINCT x->'auditoria'->>'historico_id') FROM jsonb_array_elements(ops) x)<>jsonb_array_length(ops)
 OR (SELECT count(DISTINCT x->>'chave_idempotencia') FROM jsonb_array_elements(ops) x)<>jsonb_array_length(ops)
 THEN RAISE EXCEPTION '149 receipts sobrepostos na seleção' USING ERRCODE='55000'; END IF;
 out149:=jsonb_build_object('versao','receipts149_v1','ownerId',p_user_id,'generation',p_generation,'contratos',items,'operacoes34',ops);
 IF octet_length(convert_to(out149::text,'UTF8'))>8000000 THEN RAISE EXCEPTION '149 envelope excessivo; reduza seleção' USING ERRCODE='54000'; END IF;
 RETURN out149;
END $$;
CREATE FUNCTION public.rpc_relatorios_receipts149(p_user_id integer,p_generation bigint,p_contrato_ids integer[]) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT relatorios149.receipts(p_user_id,p_generation,p_contrato_ids)
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA relatorios149 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_relatorios_receipts149(integer,bigint,integer[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_relatorios_receipts149(integer,bigint,integer[]) TO service_role;
COMMENT ON FUNCTION public.rpc_relatorios_receipts149(integer,bigint,integer[]) IS
 '149 backend-only: receipts34 integrais desde âncora opaca; origem/composição/ranking não atestados; candidato sem qualificação PG149.';
DO $post149$
DECLARE rpc oid:='public.rpc_relatorios_receipts149(integer,bigint,integer[])'::regprocedure::oid;
BEGIN
 PERFORM public.multimodal_verificar();PERFORM emprestimos_lista60.verificar();
 IF has_schema_privilege('anon','relatorios149','USAGE') OR has_schema_privilege('authenticated','relatorios149','USAGE')
 OR has_schema_privilege('service_role','relatorios149','USAGE')
 OR has_schema_privilege('anon','relatorios149','CREATE') OR has_schema_privilege('authenticated','relatorios149','CREATE')
 OR has_schema_privilege('service_role','relatorios149','CREATE')
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 WHERE p.pronamespace='relatorios149'::regnamespace AND a.grantee<>p.proowner)
 OR EXISTS(SELECT 1 FROM pg_proc p WHERE (p.pronamespace='relatorios149'::regnamespace OR p.oid=rpc)
 AND (p.proowner<>(SELECT oid FROM pg_roles WHERE rolname='postgres') OR NOT p.prosecdef OR p.provolatile<>'s'
 OR p.proconfig IS DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC']))
 OR NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid=rpc AND p.prokind='f'
 AND p.prorettype='jsonb'::regtype AND p.pronargdefaults=0 AND NOT p.proisstrict)
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 WHERE p.oid=rpc AND a.grantee<>p.proowner AND NOT(a.grantee=(SELECT oid FROM pg_roles WHERE rolname='service_role')
 AND a.grantor=p.proowner AND a.privilege_type='EXECUTE' AND NOT a.is_grantable))
 OR has_function_privilege('anon',rpc,'EXECUTE') OR has_function_privilege('authenticated',rpc,'EXECUTE')
 OR NOT has_function_privilege('service_role',rpc,'EXECUTE')
 THEN RAISE EXCEPTION '149 ACL nova incompatível' USING ERRCODE='55000'; END IF;
END $post149$;
DO $cas149$
DECLARE w record;post37 jsonb;reduced jsonb;funcs jsonb;rpc oid;n integer;assinatura149 text;
BEGIN
 SELECT * INTO STRICT w FROM pg_temp.witness149 LIMIT 1;
 rpc:='public.rpc_relatorios_receipts149(integer,bigint,integer[])'::regprocedure::oid;
 post37:=pg_temp.w149_37();
 IF (SELECT count(*) FROM jsonb_array_elements(post37->'funcoes') x WHERE (x->>0)::oid=rpc LIMIT 1)<>1
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(w.raw37->'funcoes') x WHERE (x->>0)::oid=rpc LIMIT 1)
 OR jsonb_array_length(post37->'funcoes')<>jsonb_array_length(w.raw37->'funcoes')+1
 THEN RAISE EXCEPTION '149 delta37 nominal incorreto' USING ERRCODE='55000'; END IF;
 SELECT jsonb_agg(x ORDER BY ord) INTO funcs FROM jsonb_array_elements(post37->'funcoes') WITH ORDINALITY z(x,ord) WHERE (x->>0)::oid<>rpc;
 reduced:=jsonb_set(post37,'{funcoes}',funcs);
 IF reduced IS DISTINCT FROM w.raw37 OR public.caixa37_hash(post37) IS DISTINCT FROM public.caixa37_metadata()
 OR pg_temp.w149_oldbodyacl() IS DISTINCT FROM w.oldbodyacl
 THEN RAISE EXCEPTION '149 deriva37/oldbodyACL fora da única façade' USING ERRCODE='55000'; END IF;
 assinatura149:=public.caixa37_hash(post37);
 UPDATE public.caixa37_manifesto SET assinatura=assinatura149 WHERE id=1 AND to_jsonb(caixa37_manifesto)=w.seal37;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION '149 CAS37 full old row falhou' USING ERRCODE='55000'; END IF;
 IF (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1)
 IS DISTINCT FROM w.seal37||jsonb_build_object('assinatura',assinatura149)
 OR pg_temp.w149_37() IS DISTINCT FROM post37 OR pg_temp.w149_oldbodyacl() IS DISTINCT FROM w.oldbodyacl
 THEN RAISE EXCEPTION '149 pós-CAS37 divergente' USING ERRCODE='55000'; END IF;
 PERFORM public.caixa37_verificar();PERFORM emprestimos_lista60.verificar();PERFORM public.multimodal_verificar();
END $cas149$;
COMMIT;
