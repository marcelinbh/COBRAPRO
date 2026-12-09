import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TRPCError } from '@trpc/server';
import { and, eq, getTableName } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { z } from 'zod';
import { clientes, configuracoes, contratos, parcelas } from '../drizzle/schema';
import { protectedProcedure, router } from './_core/trpc';
import type { TrpcContext } from './_core/context';
import { montarHtmlContrato } from './utils/contratoHtml';

const source = readFileSync(new URL('./routers.ts', import.meta.url), 'utf8');
// Inversas nominais somente para comparar respostas/HTML com o binding anterior.
const inversas = [
  ["select('*, clientes!inner(nome, whatsapp, chave_pix)').eq('id', input.id).eq('user_id', ctx.user.id).eq('clientes.user_id', ctx.user.id).single()", "select('*, clientes(nome, whatsapp, chave_pix)').eq('id', input.id).eq('user_id', ctx.user.id).single()"],
  [".eq('user_id', ctx.user.id)\n          .eq('clientes.user_id', ctx.user.id)\n          .single()", ".eq('user_id', ctx.user.id)\n          .single()"],
  ['.where(and(eq(contratos.id, input.id), eq(contratos.userId, ctx.user.id), eq(clientes.userId, ctx.user.id))).limit(1)', '.where(and(eq(contratos.id, input.id), eq(contratos.userId, ctx.user.id))).limit(1)'],
] as const;
let legacySource = source;
for (const [after, before] of inversas) {
  if (legacySource.split(after).length !== 2) throw Error('Inversa124 não única');
  legacySource = legacySource.replace(after, before);
}

type Row = Record<string, any>;
type Scenario = { name: string; contractOwner: number; customerOwner: number | null; allowed: boolean };
const scenarios: Scenario[] = [
  { name: 'contrato próprio / cliente próprio', contractOwner: 41, customerOwner: 41, allowed: true },
  { name: 'contrato próprio / cliente estrangeiro', contractOwner: 41, customerOwner: 42, allowed: false },
  { name: 'contrato próprio / cliente ausente', contractOwner: 41, customerOwner: null, allowed: false },
  { name: 'contrato estrangeiro / cliente próprio', contractOwner: 42, customerOwner: 41, allowed: false },
  { name: 'ambos estrangeiros', contractOwner: 42, customerOwner: 42, allowed: false },
];
const ctx = { user: { id: 41 }, req: { headers: {} }, res: {} } as TrpcContext;
const dialect = new PgDialect();
const camel = (row: Row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]));
function data(s: Scenario) {
  const contract = {
    id: 99, user_id: s.contractOwner, cliente_id: 7, modalidade: 'tabela_price', status: 'ativo',
    valor_principal: '1000.00', valor_parcela: '550.00', taxa_juros: '10.00', tipo_taxa: 'mensal',
    numero_parcelas: 2, total_contrato: '1100.00', data_inicio: '2026-11-01',
    data_vencimento_primeira: '2026-12-01', dia_vencimento: 1, multa_atraso: '2.00',
    juros_mora_diario: '0.033', conta_caixa_id: 4, koletor_id: 8, descricao: 'Descrição sintética <124>',
  };
  const customer = s.customerOwner === null ? null : {
    id: 7, user_id: s.customerOwner, nome: s.customerOwner === 41 ? 'Cliente próprio <124>' : 'CLIENTE ESTRANGEIRO 124',
    cpf_cnpj: '00000000000', telefone: '0000000000', whatsapp: '0000000001', chave_pix: 'pix-sintetico',
    endereco: 'Rua sintética', cidade: 'Cidade sintética', estado: 'SP',
  };
  return {
    contratos: [contract], clientes: customer ? [customer] : [],
    parcelas: [1, 2].map(n => ({ id: n, contrato_id: 99, cliente_id: 7, user_id: 41, numero_parcela: n, valor_original: '550.00', data_vencimento: `2026-12-0${n}`, status: n === 1 ? 'paga' : 'pendente' })),
    configuracoes: [{ user_id: 41, chave: 'nomeEmpresa', valor: 'Credor sintético' }, { user_id: 41, chave: 'cnpj', valor: 'CNPJ sintético' }],
  } as Record<string, Row[]>;
}

type RestQuery = { table: string; select: string; filters: [string, unknown][]; order?: string };
function restFixture(rows: Record<string, Row[]>) {
  const queries: RestQuery[] = [];
  const client = { from(table: string) {
    const q: RestQuery = { table, select: '', filters: [] }; queries.push(q);
    const execute = (single = false) => {
      if (!(table in rows)) throw Error(`Tabela inesperada: ${table}`);
      const embed = /clientes(!inner)?\(([^)]+)\)/.exec(q.select);
      const project = (row: Row, cols: string) => cols.trim() === '*' ? { ...row } : Object.fromEntries(cols.split(',').map(k => [k.trim(), row[k.trim()]]));
      let result = rows[table].filter(row => q.filters.filter(([key]) => !key.includes('.')).every(([key, value]) => row[key] === value));
      result = result.flatMap(row => {
        if (!embed) return [project(row, q.select)];
        const customer = rows.clientes.find(c => c.id === row.cliente_id && q.filters.filter(([key]) => key.startsWith('clientes.')).every(([key, value]) => c[key.slice(9)] === value));
        // PostgREST: filtro no embed opcional zera o embed; !inner também exclui o pai.
        if (!customer && embed[1]) return [];
        return [{ ...row, clientes: customer ? project(customer, embed[2]) : null }];
      });
      if (q.order) result.sort((a, b) => a[q.order!] - b[q.order!]);
      return single ? { data: result.length === 1 ? result[0] : null, error: result.length === 1 ? null : { code: 'PGRST116' } } : { data: result, error: null };
    };
    const chain = {
      select(cols: string) { q.select = cols; return chain; },
      eq(key: string, value: unknown) { q.filters.push([key, value]); return chain; },
      order(key: string) { q.order = key; return chain; },
      single: async () => execute(true),
      then(resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) { return Promise.resolve().then(() => execute()).then(resolve, reject); },
    };
    return chain;
  } };
  return { client, queries };
}

type Compiled = ReturnType<PgDialect['sqlToQuery']>;
type DrizzleQuery = { table: string; where?: Compiled; join?: Compiled; limit?: number };
function compile(value: any) { return dialect.sqlToQuery(value); }
// Executa SOMENTE conjunções de igualdades compiladas pelo PgDialect real.
function matches(q: Compiled, rows: Record<string, Row | undefined>) {
  const atom = /"([^"]+)"\."([^"]+)"\s*=\s*(?:\$(\d+)|"([^"]+)"\."([^"]+)")/g;
  let count = 0;
  let result = true;
  const remaining = q.sql.replace(atom, (_all, table, column, param, otherTable, otherColumn) => {
    count++;
    const left = rows[table]?.[column];
    const right = param ? q.params[Number(param) - 1] : rows[otherTable]?.[otherColumn];
    result = result && left != null && right != null && left === right;
    return '';
  }).replace(/\band\b|[()\s]/g, '');
  if (!count || remaining) throw Error(`SQL fora da fixture de igualdade: ${q.sql}`);
  return result;
}
function drizzleFixture(rows: Record<string, Row[]>, fail = false) {
  const queries: DrizzleQuery[] = [];
  const db = { select(fields?: Record<string, any>) { return { from(table: any) {
    const name = getTableName(table);
    const q: DrizzleQuery = { table: name }; queries.push(q);
    const execute = () => {
      if (fail) throw Error('Falha Drizzle sintética124');
      const contexts = rows[name].flatMap(row => {
        const base = { [name]: row };
        return q.join ? rows.clientes.map(customer => ({ ...base, clientes: customer })).filter(joined => matches(q.join!, joined)) : [base];
      }).filter(context => !q.where || matches(q.where, context));
      const result = contexts.map(context => {
        if (!fields) return camel(context[name]);
        return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value === contratos ? camel(context.contratos) : context[getTableName(value.table)]?.[value.name]]));
      });
      return q.limit === undefined ? result : result.slice(0, q.limit);
    };
    const chain = {
      innerJoin(joinedTable: any, condition: any) { expect(joinedTable).toBe(clientes); q.join = compile(condition); return chain; },
      where(condition: any) { q.where = compile(condition); return chain; },
      limit(n: number) { q.limit = n; return chain; },
      orderBy(_column: any) { return chain; },
      then(resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) { return Promise.resolve().then(execute).then(resolve, reject); },
    };
    return chain;
  } }; } };
  return { db, queries };
}

function fixture(s: Scenario, mode: 'REST' | 'Drizzle' | 'fallback', text = source) {
  const rows = data(s), rest = restFixture(rows), drizzle = drizzleFixture(rows, mode === 'fallback');
  const getDb = vi.fn().mockResolvedValue(mode === 'REST' ? null : drizzle.db);
  const getSupabaseClientAsync = vi.fn().mockResolvedValue(rest.client);
  const resetDb = vi.fn(), render = vi.fn(montarHtmlContrato);
  const bindings = { protectedProcedure, z, TRPCError, getDb, getSupabaseClientAsync, resetDb, and, eq, contratos, clientes, parcelas, configuracoes, montarHtmlContrato: render };
  const ast = ts.createSourceFile('routers.ts', text, ts.ScriptTarget.Latest, true);
  const declarations: ts.VariableDeclaration[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'contratosRouter') declarations.push(node);
    ts.forEachChild(node, visit);
  };
  visit(ast); expect(declarations).toHaveLength(1);
  const initializer = declarations[0].initializer;
  if (!initializer || !ts.isCallExpression(initializer) || !ts.isObjectLiteralExpression(initializer.arguments[0])) throw Error('Router real não encontrado');
  const properties = initializer.arguments[0].properties;
  const procedures = Object.fromEntries(['byId', 'gerarPDF'].map(name => {
    const found = properties.filter(p => ts.isPropertyAssignment(p) && p.name.getText(ast) === name);
    expect(found).toHaveLength(1);
    const js = ts.transpileModule(`return (${(found[0] as ts.PropertyAssignment).initializer.getText(ast)});`, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
    return [name, new Function(...Object.keys(bindings), js)(...Object.values(bindings))];
  }));
  expect(procedures.byId._def.type).toBe('query'); expect(procedures.gerarPDF._def.type).toBe('mutation');
  const realRouter = router(procedures);
  const caller = realRouter.createCaller(ctx);
  return { caller, realRouter, rest, drizzle, getDb, getSupabaseClientAsync, resetDb, render };
}
function assertRestOwner(f: ReturnType<typeof fixture>, endpoint: string) {
  const q = f.rest.queries[0];
  expect(q.table).toBe('contratos'); expect(q.select).toContain('clientes!inner(');
  expect(q.filters).toEqual([['id', 99], ['user_id', 41], ['clientes.user_id', 41]]);
  expect(q.select).toBe(endpoint === 'byId' ? '*, clientes!inner(nome, whatsapp, chave_pix)' : '*, clientes!inner(nome, cpf_cnpj, telefone, whatsapp, chave_pix, endereco, cidade, estado)');
}
function assertDrizzleOwner(f: ReturnType<typeof fixture>) {
  const q = f.drizzle.queries[0];
  expect(q.table).toBe('contratos'); expect(q.limit).toBe(1);
  expect(q.join?.sql).toBe('"contratos"."cliente_id" = "clientes"."id"');
  expect(q.join?.params).toEqual([]);
  expect(q.where?.sql).toBe('("contratos"."id" = $1 and "contratos"."user_id" = $2 and "clientes"."user_id" = $3)');
  expect(q.where?.params).toEqual([99, 41, 41]);
}

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-09T11:00:00Z')); });
afterEach(() => vi.useRealTimers());

describe('124 — isolamento dos bindings reais legados contratos', () => {
  for (const mode of ['REST', 'Drizzle'] as const) {
    for (const endpoint of ['byId', 'gerarPDF'] as const) {
      for (const s of scenarios) {
        it(`${endpoint} ${mode}: ${s.name}`, async () => {
          const f = fixture(s, mode);
          const pending = f.caller[endpoint]({ id: 99 });
          if (s.allowed) {
            const actual = await pending;
            const before = fixture(s, mode, legacySource);
            const expected = await before.caller[endpoint]({ id: 99 });
            expect(actual).toEqual(expected); // shape, todos os valores e HTML byte a byte
            if (endpoint === 'gerarPDF') {
              expect(f.render).toHaveBeenCalledOnce();
              expect(f.render.mock.calls).toEqual(before.render.mock.calls);
              expect(actual).toMatchObject({ contratoId: 99, clienteNome: 'Cliente próprio <124>' });
              const payload = f.render.mock.calls[0][0];
              expect(payload.contrato).toMatchObject({ capital: Number(1000).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), total: Number(1100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), numeroParcelas: 2 });
              expect(payload.parcelas).toHaveLength(2);
              expect((actual as any).html).toContain('Cliente próprio &lt;124&gt;');
              expect((mode === 'REST' ? f.rest.queries : f.drizzle.queries).map(q => q.table)).toEqual(['contratos', 'parcelas', 'configuracoes']);
            } else {
              expect(actual).toMatchObject({ contrato: { id: 99, valorPrincipal: '1000.00', clienteId: 7 }, clienteNome: 'Cliente próprio <124>' });
              expect(f.render).not.toHaveBeenCalled();
            }
          } else {
            if (endpoint === 'byId') await expect(pending).resolves.toBeNull();
            else await expect(pending).rejects.toMatchObject(mode === 'REST' ? { code: 'NOT_FOUND', message: 'Contrato não encontrado' } : { message: 'Contrato não encontrado' });
            expect(f.render).not.toHaveBeenCalled();
            expect((mode === 'REST' ? f.rest.queries : f.drizzle.queries).map(q => q.table)).toEqual(['contratos']);
          }
          if (mode === 'REST') { assertRestOwner(f, endpoint); expect(f.drizzle.queries).toHaveLength(0); }
          else { assertDrizzleOwner(f); expect(f.getSupabaseClientAsync).not.toHaveBeenCalled(); expect(f.rest.queries).toHaveLength(0); }
        });
      }
    }
  }
  for (const s of scenarios) {
    it(`byId fallback após falha Drizzle: ${s.name}`, async () => {
      const f = fixture(s, 'fallback');
      const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        const actual = await f.caller.byId({ id: 99 });
        expect(actual === null).toBe(!s.allowed);
        if (s.allowed) expect(actual).toEqual(await fixture(s, 'REST').caller.byId({ id: 99 }));
        expect(f.resetDb).toHaveBeenCalledOnce(); expect(f.getSupabaseClientAsync).toHaveBeenCalledOnce();
        assertDrizzleOwner(f); assertRestOwner(f, 'byId');
        expect(f.rest.queries).toHaveLength(1); expect(f.drizzle.queries).toHaveLength(1);
        expect(f.render).not.toHaveBeenCalled();
      } finally { warning.mockRestore(); }
    });
  }
  it('gerarPDF conserva falha Drizzle sem inventar fallback REST nem leituras posteriores', async () => {
    const f = fixture(scenarios[0], 'fallback');
    await expect(f.caller.gerarPDF({ id: 99 })).rejects.toThrow('Falha Drizzle sintética124');
    expect(f.getSupabaseClientAsync).not.toHaveBeenCalled(); expect(f.resetDb).not.toHaveBeenCalled();
    expect(f.drizzle.queries).toHaveLength(1); expect(f.rest.queries).toHaveLength(0); expect(f.render).not.toHaveBeenCalled();
    assertDrizzleOwner(f);
  });
  it('a fixture reproduz os três vazamentos antigos e distingue filtro de embed opcional de !inner', async () => {
    const foreign = scenarios[1];
    expect(await fixture(foreign, 'REST', legacySource).caller.byId({ id: 99 })).toMatchObject({ clienteNome: 'CLIENTE ESTRANGEIRO 124' });
    for (const mode of ['REST', 'Drizzle'] as const) {
      const result = await fixture(foreign, mode, legacySource).caller.gerarPDF({ id: 99 });
      expect((result as any).html).toContain('CLIENTE ESTRANGEIRO 124');
    }
    const optional = source.replace('clientes!inner(nome, whatsapp, chave_pix)', 'clientes(nome, whatsapp, chave_pix)');
    const f = fixture(foreign, 'REST', optional);
    expect(await f.caller.byId({ id: 99 })).toMatchObject({ contrato: { id: 99 }, clienteNome: '' });
    expect(f.rest.queries[0].filters).toContainEqual(['clientes.user_id', 41]);
  });
  it('sem usuário, ambos bindings reais recusam antes de adquirir fonte', async () => {
    const f = fixture(scenarios[0], 'REST');
    const caller = f.realRouter.createCaller({ ...ctx, user: null });
    await expect(caller.byId({ id: 99 })).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    await expect(caller.gerarPDF({ id: 99 })).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(f.getDb).not.toHaveBeenCalled(); expect(f.getSupabaseClientAsync).not.toHaveBeenCalled();
  });
});
