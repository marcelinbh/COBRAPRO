-- Histórico148: candidato one-shot PG17; revisão estática, NÃO ensaiado/aplicado.
-- Único DML persistente: CAS full-old-row de assinatura37 na instalação.
-- GET não escreve, não cota, não chama writers nem adota proveniência legada.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='1500ms';
DO $pre148$
DECLARE nome text;
BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')::integer/10000<>17
 OR current_setting('transaction_isolation')<>'read committed'
 OR to_regnamespace('relatorios148') IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_proc WHERE proname='rpc_relatorios_historico148' LIMIT 1)
 THEN RAISE EXCEPTION '148 instalação/contexto incompatível' USING ERRCODE='55000'; END IF;
 IF (SELECT count(*) FROM pg_roles WHERE rolname IN('postgres','service_role','anon','authenticated'))<>4
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('service_role','anon','authenticated') AND (rolsuper OR rolcreaterole OR rolcanlogin))
 OR pg_has_role('anon','service_role','USAGE') OR pg_has_role('authenticated','service_role','USAGE')
 OR pg_has_role('service_role','postgres','USAGE')
 THEN RAISE EXCEPTION '148 roles incompatíveis' USING ERRCODE='55000'; END IF;
 FOREACH nome IN ARRAY ARRAY[
 'relatorios147.exigir(boolean,text)','relatorios147.hash(jsonb)','relatorios147.ids(jsonb)',
 'relatorios147.autorizar(integer,bigint)','relatorios147.operacao_validar(integer,jsonb)',
 'relatorios147.vinculos_financeiros(integer)','relatorios147.contrato(integer,bigint,integer)',
 'emprestimos_lista60.verificar()','emprestimos_lista60.obrigacoes51__vinculos_leitura(integer,integer)',
 'emprestimos_lista60.public__ciclo_validar(integer,integer)',
 'emprestimos_lista60.public__multimodal_moeda(numeric)'
 ] LOOP
 IF NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=to_regprocedure(nome) AND provolatile IN('s','i') AND prosecdef
 AND proowner=(SELECT oid FROM pg_roles WHERE rolname='postgres'))
 THEN RAISE EXCEPTION '148 dependência readonly incompatível' USING ERRCODE='55000'; END IF;
 END LOOP;
 PERFORM public.caixa37_verificar();PERFORM public.multimodal_verificar();PERFORM emprestimos_lista60.verificar();
END $pre148$;
-- Pré-imagem37 literal de0081/0080, catálogo público inteiro, sem excluir predecessor147.
CREATE FUNCTION pg_temp.w148_37() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w148$
SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\'),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated'))));
$w148$;
CREATE FUNCTION pg_temp.w148_oldbodyacl() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $old148$
 SELECT coalesce(jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid),'[]'::jsonb)
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname NOT LIKE 'pg\_%' ESCAPE '\' AND n.nspname NOT IN('information_schema','relatorios148')
 AND p.prokind IN('f','p','w') AND p.oid IS DISTINCT FROM to_regprocedure('public.rpc_relatorios_historico148(integer,bigint,integer[])')::oid
$old148$;
REVOKE ALL ON FUNCTION pg_temp.w148_37(),pg_temp.w148_oldbodyacl() FROM PUBLIC,anon,authenticated,service_role;
CREATE TEMP TABLE witness148 ON COMMIT DROP AS
 SELECT pg_temp.w148_37() raw37,(SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) seal37,
 pg_temp.w148_oldbodyacl() oldbodyacl;
REVOKE ALL ON TABLE pg_temp.witness148 FROM PUBLIC,anon,authenticated,service_role;
DO $preimage148$ BEGIN
 IF (SELECT seal37 IS NULL OR public.caixa37_hash(raw37) IS DISTINCT FROM seal37->>'assinatura'
 OR public.caixa37_hash(raw37) IS DISTINCT FROM public.caixa37_metadata() FROM pg_temp.witness148 LIMIT 1)
 THEN RAISE EXCEPTION '148 witness37 pré-imagem divergente' USING ERRCODE='55000'; END IF;
END $preimage148$;
CREATE SCHEMA relatorios148 AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA relatorios148 FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA relatorios148 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Mesma árvore financeira explícita147, estendida com TODAS posições financeiras31.
-- Não interpreta UUID como posição/ordem financeira. IDs nulos obrigatórios31 são
-- recusados na igualdade exata da prova; null legítimo (parcela da saída/raiz) é permitido.
CREATE FUNCTION relatorios148.referencias(j jsonb,contexto text) RETURNS TABLE(tipo text,valor text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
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
 ('parcela_anterior_id','parcela_ref'),('parcela_sucessora_id','parcela_ref'),('sucessoraId','parcela_ref'),
 ('transacao_id','transacao_ref'),('transacao_caixa_id','transacao_ref'),('transacaoCaixaId','transacao_ref'),('pernaId','transacao_ref'),
 ('historico_id','historico_ref'),('historicoId','historico_ref'),('parcelasIds','parcelas_ids'),
 ('payload','raiz'),('request','raiz'),('resultado','resultado'),('auditoria','raiz'),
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

-- Nenhum predicado owner nesta descoberta: uma prova estrangeira que toca QUALQUER
-- parcela/perna local torna a cadeia desconhecida, inclusive fontes21/22/35.
CREATE FUNCTION relatorios148.operacoes(cid integer) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 WITH vinculos AS MATERIALIZED (SELECT tipo,valor FROM relatorios147.vinculos_financeiros(cid)), candidatos AS (
 SELECT to_jsonb(o)||jsonb_build_object('fonte','emprestimos_rpc_operacoes','family','prospectivo_criar') j
 FROM public.emprestimos_rpc_operacoes o WHERE
 EXISTS(SELECT 1 FROM relatorios148.referencias(to_jsonb(o),'operacao') r JOIN vinculos v USING(tipo,valor))
 OR EXISTS(SELECT 1 FROM public.emprestimos_rpc_origens a WHERE a.operacao_id=o.id
 AND EXISTS(SELECT 1 FROM relatorios148.referencias(to_jsonb(a),'origem') r JOIN vinculos v USING(tipo,valor)))
 UNION ALL
 SELECT to_jsonb(o)||jsonb_build_object('fonte','ciclo_operacoes','family','prospectivo_receber')
 FROM public.ciclo_operacoes o WHERE
 EXISTS(SELECT 1 FROM relatorios148.referencias(to_jsonb(o),'operacao') r JOIN vinculos v USING(tipo,valor))
 OR EXISTS(SELECT 1 FROM public.ciclo_pernas a WHERE a.operacao_id=o.id
 AND EXISTS(SELECT 1 FROM relatorios148.referencias(to_jsonb(a),'perna') r JOIN vinculos v USING(tipo,valor)))
 UNION ALL
 SELECT to_jsonb(o)||jsonb_build_object('fonte','multimodal_operacoes')
 FROM public.multimodal_operacoes o WHERE
 EXISTS(SELECT 1 FROM relatorios148.referencias(to_jsonb(o),'operacao') r JOIN vinculos v USING(tipo,valor))
 OR EXISTS(SELECT 1 FROM public.multimodal_origens a WHERE a.operacao_id=o.id
 AND EXISTS(SELECT 1 FROM relatorios148.referencias(to_jsonb(a),'origem') r JOIN vinculos v USING(tipo,valor)))
 OR EXISTS(SELECT 1 FROM public.multimodal_pernas a WHERE a.operacao_id=o.id
 AND EXISTS(SELECT 1 FROM relatorios148.referencias(to_jsonb(a),'perna') r JOIN vinculos v USING(tipo,valor)))
 UNION ALL
 SELECT to_jsonb(o)||jsonb_build_object('fonte','renovacao_operacoes','family',NULL)
 FROM public.renovacao_operacoes o WHERE
 EXISTS(SELECT 1 FROM relatorios148.referencias(to_jsonb(o),'operacao') r JOIN vinculos v USING(tipo,valor))
 OR EXISTS(SELECT 1 FROM public.renovacao_provas a WHERE a.operacao_id=o.id
 AND EXISTS(SELECT 1 FROM relatorios148.referencias(to_jsonb(a),'prova') r JOIN vinculos v USING(tipo,valor)))
 ), limitado AS (SELECT j FROM candidatos LIMIT 202)
 SELECT coalesce(jsonb_agg(j),'[]'::jsonb) FROM limitado
$$;

CREATE FUNCTION relatorios148.anexos(cid integer,ops jsonb) RETURNS TABLE(fonte text,operacao_id text,doc jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 WITH vinculos AS MATERIALIZED (SELECT tipo,valor FROM relatorios147.vinculos_financeiros(cid)), docs AS (
 SELECT 'emprestimos_rpc_operacoes'::text fonte,a.operacao_id::text,to_jsonb(a) doc,'origem'::text ctx FROM public.emprestimos_rpc_origens a
 UNION ALL SELECT 'ciclo_operacoes',a.operacao_id::text,to_jsonb(a),'perna' FROM public.ciclo_pernas a
 UNION ALL SELECT 'multimodal_operacoes',a.operacao_id::text,to_jsonb(a),'origem' FROM public.multimodal_origens a
 UNION ALL SELECT 'multimodal_operacoes',a.operacao_id::text,to_jsonb(a),'perna' FROM public.multimodal_pernas a
 UNION ALL SELECT 'renovacao_operacoes',a.operacao_id::text,to_jsonb(a),'prova' FROM public.renovacao_provas a
 )
 SELECT d.fonte,d.operacao_id,d.doc FROM docs d WHERE
 EXISTS(SELECT 1 FROM jsonb_array_elements(ops) o WHERE o->>'fonte'=d.fonte AND o->>'id'=d.operacao_id)
 OR EXISTS(SELECT 1 FROM relatorios148.referencias(d.doc,d.ctx) r JOIN vinculos v USING(tipo,valor))
$$;

CREATE FUNCTION relatorios148.descoberta_validar(uid integer,cid integer,ops jsonb) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE anexos jsonb;
BEGIN
 PERFORM relatorios147.exigir(jsonb_array_length(ops) BETWEEN 1 AND 201,'limite_operacoes');
 PERFORM relatorios147.exigir((SELECT count(DISTINCT o->>'id') FROM jsonb_array_elements(ops) o)=jsonb_array_length(ops),'operacao_duplicada148');
 -- Limite antes de materializar anexos; não esconder uma 202a linha pela agregação.
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM relatorios148.anexos(cid,ops) OFFSET 402 LIMIT 1),'limite_anexos148');
 SELECT coalesce(jsonb_agg(jsonb_build_object('fonte',a.fonte,'operacao_id',a.operacao_id,'doc',a.doc)),'[]'::jsonb)
 INTO anexos FROM relatorios148.anexos(cid,ops) a;
 -- Primeiro formato/todos vínculos; só depois examinar owner, inclusive owner NULL.
 PERFORM relatorios147.exigir(NOT EXISTS(
 WITH documentos AS (SELECT o doc,'operacao'::text ctx FROM jsonb_array_elements(ops) o
 UNION ALL SELECT a->'doc',CASE WHEN a->'doc' ? 'snapshot' THEN 'perna' ELSE 'raiz' END FROM jsonb_array_elements(anexos) a)
 SELECT 1 FROM documentos d CROSS JOIN LATERAL relatorios148.referencias(d.doc,d.ctx) r WHERE r.tipo='formato'
 ),'referencia_financeira_formato');
 PERFORM relatorios147.exigir(NOT EXISTS(
 WITH locais AS MATERIALIZED (SELECT tipo,valor FROM relatorios147.vinculos_financeiros(cid)),
 documentos AS (SELECT o doc,'operacao'::text ctx FROM jsonb_array_elements(ops) o
 UNION ALL SELECT a->'doc',CASE WHEN a->'doc' ? 'snapshot' THEN 'perna' ELSE 'raiz' END FROM jsonb_array_elements(anexos) a)
 SELECT 1 FROM documentos d CROSS JOIN LATERAL relatorios148.referencias(d.doc,d.ctx) r
 WHERE r.tipo<>'formato' AND NOT EXISTS(SELECT 1 FROM locais v WHERE v.tipo=r.tipo AND v.valor=r.valor)
 ),'referencia_financeira_cruzada');
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(anexos) a
 -- Perna35 nativa NÃO tem user_id: owner é o snapshot exato da transação,
 -- ligado à operação35 (owner validado abaixo); não inventar coluna/proveniência.
 WHERE (CASE WHEN a->>'fonte'='multimodal_operacoes' AND a->'doc' ? 'snapshot'
 THEN a->'doc'->'snapshot'->>'user_id' ELSE a->'doc'->>'user_id' END) IS DISTINCT FROM uid::text
 OR a->>'operacao_id' IS NULL
 OR (SELECT count(*) FROM jsonb_array_elements(ops) o WHERE o->>'fonte'=a->>'fonte' AND o->>'id'=a->>'operacao_id')<>1
 ),'anexo_orfao_ou_owner148');
 -- Cada operação suportada tem um único anexo de cada espécie nativa.35 tem
 -- origem + perna na criação: não confundir espécies nem conceder manutenção35.
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(anexos) a
 GROUP BY a->>'fonte',a->>'operacao_id',CASE WHEN a->'doc' ? 'transacao_id' AND a->'doc' ? 'snapshot' THEN 'perna' ELSE 'origem_prova' END
 HAVING count(*)<>1),'anexo_duplicado148');
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ops) o
 WHERE o->>'user_id' IS DISTINCT FROM uid::text OR jsonb_typeof(o->'resultado') IS DISTINCT FROM 'object'
 OR jsonb_typeof(o->'auditoria') IS DISTINCT FROM 'object' OR o->>'concluida_em' IS NULL),'operacao_pendente_ou_owner');
END $$;

-- Histórico31 tem uma parcela na origem e duas no físico atual. Ao contrário147,
-- validar SUBCONJUNTO físico nesta etapa; a igualdade integral é obrigatória no terminal.
CREATE FUNCTION relatorios148.snapshot_validar(uid integer,cid integer,s jsonb) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE c jsonb;origem jsonb;p jsonb;t jsonb;h jsonb;ps jsonb;
BEGIN
 PERFORM relatorios147.exigir(jsonb_typeof(s)='object' AND s ?& ARRAY['contrato','parcelas','ledger','historico','origem']
 AND (SELECT count(*) FROM jsonb_object_keys(s))=5,'snapshot_formato');
 c:=s->'contrato';
 PERFORM relatorios147.exigir(jsonb_typeof(c)='object' AND c->>'id'=cid::text AND c->>'user_id'=uid::text
 AND c->'contrato_origem_id'='null'::jsonb AND c->>'status' IN('ativo','quitado'),'snapshot_owner_raiz');
 PERFORM relatorios147.exigir(jsonb_typeof(s->'parcelas')='array' AND jsonb_typeof(s->'ledger')='array'
 AND jsonb_typeof(s->'historico')='array','snapshot_formato');
 PERFORM relatorios147.exigir(jsonb_array_length(s->'parcelas') BETWEEN 1 AND 60
 AND jsonb_array_length(s->'ledger') BETWEEN 1 AND 201 AND jsonb_array_length(s->'historico') BETWEEN 1 AND 201,'snapshot_limite');
 ps:=relatorios147.ids(s->'parcelas');PERFORM relatorios147.ids(s->'ledger');PERFORM relatorios147.ids(s->'historico');
 PERFORM relatorios147.exigir(NOT EXISTS(
 SELECT 1 FROM relatorios148.referencias(s,'raiz') r WHERE r.tipo<>'formato'
 AND NOT EXISTS(SELECT 1 FROM relatorios147.vinculos_financeiros(cid) v WHERE v.tipo=r.tipo AND v.valor=r.valor)
 ),'snapshot_ids_fisicos');
 SELECT to_jsonb(o) INTO STRICT origem FROM public.emprestimos_rpc_origens o WHERE contrato_id=cid;
 PERFORM relatorios147.exigir(origem->>'user_id'=uid::text AND s->'origem'=origem,'snapshot_origem');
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

-- Cópia nominal da recomposição de origem147; única troca estrutural é o
-- snapshot148 (subconjunto histórico). Caminho35 proibido aqui, mantido em147.
CREATE FUNCTION relatorios148.origem_validar(uid integer,cid integer,op jsonb,s jsonb,multi boolean) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE c jsonb:=s->'contrato';v jsonb:=op->'payload';p jsonb;t jsonb;h jsonb;calc jsonb;ids jsonb;
 n integer;i integer:=0;total numeric;juros numeric;ref numeric;jr numeric;vl numeric;jl numeric;stamp timestamptz;hoje date;expected jsonb;
BEGIN
 PERFORM relatorios147.operacao_validar(uid,op);
 PERFORM relatorios148.snapshot_validar(uid,cid,s);
 PERFORM relatorios147.exigir(NOT multi,'origem148_apenas21');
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
 PERFORM relatorios147.exigir(v=jsonb_build_object('regra','mensal_simples_v1','userId',uid,
 'clienteId',(c->>'cliente_id')::integer,'contaCaixaId',(c->>'conta_caixa_id')::integer,
 'modalidade','mensal','tipoTaxa','mensal','valorPrincipal',(c->>'valor_principal')::numeric(15,2)::text,
 'taxaJuros',(c->>'taxa_juros')::numeric(5,2)::text,'numeroParcelas',n,'dataInicio',(c->>'data_inicio')::date,
 'dataDesembolso',(c->>'data_inicio')::date,'vencimentos',v->'vencimentos',
 'descricao',nullif(btrim(c->>'descricao'),''),'observacoes',nullif(btrim(c->>'observacoes'),''),'encargos','defaults_catalogo')
 AND (c->>'descricao' IS NULL OR length(c->>'descricao')<=2000)
 AND (c->>'observacoes' IS NULL OR length(c->>'observacoes')<=4000)
 AND isfinite(hoje) AND hoje BETWEEN DATE '1900-01-01' AND DATE '9999-12-31'
 AND (op->'auditoria')-'dataCivilCriacaoBrt'=jsonb_build_object('acao','criacao_emprestimo',
 'hashPayload',op->>'hash_payload','payload',v,'resultado',expected,'historicoId',h->>'id',
 'jurosEmbutidos',true,'contrato',c,'parcelas',s->'parcelas'),'origem148_payload_auditoria21');
END $$;


CREATE FUNCTION relatorios148.renovacao_validar(uid integer,cid integer,op jsonb,s jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE a jsonb:=op->'auditoria';v jsonb:=op->'payload';b jsonb:=a->'depois';c jsonb:=s->'contrato';
 p jsonb;np jsonb;sucessora jsonb;t jsonb;h jsonb;prova jsonb;q jsonb;expected jsonb;res jsonb;vp jsonb;ep jsonb;
 pid integer;sid integer;dia date;venc date;stamp timestamptz;principal numeric;juros numeric;fine numeric;interest numeric;cash numeric;total numeric;
BEGIN
 PERFORM relatorios147.operacao_validar(uid,op);
 PERFORM relatorios148.snapshot_validar(uid,cid,s);PERFORM relatorios148.snapshot_validar(uid,cid,b);
 PERFORM relatorios147.exigir(op->>'fonte'='renovacao_operacoes' AND op->'family'='null'::jsonb
 AND a->'antes'=s AND op->>'contrato_id'=cid::text
 AND c->>'status'='ativo' AND c->>'modalidade'='mensal' AND c->>'tipo_taxa'='mensal'
 AND c->>'num_parcelas'='1' AND c->>'numero_parcelas'='1'
 AND jsonb_array_length(s->'parcelas')=1 AND jsonb_array_length(s->'ledger')=1
 AND jsonb_array_length(s->'historico')=1 AND jsonb_array_length(b->'parcelas')=2,'renovacao31_primeira_intacta');
 p:=s->'parcelas'->0;pid:=(p->>'id')::integer;
 PERFORM relatorios147.exigir(op->>'parcela_id'=pid::text AND v->>'parcelaId'=pid::text
 AND p->>'numero'='1' AND p->>'numero_parcela'='1'
 AND p->>'status' IN('pendente','atrasada','vencendo_hoje')
 AND (p->>'valor_pago')::numeric=0 AND (p->>'saldo_residual')::numeric=0
 AND (p->>'valor_desconto')::numeric=0 AND (p->>'valor_multa')::numeric=0
 AND (p->>'multa_diaria_usada')::numeric=0 AND (p->>'multa_manual')::numeric=0
 AND p->'data_pagamento'='null'::jsonb AND p->'valor'=p->'valor_original','renovacao31_parcela_intacta');
 SELECT value INTO STRICT np FROM jsonb_array_elements(b->'parcelas') WHERE value->>'id'=pid::text;
 SELECT value INTO STRICT sucessora FROM jsonb_array_elements(b->'parcelas') WHERE value->>'id'<>pid::text;
 sid:=(sucessora->>'id')::integer;stamp:=(np->>'updatedAt')::timestamptz;dia:=(v->>'dataPagamento')::date;
 PERFORM relatorios147.exigir(isfinite(stamp) AND isfinite(dia) AND dia BETWEEN DATE '1900-01-01' AND DATE '9999-12-31'
 AND dia=(stamp AT TIME ZONE 'America/Sao_Paulo')::date
 AND dia=((op->>'concluida_em')::timestamptz AT TIME ZONE 'America/Sao_Paulo')::date
 AND stamp>=(c->>'updatedAt')::timestamptz AND stamp<=(op->>'concluida_em')::timestamptz,'renovacao31_instantes_brt');
 principal:=(c->>'valor_principal')::numeric;juros:=(p->>'valor_juros')::numeric;
 PERFORM relatorios147.exigir(principal>0 AND juros>0 AND (p->>'valor_original')::numeric-juros=principal
 AND juros=round(principal*(c->>'taxa_juros')::numeric/100,2),'renovacao31_principal_juros');
 fine:=CASE WHEN dia>(p->>'data_vencimento')::date THEN round((p->>'valor_original')::numeric*(c->>'multa_atraso')::numeric/100,2) ELSE 0 END;
 interest:=round((p->>'valor_original')::numeric*(c->>'juros_mora_diario')::numeric/100*greatest(0,dia-(p->>'data_vencimento')::date),2);
 cash:=juros+fine+interest;total:=principal+juros;
 venc:=(greatest((p->>'data_vencimento')::date,dia)+interval '1 month')::date;
 PERFORM relatorios147.exigir(isfinite(venc) AND venc<=DATE '9999-12-31'
 AND emprestimos_lista60.public__multimodal_moeda(cash) AND cash>0 AND cash<=9999999999.99
 AND emprestimos_lista60.public__multimodal_moeda(total) AND total<=9999999999.99,'renovacao31_limite');
 q:=jsonb_build_object('elegivel',true,'contratoId',cid,'parcelaId',pid,'contaCaixaId',(c->>'conta_caixa_id')::integer,
 'jurosEmbutidos',juros::numeric(15,2)::text,'multa',fine::numeric(15,2)::text,'mora',interest::numeric(15,2)::text,'totalExigido',cash::numeric(15,2)::text,
 'principalAntes',principal::numeric(15,2)::text,'principalDepois',principal::numeric(15,2)::text,'principalPago','0.00',
 'novoJuros',juros::numeric(15,2)::text,'novoTotal',total::numeric(15,2)::text,'novoVencimento',venc,
 'vencimento',(p->>'data_vencimento')::date,'dataPagamento',dia,'expiraEm',to_char(dia+1,'YYYY-MM-DD')||'T00:00:00-03:00',
 'estadoHash',relatorios147.hash(s),'regra','renovacao_juros_mensal_brt_v1');
 q:=q||jsonb_build_object('cotacaoHash',relatorios147.hash(q));
 vp:=jsonb_build_object('userId',uid,'contratoId',cid,'parcelaId',pid,'valorRecebido',cash::numeric(15,2)::text,
 'totalExigido',cash::numeric(15,2)::text,'dataPagamento',dia,'estadoHash',relatorios147.hash(s),
 'cotacaoHash',q->>'cotacaoHash','regra','renovacao_juros_mensal_brt_v1');
 PERFORM relatorios147.exigir(v=vp AND a->'cotacao'=q,'renovacao31_cotacao_payload');
 SELECT to_jsonb(r) INTO STRICT prova FROM public.renovacao_provas r WHERE operacao_id=(op->>'id')::uuid;
 SELECT to_jsonb(x) INTO STRICT t FROM public.transacoes_caixa x WHERE id=(prova->>'transacao_id')::integer;
 SELECT value INTO STRICT h FROM jsonb_array_elements(b->'historico') x(value)
 WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->'historico') old148 WHERE old148->>'id'=x.value->>'id');
 PERFORM relatorios147.exigir(t->>'user_id'=uid::text AND t->>'contrato_id'=cid::text AND t->>'parcela_id'=pid::text
 AND t->'conta_caixa_id'=c->'conta_caixa_id' AND t->>'tipo'='entrada' AND t->>'categoria'='renovacao_juros'
 AND (t->>'valor')::numeric=cash AND t->>'data_transacao'=dia::text
 AND t->>'descricao'='Renovação prospectiva '||(op->>'id') AND (t->>'createdAt')::timestamptz=stamp,'renovacao31_perna');
 ep:=jsonb_build_object('operacao_id',op->>'id','user_id',uid,'contrato_id',cid,'parcela_anterior_id',pid,
 'parcela_sucessora_id',sid,'transacao_id',(t->>'id')::integer,'principal_antes',principal,'principal_depois',principal,'principal_pago',0,
 'juros_pagos',juros,'multa_paga',fine,'mora_paga',interest,'valor_recebido',cash,'cotacao',q,'perna_snapshot',t,'regra','renovacao_juros_mensal_brt_v1');
 PERFORM relatorios147.exigir(prova=ep AND a->'prova'=prova,'renovacao31_prova_exata');
 PERFORM relatorios147.exigir(h->>'id'=a->>'historicoId' AND h->>'user_id'=uid::text AND h->>'contrato_id'=cid::text
 AND h->>'tipo'='renovacao' AND h->>'descricao'='Renovação prospectiva '||(op->>'id')||'; principal transferido, não quitado'
 AND (h->>'valor_anterior')::numeric=0 AND (h->>'valor_novo')::numeric=cash AND (h->>'created_at')::timestamptz=stamp,'renovacao31_historico');
 -- 0031 linhas411..445: antecessora atualizada, sucessora clonada DESSA linha,
 -- header corrente, UMA entrada e UM histórico. Nenhum outro campo pode mudar.
 expected:=s;
 p:=p||jsonb_build_object('valor_pago',cash,'valor_multa',fine,'multa_diaria_usada',interest,
 'saldo_residual',principal,'data_pagamento',dia,'status','renovada','updatedAt',np->'updatedAt');
 np:=p||jsonb_build_object('id',sid,'numero',2,'numero_parcela',2,'valor',total,'valor_original',total,'valor_juros',juros,
 'valor_pago',0,'valor_multa',0,'multa_diaria_usada',0,'saldo_residual',0,'data_pagamento',NULL,
 'data_vencimento',venc,'status','pendente','observacoes',NULL,'createdAt',p->'updatedAt','updatedAt',p->'updatedAt');
 PERFORM relatorios147.exigir(np=sucessora AND sid<>pid,'renovacao31_sucessora_exata');
 expected:=jsonb_set(expected,'{parcelas}',jsonb_build_array(p,np));
 c:=c||jsonb_build_object('num_parcelas',2,'numero_parcelas',2,'valor_parcela',total,'total_contrato',total,
 'data_vencimento',venc,'dia_vencimento',extract(day FROM venc)::integer,'updatedAt',p->'updatedAt');
 expected:=jsonb_set(expected,'{contrato}',c);
 expected:=jsonb_set(expected,'{ledger}',(SELECT jsonb_agg(x ORDER BY (x->>'id')::integer) FROM jsonb_array_elements(s->'ledger'||jsonb_build_array(t)) x));
 expected:=jsonb_set(expected,'{historico}',(SELECT jsonb_agg(x ORDER BY (x->>'id')::bigint) FROM jsonb_array_elements(s->'historico'||jsonb_build_array(h)) x));
 PERFORM relatorios147.exigir(expected=b,'renovacao31_delta_exato');
 res:=jsonb_build_object('success',true,'repetida',false,'operationId',op->>'id','contratoId',cid,'parcelaId',pid,'sucessoraId',sid,
 'transacaoCaixaId',t->>'id','contaCaixaId',(c->>'conta_caixa_id')::integer,'valorRecebido',cash::numeric(15,2)::text,'totalExigido',cash::numeric(15,2)::text,
 'jurosPagos',juros::numeric(15,2)::text,'multaPaga',fine::numeric(15,2)::text,'moraPaga',interest::numeric(15,2)::text,
 'principalPago','0.00','principalAntes',principal::numeric(15,2)::text,'principalDepois',principal::numeric(15,2)::text,
 'status','renovada','contratoStatus','ativo','novoTotal',total::numeric(15,2)::text,'novoJuros',juros::numeric(15,2)::text,
 'novoVencimento',venc,'dataPagamento',dia,'estadoHash',relatorios147.hash(s),'cotacaoHash',q->>'cotacaoHash','regra','renovacao_juros_mensal_brt_v1');
 PERFORM relatorios147.exigir(op->'resultado'=res AND a=jsonb_build_object('antes',s,'depois',b,'payload',v,
 'hashPayload',op->>'hash_payload','cotacao',q,'prova',prova,'historicoId',h->>'id','resultado',res),'renovacao31_resultado_auditoria');
 RETURN b;
END $$;

-- Adaptação nominal147 para recebimentos22 APÓS renovacao_validar integral.
-- transferida é obtida exclusivamente do delta31 já aceito, não do status isolado.
-- Antecessora continua byte-igual: delta exato não permite sua mutação.
CREATE FUNCTION relatorios148.recebimento_validar(uid integer,cid integer,op jsonb,s jsonb,transferida integer) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE multi boolean:=false;a jsonb:=op->'auditoria';v jsonb:=op->'payload';b jsonb:=a->'depois';c jsonb:=s->'contrato';p jsonb;np jsonb;t jsonb;h jsonb;leg jsonb;
 q jsonb;expect_q jsonb;expected jsonb;res jsonb;pid integer;dia date;stamp timestamptz;cash numeric;due numeric;paid numeric;residual numeric;fine numeric;interest numeric;cs text;desc147 text;
BEGIN
 PERFORM relatorios147.operacao_validar(uid,op);
 PERFORM relatorios148.snapshot_validar(uid,cid,b);
 PERFORM relatorios147.exigir(op->>'fonte'='ciclo_operacoes' AND transferida IS NOT NULL
 AND jsonb_array_length(s->'parcelas')=2
 AND EXISTS(SELECT 1 FROM jsonb_array_elements(s->'parcelas') x WHERE x->>'id'=transferida::text AND x->>'status'='renovada')
 AND v->>'parcelaId'<>transferida::text,'recebimento148_somente_sucessora');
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
 AND cash<=9999999999.99 AND due<=9999999999.99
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
 AND isfinite((t->>'createdAt')::timestamptz) AND isfinite((h->>'created_at')::timestamptz)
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
 cs:=CASE WHEN NOT EXISTS(SELECT 1 FROM jsonb_array_elements(expected->'parcelas') x WHERE x->>'status'<>'paga' AND x->>'id'<>transferida::text) THEN 'quitado' ELSE 'ativo' END;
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
 -- 0031 preserva o payload22 original: STRING decimal com duas casas,
 -- observacoes normalizadas, nenhuma chave extra. Nunca re-hash de DTO adaptado.
 PERFORM relatorios147.exigir(v=jsonb_build_object('userId',uid,'contratoId',cid,'parcelaId',pid,
 'valorRecebido',cash::numeric(15,2)::text,'totalExigido',due::numeric(15,2)::text,'dataPagamento',dia,
 'estadoHash',relatorios147.hash(s),'modo',v->>'modo','observacoes',nullif(btrim(v->>'observacoes'),''),
 'regra','recebimento_defaults_brt_v1') AND (v->>'observacoes' IS NULL OR length(v->>'observacoes')<=1000)
 AND a=jsonb_build_object('hashPayload',op->>'hash_payload','payload',v,'antes',s,'depois',b,
 'cotacao',expect_q,'pernaId',t->>'id','historicoId',h->>'id','resultado',res),'recebimento148_auditoria_payload');
 RETURN b;
END $$;


CREATE FUNCTION relatorios148.contrato(uid integer,g bigint,cid integer) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE c public.contratos%ROWTYPE;family148 text:='desconhecida';prova_origem boolean:=false;
 atual jsonb;s jsonb;initial jsonb;ops jsonb;origin_op jsonb;op jsonb;used jsonb:='[]'::jsonb;out_ops jsonb:='[]'::jsonb;
 origin_id text;t jsonb;h jsonb;e jsonb;renovacao_id text;transferida integer;
 n integer;matches integer;stamp timestamptz;total integer;dto jsonb;
BEGIN
 dto:=jsonb_build_object('ownerId',uid,'generation',g,'contratoId',cid,'familia',family148,
 'leituraIntegral',false,'origemComprovada',false,'cadeiaAteAtualComprovada',false,
 'parcelaIds','[]'::jsonb,'transacaoIds','[]'::jsonb,'operacaoIds','[]'::jsonb,'estado','desconhecida','motivos',jsonb_build_array('origem_nao_comprovada'));
 BEGIN
 SELECT * INTO STRICT c FROM public.contratos WHERE id=cid AND user_id=uid;
 PERFORM emprestimos_lista60.obrigacoes51__vinculos_leitura(uid,cid);
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM public.parcelas WHERE contrato_id=cid OFFSET 60 LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.transacoes_caixa WHERE contrato_id=cid OR parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid) OFFSET 201 LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.contrato_historico WHERE contrato_id=cid OFFSET 201 LIMIT 1),'limite_por_contrato');
 -- Esta descoberta é feita também ANTES de delegar famílias147: anexos31 externos
 -- não podem desaparecer porque a linha principal declara outro contrato/owner.
 ops:=relatorios148.operacoes(cid);
 PERFORM relatorios148.descoberta_validar(uid,cid,ops);
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ops) o WHERE o->>'fonte'='renovacao_operacoes')
 AND NOT EXISTS(SELECT 1 FROM relatorios148.anexos(cid,ops) a WHERE a.fonte='renovacao_operacoes') THEN
 RETURN relatorios147.contrato(uid,g,cid);
 END IF;
 family148:='prospectivo31';
 PERFORM relatorios147.exigir(NOT EXISTS(SELECT 1 FROM emprestimos_excluidos145.exclusoes WHERE contrato_id=cid LIMIT 1),'excluido145');
 PERFORM relatorios147.exigir(c.contrato_origem_id IS NULL
 AND NOT EXISTS(SELECT 1 FROM public.contratos WHERE contrato_origem_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM private47.cadeia WHERE cid IN(origem_id,sucessor_id) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.reparcelamento43_cadeia WHERE cid IN(origem_id,sucessor_id) LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM public.reparcelamento43_estados WHERE contrato_id=cid LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM sucessores53.operacoes WHERE contrato_id=cid LIMIT 1),'sucessao_fora_do_escopo');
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
 PERFORM relatorios147.exigir((SELECT count(*) FROM public.emprestimos_rpc_origens WHERE contrato_id=cid)=1
 AND NOT EXISTS(SELECT 1 FROM public.multimodal_origens WHERE contrato_id=cid LIMIT 1)
 AND (SELECT count(*) FROM jsonb_array_elements(ops) x WHERE x->>'fonte'='renovacao_operacoes')=1
 AND (SELECT count(*) FROM public.renovacao_provas WHERE contrato_id=cid)=1
 AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ops) x WHERE x->>'fonte' NOT IN('emprestimos_rpc_operacoes','ciclo_operacoes','renovacao_operacoes')),'origem31_ausente_ou_sobreposta');
 atual:=emprestimos_lista60.public__ciclo_validar(uid,cid);
 PERFORM relatorios148.snapshot_validar(uid,cid,atual);
 origin_id:=atual->'origem'->>'operacao_id';
 SELECT value INTO STRICT origin_op FROM jsonb_array_elements(ops) WHERE value->>'id'=origin_id AND value->>'fonte'='emprestimos_rpc_operacoes';
 SELECT to_jsonb(x) INTO STRICT e FROM public.ciclo_estados x WHERE contrato_id=cid;
 PERFORM relatorios147.exigir(e->>'user_id'=uid::text AND e->'origem_completa'='true'::jsonb,'origem22_sem_snapshot_integral');
 SELECT to_jsonb(x) INTO STRICT t FROM public.transacoes_caixa x WHERE id=(atual->'origem'->>'transacao_caixa_id')::integer;
 SELECT to_jsonb(x) INTO STRICT h FROM public.contrato_historico x WHERE id=(origin_op->'auditoria'->>'historicoId')::bigint;
 s:=jsonb_build_object('contrato',origin_op->'auditoria'->'contrato','parcelas',origin_op->'auditoria'->'parcelas',
 'ledger',jsonb_build_array(t),'historico',jsonb_build_array(h),'origem',atual->'origem');
 PERFORM relatorios148.origem_validar(uid,cid,origin_op,s,false);
 initial:=s;prova_origem:=true;stamp:=(origin_op->>'concluida_em')::timestamptz;
 total:=jsonb_array_length(ops)-1;
 FOR n IN 1..total LOOP
 SELECT count(*) INTO matches FROM jsonb_array_elements(ops) x WHERE x->>'id'<>origin_id
 AND NOT used @> jsonb_build_array(x->>'id') AND x->'auditoria'->'antes'=s;
 PERFORM relatorios147.exigir(matches=1,'cadeia_ramo_lacuna_ou_evento_extra');
 SELECT value INTO STRICT op FROM jsonb_array_elements(ops) x(value) WHERE value->>'id'<>origin_id
 AND NOT used @> jsonb_build_array(value->>'id') AND value->'auditoria'->'antes'=s;
 PERFORM relatorios147.exigir((op->>'concluida_em')::timestamptz>=stamp,'cadeia_instantes_invertidos');
 -- Os UPDATEs usam clock_timestamp() em31/22 e ocorrem após a operação
 -- anterior. INSERTs22 usam now() da transação: NÃO compará-los ao stamp anterior.
 PERFORM relatorios147.exigir((op->'auditoria'->'depois'->'contrato'->>'updatedAt')::timestamptz>=stamp
 AND EXISTS(SELECT 1 FROM jsonb_array_elements(op->'auditoria'->'depois'->'parcelas') x
 WHERE x->>'id'=op->>'parcela_id' AND (x->>'updatedAt')::timestamptz>=stamp),'cadeia_updates_invertidos148');
 IF op->>'fonte'='renovacao_operacoes' THEN
 PERFORM relatorios147.exigir(n=1 AND renovacao_id IS NULL AND s=initial,'renovacao31_nao_primeira');
 s:=relatorios148.renovacao_validar(uid,cid,op,s);
 renovacao_id:=op->>'id';transferida:=(op->>'parcela_id')::integer;
 ELSE
 PERFORM relatorios147.exigir(renovacao_id IS NOT NULL,'recebimento31_antes_da_renovacao');
 s:=relatorios148.recebimento_validar(uid,cid,op,s,transferida);
 END IF;
 stamp:=(op->>'concluida_em')::timestamptz;used:=used||jsonb_build_array(op->>'id');
 out_ops:=out_ops||jsonb_build_array(jsonb_build_object('id',op->>'id','user_id',uid,'payload',op->'payload',
 'resultado',op->'resultado','auditoria',op->'auditoria','concluida_em',op->>'concluida_em',
 'fonte',op->>'fonte','family',op->>'family','hash_payload',op->>'hash_payload',
 'payload_canonico147',(op->'payload')::text,'ordem147',n));
 END LOOP;
 -- Não basta um prefixo consistente: snapshot final, estado22 E universo físico
 -- inteiro devem coincidir. A origem21 permanece apenas prova interna, não receipt.
 PERFORM relatorios147.exigir(renovacao_id IS NOT NULL AND s=atual AND e->'snapshot'=atual
 AND e->>'user_id'=uid::text AND e->'origem_completa'='true'::jsonb,'terminal_snapshot_fisico');
 PERFORM relatorios147.exigir(relatorios147.ids(atual->'parcelas')=
 relatorios147.ids((SELECT coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) FROM public.parcelas p WHERE contrato_id=cid))
 AND relatorios147.ids(atual->'ledger')=relatorios147.ids((SELECT coalesce(jsonb_agg(to_jsonb(tx148)),'[]'::jsonb)
 FROM public.transacoes_caixa tx148 WHERE tx148.contrato_id=cid OR tx148.parcela_id IN(SELECT p.id FROM public.parcelas p WHERE p.contrato_id=cid))), 'terminal_universo148');
 dto:=jsonb_build_object('ownerId',uid,'generation',g,'contratoId',cid,'familia',family148,
 'leituraIntegral',true,'origemComprovada',true,'cadeiaAteAtualComprovada',true,'parcelaIds',relatorios147.ids(atual->'parcelas'),
 'transacaoIds',relatorios147.ids(atual->'ledger'),'operacaoIds',used,'estado','comprovada','motivos','[]'::jsonb);
 RETURN jsonb_build_object('contrato',dto,'operacoes',out_ops);
 EXCEPTION WHEN check_violation OR insufficient_privilege OR no_data_found OR too_many_rows OR data_exception THEN
 -- Não expõe IDs/texto de evidência alheia nem prefixo local parcialmente aceito.
 dto:=dto||jsonb_build_object('familia',family148,'origemComprovada',prova_origem,'motivos',jsonb_build_array('evidencia148_invalida'));
 RETURN jsonb_build_object('contrato',dto,'operacoes','[]'::jsonb);
 -- Sem WHEN OTHERS: XX, 57014, 55P03 e falhas globais devem propagar.
 END;
END $$;

CREATE FUNCTION relatorios148.historico(p_user_id integer,p_generation bigint,p_contrato_ids integer[]) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE k integer;cid integer;r jsonb;items jsonb:='[]'::jsonb;ops jsonb:='[]'::jsonb;out148 jsonb;
BEGIN
 k:=relatorios147.autorizar(p_user_id,p_generation);
 IF p_contrato_ids IS NULL OR array_ndims(p_contrato_ids) IS DISTINCT FROM 1
 OR array_lower(p_contrato_ids,1) IS DISTINCT FROM 1 OR cardinality(p_contrato_ids) NOT BETWEEN 1 AND 50
 OR EXISTS(SELECT 1 FROM unnest(p_contrato_ids) x WHERE x IS NULL OR x<=0)
 OR (SELECT count(DISTINCT x) FROM unnest(p_contrato_ids) x)<>cardinality(p_contrato_ids)
 THEN RAISE EXCEPTION '148 seleção inválida; 1..50 IDs únicos' USING ERRCODE='22023'; END IF;
 IF EXISTS(SELECT 1 FROM unnest(p_contrato_ids) x WHERE NOT EXISTS(SELECT 1 FROM public.contratos c
 WHERE c.id=x AND c.user_id=p_user_id AND (k IS NULL OR c.koletor_id=k)))
 THEN RAISE EXCEPTION '148 seleção fora do escopo' USING ERRCODE='42501'; END IF;
 PERFORM public.caixa37_verificar();PERFORM public.multimodal_verificar();PERFORM emprestimos_lista60.verificar();
 FOREACH cid IN ARRAY p_contrato_ids LOOP
 r:=relatorios148.contrato(p_user_id,p_generation,cid);
 items:=items||jsonb_build_array(r->'contrato');ops:=ops||(r->'operacoes');
 IF jsonb_array_length(ops)>1000 THEN RAISE EXCEPTION '148 envelope excessivo; reduza seleção' USING ERRCODE='54000'; END IF;
 END LOOP;
 IF (SELECT count(DISTINCT x->>'id') FROM jsonb_array_elements(ops) x)<>jsonb_array_length(ops)
 THEN RAISE EXCEPTION '148 operação sobreposta na seleção' USING ERRCODE='55000'; END IF;
 out148:=jsonb_build_object('versao','historico148_v1','ownerId',p_user_id,'generation',p_generation,'contratos',items,'operacoes',ops);
 IF octet_length(convert_to(out148::text,'UTF8'))>8000000 THEN RAISE EXCEPTION '148 envelope excessivo; reduza seleção' USING ERRCODE='54000'; END IF;
 RETURN out148;
END $$;
CREATE FUNCTION public.rpc_relatorios_historico148(p_user_id integer,p_generation bigint,p_contrato_ids integer[]) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT relatorios148.historico(p_user_id,p_generation,p_contrato_ids)
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA relatorios148 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_relatorios_historico148(integer,bigint,integer[]) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_relatorios_historico148(integer,bigint,integer[]) TO service_role;
COMMENT ON FUNCTION public.rpc_relatorios_historico148(integer,bigint,integer[]) IS
 '148 backend-only: uma primeira renovação31 comprovada, principal transferido não quitado, continuação22; candidato sem ensaio PG.';
DO $post148$
DECLARE rpc oid:='public.rpc_relatorios_historico148(integer,bigint,integer[])'::regprocedure::oid;
BEGIN
 PERFORM public.multimodal_verificar();PERFORM emprestimos_lista60.verificar();
 IF has_schema_privilege('anon','relatorios148','USAGE') OR has_schema_privilege('authenticated','relatorios148','USAGE')
 OR has_schema_privilege('service_role','relatorios148','USAGE')
 OR has_schema_privilege('anon','relatorios148','CREATE') OR has_schema_privilege('authenticated','relatorios148','CREATE')
 OR has_schema_privilege('service_role','relatorios148','CREATE')
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 WHERE p.pronamespace='relatorios148'::regnamespace AND a.grantee<>p.proowner)
 OR EXISTS(SELECT 1 FROM pg_proc p WHERE (p.pronamespace='relatorios148'::regnamespace OR p.oid=rpc)
 AND (p.proowner<>(SELECT oid FROM pg_roles WHERE rolname='postgres') OR NOT p.prosecdef OR p.provolatile<>'s'
 OR p.proconfig IS DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC']))
 OR NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid=rpc AND p.prokind='f'
 AND p.prorettype='jsonb'::regtype AND p.pronargdefaults=0 AND NOT p.proisstrict)
 OR EXISTS(SELECT 1 FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 WHERE p.oid=rpc AND a.grantee<>p.proowner AND NOT(a.grantee=(SELECT oid FROM pg_roles WHERE rolname='service_role')
 AND a.grantor=p.proowner AND a.privilege_type='EXECUTE' AND NOT a.is_grantable))
 OR has_function_privilege('anon',rpc,'EXECUTE') OR has_function_privilege('authenticated',rpc,'EXECUTE')
 OR NOT has_function_privilege('service_role',rpc,'EXECUTE')
 THEN RAISE EXCEPTION '148 ACL nova incompatível' USING ERRCODE='55000'; END IF;
END $post148$;
DO $cas148$
DECLARE w record;post37 jsonb;reduced jsonb;funcs jsonb;rpc oid;n integer;assinatura148 text;
BEGIN
 SELECT * INTO STRICT w FROM pg_temp.witness148 LIMIT 1;
 rpc:='public.rpc_relatorios_historico148(integer,bigint,integer[])'::regprocedure::oid;
 post37:=pg_temp.w148_37();
 IF (SELECT count(*) FROM jsonb_array_elements(post37->'funcoes') x WHERE (x->>0)::oid=rpc LIMIT 1)<>1
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(w.raw37->'funcoes') x WHERE (x->>0)::oid=rpc LIMIT 1)
 OR jsonb_array_length(post37->'funcoes')<>jsonb_array_length(w.raw37->'funcoes')+1
 THEN RAISE EXCEPTION '148 delta37 nominal incorreto' USING ERRCODE='55000'; END IF;
 SELECT jsonb_agg(x ORDER BY ord) INTO funcs FROM jsonb_array_elements(post37->'funcoes') WITH ORDINALITY z(x,ord) WHERE (x->>0)::oid<>rpc;
 reduced:=jsonb_set(post37,'{funcoes}',funcs);
 IF reduced IS DISTINCT FROM w.raw37 OR public.caixa37_hash(post37) IS DISTINCT FROM public.caixa37_metadata()
 OR pg_temp.w148_oldbodyacl() IS DISTINCT FROM w.oldbodyacl
 THEN RAISE EXCEPTION '148 deriva37/oldbodyACL fora da única façade' USING ERRCODE='55000'; END IF;
 assinatura148:=public.caixa37_hash(post37);
 UPDATE public.caixa37_manifesto SET assinatura=assinatura148 WHERE id=1 AND to_jsonb(caixa37_manifesto)=w.seal37;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION '148 CAS37 full old row falhou' USING ERRCODE='55000'; END IF;
 IF (SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1)
 IS DISTINCT FROM w.seal37||jsonb_build_object('assinatura',assinatura148)
 OR pg_temp.w148_37() IS DISTINCT FROM post37 OR pg_temp.w148_oldbodyacl() IS DISTINCT FROM w.oldbodyacl
 THEN RAISE EXCEPTION '148 pós-CAS37 divergente' USING ERRCODE='55000'; END IF;
 PERFORM public.caixa37_verificar();PERFORM emprestimos_lista60.verificar();PERFORM public.multimodal_verificar();
END $cas148$;
COMMIT;
