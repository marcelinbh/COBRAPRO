// @vitest-environment node
/** APP101 privado — PREPARADO, NÃO EXECUTADO.
 * Carrega/transpila o TSX INTEIRO real de DashboardLayout e a fixture original
 * adjacente, conservando imports; require exclusivamente whitelist em VM futura.
 * Harness JSX/hooks/efeitos/relógio em memória, inspirado no Usuarios94.
 * Executa também MobileHeader e DashboardLayoutContent reais, mas providers/UI,
 * BottomNav, i18n, useAuth e a leitura cobradores.me são stubs em memória.
 * NÃO ReactDOM, React real, TanStack real, browser, transporte, servidor ou E2E.
 * Estados do hook (inclusive erro agregado de logout) são injetados, não provam
 * cancelamento, deduplicação ou requests reais. Refresh observado por chamadas.
 * Timer é somente apresentação; resposta tardia válida é deliberadamente aceita
 * após loading=false, user presente e error=null, diferente de cotação100.
 * Sem imports runtime do servidor, ENV, financeiro, owner, JWT ou DB.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { Script, createContext } from 'node:vm';
import type * as TS from 'typescript';
import { describe, expect, it, vi } from 'vitest';

const PAGE = '../client/src/components/DashboardLayout.tsx';
const ORIGINAL = '../client/src/components/DashboardLayout.original101.tsx';
const ORIGINAL_SHA = 'daeaf5bad65975ff078442e6dfaceb91c81b64431d9d436980fa8968ca98ddbd';
const CANDIDATE_SHA = '8314d6ed068d9a7c4a59a25d948ce5d8f31291f81a25116fd2a05330b274cd57';
const ROOT101 = '/home/ubuntu/cobrapro/client/src/components/DashboardLayout.tsx';
const ROOT101_SHA = '164c11b28f67b406c2c14bef3dc5d14ad2eacc5a7fce713335b06eea1ac417f7';
const requireHere = createRequire(import.meta.url);
const ts: typeof TS = requireHere('typescript');
function hash(bytes: string | Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}
// APP109: projeção exclusivamente textual para os bindings sources() de 101-01/02/03.
// Cinco substituições literais, únicas e ancoradas nas regiões do delta do pai.
// Não transpila/executa ROOT nem fornece esta projeção à fixture executável.
function inverse109ForTextualPreservation(candidate: string): string {
  const replacements: [string, string][] = [
    [
      [
        'import { BottomNav } from "./BottomNav";',
        'import { ContextoObservacoes109, ObservacaoConsultas109, ObservacaoDisponibilidade109 } from "./ObservacaoDisponibilidade109";',
        "import { useTranslation } from 'react-i18next';",
      ].join('\n'),
      [
        'import { BottomNav } from "./BottomNav";',
        "import { useTranslation } from 'react-i18next';",
      ].join('\n'),
    ],
    [
      [
        '          </p>',
        '          {!isAdmin && <ObservacaoDisponibilidade109 tipo="sessao" />}',
        '          <div className="flex flex-wrap gap-2">',
      ].join('\n'),
      [
        '          </p>',
        '          <div className="flex flex-wrap gap-2">',
      ].join('\n'),
    ],
    [
      [
        '          </p>',
        '          {!isAdmin && <ObservacaoDisponibilidade109 tipo="espera" />}',
        '          <Button type="button" variant="outline" onClick={() => setLocation("/")}>',
      ].join('\n'),
      [
        '          </p>',
        '          <Button type="button" variant="outline" onClick={() => setLocation("/")}>',
      ].join('\n'),
    ],
    [
      [
        '          <div className="p-4">',
        '            <ContextoObservacoes109.Provider value={!isAdmin}>',
        '              <ObservacaoConsultas109 key={`${user.id}:${location}`} />',
        '              {children}',
        '            </ContextoObservacoes109.Provider>',
        '          </div>',
      ].join('\n'),
      [
        '          <div className="p-4">',
        '            {children}',
        '          </div>',
      ].join('\n'),
    ],
    [
      [
        '      <DashboardLayoutContent setSidebarWidth={setSidebarWidth} menuItems={menuItems}>',
        '        <ContextoObservacoes109.Provider value={!isAdmin}>',
        '          <ObservacaoConsultas109 key={`${user.id}:${location}`} />',
        '          {children}',
        '        </ContextoObservacoes109.Provider>',
        '      </DashboardLayoutContent>',
      ].join('\n'),
      [
        '      <DashboardLayoutContent setSidebarWidth={setSidebarWidth} menuItems={menuItems}>',
        '        {children}',
        '      </DashboardLayoutContent>',
      ].join('\n'),
    ],
  ];
  let value = candidate;
  for (const [from, to] of replacements) {
    expect(value.split(from), 'Região literal única da inversa APP109').toHaveLength(2);
    value = value.replace(from, to);
  }
  const inverseBytes = Buffer.from(value, 'utf8');
  expect(hash(inverseBytes)).toBe(ROOT101_SHA);
  expect(inverseBytes.byteLength).toBe(16727);
  const rootBytes = readFileSync(ROOT101);
  expect(hash(rootBytes)).toBe(ROOT101_SHA);
  expect(rootBytes.byteLength).toBe(16727);
  expect(inverseBytes.equals(rootBytes)).toBe(true);
  return value;
}
// Sem argumento: somente as três inspeções textuais 101, com inversa validada.
// A fixture exige 'executable': o candidato retornado continua sendo o TSX 109 inteiro.
function sources(purpose: 'textual' | 'executable' = 'textual') {
  const candidate = readFileSync(new URL(PAGE, import.meta.url));
  const original = readFileSync(new URL(ORIGINAL, import.meta.url));
  expect(hash(original)).toBe(ORIGINAL_SHA);
  expect(hash(candidate)).toBe(CANDIDATE_SHA);
  expect(original.byteLength).toBe(13643);
  expect(candidate.byteLength).toBe(17352);
  for (const value of [original, candidate]) expect(Buffer.from(value.toString('utf8')).equals(value)).toBe(true);
  const candidateText = candidate.toString('utf8');
  return { candidate: purpose === 'executable' ? candidateText : inverse109ForTextualPreservation(candidateText),
    original: original.toString('utf8') };
}

type Props = Record<string, unknown>;
type Component = (props: Props) => Tree;
type Tree = Element | Tree[] | string | number | boolean | null | undefined;
type Element = { type: string | Component; props: Props; children: Tree[] };
function isElement(tree: Tree): tree is Element {
  return tree !== null && typeof tree === 'object' && !Array.isArray(tree);
}
function elements(tree: Tree): Element[] {
  if (Array.isArray(tree)) return tree.flatMap(elements);
  return isElement(tree) ? [tree, ...tree.children.flatMap(elements)] : [];
}
function visible(tree: Tree): string {
  if (Array.isArray(tree)) return tree.map(visible).join(' ');
  if (isElement(tree)) return visible(tree.children);
  return typeof tree === 'string' || typeof tree === 'number' ? String(tree) : '';
}
function jsx(type: Element['type'], props: Props | null, key?: unknown): Element {
  const next: Props = { ...(props ?? {}) };
  if (key !== undefined) next.key = key;
  const child = next.children as Tree;
  return { type, props: next, children: Array.isArray(child) ? child : [child] };
}
function button(tree: Tree, label: string): Element {
  const found = elements(tree).filter(node => node.type === 'Button' && visible(node).trim() === label);
  expect(found, label).toHaveLength(1);
  return found[0];
}
function click(node: Element): unknown {
  expect(node.props.disabled === true, 'O teste não clica em botão disabled').toBe(false);
  if (typeof node.props.onClick !== 'function') throw Error('Handler JSX real ausente');
  return (node.props.onClick as () => unknown)();
}
function withRole(tree: Tree, role: string): Element[] {
  return elements(tree).filter(node => node.props.role === role);
}
function noChildren(tree: Tree): void {
  expect(elements(tree).filter(node => node.type === 'ProtectedUI')).toHaveLength(0);
  expect(elements(tree).filter(node => node.type === 'BottomNav' || node.type === 'DashboardLayoutContent')).toHaveLength(0);
}
function hasChildren(tree: Tree): void {
  expect(elements(tree).filter(node => node.type === 'ProtectedUI')).toHaveLength(1);
}
function skeleton(tree: Tree): void {
  expect(elements(tree).filter(node => node.type === 'DashboardLayoutSkeleton')).toHaveLength(1);
  expect(withRole(tree, 'alert')).toHaveLength(0);
  expect(withRole(tree, 'status')).toHaveLength(0);
  noChildren(tree);
}
function alertClosed(tree: Tree): void {
  expect(withRole(tree, 'alert')).toHaveLength(1);
  expect(visible(tree)).toContain('Não foi possível confirmar o estado da sessão.');
  expect(withRole(tree, 'status')).toHaveLength(0);
  expect(elements(tree).filter(node => node.type === 'DashboardLayoutSkeleton')).toHaveLength(0);
  button(tree, 'Reconsultar sessão'); button(tree, 'Voltar para login');
  noChildren(tree);
}
function prolonged(tree: Tree): void {
  expect(withRole(tree, 'status')).toHaveLength(1);
  expect(withRole(tree, 'status')[0].props['aria-live']).toBe('polite');
  expect(visible(tree)).toContain('Ainda verificando sua sessão');
  expect(visible(tree)).toContain('continua em andamento');
  expect(visible(tree)).toContain('Isso não confirma que sua sessão terminou');
  expect(withRole(tree, 'alert')).toHaveLength(0);
  expect(elements(tree).filter(node => node.type === 'DashboardLayoutSkeleton')).toHaveLength(0);
  expect(elements(tree).filter(node => node.type === 'Button' && visible(node).trim() === 'Reconsultar sessão')).toHaveLength(0);
  button(tree, 'Voltar para login'); noChildren(tree);
}

// Modelo deliberadamente pequeno: efeitos depois do render, cleanup em mudança
// de dependências/unmount e state com Object.is. Não simula o scheduler React.
type Effect = { deps?: unknown[]; cleanup?: () => void };
class HookInstance {
  cursor = 0;
  slots: unknown[] = [];
  count: number | undefined;
  alive = true;
  constructor(readonly name: string, private readonly dirty: () => void,
    private readonly queue: ((effect: () => void) => void),
    private readonly afterUnmount: () => void) {}
  begin(): void { this.cursor = 0; }
  finish(): void {
    if (this.count !== undefined) expect(this.cursor, `Hooks invariantes: ${this.name}`).toBe(this.count);
    this.count = this.cursor;
  }
  state = <T,>(initial: T | (() => T)): [T, (next: T | ((previous: T) => T)) => void] => {
    const index = this.cursor++;
    if (!(index in this.slots)) this.slots[index] = typeof initial === 'function' ? (initial as () => T)() : initial;
    return [this.slots[index] as T, (next): void => {
      if (!this.alive) { this.afterUnmount(); return; }
      const value = typeof next === 'function' ? (next as (previous: T) => T)(this.slots[index] as T) : next;
      if (!Object.is(value, this.slots[index])) { this.slots[index] = value; this.dirty(); }
    }];
  };
  ref = <T,>(initial: T): { current: T } => {
    const index = this.cursor++;
    if (!(index in this.slots)) this.slots[index] = { current: initial };
    return this.slots[index] as { current: T };
  };
  effect = (create: () => void | (() => void), deps?: unknown[]): void => {
    const index = this.cursor++;
    const previous = this.slots[index] as Effect | undefined;
    const changed = !previous || !deps || !previous.deps || deps.length !== previous.deps.length ||
      deps.some((value, offset) => !Object.is(value, previous.deps?.[offset]));
    if (!changed) return;
    this.queue(() => {
      previous?.cleanup?.();
      const cleanup = create();
      this.slots[index] = { deps: deps?.slice(), cleanup: typeof cleanup === 'function' ? cleanup : undefined } satisfies Effect;
    });
  };
  unmount(): void {
    for (const slot of this.slots) {
      if (slot && typeof slot === 'object' && 'deps' in slot) (slot as Effect).cleanup?.();
    }
    this.alive = false;
  }
}
class Clock {
  now = 0;
  sequence = 0;
  scheduled: { id: number; delay: number }[] = [];
  cleared: number[] = [];
  jobs = new Map<number, { at: number; fn: () => void }>();
  set = (fn: () => void, delay: number): number => {
    const id = ++this.sequence;
    this.jobs.set(id, { at: this.now + delay, fn }); this.scheduled.push({ id, delay }); return id;
  };
  clear = (id: number): void => { this.cleared.push(id); this.jobs.delete(id); };
  advance(milliseconds: number): void {
    const target = this.now + milliseconds;
    for (let guard = 0; guard < 100; guard++) {
      const next = [...this.jobs].filter(([, job]) => job.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) { this.now = target; return; }
      this.now = next[1].at; this.jobs.delete(next[0]); next[1].fn();
    }
    throw Error('Loop de timer no harness');
  }
}
type Identity = { id: number; name: string; email: string; role: 'admin' | 'user' };
type AuthState = { user: Identity | null; loading: boolean; error: Error | null };
const USER: Identity = { id: 101, name: 'Pessoa em memória', email: 'memoria@example.invalid', role: 'user' };
const ADMIN: Identity = { ...USER, role: 'admin' };
const FAILURE = new Error('falha operacional simulada');
function auth(overrides: Partial<AuthState> = {}): AuthState {
  return { user: null, loading: false, error: null, ...overrides };
}
function deferred() {
  let resolve!: (value: unknown) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<unknown>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function fixture(initial: AuthState, options: { mode?: 'candidate' | 'original'; mobile?: boolean } = {}) {
  const mode = options.mode ?? 'candidate';
  const source = sources('executable')[mode];
  let state = initial;
  let dirty = false;
  let unmounted = false;
  let writesAfterUnmount = 0;
  let protectedInvocations = 0;
  let active: HookInstance | undefined;
  let pendingEffects: (() => void)[] = [];
  let seen = new Set<string>();
  const instances = new Map<string, HookInstance>();
  const clock = new Clock();
  const authCalls: { component: string; args: unknown[] }[] = [];
  const queryCalls: { path: string; args: unknown[] }[] = [];
  const refreshCalls: unknown[][] = [];
  const navigation: string[] = [];
  const storage = new Map<string, string>();
  const forbidden = vi.fn((..._args: unknown[]): never => { throw Error('Fronteira proibida APP101'); });
  const logout = vi.fn(() => Promise.resolve());
  let refreshImpl: () => Promise<unknown> = () => Promise.resolve({ data: state.user, error: state.error });
  const refresh = (...args: unknown[]): Promise<unknown> => { refreshCalls.push(args); return refreshImpl(); };
  const setLocation = (path: string): void => { navigation.push(path); };
  const useAuth = (...args: unknown[]) => {
    if (!active) throw Error('useAuth fora de componente');
    authCalls.push({ component: active.name, args });
    return { ...state, refresh, logout, isAuthenticated: Boolean(state.user) };
  };
  function current(): HookInstance {
    if (!active) throw Error('Hook fora de componente');
    return active;
  }
  function invoke(fn: Component, props: Props, key: string): Tree {
    seen.add(key);
    let instance = instances.get(key);
    if (!instance) {
      instance = new HookInstance(fn.name || key, () => { dirty = true; }, effect => pendingEffects.push(effect),
        () => { writesAfterUnmount++; });
      instances.set(key, instance);
    }
    const before = active; active = instance; instance.begin();
    try { const result = fn(props); instance.finish(); return result; }
    finally { active = before; }
  }
  function materialize(tree: Tree, path: string): Tree {
    if (Array.isArray(tree)) return tree.map((child, index) => materialize(child, `${path}.${index}`));
    if (!isElement(tree)) return tree;
    if (typeof tree.type === 'function') {
      const output = invoke(tree.type, tree.props, `${path}:${tree.type.name}`);
      return { type: tree.type.name, props: {}, children: [materialize(output, `${path}.body`)] };
    }
    return { ...tree, children: tree.children.map((child, index) => materialize(child, `${path}.${index}`)) };
  }
  const modules: Record<string, unknown> = {
    react: { __esModule: true, useState: <T,>(value: T | (() => T)) => current().state(value),
      useEffect: (effect: () => void | (() => void), deps?: unknown[]) => current().effect(effect, deps),
      useRef: <T,>(value: T) => current().ref(value) },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    '@/_core/hooks/useAuth': { useAuth },
    '@/hooks/useMobile': { useIsMobile: () => options.mobile ?? false },
    wouter: { useLocation: () => ['/dashboard', setLocation] },
    'react-i18next': { useTranslation: () => ({ t: (key: string, config?: { defaultValue?: string }) => config?.defaultValue ?? key }) },
    './LanguageSwitcher': { LanguageSwitcher: 'LanguageSwitcher' },
    './DashboardLayoutSkeleton': { DashboardLayoutSkeleton: 'DashboardLayoutSkeleton' },
    './BottomNav': { BottomNav: 'BottomNav' },
    './ui/button': { Button: 'Button' },
    './ui/badge': { Badge: 'Badge' },
    // APP109: somente marcadores JSX/props; sem hooks, efeitos, RPC ou novas queryCalls.
    './ObservacaoDisponibilidade109': { ContextoObservacoes109: { Provider: 'ContextoObservacoes109.Provider' },
      ObservacaoConsultas109: 'ObservacaoConsultas109', ObservacaoDisponibilidade109: 'ObservacaoDisponibilidade109' },
    '@/lib/trpc': { trpc: new Proxy({ cobradores: { me: { useQuery: (...args: unknown[]) => {
      queryCalls.push({ path: 'cobradores.me', args }); return { data: null };
    } } } }, { get: (target, key) => key === 'cobradores' ? target.cobradores : forbidden(key) }) },
  };
  for (const [path, names] of [
    ['@/components/ui/avatar', ['Avatar', 'AvatarFallback']],
    ['@/components/ui/dropdown-menu', ['DropdownMenu', 'DropdownMenuContent', 'DropdownMenuItem', 'DropdownMenuTrigger']],
    ['@/components/ui/sidebar', ['Sidebar', 'SidebarContent', 'SidebarFooter', 'SidebarHeader', 'SidebarInset',
      'SidebarMenu', 'SidebarMenuButton', 'SidebarMenuItem', 'SidebarProvider', 'SidebarTrigger']],
    ['lucide-react', ['LayoutDashboard', 'LogOut', 'PanelLeft', 'Users', 'FileText', 'CreditCard', 'Wallet',
      'CalendarDays', 'BarChart3', 'Settings', 'TrendingUp', 'TrendingDown', 'UserCog', 'RefreshCw', 'Calculator',
      'Receipt', 'ShoppingBag', 'FileCheck', 'DollarSign', 'Star', 'Car', 'Database', 'AlertTriangle', 'Smartphone',
      'Tv2', 'MessageCircle', 'User', 'ClipboardList', 'Bell', 'Shield', 'ShieldAlert']],
  ] as [string, string[]][]) modules[path] = Object.fromEntries(names.map(name => [name, name]));
  (modules['@/components/ui/sidebar'] as Props).useSidebar = () => ({ state: 'expanded', toggleSidebar: vi.fn() });
  const exportsObject: Props = {};
  const bindings = {
    exports: exportsObject, module: { exports: exportsObject },
    require: (path: string): unknown => Object.prototype.hasOwnProperty.call(modules, path) ? modules[path] : forbidden(path),
    localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => { storage.set(key, value); } },
    setTimeout: clock.set, clearTimeout: clock.clear, setInterval: forbidden, clearInterval: forbidden,
    document: { addEventListener: vi.fn(), removeEventListener: vi.fn(), body: { style: {} } },
    window: undefined, navigator: undefined, sessionStorage: undefined, process: undefined,
    fetch: forbidden, XMLHttpRequest: forbidden, WebSocket: forbidden,
    console: { log: forbidden, warn: forbidden, error: forbidden },
  };
  // Inteiro: nenhum recorte do corpo, remoção de imports ou cópia da decisão auth.
  const compiled = ts.transpileModule(source, {
    fileName: mode === 'candidate' ? 'DashboardLayout.tsx' : 'DashboardLayout.original101.tsx',
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, reportDiagnostics: true,
  });
  expect(compiled.diagnostics?.filter(item => item.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  const context = createContext(bindings, { codeGeneration: { strings: false, wasm: false } });
  const component = new Script(compiled.outputText + '\nmodule.exports.default;', {
    filename: `APP101-${mode}-DashboardLayout-entire.js`,
  }).runInContext(context, { timeout: 1000 }) as Component;
  const ProtectedChild: Component = () => {
    protectedInvocations++;
    return { type: 'ProtectedUI', props: {}, children: ['Conteúdo protegido em memória'] };
  };
  const child = jsx(ProtectedChild, {});
  function render(): Tree {
    if (unmounted) throw Error('Render após unmount');
    for (let guard = 0; guard < 12; guard++) {
      dirty = false; pendingEffects = []; seen = new Set();
      const tree = materialize(invoke(component, { children: child }, 'root'), 'root.output');
      for (const [key, instance] of instances) if (!seen.has(key)) { instance.unmount(); instances.delete(key); }
      for (const effect of pendingEffects) effect();
      if (!dirty) return tree;
    }
    throw Error('Loop de render no harness APP101');
  }
  function unmount(): void {
    for (const instance of instances.values()) instance.unmount();
    instances.clear(); unmounted = true;
  }
  function quiet(): void {
    expect(forbidden).not.toHaveBeenCalled(); expect(logout).not.toHaveBeenCalled();
    expect(queryCalls).toEqual([]); expect(refreshCalls).toEqual([]);
  }
  return { render, unmount, clock, navigation, authCalls, queryCalls, refreshCalls, forbidden, logout, quiet,
    setAuth: (next: AuthState) => { state = next; },
    setRefresh: (impl: () => Promise<unknown>) => { refreshImpl = impl; },
    get protectedInvocations() { return protectedInvocations; },
    get writesAfterUnmount() { return writesAfterUnmount; },
    get rootHookCount() { return instances.get('root')?.count; },
  };
}

describe('APP101 pins e preservação textual do layout completo', () => {
  it('101-01 fixa os bytes integrais do candidato e da fixture original adjacente', () => {
    const loaded = sources();
    expect(loaded.candidate).not.toBe(loaded.original);
    expect(loaded.candidate.startsWith('import { useAuth }')).toBe(true);
    expect(loaded.original.startsWith('import { useAuth }')).toBe(true);
  });
  it('101-02 conserva byte a byte MobileHeader Content mobile desktop imports e logout', () => {
    const loaded = sources();
    const tail = (value: string) => value.slice(value.indexOf('function MobileHeader('));
    const layoutBody = (value: string) => value.slice(value.indexOf('  // Mobile: layout sem sidebar'), value.indexOf('function MobileHeader('));
    expect(tail(loaded.candidate)).toBe(tail(loaded.original));
    expect(layoutBody(loaded.candidate)).toBe(layoutBody(loaded.original));
    expect(loaded.candidate.split('export default function DashboardLayout')[0]).toBe(loaded.original.split('export default function DashboardLayout')[0]);
    expect(tail(loaded.candidate)).toContain('onClick={logout}');
  });
  it('101-03 consolida apenas o useAuth principal em uma chamada sem opções e sem auth nova', () => {
    const loaded = sources();
    const principal = (value: string) => value.slice(value.indexOf('export default function DashboardLayout'), value.indexOf('function MobileHeader('));
    expect(principal(loaded.original).match(/useAuth\(\)/g)).toHaveLength(2);
    expect(principal(loaded.candidate).match(/useAuth\(\)/g)).toHaveLength(1);
    const f = fixture(auth({ error: FAILURE })); f.render();
    expect(f.authCalls).toEqual([{ component: 'DashboardLayout', args: [] }]);
    f.quiet(); f.unmount();
  });
});

describe('APP101 caracterização comum do defeito original fixado por SHA', () => {
  it('101-04 original erro operacional sem usuário redireciona para raiz sem alerta', () => {
    const f = fixture(auth({ error: FAILURE }), { mode: 'original' });
    const tree = f.render(); skeleton(tree); expect(f.navigation).toEqual(['/']);
    expect(f.authCalls.filter(call => call.component === 'DashboardLayout')).toHaveLength(2);
    f.quiet(); f.unmount();
  });
  it('101-05 original loading por 73 segundos continua skeleton sem saída temporizada', () => {
    const f = fixture(auth({ loading: true }), { mode: 'original' });
    skeleton(f.render()); f.clock.advance(73_000); skeleton(f.render());
    expect(f.clock.scheduled).toEqual([]); expect(f.navigation).toEqual([]);
    f.quiet(); f.unmount();
  });
  it('101-06 original erro com usuário cached ainda deixa o filho protegido ser invocado', () => {
    const f = fixture(auth({ user: USER, error: FAILURE }), { mode: 'original', mobile: true });
    const tree = f.render(); hasChildren(tree); expect(withRole(tree, 'alert')).toHaveLength(0);
    expect(f.navigation).toEqual([]); expect(f.protectedInvocations).toBe(1);
    f.quiet(); f.unmount();
  });
});

describe('APP101 erro fechado e apresentação finita de espera sem timeout de backend', () => {
  it('101-07 erro rejeitado sem usuário mostra alerta sem filhos e sem redirect', () => {
    const f = fixture(auth({ error: FAILURE })); alertClosed(f.render());
    expect(f.navigation).toEqual([]); expect(f.protectedInvocations).toBe(0);
    expect(f.clock.jobs.size).toBe(0); f.quiet(); f.unmount();
  });
  it('101-08 erro rejeitado com usuário cached admin não promove cache nem abre children', () => {
    const f = fixture(auth({ user: ADMIN, error: FAILURE })); alertClosed(f.render());
    expect(f.navigation).toEqual([]); expect(f.protectedInvocations).toBe(0);
    f.quiet(); f.unmount();
  });
  it('101-09 mobile com erro e cache permanece fechado sem header protegido e bottom nav', () => {
    const f = fixture(auth({ user: USER, error: FAILURE }), { mobile: true }); const tree = f.render();
    alertClosed(tree); expect(elements(tree).filter(node => node.type === 'MobileHeader')).toHaveLength(0);
    expect(f.navigation).toEqual([]); f.quiet(); f.unmount();
  });
  it('101-10 loading inicial até 29999ms preserva skeleton sem usuário nem conteúdo', () => {
    const f = fixture(auth({ loading: true })); skeleton(f.render());
    f.clock.advance(29_999); skeleton(f.render()); expect(f.clock.jobs.size).toBe(1);
    expect(f.navigation).toEqual([]); f.quiet(); f.unmount();
  });
  it('101-11 aos 30000ms mostra Ainda verificando sem retry sem filhos e sem redirect', () => {
    const f = fixture(auth({ loading: true })); f.render(); f.clock.advance(30_000);
    prolonged(f.render()); expect(f.navigation).toEqual([]); expect(f.protectedInvocations).toBe(0);
    f.quiet(); f.unmount();
  });
  it('101-12 rerenders e espera infinita não rearmam timer nem duplicam leitura auth ou financeiro', () => {
    const f = fixture(auth({ loading: true }));
    f.render(); f.clock.advance(10_000); f.render(); f.clock.advance(20_000); prolonged(f.render());
    f.clock.advance(120_000); prolonged(f.render());
    expect(f.clock.scheduled).toEqual([{ id: 1, delay: 30_000 }]);
    expect(f.authCalls).toHaveLength(4); // uma observação useAuth por render, não request.
    expect(f.navigation).toEqual([]); f.quiet(); f.unmount();
  });
  it('101-13 unmount cancela timer local e evita callback ou setState posterior do timer', () => {
    const f = fixture(auth({ loading: true })); f.render();
    expect(f.clock.jobs.size).toBe(1); f.unmount();
    expect(f.clock.jobs.size).toBe(0); expect(f.clock.cleared).toEqual([1]);
    f.clock.advance(90_000); expect(f.writesAfterUnmount).toBe(0);
    expect(f.navigation).toEqual([]); f.quiet();
  });
  it('101-14 settlement válido antes do prazo limpa timer e libera somente estado seguro', () => {
    const f = fixture(auth({ loading: true })); f.render(); f.clock.advance(10_000);
    f.setAuth(auth({ user: USER })); hasChildren(f.render());
    expect(f.clock.jobs.size).toBe(0); expect(f.clock.cleared).toEqual([1]);
    f.clock.advance(60_000); hasChildren(f.render()); expect(f.navigation).toEqual([]);
    expect(f.refreshCalls).toEqual([]); expect(f.forbidden).not.toHaveBeenCalled(); f.unmount();
  });
  it('101-15 settlement null real antes do prazo limpa timer e mantém redirect original', () => {
    const f = fixture(auth({ loading: true })); f.render(); f.clock.advance(1_000);
    f.setAuth(auth()); skeleton(f.render()); expect(f.clock.jobs.size).toBe(0);
    expect(f.navigation).toEqual(['/']); f.quiet(); f.unmount();
  });
  it('101-16 rejeição antes do prazo limpa timer sem trocar erro operacional por ausência', () => {
    const f = fixture(auth({ loading: true })); f.render(); f.clock.advance(1_000);
    f.setAuth(auth({ error: FAILURE })); alertClosed(f.render());
    expect(f.clock.jobs.size).toBe(0); f.clock.advance(60_000); alertClosed(f.render());
    expect(f.navigation).toEqual([]); f.quiet(); f.unmount();
  });
  it('101-17 resposta tardia válida depois do aviso libera quando hook cessa loading sem erro qualificado', () => {
    const f = fixture(auth({ loading: true })); f.render(); const count = f.rootHookCount;
    f.clock.advance(30_000); prolonged(f.render());
    f.setAuth(auth({ user: USER })); hasChildren(f.render());
    expect(f.rootHookCount).toBe(count); expect(f.navigation).toEqual([]);
    // Transição INJETADA: não prova sessão no servidor ou corrida TanStack.
    expect(f.clock.jobs.size).toBe(0); expect(f.refreshCalls).toEqual([]); f.unmount();
  });
  it('101-18 null tardio continua fechado e só então redireciona como ausência real', () => {
    const f = fixture(auth({ loading: true })); f.render(); f.clock.advance(30_000); prolonged(f.render());
    f.setAuth(auth()); skeleton(f.render()); expect(f.navigation).toEqual(['/']);
    expect(f.protectedInvocations).toBe(0); f.quiet(); f.unmount();
  });
  it('101-19 erro tardio com cache depois do aviso mostra alerta e nunca libera children', () => {
    const f = fixture(auth({ loading: true })); f.render(); f.clock.advance(30_000); prolonged(f.render());
    f.setAuth(auth({ user: USER, error: FAILURE })); alertClosed(f.render());
    expect(f.navigation).toEqual([]); expect(f.protectedInvocations).toBe(0);
    f.quiet(); f.unmount();
  });
  it('101-20 nova fase loading após settlement reinicia aviso local sem hooks condicionais', () => {
    const f = fixture(auth({ loading: true })); f.render(); const count = f.rootHookCount;
    f.clock.advance(30_000); prolonged(f.render());
    f.setAuth(auth({ error: FAILURE })); alertClosed(f.render());
    f.setAuth(auth({ loading: true })); skeleton(f.render());
    f.clock.advance(29_999); skeleton(f.render()); f.clock.advance(1); prolonged(f.render());
    expect(f.rootHookCount).toBe(count); expect(f.clock.scheduled.map(job => job.delay)).toEqual([30_000, 30_000]);
    expect(f.navigation).toEqual([]); f.quiet(); f.unmount();
  });
});

describe('APP101 retry exclusivamente de leitura e navegação explícita', () => {
  it('101-21 retry de erro chama refresh uma vez sem args nem logout ou mutação financeira', async () => {
    const f = fixture(auth({ error: FAILURE })); const tree = f.render();
    await click(button(tree, 'Reconsultar sessão'));
    expect(f.refreshCalls).toEqual([[]]); expect(f.queryCalls).toEqual([]);
    expect(f.logout).not.toHaveBeenCalled(); expect(f.forbidden).not.toHaveBeenCalled();
    alertClosed(f.render()); expect(f.navigation).toEqual([]); f.unmount();
  });
  it('101-22 catch do retry rejeitado absorve rejeição sem unhandled e mantém erro fechado', async () => {
    const f = fixture(auth({ error: FAILURE }));
    f.setRefresh(() => Promise.reject(new Error('leitura rejeitada simulada')));
    const result = click(button(f.render(), 'Reconsultar sessão'));
    await expect(result).resolves.toBeUndefined();
    expect(f.refreshCalls).toEqual([[]]); alertClosed(f.render());
    expect(f.navigation).toEqual([]); expect(f.forbidden).not.toHaveBeenCalled(); f.unmount();
  });
  it('101-23 dois cliques antes do rerender usam mutex local e disabled durante refresh pendente', async () => {
    const f = fixture(auth({ error: FAILURE })); const pending = deferred();
    f.setRefresh(() => pending.promise); const firstButton = button(f.render(), 'Reconsultar sessão');
    const first = click(firstButton); const second = click(firstButton);
    expect(f.refreshCalls).toEqual([[]]); await second;
    expect(button(f.render(), 'Reconsultar sessão').props.disabled).toBe(true);
    pending.resolve({ data: null }); await first;
    expect(button(f.render(), 'Reconsultar sessão').props.disabled).toBe(false);
    expect(f.refreshCalls).toEqual([[]]); expect(f.navigation).toEqual([]); f.unmount();
  });
  it('101-24 nova tentativa só ocorre por novo clique após rejeição sem polling ou retry automático', async () => {
    const f = fixture(auth({ error: FAILURE })); f.setRefresh(() => Promise.reject(FAILURE));
    await click(button(f.render(), 'Reconsultar sessão')); f.render(); f.clock.advance(90_000); f.render();
    expect(f.refreshCalls).toEqual([[]]);
    await click(button(f.render(), 'Reconsultar sessão')); expect(f.refreshCalls).toEqual([[], []]);
    expect(f.queryCalls).toEqual([]); expect(f.logout).not.toHaveBeenCalled(); f.unmount();
  });
  it('101-25 erro residual enquanto loading não habilita retry nem abre cache ou agenda timer de erro', async () => {
    const f = fixture(auth({ user: USER, error: FAILURE, loading: true })); const tree = f.render();
    alertClosed(tree); const retry = button(tree, 'Reconsultar sessão'); expect(retry.props.disabled).toBe(true);
    // Inspeção direta do handler: guarda segura inclusive se evento stale for invocado.
    await (retry.props.onClick as () => Promise<void>)();
    expect(f.refreshCalls).toEqual([]); expect(f.clock.jobs.size).toBe(0);
    expect(f.navigation).toEqual([]); f.quiet(); f.unmount();
  });
  it('101-26 voltar para login durante espera prolongada só navega e não promete cancelar ou refazer auth', () => {
    const f = fixture(auth({ loading: true })); f.render(); f.clock.advance(30_000);
    const tree = f.render(); prolonged(tree); click(button(tree, 'Voltar para login'));
    expect(f.navigation).toEqual(['/']); expect(f.protectedInvocations).toBe(0);
    f.quiet(); f.unmount();
  });
});

describe('APP101 null genuíno layouts válidos e erro agregado de logout', () => {
  it('101-27 null genuíno sem loading e sem error mantém redirect para raiz sem montar children', () => {
    const f = fixture(auth()); skeleton(f.render()); expect(f.navigation).toEqual(['/']);
    expect(f.clock.jobs.size).toBe(0); expect(f.protectedInvocations).toBe(0);
    f.quiet(); f.unmount();
  });
  it('101-28 desktop válido monta Content e filho reais com handler logout original intacto', async () => {
    const f = fixture(auth({ user: USER })); const tree = f.render(); hasChildren(tree);
    expect(elements(tree).filter(node => node.type === 'DashboardLayoutContent')).toHaveLength(1);
    expect(elements(tree).filter(node => node.type === 'SidebarProvider')).toHaveLength(1);
    expect(f.authCalls.map(call => call.component)).toEqual(['DashboardLayout', 'DashboardLayoutContent']);
    expect(f.queryCalls).toEqual([{ path: 'cobradores.me', args: [] }]);
    const logout = elements(tree).filter(node => node.type === 'DropdownMenuItem' && node.props.onClick === f.logout);
    expect(logout).toHaveLength(1); await click(logout[0]); expect(f.logout).toHaveBeenCalledTimes(1);
    expect(f.refreshCalls).toEqual([]); expect(f.navigation).toEqual([]);
    expect(f.forbidden).not.toHaveBeenCalled(); f.unmount();
  });
  it('101-29 mobile válido monta MobileHeader e filho reais e BottomNav stub sem Content ou query', () => {
    const f = fixture(auth({ user: USER }), { mobile: true }); const tree = f.render(); hasChildren(tree);
    expect(elements(tree).filter(node => node.type === 'MobileHeader')).toHaveLength(1);
    expect(elements(tree).filter(node => node.type === 'BottomNav')).toHaveLength(1);
    expect(elements(tree).filter(node => node.type === 'DashboardLayoutContent')).toHaveLength(0);
    expect(f.authCalls).toEqual([{ component: 'DashboardLayout', args: [] }]);
    expect(f.navigation).toEqual([]); f.quiet(); f.unmount();
  });
  it('101-30 logoutMutation error agregado fecha cache e retry RO não repete nem limpa logout', async () => {
    const logoutError = new Error('logoutMutation.error simulado, meQuery.error=null');
    const f = fixture(auth({ user: USER, error: logoutError })); const tree = f.render(); alertClosed(tree);
    expect(visible(tree)).toContain('não repete a saída da conta');
    f.setRefresh(() => Promise.resolve({ data: USER, error: null }));
    await click(button(tree, 'Reconsultar sessão'));
    alertClosed(f.render()); // hook ainda fornece logoutError: refresh não o reseta.
    expect(f.refreshCalls).toEqual([[]]); expect(f.logout).not.toHaveBeenCalled();
    expect(f.navigation).toEqual([]); expect(f.protectedInvocations).toBe(0); f.unmount();
  });
  it('101-31 loading com usuário cached nunca monta children antes de loading cessar', () => {
    const f = fixture(auth({ loading: true, user: USER })); skeleton(f.render());
    f.clock.advance(30_000); prolonged(f.render()); expect(f.protectedInvocations).toBe(0);
    expect(f.navigation).toEqual([]); f.quiet(); f.unmount();
  });
  it('101-32 usuário válido seguido de erro desmonta árvore protegida sem promover cache anterior', () => {
    const f = fixture(auth({ user: USER }), { mobile: true }); hasChildren(f.render());
    f.setAuth(auth({ user: USER, error: FAILURE })); alertClosed(f.render());
    expect(f.protectedInvocations).toBe(1); expect(f.navigation).toEqual([]);
    f.quiet(); f.unmount();
  });
  it('101-33 voltar para login no alerta é navegação explícita sem repetir auth ou logout', () => {
    const f = fixture(auth({ error: FAILURE })); const tree = f.render(); alertClosed(tree);
    click(button(tree, 'Voltar para login')); expect(f.navigation).toEqual(['/']);
    expect(f.protectedInvocations).toBe(0); f.quiet(); f.unmount();
  });
});

describe('APP109 escopo do provider no candidato inteiro', () => {
  it('109-01 provider recebe false para admin e true para user em mobile e desktop', () => {
    for (const mobile of [true, false]) {
      for (const user of [ADMIN, USER]) {
        const f = fixture(auth({ user }), { mobile });
        const tree = f.render();
        const providers = elements(tree).filter(node => node.type === 'ContextoObservacoes109.Provider');
        expect(providers).toHaveLength(1);
        expect(providers[0].props.value).toBe(user.role !== 'admin');
        expect(elements(tree).filter(node => node.type === 'ObservacaoConsultas109')).toHaveLength(1);
        expect(f.queryCalls).toEqual(mobile ? [] : [{ path: 'cobradores.me', args: [] }]);
        expect(f.forbidden).not.toHaveBeenCalled();
        f.unmount();
      }
    }
  });
});
