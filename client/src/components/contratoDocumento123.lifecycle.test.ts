// @vitest-environment node
// Preparado, não executado pelo autor. React19/TanStack/tRPC reais; host DOM88
// mínimo já existente. Componente integral compilado com imports allowlisted,
// transporte observable em memória e PDF controlado. Não é browser/E2E.
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { hashKey, QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { createTRPCReact, getQueryKey } from '@trpc/react-query';
import { createTRPCUntypedClient } from '@trpc/client';
import { observable } from '@trpc/server/observable';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as protocol from '../../../shared/contratoDocumento123';
import { int32_51 } from '../../../shared/obrigacoes51';
import { memoryDom88 } from '../lib/loan88.memory-dom';

const scopeA = 'a'.repeat(64), scopeB = 'b'.repeat(64);
function documentFixture(ownerId = 41, sessionScope = scopeA) {
  const credor = { nomeEmpresa: 'Credor fixture', documento: null, telefone: null, endereco: null,
    logoUrl: null, pixKey: null, tipoPix: null, nomeCobranca: null };
  return { version: 'contrato_documento123_v1', ownerId, sessionScope, contratoId: 1, clienteId: 2,
    contrato: { id: 1, modalidade: 'mensal', status: 'ativo', valorPrincipal: '100.00', taxaJuros: '10.0000', tipoTaxa: 'mensal',
      numeroParcelas: 1, valorParcela: '110.00', dataInicio: '2026-11-01', dataVencimentoPrimeira: '2026-11-26',
      descricao: null, observacoes: null, multaAtraso: '2.00', jurosMoraDiario: '0.033' },
    cliente: { nome: 'Devedor fixture', cpfCnpj: 'DEV-DOC', telefone: null, endereco: null }, credor,
    logoPublicBaseUrl: null, camposCredorAusentes: protocol.camposCredor123.filter(k => credor[k] === null),
    parcelas: [{ id: 3, contratoId: 1, clienteId: 2, numeroParcela: 1, valorOriginal: '110.00', valorPago: '0.00',
      dataVencimento: '2026-11-26', dataPagamento: null, status: 'pendente' }] };
}
type Boundary = 'auth' | 'sessao' | 'documento' | 'logo-pdf' | 'final-auth' | 'final-sessao';
async function drain() { for (let i = 0; i < 5; i++) { await Promise.resolve(); await new Promise<void>(r => setTimeout(r, 0)); } }
afterEach(() => vi.unstubAllGlobals());

async function fixture(boundary: Boundary | null, verify: (f: any) => Promise<void>) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const forbidden = vi.fn(() => { throw Error('Sem rede/storage/writers no teste123'); });
  vi.stubGlobal('fetch', forbidden);
  const dom = memoryDom88(); vi.stubGlobal('window', dom.window); vi.stubGlobal('document', dom.document);
  const trpc: any = createTRPCReact<any>(), qc = new QueryClient();
  const save = vi.fn(), success = vi.fn(), error = vi.fn(), warning = vi.fn();
  let button: any, release: (() => void) | undefined, pdfArgs: any, pendingPdf: (() => void) | undefined;
  const operations: any[] = []; let owner = 41, scope = scopeA;
  const counts: Record<string, number> = {};
  const client = createTRPCUntypedClient({ links: [() => ({ op }: any) => observable<any>(sink => {
    if (op.type !== 'query' || !['auth.me', 'contratos.historicoSessao', 'contratos.documento123'].includes(op.path)) return forbidden();
    operations.push({ path: op.path, input: op.input }); counts[op.path] = (counts[op.path] ?? 0) + 1;
    const n = counts[op.path];
    const data = op.path === 'auth.me' ? { id: owner } : op.path === 'contratos.historicoSessao' ? { ownerId: owner, sessionScope: scope } : documentFixture(owner, scope);
    const emit = () => { sink.next({ result: { data } }); sink.complete(); };
    const hold = (boundary === 'auth' && op.path === 'auth.me' && n === 1) ||
      (boundary === 'sessao' && op.path === 'contratos.historicoSessao' && n === 2) ||
      (boundary === 'documento' && op.path === 'contratos.documento123') ||
      (boundary === 'final-auth' && op.path === 'auth.me' && n === 2) ||
      (boundary === 'final-sessao' && op.path === 'contratos.historicoSessao' && n === 3);
    if (hold) release = emit; else emit();
    return () => undefined;
  })] });
  const fakePdf = vi.fn(async (dados: any, guard: any) => {
    pdfArgs = dados;
    if (boundary === 'logo-pdf') await new Promise<void>(r => { pendingPdf = r; });
    if (!guard.vigente()) return false;
    const confirmed = await guard.confirmarSessao();
    if (!confirmed || !guard.vigente()) return false;
    save(); return true;
  });
  const libraries: Record<string, unknown> = {
    react: React, 'react/jsx-runtime': jsxRuntime,
    '@trpc/react-query': { getQueryKey }, '@tanstack/react-query': { hashKey, useQueryClient },
    'lucide-react': { Download: () => null }, sonner: { toast: { success, error, warning } },
    '@/components/ui/button': { Button: (props: any) => { button = props; return React.createElement('p', null, 'PDF'); } },
    '@/lib/trpc': { trpc }, '@/lib/gerarPdfContrato': { gerarPdfContrato: fakePdf },
    '../../../shared/contratoDocumento123': protocol, '../../../shared/obrigacoes51': { int32_51 },
  };
  const source = readFileSync(new URL('./BotaoDocumento123.tsx', import.meta.url), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const module = { exports: {} as any };
  new Function('require', 'module', 'exports', js)((name: string) => {
    if (!(name in libraries)) throw Error('Import123 fora da allowlist: ' + name);
    return libraries[name];
  }, module, module.exports);
  const RealButton = module.exports.BotaoDocumento123;
  const authKey = getQueryKey(trpc.auth.me, undefined, 'query');
  qc.setQueryData(authKey, { id: 41 }); // cache real pré-carregado; sessão deve ser revalidada
  const errors: unknown[] = [];
  const renderer = createRoot(dom.container as any, { onUncaughtError: e => errors.push(e), onRecoverableError: e => errors.push(e) });
  let unmounted = false;
  const render = async (contratoId = 1) => {
    await act(async () => { renderer.render(React.createElement(QueryClientProvider, { client: qc },
      React.createElement(trpc.Provider, { client, queryClient: qc }, React.createElement(RealButton, { contratoId, clienteId: 2 })))); await drain(); });
    await act(async () => { await drain(); });
  };
  const unmount = async () => { if (!unmounted) { unmounted = true; await act(async () => { renderer.unmount(); await drain(); }); } };
  const click = async () => {
    expect(button.disabled).toBe(false);
    await act(async () => { void button.onClick({ stopPropagation() {} }); await drain(); });
  };
  const releaseAll = async () => {
    expect(release || pendingPdf).toBeDefined();
    await act(async () => { const r = release; release = undefined; r?.(); const p = pendingPdf; pendingPdf = undefined; p?.(); await drain(); });
  };
  const sessionQueries = () => qc.getQueryCache().getAll().filter(q => JSON.stringify(q.queryKey[0]) === JSON.stringify(['contratos', 'historicoSessao']));
  const documentQueries = () => qc.getQueryCache().getAll().filter(q => JSON.stringify(q.queryKey[0]) === JSON.stringify(['contratos', 'documento123']));
  try {
    expect(React.version).toMatch(/^19\./); await render();
    await verify({ qc, authKey, save, success, error, fakePdf, operations, click, releaseAll, render, unmount,
      button: () => button, pdfArgs: () => pdfArgs, sessionQueries, documentQueries,
      setServer: (o: number, s: string) => { owner = o; scope = s; } });
    expect(errors).toEqual([]); expect(forbidden).not.toHaveBeenCalled();
  } finally { await unmount(); qc.clear(); }
}

describe('documento123 lifecycle React19/TanStack real', () => {
  it('refetch próprio não autoinvalida; clique duplo gera uma única consulta/save; payload real devedor separado', async () => {
    await fixture(null, async (f: any) => {
      const handler = f.button().onClick;
      await act(async () => { void handler({ stopPropagation() {} }); void handler({ stopPropagation() {} }); await drain(); });
      expect(f.save).toHaveBeenCalledOnce(); expect(f.success).toHaveBeenCalledOnce();
      expect(f.operations.filter((o: any) => o.path === 'contratos.documento123')).toHaveLength(1);
      expect(f.pdfArgs()).toMatchObject({ clienteCpfCnpj: 'DEV-DOC', credor: { nomeEmpresa: 'Credor fixture' }, totalPagar: 110 });
      expect(f.error).not.toHaveBeenCalled(); expect(f.button().disabled).toBe(false);
    });
  });
  for (const boundary of ['auth', 'sessao', 'documento', 'logo-pdf', 'final-auth', 'final-sessao'] as const) {
    it.each(['A-B', 'A-B-A', 'scope-ABA', 'unmount', 'contrato'] as const)(`${boundary}: %s revoga trabalho antes/depois do await`, async transition => {
      await fixture(boundary, async (f: any) => {
        await f.click(); expect(f.save).not.toHaveBeenCalled();
        if (transition === 'unmount') await f.unmount();
        else if (transition === 'contrato') await f.render(9);
        else await act(async () => {
          if (transition === 'scope-ABA') {
            const q = f.sessionQueries().find((q: any) => q.getObserversCount() > 0);
            expect(q).toBeDefined();
            q.setData({ ownerId: 41, sessionScope: scopeB });
            q.setData({ ownerId: 41, sessionScope: scopeA });
          } else {
            f.qc.setQueryData(f.authKey, { id: 42 });
            if (transition === 'A-B-A') f.qc.setQueryData(f.authKey, { id: 41 });
          }
          await drain();
        });
        await f.releaseAll();
        expect(f.save).not.toHaveBeenCalled(); expect(f.success).not.toHaveBeenCalled(); expect(f.error).not.toHaveBeenCalled();
      });
    });
  }
  it('hash privado muda em ABA e cache antigo não satisfaz consulta nova nem deduplica voo antigo', async () => {
    await fixture('documento', async (f: any) => {
      await f.click();
      const old = f.documentQueries().find((q: any) => q.state.fetchStatus === 'fetching'); expect(old).toBeDefined();
      const oldHash = old.queryHash;
      await act(async () => { f.qc.setQueryData(f.authKey, { id: 42 }); f.qc.setQueryData(f.authKey, { id: 41 }); await drain(); });
      // Resposta tardia pode preencher somente a key privada antiga, nunca gerar PDF.
      await f.releaseAll(); expect(f.fakePdf).not.toHaveBeenCalled();
      await act(async () => { await drain(); });
      expect(f.documentQueries().filter((q: any) => q.getObserversCount() > 0).every((q: any) => q.queryHash !== oldHash)).toBe(true);
      await f.click(); expect(f.operations.filter((o: any) => o.path === 'contratos.documento123')).toHaveLength(2);
      await f.releaseAll(); expect(f.save).toHaveBeenCalledOnce();
    });
  });
});
