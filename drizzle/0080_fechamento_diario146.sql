-- Fechamento146: one-shot PG17, aditivo. Aplicação exclusiva do executor coordenado.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='1500ms';
DO $pre146$ BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer/10000<>17 OR current_setting('transaction_isolation')<>'read committed'
 OR to_regnamespace('fechamento146') IS NOT NULL OR EXISTS(SELECT 1 FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname LIKE 'rpc_%fechamento146' LIMIT 1)
 THEN RAISE EXCEPTION '146 instalação incompatível' USING ERRCODE='55000'; END IF;
 -- Contrato146 somente DATE civil; não inferir suporte de timestamp pelo schema TS.
 -- O lock impede ALTER TYPE concorrente até COMMIT; recusa antes de objetos/DML/CAS.
 LOCK TABLE public.transacoes_caixa IN ACCESS SHARE MODE;
 IF NOT EXISTS(SELECT 1 FROM pg_attribute a WHERE a.attrelid='public.transacoes_caixa'::regclass AND a.attname='data_transacao' AND a.attnum>0 AND NOT a.attisdropped AND a.atttypid='pg_catalog.date'::regtype LIMIT 1)
 THEN RAISE EXCEPTION '146 requer public.transacoes_caixa.data_transacao do tipo físico DATE; timestamp, timestamptz e demais tipos não são suportados' USING ERRCODE='55000'; END IF;
 PERFORM public.caixa37_verificar();PERFORM emprestimos_excluidos145.verificar();
END $pre146$;
-- O witness37 é inserido abaixo por cópia literal do padrão0079 antes do schema.
CREATE FUNCTION pg_temp.w146_37() RETURNS jsonb LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $w146$
SELECT jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\'),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated'))));
$w146$;
CREATE TEMP TABLE witness146 ON COMMIT DROP AS SELECT pg_temp.w146_37() raw37,(SELECT to_jsonb(m) FROM public.caixa37_manifesto m WHERE id=1 LIMIT 1) seal37;
DO $preimage146$ BEGIN IF (SELECT public.caixa37_hash(raw37) IS DISTINCT FROM seal37->>'assinatura' FROM witness146 LIMIT 1) THEN RAISE EXCEPTION '146 witness37 pré-imagem divergente' USING ERRCODE='55000'; END IF; END $preimage146$;
CREATE SCHEMA fechamento146;
REVOKE ALL ON SCHEMA fechamento146 FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA fechamento146 REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE FUNCTION fechamento146.hash(j jsonb) RETURNS text LANGUAGE sql IMMUTABLE STRICT SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ SELECT encode(sha256(convert_to(j::text,'UTF8')),'hex') $$;
CREATE FUNCTION fechamento146.imutavel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ BEGIN RAISE EXCEPTION '146 registro imutável' USING ERRCODE='42501'; END $$;
CREATE TABLE fechamento146.fechamentos(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),owner_id integer NOT NULL CHECK(owner_id>0),generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),dia date NOT NULL,versao integer NOT NULL CHECK(versao>0),
 autor_id integer NOT NULL CHECK(autor_id=owner_id),request_id uuid NOT NULL,session_scope text NOT NULL CHECK(session_scope ~ '^[a-f0-9]{64}$'),registrado_em timestamptz NOT NULL DEFAULT clock_timestamp(),corte timestamptz NOT NULL,
 snapshot jsonb NOT NULL,snapshot_hash text NOT NULL CHECK(snapshot_hash=fechamento146.hash(snapshot)),contagens jsonb NOT NULL CHECK(jsonb_typeof(contagens)='array'),observacao text NOT NULL,motivo_retrospectivo text NOT NULL,
 UNIQUE(owner_id,generation,dia,versao),UNIQUE(owner_id,generation,request_id));
CREATE TABLE fechamento146.eventos(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),owner_id integer NOT NULL CHECK(owner_id>0),generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),dia date NOT NULL,versao integer NOT NULL CHECK(versao>0),
 autor_id integer NOT NULL CHECK(autor_id=owner_id),request_id uuid NOT NULL,session_scope text NOT NULL CHECK(session_scope ~ '^[a-f0-9]{64}$'),tipo text NOT NULL CHECK(tipo IN('fechar','reabrir')),fechamento_id uuid NOT NULL,motivo text NOT NULL,registrado_em timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(owner_id,generation,dia,versao),UNIQUE(owner_id,generation,request_id));
CREATE TABLE fechamento146.intencoes(
 owner_id integer NOT NULL CHECK(owner_id>0),generation bigint NOT NULL CHECK(generation BETWEEN 0 AND 9007199254740991),request_id uuid NOT NULL,request jsonb NOT NULL,payload_hash text NOT NULL CHECK(payload_hash=fechamento146.hash(request)),
 status text NOT NULL CHECK(status IN('confirmada','nao_executada')),evento_id uuid,registrado_em timestamptz NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(owner_id,generation,request_id),CHECK((status='confirmada')=(evento_id IS NOT NULL)));
CREATE INDEX fechamento146_datas ON fechamento146.eventos(owner_id,generation,dia DESC,versao DESC);
DO $private146$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['fechamentos','eventos','intencoes'] LOOP
 EXECUTE format('ALTER TABLE fechamento146.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE TRIGGER imutavel146 BEFORE UPDATE OR DELETE ON fechamento146.%I FOR EACH ROW EXECUTE FUNCTION fechamento146.imutavel()',t);
 EXECUTE format('CREATE TRIGGER truncate146 BEFORE TRUNCATE ON fechamento146.%I FOR EACH STATEMENT EXECUTE FUNCTION fechamento146.imutavel()',t);
END LOOP; END $private146$;
REVOKE ALL ON ALL TABLES IN SCHEMA fechamento146 FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION fechamento146.autorizar(uid integer,g bigint,d date,ss text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='1500ms' AS $$
BEGIN
 IF ss IS NULL OR ss !~ '^[a-f0-9]{64}$' OR d IS NULL OR NOT isfinite(d) OR d NOT BETWEEN DATE '0001-01-01' AND DATE '9999-12-31' OR d>(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date
 THEN RAISE EXCEPTION '146 data/sessão inválida' USING ERRCODE='22023'; END IF;
 PERFORM emprestimos_excluidos145.verificar();PERFORM public.caixa37_verificar();
 -- Autorizar145 toma owner145145 antes dos locks financeiros; true impede koletor.
 PERFORM emprestimos_excluidos145.autorizar(uid,g,true);
END $$;
CREATE FUNCTION fechamento146.capturar(uid integer,g bigint,d date) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE contas jsonb;mov jsonb;omit jsonb;
BEGIN
 -- Já dentro do owner145145; apenas try-lock na ordem canônica e row NOWAIT.
 PERFORM public.caixa37_travar(uid);PERFORM public.caixa37_validar_livro(uid);
 IF EXISTS(SELECT 1 FROM public.contas_caixa c WHERE c.user_id=uid AND (c.saldo IS NULL OR c.ativo IS NULL OR c.nome IS NULL OR btrim(c.nome)='' OR c.tipo IS NULL OR c.tipo NOT IN('caixa','banco','digital')) LIMIT 1)
 OR EXISTS(SELECT 1 FROM public.transacoes_caixa t WHERE (t.user_id=uid OR t.conta_caixa_id IN(SELECT id FROM public.contas_caixa WHERE user_id=uid)) AND (t.user_id IS NULL OR t.conta_caixa_id IS NULL OR t.tipo IS NULL OR t.valor IS NULL OR t.data_transacao IS NULL OR t."createdAt" IS NULL) LIMIT 1)
 THEN RAISE EXCEPTION '146 fonte desconhecida não é zero' USING ERRCODE='23514'; END IF;
 -- Livro whole-owner validado ANTES de exclusão/data; marcadores de gerações anteriores
 -- continuam tombstones físicos e não podem recolocar movimentos na operação.
 WITH base AS (SELECT t.*,EXISTS(SELECT 1 FROM emprestimos_excluidos145.exclusoes e WHERE e.owner_id=uid AND (e.contrato_id=t.contrato_id OR e.snapshot->'parcelas' @> jsonb_build_array(jsonb_build_object('id',t.parcela_id)) OR e.snapshot->'movimentos' @> jsonb_build_array(jsonb_build_object('id',t.id))) LIMIT 1) retirado FROM public.transacoes_caixa t WHERE t.user_id=uid AND t.data_transacao<=d),
 dados AS (SELECT retirado,id,jsonb_build_object('id',id,'contaId',conta_caixa_id,'tipo',tipo,'categoria',categoria,'valor',public.caixa37_decimal(valor),'data',to_char(data_transacao,'YYYY-MM-DD'),'contratoId',contrato_id,'parcelaId',parcela_id,'registradoEm',"createdAt") j FROM base)
 SELECT coalesce(jsonb_agg(j ORDER BY id) FILTER(WHERE NOT retirado),'[]'::jsonb),coalesce(jsonb_agg(j ORDER BY id) FILTER(WHERE retirado),'[]'::jsonb) INTO mov,omit FROM dados LIMIT 1;
 SELECT coalesce(jsonb_agg(jsonb_build_object('contaId',c.id,'nome',c.nome,'tipo',c.tipo,'ativo',c.ativo,'saldoBase',public.caixa37_decimal(c.saldo),
 'abertura',public.caixa37_decimal(c.saldo+coalesce((SELECT sum(CASE m->>'tipo' WHEN 'entrada' THEN (m->>'valor')::numeric ELSE -(m->>'valor')::numeric END) FROM jsonb_array_elements(mov) m WHERE (m->>'contaId')::integer=c.id AND (m->>'data')::date<d LIMIT 1),0)),
 'entradas',public.caixa37_decimal(coalesce((SELECT sum((m->>'valor')::numeric) FROM jsonb_array_elements(mov) m WHERE (m->>'contaId')::integer=c.id AND (m->>'data')::date=d AND m->>'tipo'='entrada' LIMIT 1),0)),
 'saidas',public.caixa37_decimal(coalesce((SELECT sum((m->>'valor')::numeric) FROM jsonb_array_elements(mov) m WHERE (m->>'contaId')::integer=c.id AND (m->>'data')::date=d AND m->>'tipo'='saida' LIMIT 1),0)),
 'esperado',public.caixa37_decimal(c.saldo+coalesce((SELECT sum(CASE m->>'tipo' WHEN 'entrada' THEN (m->>'valor')::numeric ELSE -(m->>'valor')::numeric END) FROM jsonb_array_elements(mov) m WHERE (m->>'contaId')::integer=c.id LIMIT 1),0)),
 'realEsperado',public.caixa37_decimal(c.saldo+coalesce((SELECT sum(CASE m->>'tipo' WHEN 'entrada' THEN (m->>'valor')::numeric ELSE -(m->>'valor')::numeric END) FROM jsonb_array_elements(mov||omit) m WHERE (m->>'contaId')::integer=c.id LIMIT 1),0)),
 'omitidoLiquido',public.caixa37_decimal(coalesce((SELECT sum(CASE m->>'tipo' WHEN 'entrada' THEN (m->>'valor')::numeric ELSE -(m->>'valor')::numeric END) FROM jsonb_array_elements(omit) m WHERE (m->>'contaId')::integer=c.id LIMIT 1),0))) ORDER BY c.id),'[]'::jsonb) INTO contas FROM public.contas_caixa c WHERE c.user_id=uid LIMIT 1;
 IF jsonb_array_length(contas)>1000 THEN RAISE EXCEPTION '146 universo excessivo' USING ERRCODE='54000'; END IF;
 RETURN jsonb_build_object('ownerId',uid,'generation',g,'data',to_char(d,'YYYY-MM-DD'),'contas',contas,'movimentos',mov,'omitidos',omit);
END $$;
CREATE FUNCTION fechamento146.dto(f fechamento146.fechamentos) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT jsonb_build_object('id',f.id,'ownerId',f.owner_id,'generation',f.generation,'data',to_char(f.dia,'YYYY-MM-DD'),'versao',f.versao,'autorId',f.autor_id,'requestId',f.request_id,'sessionScope',f.session_scope,'registradoEm',f.registrado_em,'corte',f.corte,'snapshot',f.snapshot,'snapshotHash',f.snapshot_hash,'snapshotCanonical',f.snapshot::text,'contagens',f.contagens,'observacao',f.observacao,'motivoRetrospectivo',f.motivo_retrospectivo)
$$;
CREATE FUNCTION fechamento146.evento(e fechamento146.eventos) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
 SELECT jsonb_build_object('id',e.id,'ownerId',e.owner_id,'generation',e.generation,'data',to_char(e.dia,'YYYY-MM-DD'),'versao',e.versao,'autorId',e.autor_id,'requestId',e.request_id,'sessionScope',e.session_scope,'tipo',e.tipo,'fechamentoId',e.fechamento_id,'motivo',e.motivo,'registradoEm',e.registrado_em)
$$;
CREATE FUNCTION fechamento146.resultado(i fechamento146.intencoes) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE e fechamento146.eventos%ROWTYPE;f fechamento146.fechamentos%ROWTYPE;r jsonb;
BEGIN
 r:=jsonb_build_object('ownerId',i.owner_id,'generation',i.generation,'requestId',i.request_id,'request',i.request,'payloadHash',i.payload_hash,'status',i.status);
 IF i.status='confirmada' THEN
 SELECT * INTO STRICT e FROM fechamento146.eventos WHERE id=i.evento_id AND owner_id=i.owner_id AND generation=i.generation AND request_id=i.request_id LIMIT 1;
 SELECT * INTO STRICT f FROM fechamento146.fechamentos WHERE id=e.fechamento_id AND owner_id=i.owner_id AND generation=i.generation AND dia=e.dia LIMIT 1;
 IF f.snapshot_hash IS DISTINCT FROM fechamento146.hash(f.snapshot) OR i.payload_hash IS DISTINCT FROM fechamento146.hash(i.request) THEN RAISE EXCEPTION '146 prova divergente' USING ERRCODE='55000'; END IF;
 r:=r||jsonb_build_object('evento',fechamento146.evento(e),'fechamento',fechamento146.dto(f));END IF;RETURN r;
END $$;
CREATE FUNCTION fechamento146.texto(v jsonb,minimo integer,maximo integer) RETURNS boolean LANGUAGE sql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ SELECT jsonb_typeof(v)='string' AND char_length(v#>>'{}') BETWEEN minimo AND maximo AND v#>>'{}'=btrim(v#>>'{}') AND v#>>'{}' !~ '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]' $$;
CREATE FUNCTION fechamento146.validar(q jsonb) RETURNS date LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE d date;c jsonb;
BEGIN
 IF q IS NULL OR jsonb_typeof(q)<>'object' OR octet_length(q::text)>1500000 OR NOT q ?& ARRAY['acao','data','sessionScope','versaoEsperada','confirmado'] OR q->'confirmado' IS DISTINCT FROM 'true'::jsonb
 OR jsonb_typeof(q->'sessionScope') IS DISTINCT FROM 'string' OR q->>'sessionScope' !~ '^[a-f0-9]{64}$' OR jsonb_typeof(q->'data') IS DISTINCT FROM 'string' OR q->>'data' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
 OR jsonb_typeof(q->'versaoEsperada') IS DISTINCT FROM 'number' OR q->>'versaoEsperada' !~ '^(0|[1-9][0-9]*)$' OR (q->>'versaoEsperada')::numeric>2147483646 THEN RAISE EXCEPTION '146 pedido inválido' USING ERRCODE='22023'; END IF;
 d:=(q->>'data')::date;IF NOT isfinite(d) OR to_char(d,'YYYY-MM-DD')<>q->>'data' OR d NOT BETWEEN DATE '0001-01-01' AND DATE '9999-12-31' THEN RAISE EXCEPTION '146 dia inválido' USING ERRCODE='22023';END IF;
 IF q->>'acao'='fechar' THEN
 IF (SELECT count(*) FROM jsonb_object_keys(q) LIMIT 1)<>9 OR NOT q ?& ARRAY['estadoHash','contagens','observacao','motivoRetrospectivo'] OR jsonb_typeof(q->'estadoHash') IS DISTINCT FROM 'string' OR q->>'estadoHash' !~ '^[a-f0-9]{64}$'
 OR jsonb_typeof(q->'contagens') IS DISTINCT FROM 'array' OR jsonb_array_length(q->'contagens') NOT BETWEEN 1 AND 1000 OR NOT coalesce(fechamento146.texto(q->'observacao',0,1000),false) OR NOT coalesce(fechamento146.texto(q->'motivoRetrospectivo',0,1000),false)
 THEN RAISE EXCEPTION '146 fechamento inválido' USING ERRCODE='22023'; END IF;
 FOR c IN SELECT value FROM jsonb_array_elements(q->'contagens') LOOP
 IF jsonb_typeof(c)<>'object' OR (SELECT count(*) FROM jsonb_object_keys(c) LIMIT 1)<>3 OR NOT c ?& ARRAY['contaId','valor','motivo'] OR jsonb_typeof(c->'contaId') IS DISTINCT FROM 'number' OR c->>'contaId' !~ '^[1-9][0-9]*$'
 OR (c->>'contaId')::numeric>2147483647 OR jsonb_typeof(c->'valor') IS DISTINCT FROM 'string' OR c->>'valor' !~ '^-?(0|[1-9][0-9]{0,24})\.[0-9]{2}$' OR NOT coalesce(fechamento146.texto(c->'motivo',0,1000),false)
 THEN RAISE EXCEPTION '146 contagem explícita inválida' USING ERRCODE='22023'; END IF;END LOOP;
 ELSIF q->>'acao'='reabrir' THEN
 IF (SELECT count(*) FROM jsonb_object_keys(q) LIMIT 1)<>7 OR NOT q ?& ARRAY['fechamentoId','motivo'] OR jsonb_typeof(q->'fechamentoId') IS DISTINCT FROM 'string' OR q->>'fechamentoId' !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' OR NOT coalesce(fechamento146.texto(q->'motivo',10,1000),false)
 THEN RAISE EXCEPTION '146 reabertura inválida' USING ERRCODE='22023'; END IF;
 ELSE RAISE EXCEPTION '146 ação inválida' USING ERRCODE='22023';END IF;RETURN d;
END $$;
CREATE FUNCTION fechamento146.prever(uid integer,g bigint,d date,ss text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' AS $$
DECLARE s jsonb;e fechamento146.eventos%ROWTYPE;f fechamento146.fechamentos%ROWTYPE;v integer:=0;sit text:='aberto';
BEGIN
 s:=fechamento146.capturar(uid,g,d);
 SELECT * INTO e FROM fechamento146.eventos WHERE owner_id=uid AND generation=g AND dia=d ORDER BY versao DESC LIMIT 1;
 IF FOUND THEN v:=e.versao;IF e.tipo='reabrir' THEN sit:='reaberto';ELSE
 SELECT * INTO STRICT f FROM fechamento146.fechamentos WHERE id=e.fechamento_id AND owner_id=uid AND generation=g AND dia=d LIMIT 1;
 sit:=CASE WHEN f.snapshot IS DISTINCT FROM s THEN 'fechado_com_evento_posterior' ELSE 'fechado' END;END IF;END IF;
 RETURN jsonb_build_object('ownerId',uid,'generation',g,'sessionScope',ss,'data',to_char(d,'YYYY-MM-DD'),'versao',v,'estadoHash',fechamento146.hash(jsonb_build_object('snapshot',s,'versao',v,'sessionScope',ss)),'snapshot',s,'snapshotHash',fechamento146.hash(s),'snapshotCanonical',s::text,'corte',clock_timestamp(),'situacao',sit);
END $$;
CREATE FUNCTION public.rpc_prever_fechamento146(p_user_id integer,p_generation bigint,p_data date,p_session_scope text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
BEGIN PERFORM fechamento146.autorizar(p_user_id,p_generation,p_data,p_session_scope);RETURN fechamento146.prever(p_user_id,p_generation,p_data,p_session_scope);END $$;
CREATE FUNCTION public.rpc_consultar_fechamento146(p_user_id integer,p_generation bigint,p_data date,p_session_scope text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE p jsonb;fs jsonb;es jsonb;
BEGIN
 PERFORM fechamento146.autorizar(p_user_id,p_generation,p_data,p_session_scope);p:=fechamento146.prever(p_user_id,p_generation,p_data,p_session_scope);
 SELECT coalesce(jsonb_agg(fechamento146.dto(f) ORDER BY versao),'[]'::jsonb) INTO fs FROM fechamento146.fechamentos f WHERE owner_id=p_user_id AND generation=p_generation AND dia=p_data LIMIT 1;
 SELECT coalesce(jsonb_agg(fechamento146.evento(e) ORDER BY versao),'[]'::jsonb) INTO es FROM fechamento146.eventos e WHERE owner_id=p_user_id AND generation=p_generation AND dia=p_data LIMIT 1;
 RETURN jsonb_build_object('ownerId',p_user_id,'generation',p_generation,'sessionScope',p_session_scope,'data',to_char(p_data,'YYYY-MM-DD'),'versao',p->'versao','situacao',p->'situacao','fechamentos',fs,'eventos',es);
END $$;
CREATE FUNCTION public.rpc_listar_fechamento146(p_user_id integer,p_generation bigint,p_inicio date,p_fim date,p_offset integer,p_limite integer,p_session_scope text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE total integer;items jsonb;
BEGIN
 PERFORM fechamento146.autorizar(p_user_id,p_generation,p_fim,p_session_scope);
 IF p_inicio IS NULL OR NOT isfinite(p_inicio) OR p_inicio<DATE '0001-01-01' OR p_inicio>p_fim OR p_offset IS NULL OR p_offset NOT BETWEEN 0 AND 1000000 OR p_limite IS NULL OR p_limite NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION '146 filtros inválidos' USING ERRCODE='22023';END IF;
 WITH last AS(SELECT DISTINCT ON(dia) dia,versao,tipo,fechamento_id,registrado_em FROM fechamento146.eventos WHERE owner_id=p_user_id AND generation=p_generation AND dia BETWEEN p_inicio AND p_fim ORDER BY dia DESC,versao DESC),
 page AS(SELECT * FROM last ORDER BY dia DESC OFFSET p_offset LIMIT p_limite)
 SELECT (SELECT count(*)::integer FROM last LIMIT 1),coalesce((SELECT jsonb_agg(jsonb_build_object('data',to_char(dia,'YYYY-MM-DD'),'versao',versao,'tipo',tipo,'fechamentoId',fechamento_id,'registradoEm',registrado_em) ORDER BY dia DESC) FROM page LIMIT 1),'[]'::jsonb) INTO total,items;
 RETURN jsonb_build_object('ownerId',p_user_id,'generation',p_generation,'sessionScope',p_session_scope,'inicio',to_char(p_inicio,'YYYY-MM-DD'),'fim',to_char(p_fim,'YYYY-MM-DD'),'offset',p_offset,'limite',p_limite,'total',total,'nextOffset',CASE WHEN p_offset+jsonb_array_length(items)<total THEN p_offset+jsonb_array_length(items) ELSE NULL END,'itens',items);
END $$;
CREATE FUNCTION fechamento146.comando(uid integer,g bigint,rid uuid,q jsonb,conferir boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$
DECLARE d date;i fechamento146.intencoes%ROWTYPE;last fechamento146.eventos%ROWTYPE;e fechamento146.eventos%ROWTYPE;f fechamento146.fechamentos%ROWTYPE;p jsonb;c jsonb;a jsonb;cs jsonb:='[]'::jsonb;df numeric;v integer:=0;
BEGIN
 d:=fechamento146.validar(q);PERFORM fechamento146.autorizar(uid,g,d,q->>'sessionScope');
 IF rid IS NULL THEN RAISE EXCEPTION '146 UUID obrigatório' USING ERRCODE='22023';END IF;
 SELECT * INTO i FROM fechamento146.intencoes WHERE owner_id=uid AND generation=g AND request_id=rid LIMIT 1;
 IF FOUND THEN IF i.request IS DISTINCT FROM q OR i.payload_hash IS DISTINCT FROM fechamento146.hash(q) THEN RAISE EXCEPTION '146 UUID/payload conflitante' USING ERRCODE='23505';END IF;
 IF i.status='nao_executada' AND NOT conferir THEN RAISE EXCEPTION '146 UUID terminal não executado' USING ERRCODE='23505';END IF;RETURN fechamento146.resultado(i);END IF;
 IF conferir THEN
 INSERT INTO fechamento146.intencoes(owner_id,generation,request_id,request,payload_hash,status) VALUES(uid,g,rid,q,fechamento146.hash(q),'nao_executada') RETURNING * INTO i;
 RETURN fechamento146.resultado(i);END IF;
 SELECT * INTO last FROM fechamento146.eventos WHERE owner_id=uid AND generation=g AND dia=d ORDER BY versao DESC LIMIT 1;
 IF FOUND THEN v:=last.versao;END IF;
 IF (q->>'versaoEsperada')::integer<>v THEN RAISE EXCEPTION '146 CAS/versão divergente' USING ERRCODE='40001';END IF;
 IF q->>'acao'='fechar' THEN
 IF last.tipo='fechar' THEN RAISE EXCEPTION '146 dia já fechado; reabertura necessária' USING ERRCODE='40001';END IF;
 p:=fechamento146.prever(uid,g,d,q->>'sessionScope');
 IF p->>'estadoHash' IS DISTINCT FROM q->>'estadoHash' THEN RAISE EXCEPTION '146 prévia alterada' USING ERRCODE='40001';END IF;
 IF d<(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date AND NOT coalesce(fechamento146.texto(q->'motivoRetrospectivo',10,1000),false) THEN RAISE EXCEPTION '146 declaração retrospectiva exige motivo' USING ERRCODE='22023';END IF;
 IF jsonb_array_length(q->'contagens')<>jsonb_array_length(p->'snapshot'->'contas') OR (SELECT count(DISTINCT x->>'contaId') FROM jsonb_array_elements(q->'contagens') x LIMIT 1)<>jsonb_array_length(q->'contagens') THEN RAISE EXCEPTION '146 universo incompleto/duplicado' USING ERRCODE='22023';END IF;
 FOR a IN SELECT value FROM jsonb_array_elements(p->'snapshot'->'contas') LOOP
 SELECT value INTO c FROM jsonb_array_elements(q->'contagens') WHERE value->'contaId'=a->'contaId' LIMIT 1;
 IF c IS NULL OR (a->>'tipo'='caixa' AND (c->>'valor')::numeric<0) THEN RAISE EXCEPTION '146 conta ausente/contagem física negativa' USING ERRCODE='22023';END IF;
 df:=(c->>'valor')::numeric-(a->>'esperado')::numeric;
 IF df<>0 AND NOT coalesce(fechamento146.texto(c->'motivo',10,1000),false) THEN RAISE EXCEPTION '146 diferença exige justificativa por conta' USING ERRCODE='22023';END IF;
 cs:=cs||jsonb_build_array(c||jsonb_build_object('esperado',a->>'esperado','diferenca',public.caixa37_decimal(df)));END LOOP;
 INSERT INTO fechamento146.fechamentos(owner_id,generation,dia,versao,autor_id,request_id,session_scope,corte,snapshot,snapshot_hash,contagens,observacao,motivo_retrospectivo)
 VALUES(uid,g,d,v+1,uid,rid,q->>'sessionScope',(p->>'corte')::timestamptz,p->'snapshot',p->>'snapshotHash',cs,q->>'observacao',q->>'motivoRetrospectivo') RETURNING * INTO f;
 ELSE
 IF last.tipo IS DISTINCT FROM 'fechar' OR last.fechamento_id IS DISTINCT FROM (q->>'fechamentoId')::uuid THEN RAISE EXCEPTION '146 reabertura exige versão fechada atual' USING ERRCODE='40001';END IF;
 SELECT * INTO STRICT f FROM fechamento146.fechamentos WHERE id=last.fechamento_id AND owner_id=uid AND generation=g AND dia=d LIMIT 1;
 END IF;
 INSERT INTO fechamento146.eventos(owner_id,generation,dia,versao,autor_id,request_id,session_scope,tipo,fechamento_id,motivo)
 VALUES(uid,g,d,v+1,uid,rid,q->>'sessionScope',q->>'acao',f.id,CASE WHEN q->>'acao'='reabrir' THEN q->>'motivo' ELSE q->>'observacao' END) RETURNING * INTO e;
 INSERT INTO fechamento146.intencoes(owner_id,generation,request_id,request,payload_hash,status,evento_id) VALUES(uid,g,rid,q,fechamento146.hash(q),'confirmada',e.id) RETURNING * INTO i;
 RETURN fechamento146.resultado(i);
END $$;
CREATE FUNCTION public.rpc_executar_fechamento146(p_user_id integer,p_generation bigint,p_request_id uuid,p_request jsonb) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$ SELECT fechamento146.comando(p_user_id,p_generation,p_request_id,p_request,false) $$;
CREATE FUNCTION public.rpc_conferir_fechamento146(p_user_id integer,p_generation bigint,p_request_id uuid,p_request jsonb) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET lock_timeout='1500ms' AS $$ SELECT fechamento146.comando(p_user_id,p_generation,p_request_id,p_request,true) $$;
CREATE FUNCTION fechamento146.commit_check() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE e fechamento146.eventos%ROWTYPE;i fechamento146.intencoes%ROWTYPE;
BEGIN
 IF TG_TABLE_NAME='intencoes' THEN IF NEW.status='nao_executada' THEN RETURN NULL;END IF;END IF;
 IF TG_TABLE_NAME='eventos' THEN e:=NEW;ELSE
 SELECT * INTO e FROM fechamento146.eventos WHERE owner_id=NEW.owner_id AND generation=NEW.generation AND request_id=NEW.request_id LIMIT 1;END IF;
 SELECT * INTO i FROM fechamento146.intencoes WHERE owner_id=e.owner_id AND generation=e.generation AND request_id=e.request_id AND evento_id=e.id AND status='confirmada' LIMIT 1;
 IF e.id IS NULL OR i.request IS NULL OR e.tipo IS DISTINCT FROM i.request->>'acao' OR to_char(e.dia,'YYYY-MM-DD') IS DISTINCT FROM i.request->>'data' OR e.session_scope IS DISTINCT FROM i.request->>'sessionScope'
 OR NOT EXISTS(SELECT 1 FROM fechamento146.fechamentos f WHERE f.id=e.fechamento_id AND f.owner_id=e.owner_id AND f.generation=e.generation AND f.dia=e.dia AND (e.tipo='reabrir' OR (f.request_id=e.request_id AND f.versao=e.versao)) LIMIT 1)
 THEN RAISE EXCEPTION '146 fechamento/evento/intenção não atômicos' USING ERRCODE='23514';END IF;RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER complete146 AFTER INSERT ON fechamento146.fechamentos DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fechamento146.commit_check();
CREATE CONSTRAINT TRIGGER complete146 AFTER INSERT ON fechamento146.eventos DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fechamento146.commit_check();
CREATE CONSTRAINT TRIGGER complete146 AFTER INSERT ON fechamento146.intencoes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fechamento146.commit_check();
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA fechamento146 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_prever_fechamento146(integer,bigint,date,text),public.rpc_consultar_fechamento146(integer,bigint,date,text),public.rpc_listar_fechamento146(integer,bigint,date,date,integer,integer,text),public.rpc_executar_fechamento146(integer,bigint,uuid,jsonb),public.rpc_conferir_fechamento146(integer,bigint,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_prever_fechamento146(integer,bigint,date,text),public.rpc_consultar_fechamento146(integer,bigint,date,text),public.rpc_listar_fechamento146(integer,bigint,date,date,integer,integer,text),public.rpc_executar_fechamento146(integer,bigint,uuid,jsonb),public.rpc_conferir_fechamento146(integer,bigint,uuid,jsonb) TO service_role;
DO $cas146$
DECLARE w record;post37 jsonb;reduced jsonb;funcs jsonb;ids oid[];n integer;
BEGIN
 SELECT * INTO STRICT w FROM witness146 LIMIT 1;
 ids:=ARRAY['public.rpc_prever_fechamento146(integer,bigint,date,text)'::regprocedure::oid,'public.rpc_consultar_fechamento146(integer,bigint,date,text)'::regprocedure::oid,'public.rpc_listar_fechamento146(integer,bigint,date,date,integer,integer,text)'::regprocedure::oid,'public.rpc_executar_fechamento146(integer,bigint,uuid,jsonb)'::regprocedure::oid,'public.rpc_conferir_fechamento146(integer,bigint,uuid,jsonb)'::regprocedure::oid];
 post37:=pg_temp.w146_37();
 IF cardinality(ids)<>5 OR (SELECT count(*) FROM jsonb_array_elements(post37->'funcoes') x WHERE (x->>0)::oid=ANY(ids) LIMIT 1)<>5 THEN RAISE EXCEPTION '146 delta37 nominal incorreto' USING ERRCODE='55000';END IF;
 SELECT jsonb_agg(x ORDER BY ord) INTO funcs FROM jsonb_array_elements(post37->'funcoes') WITH ORDINALITY z(x,ord) WHERE NOT (x->>0)::oid=ANY(ids);
 reduced:=jsonb_set(post37,'{funcoes}',funcs);
 IF reduced IS DISTINCT FROM w.raw37 OR public.caixa37_hash(post37) IS DISTINCT FROM public.caixa37_metadata() THEN RAISE EXCEPTION '146 deriva37 fora das cinco RPCs' USING ERRCODE='55000';END IF;
 UPDATE public.caixa37_manifesto SET assinatura=public.caixa37_hash(post37) WHERE id=1 AND to_jsonb(caixa37_manifesto)=w.seal37;
 GET DIAGNOSTICS n=ROW_COUNT;IF n<>1 THEN RAISE EXCEPTION '146 CAS37 falhou' USING ERRCODE='55000';END IF;
 -- Nenhuma outra coluna/manifesto/sequence/corpo/ACL/config predecessor é modificado.
 PERFORM public.caixa37_verificar();PERFORM emprestimos_excluidos145.verificar();PERFORM inclusao52.verificar();PERFORM emprestimos_lista60.verificar();PERFORM lista_controles67.verificar();PERFORM garantias139.verificar();PERFORM promessas143.verificar();
END $cas146$;
COMMIT;
