# SQLREVIEW122 — candidato, não aplicado

A migração76 implementa apenas a fila de autocadastro e sua promoção explícita a Cliente. Este pacote não executou SQL, testes, build, navegador, rede ou commit. A autorização para instalar depende do QA isolado e dos reviews do pai. Não há resultado PASS deste trabalho.

## Autoridade e superfície

O backend deriva `p_user_id` exclusivamente de `ctx.user.id`, inteiro positivo int32 de sessão humana, `!isCron`, role `user` ou `admin`. `protectedProcedure` continua obrigatório. O SQL exige usuário existente com esses papéis e trava essa linha. Não há consulta a assinatura, Kiwify, planos ou `koletores` para inferir autoridade. `koletores.user_id` representa o dono dos registros de empregados, não a identidade de cada empregado. ADM é aceito neste item; a exclusão de ADM do fluxo115 histórico não foi transplantada.

A única escrita de domínio público em runtime é `INSERT INTO public.clientes(user_id,nome,telefone,email)`. Não há upsert, merge, deduplicação global nem atualização de cliente anterior. Defaults existentes permanecem no banco. Não há dívida, parcela, contrato, pagamento, saldo, PIX, score, limite ou imagem no pedido novo.

## Três fachadas públicas exatas

1. `public.rpc_ingresso_autocadastro122()` → orçamento global durável; retorno `{permitido:boolean}`.
2. `public.rpc_publico_autocadastro122(text,text,uuid,jsonb)` → ações fechadas `contexto|submeter`, token hash, UUID de submissão e allowlist mínima. Nunca retorna UID/cliente/PII/carteira.
3. `public.rpc_privado_autocadastro122(integer,jsonb)` → ações fechadas `emitir|listar|revogar|pendentes|decidir|recuperar`, UID do backend.

Somente `service_role` recebe EXECUTE nessas três funções. PUBLIC, anon, authenticated e service_role não recebem USAGE no schema privado, acesso direto às tabelas, helpers ou sequências. Cinco tabelas privadas têm RLS: ingresso, links, solicitacoes, decisoes e instalacao. Não há FK para relação pública. A FK composta é inteiramente privada e vincula solicitação ao owner do link.

## Transição37 install-only

O corpo raw de `w122_metadata37` foi copiado literalmente do `w115_metadata37` de75. A instalação exige PG17, Read Committed e executor não-runtime. Recusa schema122 existente. Antes do primeiro objeto122, captura raw37, linha completa37, financeiro, identidades e linha51. Executa verificadores37/51 e exige hash da pré-imagem igual à assinatura persistida.

Depois das ACLs finais, resolve exatamente as três assinaturas por regprocedure. Remove somente seus OIDs da seção `funcoes`, exige contagem três e compara toda a pós-imagem reduzida com a pré-imagem. Compara financeiro e identidades. Atualiza somente `assinatura` na linha37, em CAS condicionado à linha completa capturada; row count tem de ser um. Registra testemunho privado imutável e exige linha51 intacta e verificadores37/51 pós.

Não altera37, 51, 54, 75, guards, pins, triggers antigos, papéis, memberships ou tabelas públicas. O instalador não é API de resselo. Precisa de janela operacional sem DDL concorrente e mesmo contexto owner/executor da metadata37; o CAS não substitui controle de DDL externo.

## Locks, prazo e replay

Todos os writers novos de domínio tomam o advisory de owner `(122122,uid)`, depois a linha users em FOR SHARE, depois link, depois solicitação. Cleanup limitado segue a mesma ordem. `lock_timeout=1500ms`; ações de rede do serviço têm deadline de 15s sem retry. Timeout não prova rollback.

Links expiram após sete dias; revogar bloqueia submissões e novas aprovações. Expiração do link bloqueia novos envios; pendências já recebidas podem ser aprovadas até seus próprios trinta dias, desde que o link não tenha sido revogado. Rejeição continua possível. Replay confirmado é consultado antes da elegibilidade atual da pendência/link: não recria Cliente, mesmo após revogação ou exclusão posterior do Cliente.

Mesma UUID de decisão e mesmo request retornam o resultado confirmado. Mesma UUID com outra ação/solicitação é conflito. Outra UUID para solicitação já decidida registra o resultado histórico vencedor, sem novo INSERT. Journal de decisões é append-only e não guarda nome/contato. INSERT Cliente, status da solicitação e decisão são uma transação. Sem confirmação, UI permite consultar ou reenviar só a decisão original, nunca muda UUID automaticamente.

Emissão gera CSPRNG32 no backend e persiste somente SHA256 com separador de domínio/versão. Segredo sai uma vez. Repetir emissão com a mesma UUID é conflito, não remint. Recuperação por UUID devolve metadados sem segredo para revogar aquele link. Ausência em recuperação não prova não execução futura; a UI conserva a intenção e não oferece emissão automática substituta.

## Limites finitos

Corpo JSON até 8192 bytes, sem compressão, GET, query, batching ou rota não nominal na entrada pública. Ingresso global1000/min é uma linha durável reutilizada; RPC/autocommit confirma antes de express.json e antes de input de domínio. Negativa é retorno confirmado, não exceção que desfaz contador. Tokens aleatórios inválidos não criam chaves/linhas de rate limit. Não usa IP, X-Forwarded-For, CF headers, HMAC ou segredo novo.

Cada link existente tem janela reutilizada de trinta chamadas/minuto compartilhada por contexto/submissão; submissão também consome essa janela, opção conservadora. Até cem novas submissões/dia UTC/link. Até quinhentas pendências vivas/owner e dez links ativos/owner. Página privada tem25 itens, offset0..500. Cleanup sob demanda em pendentes limita dez links e cem solicitações vencidas por link/chamada. Aprovadas/rejeitadas apagam PII da fila na decisão. Expiradas apagam sob demanda e mantêm tombstone/hash de replay; isso não é TTL físico garantido sem acesso posterior. Não há cron novo. Journals/tombstones persistem para idempotência.

Orçamento global finito pode causar indisponibilidade compartilhada e **não é defesa DDoS**. HTML e envelopes recusados antes da RPC precisam de proteção normal na borda. Limites não afirmam proteção de tráfego de rede/socket ou de chamadas diretas com service_role comprometido.

## Entrada HTTP e logs operacionais

`registerAutocadastro122Http` é registrado antes de compression/security/body parsers/auth/SPA. HTML vanilla independente nunca passa por Vite, React público, Pixel, debug, analytics ou recursos externos. CSP nonce, no-store, no-referrer, frame/object/font/img/worker bloqueados. Primeiro script lê/remova `#t` sincronicamente antes de DOMContentLoaded; token fica na closure. Envio por fetch apenas nessa entrada, POST JSON no router tRPC próprio, contexto vazio e sem autenticação. Não registra SW. SW existente faz exceção nominal rede/503 sem fallback para `/autocadastro`.

O pai precisa confirmar redaction/desativação de request body, parâmetros PostgREST/SQL, APM/tracing e retenção de logs no ambiente de implantação. Código novo não registra token, hash, contato, corpo, stack ou causa. Não foi possível certificar configuração operacional sem rede. Não publicar se a infraestrutura captura esses corpos.

## Cobertura preparada e gates pendentes

`pg122.mjs` deriva115 e instala predecessores reais até53/54, seus31 casos51, adversariais52 e hook real115 que aplica75 byte-exata. Mantém isolamento socket Unix0700 e listen vazio; agora só aceita `green private`. Campos da fixture já existem; apenas verifica contato antes de todos os selos, sem DDL extra nem reseal. Nenhum runner foi executado aqui.

`real122.mjs` compara todas as tabelas predecessoras durante instalação, funções/ACL/triggers antigos, financeiro canônico PG, witness/ACL/RLS, drift rejeitado, owners/user/admin/cron inválido, empregado do owner não o bloqueia, isolamento, replay/payload alterado, concorrência mesma UUID, recuperação, revogação, exclusão de cliente sem recriar, expiração, rollback após INSERT via falha sintética no journal e limites. Testes Vitest preparados cobrem contrato/RPC/HTTP/guards e análise estática UI/SQL. Testes UI são estáticos, não equivalem ao harness React19 completo de115; o pai deve testar A→B e ABA com respostas tardias, StrictMode/unmount, clipboard e invalidação.

**Lacuna explícita:** o runner115 não instala74/vendas73 nem todas as features posteriores. Não adulterar74/pins para encaixar no fixture. Hook122 é exportado para o harness completo do pai; `R2_REQUIRE_VENDAS73_122=1` exige a guarda real73 presente. Conferência estática de `vendas73.guardar` em74 mostra INSERT de cliente sem adoção financeira, mas não substitui execução real PG17 junto de legados34/multa36/multimodal/reparcel43/vendas73. Essa convivência real completa é gate obrigatório antes de DDL/deploy. Não alegar que este pacote a validou.
