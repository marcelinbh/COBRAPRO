import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const requireLocal = createRequire(import.meta.url);
const ts: typeof import('typescript') = requireLocal('typescript');
const source = new URL('./Vendas.tsx', import.meta.url);
const helperSource = new URL('../lib/vendasProdutoForm.ts', import.meta.url);
type HarnessMocks = Record<string, any>; // Mock boundary, not application data.
let active: Harness, Vendas: () => any, h: HarnessMocks;
const fixture = (owner: number, snake = false) => [{ id: owner * 10, nome: `cobrprod fixture ${owner === 101 ? 'A' : 'B'}`, descricao: 'FICTÍCIO', preco: '25.00', estoque: 2, [snake ? 'user_id' : 'userId']: owner }];
function deferred() { let resolve!: (value: unknown) => void, reject!: (reason?: unknown) => void; const promise = new Promise<unknown>((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; }
const React = {
  createElement: (type: any, props: any, ...children: any[]) => ({ type, props: { ...props, children: children.length === 1 ? children[0] : children } }),
  useState: (init: any) => { const r = active, i = r.cursor++; if (!(i in r.values)) r.values[i] = typeof init === 'function' ? init() : init; return [r.values[i], (next: any) => { r.values[i] = typeof next === 'function' ? next(r.values[i]) : next; r.dirty = true; r.writes++; }]; },
  useRef: (init: any) => { const r = active, i = r.cursor++; return r.values[i] ?? (r.values[i] = { current: init }); },
  useEffect: (fn: any, deps: any[]) => { const r = active, i = r.cursor++; if (!r.deps[i] || deps.some((d: any, n: number) => d !== r.deps[i][n])) { r.effects.push(() => { r.cleanups[i]?.(); r.cleanups[i] = fn(); }); r.deps[i] = deps; } },
};
function compile(path: string | URL, mocks: HarnessMocks): HarnessMocks {
  const exports: HarnessMocks = {};
  const js = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText;
  vm.runInNewContext(`(function(require,exports){${js}\n})`, { React, console: { warn: () => {}, error: () => {} } })( (id: string) => { if (id in mocks) return mocks[id]; throw new Error(`Import não mockado: ${id}`); }, exports);
  return exports;
}
function load() {
  const components: HarnessMocks = {};
  for (const names of [['Card','CardContent','CardHeader','CardTitle'],['Button'],['Input'],['Label'],['Select','SelectContent','SelectItem','SelectTrigger','SelectValue'],['Badge'],['Dialog','DialogContent','DialogDescription','DialogHeader','DialogTitle','DialogTrigger'],['Textarea']]) {
    const module = names[0] === 'Card' ? 'card' : names[0].toLowerCase();
    components[`@/components/ui/${module}`] = Object.fromEntries(names.map(n => [n, n]));
  }
  const query = { useQuery: (input: any, options: any) => { h.queryOptions = options; h.queryInput = input; return h.catalog; } };
  const mutation = { useMutation: (options: any = {}) => { h.mutationOptions = options; return { isPending: false, mutate: (input: any) => { h.create(input).then(options.onSuccess, options.onError); }, mutateAsync: h.create }; } };
  const pure = compile(helperSource, {});
  return compile(source, { ...components, react: React, 'react-i18next': { useTranslation: () => ({ t: (v: string) => v }) }, '@/lib/trpc': { trpc: { auth: { me: { useQuery: (_input: any, options: any) => { h.authOptions = options; return h.auth; } } }, useUtils: () => ({ vendas: { listarProdutos: { invalidate: h.invalidate } } }), vendas: { listarProdutos: query, criarProduto: mutation } } }, sonner: { toast: { success: h.success, error: h.error, info: h.info } }, 'lucide-react': Object.fromEntries(['ShoppingBag','Plus','Package','TrendingUp','DollarSign','AlertCircle'].map(n => [n,n])), '../../../shared/finance': { formatarMoeda: (v: number) => `R$ ${v.toFixed(2)}` }, wouter: { useLocation: () => ['/', h.navigate] }, '../lib/vendasProdutoForm': pure, '@/components/VendasFinanceiro73': { __esModule: true, default: 'VendasFinanceiro73' } }).default;
}
class Harness {
  values: any[] = []; deps: any[] = []; cleanups: any[] = []; effects: any[] = []; cursor = 0; dirty = true; tree: any; writes = 0;
  render() { let turns = 0; do { this.dirty = false; this.cursor = 0; active = this; this.tree = Vendas(); this.effects.splice(0).forEach(f => f()); if (++turns > 20) throw new Error('Render loop'); } while (this.dirty); return this; }
  async flush() { for (let i = 0; i < 15; i++) { await Promise.resolve(); if (this.dirty) this.render(); } return this; }
  nodes(type?: string, root = this.tree) { const out: any[] = []; const walk = (n: any) => { if (!n) return; if (Array.isArray(n)) return n.forEach(walk); if (typeof n !== 'object') return; if (!type || n.type === type) out.push(n); walk(n.props?.children); }; walk(root); return out; }
  text(root = this.tree): string { return root == null || typeof root === 'boolean' ? '' : Array.isArray(root) ? root.map(n => this.text(n)).join(' ') : typeof root === 'object' ? this.text(root.props?.children) : String(root); }
  button(name: string) { const n = this.nodes('Button').find(n => this.text(n).includes(name)); if (!n) throw new Error(`Botão ausente: ${name}`); return n; }
  change(index: number, value: string) { this.nodes('Input')[index].props.onChange({ target: { value } }); this.render(); }
  fill(name = ' Produto fictício ', price = '1234,56', stock = '2') { this.change(0, name); this.change(1, price); this.change(2, stock); }
  async submit() { this.button('Cadastrar Produto').props.onClick(); await this.flush(); }
  unmount() { this.cleanups.forEach(f => f?.()); }
}
let ui: Harness;
beforeEach(() => {
  h = { auth: { data: { id: 101 }, isError: false, isLoading: false, isFetching: false }, catalog: { data: fixture(101), isError: false, isLoading: false, isFetching: false, refetch: vi.fn().mockResolvedValue({ data: fixture(101), isError: false }) }, create: vi.fn().mockResolvedValue({ success: true, id: 1010 }), invalidate: vi.fn().mockResolvedValue(undefined), success: vi.fn(), error: vi.fn(), info: vi.fn(), navigate: vi.fn() };
  h.auth.refetch = vi.fn().mockResolvedValue({ data: { id: 101 }, isError: false });
  vi.stubGlobal('fetch', vi.fn(() => { throw new Error('Rede proibida'); }));
  Vendas = load(); ui = new Harness().render();
});
afterEach(() => { ui?.unmount(); expect(fetch).not.toHaveBeenCalled(); vi.unstubAllGlobals(); });

// Casos NOVOS R02. Boundary controlado, não ReactDOM nem execução do componente filho.
describe('R02 catálogo independente do financeiro, boundary hooks fake',()=>{
 it('Novo Produto e cadastro não consultam capacidade financeira; componente filho é apenas binding aditivo',async()=>{
  expect(ui.nodes('VendasFinanceiro73')).toHaveLength(1);expect(ui.nodes('VendasFinanceiro73')[0].props.owner).toBe(101);
  // O mock tRPC do pai NÃO oferece vendasFinanceiro73. Qualquer acoplamento chamaria import/namespace ausente.
  expect(ui.button('Novo Produto').props.disabled).toBe(false);ui.button('Novo Produto').props.onClick();ui.render();ui.fill('Produto sintético R02');await ui.submit();expect(h.create).toHaveBeenCalledOnce();expect(h.success).toHaveBeenCalledOnce();expect(h.navigate).not.toHaveBeenCalled();
 });
 it('fonte do pai não consulta capacidade/sessão/cotação financeira para liberar Novo Produto',()=>{
  const ast=ts.createSourceFile('Vendas.tsx',fs.readFileSync(source,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);const financeCalls:string[]=[];const walk=(n:import('typescript').Node)=>{if(ts.isPropertyAccessExpression(n)&&n.expression.getText(ast)==='trpc'&&n.name.text==='vendasFinanceiro73')financeCalls.push(n.getText(ast));ts.forEachChild(n,walk);};walk(ast);expect(financeCalls).toEqual([]);expect(ui.button('Novo Produto').props.disabled).toBe(false);
 });
});
