# Autocadastro122 — entrega do item3

Implementação candidata no worktree122, base `545914256ecb70d2dba19c55c7879622734613d3`. Apenas item3: link secreto emitido pelo owner autenticado em Clientes, formulário externo sem login, fila privada, aprovação/rejeição individual, recuperação e revogação. Não foi executado teste, typecheck, build, SQL, rede, browser, instalação ou commit. ROOT não foi editado. Não foram lidos todo.md, .env ou credenciais. Não há alegação de PASS.

## Componentes

`shared/autocadastro122.ts` contém allowlists estritas. Serviço RPC concentra erros fixos, CSPRNG, hashes, escopo de sessão e três fachadas. Router privado deriva UID da sessão humana, aceita user/admin e recusa cron/UID inválido antes do banco. Página pública é HTML/JS/CSS vanilla no servidor, com primeiro script removendo fragmento e router tRPC próprio sem autenticação. Painel independente em Clientes usa cache privado por owner/mount, callbacks imperativos sem PII em caches e reconfirmação autoritativa antes e depois das respostas. Ajuda121 ganhou somente um guia PT/ES de autocadastro; o texto PDF/item4 está intacto.

A migração76 é **somente candidata a SQL review**. Não existe migração aplicada por este trabalho. Falta de RPC/tabela/serviço retorna indisponibilidade recuperável, sem fallback REST de inserções em sequência. Até instalação autorizada o painel pode aparecer indisponível.

## Limites e decisões

Link sete dias, pendência trinta dias, ingresso durável global1000/min sem IP, janela por link30/min compartilhada contexto/envio, cem novas submissões/dia UTC/link, quinhentas pendências vivas/owner, dez links ativos/owner. Página25, corpo8KiB, deadline serviço15s/privado UI20s, lock timeout1,5s. Orçamento global não é defesa DDoS. Aprovação insere somente user_id/nome/telefone/email; defaults existentes ficam no banco. Não consulta nem altera financeiro.

O segredo só sai na emissão; hash é o único valor persistido. Link é construído com `window.location.origin` do documento atual, não de cabeçalhos Host/Origin do request nem do perfil. O browser externo lê/remove `#t` imediatamente e mantém segredo/pedido em memória. Sem storage, query string, cache ou logs novos. Não há fluxo de recuperação do segredo. Emissão incerta tem consulta por UUID e revogação daquele link; não há reemissão automática. Decisão incerta mantém UUID e payload; só consulta ou reenvia exatamente a mesma decisão em ação manual.

SQL usa locks comuns owner→link→solicitação. Insert Cliente/status/journal são atômicos. Outra chave em solicitação já decidida não duplica; mesma chave com payload diferente conflita. Revogação impede aprovação nova, mas não desfaz/recria resultado anterior. PII da fila é apagada na decisão e sob demanda nas expiradas. Tombstones e journals mínimos ficam para replay.

## QA reservado ao pai

Os comandos abaixo são instruções futuras, não histórico de execução. Executar somente no ambiente isolado autorizado, com rede bloqueada e sem variáveis/credenciais reais. Não rodar no ROOT nem em produção.

```sh
# No worktree/copião isolado autorizado, nunca carregar .env.
NODE_ENV=test DOTENV_CONFIG_PATH=/dev/null R2_LOCAL_PG51=1 \
  node tests/autocadastro122/pg122.mjs green private

# Suite nominal futura, sem alterar configs/deps:
NODE_ENV=test DOTENV_CONFIG_PATH=/dev/null pnpm exec vitest run \
  server/services/autocadastro122Rpc.test.ts \
  server/routers/autocadastro122.test.ts \
  server/autocadastro122Http.test.ts \
  client/src/components/autocadastro122.ui.test.ts
```

Runner122 mantém código do runner115, adapta paths relativos, restringe perfil a private/green, verifica campos sintéticos antes dos selos e acrescenta hook122 após real115. Fonte ancestral e hashes exatos estão no cabeçalho e em `PROVENIENCIA.json`. Usa o mesmo cluster socket Unix0700, listen vazio, executor NOSUPERUSER/NOBYPASSRLS, predecessoras reais e75 byte-exata. Não usa stubs financeiros como evidência.

O runner cobre cadeia real até53/54+75, **não instala74**. É obrigatório executar hook `real122.run(ctx)` também no harness real completo do pai com vendas73 e todas as guardas legadas presentes. Nesse gate definir `R2_REQUIRE_VENDAS73_122=1`; ausência73 falha fechada. Não transformar bytes74/75, não relaxar pins e não re-selar predecessor para o fixture passar. Testes UI novos são análise estática e precisam do QA de sessão React19 A→B/ABA/tardio/StrictMode pelo pai. HTTP precisa de integração real futura comprovando ordem ingresso/parser, batching, JSON inválido, tamanho chunked, CSP e logs-canário.

Leia `SQLREVIEW.md` antes de DDL. Gates operacionais: redaction de logs/APM de corpos e parâmetros, comportamento SW já instalado nos browsers, origem/HTTPS de implantação e execução PG17 completa. O pacote não configura borda, secrets ou logging externo.

## Allowlist de arquivos

`ALLOWEXACT122.json` contém paths relativos, SHA256, modo e bytes de todos os arquivos alterados/criados, exceto ele próprio para evitar auto-hash recursivo. Nenhum arquivo fora da allowlist autorizada foi alterado. A única documentação extra é interna a `tests/autocadastro122/`, permitida no pedido. Não houve configuração Vite, transporte financeiro, schema público versionado ou dependência nova.
