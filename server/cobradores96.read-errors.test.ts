import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { Script, createContext } from 'node:vm';
import ts from 'typescript';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';

/**
 * Prepared, not executed by preparation. Real application callbacks, not a model.
 * The TS compiler parses the actual cobradoresRouter in the full original and
 * installed candidate. Only its literal list/performance property AST nodes are
 * compiled into an isolated VM with a capture-only procedure builder. Production
 * modules/SDKs/ENV and middleware are never imported. This is NOT E2E and makes
 * no authentication/middleware/authorization-bypass claim. The supplied ctx is a
 * synthetic dependency input; assertions check exact owner predicates at reads.
 */
const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = JSON.parse(readFileSync(new URL('./cobradores96.read-errors.fixture.json', import.meta.url), 'utf8'));
// Harness-only98 binding: undo ONLY the unrelated Clientes callback, retaining
// the actual installed96 callbacks and EVERY original96 expectation unchanged.
const installedSource98 = readFileSync(resolve(root, 'server/routers.ts'), 'utf8');
const fixture98 = JSON.parse(readFileSync(new URL('./clientes98.pagination.fixture.json', import.meta.url), 'utf8'));
if (sha256(installedSource98) !== fixture98.candidate.sha256 || fixture98.regions.length !== 1
  || fixture98.regions[0].procedure !== 'list' || fixture98.original.sha256 !== 'f82ad849fa0ffcbc872c4351193221146e4583a0aeed0c34267f0021d738ae4b'
  || installedSource98.split(fixture98.regions[0].candidate).length !== 2) throw new Error('98 source binding mismatch');
const candidateSource = installedSource98.replace(fixture98.regions[0].candidate, fixture98.regions[0].original);
if (candidateSource !== fixture98.original.fullSource || sha256(candidateSource) !== fixture98.original.sha256) {
  throw new Error('98 inverse is not the exact original97 full source');
}
const originalSource: string = fixture.original.fullSource;
const OWNER: number = fixture.owner;
const INPUT: { mes: number; ano: number } = fixture.input;
const ctx = { user: { id: OWNER } };
const STAGES = ['todos', 'contratos', 'recebido', 'inadimplentes'] as const;
type Stage = typeof STAGES[number];
type ReadName = 'list' | 'performance';
type Envelope = { data?: unknown; error?: unknown };
type Op = { method: string; args: unknown[] };
type Trace = { table: string; ops: Op[]; stage?: Stage };
type Reply = Envelope | Error;
type QueryCallback = (args: { ctx: typeof ctx; input?: typeof INPUT }) => Promise<unknown>;
type CaptureBuilder = {
  input(schema: unknown): CaptureBuilder;
  query(callback: QueryCallback): QueryCallback;
};
type ParsedRouter = {
  source: string;
  ast: ts.SourceFile;
  object: ts.ObjectLiteralExpression;
  properties: Map<string, ts.PropertyAssignment>;
  callbacks: Record<ReadName, ts.ArrowFunction>;
};

function sha256(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}
function parseActualRouter(source: string, filename: string): ParsedRouter {
  const ast = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  // createSourceFile parseDiagnostics is available at runtime (not exposed on SourceFile's public type).
  const diagnostics = (ast as ts.SourceFile & { parseDiagnostics?: readonly ts.Diagnostic[] }).parseDiagnostics ?? [];
  if (diagnostics.length) throw new Error(`${filename}: actual source has TS parse diagnostics`);
  const matches: ts.VariableDeclaration[] = [];
  for (const statement of ast.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.name.text === 'cobradoresRouter') matches.push(declaration);
    }
  }
  if (matches.length !== 1) throw new Error(`${filename}: expected one top-level cobradoresRouter`);
  const initializer = matches[0].initializer;
  if (!initializer || !ts.isCallExpression(initializer) || !ts.isIdentifier(initializer.expression)
    || initializer.expression.text !== 'router' || initializer.arguments.length !== 1
    || !ts.isObjectLiteralExpression(initializer.arguments[0])) throw new Error('Not the real router({...}) declaration');
  const object = initializer.arguments[0];
  const properties = new Map<string, ts.PropertyAssignment>();
  for (const property of object.properties) {
    if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name)) throw new Error('Unexpected router property');
    if (properties.has(property.name.text)) throw new Error('Duplicate procedure');
    properties.set(property.name.text, property);
  }
  const callbacks = {} as Record<ReadName, ts.ArrowFunction>;
  for (const name of ['list', 'performance'] as const) {
    const property = properties.get(name);
    if (!property) throw new Error(`Missing actual ${name}`);
    const call = property.initializer;
    if (!ts.isCallExpression(call) || !ts.isPropertyAccessExpression(call.expression)
      || call.expression.name.text !== 'query' || call.arguments.length !== 1
      || !ts.isArrowFunction(call.arguments[0]) || !call.arguments[0].modifiers?.some(m => m.kind === ts.SyntaxKind.AsyncKeyword)) {
      throw new Error(`${name} is not the actual async query callback`);
    }
    callbacks[name] = call.arguments[0];
  }
  return { source, ast, object, properties, callbacks };
}
const original = parseActualRouter(originalSource, 'original94/server/routers.ts');
const candidate = parseActualRouter(candidateSource, 'candidate02/server/routers.ts');

function nodeText(parsed: ParsedRouter, node: ts.Node): string {
  return parsed.source.slice(node.getStart(parsed.ast), node.end);
}
function replaceCallbacks(parsed: ParsedRouter, replacement: (name: ReadName) => string): string {
  const ranges = (['list', 'performance'] as const).map(name => ({
    name, start: parsed.callbacks[name].getStart(parsed.ast), end: parsed.callbacks[name].end,
  })).sort((a, b) => b.start - a.start);
  let text = parsed.source;
  for (const range of ranges) text = text.slice(0, range.start) + replacement(range.name) + text.slice(range.end);
  return text;
}

type Options = {
  noSupabase?: boolean;
  db?: 'none' | 'valid' | 'reject';
  getDbReject?: boolean;
  rows?: unknown[];
  listReply?: Reply;
  collectors?: unknown[];
  emptySubreads?: boolean;
  fail?: { stage: Stage; reply: Reply; collectorId?: number };
};
function harness(parsed: ParsedRouter, options: Options = {}) {
  const rest: Trace[] = [];
  const dbOps: Op[] = [];
  const events: string[] = [];
  let resetCount = 0;
  let supabaseCount = 0;
  let getDbCount = 0;
  const ownerColumn = Object.freeze({ column: 'koletores.userId' });
  const createdAtColumn = Object.freeze({ column: 'koletores.createdAt' });
  const table = Object.freeze({ table: 'koletores', userId: ownerColumn, createdAt: createdAtColumn });
  const rows = options.rows ?? fixture.listRows;

  function stageOf(trace: Trace): Stage {
    const select = trace.ops.find(op => op.method === 'select')?.args[0];
    if (trace.table === 'koletores' && select === '*') return 'todos';
    if (trace.table === 'contratos' && select === 'valor_principal') return 'contratos';
    if (trace.table === 'parcelas' && select === 'valor_pago') return 'recebido';
    if (trace.table === 'parcelas' && select === 'valor_original') return 'inadimplentes';
    throw new Error('Unexpected in-memory read; no production SDK available');
  }
  function replyFor(trace: Trace): Reply {
    const stage = stageOf(trace);
    trace.stage = stage;
    if (trace.ops.some(op => op.method === 'order')) return options.listReply ?? { data: rows, error: null };
    const collectorId = trace.ops.find(op => op.method === 'eq' && op.args[0] === 'koletor_id')?.args[1];
    const fail = options.fail;
    if (fail && fail.stage === stage && (fail.collectorId === undefined || collectorId === fail.collectorId)) return fail.reply;
    if (stage === 'todos') return { data: options.collectors ?? fixture.collectors, error: null };
    if (options.emptySubreads) return { data: [], error: null };
    const data = fixture.performanceData[String(collectorId)]?.[stage];
    if (!data) throw new Error(`No synthetic ${stage} data for ${String(collectorId)}`);
    return { data, error: null };
  }
  const supabase = Object.freeze({
    from(tableName: string) {
      const trace: Trace = { table: tableName, ops: [] };
      rest.push(trace);
      const chain: Record<string, unknown> = {};
      for (const method of ['select', 'eq', 'order', 'gte', 'lte']) {
        chain[method] = (...args: unknown[]) => { trace.ops.push({ method, args }); return chain; };
      }
      chain.then = (resolveReply: (value: Envelope) => unknown, rejectReply: (reason: unknown) => unknown) => {
        // Each actual awaited fluent chain resolves/rejects via a real thenable.
        return Promise.resolve().then(() => {
          events.push(`rest:${trace.table}`);
          const reply = replyFor(trace);
          if (reply instanceof Error) throw reply;
          return reply;
        }).then(resolveReply, rejectReply);
      };
      return chain;
    },
  });
  function makeDb() {
    const chain: Record<string, unknown> = {};
    for (const method of ['from', 'where', 'orderBy']) {
      chain[method] = (...args: unknown[]) => { dbOps.push({ method, args }); return chain; };
    }
    chain.then = (resolveRows: (value: unknown) => unknown, rejectRows: (reason: unknown) => unknown) => {
      return Promise.resolve().then(() => {
        events.push('drizzle:settled');
        if (options.db === 'reject') throw new Error('synthetic Drizzle rejection');
        return rows;
      }).then(resolveRows, rejectRows);
    };
    return Object.freeze({ select: (...args: unknown[]) => { dbOps.push({ method: 'select', args }); return chain; } });
  }
  const getDb = async () => {
    getDbCount++;
    events.push('getDb');
    if (options.getDbReject) throw new Error('synthetic getDb rejection');
    return options.db === 'valid' || options.db === 'reject' ? makeDb() : null;
  };
  const getSupabaseClientAsync = async () => {
    supabaseCount++;
    events.push('getSupabaseClientAsync');
    return options.noSupabase ? null : supabase;
  };
  const captured: QueryCallback[] = [];
  const protectedProcedure: CaptureBuilder = Object.freeze({
    input(_schema: unknown) { return protectedProcedure; },
    query(callback: QueryCallback) { captured.push(callback); return callback; },
  });
  // Whitelist: no require/import/process/global/environment/production DB module.
  const sandbox = Object.assign(Object.create(null), {
    router: (procedures: Record<string, QueryCallback>) => Object.freeze(procedures),
    protectedProcedure, z, TRPCError, getDb, getSupabaseClientAsync,
    resetDb: () => { resetCount++; events.push('resetDb'); },
    koletores: table,
    eq: (column: unknown, value: unknown) => ({ operator: 'eq', column, value }),
    desc: (column: unknown) => ({ operator: 'desc', column }),
    console: Object.freeze({ warn: (..._args: unknown[]) => { events.push('warn'); } }),
  });
  const selectedProperties = (['list', 'performance'] as const).map(name => nodeText(parsed, parsed.properties.get(name)!));
  const unit = `const cobradoresRouter = router({\n${selectedProperties.join(',\n')}\n});\ncobradoresRouter;`;
  const compiled = ts.transpileModule(unit, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
    fileName: 'actual-cobradores-query-callbacks.ts', reportDiagnostics: true,
  });
  const errors = compiled.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? [];
  if (errors.length) throw new Error('Actual AST callback unit has compiler diagnostics');
  const vm = createContext(sandbox, { codeGeneration: { strings: false, wasm: false } });
  const callbacks = new Script(compiled.outputText, { filename: 'actual-cobradores-query-callbacks.js' })
    .runInContext(vm, { timeout: 1000 }) as Record<ReadName, QueryCallback>;
  if (captured.length !== 2 || callbacks.list !== captured[0] || callbacks.performance !== captured[1]) {
    throw new Error('Not executing callbacks captured from the real AST properties');
  }
  return {
    list: () => callbacks.list({ ctx }),
    performance: () => callbacks.performance({ ctx, input: { ...INPUT } }),
    rest, dbOps, events, ownerColumn, createdAtColumn, table,
    get resetCount() { return resetCount; },
    get supabaseCount() { return supabaseCount; },
    get getDbCount() { return getDbCount; },
  };
}
type Harness = ReturnType<typeof harness>;
function op(method: string, ...args: unknown[]): Op { return { method, args }; }
function assertListRest(h: Harness) {
  expect(h.rest.map(({ table, ops }) => ({ table, ops }))).toEqual([{
    table: 'koletores', ops: [op('select', '*'), op('order', 'createdAt', { ascending: false }), op('eq', 'user_id', OWNER)],
  }]);
}
function assertDbList(h: Harness) {
  expect(h.dbOps).toEqual([
    op('select'), op('from', h.table),
    op('where', { operator: 'eq', column: h.ownerColumn, value: OWNER }),
    op('orderBy', { operator: 'desc', column: h.createdAtColumn }),
  ]);
}
function assertPerformanceReads(h: Harness) {
  const inicio = new Date(INPUT.ano, INPUT.mes - 1, 1).toISOString();
  const fim = new Date(INPUT.ano, INPUT.mes, 0, 23, 59, 59).toISOString();
  const own = op('eq', 'user_id', OWNER);
  expect(h.rest.length).toBeGreaterThan(0);
  for (const trace of h.rest) {
    if (trace.table === 'koletores') {
      expect(trace.ops).toEqual([op('select', '*'), op('eq', 'ativo', true), own]);
      continue;
    }
    const collector = trace.ops.find(x => x.method === 'eq' && x.args[0] === 'koletor_id')?.args[1];
    expect(fixture.collectors.map((k: { id: number }) => k.id)).toContain(collector);
    const selected = trace.ops.find(x => x.method === 'select')?.args[0];
    if (trace.table === 'contratos') {
      expect(trace.ops).toEqual([op('select', 'valor_principal'), op('eq', 'koletor_id', collector), own, op('gte', 'createdAt', inicio), op('lte', 'createdAt', fim)]);
    } else if (selected === 'valor_pago') {
      expect(trace.table).toBe('parcelas');
      expect(trace.ops).toEqual([op('select', 'valor_pago'), op('eq', 'koletor_id', collector), own, op('eq', 'status', 'paga'), op('gte', 'data_pagamento', inicio), op('lte', 'data_pagamento', fim)]);
    } else {
      expect(trace.table).toBe('parcelas');
      expect(trace.ops).toEqual([op('select', 'valor_original'), op('eq', 'koletor_id', collector), own, op('eq', 'status', 'atrasada')]);
    }
    expect(trace.ops.filter(x => x.method === 'eq' && x.args[0] === 'user_id')).toHaveLength(1);
  }
}
async function expectInternal(promise: Promise<unknown>, message: string): Promise<void> {
  // One invocation: do not accidentally execute a read twice through two expectations.
  const outcome = await promise.then(value => ({ ok: true as const, value }), error => ({ ok: false as const, error }));
  expect(outcome.ok).toBe(false);
  if (outcome.ok) throw new Error('Read returned a value rather than rejecting');
  expect(outcome.error).toBeInstanceOf(TRPCError);
  expect(outcome.error.code).toBe('INTERNAL_SERVER_ERROR');
  expect(outcome.error.message).toBe(message);
  expect(outcome.error.message).not.toContain('backend-private');
}
function badReply(kind: 'error' | 'null' | 'malformed' | 'undefined' | 'stale' | 'throw'): Reply {
  if (kind === 'error') return { data: null, error: { message: 'backend-private synthetic database detail' } };
  if (kind === 'null') return { data: null, error: null };
  if (kind === 'malformed') return { data: { wrong: true }, error: null };
  if (kind === 'undefined') return { error: null };
  if (kind === 'stale') return { data: fixture.collectors, error: { message: 'backend-private stale data' } };
  return new Error('synthetic transport rejection');
}

// 33 expanded Vitest cases: 2 doctors + 13 list + 17 performance + 1 characterization.
// The explicit fixture breakdown is the authoritative prepared case count; no test has run in PREP02.
describe('cobradores96: actual AST query callbacks, isolated in-memory dependencies', () => {
  it('doctor: AST source pins, two callback-only inverse, unchanged writers/inputs/financial bytes', () => {
    expect(sha256(originalSource)).toBe(fixture.original.sha256);
    expect(Buffer.byteLength(originalSource)).toBe(fixture.original.bytes);
    expect(sha256(candidateSource)).toBe(fixture.candidate.sha256);
    expect(Buffer.byteLength(candidateSource)).toBe(fixture.candidate.bytes);
    expect(fixture.original.sha256).toBe('c5ef7e3a5bf980b3832120e9e7c115792c0c47143529ecaed00a5fbaeb4ea337');
    expect(fixture.baseHeadInformed).toBe('4dd4218ab08efcdab30bd1cf9aa78e44b5b3d1fd');
    expect([...candidate.properties.keys()]).toEqual(['list', 'me', 'create', 'update', 'delete', 'performance']);
    expect(fixture.regions).toHaveLength(2);
    for (const region of fixture.regions as { procedure: ReadName; original: string; candidate: string }[]) {
      expect(nodeText(original, original.callbacks[region.procedure])).toBe(region.original);
      expect(nodeText(candidate, candidate.callbacks[region.procedure])).toBe(region.candidate);
    }
    expect(replaceCallbacks(candidate, name => nodeText(original, original.callbacks[name]))).toBe(originalSource);
    expect(replaceCallbacks(candidate, name => `<callback:${name}>`)).toBe(replaceCallbacks(original, name => `<callback:${name}>`));
    for (const name of ['me', 'create', 'update', 'delete']) {
      expect(nodeText(candidate, candidate.properties.get(name)!)).toBe(nodeText(original, original.properties.get(name)!));
    }
    for (const name of ['list', 'performance'] as const) {
      const prefix = (parsed: ParsedRouter) => parsed.source.slice(parsed.properties.get(name)!.getStart(parsed.ast), parsed.callbacks[name].getStart(parsed.ast));
      expect(prefix(candidate)).toBe(prefix(original));
    }
    expect(candidateSource).toContain(fixture.financialTailExact);
    expect(originalSource).toContain(fixture.financialTailExact);
    expect(nodeText(candidate, candidate.callbacks.performance)).toContain('Promise.all((todosKoletores ?? []).map(');
    expect(nodeText(candidate, candidate.callbacks.list)).toContain('try { return await db.select()');
    expect(fixture.testPlan.expandedVitestCases).toBe(33);
  });

  it('doctor: actual app registration and HEAD94 active Usuarios UI route/read-state link', () => {
    expect(candidateSource).toContain(fixture.appLink.apiRegistration);
    const app = readFileSync(resolve(root, fixture.appLink.app.path), 'utf8');
    const activePage = readFileSync(resolve(root, fixture.appLink.activePage.path), 'utf8');
    expect(sha256(app)).toBe(fixture.appLink.app.sha256);
    expect(sha256(activePage)).toBe(fixture.appLink.activePage.sha256);
    expect(Buffer.byteLength(app)).toBe(fixture.appLink.app.bytes);
    expect(Buffer.byteLength(activePage)).toBe(fixture.appLink.activePage.bytes);
    expect(app).toContain(fixture.appLink.route);
    expect(app).toContain(fixture.appLink.wrapper);
    expect(app).toContain(fixture.appLink.import);
    for (const snippet of fixture.appLink.activeQuerySnippets) expect(activePage).toContain(snippet);
    // Source-link doctor only, not React/browser/auth execution.
  });

  it.each(['error', 'null', 'undefined', 'malformed', 'stale', 'throw'] as const)('list rejects invalid REST %s rather than empty success', async kind => {
    const h = harness(candidate, { listReply: badReply(kind) });
    if (kind === 'throw') await expect(h.list()).rejects.toThrow('synthetic transport rejection');
    else await expectInternal(h.list(), fixture.messages.list);
    assertListRest(h);
    expect(h.getDbCount).toBe(1);
    expect(h.resetCount).toBe(0);
  });

  it('list rejects absent Supabase rather than returning []', async () => {
    const h = harness(candidate, { noSupabase: true });
    await expectInternal(h.list(), fixture.messages.list);
    expect(h.rest).toHaveLength(0);
    expect(h.supabaseCount).toBe(1);
  });

  it.each(['empty', 'mapped'] as const)('list accepts valid REST %s, exact original/candidate JSON DTO', async mode => {
    const rows = mode === 'empty' ? [] : fixture.listRows;
    const a = harness(original, { rows });
    const b = harness(candidate, { rows });
    const before = await a.list();
    const after = await b.list();
    expect(after).toBe(rows);
    expect(JSON.stringify(after)).toBe(JSON.stringify(before));
    expect(JSON.stringify(after)).toBe(JSON.stringify(rows));
    assertListRest(a); assertListRest(b);
  });

  it('list valid Drizzle result preserves original DTO, exact owner/order and does not call REST', async () => {
    const a = harness(original, { db: 'valid' });
    const b = harness(candidate, { db: 'valid' });
    expect(JSON.stringify(await b.list())).toBe(JSON.stringify(await a.list()));
    expect(b.rest).toHaveLength(0);
    expect(b.supabaseCount).toBe(0);
    expect(b.resetCount).toBe(0);
    assertDbList(a); assertDbList(b);
  });

  it.each(['valid-rest', 'error-rest'] as const)('list actual awaited Drizzle rejection resets and falls back to %s', async mode => {
    const h = harness(candidate, { db: 'reject', ...(mode === 'error-rest' ? { listReply: badReply('error') } : {}) });
    if (mode === 'error-rest') await expectInternal(h.list(), fixture.messages.list);
    else expect(JSON.stringify(await h.list())).toBe(JSON.stringify(fixture.listRows));
    expect(h.resetCount).toBe(1);
    expect(h.supabaseCount).toBe(1);
    assertDbList(h); assertListRest(h);
    expect(h.events).toEqual(['getDb', 'drizzle:settled', 'warn', 'resetDb', 'getSupabaseClientAsync', 'rest:koletores']);
  });

  it('getDb itself rejects unchanged: outside existing try, no invented fallback/reset', async () => {
    for (const parsed of [original, candidate]) {
      const h = harness(parsed, { getDbReject: true });
      await expect(h.list()).rejects.toThrow('synthetic getDb rejection');
      expect(h.getDbCount).toBe(1);
      expect(h.supabaseCount).toBe(0);
      expect(h.resetCount).toBe(0);
      expect(h.rest).toHaveLength(0);
    }
  });

  // 4 stages x 3 invalid envelopes = 12 expanded cases, executing actual callbacks.
  it.each(STAGES.flatMap(stage => (['error', 'null', 'malformed'] as const).map(kind => ({ stage, kind }))))(
    'performance rejects $stage / $kind without partial/zero success', async ({ stage, kind }) => {
      const h = harness(candidate, { fail: { stage, reply: badReply(kind) } });
      await expectInternal(h.performance(), fixture.messages.performance);
      assertPerformanceReads(h);
      expect(h.rest.some(trace => trace.stage === stage)).toBe(true);
      expect(h.getDbCount).toBe(0);
      expect(h.resetCount).toBe(0);
    },
  );

  it('performance rejects absent Supabase before issuing any read', async () => {
    const h = harness(candidate, { noSupabase: true });
    await expectInternal(h.performance(), fixture.messages.performance);
    expect(h.rest).toHaveLength(0);
    expect(h.getDbCount).toBe(0);
  });

  it('performance all four stages reject undefined, stale+error and transport throw (grouped shapes)', async () => {
    for (const stage of STAGES) for (const kind of ['undefined', 'stale', 'throw'] as const) {
      const h = harness(candidate, { fail: { stage, reply: badReply(kind) } });
      if (kind === 'throw') await expect(h.performance()).rejects.toThrow('synthetic transport rejection');
      else await expectInternal(h.performance(), fixture.messages.performance);
      assertPerformanceReads(h);
    }
  });

  it('performance multiple collectors: valid first-collector reads cannot mask second failure at any subread', async () => {
    for (const stage of ['contratos', 'recebido', 'inadimplentes'] as const) {
      const h = harness(candidate, { fail: { stage, collectorId: 8, reply: badReply('error') } });
      await expectInternal(h.performance(), fixture.messages.performance);
      assertPerformanceReads(h);
      expect(h.rest.some(trace => trace.stage === stage && trace.ops.some(x => x.method === 'eq' && x.args[0] === 'koletor_id' && x.args[1] === 8))).toBe(true);
    }
  });

  it('performance valid multiple collectors preserves full original JSON DTO/math including commission, rate and quantities', async () => {
    const a = harness(original);
    const b = harness(candidate);
    const before = await a.performance();
    const after = await b.performance();
    expect(JSON.stringify(after)).toBe(JSON.stringify(before));
    expect(JSON.stringify(after)).toBe(JSON.stringify(fixture.expectedPerformance));
    expect(b.rest).toHaveLength(7);
    assertPerformanceReads(a); assertPerformanceReads(b);
  });

  it('performance valid empty outer array and empty subreads remain exact original successes (grouped)', async () => {
    for (const options of [{ collectors: [] }, { emptySubreads: true }]) {
      const a = harness(original, options);
      const b = harness(candidate, options);
      const before = await a.performance();
      const after = await b.performance();
      expect(JSON.stringify(after)).toBe(JSON.stringify(before));
      if ('collectors' in options) {
        expect(JSON.stringify(after)).toBe('[]');
        expect(b.rest).toHaveLength(1);
      } else {
        const expected = fixture.collectors.map((koletor: unknown) => ({ koletor, qtdContratos: 0, totalEmprestado: 0, totalRecebido: 0, totalInadimplente: 0, qtdInadimplentes: 0, comissao: 0, taxaInadimplencia: 0 }));
        expect(JSON.stringify(after)).toBe(JSON.stringify(expected));
      }
      assertPerformanceReads(a); assertPerformanceReads(b);
    }
  });

  it('characterization PASS: original actual callbacks falsely succeed empty/zero and fail to catch async Drizzle; candidate rejects/falls back', async () => {
    for (const listReply of [{ data: null, error: null }, { error: { message: 'synthetic old failure' } }]) {
      const old = harness(original, { listReply });
      expect(JSON.stringify(await old.list())).toBe('[]');
      await expectInternal(harness(candidate, { listReply }).list(), fixture.messages.list);
      assertListRest(old);
    }
    expect(JSON.stringify(await harness(original, { noSupabase: true }).list())).toBe('[]');
    expect(JSON.stringify(await harness(original, { noSupabase: true }).performance())).toBe('[]');
    const outerOptions: Options = { fail: { stage: 'todos', reply: { data: null, error: { message: 'synthetic old failure' } } } };
    expect(JSON.stringify(await harness(original, outerOptions).performance())).toBe('[]');
    await expectInternal(harness(candidate, outerOptions).performance(), fixture.messages.performance);
    const innerOptions: Options = { collectors: [fixture.collectors[0]], fail: { stage: 'contratos', reply: { data: null, error: { message: 'synthetic old failure' } } } };
    const oldPartial = await harness(original, innerOptions).performance() as { totalEmprestado: number; qtdContratos: number; totalRecebido: number }[];
    expect(oldPartial[0].totalEmprestado).toBe(0);
    expect(oldPartial[0].qtdContratos).toBe(0);
    expect(oldPartial[0].totalRecebido).toBe(100);
    await expectInternal(harness(candidate, innerOptions).performance(), fixture.messages.performance);
    const oldDb = harness(original, { db: 'reject' });
    await expect(oldDb.list()).rejects.toThrow('synthetic Drizzle rejection');
    expect(oldDb.resetCount).toBe(0);
    expect(oldDb.supabaseCount).toBe(0);
    assertDbList(oldDb);
    // Expected original defects are assertions that PASS, not a deliberately RED suite/exit.
  });
});
