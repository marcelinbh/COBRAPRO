// @vitest-environment node
/** Etapa140 — preparado, NÃO executado pelo autor.
 * O parent deve incluir test140 no harness: a configuração original não o descobre.
 * Leitura local e git show BASE:path apenas; sem rede, DB, browser ou writers.
 * SSR extrai o return JSX real: React/ReactDOM reais, estado fixture explícito,
 * bordas UI/filhos mockadas. Não simula hooks, effects, portais, layout ou E2E.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import postcss from 'postcss';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { BASE140, hashes140, sha256140, stripCliente140, stripLoan140, stripNovoContrato140 } from './visual140.baseline';

const root140 = new URL('../', import.meta.url);
const specs140 = [
  { key: 'loan', name: 'EmprestimoMultimodalCriar', metadata: hashes140.loan, strip: stripLoan140, css: "import './emprestimo140.css';\n" },
  { key: 'novo', name: 'NovoContrato', metadata: hashes140.novo, strip: stripNovoContrato140, css: '' },
  { key: 'cliente', name: 'NovoClienteModal', metadata: hashes140.cliente, strip: stripCliente140, css: 'import "@/components/cliente140.css";\n' },
] as const;
type Spec140 = typeof specs140[number];
const current140 = (spec: Spec140): string => readFileSync(new URL(spec.metadata.path, root140), 'utf8');
const baselineCache140 = new Map<string, Buffer>();
function baseBytes140(spec: Spec140): Buffer {
  let bytes = baselineCache140.get(spec.metadata.path);
  if (!bytes) {
    bytes = execFileSync('git', ['show', `${BASE140}:${spec.metadata.path}`], {
      cwd: fileURLToPath(root140), encoding: 'buffer', maxBuffer: 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    baselineCache140.set(spec.metadata.path, bytes);
  }
  return bytes;
}
const base140 = (spec: Spec140): string => baseBytes140(spec).toString('utf8');
function ast140(source: string, name = 'source140.tsx'): ts.SourceFile {
  return ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
function visit140(node: ts.Node, action: (node: ts.Node) => void): void {
  action(node); ts.forEachChild(node, child => { visit140(child, action); });
}
function fn140(ast: ts.SourceFile, name: string): ts.FunctionDeclaration {
  const found = ast.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === name);
  if (!found?.body) throw new Error(`Função real ausente: ${name}`);
  return found;
}
function return140(ast: ts.SourceFile, name: string): ts.ReturnStatement {
  const found = fn140(ast, name).body!.statements.find(ts.isReturnStatement);
  if (!found?.expression) throw new Error(`Return JSX principal ausente: ${name}`);
  return found;
}
type Opening140 = ts.JsxOpeningElement | ts.JsxSelfClosingElement;
function openings140(node: ts.Node): Opening140[] {
  const found: Opening140[] = [];
  visit140(node, child => { if (ts.isJsxOpeningElement(child) || ts.isJsxSelfClosingElement(child)) found.push(child); });
  return found;
}
function attr140(node: Opening140, name: string): ts.JsxAttribute | undefined {
  return node.attributes.properties.find((attr): attr is ts.JsxAttribute => ts.isJsxAttribute(attr) && attr.name.getText() === name);
}
function value140(node: Opening140, name: string): string | undefined {
  const initializer = attr140(node, name)?.initializer;
  if (!initializer) return undefined;
  if (ts.isStringLiteral(initializer)) return initializer.text;
  if (ts.isJsxExpression(initializer)) return initializer.expression?.getText();
  return initializer.getText();
}
function tag140(node: Opening140): string { return node.tagName.getText(); }
function ancestor140(node: ts.Node, predicate: (candidate: ts.Node) => boolean): boolean {
  for (let parent = node.parent; parent; parent = parent.parent) if (predicate(parent)) return true;
  return false;
}
function underTag140(node: ts.Node, tag: string): boolean {
  return ancestor140(node, parent => ts.isJsxElement(parent) && tag140(parent.openingElement) === tag);
}
function jsxElement140(node: ts.Node, predicate: (opening: Opening140) => boolean): ts.JsxElement {
  const matches: ts.JsxElement[] = [];
  visit140(node, child => { if (ts.isJsxElement(child) && predicate(child.openingElement)) matches.push(child); });
  if (matches.length !== 1) throw new Error(`Esperado um elemento JSX exato; encontrados ${matches.length}`);
  return matches[0];
}
function withoutCss140(source: string, css: string): string {
  if (!css) return source;
  const at = source.indexOf(css);
  if (at < 0 || source.indexOf(css, at + 1) !== -1) throw new Error('Import visual deve ser exato e único');
  return source.slice(0, at) + source.slice(at + css.length);
}
function protected140(node: Opening140): boolean {
  return new Set(['input', 'textarea', 'select', 'option', 'button', 'a', 'fieldset',
    'Button', 'Input', 'Textarea', 'Switch', 'Select', 'SelectTrigger', 'SelectContent', 'SelectItem', 'SelectValue',
    'Dialog', 'DialogContent', 'DialogHeader', 'DialogTitle', 'ClienteEmprestimo133', 'ClienteNoEmprestimo125',
    'GarantiasCampos139', 'EmprestimoMultimodalCriar', 'EmprestimoSeguroCriar', 'ObservacaoDisponibilidade109']).has(tag140(node));
}
function signature140(node: Opening140, spec: Spec140): string {
  const tag = tag140(node);
  const attributes = node.attributes.properties.filter(attr => {
    if (!ts.isJsxAttribute(attr)) return true; // spreads são protegidos, nunca descartados.
    const name = attr.name.getText();
    if (name === 'className') return false;
    // Somente as ARIA novas de apresentação do CLIENT01; ARIA original restante é protegida.
    if (spec.key === 'cliente' && name === 'aria-current' && tag === 'button'
      && value140(node, 'onClick') === '() => { if (geracaoValida125()) setAba(a); }'
      && value140(node, 'aria-current') === 'aba === a ? "page" : undefined') return false;
    if (spec.key === 'cliente' && name === 'aria-label' && tag === 'a'
      && value140(node, 'href') === 'doc.url' && value140(node, 'aria-label') === '`Baixar ${doc.nome}`') return false;
    if (spec.key === 'cliente' && name === 'aria-label' && tag === 'Button'
      && value140(node, 'onClick') === '() => removerDocumento(idx)'
      && value140(node, 'aria-label') === '`Remover ${doc.nome}`') return false;
    return true;
  }).map(attr => attr.getText()).sort();
  return JSON.stringify([tag, attributes]);
}
function signatures140(ast: ts.SourceFile, spec: Spec140): string[] {
  return openings140(fn140(ast, spec.name)).filter(protected140).map(node => signature140(node, spec)).sort();
}
function hasJsx140(node: ts.Node): boolean {
  let found = false;
  visit140(node, child => { if (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child) || ts.isJsxFragment(child)) found = true; });
  return found;
}
function leaves140(node: ts.Node): string[] {
  const result: string[] = [];
  visit140(node, child => {
    if (ts.isJsxExpression(child) && child.expression && !hasJsx140(child.expression)) result.push(child.expression.getText());
  });
  return result.sort();
}
function gates140(node: ts.Node): string[] {
  const result: string[] = [];
  visit140(node, child => {
    if (ts.isConditionalExpression(child) && hasJsx140(child) && !hasJsx140(child.condition)) result.push(`?: ${child.condition.getText()}`);
    if (ts.isBinaryExpression(child) && hasJsx140(child.right) && !hasJsx140(child.left)) result.push(`${child.operatorToken.getText()} ${child.left.getText()}`);
  });
  return result.sort();
}
function removeOne140(values: readonly string[], value: string): string[] {
  const copy = [...values], at = copy.indexOf(value);
  if (at === -1) throw new Error(`Adição autorizada não encontrada: ${value}`);
  copy.splice(at, 1); return copy;
}
const loan140 = specs140[0], novo140 = specs140[1], cliente140 = specs140[2];

describe('etapa140: reversão integral local e contratos AST', () => {
  it.each(specs140)('$key: inversas recuperam TODOS os bytes e o hash da BASE git, não só trechos', spec => {
    const source = current140(spec), restored = Buffer.from(spec.strip(source), 'utf8'), baseline = baseBytes140(spec);
    expect(sha256140(source)).toBe(spec.metadata.final);
    expect(restored.equals(baseline)).toBe(true);
    expect(restored.byteLength).toBe(baseline.byteLength);
    expect(sha256140(restored)).toBe(spec.metadata.base);
    expect(sha256140(baseline)).toBe(spec.metadata.base);
  });

  it.each(specs140)('$key: inversa rejeita deriva, normalização, duplicação e segunda aplicação', spec => {
    const source = current140(spec);
    for (const corrupt of [source + '\n', source.replace(/\n/g, '\r\n'), source + source, '']) {
      expect(() => spec.strip(corrupt)).toThrow(/SHA-256 da fonte final divergiu/);
    }
    expect(() => spec.strip(base140(spec))).toThrow(/SHA-256 da fonte final divergiu/);
  });

  it.each(specs140)('$key: fonte atual e BASE têm AST TSX sem diagnósticos de parsing', spec => {
    for (const source of [current140(spec), base140(spec)]) {
      const ast = ast140(source, spec.metadata.path) as ts.SourceFile & { parseDiagnostics: readonly ts.Diagnostic[] };
      expect(ast.parseDiagnostics.map(diagnostic => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'))).toEqual([]);
      expect(return140(ast, spec.name).expression).toBeDefined();
    }
  });

  it.each(specs140)('$key: prefixo lógico inteiro anterior ao return principal fica byte-exato', spec => {
    const actual = withoutCss140(current140(spec), spec.css), before = base140(spec);
    const prefix = actual.slice(0, return140(ast140(actual), spec.name).getStart());
    const originalPrefix = before.slice(0, return140(ast140(before), spec.name).getStart());
    expect(Buffer.from(prefix).equals(Buffer.from(originalPrefix))).toBe(true);
    expect(sha256140(prefix)).toBe(sha256140(originalPrefix));
  });

  it.each([novo140, cliente140])('$key: todo o sufixo legado/listagem depois da função preserva bytes', spec => {
    const actual = current140(spec), before = base140(spec);
    const suffix = actual.slice(fn140(ast140(actual), spec.name).end);
    const baselineSuffix = before.slice(fn140(ast140(before), spec.name).end);
    expect(suffix.length).toBeGreaterThan(1000);
    expect(Buffer.from(suffix).equals(Buffer.from(baselineSuffix))).toBe(true);
    expect(sha256140(suffix)).toBe(sha256140(baselineSuffix));
  });

  it.each(specs140)('$key: atributos completos dos controles e filhos não mudam, salvo apresentação e UM Cancelar', spec => {
    let actual = signatures140(ast140(current140(spec)), spec);
    const expected = signatures140(ast140(base140(spec)), spec);
    expect(expected.length).toBeGreaterThan(0);
    if (spec.key === 'cliente') {
      const cancel = JSON.stringify(['Button', ['onClick={fecharModal125}', 'variant="outline"']]);
      expect(actual.filter(value => value === cancel).length).toBe(expected.filter(value => value === cancel).length + 1);
      actual = removeOne140(actual, cancel);
    }
    expect(actual).toEqual(expected);
  });

  it('preview e agenda usam as mesmas expressões financeiras, valores e datas da BASE', () => {
    const extract = (source: string) => jsxElement140(fn140(ast140(source), loan140.name), opening => value140(opening, 'aria-label') === 'Prévia do empréstimo');
    const actual = leaves140(extract(current140(loan140))), expected = leaves140(extract(base140(loan140)));
    expect(actual).toEqual(expected);
    for (const expression of ['moeda125(previa.valorPrincipal)', 'moeda125(previa.jurosTotal)', 'moeda125(previa.totalContrato)', 'datas[index]', 'data125(datas[index])', 'moeda125(parcela.valor)']) {
      expect(actual).toContain(expression);
    }
  });

  it('handlers financeiros e recuperação mantêm corpos completos byte-exatos e escolha de RPC', () => {
    const actualAst = ast140(current140(loan140)), beforeAst = ast140(base140(loan140));
    const bodies = (ast: ts.SourceFile) => {
      const declarations = new Map<string, string>();
      visit140(fn140(ast, loan140.name), node => { if (ts.isFunctionDeclaration(node) && node.name) declarations.set(node.name.text, node.getText()); });
      return declarations;
    };
    const actual = bodies(actualAst), expected = bodies(beforeAst);
    for (const name of ['atualizar', 'novoPayload', 'corrigirOuConcluir', 'novoPayloadGarantias139', 'corrigirGarantias139']) {
      expect(actual.get(name)).toBeDefined(); expect(actual.get(name)).toBe(expected.get(name));
    }
    const submit = openings140(fn140(actualAst, loan140.name)).find(node => tag140(node) === 'Button' && value140(node, 'className') === 'cp-loan140-primary');
    expect(submit).toBeDefined();
    expect(value140(submit!, 'onClick')).toBe('() => { if (!clienteOcupadoRef.current) return intent.enviar(novoPayloadGarantias139, payload => temGarantias139(payload) ? garantiasRpc139.criar.mutate(payload) : multimodalRpc.criar.mutate(payload)); }');
    expect(underTag140(submit!, 'details')).toBe(false);
    expect(value140(submit!, 'type')).toBe('button');
    expect(ancestor140(submit!, node => ts.isBinaryExpression(node) && node.left.getText() === '!intent.pendente?.confirmacao')).toBe(true);
  });

  it('todos os ramos JSX originais conservam condições; cliente adiciona só o Cancelar opcional', () => {
    for (const spec of specs140) {
      const actualAst = ast140(current140(spec)), beforeAst = ast140(base140(spec));
      let actual = gates140(return140(actualAst, spec.name).expression!);
      const expected = gates140(return140(beforeAst, spec.name).expression!);
      if (spec.key === 'cliente') actual = removeOne140(actual, '&& aba !== "dados"');
      expect(actual).toEqual(expected);
    }
  });

  it('intenção pendente mantém UUID, confirmação, garantias, mensagens e controles de reconciliação', () => {
    const extract = (source: string) => {
      const ast = ast140(source), nodes: ts.ConditionalExpression[] = [];
      visit140(return140(ast, loan140.name), node => {
        if (ts.isConditionalExpression(node) && node.condition.getText() === 'intent.pendente' && ts.isJsxElement(node.whenTrue)) nodes.push(node);
      });
      if (nodes.length !== 1) throw new Error('Ramo pendente único ausente');
      const branch = nodes[0].whenTrue;
      if (!ts.isJsxElement(branch)) throw new Error('Ramo pendente deve ser JSX montado');
      return branch.children.map(child => child.getFullText(ast)).join('');
    };
    expect(extract(current140(loan140))).toBe(extract(base140(loan140)));
  });

  it('helper portátil só importa assert/crypto e contém dados estáticos, sem manifesto/ROOT mutável', () => {
    const source = readFileSync(new URL('./visual140.baseline.ts', import.meta.url), 'utf8');
    const ast = ts.createSourceFile('visual140.baseline.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const imports = ast.statements.filter(ts.isImportDeclaration).map(node => (node.moduleSpecifier as ts.StringLiteral).text).sort();
    expect(imports).toEqual(['node:assert/strict', 'node:crypto']);
    for (const name of ['stripLoan140', 'stripNovoContrato140', 'stripCliente140']) expect(fn140(ast, name).parameters).toHaveLength(1);
    expect(source).not.toContain('/home/ubuntu/');
    expect(source).not.toMatch(/\b(?:readFileSync|require|process\.cwd|fetch)\s*\(/);
  });
});

describe('etapa140: estrutura DOM declarada, sem browser', () => {
  it('empréstimo mantém modalidade, conta e campos essenciais fora de details', () => {
    const ast = ast140(current140(loan140)), fn = fn140(ast, loan140.name);
    const nodes = openings140(fn);
    for (const value of ['modalidade', 'contaId', 'principal', 'taxa', 'numero', 'primeira']) {
      const control = nodes.filter(node => ['Input', 'select'].includes(tag140(node)) && value140(node, 'value') === value);
      expect(control).toHaveLength(1); expect(underTag140(control[0], 'details')).toBe(false);
      expect(underTag140(control[0], 'fieldset')).toBe(true);
    }
    expect(nodes.filter(node => tag140(node) === 'ClienteEmprestimo133')).toHaveLength(1);
    expect(nodes.filter(node => tag140(node) === 'ClienteNoEmprestimo125')).toHaveLength(1);
  });

  it('cliente coloca nome/telefone/e-mail/CPF/CNPJ no bloco essencial e os demais em details', () => {
    const ast = ast140(current140(cliente140)), fn = fn140(ast, cliente140.name), nodes = openings140(fn);
    const essential = jsxElement140(fn, node => value140(node, 'className') === 'cp-client140-essential');
    expect(value140(essential.openingElement, 'aria-label')).toBe('Nome e contato');
    const values = openings140(essential).filter(node => tag140(node) === 'Input').map(node => value140(node, 'value'));
    expect(values).toEqual(['nome', 'telefone', 'email', 'cpf', 'cnpj']);
    for (const name of values) {
      const control = nodes.find(node => tag140(node) === 'Input' && value140(node, 'value') === name)!;
      expect(underTag140(control, 'details')).toBe(false);
    }
    for (const name of ['rg', 'instagram', 'facebook', 'profissao', 'observacoes']) {
      const control = nodes.find(node => ['Input', 'Textarea'].includes(tag140(node)) && value140(node, 'value') === name);
      expect(control).toBeDefined(); expect(underTag140(control!, 'details')).toBe(true);
    }
  });

  it('empréstimo tem três details nativos recolhidos; atraso continua no fieldset e garantias montadas', () => {
    const fn = fn140(ast140(current140(loan140)), loan140.name);
    const details = openings140(fn).filter(node => tag140(node) === 'details');
    expect(details).toHaveLength(3);
    for (const node of details) {
      expect(attr140(node, 'open')).toBeUndefined();
      expect(node.attributes.properties.some(ts.isJsxSpreadAttribute)).toBe(false);
      const children = (node.parent as ts.JsxElement).children.filter(ts.isJsxElement);
      expect(children.filter(child => tag140(child.openingElement) === 'summary')).toHaveLength(1);
    }
    for (const name of ['inicio', 'multa', 'mora']) {
      const input = openings140(fn).find(node => tag140(node) === 'Input' && value140(node, 'value') === name)!;
      expect(underTag140(input, 'details')).toBe(true); expect(underTag140(input, 'fieldset')).toBe(true);
    }
    const guarantee = openings140(fn).filter(node => tag140(node) === 'GarantiasCampos139');
    expect(guarantee).toHaveLength(1); expect(underTag140(guarantee[0], 'details')).toBe(true);
    expect(value140(guarantee[0], 'disabled')).toBe('intent.busy || loading || clienteOcupado || erroDados');
  });

  it('cliente tem um details opcional recolhido, com foto/input e controles sob o fieldset original', () => {
    const fn = fn140(ast140(current140(cliente140)), cliente140.name);
    const details = openings140(fn).filter(node => tag140(node) === 'details');
    expect(details).toHaveLength(1); expect(attr140(details[0], 'open')).toBeUndefined();
    expect(details[0].attributes.properties.some(ts.isJsxSpreadAttribute)).toBe(false);
    const children = (details[0].parent as ts.JsxElement).children.filter(ts.isJsxElement);
    expect(children.filter(child => tag140(child.openingElement) === 'summary')).toHaveLength(1);
    const photo = openings140(fn).find(node => tag140(node) === 'input' && value140(node, 'ref') === 'fotoInputRef');
    expect(photo).toBeDefined(); expect(underTag140(photo!, 'details')).toBe(true); expect(underTag140(photo!, 'fieldset')).toBe(true);
    expect(value140(photo!, 'accept')).toBe('image/*');
    const fieldset = openings140(fn).filter(node => tag140(node) === 'fieldset');
    expect(fieldset).toHaveLength(1); expect(value140(fieldset[0], 'disabled')).toBe('formularioBloqueado125');
    expect(value140(fieldset[0], 'onChangeCapture')).toBe('e => { if (!podeEditar125()) { e.preventDefault(); e.stopPropagation(); } }');
  });

  it('CTA cliente está fora de abas/details, usa handleSalvar e mantém os bloqueios originais', () => {
    const fn = fn140(ast140(current140(cliente140)), cliente140.name);
    const submit = openings140(fn).filter(node => tag140(node) === 'Button' && value140(node, 'onClick') === 'handleSalvar');
    expect(submit).toHaveLength(1); expect(underTag140(submit[0], 'details')).toBe(false);
    expect(value140(submit[0], 'disabled')).toBe('formularioBloqueado125 || uploadingDoc || uploadingFoto');
    const parent = submit[0].parent;
    expect(parent.getText()).toContain('isPending ? t(\'common.saving\') : isEdit ? "Salvar alterações" : "Cadastrar cliente"');
    expect(ancestor140(submit[0], node => ts.isConditionalExpression(node) && /^aba\s/.test(node.condition.getText()))).toBe(false);
  });
});

// Mocks limitados às bordas. Props de negócio não são interpretadas pelos mocks.
type EdgeProps140 = Record<string, unknown> & { children?: React.ReactNode };
function edge140(tag: string, marker?: string): React.ComponentType<EdgeProps140> {
  return function Edge140(props: EdgeProps140) {
    const host: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(props)) {
      if (/^(?:className|type|value|disabled|placeholder|min|max|maxLength|inputMode|rows|accept|multiple|href|target|rel|download|role|checked|onChange|onClick|onChangeCapture|onClickCapture)$/.test(key) || key.startsWith('aria-')) host[key] = value;
    }
    if (marker) host['data-edge140'] = marker;
    return React.createElement(tag, host, props.children);
  };
}
function edges140(): Record<string, unknown> {
  const edges: Record<string, unknown> = {
    Button: edge140('button'), Input: edge140('input'), Textarea: edge140('textarea'), Label: edge140('label'),
    Dialog: edge140('div', 'Dialog'), DialogContent: edge140('div', 'DialogContent'),
    DialogHeader: edge140('header'), DialogTitle: edge140('h2'),
    Select: edge140('div', 'Select'), SelectTrigger: edge140('button'), SelectContent: edge140('div'),
    SelectItem: edge140('span'), SelectValue: edge140('span'), Switch: edge140('button', 'Switch'),
  };
  for (const name of ['ClienteEmprestimo133', 'ClienteNoEmprestimo125', 'GarantiasCampos139', 'User', 'MapPin', 'FileText', 'Camera', 'Upload', 'Download', 'Trash2']) edges[name] = edge140('span', name);
  edges.ObservacaoDisponibilidade109 = (props: EdgeProps140) => React.createElement('aside', { 'data-observacao140': String(props.tipo) });
  return edges;
}
const noop140 = () => undefined;
function loanScope140(patch: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...edges140(), loading: false, erroDados: false, disponivel: true, clienteOcupado: false,
    user: { id: 7 }, clientes: [{ id: 17, userId: 7, nome: 'Cliente fixture' }], contas: [{ id: 9, nome: 'Conta fixture' }],
    modalidade: 'mensal', clienteId: '17', contaId: '9', principal: '1000', taxa: '0', numero: '2',
    inicio: '2026-12-01', primeira: '2027-01-01', multa: '2.0000', mora: '0.0330', garantias139: [],
    previa: { valorPrincipal: '1000.00', jurosTotal: '0.00', totalContrato: '1000.00', parcelas: [{ valor: '500.00' }, { valor: '500.00' }] },
    datas: ['2027-01-01', '2027-02-01'], erroPrevia: '',
    intent: { pronta: true, busy: false, pendente: null, erro: '', recovery: null, atual: () => true, reconciliar: noop140, enviar: noop140 },
    atualizar: noop140, corrigirGarantias139: noop140, novoPayloadGarantias139: noop140, temGarantias139: () => false,
    clienteOcupadoRef: { current: false }, vencimentoEditado: { current: false },
    clientesQ: { refetch: noop140 }, setCliente: noop140, setGarantias139: noop140,
    ...patch,
  };
}
function clienteScope140(aba: string, patch: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...edges140(), t: (key: string) => key, open: true, isEdit: false, aba,
    snapshotVisivel125: true, reabrirCadastro125: false, resultadoNaoConfirmado: false, documentosNaoInterpretaveis: false,
    isPending: false, uploadingFoto: false, uploadingDoc: false, sessaoPronta125: true, salvamentoConfirmado: false,
    falhaAposSalvar: false, envioFormulario125: { current: false }, formularioBloqueado125: false,
    nome: 'Cliente fixture', telefone: '(11) 99999-0000', email: 'fixture@example.test', cpf: '', cnpj: '', rg: '',
    instagram: '', facebook: '', profissao: '', tipoCliente: 'emprestimo', isReferral: false, ativo: true, observacoes: '',
    fotoUrl: '', fotoPreview: '', initials: 'CF', avatarColor: 'bg-green-500', fotoInputRef: { current: null },
    cep: '', endereco: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '', buscandoCep: false,
    docDescricao: '', documentos: [{ url: '/fixture.pdf', nome: 'fixture.pdf', tamanho: 10 }], dragging: false,
    fileInputRef: { current: null }, fecharModal125: noop140, handleSalvar: noop140, handleDrop: noop140,
    removerDocumento: noop140, geracaoValida125: () => true, podeEditar125: () => true,
    formatFileSize: (bytes: number) => `${bytes} B`, getFileIcon: () => React.createElement('span', { 'data-edge140': 'fileIcon' }),
    ...patch,
  };
}
function render140(source: string, spec: Spec140, scope: Record<string, unknown>): string {
  const ast = ast140(source), expression = return140(ast, spec.name).expression!;
  const prelude = spec.key === 'loan' ? ast.statements.filter(node => ts.isVariableStatement(node) && node.declarationList.declarations.some(declaration => ['moeda125', 'data125', 'nomes'].includes(declaration.name.getText()))).map(node => node.getText()).join('\n') : '';
  const compiled = ts.transpileModule(`${prelude}\nfunction View140() { return ${expression.getText(ast)}; }\nexports.View140 = View140;`, {
    fileName: 'render140.tsx', reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
  });
  expect((compiled.diagnostics ?? []).filter(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error)).toEqual([]);
  const exports140: { View140?: React.ComponentType } = {};
  const forbidden140 = () => { throw new Error('SSR140 proíbe rede/DB/storage'); };
  const context = { ...scope, React, exports: exports140, fetch: forbidden140, require: forbidden140,
    localStorage: undefined, sessionStorage: undefined, window: undefined, document: undefined };
  vm.runInNewContext(compiled.outputText, context, { filename: 'render140.jsx.vm.js', timeout: 1000 });
  if (!exports140.View140) throw new Error('JSX real não exportado pelo harness');
  return renderToStaticMarkup(React.createElement(exports140.View140));
}
function loanHtml140(patch: Record<string, unknown> = {}, baseline = false): string {
  return render140(baseline ? base140(loan140) : current140(loan140), loan140, loanScope140(patch));
}
function clienteHtml140(aba = 'dados', patch: Record<string, unknown> = {}): string {
  return render140(current140(cliente140), cliente140, clienteScope140(aba, patch));
}
function extractHtml140(html: string, tag: string): string[] {
  return [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'g'))].map(match => match[1]);
}

describe('etapa140: SSR de returns JSX reais com React real e bordas isoladas', () => {
  it('prévia SSR mantém totais, parcelas e time dateTime reais idênticos à BASE', () => {
    const actual = loanHtml140(), before = loanHtml140({}, true);
    expect(extractHtml140(actual, 'dd')).toEqual(extractHtml140(before, 'dd'));
    expect(extractHtml140(actual, 'dd')).toEqual(['R$ 1.000,00', 'R$ 0,00', 'R$ 1.000,00']);
    expect(actual.match(/<time\b[^>]*>[\s\S]*?<\/time>/g)).toEqual(before.match(/<time\b[^>]*>[\s\S]*?<\/time>/g));
    expect(extractHtml140(actual, 'tbody')).toEqual(extractHtml140(before, 'tbody'));
    expect(actual).toContain('Agenda das parcelas antes do cadastro');
    expect(actual).toContain('Primeira parcela: R$ 500,00. Última parcela: R$ 500,00.');
  });

  it('pendência confirmada SSR conserva UUID e bloqueia outro desembolso/formulário', () => {
    const pending = { payload: { idempotencyKey: 'fixture-uuid-140', modalidade: 'mensal', numeroParcelas: 2 }, confirmacao: { id: 31 } };
    const html = loanHtml140({ intent: { busy: false, pendente: pending, erro: '', recovery: null, reconciliar: noop140 } });
    expect(html).toContain('<code>fixture-uuid-140</code>');
    expect(html).toContain('Confirmada. Não será enviado outro desembolso ao repetir.');
    expect(html).not.toContain('cp-loan140-primary'); expect(html).not.toContain('cp-loan140-customer');
    expect(html).not.toContain('data-edge140="GarantiasCampos139"');
    expect(html).toContain('Iniciar outro cadastro após confirmação');
  });

  it('SSR mantém campos de atraso e filho garantias montados dentro de details fechados', () => {
    const html = loanHtml140();
    const details = extractHtml140(html, 'details'); expect(details).toHaveLength(3);
    expect(html).not.toMatch(/<details\b[^>]*\bopen(?:=|\s|>)/);
    const delay = details.find(body => body.includes('Data do empréstimo e encargos por atraso'))!;
    expect(delay).toContain('aria-label="Data de início e desembolso"');
    expect(delay).toContain('aria-label="Multa após atraso (%)"');
    expect(delay).toContain('aria-label="Mora simples por dia após atraso (%)"');
    expect(details.find(body => body.includes('Adicionar garantias (opcional)'))).toContain('data-edge140="GarantiasCampos139"');
    expect(html).toContain('Conta de Caixa (necessária)'); expect(html).toContain('Concluir empréstimo e liberar valor');
  });

  it.each(['dados', 'endereco', 'documentos'])('cliente SSR aba %s conserva CTA, Cancelar e seleção original', aba => {
    const html = clienteHtml140(aba);
    expect(html).toContain('Cadastrar cliente');
    expect(html.match(/common\.cancel/g)).toHaveLength(1);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain('Só o nome é obrigatório. Endereço e documentos são opcionais.');
    if (aba === 'dados') {
      expect(html).toContain('Nome e contato'); expect(html).toContain('placeholder="Nome completo"');
      expect(html).toContain('Dados adicionais e foto · opcionais');
      expect(html).not.toMatch(/<details\b[^>]*\bopen(?:=|\s|>)/);
      expect(html).toContain('type="file" accept="image/*"');
    } else if (aba === 'endereco') {
      expect(html).toContain('Endereço · opcional'); expect(html).toContain('placeholder="00000-000"');
      expect(html).not.toContain('placeholder="Nome completo"');
    } else {
      expect(html).toContain('Documentos · opcionais'); expect(html).toContain('multiple=""');
      expect(html).toContain('href="/fixture.pdf"'); expect(html).toContain('aria-label="Baixar fixture.pdf"');
      expect(html).toContain('aria-label="Remover fixture.pdf"');
    }
  });

  it('ausência de conta e capacidades/busy SSR conserva avisos e submit financeiro disabled', () => {
    const html = loanHtml140({ contas: [], disponivel: false, intent: { busy: true, pendente: null, erro: '', recovery: null } });
    expect(html).toContain('Cadastre uma conta própria de Caixa antes do desembolso.');
    expect(html).toContain('O ciclo desta modalidade está indisponível.');
    expect(html).toMatch(/<button\b[^>]*class="cp-loan140-primary"[^>]*disabled=""/);
    expect(html).toContain('Conferindo...');
    expect(html).toMatch(/<fieldset\b[^>]*disabled=""/);
  });

  it('cliente SSR bloqueado e sem snapshot não expõe campos nem CTA novo', () => {
    const html = clienteHtml140('dados', { snapshotVisivel125: false, sessaoPronta125: false });
    expect(html).toContain('Aguarde a confirmação da sessão para abrir o cadastro.');
    expect(html).not.toContain('placeholder="Nome completo"'); expect(html).not.toContain('Cadastrar cliente');
    expect(html).toContain('common.cancel'); expect(html).not.toContain('cp-client140-footer');
    const blocked = clienteHtml140('documentos', { formularioBloqueado125: true, uploadingDoc: true });
    expect(blocked).toMatch(/<fieldset\b[^>]*disabled=""/);
    expect(blocked).toMatch(/<button\b[^>]*class="cp-client140-submit"[^>]*disabled=""/);
  });

  it('cliente SSR distingue edição e salvando sem trocar handler ou permitir reenviar resultado', () => {
    expect(clienteHtml140('endereco', { isEdit: true })).toContain('Salvar alterações');
    const html = clienteHtml140('documentos', { isEdit: true, isPending: true, formularioBloqueado125: true });
    expect(html).toContain('common.saving'); expect(html).not.toContain('Cadastrar cliente');
    expect(html).toMatch(/<button\b[^>]*class="cp-client140-submit"[^>]*disabled=""/);
    const uncertain = clienteHtml140('dados', { resultadoNaoConfirmado: true });
    expect(uncertain).toContain('data-observacao140="operacao"');
    expect(uncertain).toContain('este aviso não autoriza reenvio.');
  });
});

const cssSpecs140 = [
  { key: 'loanCss', metadata: hashes140.loanCss, scoped: /^\.cp-loan140-[a-z-]+(?=\s|[>+~:.#\[\]]|$)/ },
  { key: 'clienteCss', metadata: hashes140.clienteCss, scoped: /^\.cp-client140(?=\s|[>+~:.#\[\]]|$)/ },
] as const;
function css140(path: string): postcss.Root {
  return postcss.parse(readFileSync(new URL(path, root140), 'utf8'), { from: path });
}
function selectors140(selector: string): string[] {
  // Separar apenas vírgulas no nível superior; :is(...) e atributos não são seletores globais.
  const result: string[] = []; let start = 0, depth = 0, quote = '';
  for (let at = 0; at < selector.length; at++) {
    const char = selector[at];
    if (quote) { if (char === quote && selector[at - 1] !== '\\') quote = ''; continue; }
    if (char === '"' || char === "'") { quote = char; continue; }
    if (char === '(' || char === '[') depth++;
    if (char === ')' || char === ']') depth--;
    if (char === ',' && depth === 0) { result.push(selector.slice(start, at).trim()); start = at + 1; }
  }
  result.push(selector.slice(start).trim()); return result;
}

describe('etapa140: parsing CSS e confinamento de apresentação', () => {
  it.each(cssSpecs140)('$key: CSS integral tem hash autorizado e CADA seletor inicia no escopo local', spec => {
    const source = readFileSync(new URL(spec.metadata.path, root140), 'utf8');
    expect(sha256140(source)).toBe(spec.metadata.final);
    const root = css140(spec.metadata.path), rules: postcss.Rule[] = [];
    root.walkRules(rule => { rules.push(rule); }); expect(rules.length).toBeGreaterThan(10);
    for (const rule of rules) for (const selector of selectors140(rule.selector)) {
      expect(selector, `Escopo obrigatório: ${selector}`).toMatch(spec.scoped);
      expect(selector).not.toMatch(/:root|(?:^|[\s>+~])\.dark(?=[\s:.#[>+~]|$)/);
    }
    root.walkDecls(declaration => { expect(declaration.prop).not.toMatch(/^--/); });
    root.walkAtRules(rule => { expect(rule.name).toBe('media'); });
    expect(source).not.toMatch(/@import|@font-face|url\s*\(/i);
  });

  it('CSS usa apenas tokens existentes de tema e declara alvos/foco/grades mobile no escopo', () => {
    const allowed = new Set(['foreground', 'background', 'border', 'muted', 'primary', 'primary-foreground',
      'muted-foreground', 'card', 'card-foreground', 'input', 'ring', 'destructive', 'cp-focus130']);
    for (const spec of cssSpecs140) {
      const root = css140(spec.metadata.path), values: string[] = [];
      root.walkDecls(declaration => {
        values.push(`${declaration.prop}:${declaration.value}`);
        for (const match of declaration.value.matchAll(/var\(\s*--([a-z0-9-]+)/g)) expect(allowed.has(match[1]), `Token desconhecido: ${match[1]}`).toBe(true);
      });
      expect(values).toContain('min-height:44px'); expect(values).toContain('font-size:16px');
      const focus: postcss.Rule[] = [], media: string[] = [];
      root.walkRules(rule => { if (rule.selector.includes(':focus-visible')) focus.push(rule); });
      root.walkAtRules('media', rule => { media.push(rule.params); });
      expect(focus.length).toBeGreaterThan(0);
      for (const rule of focus) expect(rule.nodes.some(node => node.type === 'decl' && (node as postcss.Declaration).prop === 'outline')).toBe(true);
      expect(media.some(params => params.includes('max-width'))).toBe(true);
      expect(values.some(value => value.includes('minmax(0, 1fr)'))).toBe(true);
    }
  });
});
