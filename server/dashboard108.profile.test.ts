import { readFileSync } from 'node:fs';
import { createContext, Script } from 'node:vm';
import { TRPCError } from '@trpc/server';
import ts from 'typescript';
import { z } from 'zod';
import { describe, expect, it } from 'vitest';

const OWNER = 77;
const MESSAGE = 'Não foi possível confirmar o perfil do dashboard. Tente novamente.';
const PRIVATE = 'email-privado@example.invalid token-secreto owner=999';
const sourceText = readFileSync(new URL('./routers.ts', import.meta.url), 'utf8');
const source = ts.createSourceFile('routers.ts', sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

// Executa a expressão REAL da procedure, incluindo protectedProcedure e z.void().
// Nenhuma regra de consulta, classificação ou tratamento de erro é reimplementada.
function extractProcedure(): string {
  let expression: ts.Expression | undefined;
  const visit = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)
      && node.name.text === 'dashboardRouter' && node.initializer
      && ts.isCallExpression(node.initializer)) {
      const object = node.initializer.arguments[0];
      if (!object || !ts.isObjectLiteralExpression(object)) throw new Error('dashboardRouter não é objeto');
      const property = object.properties.find(p => ts.isPropertyAssignment(p)
        && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) && p.name.text === 'perfilSegura108');
      if (!property || !ts.isPropertyAssignment(property)) throw new Error('Procedure real ausente');
      expression = property.initializer;
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (!expression) throw new Error('dashboardRouter.perfilSegura108 ausente');
  return ts.transpileModule(`globalThis.__procedure108 = (${expression.getText(source)});`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
}
const realProcedure = extractProcedure();
type Call = { ctx: { user: { id: number } }; input?: unknown };
type Callback = (call: Call) => Promise<unknown>;
type Options = {
  response?: unknown;
  noClient?: boolean;
  clientFailure?: Error;
  queryFailure?: Error;
};
function harness(options: Options = {}) {
  const calls: unknown[][] = [];
  let acquisitions = 0;
  let registrations = 0;
  const query = {
    select: (...args: unknown[]) => { calls.push(['select', ...args]); return query; },
    eq: (...args: unknown[]) => { calls.push(['eq', ...args]); return query; },
    maybeSingle: async () => {
      calls.push(['maybeSingle']);
      if (options.queryFailure) throw options.queryFailure;
      return Object.hasOwn(options, 'response') ? options.response : { data: null, error: null };
    },
  };
  // Só expõe SELECT: nenhuma API de escrita, RPC, transporte real ou rede.
  const client = { from: (...args: unknown[]) => { calls.push(['from', ...args]); return query; } };
  const context = createContext({
    TRPCError,
    z,
    protectedProcedure: {
      input: (schema: z.ZodType) => ({
        query: (callback: Callback) => {
          registrations++;
          return async (call: Call) => callback({ ...call, input: schema.parse(call.input) });
        },
      }),
    },
    getSupabaseClientAsync: async () => {
      acquisitions++;
      if (options.clientFailure) throw options.clientFailure;
      return options.noClient ? null : client;
    },
  });
  new Script(realProcedure, { filename: 'dashboard108.real-profile-procedure.js' }).runInContext(context);
  if (registrations !== 1) throw new Error('Procedure protegida não registrada exatamente uma vez');
  const invoke = context.__procedure108 as Callback;
  return {
    run: (owner = OWNER, input?: unknown) => invoke({ ctx: { user: { id: owner } }, input }),
    calls,
    acquisitions: () => acquisitions,
  };
}
type Harness = ReturnType<typeof harness>;
function readContract(h: Harness, owner = OWNER) {
  expect(h.acquisitions()).toBe(1);
  expect(h.calls).toEqual([
    ['from', 'koletores'], ['select', 'perfil'], ['eq', 'user_id', owner], ['maybeSingle'],
  ]);
}
async function closedFailure(h: Harness) {
  const resolved: unknown[] = [];
  const attempt = h.run().then(value => { resolved.push(value); return value; });
  await expect(attempt).rejects.toBeInstanceOf(TRPCError);
  await expect(attempt).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR', message: MESSAGE });
  const error = await attempt.catch(value => value);
  expect(error.message).not.toContain(PRIVATE);
  expect(error.cause).toBeUndefined();
  expect(resolved).toEqual([]);
}

describe('108 dashboard perfil: callback real AST/VM, leitura mínima e fail-closed', () => {
  it('P01 ausência confirmada com data null e error null é gestor', async () => {
    const h = harness({ response: { data: null, error: null } });
    expect(await h.run()).toEqual({ userId: OWNER, perfil: 'gestor' });
    readContract(h);
  });
  it('P02 admin confirmado é gestor', async () => {
    const h = harness({ response: { data: { perfil: 'admin' }, error: null } });
    expect(await h.run()).toEqual({ userId: OWNER, perfil: 'gestor' });
    readContract(h);
  });
  it('P03 gerente confirmado é gestor', async () => {
    const h = harness({ response: { data: { perfil: 'gerente' }, error: null } });
    expect(await h.run()).toEqual({ userId: OWNER, perfil: 'gestor' });
    readContract(h);
  });
  it('P04 koletor confirmado permanece koletor', async () => {
    const h = harness({ response: { data: { perfil: 'koletor' }, error: null } });
    expect(await h.run()).toEqual({ userId: OWNER, perfil: 'koletor' });
    readContract(h);
  });
  it('P05 sem client ou aquisição rejeitada falha sem PII e sem consulta', async () => {
    for (const options of [{ noClient: true }, { clientFailure: new Error(PRIVATE) }]) {
      const h = harness(options);
      await closedFailure(h);
      expect(h.acquisitions()).toBe(1);
      expect(h.calls).toEqual([]);
    }
  });
  it('P06 error da consulta prevalece sobre ausência e sobre perfil admin', async () => {
    for (const data of [null, { perfil: 'admin' }]) {
      const h = harness({ response: { data, error: { message: PRIVATE, code: 'XX000' } } });
      await closedFailure(h);
      readContract(h);
    }
  });
  it('P07 perfil null ou linha malformada nunca vira gestor', async () => {
    for (const data of [{ perfil: null }, {}, { perfil: undefined }, [], 'admin', 0, false]) {
      const h = harness({ response: { data, error: null } });
      await closedFailure(h);
      readContract(h);
    }
  });
  it('P08 perfil desconhecido ou tipo inválido falha sem fallback', async () => {
    for (const perfil of ['gestor', 'superadmin', 'ADMIN', '', 1, true, ['admin'], { role: 'admin' }]) {
      const h = harness({ response: { data: { perfil }, error: null } });
      await closedFailure(h);
      readContract(h);
    }
  });
  it('P09 duplicidade reportada pelo maybeSingle não confirma ausência', async () => {
    const h = harness({ response: {
      data: null,
      error: { code: 'PGRST116', message: PRIVATE, details: 'The result contains 2 rows' },
    } });
    await closedFailure(h);
    readContract(h);
  });
  it('P10 ctx owner é passado ao filtro e ao DTO, sem ecoar campos da linha', async () => {
    const owner = 481;
    const h = harness({ response: { data: { perfil: 'koletor', user_id: 999, email: PRIVATE }, error: null } });
    expect(await h.run(owner)).toEqual({ userId: owner, perfil: 'koletor' });
    readContract(h, owner);
  });
  it('P11 z.void rejeita foreign body antes da consulta; SELECT contém apenas perfil', async () => {
    for (const input of [{ userId: 999 }, { user_id: 999, perfil: 'admin' }, null, '999']) {
      const h = harness();
      await expect(h.run(OWNER, input)).rejects.toBeInstanceOf(z.ZodError);
      expect(h.acquisitions()).toBe(0);
      expect(h.calls).toEqual([]);
    }
    const h = harness({ response: { data: { perfil: 'koletor' }, error: null } });
    expect(await h.run()).toEqual({ userId: OWNER, perfil: 'koletor' });
    readContract(h);
  });
  it('P12 catch nunca devolve falso gestor em throw ou resposta não confirmada', async () => {
    const thrown = harness({ queryFailure: new Error(PRIVATE) });
    await closedFailure(thrown);
    readContract(thrown);
    for (const response of [undefined, null, {}, { data: undefined, error: null }, { data: null },
      { data: null, error: undefined }, { data: null, error: false }]) {
      const h = harness({ response });
      await closedFailure(h);
      readContract(h);
    }
  });
});
