/** PREPARADO, NÃO EXECUTADO. Loader futuro allowlisted; nenhum import de APP/router/ENV.
 * Modelo de hooks/árvore em memória NÃO é DOM React19 nem gate E2E. */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import ts from 'typescript';
import { expect, vi } from 'vitest';
import { hashKey } from '@tanstack/react-query';
import { z } from 'zod';
import { CALENDARIO90_PINS } from './calendario90.pins';
import { MIXED90, OWNER90, SCOPE90, TODAY90, WARNING90, PLACEHOLDER90, snapshot90 } from './calendario90.fixture';
const APP = new URL('../../../', import.meta.url);
const baseline = JSON.parse(readFileSync(new URL('./calendario90.original-fullfiles.json', import.meta.url), 'utf8'));
export function original90(rel: string): string {
  const f = baseline.files[rel];
  expect(f, rel).toBeDefined();
  expect(f.sha256).toBe(CALENDARIO90_PINS[rel]);
  expect(createHash('sha256').update(f.content).digest('hex')).toBe(CALENDARIO90_PINS[rel]);
  expect(Buffer.byteLength(f.content)).toBe(f.bytes); expect(f.mode).toBe('0644');
  return f.content;
}
export function candidate90(rel: string): string { return readFileSync(new URL(rel, APP), 'utf8'); }
function body90(source: string, name: string) {
  const ast = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  expect((ast as any).parseDiagnostics).toEqual([]);
  return ast.statements.filter(n => !ts.isImportDeclaration(n)).map(n => n.getText(ast)).join('\n');
}
function compile90(source: string, bindings: Record<string, any>, name: string): Record<string, any> {
  const compiled = ts.transpileModule(body90(source, name), { fileName: name, reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } });
  expect(compiled.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  const exports: Record<string, any> = {};
  new Function('exports', ...Object.keys(bindings), compiled.outputText)(exports, ...Object.values(bindings));
  return exports;
}
// O módulo de produção é uma instância por runtime; remount não recarrega seu contador.
// Cache SOMENTE do loader de teste futuro, nunca dados/auth/consulta de produção.
let boundaryModule90: Record<string, any> | undefined;
export function modules90() {
  const shared = compile90(original90('shared/obrigacoes51.ts'), { z }, 'obrigacoes51.ts');
  const financeiro = compile90(original90('shared/finance.ts'), {}, 'finance.ts');
  const civil = compile90(original90('shared/parcelasCalendar.ts'), {}, 'parcelasCalendar.ts');
  const apresentacao = compile90(original90('client/src/lib/obrigacoes51Apresentacao.ts'), {}, 'obrigacoes51Apresentacao.ts');
  const extension = compile90(candidate90('client/src/lib/validatedContractCollectors91.ts'), { z, ...shared }, 'validatedContractCollectors91.ts');
  const boundary = boundaryModule90 ?? (boundaryModule90 = compile90(candidate90('client/src/lib/calendarioCobertura90.ts'), {
    z, ...shared, ...extension, AVISO_COBERTURA90: WARNING90, MENSAGEM_INDISPONIVEL90: PLACEHOLDER90.message,
  }, 'calendarioCobertura90.ts'));
  return { shared, financeiro, civil, apresentacao, boundary };
}
type Element90 = { type: any; props: any; key?: string | number | null };
export function nodes90(tree: any, predicate: (node: Element90) => boolean = () => true): Element90[] {
  const out: Element90[] = [];
  const visit = (node: any) => { if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== 'object') return; if (predicate(node)) out.push(node); visit(node.props?.children); };
  visit(tree); return out;
}
export function text90(tree: any): string {
  return tree == null || typeof tree === 'boolean' ? '' : Array.isArray(tree) ? tree.map(text90).join('') :
    typeof tree === 'object' ? text90(tree.props?.children) : String(tree);
}
export function button90(tree: any, label: string) {
  const node = nodes90(tree, n => n.type === 'Button' && text90(n).includes(label))[0];
  if (!node) throw Error('Botão ausente: ' + label + '\n' + text90(tree)); return node;
}
export function deferred90<T = any>() { let resolve!: (value: T) => void;
  const promise = new Promise<T>(r => { resolve = r; }); return { promise, resolve }; }
export function calendarUI90(old = false) {
  const m = modules90();
  let cursor = 0, mounted = true;
  const values: any[] = [], deps: any[] = [], cleanup: any[] = [];
  const effects: Array<() => void> = [];
  let tree: any;
  const calls: Array<{ path: string; input: any; options: any }> = [];
  const work: Record<string, () => Promise<any>> = {};
  const actions: string[] = [];
  const states: Record<string, any> = {
    'auth.me': snapshot90({ id: OWNER90 }), 'contratos.historicoSessao': snapshot90({ ownerId: OWNER90, sessionScope: SCOPE90 }),
    'parcelas.listCobertura90': snapshot90(MIXED90), 'parcelas.list': snapshot90(MIXED90.rows),
    'koletores.list': snapshot90([{ id: 301, nome: 'Cobrador sintético' }]),
  };
  const route = { path: '/calendario', search: '' };
  const opened: string[] = [], timers: Array<() => void> = [], navigated: string[] = [];
  const denied = vi.fn(() => { throw Error('Lista legada proibida no candidato'); });
  const query = (path: string) => ({ useQuery(input: any, options: any = {}) {
    if (path === 'parcelas.list' && !old) return denied();
    calls.push({ path, input, options });
    return { ...states[path], refetch: async () => { actions.push(path); return work[path] ? work[path]() : states[path]; } };
  } });
  const changed = (index: number, next?: any[]) => !next || !deps[index] || next.length !== deps[index].length || next.some((v, i) => !Object.is(v, deps[index][i]));
  const bindings = {
    React: { createElement(type: any, props: any, ...children: any[]) { return { type, key: props?.key, props: { ...props, children } }; } },
    ...m.financeiro, ...m.civil, ...m.apresentacao, ...m.shared, ...m.boundary,
    AVISO_COBERTURA90: WARNING90, hashKey,
    dataHojeBrasilia: () => TODAY90,
    useTranslation: () => ({ t: (key: string) => key }),
    useLocation: () => [route.path, (next: string) => { navigated.push(next); route.path = next; }],
    useSearch: () => route.search,
    useState(initial: any) { const i = cursor++; if (!(i in values)) values[i] = typeof initial === 'function' ? initial() : initial;
      return [values[i], (next: any) => { values[i] = typeof next === 'function' ? next(values[i]) : next; }]; },
    useRef(initial: any) { const i = cursor++; return values[i] ?? (values[i] = { current: initial }); },
    useMemo(fn: () => any, next: any[]) { const i = cursor++; if (changed(i, next)) { values[i] = fn(); deps[i] = [...next]; } return values[i]; },
    useEffect(fn: () => any, next: any[]) { const i = cursor++; if (changed(i, next)) { deps[i] = [...next]; effects.push(() => { cleanup[i]?.(); cleanup[i] = fn(); }); } },
    trpc: { auth: { me: query('auth.me') }, contratos: { historicoSessao: query('contratos.historicoSessao') },
      parcelas: { listCobertura90: query('parcelas.listCobertura90'), list: query('parcelas.list') }, koletores: { list: query('koletores.list') } },
    window: { open: (url: string) => opened.push(url) }, setTimeout: (fn: () => void) => { timers.push(fn); return timers.length; },
    ...Object.fromEntries(['Card', 'CardContent', 'CardHeader', 'CardTitle', 'Badge', 'Button', 'Select', 'SelectContent', 'SelectItem', 'SelectTrigger', 'SelectValue', 'ChevronLeft', 'ChevronRight', 'Calendar', 'List', 'LayoutGrid', 'X', 'MessageCircle', 'CheckCircle', 'RecebimentoValidado'].map(k => [k, k])),
  };
  const api = compile90(old ? original90('client/src/pages/Calendario.tsx') : candidate90('client/src/pages/Calendario.tsx'), bindings, 'Calendario.tsx');
  return { api, m, states, work, calls, actions, route, opened, timers, navigated, denied, values,
    render(flush = true) { if (!mounted) throw Error('Montagem encerrada'); cursor = 0; calls.length = 0; tree = api.default(); if (flush) effects.splice(0).forEach(fn => fn()); return tree; },
    call(path: string) { const c = calls.find(c => c.path === path); if (!c) throw Error('Query ausente: ' + path); return c; },
    unmount() { if (!mounted) return; mounted = false; cleanup.forEach(fn => fn?.()); effects.length = 0; },
  };
}
