// @vitest-environment node
/** Blacklist89 — PREPARADO, NÃO EXECUTADO pelo autor.
 * Componente/handlers reais extraídos por AST, hooks/JSX determinísticos e
 * transporte tRPC inerte; nenhum import APP, DOM, HTTP, banco, Storage ou ENV.
 * Não é ReactDOM/E2E nem certificação runtime de entitlement/storage.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Script, createContext } from 'node:vm';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';

const APP = new URL('../../../', import.meta.url);
const PAGE = 'client/src/pages/BlacklistMeus.tsx';
const ORIGINAL = new URL('./fixtures/blacklist89/BlacklistMeus.head87.tsx.txt', import.meta.url);
const ORIGINAL_SHA = 'c41d6c2304482caadae1fdd7781e5b1180d1229cb1a55f145dff36231d3ac897';
const source = (path: string) => readFileSync(new URL(path, APP), 'utf8');
const sha = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex');
function original() {
  const raw = readFileSync(ORIGINAL);
  expect(sha(raw), 'original inteiro HEAD87 informado, sem normalização').toBe(ORIGINAL_SHA);
  return raw.toString('utf8');
}
function ast(text: string, path = PAGE) {
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true,
    path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  expect((file as ts.SourceFile & { parseDiagnostics?: readonly ts.Diagnostic[] }).parseDiagnostics ?? []).toEqual([]);
  return file;
}
function nodes(root: ts.Node, match: (n: ts.Node) => boolean): ts.Node[] {
  const found: ts.Node[] = [];
  const visit = (n: ts.Node) => { if (match(n)) found.push(n); ts.forEachChild(n, visit); };
  visit(root); return found;
}
function one<T extends ts.Node>(found: ts.Node[], label: string): T {
  expect(found, label).toHaveLength(1); return found[0] as T;
}
function declaration(file: ts.SourceFile, name: string) {
  return one<ts.Statement>(file.statements.filter(s =>
    ts.isFunctionDeclaration(s) && s.name?.text === name ||
    ts.isVariableStatement(s) && s.declarationList.declarations.some(d => ts.isIdentifier(d.name) && d.name.text === name)), name);
}
function call(file: ts.SourceFile, expression: string) {
  return one<ts.CallExpression>(nodes(file, n => ts.isCallExpression(n) && n.expression.getText(file) === expression), expression);
}
// Ciclo de vida de hooks determinístico: cada instância tem slots próprios;
// unmount roda cleanups e descarta os slots. Não é React/ReactDOM nem scheduler.
class Hooks {
  cursor = 0;
  slots: any[] = [];
  effects: (() => void)[] = [];
  mounted = true;
  useState = (initial: any) => {
    const i = this.cursor++;
    if (!(i in this.slots)) this.slots[i] = typeof initial === 'function' ? initial() : initial;
    return [this.slots[i], (next: any) => {
      if (this.mounted) this.slots[i] = typeof next === 'function' ? next(this.slots[i]) : next;
    }];
  };
  useRef = (initial: any) => { const i = this.cursor++; return this.slots[i] ??= { current: initial }; };
  useEffect = (effect: () => void | (() => void), deps: any[]) => {
    const i = this.cursor++, previous = this.slots[i];
    if (previous && deps.length === previous.deps.length && deps.every((v, j) => Object.is(v, previous.deps[j]))) return;
    this.effects.push(() => { previous?.cleanup?.(); this.slots[i] = { deps, cleanup: effect() }; });
  };
  useSyncExternalStore = (subscribe: (fn: () => void) => () => void, snapshot: () => number) => {
    const i = this.cursor++;
    if (!(i in this.slots)) this.slots[i] = { cleanup: subscribe(() => undefined) };
    return snapshot();
  };
  render(fn: () => any) {
    if (!this.mounted) throw Error('Instância desmontada não pode renderizar');
    this.cursor = 0; const tree = fn();
    this.effects.splice(0).forEach(effect => effect());
    return tree;
  }
  unmount() {
    this.mounted = false;
    this.slots.forEach(slot => slot?.cleanup?.());
    this.slots = []; this.effects = [];
  }
}
type Element = { type: string; props: Record<string, any>; children: any[] };
const React = { createElement: (type: string, props: any, ...children: any[]): Element => ({ type, props: props ?? {}, children }) };
function elements(tree: any): Element[] {
  if (Array.isArray(tree)) return tree.flatMap(elements);
  if (!tree || typeof tree !== 'object' || !('type' in tree)) return [];
  return [tree, ...tree.children.flatMap(elements)];
}
function visible(tree: any): string {
  if (Array.isArray(tree)) return tree.map(visible).join(' ');
  if (tree && typeof tree === 'object' && 'children' in tree) return visible(tree.children);
  return typeof tree === 'string' || typeof tree === 'number' ? String(tree) : '';
}
function gesture(tree: any, label: string) {
  const found = elements(tree).filter(e => e.type === 'Button' && visible(e).trim() === label);
  expect(found.length, `gesto real ${label}`).toBeGreaterThan(0); return found;
}
function dialog(tree: any, title: string) {
  const found = elements(tree).filter(e => e.type === 'AlertDialog' &&
    elements(e).some(child => child.type === 'AlertDialogTitle' && visible(child).trim() === title));
  expect(found, title).toHaveLength(1); return found[0];
}
function confirm(tree: any) {
  const d = dialog(tree, 'Remover esta foto?');
  expect(d.props.open).toBe(true);
  return elements(d).find(e => e.type === 'AlertDialogAction')!;
}
function assertPhotoGestures(tree: any) {
  expect(gesture(tree, 'Remover foto')).toHaveLength(5);
}
function record(id: number, photoIds: number[]) {
  return { id, nome: `Próprio ${id}`, cpfCnpj: '52998224725', status: 'ativo', tipoDivida: 'outros',
    motivo: 'Fixture sintética, sem dado real', createdAt: '2026-01-01T12:00:00Z',
    fotos: photoIds.map(photoId => ({ id: photoId, url: `/api/blacklist/photos/${photoId}` })) };
}
function deferred<T>() {
  let resolve!: (value: T) => void, reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}
function session(text = source(PAGE)) {
  const file = ast(text);
  let current!: { hooks: Hooks };
  const authKey = ['auth', 'me'];
  const cacheListeners = new Set<() => void>();
  const auth: any = { data: { id: 7, lastSignedIn: '2026-11-30T09:00:00Z' }, isSuccess: true, isError: false };
  const client = {
    getQueryState: (key: any) => {
      expect(key).toBe(authKey);
      return { status: auth.isError ? 'error' : auth.isSuccess ? 'success' : 'pending', data: auth.data };
    },
    getQueryCache: () => ({ subscribe: (fn: () => void) => {
      cacheListeners.add(fn); return () => { cacheListeners.delete(fn); };
    } }),
  };
  const setAuth = (data: any, state = { isSuccess: true, isError: false }) => {
    Object.assign(auth, { data }, state); cacheListeners.forEach(fn => fn());
  };
  const forbidden = vi.fn((..._args: unknown[]): never => { throw Error('Blacklist89: fronteira externa proibida'); });
  const query: any = { data: [record(10, [20, 21, 22, 23, 24]), record(11, [30])],
    isSuccess: true, isLoading: false, isFetching: false, isError: false };
  const refetch = vi.fn(async () => ({ ...query })); query.refetch = refetch;
  const photoSend = vi.fn(async (_input: any): Promise<any> => ({ sucesso: true }));
  const deleteSend = vi.fn((_input: any) => undefined);
  const updateSend = vi.fn((_input: any) => undefined);
  const invalidateMeus = vi.fn(async () => undefined), invalidateStats = vi.fn(async () => undefined);
  // Sonner é singleton de módulo; nenhum aviso tardio é atribuído artificialmente a um mount.
  const toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
  let deleteOptions: any;
  const photoOptions: any[] = [];
  const api = {
    useUtils: () => ({ blacklist: { listarMeus: { invalidate: invalidateMeus }, estatisticas: { invalidate: invalidateStats } } }),
    auth: { me: { useQuery: () => auth } },
    blacklist: {
      listarMeus: { useQuery: () => query },
      removerFoto: { useMutation: (options: any) => { photoOptions.push(options); return { mutateAsync: photoSend }; } },
      deletar: { useMutation: (options: any) => { deleteOptions = options; return { mutate: deleteSend }; } },
      atualizar: { useMutation: () => ({ mutate: updateSend }) },
    },
  };
  const ui: Record<string, string> = {};
  for (const stmt of file.statements) {
    if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier)) continue;
    const module = stmt.moduleSpecifier.text;
    if (!module.startsWith('@/components/ui/') && module !== 'lucide-react') continue;
    const bindings = stmt.importClause?.namedBindings;
    if (bindings && ts.isNamedImports(bindings)) for (const binding of bindings.elements) ui[binding.name.text] = binding.name.text;
  }
  // Todo o código local real (inclusive registry e helpers), uma vez por módulo/sessão.
  // Nenhuma reimplementação do algoritmo de trava dentro do teste.
  const extracted = file.statements.filter(stmt => !ts.isImportDeclaration(stmt))
    .map(stmt => stmt.getText(file).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
  const output = ts.transpileModule(extracted, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React,
  }, reportDiagnostics: true });
  expect(output.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  const context = createContext({
    React, ...ui, Link: 'Link',
    useState: (...args: [any]) => current.hooks.useState(...args),
    useRef: (...args: [any]) => current.hooks.useRef(...args),
    useEffect: (...args: [any, any]) => current.hooks.useEffect(...args),
    useSyncExternalStore: (...args: [any, any]) => current.hooks.useSyncExternalStore(...args),
    useQueryClient: () => client, getQueryKey: () => authKey,
    trpc: api, toast, formatDistanceToNow: () => 'data sintética', ptBR: {},
    fetch: forbidden, XMLHttpRequest: forbidden, WebSocket: forbidden, EventSource: forbidden,
    require: forbidden, process: undefined, window: undefined, document: undefined,
    localStorage: { getItem: forbidden, setItem: forbidden }, sessionStorage: { getItem: forbidden, setItem: forbidden },
    crypto: { randomUUID: forbidden }, setTimeout: forbidden, setInterval: forbidden,
    console: { log: forbidden, warn: forbidden, error: forbidden },
  }, { codeGeneration: { strings: false, wasm: false } });
  const component = new Script(output.outputText + '\n;BlacklistMeus;', { filename: 'blacklist89-component.memory.js' }).runInContext(context);
  const mountInstance = () => {
    const instance = { hooks: new Hooks() };
    return {
      render: () => { current = instance; return instance.hooks.render(component); },
      unmount: () => instance.hooks.unmount(),
      forbidden, query, refetch, photoSend, deleteSend, updateSend,
      invalidateMeus, invalidateStats, toast, photoOptions, deleteOptions: () => deleteOptions,
    };
  };
  return { mount: mountInstance, setAuth, auth, query, refetch, photoSend, deleteSend, updateSend,
    invalidateMeus, invalidateStats, forbidden };
}
function mount(text = source(PAGE)) { return session(text).mount(); }
function photoButtons(tree: any) { return elements(tree).filter(e => e.type === 'Button' && visible(e).trim() === 'Remover foto'); }
function selectPhoto(app: ReturnType<typeof mount>, index = 0) {
  const button = photoButtons(app.render())[index]; expect(button).toBeDefined(); expect(button.props.disabled).toBe(false);
  button.props.onClick(); return confirm(app.render());
}
function requirePhotoMutation(text: string) { return call(ast(text), 'trpc.blacklist.removerFoto.useMutation'); }

describe('Blacklist89 — causa pinada RED / candidato GREEN pretendido', () => {
  it('RED caracterizado: original HEAD87 não monta gesto nem mutation; mesma exigência positiva falha', () => {
    const text = original(), app = mount(text), tree = app.render();
    expect(() => assertPhotoGestures(tree)).toThrow();
    expect(() => requirePhotoMutation(text)).toThrow();
    expect(photoButtons(tree)).toHaveLength(0);
    expect(app.photoSend).not.toHaveBeenCalled();
    expect(app.forbidden).not.toHaveBeenCalled();
  });
  it('GREEN pretendido: todas as cinco fotos do próprio registro são alcançáveis, sem remover ao montar', () => {
    const app = mount(), tree = app.render();
    // A mesma prova positiva RED é aplicada ao cartão real do primeiro registro.
    const card = elements(tree).find(e => e.type === 'div' && e.props.key === 10)!;
    assertPhotoGestures(card);
    expect(photoButtons(tree)).toHaveLength(6);
    expect(photoButtons(tree)[4].props['aria-label']).toBe('Remover foto 5 de Próprio 10');
    const file = ast(source(PAGE)), mutation = requirePhotoMutation(source(PAGE));
    expect(mutation.arguments[0].getText(file)).toBe('{ retry: false }');
    expect(app.photoSend).not.toHaveBeenCalled(); expect(app.deleteSend).not.toHaveBeenCalled();
    expect(app.photoOptions.every(options => options.retry === false)).toBe(true);
    expect(app.forbidden).not.toHaveBeenCalled();
  });
  it('seleção e cancelamento não enviam; confirmação envia só o par foto/pai escolhido', async () => {
    const app = mount();
    selectPhoto(app, 4);
    expect(app.photoSend).not.toHaveBeenCalled();
    dialog(app.render(), 'Remover esta foto?').props.onOpenChange(false);
    expect(dialog(app.render(), 'Remover esta foto?').props.open).toBe(false);
    const action = selectPhoto(app, 4);
    await action.props.onClick();
    expect(app.photoSend).toHaveBeenCalledTimes(1);
    expect(app.photoSend).toHaveBeenCalledWith({ blacklistId: 10, fotoId: 24 });
    expect(app.toast.success).toHaveBeenCalledTimes(1);
    expect(app.toast.success).toHaveBeenCalledWith('Foto removida. O registro foi preservado.');
    expect(app.invalidateMeus).toHaveBeenCalledTimes(1);
    expect(app.invalidateStats).not.toHaveBeenCalled(); expect(app.deleteSend).not.toHaveBeenCalled();
    expect(app.updateSend).not.toHaveBeenCalled(); expect(app.forbidden).not.toHaveBeenCalled();
  });
  it('confirmação antiga/double-click não duplica envio enquanto a resposta fica pendente', async () => {
    const app = mount(), pending = deferred<any>(); app.photoSend.mockImplementation(() => pending.promise);
    const action = selectPhoto(app, 1), first = action.props.onClick();
    await action.props.onClick();
    expect(app.photoSend).toHaveBeenCalledTimes(1);
    expect(app.photoSend).toHaveBeenCalledWith({ blacklistId: 10, fotoId: 21 });
    expect(photoButtons(app.render()).every(e => e.props.disabled)).toBe(true);
    expect(app.toast.success).not.toHaveBeenCalled(); expect(app.deleteSend).not.toHaveBeenCalled();
    pending.resolve({ sucesso: true }); await first;
    expect(app.photoSend).toHaveBeenCalledTimes(1); expect(app.forbidden).not.toHaveBeenCalled();
  });
  it.each([undefined, null, {}, { sucesso: false }, { sucesso: 'true' }])('resposta sem recibo exato %j não promete sucesso nem apaga registro', async reply => {
    const app = mount(); app.photoSend.mockResolvedValue(reply);
    await selectPhoto(app).props.onClick();
    const tree = app.render();
    expect(app.toast.success).not.toHaveBeenCalled(); expect(app.toast.error).toHaveBeenCalledTimes(1);
    expect(photoButtons(tree).every(e => e.props.disabled)).toBe(true);
    expect(gesture(tree, 'Conferir fotos')).toHaveLength(1);
    expect(app.photoSend).toHaveBeenCalledTimes(1); expect(app.refetch).not.toHaveBeenCalled();
    expect(app.invalidateMeus).not.toHaveBeenCalled(); expect(app.deleteSend).not.toHaveBeenCalled();
    expect(app.forbidden).not.toHaveBeenCalled();
  });
  it.each(['UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'PRECONDITION_FAILED', 'TIMEOUT'])('recusa/incerteza %s requer leitura explícita; nunca autoRetry', async code => {
    const app = mount(); app.photoSend.mockRejectedValue({ data: { code } });
    await selectPhoto(app).props.onClick();
    expect(app.toast.success).not.toHaveBeenCalled(); expect(app.photoSend).toHaveBeenCalledTimes(1);
    expect(app.refetch).not.toHaveBeenCalled();
    app.query.isError = true; app.query.isSuccess = false;
    await gesture(app.render(), 'Conferir fotos')[0].props.onClick();
    expect(photoButtons(app.render()).every(e => e.props.disabled)).toBe(true);
    expect(app.photoSend).toHaveBeenCalledTimes(1);
    app.query.isError = false; app.query.isSuccess = true;
    // A leitura confirma apenas a lista atual, não inventa recibo da remoção.
    await gesture(app.render(), 'Conferir fotos')[0].props.onClick();
    expect(photoButtons(app.render()).every(e => !e.props.disabled)).toBe(true);
    expect(app.toast.success).not.toHaveBeenCalled(); expect(app.photoSend).toHaveBeenCalledTimes(1);
    expect(app.deleteSend).not.toHaveBeenCalled(); expect(app.forbidden).not.toHaveBeenCalled();
  });
  it.each([
    { isError: true, isSuccess: false }, { isFetching: true }, { isSuccess: false },
  ])('lista própria não confirmada %j não autoriza gesto nem handler', async state => {
    const app = mount(); Object.assign(app.query, state);
    const tree = app.render(); expect(photoButtons(tree).every(e => e.props.disabled)).toBe(true);
    photoButtons(tree)[0].props.onClick();
    expect(dialog(app.render(), 'Remover esta foto?').props.open).toBe(false);
    expect(app.photoSend).not.toHaveBeenCalled(); expect(app.forbidden).not.toHaveBeenCalled();
  });
  it('alvo que saiu da lista própria não pode ser enviado por callback de confirmação atualizado', async () => {
    const app = mount(); selectPhoto(app);
    app.query.data = [record(11, [30])];
    await confirm(app.render()).props.onClick();
    expect(app.photoSend).not.toHaveBeenCalled(); expect(app.deleteSend).not.toHaveBeenCalled();
    expect(app.forbidden).not.toHaveBeenCalled();
  });
  it('callback atualizado rejeita foto movida para outro pai mesmo que os dois pais sejam próprios', async () => {
    const app = mount(); selectPhoto(app);
    app.query.data = [record(10, [21]), record(11, [20, 30])];
    await confirm(app.render()).props.onClick();
    expect(app.photoSend).not.toHaveBeenCalled(); expect(app.deleteSend).not.toHaveBeenCalled();
    expect(app.forbidden).not.toHaveBeenCalled();
  });
  it('conferência rejeitada não destrava remoção incerta nem reenvia mutation', async () => {
    const app = mount(); app.photoSend.mockRejectedValue(new Error('resposta perdida'));
    await selectPhoto(app).props.onClick();
    app.refetch.mockRejectedValue(new Error('consulta indisponível'));
    await gesture(app.render(), 'Conferir fotos')[0].props.onClick();
    expect(photoButtons(app.render()).every(e => e.props.disabled)).toBe(true);
    expect(app.photoSend).toHaveBeenCalledTimes(1); expect(app.refetch).toHaveBeenCalledTimes(1);
    expect(app.toast.success).not.toHaveBeenCalled(); expect(app.deleteSend).not.toHaveBeenCalled();
    expect(app.forbidden).not.toHaveBeenCalled();
  });
  it('erro de invalidação depois do recibo não repete writer nem transforma confirmação em falha', async () => {
    const app = mount(); app.invalidateMeus.mockRejectedValue(new Error('leitura indisponível'));
    await selectPhoto(app).props.onClick(); await Promise.resolve();
    expect(app.photoSend).toHaveBeenCalledTimes(1); expect(app.toast.success).toHaveBeenCalledTimes(1);
    expect(app.toast.error).not.toHaveBeenCalled(); expect(app.deleteSend).not.toHaveBeenCalled();
  });
  it('exclusão antiga e candidata com fotos continuam só deletar({id}); recusa não remove fotos automaticamente', () => {
    for (const text of [original(), source(PAGE)]) {
      const app = mount(text);
      const trash = elements(app.render()).find(e => e.type === 'Button' && e.children.some(c => c?.type === 'Trash2'))!;
      trash.props.onClick();
      const d = dialog(app.render(), 'Remover da Blacklist?'); expect(d.props.open).toBe(true);
      elements(d).find(e => e.type === 'AlertDialogAction')!.props.onClick();
      expect(app.deleteSend).toHaveBeenCalledTimes(1);
      expect(app.deleteSend).toHaveBeenCalledWith({ id: 10 });
      app.deleteOptions().onError({ message: 'Remova primeiro as fotos do registro para preservar a exclusão segura.' });
      expect(app.toast.error).toHaveBeenCalledTimes(1); expect(app.toast.success).not.toHaveBeenCalled();
      expect(app.photoSend).not.toHaveBeenCalled(); expect(app.invalidateMeus).not.toHaveBeenCalled();
      expect(app.forbidden).not.toHaveBeenCalled();
    }
  });
});

// Backend é apenas texto/AST: nenhum router, resolver, db ou Storage é importado.
// Pins inteiros defendem o contrato e os guards existentes; não são testes de integração.
describe('Blacklist89 — preservação estática do backend e consulta compartilhada sem writer', () => {
  it.each([
    ['server/routers/blacklist.ts', 'b4fe0a051921567f25001888a0aa5396dc4fd2f07c44d65607370ebcf8788351'],
    ['server/services/blacklistPrivateStorage.ts', '723f14606545b624219c8bcf6d31d88d8bd64b9f60386395760e75fdb2c0e405'],
    ['server/services/blacklistEntitlement.ts', 'b2c31249a686bfe0101bda0493caec3b8c5a5de9aca6139eebbabf7362c42e17'],
  ])('sem alteração de backend/isolamento: %s', (path, pin) => { expect(sha(source(path))).toBe(pin); });
  it('removerFoto permanece subscriberProcedure com payload original e filtros de owner/pai/foto', () => {
    const file = ast(source('server/routers/blacklist.ts'), 'blacklist.ts');
    const prop = one<ts.PropertyAssignment>(nodes(file, n => ts.isPropertyAssignment(n) && n.name.getText(file) === 'removerFoto'), 'removerFoto real');
    const body = prop.initializer.getText(file);
    expect(body.startsWith('subscriberProcedure')).toBe(true);
    expect(body).toContain('fotoId: z.number().int().positive(), blacklistId: z.number().int().positive()');
    expect(body).toContain('.eq("cadastrado_por_user_id", ctx.user.id)');
    expect(body).toContain('.eq("id", input.fotoId).eq("blacklist_id", input.blacklistId)');
    expect(body).toContain('validatedBlacklistPhotoKey(photo, scope)');
    expect(body).toContain('await removePrivatePhotoReversibly(key, scope');
    expect(body).toContain('return { sucesso: true }');
  });
  it('consulta compartilhada não ganha mutation; deletar preserva recusa23514 e RPC empty-owned', () => {
    const shared = ast(source('client/src/pages/Blacklist.tsx'));
    expect(nodes(shared, n => ts.isCallExpression(n) && n.expression.getText(shared).endsWith('.useMutation'))).toHaveLength(0);
    const file = ast(source('server/routers/blacklist.ts'), 'blacklist.ts');
    const prop = one<ts.PropertyAssignment>(nodes(file, n => ts.isPropertyAssignment(n) && n.name.getText(file) === 'deletar'), 'deletar real');
    expect(prop.getText(file)).toContain('"blacklist_delete_empty_owned"');
    expect(prop.getText(file)).toContain('error?.code === "23514"');
    expect(prop.getText(file)).not.toContain('removePrivatePhoto');
  });
});

// FINAL02 — cenários novos; todos os casos/asserções anteriores permanecem acima.
// Um módulo/VM e um transporte por session(); mounts têm hooks/cleanups próprios.
// Respostas RO de montagem são chamadas do mesmo spy refetch, nunca writers.
describe('Blacklist89 FINAL02 — 89-01-BL-01 além da vida da rota (preparado, não executado)', () => {
  it('M1 diferido → unmount/remount → RO contém foto → nova confirmação mantém contador1', async () => {
    const transport = session(), m1 = deferred<any>();
    transport.photoSend.mockImplementationOnce(() => m1.promise);
    const first = transport.mount(), action = selectPhoto(first), completion = action.props.onClick();
    expect(transport.photoSend).toHaveBeenCalledTimes(1);
    first.unmount(); expect(() => first.render()).toThrow('Instância desmontada');
    const second = transport.mount(); second.render();
    const mountRead = await second.refetch();
    expect(mountRead.data[0].fotos.some((f: any) => f.id === 20)).toBe(true);
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    // Invocação forçada do gesto desabilitado e do callback real anterior, não só CSS.
    photoButtons(second.render())[0].props.onClick();
    expect(dialog(second.render(), 'Remover esta foto?').props.open).toBe(false);
    const closed = dialog(second.render(), 'Remover esta foto?');
    await elements(closed).find(e => e.type === 'AlertDialogAction')!.props.onClick();
    await action.props.onClick();
    expect(transport.photoSend).toHaveBeenCalledTimes(1);
    m1.resolve({ sucesso: true }); await completion;
    // Recibo da instância desmontada não confirma nem libera o remount.
    expect(first.toast.success).not.toHaveBeenCalled(); expect(second.toast.success).not.toHaveBeenCalled();
    expect(transport.invalidateMeus).not.toHaveBeenCalled();
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    const check = gesture(second.render(), 'Conferir fotos')[0].props.onClick();
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    await check;
    expect(photoButtons(second.render()).every(button => !button.props.disabled)).toBe(true);
    expect(second.refetch).toHaveBeenLastCalledWith({ cancelRefetch: true });
    expect(transport.photoSend).toHaveBeenCalledTimes(1);
    expect(transport.deleteSend).not.toHaveBeenCalled(); expect(transport.updateSend).not.toHaveBeenCalled();
    expect(transport.forbidden).not.toHaveBeenCalled();
  });

  it.each(['erro', 'recibo inválido'])('resultado incerto tardio (%s) ignora RO anterior e exige RO posterior concluída', async kind => {
    const transport = session(), m1 = deferred<any>(), concurrentRO = deferred<any>(), posteriorRO = deferred<any>();
    transport.photoSend.mockImplementationOnce(() => m1.promise);
    const first = transport.mount(), completion = selectPhoto(first).props.onClick();
    first.unmount();
    const second = transport.mount(); second.render();
    transport.refetch.mockImplementationOnce(() => concurrentRO.promise);
    const concurrent = second.refetch();
    concurrentRO.resolve({ ...transport.query }); await concurrent;
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    if (kind === 'erro') m1.reject(new Error('resposta perdida após remount'));
    else m1.resolve({ sucesso: 'true' });
    await completion;
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    expect(first.toast.success).not.toHaveBeenCalled(); expect(second.toast.success).not.toHaveBeenCalled();
    expect(second.toast.info).not.toHaveBeenCalled();
    transport.refetch.mockImplementationOnce(() => posteriorRO.promise);
    const checking = gesture(second.render(), 'Conferir fotos')[0].props.onClick();
    photoButtons(second.render())[0].props.onClick();
    expect(dialog(second.render(), 'Remover esta foto?').props.open).toBe(false);
    expect(transport.photoSend).toHaveBeenCalledTimes(1);
    posteriorRO.resolve({ ...transport.query }); await checking;
    expect(photoButtons(second.render()).every(button => !button.props.disabled)).toBe(true);
    expect(second.toast.info).toHaveBeenCalledTimes(1); expect(second.toast.success).not.toHaveBeenCalled();
    expect(transport.photoSend).toHaveBeenCalledTimes(1);
    // Só um novo gesto manual, após RO concluída, pode produzir M2.
    await selectPhoto(second).props.onClick();
    expect(transport.photoSend).toHaveBeenCalledTimes(2);
    expect(transport.photoSend).toHaveBeenLastCalledWith({ blacklistId: 10, fotoId: 20 });
    expect(transport.deleteSend).not.toHaveBeenCalled(); expect(transport.forbidden).not.toHaveBeenCalled();
  });

  it('incerteza já resolvida como erro antes do unmount também sobrevive e RO incidental não libera', async () => {
    const transport = session(), first = transport.mount();
    transport.photoSend.mockRejectedValueOnce(new Error('incerto'));
    await selectPhoto(first).props.onClick(); first.unmount();
    const second = transport.mount(); second.render(); await second.refetch();
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    expect(transport.photoSend).toHaveBeenCalledTimes(1);
    await gesture(second.render(), 'Conferir fotos')[0].props.onClick();
    expect(photoButtons(second.render()).every(button => !button.props.disabled)).toBe(true);
    expect(second.toast.success).not.toHaveBeenCalled(); expect(transport.photoSend).toHaveBeenCalledTimes(1);
    expect(transport.forbidden).not.toHaveBeenCalled();
  });

  it('duas instâncias vivas compartilham lock síncrono mesmo com confirmações capturadas antes de M1', async () => {
    const transport = session(), m1 = deferred<any>(); transport.photoSend.mockImplementationOnce(() => m1.promise);
    const first = transport.mount(), second = transport.mount();
    const action1 = selectPhoto(first), action2 = selectPhoto(second);
    const completion = action1.props.onClick(); await action2.props.onClick();
    expect(transport.photoSend).toHaveBeenCalledTimes(1);
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    m1.resolve({ sucesso: false }); await completion;
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    await gesture(second.render(), 'Conferir fotos')[0].props.onClick();
    expect(transport.photoSend).toHaveBeenCalledTimes(1); expect(transport.forbidden).not.toHaveBeenCalled();
  });

  it.each([
    { id: 8, lastSignedIn: '2026-11-30T09:00:00Z' },
    { id: 7, lastSignedIn: '2026-11-30T10:00:00Z' },
  ])('troca contexto/sessão %j: recibo antigo não confirma nem libera writer atual', async nextAuth => {
    const transport = session(), m1 = deferred<any>(), m2 = deferred<any>();
    transport.photoSend.mockImplementationOnce(() => m1.promise).mockImplementationOnce(() => m2.promise);
    const first = transport.mount(), staleAction = selectPhoto(first), completion1 = staleAction.props.onClick();
    first.unmount(); transport.setAuth(null); transport.setAuth(nextAuth);
    const second = transport.mount(); second.render();
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    // RO do contexto atual é obrigatória mesmo se o cache da lista ainda contém o par.
    await gesture(second.render(), 'Conferir fotos')[0].props.onClick();
    const completion2 = selectPhoto(second).props.onClick();
    expect(transport.photoSend).toHaveBeenCalledTimes(2);
    m1.resolve({ sucesso: true }); await completion1;
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    expect(first.toast.success).not.toHaveBeenCalled(); expect(second.toast.success).not.toHaveBeenCalled();
    expect(transport.invalidateMeus).not.toHaveBeenCalled();
    await staleAction.props.onClick(); expect(transport.photoSend).toHaveBeenCalledTimes(2);
    m2.resolve({ sucesso: false }); await completion2;
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    await gesture(second.render(), 'Conferir fotos')[0].props.onClick();
    expect(photoButtons(second.render()).every(button => !button.props.disabled)).toBe(true);
    expect(transport.photoSend).toHaveBeenCalledTimes(2); expect(transport.deleteSend).not.toHaveBeenCalled();
    expect(transport.forbidden).not.toHaveBeenCalled();
  });

  it('logout e retorno à mesma identidade não esquecem M1; retorno antigo só torna incerto e não destrava', async () => {
    const transport = session(), authA = { ...transport.auth.data }, m1 = deferred<any>();
    transport.photoSend.mockImplementationOnce(() => m1.promise);
    const first = transport.mount(), completion = selectPhoto(first).props.onClick();
    first.unmount(); transport.setAuth(null); transport.setAuth(authA);
    const second = transport.mount(); second.render();
    const checkBefore = gesture(second.render(), 'Conferir fotos')[0];
    expect(checkBefore.props.disabled).toBe(true);
    await checkBefore.props.onClick();
    expect(transport.refetch).not.toHaveBeenCalled(); expect(transport.photoSend).toHaveBeenCalledTimes(1);
    await second.refetch();
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    m1.resolve({ sucesso: true }); await completion;
    expect(first.toast.success).not.toHaveBeenCalled(); expect(second.toast.success).not.toHaveBeenCalled();
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    await gesture(second.render(), 'Conferir fotos')[0].props.onClick();
    expect(photoButtons(second.render()).every(button => !button.props.disabled)).toBe(true);
    expect(transport.photoSend).toHaveBeenCalledTimes(1); expect(transport.forbidden).not.toHaveBeenCalled();
  });

  it('RO antiga que termina depois de trocar sessão não limpa incerteza atual nem anuncia confirmação', async () => {
    const transport = session(), oldRO = deferred<any>();
    const first = transport.mount(); transport.photoSend.mockRejectedValueOnce(new Error('incerto A'));
    await selectPhoto(first).props.onClick();
    transport.refetch.mockImplementationOnce(() => oldRO.promise);
    const oldCheck = gesture(first.render(), 'Conferir fotos')[0].props.onClick();
    first.unmount(); transport.setAuth({ id: 8, lastSignedIn: '2026-11-30T11:00:00Z' });
    const second = transport.mount(); second.render();
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    oldRO.resolve({ ...transport.query }); await oldCheck;
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    expect(first.toast.info).not.toHaveBeenCalled(); expect(second.toast.info).not.toHaveBeenCalled();
    await gesture(second.render(), 'Conferir fotos')[0].props.onClick();
    transport.photoSend.mockRejectedValueOnce(new Error('incerto B'));
    await selectPhoto(second).props.onClick();
    expect(photoButtons(second.render()).every(button => button.props.disabled)).toBe(true);
    expect(transport.photoSend).toHaveBeenCalledTimes(2);
    expect(second.toast.success).not.toHaveBeenCalled(); expect(transport.forbidden).not.toHaveBeenCalled();
  });

  it('callback/seleção capturados na época anterior são recusados mesmo sem unmount', async () => {
    const transport = session(), app = transport.mount(), stale = selectPhoto(app);
    transport.setAuth(null); transport.setAuth({ id: 7, lastSignedIn: '2026-11-30T09:00:00Z' });
    expect(dialog(app.render(), 'Remover esta foto?').props.open).toBe(false);
    await stale.props.onClick(); expect(transport.photoSend).not.toHaveBeenCalled();
    await gesture(app.render(), 'Conferir fotos')[0].props.onClick();
    await stale.props.onClick(); expect(transport.photoSend).not.toHaveBeenCalled();
    await selectPhoto(app).props.onClick(); expect(transport.photoSend).toHaveBeenCalledTimes(1);
    expect(transport.forbidden).not.toHaveBeenCalled();
  });
});

// A opção local não altera a política global nem força leitura de auth por remount.
describe('Blacklist89 FINAL02 — auth somente como contexto observável preservado88', () => {
  it('auth.me conserva retry:false e refetchOnMount/WindowFocus:false', () => {
    const file = ast(source(PAGE)), query = call(file, 'trpc.auth.me.useQuery');
    expect(query.arguments[1].getText(file)).toBe('{ retry: false, refetchOnMount: false, refetchOnWindowFocus: false }');
  });
  it.each([
    { isSuccess: false, isError: false, isLoading: true },
    { isSuccess: false, isError: true, isLoading: false },
    { isSuccess: true, isError: false, isLoading: true },
  ])('auth não confirmada %j não habilita remoção', state => {
    const transport = session(), app = transport.mount();
    transport.setAuth(transport.auth.data, state);
    expect(photoButtons(app.render()).every(button => button.props.disabled)).toBe(true);
    photoButtons(app.render())[0].props.onClick();
    expect(dialog(app.render(), 'Remover esta foto?').props.open).toBe(false);
    expect(transport.photoSend).not.toHaveBeenCalled(); expect(transport.forbidden).not.toHaveBeenCalled();
  });
});
