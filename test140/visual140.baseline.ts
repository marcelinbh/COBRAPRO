/** Etapa140: inversas de apresentação autocontidas, sem filesystem, ROOT ou JSON externo.
 * Dados copiados dos AUTHOR140-LOAN01/CLIENT01; offsets referem-se à fonte FINAL UTF-8.
 * Falha fechada: não procura outro offset, não normaliza whitespace e não ignora deriva.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

export const BASE140 = '54ae22a4787e7eabe6f76a0ee62854252625f27a';
export const hashes140 = {
  "loan": {
    "path": "client/src/components/EmprestimoMultimodalCriar.tsx",
    "base": "216e45401906ebc30307045f32ebb75e7862cbf129f257088d4c3e797239629d",
    "final": "43b666cb90aecc2170629b2b1fec8facdcefe2af8dc4522bf1bc3c1e62314eb4"
  },
  "novo": {
    "path": "client/src/pages/NovoContrato.tsx",
    "base": "2b59086710c3a970d8178cca4c92d2f1c2e1fa54e8ae40d0e12bf8ca0a899daf",
    "final": "5f2f4933db0fd2eb80431fdb7e8865ab2ab62bd372269bdb33ab3ec95464ae11"
  },
  "cliente": {
    "path": "client/src/pages/Clientes.tsx",
    "base": "1091c6eaba834da5163ef734878ed5addcee03b7737b496bfcf186dc068694b9",
    "final": "c2f503f10e96c461740a15b62a6ede1dc029709a7ab6994b8e9060109267a51c"
  },
  "loanCss": {
    "path": "client/src/components/emprestimo140.css",
    "final": "bc257b06eb8ea92a588b8269217a94eab9766e4f4ecab26199f9fd2297867f21"
  },
  "clienteCss": {
    "path": "client/src/components/cliente140.css",
    "final": "bd5a60e19544d7ea263abd85fa18be82a902e224ccd4ebd1dd9f327cc988147b"
  }
} as const;
export const sha256140 = (source: string | Uint8Array): string => createHash('sha256').update(source).digest('hex');
type UniqueInverse140 = Readonly<{ find: string; replace: string; occurrences: number }>;
type ByteInverse140 = Readonly<{
  final_byte_offset: number; final_byte_length: number; final_text: string; restore_base_text: string;
  context_before: string; context_after: string; selector_occurrences_in_final: number;
}>;
const loanInverses140: readonly UniqueInverse140[] = [
  {
    "find": "        </details>\n      </section>}\n    </>}\n    {!intent.pendente?.confirmacao && <div className=\"cp-loan140-submit\">\n      <div className=\"space-y-2\">\n      <p className=\"text-sm text-muted-foreground\">Ao concluir, o contrato, as parcelas e a saída do valor na conta escolhida são registrados juntos.</p>\n      <p className=\"text-xs text-muted-foreground\">Se houver garantias, os bens ficam vinculados na mesma confirmação, sem mudar a dívida.</p>\n      </div>\n      <Button className=\"cp-loan140-primary\" type=\"button\" disabled={intent.busy || clienteOcupado || !disponivel || !!intent.erro || intent.recovery?.status === \"not_executed\" || (!intent.pendente && (loading || erroDados || clientes.length === 0 || contas.length === 0))} onClick={() => { if (!clienteOcupadoRef.current) return intent.enviar(novoPayloadGarantias139, payload => temGarantias139(payload) ? garantiasRpc139.criar.mutate(payload) : multimodalRpc.criar.mutate(payload)); }}>{intent.busy ? \"Conferindo...\" : intent.pendente ? \"Conferir/repetir a mesma intenção\" : \"Concluir empréstimo e liberar valor\"}</Button>\n    </div>}\n  </section>;\n}\n",
    "replace": "        </details>\n      </section>}\n    </>}\n    {!intent.pendente?.confirmacao && <div className=\"space-y-2 border-t pt-4\">\n      <p className=\"text-xs text-muted-foreground\">Ao confirmar, o contrato, as parcelas e a saída do valor emprestado na conta escolhida são registrados juntos.</p>\n      <p className=\"text-xs text-muted-foreground\">Garantias são opcionais. Quando preenchidas, os bens também ficam vinculados nessa confirmação, sem mudar a dívida.</p>\n      <Button type=\"button\" disabled={intent.busy || clienteOcupado || !disponivel || !!intent.erro || intent.recovery?.status === \"not_executed\" || (!intent.pendente && (loading || erroDados || clientes.length === 0 || contas.length === 0))} onClick={() => { if (!clienteOcupadoRef.current) return intent.enviar(novoPayloadGarantias139, payload => temGarantias139(payload) ? garantiasRpc139.criar.mutate(payload) : multimodalRpc.criar.mutate(payload)); }}>{intent.busy ? \"Conferindo...\" : intent.pendente ? \"Conferir/repetir a mesma intenção\" : \"Confirmar cadastro e desembolso\"}</Button>\n    </div>}\n  </section>;\n}\n",
    "occurrences": 1
  },
  {
    "find": "        reconsultar={() => clientesQ.refetch()}\n        onSelect={id => { if (intent.atual()) setCliente(String(id)); }}\n        onBusyChange={busy => { clienteOcupadoRef.current = busy; podeCriar.current = !busy && disponivel && !loading && !erroDados; setClienteOcupado(busy); }} />}\n      </div>\n      <div className=\"cp-loan140-card cp-loan140-terms\">\n      <fieldset disabled={intent.busy || loading || clienteOcupado} className=\"cp-loan140-fields cp-loan140-value-fields\">\n        <legend className=\"cp-loan140-legend\">Valores e pagamentos</legend>\n        <label className=\"cp-loan140-full\"><Label>Conta de Caixa (necessária)</Label><select aria-label=\"Conta própria de desembolso e recebimento\" className=\"w-full border p-2 rounded bg-background\" value={contaId} onChange={e => setConta(e.target.value)}><option value=\"\">Selecione</option>{contas.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select><span className=\"text-xs text-muted-foreground\">Conta da sua empresa para liberar o valor e receber as parcelas.</span></label>\n        <label><Label>Valor do empréstimo (R$)</Label><Input aria-label=\"Valor do empréstimo (R$)\" inputMode=\"decimal\" value={principal} onChange={e => setPrincipal(e.target.value)} placeholder=\"1000\" /><span className=\"text-xs text-muted-foreground\">Centavos são opcionais. Ex.: 1000 ou 1000,50.</span></label>\n        <label><Label>{modalidade === \"diario\" ? \"Taxa única (%)\" : modalidade === \"tabela_price\" ? \"Taxa mensal Price (%)\" : \"Taxa do período (%)\"}</Label><Input aria-label=\"Taxa de juros (%)\" inputMode=\"decimal\" value={taxa} onChange={e => setTaxa(e.target.value)} /></label>\n        <label><Label>Parcelas (1 a 60)</Label><Input aria-label=\"Número de parcelas\" type=\"number\" min={1} max={60} value={numero} onChange={e => setNumero(e.target.value)} /></label>\n        <label><Label>Primeiro pagamento</Label><Input aria-label=\"Primeiro vencimento\" type=\"date\" value={primeira} onChange={e => { vencimentoEditado.current = true; setPrimeira(e.target.value); }} /></label>\n        <details className=\"cp-loan140-details cp-loan140-full\">\n          <summary>Data do empréstimo e encargos por atraso</summary>\n          <div className=\"cp-loan140-detail-body\">\n          <label><Label>Data de início e desembolso</Label><Input aria-label=\"Data de início e desembolso\" type=\"date\" value={inicio} onChange={e => setInicio(e.target.value)} /></label>\n          <p className=\"mt-3 text-sm text-muted-foreground\">Multa {multa}% e mora {mora}% ao dia.</p>\n          <p className=\"my-3 text-xs text-muted-foreground\">Aplicados somente após o atraso virar o dia em Brasília. Não entram no total das parcelas em dia.</p>\n          <div className=\"cp-loan140-delay-fields\">\n            <label><Label>Multa após atraso (%)</Label><Input aria-label=\"Multa após atraso (%)\" inputMode=\"decimal\" value={multa} onChange={e => setMulta(e.target.value)} /></label>\n            <label><Label>Mora simples por dia após atraso (%)</Label><Input aria-label=\"Mora simples por dia após atraso (%)\" inputMode=\"decimal\" value={mora} onChange={e => setMora(e.target.value)} /></label>\n          </div>\n          </div>\n        </details>\n      </fieldset>\n      </div>\n      </div>\n      <details className=\"cp-loan140-details cp-loan140-guarantees\">\n        <summary>Adicionar garantias (opcional)</summary>\n        <div className=\"cp-loan140-detail-body\">\n      <GarantiasCampos139 value={garantias139} onChange={setGarantias139} disabled={intent.busy || loading || clienteOcupado || erroDados} />\n        </div>\n      </details>\n      {erroPrevia && <p role=\"alert\">{erroPrevia}</p>}\n      {previa && <section aria-label=\"Prévia do empréstimo\" className=\"cp-loan140-preview\">\n        <h3 className=\"cp-loan140-legend\">Confira o empréstimo</h3>\n        <dl className=\"cp-loan140-totals\">\n          <div><dt className=\"text-muted-foreground\">Valor emprestado</dt><dd className=\"font-semibold\">{moeda125(previa.valorPrincipal)}</dd></div>\n          <div><dt className=\"text-muted-foreground\">Juros do contrato</dt><dd className=\"font-semibold\">{moeda125(previa.jurosTotal)}</dd></div>\n          <div><dt className=\"text-muted-foreground\">Total a receber em dia</dt><dd className=\"font-semibold\">{moeda125(previa.totalContrato)}</dd></div>\n        </dl>\n        <p className=\"cp-loan140-installments\">{numero} parcela(s). Primeira parcela: {moeda125(previa.parcelas[0].valor)}. Última parcela: {moeda125(previa.parcelas[previa.parcelas.length - 1].valor)}.</p>\n        <p className=\"text-xs text-muted-foreground\">{nomes[modalidade]}. Os centavos são distribuídos entre as parcelas.</p>\n        <details className=\"cp-loan140-details\">\n          <summary>Ver parcelas e vencimentos</summary>\n          <div className=\"mt-3 max-h-64 overflow-auto\">\n            <table className=\"w-full text-left text-sm\"><caption className=\"sr-only\">Agenda das parcelas antes do cadastro</caption>\n              <thead><tr><th scope=\"col\" className=\"py-2\">Parcela</th><th scope=\"col\">Vencimento</th><th scope=\"col\" className=\"text-right\">Valor</th></tr></thead>\n",
    "replace": "        reconsultar={() => clientesQ.refetch()}\n        onSelect={id => { if (intent.atual()) setCliente(String(id)); }}\n        onBusyChange={busy => { clienteOcupadoRef.current = busy; podeCriar.current = !busy && disponivel && !loading && !erroDados; setClienteOcupado(busy); }} />}\n      <fieldset disabled={intent.busy || loading || clienteOcupado} className=\"grid gap-3 sm:grid-cols-2\">\n        <legend className=\"mb-3 font-medium\">2. Valores e vencimentos</legend>\n        <label className=\"sm:col-span-2\"><Label>Conta própria de desembolso e recebimento</Label><select aria-label=\"Conta própria de desembolso e recebimento\" className=\"w-full border p-2 rounded bg-background\" value={contaId} onChange={e => setConta(e.target.value)}><option value=\"\">Selecione</option>{contas.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select><span className=\"text-xs text-muted-foreground\">Escolha de qual conta sairá o valor emprestado.</span></label>\n        <label><Label>Valor do empréstimo (R$)</Label><Input aria-label=\"Valor do empréstimo (R$)\" inputMode=\"decimal\" value={principal} onChange={e => setPrincipal(e.target.value)} placeholder=\"1000\" /><span className=\"text-xs text-muted-foreground\">Centavos são opcionais. Ex.: 1000 ou 1000,50.</span></label>\n        <label><Label>{modalidade === \"diario\" ? \"Taxa única (%)\" : modalidade === \"tabela_price\" ? \"Taxa mensal Price (%)\" : \"Taxa do período (%)\"}</Label><Input aria-label=\"Taxa de juros (%)\" inputMode=\"decimal\" value={taxa} onChange={e => setTaxa(e.target.value)} /></label>\n        <label><Label>Número de parcelas (1 a 60)</Label><Input aria-label=\"Número de parcelas\" type=\"number\" min={1} max={60} value={numero} onChange={e => setNumero(e.target.value)} /></label>\n        <label><Label>Data de início e desembolso</Label><Input aria-label=\"Data de início e desembolso\" type=\"date\" value={inicio} onChange={e => setInicio(e.target.value)} /></label>\n        <label className=\"sm:col-span-2\"><Label>Primeiro vencimento</Label><Input aria-label=\"Primeiro vencimento\" type=\"date\" value={primeira} onChange={e => { vencimentoEditado.current = true; setPrimeira(e.target.value); }} /></label>\n        <details className=\"sm:col-span-2 rounded-lg border p-3\">\n          <summary className=\"cursor-pointer text-sm font-medium\">Opções de atraso — multa {multa}% e mora {mora}% ao dia</summary>\n          <p className=\"my-3 text-xs text-muted-foreground\">Aplicados somente após o atraso virar o dia em Brasília. Não entram no total das parcelas em dia.</p>\n          <div className=\"grid gap-3 sm:grid-cols-2\">\n            <label><Label>Multa após atraso (%)</Label><Input aria-label=\"Multa após atraso (%)\" inputMode=\"decimal\" value={multa} onChange={e => setMulta(e.target.value)} /></label>\n            <label><Label>Mora simples por dia após atraso (%)</Label><Input aria-label=\"Mora simples por dia após atraso (%)\" inputMode=\"decimal\" value={mora} onChange={e => setMora(e.target.value)} /></label>\n          </div>\n        </details>\n      </fieldset>\n      <GarantiasCampos139 value={garantias139} onChange={setGarantias139} disabled={intent.busy || loading || clienteOcupado || erroDados} />\n      {erroPrevia && <p role=\"alert\">{erroPrevia}</p>}\n      {previa && <section aria-label=\"Prévia do empréstimo\" className=\"space-y-3 rounded-lg bg-muted/40 p-4\">\n        <h3 className=\"font-semibold\">3. Confira antes de confirmar</h3>\n        <dl className=\"grid gap-3 text-sm sm:grid-cols-3\">\n          <div><dt className=\"text-muted-foreground\">Valor emprestado</dt><dd className=\"font-semibold\">{moeda125(previa.valorPrincipal)}</dd></div>\n          <div><dt className=\"text-muted-foreground\">Juros do contrato</dt><dd className=\"font-semibold\">{moeda125(previa.jurosTotal)}</dd></div>\n          <div><dt className=\"text-muted-foreground\">Total a receber em dia</dt><dd className=\"font-semibold\">{moeda125(previa.totalContrato)}</dd></div>\n        </dl>\n        <p className=\"text-sm\">{numero} parcela(s). Primeira parcela: {moeda125(previa.parcelas[0].valor)}. Última parcela: {moeda125(previa.parcelas[previa.parcelas.length - 1].valor)}.</p>\n        <p className=\"text-xs text-muted-foreground\">{nomes[modalidade]}. Os centavos são distribuídos entre as parcelas.</p>\n        <details>\n          <summary className=\"cursor-pointer text-sm font-medium\">Ver todas as parcelas e vencimentos</summary>\n          <div className=\"mt-3 max-h-64 overflow-auto\">\n            <table className=\"w-full text-left text-sm\"><caption className=\"sr-only\">Agenda das parcelas antes do cadastro</caption>\n              <thead><tr><th scope=\"col\" className=\"py-2\">Parcela</th><th scope=\"col\">Vencimento</th><th scope=\"col\" className=\"text-right\">Valor</th></tr></thead>\n",
    "occurrences": 1
  },
  {
    "find": "      {!intent.pendente.confirmacao && <Button type=\"button\" variant=\"outline\" disabled={intent.busy} onClick={intent.reconciliar}>Conferir intenção no servidor</Button>}\n      {(!!intent.pendente.confirmacao || intent.recovery?.status === \"not_executed\") && <Button type=\"button\" variant=\"outline\" disabled={intent.busy} onClick={corrigirGarantias139}>{intent.pendente.confirmacao ? \"Iniciar outro cadastro após confirmação\" : \"Corrigir após não execução comprovada\"}</Button>}\n    </div> : <>\n      <div className=\"cp-loan140-layout\">\n      <div className=\"cp-loan140-card cp-loan140-customer\">\n      <fieldset disabled={intent.busy || loading || clienteOcupado} className=\"cp-loan140-fields cp-loan140-client-fields\">\n        <legend className=\"cp-loan140-legend\">Cliente e modalidade</legend>\n        <label className=\"cp-loan140-modality\"><Label>Modalidade</Label><select aria-label=\"Modalidade e regra de juros\" className=\"w-full border p-2 rounded bg-background\" value={modalidade} onChange={e => setModalidade(e.target.value as ModalidadeMultimodal)}>{Object.entries(nomes).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select></label>\n        <ClienteEmprestimo133 key={user?.id} empresaId={user?.id ?? 0} clientes={clientes} value={clienteId} onChange={e => setCliente(e.target.value)} disabled={intent.busy || loading || erroDados || clienteOcupado} />\n      </fieldset>\n      {user && <ClienteNoEmprestimo125 key={user.id} userId={user.id} clienteId={clienteId} disabled={intent.busy || loading || erroDados}\n",
    "replace": "      {!intent.pendente.confirmacao && <Button type=\"button\" variant=\"outline\" disabled={intent.busy} onClick={intent.reconciliar}>Conferir intenção no servidor</Button>}\n      {(!!intent.pendente.confirmacao || intent.recovery?.status === \"not_executed\") && <Button type=\"button\" variant=\"outline\" disabled={intent.busy} onClick={corrigirGarantias139}>{intent.pendente.confirmacao ? \"Iniciar outro cadastro após confirmação\" : \"Corrigir após não execução comprovada\"}</Button>}\n    </div> : <>\n      <fieldset disabled={intent.busy || loading || clienteOcupado} className=\"grid gap-3 sm:grid-cols-2\">\n        <legend className=\"mb-3 font-medium\">1. Cliente e modalidade</legend>\n        <label><Label>Modalidade e regra de juros</Label><select aria-label=\"Modalidade e regra de juros\" className=\"w-full border p-2 rounded bg-background\" value={modalidade} onChange={e => setModalidade(e.target.value as ModalidadeMultimodal)}>{Object.entries(nomes).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select></label>\n        <ClienteEmprestimo133 key={user?.id} empresaId={user?.id ?? 0} clientes={clientes} value={clienteId} onChange={e => setCliente(e.target.value)} disabled={intent.busy || loading || erroDados || clienteOcupado} />\n      </fieldset>\n      {user && <ClienteNoEmprestimo125 key={user.id} userId={user.id} clienteId={clienteId} disabled={intent.busy || loading || erroDados}\n",
    "occurrences": 1
  },
  {
    "find": "    if (intent.encerrada()) setGarantias139(saved && !saved.confirmacao && temGarantias139(saved.payload) ? rascunhoGarantias139(saved.payload.garantias) : []);\n  }\n  if (!intent.pronta) return <p role=\"status\">Aguardando a sessão atual.</p>;\n  return <section className=\"cp-loan140-form\" aria-label=\"Dados do novo empréstimo\">\n    {loading && <p role=\"status\">Carregando dados próprios do cadastro...</p>}\n    {erroDados && <p role=\"alert\">Não foi possível carregar os dados. Nenhum cadastro foi gravado por essa consulta.</p>}\n    {!loading && !erroDados && !disponivel && <p role=\"alert\">O ciclo desta modalidade está indisponível. Atualize os dados antes de tentar; a operação não será convertida para outra modalidade.</p>}\n    <Button className=\"cp-loan140-refresh\" type=\"button\" variant=\"outline\" size=\"sm\" disabled={intent.busy || clienteOcupado} onClick={atualizar}>Atualizar dados</Button>\n    {intent.erro && <p role=\"alert\">{intent.erro}</p>}\n    {!loading && !erroDados && !intent.pendente && clientes.length === 0 && <p className=\"text-sm\">Você pode cadastrar seu primeiro cliente aqui, sem perder o preenchimento do empréstimo.</p>}\n    {!loading && !erroDados && !intent.pendente && contas.length === 0 && <p>Cadastre uma conta própria de Caixa antes do desembolso.</p>}\n    {intent.pendente ? <div className=\"cp-loan140-pending space-y-2\">\n      <p>Intenção preservada: <code>{intent.pendente.payload.idempotencyKey}</code></p>\n      <p>{nomes[intent.pendente.payload.modalidade]} — {intent.pendente.payload.numeroParcelas} parcelas.</p>\n      <p>{intent.pendente.confirmacao ? \"Confirmada. Não será enviado outro desembolso ao repetir.\" : \"Aguardando confirmação. Após timeout/reload será usado exatamente o UUID e payload original.\"}</p>\n",
    "replace": "    if (intent.encerrada()) setGarantias139(saved && !saved.confirmacao && temGarantias139(saved.payload) ? rascunhoGarantias139(saved.payload.garantias) : []);\n  }\n  if (!intent.pronta) return <p role=\"status\">Aguardando a sessão atual.</p>;\n  return <section className=\"space-y-4 rounded-lg border p-4 sm:p-6\">\n    <div>\n      <h2 className=\"text-lg font-semibold\">Novo empréstimo</h2>\n      <p className=\"text-sm text-muted-foreground\">Preencha os dados, confira as parcelas e confirme. Documentos são opcionais.</p>\n    </div>\n    {loading && <p role=\"status\">Carregando dados próprios do cadastro...</p>}\n    {erroDados && <p role=\"alert\">Não foi possível carregar os dados. Nenhum cadastro foi gravado por essa consulta.</p>}\n    {!loading && !erroDados && !disponivel && <p role=\"alert\">O ciclo desta modalidade está indisponível. Atualize os dados antes de tentar; a operação não será convertida para outra modalidade.</p>}\n    <Button type=\"button\" variant=\"outline\" size=\"sm\" disabled={intent.busy || clienteOcupado} onClick={atualizar}>Atualizar dados do cadastro</Button>\n    {intent.erro && <p role=\"alert\">{intent.erro}</p>}\n    {!loading && !erroDados && !intent.pendente && clientes.length === 0 && <p className=\"text-sm\">Você pode cadastrar seu primeiro cliente aqui, sem perder o preenchimento do empréstimo.</p>}\n    {!loading && !erroDados && !intent.pendente && contas.length === 0 && <p>Cadastre uma conta própria de Caixa antes do desembolso.</p>}\n    {intent.pendente ? <div className=\"space-y-2\">\n      <p>Intenção preservada: <code>{intent.pendente.payload.idempotencyKey}</code></p>\n      <p>{nomes[intent.pendente.payload.modalidade]} — {intent.pendente.payload.numeroParcelas} parcelas.</p>\n      <p>{intent.pendente.confirmacao ? \"Confirmada. Não será enviado outro desembolso ao repetir.\" : \"Aguardando confirmação. Após timeout/reload será usado exatamente o UUID e payload original.\"}</p>\n",
    "occurrences": 1
  },
  {
    "find": "import { GarantiasCampos139, normalizarRascunhoGarantias139, rascunhoGarantias139, type RascunhoGarantia139 } from './GarantiasCampos139';\nimport { garantiasRpc139 } from '@/lib/garantias139Rpc';\nimport { entradaCriacaoGarantias139Schema, temGarantias139, type EntradaCadastro139 } from '../../../shared/criacaoGarantias139';\nimport './emprestimo140.css';\n\nconst moeda125 = (valor: string) => { const [inteiro, centavos] = valor.split(\".\"); return `R$ ${inteiro.replace(/\\B(?=(\\d{3})+(?!\\d))/g, \".\")},${centavos}`; };\nconst data125 = (valor: string) => valor.split(\"-\").reverse().join(\"/\");\n",
    "replace": "import { GarantiasCampos139, normalizarRascunhoGarantias139, rascunhoGarantias139, type RascunhoGarantia139 } from './GarantiasCampos139';\nimport { garantiasRpc139 } from '@/lib/garantias139Rpc';\nimport { entradaCriacaoGarantias139Schema, temGarantias139, type EntradaCadastro139 } from '../../../shared/criacaoGarantias139';\n\nconst moeda125 = (valor: string) => { const [inteiro, centavos] = valor.split(\".\"); return `R$ ${inteiro.replace(/\\B(?=(\\d{3})+(?!\\d))/g, \".\")},${centavos}`; };\nconst data125 = (valor: string) => valor.split(\"-\").reverse().join(\"/\");\n",
    "occurrences": 1
  }
];
const novoInverses140: readonly UniqueInverse140[] = [
  {
    "find": "  if (!user) return <div className=\"space-y-4\"><p role={auth.isError ? 'alert' : 'status'}>Conferindo a sessão da sua empresa antes de abrir o cadastro.</p>{auth.isError && <Button variant=\"outline\" onClick={() => auth.refetch()}>Tentar novamente</Button>}</div>;\n  if (falhaStorage) return <div className=\"space-y-4\"><p role=\"alert\">Não foi possível conferir a intenção desta sessão. Preserve o histórico antes de iniciar outra operação.</p><Button variant=\"outline\" onClick={() => atualizarEscolha(v => v + 1)}>Tentar novamente</Button></div>;\n  if (suportado && mensalSalva && multimodalSalva && !escolha.current?.explicita) return <div className=\"space-y-4\"><p role=\"alert\">Há intenções em dois ciclos. Confira cada uma sem iniciar outra cobrança.</p>{(['mensal', 'multimodal'] as const).map(ciclo => <Button key={ciclo} variant=\"outline\" onClick={() => { escolha.current = { escopo, ciclo, explicita: true }; atualizarEscolha(v => v + 1); }}>Conferir intenção {ciclo === 'mensal' ? 'mensal anterior' : 'multimodal'}</Button>)}</div>;\n  return <div className=\"cp-loan140-page\">\n    <Button className=\"cp-loan140-back\" variant=\"outline\" onClick={() => setLocation('/contratos')}>Voltar aos contratos</Button>\n    <h1 className=\"cp-loan140-title\">Novo empréstimo</h1>\n    <p className=\"cp-loan140-intro\">Escolha o cliente, preencha os valores e confira antes de concluir.</p>\n    {auth.isFetching && <p role=\"status\">Conferindo a sessão sem apagar seu preenchimento...</p>}\n    {suportado && ampliado ? <>\n      {params.size > 0 && <p role=\"status\">A modalidade foi selecionada. Confira explicitamente cliente, conta, valores e datas; valores financeiros do atalho não foram importados.</p>}\n",
    "replace": "  if (!user) return <div className=\"space-y-4\"><p role={auth.isError ? 'alert' : 'status'}>Conferindo a sessão da sua empresa antes de abrir o cadastro.</p>{auth.isError && <Button variant=\"outline\" onClick={() => auth.refetch()}>Tentar novamente</Button>}</div>;\n  if (falhaStorage) return <div className=\"space-y-4\"><p role=\"alert\">Não foi possível conferir a intenção desta sessão. Preserve o histórico antes de iniciar outra operação.</p><Button variant=\"outline\" onClick={() => atualizarEscolha(v => v + 1)}>Tentar novamente</Button></div>;\n  if (suportado && mensalSalva && multimodalSalva && !escolha.current?.explicita) return <div className=\"space-y-4\"><p role=\"alert\">Há intenções em dois ciclos. Confira cada uma sem iniciar outra cobrança.</p>{(['mensal', 'multimodal'] as const).map(ciclo => <Button key={ciclo} variant=\"outline\" onClick={() => { escolha.current = { escopo, ciclo, explicita: true }; atualizarEscolha(v => v + 1); }}>Conferir intenção {ciclo === 'mensal' ? 'mensal anterior' : 'multimodal'}</Button>)}</div>;\n  return <div className=\"space-y-4 max-w-3xl\">\n    <Button variant=\"outline\" onClick={() => setLocation('/contratos')}>Voltar aos contratos</Button>\n    <h1 className=\"text-2xl font-semibold\">Novo empréstimo</h1>\n    <p>Cadastre o empréstimo com o cliente e a conta da sua empresa. O desembolso e as parcelas são registrados juntos após a confirmação.</p>\n    {auth.isFetching && <p role=\"status\">Conferindo a sessão sem apagar seu preenchimento...</p>}\n    {suportado && ampliado ? <>\n      {params.size > 0 && <p role=\"status\">A modalidade foi selecionada. Confira explicitamente cliente, conta, valores e datas; valores financeiros do atalho não foram importados.</p>}\n",
    "occurrences": 1
  }
];
const clienteInverses140: readonly ByteInverse140[] = [
  {
    "final_byte_offset": 14,
    "final_byte_length": 38,
    "final_text": "import \"@/components/cliente140.css\";\n",
    "restore_base_text": "",
    "context_before": "'use client';\n",
    "context_after": "import { useTranslation } from 'react-i18next';\nimport { textoSeguroParaPlanilha } from \"@/lib/spreadsheetSafety\";\nimport { useState, useRef, useLayoutEffect } from \"react\";\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 26278,
    "final_byte_length": 102,
    "final_text": "      <DialogContent className=\"cp-client140\">\n        <DialogHeader className=\"cp-client140-header\">\n",
    "restore_base_text": "      <DialogContent className=\"max-w-lg max-h-[90vh] overflow-hidden flex flex-col p-0\">\n        <DialogHeader className=\"px-6 pt-6 pb-0\">\n",
    "context_before": "\n  return (\n    <Dialog open={open} onOpenChange={(o) => !o && fecharModal125()}>\n",
    "context_after": "          <DialogTitle>{isEdit ? t('clients.editClient') : t('clients.newClient')}</DialogTitle>\n          <p className=\"cp-client140-intro text-muted-foreground\">Nome e contato primeiro. Complete o restante quando precisar.</p>\n        </DialogHeader>\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 26477,
    "final_byte_length": 132,
    "final_text": "          <p className=\"cp-client140-intro text-muted-foreground\">Nome e contato primeiro. Complete o restante quando precisar.</p>\n",
    "restore_base_text": "",
    "context_before": "      <DialogContent className=\"cp-client140\">\n        <DialogHeader className=\"cp-client140-header\">\n          <DialogTitle>{isEdit ? t('clients.editClient') : t('clients.newClient')}</DialogTitle>\n",
    "context_after": "        </DialogHeader>\n\n        {!snapshotVisivel125 ? (\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 27136,
    "final_byte_length": 44,
    "final_text": "        <div className=\"cp-client140-tabs\">\n",
    "restore_base_text": "        <div className=\"flex border-b border-border mx-6 mt-4\">\n",
    "context_before": "          </div>\n        ) : <>\n        {/* Abas */}\n",
    "context_after": "          {([\"dados\", \"endereco\", \"documentos\"] as const).map((a) => (\n            <button\n              key={a}\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 27362,
    "final_byte_length": 212,
    "final_text": "              className={`cp-client140-tab transition-colors ${aba === a ? \"cp-client140-tab-active\" : \"text-muted-foreground hover:text-foreground\"}`}\n              aria-current={aba === a ? \"page\" : undefined}\n",
    "restore_base_text": "              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${aba === a ? \"border-green-500 text-green-500\" : \"border-transparent text-muted-foreground hover:text-foreground\"}`}\n",
    "context_before": "            <button\n              key={a}\n              onClick={() => { if (geracaoValida125()) setAba(a); }}\n",
    "context_after": "            >\n              {a === \"dados\" && <User className=\"h-3.5 w-3.5\" />}\n              {a === \"endereco\" && <MapPin className=\"h-3.5 w-3.5\" />}\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 27800,
    "final_byte_length": 97,
    "final_text": "              {a === \"dados\" ? \"Dados\" : a === \"endereco\" ? t('clients.address') : \"Documentos\"}\n",
    "restore_base_text": "              {a === \"dados\" ? \"Dados Pessoais\" : a === \"endereco\" ? t('clients.address') : \"Documentos\"}\n",
    "context_before": "              {a === \"dados\" && <User className=\"h-3.5 w-3.5\" />}\n              {a === \"endereco\" && <MapPin className=\"h-3.5 w-3.5\" />}\n              {a === \"documentos\" && <FileText className=\"h-3.5 w-3.5\" />}\n",
    "context_after": "            </button>\n          ))}\n        </div>\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 27975,
    "final_byte_length": 215,
    "final_text": "        <div className=\"cp-client140-body space-y-4\">\n          <p className=\"text-sm text-muted-foreground\">Só o nome é obrigatório. Endereço e documentos são opcionais. Você pode salvar em qualquer aba.</p>\n",
    "restore_base_text": "        <div className=\"flex-1 overflow-y-auto min-h-0 px-6 py-4 space-y-4\">\n          <p className=\"text-xs text-muted-foreground\">Você pode concluir em qualquer aba. Endereço e documentos são opcionais.</p>\n",
    "context_before": "        </div>\n\n        {/* Conteúdo */}\n",
    "context_after": "          {resultadoNaoConfirmado ? <ObservacaoDisponibilidade109 tipo=\"operacao\" compacta /> : documentosNaoInterpretaveis ? <ObservacaoDisponibilidade109 tipo=\"arquivo\" compacta /> : null}\n          {(isPending || uploadingFoto || uploadingDoc || resultadoNaoConfirmado) && (\n            <p className=\"text-xs text-muted-foreground\" role=\"status\">Aguarde a resposta ou confira o cadastro e os anexos por leitura antes de repetir. O resultado pode não estar confirmado; este aviso não autoriza reenvio.</p>\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 30259,
    "final_byte_length": 166,
    "final_text": "              <section className=\"cp-client140-essential\" aria-label=\"Nome e contato\">\n                <h3 className=\"cp-client140-section-title\">Nome e contato</h3>\n",
    "restore_base_text": "              {/* Avatar */}\n              <div className=\"flex flex-col items-center gap-2\">\n                <div className=\"relative\">\n                  {fotoPreview ? (\n                    <img src={fotoPreview} alt=\"Avatar\" className=\"h-20 w-20 rounded-full object-cover border-2 border-border\" />\n                  ) : (\n                    <div className={`h-20 w-20 rounded-full ${avatarColor} flex items-center justify-center`}>\n                      <span className=\"text-white font-bold text-2xl\">{initials}</span>\n                    </div>\n                  )}\n                  {uploadingFoto && (\n                    <div className=\"absolute inset-0 rounded-full bg-black/50 flex items-center justify-center\">\n                      <div className=\"h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin\" />\n                    </div>\n                  )}\n                </div>\n                <p className=\"text-xs text-muted-foreground\">{t('clientes.avatarAuto')}</p>\n                <Button variant=\"outline\" size=\"sm\" className=\"gap-2\" onClick={() => { if (podeEditar125()) fotoInputRef.current?.click(); }} disabled={uploadingFoto || formularioBloqueado125}>\n                  <Camera className=\"h-3.5 w-3.5\" />\n                  {fotoUrl ? \"Trocar foto\" : \"Adicionar foto\"}\n                </Button>\n                <p className=\"text-xs text-muted-foreground\">A foto é enviada ao selecioná-la; aguarde o upload e confirme o vínculo ao concluir. Upload e vínculo ao cadastro são etapas distintas.</p>\n                <input ref={fotoInputRef} type=\"file\" accept=\"image/*\" className=\"hidden\" onChange={e => e.target.files?.[0] && handleFotoChange(e.target.files[0])} />\n              </div>\n\n",
    "context_before": "          {/* ─── ABA DADOS PESSOAIS ─── */}\n          {aba === \"dados\" && (\n            <>\n",
    "context_after": "              {/* Nome */}\n              <div>\n                <Label>{t('clientes.fullNameRequired')}</Label>\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 30699,
    "final_byte_length": 867,
    "final_text": "              {/* Email / Telefone */}\n              <div className=\"cp-client140-grid\">\n                <div>\n                  <Label className=\"text-xs\">{t('clientes.phoneWithDDD')}</Label>\n                  <Input placeholder=\"(00) 00000-0000\" value={telefone} onChange={e => alterarCampo125(setTelefone, maskPhone(e.target.value))} className=\"mt-1\" />\n                  <p className=\"text-xs text-muted-foreground mt-0.5\">{t('clientes.includeDDD')}</p>\n                </div>\n                <div>\n                  <Label className=\"text-xs\">{t('common.email')}</Label>\n                  <Input placeholder=\"cliente@email.com\" value={email} onChange={e => alterarCampo125(setEmail, e.target.value)} className=\"mt-1\" />\n                </div>\n              </div>\n\n              {/* Identificação opcional */}\n              <div className=\"cp-client140-grid\">\n",
    "restore_base_text": "              {/* CPF / CNPJ / RG */}\n              <div className=\"grid grid-cols-3 gap-3\">\n",
    "context_before": "                <Input placeholder=\"Nome completo\" value={nome} onChange={e => alterarCampo125(setNome, e.target.value)} className=\"mt-1\" />\n              </div>\n\n",
    "context_after": "                <div>\n                  <Label className=\"text-xs\">CPF</Label>\n                  <Input placeholder=\"000.000.000-00\" value={cpf} onChange={e => alterarCampo125(setCpf, maskCPF(e.target.value))} className=\"mt-1\" />\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 32080,
    "final_byte_length": 249,
    "final_text": "              </div>\n\n              </section>\n\n              <details className=\"cp-client140-optional\">\n                <summary>Dados adicionais e foto · opcionais</summary>\n                <div className=\"cp-client140-optional-body space-y-4\">\n",
    "restore_base_text": "",
    "context_before": "                  <Label className=\"text-xs\">CNPJ</Label>\n                  <Input placeholder=\"00.000.000/0000-00\" value={cnpj} onChange={e => alterarCampo125(setCnpj, maskCNPJ(e.target.value))} className=\"mt-1\" />\n                </div>\n",
    "context_after": "                <div>\n                  <Label className=\"text-xs\">RG</Label>\n                  <Input placeholder=\"00.000.000-0\" value={rg} onChange={e => alterarCampo125(setRg, maskRG(e.target.value))} className=\"mt-1\" />\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 32576,
    "final_byte_length": 0,
    "final_text": "",
    "restore_base_text": "              </div>\n\n              {/* Email / Telefone */}\n              <div className=\"grid grid-cols-2 gap-3\">\n                <div>\n                  <Label className=\"text-xs\">{t('common.email')}</Label>\n                  <Input placeholder=\"cliente@email.com\" value={email} onChange={e => alterarCampo125(setEmail, e.target.value)} className=\"mt-1\" />\n                </div>\n                <div>\n                  <Label className=\"text-xs\">{t('clientes.phoneWithDDD')}</Label>\n                  <Input placeholder=\"(00) 00000-0000\" value={telefone} onChange={e => alterarCampo125(setTelefone, maskPhone(e.target.value))} className=\"mt-1\" />\n                  <p className=\"text-xs text-muted-foreground mt-0.5\">{t('clientes.includeDDD')}</p>\n                </div>\n              </div>\n\n",
    "context_before": "                  <Label className=\"text-xs\">RG</Label>\n                  <Input placeholder=\"00.000.000-0\" value={rg} onChange={e => alterarCampo125(setRg, maskRG(e.target.value))} className=\"mt-1\" />\n                </div>\n",
    "context_after": "              {/* Instagram / Facebook */}\n              <div className=\"grid grid-cols-2 gap-3\">\n                <div>\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 35887,
    "final_byte_length": 1748,
    "final_text": "              {/* Avatar */}\n              <div className=\"cp-client140-photo flex flex-col items-center gap-2\">\n                <div className=\"relative\">\n                  {fotoPreview ? (\n                    <img src={fotoPreview} alt=\"Avatar\" className=\"h-20 w-20 rounded-full object-cover border-2 border-border\" />\n                  ) : (\n                    <div className={`h-20 w-20 rounded-full ${avatarColor} flex items-center justify-center`}>\n                      <span className=\"text-white font-bold text-2xl\">{initials}</span>\n                    </div>\n                  )}\n                  {uploadingFoto && (\n                    <div className=\"absolute inset-0 rounded-full bg-black/50 flex items-center justify-center\">\n                      <div className=\"h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin\" />\n                    </div>\n                  )}\n                </div>\n                <p className=\"text-xs text-muted-foreground\">{t('clientes.avatarAuto')}</p>\n                <Button variant=\"outline\" size=\"sm\" className=\"gap-2\" onClick={() => { if (podeEditar125()) fotoInputRef.current?.click(); }} disabled={uploadingFoto || formularioBloqueado125}>\n                  <Camera className=\"h-3.5 w-3.5\" />\n                  {fotoUrl ? \"Trocar foto\" : \"Adicionar foto\"}\n                </Button>\n                <p className=\"text-xs text-muted-foreground\">A foto é opcional. Aguarde o envio e salve o cadastro para vinculá-la ao cliente.</p>\n                <input ref={fotoInputRef} type=\"file\" accept=\"image/*\" className=\"hidden\" onChange={e => e.target.files?.[0] && handleFotoChange(e.target.files[0])} />\n              </div>\n\n                </div>\n              </details>\n",
    "restore_base_text": "",
    "context_before": "                <Label className=\"text-xs\">{t('common.notes')}</Label>\n                <Textarea placeholder=\"Notas sobre o cliente...\" value={observacoes} onChange={e => alterarCampo125(setObservacoes, e.target.value)} className=\"mt-1 resize-none\" rows={3} />\n              </div>\n",
    "context_after": "            </>\n          )}\n\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 37767,
    "final_byte_length": 263,
    "final_text": "              <div>\n                <h3 className=\"cp-client140-section-title\">Endereço · opcional</h3>\n                <p className=\"mt-1 text-sm text-muted-foreground\">Preencha se precisar. Você pode salvar sem informar o endereço.</p>\n              </div>\n",
    "restore_base_text": "",
    "context_before": "          {/* ─── ABA ENDEREÇO ─── */}\n          {aba === \"endereco\" && (\n            <>\n",
    "context_after": "              <div>\n                <Label className=\"text-xs\">CEP</Label>\n                <div className=\"flex gap-2 mt-1\">\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 39991,
    "final_byte_length": 73,
    "final_text": "                  <Label className=\"text-xs\">{t('clients.city')}</Label>\n",
    "restore_base_text": "                  <Label className=\"text-xs\">{t('common.address')}</Label>\n",
    "context_before": "                  <Input placeholder=\"Bairro\" value={bairro} onChange={e => alterarCampo125(setBairro, e.target.value)} className=\"mt-1\" />\n                </div>\n                <div>\n",
    "context_after": "                  <Input placeholder={t('clients.city')} value={cidade} onChange={e => alterarCampo125(setCidade, e.target.value)} className=\"mt-1\" />\n                </div>\n                <div>\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 40678,
    "final_byte_length": 328,
    "final_text": "              <h3 className=\"cp-client140-section-title\">Documentos · opcionais</h3>\n              <p className=\"text-sm text-muted-foreground\">Salve sem anexos, se preferir. Os arquivos são vinculados após salvar o cadastro. O total confirmado pode ser menor que o selecionado; confira a lista antes de repetir o envio.</p>\n",
    "restore_base_text": "              <p className=\"text-xs text-muted-foreground\">Documentos são opcionais. Você pode concluir o cadastro sem anexar arquivos e sem percorrer todas as abas.</p>\n              <p className=\"text-xs text-muted-foreground\">Os anexos selecionados só são vinculados ao cadastro após a confirmação de Concluir. O total confirmado pode ser menor que o selecionado; confira os arquivos listados antes de repetir.</p>\n",
    "context_before": "          {/* ─── ABA DOCUMENTOS ─── */}\n          {aba === \"documentos\" && (\n            <>\n",
    "context_after": "              <div>\n                <Label className=\"text-xs\">{t('clientes.docDescription')}</Label>\n                <Input\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 42057,
    "final_byte_length": 75,
    "final_text": "                  className=\"w-full gap-2 border-0 py-6 whitespace-normal\"\n",
    "restore_base_text": "                  className=\"w-full gap-2 border-0 py-6\"\n",
    "context_before": "              >\n                <Button\n                  variant=\"outline\"\n",
    "context_after": "                  onClick={() => { if (podeEditar125() && !documentosNaoInterpretaveis) fileInputRef.current?.click(); }}\n                  disabled={uploadingDoc || documentosNaoInterpretaveis || formularioBloqueado125}\n                >\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 43469,
    "final_byte_length": 88,
    "final_text": "                No computador, você também pode arrastar arquivos para a área acima.\n",
    "restore_base_text": "                Dica (PC): você também pode arrastar e soltar arquivos aqui dentro para anexar.\n",
    "context_before": "                Aceita: imagens, PDF, Word, Excel. Você pode selecionar múltiplos arquivos.\n              </p>\n              <div className=\"border border-dashed border-border rounded-lg p-3 text-xs text-muted-foreground text-center\">\n",
    "context_after": "              </div>\n\n              {/* Documentos salvos */}\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 43683,
    "final_byte_length": 119,
    "final_text": "                  <p className=\"text-sm font-semibold mb-2\">Arquivos para vincular ao salvar ({documentos.length})</p>\n",
    "restore_base_text": "                  <p className=\"text-sm font-semibold mb-2\">Documentos selecionados para vincular ao concluir ({documentos.length})</p>\n",
    "context_before": "              {/* Documentos salvos */}\n              {documentos.length > 0 && (\n                <div>\n",
    "context_after": "                  <div className=\"space-y-2\">\n                    {documentos.map((doc, idx) => (\n                      <div key={idx} className=\"flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border\">\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 44665,
    "final_byte_length": 254,
    "final_text": "                          <Button variant=\"ghost\" size=\"sm\" className=\"cp-client140-document-action h-8 w-8 p-0\" asChild>\n                            <a href={doc.url} target=\"_blank\" rel=\"noopener noreferrer\" download aria-label={`Baixar ${doc.nome}`}>\n",
    "restore_base_text": "                          <Button variant=\"ghost\" size=\"sm\" className=\"h-8 w-8 p-0\" asChild>\n                            <a href={doc.url} target=\"_blank\" rel=\"noopener noreferrer\" download>\n",
    "context_before": "                          </p>\n                        </div>\n                        <div className=\"flex gap-1\">\n",
    "context_after": "                              <Download className=\"h-4 w-4\" />\n                            </a>\n                          </Button>\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 45167,
    "final_byte_length": 185,
    "final_text": "                            className=\"cp-client140-document-action h-8 w-8 p-0 text-destructive hover:bg-destructive/10\"\n                            aria-label={`Remover ${doc.nome}`}\n",
    "restore_base_text": "                            className=\"h-8 w-8 p-0 text-destructive hover:bg-destructive/10\"\n",
    "context_before": "                          <Button\n                            variant=\"ghost\"\n                            size=\"sm\"\n",
    "context_after": "                            onClick={() => removerDocumento(idx)}\n                            disabled={uploadingDoc || documentosNaoInterpretaveis || formularioBloqueado125}\n                          >\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 45889,
    "final_byte_length": 95,
    "final_text": "        <div className=\"cp-client140-footer\">\n          <div className=\"cp-client140-actions\">\n",
    "restore_base_text": "        <div className=\"shrink-0 flex items-center justify-between px-6 py-4 border-t border-border\">\n",
    "context_before": "        </div>\n\n        {/* Footer */}\n",
    "context_after": "          {aba !== \"dados\" ? (\n            <Button variant=\"outline\" onClick={() => { if (geracaoValida125()) setAba(aba === \"documentos\" ? \"endereco\" : \"dados\"); }}>\n              ← Voltar\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 46320,
    "final_byte_length": 204,
    "final_text": "          {aba !== \"dados\" && (\n            <Button variant=\"outline\" onClick={fecharModal125}>{t('common.cancel')}</Button>\n          )}\n          </div>\n          <div className=\"cp-client140-actions\">\n",
    "restore_base_text": "          <div className=\"flex gap-2\">\n",
    "context_before": "          ) : (\n            <Button variant=\"outline\" onClick={fecharModal125}>{t('common.cancel')}</Button>\n          )}\n",
    "context_after": "            {aba !== \"documentos\" && (\n              <Button variant=\"outline\" onClick={() => { if (geracaoValida125()) setAba(aba === \"dados\" ? \"endereco\" : \"documentos\"); }}>\n                {aba === \"dados\" ? \"Endereço →\" : \"Documentos →\"}\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 46701,
    "final_byte_length": 71,
    "final_text": "                {aba === \"dados\" ? \"Endereço →\" : \"Documentos →\"}\n",
    "restore_base_text": "                Próximo →\n",
    "context_before": "          <div className=\"cp-client140-actions\">\n            {aba !== \"documentos\" && (\n              <Button variant=\"outline\" onClick={() => { if (geracaoValida125()) setAba(aba === \"dados\" ? \"endereco\" : \"documentos\"); }}>\n",
    "context_after": "              </Button>\n            )}\n            <Button className=\"cp-client140-submit\" onClick={handleSalvar} disabled={formularioBloqueado125 || uploadingDoc || uploadingFoto}>\n",
    "selector_occurrences_in_final": 1
  },
  {
    "final_byte_offset": 46811,
    "final_byte_length": 245,
    "final_text": "            <Button className=\"cp-client140-submit\" onClick={handleSalvar} disabled={formularioBloqueado125 || uploadingDoc || uploadingFoto}>\n              {isPending ? t('common.saving') : isEdit ? \"Salvar alterações\" : \"Cadastrar cliente\"}\n",
    "restore_base_text": "            <Button className=\"bg-green-600 hover:bg-green-700\" onClick={handleSalvar} disabled={formularioBloqueado125 || uploadingDoc || uploadingFoto}>\n              {isPending ? t('common.saving') : t('clients.conclude')}\n",
    "context_before": "                {aba === \"dados\" ? \"Endereço →\" : \"Documentos →\"}\n              </Button>\n            )}\n",
    "context_after": "            </Button>\n          </div>\n        </div>\n",
    "selector_occurrences_in_final": 1
  }
];

function count140(source: string, needle: string): number {
  assert.ok(needle.length > 0, 'Inversa exige seletor não vazio');
  let count = 0, at = 0;
  for (;;) {
    const next = source.indexOf(needle, at);
    if (next < 0) return count;
    count++; at = next + 1; // Inclui ocorrências sobrepostas.
  }
}
function sourceGuard140(source: string, expected: string, label: string): void {
  assert.equal(typeof source, 'string', `${label}: fonte deve ser string UTF-8`);
  assert.equal(Buffer.from(source, 'utf8').toString('utf8'), source, `${label}: Unicode não reversível`);
  assert.equal(sha256140(source), expected, `${label}: SHA-256 da fonte final divergiu`);
}
function unique140(source: string, inverses: readonly UniqueInverse140[], finalHash: string, baseHash: string, label: string): string {
  sourceGuard140(source, finalHash, label);
  let restored = source;
  // A ordem é a de execução do manifesto; não ordenar nem aplicar em paralelo.
  for (const [index, inverse] of inverses.entries()) {
    assert.equal(inverse.occurrences, 1, `${label}[${index}]: contrato replace_unique`);
    assert.equal(count140(restored, inverse.find), 1, `${label}[${index}]: alvo exato e único`);
    const at = restored.indexOf(inverse.find);
    restored = restored.slice(0, at) + inverse.replace + restored.slice(at + inverse.find.length);
  }
  assert.equal(sha256140(restored), baseHash, `${label}: restauração integral divergente`);
  return restored;
}
export function stripLoan140(source: string): string {
  return unique140(source, loanInverses140, hashes140.loan.final, hashes140.loan.base, 'loan140');
}
export function stripNovoContrato140(source: string): string {
  return unique140(source, novoInverses140, hashes140.novo.final, hashes140.novo.base, 'novo140');
}
export function stripCliente140(source: string): string {
  sourceGuard140(source, hashes140.cliente.final, 'cliente140');
  const original = Buffer.from(source, 'utf8');
  const ordered = [...clienteInverses140].sort((a, b) => b.final_byte_offset - a.final_byte_offset);
  // Os contextos se sobrepõem: validar TODOS contra a fonte final intacta antes de adotar qualquer inversa.
  for (const [index, inverse] of ordered.entries()) {
    const at = inverse.final_byte_offset, length = inverse.final_byte_length;
    const before = Buffer.from(inverse.context_before, 'utf8');
    const target = Buffer.from(inverse.final_text, 'utf8');
    const after = Buffer.from(inverse.context_after, 'utf8');
    assert.ok(Number.isSafeInteger(at) && at >= before.length, `cliente140[${index}]: offset inválido`);
    assert.equal(target.length, length, `cliente140[${index}]: comprimento UTF-8`);
    assert.ok(at + length + after.length <= original.length, `cliente140[${index}]: limites da fonte`);
    assert.ok(original.subarray(at, at + length).equals(target), `cliente140[${index}]: alvo exato no offset`);
    assert.ok(original.subarray(at - before.length, at).equals(before), `cliente140[${index}]: contexto anterior`);
    assert.ok(original.subarray(at + length, at + length + after.length).equals(after), `cliente140[${index}]: contexto posterior`);
    const selector = inverse.context_before + inverse.final_text + inverse.context_after;
    assert.equal(inverse.selector_occurrences_in_final, 1, `cliente140[${index}]: contrato de unicidade`);
    assert.equal(count140(source, selector), 1, `cliente140[${index}]: contexto completo único`);
    assert.equal(Buffer.byteLength(source.slice(0, source.indexOf(selector)), 'utf8'), at - before.length,
      `cliente140[${index}]: localização UTF-8 do contexto`);
    const lower = ordered[index + 1];
    if (lower) assert.ok(lower.final_byte_offset + lower.final_byte_length <= at, `cliente140[${index}]: alvos sobrepostos`);
  }
  let restored = original;
  for (const inverse of ordered) {
    const at = inverse.final_byte_offset, end = at + inverse.final_byte_length;
    assert.ok(restored.subarray(at, end).equals(Buffer.from(inverse.final_text, 'utf8')), 'cliente140: alvo mudou durante inversão');
    restored = Buffer.concat([restored.subarray(0, at), Buffer.from(inverse.restore_base_text, 'utf8'), restored.subarray(end)]);
  }
  assert.equal(sha256140(restored), hashes140.cliente.base, 'cliente140: restauração integral divergente');
  const result = restored.toString('utf8');
  assert.ok(Buffer.from(result, 'utf8').equals(restored), 'cliente140: bytes restaurados devem ser UTF-8 reversível');
  return result;
}
