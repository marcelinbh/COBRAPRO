import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { createHash } from 'node:crypto';
import { hashKey } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

/** Real production query declaration executed with a local hook boundary.
 * No ReactDOM/DB/network or financial writes. Other Calendar behavior is not
 * reimplemented; exact inverse pins everything except the endpoint one-liner.
 */
const source = fs.readFileSync(new URL('../client/src/pages/Calendario.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('Calendario.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let declaration: ts.VariableDeclaration | undefined;
function find(node: ts.Node) { if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'coletoresQuery') declaration = node; ts.forEachChild(node, find); }
find(ast);
if (!declaration) throw new Error('Missing real collector query');
const code = ts.transpileModule('const ' + declaration.getText(ast) + ';\nexports.query = coletoresQuery;', {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
function execute110(enabled = true, owner = 41, scope = 'scope-A', epoch = 'data-A') {
  const calls: Array<{ input: unknown; options: any }> = [];
  const returned = { data: [{ id: 7, nome: 'Local test collector' }], isError: false, isFetching: false };
  const exports: any = {};
  vm.runInNewContext(code, { exports, hashKey, identidadePronta: enabled, mount: { epoch: 'mount-A' }, dadosEpoch: { epoch }, ownerId: owner, scope: { sessionScope: scope },
    trpc: { cobradores: { list: { useQuery: (input: unknown, options: any) => { calls.push({ input, options }); return returned; } } } },
  });
  return { calls, query: exports.query, returned };
}
const key = [['cobradores', 'list'], { type: 'query' }];

describe('Calendario110 typed collector endpoint (focal, not E2E)', () => {
  it('one-line endpoint inverse preserves every other production byte', () => {
    const current = 'trpc.cobradores.list.useQuery(undefined, {';
    expect(source.split(current)).toHaveLength(2);
    const inverse = source.replace(current, '(trpc as any).koletores?.list?.useQuery?.(undefined, {');
    expect(createHash('sha256').update(inverse).digest('hex')).toBe('7a00eed595b578fc68cb390fc081dba4810a6662dba4dd22eff97ad6ef8dadf8');
  });
  it('calls only the actual cobradores.list hook once and returns its observer', () => {
    const result = execute110(); expect(result.calls).toHaveLength(1); expect(result.calls[0].input).toBeUndefined(); expect(result.query).toBe(result.returned);
    expect(declaration!.getText(ast)).toContain('trpc.cobradores.list.useQuery');
    expect(declaration!.getText(ast)).not.toContain(' as any');
  });
  it('keeps the query disabled before the original session readiness', () => {
    const result = execute110(false); expect(result.calls).toHaveLength(1); expect(result.calls[0].options.enabled).toBe(false);
  });
  it('enables only when the existing own-session readiness is true', () => {
    expect(execute110(true).calls[0].options.enabled).toBe(true);
  });
  it('preserves zero stale/gc time, no retry, always mount, no focus refetch, abort on unmount', () => {
    const options = execute110().calls[0].options;
    expect(options.retry).toBe(false); expect(options.staleTime).toBe(0); expect(options.gcTime).toBe(0);
    expect(options.refetchOnMount).toBe('always'); expect(options.refetchOnWindowFocus).toBe(false); expect(options.trpc.abortOnUnmount).toBe(true);
  });
  it('hashes the actual collector key with the original mount/epoch/owner/session scope', () => {
    const hash = execute110().calls[0].options.queryKeyHashFn(key);
    expect(hash).toBe(hashKey(['calendario90-cobradores', 'mount-A', 'data-A', 41, 'scope-A', key]));
  });
  it('owner and session changes cannot reuse the old query hash', () => {
    const a = execute110().calls[0].options.queryKeyHashFn(key);
    const b = execute110(true, 82).calls[0].options.queryKeyHashFn(key);
    const c = execute110(true, 41, 'scope-B').calls[0].options.queryKeyHashFn(key);
    expect(b).not.toBe(a); expect(c).not.toBe(a);
  });
  it('new data generation prevents A to B to A cache reuse', () => {
    const first = execute110(true, 41, 'scope-A', 'epoch-A1').calls[0].options.queryKeyHashFn(key);
    const next = execute110(true, 41, 'scope-A', 'epoch-A2').calls[0].options.queryKeyHashFn(key);
    expect(next).not.toBe(first);
  });
});
