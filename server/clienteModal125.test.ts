import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { clienteCreateInput, clienteUpdateInput, clienteTextoOpcional } from '../shared/clientesInput';

/** AST dos handlers, observação de geração e effects reais. Não monta ReactDOM,
 * não usa rede, banco, storage, credenciais ou RPC. Os commits/effects são
 * explícitos; este harness não simula o scheduler concorrente do React.
 */
const source125 = fs.readFileSync(new URL('../client/src/pages/Clientes.tsx', import.meta.url), 'utf8');
const ast125 = ts.createSourceFile('Clientes.tsx', source125, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const modal125 = ast125.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'NovoClienteModal') as ts.FunctionDeclaration;
if (!modal125?.body) throw new Error('NovoClienteModal real ausente');
const function125 = (name: string) => {
  const declaration = ast125.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === name);
  if (!declaration) throw new Error('Helper real ausente: ' + name);
  return declaration.getText(ast125);
};
const statements125: string[] = [];
for (const statement of modal125.body.statements) {
  if (ts.isReturnStatement(statement)) break;
  if (ts.isVariableStatement(statement) && statement.declarationList.declarations.length === 1) {
    const declaration = statement.declarationList.declarations[0];
    const call = declaration.initializer;
    if (call && ts.isCallExpression(call) && ts.isIdentifier(call.expression)
      && ['useState', 'useRef'].includes(call.expression.text)) {
      const binding = declaration.name;
      const key = ts.isArrayBindingPattern(binding) ? binding.elements[0].getText(ast125) : binding.getText(ast125);
      statements125.push(`const ${binding.getText(ast125)} = hooks125.${call.expression.text === 'useState' ? 'state' : 'ref'}(${JSON.stringify(key)}, ${call.arguments.map(a => a.getText(ast125)).join(', ')});`);
      continue;
    }
  }
  statements125.push(statement.getText(ast125));
}
const transpile125 = (text: string) => ts.transpileModule(text, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
}).outputText;
const executable125 = transpile125(`${function125('interpretarDocumentosCliente125')}
exports.render125 = function(${modal125.parameters[0].getText(ast125)}, hooks125) {
  ${statements125.join('\n')}
  return { save: handleSalvar, photo: handleFotoChange, documents: handleDocumentoUpload,
    cep: buscarCep, close: fecharModal125, remove: removerDocumento,
    change: alterarCampo125, valid: geracaoValida125, visible: snapshotVisivel125,
    reopen: reabrirCadastro125, blocked: formularioBloqueado125 };
};`);

type Deferred125<T = any> = { promise: Promise<T>; resolve: (value: T) => void; reject: (error: Error) => void };
function deferred125<T = any>(): Deferred125<T> {
  let resolve!: Deferred125<T>['resolve']; let reject!: Deferred125<T>['reject'];
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
type Effect125 = { callback: () => void | (() => void); deps: unknown[]; cleanup?: () => void };
type File125 = { name: string; type: string; size: number };
const photo125: File125 = { name: 'foto.png', type: 'image/png', size: 2 };
const doc125: File125 = { name: 'arquivo.pdf', type: 'application/pdf', size: 4 };
const client125 = (id: number, documentosUrls = '[]') => ({ id, userId: 1, nome: 'Cliente ' + id, documentosUrls });
const ready125 = () => ({ data: { id: 1, openId: 'auth-A' }, isLoading: false, isPending: false, isFetching: false, isError: false, isSuccess: true });

function harness125(initial: Record<string, any> = {}, initialAuth: Record<string, any> = {}) {
  const state: Record<string, any> = {};
  const setters = new Map<string, (value: any) => void>();
  const refs = new Map<string, { current: any }>();
  const writes: Array<{ field: string; value: any }> = [];
  const toasts: Array<{ kind: string; text: string }> = [];
  const callbacks: Array<{ kind: string; id?: number }> = [];
  const mutations: Array<Deferred125 & { kind: string; input: any }> = [];
  const mutationOptions: unknown[][] = [];
  const authOptions: Array<{ refetchOnMount?: boolean; refetchOnWindowFocus?: boolean }> = [];
  const uploads: Array<Deferred125<string> & { file: File125; folder: string; valid: () => boolean }> = [];
  const reads: Array<Deferred125 & { url: string }> = [];
  let auth = { ...ready125(), ...initialAuth };
  let effects: Effect125[] = [];
  let registered: Effect125[] = [];
  let mounted = true;
  let props: Record<string, any> = {
    open: true, onClose: () => { callbacks.push({ kind: 'close' }); },
    onSuccess: () => { callbacks.push({ kind: 'success' }); },
    onSave: (id: number) => { callbacks.push({ kind: 'save', id }); }, ...initial,
  };
  let probe: any;
  const mutation = (kind: string, options: unknown[]) => {
    mutationOptions.push(options);
    return { mutateAsync: (input: any) => {
      const pending = { ...deferred125(), kind, input }; mutations.push(pending); return pending.promise;
    } };
  };
  const context: Record<string, any> = {
    exports: {}, Error, clienteCreateInput, clienteUpdateInput, clienteTextoOpcional,
    useTranslation: () => ({ t: (text: string) => text }),
    getInitials: () => 'CL', getAvatarColor: () => 'bg-green-500',
    useLayoutEffect: (callback: Effect125['callback'], deps: unknown[]) => registered.push({ callback, deps }),
    useEffect: (callback: Effect125['callback'], deps: unknown[]) => registered.push({ callback, deps }),
    trpc: { auth: { me: { useQuery: (_input: unknown, options: typeof authOptions[number]) => { authOptions.push(options); return auth; } } }, clientes: {
      create: { useMutation: (...args: unknown[]) => mutation('create', args) },
      update: { useMutation: (...args: unknown[]) => mutation('update', args) },
    } },
    URL: { createObjectURL: (file: File125) => 'blob:' + file.name },
    toast: { success: (text: string) => toasts.push({ kind: 'success', text }), error: (text: string) => toasts.push({ kind: 'error', text }) },
    uploadFile: (file: File125, folder: string, valid: () => boolean) => {
      const pending = { ...deferred125<string>(), file, folder, valid }; uploads.push(pending); return pending.promise;
    },
    fetch: (url: string) => { const pending = { ...deferred125(), url }; reads.push(pending); return pending.promise; },
  };
  const hooks125 = {
    state: (name: string, initialValue: any) => {
      if (!setters.has(name)) {
        state[name] = typeof initialValue === 'function' ? initialValue() : initialValue;
        setters.set(name, value => {
          state[name] = typeof value === 'function' ? value(state[name]) : value;
          writes.push({ field: name, value: state[name] });
        });
      }
      return [state[name], setters.get(name)!];
    },
    ref: (name: string, initialValue: any) => {
      if (!refs.has(name)) refs.set(name, { current: initialValue });
      return refs.get(name)!;
    },
  };
  vm.runInNewContext(executable125, context, { filename: 'Clientes125.real-modal.vm.js' });
  const renderReal = context.exports.render125;
  function render(next = props) {
    if (!mounted) throw new Error('Render após unmount');
    props = next; registered = []; renderReal(props, hooks125);
    effects = registered.map((candidate, index) => {
      const previous = effects[index];
      const changed = !previous || candidate.deps.length !== previous.deps.length
        || candidate.deps.some((value, i) => !Object.is(value, previous.deps[i]));
      if (!changed) return previous;
      previous?.cleanup?.();
      const cleanup = candidate.callback();
      return { ...candidate, cleanup: typeof cleanup === 'function' ? cleanup : undefined };
    });
    registered = []; probe = renderReal(props, hooks125);
  }
  render();
  return {
    state, refs, writes, toasts, callbacks, mutations, mutationOptions, authOptions, uploads, reads,
    get probe() { return probe; }, render,
    change: (patch: Record<string, any>) => render({ ...props, ...patch }),
    auth: (patch: Partial<ReturnType<typeof ready125>>) => { auth = { ...auth, ...patch }; render(); },
    edit: (field: string, value: any) => { const setter = setters.get(field); if (!setter) throw new Error('Campo ausente'); setter(value); render(); },
    strictEffects: () => {
      effects.forEach(effect => effect.cleanup?.());
      effects = effects.map(effect => { const cleanup = effect.callback(); return { ...effect, cleanup: typeof cleanup === 'function' ? cleanup : undefined }; });
      render();
    },
    unmount: () => { effects.forEach(effect => effect.cleanup?.()); mounted = false; },
  };
}
async function flush125() { for (let tick = 0; tick < 16; tick++) await Promise.resolve(); }
const snapshot125 = (h: ReturnType<typeof harness125>) => JSON.stringify(h.state);

describe('NovoClienteModal125: contrato, sessão e handlers reais em AST/VM', () => {
  it('exporta nominal, preserva props e não registra callbacks globais de mutation', () => {
    expect(modal125.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)).toBe(true);
    expect(source125).toContain('onSave?: (id: number) => void | Promise<void>');
    expect(source125).toContain('abaInicial?: "dados" | "endereco" | "documentos"');
    expect(source125).toContain('refetchOnMount: false');
    const h = harness125(); expect(h.mutationOptions.every(args => args.length === 0)).toBe(true);
    expect(h.authOptions.every(options => options.refetchOnWindowFocus === false)).toBe(true);
    expect(source125).not.toMatch(/import[^\n]*EmprestimoSeguro/);
  });

  it('foco ao voltar do FilePicker não habilita refetch extra nem expira upload em curso', async () => {
    const h = harness125({ clienteEditar: client125(1) }); h.edit('nome', 'Nome preservado');
    const operation = h.probe.photo(photo125); const generation = h.refs.get('escopo125')?.current.numero;
    // Política do observer real: foco não inicia reconferência; render comum mantém a geração.
    expect(h.authOptions.at(-1)?.refetchOnWindowFocus).toBe(false); h.render();
    expect(h.refs.get('escopo125')?.current.numero).toBe(generation);
    expect(h.uploads[0].valid()).toBe(true); expect(h.state.nome).toBe('Nome preservado');
    h.uploads[0].resolve('https://example.test/focus'); await operation;
    expect(h.state.fotoUrl).toBe('https://example.test/focus'); expect(h.toasts).toHaveLength(1);
  });

  for (const userId of [undefined, null, 2, '1']) {
    it(`owner ${String(userId)} não apresenta snapshot nem inicia writers/CEP`, async () => {
      const h = harness125({ clienteEditar: { ...client125(1), userId } });
      expect(h.probe.visible).toBe(false); expect(h.probe.reopen).toBe(true); expect(h.probe.blocked).toBe(true);
      expect(h.state.nome).toBe('');
      await h.probe.save(); await h.probe.photo(photo125); await h.probe.documents([doc125]); await h.probe.cep('01001000');
      expect(h.mutations).toHaveLength(0); expect(h.uploads).toHaveLength(0); expect(h.reads).toHaveLength(0);
      h.change({ clienteEditar: client125(1) }); expect(h.probe.visible).toBe(false);
      h.change({ open: false }); h.change({ open: true }); expect(h.probe.valid()).toBe(true);
    });
  }

  for (const editing of [false, true]) {
    for (const sameId of [false, true]) {
      it(`${editing ? 'edição' : 'criação'} A→B→A (${sameId ? 'openId' : 'id'}) exige reabrir e bloqueia writers novos e resultado antigo`, async () => {
        const h = harness125(editing ? { clienteEditar: client125(1) } : {}); h.edit('nome', 'Dados da conta A');
        const oldProbe = h.probe; const photo = oldProbe.photo(photo125);
        const cep = oldProbe.cep('01001000');
        h.auth({ data: { id: sameId ? 1 : 2, openId: 'auth-B' } });
        expect(h.probe.visible).toBe(false); expect(h.probe.reopen).toBe(true);
        await h.probe.save(); await h.probe.photo(photo125); await h.probe.documents([doc125]); await h.probe.cep('02002000');
        expect(h.uploads).toHaveLength(1); expect(h.reads).toHaveLength(1); expect(h.mutations).toHaveLength(0);
        // Mesmo props de B não reautorizam esta abertura; voltar a A também não.
        if (editing) h.change({ clienteEditar: { ...client125(2), userId: sameId ? 1 : 2 } });
        h.auth({ data: ready125().data });
        if (editing) h.change({ clienteEditar: client125(1) });
        expect(h.probe.visible).toBe(false); expect(h.probe.valid()).toBe(false); expect(oldProbe.valid()).toBe(false);
        await h.probe.save(); await h.probe.photo(photo125); await h.probe.documents([doc125]); await h.probe.cep('03003000');
        const before = snapshot125(h); const writes = h.writes.length;
        h.uploads[0].resolve('https://example.test/old-A'); h.reads[0].resolve({ json: async () => ({ logradouro: 'Rua A' }) });
        await photo; await cep;
        expect(snapshot125(h)).toBe(before); expect(h.writes).toHaveLength(writes);
        expect(h.mutations).toHaveLength(0); expect(h.uploads).toHaveLength(1); expect(h.reads).toHaveLength(1);
        expect(h.toasts).toHaveLength(0); expect(h.callbacks).toHaveLength(0);
        h.change({ open: false }); h.change({ open: true });
        expect(h.probe.valid()).toBe(true); if (!editing) expect(h.state.nome).toBe('');
      });
    }
  }

  for (const editing of [false, true]) {
    it(`primeiro auth loading sem identidade aguarda e inicializa ${editing ? 'edição própria' : 'criação'} uma única vez`, () => {
      const h = harness125(editing ? { clienteEditar: client125(1) } : {}, {
        data: undefined, isLoading: true, isPending: true, isSuccess: false,
      });
      expect(h.refs.get('abertura125')?.current.identidade).toBe(null); expect(h.probe.visible).toBe(false);
      expect(h.state.nome).toBe(''); h.auth(ready125());
      expect(h.probe.valid()).toBe(true); expect(h.probe.reopen).toBe(false);
      expect(h.state.nome).toBe(editing ? 'Cliente 1' : '');
      h.edit('nome', 'Rascunho'); h.render(); expect(h.state.nome).toBe('Rascunho');
    });
  }

  for (const authPatch of [{ isFetching: true }, { isLoading: true, isPending: true }, { isError: true, isSuccess: false, data: undefined }]) {
    it(`reconferência/erro transitório ${JSON.stringify(authPatch)} preserva campos na mesma identidade e rejeita upload obsoleto`, async () => {
      const h = harness125({ clienteEditar: client125(1) }); h.edit('nome', 'Rascunho preservado'); h.edit('docDescricao', 'Descrição preservada');
      const operation = h.probe.photo(photo125); h.auth(authPatch as any);
      expect(h.probe.visible).toBe(true); expect(h.probe.blocked).toBe(true); expect(h.probe.reopen).toBe(false);
      expect(h.state.nome).toBe('Rascunho preservado'); expect(h.state.docDescricao).toBe('Descrição preservada');
      h.auth(ready125()); expect(h.probe.valid()).toBe(true);
      const before = snapshot125(h); const writes = h.writes.length;
      h.uploads[0].resolve('https://example.test/stale'); await operation;
      expect(snapshot125(h)).toBe(before); expect(h.writes).toHaveLength(writes); expect(h.toasts).toHaveLength(0);
      expect(h.state.nome).toBe('Rascunho preservado'); expect(h.state.docDescricao).toBe('Descrição preservada');
    });
  }

  it('StrictMode replay de effects não invalida a primeira abertura e nova abertura real reinicia criação', () => {
    const h = harness125(); h.strictEffects(); expect(h.probe.valid()).toBe(true); expect(h.probe.reopen).toBe(false);
    h.edit('nome', 'Rascunho A'); h.change({ open: false }); h.auth({ data: { id: 2, openId: 'auth-B' } });
    h.change({ open: true }); expect(h.probe.valid()).toBe(true); expect(h.state.nome).toBe('');
  });

  for (const abaInicial of ['dados', 'endereco', 'documentos']) {
    it(`abre diretamente em ${abaInicial} e permite salvar sem percorrer abas`, async () => {
      const h = harness125({ abaInicial }); h.edit('nome', 'Cliente válido');
      expect(h.state.aba).toBe(abaInicial);
      const operation = h.probe.save(); expect(h.mutations).toHaveLength(1);
      h.mutations[0].resolve({ id: 7 }); await operation;
      expect(h.callbacks).toEqual([{ kind: 'save', id: 7 }, { kind: 'success' }, { kind: 'close' }]);
    });
  }

  for (const authPatch of [{ isLoading: true }, { isPending: true }, { isFetching: true }, { isError: true }, { isSuccess: false }, { data: null }]) {
    it(`sessão não pronta ${JSON.stringify(authPatch)} não dispara writers nem CEP`, async () => {
      const h = harness125(); h.edit('nome', 'Cliente válido'); h.auth(authPatch as any);
      await h.probe.save(); await h.probe.photo(photo125); await h.probe.documents([doc125]); await h.probe.cep('01001000');
      expect(h.mutations).toHaveLength(0); expect(h.uploads).toHaveLength(0); expect(h.reads).toHaveLength(0);
      expect(h.callbacks).toHaveLength(0); expect(h.toasts).toHaveLength(0);
    });
  }

  for (const transition of ['close', 'close-reopen', 'client-ABA', 'auth-ABA', 'openId-ABA', 'fetch-ABA', 'loading-ABA', 'error-ABA', 'unmount']) {
    for (const reject of [false, true]) {
      it(`mutation tardia ${reject ? 'rejeitada' : 'resolvida'} ignora estado/callbacks/toast após ${transition}`, async () => {
        const a = client125(1); const h = harness125({ clienteEditar: a }); h.edit('nome', 'Novo nome');
        const operation = h.probe.save(); expect(h.mutations).toHaveLength(1);
        if (transition === 'close') h.probe.close();
        else if (transition === 'close-reopen') { h.change({ open: false }); h.change({ open: true }); }
        else if (transition === 'client-ABA') { h.change({ clienteEditar: client125(2) }); h.change({ clienteEditar: a }); }
        else if (transition === 'auth-ABA') { h.auth({ data: { id: 2, openId: 'auth-B' } }); h.auth({ data: { id: 1, openId: 'auth-A' } }); }
        else if (transition === 'openId-ABA') { h.auth({ data: { id: 1, openId: 'auth-B' } }); h.auth({ data: { id: 1, openId: 'auth-A' } }); }
        else if (transition === 'fetch-ABA') { h.auth({ isFetching: true }); h.auth({ isFetching: false }); }
        else if (transition === 'loading-ABA') { h.auth({ isLoading: true }); h.auth({ isLoading: false }); }
        else if (transition === 'error-ABA') { h.auth({ isError: true }); h.auth({ isError: false }); }
        else h.unmount();
        const writes = h.writes.length; const before = snapshot125(h); const callbacks = [...h.callbacks];
        if (reject) h.mutations[0].reject(new Error('late failure')); else h.mutations[0].resolve({ id: 999 });
        await operation;
        expect(h.writes).toHaveLength(writes); expect(snapshot125(h)).toBe(before);
        expect(h.callbacks).toEqual(callbacks); expect(h.toasts).toHaveLength(0);
      });
    }
  }

  for (const kind of ['photo', 'documents'] as const) {
    for (const reject of [false, true]) {
      it(`upload ${kind}/${reject ? 'erro' : 'sucesso'} da sessão A não escreve nem libera busy da sessão B`, async () => {
        const h = harness125({ clienteEditar: client125(1) });
        const start = () => kind === 'photo' ? h.probe.photo(photo125) : h.probe.documents([doc125]);
        const old = start(); h.auth({ data: { id: 2, openId: 'auth-B' } });
        await start(); expect(h.uploads).toHaveLength(1); expect(h.probe.visible).toBe(false);
        h.probe.close(); h.change({ open: false });
        h.change({ open: true, clienteEditar: { ...client125(2), userId: 2 } });
        expect(h.probe.valid()).toBe(true); expect(h.state.nome).toBe('Cliente 2');
        const current = start();
        expect(h.uploads).toHaveLength(2);
        const writes = h.writes.length; const before = snapshot125(h);
        if (reject) h.uploads[0].reject(new Error('stale upload')); else h.uploads[0].resolve('https://example.test/stale');
        await old;
        expect(h.writes).toHaveLength(writes); expect(snapshot125(h)).toBe(before); expect(h.toasts).toHaveLength(0);
        expect(h.state[kind === 'photo' ? 'uploadingFoto' : 'uploadingDoc']).toBe(true);
        h.uploads[1].resolve('https://example.test/current'); await current;
        expect(h.state[kind === 'photo' ? 'uploadingFoto' : 'uploadingDoc']).toBe(false);
        expect(h.toasts).toHaveLength(1);
      });
    }
  }

  it('bloqueia dupla submissão síncrona, inclusive durante await onSave', async () => {
    const callback = deferred125<void>(); const ids: number[] = [];
    const h = harness125({ onSave: (id: number) => { ids.push(id); return callback.promise; } }); h.edit('nome', 'Cliente válido');
    const oldProbe = h.probe; const operation = oldProbe.save(); await oldProbe.save();
    expect(h.mutations).toHaveLength(1); h.mutations[0].resolve({ id: 8 }); await flush125();
    expect(ids).toEqual([8]); expect(h.refs.get('busySalvar125')?.current).toBe(true);
    await oldProbe.save(); expect(h.mutations).toHaveLength(1); expect(h.callbacks).toHaveLength(0);
    callback.resolve(); await operation;
    expect(h.callbacks).toEqual([{ kind: 'success' }, { kind: 'close' }]);
  });

  for (const callbackKind of ['onSave', 'onSuccess']) {
    it(`guarda antes/depois de await ${callbackKind}; falha tardia não alcança o próximo modal`, async () => {
      const callback = deferred125<void>(); const calls: number[] = [];
      const h = harness125({ [callbackKind]: () => { calls.push(1); return callback.promise; } }); h.edit('nome', 'Cliente válido');
      const operation = h.probe.save(); h.mutations[0].resolve({ id: 9 }); await flush125();
      expect(calls).toEqual([1]); h.change({ open: false }); h.change({ open: true });
      const writes = h.writes.length; const before = snapshot125(h); const callbacks = [...h.callbacks];
      callback.reject(new Error('late callback failure')); await operation;
      expect(h.writes).toHaveLength(writes); expect(snapshot125(h)).toBe(before);
      expect(h.callbacks).toEqual(callbacks); expect(h.toasts).toHaveLength(0);
    });

    it(`falha de ${callbackKind} após confirmação não libera nova criação nem sugere repetir`, async () => {
      const h = harness125({ [callbackKind]: () => { throw new Error('callback failure'); } }); h.edit('nome', 'Cliente válido');
      const operation = h.probe.save(); h.mutations[0].resolve({ id: 10 }); await operation; h.render();
      expect(h.state.salvamentoConfirmado).toBe(true); expect(h.state.falhaAposSalvar).toBe(true);
      expect(h.state.salvamentoNaoConfirmado).toBe(false); expect(h.state.salvando).toBe(false);
      expect(h.toasts.at(-1)?.text).toContain('Cadastro salvo. Não repita');
      await h.probe.save(); expect(h.mutations).toHaveLength(1);
      expect(h.callbacks.some(c => c.kind === 'close')).toBe(false);
    });
  }

  for (const id of [undefined, null, '11', 0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    it(`create rejeita ID retornado não numérico/positivo/safeinteger ${String(id)}`, async () => {
      const h = harness125(); h.edit('nome', 'Cliente válido'); const operation = h.probe.save();
      h.mutations[0].resolve({ id }); await operation; h.render();
      expect(h.callbacks).toHaveLength(0); expect(h.state.salvamentoConfirmado).toBe(true);
      expect(h.state.falhaAposSalvar).toBe(true); await h.probe.save(); expect(h.mutations).toHaveLength(1);
    });
  }

  it('update sempre notifica o ID capturado e nunca result.id, mesmo se o objeto original mudar', async () => {
    const client = client125(12); const h = harness125({ clienteEditar: client }); h.edit('nome', 'Alterado');
    const operation = h.probe.save(); expect(h.mutations[0].input.id).toBe(12);
    client.id = 99; h.mutations[0].resolve({ id: 999 }); await operation;
    expect(h.callbacks[0]).toEqual({ kind: 'save', id: 12 });
  });

  it('upload de foto também bloqueia salvar imediatamente, antes do rerender', async () => {
    const h = harness125(); h.edit('nome', 'Cliente válido'); const upload = h.probe.photo(photo125);
    await h.probe.save(); expect(h.mutations).toHaveLength(0); expect(h.uploads[0].folder).toBe('clientes/fotos');
    h.uploads[0].resolve('https://example.test/photo'); await upload;
  });

  for (const original of ['JSON inválido', '{}', '[null]', '["url"]', '[{"url":"url","nome":3}]']) {
    it(`edição preserva documentos não interpretáveis ${original} sem enviar [] ou permitir alterar anexos`, async () => {
      const h = harness125({ clienteEditar: client125(13, original) }); h.edit('nome', 'Alterado');
      await h.probe.documents([doc125]); h.probe.remove(0); expect(h.uploads).toHaveLength(0);
      const operation = h.probe.save(); expect(h.mutations[0].input).not.toHaveProperty('documentosUrls');
      h.mutations[0].resolve({}); await operation;
    });
  }

  it('documentos legíveis intocados preservam o JSON exato; alteração deliberada pode enviar []', async () => {
    const original = '[ { "url": "url", "nome": "doc.pdf", "extra": 1 } ]';
    const h = harness125({ clienteEditar: client125(14, original) }); h.edit('nome', 'Alterado');
    const operation = h.probe.save(); expect(h.mutations[0].input).not.toHaveProperty('documentosUrls');
    h.mutations[0].resolve({}); await operation;
    const changed = harness125({ clienteEditar: client125(14, original) }); changed.probe.remove(0); changed.render();
    const update = changed.probe.save(); expect(changed.mutations[0].input.documentosUrls).toBe('[]');
    changed.mutations[0].resolve({}); await update;
  });

  it('lote obsoleto interrompe antes do próximo arquivo e não publica UI após a resposta do primeiro', async () => {
    const h = harness125({ clienteEditar: client125(15) });
    const operation = h.probe.documents([doc125, { ...doc125, name: 'segundo.pdf' }]);
    expect(h.uploads).toHaveLength(1); h.change({ clienteEditar: client125(16) });
    const before = snapshot125(h); const writes = h.writes.length;
    expect(h.uploads[0].valid()).toBe(false); h.uploads[0].resolve('https://example.test/old'); await operation;
    expect(h.uploads).toHaveLength(1); expect(snapshot125(h)).toBe(before); expect(h.writes).toHaveLength(writes);
    expect(h.toasts).toHaveLength(0);
  });

  it('CEP antigo não preenche outra geração e CEP mais recente vence no mesmo modal', async () => {
    const h = harness125({ clienteEditar: client125(17) }); const first = h.probe.cep('01001000');
    h.change({ clienteEditar: client125(18) }); const writes = h.writes.length;
    h.reads[0].resolve({ json: async () => ({ logradouro: 'Rua antiga' }) }); await first;
    expect(h.writes).toHaveLength(writes); expect(h.state.endereco).toBe('');
    const second = h.probe.cep('01001000'); const third = h.probe.cep('02002000');
    h.reads[2].resolve({ json: async () => ({ logradouro: 'Rua atual' }) }); await third;
    h.reads[1].resolve({ json: async () => ({ logradouro: 'Rua superada' }) }); await second;
    expect(h.state.endereco).toBe('Rua atual'); expect(h.state.buscandoCep).toBe(false);
  });
});

describe('uploadFile125 real: FileReader e fetch com Promise rejeitada e guarda imediata', () => {
  function uploadHarness125() {
    const readers: any[] = []; const requests: Deferred125[] = []; let valid = true;
    class Reader125 {
      result: unknown = 'data:image/png;base64,YQ=='; error: Error | null = null;
      onload?: () => Promise<void>; onerror?: () => void; onabort?: () => void;
      constructor() { readers.push(this); }
      readAsDataURL() {}
    }
    const context: any = { exports: {}, Error, FileReader: Reader125,
      fetch: () => { const request = deferred125(); requests.push(request); return request.promise; },
    };
    vm.runInNewContext(transpile125(function125('uploadFile') + '\nexports.upload = uploadFile;'), context);
    return { readers, requests, expire: () => { valid = false; }, start: () => context.exports.upload(photo125, 'clientes/fotos', () => valid) as Promise<string> };
  }

  it('invalidação durante FileReader impede iniciar POST', async () => {
    const h = uploadHarness125(); const result = h.start().then(value => ({ value }), error => ({ error }));
    h.expire(); await h.readers[0].onload(); expect(h.requests).toHaveLength(0);
    expect((await result as any).error).toBeInstanceOf(Error);
  });

  it('exceção em onload rejeita a Promise em vez de deixá-la pendente', async () => {
    const h = uploadHarness125(); const result = h.start().then(value => ({ value }), error => ({ error }));
    h.readers[0].result = null; await h.readers[0].onload();
    expect((await result as any).error).toBeTruthy(); expect(h.requests).toHaveLength(0);
  });

  it('rejeição de fetch é capturada e rejeita upload', async () => {
    const h = uploadHarness125(); const result = h.start().then(value => ({ value }), error => ({ error }));
    const onload = h.readers[0].onload(); h.requests[0].reject(new Error('fetch failure')); await onload;
    expect((await result as any).error.message).toBe('fetch failure');
  });

  it('guarda após await fetch evita ler/publicar resposta de geração expirada', async () => {
    const h = uploadHarness125(); const result = h.start().then(value => ({ value }), error => ({ error }));
    const onload = h.readers[0].onload(); h.expire(); let jsonCalled = false;
    h.requests[0].resolve({ ok: true, json: async () => { jsonCalled = true; return { url: 'url' }; } }); await onload;
    expect(jsonCalled).toBe(false); expect((await result as any).error).toBeTruthy();
  });

  it('guarda após await json impede resolver URL obsoleta', async () => {
    const h = uploadHarness125(); const result = h.start().then(value => ({ value }), error => ({ error }));
    const json = deferred125(); const onload = h.readers[0].onload();
    h.requests[0].resolve({ ok: true, json: () => json.promise }); await flush125(); h.expire(); json.resolve({ url: 'url' }); await onload;
    expect((await result as any).error).toBeTruthy();
  });
});
