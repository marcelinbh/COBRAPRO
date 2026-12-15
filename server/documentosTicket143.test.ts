import { describe, expect, it } from 'vitest';
import {
  criarMutexDocumentos143,
  documentoOwner143,
  ticketAtual143,
  urlDocumento143,
  type IdentidadeDocumentos143,
  type TicketDocumentos143,
} from '../client/src/lib/documentosTicket143';

describe('documentosTicket143', () => {
  const identidade = (ownerId: number, sessionScope: string, generation: number, clienteId: number, epoch: number): IdentidadeDocumentos143 => ({ ownerId, sessionScope, generation, clienteId, epoch });
  const ticket = (scope: IdentidadeDocumentos143): TicketDocumentos143 => ({ ...scope, ticket: scope.epoch });

  it('não confirma DTO com owner divergente mesmo quando id e leitura estão prontos', () => {
    expect(documentoOwner143({ id: 9, userId: 42 })).toBe(42);
    expect(documentoOwner143({ id: 9, userId: 42 })).not.toBe(7);
    expect(documentoOwner143({ id: 9, user_id: 42 })).toBe(42);
  });

  it('revoga ticket antigo em A-B-A e não revive callbacks da primeira montagem', () => {
    const a1 = identidade(7, 'sessao-a', 1, 9, 1);
    const b = identidade(8, 'sessao-b', 1, 9, 2);
    const a2 = identidade(7, 'sessao-a', 1, 9, 3);
    expect(ticketAtual143(ticket(a1), a1, true)).toBe(true);
    expect(ticketAtual143(ticket(a1), b, true)).toBe(false);
    expect(ticketAtual143(ticket(a1), a2, true)).toBe(false);
    expect(ticketAtual143(ticket(a2), a2, true)).toBe(true);
  });

  it('exige URL HTTP(S) válida e rejeita retorno ausente ou protocolo local', () => {
    expect(urlDocumento143('https://storage.example/doc.pdf')).toBe(true);
    expect(urlDocumento143('http://storage.example/doc.pdf')).toBe(true);
    expect(urlDocumento143('')).toBe(false);
    expect(urlDocumento143('javascript:alert(1)')).toBe(false);
    expect(urlDocumento143('not-a-url')).toBe(false);
  });

  it('mutex síncrono impede upload/remover concorrentes e libera apenas o dono', () => {
    const mutex = criarMutexDocumentos143();
    const first = mutex.tryAcquire();
    expect(first).not.toBeNull();
    expect(mutex.tryAcquire()).toBeNull();
    mutex.release({});
    expect(mutex.locked).toBe(true);
    mutex.release(first!);
    expect(mutex.locked).toBe(false);
    expect(mutex.tryAcquire()).not.toBeNull();
  });
});

// Focused second domain: execute the actual page declarations with persistent React-like hooks.
// No fake isolation guards: all imported ticket/generation bindings are the real modules.
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { vi } from 'vitest';
import * as ticketBindings143 from '../client/src/lib/documentosTicket143';
import * as generationBindings143 from '../client/src/lib/dataGeneration131';
import { interpretarDocumentos143 } from '../client/src/lib/resumoDocumentos143';

const fresh143 = () => ({ isSuccess: true, isLoading: false, isPending: false, isError: false, isFetching: false, fetchStatus: 'idle', isFetchedAfterMount: true });
const doc143 = (name = 'original.pdf') => ({ url: `https://files.example/${name}`, nome: name });
const deferred143 = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
const tick143 = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const elements143 = (node: any, predicate: (n: any) => boolean): any[] => {
  if (Array.isArray(node)) return node.flatMap(n => elements143(n, predicate));
  if (!node || typeof node !== 'object') return [];
  return [...(predicate(node) ? [node] : []), ...elements143(node.children, predicate)];
};
const text143 = (node: any): string => Array.isArray(node) ? node.map(text143).join(' ') : node && typeof node === 'object' ? text143(node.children) : node == null || typeof node === 'boolean' ? '' : String(node);

function realPage143() {
  const path = new URL('../client/src/pages/ClienteDetalhe.tsx', import.meta.url);
  const source = fs.readFileSync(path, 'utf8');
  const ast = ts.createSourceFile('ClienteDetalhe.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  generationBindings143.prepareGeneration131({ id: 1, dataGeneration131: 0, maintenance131: false }, []);
  const auth: any = { ...fresh143(), data: { id: 1, openId: 'owner-1', sessionVersion: 0, role: 'user', dataGeneration131: 0, maintenance131: false } };
  const session: any = { ...fresh143(), data: { ownerId: 1, sessionScope: 'a'.repeat(64) } };
  const query: any = { ...fresh143(), data: { id: 9, userId: 1, nome: 'PRIVATE-TENANT-NAME', documentosUrls: JSON.stringify([doc143()]) } };
  const authRefetch = vi.fn(async () => ({ ...auth }));
  const sessionRefetch = vi.fn(async () => ({ ...session }));
  const queryRefetch = vi.fn(async () => ({ ...query }));
  auth.refetch = authRefetch; session.refetch = sessionRefetch; query.refetch = queryRefetch;
  const mutate = vi.fn(async (_input: any): Promise<void> => undefined);
  const mutation: any = { isError: false, isPending: false, mutateAsync: mutate, reset: vi.fn(() => { mutation.isError = false; }) };
  const upload = vi.fn(async (_input: string, _options: RequestInit) => ({ ok: true, json: async () => ({ url: 'https://files.example/new.pdf' }) }));
  const toast = { success: vi.fn(), error: vi.fn() };
  const readers: any[] = [];
  const controllers: AbortController[] = [];
  class Controller extends AbortController { constructor() { super(); controllers.push(this); } }
  class Reader {
    result: string | null = null; error = null; onload: any = null; onerror: any = null; onabort: any = null;
    constructor() { readers.push(this); }
    readAsDataURL = vi.fn();
    abort = vi.fn(() => this.onabort?.());
    complete() { this.result = 'data:application/pdf;base64,QUJD'; this.onload?.(); }
  }
  const state: any[] = [], effects = new Map<number, { deps: any[]; cleanup?: () => void }>();
  let cursor = 0, clienteId = '9';
  let pendingEffects: (() => void)[] = [];
  const byIdOptions: any[] = [], authOptions: any[] = [], sessionOptions: any[] = [];
  const invalidate = vi.fn();
  const context: any = {
    exports: {}, React: { createElement: (type: unknown, props: any, ...children: any[]) => ({ type, props: props ?? {}, children }) },
    ...ticketBindings143, ...generationBindings143, interpretarDocumentos143,
    AbortController: Controller, DOMException, URL, FileReader: Reader, fetch: upload,
    useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pt-BR' } }), useParams: () => ({ id: clienteId }), useLocation: () => ['', vi.fn()],
    useState: (initial: any) => { const i = cursor++; if (!(i in state)) state[i] = initial; return [state[i], (value: any) => { state[i] = typeof value === 'function' ? value(state[i]) : value; }]; },
    useRef: (initial: any) => { const i = cursor++; if (!(i in state)) state[i] = { current: initial }; return state[i]; },
    useMemo: (fn: () => any) => fn(),
    useEffect: (fn: () => any, deps: any[]) => {
      const i = cursor++; const previous = effects.get(i);
      if (!previous || deps.some((value, index) => !Object.is(value, previous.deps[index]))) {
        pendingEffects.push(() => { previous?.cleanup?.(); effects.set(i, { deps, cleanup: fn() }); });
      }
    },
    useSyncExternalStore: (_subscribe: unknown, snapshot: () => unknown) => snapshot(),
    toast, formatarMoeda: String, formatarData: String, MODALIDADE_LABELS: {}, STATUS_CONTRATO_LABELS: {},
    trpc: {
      auth: { me: { useQuery: (_input: unknown, options: any) => { authOptions.push(options); return auth; } } },
      contratos: { historicoSessao: { useQuery: (_input: unknown, options: any) => { sessionOptions.push(options); return session; } } },
      clientes: {
        byId: { useQuery: (_input: unknown, options: any) => { byIdOptions.push(options); return query; } },
        contratosByCliente: { useQuery: () => ({ ...fresh143(), data: [{ id: 70, valorPrincipal: 991234, modalidade: 'PRIVATE-FINANCIAL-ROW' }] }) },
        updateDocumentos: { useMutation: () => mutation },
      },
      parcelas: { list: { useQuery: () => ({ ...fresh143(), data: [] }) } },
      useUtils: () => ({ clientes: { byId: { invalidate } } }),
    },
  };
  for (const statement of ast.statements) {
    if (ts.isImportDeclaration(statement) && statement.importClause?.namedBindings && ts.isNamedImports(statement.importClause.namedBindings)) {
      for (const item of statement.importClause.namedBindings.elements) context[item.name.text] ??= item.name.text;
    }
  }
  const functions = ['getInitials', 'getScoreBadge', 'getStatusColor', 'ClienteDetalhe'].map(name => {
    const node = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === name);
    if (!node) throw Error(`Missing actual function ${name}`);
    return node.getText(ast);
  }).join('\n');
  vm.runInNewContext(ts.transpileModule(functions, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText, context);
  const render = () => {
    cursor = 0; pendingEffects = []; const tree = context.exports.default();
    const effects = pendingEffects; pendingEffects = []; effects.forEach(effect => effect());
    return tree;
  };
  const input = (tree = render()) => elements143(tree, n => n.type === 'input' && n.props.type === 'file')[0];
  const remove = (tree = render()) => elements143(tree, n => n.props.title === 'Remover')[0];
  const reread = (tree = render()) => elements143(tree, n => n.type === 'Button' && text143(n).includes('Reconsultar cadastro e documentos'))[0];
  return { render, input, remove, reread, auth, session, query, mutation, mutate, upload, readers, controllers, toast, invalidate,
    authRefetch, sessionRefetch, queryRefetch, byIdOptions, authOptions, sessionOptions,
    route: (id: string) => { clienteId = id; }, unmount: () => effects.forEach(e => e.cleanup?.()) };
}

describe('documentos143 — página real, sessão e settlement', () => {
  it('usa hash real e chave privada por montagem/epoch, nunca fallback auth.sessionScope', () => {
    const page = realPage143(); page.auth.data.sessionScope = 'synthetic'; page.render();
    const first = page.byIdOptions.at(-1).queryKeyHashFn(['clientes.byId', { id: 9 }]);
    expect(first).toContain('a'.repeat(64)); expect(first).not.toContain('synthetic');
    expect(page.byIdOptions.at(-1).enabled).toBe(true);
    page.session.data = { ownerId: 1, sessionScope: 'not-real' }; page.render();
    expect(page.byIdOptions.at(-1).enabled).toBe(false);
    const other = realPage143(); other.render();
    expect(other.byIdOptions.at(-1).queryKeyHashFn(['clientes.byId', { id: 9 }])).not.toBe(first);
  });

  it.each(['auth', 'session', 'query'] as const)('revoga upload e mascara corpo quando %s perde frescor após FileReader', async domain => {
    const page = realPage143(); const original = page.render();
    const work = page.input(original).props.onChange({ target: { files: [{ name: 'new.pdf', type: 'application/pdf', size: 3 }] } });
    expect(page.readers).toHaveLength(1);
    const cleanup = vi.spyOn(page.controllers[0].signal, 'removeEventListener');
    page[domain].isFetching = true; page[domain].fetchStatus = 'fetching';
    const masked = page.render();
    expect(text143(masked)).not.toContain('PRIVATE-TENANT-NAME');
    expect(text143(masked)).not.toContain('original.pdf');
    expect(text143(masked)).not.toContain('PRIVATE-FINANCIAL-ROW');
    expect(elements143(masked, n => n.type === 'img' || n.type === 'a' || n.props.title === 'Baixar')).toHaveLength(0);
    expect(page.controllers[0].signal.aborted).toBe(true);
    page.readers[0].complete(); await work;
    expect(page.upload).not.toHaveBeenCalled(); expect(page.mutate).not.toHaveBeenCalled();
    expect(page.toast.success).not.toHaveBeenCalled();
    expect(cleanup).toHaveBeenCalledWith('abort', expect.any(Function));
  });

  it.each([
    { isLoading: true }, { isPending: true }, { isError: true }, { isFetching: true }, { fetchStatus: 'paused' }, { isSuccess: false }, { isFetchedAfterMount: false }, { data: undefined },
  ])('não confirma cache mascarado %j em nenhum dos três domínios', flags => {
    for (const domain of ['auth', 'session', 'query'] as const) {
      const page = realPage143(); Object.assign(page[domain], flags); const tree = page.render();
      expect(text143(tree)).not.toContain('PRIVATE-TENANT-NAME');
      expect(elements143(tree, n => n.props.title === 'Visualizar' || n.type === 'img')).toHaveLength(0);
      expect(page.input(tree)).toBeUndefined();
      if (domain !== 'query') expect(page.byIdOptions.at(-1).enabled).toBe(false);
    }
  });

  it('owner errado e maintenance ocultam também header e todas as linhas financeiras', () => {
    for (const wrong of ['owner', 'maintenance', 'generation', 'sessionOwner']) {
      const page = realPage143();
      if (wrong === 'owner') page.query.data.userId = 2;
      if (wrong === 'maintenance') page.auth.data.maintenance131 = true;
      if (wrong === 'generation') page.auth.data.dataGeneration131 = 1;
      if (wrong === 'sessionOwner') page.session.data.ownerId = 2;
      const tree = page.render();
      expect(text143(tree)).not.toContain('PRIVATE-TENANT-NAME'); expect(text143(tree)).not.toContain('PRIVATE-FINANCIAL-ROW');
      expect(page.remove(tree)).toBeUndefined();
    }
  });

  it('sessão real A-B-A não revive callback de fetch/json e conserva mutex até settlement', async () => {
    const page = realPage143(); const response = deferred143<any>(); page.upload.mockReturnValueOnce(response.promise);
    const work = page.input().props.onChange({ target: { files: [{ name: 'new.pdf', type: 'application/pdf', size: 3 }] } });
    page.readers[0].complete(); await tick143(); expect(page.upload).toHaveBeenCalledOnce();
    page.session.data.sessionScope = 'b'.repeat(64); page.render();
    page.session.data.sessionScope = 'a'.repeat(64); const restored = page.render();
    expect(page.input(restored).props.disabled).toBe(true);
    await page.remove(restored).props.onClick(); expect(page.mutate).not.toHaveBeenCalled();
    const json = vi.fn(async () => ({ url: 'https://files.example/late.pdf' })); response.resolve({ ok: true, json }); await work;
    expect(json).not.toHaveBeenCalled(); expect(page.mutate).not.toHaveBeenCalled(); expect(page.toast.success).not.toHaveBeenCalled();
    expect(page.input().props.disabled).toBe(false);
  });

  it('usa DTO corrente depois da leitura, remove listener e mantém payload herdado', async () => {
    const page = realPage143(); const work = page.input().props.onChange({ target: { files: [{ name: 'new.pdf', type: 'application/pdf', size: 3 }] } });
    const cleanup = vi.spyOn(page.controllers[0].signal, 'removeEventListener');
    page.query.data.documentosUrls = JSON.stringify([doc143(), doc143('concurrent.pdf')]); page.render();
    page.readers[0].complete(); await work;
    expect(page.upload).toHaveBeenCalledWith('/api/upload', expect.objectContaining({ method: 'POST', signal: page.controllers[0].signal }));
    expect(JSON.parse(page.upload.mock.calls[0][1]!.body as string)).toMatchObject({ base64: 'QUJD', folder: 'clientes/documentos', filename: 'new.pdf' });
    expect(JSON.parse(page.mutate.mock.calls[0][0].documentosUrls).map((d: any) => d.nome)).toEqual(['original.pdf', 'concurrent.pdf', 'new.pdf']);
    expect(cleanup).toHaveBeenCalledWith('abort', expect.any(Function));
    const tree = page.render(); expect(page.input(tree).props.disabled).toBe(true);
    expect(text143(tree)).not.toContain('concurrent.pdf');
    expect(page.invalidate).not.toHaveBeenCalled();
  });

  it('erro aplicado mas resposta incerta impede substituição posterior até releitura explícita pós-tentativa', async () => {
    const page = realPage143(); const commit = deferred143<void>(); page.mutate.mockReturnValueOnce(commit.promise);
    const oldRemove = page.remove(); const work = oldRemove.props.onClick();
    let tree = page.render(); expect(page.input(tree).props.disabled).toBe(true); expect(page.reread(tree).props.disabled).toBe(true);
    commit.reject(Error('timeout after commit')); await work;
    page.mutation.isError = true;
    tree = page.render(); expect(page.input(tree).props.disabled).toBe(true); expect(page.remove(tree)).toBeUndefined();
    await oldRemove.props.onClick(); expect(page.mutate).toHaveBeenCalledOnce();
    page.queryRefetch.mockResolvedValueOnce({ ...fresh143(), isError: true, data: page.query.data });
    await page.reread().props.onClick(); expect(page.input().props.disabled).toBe(true);
    const latest = { ...page.query.data, documentosUrls: JSON.stringify([doc143('committed.pdf'), doc143('keep.pdf')]) };
    page.queryRefetch.mockImplementationOnce(async () => { page.query.data = latest; page.render(); return { ...page.query }; });
    await page.reread().props.onClick(); page.render(); tree = page.render();
    expect(page.authRefetch).toHaveBeenCalledTimes(2); expect(page.sessionRefetch).toHaveBeenCalledTimes(2); expect(page.queryRefetch).toHaveBeenCalledTimes(2);
    expect(page.input(tree).props.disabled).toBe(false); expect(text143(tree)).toContain('committed.pdf');
    await page.remove(tree).props.onClick();
    expect(page.mutate).toHaveBeenCalledTimes(2);
    expect(JSON.parse(page.mutate.mock.calls[1][0].documentosUrls).map((d: any) => d.nome)).toEqual(['keep.pdf']);
  });

  it.each([
    { isError: true }, { isPending: true }, { isFetching: true }, { fetchStatus: 'paused' }, { data: undefined },
    { data: { id: 9, userId: 2, documentosUrls: '[]' } }, { data: { id: 9, userId: 1, documentosUrls: '[null]' } },
  ])('releitura rejeita retorno não confirmado %j sem repetir mutation nem gravar []', async flags => {
    const page = realPage143(); await page.remove().props.onClick(); page.render();
    page.queryRefetch.mockResolvedValueOnce({ ...fresh143(), data: page.query.data, ...flags });
    await page.reread().props.onClick(); const tree = page.render();
    expect(page.input(tree).props.disabled).toBe(true); expect(page.mutate).toHaveBeenCalledOnce();
    expect(page.mutation.reset).not.toHaveBeenCalled();
  });

  it('revalidação de sessão divergente nunca limpa a necessidade de releitura', async () => {
    const page = realPage143(); await page.remove().props.onClick(); page.render();
    page.sessionRefetch.mockResolvedValueOnce({ ...fresh143(), data: { ownerId: 1, sessionScope: 'b'.repeat(64) } });
    await page.reread().props.onClick(); expect(page.queryRefetch).not.toHaveBeenCalled(); expect(page.input().props.disabled).toBe(true);
  });

  it('unmount aborta FileReader e não permite callbacks tardios', async () => {
    const page = realPage143(); const work = page.input().props.onChange({ target: { files: [{ name: 'new.pdf', type: 'application/pdf', size: 3 }] } });
    page.unmount(); page.readers[0].complete(); await work;
    expect(page.controllers[0].signal.aborted).toBe(true); expect(page.upload).not.toHaveBeenCalled(); expect(page.mutate).not.toHaveBeenCalled();
    expect(page.toast.error).not.toHaveBeenCalled(); expect(page.toast.success).not.toHaveBeenCalled();
  });
});

describe('documentos143 — revogação residual e reconfirmação renderizada', () => {
  it('não revive eventos do render anterior após session A-B-A ou troca do DTO', async () => {
    const page = realPage143(); const oldTree = page.render();
    const oldInput = page.input(oldTree), oldRemove = page.remove(oldTree);
    page.session.data.sessionScope = 'b'.repeat(64); page.render();
    page.session.data.sessionScope = 'a'.repeat(64); page.render();
    await oldInput.props.onChange({ target: { files: [{ name: 'late.pdf' }] } });
    await oldRemove.props.onClick(); expect(page.readers).toHaveLength(0); expect(page.mutate).not.toHaveBeenCalled();
    const removal = page.remove();
    page.query.data.documentosUrls = JSON.stringify([doc143('replaced.pdf')]); page.render();
    await removal.props.onClick(); expect(page.mutate).not.toHaveBeenCalled();
  });

  it('após await JSON ou por arquivo do lote consulta a ref corrente, não a closure', async () => {
    const page = realPage143(); const json = deferred143<any>();
    page.upload.mockResolvedValueOnce({ ok: true, json: () => json.promise });
    const work = page.input().props.onChange({ target: { files: [
      { name: 'first.pdf', type: 'application/pdf', size: 3 }, { name: 'second.pdf', type: 'application/pdf', size: 3 },
    ] } });
    page.readers[0].complete(); await tick143();
    page.query.fetchStatus = 'paused'; page.render();
    page.query.fetchStatus = 'idle'; page.render();
    json.resolve({ url: 'https://files.example/first.pdf' }); await work;
    expect(page.readers).toHaveLength(1); expect(page.upload).toHaveBeenCalledOnce();
    expect(page.mutate).not.toHaveBeenCalled(); expect(page.toast.success).not.toHaveBeenCalled();
  });

  it('releitura só desbloqueia após render da nova fonte própria, nunca só por promessa', async () => {
    const page = realPage143(); await page.remove().props.onClick();
    const latest = { ...page.query.data, documentosUrls: JSON.stringify([doc143('latest.pdf')]) };
    page.queryRefetch.mockResolvedValueOnce({ ...fresh143(), data: latest });
    await page.reread().props.onClick(); page.render();
    expect(page.input().props.disabled).toBe(true);
    page.query.data = latest; page.render(); const tree = page.render();
    expect(page.input(tree).props.disabled).toBe(false); expect(text143(tree)).toContain('latest.pdf');
    expect(page.mutate).toHaveBeenCalledOnce();
  });

  it('necessidade de releitura sobrevive a sessão A-B-A e callbacks de mutation não revivem', async () => {
    const page = realPage143(); const commit = deferred143<void>(); page.mutate.mockReturnValueOnce(commit.promise);
    const oldTree = page.render(); const work = page.remove(oldTree).props.onClick();
    page.session.data.sessionScope = 'b'.repeat(64); const other = page.render();
    expect(page.input(other).props.disabled).toBe(true);
    page.session.data.sessionScope = 'a'.repeat(64); page.render();
    commit.resolve(); await work; const tree = page.render();
    expect(page.toast.success).not.toHaveBeenCalled(); expect(page.input(tree).props.disabled).toBe(true);
    expect(page.mutate).toHaveBeenCalledOnce();
  });

  it('barreira global vigente mascara body e aborta operação antes de callback', async () => {
    const page = realPage143(); const work = page.input().props.onChange({ target: { files: [{ name: 'barrier.pdf', type: 'application/pdf', size: 3 }] } });
    generationBindings143.blockGeneration131(); const tree = page.render();
    expect(text143(tree)).not.toContain('PRIVATE-TENANT-NAME'); expect(page.byIdOptions.at(-1).enabled).toBe(false);
    page.readers[0].complete(); await work;
    expect(page.controllers[0].signal.aborted).toBe(true); expect(page.upload).not.toHaveBeenCalled();
    expect(page.mutate).not.toHaveBeenCalled(); expect(page.toast.error).not.toHaveBeenCalled();
  });
});
