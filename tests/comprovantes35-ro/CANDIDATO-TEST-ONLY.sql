-- CobraPro / RO35 / CANDIDATO PRIVADO r02 SEM NUMERO DE MIGRACAO.
-- NOT_CERTIFIED. NAO EXECUTADO. NAO INSTALAR. Nao altera ROOT/exec84.
-- Fonte informada: versao84 c5619bab484f4165af9990712c95a8c538ca3dcc.
-- O bloqueio intencional abaixo somente podera ser substituido depois de
-- certificacao REAL, com fechamento versionado de corpos/ACL/catalogo/dependencias.
-- Nenhum hash predecessor de outra base e aceito como atalho.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='5s';
DO $bloqueio_not_certified$
BEGIN
 RAISE EXCEPTION 'RO35 NOT_CERTIFIED: candidato privado, certificacao nao executada' USING ERRCODE='55000';
END $bloqueio_not_certified$;

-- PROPOSTA DE PREFLIGHT, nao certificacao do predecessor84.
-- Lista minima observada nas fontes35/37/60/74. A lista vigente84 e seus corpos
-- devem ser fechados pelo certificador; esta lista nao presume cobertura global.
DO $preflight_ro35$
DECLARE own oid; svc oid; roles oid[];
BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')::integer/10000<>17
 OR current_setting('transaction_isolation')<>'read committed'
 OR to_regprocedure('extensions.digest(text,text)') IS NULL THEN
  RAISE EXCEPTION 'RO35 contexto predecessor desconhecido' USING ERRCODE='55000';
 END IF;
 SELECT oid INTO own FROM pg_roles WHERE rolname=current_user;
 SELECT oid INTO svc FROM pg_roles WHERE rolname='service_role';
 SELECT array_agg(oid) INTO roles FROM pg_roles WHERE rolname IN('service_role','anon','authenticated');
 IF cardinality(roles) IS DISTINCT FROM 3 OR EXISTS(
 SELECT 1 FROM pg_roles WHERE oid=ANY(roles) AND
 (rolsuper OR rolcreaterole OR pg_has_role(oid,own,'MEMBER'))) THEN
  RAISE EXCEPTION 'RO35 roles incompatíveis' USING ERRCODE='55000';
 END IF;
 -- Homonimos em QUALQUER namespace, overload/default e reaplicacao recusados.
 IF EXISTS(SELECT 1 FROM pg_namespace WHERE nspname='comprovantes35_ro')
 OR EXISTS(SELECT 1 FROM pg_proc WHERE proname='rpc_comprovantes35_ro')
 OR EXISTS(SELECT 1 FROM pg_class WHERE relname IN('comprovantes35_ro','rpc_comprovantes35_ro'))
 OR EXISTS(SELECT 1 FROM pg_type WHERE typname IN('comprovantes35_ro','rpc_comprovantes35_ro')) THEN
  RAISE EXCEPTION 'RO35 DDL conflitante/reaplicacao' USING ERRCODE='55000';
 END IF;
 -- Somente installer. NENHUM destes verifiers VOLATILE e chamado pelo leitor.
 PERFORM public.legados_verificar();
 PERFORM public.multimodal_verificar();
 PERFORM public.multa36_verificar();
 PERFORM public.caixa37_verificar();
 PERFORM private47.verificar();
 PERFORM obrigacoes51.verificar();
 PERFORM inclusao52.verificar();
 PERFORM sucessores53.verificar();
 PERFORM emprestimos_lista60.verificar();
END $preflight_ro35$;

-- Testemunho de metadado somente; a certificacao independente deve fechar tambem
-- witnesses completos do delta nominal, ACL e dados (hashes, sem exportacao de rows).
CREATE TEMP TABLE ro35_predecessor_seal ON COMMIT DROP AS
 SELECT assinatura FROM public.caixa37_manifesto WHERE id=1;
CREATE TEMP TABLE ro35_predecessor_functions ON COMMIT DROP AS
 SELECT p.oid,to_jsonb(p) AS catalogo,pg_get_functiondef(p.oid) AS corpo
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE p.prokind='f' AND n.nspname !~ '^pg_(temp|toast_temp)_';

CREATE SCHEMA comprovantes35_ro AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA comprovantes35_ro FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE comprovantes35_ro.manifesto(
 id integer PRIMARY KEY CHECK(id=1),
 assinatura text NOT NULL CHECK(assinatura ~ '^[a-f0-9]{64}$'),
 certified boolean NOT NULL CHECK(certified),
 fonte jsonb NOT NULL CHECK(jsonb_typeof(fonte)='object')
);
ALTER TABLE comprovantes35_ro.manifesto ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE comprovantes35_ro.manifesto FROM PUBLIC,anon,authenticated,service_role;
-- Sem policy, sem FORCE RLS: apenas owner confiavel do SECURITY DEFINER le o selo.

CREATE FUNCTION comprovantes35_ro.chaves(j jsonb, ks text[]) RETURNS void
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'object' THEN
  RAISE EXCEPTION 'RO35 objeto fechado inválido' USING ERRCODE='22023';
 END IF;
 IF (SELECT count(*) FROM jsonb_object_keys(j)) IS DISTINCT FROM cardinality(ks)
 OR EXISTS(SELECT 1 FROM jsonb_object_keys(j) k WHERE NOT k=ANY(ks)) THEN
  RAISE EXCEPTION 'RO35 campos desconhecidos/ausentes' USING ERRCODE='22023';
 END IF;
END $ro$;
CREATE FUNCTION comprovantes35_ro.id(j jsonb) RETURNS integer
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'number' OR coalesce(j::text,'') !~ '^[1-9][0-9]{0,9}$' THEN
  RAISE EXCEPTION 'RO35 ID numérico canônico obrigatório' USING ERRCODE='22023';
 END IF;
 IF j::text::numeric>2147483647 THEN RAISE EXCEPTION 'RO35 ID fora int32' USING ERRCODE='22023'; END IF;
 RETURN j::text::integer;
END $ro$;
CREATE FUNCTION comprovantes35_ro.uuid(j jsonb) RETURNS uuid
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'string'
 OR coalesce(j#>>'{}','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
  RAISE EXCEPTION 'RO35 UUID textual canônico obrigatório' USING ERRCODE='22023';
 END IF;
 RETURN (j#>>'{}')::uuid;
END $ro$;
CREATE FUNCTION comprovantes35_ro.moeda(j jsonb) RETURNS numeric
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'string'
 OR coalesce(j#>>'{}','') !~ '^(0|[1-9][0-9]{0,9})\.[0-9]{2}$' THEN
  RAISE EXCEPTION 'RO35 centavos textuais canônicos obrigatórios' USING ERRCODE='22023';
 END IF;
 RETURN (j#>>'{}')::numeric;
END $ro$;
CREATE FUNCTION comprovantes35_ro.numero(j jsonb) RETURNS numeric
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE v numeric;
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'number' OR coalesce(j::text,'') !~ '^(0|[1-9][0-9]*)(\.[0-9]+)?$' THEN
  RAISE EXCEPTION 'RO35 número físico não negativo obrigatório' USING ERRCODE='23514';
 END IF;
 v:=j::text::numeric;
 IF v>9999999999.99 OR v<>trunc(v,2) THEN
  RAISE EXCEPTION 'RO35 número físico fora centavos/faixa35' USING ERRCODE='23514';
 END IF;
 RETURN v;
END $ro$;
CREATE FUNCTION comprovantes35_ro.dia(j jsonb) RETURNS date
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE d date;
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'string' OR coalesce(j#>>'{}','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN
  RAISE EXCEPTION 'RO35 DATE textual canônica obrigatória' USING ERRCODE='22023';
 END IF;
 BEGIN d:=(j#>>'{}')::date;
 EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN
  RAISE EXCEPTION 'RO35 calendário inválido' USING ERRCODE='22023';
 END;
 IF NOT isfinite(d) OR d NOT BETWEEN DATE '1900-01-01' AND DATE '9999-12-31'
 OR d::text IS DISTINCT FROM j#>>'{}' THEN
  RAISE EXCEPTION 'RO35 DATE fora faixa civil35' USING ERRCODE='22023';
 END IF;
 RETURN d;
END $ro$;
CREATE FUNCTION comprovantes35_ro.instante(j jsonb) RETURNS timestamptz
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE t timestamptz;
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'string' THEN
  RAISE EXCEPTION 'RO35 timestamp histórico inválido' USING ERRCODE='23514';
 END IF;
 BEGIN t:=(j#>>'{}')::timestamptz;
 EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN
  RAISE EXCEPTION 'RO35 timestamp histórico inválido' USING ERRCODE='23514';
 END;
 IF NOT isfinite(t) OR to_jsonb(t) IS DISTINCT FROM j THEN
  RAISE EXCEPTION 'RO35 timestamp físico UTC não canônico' USING ERRCODE='23514';
 END IF;
 RETURN t;
END $ro$;
CREATE FUNCTION comprovantes35_ro.cursor_texto(t timestamptz) RETURNS text
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF t IS NULL OR NOT isfinite(t) OR extract(year FROM t) NOT BETWEEN 1900 AND 9999 THEN
  RAISE EXCEPTION 'RO35 timestamp de paginação inválido' USING ERRCODE='23514';
 END IF;
 RETURN to_char(t AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"');
END $ro$;
CREATE FUNCTION comprovantes35_ro.linha(j jsonb, rel oid) RETURNS void
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE ks text[];
BEGIN
 IF rel NOT IN('public.contratos'::regclass,'public.parcelas'::regclass,'public.transacoes_caixa'::regclass,'public.contrato_historico'::regclass) THEN
  RAISE EXCEPTION 'RO35 relação fora perfil nominal' USING ERRCODE='55000';
 END IF;
 SELECT array_agg(attname::text ORDER BY attnum) INTO ks FROM pg_attribute
 WHERE attrelid=rel AND attnum>0 AND NOT attisdropped;
 PERFORM comprovantes35_ro.chaves(j,ks);
END $ro$;

-- Clone puro EXATO de SQL35:174-175, apenas nome, STABLE e configuração fixada.
CREATE FUNCTION comprovantes35_ro.moeda35(v numeric) RETURNS boolean
STABLE LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
 SELECT v IS NOT NULL AND v::text NOT IN('NaN','Infinity','-Infinity') AND v=round(v,2) AND v BETWEEN 0 AND 9999999999.99;
$ro$;
-- Clone puro EXATO de SQL35:177-182 (também SQL60:123-128).
CREATE FUNCTION comprovantes35_ro.data35(p_primeira date,p_modalidade text,p_indice integer) RETURNS date
STABLE LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
 SELECT CASE WHEN p_modalidade IN('mensal','tabela_price') THEN
 ((date_trunc('month',p_primeira::timestamp)+make_interval(months=>p_indice))::date +
 (least(extract(day FROM p_primeira)::int,extract(day FROM date_trunc('month',p_primeira::timestamp)+make_interval(months=>p_indice+1)-interval '1 day')::int)-1))
 ELSE p_primeira+p_indice*CASE p_modalidade WHEN 'semanal' THEN 7 WHEN 'quinzenal' THEN 15 WHEN 'diario' THEN 1 END END;
$ro$;
-- Clone puro de SQL35:185-218; única chamada remapeada para moeda35 privada.
CREATE FUNCTION comprovantes35_ro.calcular35(p_modalidade text,p_principal numeric,p_taxa numeric,p_n integer) RETURNS jsonb
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE j numeric; tot numeric; ref numeric; jr numeric; vl numeric; jl numeric; saldo numeric; amort numeric;
 a numeric; b numeric:=10000; ap numeric:=1; bp numeric:=1; numer numeric; denom numeric; cents numeric; linhas jsonb:='[]'; i integer;
BEGIN
 IF p_modalidade IS NULL OR p_modalidade NOT IN('mensal','semanal','quinzenal','diario','tabela_price') OR p_n IS NULL OR p_n NOT BETWEEN 1 AND 60
 OR NOT comprovantes35_ro.moeda35(p_principal) OR p_principal<=0 OR NOT comprovantes35_ro.moeda35(p_taxa) OR p_taxa>999.99 THEN RAISE EXCEPTION 'RO35 cálculo fora perfil' USING ERRCODE='22023'; END IF;
 IF p_modalidade='tabela_price' THEN
 a:=10000+p_taxa*100;
 FOR i IN 1..p_n LOOP ap:=ap*a; bp:=bp*b; END LOOP;
 IF p_taxa=0 THEN numer:=p_principal*100; denom:=p_n;
 ELSE numer:=p_principal*100*(a-b)*ap; denom:=b*(ap-bp); END IF;
 cents:=div(2*numer+denom,2*denom); ref:=cents/100; saldo:=p_principal; tot:=0; j:=0;
 FOR i IN 1..p_n LOOP
 jl:=round(saldo*p_taxa/100,2); amort:=CASE WHEN i=p_n THEN saldo ELSE ref-jl END;
 vl:=amort+jl;
 IF amort<=0 OR amort>saldo OR vl<=0 THEN RAISE EXCEPTION 'RO35 Price inválido' USING ERRCODE='22023'; END IF;
 linhas:=linhas||jsonb_build_array(jsonb_build_object('valor',vl,'juros',jl,'principal',amort));
 saldo:=saldo-amort; tot:=tot+vl; j:=j+jl;
 END LOOP;
 IF saldo<>0 THEN RAISE EXCEPTION 'RO35 Price não fecha principal' USING ERRCODE='23514'; END IF;
 ELSE
 j:=round(p_principal*p_taxa/100*CASE WHEN p_modalidade='diario' THEN 1 ELSE p_n END,2);
 tot:=p_principal+j; ref:=round(tot/p_n,2); jr:=round(j/p_n,2);
 FOR i IN 1..p_n LOOP
 vl:=CASE WHEN i=p_n THEN tot-ref*(p_n-1) ELSE ref END;
 jl:=CASE WHEN i=p_n THEN j-jr*(p_n-1) ELSE jr END;
 IF vl<=0 OR jl<0 OR jl>vl THEN RAISE EXCEPTION 'RO35 rateio inválido' USING ERRCODE='22023'; END IF;
 linhas:=linhas||jsonb_build_array(jsonb_build_object('valor',vl,'juros',jl,'principal',vl-jl));
 END LOOP;
 END IF;
 IF NOT comprovantes35_ro.moeda35(tot) THEN RAISE EXCEPTION 'RO35 total fora faixa35' USING ERRCODE='22023'; END IF;
 RETURN jsonb_build_object('linhas',linhas,'total',tot,'juros',j,'referencia',ref);
END $ro$;

-- Normalização RO restrita de SQL35:228-247. Não chama multimodal_payload
-- (declarada VOLATILE), nem o clone60 com famílias adicionais46/48.
-- Admite apenas os requests COMPLETOS efetivamente produzidos por35 nativa.
CREATE FUNCTION comprovantes35_ro.payload35(uid integer,familia text,r jsonb) RETURNS jsonb
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE v jsonb; k text; n integer; d date;
BEGIN
 IF familia='multimodal_criar' THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY['clienteId','contaCaixaId','modalidade','tipoTaxa','valorPrincipal','taxaJuros','numeroParcelas','dataInicio','dataDesembolso','vencimentos','descricao','observacoes','multaAtraso','jurosMoraDiario']);
  PERFORM comprovantes35_ro.id(r->'clienteId'); PERFORM comprovantes35_ro.id(r->'contaCaixaId');
  n:=comprovantes35_ro.id(r->'numeroParcelas');
  IF n NOT BETWEEN 1 AND 60 OR jsonb_typeof(r->'modalidade') IS DISTINCT FROM 'string'
  OR r->>'modalidade' NOT IN('mensal','semanal','quinzenal','diario','tabela_price')
  OR r->'tipoTaxa' IS DISTINCT FROM to_jsonb(CASE r->>'modalidade' WHEN 'diario' THEN 'diaria' WHEN 'tabela_price' THEN 'mensal' ELSE r->>'modalidade' END) THEN
   RAISE EXCEPTION 'RO35 modalidade/taxa/agenda inválida' USING ERRCODE='23514';
  END IF;
  IF comprovantes35_ro.moeda(r->'valorPrincipal')<=0 OR comprovantes35_ro.moeda(r->'taxaJuros')>999.99 THEN
   RAISE EXCEPTION 'RO35 principal/taxa inválidos' USING ERRCODE='23514';
  END IF;
  FOREACH k IN ARRAY ARRAY['multaAtraso','jurosMoraDiario'] LOOP
   IF jsonb_typeof(r->k) IS DISTINCT FROM 'string' OR coalesce(r->>k,'') !~ '^(0|[1-9][0-9]{0,3})\.[0-9]{4}$' THEN
    RAISE EXCEPTION 'RO35 encargos textuais inválidos' USING ERRCODE='23514';
   END IF;
  END LOOP;
  d:=comprovantes35_ro.dia(r->'dataInicio');
  IF comprovantes35_ro.dia(r->'dataDesembolso') IS DISTINCT FROM d OR jsonb_typeof(r->'vencimentos') IS DISTINCT FROM 'array' THEN
   RAISE EXCEPTION 'RO35 agenda civil inválida' USING ERRCODE='23514';
  END IF;
  IF jsonb_array_length(r->'vencimentos')<>n THEN RAISE EXCEPTION 'RO35 agenda civil inválida' USING ERRCODE='23514'; END IF;
  FOR v IN SELECT value FROM jsonb_array_elements(r->'vencimentos') LOOP
   IF comprovantes35_ro.dia(v)<d THEN RAISE EXCEPTION 'RO35 agenda civil inválida' USING ERRCODE='23514'; END IF;
  END LOOP;
  FOREACH k IN ARRAY ARRAY['descricao','observacoes'] LOOP
   IF r->k IS DISTINCT FROM 'null'::jsonb AND jsonb_typeof(r->k) IS DISTINCT FROM 'string' THEN
    RAISE EXCEPTION 'RO35 texto histórico inválido' USING ERRCODE='23514';
   END IF;
  END LOOP;
  IF length(r->>'descricao')>2000 OR length(r->>'observacoes')>4000 THEN RAISE EXCEPTION 'RO35 texto histórico excede perfil' USING ERRCODE='23514'; END IF;
  RETURN jsonb_build_object('regra','multimodal_v1','userId',uid,'clienteId',(r->>'clienteId')::integer,'contaCaixaId',(r->>'contaCaixaId')::integer,
   'modalidade',r->>'modalidade','tipoTaxa',r->>'tipoTaxa','valorPrincipal',(r->>'valorPrincipal')::numeric(15,2)::text,'taxaJuros',(r->>'taxaJuros')::numeric(5,2)::text,
   'numeroParcelas',n,'dataInicio',d,'dataDesembolso',d,'vencimentos',r->'vencimentos','descricao',nullif(btrim(r->>'descricao'),''),'observacoes',nullif(btrim(r->>'observacoes'),''),
   'multaAtraso',(r->>'multaAtraso')::numeric(8,4)::text,'jurosMoraDiario',(r->>'jurosMoraDiario')::numeric(8,4)::text);
 ELSIF familia='multimodal_receber' THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY['contratoId','parcelaId','valorRecebido','totalExigido','dataPagamento','estadoHash','observacoes','modo']);
  PERFORM comprovantes35_ro.id(r->'contratoId'); PERFORM comprovantes35_ro.id(r->'parcelaId');
  IF comprovantes35_ro.moeda(r->'valorRecebido')<=0 OR comprovantes35_ro.moeda(r->'totalExigido')<=0
  OR jsonb_typeof(r->'estadoHash') IS DISTINCT FROM 'string' OR coalesce(r->>'estadoHash','') !~ '^[a-f0-9]{64}$'
  OR jsonb_typeof(r->'modo') IS DISTINCT FROM 'string' OR r->>'modo' NOT IN('integral','parcial')
  OR (r->'observacoes' IS DISTINCT FROM 'null'::jsonb AND jsonb_typeof(r->'observacoes') IS DISTINCT FROM 'string')
  OR length(r->>'observacoes')>1000 THEN RAISE EXCEPTION 'RO35 intenção histórica inválida' USING ERRCODE='23514'; END IF;
  d:=comprovantes35_ro.dia(r->'dataPagamento');
  RETURN jsonb_build_object('regra','recebimento_multimodal_brt_v1','userId',uid,'contratoId',(r->>'contratoId')::integer,'parcelaId',(r->>'parcelaId')::integer,
   'valorRecebido',(r->>'valorRecebido')::numeric(15,2)::text,'totalExigido',(r->>'totalExigido')::numeric(15,2)::text,
   'dataPagamento',d,'estadoHash',r->>'estadoHash','observacoes',nullif(btrim(r->>'observacoes'),''),'modo',r->>'modo');
 ELSE RAISE EXCEPTION 'RO35 família fora recorte' USING ERRCODE='55000';
 END IF;
END $ro$;

-- Valida forma e identidade de snapshots HISTORICOS. Nao compara estado financeiro atual.
CREATE FUNCTION comprovantes35_ro.snapshot35(uid integer,cid integer,cli integer,aid integer,origem jsonb,s jsonb) RETURNS void
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE j jsonb; k text; campo text; last_id bigint; row_id bigint; created timestamptz; updated timestamptz;
BEGIN
 PERFORM comprovantes35_ro.chaves(s,ARRAY['contrato','parcelas','ledger','historico','origem','renovacoes']);
 PERFORM comprovantes35_ro.linha(s->'contrato','public.contratos'::regclass);
 IF s->'origem' IS DISTINCT FROM origem OR s->'contrato'->'id' IS DISTINCT FROM to_jsonb(cid)
 OR s->'contrato'->'user_id' IS DISTINCT FROM to_jsonb(uid)
 OR s->'contrato'->'cliente_id' IS DISTINCT FROM to_jsonb(cli)
 OR s->'contrato'->'conta_caixa_id' IS DISTINCT FROM to_jsonb(aid)
 OR s->'contrato'->'koletor_id' IS DISTINCT FROM origem->'koletor_id'
 OR s->'renovacoes' IS DISTINCT FROM '[]'::jsonb THEN
  RAISE EXCEPTION 'RO35 snapshot fora origem nativa sem renovação' USING ERRCODE='23514';
 END IF;
 created:=comprovantes35_ro.instante(s->'contrato'->'createdAt');
 updated:=comprovantes35_ro.instante(s->'contrato'->'updatedAt');
 IF updated<created THEN RAISE EXCEPTION 'RO35 header temporal inválido' USING ERRCODE='23514'; END IF;
 FOREACH k IN ARRAY ARRAY['parcelas','ledger','historico'] LOOP
  IF jsonb_typeof(s->k) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'RO35 array histórico inválido' USING ERRCODE='23514'; END IF;
  last_id:=0;
  FOR j IN SELECT value FROM jsonb_array_elements(s->k) LOOP
   PERFORM comprovantes35_ro.linha(j,CASE k WHEN 'parcelas' THEN 'public.parcelas'::regclass WHEN 'ledger' THEN 'public.transacoes_caixa'::regclass ELSE 'public.contrato_historico'::regclass END);
   IF k='historico' THEN
    IF jsonb_typeof(j->'id') IS DISTINCT FROM 'number' OR coalesce(j->>'id','') !~ '^[1-9][0-9]{0,18}$' THEN RAISE EXCEPTION 'RO35 ID histórico inválido' USING ERRCODE='23514'; END IF;
    row_id:=(j->>'id')::bigint;
    IF j->'user_id' IS DISTINCT FROM to_jsonb(uid::text) OR j->'contrato_id' IS DISTINCT FROM to_jsonb(cid) THEN RAISE EXCEPTION 'RO35 histórico cruzado' USING ERRCODE='23514'; END IF;
   ELSE
    row_id:=comprovantes35_ro.id(j->'id');
    IF j->'user_id' IS DISTINCT FROM to_jsonb(uid) OR j->'contrato_id' IS DISTINCT FROM to_jsonb(cid)
    OR j->'conta_caixa_id' IS DISTINCT FROM to_jsonb(aid) THEN RAISE EXCEPTION 'RO35 snapshot cruzado' USING ERRCODE='23514'; END IF;
   END IF;
   IF row_id<=last_id THEN RAISE EXCEPTION 'RO35 IDs repetidos/ordem histórica inválida' USING ERRCODE='23514'; END IF;
   last_id:=row_id;
   IF k='historico' THEN
    PERFORM comprovantes35_ro.instante(j->'created_at');
   ELSE
    created:=comprovantes35_ro.instante(j->'createdAt');
    IF k='parcelas' THEN
     updated:=comprovantes35_ro.instante(j->'updatedAt');
     IF updated<created THEN RAISE EXCEPTION 'RO35 parcela temporal inválida' USING ERRCODE='23514'; END IF;
    END IF;
   END IF;
   IF k='parcelas' THEN
    IF j->'cliente_id' IS DISTINCT FROM to_jsonb(cli) OR j->'koletor_id' IS DISTINCT FROM origem->'koletor_id' THEN RAISE EXCEPTION 'RO35 parcela histórica cruzada' USING ERRCODE='23514'; END IF;
    PERFORM comprovantes35_ro.id(j->'numero'); PERFORM comprovantes35_ro.id(j->'numero_parcela');
    PERFORM comprovantes35_ro.dia(j->'data_vencimento');
    FOREACH campo IN ARRAY ARRAY['valor','valor_original','valor_juros','valor_pago','valor_multa','valor_desconto','saldo_residual','multa_manual','multa_diaria_usada'] LOOP
     PERFORM comprovantes35_ro.numero(j->campo);
    END LOOP;
   END IF;
  END LOOP;
 END LOOP;
END $ro$;

CREATE FUNCTION comprovantes35_ro.journal35(uid integer,o public.multimodal_operacoes,familia text) RETURNS void
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
BEGIN
 IF o.id IS NULL OR o.user_id IS DISTINCT FROM uid OR o.family IS DISTINCT FROM familia
 OR o.request IS NULL OR o.payload IS NULL OR o.hash_payload IS NULL
 OR o.created_at IS NULL OR o.resultado IS NULL OR o.auditoria IS NULL OR o.concluida_em IS NULL
 OR NOT isfinite(o.created_at) OR NOT isfinite(o.concluida_em) OR o.concluida_em<o.created_at THEN
  RAISE EXCEPTION 'RO35 journal presente não concluído/coerente' USING ERRCODE='23514';
 END IF;
 PERFORM comprovantes35_ro.chaves(o.auditoria,ARRAY['payload','hashPayload','resultado','antes','depois','extra']);
 IF o.payload IS DISTINCT FROM comprovantes35_ro.payload35(uid,familia,o.request)
 OR o.hash_payload IS DISTINCT FROM encode(extensions.digest(o.payload::text,'sha256'),'hex')
 OR o.auditoria->'payload' IS DISTINCT FROM o.payload
 OR o.auditoria->'hashPayload' IS DISTINCT FROM to_jsonb(o.hash_payload)
 OR o.auditoria->'resultado' IS DISTINCT FROM o.resultado
 OR o.resultado->'success' IS DISTINCT FROM 'true'::jsonb
 OR o.resultado->'repetida' IS DISTINCT FROM 'false'::jsonb
 OR o.resultado->'operationId' IS DISTINCT FROM to_jsonb(o.id::text) THEN
  RAISE EXCEPTION 'RO35 journal/hash/auditoria inválidos' USING ERRCODE='23514';
 END IF;
END $ro$;

CREATE FUNCTION comprovantes35_ro.origem35(uid integer,cid integer,pid integer,cli integer) RETURNS jsonb
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE o public.multimodal_origens%ROWTYPE; op public.multimodal_operacoes%ROWTYPE;
 c public.contratos%ROWTYPE; leg public.multimodal_pernas%ROWTYPE; t jsonb;
 s jsonb; hc jsonb; p jsonb; h jsonb; calc jsonb; expected jsonb; psids jsonb:='[]';
 collector integer; n bigint; i integer:=0; stamp timestamptz; today date; firstd date; currentp public.parcelas%ROWTYPE;
BEGIN
 IF uid IS NULL OR uid<=0 OR cid IS NULL OR cid<=0 OR cli IS NULL OR cli<=0
 OR (pid IS NOT NULL AND pid<=0) OR NOT EXISTS(SELECT 1 FROM public.users WHERE id=uid) THEN
  RAISE EXCEPTION 'RO35 ficha indisponível' USING ERRCODE='42501';
 END IF;
 SELECT * INTO c FROM public.contratos WHERE id=cid AND user_id=uid;
 IF NOT FOUND OR c.cliente_id IS DISTINCT FROM cli
 OR NOT EXISTS(SELECT 1 FROM public.clientes WHERE id=cli AND user_id=uid) THEN
  RAISE EXCEPTION 'RO35 ficha indisponível' USING ERRCODE='42501';
 END IF;
 -- Perfil nominal observado em SQL60:1393-1395 + ambiguidade/inatividade35:489-491.
 SELECT count(*) INTO n FROM public.koletores WHERE user_id=uid;
 IF n>1 OR EXISTS(SELECT 1 FROM public.koletores WHERE user_id=uid AND
 (ativo IS DISTINCT FROM true OR perfil IS NULL OR perfil NOT IN('koletor','admin','gerente'))) THEN
  RAISE EXCEPTION 'RO35 escopo de cobrador inválido/ambíguo' USING ERRCODE='55000';
 END IF;
 SELECT CASE WHEN perfil='koletor' THEN id ELSE NULL END INTO collector FROM public.koletores WHERE user_id=uid;
 IF collector IS NOT NULL AND c.koletor_id IS DISTINCT FROM collector THEN RAISE EXCEPTION 'RO35 ficha indisponível' USING ERRCODE='42501'; END IF;
 SELECT * INTO o FROM public.multimodal_origens WHERE contrato_id=cid AND user_id=uid;
 IF NOT FOUND THEN RAISE EXCEPTION 'RO35 origem fora_do_recorte' USING ERRCODE='55000'; END IF;
 IF o.cliente_id IS DISTINCT FROM cli OR c.conta_caixa_id IS DISTINCT FROM o.conta_id
 OR c.koletor_id IS DISTINCT FROM o.koletor_id
 OR NOT EXISTS(SELECT 1 FROM public.contas_caixa WHERE id=o.conta_id AND user_id=uid AND ativo)
 OR (o.koletor_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.koletores WHERE id=o.koletor_id AND user_id=uid AND ativo))
 OR EXISTS(SELECT 1 FROM public.parcelas WHERE contrato_id=cid AND
 (user_id IS DISTINCT FROM uid OR cliente_id IS DISTINCT FROM cli OR conta_caixa_id IS DISTINCT FROM o.conta_id OR koletor_id IS DISTINCT FROM o.koletor_id))
 -- Inversa dos vínculos35:345-346 e60:639, sem cotação/saldo atuais.
 OR EXISTS(SELECT 1 FROM public.contrato_historico WHERE contrato_id=cid AND user_id IS DISTINCT FROM uid::text)
 OR EXISTS(SELECT 1 FROM public.transacoes_caixa t
  WHERE (t.conta_caixa_id=o.conta_id OR t.contrato_id=cid OR t.parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid))
  AND (t.user_id IS DISTINCT FROM uid
   OR NOT EXISTS(SELECT 1 FROM public.contas_caixa ac WHERE ac.id=t.conta_caixa_id AND ac.user_id=uid)
   OR (t.contrato_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.contratos co WHERE co.id=t.contrato_id AND co.user_id=uid))
   OR (t.parcela_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.parcelas p JOIN public.contratos co ON co.id=p.contrato_id
    WHERE p.id=t.parcela_id AND p.user_id=uid AND co.user_id=uid AND t.contrato_id=co.id))
   OR ((t.contrato_id=cid OR t.parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid)) AND t.conta_caixa_id IS DISTINCT FROM o.conta_id))) THEN
  RAISE EXCEPTION 'RO35 vínculo próprio incompleto' USING ERRCODE='42501';
 END IF;
 IF pid IS NOT NULL THEN
  SELECT * INTO currentp FROM public.parcelas WHERE id=pid AND contrato_id=cid AND user_id=uid;
  IF NOT FOUND OR currentp.cliente_id IS DISTINCT FROM cli OR currentp.conta_caixa_id IS DISTINCT FROM o.conta_id
  OR currentp.koletor_id IS DISTINCT FROM o.koletor_id THEN RAISE EXCEPTION 'RO35 parcela indisponível' USING ERRCODE='42501'; END IF;
 END IF;
 -- Exclusões por proveniência explícita, NUNCA por nome/modalidade/status ou prefixo.
 -- Estas relações só são lidas para RECUSAR. Não prova famílias43/47/51/36/renovar.
 IF c.contrato_origem_id IS NOT NULL
 OR EXISTS(SELECT 1 FROM public.emprestimos_rpc_origens WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.legados_estados WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.multa36_origens WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.multimodal_renovacoes WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM public.reparcelamento43_cadeia WHERE cid IN(origem_id,sucessor_id))
 OR EXISTS(SELECT 1 FROM private47.cadeia WHERE cid IN(origem_id,sucessor_id))
 OR EXISTS(SELECT 1 FROM obrigacoes51.encerramentos WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM obrigacoes51.cancelamentos WHERE contrato_id=cid)
 OR EXISTS(SELECT 1 FROM obrigacoes51.adicionais WHERE parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid))
 OR EXISTS(SELECT 1 FROM inclusao52.adicionais WHERE parcela_id IN(SELECT id FROM public.parcelas WHERE contrato_id=cid)) THEN
  RAISE EXCEPTION 'RO35 origem fora_do_recorte/ambígua' USING ERRCODE='55000';
 END IF;
 SELECT * INTO op FROM public.multimodal_operacoes WHERE id=o.operacao_id AND user_id=uid;
 IF NOT FOUND THEN RAISE EXCEPTION 'RO35 origem sem journal próprio' USING ERRCODE='23514'; END IF;
 PERFORM comprovantes35_ro.journal35(uid,op,'multimodal_criar');
 s:=op.auditoria->'depois';
 PERFORM comprovantes35_ro.snapshot35(uid,cid,cli,o.conta_id,to_jsonb(o),s);
 IF op.auditoria->'antes' IS DISTINCT FROM 'null'::jsonb
 OR o.regra IS DISTINCT FROM 'multimodal_v1' OR o.numero_inicial NOT BETWEEN 1 AND 60
 OR op.payload->'clienteId' IS DISTINCT FROM to_jsonb(cli) OR op.payload->'contaCaixaId' IS DISTINCT FROM to_jsonb(o.conta_id)
 OR op.payload->'numeroParcelas' IS DISTINCT FROM to_jsonb(o.numero_inicial)
 OR op.payload->'modalidade' IS DISTINCT FROM to_jsonb(o.modalidade)
 OR op.payload->'tipoTaxa' IS DISTINCT FROM to_jsonb(o.tipo_taxa)
 OR jsonb_array_length(s->'parcelas')<>o.numero_inicial OR jsonb_array_length(s->'ledger')<>1
 OR jsonb_array_length(s->'historico')<>1 THEN RAISE EXCEPTION 'RO35 origem inicial incompleta' USING ERRCODE='23514'; END IF;
 -- Nenhuma parcela física própria adicional pode desaparecer do snapshot inicial.
 IF EXISTS(SELECT 1 FROM public.parcelas actual WHERE actual.contrato_id=cid
  AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->'parcelas') initial WHERE initial->'id'=to_jsonb(actual.id))) THEN
  RAISE EXCEPTION 'RO35 parcela física fora origem inicial' USING ERRCODE='23514';
 END IF;
 calc:=comprovantes35_ro.calcular35(o.modalidade,comprovantes35_ro.moeda(op.payload->'valorPrincipal'),comprovantes35_ro.moeda(op.payload->'taxaJuros'),o.numero_inicial);
 IF op.auditoria->'extra' IS DISTINCT FROM calc THEN RAISE EXCEPTION 'RO35 cálculo inicial divergente' USING ERRCODE='23514'; END IF;
 hc:=s->'contrato'; stamp:=comprovantes35_ro.instante(hc->'createdAt'); today:=(stamp AT TIME ZONE 'America/Sao_Paulo')::date;
 firstd:=comprovantes35_ro.dia(op.payload->'vencimentos'->0);
 -- Inversa integral dos defaults da rowshape35:129 e atribuições35:493-498.
 -- Campo físico novo/desconhecido não é aceito como default por catálogo runtime.
 expected:=jsonb_build_object('id',cid,'user_id',uid,'cliente_id',cli,'koletor_id',o.koletor_id,
 'modalidade',o.modalidade,'tipo_taxa',o.tipo_taxa,'valor_principal',comprovantes35_ro.moeda(op.payload->'valorPrincipal'),
 'taxa_juros',comprovantes35_ro.moeda(op.payload->'taxaJuros'),'num_parcelas',o.numero_inicial,'numero_parcelas',o.numero_inicial,
 'valor_parcela',(calc->>'referencia')::numeric,'total_contrato',(calc->>'total')::numeric,
 'data_inicio',comprovantes35_ro.dia(op.payload->'dataInicio'),'data_vencimento_primeira',firstd,
 'data_vencimento',comprovantes35_ro.dia(op.payload->'vencimentos'->(o.numero_inicial-1)),
 'dia_vencimento',extract(day FROM firstd)::integer,'conta_caixa_id',o.conta_id,
 'descricao',op.payload->'descricao','observacoes',op.payload->'observacoes',
 'multa_atraso',(op.payload->>'multaAtraso')::numeric,'juros_mora_diario',(op.payload->>'jurosMoraDiario')::numeric,
 'status','ativo','createdAt',stamp,'updatedAt',stamp,'contrato_origem_id',NULL,
 'contrato_assinado',false,'contrato_url',NULL,'etiquetas',NULL);
 IF expected IS DISTINCT FROM hc OR op.concluida_em<stamp OR stamp<op.created_at
 OR hc->'contrato_origem_id' IS DISTINCT FROM 'null'::jsonb
 OR (to_jsonb(c)-ARRAY['status','updatedAt']) IS DISTINCT FROM (hc-ARRAY['status','updatedAt']) THEN
  RAISE EXCEPTION 'RO35 origem/header inicial incoerente' USING ERRCODE='23514';
 END IF;
 FOR p IN SELECT value FROM jsonb_array_elements(s->'parcelas') LOOP
  i:=i+1;
  IF comprovantes35_ro.dia(op.payload->'vencimentos'->(i-1)) IS DISTINCT FROM comprovantes35_ro.data35(firstd,o.modalidade,i-1)
  OR (i>1 AND comprovantes35_ro.dia(op.payload->'vencimentos'->(i-1))<=comprovantes35_ro.dia(op.payload->'vencimentos'->(i-2))) THEN RAISE EXCEPTION 'RO35 agenda inicial divergente' USING ERRCODE='23514'; END IF;
  expected:=jsonb_build_object('id',comprovantes35_ro.id(p->'id'),'user_id',uid,'contrato_id',cid,'cliente_id',cli,'koletor_id',o.koletor_id,'conta_caixa_id',o.conta_id,
  'numero',i,'numero_parcela',i,'valor',(calc->'linhas'->(i-1)->>'valor')::numeric,'valor_original',(calc->'linhas'->(i-1)->>'valor')::numeric,
  'valor_juros',(calc->'linhas'->(i-1)->>'juros')::numeric,'valor_pago',0,'valor_multa',0,'valor_desconto',0,'saldo_residual',0,
  'data_vencimento',op.payload->'vencimentos'->(i-1),'data_pagamento',NULL,
  'status',CASE WHEN comprovantes35_ro.dia(op.payload->'vencimentos'->(i-1))<today THEN 'atrasada' WHEN comprovantes35_ro.dia(op.payload->'vencimentos'->(i-1))=today THEN 'vencendo_hoje' ELSE 'pendente' END,
  'createdAt',stamp,'updatedAt',stamp,'observacoes',NULL,'multa_manual',0,'multa_diaria_usada',0);
  IF expected IS DISTINCT FROM p OR p->'multa_manual' IS DISTINCT FROM '0'::jsonb OR p->'multa_diaria_usada' IS DISTINCT FROM '0'::jsonb THEN RAISE EXCEPTION 'RO35 parcela inicial divergente' USING ERRCODE='23514'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.parcelas actual WHERE actual.id=comprovantes35_ro.id(p->'id') AND actual.contrato_id=cid AND actual.user_id=uid
  AND (to_jsonb(actual)-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','updatedAt','observacoes'])=
  (p-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','updatedAt','observacoes'])) THEN
   RAISE EXCEPTION 'RO35 identidade de parcela inicial alterada' USING ERRCODE='23514';
  END IF;
  psids:=psids||jsonb_build_array(p->'id');
 END LOOP;
 -- LEFT/seleção separada: perna faltante não desaparece por join interno.
 SELECT * INTO leg FROM public.multimodal_pernas WHERE operacao_id=op.id;
 IF NOT FOUND THEN RAISE EXCEPTION 'RO35 origem sem perna' USING ERRCODE='23514'; END IF;
 SELECT to_jsonb(tx) INTO t FROM public.transacoes_caixa tx WHERE id=leg.transacao_id;
 IF t IS NULL OR leg.snapshot IS DISTINCT FROM t OR leg.transacao_id IS DISTINCT FROM o.transacao_id
 OR s->'ledger' IS DISTINCT FROM jsonb_build_array(t) THEN RAISE EXCEPTION 'RO35 perna inicial não exata' USING ERRCODE='23514'; END IF;
 expected:=jsonb_build_object('id',o.transacao_id,'user_id',uid,'conta_caixa_id',o.conta_id,'contrato_id',cid,'parcela_id',NULL,
 'tipo','saida','categoria','emprestimo_liberado','valor',comprovantes35_ro.moeda(op.payload->'valorPrincipal'),
 'descricao','Criação multimodal '||op.id::text,'data_transacao',op.payload->'dataDesembolso','createdAt',stamp);
 IF expected IS DISTINCT FROM t THEN RAISE EXCEPTION 'RO35 desembolso inicial divergente' USING ERRCODE='23514'; END IF;
 h:=s->'historico'->0;
 expected:=jsonb_build_object('id',(h->>'id')::bigint,'user_id',uid::text,'contrato_id',cid,'tipo','criacao','descricao','Criação multimodal '||op.id::text,
 'valor_anterior',NULL,'valor_novo',(calc->>'total')::numeric,'created_at',stamp);
 IF expected IS DISTINCT FROM h OR h->'valor_anterior' IS DISTINCT FROM 'null'::jsonb
 OR NOT EXISTS(SELECT 1 FROM public.contrato_historico actual WHERE actual.id=(h->>'id')::bigint AND to_jsonb(actual)=h) THEN
  RAISE EXCEPTION 'RO35 histórico inicial divergente' USING ERRCODE='23514';
 END IF;
 expected:=jsonb_build_object('success',true,'repetida',false,'id',cid,'operationId',op.id,'parcelasIds',psids,'transacaoCaixaId',t->>'id',
 'valorParcela',(calc->>'referencia')::numeric(15,2)::text,'totalContrato',(calc->>'total')::numeric(15,2)::text,
 'jurosTotal',(calc->>'juros')::numeric(15,2)::text,'numeroParcelas',o.numero_inicial,'dataDesembolso',op.payload->'dataDesembolso','vencimentos',op.payload->'vencimentos',
 'status','ativo','regra','multimodal_v1','modalidade',o.modalidade,'tipoTaxa',o.tipo_taxa,'multaAtraso',op.payload->'multaAtraso','jurosMoraDiario',op.payload->'jurosMoraDiario');
 IF op.resultado IS DISTINCT FROM expected THEN RAISE EXCEPTION 'RO35 resultado inicial não estrito' USING ERRCODE='23514'; END IF;
 IF pid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(s->'parcelas') j WHERE j->'id'=to_jsonb(pid)) THEN RAISE EXCEPTION 'RO35 parcela fora origem inicial' USING ERRCODE='55000'; END IF;
 RETURN to_jsonb(o);
EXCEPTION WHEN SQLSTATE '22023' OR invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format OR datetime_field_overflow THEN
 RAISE EXCEPTION 'RO35 origem malformada' USING ERRCODE='23514';
END $ro$;

CREATE FUNCTION comprovantes35_ro.provar(uid integer,journal_id uuid,cid integer,pid integer,cli integer) RETURNS jsonb
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE origem jsonb; op public.multimodal_operacoes%ROWTYPE; leg public.multimodal_pernas%ROWTYPE;
 b jsonb; a jsonb; p jsonb; np jsonb; c jsonb; q jsonb; t jsonb; h jsonb; expected jsonb; ps jsonb;
 original jsonb; origin_op public.multimodal_operacoes%ROWTYPE; x jsonb; aid integer; txid integer; stamp timestamptz;
 val numeric; total numeric; fine numeric; mora numeric; paid numeric; residual numeric; st text; mode text; d date;
BEGIN
 -- Helper owner-only: exclusivamente chamado por executar, que verifica o selo
 -- completo uma vez ANTES de ler/provar/descobrir nesta RPC STABLE.
 -- Nenhuma role APP tem USAGE/EXECUTE deste helper; checks de cada prova intactos.
 IF journal_id IS NULL OR pid IS NULL OR pid<=0 THEN RAISE EXCEPTION 'RO35 referência inválida' USING ERRCODE='22023'; END IF;
 origem:=comprovantes35_ro.origem35(uid,cid,pid,cli); aid:=(origem->>'conta_id')::integer;
 -- SOMENTE identidade do journal. chave NAO e consultada, projetada ou selecionada.
 SELECT * INTO op FROM public.multimodal_operacoes WHERE id=journal_id AND user_id=uid;
 IF NOT FOUND THEN
  RETURN jsonb_build_object('version','comprovante_recebimento35_v1','status','sem_prova','familia','multimodal_receber',
   'journalOperationId',journal_id,'contratoId',cid,'parcelaId',pid,'clienteId',cli,'reason','operacao_nao_localizada_no_escopo');
 END IF;
 PERFORM comprovantes35_ro.journal35(uid,op,'multimodal_receber');
 IF op.payload->'contratoId' IS DISTINCT FROM to_jsonb(cid) OR op.payload->'parcelaId' IS DISTINCT FROM to_jsonb(pid) THEN
  RAISE EXCEPTION 'RO35 referência/journal divergente' USING ERRCODE='23514';
 END IF;
 b:=op.auditoria->'antes'; a:=op.auditoria->'depois'; q:=op.auditoria->'extra';
 PERFORM comprovantes35_ro.snapshot35(uid,cid,cli,aid,origem,b);
 PERFORM comprovantes35_ro.snapshot35(uid,cid,cli,aid,origem,a);
 SELECT value INTO STRICT p FROM jsonb_array_elements(b->'parcelas') WHERE value->'id'=to_jsonb(pid);
 SELECT value INTO STRICT np FROM jsonb_array_elements(a->'parcelas') WHERE value->'id'=to_jsonb(pid);
 c:=b->'contrato';
 IF c->>'status' IS NULL OR c->>'status' NOT IN('ativo','quitado')
 OR p->>'status' IS NULL OR p->>'status' NOT IN('pendente','atrasada','vencendo_hoje','parcial') THEN
  RAISE EXCEPTION 'RO35 transição histórica fora recebimento35' USING ERRCODE='23514';
 END IF;
 -- Identidade da parcela inicial em ambos snapshots; nao usa valor_pago/status atuais.
 SELECT * INTO STRICT origin_op FROM public.multimodal_operacoes WHERE id=(origem->>'operacao_id')::uuid AND user_id=uid;
 SELECT value INTO STRICT original FROM jsonb_array_elements(origin_op.auditoria->'depois'->'parcelas') WHERE value->'id'=to_jsonb(pid);
 IF (p-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','observacoes','updatedAt']) IS DISTINCT FROM
 (original-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','observacoes','updatedAt'])
 OR (c-ARRAY['status','updatedAt']) IS DISTINCT FROM ((origin_op.auditoria->'depois'->'contrato')-ARRAY['status','updatedAt']) THEN
  RAISE EXCEPTION 'RO35 snapshots históricos não correspondem à origem' USING ERRCODE='23514';
 END IF;
 IF jsonb_array_length(b->'parcelas')<>jsonb_array_length(origin_op.auditoria->'depois'->'parcelas') THEN
  RAISE EXCEPTION 'RO35 quantidade histórica de parcelas fora origem' USING ERRCODE='23514';
 END IF;
 FOR x IN SELECT value FROM jsonb_array_elements(b->'parcelas') LOOP
  IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(origin_op.auditoria->'depois'->'parcelas') initial
   WHERE initial->'id'=x->'id' AND
   (initial-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','observacoes','updatedAt'])=
   (x-ARRAY['status','valor_pago','valor_multa','multa_diaria_usada','saldo_residual','valor_desconto','data_pagamento','observacoes','updatedAt'])) THEN
   RAISE EXCEPTION 'RO35 identidade de parcela histórica fora origem' USING ERRCODE='23514';
  END IF;
 END LOOP;
 val:=comprovantes35_ro.moeda(op.payload->'valorRecebido'); total:=comprovantes35_ro.moeda(op.payload->'totalExigido');
 d:=comprovantes35_ro.dia(op.payload->'dataPagamento'); mode:=op.payload->>'modo';
 PERFORM comprovantes35_ro.chaves(q,ARRAY['elegivel','contratoId','parcelaId','contaCaixaId','totalExigido','multa','mora','jurosEmbutidos','valorPagoAcumulado','dataPagamento','vencimento','status','estadoHash','regra']);
 fine:=comprovantes35_ro.moeda(q->'multa'); mora:=comprovantes35_ro.moeda(q->'mora');
 -- Cotacao SELADA, nao chamada nem recalculada com a parcela atual/hoje.
 expected:=jsonb_build_object('elegivel',true,'contratoId',cid,'parcelaId',pid,'contaCaixaId',aid,
 'totalExigido',op.payload->'totalExigido','multa',q->'multa','mora',q->'mora',
 'jurosEmbutidos',comprovantes35_ro.numero(p->'valor_juros')::numeric(15,2)::text,
 'valorPagoAcumulado',comprovantes35_ro.numero(p->'valor_pago')::numeric(15,2)::text,
 'dataPagamento',d,'vencimento',comprovantes35_ro.dia(p->'data_vencimento'),'status',p->>'status',
 'estadoHash',encode(extensions.digest(b::text,'sha256'),'hex'),'regra','recebimento_multimodal_brt_v1');
 IF q IS DISTINCT FROM expected OR q->'estadoHash' IS DISTINCT FROM op.payload->'estadoHash'
 OR val<=0 OR total<=0 OR (mode='integral' AND val<>total) OR (mode='parcial' AND val>=total)
 OR comprovantes35_ro.numero(p->'valor_desconto')<>0 THEN RAISE EXCEPTION 'RO35 cotação histórica/valor/modo divergentes' USING ERRCODE='23514'; END IF;
 IF p->>'status'='parcial' THEN
  IF comprovantes35_ro.numero(p->'valor_pago')<=0 OR total IS DISTINCT FROM comprovantes35_ro.numero(p->'saldo_residual')
  OR fine IS DISTINCT FROM comprovantes35_ro.numero(p->'valor_multa') OR mora IS DISTINCT FROM comprovantes35_ro.numero(p->'multa_diaria_usada')
  OR total IS DISTINCT FROM comprovantes35_ro.numero(p->'valor_original')+fine+mora-comprovantes35_ro.numero(p->'valor_pago') THEN
   RAISE EXCEPTION 'RO35 residual histórico inconsistente' USING ERRCODE='23514';
  END IF;
 ELSE
  IF comprovantes35_ro.numero(p->'valor_pago')<>0 OR total IS DISTINCT FROM comprovantes35_ro.numero(p->'valor_original')+fine+mora THEN
   RAISE EXCEPTION 'RO35 total histórico inconsistente' USING ERRCODE='23514';
  END IF;
  -- Inversa pura dos encargos60:703-705 / cotacao35:535-542.
  -- Usa a DATE de extra/payload já igual, nunca cotacao atual, timestamp ou hoje.
  IF fine IS DISTINCT FROM (CASE WHEN d>comprovantes35_ro.dia(p->'data_vencimento')
   THEN round(comprovantes35_ro.numero(p->'valor_original')*(c->>'multa_atraso')::numeric/100,2) ELSE 0 END)
  OR mora IS DISTINCT FROM round(comprovantes35_ro.numero(p->'valor_original')*
   (c->>'juros_mora_diario')::numeric/100*greatest(0,d-comprovantes35_ro.dia(p->'data_vencimento')),2) THEN
   RAISE EXCEPTION 'RO35 equação histórica de encargos divergente' USING ERRCODE='23514';
  END IF;
 END IF;
 residual:=total-val; paid:=comprovantes35_ro.numero(p->'valor_pago')+val;
 IF NOT comprovantes35_ro.moeda35(paid) OR NOT comprovantes35_ro.moeda35(residual) THEN RAISE EXCEPTION 'RO35 soma/residual fora faixa35' USING ERRCODE='23514'; END IF;
 stamp:=comprovantes35_ro.instante(a->'contrato'->'updatedAt');
 -- SQL35:596,600,643 e SQL60:711-714 vinculam DATE histórica ao instante histórico BRT.
 -- NÃO usa hoje nem substitui a DATE do DTO por timestamp.
 IF op.concluida_em<stamp OR stamp<op.created_at
 OR stamp<comprovantes35_ro.instante(b->'contrato'->'updatedAt')
 OR stamp<comprovantes35_ro.instante(p->'updatedAt')
 OR (stamp AT TIME ZONE 'America/Sao_Paulo')::date IS DISTINCT FROM d THEN
  RAISE EXCEPTION 'RO35 selagem temporal/civil inválida' USING ERRCODE='23514';
 END IF;
 -- DATE do recibo permanece d do payload/resultado/perna. stamp nao a substitui.
 expected:=p||jsonb_build_object('valor_pago',paid,'valor_multa',fine,'multa_diaria_usada',mora,'saldo_residual',residual,
 'valor_desconto',0,'data_pagamento',d,'status',CASE WHEN residual=0 THEN 'paga' ELSE 'parcial' END,'updatedAt',stamp,
 'observacoes',op.payload->'observacoes');
 IF np IS DISTINCT FROM expected OR comprovantes35_ro.numero(np->'valor_pago')-comprovantes35_ro.numero(p->'valor_pago')<>val THEN
  RAISE EXCEPTION 'RO35 delta de parcela histórico não exato' USING ERRCODE='23514';
 END IF;
 SELECT jsonb_agg(CASE WHEN j->'id'=to_jsonb(pid) THEN np ELSE j END ORDER BY (j->>'id')::integer) INTO ps FROM jsonb_array_elements(b->'parcelas') j;
 st:=CASE WHEN NOT EXISTS(SELECT 1 FROM jsonb_array_elements(ps) j WHERE j->>'status'<>'paga') THEN 'quitado' ELSE 'ativo' END;
 IF a->'contrato' IS DISTINCT FROM c||jsonb_build_object('status',st,'updatedAt',stamp) THEN RAISE EXCEPTION 'RO35 delta de contrato histórico não exato' USING ERRCODE='23514'; END IF;
 SELECT * INTO leg FROM public.multimodal_pernas WHERE operacao_id=journal_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'RO35 journal sem perna' USING ERRCODE='23514'; END IF;
 SELECT to_jsonb(tx) INTO t FROM public.transacoes_caixa tx WHERE id=leg.transacao_id;
 IF t IS NULL OR leg.snapshot IS DISTINCT FROM t THEN RAISE EXCEPTION 'RO35 perna física inteira divergente' USING ERRCODE='23514'; END IF;
 txid:=comprovantes35_ro.id(t->'id');
 IF txid IS DISTINCT FROM leg.transacao_id THEN RAISE EXCEPTION 'RO35 ID físico divergente' USING ERRCODE='23514'; END IF;
 expected:=jsonb_build_object('id',txid,'conta_caixa_id',aid,'tipo','entrada','categoria','pagamento_parcela',
 'descricao','Recebimento multimodal '||journal_id::text,'valor',val,'data_transacao',d,'contrato_id',cid,'parcela_id',pid,'createdAt',stamp,'user_id',uid);
 -- Igualdade inteira, inclusive timestamps e campos extras, nunca jsonb subset.
 IF t IS DISTINCT FROM expected
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(b->'ledger') j WHERE j->'id'=to_jsonb(txid))
 OR (SELECT count(*) FROM jsonb_array_elements(a->'ledger') j WHERE j->'id'=to_jsonb(txid))<>1
 OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(a->'ledger') j WHERE j=t) THEN
  RAISE EXCEPTION 'RO35 perna histórica não única/exata' USING ERRCODE='23514';
 END IF;
 -- Prefixo físico existente permanece exato; append posterior é permitido.
 FOR x IN SELECT value FROM jsonb_array_elements(b->'ledger') LOOP
  IF NOT EXISTS(SELECT 1 FROM public.transacoes_caixa actual WHERE actual.id=comprovantes35_ro.id(x->'id') AND to_jsonb(actual)=x) THEN
   RAISE EXCEPTION 'RO35 ledger histórico alterado' USING ERRCODE='23514';
  END IF;
 END LOOP;
 -- O prefixo do histórico, assim como o ledger, tem testemunho físico inteiro.
 FOR x IN SELECT value FROM jsonb_array_elements(b->'historico') LOOP
  IF NOT EXISTS(SELECT 1 FROM public.contrato_historico actual WHERE actual.id=(x->>'id')::bigint AND to_jsonb(actual)=x) THEN
   RAISE EXCEPTION 'RO35 prefixo histórico alterado/ausente' USING ERRCODE='23514';
  END IF;
 END LOOP;
 IF jsonb_array_length(a->'historico')<>jsonb_array_length(b->'historico')+1 THEN RAISE EXCEPTION 'RO35 delta de histórico inválido' USING ERRCODE='23514'; END IF;
 h:=a->'historico'->jsonb_array_length(b->'historico');
 expected:=jsonb_build_object('id',(h->>'id')::bigint,'contrato_id',cid,'user_id',uid::text,'tipo','pagamento',
 'descricao','Recebimento multimodal '||journal_id::text,'valor_anterior',paid-val,'valor_novo',paid,'created_at',stamp);
 IF h IS DISTINCT FROM expected OR NOT EXISTS(SELECT 1 FROM public.contrato_historico actual WHERE actual.id=(h->>'id')::bigint AND to_jsonb(actual)=h) THEN
  RAISE EXCEPTION 'RO35 evento histórico não exato' USING ERRCODE='23514';
 END IF;
 -- Inversa RO da transição35:582-644. Exatamente parcela, header, uma perna e evento.
 expected:=jsonb_set(jsonb_set(jsonb_set(jsonb_set(b,'{parcelas}',ps),'{contrato}',c||jsonb_build_object('status',st,'updatedAt',stamp)),
 '{ledger}',b->'ledger'||jsonb_build_array(t)),'{historico}',b->'historico'||jsonb_build_array(h));
 IF a IS DISTINCT FROM expected THEN RAISE EXCEPTION 'RO35 delta integral da auditoria divergente' USING ERRCODE='23514'; END IF;
 expected:=jsonb_build_object('success',true,'repetida',false,'operationId',journal_id,'contratoId',cid,'parcelaId',pid,
 'transacaoCaixaId',txid::text,'contaCaixaId',aid,'valorRecebido',op.payload->'valorRecebido','totalExigido',op.payload->'totalExigido',
 'saldoResidual',residual::numeric(15,2)::text,'valorPagoAcumulado',paid::numeric(15,2)::text,'dataPagamento',d,
 'status',CASE WHEN residual=0 THEN 'paga' ELSE 'parcial' END,'contratoStatus',st,'regra','recebimento_multimodal_brt_v1');
 IF op.resultado IS DISTINCT FROM expected THEN RAISE EXCEPTION 'RO35 resultado histórico não estrito/exato' USING ERRCODE='23514'; END IF;
 RETURN jsonb_build_object('version','comprovante_recebimento35_v1','status','comprovado','familia','multimodal_receber',
 'journalOperationId',journal_id,'contratoId',cid,'parcelaId',pid,'clienteId',cli,'transacaoCaixaId',txid::text,
 'contaCaixaId',aid,'modo',mode,'valorRecebido',op.payload->'valorRecebido','dataPagamento',op.payload->'dataPagamento');
EXCEPTION WHEN SQLSTATE '22023' OR no_data_found OR too_many_rows OR invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format OR datetime_field_overflow THEN
 RAISE EXCEPTION 'RO35 prova histórica malformada' USING ERRCODE='23514';
END $ro$;

CREATE FUNCTION comprovantes35_ro.executar(uid integer,r jsonb) RETURNS jsonb
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE cid integer; pid integer; cli integer; jid uuid; origem jsonb; anchor public.multimodal_operacoes%ROWTYPE;
 cur jsonb; after_time timestamptz; after_id uuid; page_no integer:=1; item jsonb; items jsonb:='[]';
 candidate record; proof jsonb; nr integer:=0; has_more boolean:=false; last_time timestamptz; last_id uuid;
 next_cur jsonb:='null'; sentinel jsonb:='null'; seen_tx text[]:='{}';
BEGIN
 PERFORM comprovantes35_ro.verificar();
 IF uid IS NULL OR uid<=0 THEN RAISE EXCEPTION 'RO35 owner real inválido' USING ERRCODE='22023'; END IF;
 IF jsonb_typeof(r) IS DISTINCT FROM 'object' OR r->'familia' IS DISTINCT FROM '"multimodal_receber"'::jsonb THEN
  RAISE EXCEPTION 'RO35 request fechado/família inválidos' USING ERRCODE='22023';
 END IF;
 IF r->'acao'='"ler"'::jsonb THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY['acao','familia','journalOperationId','contratoId','parcelaId','clienteId']);
  cid:=comprovantes35_ro.id(r->'contratoId'); pid:=comprovantes35_ro.id(r->'parcelaId'); cli:=comprovantes35_ro.id(r->'clienteId');
  jid:=comprovantes35_ro.uuid(r->'journalOperationId');
  RETURN comprovantes35_ro.provar(uid,jid,cid,pid,cli);
 ELSIF r->'acao'='"descobrir"'::jsonb THEN
  PERFORM comprovantes35_ro.chaves(r,ARRAY['acao','familia','contratoId','parcelaId','clienteId','pageSize','cursor']);
  cid:=comprovantes35_ro.id(r->'contratoId'); cli:=comprovantes35_ro.id(r->'clienteId');
  IF r->'parcelaId' IS DISTINCT FROM 'null'::jsonb THEN pid:=comprovantes35_ro.id(r->'parcelaId'); END IF;
  IF r->'pageSize' IS DISTINCT FROM '20'::jsonb THEN RAISE EXCEPTION 'RO35 pageSize obrigatório20' USING ERRCODE='22023'; END IF;
  origem:=comprovantes35_ro.origem35(uid,cid,pid,cli);
  cur:=r->'cursor';
  IF cur IS DISTINCT FROM 'null'::jsonb THEN
   PERFORM comprovantes35_ro.chaves(cur,ARRAY['afterCreatedAt','afterJournalOperationId','page']);
   page_no:=comprovantes35_ro.id(cur->'page');
   IF page_no NOT BETWEEN 1 AND 9 OR jsonb_typeof(cur->'afterCreatedAt') IS DISTINCT FROM 'string'
   OR coalesce(cur->>'afterCreatedAt','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$' THEN
    RAISE EXCEPTION 'RO35 cursor inválido' USING ERRCODE='22023';
   END IF;
   after_id:=comprovantes35_ro.uuid(cur->'afterJournalOperationId');
   BEGIN after_time:=(cur->>'afterCreatedAt')::timestamptz;
   EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN RAISE EXCEPTION 'RO35 cursor inválido' USING ERRCODE='22023'; END;
   IF comprovantes35_ro.cursor_texto(after_time) IS DISTINCT FROM cur->>'afterCreatedAt' THEN RAISE EXCEPTION 'RO35 cursor não canônico' USING ERRCODE='22023'; END IF;
   SELECT * INTO anchor FROM public.multimodal_operacoes WHERE id=after_id AND user_id=uid;
   IF NOT FOUND OR anchor.family IS DISTINCT FROM 'multimodal_receber' OR anchor.created_at IS DISTINCT FROM after_time
   OR anchor.payload->'contratoId' IS DISTINCT FROM to_jsonb(cid)
   OR (pid IS NOT NULL AND anchor.payload->'parcelaId' IS DISTINCT FROM to_jsonb(pid)) THEN
    RAISE EXCEPTION 'RO35 âncora fora ficha/filtro' USING ERRCODE='22023';
   END IF;
   BEGIN
    proof:=comprovantes35_ro.provar(uid,after_id,cid,comprovantes35_ro.id(anchor.payload->'parcelaId'),cli);
    IF proof->'status' IS DISTINCT FROM '"comprovado"'::jsonb THEN RAISE EXCEPTION 'RO35 âncora inválida' USING ERRCODE='22023'; END IF;
   EXCEPTION WHEN SQLSTATE '23514' THEN RAISE EXCEPTION 'RO35 âncora inválida' USING ERRCODE='22023'; END;
   page_no:=page_no+1;
  END IF;
  -- OR de referencias, inclusive perna ausente/fisica ou snapshot divergente.
  -- Nao filtrar resultado IS NOT NULL: candidato incompleto deve falhar a página.
  -- A disjunção da ficha e da parcela é deliberada: se qualquer fonte contradiz
  -- outra, provar rejeita; nunca escolhe a referencia favorável silenciosamente.
  FOR candidate IN
   SELECT o.id,o.created_at,o.payload
   FROM public.multimodal_operacoes o
   WHERE o.user_id=uid AND o.family='multimodal_receber'
    AND (o.request->>'contratoId'=cid::text OR o.payload->>'contratoId'=cid::text OR o.resultado->>'contratoId'=cid::text
     OR EXISTS(SELECT 1 FROM public.multimodal_pernas l LEFT JOIN public.transacoes_caixa t ON t.id=l.transacao_id WHERE l.operacao_id=o.id
      AND (l.snapshot->>'contrato_id'=cid::text OR t.contrato_id=cid)))
    AND (pid IS NULL OR o.request->>'parcelaId'=pid::text OR o.payload->>'parcelaId'=pid::text OR o.resultado->>'parcelaId'=pid::text
     OR EXISTS(SELECT 1 FROM public.multimodal_pernas l LEFT JOIN public.transacoes_caixa t ON t.id=l.transacao_id WHERE l.operacao_id=o.id
      AND (l.snapshot->>'parcela_id'=pid::text OR t.parcela_id=pid)))
    AND (after_id IS NULL OR (o.created_at,o.id)>(after_time,after_id))
   ORDER BY o.created_at,o.id LIMIT 21
  LOOP
   nr:=nr+1;
   BEGIN
    proof:=comprovantes35_ro.provar(uid,candidate.id,cid,CASE WHEN pid IS NULL THEN comprovantes35_ro.id(candidate.payload->'parcelaId') ELSE pid END,cli);
   EXCEPTION WHEN SQLSTATE '22023' THEN RAISE EXCEPTION 'RO35 candidato malformado' USING ERRCODE='23514'; END;
   IF proof->'status' IS DISTINCT FROM '"comprovado"'::jsonb
   OR (last_id IS NOT NULL AND (candidate.created_at,candidate.id)<=(last_time,last_id)) THEN
    RAISE EXCEPTION 'RO35 página/sentinela inválida' USING ERRCODE='23514';
   END IF;
   -- DTO SQL estrito backend132-149: TODOS os21 candidatos são provados.
   item:=(proof-ARRAY['version','status','familia'])||jsonb_build_object('createdAt',comprovantes35_ro.cursor_texto(candidate.created_at));
   IF item->>'transacaoCaixaId'=ANY(seen_tx) THEN RAISE EXCEPTION 'RO35 transação repetida na página/sentinela' USING ERRCODE='23514'; END IF;
   seen_tx:=array_append(seen_tx,item->>'transacaoCaixaId');
   IF nr=21 THEN has_more:=true; sentinel:=item; ELSE
    items:=items||jsonb_build_array(item); last_time:=candidate.created_at; last_id:=candidate.id;
   END IF;
  END LOOP;
  IF has_more AND page_no<10 THEN
   next_cur:=jsonb_build_object('afterCreatedAt',comprovantes35_ro.cursor_texto(last_time),'afterJournalOperationId',last_id,'page',page_no);
  END IF;
  RETURN jsonb_build_object('version','descoberta_comprovante35_v1','status','pagina','familia','multimodal_receber',
   'contratoId',cid,'clienteId',cli,'parcelaId',pid,'pageSize',20,'page',page_no,
   'hasMore',has_more,'items',items,'sentinel',sentinel,'nextCursor',next_cur,
   'continuation',CASE WHEN NOT has_more THEN 'fim' WHEN page_no=10 THEN 'limite' ELSE 'proxima' END);
 ELSE RAISE EXCEPTION 'RO35 ação desconhecida' USING ERRCODE='22023'; END IF;
END $ro$;

CREATE FUNCTION public.rpc_comprovantes35_ro(p_user_id integer,p_request jsonb) RETURNS jsonb
STABLE LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
 SELECT comprovantes35_ro.executar(p_user_id,p_request);
$ro$;

-- Inventario nominal do que e efetivamente lido. Inclusoes43/47/51/52 so recusam
-- proveniencia fora recorte; nao sao verificadores dessas familias.
-- ATENCAO: pg_depend abaixo e inventario SUPLEMENTAR, NAO closure transitiva
-- completa: PL/pgSQL/string SQL nao registra todas as chamadas/refs. Certificacao
-- exige mapa EXPLICITO independente + corpos esperados diretos de fonte analisada;
-- triggers/defaults/policies/operators/types/casts devem fechar ou RECUSAR.
-- Consulte CLOSURE-DESIGN.md; nenhum observado desconhecido vira expected.
CREATE FUNCTION comprovantes35_ro.catalogo() RETURNS jsonb
STABLE LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
 WITH RECURSIVE rels AS (
  SELECT c.oid FROM pg_class c WHERE c.relnamespace='comprovantes35_ro'::regnamespace
  OR c.oid IN(SELECT to_regclass(x) FROM unnest(ARRAY[
   'public.users','public.clientes','public.koletores','public.contas_caixa','public.contratos','public.parcelas',
   'public.transacoes_caixa','public.contrato_historico','public.multimodal_origens','public.multimodal_operacoes','public.multimodal_pernas',
   'public.multimodal_renovacoes','public.emprestimos_rpc_origens','public.legados_estados','public.multa36_origens',
   'public.reparcelamento43_cadeia','private47.cadeia','obrigacoes51.encerramentos','obrigacoes51.cancelamentos',
   'obrigacoes51.adicionais','inclusao52.adicionais']) x)
 ), roots AS (
  SELECT p.oid FROM pg_proc p WHERE p.pronamespace='comprovantes35_ro'::regnamespace
  OR p.oid=to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)')
  OR p.oid=to_regprocedure('extensions.digest(text,text)')
  OR p.oid IN(SELECT tgfoid FROM pg_trigger WHERE tgrelid IN(SELECT oid FROM rels))
 ), funcs(oid) AS (
  SELECT oid FROM roots UNION
  SELECT d.refobjid FROM funcs f JOIN pg_depend d ON d.classid='pg_proc'::regclass AND d.objid=f.oid
   AND d.refclassid='pg_proc'::regclass
 ), objects(classid,objid) AS (
  SELECT 'pg_proc'::regclass::oid,oid FROM funcs UNION SELECT 'pg_class'::regclass::oid,oid FROM rels
  UNION SELECT 'pg_trigger'::regclass::oid,oid FROM pg_trigger WHERE tgrelid IN(SELECT oid FROM rels)
  UNION SELECT 'pg_constraint'::regclass::oid,oid FROM pg_constraint WHERE conrelid IN(SELECT oid FROM rels)
  UNION SELECT 'pg_attrdef'::regclass::oid,oid FROM pg_attrdef WHERE adrelid IN(SELECT oid FROM rels)
  UNION SELECT 'pg_policy'::regclass::oid,oid FROM pg_policy WHERE polrelid IN(SELECT oid FROM rels)
  UNION SELECT 'pg_namespace'::regclass::oid,oid FROM pg_namespace WHERE nspname IN('comprovantes35_ro','public','extensions','private47','obrigacoes51','inclusao52')
  UNION SELECT 'pg_type'::regclass::oid,oid FROM pg_type WHERE typnamespace='comprovantes35_ro'::regnamespace
    OR oid IN(SELECT atttypid FROM pg_attribute WHERE attrelid IN(SELECT oid FROM rels))
 )
 SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.oid IN(SELECT oid FROM funcs)),
 'namespaces',(SELECT jsonb_agg(to_jsonb(n) ORDER BY oid) FROM pg_namespace n WHERE nspname IN('comprovantes35_ro','public','extensions','private47','obrigacoes51','inclusao52')),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.oid IN(SELECT oid FROM rels)),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid IN(SELECT oid FROM rels)),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE conrelid IN(SELECT oid FROM rels) OR connamespace='comprovantes35_ro'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p WHERE polrelid IN(SELECT oid FROM rels)),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t WHERE tgrelid IN(SELECT oid FROM rels)),
 'indexes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(i),pg_get_indexdef(i.indexrelid),to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid']) ORDER BY i.indexrelid) FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid WHERE i.indrelid IN(SELECT oid FROM rels)),
 'types',(SELECT jsonb_agg(to_jsonb(t) ORDER BY t.oid) FROM pg_type t WHERE typnamespace='comprovantes35_ro'::regnamespace OR oid IN(SELECT atttypid FROM pg_attribute WHERE attrelid IN(SELECT oid FROM rels))),
 'collations',(SELECT jsonb_agg(to_jsonb(c) ORDER BY c.oid) FROM pg_collation c WHERE c.oid IN(SELECT attcollation FROM pg_attribute WHERE attrelid IN(SELECT oid FROM rels))),
 'extension',(SELECT jsonb_agg(to_jsonb(e) ORDER BY e.oid) FROM pg_extension e WHERE e.extname='pgcrypto'),
 'roles',(SELECT jsonb_agg(to_jsonb(r) ORDER BY r.oid) FROM pg_roles r),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY m.roleid,m.member,m.grantor) FROM pg_auth_members m),
 'defaultacl',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.oid) FROM pg_default_acl d WHERE d.defaclnamespace IN(SELECT oid FROM pg_namespace WHERE nspname IN('comprovantes35_ro','public','extensions','private47','obrigacoes51','inclusao52')) OR d.defaclnamespace=0),
 'dependencies',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.classid,d.objid,d.objsubid,d.refclassid,d.refobjid,d.refobjsubid,d.deptype) FROM pg_depend d WHERE EXISTS(SELECT 1 FROM objects o WHERE (o.classid,o.objid)=(d.classid,d.objid) OR (o.classid,o.objid)=(d.refclassid,d.refobjid))),
 'sharedDependencies',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.dbid,d.classid,d.objid,d.objsubid,d.refclassid,d.refobjid,d.deptype) FROM pg_shdepend d WHERE d.dbid=(SELECT oid FROM pg_database WHERE datname=current_database()) AND EXISTS(SELECT 1 FROM objects o WHERE (o.classid,o.objid)=(d.classid,d.objid))),
 'settings',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.setdatabase,d.setrole) FROM pg_db_role_setting d),
 'database',(SELECT jsonb_build_array(oid,datname,datdba,encoding,datlocprovider,datcollate,datctype,datlocale,datcollversion,datacl) FROM pg_database WHERE datname=current_database()),
 'serverVersion',current_setting('server_version_num'));
$ro$;
CREATE FUNCTION comprovantes35_ro.metadata() RETURNS text
STABLE LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
 SELECT encode(extensions.digest(comprovantes35_ro.catalogo()::text,'sha256'),'hex');
$ro$;
CREATE FUNCTION comprovantes35_ro.verificar() RETURNS void
STABLE LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD' AS $ro$
DECLARE m comprovantes35_ro.manifesto%ROWTYPE; owner_id oid; svc oid; p record; n record;
BEGIN
 IF current_setting('server_version_num')::integer/10000<>17 OR current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'RO35 perfil PG17/Read Committed obrigatório' USING ERRCODE='55000';
 END IF;
 SELECT oid INTO owner_id FROM pg_roles WHERE rolname='postgres';
 SELECT oid INTO svc FROM pg_roles WHERE rolname='service_role';
 SELECT * INTO m FROM comprovantes35_ro.manifesto WHERE id=1;
 IF NOT FOUND OR m.certified IS DISTINCT FROM true OR m.assinatura IS DISTINCT FROM comprovantes35_ro.metadata()
 OR m.fonte->>'moduleSignature' IS DISTINCT FROM m.assinatura THEN
  RAISE EXCEPTION 'RO35 guarda ausente/NOT_CERTIFIED/drift' USING ERRCODE='55000';
 END IF;
 SELECT * INTO n FROM pg_namespace WHERE nspname='comprovantes35_ro';
 IF n.nspowner IS DISTINCT FROM owner_id OR EXISTS(SELECT 1 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a WHERE a.grantee<>owner_id) THEN
  RAISE EXCEPTION 'RO35 schema aberto/owner desconhecido' USING ERRCODE='55000';
 END IF;
 IF (SELECT count(*) FROM pg_class WHERE relnamespace=n.oid AND relkind='r')<>1
 OR EXISTS(SELECT 1 FROM pg_class c WHERE c.relnamespace=n.oid AND c.relkind='r' AND
 (c.relowner<>owner_id OR NOT c.relrowsecurity OR c.relforcerowsecurity
 OR EXISTS(SELECT 1 FROM pg_policy WHERE polrelid=c.oid)
 OR EXISTS(SELECT 1 FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a WHERE a.grantee<>owner_id)
 OR EXISTS(SELECT 1 FROM pg_attribute z,LATERAL aclexplode(z.attacl) a WHERE z.attrelid=c.oid AND a.grantee<>owner_id))) THEN
  RAISE EXCEPTION 'RO35 tabela/ACL/RLS incompatível' USING ERRCODE='55000';
 END IF;
 IF (SELECT count(*) FROM pg_proc WHERE proname='rpc_comprovantes35_ro')<>1 THEN
  RAISE EXCEPTION 'RO35 fachada overload/homônimo' USING ERRCODE='55000';
 END IF;
 FOR p IN SELECT * FROM pg_proc WHERE pronamespace=n.oid OR oid=to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)') LOOP
  IF p.proowner<>owner_id OR p.prokind<>'f' OR NOT p.prosecdef OR p.provolatile<>'s' OR p.proparallel<>'u'
  OR p.proisstrict OR p.proleakproof OR p.pronargdefaults<>0 OR p.proargdefaults IS NOT NULL
  OR p.proconfig IS DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp','TimeZone=UTC','DateStyle=ISO,YMD']::text[]
  OR EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee<>owner_id
   AND NOT(p.oid=to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)') AND a.grantee=svc AND a.privilege_type='EXECUTE' AND NOT a.is_grantable))
  OR (p.oid=to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)') AND NOT has_function_privilege(svc,p.oid,'EXECUTE')) THEN
   RAISE EXCEPTION 'RO35 função/corpo selado/ACL/config incompatível' USING ERRCODE='55000';
  END IF;
 END LOOP;
END $ro$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA comprovantes35_ro FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.rpc_comprovantes35_ro(integer,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.rpc_comprovantes35_ro(integer,jsonb) TO service_role;
-- Nenhum grant option. Nenhuma role de aplicação recebe USAGE do schema privado.

-- Fonte independente OBRIGATORIA: NULL intencional, jamais assinatura capturada
-- oportunisticamente para aceitar bodies desconhecidos. Certificador futuro deve
-- substituir SOMENTE após closure REAL da fonte final por OID/corpo/ACL/config.
DO $source_closure_not_certified$
DECLARE certification jsonb:=NULL;
BEGIN
 IF certification IS NULL THEN
  RAISE EXCEPTION 'RO35 NOT_CERTIFIED: fechamento independente do modulo ausente' USING ERRCODE='55000';
 END IF;
 PERFORM comprovantes35_ro.chaves(certification,ARRAY['version','candidateSha256','closureSha256','moduleSignature','predecessorVersion']);
 IF certification->'version' IS DISTINCT FROM '"ro35_source_closure_v1"'::jsonb
 OR certification->'predecessorVersion' IS DISTINCT FROM '"84:c5619bab484f4165af9990712c95a8c538ca3dcc"'::jsonb
 OR jsonb_typeof(certification->'candidateSha256') IS DISTINCT FROM 'string'
 OR jsonb_typeof(certification->'closureSha256') IS DISTINCT FROM 'string'
 OR coalesce(certification->>'candidateSha256','') !~ '^[a-f0-9]{64}$'
 OR coalesce(certification->>'closureSha256','') !~ '^[a-f0-9]{64}$'
 OR certification->>'moduleSignature' IS DISTINCT FROM comprovantes35_ro.metadata() THEN
  RAISE EXCEPTION 'RO35 source closure/catálogo novo incompatível' USING ERRCODE='55000';
 END IF;
 INSERT INTO comprovantes35_ro.manifesto(id,assinatura,certified,fonte)
 VALUES(1,certification->>'moduleSignature',true,certification);
END $source_closure_not_certified$;

-- UNICO DELTA ANTIGO ADMISSIVEL: CAS37 DERIVADO. Expressao ORIGINAL completa
-- SQL37:939-947, excluindo SOMENTE OID exato da nova fachada em funcoes.
-- Sem exclusao por prefixo/schema, sem redefinir35/34/36/37/60.
DO $delta37_derivado_ro35$
DECLARE old text; derived text; final text; nr integer; facade oid;
BEGIN
 SELECT assinatura INTO STRICT old FROM ro35_predecessor_seal;
 facade:=to_regprocedure('public.rpc_comprovantes35_ro(integer,jsonb)');
 IF facade IS NULL OR (SELECT count(*) FROM pg_proc WHERE proname='rpc_comprovantes35_ro')<>1 THEN
  RAISE EXCEPTION 'RO35 OID de fachada não exato' USING ERRCODE='55000';
 END IF;
 SELECT public.caixa37_hash(jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE (p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\') AND p.oid<>facade),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated'))))) INTO derived;
 IF derived IS DISTINCT FROM old THEN RAISE EXCEPTION 'RO35 predecessor37 não reproduzido; sem reseal' USING ERRCODE='55000'; END IF;
 IF EXISTS(SELECT 1 FROM ro35_predecessor_functions w LEFT JOIN pg_proc p ON p.oid=w.oid
 WHERE p.oid IS NULL OR to_jsonb(p) IS DISTINCT FROM w.catalogo OR pg_get_functiondef(p.oid) IS DISTINCT FROM w.corpo) THEN
  RAISE EXCEPTION 'RO35 função predecessora alterada' USING ERRCODE='55000';
 END IF;
 final:=public.caixa37_metadata();
 UPDATE public.caixa37_manifesto SET assinatura=final WHERE id=1 AND assinatura=old;
 GET DIAGNOSTICS nr=ROW_COUNT;
 IF nr<>1 THEN RAISE EXCEPTION 'RO35 CAS37 não alterou exatamente uma linha' USING ERRCODE='55000'; END IF;
 -- Apenas verificação de installer, nenhum desses VOLATILE e chamado por runtime35RO.
 PERFORM public.legados_verificar(); PERFORM public.multimodal_verificar(); PERFORM public.multa36_verificar();
 PERFORM public.caixa37_verificar(); PERFORM private47.verificar(); PERFORM obrigacoes51.verificar();
 PERFORM inclusao52.verificar(); PERFORM sucessores53.verificar(); PERFORM emprestimos_lista60.verificar();
 PERFORM comprovantes35_ro.verificar();
END $delta37_derivado_ro35$;
-- A transação futura precisa ainda de witnesses independentes ANTES/DEPOIS de
-- TODO catalogo antigo/dados/assinaturas34/35/36/60/47: NÃO implementados aqui
-- como varredura financeira ou bundling de auditoria de outros módulos.
COMMIT;
