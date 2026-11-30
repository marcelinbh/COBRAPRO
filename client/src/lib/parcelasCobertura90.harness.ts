import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import ts from 'typescript';
import { expect } from 'vitest';
import { ORIGINAL_PINS90 } from './parcelasCobertura90.pins';

export const APP90 = new URL('../../../', import.meta.url);
const infra = createRequire(new URL('package.json', APP90));
export const original90 = JSON.parse(readFileSync(new URL('./parcelasCobertura90.original-fullfiles.json', import.meta.url), 'utf8')) as {
  head: string; files: Record<string, { content: string; sha256: string; mode: string; bytes: number }>;
};
export function originalText90(rel: string): string {
  const f = original90.files[rel];
  expect(f, 'original integral obrigatório ' + rel).toBeDefined();
  expect(f.sha256).toBe(ORIGINAL_PINS90[rel]);
  expect(createHash('sha256').update(f.content).digest('hex')).toBe(ORIGINAL_PINS90[rel]);
  expect(Buffer.byteLength(f.content)).toBe(f.bytes); expect(f.mode).toBe('0644');
  return f.content;
}
export function candidateText90(rel: string) { return readFileSync(new URL(rel, APP90), 'utf8'); }
export function ast90(rel: string, old = false) {
  const a = ts.createSourceFile(rel, old ? originalText90(rel) : candidateText90(rel), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  expect((a as any).parseDiagnostics).toEqual([]); return a;
}
export function nodes90(root: ts.Node, predicate: (n: ts.Node) => boolean): ts.Node[] {
  const out: ts.Node[] = []; const visit = (n: ts.Node) => { if (predicate(n)) out.push(n); ts.forEachChild(n, visit); }; visit(root); return out;
}
export function compile90(body: string, bindings: Record<string, unknown>, memoryImports = false): any {
  // Somente a fronteira import() de Excel/PDF vira memoryImport(); guards e
  // conteúdo dos corpos de export/receive/query não são substituídos.
  const transformers: ts.CustomTransformers | undefined = memoryImports ? { before: [ctx => root => {
    const visit: ts.Visitor = node => ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
      ? ts.factory.updateCallExpression(node, ts.factory.createIdentifier('memoryImport'), node.typeArguments, node.arguments)
      : ts.visitEachChild(node, visit, ctx);
    return ts.visitNode(root, visit) as ts.SourceFile;
  }] } : undefined;
  const result = ts.transpileModule(body, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React,
  }, transformers, reportDiagnostics: true });
  expect(result.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  return new Function(...Object.keys(bindings), result.outputText)(...Object.values(bindings));
}
const pure = new Set(['server/services/obrigacoes51Leitura.ts', 'server/services/parcelas51Leitura.ts',
  'server/services/emprestimosLeitura.ts', 'server/services/businessDate.ts', 'server/services/obrigacoes51Rpc.ts',
  'shared/obrigacoes51.ts', 'shared/obrigacoes51Projection.ts', 'shared/parcelasCalendar.ts', 'shared/const.ts',
  'shared/parcelas90Leitura.ts', 'server/services/parcelas90Leitura.ts',
  'client/src/lib/obrigacoes51Apresentacao.ts', 'client/src/lib/acoesListaEmprestimo62.ts',
  'client/src/lib/spreadsheetSafety.ts', 'client/src/lib/parcelasCobertura90Boundary.ts',
  'client/src/lib/validatedContractCollectors91.ts', 'client/src/lib/calendarioCobertura90.ts',
  'client/src/lib/r1BoundaryHarness.ts', 'client/src/lib/readOnlyTransport.ts', 'client/src/lib/availabilityRead71.ts']);
const candidateOnly = new Set(['shared/parcelas90Leitura.ts', 'server/services/parcelas90Leitura.ts', 'client/src/lib/parcelasCobertura90Boundary.ts',
  'client/src/lib/validatedContractCollectors91.ts', 'client/src/lib/calendarioCobertura90.ts']);
export function loader90(candidate = true) {
  const cache = new Map<string, any>();
  const load = (rel: string): any => {
    if (!pure.has(rel)) throw Error('Import APP/ENV/db/router não permitido: ' + rel);
    if (cache.has(rel)) return cache.get(rel);
    const source = candidate && (candidateOnly.has(rel) || rel === 'server/services/obrigacoes51Leitura.ts')
      ? candidateText90(rel) : originalText90(rel);
    if (candidate && rel === 'server/services/obrigacoes51Leitura.ts') expect(source.startsWith(originalText90(rel))).toBe(true);
    const result = ts.transpileModule(source, { fileName: rel, compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
    }, reportDiagnostics: true });
    expect(result.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
    const module = { exports: {} as any }; cache.set(rel, module.exports);
    const local = (specifier: string) => {
      if (['zod', 'cookie', 'node:crypto', 'node:fs', 'typescript'].includes(specifier)) return infra(specifier);
      if (specifier === '@trpc/server') return { TRPCError: infra('@trpc/server').TRPCError };
      if (!specifier.startsWith('.')) throw Error('Import externo não permitido: ' + specifier);
      const next = path.posix.normalize(path.posix.join(path.posix.dirname(rel), specifier));
      return load(next.endsWith('.ts') ? next : next + '.ts');
    };
    new Function('require', 'module', 'exports', result.outputText)(local, module, module.exports);
    cache.set(rel, module.exports); return module.exports;
  };
  return load;
}
export function routerProperty90(name: string, old = false): string {
  const ast = ast90('server/routers.ts', old);
  const parent = nodes90(ast, n => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'parcelasRouter')[0] as ts.VariableDeclaration;
  const call = parent.initializer as ts.CallExpression;
  const object = call.arguments[0] as ts.ObjectLiteralExpression;
  const property = object.properties.find(p => ts.isPropertyAssignment(p) && p.name.getText(ast) === name) as ts.PropertyAssignment | undefined;
  expect(property, 'query real requerida ' + name).toBeDefined(); return property!.initializer.getText(ast);
}
