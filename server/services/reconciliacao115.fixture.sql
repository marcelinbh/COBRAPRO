-- SOMENTE PG17 privado. Nomes físicos conferidos no fixture SQL local
-- tests/postgres-loans/fixture.sql e drizzle/schema.ts; schema.sql não existe.
-- Não instala as migrations predecessoras nem representa sua integração real.
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
GRANT USAGE ON SCHEMA public TO service_role,anon,authenticated;
CREATE TABLE public.users(id integer PRIMARY KEY,role varchar(20) NOT NULL DEFAULT 'user',email text);
CREATE TABLE public.koletores(id integer PRIMARY KEY,user_id integer,nome varchar(255) NOT NULL,
  perfil varchar(20) NOT NULL DEFAULT 'koletor',ativo boolean NOT NULL DEFAULT true);
CREATE TABLE public.clientes(id integer PRIMARY KEY,user_id integer,nome varchar(255) NOT NULL,
  email text,koletor_id integer,ativo boolean NOT NULL DEFAULT true);
CREATE TABLE public.contas_caixa(id integer PRIMARY KEY,user_id integer,nome varchar(255) NOT NULL,
  saldo numeric(15,2) NOT NULL DEFAULT 0,ativo boolean NOT NULL DEFAULT true,
  "createdAt" timestamptz NOT NULL DEFAULT now(),"updatedAt" timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.contratos(id integer PRIMARY KEY,user_id integer,cliente_id integer NOT NULL,
  koletor_id integer,modalidade varchar(30) NOT NULL DEFAULT 'mensal',
  status varchar(20) NOT NULL DEFAULT 'ativo',valor_principal numeric(15,2) NOT NULL DEFAULT 100,
  taxa_juros numeric(5,2) NOT NULL DEFAULT 0,num_parcelas integer NOT NULL DEFAULT 2,
  numero_parcelas integer DEFAULT 2,valor_parcela numeric(15,2) NOT NULL DEFAULT 55,
  total_contrato numeric(15,2) NOT NULL DEFAULT 110,data_inicio date NOT NULL DEFAULT '2026-01-01',
  data_vencimento date,conta_caixa_id integer,contrato_origem_id integer,observacoes text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),"updatedAt" timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.parcelas(id integer PRIMARY KEY,user_id integer,contrato_id integer NOT NULL,
  cliente_id integer,koletor_id integer,numero integer NOT NULL DEFAULT 1,numero_parcela integer,
  valor numeric(15,2) NOT NULL DEFAULT 55,valor_original numeric(15,2),valor_pago numeric(15,2),
  valor_juros numeric(15,2) DEFAULT 0,valor_multa numeric(15,2) DEFAULT 0,
  valor_desconto numeric(15,2) DEFAULT 0,multa_manual numeric(15,2) DEFAULT 0,
  saldo_residual numeric(15,2) NOT NULL DEFAULT 0,multa_diaria_usada numeric(15,2) DEFAULT 0,
  status varchar(20) NOT NULL DEFAULT 'pendente',conta_caixa_id integer,
  data_vencimento date NOT NULL DEFAULT '2026-02-01',data_pagamento date,observacoes text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),"updatedAt" timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.transacoes_caixa(id integer PRIMARY KEY,user_id integer,contrato_id integer,
  parcela_id integer,cliente_id integer,conta_caixa_id integer NOT NULL,conta_destino_id integer,
  tipo varchar(10) NOT NULL DEFAULT 'entrada',categoria varchar(50) DEFAULT 'pagamento_parcela',
  valor numeric(15,2) NOT NULL DEFAULT 5.25,descricao text NOT NULL DEFAULT 'Sintético privado',
  data_transacao date NOT NULL DEFAULT '2026-01-01',operacao_financeira_id uuid,
  "createdAt" timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.contrato_historico(id bigint PRIMARY KEY,contrato_id bigint NOT NULL,
  user_id text NOT NULL,tipo text NOT NULL DEFAULT 'criacao',descricao text NOT NULL DEFAULT 'Sintético',
  valor_anterior numeric(12,2),valor_novo numeric(12,2),created_at timestamptz DEFAULT now());
CREATE INDEX ON public.contratos(user_id);
CREATE INDEX ON public.parcelas(contrato_id);
CREATE INDEX ON public.transacoes_caixa(contrato_id);
CREATE INDEX ON public.transacoes_caixa(parcela_id);
CREATE INDEX ON public.contrato_historico(contrato_id);
-- Stubs intencionalmente sem funções predecessoras: só exclusão de coorte.
CREATE TABLE public.legados_estados(contrato_id integer PRIMARY KEY,user_id integer,snapshot jsonb);
CREATE TABLE public.multa36_origens(contrato_id integer PRIMARY KEY,user_id integer);
CREATE TABLE public.multimodal_origens(contrato_id integer PRIMARY KEY,user_id integer);
CREATE TABLE public.emprestimos_rpc_origens(contrato_id integer PRIMARY KEY,user_id integer);
CREATE TABLE public.ciclo_estados(contrato_id integer PRIMARY KEY,user_id integer,snapshot jsonb);
CREATE TABLE public.multimodal_estados(contrato_id integer PRIMARY KEY,user_id integer,snapshot jsonb);
CREATE TABLE public.multa36_estados(contrato_id integer PRIMARY KEY,user_id integer,snapshot jsonb);
CREATE TABLE public.reparcelamento43_estados(contrato_id integer PRIMARY KEY,user_id integer,snapshot jsonb);
CREATE TABLE public.reparcelamento43_cadeia(origem_id integer PRIMARY KEY,sucessor_id integer,user_id integer);
CREATE SCHEMA private47;
CREATE TABLE private47.cadeia(origem_id integer PRIMARY KEY,sucessor_id integer,user_id integer);
CREATE SCHEMA obrigacoes51;
CREATE TABLE obrigacoes51.encerramentos(contrato_id integer PRIMARY KEY,user_id integer);
CREATE TABLE obrigacoes51.cancelamentos(contrato_id integer,parcela_id integer PRIMARY KEY,user_id integer);
CREATE TABLE obrigacoes51.adicionais(contrato_id integer,parcela_id integer PRIMARY KEY,user_id integer);
CREATE TABLE obrigacoes51.arquivos(contrato_id integer,parcela_id integer,user_id integer);
CREATE TABLE public.renovacao_provas(contrato_id integer PRIMARY KEY,user_id integer);
CREATE SCHEMA sucessores53;
CREATE TABLE sucessores53.operacoes(contrato_id integer,user_id integer);
CREATE TABLE public.emprestimos_rpc_operacoes(id uuid PRIMARY KEY,payload jsonb,resultado jsonb);
CREATE TABLE public.operacoes_financeiras(id uuid PRIMARY KEY,resultado jsonb);
CREATE TABLE public.auditoria_financeira(id uuid PRIMARY KEY,detalhes jsonb);

INSERT INTO public.users(id,role,email) VALUES(1,'user','privado1@example.invalid'),
 (2,'user','privado2@example.invalid'),(3,'admin','adm@example.invalid'),
 (4,'user','koletor@example.invalid'),(5,'user','ambiguo@example.invalid'),
 (6,'user','gerente@example.invalid'),(7,'user','adminperfil@example.invalid'),
 (8,'user','inativo@example.invalid');
INSERT INTO public.koletores(id,user_id,nome,perfil,ativo) VALUES
 (40,4,'Koletor','koletor',true),(50,5,'Perfil A','admin',true),(51,5,'Perfil B','gerente',true),
 (60,6,'Gerente','gerente',true),(70,7,'Administrador da empresa','admin',true),
 (80,8,'Inativo','koletor',false),(81,1,'Cobrador local inativo','koletor',false);
INSERT INTO public.clientes(id,user_id,nome,email) SELECT id,id,'Nome cliente SECRETO '||id,
 'cliente-secreto'||id||'@example.invalid' FROM public.users;
INSERT INTO public.contas_caixa(id,user_id,nome,saldo,ativo) VALUES
 (1,1,'Caixa próprio A',1234.56,true),(2,1,'Banco próprio B',654.32,true),
 (3,2,'Caixa outra empresa',999,true),(4,1,'Conta inativa',4.56,false),
 (5,1,'Conta contaminada',5.67,true),(6,3,'Caixa ADM',6.78,true);
INSERT INTO public.contratos(id,user_id,cliente_id,conta_caixa_id,observacoes)
 SELECT n,1,1,NULL,'Tudo deve permanecer: incluindo NULL e aliases' FROM generate_series(1,30) n;
-- Outra empresa / ADM, inclusive nenhuma exposição pela listagem de owner 1.
INSERT INTO public.contratos(id,user_id,cliente_id) VALUES(201,2,2),(301,3,3);
INSERT INTO public.parcelas(id,user_id,contrato_id,cliente_id,numero,numero_parcela,valor_original,conta_caixa_id,valor_pago)
 SELECT n*10,1,n,1,1,1,55,1,NULL FROM generate_series(1,30) n;
INSERT INTO public.parcelas(id,user_id,contrato_id,cliente_id,numero,numero_parcela,valor_original,conta_caixa_id,valor_pago)
 SELECT n*10+1,1,n,1,2,2,NULL,NULL,NULL FROM generate_series(1,30) n;
INSERT INTO public.parcelas(id,user_id,contrato_id,cliente_id,conta_caixa_id)
 VALUES(2010,2,201,2,3),(3010,3,301,3,6);
INSERT INTO public.transacoes_caixa(id,user_id,contrato_id,parcela_id,conta_caixa_id)
 SELECT n,1,n,n*10,1 FROM generate_series(1,30) n;
INSERT INTO public.contrato_historico(id,user_id,contrato_id) SELECT n,'1',n FROM generate_series(1,30) n;
INSERT INTO public.transacoes_caixa(id,user_id,conta_caixa_id) VALUES(500,2,5);
INSERT INTO public.emprestimos_rpc_operacoes VALUES('11111111-1111-4111-8111-111111111111','{"preservar":null}','{"valor_pago":null}');
INSERT INTO public.operacoes_financeiras VALUES('22222222-2222-4222-8222-222222222222','{"intacto":true}');
INSERT INTO public.auditoria_financeira VALUES('33333333-3333-4333-8333-333333333333','{"historico":true}');

-- Guarda sintética que modela o protocolo global das guardas reais SEM as substituir.
-- O pai acrescentará integração com predecessor real em suite separada.
CREATE TABLE public.fixture115_guard_calls(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,tabela text,evento text);
CREATE FUNCTION public.fixture115_guard() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,pg_temp AS $$
DECLARE a jsonb; b jsonb; aid integer; uid integer; cid integer;
BEGIN
  IF TG_OP<>'INSERT' THEN a:=to_jsonb(OLD); END IF;
  IF TG_OP<>'DELETE' THEN b:=to_jsonb(NEW); END IF;
  FOR aid IN SELECT DISTINCT v FROM unnest(ARRAY[(a->>'conta_caixa_id')::integer,
    (b->>'conta_caixa_id')::integer,CASE WHEN TG_TABLE_NAME='contas_caixa' THEN coalesce((a->>'id')::integer,(b->>'id')::integer) END]) v
    WHERE v IS NOT NULL ORDER BY v LIMIT 3 LOOP
    IF NOT pg_try_advisory_xact_lock(22022,aid) THEN RAISE EXCEPTION 'Fixture conta concorrente' USING ERRCODE='40001'; END IF;
  END LOOP;
  FOR uid IN SELECT DISTINCT v FROM unnest(ARRAY[(a->>'user_id')::integer,(b->>'user_id')::integer,
    CASE WHEN TG_TABLE_NAME='users' THEN coalesce((a->>'id')::integer,(b->>'id')::integer) END]) v
    WHERE v IS NOT NULL ORDER BY v LIMIT 3 LOOP
    IF NOT pg_try_advisory_xact_lock(34034,uid) THEN RAISE EXCEPTION 'Fixture owner concorrente' USING ERRCODE='40001'; END IF;
  END LOOP;
  FOR cid IN SELECT DISTINCT v FROM unnest(CASE WHEN TG_TABLE_NAME='contratos' THEN
    ARRAY[(a->>'id')::integer,(b->>'id')::integer] ELSE ARRAY[(a->>'contrato_id')::integer,(b->>'contrato_id')::integer] END) v
    WHERE v IS NOT NULL ORDER BY v LIMIT 2 LOOP
    IF NOT pg_try_advisory_xact_lock(34035,cid) THEN RAISE EXCEPTION 'Fixture contrato concorrente' USING ERRCODE='40001'; END IF;
  END LOOP;
  IF TG_TABLE_NAME IN('contratos','parcelas') AND TG_OP='UPDATE' THEN
    INSERT INTO public.fixture115_guard_calls(tabela,evento) VALUES(TG_TABLE_NAME,TG_OP);
    IF current_setting('fixture115.fail',true)='yes' AND TG_TABLE_NAME='parcelas' THEN
      RAISE EXCEPTION 'Fixture guarda falhou' USING ERRCODE='23514';
    END IF;
    IF current_setting('fixture115.mutate',true)='yes' THEN
      NEW.observacoes:='Alteração lateral proibida pela comparação integral';
    END IF;
  END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['users','clientes','koletores','contas_caixa','contratos','parcelas','transacoes_caixa','contrato_historico'] LOOP
    EXECUTE format('CREATE TRIGGER fixture115_guard BEFORE INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.fixture115_guard()',t);
  END LOOP;
END $$;
ALTER TABLE public.contas_caixa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transacoes_caixa ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.contratos,public.parcelas,public.contas_caixa,
  public.transacoes_caixa,public.contrato_historico TO service_role;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Metadata37 real; verificador mínimo só deste fixture (a composição real usa toda a cadeia).
CREATE FUNCTION public.caixa37_hash(j jsonb) RETURNS text LANGUAGE sql IMMUTABLE STRICT AS $$ SELECT encode(sha256(convert_to(j::text,'UTF8')),'hex') $$;
CREATE FUNCTION public.caixa37_metadata() RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT public.caixa37_hash(jsonb_build_object(
 'funcoes',(SELECT jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace OR p.proname LIKE 'caixa37\_%' ESCAPE '\' OR p.proname LIKE 'rpc\_%caixa37' ESCAPE '\'),
 'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c WHERE c.relnamespace='public'::regnamespace),
 'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE c.relnamespace='public'::regnamespace AND a.attnum>0),
 'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace),
 'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k WHERE k.connamespace='public'::regnamespace),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid WHERE c.relnamespace='public'::regnamespace),
 'roles',(SELECT jsonb_agg(jsonb_build_array(oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls) ORDER BY oid) FROM pg_roles WHERE rolname IN('service_role','anon','authenticated',current_user)),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member) FROM pg_auth_members m WHERE member IN(SELECT oid FROM pg_roles WHERE rolname IN('service_role','anon','authenticated')))));
$$;
CREATE TABLE public.caixa37_manifesto(id integer PRIMARY KEY,assinatura text NOT NULL);
CREATE FUNCTION public.caixa37_verificar() RETURNS void LANGUAGE plpgsql AS $$ BEGIN IF (SELECT assinatura FROM public.caixa37_manifesto WHERE id=1 LIMIT 1) IS DISTINCT FROM public.caixa37_metadata() THEN RAISE EXCEPTION 'Fixture metadata37 inválida' USING ERRCODE='55000'; END IF; END $$;
INSERT INTO public.caixa37_manifesto VALUES(1,public.caixa37_metadata());
