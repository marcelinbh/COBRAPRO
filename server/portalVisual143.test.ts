// Ownership143: portal. Ensaios somente em RAM; sem browser, rede ou banco.
import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import postcss from 'postcss';
import { resolverTokenPortal } from '../client/src/lib/portalToken';
import { formatarMoeda, formatarData } from '../shared/finance';

const root143 = path.resolve(import.meta.dirname, '..');
const page143 = fs.readFileSync(path.join(root143, 'client/src/pages/PortalCliente.tsx'), 'utf8');
const css143 = fs.readFileSync(path.join(root143, 'client/src/pages/portalCliente143.css'), 'utf8');
const ast143 = ts.createSourceFile('PortalCliente.tsx', page143, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const workspace143 = ts.createSourceFile('Workspace129.tsx', fs.readFileSync(path.join(root143, 'client/src/components/Workspace129.tsx'), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const oficial143 = 'https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp';

function nodes143(ast: ts.Node, match: (node: ts.Node) => boolean): ts.Node[] {
  const found: ts.Node[] = [];
  const visit = (node: ts.Node) => { if (match(node)) found.push(node); ts.forEachChild(node, visit); };
  visit(ast);
  return found;
}
function compile143(source: string, bindings: Record<string, unknown>) {
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React }, reportDiagnostics: true });
  expect(compiled.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error)).toEqual([]);
  const exports = {};
  return new Function('exports', ...Object.keys(bindings), `${compiled.outputText}\nreturn exports;`)(exports, ...Object.values(bindings)) as Record<string, any>;
}
const marcaSource143 = workspace143.statements.filter(s =>
  (ts.isFunctionDeclaration(s) && s.name?.text === 'MarcaCobraPro129') ||
  (ts.isVariableStatement(s) && s.declarationList.declarations.some(d => d.name.getText(workspace143) === 'LOGO_OFICIAL129')),
).map(s => s.getText(workspace143)).join('\n');
const marca143 = compile143(marcaSource143, { React }).MarcaCobraPro129;
const source143 = ast143.statements.filter(s => !ts.isImportDeclaration(s)).map(s => s.getText(ast143)).join('\n');

function fixture143({ token = 'segredo143-de-acesso-unico-nao-renderizar', search = '', lang = 'pt-BR', theme = 'dark', data = undefined, pending = false, error = undefined }: { token?: string; search?: string; lang?: string; theme?: string; data?: any; pending?: boolean; error?: any } = {}) {
  let routeToken = token;
  let portal = { data, isPending: pending, error };
  const ref = { current: null as string | null };
  const effects: Array<() => void> = [];
  const mutate = vi.fn();
  const clipboard = vi.fn();
  const success = vi.fn();
  const translations = JSON.parse(fs.readFileSync(path.join(root143, `client/src/i18n/locales/${lang.startsWith('es') ? 'es' : 'pt-BR'}.json`), 'utf8'));
  const t = (key: string) => key.split('.').reduce((value, part) => value?.[part], translations) ?? key;
  const exports = compile143(source143, {
    React, useTranslation: () => ({ t, i18n: { language: lang } }),
    useTheme: () => ({ theme }), useSearch: () => search, useRoute: () => [Boolean(routeToken), { token: routeToken }],
    useRef: () => ref, useEffect: (effect: () => void) => effects.push(effect), resolverTokenPortal,
    trpc: { portal: { acessar: { useMutation: () => ({ ...portal, mutate }) } } },
    Card: 'article', CardContent: 'div', CardHeader: 'div', CardTitle: 'h2', Button: 'button', Badge: 'span',
    CheckCircle: 'svg', Clock: 'svg', AlertTriangle: 'svg', Copy: 'svg', ExternalLink: 'svg', Shield: 'svg',
    formatarMoeda, formatarData, toast: { success }, navigator: { clipboard: { writeText: clipboard } },
    MarcaCobraPro129: marca143,
  });
  const render = () => exports.default() as React.ReactElement;
  return {
    render, html: () => renderToStaticMarkup(render()), mutate, clipboard, success,
    flush: () => { for (const effect of effects.splice(0)) effect(); },
    setToken: (value: string) => { routeToken = value; },
    setPortal: (value: typeof portal) => { portal = value; },
  };
}
function elements143(tree: any): any[] {
  if (!React.isValidElement(tree)) return [];
  return [tree, ...React.Children.toArray((tree.props as any).children).flatMap(elements143)];
}
const parcelas143 = [
  { id: 1, numeroParcela: 1, numeroParcelas: 4, valorOriginal: '120.50', valorPago: null, dataVencimento: '2026-01-10', status: 'atrasada' },
  { id: 2, numeroParcela: 2, valorOriginal: '80.25', valorPago: null, dataVencimento: '2026-02-10', status: 'pendente' },
  { id: 3, numeroParcela: 3, valorOriginal: '49.25', valorPago: null, dataVencimento: '2026-03-10', status: 'vencendo_hoje' },
  { id: 4, numeroParcela: 4, valorOriginal: '200.00', valorPago: '30.00', dataVencimento: '2026-04-10', dataPagamento: '2026-04-11', status: 'paga' },
];
const data143 = { cliente: { nome: 'Leitora Somente Memoria143', chavePix: 'chave-ensaio143', cpf: 'PII_NAO_RENDERIZAR143', email: 'EMAIL_NAO_RENDERIZAR143', telefone: 'TELEFONE_NAO_RENDERIZAR143' }, parcelas: parcelas143 };

const invariantes143: Record<string, string> = {
  search: 'search = useSearch()',
  '[, paramsDaRota]': '[, paramsDaRota] = useRoute("/portal/:token")',
  token: 'token = resolverTokenPortal(paramsDaRota?.token, search)',
  tokenResgatado: 'tokenResgatado = useRef<string | null>(null)',
  resgatarPortal: 'resgatarPortal = trpc.portal.acessar.useMutation()',
  portalData: 'portalData = resgatarPortal.data',
  isLoading: 'isLoading = Boolean(token) && resgatarPortal.isPending',
  error: 'error = resgatarPortal.error',
  copiarPix: "copiarPix = (chave: string) => {\n    navigator.clipboard.writeText(chave);\n    toast.success(t('toast_success.chave_pix_copiada'));\n  }",
  '{ cliente, parcelas }': '{ cliente, parcelas } = portalData',
  chavePix: 'chavePix = cliente.chavePix',
  parcelasAtrasadas: "parcelasAtrasadas = parcelas.filter((p: any) => p.status === 'atrasada')",
  parcelasPendentes: "parcelasPendentes = parcelas.filter((p: any) => p.status === 'pendente' || p.status === 'vencendo_hoje')",
  totalPendente: 'totalPendente = [...parcelasAtrasadas, ...parcelasPendentes].reduce((sum: number, p: any) => sum + parseFloat(p.valorOriginal), 0)',
};

describe('Portal visual143: contratos preservados literalmente', () => {
  it.each(Object.entries(invariantes143))('mantém %s da base236f0303', (name, original) => {
    const declarations = nodes143(ast143, n => ts.isVariableDeclaration(n) && n.name.getText(ast143) === name);
    expect(declarations).toHaveLength(1);
    expect(declarations[0].getText(ast143)).toBe(original);
  });
  it('mantém efeito de resgate, payload e onClick sem novos writers', () => {
    const effects = nodes143(ast143, n => ts.isCallExpression(n) && n.expression.getText(ast143) === 'useEffect');
    expect(effects).toHaveLength(1);
    expect(effects[0].getText(ast143)).toBe('useEffect(() => {\n    if (!token || tokenResgatado.current === token) return;\n    tokenResgatado.current = token;\n    resgatarPortal.mutate({ token });\n  }, [token, resgatarPortal.mutate])');
    const onClick = nodes143(ast143, n => ts.isJsxAttribute(n) && n.name.getText(ast143) === 'onClick');
    expect(onClick.map(n => n.getText(ast143))).toEqual(['onClick={() => copiarPix(chavePix)}']);
    expect(nodes143(ast143, n => ts.isCallExpression(n) && n.expression.getText(ast143).startsWith('trpc.')).map(n => n.getText(ast143))).toEqual(['trpc.portal.acessar.useMutation()']);
    expect(page143).not.toMatch(/localStorage|sessionStorage|fetch\(|\.useQuery\(|download=|dangerouslySetInnerHTML|document\./);
  });
  it('mantém expressões financeiras e mensagem de sucesso', () => {
    for (const expression of ['formatarMoeda(totalPendente)', 'formatarMoeda(parcela.valorPago ?? parcela.valorOriginal)', 'formatarMoeda(parcela.valorOriginal)', 'formatarData(parcela.dataVencimento)']) expect(page143).toContain(expression);
    expect(page143).toContain("toast.success(t('toast_success.chave_pix_copiada'))");
  });
});

describe('Portal visual143: execução em memória', () => {
  it.each(['pt-BR', 'es', 'es-AR'])('sem token não resgata nem revela dados em %s', lang => {
    const f = fixture143({ token: '', data: data143, lang });
    const html = f.html(); f.flush();
    expect(f.mutate).not.toHaveBeenCalled();
    expect(html).toContain(lang.startsWith('es') ? 'PORTAL DEL CLIENTE' : 'PORTAL DO CLIENTE');
    expect(html).not.toContain('Leitora'); expect(html).not.toContain('chave-ensaio143');
    expect(html).toContain(oficial143); expect(html).toContain('cp-public143');
  });
  it('resgata uma única vez mesmo com replay do efeito; novo token usa payload original', () => {
    const f = fixture143(); f.render(); f.flush(); f.render(); f.flush();
    expect(f.mutate.mock.calls).toEqual([[{ token: 'segredo143-de-acesso-unico-nao-renderizar' }]]);
    f.setToken('segredo143-novo-nao-renderizar'); f.render(); f.flush();
    expect(f.mutate.mock.calls[1]).toEqual([{ token: 'segredo143-novo-nao-renderizar' }]);
  });
  it('preserva fallback legado para links emitidos antes', () => {
    const f = fixture143({ token: '', search: '?token=segredo-legado143-nao-renderizar' });
    expect(f.html()).not.toContain('segredo-legado143'); f.flush();
    expect(f.mutate).toHaveBeenCalledWith({ token: 'segredo-legado143-nao-renderizar' });
  });
  it.each(['pt-BR', 'es'])('carregamento acessível e sem dados pessoais em %s', lang => {
    const html = fixture143({ pending: true, data: data143, lang }).html();
    expect(html).toContain('aria-busy="true"'); expect(html).toContain('role="status"');
    expect(html).toContain(lang === 'es' ? 'Verificando acceso...' : 'Verificando acesso...');
    expect(html).not.toContain('Leitora'); expect(html).not.toContain('chave-ensaio143');
  });
  it.each([undefined, { message: 'SEGREDO_ERRO143', stack: 'STACK_INTERNA143' }])('falha fechada preserva instrução genérica e oculta erro cru', error => {
    const html = fixture143({ error, data: error ? data143 : undefined }).html();
    expect(html).toContain('role="alert"'); expect(html).toContain('Solicite um novo link ao seu credor.');
    expect(html).not.toContain('SEGREDO_ERRO143'); expect(html).not.toContain('STACK_INTERNA143'); expect(html).not.toContain('Leitora');
  });
  it.each(['dark', 'light'])('marca oficial e tema local %s sem logo substituto', theme => {
    const html = fixture143({ data: data143, theme }).html();
    expect(html).toContain(`data-portal143-theme="${theme}"`);
    expect(html).toContain(oficial143); expect(html).toContain('alt="CobraPro"');
    expect(html).toContain('width="2048"'); expect(html).toContain('height="1143"'); expect(html).toContain('2.0');
    expect((html.match(/<img /g) ?? []).length).toBe(1);
    expect(html).toContain('<main '); expect(html).toContain('<header '); expect(html).toContain('<footer ');
    expect(html).not.toContain('data-workspace130');
  });
  it('mantém cálculos, parcela paga, datas e valores da base', () => {
    const html = fixture143({ data: data143 }).html();
    expect(html).toContain(formatarMoeda(250).replace(/\u00a0/g, '\u00a0'));
    expect(html).toContain(formatarMoeda(30)); expect(html).toContain(formatarMoeda(200));
    expect(html).toContain(formatarData('2026-01-10')); expect(html).toContain('1/4');
    expect((html.match(/role="listitem"/g) ?? []).length).toBe(4);
    expect(html).toContain('Olá, Leitora!');
    for (const secret of ['segredo143', 'PII_NAO_RENDERIZAR143', 'EMAIL_NAO_RENDERIZAR143', 'TELEFONE_NAO_RENDERIZAR143', 'Somente Memoria143']) expect(html).not.toContain(secret);
  });
  it('executa o handler original de copiar PIX com a mensagem original', () => {
    const f = fixture143({ data: data143 });
    const button = elements143(f.render()).find(e => e.type === 'button');
    expect(button).toBeDefined(); button.props.onClick();
    expect(f.clipboard.mock.calls).toEqual([['chave-ensaio143']]);
    expect(f.success.mock.calls).toEqual([['Chave PIX copiada!']]); expect(f.mutate).not.toHaveBeenCalled();
  });
  it('sem chave e sem parcelas não cria ações ou saldo fictícios', () => {
    const html = fixture143({ data: { cliente: { nome: 'Leitora', chavePix: null }, parcelas: [] } }).html();
    expect(html).toContain('Suas Parcelas (0)'); expect(html).not.toContain('<button'); expect(html).not.toContain('Total Pendente'); expect(html).not.toContain('Total em Atraso');
  });
  it('tradução ES completa na apresentação, preservando valores e chave', () => {
    const f = fixture143({ data: data143, lang: 'es-AR' }); const html = f.html();
    for (const text of ['Portal del Cliente', 'Acceso Seguro', 'Hola, Leitora!', 'Total Vencido', 'Clave PIX para Pago', 'Sus Cuotas (4)', 'Cuota 1/4', 'Pagado:', 'contacte a su acreedor']) expect(html).toContain(text);
    expect(html).toContain(formatarMoeda(250)); expect(html).toContain('chave-ensaio143');
    const button = elements143(f.render()).find(e => e.type === 'button'); button.props.onClick();
    expect(f.success).toHaveBeenCalledWith('¡Clave PIX copiada!');
  });
});

describe('Portal visual143: CSS isolado, responsivo e acessível', () => {
  const parsed = postcss.parse(css143);
  it('todos os seletores pertencem exclusivamente ao wrapper público143', () => {
    parsed.walkRules(rule => { for (const selector of rule.selectors) expect(selector.trim()).toMatch(/^\.cp-public143\[data-portal143-theme\](?:[ .\[:]|$)/); });
    const forbidden = ['--primary', '--primary-foreground', '--destructive', '--success', '--warning', '--ring', '--chart-1'];
    parsed.walkDecls(decl => expect(forbidden).not.toContain(decl.prop));
    expect(css143).not.toMatch(/@import|url\(|:root|html\[|\.dark\s*\{/);
  });
  it('temas copiam a paleta aprovada130 sem tintas sobre o logotipo', () => {
    const light = parsed.nodes.find(n => n.type === 'rule' && n.selector === '.cp-public143[data-portal143-theme][data-portal143-theme="light"]') as postcss.Rule;
    expect(light).toBeDefined(); expect(light.toString()).toContain('#f4f6f3'); expect(light.toString()).toContain('#21372e');
    expect(css143).toContain('#14231d'); expect(css143).toContain('#ecf4ee');
    expect(css143).toContain('aspect-ratio: 1576 / 643'); expect(css143).toContain('width: 129.9492385787%');
    expect(css143).not.toMatch(/filter:|mix-blend-mode:|mask:/);
  });
  it('alvo mínimo44px e foco visível no único botão real', () => {
    const copy = parsed.nodes.find(n => n.type === 'rule' && n.selector === '.cp-public143[data-portal143-theme] .cp-public143-copy') as postcss.Rule;
    expect(copy.toString()).toContain('min-width: 44px'); expect(copy.toString()).toContain('min-height: 44px');
    expect(css143).toContain('.cp-public143[data-portal143-theme] .cp-public143-copy:focus-visible'); expect(css143).toContain('outline-offset: 3px');
  });
  it('celular reorganiza PIX e valores sem ocultar informações e respeita redução de movimento', () => {
    expect(css143).toContain('@media (max-width: 480px)'); expect(css143).toContain('flex-direction: column');
    expect(css143).toContain('overflow-wrap: anywhere'); expect(css143).toContain('font-variant-numeric: tabular-nums');
    expect(css143).toContain('@media (prefers-reduced-motion: reduce)'); expect(css143).toContain('animation: none');
    expect(css143).not.toContain('display: none');
  });
  it('cada classe alvo existe no DOM renderizado, sem ancestral público duplicado', () => {
    const html = [
      fixture143({ data: data143 }).html(),
      fixture143({ token: '' }).html(),
      fixture143({ pending: true }).html(),
      fixture143({ error: { message: 'falha143' } }).html(),
    ].join('');
    const classes = new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap(match => match[1].split(/\s+/)));
    parsed.walkRules(rule => {
      for (const selector of rule.selectors) {
        expect(selector.match(/\.cp-public143(?![\w-])/g)).toHaveLength(1);
        for (const match of selector.matchAll(/\.([A-Za-z][\w-]*)/g)) expect(classes.has(match[1]), selector).toBe(true);
      }
    });
    for (const target of ['header', 'header-inner', 'subtitle', 'secure', 'content', 'welcome', 'summary', 'summary-row', 'pix', 'pix-row', 'copy', 'installment', 'installment-row', 'installment-info', 'installment-amount', 'footer', 'state-card', 'brand', 'spinner']) {
      expect(classes.has(`cp-public143-${target}`)).toBe(true);
      expect(css143).toContain(`.cp-public143[data-portal143-theme] .cp-public143-${target}`);
    }
    expect(css143).toContain('.cp-public143[data-portal143-theme].cp-public143-state');
    expect(css143).not.toContain('.cp-public143[data-portal143-theme] .cp-public143-state {');
    for (const state of [fixture143({ token: '' }), fixture143({ pending: true }), fixture143({ error: { message: 'falha143' } })]) {
      const tree = state.render();
      expect((tree.props as any).className.split(/\s+/)).toContain('cp-public143-state');
      expect((tree.props as any)['data-portal143-theme']).toBe('dark');
    }
  });
  it('seletores exatos de mobile e reduced-motion atingem as classes reais', () => {
    const mobile = parsed.nodes.find(n => n.type === 'atrule' && n.params === '(max-width: 480px)') as postcss.AtRule;
    const reduced = parsed.nodes.find(n => n.type === 'atrule' && n.params === '(prefers-reduced-motion: reduce)') as postcss.AtRule;
    for (const target of ['header-inner', 'secure', 'pix-row', 'copy', 'installment-row', 'installment-amount', 'welcome']) expect(mobile.toString()).toContain(`.cp-public143[data-portal143-theme] .cp-public143-${target}`);
    expect(reduced.toString()).toContain('.cp-public143[data-portal143-theme] .cp-public143-spinner { animation: none; }');
    expect(reduced.toString()).toContain('.cp-public143[data-portal143-theme] .cp-public143-copy { transition: none; }');
  });
  it.each([
    ['.cp-public143[data-portal143-theme]', '#14231d', '#ecf4ee', '#1c2f26', '#b0c2b6', '#b7d6ba', 'dark'],
    ['.cp-public143[data-portal143-theme][data-portal143-theme="light"]', '#f4f6f3', '#21372e', '#ffffff', '#586b60', '#365b40', 'light'],
  ])('paleta e foco estão no selector exato %s', (selector, background, foreground, card, muted, focus, scheme) => {
    const rule = parsed.nodes.find(n => n.type === 'rule' && n.selector === selector) as postcss.Rule;
    const declarations: Record<string, string> = {};
    rule.walkDecls(decl => { declarations[decl.prop] = decl.value; });
    expect(declarations['--background']).toBe(background);
    expect(declarations['--foreground']).toBe(foreground);
    expect(declarations['--card']).toBe(card);
    expect(declarations['--card-foreground']).toBe(foreground);
    expect(declarations['--muted-foreground']).toBe(muted);
    expect(declarations['--cp-public143-focus']).toBe(focus);
    expect(declarations['color-scheme']).toBe(scheme);
    const focusRule = parsed.nodes.find(n => n.type === 'rule' && n.selector === '.cp-public143[data-portal143-theme] .cp-public143-copy:focus-visible') as postcss.Rule;
    expect(focusRule.toString()).toContain('outline: 2px solid var(--cp-public143-focus)');
    expect(focusRule.toString()).toContain('outline-offset: 3px');
  });
});
