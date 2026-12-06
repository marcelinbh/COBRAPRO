import ts from 'typescript';
import { expect, vi } from 'vitest';
import { hashKey } from '@tanstack/react-query';
import { ast90, compile90, loader90, originalText90 } from './parcelasCobertura90.harness';
const load = loader90(true);
// Helpers REAIS integrais por AST; somente text é a fronteira corrigida abaixo.
const harnessAst = ts.createSourceFile('harness.ts', originalText90('client/src/lib/r1BoundaryHarness.ts'), ts.ScriptTarget.Latest, true);
const allowed = new Set(['ReactTree', 'treeNodes', 'same', 'Hooks', 'deferred']);
const harnessBody = harnessAst.statements.filter(s => {
  if ((ts.isClassDeclaration(s) || ts.isFunctionDeclaration(s)) && s.name) return allowed.has(s.name.text);
  return ts.isVariableStatement(s) && s.declarationList.declarations.some(d => ts.isIdentifier(d.name) && allowed.has(d.name.text));
}).map(s => s.getText(harnessAst).replace(/^export\s+/, '')).join('\n');
export const { Hooks, ReactTree, treeNodes, deferred } = compile90(harnessBody + '\nreturn { Hooks, ReactTree, treeNodes, deferred };', {});
/** Fronteira de texto, não DOM: JSX inline concatena primitivos sem separador.
 * ReactTree integral preserva children; nenhum espaço é criado/removido aqui.
 * O text histórico r1 inseria espaços entre 'Contrato #', 1 e ':'. */
export function text(tree: any): string {
  if (Array.isArray(tree)) return tree.map(text).join('');
  if (tree == null || typeof tree === 'boolean') return '';
  return typeof tree === 'object' ? text(tree.props?.children) : String(tree);
}
export const SCOPE_A90 = 'a'.repeat(64), SCOPE_B90 = 'b'.repeat(64);
export const WARN90 = 'Cobertura parcial: somente parcelas comprovadas são exibidas. Totais globais desconhecidos; contratos indisponíveis podem corresponder aos filtros. Não cadastre novamente a dívida.';
export const UNAVAILABLE90 = { contratoId: 1, reason: 'residual_parcial_ambiguo51', message: 'Contrato indisponível para leitura financeira; requer revisão. Não cadastre novamente a dívida.' };
export const PAID90 = { id: 149, contratoId: 25, clienteId: 16, clienteNome: 'Pago real', clienteWhatsapp: null, clienteChavePix: null,
  numeroParcela: 1, numeroParcelas: 3, modalidade: 'mensal', valorOriginal: '100.00', valorPago: '100.00', valorJuros: '0.00', valorMulta: '0.00', saldoResidual: '0.00',
  dataVencimento: '2026-11-26', dataPagamento: '2026-11-26T15:20:00Z', status: 'paga', statusFinanceiroOriginal: 'paga', statusObrigacao: 'paga', obrigacaoAtual: '0.00', componenteAdicional: '0.00', arquivada: false };
export const CANCELLED90 = { ...PAID90, id: 150, numeroParcela: 2, clienteNome: 'Cancelada parcial', valorOriginal: '500.00', valorPago: '20.00', status: 'cancelada', statusFinanceiroOriginal: 'parcial', statusObrigacao: 'cancelada', arquivada: true };
export const ADDITIONAL90 = { ...PAID90, id: 151, numeroParcela: 3, clienteNome: 'Obrigação A', valorOriginal: '900.00', valorPago: '0.00', dataPagamento: null,
  status: 'pendente', statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '75.00', componenteAdicional: '75.00' };
/** DTO independente: não chama helper90/reader/projeção para gerar expected. */
export function dto90(rows: any[] = [ADDITIONAL90], partial = true, owner = 41, validated = rows.length ? 1 : 0) {
  const a = partial ? 1 : 0;
  return { version: 'parcelas_read_coverage90_v1', userId: owner, dataReferencia: '2026-11-26', rows,
    unavailableContracts: partial ? [{ ...UNAVAILABLE90 }] : [],
    coverage: { scopedContracts: validated + a, validatedContracts: validated, unavailableContracts: a,
      scopedParcelas: rows.length + a, validatedParcelas: rows.length, returnedParcelas: rows.length,
      complete: !partial, filterMembership: partial ? 'unknown' : 'known' },
    totals: { scope: 'carteira_autorizada', state: partial ? 'unknown' : 'not_calculated', global: null }, warning: partial ? WARN90 : null };
}
export function snapshot90(data: any, flags: any = {}) {
  return { data, error: null, isPending: false, isLoading: false, isError: false, isFetching: false,
    isSuccess: true, status: 'success', fetchStatus: 'idle', ...flags };
}
export function ui90(old = false, causal?: { hooks: any; query: (call: any, result: any) => any }) {
  const states: Record<string, any> = {
    'auth.me': snapshot90({ id: 41 }), 'contratos.historicoSessao': snapshot90({ ownerId: 41, sessionScope: SCOPE_A90 }),
    'parcelas.listCobertura90': snapshot90(dto90()), 'parcelas.list': snapshot90([PAID90, CANCELLED90, ADDITIONAL90]),
    'caixa.contas': snapshot90([]), 'configuracoes.get': snapshot90({}),
  };
  const hooks = causal?.hooks ?? new Hooks(), calls: any[] = [], actions: any[] = [], imports: string[] = [], downloads: any[] = [], sheets: any[] = [], tables: any[] = [];
  const work: Record<string, () => Promise<any>> = {};
  const importWork: Record<string, () => Promise<any>> = {};
  const denied = vi.fn((...args: any[]) => { throw Error('Writer/rede/browser/APP proibido: ' + args.join(' ')); });
  function namespace(parts: string[] = []): any {
    return new Proxy({}, { get(_target, key: string) {
      if (key === 'useQuery') return (input: any, options = {}) => {
        const path = parts.join('.');
        if (!(path in states) || (!old && ['parcelas.list', 'caixa.contas', 'configuracoes.get'].includes(path))) return denied(path);
        calls.push({ path, input, options });
        const result = { ...states[path], refetch: async () => { actions.push({ path, input }); return work[path]?.() ?? states[path]; } };
        return causal ? causal.query({ path, input, options }, result) : result;
      };
      if (['useMutation', 'mutate', 'mutateAsync', 'mutation', 'invalidate', 'setData', 'useUtils'].includes(key)) return denied;
      return namespace([...parts, key]);
    } });
  }
  class Workbook {
    sheet: any;
    addWorksheet(name: string) {
      this.sheet = { name, columns: [], rows: [], addRows(r: any) { this.rows = r; }, getRow: () => ({}), getColumn: () => ({}) };
      sheets.push(this.sheet); return this.sheet;
    }
    xlsx = { writeBuffer: async () => importWork.buffer ? importWork.buffer() : new Uint8Array([1, 2, 3]) };
  }
  class PDF { setFontSize() {} text() {} save(name: string) { downloads.push({ kind: 'pdf', name }); } }
  const modules: Record<string, any> = { exceljs: { default: { Workbook } }, jspdf: { default: PDF }, 'jspdf-autotable': { default: (_doc: any, options: any) => tables.push(options) } };
  const kit = ['Button', 'Input', 'Card', 'CardContent', 'Dialog', 'DialogContent', 'DialogHeader', 'DialogTitle', 'Label', 'Select', 'SelectContent', 'SelectItem', 'SelectTrigger', 'SelectValue', 'Search', 'MessageCircle', 'CheckCircle', 'Clock', 'AlertTriangle', 'Filter', 'Download', 'FileSpreadsheet', 'FileText', 'ArrowLeft', 'RecebimentoValidado', 'ObservacaoDisponibilidade109'];
  const bindings: any = {
    ...hooks.bindings(), ...load('client/src/lib/obrigacoes51Apresentacao.ts'), ...load('client/src/lib/acoesListaEmprestimo62.ts'),
    ...load('client/src/lib/spreadsheetSafety.ts'), ...load('client/src/lib/parcelasCobertura90Boundary.ts'),
    ...load('shared/obrigacoes51.ts'), AVISO_COBERTURA90: WARN90, hashKey, URLSearchParams,
    useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pt' } }), trpc: namespace(),
    toast: { error: vi.fn(), success: vi.fn() },
    formatarMoeda: (s: any) => `R$ ${Number(s).toFixed(2)}`, formatarData: (s: any) => String(s),
    dataHojeBrasilia: () => '2026-11-26', dataVencimentoCivil: (s: any) => String(s).slice(0, 10), diferencaDiasCivis: () => 0,
    window: { location: { search: '', href: '' } },
    memoryImport: (name: string) => { imports.push(name); return importWork[name]?.() ?? Promise.resolve(modules[name]); },
    Blob: class { constructor(_data: any, _options: any) {} }, Uint8Array,
    URL: { createObjectURL: () => 'blob:memory90', revokeObjectURL: () => {} },
    document: { createElement: () => ({ href: '', download: '', click() { downloads.push({ kind: 'excel', name: this.download }); } }), body: { appendChild() {}, removeChild() {} } },
    ...Object.fromEntries(kit.map(k => [k, k])),
  };
  const ast = ast90('client/src/pages/Parcelas.tsx', old);
  const body = ast.statements.filter(s => !ts.isImportDeclaration(s) && !ts.isExportDeclaration(s) && !ts.isExportAssignment(s))
    .map(s => s.getText(ast).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
  const real = compile90(body + '\nreturn { Parcelas };', bindings, true);
  return { states, hooks, calls, actions, imports, downloads, sheets, tables, work, importWork, denied, modules, bindings,
    render(effects = true) { calls.length = 0; const tree = hooks.render(real.Parcelas); if (effects) hooks.flush(); return tree; },
    call(path: string) { const c = calls.filter(c => c.path === path).at(-1); expect(c).toBeDefined(); return c; },
    unmount() { hooks.unmount(); },
  };
}
export function button90(tree: any, label: string) {
  const b = treeNodes(tree, (n: any) => ['Button', 'button'].includes(n.type) && text(n) === label)[0]; expect(b, label).toBeDefined(); return b;
}

/** FINAL02: modelo causal deliberadamente NÃO DOM/React scheduler real.
 * Só setState alterado agenda microtask; ref mutation sozinha NÃO renderiza.
 * Query/observer de memória segue o hash real das options usadas pelo corpo UI.
 * Reconciliação de Input é representada por linhagem type/key/posição, não foco DOM. */
export function ui90Final02() {
  const hooks = new Hooks(), baseState = hooks.useState;
  let mounted = true, scheduled = false, instance: any;
  const updates: any[] = [], renders: any[] = [], starts: any[] = [];
  const observers = new Map<string, any>();
  const nodes = new Map<string, object>();
  let inputIdentity: object | undefined, focused: object | undefined, selection = [0, 0];
  hooks.useState = (initial: any) => {
    const slot = hooks.cursor;
    const [value, set] = baseState(initial);
    return [value, (next: any) => {
      updates.push({ mounted, slot });
      const before = hooks.slots[slot]; set(next);
      if (mounted && !Object.is(before, hooks.slots[slot]) && !scheduled) {
        scheduled = true;
        Promise.resolve().then(() => {
          scheduled = false;
          if (mounted) instance.render();
        });
      }
    }];
  };
  const control = { hooks, query(call: any, result: any) {
    const key = [call.path.split('.'), { input: call.input, type: 'query' }];
    const hash = call.options.queryKeyHashFn ? call.options.queryKeyHashFn(key) : hashKey(key);
    const previous = observers.get(call.path);
    if (!previous || previous.hash !== hash) {
      const next = { hash, identity: {}, ready: !previous };
      observers.set(call.path, next);
      if (call.options.enabled !== false) starts.push({ path: call.path, hash, input: call.input });
    }
    const observer = observers.get(call.path);
    return observer.ready ? result : { ...snapshot90(undefined, { isPending: true, isSuccess: false, status: 'pending', isFetching: true, fetchStatus: 'fetching' }), refetch: result.refetch };
  } };
  const f = ui90(false, control), rawRender = f.render.bind(f), rawUnmount = f.unmount.bind(f);
  const reconcile = (tree: any) => {
    const present = new Set<string>(); inputIdentity = undefined;
    const visit = (node: any, lineage: string) => {
      if (Array.isArray(node)) { node.forEach((n, i) => visit(n, lineage + '/' + i)); return; }
      if (!node || typeof node !== 'object') return;
      const here = lineage + '/' + String(node.type) + ':' + String(node.key ?? 'unkeyed');
      present.add(here);
      if (!nodes.has(here)) nodes.set(here, {});
      if (node.type === 'Input') inputIdentity = nodes.get(here);
      visit(node.props?.children, here);
    };
    visit(tree, 'root');
    for (const key of nodes.keys()) if (!present.has(key)) nodes.delete(key);
    if (focused && focused !== inputIdentity) focused = undefined;
  };
  instance = Object.assign(f, {
    current: undefined as any, starts, observers, updates, renders,
    render(effects = true) { const tree = rawRender(effects); reconcile(tree); instance.current = tree; renders.push(tree); return tree; },
    accept(path: string) { const o = observers.get(path); expect(o).toBeDefined(); o.ready = true; return instance.render(); },
    inputIdentity: () => inputIdentity, focusInput() { focused = inputIdentity; },
    focusIdentity: () => focused, selection: () => selection.slice(),
    type(value: string) {
      const input = treeNodes(instance.current, (n: any) => n.type === 'Input')[0];
      expect(input).toBeDefined(); expect(focused).toBe(inputIdentity);
      selection = [value.length, value.length]; input.props.onChange({ target: { value } });
    },
    unmount() { mounted = false; rawUnmount(); },
  });
  return instance;
}
