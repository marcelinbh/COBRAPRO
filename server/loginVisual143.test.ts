// Ownership143: login. Ensaios em RAM, sem avaliar imports da aplicação ou acessar rede/DB.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import ts from 'typescript';
import postcss from 'postcss';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { code, compile, Hooks, nodes, source, text, treeNodes } from '../client/src/lib/r1BoundaryHarness';

const ast143 = source('pages/Login.tsx');
const css143 = readFileSync(new URL('../client/src/pages/loginVisual143.css', import.meta.url), 'utf8');
const cssAst143 = postcss.parse(css143);
const translations143 = Object.fromEntries(['pt-BR', 'es'].map(language => [language,
  JSON.parse(readFileSync(new URL(`../client/src/i18n/locales/${language}.json`, import.meta.url), 'utf8')),
]));
const hash143 = (value: string) => createHash('sha256').update(value).digest('hex');
const originalDeclarations143 = ast143.statements.filter(node => !ts.isImportDeclaration(node)
  && !(ts.isFunctionDeclaration(node) && node.name?.text === 'Login')).map(node => node.getText(ast143)).join('\n');
const login143 = ast143.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'Login') as ts.FunctionDeclaration;
const statement143 = (name: string) => login143.body!.statements.find(node => ts.isVariableStatement(node)
  && node.declarationList.declarations.some(decl => decl.name.getText(ast143) === name))!.getText(ast143);
const find143 = (tree: any, predicate: (node: any) => boolean) => treeNodes(tree, predicate);
const byClass143 = (tree: any, name: string) => find143(tree, node => node.props?.className?.split(' ').includes(name));
const rule143 = (selector: string) => {
  const found: postcss.Rule[] = [];
  cssAst143.walkRules(selector, node => { found.push(node); });
  expect(found.length, selector).toBeGreaterThan(0);
  return Object.fromEntries(found.flatMap(rule => rule.nodes.filter((node): node is postcss.Declaration => node.type === 'decl').map(node => [node.prop, node.value])));
};

function fixture143({ language = 'pt-BR', theme = 'dark', loading = false, isAuthenticated = false, error = null as any } = {}) {
  const hooks = new Hooks();
  const navigate = vi.fn();
  const refresh = vi.fn();
  const fetch143 = vi.fn();
  const location143 = { href: '/login' };
  const toast143 = { success: vi.fn(), error: vi.fn() };
  let auth143 = { loading, isAuthenticated, error, refresh };
  let theme143 = theme;
  const t143 = (key: string, options?: any) => key.split('.').reduce((value, part) => value?.[part], translations143[language]) ?? options?.defaultValue ?? key;
  const icons143 = Object.fromEntries(['Eye', 'EyeOff', 'Lock', 'Mail', 'Infinity', 'Clock', 'Zap', 'BarChart3'].map(name => [name, name]));
  const component143 = compile(`${originalDeclarations143}\n${code(ast143, 'Login')}\nreturn Login;`, {
    ...hooks.bindings(), ...icons143,
    useTranslation: () => ({ t: t143, i18n: { language } }), useTheme: () => ({ theme: theme143 }),
    useAuth: () => auth143, useLocation: () => ['/login', navigate],
    Button: 'Button', Input: 'Input', Label: 'Label',
    ObservacaoDisponibilidade109: 'ObservacaoDisponibilidade109', ObservacaoConsultas109: 'ObservacaoConsultas109',
    PRAZO_OBSERVACAO109_MS: 12_000,
    toast: toast143, fetch: fetch143, window: { location: location143 },
    AbortController, setTimeout, clearTimeout,
  });
  const render143 = () => hooks.render(component143);
  const submit143 = () => find143(render143(), node => node.type === 'form')[0].props.onSubmit({ preventDefault: vi.fn() });
  const fill143 = (email: string, password: string) => {
    const tree = render143();
    find143(tree, node => node.props?.id === 'cp-login-email143')[0].props.onChange({ target: { value: email } });
    find143(tree, node => node.props?.id === 'cp-login-password143')[0].props.onChange({ target: { value: password } });
  };
  return { hooks, render143, submit143, fill143, fetch143, location143, toast143, navigate, refresh,
    setAuth143: (next: Partial<typeof auth143>) => { auth143 = { ...auth143, ...next }; },
    setTheme143: (next: string) => { theme143 = next; },
  };
}

afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('loginVisual143 — preservação literal da BASE main236f0303', () => {
  it('mantém constantes, deadline, endpoint, credenciais e validador literalmente', () => {
    // Hash calculado antes da edição a partir da fonte-base somente leitura.
    expect(hash143(originalDeclarations143)).toBe('7bb0c318259de2973625ddb42ceb4b05ea4abb468f604d39fdc5c9068a01f898');
  });
  it.each([
    ['{ isAuthenticated, loading, error, refresh }', '93d7ffc0c8151fe6ceea3c8657d9d9b7a3d44f114e45ff2652cd37f850611e88'],
    ['[, setLocation]', '812aeadd21009f6cf95fde0a903dfea88d6c277bee3761c55782cadcc7f543ac'],
    ['[showPassword, setShowPassword]', '8cf54b8213933a1e575b36cc4321ce5fdadabbf17b5503e5f0ab77f728a4604a'],
    ['[submitting, setSubmitting]', '3c9d8f0a601af35a574d178ecd8e2c55cdc003fc207d73087ce8d79c680f9d91'],
    ['[form, setForm]', 'a9c5b8bf65b81486f8f3d1704d8266eb2f7d18fb7313b0857a17c7832555be50'],
    ['[observacaoLogin, setObservacaoLogin]', 'a0da8c938523f0ee191681dd1e790e186ac4e0e9b53e30152e60be55216aa09b'],
    ['[esperaSessao, setEsperaSessao]', 'f2b1ea4c5917757d2e4aab2de0e609d05468e4221e4e095bf81cefd3618c4f9a'],
    ['handleSubmit', '2c395291cdc212863bcd2aab5cdb4ecc1c58f24e83672774d18a080e81e141d5'],
    ['tipoObservacao', 'acf5ae38751c64cad09754ce7ad60b5ab852e5091d4c940fd02821f6e6a590f1'],
  ])('mantém %s da fonte-base sem nova lógica', (name, expected) => expect(hash143(statement143(name))).toBe(expected));
  it('preserva efeitos de sessão e todos os handlers JSX literalmente', () => {
    const effects = login143.body!.statements.filter(ts.isExpressionStatement).map(node => hash143(node.getText(ast143)));
    expect(effects).toEqual(['e2927cf0d8a02df898097f81c3e0209fe1e4420df063ba36b59f1a7618e4dcc0', '95683c8f37247d59e0cff77061f34ab471b8dabdb6a04a014e4f19328fd34c87']);
    const handlers = nodes(login143, node => ts.isJsxAttribute(node) && /^on[A-Z]/.test(node.name.getText(ast143))).map(node => node.getText(ast143));
    expect(handlers).toEqual([
      'onClick={refresh}', 'onSubmit={handleSubmit}',
      'onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}',
      'onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}',
      'onClick={() => setShowPassword((v) => !v)}',
    ]);
  });
});

describe('loginVisual143 — identidade oficial, PT/ES e acessibilidade', () => {
  it.each(['pt-BR', 'es'])('mantém a cobra oficial e rotas reais em %s', language => {
    const fixture = fixture143({ language }); const tree = fixture.render143();
    expect(tree.props.className).toBe('cp-public143 cp-login143');
    const images = find143(tree, node => node.type === 'img'); expect(images).toHaveLength(2);
    for (const image of images) {
      expect(image.props.src).toBe('https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp');
      expect(image.props).toMatchObject({ alt: 'CobraPro', width: 2048, height: 1143 });
    }
    expect(byClass143(tree, 'cp-login-version143').map(text)).toEqual(['2.0', '2.0']);
    expect(find143(tree, node => node.type === 'h1')).toHaveLength(1);
    expect(text(find143(tree, node => node.type === 'h1')[0])).toBe(language === 'es' ? 'Acceder a la plataforma' : 'Entrar na plataforma');
    expect(find143(tree, node => node.type === 'a').map(node => node.props.href)).toEqual(['/', '/', '/recuperar-senha', '/']);
    expect(fixture.fetch143).not.toHaveBeenCalled();
  });
  it.each(['pt-BR', 'es'])('associa labels, autofill e toggle acessível sem enviar dados em %s', language => {
    const fixture = fixture143({ language }); const tree = fixture.render143();
    const inputs = find143(tree, node => node.type === 'Input'); const labels = find143(tree, node => node.type === 'Label');
    expect(labels.map(node => node.props.htmlFor)).toEqual(inputs.map(node => node.props.id));
    expect(inputs.map(node => [node.props.name, node.props.autoComplete, node.props.required])).toEqual([['email', 'username', true], ['password', 'current-password', true]]);
    const toggle = byClass143(tree, 'cp-login-password-toggle143')[0];
    expect(toggle.props).toMatchObject({ type: 'button', 'aria-controls': 'cp-login-password143', 'aria-pressed': false, 'aria-label': language === 'es' ? 'Mostrar contraseña' : 'Mostrar senha' });
    toggle.props.onClick(); const next = fixture.render143();
    expect(byClass143(next, 'cp-login-password-toggle143')[0].props).toMatchObject({ 'aria-pressed': true, 'aria-label': language === 'es' ? 'Ocultar contraseña' : 'Ocultar senha' });
    expect(find143(next, node => node.props?.id === 'cp-login-password143')[0].props.type).toBe('text');
    expect(fixture.fetch143).not.toHaveBeenCalled();
  });
  it('mudança de tema só muda marker visual, sem perder formulário ou enviar credenciais', () => {
    const fixture = fixture143(); fixture.fill143('ram-only@example.test', 'ram-only-secret');
    fixture.setTheme143('light'); const tree = fixture.render143();
    expect(tree.props['data-login-theme143']).toBe('light');
    expect(find143(tree, node => node.type === 'Input').map(node => node.props.value)).toEqual(['ram-only@example.test', 'ram-only-secret']);
    expect(fixture.fetch143).not.toHaveBeenCalled(); expect(fixture.refresh).not.toHaveBeenCalled();
  });
  it('mantém o redirecionamento apenas após a confirmação da autenticação', () => {
    const fixture = fixture143({ loading: true, isAuthenticated: true }); fixture.render143(); fixture.hooks.flush();
    expect(fixture.navigate).not.toHaveBeenCalled(); fixture.setAuth143({ loading: false }); fixture.render143(); fixture.hooks.flush();
    expect(fixture.navigate).toHaveBeenCalledTimes(1); expect(fixture.navigate).toHaveBeenCalledWith('/dashboard'); fixture.hooks.unmount();
  });
  it('CSS é estritamente prefixado, responsivo e sem novos recursos externos ou tokens globais', () => {
    cssAst143.walkRules(rule => { if (rule.parent?.type !== 'atrule' || (rule.parent as postcss.AtRule).name !== 'keyframes') expect(rule.selector.split(',').every(selector => selector.trim().startsWith('.cp-login143 ') || selector.trim().startsWith('.cp-public143.cp-login143'))).toBe(true); });
    expect(css143).not.toMatch(/@import|url\(|:root|html\[|\.dark\b|--(?:primary|success|destructive|chart-\d)\s*:/);
    expect(rule143('.cp-public143.cp-login143[data-login-theme143="light"]')).toMatchObject({ '--cp-login-background143': '#f4f6f3', '--cp-login-text143': '#21372e', 'color-scheme': 'light' });
    expect(rule143('.cp-login143 .cp-login-logo143 img')).toMatchObject({ height: 'auto', 'max-width': 'none' });
    expect(rule143('.cp-login143 .cp-login-logo143 img')).not.toHaveProperty('filter');
    expect(rule143('.cp-login143 .cp-login-content143')).toMatchObject({ width: '100%', 'max-width': '480px', 'min-width': '0' });
    expect(css143).toContain('@media (min-width: 1024px)'); expect(css143).toContain('minmax(0, 1fr)');
    expect(css143).toContain('safe-area-inset-bottom'); expect(css143).toContain('prefers-reduced-motion: reduce');
    expect(css143).toContain(':focus-visible'); expect(css143).toContain('outline-offset: 3px');
  });
  it.each(['cp-login-forgot143', 'cp-login-home-link143', 'cp-login-brand-link143', 'cp-login-password-toggle143', 'cp-login-refresh143', 'cp-login-submit143', 'cp-login-input143'])('alvo %s mede ao menos44px nas declarações CSS', name => {
    const rule = rule143(`.cp-login143 .${name}`); expect(parseFloat(rule['min-height'])).toBeGreaterThanOrEqual(44);
    if (name !== 'cp-login-input143') expect(parseFloat(rule['min-width'])).toBeGreaterThanOrEqual(44);
  });
});

describe('loginVisual143 — handlers reais com fetch estritamente em RAM', () => {
  it('mantém payload e sessão include, disable de envio e navegação só no sucesso200 validado', async () => {
    const fixture = fixture143(); fixture.fill143('ram-only@example.test', 'ram-only-secret');
    let resolve!: (result: any) => void; fixture.fetch143.mockReturnValue(new Promise(done => { resolve = done; }));
    const pending = fixture.submit143(); const busy = fixture.render143();
    expect(byClass143(busy, 'cp-login-submit143')[0].props.disabled).toBe(true);
    expect(find143(busy, node => node.type === 'form')[0].props['aria-busy']).toBe(true);
    expect(fixture.fetch143).toHaveBeenCalledTimes(1);
    expect(fixture.fetch143).toHaveBeenCalledWith('/api/auth/login', expect.objectContaining({ method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'ram-only@example.test', password: 'ram-only-secret' }), signal: expect.any(AbortSignal) }));
    expect(fixture.location143.href).toBe('/login');
    resolve({ ok: true, status: 200, json: async () => ({ success: true, user: { id: 1, name: null, email: 'ram-only@example.test', role: 'user' } }) }); await pending;
    expect(fixture.location143.href).toBe('/dashboard'); expect(fixture.toast143.success).toHaveBeenCalledTimes(1);
    expect(byClass143(fixture.render143(), 'cp-login-submit143')[0].props.disabled).toBe(false);
  });
  it.each([400, 401, 403, 429])('preserva erro de API autorizado%s sem navegar', async status => {
    const fixture = fixture143(); fixture.fetch143.mockResolvedValue({ ok: false, status, json: async () => ({ error: 'RAM-only API error' }) }); await fixture.submit143();
    expect(fixture.toast143.error).toHaveBeenCalledTimes(1); expect(fixture.toast143.error).toHaveBeenCalledWith('RAM-only API error'); expect(fixture.location143.href).toBe('/login');
    expect(fixture.fetch143).toHaveBeenCalledTimes(1); expect(fixture.refresh).not.toHaveBeenCalled();
  });
  it('503 continua resultado não confirmado, sem sucesso fictício ou reenvio automático', async () => {
    const fixture = fixture143({ language: 'es' }); fixture.fetch143.mockResolvedValue({ ok: false, status: 503, json: async () => ({ error: 'private-RAM-only-error' }) }); await fixture.submit143();
    expect(fixture.toast143.error.mock.calls[0][0]).toContain('Não foi possível confirmar');
    const tree = fixture.render143(); expect(text(tree)).toContain('No se pudo confirmar el resultado'); expect(text(tree)).not.toContain('private-RAM-only-error');
    const refresh = byClass143(tree, 'cp-login-refresh143')[0]; expect(refresh.props.disabled).toBe(false); refresh.props.onClick();
    expect(fixture.refresh).toHaveBeenCalledTimes(1); expect(fixture.fetch143).toHaveBeenCalledTimes(1);
    expect(fixture.toast143.success).not.toHaveBeenCalled(); expect(fixture.location143.href).toBe('/login');
  });
  it.each([
    null, [], { success: true }, { success: false, user: {} },
    { success: true, user: { id: 0, name: null, email: 'ram@example.test', role: 'user' } },
    { success: true, user: { id: 1, name: null, email: 'ram@example.test', role: 'unknown' } },
  ])('payload200 inválido %# mantém fail-closed', async data => {
    const fixture = fixture143(); fixture.fetch143.mockResolvedValue({ ok: true, status: 200, json: async () => data }); await fixture.submit143();
    expect(fixture.location143.href).toBe('/login'); expect(fixture.toast143.success).not.toHaveBeenCalled(); expect(fixture.toast143.error).toHaveBeenCalledTimes(1);
  });
  it('deadline inclui corpo pendente e aborta uma única tentativa, sem reenvio', async () => {
    vi.useFakeTimers(); const fixture = fixture143(); fixture.fetch143.mockResolvedValue({ ok: true, status: 200, json: () => new Promise(() => {}) });
    const pending = fixture.submit143(); await vi.advanceTimersByTimeAsync(15_000); await pending;
    expect(fixture.fetch143).toHaveBeenCalledTimes(1); expect(fixture.fetch143.mock.calls[0][1].signal.aborted).toBe(true);
    expect(fixture.location143.href).toBe('/login'); expect(fixture.toast143.error).toHaveBeenCalledTimes(1);
    expect(byClass143(fixture.render143(), 'cp-login-submit143')[0].props.disabled).toBe(false); expect(vi.getTimerCount()).toBe(0);
  });
  it('erro da sessão mantém reconsulta somente leitura e bloqueia botão durante loading', () => {
    const fixture = fixture143({ error: new Error('RAM-only session error'), loading: true });
    const tree = fixture.render143(); expect(text(tree)).toContain('Não foi possível confirmar sua sessão');
    expect(byClass143(tree, 'cp-login-refresh143')[0].props.disabled).toBe(true);
    expect(fixture.fetch143).not.toHaveBeenCalled(); expect(fixture.refresh).not.toHaveBeenCalled();
  });
});
