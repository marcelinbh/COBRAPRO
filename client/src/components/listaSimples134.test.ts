// @vitest-environment node
// Fixtures inteiramente fictícias: snapshot forjado para testar apresentação, não cálculo.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import { code, compile, Hooks, nodes, source, text, treeNodes } from '../lib/r1BoundaryHarness';
import * as controles67 from '../lib/emprestimosListaControles67';
import * as obrigacoes51 from '../lib/obrigacoes51Apresentacao';
import { badgeContrato } from '../lib/statusEmprestimoBadge';
import { rotaAcaoListaEmprestimo62 } from '../lib/acoesListaEmprestimo62';
import { conteudoAjuda121, rotuloModalidade121 } from '../lib/conteudoAjuda121';
import { AVISO_LISTA_INCOMPLETA, type EmprestimoValidadoLista, type ListaSeguraEmprestimos, type ResumoParcelasLista63 } from '../../../shared/emprestimosListaSegura';

vi.mock('react-i18next', () => ({ useTranslation: () => ({
  i18n: { language: 'pt-BR' }, t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
}) }));
// Fronteiras exclusivamente visuais: nenhum serializador, download, conexão ou RPC.
vi.mock('./ExportarLista66', async () => {
  const react = await import('react');
  return { ExportarLista66: (props: { disabled?: boolean }) => react.createElement('section',
    { 'data-testid': 'exportar66-visual134', 'aria-disabled': !!props.disabled },
    react.createElement('button', { type: 'button', disabled: !!props.disabled }, 'Exportador visual fictício134')) };
});
vi.mock('./ObservacaoDisponibilidade109', async () => {
  const react = await import('react');
  return { ObservacaoDisponibilidade109: ({ tipo }: { tipo: string }) => react.createElement('aside',
    { 'data-testid': 'observacao109-visual134' }, `Observação fictícia ${tipo}`) };
});
import { EmprestimosListaSegura, candidatoCobranca64 } from './EmprestimosListaSegura';
import { ExportarLista66 } from './ExportarLista66';
import { ObservacaoDisponibilidade109 } from './ObservacaoDisponibilidade109';

type Props134 = Parameters<typeof EmprestimosListaSegura>[0];
type LoteProps134 = Parameters<NonNullable<Props134['renderCobranca']>>[0];
type EtiquetasProps134 = Parameters<NonNullable<Props134['renderEtiquetas']>>[0];
type Change134 = { old: string; new: string };
const FILES134 = ['client/src/components/EmprestimosListaSegura.tsx', 'client/src/components/EmprestimosListaSeguraFallback.tsx'] as const;
// Manifesto autocontido; a base imutável é lida do Git local, nunca da cópia principal.
const manifest134 = {
  "baseline": "9a9d2e5d9b2f29ceb8c1ced4ec31b2f12b075174",
  "changes": {
    "client/src/components/EmprestimosListaSegura.tsx": [
      {
        "old": "          <div aria-label={`Valores validados do empréstimo ${item.id}`} className=\"my-4 grid min-w-0 gap-2 sm:grid-cols-3\">\n            <p className=\"min-w-0 break-words rounded-lg bg-muted/40 p-3 text-sm leading-relaxed tabular-nums\">Capital histórico: <strong className=\"block text-base text-foreground\">{moeda(item.capital)}</strong></p>\n            <p className=\"min-w-0 break-words rounded-lg bg-primary/5 p-3 text-sm leading-relaxed tabular-nums\">A receber: <strong className=\"block text-base text-foreground\">{moeda(item.totalReceber)}</strong></p>\n            <p className=\"min-w-0 break-words rounded-lg bg-muted/40 p-3 text-sm leading-relaxed tabular-nums\">Recebido: <strong className=\"block text-base text-foreground\">{moeda(item.totalPago)}</strong></p>\n          </div>\n          <div aria-label={`Resumo de parcelas do empréstimo ${item.id}`} className=\"rounded-lg border border-border p-3\">",
        "new": "          <div aria-label={`Valores validados do empréstimo ${item.id}`} className=\"my-4 min-w-0 space-y-3\">\n            <p className=\"min-w-0 break-words rounded-xl border border-border bg-muted/40 p-4 text-sm leading-relaxed tabular-nums\">A receber: <strong className=\"mt-1 block break-words text-3xl font-semibold tracking-tight text-foreground\">{moeda(item.totalReceber)}</strong></p>\n            <div className=\"grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2\">\n              <p className=\"min-w-0 break-words text-sm leading-relaxed tabular-nums\">Capital histórico: <strong className=\"mt-1 block text-base text-foreground\">{moeda(item.capital)}</strong></p>\n              <p className=\"min-w-0 break-words text-sm leading-relaxed tabular-nums\">Recebido: <strong className=\"mt-1 block text-base text-foreground\">{moeda(item.totalPago)}</strong></p>\n            </div>\n          </div>\n          <div aria-label={`Próximo vencimento do empréstimo ${item.id}`} className=\"mb-4 rounded-lg border border-border bg-background p-3 text-sm text-foreground\">\n            <p className=\"font-medium\">Próximo vencimento registrado: {item.resumoParcelas ? item.resumoParcelas.proximoVencimento === null ? <span className=\"font-normal text-muted-foreground\">Sem parcela em aberto para vencimento.</span> : <time className=\"font-semibold tabular-nums\" dateTime={item.resumoParcelas.proximoVencimento}>{dataCivil(item.resumoParcelas.proximoVencimento)}</time> : <span className=\"font-normal text-muted-foreground\">Vencimento não confirmado nesta leitura.</span>}</p>\n            {item.resumoParcelas && <p className=\"mt-1 text-xs text-muted-foreground\">Referência da consulta: <time dateTime={item.resumoParcelas.dataReferencia}>{dataCivil(item.resumoParcelas.dataReferencia)}</time></p>}\n          </div>\n          <details className=\"rounded-lg border border-border p-3\">\n            <summary className=\"min-h-11 cursor-pointer text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring\">Parcelas e detalhes do contrato #{item.id}</summary>\n          <div aria-label={`Resumo de parcelas do empréstimo ${item.id}`} className=\"mt-2\">"
      },
      {
        "old": "              <div className=\"mt-3 border-t border-border pt-3 text-sm\">\n                <p className=\"font-medium\">Próximo vencimento registrado: {item.resumoParcelas.proximoVencimento === null ? <span className=\"font-normal text-muted-foreground\">Sem parcela em aberto para vencimento.</span> : <time dateTime={item.resumoParcelas.proximoVencimento}>{dataCivil(item.resumoParcelas.proximoVencimento)}</time>}</p>\n                <p className=\"mt-1 text-xs text-muted-foreground\">Referência da consulta: <time dateTime={item.resumoParcelas.dataReferencia}>{dataCivil(item.resumoParcelas.dataReferencia)}</time></p>\n                {item.resumoParcelas.arquivadas > 0 && <p className=\"mt-1 text-xs text-muted-foreground\">Arquivo é um atributo separado: não representa pagamento ou cancelamento.</p>}\n              </div>",
        "new": "              <div className=\"mt-3 border-t border-border pt-3 text-sm\">\n                {item.resumoParcelas.arquivadas > 0 && <p className=\"mt-1 text-xs text-muted-foreground\">Arquivo é um atributo separado: não representa pagamento ou cancelamento.</p>}\n              </div>"
      },
      {
        "old": "            <p className=\"text-xs text-muted-foreground\">{REFERENCIA51}</p>\n          </div>\n          <footer",
        "new": "            <p className=\"text-xs text-muted-foreground\">{REFERENCIA51}</p>\n          </div>\n          </details>\n          <footer"
      },
      {
        "old": "      <button type=\"button\" disabled={loteEmCurso || etiquetasEmCurso} aria-pressed={modo === 'pastas'} className=\"min-h-11 rounded border px-3\" onClick={() => mudarFiltro(() => setModo(modo === 'cards' ? 'pastas' : 'cards'))}>{modo === 'cards' ? 'Agrupar em pastas por cliente' : 'Mostrar cards'}</button>\n",
        "new": "      {/* Controle de pastas movido para os atalhos134. */}\n"
      },
      {
        "old": "      <button type=\"button\" disabled={loteEmCurso || etiquetasEmCurso} onClick={() => mudarFiltro(() => { setBusca(''); setModalidade('todos'); setStatusObrigacao('todos'); setArquivo('operacional'); setVencimento('todos'); setCobrador('todos'); setEtiqueta('todos'); })} className=\"min-h-11 rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring\">Limpar filtros</button>\n",
        "new": "      {/* Limpar filtros movido para os atalhos134. */}\n"
      },
      {
        "old": "    <details className=\"rounded-xl border border-border bg-card p-4 text-card-foreground\">\n      <summary",
        "new": "    <div role=\"group\" aria-label=\"Atalhos de vencimento e visualização\" className=\"flex flex-wrap items-center gap-2\">\n      {([['todos', 'Todos os vencimentos'], ['atrasados', 'Atrasados'], ['emdia', 'Em dia']] as const).map(([value, label]) => <button key={value} type=\"button\" value={value} disabled={loteEmCurso || etiquetasEmCurso} aria-pressed={vencimento === value} onClick={() => mudarFiltro(() => setVencimento(value))}\n        className={`min-h-11 rounded-lg border px-4 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${vencimento === value ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground hover:bg-muted/50'}`}>{label}</button>)}\n      <p className=\"w-full text-xs text-muted-foreground\">Situação na data da consulta. Os demais filtros continuam aplicados.</p>\n      <button type=\"button\" disabled={loteEmCurso || etiquetasEmCurso} aria-pressed={modo === 'pastas'} className=\"min-h-11 rounded border px-3\" onClick={() => mudarFiltro(() => setModo(modo === 'cards' ? 'pastas' : 'cards'))}>{modo === 'cards' ? 'Agrupar em pastas por cliente' : 'Mostrar cards'}</button>\n      <button type=\"button\" disabled={loteEmCurso || etiquetasEmCurso} onClick={() => mudarFiltro(() => { setBusca(''); setModalidade('todos'); setStatusObrigacao('todos'); setArquivo('operacional'); setVencimento('todos'); setCobrador('todos'); setEtiqueta('todos'); })} className=\"min-h-11 rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring\">Limpar filtros</button>\n    </div>\n    <details className=\"rounded-xl border border-border bg-card p-4 text-card-foreground\">\n      <summary"
      },
      {
        "old": "    <p className=\"text-sm leading-relaxed text-muted-foreground\">Os filtros alteram somente os cards. Pastas são visuais; fechá-las não muda seleção nem exportação, cuja ordem plana é a mesma dos cards. Coverage ALLscope e totais validados acima incluem o histórico; itens indisponíveis permanecem visíveis em todos os filtros. O estado da obrigação não substitui a conferência de atrasos e parcelas na ficha.</p>",
        "new": "    <details className=\"rounded-lg border border-border px-4 py-2\">\n      <summary className=\"min-h-11 cursor-pointer text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring\">Como os filtros e totais funcionam</summary>\n    <p className=\"text-sm leading-relaxed text-muted-foreground\">Os filtros alteram somente os cards. Pastas são visuais; fechá-las não muda seleção nem exportação, cuja ordem plana é a mesma dos cards. Coverage ALLscope e totais validados acima incluem o histórico; itens indisponíveis permanecem visíveis em todos os filtros. O estado da obrigação não substitui a conferência de atrasos e parcelas na ficha.</p>\n    </details>"
      },
      {
        "old": "    <ExportarLista66 data={data} items={items} filtros={{ arquivo, busca, modalidade, statusObrigacao, vencimento, cobrador: cobrador === 'todos' ? 'Todos no escopo autorizado' : cobrador === 'sem' ? 'Sem cobrador confirmado' : cobradores.find(c => String(c.id) === cobrador)?.nome ?? 'Cobrador indisponível', etiqueta: etiqueta === 'todos' ? 'Todas' : etiqueta === 'sem' ? 'Sem etiquetas confirmadas' : etiqueta.slice(5), modo }} disabled={isFetching || loteEmCurso || etiquetasEmCurso} />",
        "new": "    <details className=\"rounded-xl border border-border bg-card p-4 text-card-foreground\">\n      <summary className=\"min-h-11 cursor-pointer text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring\">Relatórios e exportação</summary>\n    <ExportarLista66 data={data} items={items} filtros={{ arquivo, busca, modalidade, statusObrigacao, vencimento, cobrador: cobrador === 'todos' ? 'Todos no escopo autorizado' : cobrador === 'sem' ? 'Sem cobrador confirmado' : cobradores.find(c => String(c.id) === cobrador)?.nome ?? 'Cobrador indisponível', etiqueta: etiqueta === 'todos' ? 'Todas' : etiqueta === 'sem' ? 'Sem etiquetas confirmadas' : etiqueta.slice(5), modo }} disabled={isFetching || loteEmCurso || etiquetasEmCurso} />\n    </details>"
      }
    ],
    "client/src/components/EmprestimosListaSeguraFallback.tsx": [
      {
        "old": "    <div className=\"flex items-center justify-between gap-3\">\n      <h1 className=\"text-2xl font-bold\">Empréstimos — leitura segura</h1>",
        "new": "    <div className=\"flex items-center justify-between gap-3\">\n      <h1 className=\"text-2xl font-bold\">Empréstimos</h1>"
      }
    ]
  }
} as { baseline: string; changes: Record<string, Change134[]> };
const rootBytes134 = (path: string) => execFileSync('git', ['show', `${manifest134.baseline}:${path}`]);
const currentBytes134 = (path: string) => readFileSync(new URL('../../../' + path, import.meta.url));
const ast134 = (path: string, value: string) => ts.createSourceFile(path, value, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const baseline134 = (path: string = FILES134[0]) => ast134(path, rootBytes134(path).toString('utf8'));
const now134 = () => source('components/EmprestimosListaSegura.tsx');
const variable134 = (ast: ts.SourceFile, name: string) => {
  const found = nodes(ast, n => ts.isVariableDeclaration(n) && n.name.getText(ast) === name);
  expect(found, name).toHaveLength(1);
  return found[0] as ts.VariableDeclaration;
};
const tag134 = (n: ts.Node, tag: string) =>
  (ts.isJsxElement(n) && n.openingElement.tagName.getText() === tag) ||
  (ts.isJsxSelfClosingElement(n) && n.tagName.getText() === tag);
const unavailableBranch134 = (ast: ts.SourceFile) => {
  const found = nodes(ast, n => ts.isConditionalExpression(n) && n.condition.getText(ast) === "item.kind === 'unavailable'");
  expect(found).toHaveLength(1);
  return found[0] as ts.ConditionalExpression;
};
const freeze134 = <T,>(value: T): T => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze134); Object.freeze(value);
  }
  return value;
};
const resumo134 = (patch: Partial<ResumoParcelasLista63> = {}): ResumoParcelasLista63 => ({
  total: 17, abertas: 2, pagas: 3, canceladas: 5, transferidas: 7, arquivadas: 11,
  proximoVencimento: '2028-02-29', dataReferencia: '2028-03-01', ...patch,
});
const validado134 = (id = 1, patch: Partial<EmprestimoValidadoLista> = {}): EmprestimoValidadoLista => ({
  kind: 'validated', id, clienteId: id + 100, clienteNome: `Pessoa fictícia ${id}`,
  modalidade: 'mensal', status: 'ativo', statusFinanceiroOriginal: 'ativo', statusObrigacao: 'ativo', arquivado: false,
  capital: 1234.56, totalReceber: 789.01, totalPago: 456.78, obrigacaoAtual: '321.09', obrigacaoAdicional: '17.23',
  resumoParcelas: resumo134(), ...patch,
});
const indisponivel134 = () => ({
  // Campos forjados deliberadamente poluídos: o discriminante deve impedir a leitura.
  ...validado134(42, { clienteNome: 'PII_FICTICIA_134', modalidade: 'MODALIDADE_SECRETA_134', capital: 888888.88 }),
  kind: 'unavailable' as const, message: 'Empréstimo indisponível: não foi possível confirmar seus vínculos.' as const,
  contato: 'CONTATO_SECRETO_134', telefone: '+5500000000000', email: 'ficcao134@example.invalid',
  href: '/emprestimos/42#receber-conferir', whatsapp: 'https://wa.me/5500000000000',
});
const itens134 = (): ListaSeguraEmprestimos['items'] => [
  indisponivel134(),
  validado134(1, { clienteId: 101, clienteNome: 'Pessoa fictícia Alfa' }),
  validado134(2, { modalidade: 'diario', clienteNome: 'Pessoa fictícia Beta', resumoParcelas: resumo134({ proximoVencimento: '2028-03-01' }) }),
  validado134(3, { clienteId: 101, clienteNome: 'Pessoa fictícia Alfa', resumoParcelas: resumo134({ proximoVencimento: '2028-03-09' }) }),
  validado134(4, { resumoParcelas: resumo134({ abertas: 0, proximoVencimento: null }) }),
  validado134(5, { resumoParcelas: undefined }),
  validado134(6, { arquivado: true }),
  validado134(7, { status: 'cancelado', statusObrigacao: 'encerrado_por_cancelamento', totalReceber: 0,
    resumoParcelas: resumo134({ abertas: 0, pagas: 0, canceladas: 17, transferidas: 0, proximoVencimento: null }) }),
  validado134(8, { status: 'renegociado', statusFinanceiroOriginal: 'renegociado', statusObrigacao: 'quitado', totalReceber: 0,
    resumoParcelas: resumo134({ abertas: 0, pagas: 0, canceladas: 0, transferidas: 17, proximoVencimento: null }) }),
];
const lista134 = (items = itens134(), values: ListaSeguraEmprestimos['totals']['values'] = {
  capital: 9101.23, totalReceber: 8202.34, totalPago: 7303.45,
}): ListaSeguraEmprestimos => {
  const validados = items.filter((i): i is EmprestimoValidadoLista => i.kind === 'validated');
  const unavailableContracts = items.filter(i => i.kind === 'unavailable').length;
  return {
    version: 'loan_list_read_v1', userId: 41, items,
    coverage: { scopedContracts: items.length, validatedContracts: validados.length, unavailableContracts,
      complete: unavailableContracts === 0, label: 'validados somente' },
    totals: { label: 'validados somente', values }, warning: unavailableContracts ? AVISO_LISTA_INCOMPLETA : null,
    organizacao67: { state: 'confirmed', scope: 'ALLscope',
      catalogo: [{ id: '1', userId: 41, nome: 'Etiqueta fictícia', cor: '#112233' }],
      cobradores: [{ id: 71, userId: 41, nome: 'Cobrador fictício' }],
      contratos: validados.map(i => ({ id: i.id, cobrador: { state: 'confirmed', id: i.id === 1 ? 71 : null },
        etiquetas: { state: 'confirmed', nomes: i.id === 1 ? ['Etiqueta fictícia'] : [], revisao: '0', estadoHash: 'a'.repeat(64) } })),
    },
  };
};
const plain134 = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ')
  .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();
const ssr134 = (data = freeze134(lista134()), extra: Partial<Props134> = {}) =>
  renderToStaticMarkup(React.createElement(EmprestimosListaSegura, { data, onRefresh: vi.fn(), ...extra }));
const cardHtml134 = (html: string, id = 1) => {
  const found = [...html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)].map(m => m[0])
    .filter(article => article.includes(`aria-label="Empréstimo ${id} `));
  expect(found, `card ${id}`).toHaveLength(1); return found[0];
};
const hrefs134 = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
const one134 = (tree: any, predicate: (n: any) => boolean, label = 'nó único') => {
  const found = treeNodes(tree, predicate); expect(found, label).toHaveLength(1); return found[0];
};
const button134 = (tree: any, label: string) => one134(tree,
  n => n.type === 'button' && text(n).replace(/#\s+/g, '#') === label, `botão ${label}`);
const group134 = (tree: any) => one134(tree, n => n.props?.['aria-label'] === 'Atalhos de vencimento e visualização');
const shortcut134 = (tree: any, value: string) => one134(group134(tree), n => n.type === 'button' && n.props.value === value);
const select134 = (tree: any, label: string) => one134(tree, n => n.type === 'select' && n.props['aria-label'] === label);
const statusSelect134 = (tree: any) => one134(one134(tree, n => n.type === 'label' && text(n).startsWith('Estado da obrigação')), n => n.type === 'select');
const search134 = (tree: any) => one134(tree, n => n.type === 'input' && n.props.type === 'search');
const detail134 = (tree: any, summary: string) => one134(tree, n => n.type === 'details' &&
  treeNodes(n, child => child.type === 'summary' && text(child).replace(/#\s+/g, '#') === summary).length === 1, `details ${summary}`);
const exportNode134 = (tree: any) => one134(tree, n => n.type === ExportarLista66);
const exportProps134 = (tree: any) => exportNode134(tree).props;
const ids134 = (tree: any) => treeNodes(tree, n => n.type === 'article').map(n => Number(text(n).match(/Empréstimo\s*#\s*(\d+)/)?.[1]));
const totalsText134 = (tree: any) => text(one134(tree, n => n.props?.['aria-label'] === 'Totais validados somente'));
const coverageText134 = (tree: any) => text(one134(tree, n => n.type === 'h2'));
const initialFilters134: controles67.Filtros67 = { arquivo: 'operacional', busca: '', modalidade: 'todos', statusObrigacao: 'todos',
  vencimento: 'todos', cobrador: 'todos', etiqueta: 'todos' };
const shortcuts134 = [['todos', 'Todos os vencimentos'], ['atrasados', 'Atrasados'], ['emdia', 'Em dia']] as const;
const hashes134 = ['#receber-conferir', '#editar-obrigacao', '#reparcelar', '#cancelar-arquivar'];

// O corpo e TODOS os handlers vêm do parent real; não há réplica de mudarFiltro.
// ReactTree/Hooks inspecionam eventos, enquanto ssr134 usa React e SSR verdadeiros.
const mount134 = (extra: Partial<Props134> = {}) => {
  const ast = now134();
  const body = ast.statements.filter(n => !ts.isImportDeclaration(n))
    .map(n => n.getText(ast).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
  const hooks = new Hooks();
  const component = compile(`${body}\nreturn EmprestimosListaSegura;`, {
    ...hooks.bindings(), ...controles67, ...obrigacoes51, badgeContrato, rotaAcaoListaEmprestimo62,
    conteudoAjuda121, rotuloModalidade121, ExportarLista66, ObservacaoDisponibilidade109,
    useTranslation: () => ({ i18n: { language: 'pt-BR' } }),
  });
  const props: Props134 = { data: freeze134(lista134()), onRefresh: vi.fn(), ...extra };
  return { hooks, props, render: () => hooks.render(component, props) };
};
const expectUnavailable134 = (tree: any) => {
  const article = one134(tree, n => n.type === 'article' && n.props['aria-label'] === 'Empréstimo 42 indisponível');
  expect(text(article)).toContain('Registro encontrado: empréstimo # 42 detectado nesta consulta');
  expect(text(article)).toContain('não recadastre a mesma dívida');
  expect(text(article)).not.toMatch(/PII_FICTICIA|MODALIDADE_SECRETA|CONTATO_SECRETO|ficcao134@|888\.888|R\$|2028|550000/);
  expect(treeNodes(article, n => ['a', 'button', 'input', 'nav', 'details', 'time', 'dl'].includes(n.type))).toHaveLength(0);
};

// Fallback real compilado; só os resultados das duas queries são injetados.
// A ponta saudável monta EmprestimosListaSegura REAL, não um card ou handler substituto.
const fallback134 = (authPatch: Record<string, any> = {}, safePatch: Record<string, any> = {}) => {
  const authRefetch = vi.fn(), safeRefetch = vi.fn();
  const auth = vi.fn(() => ({ data: { id: 41, role: 'user' }, isFetching: false, isLoading: false, isPending: false, isError: false,
    refetch: authRefetch, ...authPatch }));
  const safe = vi.fn(() => ({ data: freeze134(lista134()), isFetching: false, isLoading: false, isPending: false, isError: false,
    refetch: safeRefetch, ...safePatch }));
  const ast = source('components/EmprestimosListaSeguraFallback.tsx');
  const body = ast.statements.filter(n => !ts.isImportDeclaration(n))
    .map(n => n.getText(ast).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
  const component = compile(`${body}\nreturn EmprestimosListaSeguraFallback;`, {
    React, trpc: { auth: { me: { useQuery: auth } }, contratos: { listLeituraSegura: { useQuery: safe } } },
    EmprestimosListaSegura, ObservacaoDisponibilidade109,
  });
  return { component, auth, safe, authRefetch, safeRefetch,
    render: (props = {}) => renderToStaticMarkup(React.createElement(component, props)) };
};

describe('ListaSimples134 — inversão integral e limites estáticos', () => {
  it.each(FILES134)('reverte integralmente %s contra ROOT pelo manifesto, inclusive ocorrências ambíguas', path => {
    expect(manifest134.baseline).toBe('9a9d2e5d9b2f29ceb8c1ced4ec31b2f12b075174');
    expect(Object.keys(manifest134.changes).sort()).toEqual([...FILES134].sort());
    const changes = manifest134.changes[path];
    expect(changes).toHaveLength(path === FILES134[0] ? 8 : 1);
    const root = rootBytes134(path);
    let forward = root.toString('utf8');
    const positions: { index: number; change: Change134 }[] = [];
    for (const change of changes) {
      expect(change.old.length).toBeGreaterThan(0); expect(change.new.length).toBeGreaterThan(0);
      expect(change.new).not.toBe(change.old);
      // A identidade da substituição é provada no sentido ROOT -> mudança.
      expect(forward.split(change.old)).toHaveLength(2);
      const index = forward.indexOf(change.old);
      positions.push({ index, change });
      forward = forward.slice(0, index) + change.new + forward.slice(index + change.old.length);
    }
    const current = currentBytes134(path);
    expect(current.equals(Buffer.from(forward, 'utf8'))).toBe(true);
    let inverse = current.toString('utf8');
    // Reversão na ordem oposta e na posição comprovada, NUNCA replace(new, old)
    // global: o fallback já continha outro <h1>Empréstimos</h1> na base.
    for (const { index, change } of [...positions].reverse()) {
      expect(inverse.slice(index, index + change.new.length)).toBe(change.new);
      inverse = inverse.slice(0, index) + change.old + inverse.slice(index + change.new.length);
    }
    expect(Buffer.from(inverse, 'utf8').equals(root)).toBe(true);
  });

  it('fallback mantém guardas, queries, owner/key e handlers idênticos à base, exceto título aprovado', () => {
    const path = FILES134[1], before = baseline134(path), after = source('components/EmprestimosListaSeguraFallback.tsx');
    const withoutTitle = (s: string) => s.replace(/<h1 className="text-2xl font-bold">Empréstimos(?: — leitura segura)?<\/h1>/g, '<h1>TÍTULO134</h1>');
    for (const name of ['EmprestimosListaSeguraFallback', 'ConsultaListaSegura']) {
      expect(withoutTitle(code(after, name))).toBe(withoutTitle(code(before, name)));
    }
    const authGuard = (ast: ts.SourceFile) => nodes(ast, n => ts.isIfStatement(n)).map(n => n.getText(ast).split('return ')[0]);
    expect(authGuard(after)).toEqual(authGuard(before));
    expect(nodes(after, n => ts.isCallExpression(n) && n.expression.getText(after).endsWith('.useQuery')).map(n => n.getText(after)))
      .toEqual(nodes(before, n => ts.isCallExpression(n) && n.expression.getText(before).endsWith('.useQuery')).map(n => n.getText(before)));
    expect(nodes(after, n => tag134(n, 'ConsultaListaSegura')).map(n => n.getText(after)))
      .toEqual(nodes(before, n => tag134(n, 'ConsultaListaSegura')).map(n => n.getText(before)));
  });

  it('preserva candidato, mudarFiltro, seleção, editor, totais, filtros67 e props66 exatamente da base', () => {
    const before = baseline134(), after = now134();
    expect(code(after, 'candidatoCobranca64')).toBe(code(before, 'candidatoCobranca64'));
    for (const name of ['moeda', 'mudarFiltro', 'limparSelecao', 'abrirEditor', 'escolherVisiveis', 'alternarSelecao',
      'items', 'totals', 'modalidades', 'grupos', 'metadados', 'metadataContrato', 'consultaParcial', 'dataCivil']) {
      expect(variable134(after, name).getText(after), name).toBe(variable134(before, name).getText(before));
    }
    expect(nodes(after, n => tag134(n, 'ExportarLista66')).map(n => n.getText(after)))
      .toEqual(nodes(before, n => tag134(n, 'ExportarLista66')).map(n => n.getText(before)));
    const coverage = (ast: ts.SourceFile) => nodes(ast, n => ts.isPropertyAccessExpression(n) && n.expression.getText(ast) === 'data.coverage').map(n => n.getText(ast));
    expect(coverage(after)).toEqual(coverage(before));
  });

  it('AST não cria Date/timezone, efeitos, storage, RPC, import dinâmico ou dependências novas', () => {
    const ast = now134(), before = baseline134();
    expect(nodes(ast, n => ts.isImportDeclaration(n)).map(n => n.getText(ast)))
      .toEqual(nodes(before, n => ts.isImportDeclaration(n)).map(n => n.getText(before)));
    expect(nodes(ast, n => ts.isIdentifier(n) && /^(?:Date|useEffect|useLayoutEffect|localStorage|sessionStorage|indexedDB|trpc|fetch|XMLHttpRequest|WebSocket|axios|setTimeout|setInterval)$/.test(n.text))).toHaveLength(0);
    expect(nodes(ast, n => ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword)).toHaveLength(0);
    expect(nodes(ast, n => ts.isPropertyAccessExpression(n) && /^(?:toISOString|toUTCString|toLocaleDateString|getUTCDate|getDate|useQuery|useMutation|mutate|mutateAsync|sendBeacon)$/.test(n.name.text))).toHaveLength(0);
    const states = (owner: ts.SourceFile) => nodes(owner, n => ts.isCallExpression(n) && n.expression.getText(owner) === 'useState').map(n => n.getText(owner));
    expect(states(ast)).toEqual(states(before));
  });

  it('AST não calcula dinheiro nem escreve, apaga ou ordena o snapshot de entrada', () => {
    const ast = now134();
    const inputRoot = (n: ts.Node): boolean => ts.isIdentifier(n) ? ['data', 'item'].includes(n.text) :
      (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n) || ts.isParenthesizedExpression(n)) && inputRoot(n.expression);
    expect(nodes(ast, n => (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment && inputRoot(n.left)) ||
      (ts.isDeleteExpression(n) && inputRoot(n.expression)) || ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) &&
        [ts.SyntaxKind.PlusPlusToken, ts.SyntaxKind.MinusMinusToken].includes(n.operator) && inputRoot(n.operand)))).toHaveLength(0);
    expect(nodes(ast, n => ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && inputRoot(n.expression.expression) &&
      /^(?:push|pop|shift|unshift|splice|sort|reverse|fill|copyWithin)$/.test(n.expression.name.text))).toHaveLength(0);
    expect(nodes(ast, n => ts.isBinaryExpression(n) && [ts.SyntaxKind.PlusToken, ts.SyntaxKind.MinusToken, ts.SyntaxKind.AsteriskToken,
      ts.SyntaxKind.SlashToken, ts.SyntaxKind.PercentToken, ts.SyntaxKind.AsteriskAsteriskToken].includes(n.operatorToken.kind) &&
      /\b(?:data\.totals|item\.(?:capital|totalReceber|totalPago|obrigacaoAtual|obrigacaoAdicional))\b/.test(n.getText(ast)))).toHaveLength(0);
  });

  it('AST tem cinco âncoras só no ramo validated; unavailable lê apenas id e não admite ações', () => {
    const ast = now134(), branch = unavailableBranch134(ast);
    const anchors = nodes(branch.whenFalse, n => tag134(n, 'a')) as ts.JsxElement[];
    expect(anchors).toHaveLength(5);
    for (const anchor of anchors) {
      expect(anchor.openingElement.attributes.properties.some(a => ts.isJsxSpreadAttribute(a) || (ts.isJsxAttribute(a) && /^on[A-Z]/.test(a.name.getText(ast))))).toBe(false);
    }
    expect(nodes(branch.whenTrue, n => ['a', 'nav', 'button', 'input', 'time', 'details'].some(tag => tag134(n, tag)))).toHaveLength(0);
    expect(nodes(branch.whenTrue, n => ts.isPropertyAccessExpression(n) && n.expression.getText(ast) === 'item').map(n => n.getText(ast)))
      .toEqual(['item.id', 'item.id', 'item.id', 'item.id']);
    const old = unavailableBranch134(baseline134());
    expect(branch.whenTrue.getText(ast)).toBe(old.whenTrue.getText(old.getSourceFile()));
  });

  it('AST mantém todos os details nativos sem open/onToggle/onClick/spread ou estado de expansão', () => {
    const ast = now134();
    const details = nodes(ast, n => ts.isJsxOpeningElement(n) && n.tagName.getText(ast) === 'details') as ts.JsxOpeningElement[];
    expect(details).toHaveLength(5);
    for (const detail of details) {
      expect(detail.attributes.properties.some(a => ts.isJsxSpreadAttribute(a) || (ts.isJsxAttribute(a) && /^(?:open|defaultOpen|onToggle|onClick|onKeyDown)$/.test(a.name.getText(ast))))).toBe(false);
    }
    expect(nodes(ast, n => ts.isJsxAttribute(n) && n.name.getText(ast) === 'dangerouslySetInnerHTML')).toHaveLength(0);
  });
});

describe('ListaSimples134 — SSR React real do parent', () => {
  it('destaca A receber primeiro e usa totalReceber, capital e totalPago independentes do snapshot', () => {
    const article = cardHtml134(ssr134());
    const values = article.match(/<div aria-label="Valores validados do empréstimo 1"[\s\S]*?(?=<div aria-label="Próximo vencimento)/)?.[0];
    expect(values).toBeDefined();
    expect(plain134(values!)).toBe('A receber: R$ 789,01 Capital histórico: R$ 1.234,56 Recebido: R$ 456,78');
    const strongs = [...values!.matchAll(/<strong class="([^"]*)">([^<]*)<\/strong>/g)];
    expect(strongs).toHaveLength(3);
    expect(strongs[0][1].split(' ')).toEqual(expect.arrayContaining(['text-3xl', 'font-semibold', 'break-words']));
    expect(strongs[1][1]).toContain('text-base'); expect(strongs[2][1]).toContain('text-base');
    expect(plain134(strongs[0][2])).toBe('R$ 789,01');
    expect(article.indexOf('Valores validados')).toBeLessThan(article.indexOf('<details'));
  });

  it('vencimento e dataReferencia ficam fora e antes do details, com DATE original em time', () => {
    const article = cardHtml134(ssr134());
    const visible = article.slice(0, article.indexOf('<details'));
    expect(visible).toContain('aria-label="Próximo vencimento do empréstimo 1"');
    expect(visible).toContain('dateTime="2028-02-29"'); expect(visible).toContain('29/02/2028');
    expect(visible).toContain('dateTime="2028-03-01"'); expect(visible).toContain('01/03/2028');
    expect(plain134(visible)).toContain('Referência da consulta: 01/03/2028');
    expect([...article.matchAll(/dateTime=/g)]).toHaveLength(2);
    expect(article).not.toMatch(/T00:00|GMT|UTC|Invalid Date/);
  });

  it.each([
    ['2027-01-09', '2027-01-01', '09/01/2027', '01/01/2027'],
    ['2028-02-29', '2028-03-01', '29/02/2028', '01/03/2028'],
  ])('apresenta %s e referência %s literalmente sem timezone', (proximoVencimento, dataReferencia, nextText, refText) => {
    const article = cardHtml134(ssr134(freeze134(lista134([validado134(1, { resumoParcelas: resumo134({ proximoVencimento, dataReferencia }) })]))));
    expect(article).toContain(`dateTime="${proximoVencimento}"`); expect(article).toContain(`dateTime="${dataReferencia}"`);
    expect(plain134(article)).toContain(`Próximo vencimento registrado: ${nextText}`);
    expect(plain134(article)).toContain(`Referência da consulta: ${refText}`);
    expect(article).not.toMatch(/T00:00|GMT|UTC|Invalid Date|31\/12\/1969|01\/01\/1970/);
  });

  it('null é sem parcela para vencer, não quitação ou pagamento presumido', () => {
    const article = cardHtml134(ssr134(), 4), visible = article.slice(0, article.indexOf('<details'));
    expect(plain134(visible)).toContain('Sem parcela em aberto para vencimento.');
    expect(plain134(visible)).toContain('Sem vencimento operacional — não presume pagamento');
    expect(plain134(visible)).toContain('ATIVO — conferir atrasos na ficha');
    expect(plain134(visible)).toContain('A receber: R$ 789,01');
    expect(plain134(visible)).toContain('Recebido: R$ 456,78');
    expect(plain134(article)).not.toMatch(/QUITADO|Invalid Date|undefined|\bnull\b/);
    expect([...article.matchAll(/<time\b/g)]).toHaveLength(1);
    expect(article).toContain('dateTime="2028-03-01"');
  });

  it('resumo ausente não inventa vencimento, referência, contagens ou zero', () => {
    const article = cardHtml134(ssr134(), 5), readable = plain134(article);
    expect(readable).toContain('Vencimento não confirmado nesta leitura.');
    expect(readable).toContain('Resumo de parcelas não confirmado nesta leitura; isso não comprova ausência de parcelas ou vencimentos.');
    expect(readable).not.toMatch(/Sem parcela em aberto|Referência da consulta|Total de parcelas|Em aberto|Pagas|Canceladas|Transferidas|Arquivadas|R\$ 0,00/);
    expect(article).not.toMatch(/<time\b|<dl\b|<dd\b/);
    expect(readable).toContain('A receber: R$ 789,01');
  });

  it('details fechado já contém as seis contagens, obrigações e avisos completos no DOM SSR', () => {
    const article = cardHtml134(ssr134());
    const detail = article.match(/<details\b[^>]*>[\s\S]*?<\/details>/)?.[0];
    expect(detail).toBeDefined(); expect(detail).not.toMatch(/<details[^>]*\bopen(?:=|\s|>)/);
    expect(plain134(detail!)).toContain('Parcelas e detalhes do contrato #1');
    const counts = [...detail!.matchAll(/<dt\b[^>]*>([^<]*)<\/dt><dd\b[^>]*>(\d+)<\/dd>/g)].map(m => [m[1], m[2]]);
    expect(counts).toEqual([['Total de parcelas', '17'], ['Em aberto', '2'], ['Pagas', '3'], ['Canceladas', '5'], ['Transferidas', '7'], ['Arquivadas', '11']]);
    expect(plain134(detail!)).toContain('Obrigação registrada51: R$ 321,09');
    expect(plain134(detail!)).toContain('A — obrigação adicional não desembolsada: R$ 17,23. Não é capital, juros ou lucro.');
    expect(plain134(detail!)).toContain(obrigacoes51.REFERENCIA51);
    expect(plain134(detail!)).toContain('Arquivo é um atributo separado: não representa pagamento ou cancelamento.');
    expect(detail).not.toContain('Próximo vencimento registrado:');
    expect(detail).not.toContain('Referência da consulta:');
    expect(article.indexOf('</details>')).toBeLessThan(article.indexOf('<footer'));
  });

  it('canceladas, transferidas e arquivadas continuam distintas de pagas sem somar o arquivo', () => {
    const html = ssr134();
    for (const [id, stateLabel, classification] of [[7, 'ENCERRADO', 'Canceladas'], [8, 'REPARCELADO', 'Transferidas']] as const) {
      const article = cardHtml134(html, id);
      expect(plain134(article)).toContain(stateLabel);
      expect(plain134(article)).toContain(`${classification} 17`);
      expect(plain134(article)).toContain('Pagas 0');
      expect(plain134(article)).toContain('Total de parcelas 17');
      expect(plain134(article)).toContain('Arquivadas 11');
      expect(plain134(article)).toContain('Recebido: R$ 456,78');
    }
  });

  it('zero explicitamente confirmado no resumo continua zero e não se confunde com ausência', () => {
    const zero = resumo134({ total: 0, abertas: 0, pagas: 0, canceladas: 0, transferidas: 0, arquivadas: 0, proximoVencimento: null });
    const article = cardHtml134(ssr134(freeze134(lista134([validado134(1, { resumoParcelas: zero })]))));
    expect([...article.matchAll(/<dd\b[^>]*>0<\/dd>/g)]).toHaveLength(6);
    expect(plain134(article)).toContain('Sem parcela em aberto para vencimento.');
    expect(plain134(article)).not.toContain('Resumo de parcelas não confirmado');
    expect(plain134(article)).not.toContain('Arquivo é um atributo separado');
  });

  it('mantém exatamente cinco links por validated e os quatro hashes sem query/owner/PII', () => {
    for (const id of [1, 31, 2147483647]) {
      const article = cardHtml134(ssr134(freeze134(lista134([validado134(id)]))), id);
      expect(hrefs134(article)).toEqual([`/emprestimos/${id}`, ...hashes134.map(hash => `/emprestimos/${id}${hash}`)]);
      expect(hrefs134(article).some(href => /\?|owner|clienteId|parcelaId|contaCaixaId|wa\.me/.test(href))).toBe(false);
      expect(plain134(article)).toContain('Somente leitura; ações permanecem no fluxo completo validado.');
      expect(article).not.toMatch(/<a\b[^>]*\bon(?:click|keydown)=/i);
    }
    expect(hrefs134(cardHtml134(ssr134(), 42))).toEqual([]);
  });

  it('unavailable poluído não vaza dados, dinheiro, datas, links nem editor no SSR real', () => {
    const article = cardHtml134(ssr134(), 42);
    expect(plain134(article)).toContain('Registro encontrado: empréstimo #42 detectado nesta consulta');
    expect(plain134(article)).toContain('não recadastre a mesma dívida');
    expect(article).not.toMatch(/PII_FICTICIA|MODALIDADE_SECRETA|CONTATO_SECRETO|ficcao134@|888[.,]|R\$|2028|550000|href=|<a\b|<nav\b|<button\b|<input\b|<time\b|<details\b/);
  });

  it('SSR repetido preserva snapshot profundamente congelado e nunca dispara refresh ou renderers de ação', () => {
    const data = freeze134(lista134()), before = JSON.stringify(data), onRefresh = vi.fn(), renderCobranca = vi.fn(() => null), renderEtiquetas = vi.fn(() => null);
    const first = ssr134(data, { onRefresh, renderCobranca, renderEtiquetas });
    expect(ssr134(data, { onRefresh, renderCobranca, renderEtiquetas })).toBe(first);
    expect(JSON.stringify(data)).toBe(before);
    expect(Object.isFrozen(data)).toBe(true); expect(Object.isFrozen(data.items[1])).toBe(true);
    expect(Object.isFrozen((data.items[1] as EmprestimoValidadoLista).resumoParcelas)).toBe(true);
    expect(Object.isFrozen(data.totals.values)).toBe(true); expect(Object.isFrozen(data.organizacao67)).toBe(true);
    expect(onRefresh).not.toHaveBeenCalled(); expect(renderCobranca).not.toHaveBeenCalled(); expect(renderEtiquetas).not.toHaveBeenCalled();
  });

  it('totais null com somente unavailable não viram saldo zero nem apagam o registro existente', () => {
    const html = ssr134(freeze134(lista134([indisponivel134()], null)));
    expect(plain134(html)).toContain('Valores não confirmados nesta consulta; indisponível não significa saldo zero.');
    expect(plain134(html)).toContain('1 no escopo; 0 validados; 1 indisponíveis');
    expect(html).not.toContain('R$');
    expect(cardHtml134(html, 42)).not.toMatch(/<dd\b|<time\b|href=/);
    expect(html).not.toContain('Nenhum empréstimo no escopo confirmado.');
  });
});

describe('ListaSimples134 — atalhos integrados ao parent real e filtros67', () => {
  it('atalhos expõem rótulos/valores67 exatos, aria-pressed único e o select antigo sincronizado', () => {
    const tree = mount134().render(), group = group134(tree);
    expect(treeNodes(group, n => n.type === 'button' && n.props.value).map(n => [n.props.value, text(n)]))
      .toEqual(shortcuts134.map(pair => [...pair]));
    for (const [value] of shortcuts134) {
      expect(shortcut134(tree, value).props['aria-pressed']).toBe(value === 'todos');
      expect(shortcut134(tree, value).props.disabled).toBe(false);
      expect(shortcut134(tree, value).props.type).toBe('button');
    }
    expect(select134(tree, 'Situação de vencimento').props.value).toBe('todos');
    expect(text(group)).toContain('Situação na data da consulta. Os demais filtros continuam aplicados.');
    const advanced = detail134(tree, 'Filtros avançados e organização');
    expect(treeNodes(advanced, n => n === group)).toHaveLength(0);
    expect(treeNodes(advanced, n => n.type === 'select')).toHaveLength(4);
  });

  it.each(shortcuts134)('atalho %s (%s) executa handler real e mantém a seleção estrita do helper67', (value, label) => {
    const app = mount134();
    // Parte de outro estado para testar inclusive o retorno para todos.
    button134(app.render(), value === 'atrasados' ? 'Em dia' : 'Atrasados').props.onClick();
    button134(app.render(), label).props.onClick();
    const tree = app.render(), expected = controles67.filtrarLista67(app.props.data, { ...initialFilters134, vencimento: value });
    expect(ids134(tree)).toEqual(expected.map(i => i.id));
    expect(ids134(tree)).toEqual(value === 'todos' ? [1, 2, 3, 4, 5, 7, 8, 42] : value === 'atrasados' ? [1, 42] : [2, 3, 42]);
    expect(exportProps134(tree).items).toEqual(expected); expect(exportProps134(tree).data).toBe(app.props.data);
    expect(exportProps134(tree).filtros.vencimento).toBe(value);
    expect(select134(tree, 'Situação de vencimento').props.value).toBe(value);
    for (const [other] of shortcuts134) expect(shortcut134(tree, other).props['aria-pressed']).toBe(other === value);
    expectUnavailable134(tree); expect(app.props.onRefresh).not.toHaveBeenCalled();
  });

  it('select avançado e atalhos compartilham exatamente o mesmo estado de vencimento', () => {
    const app = mount134();
    for (const [value] of [...shortcuts134].reverse()) {
      select134(app.render(), 'Situação de vencimento').props.onChange({ target: { value } });
      const tree = app.render();
      expect(shortcut134(tree, value).props['aria-pressed']).toBe(true);
      expect(exportProps134(tree).filtros.vencimento).toBe(value);
      expect(ids134(tree)).toEqual(controles67.filtrarLista67(app.props.data, { ...initialFilters134, vencimento: value }).map(i => i.id));
    }
  });

  it('atalhos preservam outros filtros, coverage e totais ALLscope sem mutar o snapshot', () => {
    const app = mount134(), initial = app.render(), before = JSON.stringify(app.props.data);
    const modality = one134(initial, n => n.props?.['aria-label'] === 'Filtrar por modalidade');
    one134(modality, n => n.type === 'button' && n.props.value === 'mensal').props.onClick();
    search134(app.render()).props.onChange({ target: { value: 'Alfa' } });
    statusSelect134(app.render()).props.onChange({ target: { value: 'ativo' } });
    select134(app.render(), 'Cobrador no escopo').props.onChange({ target: { value: '71' } });
    select134(app.render(), 'Etiqueta').props.onChange({ target: { value: 'nome:Etiqueta fictícia' } });
    for (const [value, label] of shortcuts134) {
      button134(app.render(), label).props.onClick();
      const tree = app.render();
      const f: controles67.Filtros67 = { ...initialFilters134, busca: 'Alfa', modalidade: 'mensal', statusObrigacao: 'ativo',
        cobrador: '71', etiqueta: 'nome:Etiqueta fictícia', vencimento: value };
      expect(ids134(tree)).toEqual(controles67.filtrarLista67(app.props.data, f).map(i => i.id));
      expect(exportProps134(tree).filtros).toEqual({ ...f, cobrador: 'Cobrador fictício', etiqueta: 'Etiqueta fictícia', modo: 'cards' });
      expect(coverageText134(tree)).toBe(coverageText134(initial)); expect(totalsText134(tree)).toBe(totalsText134(initial));
      expect(exportProps134(tree).data).toBe(app.props.data); expectUnavailable134(tree);
    }
    expect(JSON.stringify(app.props.data)).toBe(before); expect(app.props.onRefresh).not.toHaveBeenCalled();
  });

  it('matriz de todos os filtros mantém unavailable neutro, integral e exportável sem promover campos forjados', () => {
    const app = mount134(), before = JSON.stringify(app.props.data), initial = app.render();
    const check = (f: controles67.Filtros67) => {
      const tree = app.render();
      expect(ids134(tree)).toEqual(controles67.filtrarLista67(app.props.data, f).map(i => i.id));
      expectUnavailable134(tree);
      expect(exportProps134(tree).items).toEqual(controles67.filtrarLista67(app.props.data, f));
      expect(coverageText134(tree)).toBe(coverageText134(initial)); expect(totalsText134(tree)).toBe(totalsText134(initial));
    };
    for (const [label, arquivo] of [['Operacionais', 'operacional'], ['Histórico', 'historico'], ['Todos', 'todos']] as const) {
      button134(app.render(), label).props.onClick(); check({ ...initialFilters134, arquivo });
    }
    button134(app.render(), 'Limpar filtros').props.onClick();
    for (const [value] of shortcuts134) {
      shortcut134(app.render(), value).props.onClick(); check({ ...initialFilters134, vencimento: value });
    }
    button134(app.render(), 'Limpar filtros').props.onClick();
    search134(app.render()).props.onChange({ target: { value: 'nome inexistente fictício' } });
    check({ ...initialFilters134, busca: 'nome inexistente fictício' }); expect(ids134(app.render())).toEqual([42]);
    button134(app.render(), 'Limpar filtros').props.onClick();
    const modalities = one134(app.render(), n => n.props?.['aria-label'] === 'Filtrar por modalidade');
    one134(modalities, n => n.type === 'button' && n.props.value === 'diario').props.onClick(); check({ ...initialFilters134, modalidade: 'diario' });
    button134(app.render(), 'Limpar filtros').props.onClick();
    for (const value of ['ativo', 'quitado', 'encerrado_por_cancelamento']) {
      statusSelect134(app.render()).props.onChange({ target: { value } }); check({ ...initialFilters134, statusObrigacao: value });
    }
    button134(app.render(), 'Limpar filtros').props.onClick();
    for (const value of ['71', 'sem']) {
      select134(app.render(), 'Cobrador no escopo').props.onChange({ target: { value } }); check({ ...initialFilters134, cobrador: value });
    }
    button134(app.render(), 'Limpar filtros').props.onClick();
    for (const value of ['nome:Etiqueta fictícia', 'sem']) {
      select134(app.render(), 'Etiqueta').props.onChange({ target: { value } }); check({ ...initialFilters134, etiqueta: value });
    }
    expect(JSON.stringify(app.props.data)).toBe(before);
  });

  it('cada atalho limpa seleção e desmonta a prévia usando mudarFiltro real', () => {
    for (const [value, label] of shortcuts134) {
      const renderCobranca = vi.fn((_props: LoteProps134) => null), app = mount134({ renderCobranca });
      button134(app.render(), 'Selecionar para cobrar').props.onClick();
      button134(app.render(), 'Selecionar visíveis').props.onClick();
      app.render(); expect(renderCobranca.mock.lastCall?.[0].contratoIds).toEqual([1, 2, 3]);
      button134(app.render(), label).props.onClick();
      renderCobranca.mockClear();
      const tree = app.render();
      expect(text(tree)).toContain('0 de 20 selecionados'); expect(renderCobranca).not.toHaveBeenCalled();
      expect(treeNodes(tree, n => n.type === 'input' && n.props.type === 'checkbox').every(n => !n.props.checked)).toBe(true);
      expect(exportProps134(tree).filtros.vencimento).toBe(value);
    }
  });

  it('cada atalho fecha editor de contrato e de catálogo sem manter editor residual', () => {
    for (const [, label] of shortcuts134) {
      const renderEtiquetas = vi.fn((_props: EtiquetasProps134) => null), app = mount134({ renderEtiquetas });
      button134(app.render(), 'Editar etiquetas #1').props.onClick();
      app.render(); expect(renderEtiquetas.mock.lastCall?.[0].editor?.contratoId).toBe(1);
      button134(app.render(), label).props.onClick(); renderEtiquetas.mockClear(); app.render();
      expect(renderEtiquetas).not.toHaveBeenCalled();
      button134(app.render(), 'Gerenciar catálogo próprio').props.onClick();
      app.render(); expect(renderEtiquetas.mock.lastCall?.[0].editor).toBeNull();
      button134(app.render(), label).props.onClick(); renderEtiquetas.mockClear(); app.render();
      expect(renderEtiquetas).not.toHaveBeenCalled();
    }
  });

  it('busy do lote desabilita atalhos/pastas/limpar/select e recusa até chamada direta dos handlers', () => {
    let lote: any;
    const app = mount134({ renderCobranca: props => { lote = props; return null; } });
    button134(app.render(), 'Selecionar para cobrar').props.onClick();
    button134(app.render(), 'Selecionar visíveis').props.onClick(); app.render(); lote.onBusy(true);
    const before = exportProps134(app.render()).filtros;
    for (const label of ['Atrasados', 'Em dia', 'Todos os vencimentos', 'Agrupar em pastas por cliente', 'Limpar filtros']) {
      const control = button134(app.render(), label); expect(control.props.disabled).toBe(true); control.props.onClick();
      expect(exportProps134(app.render()).filtros).toEqual(before);
      expect(lote.contratoIds).toEqual([1, 2, 3]);
    }
    const select = select134(app.render(), 'Situação de vencimento'); expect(select.props.disabled).toBe(true);
    select.props.onChange({ target: { value: 'atrasados' } });
    expect(exportProps134(app.render()).filtros).toEqual(before); expect(exportProps134(app.render()).disabled).toBe(true);
    lote.onBusy(false); button134(app.render(), 'Atrasados').props.onClick();
    expect(ids134(app.render())).toEqual([1, 42]); expect(text(app.render())).toContain('0 de 20 selecionados');
  });

  it('busy de etiquetas também bloqueia handlers sem fechar editor; ao liberar permite a troca', () => {
    let editor: any;
    const renderEtiquetas = vi.fn(props => { editor = props; return null; });
    const app = mount134({ renderEtiquetas });
    button134(app.render(), 'Editar etiquetas #1').props.onClick(); app.render(); editor.onBusy(true);
    for (const label of ['Atrasados', 'Em dia', 'Todos os vencimentos', 'Agrupar em pastas por cliente', 'Limpar filtros']) {
      const control = button134(app.render(), label); expect(control.props.disabled).toBe(true); control.props.onClick();
      expect(exportProps134(app.render()).filtros.vencimento).toBe('todos');
      expect(exportProps134(app.render()).filtros.modo).toBe('cards');
      expect(editor.editor.contratoId).toBe(1);
    }
    expect(exportProps134(app.render()).disabled).toBe(true);
    editor.onBusy(false); button134(app.render(), 'Em dia').props.onClick(); renderEtiquetas.mockClear();
    const tree = app.render(); expect(renderEtiquetas).not.toHaveBeenCalled(); expect(ids134(tree)).toEqual([2, 3, 42]);
  });

  it('controle de pastas está visível fora dos avançados, agrupa por identidade e mantém contratos montados', () => {
    const app = mount134(), initial = app.render(), advanced = detail134(initial, 'Filtros avançados e organização');
    const control = button134(initial, 'Agrupar em pastas por cliente');
    expect(treeNodes(group134(initial), n => n === control)).toHaveLength(1);
    expect(treeNodes(advanced, n => n === control)).toHaveLength(0);
    control.props.onClick(); const tree = app.render();
    expect(button134(tree, 'Mostrar cards').props['aria-pressed']).toBe(true);
    const folders = one134(tree, n => n.props?.['aria-label'] === 'Pastas por identidade do cliente');
    const alfa = treeNodes(folders, n => n.type === 'details' && n.key === 101);
    expect(alfa).toHaveLength(1); expect(ids134(alfa[0])).toEqual([1, 3]);
    expect(text(treeNodes(alfa[0], n => n.type === 'summary')[0])).toBe('Pessoa fictícia Alfa — cliente # 101 — 2 validados filtrados');
    expect(alfa[0].props.open).toBeUndefined(); expect(alfa[0].props.onToggle).toBeUndefined();
    expect(exportProps134(tree).items.map((i: { id: number }) => i.id)).toEqual([1, 2, 3, 4, 5, 7, 8, 42]);
    expect(exportProps134(tree).filtros.modo).toBe('pastas'); expectUnavailable134(tree);
    expect(coverageText134(tree)).toBe(coverageText134(initial)); expect(totalsText134(tree)).toBe(totalsText134(initial));
  });

  it('Limpar filtros usa o handler original: restaura sete filtros, limpa seleção/editor e preserva modo', () => {
    const renderCobranca = vi.fn((_props: LoteProps134) => null), renderEtiquetas = vi.fn((_props: EtiquetasProps134) => null);
    const app = mount134({ renderCobranca, renderEtiquetas });
    button134(app.render(), 'Agrupar em pastas por cliente').props.onClick();
    button134(app.render(), 'Todos').props.onClick();
    search134(app.render()).props.onChange({ target: { value: 'Alfa' } });
    select134(app.render(), 'Cobrador no escopo').props.onChange({ target: { value: '71' } });
    select134(app.render(), 'Etiqueta').props.onChange({ target: { value: 'nome:Etiqueta fictícia' } });
    button134(app.render(), 'Atrasados').props.onClick();
    button134(app.render(), 'Selecionar para cobrar').props.onClick(); button134(app.render(), 'Selecionar visíveis').props.onClick();
    app.render(); expect(renderCobranca.mock.lastCall?.[0].contratoIds).toEqual([1]);
    button134(app.render(), 'Limpar filtros').props.onClick();
    expect(text(app.render())).toContain('0 de 20 selecionados');
    button134(app.render(), 'Editar etiquetas #1').props.onClick(); app.render();
    expect(renderEtiquetas.mock.lastCall?.[0].editor?.contratoId).toBe(1);
    button134(app.render(), 'Limpar filtros').props.onClick(); renderEtiquetas.mockClear(); const tree = app.render();
    expect(renderEtiquetas).not.toHaveBeenCalled();
    expect(exportProps134(tree).filtros).toEqual({ ...initialFilters134, cobrador: 'Todos no escopo autorizado', etiqueta: 'Todas', modo: 'pastas' });
    expect(exportProps134(tree).items).toEqual(controles67.filtrarLista67(app.props.data, initialFilters134));
    expect(app.props.onRefresh).not.toHaveBeenCalled();
  });
});

describe('ListaSimples134 — exportação montada e expansão exclusivamente nativa', () => {
  it('ExportarLista66 recebe data original, items filtrados e exatamente os quatro props anteriores', () => {
    const app = mount134(), tree = app.render(), props = exportProps134(tree);
    expect(Object.keys(props).filter(key => key !== 'children').sort()).toEqual(['data', 'disabled', 'filtros', 'items']);
    expect(props.data).toBe(app.props.data);
    expect(props.items).toEqual(controles67.filtrarLista67(app.props.data, initialFilters134));
    expect(props.filtros).toEqual({ ...initialFilters134, cobrador: 'Todos no escopo autorizado', etiqueta: 'Todas', modo: 'cards' });
    expect(props.disabled).toBe(false);
    const detail = detail134(tree, 'Relatórios e exportação');
    expect(treeNodes(detail, n => n === exportNode134(tree))).toHaveLength(1);
    expect(detail.props.open).toBeUndefined(); expect(detail.props.onToggle).toBeUndefined();
    const html = ssr134();
    expect(html).toMatch(/<details[^>]*><summary[^>]*>Relatórios e exportação<\/summary><section data-testid="exportar66-visual134"/);
    expect(html).toContain('Exportador visual fictício134');
  });

  it('props66 mantêm os rótulos anteriores de cobrador/etiqueta, inclusive sem e indisponível', () => {
    const app = mount134();
    for (const [value, expected] of [['todos', 'Todos no escopo autorizado'], ['71', 'Cobrador fictício'], ['sem', 'Sem cobrador confirmado'], ['999', 'Cobrador indisponível']]) {
      select134(app.render(), 'Cobrador no escopo').props.onChange({ target: { value } });
      expect(exportProps134(app.render()).filtros.cobrador).toBe(expected);
    }
    for (const [value, expected] of [['todos', 'Todas'], ['sem', 'Sem etiquetas confirmadas'], ['nome:Etiqueta fictícia', 'Etiqueta fictícia']]) {
      select134(app.render(), 'Etiqueta').props.onChange({ target: { value } });
      expect(exportProps134(app.render()).filtros.etiqueta).toBe(expected);
    }
    expect(exportProps134(app.render()).data).toBe(app.props.data);
  });

  it('isFetching desabilita exportação/refresh, mas não acrescenta um busy novo aos atalhos', () => {
    const app = mount134({ isFetching: true }), tree = app.render();
    expect(exportProps134(tree).disabled).toBe(true); expect(button134(tree, 'Atualizar consulta segura').props.disabled).toBe(true);
    for (const [value] of shortcuts134) expect(shortcut134(tree, value).props.disabled).toBe(false);
    shortcut134(tree, 'atrasados').props.onClick();
    expect(exportProps134(app.render()).filtros.vencimento).toBe('atrasados');
    expect(app.props.onRefresh).not.toHaveBeenCalled();
  });

  it('abrir/fechar details não dispara handler nem muda slots, filtros, seleção, editor ou props66', () => {
    let lote: any, editor: any;
    const renderCobranca = vi.fn(props => { lote = props; return null; });
    const renderEtiquetas = vi.fn(props => { editor = props; return null; });
    const app = mount134({ renderCobranca, renderEtiquetas });
    button134(app.render(), 'Agrupar em pastas por cliente').props.onClick();
    button134(app.render(), 'Selecionar para cobrar').props.onClick(); button134(app.render(), 'Selecionar visíveis').props.onClick();
    let tree = app.render(); expect(lote.contratoIds).toEqual([1, 2, 3]);
    const assertNativeOnly = () => {
      const slots = JSON.stringify(app.hooks.slots), original = exportProps134(tree), originalIds = ids134(tree);
      const details = treeNodes(tree, n => n.type === 'details'); expect(details.length).toBeGreaterThan(4);
      // Não se simula React/browser: altera-se apenas o atributo DOM representado.
      // Ausência de callback + AST acima prova que a expansão nativa não escreve state.
      for (const detail of details) {
        expect(detail.props.open).toBeUndefined(); expect(detail.props.onToggle).toBeUndefined();
        expect(detail.props.onClick).toBeUndefined(); expect(detail.props.onKeyDown).toBeUndefined();
        for (const open of [true, false]) {
          detail.props.open = open;
          expect(exportProps134(tree)).toBe(original);
          expect(JSON.stringify(app.hooks.slots)).toBe(slots);
        }
      }
      tree = app.render();
      expect(JSON.stringify(app.hooks.slots)).toBe(slots);
      expect(exportProps134(tree).filtros).toEqual(original.filtros);
      expect(exportProps134(tree).items).toEqual(original.items); expect(exportProps134(tree).data).toBe(original.data);
      expect(ids134(tree)).toEqual(originalIds);
      expect(treeNodes(detail134(tree, 'Relatórios e exportação'), n => n.type === ExportarLista66)).toHaveLength(1);
    };
    assertNativeOnly(); expect(lote.contratoIds).toEqual([1, 2, 3]); expect(text(tree)).toContain('3 de 20 selecionados');
    button134(tree, 'Editar etiquetas #1').props.onClick(); tree = app.render();
    expect(editor.editor.contratoId).toBe(1); const originalEditor = editor.editor;
    assertNativeOnly(); expect(editor.editor).toBe(originalEditor);
    expect(text(tree)).toContain('0 de 20 selecionados'); expect(app.props.onRefresh).not.toHaveBeenCalled();
  });
});

describe('ListaSimples134 — fallback real e matriz estrita de guardas', () => {
  it('auth não confirmada/owner inválido oculta cache e nem monta query segura em toda a matriz existente ampliada', () => {
    const matrix: [string, Record<string, any>][] = [
      ['fetching', { isFetching: true }], ['error', { isError: true }], ['loading', { isLoading: true }], ['pending', { isPending: true }],
      ['null', { data: null }], ['absent', { data: undefined }],
      ...[0, -1, 1.5, '41', NaN, Infinity, 2147483648, undefined].map(id => [`owner ${String(id)}`, { data: { id, role: 'user' } }] as [string, Record<string, any>]),
    ];
    for (const [state, patch] of matrix) {
      const app = fallback134(patch), retryStrict = vi.fn(), html = app.render({ onRetryStrict: retryStrict });
      expect(app.safe, state).not.toHaveBeenCalled();
      expect(html, state).not.toMatch(/Pessoa fictícia|PII_FICTICIA|R\$|exportar66-visual134|reconciliacao-vinculos/);
      expect(html, state).toContain('<h1 class="text-2xl font-bold">Empréstimos</h1>');
      expect(html).toContain('href="/contratos/novo"'); expect(html).toContain('Confirmar sessão novamente');
      expect(html).toContain(patch.isError ? 'role="alert"' : 'role="status"');
      expect(app.auth).toHaveBeenCalledWith(undefined, { retry: false, staleTime: 0 });
      expect(app.authRefetch).not.toHaveBeenCalled(); expect(retryStrict).not.toHaveBeenCalled();
    }
  });

  it('query segura em erro/espera/ausência ou wrongOwner nunca exibe cache, zeros ou exportador', () => {
    const matrix: [string, Record<string, any>][] = [
      ['error', { isError: true }], ['pending', { isPending: true }], ['loading', { isLoading: true }],
      ['fetching', { isFetching: true }], ['absent', { data: undefined }],
      ['wrongOwner', { data: freeze134({ ...lista134(), userId: 99 }) }],
    ];
    for (const [state, patch] of matrix) {
      const app = fallback134({}, patch), html = app.render();
      expect(html, state).not.toMatch(/Pessoa fictícia|PII_FICTICIA|R\$|exportar66-visual134|Nenhum empréstimo no escopo/);
      expect(html).toContain('<h1 class="text-2xl font-bold">Empréstimos</h1>'); expect(html).toContain('href="/contratos/novo"');
      expect(app.safe).toHaveBeenCalledWith(undefined, { enabled: true, retry: false, staleTime: 0, gcTime: 0, refetchOnMount: 'always' });
      expect(html).toContain(state === 'error' || state === 'wrongOwner' ? 'Não foi possível confirmar a leitura segura para a sessão atual.' : 'Confirmando os dados da consulta segura...');
      expect(app.safeRefetch).not.toHaveBeenCalled();
    }
  });

  it('fallback saudável monta parent real com título novo, permissões antigas e sem retry strict', () => {
    const retryStrict = vi.fn();
    for (const role of ['user', 'koletor', 'admin']) {
      const app = fallback134({ data: { id: 41, role } }), html = app.render({ onRetryStrict: retryStrict, isRetryingStrict: true });
      expect(html).toContain('<h1 class="text-2xl font-bold">Empréstimos</h1>');
      expect(html).not.toContain('Empréstimos — leitura segura'); expect(html).not.toContain('Tentar leitura completa');
      expect(cardHtml134(html)).toContain('text-3xl'); expect(plain134(cardHtml134(html))).toContain('A receber: R$ 789,01');
      expect(html).toContain('Relatórios e exportação'); expect(html).toContain('exportar66-visual134');
      expect(html.includes('href="/reconciliacao-vinculos"')).toBe(role === 'user');
      expect(app.safe).toHaveBeenCalledWith(undefined, { enabled: true, retry: false, staleTime: 0, gcTime: 0, refetchOnMount: 'always' });
      expect(app.authRefetch).not.toHaveBeenCalled(); expect(app.safeRefetch).not.toHaveBeenCalled();
    }
    expect(retryStrict).not.toHaveBeenCalled();
  });
});
