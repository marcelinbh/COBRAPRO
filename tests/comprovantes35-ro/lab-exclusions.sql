-- LAB-PROOFONLY-NOTFULLPREDECESSOR. Somente tabelas de exclusão e suas
-- dependências FK; nenhuma linha, função, trigger, verifier ou selo antigo.
-- Cada CREATE TABLE abaixo é uma extração integral da fonte original indicada.
-- Esta fixture NÃO instala 36/37/43/47/51/52/53/74 nem certifica essas famílias.

-- drizzle/0036_rpc_multa_manual_fixa.sql:53-60
CREATE TABLE public.multa36_operacoes(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id integer NOT NULL REFERENCES public.users(id),chave uuid NOT NULL,
 contrato_id integer NOT NULL REFERENCES public.contratos(id),acao text NOT NULL CHECK(acao IN('multa','receber','renovar')),
 request jsonb NOT NULL,hash_payload text NOT NULL CHECK(hash_payload ~ '^[a-f0-9]{64}$'),resultado jsonb,auditoria jsonb,concluida_em timestamptz,
 UNIQUE(user_id,chave),CHECK((resultado IS NULL AND auditoria IS NULL AND concluida_em IS NULL) OR (resultado IS NOT NULL AND auditoria IS NOT NULL AND concluida_em IS NOT NULL)));
CREATE TABLE public.multa36_origens(contrato_id integer PRIMARY KEY REFERENCES public.contratos(id),user_id integer NOT NULL REFERENCES public.users(id),
 fonte text NOT NULL CHECK(fonte IN('multimodal0035','prospectivo0021','legado_validado0034')),operacao_id uuid NOT NULL UNIQUE REFERENCES public.multa36_operacoes(id),
 snapshot_admissao jsonb NOT NULL,hash_admissao text NOT NULL,conta_id integer NOT NULL REFERENCES public.contas_caixa(id));

-- drizzle/0043_reparcelamento_execucao.sql:49-58
CREATE TABLE public.reparcelamento43_operacoes(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id integer NOT NULL,chave uuid NOT NULL,
 request jsonb NOT NULL,hash_request text NOT NULL,resultado jsonb,auditoria jsonb,concluida_em timestamptz,
 UNIQUE(user_id,chave), CHECK((resultado IS NULL)=(concluida_em IS NULL))
);
CREATE TABLE public.reparcelamento43_cadeia(
 origem_id integer PRIMARY KEY,sucessor_id integer NOT NULL UNIQUE,user_id integer NOT NULL,
 raiz_id integer NOT NULL,operacao_id uuid NOT NULL UNIQUE REFERENCES public.reparcelamento43_operacoes(id),
 CHECK(origem_id<>sucessor_id)
);

-- drizzle/0047_reparcelamento_atual.sql:79-80,85-86 (cadeia original47,
-- sem os upgrades51/53; somente exclusão vazia, nunca prova de predecessor).
CREATE SCHEMA private47;
REVOKE ALL ON SCHEMA private47 FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE private47.operacoes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id integer NOT NULL REFERENCES public.users(id),chave uuid NOT NULL,acao text NOT NULL CHECK(acao='reparcelar'),request jsonb NOT NULL,hash_request text NOT NULL CHECK(hash_request ~ '^[a-f0-9]{64}$'),resultado jsonb,auditoria jsonb,hash_auditoria text,concluida_em timestamptz,created_at timestamptz NOT NULL DEFAULT clock_timestamp(),UNIQUE(user_id,chave),UNIQUE(user_id,id),CHECK((resultado IS NULL AND auditoria IS NULL AND hash_auditoria IS NULL AND concluida_em IS NULL) OR (resultado IS NOT NULL AND auditoria IS NOT NULL AND hash_auditoria ~ '^[a-f0-9]{64}$' AND concluida_em IS NOT NULL)));
CREATE TABLE private47.cadeia(origem_id integer PRIMARY KEY REFERENCES public.multimodal_origens(contrato_id),sucessor_id integer NOT NULL UNIQUE REFERENCES public.contratos(id) DEFERRABLE INITIALLY DEFERRED,user_id integer NOT NULL,operacao_id uuid NOT NULL UNIQUE,origem_operation_id uuid NOT NULL REFERENCES public.multimodal_operacoes(id),principal_original numeric(15,2) NOT NULL CHECK(principal_original>0),juros_embutidos numeric(15,2) NOT NULL CHECK(juros_embutidos>=0),saldo_transferido numeric(15,2) NOT NULL CHECK(saldo_transferido=principal_original+juros_embutidos),FOREIGN KEY(user_id,operacao_id) REFERENCES private47.operacoes(user_id,id),CHECK(origem_id<>sucessor_id));

-- drizzle/0051_composicao_obrigacoes.sql:25-26,28,30-32
CREATE SCHEMA obrigacoes51;
REVOKE ALL ON SCHEMA obrigacoes51 FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE obrigacoes51.operacoes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id integer NOT NULL REFERENCES public.users(id),chave uuid NOT NULL,contrato_id integer NOT NULL REFERENCES public.contratos(id) ON DELETE RESTRICT,request jsonb NOT NULL,hash_request text NOT NULL,antes jsonb NOT NULL,depois jsonb,resultado jsonb,hash_resultado text,concluida_em timestamptz,created_at timestamptz NOT NULL DEFAULT clock_timestamp(),UNIQUE(user_id,chave),UNIQUE(user_id,id),CHECK(hash_request ~ '^[a-f0-9]{64}$'),CHECK((resultado IS NULL AND depois IS NULL AND concluida_em IS NULL AND hash_resultado IS NULL) OR (resultado IS NOT NULL AND depois IS NOT NULL AND concluida_em IS NOT NULL AND hash_resultado ~ '^[a-f0-9]{64}$')));
CREATE TABLE obrigacoes51.adicionais(user_id integer NOT NULL,contrato_id integer NOT NULL REFERENCES public.contratos(id) ON DELETE RESTRICT,parcela_id integer PRIMARY KEY REFERENCES public.parcelas(id) ON DELETE RESTRICT,operacao48 uuid NOT NULL UNIQUE REFERENCES public.multimodal_operacoes(id) ON DELETE RESTRICT,numero integer NOT NULL CHECK(numero BETWEEN 1 AND 60),valor numeric(12,2) NOT NULL CHECK(valor>0),linha_inicial jsonb NOT NULL,hash_linha text NOT NULL CHECK(hash_linha ~ '^[a-f0-9]{64}$'),UNIQUE(contrato_id,numero),FOREIGN KEY(user_id,operacao48) REFERENCES public.multimodal_operacoes(user_id,id) ON DELETE RESTRICT);
CREATE TABLE obrigacoes51.cancelamentos(user_id integer NOT NULL,contrato_id integer NOT NULL REFERENCES public.contratos(id) ON DELETE RESTRICT,parcela_id integer PRIMARY KEY REFERENCES public.parcelas(id) ON DELETE RESTRICT,operacao_id uuid NOT NULL,obrigacao_registrada numeric(12,2) NOT NULL CHECK(obrigacao_registrada>0),valor_pago_preservado numeric(12,2) NOT NULL CHECK(valor_pago_preservado>=0),status_original text NOT NULL,FOREIGN KEY(user_id,operacao_id) REFERENCES obrigacoes51.operacoes(user_id,id) ON DELETE RESTRICT);
CREATE TABLE obrigacoes51.encerramentos(user_id integer NOT NULL,contrato_id integer PRIMARY KEY REFERENCES public.contratos(id) ON DELETE RESTRICT,operacao_id uuid NOT NULL,FOREIGN KEY(user_id,operacao_id) REFERENCES obrigacoes51.operacoes(user_id,id) ON DELETE RESTRICT);

-- drizzle/0052_inclusao_expandida.sql:19-20,22
CREATE SCHEMA inclusao52;
REVOKE ALL ON SCHEMA inclusao52 FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE inclusao52.adicionais(user_id integer NOT NULL,contrato_id integer NOT NULL REFERENCES public.contratos(id) ON DELETE RESTRICT,parcela_id integer PRIMARY KEY REFERENCES public.parcelas(id) ON DELETE RESTRICT,operacao51 uuid NOT NULL UNIQUE,numero integer NOT NULL CHECK(numero BETWEEN 2 AND 60),valor numeric(12,2) NOT NULL CHECK(valor>0),linha_inicial jsonb NOT NULL,hash_linha text NOT NULL CHECK(hash_linha ~ '^[a-f0-9]{64}$'),origem_tipo text NOT NULL CHECK(origem_tipo IN('prospectivo21','legado')),regra text NOT NULL CHECK(regra='inclusao52_v1'),UNIQUE(contrato_id,numero),FOREIGN KEY(user_id,operacao51) REFERENCES obrigacoes51.operacoes(user_id,id) ON DELETE RESTRICT);

-- Somente schemas nominais, sem fontes/funções53/74 fictícias.
-- drizzle/0053_sucessores_financeiros.sql:30-31
CREATE SCHEMA sucessores53;
REVOKE ALL ON SCHEMA sucessores53 FROM PUBLIC,anon,authenticated,service_role;
-- drizzle/0074_vendas_produtos.sql:93-94: nome original do schema é vendas73.
CREATE SCHEMA vendas73 AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA vendas73 FROM PUBLIC,anon,authenticated,service_role;

-- Fechamento LAB explícito: as tabelas vazias não podem ser escritas por APP.
REVOKE ALL ON TABLE public.multa36_operacoes,public.multa36_origens,
 public.reparcelamento43_operacoes,public.reparcelamento43_cadeia,
 private47.operacoes,private47.cadeia,obrigacoes51.operacoes,
 obrigacoes51.adicionais,obrigacoes51.cancelamentos,obrigacoes51.encerramentos,
 inclusao52.adicionais FROM PUBLIC,anon,authenticated,service_role;
