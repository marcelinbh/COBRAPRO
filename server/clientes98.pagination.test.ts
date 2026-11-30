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
 * PREPARED, NEVER EXECUTED by private preparation. Parse the real clientesRouter
 * and extract ONLY its actual list property, actual mapper and actual shared
 * search functions. Capture its ONE query callback in an isolated VM; no ROOT
 * application module, SDK, ENV or middleware is imported at runtime.
 *
 * Dependencies are in-memory thenables; ctx is synthetic. This checks predicates
 * at the dependency boundary, NOT authentication/RLS/E2E, a database snapshot,
 * locks, concurrent ABA detection or real SDK/network compatibility.
 */
const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = JSON.parse(readFileSync(new URL('./clientes98.pagination.fixture.json', import.meta.url), 'utf8'));
const candidateSource = readFileSync(resolve(root, 'server/routers.ts'), 'utf8');
const originalSource: string = fixture.original.fullSource;
const helperSource = readFileSync(resolve(root, fixture.helper.path), 'utf8');
const OWNER: number = fixture.owner;
const ctx = { user: { id: OWNER } };
type Input = { ativo?: boolean; busca?: string } | undefined;
type Row = Record<string, any>;
type DTO = { clientes: Row[]; total: number };
type Op = { method: string; args: unknown[] };
type Trace = { table: string; ops: Op[]; page: number };
type QueryCallback = (args: { ctx: typeof ctx; input?: Input }) => Promise<DTO>;
type CaptureBuilder = {
  input(schema: unknown): CaptureBuilder;
  query(callback: QueryCallback): QueryCallback;
};
type Parsed = {
  source: string;
  ast: ts.SourceFile;
  property: ts.PropertyAssignment;
  callback: ts.ArrowFunction;
  mapper: ts.FunctionDeclaration;
  properties: Map<string, ts.PropertyAssignment>;
};
function sha256(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}
function parse(source: string, filename: string): ts.SourceFile {
  const ast = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const diagnostics = (ast as ts.SourceFile & { parseDiagnostics?: readonly ts.Diagnostic[] }).parseDiagnostics ?? [];
  if (diagnostics.length) throw new Error(`${filename}: source has TS parse diagnostics`);
  return ast;
}
function actualFunction(ast: ts.SourceFile, name: string): ts.FunctionDeclaration {
  const matches = ast.statements.filter((s): s is ts.FunctionDeclaration => ts.isFunctionDeclaration(s) && s.name?.text === name);
  if (matches.length !== 1 || !matches[0].body) throw new Error(`Expected one actual function ${name}`);
  return matches[0];
}
function parseActual(source: string, filename: string): Parsed {
  const ast = parse(source, filename);
  const matches: ts.VariableDeclaration[] = [];
  for (const statement of ast.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.name.text === 'clientesRouter') matches.push(declaration);
    }
  }
  if (matches.length !== 1) throw new Error('Expected one top-level real clientesRouter');
  const initializer = matches[0].initializer;
  if (!initializer || !ts.isCallExpression(initializer) || !ts.isIdentifier(initializer.expression)
    || initializer.expression.text !== 'router' || initializer.arguments.length !== 1
    || !ts.isObjectLiteralExpression(initializer.arguments[0])) throw new Error('Not actual router({...})');
  const properties = new Map<string, ts.PropertyAssignment>();
  for (const property of initializer.arguments[0].properties) {
    if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name) || properties.has(property.name.text)) {
      throw new Error('Unexpected/duplicate actual router property');
    }
    properties.set(property.name.text, property);
  }
  const property = properties.get('list');
  if (!property) throw new Error('Missing real list property');
  const call = property.initializer;
  if (!ts.isCallExpression(call) || !ts.isPropertyAccessExpression(call.expression) || call.expression.name.text !== 'query'
    || call.arguments.length !== 1 || !ts.isArrowFunction(call.arguments[0])
    || !call.arguments[0].modifiers?.some(m => m.kind === ts.SyntaxKind.AsyncKeyword)) throw new Error('Not actual async list query');
  return { source, ast, property, callback: call.arguments[0], mapper: actualFunction(ast, 'mapClienteFromRest'), properties };
}
const original = parseActual(originalSource, 'original97/server/routers.ts');
const candidate = parseActual(candidateSource, 'candidate98/server/routers.ts');
const helperAst = parse(helperSource, fixture.helper.path);
const digitFunction = actualFunction(helperAst, 'somenteDigitos');
const searchFunction = actualFunction(helperAst, 'clienteCorrespondeBusca');
function text(parsed: Parsed, node: ts.Node): string {
  return parsed.source.slice(node.getStart(parsed.ast), node.end);
}
function replaceCallback(parsed: Parsed, replacement: string): string {
  return parsed.source.slice(0, parsed.callback.getStart(parsed.ast)) + replacement + parsed.source.slice(parsed.callback.end);
}
function localFunction(node: ts.FunctionDeclaration): string {
  // Use exact real AST text, removing ONLY its declaration-level export token.
  const source = helperSource.slice(node.getStart(helperAst), node.end);
  if (!source.startsWith('export function ')) throw new Error('Unexpected actual shared export declaration');
  return source.slice('export '.length);
}
const actualSearchUnit = `${localFunction(digitFunction)}\n${localFunction(searchFunction)}`;

type Options = {
  rows?: Row[];
  cap?: number;
  noSupabase?: boolean;
  db?: 'none' | 'valid' | 'reject';
  getDbReject?: boolean;
  replies?: Record<number, unknown>;
};
function harness(parsed: Parsed, options: Options = {}) {
  const rest: Trace[] = [];
  const dbOps: Op[] = [];
  const events: string[] = [];
  const rows: Row[] = options.rows ?? fixture.listRows;
  let resetCount = 0;
  let supabaseCount = 0;
  const table = Object.freeze({
    table: 'clientes', userId: Object.freeze({ column: 'clientes.userId' }),
    ativo: Object.freeze({ column: 'clientes.ativo' }), createdAt: Object.freeze({ column: 'clientes.createdAt' }),
  });
  function replyFor(trace: Trace): unknown {
    if (options.replies && Object.prototype.hasOwnProperty.call(options.replies, trace.page)) {
      const reply = options.replies[trace.page];
      if (reply instanceof Error) throw reply;
      return reply;
    }
    // Storage stub: data is already in server order; only eq predicates and range
    // affect synthetic response slicing. There is NO second pagination algorithm.
    const predicates = trace.ops.filter(op => op.method === 'eq');
    const filtered = rows.filter(row => predicates.every(op => row[String(op.args[0])] === op.args[1]));
    const bounds = trace.ops.find(op => op.method === 'range')?.args as number[] | undefined;
    const start = bounds?.[0] ?? 0;
    const requested = bounds ? bounds[1] - bounds[0] + 1 : Infinity;
    const length = Math.min(options.cap ?? 200, requested);
    return { data: filtered.slice(start, start + length), error: null, count: filtered.length };
  }
  const supabase = Object.freeze({
    from(tableName: string) {
      const trace: Trace = { table: tableName, ops: [], page: rest.length };
      rest.push(trace);
      const chain: Record<string, unknown> = {};
      // Deliberately no writers, head requests or fallback alternate SDK methods.
      for (const method of ['select', 'count', 'order', 'eq', 'range']) {
        chain[method] = (...args: unknown[]) => { trace.ops.push({ method, args }); return chain; };
      }
      chain.then = (onValue: (value: unknown) => unknown, onError: (reason: unknown) => unknown) =>
        Promise.resolve().then(() => { events.push(`rest:${trace.page}`); return replyFor(trace); }).then(onValue, onError);
      return chain;
    },
  });
  function makeDb() {
    const chain: Record<string, unknown> = {};
    for (const method of ['from', 'where', 'orderBy']) {
      chain[method] = (...args: unknown[]) => { dbOps.push({ method, args }); return chain; };
    }
    chain.then = (onValue: (value: unknown) => unknown, onError: (reason: unknown) => unknown) =>
      Promise.resolve().then(() => {
        events.push('drizzle:settled');
        if (options.db === 'reject') throw new Error('synthetic Drizzle rejection');
        return rows;
      }).then(onValue, onError);
    return Object.freeze({ select: (...args: unknown[]) => { dbOps.push({ method: 'select', args }); return chain; } });
  }
  const captured: QueryCallback[] = [];
  const protectedProcedure: CaptureBuilder = Object.freeze({
    input(_schema: unknown) { return protectedProcedure; },
    query(callback: QueryCallback) { captured.push(callback); return callback; },
  });
  const sandbox = Object.assign(Object.create(null), {
    protectedProcedure, z, TRPCError,
    router: (procedures: Record<string, QueryCallback>) => Object.freeze(procedures),
    getDb: async () => {
      events.push('getDb');
      if (options.getDbReject) throw new Error('synthetic getDb rejection');
      return options.db === 'valid' || options.db === 'reject' ? makeDb() : null;
    },
    getSupabaseClientAsync: async () => {
      events.push('getSupabaseClientAsync'); supabaseCount++;
      return options.noSupabase ? null : supabase;
    },
    resetDb: () => { events.push('resetDb'); resetCount++; },
    clientes: table,
    eq: (column: unknown, value: unknown) => ({ operator: 'eq', column, value }),
    and: (...conditions: unknown[]) => ({ operator: 'and', conditions }),
    desc: (column: unknown) => ({ operator: 'desc', column }),
    console: Object.freeze({ warn: (..._args: unknown[]) => { events.push('warn'); } }),
  });
  const unit = `${actualSearchUnit}\n${text(parsed, parsed.mapper)}\nconst clientesRouter = router({\n${text(parsed, parsed.property)}\n});\nclientesRouter;`;
  const compiled = ts.transpileModule(unit, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
    fileName: 'actual-clientes98-list-unit.ts', reportDiagnostics: true,
  });
  if (compiled.diagnostics?.some(d => d.category === ts.DiagnosticCategory.Error)) throw new Error('Actual AST unit compiler diagnostics');
  const vm = createContext(sandbox, { codeGeneration: { strings: false, wasm: false } });
  const callbacks = new Script(compiled.outputText, { filename: 'actual-clientes98-list-unit.js' })
    .runInContext(vm, { timeout: 1000 }) as { list: QueryCallback };
  if (captured.length !== 1 || captured[0] !== callbacks.list) throw new Error('Expected ONE actual captured list callback');
  return {
    list: (input?: Input) => callbacks.list({ ctx, input }), rest, dbOps, events, table,
    get resetCount() { return resetCount; }, get supabaseCount() { return supabaseCount; },
  };
}
type Harness = ReturnType<typeof harness>;
const op = (method: string, ...args: unknown[]): Op => ({ method, args });
function assertPages(h: Harness, starts: number[], ativo?: boolean): void {
  expect(h.rest).toHaveLength(starts.length);
  h.rest.forEach((trace, i) => {
    expect(trace.table).toBe('clientes');
    expect(trace.ops).toEqual([
      op('select', '*', { count: 'exact' }),
      op('order', 'createdAt', { ascending: false }), op('order', 'id', { ascending: false }),
      op('eq', 'user_id', OWNER), ...(ativo === undefined ? [] : [op('eq', 'ativo', ativo)]),
      op('range', starts[i], starts[i] + 199),
    ]);
  });
}
function assertOriginal(h: Harness, ativo?: boolean): void {
  expect(h.rest.map(({ table, ops }) => ({ table, ops }))).toEqual([{
    table: 'clientes', ops: [op('select', '*'), op('order', 'createdAt', { ascending: false }), op('eq', 'user_id', OWNER),
      ...(ativo === undefined ? [] : [op('eq', 'ativo', ativo)])],
  }]);
}
function assertDb(h: Harness, ativo?: boolean): void {
  expect(h.dbOps).toEqual([
    op('select'), op('from', h.table), op('where', { operator: 'and', conditions: [
      { operator: 'eq', column: h.table.userId, value: OWNER },
      ativo === undefined ? undefined : { operator: 'eq', column: h.table.ativo, value: ativo },
    ] }), op('orderBy', { operator: 'desc', column: h.table.createdAt }),
  ]);
}
async function expectInternal(promise: Promise<unknown>, message: string = fixture.messages.list): Promise<void> {
  const outcome = await promise.then(value => ({ ok: true as const, value }), error => ({ ok: false as const, error }));
  expect(outcome.ok).toBe(false);
  if (outcome.ok) throw new Error('Unexpected success (partial/empty result)');
  expect(outcome.error).toBeInstanceOf(TRPCError);
  expect(outcome.error.code).toBe('INTERNAL_SERVER_ERROR');
  expect(outcome.error.message).toBe(message);
  expect(outcome.error.message).not.toContain('backend-private');
}
const json = (value: unknown) => JSON.stringify(value);
function generatedRows(size: number, sameTimestamp = false): Row[] {
  return Array.from({ length: size }, (_, index) => ({
    id: size - index, user_id: OWNER, ativo: true, nome: `Cliente ${size - index}`,
    createdAt: sameTimestamp ? '2026-11-30T12:00:00.000Z' : new Date(Date.UTC(2026, 10, 30, 12, 0, size - index)).toISOString(),
  }));
}
const INVALID_COUNTS = [
  ['absent', undefined], ['null', null], ['negative', -1], ['fractional', 1.5],
  ['string', '5'], ['NaN', NaN], ['infinity', Infinity], ['unsafe', Number.MAX_SAFE_INTEGER + 1],
] as const;
const INVALID_ENVELOPES: readonly [string, unknown][] = [
  ['error-with-data', { data: fixture.listRows, error: { message: 'backend-private stale rows' }, count: 5 }],
  ['data-null', { data: null, error: null, count: 0 }],
  ['data-absent', { error: null, count: 0 }],
  ['data-object', { data: { wrong: true }, error: null, count: 0 }],
  ['envelope-null', null], ['envelope-undefined', undefined],
];

// Counts in the fixture/manifest are PREPARED case counts, never PASS claims.
describe('clientes98: one REAL list callback + mapper + real AST search functions', () => {
  it('doctor: one callback inverse reconstructs full original97; EVERY outside byte including 96 callbacks unchanged', () => {
    expect(sha256(originalSource)).toBe(fixture.original.sha256);
    expect(Buffer.byteLength(originalSource)).toBe(fixture.original.bytes);
    expect(fixture.original.sha256).toBe('f82ad849fa0ffcbc872c4351193221146e4583a0aeed0c34267f0021d738ae4b');
    expect(fixture.baseHeadInformed).toBe('be4b1ac395f6ddc2b4894771c23f47a4c8a2272c');
    expect(sha256(candidateSource)).toBe(fixture.candidate.sha256);
    expect(Buffer.byteLength(candidateSource)).toBe(fixture.candidate.bytes);
    expect(fixture.regions).toHaveLength(1);
    expect(fixture.regions[0].procedure).toBe('list');
    expect(text(original, original.callback)).toBe(fixture.regions[0].original);
    expect(text(candidate, candidate.callback)).toBe(fixture.regions[0].candidate);
    expect(candidateSource.split(fixture.regions[0].candidate)).toHaveLength(2);
    expect(originalSource.split(fixture.regions[0].original)).toHaveLength(2);
    expect(replaceCallback(candidate, text(original, original.callback))).toBe(originalSource);
    expect(replaceCallback(candidate, '<callback:list>')).toBe(replaceCallback(original, '<callback:list>'));
    expect(text(candidate, candidate.mapper)).toBe(text(original, original.mapper));
    expect([...candidate.properties.keys()]).toEqual([...original.properties.keys()]);
    for (const [name, property] of candidate.properties) {
      if (name !== 'list') expect(text(candidate, property)).toBe(text(original, original.properties.get(name)!));
    }
    const prefix = (p: Parsed) => p.source.slice(p.property.getStart(p.ast), p.callback.getStart(p.ast));
    expect(prefix(candidate)).toBe(prefix(original));
    for (const p of [original, candidate]) {
      expect(text(p, p.callback)).toContain(fixture.unchangedDrizzlePrefix);
      expect(text(p, p.callback)).toContain(fixture.unchangedMappingSearchDtoTail);
    }
    expect(sha256(helperSource)).toBe(fixture.helper.sha256);
    expect(Buffer.byteLength(helperSource)).toBe(fixture.helper.bytes);
    expect(helperSource).toBe(fixture.helper.fullSource);
    expect(candidateSource).toContain(fixture.apiRegistration);
    // Full-source outside equality also preserves imports, writers, financial/UI
    // linkage and both 96 callbacks. No obsolete 96 full-file doctor is modified.
  });

  it('valid five legacy rows: exact original JSON DTO, mapping precedence and no normalization', async () => {
    const a = harness(original);
    const b = harness(candidate);
    const before = await a.list(); const after = await b.list();
    expect(json(after)).toBe(json(before));
    expect(after.total).toBe(5);
    expect(Object.keys(after)).toEqual(['clientes', 'total']);
    expect(after.clientes[0].cpfCnpj).toBe('123.456.789-09');
    expect(after.clientes[1].cpfCnpj).toBe('camel-preservado');
    expect(after.clientes[1].fotoUrl).toBe('');
    expect(after.clientes[1].isReferral).toBe(false);
    expect(after.clientes[2].fotoUrl).toBe('fallback.png');
    expect(after.clientes[4].createdAt).toBe(after.clientes[4].created_at);
    assertOriginal(a); assertPages(b, [0]);
  });

  it.each([200, 500])('reads complete %i rows, exact 200-page offsets and original valid full-DTO equivalence', async size => {
    const rows = generatedRows(size);
    const a = harness(original, { rows, cap: size });
    const b = harness(candidate, { rows });
    const before = await a.list(); const after = await b.list();
    expect(json(after)).toBe(json(before));
    expect(after.total).toBe(size);
    expect(after.clientes.map(r => r.id)).toEqual(rows.map(r => r.id));
    assertPages(b, size === 200 ? [0] : [0, 200, 400]); assertOriginal(a);
  });

  it.each([500, 523])('server cap 50: complete %i rows including last partial, advance actual rows not requested 200', async size => {
    const rows = generatedRows(size);
    const h = harness(candidate, { rows, cap: 50 });
    const result = await h.list();
    expect(result.total).toBe(size);
    expect(result.clientes.map(r => r.id)).toEqual(rows.map(r => r.id));
    assertPages(h, Array.from({ length: Math.ceil(size / 50) }, (_, i) => i * 50));
  });

  it('count 0 with valid empty array is success with one read, exact original DTO', async () => {
    const a = harness(original, { rows: [] }); const b = harness(candidate, { rows: [] });
    expect(json(await b.list())).toBe(json(await a.list()));
    expect(json(await harness(candidate, { rows: [] }).list())).toBe('{"clientes":[],"total":0}');
    assertPages(b, [0]); assertOriginal(a);
  });

  it.each([undefined, true, false])('owner and optional ativo=%s in EVERY read and same filtered exact count, not global total', async ativo => {
    const own = generatedRows(503).map((row, i) => ({ ...row, ativo: i % 2 === 0 }));
    const other = generatedRows(97).map(row => ({ ...row, user_id: OWNER + 1, id: row.id + 1000 }));
    const rows = [...own, ...other];
    const expected = own.filter(row => ativo === undefined || row.ativo === ativo);
    const h = harness(candidate, { rows, cap: 50 });
    const result = await h.list(ativo === undefined ? undefined : { ativo });
    expect(result.total).toBe(expected.length);
    expect(result.clientes.map(r => r.id)).toEqual(expected.map(r => r.id));
    assertPages(h, Array.from({ length: Math.ceil(expected.length / 50) }, (_, i) => i * 50), ativo);
  });

  it('deterministic createdAt DESC / id DESC ties across page boundary (REST tie deliberate, Drizzle unchanged)', async () => {
    const rows = generatedRows(501, true);
    const h = harness(candidate, { rows });
    const result = await h.list();
    expect(result.clientes.map(r => r.id)).toEqual(rows.map(r => r.id));
    assertPages(h, [0, 200, 400]);
  });

  it('timestamp order compares instants/timezone and sub-ms precision, not truncated milliseconds or raw text', async () => {
    const rows = [
      { id: 1, user_id: OWNER, ativo: true, createdAt: '2026-11-30T10:00:00.000002-03:00' },
      { id: 9, user_id: OWNER, ativo: true, createdAt: '2026-11-30T13:00:00.000001Z' },
      { id: 5, user_id: OWNER, ativo: true, createdAt: '2026-11-30T13:00:00.000000Z' },
    ];
    const h = harness(candidate, { rows, cap: 1 });
    const result = await h.list();
    expect(result.clientes.map(r => r.id)).toEqual([1, 9, 5]);
    assertPages(h, [0, 1, 2]);
  });

  it.each(['nome', 'documento', 'telefone'])('real shared search %s finds beyond first batch AFTER full mapping and returns total AFTER filter', async field => {
    const rows = generatedRows(523);
    rows[510] = { ...rows[510], nome: 'Maria Fora do Lote', cpf_cnpj: '123.456.789-09', telefone: '(11) 98765-4321' };
    const busca = field === 'nome' ? 'maria fora' : field === 'documento' ? '12345678909' : '11987654321';
    const a = harness(original, { rows, cap: rows.length });
    const b = harness(candidate, { rows });
    const before = await a.list({ busca }); const after = await b.list({ busca });
    expect(json(after)).toBe(json(before));
    expect(after.total).toBe(1); expect(after.clientes[0].id).toBe(rows[510].id);
    expect(after.clientes[0].cpfCnpj).toBe('123.456.789-09');
    assertPages(b, [0, 200, 400]);
  });

  it('real search preserves textual/numeric semantics and zero matches does not stop collection', async () => {
    const rows = generatedRows(501);
    rows[450] = { ...rows[450], nome: 'Pessoa Maria 1', telefone: '5511999999999' };
    const h = harness(candidate, { rows });
    const noMatch = await h.list({ busca: 'Maria 5511' });
    expect(noMatch.total).toBe(0); expect(noMatch.clientes).toHaveLength(0);
    assertPages(h, [0, 200, 400]);
    const exact = await harness(candidate, { rows }).list({ busca: 'maria 1' });
    expect(exact.total).toBe(1); expect(exact.clientes[0].id).toBe(rows[450].id);
  });

  it.each(INVALID_ENVELOPES)('rejects invalid REST %s, not false [] or partial success', async (_name, reply) => {
    const h = harness(candidate, { replies: { 0: reply } });
    await expectInternal(h.list()); assertPages(h, [0]);
  });

  it.each(INVALID_COUNTS)('rejects count %s, even with valid array; no repeat loop', async (_name, count) => {
    const h = harness(candidate, { replies: { 0: { data: fixture.listRows, error: null, count } } });
    await expectInternal(h.list()); assertPages(h, [0]);
  });

  it('rejects absent SDK before any read, preserving existing generic unavailable message', async () => {
    const h = harness(candidate, { noSupabase: true });
    await expectInternal(h.list(), fixture.messages.noSupabase);
    expect(h.rest).toHaveLength(0); expect(h.supabaseCount).toBe(1);
  });

  it.each(['error', 'null', 'nonarray', 'missing-count', 'throw', 'null-envelope'])('later page %s rejects whole query even when search already matched earlier rows', async kind => {
    const rows = generatedRows(501);
    let reply: unknown;
    if (kind === 'error') reply = { data: rows.slice(200, 400), error: { message: 'backend-private' }, count: 501 };
    else if (kind === 'null') reply = { data: null, error: null, count: 501 };
    else if (kind === 'nonarray') reply = { data: {}, error: null, count: 501 };
    else if (kind === 'missing-count') reply = { data: rows.slice(200, 400), error: null };
    else if (kind === 'throw') reply = new Error('backend-private transport');
    else reply = null;
    const h = harness(candidate, { rows, replies: { 1: reply } });
    await expectInternal(h.list({ busca: 'Cliente 501' })); assertPages(h, [0, 200]);
  });

  it.each(['increase', 'decrease'])('count %s on later page fails coherence guard, no snapshot assertion', async mode => {
    const rows = generatedRows(501);
    const count = mode === 'increase' ? 502 : 500;
    const h = harness(candidate, { rows, replies: { 1: { data: rows.slice(200, 400), error: null, count } } });
    await expectInternal(h.list()); assertPages(h, [0, 200]);
  });

  it.each(['first', 'later'])('empty page %s before initial count is complete rejects, not early success', async location => {
    const rows = generatedRows(501); const page = location === 'first' ? 0 : 1;
    const h = harness(candidate, { rows, replies: { [page]: { data: [], error: null, count: 501 } } });
    await expectInternal(h.list()); assertPages(h, page === 0 ? [0] : [0, 200]);
  });

  it.each(['count-zero-data', 'over-count', 'oversized-page'])('rejects incoherent %s envelope before mapping/search', async mode => {
    const rows = generatedRows(201);
    const data = mode === 'count-zero-data' ? rows.slice(0, 1) : mode === 'over-count' ? rows.slice(0, 5) : rows;
    const count = mode === 'count-zero-data' ? 0 : mode === 'over-count' ? 4 : 201;
    const h = harness(candidate, { replies: { 0: { data, error: null, count } } });
    await expectInternal(h.list()); assertPages(h, [0]);
  });

  it.each(['same-page', 'repeat-page', 'overlap-page'])('duplicate IDs %s fail without successful partial result or loop', async mode => {
    const rows = generatedRows(501);
    const page = mode === 'same-page' ? 0 : 1;
    const data = mode === 'same-page' ? [rows[0], rows[0]] : mode === 'repeat-page' ? rows.slice(0, 200) : [rows[199], ...rows.slice(200, 399)];
    const h = harness(candidate, { rows, replies: { [page]: { data, error: null, count: 501 } } });
    await expectInternal(h.list()); assertPages(h, page === 0 ? [0] : [0, 200]);
  });

  it.each(['same-page-date', 'boundary-date', 'same-page-id', 'boundary-id', 'sub-ms-date'])('disorder %s fails rather than local sort hiding incoherent pages', async mode => {
    const rows = generatedRows(501, mode.includes('id'));
    const page = mode.startsWith('boundary') ? 1 : 0;
    const data = rows.slice(page * 200, page * 200 + 200).map(row => ({ ...row }));
    if (mode === 'same-page-date') data[1].createdAt = new Date(Date.parse(rows[0].createdAt) + 1000).toISOString();
    if (mode === 'boundary-date') data[0].createdAt = new Date(Date.parse(rows[199].createdAt) + 1000).toISOString();
    if (mode === 'same-page-id') data[1].id = 9000;
    if (mode === 'boundary-id') data[0].id = 9000;
    if (mode === 'sub-ms-date') {
      data[0].createdAt = '2026-11-30T12:00:00.000001Z';
      data[1].createdAt = '2026-11-30T12:00:00.000002Z';
    }
    const h = harness(candidate, { rows, replies: { [page]: { data, error: null, count: 501 } } });
    await expectInternal(h.list()); assertPages(h, page === 0 ? [0] : [0, 200]);
  });

  it.each(['null-row', 'string-id', 'fractional-id', 'zero-id', 'unsafe-id', 'wrong-owner', 'wrong-ativo', 'invalid-date'])('narrow pagination guard %s, not universal legacy validation', async kind => {
    let row: Row | null = { ...fixture.listRows[0] };
    if (kind === 'null-row') row = null;
    else if (kind === 'string-id') row.id = '5';
    else if (kind === 'fractional-id') row.id = 5.5;
    else if (kind === 'zero-id') row.id = 0;
    else if (kind === 'unsafe-id') row.id = Number.MAX_SAFE_INTEGER + 1;
    else if (kind === 'wrong-owner') row.user_id = OWNER + 1;
    else if (kind === 'wrong-ativo') row.ativo = false;
    else row.createdAt = 'not-a-date';
    const h = harness(candidate, { replies: { 0: { data: [row], error: null, count: 1 } } });
    await expectInternal(h.list({ ativo: true })); assertPages(h, [0], true);
  });

  it.each([20000, 20001])('bounded 100 reads: %i rows complete at boundary or reject whole read; no initial whole-account count blocker', async size => {
    const rows = generatedRows(size);
    const h = harness(candidate, { rows });
    if (size === 20000) {
      const result = await h.list(); expect(result.total).toBe(size);
      expect(result.clientes[0].id).toBe(size); expect(result.clientes[size - 1].id).toBe(1);
    } else await expectInternal(h.list());
    assertPages(h, Array.from({ length: 100 }, (_, i) => i * 200));
  });

  it.each([5000, 5001])('cap 50 still honors finite 100 reads at %i rows (actual progress, not a claimed 20k guarantee)', async size => {
    const h = harness(candidate, { rows: generatedRows(size), cap: 50 });
    if (size === 5000) expect((await h.list()).total).toBe(size);
    else await expectInternal(h.list());
    assertPages(h, Array.from({ length: 100 }, (_, i) => i * 50));
  });

  it.each(['valid', 'empty'])('Drizzle %s pass-through is exact original DTO and predicates with no REST fallback', async mode => {
    const rows = mode === 'empty' ? [] : fixture.listRows;
    const a = harness(original, { db: 'valid', rows }); const b = harness(candidate, { db: 'valid', rows });
    const input = { ativo: false, busca: 'bruna' };
    expect(json(await b.list(input))).toBe(json(await a.list(input)));
    expect(b.rest).toHaveLength(0); expect(b.supabaseCount).toBe(0); expect(b.resetCount).toBe(0);
    assertDb(a, false); assertDb(b, false);
  });

  it.each(['valid-rest', 'bad-rest'])('awaited Drizzle rejection preserves warn/reset fallback to %s', async mode => {
    const h = harness(candidate, { db: 'reject', ...(mode === 'bad-rest' ? { replies: { 0: { data: null, error: { message: 'backend-private' }, count: null } } } : {}) });
    if (mode === 'bad-rest') await expectInternal(h.list());
    else expect((await h.list()).total).toBe(5);
    expect(h.resetCount).toBe(1); expect(h.supabaseCount).toBe(1); assertDb(h); assertPages(h, [0]);
    expect(h.events).toEqual(['getDb', 'drizzle:settled', 'warn', 'resetDb', 'getSupabaseClientAsync', 'rest:0']);
  });

  it('getDb acquisition rejection remains outside original try, no invented reset/fallback', async () => {
    for (const parsed of [original, candidate]) {
      const h = harness(parsed, { getDbReject: true });
      await expect(h.list()).rejects.toThrow('synthetic getDb rejection');
      expect(h.rest).toHaveLength(0); expect(h.supabaseCount).toBe(0); expect(h.resetCount).toBe(0);
    }
  });

  it('characterization PASS: real original97 silently truncates list/search while candidate collects fully (not deliberate RED)', async () => {
    const rows = generatedRows(501);
    rows[450] = { ...rows[450], nome: 'Fora do primeiro lote' };
    const oldList = harness(original, { rows });
    const oldResult = await oldList.list();
    expect(oldResult.total).toBe(200); expect(oldResult.clientes).toHaveLength(200);
    assertOriginal(oldList);
    const oldSearch = harness(original, { rows });
    expect(json(await oldSearch.list({ busca: 'fora do primeiro' }))).toBe('{"clientes":[],"total":0}');
    assertOriginal(oldSearch);
    const fixed = harness(candidate, { rows });
    const fixedResult = await fixed.list({ busca: 'fora do primeiro' });
    expect(fixedResult.total).toBe(1); expect(fixedResult.clientes[0].id).toBe(rows[450].id);
    assertPages(fixed, [0, 200, 400]);
    // No CSV/export function is executed or invented; DTO is the source consumed
    // by the existing UI. Original limitations are passing expectations only.
  });

  it('characterization PASS: original97 already rejects error/null/nonarray/no-SDK; do not invent old fail-empty bug', async () => {
    for (const reply of [
      { data: null, error: null }, { data: {}, error: null },
      { data: fixture.listRows, error: { message: 'backend-private' } },
    ]) {
      const old = harness(original, { replies: { 0: reply } });
      await expectInternal(old.list()); assertOriginal(old);
    }
    const old = harness(original, { noSupabase: true });
    await expectInternal(old.list(), fixture.messages.noSupabase); expect(old.rest).toHaveLength(0);
  });
});
