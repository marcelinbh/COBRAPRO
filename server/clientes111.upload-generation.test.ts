import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { clienteCreateInput, clienteUpdateInput, clienteTextoOpcional } from '../shared/clientesInput';

/**
 * Executa os handlers/effects e os inicializadores de state/ref reais, extraídos
 * por AST. Hooks locais são nomeados pelas declarações, sem índices posicionais.
 * Auth pronta, mutations proibidas, uploadFile, URL, tradução e toast são doubles;
 * guardas de geração/sessão e helper de documentos permanecem reais. Nenhum ReactDOM, servidor,
 * credencial, fetch, storage, mutation ou import da página é executado.
 * Setters são síncronos e renders/commits são explícitos; não é E2E nem uma
 * simulação do scheduler concorrente do React.
 */
const source111 = fs.readFileSync(new URL('../client/src/pages/Clientes.tsx', import.meta.url), 'utf8');

type File111 = { name: string; type: string; size: number };
type Pending111 = { file: File111; folder: string; valid?: () => boolean; resolve: (url: string) => void; reject: (error: Error) => void };
type Props111 = { clienteEditar?: Record<string, any>; open: boolean };
type Probe111 = { photo: (file: File111) => Promise<void>; documents: (files: File111[]) => Promise<void> };
type Effect111 = { callback: () => void | (() => void); deps: unknown[]; cleanup?: () => void };
type Hooks111 = {
  state: (name: string, initial: any) => [any, (value: any) => void];
  ref: (name: string, initial: any) => { current: any };
};
type Kind111 = 'photo' | 'documents';
type Outcome111 = 'success' | 'failure';
type Transition111 = 'close' | 'close-reopen' | 'A-B' | 'A-B-A' | 'unmount';

function compileBaseline111(source: string) {
  const ast = ts.createSourceFile('Clientes.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const modal = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'NovoClienteModal') as ts.FunctionDeclaration | undefined;
  if (!modal?.body) throw new Error('Missing real NovoClienteModal');
  const hooks: string[] = [];
  const handlers = new Map<string, string>();
  const effects: ts.CallExpression[] = [];
  for (const statement of modal.body.statements) {
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        const call = declaration.initializer;
        if (call && ts.isCallExpression(call) && ts.isIdentifier(call.expression)) {
          const hook = call.expression.text;
          if (hook === 'useState' || hook === 'useRef') {
            const binding = declaration.name;
            const key = ts.isArrayBindingPattern(binding) ? binding.elements[0].getText(ast) : binding.getText(ast);
            // Preserva argumentos reais; só dá um nome estável ao double do hook.
            hooks.push(`const ${binding.getText(ast)} = hooks111.${hook === 'useState' ? 'state' : 'ref'}(${JSON.stringify(key)}, ${call.arguments.map(a => a.getText(ast)).join(', ')});`);
          }
        }
        if (ts.isIdentifier(declaration.name) && ['handleFotoChange', 'handleDocumentoUpload'].includes(declaration.name.text)) {
          handlers.set(declaration.name.text, 'const ' + declaration.getText(ast) + ';');
        }
      }
    }
    if (ts.isExpressionStatement(statement) && ts.isCallExpression(statement.expression)
      && ts.isIdentifier(statement.expression.expression) && statement.expression.expression.text === 'useEffect') {
      effects.push(statement.expression);
    }
  }
  if (effects.length !== 1 || handlers.size !== 2 || hooks.length === 0) throw new Error('Missing real upload handlers/hooks/effect');
  const effect = effects[0];
  const dependencyNode = effect.arguments[1];
  if (!dependencyNode || !ts.isArrayLiteralExpression(dependencyNode)) throw new Error('Missing effect dependencies');
  const dependencies = dependencyNode.elements.map(n => n.getText(ast));
  const code = ts.transpileModule(`exports.render111 = function ({ clienteEditar, open }, hooks111) {
    ${hooks.join('\n')}
    ${effect.getText(ast)};
    ${[...handlers.values()].join('\n')}
    return { photo: handleFotoChange, documents: handleDocumentoUpload };
  };`, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  return { code, dependencies };
}

function compile111(source: string) {
  const ast = ts.createSourceFile('Clientes.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const modal = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'NovoClienteModal') as ts.FunctionDeclaration | undefined;
  const helper = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'interpretarDocumentosCliente125');
  if (!modal?.body || !helper) throw new Error('Missing real modal/documents helper');
  const statements: string[] = [];
  const dependencies: string[][] = [];
  for (const statement of modal.body.statements) {
    if (ts.isReturnStatement(statement)) break;
    if (ts.isVariableStatement(statement) && statement.declarationList.declarations.length === 1) {
      const declaration = statement.declarationList.declarations[0];
      const call = declaration.initializer;
      if (call && ts.isCallExpression(call) && ts.isIdentifier(call.expression)
        && ['useState', 'useRef'].includes(call.expression.text)) {
        const binding = declaration.name;
        const key = ts.isArrayBindingPattern(binding) ? binding.elements[0].getText(ast) : binding.getText(ast);
        statements.push(`const ${binding.getText(ast)} = hooks111.${call.expression.text === 'useState' ? 'state' : 'ref'}(${JSON.stringify(key)}, ${call.arguments.map(a => a.getText(ast)).join(', ')});`);
        continue;
      }
    }
    if (ts.isExpressionStatement(statement) && ts.isCallExpression(statement.expression)
      && ts.isIdentifier(statement.expression.expression) && statement.expression.expression.text === 'useLayoutEffect') {
      const deps = statement.expression.arguments[1];
      if (!deps || !ts.isArrayLiteralExpression(deps)) throw new Error('Missing real layout dependencies');
      dependencies.push(deps.elements.map(n => n.getText(ast)));
    }
    statements.push(statement.getText(ast));
  }
  if (dependencies.length !== 2) throw new Error('Expected both real layout effects');
  const code = ts.transpileModule(`${helper.getText(ast)}
    exports.render111 = function (${modal.parameters[0].getText(ast)}, hooks111) {
      ${statements.join('\n')}
      return { photo: handleFotoChange, documents: handleDocumentoUpload };
    };`, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React } }).outputText;
  return { code, dependencies };
}

const current111 = compile111(source111);
const photo111: File111 = { name: 'old.png', type: 'image/png', size: 2 };
const document111: File111 = { name: 'old.pdf', type: 'application/pdf', size: 4 };
const nextPhoto111: File111 = { name: 'new.png', type: 'image/png', size: 7 };
const nextDocument111: File111 = { name: 'new.pdf', type: 'application/pdf', size: 9 };
function client111(id: number) {
  return {
    id, userId: 1, nome: `Cliente ${id}`, fotoUrl: `https://example.test/saved-photo-${id}`,
    documentosUrls: JSON.stringify([{ url: `https://example.test/saved-doc-${id}`, nome: `saved-${id}.pdf` }]),
  };
}

function harness111(code = current111.code, client = client111(1)) {
  const state: Record<string, any> = {};
  const setters = new Map<string, (value: any) => void>();
  const refs = new Map<string, { current: any }>();
  const writes: Array<{ field: string; value: any }> = [];
  const pending: Pending111[] = [];
  const toasts: Array<{ kind: string; text: string }> = [];
  let registered: Effect111[] = [];
  let effects: Effect111[] = [];
  let mounted = true;
  let props: Props111 = { clienteEditar: client, open: true };
  let probe: Probe111;
  let previewCount = 0;
  const auth = { data: { id: 1, openId: 'auth111' }, isLoading: false, isPending: false, isFetching: false, isError: false, isSuccess: true };
  const mutation = { mutateAsync: () => { throw new Error('Mutation outside upload harness111'); } };
  const register = (callback: Effect111['callback'], deps: unknown[]) => { registered.push({ callback, deps }); };
  const context = {
    exports: {} as { render111?: (props: Props111, hooks: Hooks111) => Probe111 },
    Error, clienteCreateInput, clienteUpdateInput, clienteTextoOpcional,
    useEffect: register, useLayoutEffect: register,
    useTranslation: () => ({ t: (text: string) => text }),
    getInitials: () => 'CL', getAvatarColor: () => 'bg-green-500',
    trpc: { auth: { me: { useQuery: () => auth } }, clientes: {
      create: { useMutation: () => mutation }, update: { useMutation: () => mutation },
    } },
    URL: { createObjectURL: (file: File111) => `blob:preview111/${file.name}/${++previewCount}` },
    t: (text: string) => text,
    toast: {
      success: (text: string) => toasts.push({ kind: 'success', text }),
      error: (text: string) => toasts.push({ kind: 'error', text }),
    },
    uploadFile: (file: File111, folder: string, valid?: () => boolean) => new Promise<string>((resolve, reject) => pending.push({ file, folder, valid, resolve, reject })),
  };
  const hooks111: Hooks111 = {
    state: (name: string, initial: any) => {
      if (!setters.has(name)) {
        state[name] = typeof initial === 'function' ? initial() : initial;
        setters.set(name, (value: any) => {
          state[name] = typeof value === 'function' ? value(state[name]) : value;
          writes.push({ field: name, value: state[name] });
        });
      }
      return [state[name], setters.get(name)!];
    },
    ref: (name: string, initial: any) => {
      if (!refs.has(name)) refs.set(name, { current: initial });
      return refs.get(name)!;
    },
  };
  vm.runInNewContext(code, context, { filename: 'Clientes111.real-hooks-handlers.vm.js' });
  const renderReal = context.exports.render111;
  if (!renderReal) throw new Error('Missing compiled probe');
  function render(next = props) {
    if (!mounted) throw new Error('Cannot render after unmount');
    props = next;
    registered = [];
    renderReal!(props, hooks111);
    if (!registered.length) throw new Error('Real effects not registered');
    effects = registered.map((candidate, index) => {
      const previous = effects[index];
      const changed = !previous || candidate.deps.length !== previous.deps.length
        || candidate.deps.some((value, i) => !Object.is(value, previous.deps[i]));
      if (!changed) return previous;
      previous?.cleanup?.();
      const cleanup = candidate.callback();
      return { ...candidate, deps: [...candidate.deps], cleanup: typeof cleanup === 'function' ? cleanup : undefined };
    });
    // Reflete os setters dos effects nos closures, sem novo commit.
    registered = [];
    probe = renderReal!(props, hooks111);
  }
  render();
  return {
    state, writes, pending, toasts,
    get probe() { return probe; },
    render,
    change: (clienteEditar = props.clienteEditar, open = true) => render({ clienteEditar, open }),
    edit: (name: string, value: any) => {
      const setter = setters.get(name);
      if (!setter) throw new Error('Unknown real state ' + name);
      setter(value); render();
    },
    unmount: () => { effects.forEach(effect => effect.cleanup?.()); effects = []; mounted = false; },
  };
}
type Harness111 = ReturnType<typeof harness111>;
async function expectPending111(h: Harness111, count: number) {
  // Promises de outro realm podem precisar de mais de um job de assimilação.
  // Espera local limitada, sem timers/rede ou operação que fique pendurada.
  for (let tick = 0; tick < 12 && h.pending.length < count; tick += 1) await Promise.resolve();
  expect(h.pending).toHaveLength(count);
}
function start111(h: Harness111, kind: Kind111, next = false) {
  return kind === 'photo'
    ? h.probe.photo(next ? nextPhoto111 : photo111)
    : h.probe.documents([next ? nextDocument111 : document111]);
}
function settle111(pending: Pending111, outcome: Outcome111, url: string) {
  if (outcome === 'success') pending.resolve(url);
  else pending.reject(new Error('local deferred failure111'));
}
function snapshot111(h: Harness111) {
  return JSON.parse(JSON.stringify(h.state));
}
function transition111(h: Harness111, transition: Transition111, a: Record<string, any>, b: Record<string, any>) {
  if (transition === 'close') h.change(a, false);
  else if (transition === 'close-reopen') { h.change(a, false); h.change(a, true); }
  else if (transition === 'A-B') h.change(b);
  else if (transition === 'A-B-A') { h.change(b); h.change(a); }
  else h.unmount();
  return transition !== 'close' && transition !== 'unmount';
}
const busy111 = (kind: Kind111) => kind === 'photo' ? 'uploadingFoto' : 'uploadingDoc';
const error111 = (kind: Kind111) => kind === 'photo' ? 'toast_error.erro_ao_fazer_upload_da_foto' : 'toast_error.erro_ao_fazer_upload_dos_documentos';
const success111 = (kind: Kind111) => kind === 'photo' ? 'toast_success.foto_carregada' : '1 documento(s) enviado(s)!';

/** Snapshot literal mínimo do commit110 4aa094421f4002a5b213932e6bf1950788381137.
 * Inclui cabeçalho/hooks, effect completo e ambos handlers completos sem alterações.
 * SHA256 do Clientes.tsx integral de origem: 81e653630d1064c75c22d71f995b62a05f4547ad3b9fd900483ba7f0ca3ac5ee
 * Evita depender do .git ou do ROOT durante a execução isolada da suite.
 */
const baselineModal111 = [
  "function NovoClienteModal({ open, onClose, onSuccess, clienteEditar }: NovoClienteModalProps) {",
  "  const [aba, setAba] = useState<\"dados\" | \"endereco\" | \"documentos\">(\"dados\");",
  "",
  "  // Dados Pessoais",
  "  const [nome, setNome] = useState(\"\");",
  "  const [cpf, setCpf] = useState(\"\");",
  "  const [cnpj, setCnpj] = useState(\"\");",
  "  const [rg, setRg] = useState(\"\");",
  "  const [email, setEmail] = useState(\"\");",
  "  const [telefone, setTelefone] = useState(\"\");",
  "  const [instagram, setInstagram] = useState(\"\");",
  "  const [facebook, setFacebook] = useState(\"\");",
  "  const [profissao, setProfissao] = useState(\"\");",
  "  const [tipoCliente, setTipoCliente] = useState(\"emprestimo\");",
  "  const [isReferral, setIsReferral] = useState(false);",
  "  const [ativo, setAtivo] = useState(true);",
  "  const [observacoes, setObservacoes] = useState(\"\");",
  "  const [fotoUrl, setFotoUrl] = useState(\"\");",
  "  const [fotoPreview, setFotoPreview] = useState(\"\");",
  "  const [uploadingFoto, setUploadingFoto] = useState(false);",
  "",
  "  // Endereço",
  "  const [cep, setCep] = useState(\"\");",
  "  const [endereco, setEndereco] = useState(\"\");",
  "  const [numero, setNumero] = useState(\"\");",
  "  const [complemento, setComplemento] = useState(\"\");",
  "  const [bairro, setBairro] = useState(\"\");",
  "  const [cidade, setCidade] = useState(\"\");",
  "  const [estado, setEstado] = useState(\"\");",
  "  const [buscandoCep, setBuscandoCep] = useState(false);",
  "",
  "  // Documentos",
  "  const [docDescricao, setDocDescricao] = useState(\"\");",
  "  const [documentos, setDocumentos] = useState<DocumentoSalvo[]>([]);",
  "  const [uploadingDoc, setUploadingDoc] = useState(false);",
  "  const [dragging, setDragging] = useState(false);",
  "  const [uploadNaoConfirmado, setUploadNaoConfirmado] = useState(false);",
  "  const escopoObservacaoUpload109 = useRef(0);",
  "  const fileInputRef = useRef<HTMLInputElement>(null);",
  "  const fotoInputRef = useRef<HTMLInputElement>(null);",
  "",
  "  // Popular campos ao editar",
  "  useEffect(() => {",
  "    escopoObservacaoUpload109.current += 1;",
  "    setUploadNaoConfirmado(false);",
  "    if (clienteEditar) {",
  "      setNome(clienteEditar.nome || \"\");",
  "      setCpf(clienteEditar.cpfCnpj || \"\");",
  "      setCnpj(clienteEditar.cnpj || \"\");",
  "      setRg(clienteEditar.rg || \"\");",
  "      setEmail(clienteEditar.email || \"\");",
  "      setTelefone(clienteEditar.telefone || \"\");",
  "      setInstagram(clienteEditar.instagram || \"\");",
  "      setFacebook(clienteEditar.facebook || \"\");",
  "      setProfissao(clienteEditar.profissao || \"\");",
  "      setTipoCliente(clienteEditar.tipoCliente || \"emprestimo\");",
  "      setIsReferral(clienteEditar.isReferral || false);",
  "      setAtivo(clienteEditar.ativo !== false);",
  "      setObservacoes(clienteEditar.observacoes || \"\");",
  "      setFotoUrl(clienteEditar.fotoUrl || \"\");",
  "      setFotoPreview(clienteEditar.fotoUrl || \"\");",
  "      setCep(clienteEditar.cep || \"\");",
  "      setEndereco(clienteEditar.endereco || \"\");",
  "      setNumero(clienteEditar.numero || \"\");",
  "      setComplemento(clienteEditar.complemento || \"\");",
  "      setBairro(clienteEditar.bairro || \"\");",
  "      setCidade(clienteEditar.cidade || \"\");",
  "      setEstado(clienteEditar.estado || \"\");",
  "      // Documentos",
  "      try {",
  "        const docs = JSON.parse(clienteEditar.documentosUrls || \"[]\");",
  "        setDocumentos(Array.isArray(docs) ? docs : []);",
  "      } catch { setDocumentos([]); }",
  "    } else {",
  "      // Reset",
  "      setNome(\"\"); setCpf(\"\"); setCnpj(\"\"); setRg(\"\"); setEmail(\"\"); setTelefone(\"\");",
  "      setInstagram(\"\"); setFacebook(\"\"); setProfissao(\"\"); setTipoCliente(\"emprestimo\");",
  "      setIsReferral(false); setAtivo(true); setObservacoes(\"\"); setFotoUrl(\"\"); setFotoPreview(\"\");",
  "      setCep(\"\"); setEndereco(\"\"); setNumero(\"\"); setComplemento(\"\"); setBairro(\"\"); setCidade(\"\"); setEstado(\"\");",
  "      setDocumentos([]);",
  "    }",
  "    setAba(\"dados\");",
  "    return () => { escopoObservacaoUpload109.current += 1; };",
  "  }, [clienteEditar, open]);",
  "",
  "  // Upload de foto",
  "  const handleFotoChange = async (file: File) => {",
  "    if (!file.type.startsWith(\"image/\")) { toast.error(t('toast_error.selecione_uma_imagem')); return; }",
  "    const escopoUpload109 = escopoObservacaoUpload109.current;",
  "    setUploadingFoto(true);",
  "    setUploadNaoConfirmado(false);",
  "    try {",
  "      const preview = URL.createObjectURL(file);",
  "      setFotoPreview(preview);",
  "      const url = await uploadFile(file, \"clientes/fotos\");",
  "      setFotoUrl(url);",
  "      toast.success(t('toast_success.foto_carregada'));",
  "    } catch { if (escopoObservacaoUpload109.current === escopoUpload109) setUploadNaoConfirmado(true); toast.error(t('toast_error.erro_ao_fazer_upload_da_foto')); }",
  "    setUploadingFoto(false);",
  "  };",
  "",
  "  // Upload de documentos",
  "  const handleDocumentoUpload = async (files: FileList | File[]) => {",
  "    const fileArr = Array.from(files);",
  "    if (fileArr.length === 0) return;",
  "    const escopoUpload109 = escopoObservacaoUpload109.current;",
  "    setUploadingDoc(true);",
  "    setUploadNaoConfirmado(false);",
  "    try {",
  "      const novos: DocumentoSalvo[] = [];",
  "      for (const file of fileArr) {",
  "        const url = await uploadFile(file, \"clientes/documentos\");",
  "        novos.push({",
  "          url,",
  "          nome: file.name,",
  "          tamanho: file.size,",
  "          data: new Date().toLocaleDateString(\"pt-BR\"),",
  "          descricao: docDescricao || undefined,",
  "        });",
  "      }",
  "      setDocumentos(prev => [...prev, ...novos]);",
  "      setDocDescricao(\"\");",
  "      toast.success(`${novos.length} documento(s) enviado(s)!`);",
  "    } catch { if (escopoObservacaoUpload109.current === escopoUpload109) setUploadNaoConfirmado(true); toast.error(t('toast_error.erro_ao_fazer_upload_dos_documentos')); }",
  "    setUploadingDoc(false);",
  "  };",
  "",
  "}",
].join('\n');

const baseline111 = compileBaseline111(baselineModal111);

describe('Clientes111: callbacks reais de upload por geração (VM/hooks locais)', () => {
  it('usa os dois layout effects reais e mantém o effect exato do baseline congelado', () => {
    expect(current111.dependencies).toEqual([
      ['geracao125'], ['clienteEditar', 'clienteEditar?.id', 'clienteEditar?.userId', 'open', 'numeroAbertura125', 'identidadeAbertura125'],
    ]);
    expect(baseline111.dependencies).toEqual(['clienteEditar', 'open']);
  });

  for (const kind of ['photo', 'documents'] as const) {
    for (const outcome of ['success', 'failure'] as const) {
      it(`reproduz no baseline110: ${kind}/${outcome} antigo contamina cliente B e libera busy novo`, async () => {
        const h = harness111(baseline111.code);
        h.edit('docDescricao', 'Descrição A');
        const old = start111(h, kind);
        h.change(client111(2));
        h.edit('docDescricao', 'Descrição B');
        const current = start111(h, kind, true);
        expect(h.state[busy111(kind)]).toBe(true);
        settle111(h.pending[0], outcome, 'https://example.test/stale111');
        await old;
        // Demonstra o defeito real sem exigir que um teste falhe intencionalmente.
        expect(h.state[busy111(kind)]).toBe(false);
        expect(h.state.uploadNaoConfirmado).toBe(false); // o aviso109 já era protegido
        expect(h.toasts).toEqual([{ kind: outcome === 'success' ? 'success' : 'error', text: outcome === 'success' ? success111(kind) : error111(kind) }]);
        if (outcome === 'success') {
          if (kind === 'photo') expect(h.state.fotoUrl).toBe('https://example.test/stale111');
          else {
            expect(h.state.documentos.map((doc: any) => doc.url)).toEqual(['https://example.test/saved-doc-2', 'https://example.test/stale111']);
            expect(h.state.docDescricao).toBe('');
          }
        }
        h.pending[1].resolve('https://example.test/current111');
        await current;
      });

      for (const transition of ['close', 'close-reopen', 'A-B', 'A-B-A', 'unmount'] as const) {
        it(`${kind}/${outcome} tardio não escreve estado/toast/finally após ${transition}`, async () => {
          const a = client111(1); const b = client111(2);
          const h = harness111(current111.code, a);
          h.edit('docDescricao', 'Descrição A');
          const old = start111(h, kind);
          expect(h.state[busy111(kind)]).toBe(true);
          const hasNewGeneration = transition111(h, transition, a, b);
          let current: Promise<void> | undefined;
          if (transition !== 'unmount') {
            expect(h.state.uploadingFoto).toBe(false);
            expect(h.state.uploadingDoc).toBe(false);
          }
          if (hasNewGeneration) {
            h.edit('docDescricao', 'Descrição nova');
            current = start111(h, kind, true);
            expect(h.state[busy111(kind)]).toBe(true);
          }
          const before = snapshot111(h);
          const writeCount = h.writes.length;
          settle111(h.pending[0], outcome, 'https://example.test/stale111');
          await old;
          expect(h.writes).toHaveLength(writeCount); // inclusive finally e setter redundante
          expect(snapshot111(h)).toEqual(before);
          expect(h.toasts).toEqual([]);
          if (current) {
            expect(h.state[busy111(kind)]).toBe(true);
            h.pending[1].resolve('https://example.test/current111');
            await current;
            expect(h.state[busy111(kind)]).toBe(false);
            expect(h.state.uploadNaoConfirmado).toBe(false);
            expect(h.toasts).toEqual([{ kind: 'success', text: success111(kind) }]);
            if (kind === 'photo') expect(h.state.fotoUrl).toBe('https://example.test/current111');
            else {
              expect(h.state.documentos).toHaveLength(before.documentos.length + 1);
              expect(h.state.documentos.at(-1)).toMatchObject({ url: 'https://example.test/current111', nome: 'new.pdf', descricao: 'Descrição nova' });
              expect(h.state.docDescricao).toBe('');
            }
          }
        });
      }
    }

    it(`${kind}: sucesso normal mantém pasta, arquivo, preview/metadados e toast`, async () => {
      const h = harness111();
      h.edit('docDescricao', 'Descrição original');
      const beforeDocs = [...h.state.documentos];
      const operation = start111(h, kind);
      expect(h.pending).toHaveLength(1);
      expect(h.pending[0].file).toBe(kind === 'photo' ? photo111 : document111);
      expect(h.pending[0].folder).toBe(kind === 'photo' ? 'clientes/fotos' : 'clientes/documentos');
      expect(h.state[busy111(kind)]).toBe(true);
      expect(h.state.uploadNaoConfirmado).toBe(false);
      if (kind === 'photo') expect(h.state.fotoPreview).toBe('blob:preview111/old.png/1');
      // Re-render/aba visual não são troca de geração do cliente/modal.
      h.edit('aba', 'documentos'); h.render();
      h.pending[0].resolve('https://example.test/normal111'); await operation;
      expect(h.state[busy111(kind)]).toBe(false);
      expect(h.toasts).toEqual([{ kind: 'success', text: success111(kind) }]);
      if (kind === 'photo') expect(h.state.fotoUrl).toBe('https://example.test/normal111');
      else {
        expect(h.state.documentos).toEqual([...beforeDocs, {
          url: 'https://example.test/normal111', nome: 'old.pdf', tamanho: 4,
          data: new Date().toLocaleDateString('pt-BR'), descricao: 'Descrição original',
        }]);
        expect(h.state.docDescricao).toBe('');
      }
    });

    it(`${kind}: falha normal avisa, preserva dados e libera busy via finally`, async () => {
      const h = harness111(); h.edit('docDescricao', 'Descrição original');
      const originalUrl = h.state.fotoUrl; const originalDocs = [...h.state.documentos];
      const operation = start111(h, kind);
      h.pending[0].reject(new Error('local failure')); await operation;
      expect(h.state.uploadNaoConfirmado).toBe(true);
      expect(h.state[busy111(kind)]).toBe(false);
      expect(h.state.fotoUrl).toBe(originalUrl); expect(h.state.documentos).toEqual(originalDocs);
      expect(h.state.docDescricao).toBe('Descrição original');
      expect(h.toasts).toEqual([{ kind: 'error', text: error111(kind) }]);
      h.change(client111(2)); expect(h.state.uploadNaoConfirmado).toBe(false);
    });
  }

  it('mantém validação de imagem e lista vazia sem writer/busy', async () => {
    const h = harness111(); const before = h.writes.length;
    await h.probe.photo({ name: 'bad.txt', type: 'text/plain', size: 1 });
    await h.probe.documents([]);
    expect(h.pending).toHaveLength(0); expect(h.writes).toHaveLength(before);
    expect(h.toasts).toEqual([{ kind: 'error', text: 'toast_error.selecione_uma_imagem' }]);
  });

  it('lote normal permanece sequencial, mantém descrição capturada e só publica ao completar', async () => {
    const h = harness111(); h.edit('docDescricao', 'Descrição do lote');
    const beforeDocs = [...h.state.documentos];
    const operation = h.probe.documents([document111, nextDocument111]);
    expect(h.pending).toHaveLength(1);
    h.edit('docDescricao', 'Editada durante envio');
    h.pending[0].resolve('https://example.test/batch-1');
    await expectPending111(h, 2);
    expect(h.pending[1].file).toBe(nextDocument111); expect(h.pending[1].folder).toBe('clientes/documentos');
    expect(h.state.documentos).toEqual(beforeDocs); expect(h.toasts).toEqual([]);
    expect(h.state.uploadingDoc).toBe(true);
    h.pending[1].resolve('https://example.test/batch-2'); await operation;
    expect(h.state.documentos.slice(beforeDocs.length)).toEqual([
      { url: 'https://example.test/batch-1', nome: 'old.pdf', tamanho: 4, data: new Date().toLocaleDateString('pt-BR'), descricao: 'Descrição do lote' },
      { url: 'https://example.test/batch-2', nome: 'new.pdf', tamanho: 9, data: new Date().toLocaleDateString('pt-BR'), descricao: 'Descrição do lote' },
    ]);
    expect(h.state.docDescricao).toBe(''); expect(h.state.uploadingDoc).toBe(false);
    expect(h.toasts).toEqual([{ kind: 'success', text: '2 documento(s) enviado(s)!' }]);
  });

  it('falha parcial do lote atual não publica anexos parcialmente nem muda comportamento histórico', async () => {
    const h = harness111(); const beforeDocs = [...h.state.documentos];
    const operation = h.probe.documents([document111, nextDocument111]);
    h.pending[0].resolve('https://example.test/partial'); await expectPending111(h, 2);
    h.pending[1].reject(new Error('second writer failed')); await operation;
    expect(h.state.documentos).toEqual(beforeDocs); expect(h.state.uploadNaoConfirmado).toBe(true);
    expect(h.state.uploadingDoc).toBe(false);
    expect(h.toasts).toEqual([{ kind: 'error', text: error111('documents') }]);
  });

  for (const outcome of ['success', 'failure'] as const) {
    it(`lote antigo interrompe antes do próximo arquivo após troca, sem UI com ${outcome} do writer pendente`, async () => {
      const h = harness111(); const old = h.probe.documents([document111, nextDocument111]);
      h.change(client111(2)); h.edit('docDescricao', 'Descrição B');
      const before = snapshot111(h); const writeCount = h.writes.length;
      expect(h.pending).toHaveLength(1); expect(h.pending[0].file).toBe(document111);
      expect(h.pending[0].folder).toBe('clientes/documentos'); expect(h.pending[0].valid?.()).toBe(false);
      // Não cancela o writer existente; sua resposta não inicia o próximo arquivo.
      settle111(h.pending[0], outcome, 'https://example.test/old-batch-1'); await old;
      expect(h.pending).toHaveLength(1);
      expect(h.writes).toHaveLength(writeCount); expect(snapshot111(h)).toEqual(before); expect(h.toasts).toEqual([]);
    });
  }

  it('foto e documento da geração antiga não desligam nenhum busy da nova geração', async () => {
    const h = harness111();
    const oldPhoto = start111(h, 'photo'); const oldDocs = start111(h, 'documents');
    h.change(client111(2));
    expect(h.state.uploadingFoto).toBe(false); expect(h.state.uploadingDoc).toBe(false);
    const newPhoto = start111(h, 'photo', true); const newDocs = start111(h, 'documents', true);
    const writeCount = h.writes.length;
    h.pending[0].resolve('https://example.test/stale-photo'); h.pending[1].reject(new Error('stale docs'));
    await Promise.all([oldPhoto, oldDocs]);
    expect(h.writes).toHaveLength(writeCount); expect(h.toasts).toEqual([]);
    expect(h.state.uploadingFoto).toBe(true); expect(h.state.uploadingDoc).toBe(true);
    h.pending[2].resolve('https://example.test/new-photo'); h.pending[3].resolve('https://example.test/new-doc');
    await Promise.all([newPhoto, newDocs]);
    expect(h.state.uploadingFoto).toBe(false); expect(h.state.uploadingDoc).toBe(false);
    expect(h.state.fotoUrl).toBe('https://example.test/new-photo');
    expect(h.state.documentos.at(-1).url).toBe('https://example.test/new-doc'); expect(h.toasts).toHaveLength(2);
  });
});
