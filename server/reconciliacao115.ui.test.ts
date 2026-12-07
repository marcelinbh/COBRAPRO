import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import { intent115Schema, type Intent115, type Lista115, type Quote115 } from '../shared/reconciliacao115';
import { loadJournal115, saveJournal115, clearJournal115 } from '../client/src/lib/reconciliacao115Journal';
import { evidenciaOpcional117 } from '../shared/evidenciaOpcional117';

/** AST/VM + SSR/handler tests ONLY: no browser, E2E, network, SQL or production.
 * Production frontend modules are NEVER imported (nor their transitive secrets).
 * Each function is extracted IN FULL from the current AST without rewriting its
 * body. The form uses a tiny explicit hook-memory driver; it is not React's
 * scheduler. Real wrapper/session behavior is covered separately with React19,
 * ReactDOM, TanStack, tRPC and memoryDom88 in reconciliacao115.session.test.ts.
 */
const source = fs.readFileSync(new URL('../client/src/pages/ReconciliacaoVinculos115.tsx', import.meta.url), 'utf8');
function declarations(text: string, names: string[]) {
  const ast = ts.createSourceFile('real-ui115.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  return names.map(name => {
    const node = ast.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === name);
    if (!node) throw new Error(`Missing real declaration ${name}`);
    return node.getText(ast);
  }).join('\n');
}
function evaluate(text: string, bindings: Record<string, unknown>) {
  const exports = {};
  const js = ts.transpileModule(text, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(js, { exports, React, ...bindings }, { filename: 'ReconciliacaoVinculos115.real-ui.vm.js' });
  return exports as Record<string, (props: any) => React.ReactNode>;
}
const Button = ({ variant: _variant, ...props }: any) => React.createElement('button', props);
const Card = (props: any) => React.createElement('div', props);
const Textarea = (props: any) => React.createElement('textarea', props);
const tutorialSource = fs.readFileSync(new URL('../client/src/components/TutorialVerificacao117.tsx', import.meta.url), 'utf8');
const TutorialVerificacao117 = evaluate(declarations(tutorialSource, ['TutorialVerificacao117']), { Button, useState: React.useState }).TutorialVerificacao117;
const primitives = { Button, Card, CardContent: Card, CardHeader: Card, CardTitle: Card, Textarea, TutorialVerificacao117 };
const owner = 41;
const scope = 'a'.repeat(64);
const otherScope = 'b'.repeat(64);
const intent: Intent115 = {
  idempotencyKey: '11111111-1111-4111-8111-111111111111', contratoId: 7, contaId: 9,
  estadoHash: 'c'.repeat(64), motivo: 'Documento original conferido', evidencia: 'Extrato original de novembro de 2026',
};
const result = { ownerId: owner, contratoId: 7, contaId: 9, operationId: '22222222-2222-4222-8222-222222222222', status: 'confirmed', repetida: false };
const listFixture = (): Lista115 => ({
  ownerId: owner, total: 1, offset: 0, limit: 25,
  contratos: [{ contratoId: 7, contaAtualId: null, candidatas: [{ id: 9, nome: 'Caixa documental' }], estado: 'pendente', motivo: 'Conta ausente no histórico' }],
  contas: [{ id: 9, nome: 'Caixa documental' }, { id: 10, nome: 'Outra conta da empresa' }],
});
const quoteFixture = (): Quote115 => ({ ownerId: owner, contratoId: 7, contaId: 9, estadoHash: 'c'.repeat(64), elegivel: true, motivo: 'Vínculo elegível', parcelasVincular: 2 });
function storage115() {
  const data = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { data.set(key, value); }),
    removeItem: vi.fn((key: string) => { data.delete(key); }),
  };
}
type Element115 = React.ReactElement<any>;
function elements(node: React.ReactNode): Element115[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!React.isValidElement(node)) return [];
  const element = node as Element115;
  return [element, ...elements(element.props.children)];
}
function text(node: React.ReactNode): string {
  if (Array.isArray(node)) return node.map(text).join('');
  if (React.isValidElement(node)) return text((node as Element115).props.children);
  return node === null || node === undefined || typeof node === 'boolean' ? '' : String(node);
}
// apply/recover now await a nested authoritative session query before finishing.
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(r => { resolve = r; });
  return { promise, resolve };
}

function form115(storage = storage115(), props: { owner: number; scope: string; onSessionInvalid?: () => void } = { owner, scope }) {
  const cells: any[] = [];
  let cursor = 0;
  let writes = 0;
  let effects: Array<() => void> = [];
  const useState = (initial: any) => {
    const index = cursor++;
    if (!(index in cells)) cells[index] = { value: typeof initial === 'function' ? initial() : initial };
    return [cells[index].value, (value: any) => { writes++; cells[index].value = typeof value === 'function' ? value(cells[index].value) : value; }];
  };
  const useRef = (initial: any) => {
    const index = cursor++;
    if (!(index in cells)) cells[index] = { current: initial };
    return cells[index];
  };
  const useEffect = (effect: () => void | (() => void), deps: unknown[]) => {
    const index = cursor++;
    const previous = cells[index];
    if (!previous || deps.some((d, i) => !Object.is(d, previous.deps[i]))) {
      effects.push(() => { previous?.cleanup?.(); cells[index] = { deps, cleanup: effect() }; });
    }
  };
  const list = { data: listFixture() as Lista115 | undefined, isFetching: false, isPending: false, isError: false, refetch: vi.fn(async () => undefined) };
  const quote = { data: quoteFixture() as Quote115 | undefined, isFetching: false, isPending: false, isError: false, refetch: vi.fn(async () => undefined) };
  const listQuery = vi.fn((_input: unknown, _options: unknown) => list);
  const quoteQuery = vi.fn((_input: unknown, _options: unknown) => quote);
  const apply = vi.fn(async (_input: unknown): Promise<any> => result);
  const close = vi.fn(async (_input: unknown): Promise<any> => ({ ownerId: owner, status: 'not_executed' }));
  const consult = vi.fn(async (_input: unknown): Promise<any> => ({ ownerId: owner, status: 'not_found' }));
  const sessionQuery = vi.fn(async (): Promise<any> => ({ ownerId: props.owner, sessionScope: props.scope }));
  const trpc = {
    useUtils: () => ({ client: { reconciliacao115: { consultar: { query: consult }, sessao: { query: sessionQuery } } } }),
    reconciliacao115: {
      listar: { useQuery: listQuery }, cotar: { useQuery: quoteQuery },
      aplicar: { useMutation: () => ({ mutateAsync: apply }) }, encerrar: { useMutation: () => ({ mutateAsync: close }) },
    },
  };
  const api = evaluate(declarations(source, ['Formulario115']), {
    ...primitives, trpc, useState, useEffect, useRef, intent115Schema,
    loadJournal115, saveJournal115, clearJournal115, evidenciaOpcional117, window: { sessionStorage: storage }, crypto: { randomUUID },
  });
  let tree: React.ReactNode;
  const render = () => {
    cursor = 0;
    tree = api.Formulario115(props);
    const pending = effects; effects = []; pending.forEach(effect => effect());
    return tree;
  };
  const find = (predicate: (e: Element115) => boolean) => {
    const found = elements(tree).find(predicate);
    if (!found) throw new Error(`Control missing: ${text(tree)}`);
    return found;
  };
  const button = (label: string) => find(e => e.type === Button && text(e.props.children) === label);
  const click = async (label: string) => {
    const control = button(label);
    expect(control.props.disabled).not.toBe(true);
    control.props.onClick(); await settle(); render();
  };
  const change = (control: Element115, value: string | boolean) => {
    expect(control.props.disabled).not.toBe(true);
    control.props.onChange({ target: typeof value === 'boolean' ? { checked: value } : { value } }); render();
  };
  render();
  return {
    storage, list, quote, listQuery, quoteQuery, apply, close, consult, sessionQuery, render, find, button, click, change,
    html: () => renderToStaticMarkup(tree), text: () => text(tree), writes: () => writes,
    all: () => elements(tree), cleanup: () => cells.forEach(cell => cell?.cleanup?.()),
  };
}
type Form115 = ReturnType<typeof form115>;
const applyLabel = 'Registrar correção de vínculo';
const quoteLabel = 'Conferir possibilidade de correção';
function docs(h: Form115, motivo = intent.motivo, evidencia = intent.evidencia) {
  h.change(h.find(e => e.type === Textarea && e.props.maxLength === 500), motivo);
  h.change(h.find(e => e.type === Textarea && e.props.maxLength === 1000), evidencia);
}
async function prepare(h: Form115) {
  await h.click('Conferir vínculo');
  h.change(h.find(e => e.type === 'select'), '9');
  docs(h);
  await h.click(quoteLabel);
  h.change(h.find(e => e.type === 'input' && e.props.type === 'checkbox'), true);
}

describe('reconciliacao115 UI real AST/VM: local contracts, no browser/production', () => {
  it('registers the new route and exposes the list link only to an authenticated role=user', () => {
    const app = fs.readFileSync(new URL('../client/src/App.tsx', import.meta.url), 'utf8');
    const ast = ts.createSourceFile('App.tsx', app, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const routes: ts.JsxSelfClosingElement[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(ast) === 'Route') routes.push(node);
      ts.forEachChild(node, visit);
    };
    visit(ast);
    const route = routes.find(node => node.attributes.properties.some(p => ts.isJsxAttribute(p) && p.name.getText(ast) === 'path' && p.initializer && ts.isStringLiteral(p.initializer) && p.initializer.text === '/reconciliacao-vinculos'));
    expect(route?.getText(ast)).toContain('ReconciliacaoVinculosPage');
    expect(app).toContain('import ReconciliacaoVinculos115 from "./pages/ReconciliacaoVinculos115"');
    expect(app).toMatch(/const ReconciliacaoVinculosPage\s*=\s*\(\)\s*=>\s*<DashboardLayout><ReconciliacaoVinculos115\s*\/>/);
    const fallback = fs.readFileSync(new URL('../client/src/components/EmprestimosListaSeguraFallback.tsx', import.meta.url), 'utf8');
    const auth: any = { data: { id: owner, role: 'user' }, refetch: vi.fn() };
    const safeQuery = vi.fn(() => ({ isPending: true }));
    const api = evaluate(declarations(fallback, ['EmprestimosListaSeguraFallback', 'ConsultaListaSegura']), {
      trpc: { auth: { me: { useQuery: () => auth } }, contratos: { listLeituraSegura: { useQuery: safeQuery } } },
      ObservacaoDisponibilidade109: () => null, EmprestimosListaSegura: () => null,
    });
    const html = () => renderToStaticMarkup(React.createElement(api.EmprestimosListaSeguraFallback));
    expect(html()).toContain('href="/reconciliacao-vinculos"');
    for (const role of ['admin', undefined]) {
      auth.data.role = role;
      expect(html()).not.toContain('href="/reconciliacao-vinculos"');
    }
    auth.data.role = 'user'; auth.isFetching = true; safeQuery.mockClear();
    expect(html()).not.toContain('href="/reconciliacao-vinculos"');
    expect(safeQuery).not.toHaveBeenCalled();
  });

  it('default auth gate never mounts private/session/form reads for unresolved, stale, failed or ADM auth', () => {
    const financial = vi.fn();
    const auth: any = { data: { id: owner, role: 'user' }, refetch: vi.fn() };
    const api = evaluate(declarations(source, ['ReconciliacaoVinculos115']), {
      Button, trpc: { auth: { me: { useQuery: () => auth } } },
      CachePrivado115: () => { financial(); return React.createElement('p', null, 'private'); },
    });
    for (const flags of [{ isPending: true }, { isFetching: true }, { isError: true }, { data: null }, { data: { id: 0, role: 'user' } }, { data: { id: 1.5, role: 'user' } }, { data: { id: owner, role: 'admin' } }]) {
      Object.assign(auth, { data: { id: owner, role: 'user' }, isPending: false, isFetching: false, isError: false }, flags);
      const html = renderToStaticMarkup(React.createElement(api.default));
      expect(html).not.toContain('private');
      if (auth.isError) expect(html).toContain('role="alert"');
      if (auth.data?.role === 'admin') expect(html).toContain('As contas ADM estão fora');
    }
    expect(financial).not.toHaveBeenCalled();
  });

  it('session invalidation refetches the gate and revokes the form while pending, failed or owner-mismatched', () => {
    const session: any = { data: { ownerId: owner, sessionScope: scope }, isFetching: false, isPending: false, isError: false,
      refetch: vi.fn(() => { session.isFetching = true; return Promise.resolve(); }) };
    const Formulario115 = () => React.createElement('p', null, 'private form');
    const api = evaluate(`${declarations(source, ['Sessao115'])}\nexport { Sessao115 };`, {
      Button, Formulario115, trpc: { reconciliacao115: { sessao: { useQuery: () => session } } },
    });
    const form = api.Sessao115({ owner }) as Element115;
    expect(form.type).toBe(Formulario115);
    form.props.onSessionInvalid();
    expect(session.refetch).toHaveBeenCalledTimes(1);
    for (const flags of [{ isFetching: true }, { isPending: true }, { isError: true }, { data: { ownerId: 82, sessionScope: scope } }]) {
      Object.assign(session, { data: { ownerId: owner, sessionScope: scope }, isFetching: false, isPending: false, isError: false }, flags);
      expect(renderToStaticMarkup(api.Sessao115({ owner }))).not.toContain('private form');
    }
  });

  it('list error, stale data and wrong owner never certify an empty result; only a fresh successful zero does', () => {
    const h = form115();
    h.list.data = { ...listFixture(), total: 0, contratos: [] }; h.list.isError = true; h.render();
    expect(h.html()).toContain('role="alert"');
    expect(h.text()).toContain('A falha não confirma uma lista vazia');
    expect(h.text()).not.toContain('Nenhum contrato com conta ausente');
    h.list.isError = false; h.list.isFetching = true; h.render();
    expect(h.text()).toContain('Consultando os vínculos');
    expect(h.text()).not.toContain('Nenhum contrato com conta ausente');
    h.list.isFetching = false; h.list.data.ownerId = 82; h.render();
    expect(h.text()).not.toContain('Nenhum contrato com conta ausente');
    h.list.data.ownerId = owner; h.render();
    expect(h.text()).toContain('Nenhum contrato com conta ausente foi encontrado nesta consulta');
    expect(h.text()).toContain('Isso não certifica os demais campos financeiros');
  });

  it.each(['fetching', 'error', 'wrong_owner', 'missing_contract', 'protected'] as const)('keeps a stale eligible quote from applying when list is %s', async state => {
    const h = form115(); await prepare(h);
    expect(h.button(applyLabel).props.disabled).toBe(false);
    if (state === 'fetching') h.list.isFetching = true;
    if (state === 'error') h.list.isError = true;
    if (state === 'wrong_owner') h.list.data!.ownerId = 82;
    if (state === 'missing_contract') h.list.data!.contratos = [];
    if (state === 'protected') h.list.data!.contratos[0].estado = 'protegido';
    h.render();
    expect(h.button(applyLabel).props.disabled).toBe(true);
    h.button(applyLabel).props.onClick(); await settle();
    expect(h.apply).not.toHaveBeenCalled();
    expect(loadJournal115(h.storage, owner, scope)).toBeNull();
  });

  it('requires explicit contract/account selection from list.contas, not a candidate/default, and offers no monetary/payment input', async () => {
    const h = form115();
    expect(h.listQuery.mock.calls[0][0]).toEqual({ sessionScope: scope, offset: 0, limit: 25 });
    expect(h.quoteQuery.mock.calls.at(-1)?.[1]).toMatchObject({ enabled: false });
    expect(h.all().some(e => e.type === 'select')).toBe(false);
    await h.click('Conferir vínculo');
    const select = h.find(e => e.type === 'select');
    expect(select.props.value).toBe('');
    expect(elements(select).filter(e => e.type === 'option').map(e => e.props.value)).toEqual(['', 9, 10]);
    expect(h.button(quoteLabel).props.disabled).toBe(true);
    expect(h.button(applyLabel).props.disabled).toBe(true);
    expect(h.text()).toContain('Não comprovam sozinhas a conta original');
    expect(h.text()).toContain('Não selecione uma conta só porque é a única disponível');
    const controls = h.all().filter(e => e.type === 'input' || e.type === 'select' || e.type === Textarea);
    expect(controls).toHaveLength(3);
    expect(controls.every(e => e.props.type !== 'number' && !/valor_pago|pagamentos/.test(String(e.props.name ?? '')))).toBe(true);
    h.change(select, '10');
    await h.click(quoteLabel);
    expect(h.quoteQuery.mock.calls.at(-1)?.[0]).toEqual({ sessionScope: scope, contratoId: 7, contaId: 10 });
    expect(h.quoteQuery.mock.calls.at(-1)?.[1]).toMatchObject({ enabled: true });
    expect(h.apply).not.toHaveBeenCalled();
  });

  it('allows apply only with an eligible fresh quote matching owner/contract/account, never while quote fails or refetches', async () => {
    const h = form115(); await prepare(h);
    expect(h.button(applyLabel).props.disabled).toBe(false);
    for (const invalid of [{ elegivel: false }, { ownerId: 82 }, { contratoId: 8 }, { contaId: 10 }]) {
      h.quote.data = { ...quoteFixture(), ...invalid }; h.render();
      expect(h.button(applyLabel).props.disabled).toBe(true);
    }
    h.quote.data = quoteFixture();
    for (const flag of ['isError', 'isPending', 'isFetching'] as const) {
      h.quote[flag] = true; h.render();
      expect(h.button(applyLabel).props.disabled).toBe(true);
      if (flag === 'isError') expect(h.html()).toContain('role="alert"');
      h.quote[flag] = false;
    }
    h.render(); expect(h.button(applyLabel).props.disabled).toBe(false);
    expect(h.apply).not.toHaveBeenCalled();
  });

  it('requires a trimmed reason >=20 and fresh explicit confirmation, but the document is optional117', async () => {
    const h = form115(); await prepare(h);
    const confirm = () => h.change(h.find(e => e.type === 'input' && e.props.type === 'checkbox'), true);
    for (const [motivo, evidencia] of [['x'.repeat(19), 'y'.repeat(20)], ['x'.repeat(20), 'y'.repeat(1001)], [' '.repeat(22), 'y'.repeat(20)]]) {
      docs(h, motivo, evidencia); confirm();
      expect(h.button(applyLabel).props.disabled).toBe(true);
    }
    docs(h, ` ${'x'.repeat(20)} `, ` ${'y'.repeat(20)} `);
    expect(h.button(applyLabel).props.disabled).toBe(true);
    confirm(); expect(h.button(applyLabel).props.disabled).toBe(false);
    expect(h.find(e => e.type === Textarea && e.props.maxLength === 500).props.minLength).toBe(20);
    const document = h.find(e => e.type === Textarea && e.props.maxLength === 1000);
    expect(document.props.minLength).toBeUndefined(); expect(document.props.required).not.toBe(true);
    for (const reference of ['', ' ', 'abc']) {
      docs(h, 'x'.repeat(20), reference); expect(h.button(applyLabel).props.disabled).toBe(true);
      confirm(); expect(h.button(applyLabel).props.disabled).toBe(false);
    }
    h.change(h.find(e => e.type === 'select'), '10');
    expect(h.quoteQuery.mock.calls.at(-1)?.[1]).toMatchObject({ enabled: false });
    expect(h.button(applyLabel).props.disabled).toBe(true);
    expect(h.apply).not.toHaveBeenCalled();
  });

  it('persists before apply; timeout, not_found and failed closure preserve the exact journal, and retry reuses the same intent', async () => {
    const h = form115(); await prepare(h);
    let saved: Intent115 | null = null;
    h.apply.mockImplementation(async () => {
      saved = loadJournal115(h.storage, owner, scope);
      expect(saved).not.toBeNull();
      throw new Error('local response lost');
    });
    await h.click(applyLabel);
    expect(h.apply).toHaveBeenCalledTimes(1);
    expect(saved).toMatchObject({ contratoId: 7, contaId: 9, motivo: intent.motivo, evidencia: intent.evidencia });
    expect(Object.keys(saved!).sort()).toEqual(['idempotencyKey', 'contratoId', 'contaId', 'estadoHash', 'motivo', 'evidencia'].sort());
    expect(h.text()).toContain('O pedido foi preservado');
    const raw = JSON.stringify(loadJournal115(h.storage, owner, scope));
    await h.click('Conferir resultado');
    expect(h.consult).toHaveBeenCalledWith({ sessionScope: scope, idempotencyKey: saved!.idempotencyKey });
    expect(h.text()).toContain('Isso não comprova que o pedido deixou de executar');
    expect(JSON.stringify(loadJournal115(h.storage, owner, scope))).toBe(raw);
    h.close.mockRejectedValueOnce(new Error('local closure failure'));
    await h.click('Encerrar pedido sem execução');
    expect(h.close).toHaveBeenCalledWith({ sessionScope: scope, intent: saved });
    expect(JSON.stringify(loadJournal115(h.storage, owner, scope))).toBe(raw);
    await h.click('Reenviar o mesmo pedido');
    expect(h.apply).toHaveBeenCalledTimes(2);
    expect(h.apply.mock.calls[1][0]).toEqual(h.apply.mock.calls[0][0]);
    expect(JSON.stringify(loadJournal115(h.storage, owner, scope))).toBe(raw);
    expect(h.storage.removeItem).not.toHaveBeenCalled();
  });

  it('corrupt journal or failed durable save freezes new submission and sends no mutation', async () => {
    const corrupt = storage115();
    corrupt.setItem(`cobrapro:reconciliacao115:${owner}:${scope}`, '{broken');
    const blocked = form115(corrupt);
    expect(blocked.html()).toContain('role="alert"');
    expect(blocked.text()).toContain('Preserve o armazenamento; não inicie outra correção');
    expect(blocked.button('Conferir vínculo').props.disabled).toBe(true);
    expect(blocked.apply).not.toHaveBeenCalled();
    const h = form115(); await prepare(h);
    h.storage.setItem.mockImplementation(() => { throw new Error('storage unavailable'); });
    await h.click(applyLabel);
    expect(h.text()).toContain('Nenhuma nova correção foi enviada');
    expect(h.apply).not.toHaveBeenCalled();
    expect(h.storage.removeItem).not.toHaveBeenCalled();
  });

  it('cleanup marks the real form inactive: late confirmed apply cannot publish state, clear journal or refetch', async () => {
    const h = form115(); await prepare(h);
    const pending = deferred<typeof result>(); h.apply.mockImplementation(() => pending.promise);
    await h.click(applyLabel);
    const saved = loadJournal115(h.storage, owner, scope);
    expect(saved).not.toBeNull();
    expect(h.button('Reenviar o mesmo pedido').props.disabled).toBe(true);
    h.cleanup(); const writes = h.writes();
    pending.resolve(result); await settle();
    expect(h.writes()).toBe(writes);
    expect(loadJournal115(h.storage, owner, scope)).toEqual(saved);
    expect(h.storage.removeItem).not.toHaveBeenCalled();
    expect(h.list.refetch).not.toHaveBeenCalled();
    expect(h.sessionQuery).not.toHaveBeenCalled();
  });

  it('cleanup also blocks late consult-confirmed and closure-not_executed callbacks, preserving the old journal', async () => {
    for (const fence of [false, true]) {
      const storage = storage115(); saveJournal115(storage, owner, scope, intent);
      const h = form115(storage); const pending = deferred<any>();
      if (fence) h.close.mockImplementation(() => pending.promise);
      else h.consult.mockImplementation(() => pending.promise);
      await h.click(fence ? 'Encerrar pedido sem execução' : 'Conferir resultado');
      h.cleanup(); const writes = h.writes();
      pending.resolve(fence ? { ownerId: owner, status: 'not_executed' } : { ownerId: owner, status: 'confirmed', result });
      await settle();
      expect(h.writes()).toBe(writes);
      expect(loadJournal115(storage, owner, scope)).toEqual(intent);
      expect(storage.removeItem).not.toHaveBeenCalled();
      expect(h.list.refetch).not.toHaveBeenCalled();
      expect(h.sessionQuery).not.toHaveBeenCalled();
    }
  });

  it('journal is owner+session scoped; only an authoritative matching confirmation/fence clears the active request', async () => {
    const storage = storage115(); saveJournal115(storage, owner, scope, intent);
    const otherSession = form115(storage, { owner, scope: otherScope });
    expect(otherSession.text()).not.toContain('Pedido aguardando confirmação');
    expect(otherSession.button('Conferir vínculo').props.disabled).toBe(false);
    const otherOwner = form115(storage, { owner: 82, scope });
    expect(otherOwner.text()).not.toContain('Pedido aguardando confirmação');
    expect(loadJournal115(storage, owner, scope)).toEqual(intent);
    const h = form115(storage);
    h.consult.mockResolvedValueOnce({ ownerId: 82, status: 'not_executed' });
    await h.click('Conferir resultado');
    expect(loadJournal115(storage, owner, scope)).toEqual(intent);
    h.consult.mockResolvedValueOnce({ ownerId: owner, status: 'confirmed', result: { ...result, contaId: 10 } });
    await h.click('Conferir resultado');
    expect(loadJournal115(storage, owner, scope)).toEqual(intent);
    h.consult.mockResolvedValueOnce({ ownerId: owner, status: 'confirmed', result });
    await h.click('Conferir resultado');
    expect(loadJournal115(storage, owner, scope)).toBeNull();
    expect(h.list.refetch).toHaveBeenCalledTimes(1);
    saveJournal115(storage, owner, scope, intent);
    const fenced = form115(storage);
    await fenced.click('Encerrar pedido sem execução');
    expect(loadJournal115(storage, owner, scope)).toBeNull();
    expect(fenced.text()).toContain('sem executar a correção');
    expect(fenced.list.refetch).toHaveBeenCalledTimes(1);
  });

  it('confirmed mutation clears and publishes only after a matching authoritative current session', async () => {
    const h = form115(); await prepare(h);
    await h.click(applyLabel);
    expect(h.sessionQuery).toHaveBeenCalledTimes(1);
    expect(h.sessionQuery.mock.calls[0]).toEqual([]);
    expect(loadJournal115(h.storage, owner, scope)).toBeNull();
    expect(h.text()).toContain('Vínculo do contrato #7 registrado');
    expect(h.list.refetch).toHaveBeenCalledTimes(1);
  });

  it.each(['mutation', 'lookup', 'fence'] as const)('%s preserves the journal and hides the result when the current session changes or fails', async mode => {
    for (const invalid of ['ownerB', 'scopeB', 'error'] as const) {
      const storage = storage115(); saveJournal115(storage, owner, scope, intent);
      const onSessionInvalid = vi.fn();
      const h = form115(storage, { owner, scope, onSessionInvalid });
      const response = deferred<any>();
      const label = mode === 'mutation' ? 'Reenviar o mesmo pedido' : mode === 'lookup' ? 'Conferir resultado' : 'Encerrar pedido sem execução';
      if (mode === 'mutation') h.apply.mockImplementation(() => response.promise);
      else if (mode === 'lookup') h.consult.mockImplementation(() => response.promise);
      else h.close.mockImplementation(() => response.promise);
      await h.click(label);
      expect(h.sessionQuery).not.toHaveBeenCalled();
      // Simulate a cookie change in another tab while the old operation is in flight.
      if (invalid === 'error') h.sessionQuery.mockRejectedValueOnce(new Error('session unavailable'));
      else h.sessionQuery.mockResolvedValueOnce({ ownerId: invalid === 'ownerB' ? 82 : owner, sessionScope: invalid === 'scopeB' ? otherScope : scope });
      response.resolve(mode === 'mutation' ? result : mode === 'lookup' ? { ownerId: owner, status: 'confirmed', result } : { ownerId: owner, status: 'not_executed' });
      await settle(); h.render();
      expect(h.sessionQuery).toHaveBeenCalledTimes(1);
      expect(onSessionInvalid).toHaveBeenCalledTimes(1);
      expect(loadJournal115(storage, owner, scope)).toEqual(intent);
      expect(storage.removeItem).not.toHaveBeenCalled();
      expect(h.list.refetch).not.toHaveBeenCalled();
      expect(h.text()).not.toContain('Vínculo do contrato #7 registrado');
      expect(h.text()).not.toContain('O banco confirmou a correção');
      expect(h.text()).not.toContain('O banco encerrou esta identificação');
    }
  });

  it.each(['mutation', 'lookup', 'fence'] as const)('%s cannot finish after unmount during authoritative session verification', async mode => {
    const storage = storage115(); saveJournal115(storage, owner, scope, intent);
    const onSessionInvalid = vi.fn();
    const h = form115(storage, { owner, scope, onSessionInvalid });
    const pending = deferred<any>(); h.sessionQuery.mockImplementation(() => pending.promise);
    h.consult.mockResolvedValueOnce({ ownerId: owner, status: 'confirmed', result });
    await h.click(mode === 'mutation' ? 'Reenviar o mesmo pedido' : mode === 'lookup' ? 'Conferir resultado' : 'Encerrar pedido sem execução');
    expect(h.sessionQuery).toHaveBeenCalledTimes(1);
    expect(h.button('Reenviar o mesmo pedido').props.disabled).toBe(true);
    h.cleanup(); const writes = h.writes();
    pending.resolve({ ownerId: owner, sessionScope: scope }); await settle();
    expect(h.writes()).toBe(writes);
    expect(loadJournal115(storage, owner, scope)).toEqual(intent);
    expect(storage.removeItem).not.toHaveBeenCalled();
    expect(h.list.refetch).not.toHaveBeenCalled();
    expect(onSessionInvalid).not.toHaveBeenCalled();
  });
});

describe('documento opcional117 — formulário real AST/VM, sem execução financeira', () => {
  it.each(['', '   ', 'abc', ' Extrato original de novembro de 2026 '])('aceita referência %j somente após confirmação específica e salva descrição verdadeira', async reference => {
    const h = form115(); await prepare(h);
    docs(h, intent.motivo, reference);
    expect(h.button(applyLabel).props.disabled).toBe(true);
    h.button(applyLabel).props.onClick(); await settle();
    expect(h.apply).not.toHaveBeenCalled();
    h.change(h.find(e => e.type === 'input' && e.props.type === 'checkbox'), true);
    expect(h.button(applyLabel).props.disabled).toBe(false);
    h.apply.mockRejectedValueOnce(new Error('Resposta local perdida'));
    await h.click(applyLabel);
    const saved = loadJournal115(h.storage, owner, scope)!;
    expect(intent115Schema.safeParse(saved).success).toBe(true);
    expect(saved).toMatchObject({ contratoId: 7, contaId: 9, motivo: intent.motivo, evidencia: evidenciaOpcional117(reference) });
    if (!reference.trim()) {
      expect(saved.evidencia).toBe('Sem documento informado. Conta original confirmada pelo responsável nesta operação.');
      expect(saved.evidencia).not.toContain('comprova');
    }
    const first = JSON.stringify(h.apply.mock.calls[0][0]);
    h.apply.mockRejectedValueOnce(new Error('Ainda sem resposta'));
    await h.click('Reenviar o mesmo pedido');
    expect(JSON.stringify(h.apply.mock.calls[1][0])).toBe(first);
    expect(JSON.stringify(loadJournal115(h.storage, owner, scope))).toBe(JSON.stringify(saved));
  });

  it('sem documento não ignora lista/cotação stale, conflito, conta divergente ou pedido pendente', async () => {
    const h = form115(); await prepare(h); docs(h, intent.motivo, '');
    h.change(h.find(e => e.type === 'input' && e.props.type === 'checkbox'), true);
    const cases: Array<() => () => void> = [
      () => { h.list.isFetching = true; return () => { h.list.isFetching = false; }; },
      () => { h.quote.isError = true; return () => { h.quote.isError = false; }; },
      () => { h.quote.data!.elegivel = false; return () => { h.quote.data!.elegivel = true; }; },
      () => { h.quote.data!.contaId = 10; return () => { h.quote.data!.contaId = 9; }; },
      () => { h.list.data!.contratos[0].estado = 'conflito'; return () => { h.list.data!.contratos[0].estado = 'pendente'; }; },
    ];
    for (const change of cases) {
      const restore = change(); h.render(); expect(h.button(applyLabel).props.disabled).toBe(true);
      h.button(applyLabel).props.onClick(); await settle(); expect(h.apply).not.toHaveBeenCalled();
      restore(); h.render(); expect(h.button(applyLabel).props.disabled).toBe(false);
    }
    h.apply.mockRejectedValueOnce(new Error('Sem confirmação'));
    await h.click(applyLabel);
    expect(h.button(applyLabel).props.disabled).toBe(true);
    expect(h.button('Conferir vínculo').props.disabled).toBe(true);
    expect(h.apply).toHaveBeenCalledTimes(1);
  });
});
