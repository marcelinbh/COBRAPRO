// @vitest-environment node
/** PREPARADO, NÃO EXECUTADO nesta entrega. SSR da importação real + AST do fonte real.
 * Sem node:vm, transpile/eval, HTTP, SQL ou navegador. Filhos financeiros são stubs:
 * isto prova navegação/apresentação e preservação do contrato, não executa finanças.
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { coberturaPropria90 } from '../client/src/lib/parcelasCobertura90Boundary';
import { idContratoAcao62 } from '../client/src/lib/acoesListaEmprestimo62';
import { AVISO_COBERTURA90, MENSAGEM_INDISPONIVEL90 } from '../shared/parcelas90Leitura';
import { listarRegistrosEmprestimos } from './services/emprestimosLeitura';

const mock = vi.hoisted(() => ({
  states: {} as Record<string, any>, calls: [] as Array<{ path: string; input: unknown; options: any }>,
  denied: vi.fn(() => { throw new Error('Writer/envio não autorizado pelo teste112'); }),
}));
vi.mock('../client/src/lib/trpc', () => {
  const query = (path: string) => ({ useQuery: (input: unknown, options: any) => {
    mock.calls.push({ path, input, options });
    if (!(path in mock.states)) throw new Error(`Consulta inesperada: ${path}`);
    return { ...mock.states[path], refetch: mock.denied };
  } });
  return { trpc: {
    auth: { me: query('auth') }, contratos: { historicoSessao: query('session') },
    parcelas: { listCobertura90: query('rows') },
    useUtils: mock.denied, whatsapp: { enviar: { useMutation: mock.denied } },
  } };
});
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pt' } }) }));
vi.mock('../client/src/components/RecebimentoValidado', () => ({
  RecebimentoValidado: (props: any) => React.createElement('span', {
    'data-receber': props.parcelaId, 'data-contrato': props.contratoId,
    'data-renovacao': String(props.permitirRenovacao), 'data-sessao': String(props.revalidarSessaoAoMontar),
  }, 'Receber / conferir'),
}));
vi.mock('../client/src/components/ObservacaoDisponibilidade109', () => ({
  ObservacaoDisponibilidade109: ({ tipo }: any) => React.createElement('aside', { 'data-observacao': tipo }),
}));
import Parcelas from '../client/src/pages/Parcelas';

const BASE = 'c76a898b43c5ab9e4b58aa466a14e64a5dccf53b';
const FILE = 'client/src/pages/Parcelas.tsx';
const cwd = new URL('..', import.meta.url);
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const baseline = execFileSync('git', ['show', `${BASE}:${FILE}`], { cwd, encoding: 'utf8', maxBuffer: 1024 * 1024 });
const source = read(FILE);
const sha = (value: string) => createHash('sha256').update(value).digest('hex');
const parse = (path: string, value = read(path)) => ts.createSourceFile(path, value, ts.ScriptTarget.Latest, true, path.endsWith('tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
const ast = parse(FILE, source), old = parse(FILE, baseline);
function nodes<T extends ts.Node>(root: ts.Node, guard: (node: ts.Node) => node is T): T[];
function nodes(root: ts.Node, guard: (node: ts.Node) => boolean): ts.Node[];
function nodes(root: ts.Node, guard: (node: ts.Node) => boolean): ts.Node[] {
  const found: ts.Node[] = [];
  const visit = (node: ts.Node) => { if (guard(node)) found.push(node); ts.forEachChild(node, visit); };
  visit(root); return found;
}
function one<T>(values: T[], label: string): T {
  if (values.length !== 1) throw new Error(`${label}: esperado 1, encontrados ${values.length}`);
  return values[0];
}
const attrs = (node: ts.JsxElement | ts.JsxSelfClosingElement) => ts.isJsxElement(node) ? node.openingElement.attributes.properties : node.attributes.properties;
const tag = (node: ts.JsxElement | ts.JsxSelfClosingElement) => (ts.isJsxElement(node) ? node.openingElement.tagName : node.tagName).getText();
const attr = (node: ts.JsxElement | ts.JsxSelfClosingElement, name: string) => attrs(node).find(a => ts.isJsxAttribute(a) && a.name.getText() === name) as ts.JsxAttribute | undefined;
const jsxText = (node: ts.JsxElement) => node.children.filter(ts.isJsxText).map(n => n.text).join(' ').replace(/\s+/g, ' ').trim();
const link = one(nodes(ast, ts.isJsxElement).filter(n => tag(n) === 'a' && jsxText(n) === 'Abrir operações'), 'link real');
const banner = one(nodes(ast, ts.isJsxElement).filter(n => tag(n) === 'p' && jsxText(n).startsWith('Receber / conferir oferece')), 'banner atual');
const oldBanner = one(nodes(old, ts.isJsxElement).filter(n => tag(n) === 'p' && jsxText(n).startsWith('Recebimentos de empréstimos novos')), 'banner legado');
const declarations = (root: ts.SourceFile, name: string) => one(nodes(root, ts.isVariableDeclaration).filter(n => n.name.getText(root) === name), name);
const fullLine = (root: ts.SourceFile, node: ts.Node) => ({
  start: root.text.lastIndexOf('\n', node.getStart(root) - 1) + 1,
  end: root.text.indexOf('\n', node.getEnd()) + 1,
});
const hrefExpression = () => {
  const initializer = attr(link, 'href')?.initializer;
  if (!initializer || !ts.isJsxExpression(initializer) || !initializer.expression || !ts.isTemplateExpression(initializer.expression)) throw new Error('href deve ser template real');
  return initializer.expression;
};
// Só interpreta a forma exata auditada: não executa JS extraído nem copia regra de autorização.
function hrefFromMarkup(contratoId: number): string {
  const expression = hrefExpression(), span = one([...expression.templateSpans], 'interpolação');
  if (span.expression.getText(ast) !== 'parcela.contratoId') throw new Error('identidade inesperada');
  return expression.head.text + String(contratoId) + span.literal.text;
}
const state = (data: any, flags = {}) => ({ data, error: null, isSuccess: true, status: 'success', fetchStatus: 'idle', isPending: false, isLoading: false, isFetching: false, isError: false, ...flags });
const row = (id = 151, status = 'pendente', whatsapp: string | null = null) => ({
  id, contratoId: 25, clienteId: 16, clienteNome: `VALIDADA112-${id}`, clienteWhatsapp: whatsapp, clienteChavePix: null,
  numeroParcela: id - 150, numeroParcelas: 3, modalidade: 'mensal', valorOriginal: '100.00',
  valorPago: status === 'paga' ? '100.00' : status === 'parcial' ? '20.00' : '0.00', valorJuros: '0.00', valorMulta: '0.00',
  saldoResidual: status === 'paga' ? '0.00' : status === 'parcial' ? '80.00' : '100.00',
  dataVencimento: '2026-12-03', dataPagamento: status === 'paga' ? '2026-12-03T15:00:00Z' : null,
  status, statusFinanceiroOriginal: status, statusObrigacao: status === 'paga' ? 'paga' : 'aberta',
  obrigacaoAtual: status === 'paga' ? '0.00' : status === 'parcial' ? '80.00' : '100.00', componenteAdicional: '0.00', arquivada: false,
});
function dto(rows: any[] = [row()], partial = false, owner = 41) {
  const validated = new Set(rows.map(r => r.contratoId)).size, unavailable = partial ? 1 : 0;
  return { version: 'parcelas_read_coverage90_v1', userId: owner, dataReferencia: '2026-12-03', rows,
    validatedContractCollectors: [...new Set(rows.map(r => r.contratoId))].map(contratoId => ({ contratoId, koletorId: null })),
    unavailableContracts: partial ? [{ contratoId: 99, reason: 'residual_parcial_ambiguo51', message: MENSAGEM_INDISPONIVEL90 }] : [],
    coverage: { scopedContracts: validated + unavailable, validatedContracts: validated, unavailableContracts: unavailable,
      scopedParcelas: rows.length + unavailable, validatedParcelas: rows.length, returnedParcelas: rows.length,
      complete: !partial, filterMembership: partial ? 'unknown' : 'known' },
    totals: { scope: 'carteira_autorizada', state: partial ? 'unknown' : 'not_calculated', global: null },
    warning: partial ? AVISO_COBERTURA90 : null,
  };
}
function reset(role: unknown = undefined, data = dto()) {
  mock.calls = []; mock.denied.mockClear();
  mock.states = { auth: state({ id: 41, role }), session: state({ ownerId: 41, sessionScope: 'a'.repeat(64) }), rows: state(data) };
}
const render = () => renderToStaticMarkup(React.createElement(Parcelas));
const links = (html: string) => [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>\s*Abrir operações\s*<\/a>/g)].map(m => m[1]);
beforeEach(() => { vi.stubGlobal('React', React); vi.stubGlobal('window', { location: { search: '' } }); reset(); });
afterEach(() => vi.unstubAllGlobals());

describe('112 AST e inversa byte-exata contra base imutável', () => {
  it('somente banner, retirada do legado inerte e link; todos os demais bytes/regiões intactos', () => {
    expect(sha(baseline)).toBe('645b7b20b46f2fa64c3ba67d5c0b80f61bfa8868b189c7d65ef1f37a276c7dac');
    const oldWhatsapp = declarations(old, 'temWhatsapp');
    const removedStart = baseline.indexOf('\n', declarations(old, 'diasAtraso').getEnd()) + 1;
    const removedEnd = fullLine(old, oldWhatsapp).end;
    expect(baseline.slice(removedStart, removedEnd)).toContain('// Cobrança continua bloqueada:');
    const oldConditional = one(nodes(old, ts.isJsxExpression).filter(n => n.expression && ts.isBinaryExpression(n.expression) && n.expression.left.getText(old) === 'temWhatsapp'), 'condicional legado');
    const legacyRange = fullLine(old, oldConditional), linkRange = fullLine(ast, link);
    const receive = one(nodes(ast, ts.isJsxSelfClosingElement).filter(n => tag(n) === 'RecebimentoValidado' && n.getText(ast).includes('\n')), 'recebimento não pago intacto');
    const restoreAt = fullLine(ast, receive).start;
    const declarationAt = source.indexOf('\n', declarations(ast, 'diasAtraso').getEnd()) + 1;
    const edits = [
      { start: banner.getStart(ast), end: banner.getEnd(), text: oldBanner.getText(old) },
      { start: declarationAt, end: declarationAt, text: baseline.slice(removedStart, removedEnd) },
      { start: linkRange.start, end: linkRange.end, text: '' },
      { start: restoreAt, end: restoreAt, text: baseline.slice(legacyRange.start, legacyRange.end) },
    ].sort((a, b) => a.start - b.start);
    let cursor = 0, reconstructed = '', baselineCursor = 0;
    for (const edit of edits) {
      const intact = source.slice(cursor, edit.start);
      expect(sha(intact), `região intacta em ${cursor}`).toBe(sha(baseline.slice(baselineCursor, baselineCursor + intact.length)));
      reconstructed += intact + edit.text; baselineCursor += intact.length + edit.text.length; cursor = edit.end;
    }
    const tail = source.slice(cursor);
    expect(sha(tail)).toBe(sha(baseline.slice(baselineCursor)));
    reconstructed += tail;
    expect(reconstructed).toBe(baseline);
    expect(sha(reconstructed)).toBe(sha(baseline));
  });
  it('queries, opções, handlers, guards, efeitos e Receber / conferir permanecem iguais', () => {
    const texts = (root: ts.SourceFile, guard: (node: ts.Node) => boolean) => nodes(root, guard).map(n => n.getText(root));
    const hookCall = (node: ts.Node) => ts.isCallExpression(node) &&
      ['useQuery', 'useMutation', 'useState', 'useRef', 'useEffect', 'useMemo'].includes(
        ts.isPropertyAccessExpression(node.expression) ? node.expression.name.text : node.expression.getText());
    expect(texts(ast, hookCall)).toEqual(texts(old, hookCall));
    for (const name of ['onClick', 'onClickCapture', 'onSuccess']) {
      const predicate = (n: ts.Node) => ts.isJsxAttribute(n) && n.name.getText() === name;
      expect(texts(ast, predicate)).toEqual(texts(old, predicate));
    }
    const receives = (root: ts.SourceFile) => nodes(root, ts.isJsxSelfClosingElement).filter(n => tag(n) === 'RecebimentoValidado').map(n => n.getText(root));
    expect(receives(ast)).toEqual(receives(old)); expect(receives(ast)).toHaveLength(2);
    const disabled = (root: ts.SourceFile) => texts(root, n => ts.isJsxAttribute(n) && n.name.getText() === 'disabled');
    // Somente o disabled literal do botão sem handler desaparece.
    expect(disabled(ast)).toEqual(disabled(old).filter(text => text !== 'disabled'));
  });
  it('href real usa somente contratoId, sem owner, payload financeiro, handlers ou envio', () => {
    expect(attrs(link).map(a => ts.isJsxAttribute(a) ? a.name.getText() : 'spread')).toEqual(['href', 'className']);
    const expression = hrefExpression();
    expect(expression.head.text).toBe('/emprestimos/');
    expect(expression.templateSpans).toHaveLength(1);
    expect(expression.templateSpans[0].expression.getText(ast)).toBe('parcela.contratoId');
    expect(expression.templateSpans[0].literal.text).toBe('#manutencao-financeira');
    expect(nodes(link, ts.isCallExpression)).toHaveLength(0);
    expect(link.getText(ast)).not.toMatch(/owner|userId|valor|saldo|onClick|disabled|send|mutate|UUID/i);
    const ancestors: string[] = []; for (let p = link.parent; p; p = p.parent) if (ts.isJsxExpression(p)) ancestors.push(p.getText(ast));
    expect(ancestors.some(v => v.startsWith('{pronta && cobertura !== null'))).toBe(true);
    expect(ancestors.some(v => v.startsWith('{filtradas?.map(parcela'))).toBe(true);
    expect(ancestors.some(v => v.startsWith('{temWhatsapp') || v.startsWith("{parcela.status"))).toBe(false);
  });
  it('banner descreve operações existentes e prévia, sem revisão pendente ou promessas ausentes', () => {
    const text = jsxText(banner);
    for (const value of ['Receber / conferir', 'ficha', 'desconto futuro', 'conforme elegibilidade', 'prévia antes de confirmar', 'não são cotação', 'desconto no recebimento não está disponível', 'não envia cobrança automaticamente']) expect(text).toContain(value);
    expect(text).not.toMatch(/revisão|todos liberados|total atualizado|lembretes.*disponíveis|continuam indisponíveis/i);
    expect(source).not.toContain('Cobrar bloqueado');
  });
});

describe('112 encadeamento real App → ficha → âncora e revalidação própria', () => {
  it('rota real monta o wrapper que importa a ficha; âncora contém manutenção implementada', () => {
    const app = parse('client/src/App.tsx');
    const route = one(nodes(app, ts.isJsxSelfClosingElement).filter(n => tag(n) === 'Route' && attr(n, 'path')?.initializer?.getText(app) === '"/emprestimos/:id"'), 'rota App');
    expect(attr(route, 'component')?.initializer?.getText(app)).toBe('{EmprestimoDetalhesPage}');
    expect(declarations(app, 'EmprestimoDetalhesPage').getText(app)).toContain('<DashboardLayout><EmprestimoDetalhes /></DashboardLayout>');
    expect(app.statements.filter(ts.isImportDeclaration).some(n => n.importClause?.name?.text === 'EmprestimoDetalhes' && n.moduleSpecifier.getText(app) === '"./pages/EmprestimoDetalhes"')).toBe(true);
    const detail = parse('client/src/pages/EmprestimoDetalhes.tsx');
    const anchor = one(nodes(detail, ts.isJsxElement).filter(n => attr(n, 'id')?.initializer?.getText(detail) === '"manutencao-financeira"'), 'âncora concreta');
    expect(nodes(anchor, ts.isJsxSelfClosingElement).map(tag)).toContain('ManutencaoJuros48');
    expect(declarations(detail, 'emprestimoId').initializer?.getText(detail)).toBe('idContratoAcao62(id) ?? 0');
    expect(declarations(detail, 'ficha78').initializer?.getText(detail)).toContain('trpc.contratos.obterDetalhes.useQuery');
    expect(declarations(detail, 'emprestimo').initializer?.getText(detail)).toBe('leitura78.pronta && consultaPronta78(ficha78) && propria78 && !leitura78.busy ? ficha78.data : undefined');
    expect(declarations(detail, 'propria78').initializer?.getText(detail)).toContain('fichaPropria78(ficha78.data, leitura78.ownerId, emprestimoId)');
    expect(hrefFromMarkup(25)).toBe('/emprestimos/25#manutencao-financeira');
    // A âncora é HTML nativa. Não é um hash62 que abre diálogo ou executa operação.
  });
  it('destino usa protectedProcedure e owner da sessão; leitor próprio recusa row foreign/malformed', async () => {
    const router = parse('server/routers.ts');
    const procedure = one(nodes(router, ts.isPropertyAssignment).filter(n => n.name.getText(router) === 'obterDetalhes'), 'procedure real').getText(router);
    for (const value of ['obterDetalhes: protectedProcedure', '.input(z.object({ id: z.number().int().positive() }))', 'listarRegistrosEmprestimos(criarQuery, ctx.user.id)', ".eq('id', input.id)", ".eq('user_id', ctx.user.id)", 'p.contrato_id !== input.id || p.cliente_id !== cliente.id', 'lerProjecaoVinculada51(supabase, ctx.user.id']) expect(procedure).toContain(value);
    expect(procedure).not.toMatch(/input\.(ownerId|userId)|\.mutation\(/);
    const query = (rows: any[]) => () => ({ range: async () => ({ data: rows, count: rows.length, error: null }) });
    await expect(listarRegistrosEmprestimos(query([{ id: 25, user_id: 41 }]), 41)).resolves.toEqual([{ id: 25, user_id: 41 }]);
    for (const record of [{ id: 25, user_id: 42 }, { id: 25 }, { id: '../25', user_id: 41 }, { id: 0, user_id: 41 }]) await expect(listarRegistrosEmprestimos(query([record]), 41)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    for (const id of ['../25', '25?ownerId=42', '25#other', '0', '-1', '01', '2147483648']) expect(idContratoAcao62(id)).toBeNull();
  });
});

describe('112 SSR real: linhas comprovadas, roles e cobertura parcial', () => {
  it.each(['user', 'admin', 'koletor', undefined])('role=%s mantém acesso sem WhatsApp, inclusive paga/parcial; zero writers', role => {
    const data = dto([row(), row(152, 'parcial', '5511999999999'), row(153, 'paga')]); reset(role, data);
    const html = render(); expect(links(html)).toEqual(Array(3).fill(hrefFromMarkup(25)));
    for (const id of [151, 152, 153]) expect(html).toContain(`data-receber="${id}" data-contrato="25" data-renovacao="true" data-sessao="false"`);
    expect(mock.calls.map(c => c.path)).toEqual(['auth', 'session', 'rows']);
    expect(mock.calls[2].input).toEqual({ arquivo: 'operacional', sessionScope: 'a'.repeat(64) });
    expect(mock.denied).not.toHaveBeenCalled();
    reset('user', data); expect(render()).toBe(html);
  });
  it('mixed parcial só oferece link para B; placeholder A não ganha ação nem payload', () => {
    reset('user', dto([row()], true)); const html = render();
    expect(links(html)).toEqual([hrefFromMarkup(25)]); expect(html).toContain(AVISO_COBERTURA90);
    const note = one([...html.matchAll(/<div[^>]*role="note"[^>]*>([\s\S]*?)<\/div>/g)].map(m => m[1]), 'placeholder');
    expect(note).toContain('Contrato #99'); expect(note).not.toMatch(/href=|data-receber|button/);
    expect(mock.denied).not.toHaveBeenCalled();
  });
  it.each([true, false])('sem B, partial=%s não inventa acesso ou saldo', partial => {
    reset('user', dto([], partial)); const html = render(); expect(links(html)).toEqual([]);
    expect(html).not.toContain('data-receber');
    if (partial) expect(html).toContain('Não é vazio confirmado');
    else expect(html).toContain('Nenhuma parcela no escopo autorizado desta leitura completa');
  });
  it.each(['envelope foreign', 'row foreign', 'row user_id foreign', 'row owner foreign', 'contrato malformed', 'parcela malformed', 'cliente malformed', 'contrato indisponível'])('%s é recusado pela boundary REAL antes de qualquer link', mode => {
    const data = dto([row()], true);
    if (mode === 'envelope foreign') data.userId = 42;
    else if (mode === 'row foreign') Object.assign(data.rows[0], { userId: 42 });
    else if (mode === 'row user_id foreign') Object.assign(data.rows[0], { user_id: 42 });
    else if (mode === 'row owner foreign') Object.assign(data.rows[0], { ownerId: 42 });
    else if (mode === 'contrato malformed') data.rows[0].contratoId = '../25';
    else if (mode === 'parcela malformed') data.rows[0].id = 0;
    else if (mode === 'cliente malformed') data.rows[0].clienteId = -1;
    else data.rows[0].contratoId = 99;
    expect(coberturaPropria90(data, 41)).toBeNull(); reset('user', data);
    const html = render(); expect(links(html)).toEqual([]); expect(html).not.toContain('VALIDADA112'); expect(mock.denied).not.toHaveBeenCalled();
  });
  it.each(['auth', 'session', 'rows'])('stale %s não vaza link nem recebimento', path => {
    mock.states[path] = state(mock.states[path].data, { isFetching: true, fetchStatus: 'fetching' });
    const html = render(); expect(links(html)).toEqual([]); expect(html).not.toContain('data-receber');
    expect(mock.denied).not.toHaveBeenCalled();
  });
});
