/** PREPARADO91, NÃO EXECUTADO. Loader RO/AST futuro derivado de Cal01. */
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { z } from 'zod';
import { expect } from 'vitest';
import { modules90 } from './calendario90.harness';
import { WARNING90, PLACEHOLDER90 } from './calendario90.fixture';
function load91(rel: string, bindings: Record<string, any>) {
  const source = readFileSync(new URL(rel, import.meta.url), 'utf8');
  const ast = ts.createSourceFile(rel, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  expect((ast as any).parseDiagnostics).toEqual([]);
  const body = ast.statements.filter(n => !ts.isImportDeclaration(n)).map(n => n.getText(ast)).join('\n');
  const result = ts.transpileModule(body, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }, reportDiagnostics: true });
  expect(result.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  const exports: Record<string, any> = {};
  new Function('exports', ...Object.keys(bindings), result.outputText)(exports, ...Object.values(bindings));
  return exports;
}
export function boundaries91() {
  const { shared, boundary } = modules90();
  const extension = load91('./validatedContractCollectors91.ts', { z, ...shared });
  const parcelas = load91('./parcelasCobertura90Boundary.ts', { z, ...shared, ...extension,
    AVISO_COBERTURA90: WARNING90, MENSAGEM_INDISPONIVEL90: PLACEHOLDER90.message });
  return { parcelas, calendar: boundary };
}
