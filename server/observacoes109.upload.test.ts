import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/** Real production handler/effect AST, not a React render or a real upload.
 * Network uploadFile, state setters, URL and toast are explicit local doubles.
 * No positional hook indexes, DOM/input discovery, or copied guard logic.
 */
const source = fs.readFileSync(new URL('../client/src/pages/Clientes.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('Clientes.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const modal = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'NovoClienteModal') as ts.FunctionDeclaration;
if (!modal?.body) throw new Error('Missing real modal');
const declarations = new Map<string, ts.VariableDeclaration>();
let effect: ts.Expression | undefined;
const setterNames = new Set<string>();
function visit(node: ts.Node) {
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) declarations.set(node.name.text, node);
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
    if (node.expression.text === 'useEffect' && !effect) effect = node.arguments[0];
    if (node.expression.text.startsWith('set')) setterNames.add(node.expression.text);
  }
  ts.forEachChild(node, visit);
}
visit(modal.body);
const handlers = ['handleFotoChange', 'handleDocumentoUpload'].map(name => {
  const declaration = declarations.get(name);
  if (!declaration) throw new Error('Missing real handler ' + name);
  return 'const ' + declaration.getText(ast) + ';';
});
if (!effect) throw new Error('Missing real effect');
const executable = ts.transpileModule(handlers.join('\n') + '\nconst effect109 = ' + effect.getText(ast) + ';\nexports.probe = { photo: handleFotoChange, documents: handleDocumentoUpload, effect: effect109 };', {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
type File109 = { name: string; type: string; size: number };
type Pending109 = { file: File109; folder: string; resolve: (url: string) => void; reject: (error: Error) => void };
const photo: File109 = { name: 'a.png', type: 'image/png', size: 2 };
const document109: File109 = { name: 'a.pdf', type: 'application/pdf', size: 4 };
function harness109() {
  const state: Record<string, any> = { setUploadNaoConfirmado: false, setDocumentos: [] };
  const pending: Pending109[] = [];
  const toasts: Array<{ kind: string; text: string }> = [];
  const context: Record<string, any> = {
    exports: {}, clienteEditar: undefined, open: true, docDescricao: 'Original description',
    escopoObservacaoUpload109: { current: 0 },
    URL: { createObjectURL: () => 'blob:preview109' },
    t: (text: string) => text,
    toast: { success: (text: string) => toasts.push({ kind: 'success', text }), error: (text: string) => toasts.push({ kind: 'error', text }) },
    uploadFile: (file: File109, folder: string) => new Promise<string>((resolve, reject) => pending.push({ file, folder, resolve, reject })),
  };
  for (const name of setterNames) context[name] = (value: any) => {
    state[name] = typeof value === 'function' ? value(state[name]) : value;
    if (name === 'setDocDescricao') context.docDescricao = state[name];
  };
  vm.runInNewContext(executable, context, { filename: 'Clientes109.real-handlers.vm.js' });
  const probe = context.exports.probe as { photo: (file: File109) => Promise<void>; documents: (files: File109[]) => Promise<void>; effect: () => () => void };
  let cleanup: (() => void) | undefined;
  function change(clienteEditar?: Record<string, any>, open = true) {
    cleanup?.(); context.clienteEditar = clienteEditar; context.open = open;
    cleanup = probe.effect();
  }
  change();
  return { state, pending, toasts, probe, change, unmount: () => { cleanup?.(); cleanup = undefined; } };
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
    expect(h.state.setUploadNaoConfirmado).toBe(false); expect(h.toasts).toEqual([{ kind: 'error', text: 'toast_error.erro_ao_fazer_upload_da_foto' }]);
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
    expect(h.state.setUploadNaoConfirmado).toBe(false); expect(h.state.setUploadingFoto).toBe(false); expect(h.toasts).toHaveLength(1);
  });
});
