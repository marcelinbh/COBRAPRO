-- Fixture exclusiva PG74; shape recebido em PREFLIGHT74, não produto produtivo.
CREATE TABLE public.produtos(id serial PRIMARY KEY,nome varchar(255) NOT NULL,descricao text,preco numeric(15,2) NOT NULL,estoque integer,categoria varchar(100),ativo boolean NOT NULL DEFAULT true,"createdAt" timestamptz NOT NULL DEFAULT now(),"updatedAt" timestamptz NOT NULL DEFAULT now(),user_id integer);
ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.produtos TO service_role;
INSERT INTO public.users(id) VALUES(7401),(7402);
INSERT INTO public.produtos(id,user_id,nome,preco,estoque) VALUES(7401,7401,'Produto74 centavos',0.29,3),(7402,7401,'Produto74 fluxo',10.00,100),(7403,7402,'Produto74 externo',7.00,100),(7404,7401,'Produto74 desconhecido',1.00,NULL),(7405,7401,'Produto74 ultimo',0.29,1);
