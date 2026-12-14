// @vitest-environment node
/** PREPARADO80: não executado pelo autor. Teste portável, sem ROOT/ENV/backend.
 * Lê fontes relativamente a este arquivo; não importa módulos da APP.
 * AST captura SOMENTE opções auth.me/props. QueryClient, namespace/queryKey,
 * QueryObserver, tRPC/httpLink e superjson são reais, com fetch local em memória.
 * Não é composição React/DOM nem certificado de runtime/financeiro/SQL.
 * Contra BASE79 medida, os guards positivos e as inversões devem falhar.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { createTRPCReact, getQueryKey } from '@trpc/react-query';
import { createTRPCUntypedClient, httpLink, TRPCClientError } from '@trpc/client';
import superjson from 'superjson';

const APP = new URL('../../../', import.meta.url);
const OP = 'client/src/components/OperacoesObrigacao51.tsx';
const CAL = 'client/src/components/ManutencaoCalendario.tsx';
const PAGE = 'client/src/pages/EmprestimoDetalhes.tsx';
const RECEIPT = 'client/src/components/RecebimentoValidado.tsx';
const MAIN = 'client/src/main.tsx';
const TRPC = 'client/src/lib/trpc.ts';
const SUCCESSOR = 'client/src/components/ManutencaoSucessor53.tsx';
const forbidden = vi.fn((..._args: unknown[]): never => { throw Error('Fronteira80 proibida: rede/storage/UUID/financeiro'); });
const blocked = () => new Proxy(forbidden, { get: () => forbidden });

beforeEach(() => {
  forbidden.mockClear();
  for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'localStorage', 'sessionStorage', 'window', 'document', 'navigator', 'crypto']) {
    vi.stubGlobal(name, blocked());
  }
});
afterEach(() => {
  try { expect(forbidden).not.toHaveBeenCalled(); }
  finally { vi.unstubAllGlobals(); }
});

// Binding aditivo88: as asserções/hashes80 seguem sobre o original53 preservado.
// O teste loan88.session-recovery fixa os bytes originais e a inversa exata do candidato.
// Binding histórico90: somente trpc.ts também vem do ORIGINAL88 integral existente.
// Hash/initializer80 e corpos auth/policies/realIdentity permanecem exatos; isto NÃO
// certifica o Proxy90 atual. Contraprova separada em parcelasCobertura90.transport.test.ts
// usa namespace/getQueryKey/Provider/clients reais do candidato atual, sem trocar expects80.
const ORIGINAL88 = new URL((process.env.APP88_ORIGINAL_ROOT ?? '/home/ubuntu/cobrapro').replace(/\/$/, '') + '/', 'file:');
function bytes(path: string) { return readFileSync(new URL(path, path === SUCCESSOR || path === TRPC ? ORIGINAL88 : APP)); }
function sha(value: string | Uint8Array) { return createHash('sha256').update(value).digest('hex'); }
function ast(path: string, text = bytes(path).toString('utf8')) {
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true,
    path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  expect((file as ts.SourceFile & { parseDiagnostics?: readonly ts.Diagnostic[] }).parseDiagnostics ?? [], `AST ${path}`).toEqual([]);
  return file;
}
function nodes<T extends ts.Node>(root: ts.Node, predicate: (n: ts.Node) => n is T): T[];
function nodes(root: ts.Node, predicate: (n: ts.Node) => boolean): ts.Node[];
function nodes(root: ts.Node, predicate: (n: ts.Node) => boolean) {
  const found: ts.Node[] = [];
  const visit = (n: ts.Node) => { if (predicate(n)) found.push(n); ts.forEachChild(n, visit); };
  visit(root); return found;
}
function fn(file: ts.SourceFile, name: string) {
  const matches = file.statements.filter((s): s is ts.FunctionDeclaration => ts.isFunctionDeclaration(s) && s.name?.text === name);
  expect(matches, `função real ${name}`).toHaveLength(1);
  return matches[0];
}
function variable(file: ts.SourceFile, name: string) {
  const matches = nodes(file, (n): n is ts.VariableDeclaration => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === name);
  expect(matches, `declaração real ${name}`).toHaveLength(1);
  expect(matches[0].initializer).toBeDefined();
  return matches[0].initializer!;
}
function authObject(file: ts.SourceFile, functionName: string) {
  const calls = nodes(fn(file, functionName), (n): n is ts.CallExpression => ts.isCallExpression(n) && n.expression.getText(file) === 'trpc.auth.me.useQuery');
  expect(calls, `${functionName}: somente observer auth real`).toHaveLength(1);
  expect(calls[0].arguments).toHaveLength(2);
  expect(calls[0].arguments[0].getText(file)).toBe('undefined');
  const options = calls[0].arguments[1];
  expect(ts.isObjectLiteralExpression(options)).toBe(true);
  return options as ts.ObjectLiteralExpression;
}
/** Avalia somente literais de opções e a prop já existente; nenhum corpo APP. */
function literalOptions(object: ts.ObjectLiteralExpression, bindings: Record<string, boolean> = {}) {
  const result: Record<string, boolean | string | number | undefined> = {};
  for (const member of object.properties) {
    if (!ts.isPropertyAssignment(member) || !ts.isIdentifier(member.name)) throw Error('AST80: opção dinâmica/spread não autorizada');
    const name = member.name.text, value = member.initializer;
    if (Object.hasOwn(result, name)) throw Error(`AST80: opção duplicada ${name}`);
    if (value.kind === ts.SyntaxKind.FalseKeyword) result[name] = false;
    else if (value.kind === ts.SyntaxKind.TrueKeyword) result[name] = true;
    else if (ts.isStringLiteral(value)) result[name] = value.text;
    else if (ts.isNumericLiteral(value)) result[name] = Number(value.text);
    else if (ts.isIdentifier(value) && Object.hasOwn(bindings, value.text)) result[name] = bindings[value.text];
    else throw Error(`AST80: expressão fora do recorte ${value.getText()}`);
  }
  return result;
}
function receiptNodes(file: ts.SourceFile) {
  return nodes(fn(file, 'EmprestimoDetalhes'), (n): n is ts.JsxSelfClosingElement => ts.isJsxSelfClosingElement(n) && n.tagName.getText(file) === 'RecebimentoValidado');
}
function receiptPolicy(file: ts.SourceFile, element: ts.JsxSelfClosingElement) {
  expect(element.attributes.properties.every(p => !ts.isJsxSpreadAttribute(p)), 'sem spread que sobrescreva a prop').toBe(true);
  const props = element.attributes.properties.filter((p): p is ts.JsxAttribute => ts.isJsxAttribute(p) && p.name.getText(file) === 'revalidarSessaoAoMontar');
  expect(props, 'prop false explícita no pai, não default do filho').toHaveLength(1);
  const initializer = props[0].initializer;
  expect(initializer && ts.isJsxExpression(initializer)).toBe(true);
  const expression = (initializer as ts.JsxExpression).expression;
  expect(expression?.kind).toBe(ts.SyntaxKind.FalseKeyword);
  return false;
}
function receiptDefault(file: ts.SourceFile) {
  const param = fn(file, 'RecebimentoValidado').parameters[0];
  expect(ts.isObjectBindingPattern(param.name)).toBe(true);
  const entries = (param.name as ts.ObjectBindingPattern).elements.filter(e => ts.isIdentifier(e.name) && e.name.text === 'revalidarSessaoAoMontar');
  expect(entries).toHaveLength(1);
  expect(entries[0].initializer?.kind).toBe(ts.SyntaxKind.TrueKeyword);
}
const inverses = [
  {
    path: OP, before: 'a3696669fa9a1365809f9ecde148f471939b207ad730c1430486c6653ef70966',
    from: '{ retry: false, refetchOnWindowFocus: true, refetchOnMount: false }',
    to: '{ retry: false, refetchOnWindowFocus: true }', count: 1,
  },
  {
    path: CAL, before: '470d016c65f74dde987cffea5a8f8e46fb1b0b2a47537e372609ed97e5df8c9b',
    from: 'const auth = trpc.auth.me.useQuery(undefined, { refetchOnMount: false });',
    to: 'const auth = trpc.auth.me.useQuery(undefined, { refetchOnMount: true });', count: 1,
  },
  {
    path: PAGE, before: 'eadcef93765fe43ec5213f04d87fcb22cfe457a033660f2b341e3ac33f3c7d81',
    from: 'permitirRenovacao revalidarSessaoAoMontar={false} onSuccess={atualizarFinanceiro} />',
    to: 'permitirRenovacao onSuccess={atualizarFinanceiro} />', count: 2,
  },
];
// Inversa86 exata em três regiões; não altera nenhuma inversa/assert/hash anterior.
const sourceError86Inverse = [
  {
    from: "  function conferirLeitura(source: { refetch: () => Promise<Consulta78> }, vigente: () => boolean = () => true, falhaFonte?: 'local35') {",
    to: '  function conferirLeitura(source: { refetch: () => Promise<Consulta78> }, vigente: () => boolean = () => true) {', count: 1,
  },
  {
    from: "      let etapaFonte = false;\n      try {\n        const a = await auth.refetch();\n        if (!atual()) return;\n        if (!consultaPronta78(a) || a.data?.id !== ownerId) throw Error('Leitura não confirmada');\n        const s = await session.refetch();\n        if (!atual()) return;\n        const fresh = sessaoHistorico78.safeParse(s.data);\n        if (!consultaPronta78(s) || !fresh.success || fresh.data.ownerId !== ownerId ||\n          !scope || fresh.data.sessionScope !== scope.sessionScope) throw Error('Leitura não confirmada');\n        if (!atual()) return;\n        etapaFonte = true; // Auth e sessão frescas confirmadas; só a fonte pode falhar localmente.\n        const result = await source.refetch();",
    to: "      try {\n        const a = await auth.refetch();\n        if (!atual()) return;\n        if (!consultaPronta78(a) || a.data?.id !== ownerId) throw Error('Leitura não confirmada');\n        const s = await session.refetch();\n        if (!atual()) return;\n        const fresh = sessaoHistorico78.safeParse(s.data);\n        if (!consultaPronta78(s) || !fresh.success || fresh.data.ownerId !== ownerId ||\n          !scope || fresh.data.sessionScope !== scope.sessionScope) throw Error('Leitura não confirmada');\n        if (!atual()) return;\n        const result = await source.refetch();", count: 1,
  },
  {
    from: "      } catch {\n        if (atual()) {\n          if (falhaFonte === 'local35' && etapaFonte) throw Error('Leitura da fonte não confirmada');\n          setFalhaRetry(geracao);\n        }",
    to: '      } catch {\n        if (atual()) setFalhaRetry(geracao);', count: 1,
  },
];
const parent85 = '9d2e9952887b082383183303d228cf2b7eae0861e768d8b7792acc5941a53f07';
const additive85Inverse = [
  { from: "import { useComprovantes35Ro } from '@/lib/useComprovantes35Ro';\n", to: '', count: 1 },
  { from: "import { Comprovantes35Ro } from '@/components/Comprovantes35Ro';\n", to: '', count: 1 },
  { from: "  const comprovantes35 = useComprovantes35Ro({ contratoId: emprestimoId, clienteId: clienteId79,\n    leitura: leitura78, ficha: ficha78, ativa: aba === 'comprovante' });\n", to: '', count: 1 },
  { from: '            <Comprovantes35Ro controller={comprovantes35} />\n', to: '', count: 1 },
  { from: 'Este seletor admite22/0034; recebimentos35 usam a seção própria abaixo, sem fallback.', to: 'Família35 não possui leitor aprovado neste recorte; sem fallback.', count: 1 },
];
const parent84 = '1910a3bbe7c2a8feec71f4a94828ad358f6c89d48dafeb6d7b1e32a207f0ddf6';
function restored(path: string) {
  const inverse = inverses.find(i => i.path === path)!;
  const buffer = bytes(path), text = buffer.toString('utf8');
  expect(Buffer.from(text, 'utf8').equals(buffer), 'sem normalização de bytes').toBe(true);
  let current = text;
  if (path === PAGE) {
    for (const delta of sourceError86Inverse) {
      expect(current.split(delta.from).length - 1, `ocorrências exatas da inversão86 ${path}`).toBe(delta.count);
      current = current.split(delta.from).join(delta.to);
    }
    expect(sha(current), `SHA256 do parent85 antes da inversão85 ${path}`).toBe(parent85);
    for (const delta of additive85Inverse) {
      expect(current.split(delta.from).length - 1, `ocorrências exatas da inversão aditiva85 ${path}`).toBe(delta.count);
      current = current.split(delta.from).join(delta.to);
    }
    expect(sha(current), `SHA256 do parent84 antes da inversão80 ${path}`).toBe(parent84);
  }
  expect(current.split(inverse.from).length - 1, `ocorrências exatas de inversão ${path}`).toBe(inverse.count);
  const original = current.split(inverse.from).join(inverse.to);
  expect(sha(original), `SHA256 de TODO o original BASE79 ${path}`).toBe(inverse.before);
  return original;
}

/** Inicializador e namespace reais, isolados por AST. Imports e subscrições de
 * main, AppRouter, redirecionamentos, providers e transportes produtivos NÃO são avaliados. */
function expressionReal(expression: ts.Expression, file: ts.SourceFile, bindings: Record<string, unknown>) {
  const output = ts.transpileModule('return (' + expression.getText(file) + ');', {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None }, reportDiagnostics: true,
  });
  expect((output.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error)).toEqual([]);
  return new Function(...Object.keys(bindings), output.outputText)(...Object.values(bindings));
}
function realIdentity() {
  const main = ast(MAIN), namespace = ast(TRPC);
  expect(variable(main, 'queryClient').getText(main)).toBe('new QueryClient()');
  expect(variable(namespace, 'trpc').getText(namespace)).toBe('createTRPCReact<AppRouter>()');
  const queryClient = expressionReal(variable(main, 'queryClient'), main, { QueryClient }) as QueryClient;
  const trpc = expressionReal(variable(namespace, 'trpc'), namespace, { createTRPCReact });
  const queryKey = getQueryKey(trpc.auth.me, undefined, 'query');
  expect(queryKey).toEqual([['auth', 'me'], { type: 'query' }]);
  return { queryClient, queryKey };
}
function policies() {
  const page = ast(PAGE), receipt = ast(RECEIPT);
  const receivers = receiptNodes(page);
  expect(receivers).toHaveLength(2);
  receiptDefault(receipt);
  return [
    { name: 'OperacoesObrigacao51', options: literalOptions(authObject(ast(OP), 'OperacoesObrigacao51')) },
    { name: 'ManutencaoCalendario', options: literalOptions(authObject(ast(CAL), 'ManutencaoCalendario')) },
    ...receivers.map((element, index) => ({
      name: `RecebimentoValidado-${index === 0 ? 'detalhes' : 'footer'}`,
      options: literalOptions(authObject(receipt, 'RecebimentoValidado'), { revalidarSessaoAoMontar: receiptPolicy(page, element) }),
    })),
  ];
}
function memoryTransport() {
  const endpoint = 'https://ficha80.memory.invalid/api/trpc';
  let owner = 17, error = false;
  const seen: string[] = [];
  const fetchMemory: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.origin !== new URL(endpoint).origin || url.pathname !== '/api/trpc/auth.me' ||
      (init?.method ?? 'GET').toUpperCase() !== 'GET' || init?.body != null || url.searchParams.has('batch')) return forbidden(url.href, init);
    seen.push('auth.me');
    return new Response(JSON.stringify(error ? {
      error: superjson.serialize({ message: 'Falha sintética80', code: -32001, data: { code: 'UNAUTHORIZED', httpStatus: 401, path: 'auth.me' } }),
    } : { result: { data: superjson.serialize({ id: owner }) } }), {
      status: error ? 401 : 200, headers: { 'content-type': 'application/json' },
    });
  };
  const client = createTRPCUntypedClient({ links: [httpLink({ url: endpoint, transformer: superjson, fetch: fetchMemory })] });
  return { seen, query: (signal: AbortSignal) => client.query('auth.me', undefined, { signal }), setOwner(value: number) { owner = value; }, setError() { error = true; } };
}
async function ticks() { for (let i = 0; i < 24; i++) await Promise.resolve(); }

// Valores de opções são capturados do AST corrente, nunca corrigidos pelo teste.
describe('Ficha80 — AST local e preservação integral', () => {
  it('somente auth51/46 neutraliza mount; retry/foco explícitos e defaults continuam intactos', () => {
    expect(literalOptions(authObject(ast(OP), 'OperacoesObrigacao51'))).toEqual({ retry: false, refetchOnWindowFocus: true, refetchOnMount: false });
    expect(literalOptions(authObject(ast(CAL), 'ManutencaoCalendario'))).toEqual({ refetchOnMount: false });
    const opBefore = literalOptions(authObject(ast(OP, restored(OP)), 'OperacoesObrigacao51'));
    const calBefore = literalOptions(authObject(ast(CAL, restored(CAL)), 'ManutencaoCalendario'));
    expect(opBefore).toEqual({ retry: false, refetchOnWindowFocus: true });
    expect(calBefore).toEqual({ refetchOnMount: true });
  });
  it('as duas posições reais sob o gating do pai recebem false: detalhes e footer', () => {
    const file = ast(PAGE), parent = fn(file, 'EmprestimoDetalhes'), receivers = receiptNodes(file);
    expect(receivers).toHaveLength(2);
    receivers.forEach(element => expect(receiptPolicy(file, element)).toBe(false));
    const returns = parent.body!.statements.filter(ts.isReturnStatement);
    expect(returns).toHaveLength(1);
    for (const element of receivers) {
      expect(element.getStart(file)).toBeGreaterThan(returns[0].getStart(file));
      expect(element.end).toBeLessThanOrEqual(returns[0].end);
    }
    let details = false, footer = false;
    //135: localizar por vínculo literal, não pela ordem de apresentação.
    const forParcel = (expression: string) => {
      const found = receivers.filter(e => e.attributes.properties.some(p =>
        ts.isJsxAttribute(p) && p.name.getText(file) === 'parcelaId' && p.initializer &&
        ts.isJsxExpression(p.initializer) && p.initializer.expression?.getText(file) === expression));
      expect(found).toHaveLength(1); return found[0];
    };
    for (let n: ts.Node | undefined = forParcel('p.id').parent; n && n !== parent; n = n.parent) {
      if (ts.isBinaryExpression(n) && n.left.getText(file) === "aba === 'detalhes'") details = true;
    }
    for (let n: ts.Node | undefined = forParcel('parcela.id').parent; n && n !== parent; n = n.parent) {
      if (ts.isJsxElement(n) && n.openingElement.attributes.properties.some(p =>
        ts.isJsxAttribute(p) && p.name.getText(file) === 'id' && ts.isStringLiteral(p.initializer!) && p.initializer.text === 'receber-conferir')) footer = true;
    }
    expect(details).toBe(true); expect(footer).toBe(true);
    const original = ast(PAGE, restored(PAGE));
    expect(receiptNodes(original)).toHaveLength(2);
    for (const element of receiptNodes(original)) expect(element.attributes.properties.some(p => ts.isJsxAttribute(p) && p.name.getText(original) === 'revalidarSessaoAoMontar')).toBe(false);
  });
  it.each(inverses)('inversa full-file recupera exatamente BASE79: $path', inverse => {
    restored(inverse.path); // Hash inteiro inclui sessões, abort/owner/scope, guards78/79, handlers e financeiro.
  });
  it.each([
    [RECEIPT, '479d4811db87b825bacd12bdccb73ce0f99703b9b3fca2c79ca8aa8e051bc6e9'],
    [SUCCESSOR, '944a421acfcc39855e6f5640dce63345d38be6d7f8bb8e65cfb05e4e0fd2c91f'],
    [MAIN, 'f23cbe72a06f9f26b1e5599a7faf243bb42aa2e583772a1261ba7d856c14ba6d'],
    [TRPC, 'd883ad43f46eaf73342924feaf5342ce601d04abe1a828076625071931cc0ef3'],
  ])('fora da allowlist, fonte-chave continua byte-idêntica: %s', (path, expected) => {
    expect(sha(bytes(path))).toBe(expected);
    if (path === RECEIPT) receiptDefault(ast(path));
  });
});

describe('Ficha80 — opções capturadas, namespace tRPC e lifecycle TanStack reais', () => {
  it('auth stale de pai real não é reconsultada ao montar/remontar os quatro observers locais', async () => {
    const { queryClient, queryKey } = realIdentity(), transport = memoryTransport();
    const parentOptions = literalOptions(authObject(ast(PAGE), 'useLeituraHistorico78'));
    const queryFn = ({ signal }: { signal: AbortSignal }) => transport.query(signal);
    let stopParent: (() => void) | undefined;
    const children: QueryObserver<any, any, any, any, any>[] = [];
    try {
      await queryClient.fetchQuery({ queryKey, queryFn }); // Cache obtido por transporte real, não setData/flags.
      expect(transport.seen).toEqual(['auth.me']);
      const parent = new QueryObserver(queryClient, { ...parentOptions, queryKey, queryFn });
      stopParent = parent.subscribe(() => undefined);
      expect(parent.options.refetchOnMount).toBe(false);
      expect(parent.getCurrentResult()).toMatchObject({ isFetching: false, isSuccess: true, data: { id: 17 } });
      expect(queryClient.getQueryCache().find({ queryKey, exact: true })!.isStaleByTime(0)).toBe(true);
      for (const policy of policies()) {
        for (let mount = 0; mount < 3; mount++) {
          const observer = new QueryObserver(queryClient, { ...policy.options, queryKey, queryFn });
          children.push(observer);
          const stop = observer.subscribe(() => undefined);
          try {
            await ticks();
            expect(observer.options.refetchOnMount, policy.name).toBe(false);
            expect(observer.shouldFetchOnWindowFocus(), `${policy.name}: foco original ainda habilitado`).toBe(true);
            expect(observer.options.retry, `${policy.name}: retry explícito/default preservado`).toBe(policy.options.retry);
            expect(observer.getCurrentResult()).toMatchObject({ isFetching: false, isSuccess: true, data: { id: 17 } });
            expect(parent.getCurrentResult().isFetching).toBe(false);
            expect(transport.seen, `${policy.name}: mount não consulta auth`).toEqual(['auth.me']);
            expect(queryClient.getQueryCache().getAll()).toHaveLength(1);
          } finally { stop(); observer.destroy(); }
        }
      }
      transport.setOwner(28);
      const renewed = await parent.refetch(); // Refetch explícito original continua funcional.
      expect(renewed).toMatchObject({ isSuccess: true, data: { id: 28 } });
      expect(transport.seen).toEqual(['auth.me', 'auth.me']);
      transport.setError();
      const failed = await parent.refetch();
      expect(failed.isError).toBe(true); expect(failed.error).toBeInstanceOf(TRPCClientError);
      expect((failed.error as TRPCClientError<any>).data).toMatchObject({ code: 'UNAUTHORIZED', httpStatus: 401 });
      expect(transport.seen).toEqual(['auth.me', 'auth.me', 'auth.me']); // Retry false do pai, sem mascarar erro.
    } finally {
      stopParent?.(); children.forEach(observer => observer.destroy()); queryClient.clear();
    }
  });
  it('mount false não desabilita auth inicial ausente nem altera política de foco/retry', async () => {
    for (const policy of policies()) {
      const { queryClient, queryKey } = realIdentity(), transport = memoryTransport();
      const queryFn = ({ signal }: { signal: AbortSignal }) => transport.query(signal);
      const observer = new QueryObserver(queryClient, { ...policy.options, queryKey, queryFn });
      let stop: (() => void) | undefined;
      try {
        const success = new Promise<void>((resolve, reject) => {
          stop = observer.subscribe(result => {
            if (result.isSuccess && !result.isFetching) resolve();
            if (result.isError) reject(result.error);
          });
        });
        await success;
        expect(transport.seen, policy.name).toEqual(['auth.me']);
        expect(observer.getCurrentResult()).toMatchObject({ isSuccess: true, isFetching: false, data: { id: 17 } });
        expect(observer.options.refetchOnMount).toBe(false);
        expect(observer.shouldFetchOnWindowFocus()).toBe(true);
        expect(observer.options.retry).toBe(policy.options.retry);
      } finally { stop?.(); observer.destroy(); queryClient.clear(); }
    }
  });
  it('controle negativo: as três políticas BASE79 recuperadas realmente refazem auth stale no mount', async () => {
    const receipt = ast(RECEIPT); receiptDefault(receipt);
    const originalPolicies = [
      literalOptions(authObject(ast(OP, restored(OP)), 'OperacoesObrigacao51')),
      literalOptions(authObject(ast(CAL, restored(CAL)), 'ManutencaoCalendario')),
      literalOptions(authObject(receipt, 'RecebimentoValidado'), { revalidarSessaoAoMontar: true }),
    ];
    for (const options of originalPolicies) {
      const { queryClient, queryKey } = realIdentity(), transport = memoryTransport();
      const queryFn = ({ signal }: { signal: AbortSignal }) => transport.query(signal);
      let stop: (() => void) | undefined;
      let observer: QueryObserver<any, any, any, any, any> | undefined;
      try {
        await queryClient.fetchQuery({ queryKey, queryFn });
        observer = new QueryObserver(queryClient, { ...options, queryKey, queryFn });
        stop = observer.subscribe(() => undefined);
        expect(observer.getCurrentResult().isFetching, 'controle original inicia fetching real').toBe(true);
        await observer.refetch({ cancelRefetch: false }); // Deduplica a busca já iniciada, sem fabricar outro mount.
        expect(transport.seen).toEqual(['auth.me', 'auth.me']);
        expect(observer.getCurrentResult()).toMatchObject({ isSuccess: true, isFetching: false });
      } finally { stop?.(); observer?.destroy(); queryClient.clear(); }
    }
  });
});
