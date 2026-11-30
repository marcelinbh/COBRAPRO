# RO35 — candidato PostgreSQL privado, somente teste

**Estado: TEST_ONLY_PRIVATE_NOT_EXECUTED.** Este pacote contém somente `server/comprovantes35Sql.postgres.test.ts`, fixtures e este README/manifesto. Durante sua preparação não foram executados testes, SQL, initdb, start/stop, build, typecheck, Git, rede, instalação de dependências ou cleanup. Nenhum arquivo do ROOT, r01/r02 ou exec84 foi modificado.

## Uso futuro pelo pai

Sobrepor este `patch` em um **snapshot novo isolado** que contenha as fontes originais listadas em `manifest.json`, e o `shared/comprovantes35Ro.ts` r02. O teste resolve as fontes relativamente ao próprio arquivo `server/`, não ao ROOT real, não importa outros harnesses, não lê `.env`/`process.env` e não usa URLs/conexões externas. O pai deve preparar `env -i`, namespace de rede com somente `lo`, namespace de mounts com `/home/ubuntu/cobrapro` mascarado por tmpfs **read-only**, e disponibilizar `pg`, Vitest **2.1.9**, Zod e os binários nativos PostgreSQL **17.12** em `/usr/lib/postgresql/17/bin`. Não adicionar dependências. O teste exige `server_version_num=170012`, cria um diretório novo por `mkdtemp(tmpdir())` e usa exclusivamente socket Unix, `listen_addresses=''`, permissões 0700. Seu único `it` possui timeout **180000 ms**; nenhum timeout de produção é alterado.

O teste destina-se ao comando Vitest direcionado somente a `server/comprovantes35Sql.postgres.test.ts`. O pai controla a execução e o typecheck. Este pacote não contém launcher que abra rede ou prepare namespaces automaticamente.

## Baseline escolhido e arquivos necessários

O perfil é **LAB-PROOFONLY-NOTFULLPREDECESSOR**. São carregadas sem reescrita as fixtures `tests/postgres-loans/fixture.sql` e `tests/postgres-financial-coexistence/fixture.sql`, seguidas das migrações originais 20/21/22/25/31/33/34/35 indicadas no manifesto. A extensão original `users.passwordHash/session_version` é feita antes dos selos34/35, exatamente como na infraestrutura original `server/migrations/multimodal.postgres.test.ts`; não é criado um trigger0016 sintético.

A conta **1**, owner1, caixa sintético, saldo **1000.00** é preservada. Não se inventa saldo100000 nem muda de conta para contornar guarda. A fixture original contém entradas divergentes em **4** e nulas em **5**, não em 1; o teste confirma o vínculo próprio e o único koletor1 ativo no perfil original. Nenhum banco ou dado financeiro real é consultado.

A preferência por predecessor completo foi avaliada pela leitura de `/home/ubuntu/cobrapro-unlock-2611/vendas74/sql/tree/tests/vendas74/bootstrap.mjs` e `managed-r11-fixtures.sql`. Esses arquivos não estão no overlay inspecionado `exec85-composition02/tree/tests/vendas74/`. O bootstrap requer várias fixtures e uma cadeia20..69 managed; inclui adaptações de loaders/perfis, e não deve ser importado cegamente para esta prova mínima. Por isso o teste **não** tenta reconstruir ou certificar a cadeia37/47/51/53/74.

`lab-exclusions.sql` contém somente as formas integrais de `CREATE TABLE` dos originais36/43/47/51/52 para relações lidas para excluir proveniência e suas dependências FK vazias. As instruções são comparadas literalmente com esses originais no teste. São criados também schemas nominais `sucessores53` e `vendas73` (o nome original de 74), sem funções/verifiers falsos. As fontes originais53/74 são necessárias para conferir esses marcadores, mas não são instaladas. Todas as onze tabelas desta fixture permanecem com **zero linhas**, sem writes APP. Não representa o estado atualizado51/53 da cadeia47 nem predecessor completo. Nenhum stub verifier, helper rewrite, guard-off, reseal antigo ou fake journal é permitido.

Os hashes de `sourceFiles` do manifesto foram obtidos por leitura estática do overlay privado `/home/ubuntu/cobrapro-unlock-2611/checklist29/exec85-composition02/tree/`, exceto `shared/comprovantes35Ro.ts`, que foi obtido diretamente de `/home/ubuntu/cobrapro-unlock-2611/checklist29/exec85-backend-r02/patch/shared/comprovantes35Ro.ts`. O pai precisa disponibilizar os mesmos arquivos no snapshot novo. Não usar os caminhos acima como fallbacks runtime.

## Candidato SQL imutável e gate real de fonte

`CANDIDATO-TEST-ONLY.sql` é cópia **byte a byte** de `/home/ubuntu/cobrapro-unlock-2611/checklist29/exec85-sql-r02/CANDIDATO.sql`; `expected-bodies-source.json` é cópia não alterada do JSON r02. Permanecem intactos o bloqueio incondicional e `DECLARE certification jsonb:=NULL;`. A publicação do candidato continua bloqueada.

A execução lab extrai explicitamente **somente** a substring delimitada por estes marcadores exatos, cada um asserted único:

```sql
CREATE SCHEMA comprovantes35_ro AUTHORIZATION postgres;
GRANT EXECUTE ON FUNCTION public.rpc_comprovantes35_ro(integer,jsonb) TO service_role;
```

Não executa o preflight, o source-closure NULL ou o delta CAS37. O teste parseia os **22** `CREATE FUNCTION` completos com delimitador `$ro$`, confere argumentos, retornos, atributos, corpos e SHA contra o JSON r02 protegido pelo hash da fonte. Em seguida compara `pg_proc.prosrc` byte-exato, nome/schema/assinatura sem depender de OIDs, linguagem, owner `postgres`, STABLE, SECURITY DEFINER, parallel unsafe, strict/leakproof/defaults, configuração exata e ACL nominal. Os OIDs são usados somente no witness de preservação intra-cluster, nunca como expected de fonte.

O rótulo de source closure é **NEW22_DIRECT_SOURCE_BODY_ACL_CONFIG_ONLY_NOT_TRANSITIVE_CLOSURE**. Esta é uma comparação real implementada no teste, não uma cópia do observado para expected. Não fecha recursivamente casts/operators/defaults/helpers de todas as famílias. **Somente depois** desse gate e da preservação das funções/schemas antigos é calculado o metadata do módulo novo e inserida uma única linha nova `TEST_ONLY_PRIVATE`. `certified=true` é apenas requisito mecânico da guarda candidata no laboratório, acompanhado de `productionCertified=false`, `installerExecuted=false`, `CAS37Executed=false` e do perfil lab. Nunca equivale a certificado produtivo. Nenhum selo34/35/36/37/47/51/52/53/60 antigo é atualizado.

## Writers genuínos e escopo das asserções

Antes do novo DDL, o setup chama como `service_role` os writers e quotes **originais35**. Cria um contrato mensal de duas parcelas, principal200.06, taxa0 e parcelas100.03, sem reescrever SQL35. Na primeira parcela executa dois parciais distintos (0.01/0.02), mais17 parciais0.03 e o integral **exato da nova quote**. Isso fornece20 journals genuínos próprios para o filtro de parcela. O integral da segunda parcela fornece o21º journal para sentinela e segunda página do contrato. Cada resultado exige `operationId` igual ao ID real do journal, **diferente da chave de idempotência**, intenção integral, perna física exata, conta1 e DTO financeiro original. Totais são calculados em centavos com BigInt, não float.

Ainda no setup, um writer21 genuíno cria outro contrato na mesma conta1 depois das entradas35, testando a coexistência de vínculos próprios que `origem35` lê; não é um comprovante fake ou prova positiva fora35. As contagens de journal e witness são consultas reais, não números de outras execuções.

Todos os RPCs do intervalo de runtime usam `BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY`, `SET LOCAL ROLE service_role` e `ROLLBACK`. Os negativos ACL usam somente `anon`/`authenticated` ou `service_role` para leitura privada, também READ ONLY/ROLLBACK. O manifesto novo já existe antes do primeiro witness runtime. Não há escrita financeira nem writer/quote original entre esses witnesses.

Asserções planejadas: recibos positivos dos dois primeiros parciais e dos dois integrais; `sem_prova` com UUID ausente no journal próprio e com chave real de idempotência que não é ID de journal, sempre com origem própria válida; journal genuíno de criação na família errada23514; owner/cliente errados42501; parcela divergente23514; requests UUID/campos/pageSize/cursor malformados22023; acesso facade anon/authenticated e helpers/tabela privados42501; DTO r02 estrito para20 sem sentinela,21 com sentinela provada e segunda página. O raw cursor vem do **20º DTO**, timestamp UTC com seis casas e ID reais, confrontado com a representação SQL do timestamp, sem `Date` JS nem ordinal10 fabricado. Dinheiro, IDs de transação, modo e DATE são comparados às intenções/results dos writers individuais, não a agregados ou data fabricada.

Não existem mutações adversariais com guards desligados. Página10/limite, corrupção de hash/perna/snapshot, ausência de perna, perfis adicionais, account37 replay e outros negativos não executados **não** recebem reivindicação de cobertura.

## Witness, evidência e encerramento local

Antes e depois do runtime, o teste captura **todas as tabelas APP sintéticas**, incluindo exclusões/manifestos, com count e SHA256 de todas as linhas ordenadas por JSON textual, todas as sequences APP (`last_value/is_called` via sua linha), todas as funções APP antigas/novas, schemas/owners/ACL, attributes/defaults, constraints, índices, triggers, policies, tipos, roles/memberships, defaultACL/settings e dependências. Compara objetos completos de witness e seus hashes, e informa as contagens efetivamente observadas. Não afirma197/1517 ou contagens históricas. É preservação NOWRITES deste conjunto lab, não fechamento produtivo completo.

`evidence.json`, `witness-before.json`, `witness-after.json`, `postgres.log`, datadir e `pg_controldata-after-stop.txt` permanecem no diretório mkdtemp novo. O finally encerra apenas o PG que esta fixture iniciou, validando PID/datadir/socket/cmdline/start-ticks nativos. Exige ausência de `postmaster.pid`, fim daquele processo e `pg_controldata` em **shut down**. Não apaga diretórios, logs ou evidência e não procura/para clusters antigos.

Se qualquer fração/writer35, conta/perfil ou predecessor falhar, o resultado permanece **FAILED**, com fase/código registrados; não modifica guardas automaticamente para ficar GREEN. A causal chain da conta37 e sua reprodução completa continuam bloqueadores para qualquer declaração produtiva.

**Não alegar:** installer85, CAS37, productioncert, execução1517, 19verifiers, RO completo ou aprovação deste candidato. Este pacote foi apenas escrito e lido estaticamente; execução futura e typecheck cabem ao pai.

## Deadline de runtime e custo limitado ao perfil mínimo35

Cada transação READ ONLY aplica **`SET LOCAL statement_timeout='5s'`**, o mesmo deadline APP proposto. As chamadas inteiras de `rpc_comprovantes35_ro` são medidas por **`performance.now()`**, relógio monotônico, desde antes da query SQL até retorno/erro; `runtimeRpcTimings` registra ação, página/itemCount/sentinela quando retornados, duração efetiva e SQLSTATE em erro. A medição inclui todas as chamadas internas de `verificar → metadata → catalogo`, inclusive a repetição por item em `provar` r02; não se altera SQL por suposição de custo. `57014` é preservado como erro real e um retorno medido acima de5000ms falha, sem afrouxar limites ou ser convertido em `sem_prova`. O timeout Vitest180000ms é apenas infraestrutura e **não** equivale ao deadline SQL5s. A configuração30s existente vale somente setup anterior; READ ONLY não herda esse prazo maior.

Esses tempos futuros caracterizam **somente este perfil mínimo35 sintético**. Não estimam custo universal, produção, predecessor84, todo catálogo managed ou a cadeia causal completa da conta37. Ainda não há tempos observados: o teste permanece não executado.

## Correções nominais da infraestrutura06 após o ensaio05

O ensaio05 criou21recebimentos genuínos mas parou antes do DDL22: `to_jsonb(sequence_alias)` produziu42809 porque sequence não tem tipo composto. O witness06 lê explicitamente suas três colunas físicas `last_value/log_cnt/is_called`, sem escrever nem ignorar sequences. O encerramento05 confirmou no log nativo shutdown, mas o PID namespace reteve o postmaster morto como zombie. O06 só admite resíduo do mesmo start-ticks se estadoZ e cmdlinevazio, exige novamente pidfileausente e controle nativo shut down; distingue processo inativo de processo já reapado no relatório. Não aceita processo vivo, não para outro cluster e não remove datadir/logs. As falhas originais05 permanecem preservadas. CandidatoSQL, expected-bodies, fontes35, regras financeiras, isolamento e timeout5s continuam byte-exatos.

## Candidato r03 após falha real06

A configuração de fonte SET DateStyle='ISO,YMD' é armazenada em proconfig como DateStyle=ISO,YMD no PG17.12 observado. O guarda SQLr02 exigia incorretamente um espaço; r03 corrige apenas esse literal para forma exata do próprio DDL, e este teste exige a mesma forma sem normalização tolerante. O expected-body r03 deriva da fonte CREATE FUNCTION, com outros21corpos exatos e todos os bloqueiosNOTCERT/closureNULL preservados. A prova06 anterior de configuração permanece FAIL preservada; o r03 ainda precisa execução nova.

## r04 — correção SQL de precedência após recusa genuína07

A única alteração de corpo está em provar: parentetiza a extração inteira do header histórico antes da subtração dos dois campos autorizados. O diagnóstico07 revelou22P02/tokencontrato; a comparação não foi enfraquecida. Outros21corpos, configuração/ACL, NOTCERT/sourceclosureNULL, teste e deadline5s permanecem exatos. Esta rodada nova ainda não é prova de instalador ou produção.

## r05 — selo completo por RPC, sem repetição por item

Depois do57014 genuíno de08, r05 conserva a verificação completa emexecutar e todos os checks financeiros poritem, deduplicando somente o helperowner-only. Nova contraprova de selo inválido no manifestoNOVOtest-only exige55000 eROLLBACK, com selos predecessores intactos. Deadline5s permanece; nenhuma afirmação de proteção contraDBA/DDL não confiável.

## Cobertura nativa adicional10, sem alteração do SQLr05

Setup novo original35 antes do DDL novo: duas provas(parcial/integral) por modalidade mensal/semanal/quinzenal/diário/Price, juros e multa/mora positivos, datas originais sem relógio alterado. Renovação mensal genuína cria exclusão física não vazia e deve ser recusada55000. As leituras ficam dentro do witnessNOWRITES/deadline5s; todos os testes09 antigos e corposSQL byteexatos. PerfilLAB permanece distinto do predecessor completo/installer/produção.
