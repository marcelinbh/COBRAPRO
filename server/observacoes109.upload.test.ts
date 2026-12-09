import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { clienteCreateInput, clienteUpdateInput, clienteTextoOpcional } from '../shared/clientesInput';

/** Real production body/helper AST, named hooks and both layout effects.
 * Ready auth, forbidden mutations, uploadFile, URL, translation and toast are
 * local doubles. Session/generation guards remain real, not copied or bypassed.
 * Explicit synchronous setters/commits, not ReactDOM/concurrent React or E2E.
 */
const source = fs.readFileSync(new URL('../client/src/pages/Clientes.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('Clientes.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const modal = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'NovoClienteModal') as ts.FunctionDeclaration;
if (!modal?.body) throw new Error('Missing real modal');
const helper = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'interpretarDocumentosCliente125');
if (!helper) throw new Error('Missing real documents helper');
const setterNames = new Map<string, string>();
const statements: string[] = [];
let layoutEffectCount = 0;
for (const statement of modal.body.statements) {
  if (ts.isReturnStatement(statement)) break;
  if (ts.isVariableStatement(statement) && statement.declarationList.declarations.length === 1) {
    const declaration = statement.declarationList.declarations[0];
    const call = declaration.initializer;
    if (call && ts.isCallExpression(call) && ts.isIdentifier(call.expression)
      && ['useState', 'useRef'].includes(call.expression.text)) {
      const binding = declaration.name;
      const key = ts.isArrayBindingPattern(binding) ? binding.elements[0].getText(ast) : binding.getText(ast);
      if (call.expression.text === 'useState' && ts.isArrayBindingPattern(binding)) {
        setterNames.set(key, binding.elements[1].getText(ast));
      }
      statements.push(`const ${binding.getText(ast)} = hooks109.${call.expression.text === 'useState' ? 'state' : 'ref'}(${JSON.stringify(key)}, ${call.arguments.map(a => a.getText(ast)).join(', ')});`);
      continue;
    }
  }
  if (ts.isExpressionStatement(statement) && ts.isCallExpression(statement.expression)
    && ts.isIdentifier(statement.expression.expression) && statement.expression.expression.text === 'useLayoutEffect') layoutEffectCount += 1;
  statements.push(statement.getText(ast));
}
if (layoutEffectCount !== 2) throw new Error('Expected both real layout effects');
const executable = ts.transpileModule(`${helper.getText(ast)}
  exports.render109 = function (${modal.parameters[0].getText(ast)}, hooks109) {
    ${statements.join('\n')}
    return { photo: handleFotoChange, documents: handleDocumentoUpload };
  };`, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
}).outputText;
type File109 = { name: string; type: string; size: number };
type Pending109 = { file: File109; folder: string; valid: () => boolean; resolve: (url: string) => void; reject: (error: Error) => void };
type Effect109 = { callback: () => void | (() => void); deps: unknown[]; cleanup?: () => void };
type Props109 = { clienteEditar?: Record<string, any>; open: boolean };
type Probe109 = { photo: (file: File109) => Promise<void>; documents: (files: File109[]) => Promise<void> };
const photo: File109 = { name: 'a.png', type: 'image/png', size: 2 };
const document109: File109 = { name: 'a.pdf', type: 'application/pdf', size: 4 };
function harness109() {
  // Preserve the original suite's setter-keyed observation API; values still
  // originate in the real named state initializers and effect/handler setters.
  const state: Record<string, any> = {};
  const setters = new Map<string, (value: any) => void>();
  const refs = new Map<string, { current: any }>();
  const pending: Pending109[] = [];
  const toasts: Array<{ kind: string; text: string }> = [];
  let registered: Effect109[] = [];
  let effects: Effect109[] = [];
  let props: Props109 = { open: true };
  let probe: Probe109;
  let mounted = true;
  const auth = { data: { id: 1, openId: 'auth109' }, isLoading: false, isPending: false, isFetching: false, isError: false, isSuccess: true };
  const mutation = { mutateAsync: () => { throw new Error('Mutation outside upload harness109'); } };
  const register = (callback: Effect109['callback'], deps: unknown[]) => { registered.push({ callback, deps }); };
  const context: Record<string, any> = {
    exports: {}, Error, clienteCreateInput, clienteUpdateInput, clienteTextoOpcional,
    useEffect: register, useLayoutEffect: register,
    useTranslation: () => ({ t: (text: string) => text }),
    getInitials: () => 'CL', getAvatarColor: () => 'bg-green-500',
    trpc: { auth: { me: { useQuery: () => auth } }, clientes: {
      create: { useMutation: () => mutation }, update: { useMutation: () => mutation },
    } },
    URL: { createObjectURL: () => 'blob:preview109' },
    toast: { success: (text: string) => toasts.push({ kind: 'success', text }), error: (text: string) => toasts.push({ kind: 'error', text }) },
    uploadFile: (file: File109, folder: string, valid: () => boolean) => new Promise<string>((resolve, reject) => pending.push({ file, folder, valid, resolve, reject })),
  };
  const hooks109 = {
    state: (name: string, initial: any) => {
      const key = setterNames.get(name);
      if (!key) throw new Error('Unknown real state ' + name);
      if (!setters.has(name)) {
        state[key] = typeof initial === 'function' ? initial() : initial;
        setters.set(name, value => { state[key] = typeof value === 'function' ? value(state[key]) : value; });
      }
      return [state[key], setters.get(name)!];
    },
    ref: (name: string, initial: any) => {
      if (!refs.has(name)) refs.set(name, { current: initial });
      return refs.get(name)!;
    },
  };
  vm.runInNewContext(executable, context, { filename: 'Clientes109.real-handlers.vm.js' });
  const renderReal = context.exports.render109;
  function render(next = props) {
    if (!mounted) throw new Error('Cannot render after unmount');
    props = next; registered = []; renderReal(props, hooks109);
    effects = registered.map((candidate, index) => {
      const previous = effects[index];
      const changed = !previous || candidate.deps.length !== previous.deps.length
        || candidate.deps.some((value, i) => !Object.is(value, previous.deps[i]));
      if (!changed) return previous;
      previous?.cleanup?.();
      const cleanup = candidate.callback();
      return { ...candidate, deps: [...candidate.deps], cleanup: typeof cleanup === 'function' ? cleanup : undefined };
    });
    registered = []; probe = renderReal(props, hooks109);
  }
  function change(clienteEditar?: Record<string, any>, open = true) {
    render({ clienteEditar: clienteEditar ? { userId: 1, ...clienteEditar } : undefined, open });
  }
  change();
  // The original fixture represents a user-entered document description.
  setters.get('docDescricao')!('Original description'); render();
  return { state, pending, toasts, get probe() { return probe; }, change,
    unmount: () => { effects.forEach(effect => effect.cleanup?.()); effects = []; mounted = false; } };
}

function expectOwnFailure109(h: ReturnType<typeof harness109>, kind: 'photo' | 'documents') {
  expect(h.state.setUploadNaoConfirmado).toBe(true);
  expect(h.state[kind === 'photo' ? 'setUploadingFoto' : 'setUploadingDoc']).toBe(false);
  expect(h.toasts).toEqual([{ kind: 'error', text: kind === 'photo' ? 'toast_error.erro_ao_fazer_upload_da_foto' : 'toast_error.erro_ao_fazer_upload_dos_documentos' }]);
}

describe('Clientes109 real AST upload observation scope (not ReactDOM/E2E)', () => {
  it('invalid image makes zero uploads and keeps the existing validation toast', async () => {
    const h = harness109(); await h.probe.photo({ name: 'bad.txt', type: 'text/plain', size: 1 });
    expect(h.pending).toHaveLength(0); expect(h.toasts).toEqual([{ kind: 'error', text: 'toast_error.selecione_uma_imagem' }]);
    expect(h.state.setUploadNaoConfirmado).toBe(false);
  });
  it('empty documents make zero uploads and no toast', async () => {
    const h = harness109(); await h.probe.documents([]);
    expect(h.pending).toHaveLength(0); expect(h.toasts).toEqual([]); expect(h.state.setUploadNaoConfirmado).toBe(false);
  });
  it('photo pending preserves busy and original folder and preview', async () => {
    const h = harness109(); const operation = h.probe.photo(photo);
    expect(h.pending).toHaveLength(1); expect(h.pending[0].file).toBe(photo); expect(h.pending[0].folder).toBe('clientes/fotos');
    expect(h.state.setUploadingFoto).toBe(true); expect(h.state.setFotoPreview).toBe('blob:preview109'); expect(h.state.setUploadNaoConfirmado).toBe(false);
    h.pending[0].resolve('https://example.test/photo'); await operation;
    expect(h.state.setUploadingFoto).toBe(false);
  });
  it('photo success publishes exactly the returned URL and existing toast', async () => {
    const h = harness109(); const operation = h.probe.photo(photo); h.pending[0].resolve('https://example.test/photo'); await operation;
    expect(h.state.setFotoUrl).toBe('https://example.test/photo'); expect(h.state.setUploadNaoConfirmado).toBe(false);
    expect(h.toasts).toEqual([{ kind: 'success', text: 'toast_success.foto_carregada' }]);
  });
  it('documents pending preserves busy and original folder', async () => {
    const h = harness109(); const operation = h.probe.documents([document109]);
    expect(h.pending).toHaveLength(1); expect(h.pending[0].file).toBe(document109); expect(h.pending[0].folder).toBe('clientes/documentos');
    expect(h.state.setUploadingDoc).toBe(true); h.pending[0].resolve('https://example.test/doc'); await operation;
    expect(h.state.setUploadingDoc).toBe(false);
  });
  it('document success appends exact metadata and preserves description', async () => {
    const h = harness109(); const operation = h.probe.documents([document109]); h.pending[0].resolve('https://example.test/doc'); await operation;
    expect(h.state.setDocumentos).toHaveLength(1);
    expect(h.state.setDocumentos[0]).toEqual({ url: 'https://example.test/doc', nome: 'a.pdf', tamanho: 4, data: new Date().toLocaleDateString('pt-BR'), descricao: 'Original description' });
    expect(h.state.setDocDescricao).toBe(''); expect(h.state.setUploadNaoConfirmado).toBe(false);
    expect(h.toasts).toEqual([{ kind: 'success', text: '1 documento(s) enviado(s)!' }]);
  });
  it('current photo failure really sets the uncertain flag', async () => {
    const h = harness109(); const operation = h.probe.photo(photo); h.pending[0].reject(new Error('upload unavailable')); await operation;
    expectOwnFailure109(h, 'photo');
  });
  it('current document failure really sets the uncertain flag', async () => {
    const h = harness109(); const operation = h.probe.documents([document109]); h.pending[0].reject(new Error('upload unavailable')); await operation;
    expectOwnFailure109(h, 'documents');
  });
  it('a new modal scope resets a completed old observation', async () => {
    const h = harness109(); const operation = h.probe.photo(photo); h.pending[0].reject(new Error('unavailable')); await operation;
    expect(h.state.setUploadNaoConfirmado).toBe(true); h.change({ id: 2, nome: 'B' }); expect(h.state.setUploadNaoConfirmado).toBe(false);
  });
  it('close and reopen of the same client ignores a late photo observation', async () => {
    const h = harness109(); const client = { id: 1, nome: 'A' }; h.change(client); const operation = h.probe.photo(photo);
    h.change(client, false); h.change(client, true); h.pending[0].reject(new Error('late')); await operation;
    expect(h.state.setUploadNaoConfirmado).toBe(false); expect(h.toasts).toEqual([]);
  });
  it('A to B ignores a late document observation', async () => {
    const h = harness109(); h.change({ id: 1, nome: 'A' }); const operation = h.probe.documents([document109]);
    h.change({ id: 2, nome: 'B' }); h.pending[0].reject(new Error('late')); await operation;
    expect(h.state.setUploadNaoConfirmado).toBe(false); expect(h.state.setDocumentos).toEqual([]);
  });
  it('A to B to A does not reuse the old observation generation', async () => {
    const h = harness109(); const a = { id: 1, nome: 'A' }; h.change(a); const operation = h.probe.photo(photo);
    h.change({ id: 2, nome: 'B' }); h.change(a); h.pending[0].reject(new Error('late')); await operation;
    expect(h.state.setUploadNaoConfirmado).toBe(false);
  });
  it('unmount cleanup ignores a late flag without claiming backend cancellation', async () => {
    const h = harness109(); const operation = h.probe.photo(photo); h.unmount(); h.pending[0].reject(new Error('late')); await operation;
    expect(h.state.setUploadNaoConfirmado).toBe(false); expect(h.state.setUploadingFoto).toBe(true); expect(h.toasts).toHaveLength(0);
  });
});
