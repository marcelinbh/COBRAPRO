import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryObserver, onlineManager } from "@tanstack/react-query";
const h = vi.hoisted(() => ({ query: {} as any, mutate: vi.fn(), navigate: vi.fn(), legacyFineModal: vi.fn(), sessionReadRefetch: vi.fn() }));
vi.mock('@/lib/useComprovantes35Ro', () => {
  const forbidden = (..._args: any[]): never => { throw Error('Comprovantes35 RO inerte neste harness antigo'); };
  return { useComprovantes35Ro: () => ({
    parcelas: [], parcelaId: null, pagina: null, ordinal: 1, selecionada: null, busy: false, habilitada: false, erro: null,
    buscar: forbidden, gerar: forbidden, selecionar: forbidden, filtrar: forbidden, prepararProxima: forbidden,
  }) };
});
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: "pt" } }) }));
vi.mock("wouter", () => ({ useLocation: () => ["/emprestimos", h.navigate], useParams: () => ({ id: '31' }) }));
vi.mock("@/lib/trpc", () => ({ trpc: {
  useUtils: () => new Proxy({}, { get: () => ({ invalidate: vi.fn() }) }),
  recebimentosLegados: { comprovante: { useQuery: () => ({ data: undefined, isPending: false, isLoading: false, isError: false, isFetching: false, refetch: async () => { throw Error('Comprovante79 inerte neste harness antigo'); } }) } }, auth: { me: { useQuery: () => ({ data: { id: 41 }, isFetching: false, isLoading: false, isPending: false, isError: false }) } },
  contratos: { listLeituraSegura: { useQuery: () => h.query }, listComParcelas: { useQuery: () => h.query }, obterDetalhes: { useQuery: () => h.query }, historico: { useQuery: () => ({ data: undefined, isPending: false, isLoading: false, isError: false, isFetching: false, refetch: vi.fn() }) }, historicoSessao: { useQuery: () => ({ data: { ownerId: 41, sessionScope: '4'.repeat(64) }, isPending: false, isLoading: false, isError: false, isFetching: false, refetch: h.sessionReadRefetch }) }, editarJuros: { useMutation: () => ({ mutate: h.mutate }) }, aplicarMulta: { useMutation: () => ({ mutate: h.mutate }) } },
  parcelas: new Proxy({}, { get: () => ({ useMutation: () => ({ mutate: h.mutate }) }) }),
  configuracoes: { get: { useQuery: () => ({ data: {} }) } },
  caixa: { contas: { useQuery: () => ({ data: [] }) } },
  cobradores: { list: { useQuery: () => ({ data: [] }) } },
  whatsapp: { recebimentos: { useQuery: () => ({ data: undefined }) }, cobrarLote: { useMutation: () => ({ mutate: h.mutate }) } },
  etiquetasLista67: { criar: { useMutation: () => ({ mutateAsync: h.mutate }) }, remover: { useMutation: () => ({ mutateAsync: h.mutate }) }, aplicar: { useMutation: () => ({ mutateAsync: h.mutate }) } },
  cobrancaLista64: { enviar: { useMutation: () => ({ mutateAsync: h.mutate }) } },
} }));
import Emprestimos from "./Emprestimos";
import EmprestimoDetalhes from "./EmprestimoDetalhes";
const source = readFileSync(new URL("./Emprestimos.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("Emprestimos.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function nodesWhere(root: ts.Node, predicate: (n: ts.Node) => boolean) {
  const results: ts.Node[] = [];
  function walk(n: ts.Node) { if (predicate(n)) results.push(n); ts.forEachChild(n, walk); }
  walk(root); return results;
}
const card = nodesWhere(ast, n => ts.isFunctionDeclaration(n) && n.name?.getText(ast) === "EmprestimoCardCobra")[0];
function clickCardButton(fragment: string) {
  const button = nodesWhere(card, n => ts.isJsxElement(n) && n.openingElement.tagName.getText(ast) === "Button" && n.getText(ast).includes(fragment))[0] as ts.JsxElement;
  expect(button).toBeDefined();
  const attr = button.openingElement.attributes.properties.find(a => ts.isJsxAttribute(a) && a.name.getText(ast) === "onClick") as ts.JsxAttribute;
  const expr = (attr.initializer as ts.JsxExpression).expression!.getText(ast);
  new Function("setLocation", "emp", "setShowAplicarMultaModal", `return (${expr})();`)(h.navigate, { id: 31 }, h.legacyFineModal);
}
const emptyList60 = () => ({ version: 'loan_list_read_v1', userId: 41, items: [],
  coverage: { scopedContracts: 0, validatedContracts: 0, unavailableContracts: 0, complete: true, label: 'validados somente' },
  totals: { label: 'validados somente', values: { capital: 0, totalReceber: 0, totalPago: 0 } }, warning: null });
beforeEach(() => {
  vi.clearAllMocks(); vi.stubGlobal("React", React);
  h.query = { data: emptyList60(), isPending: false, isLoading: false, isError: false, isFetching: false, refetch: vi.fn() };
});
afterEach(() => vi.unstubAllGlobals());
describe("Empréstimos: novo cadastro independente da leitura e entrada segura de pagamentos", () => {
  it.each([{ isError: true }, { isLoading: true }, { isLoading: true, isError: true }])("Novo permanece acessível durante falha/carregamento %j", flags => {
    Object.assign(h.query, flags);
    const html = renderToStaticMarkup(React.createElement(Emprestimos));
    expect(html).toContain("Novo empréstimo");
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>[^<]*Novo empréstimo/);
    expect(html).not.toContain("Nenhum empréstimo encontrado"); expect(h.mutate).not.toHaveBeenCalled();
  });
  it("refetch em erro não apresenta cache, saldo zero ou sugestão de recriar dívida", () => {
    h.query.isError = true;
    h.query.data = [{ ...{ id: 1, clienteId: 2, clienteNome: "Cache antigo não apresentar", valorPrincipal: "999999.00", totalReceber: 999999, parcelasComAtraso: [], modalidade: "mensal" } }];
    const html = renderToStaticMarkup(React.createElement(Emprestimos));
    expect(html).toContain("Tentar consulta segura novamente"); expect(html).toContain("Não cadastre novamente uma dívida existente");
    expect(html).not.toContain("Cache antigo não apresentar"); expect(html).not.toContain("999.999");
  });
  it("vazio confirmado continua vazio sem erro inventado", () => {
    const html = renderToStaticMarkup(React.createElement(Emprestimos));
    expect(html).toContain("Nenhum empréstimo no escopo confirmado."); expect(html).not.toContain("indisponível para a sessão confirmada");
  });
  it("observer real pendente/pausado sem dados não apresenta ausência de empréstimos", () => {
    const client = new QueryClient();
    const onlineBefore = onlineManager.isOnline();
    onlineManager.setOnline(false);
    const queryFn = vi.fn().mockResolvedValue([]);
    const observer = new QueryObserver(client, { queryKey: ["paused-loan-list"], queryFn, retry: false });
    const unsubscribe = observer.subscribe(() => {});
    try {
      h.query = observer.getCurrentResult();
      expect(h.query).toMatchObject({ status: "pending", fetchStatus: "paused", isPending: true, isLoading: false, isError: false, data: undefined });
      const html = renderToStaticMarkup(React.createElement(Emprestimos));
      expect(html).toContain("Confirmando vínculos da consulta segura...");
      expect(html).toContain("Novo empréstimo");
      expect(html).not.toContain("Nenhum empréstimo encontrado");
      expect(html).not.toContain("loans.manageLoans");
      expect(queryFn).not.toHaveBeenCalled();
      expect(h.mutate).not.toHaveBeenCalled();
    } finally {
      unsubscribe(); client.clear(); onlineManager.setOnline(onlineBefore);
    }
  });
  it.each([
    { data: undefined, isPending: false, isLoading: false, isFetching: false },
    { data: emptyList60(), isPending: false, isLoading: false, isFetching: true },
  ])("sem resposta ou vazio em reconferência não é vazio confirmado %j", flags => {
    Object.assign(h.query, flags);
    const html = renderToStaticMarkup(React.createElement(Emprestimos));
    expect(html).toContain("Confirmando vínculos da consulta segura...");
    expect(html).toContain("Novo empréstimo");
    expect(html).not.toContain("Nenhum empréstimo encontrado");
    expect(html).not.toContain("loans.manageLoans");
    expect(h.mutate).not.toHaveBeenCalled();
  });
  it.each(["Receber / conferir", "Receber / renovar", "t('loans.details')", "Alterar juros, valores ou vencimentos", "Aplicar Multa"])("handler real %s abre a ficha de origem e não executa mutação antiga", fragment => {
    clickCardButton(fragment);
    expect(h.navigate).toHaveBeenCalledWith("/emprestimos/31"); expect(h.mutate).not.toHaveBeenCalled();
    expect(h.legacyFineModal).not.toHaveBeenCalled();
  });
  it("nenhum card monta PagamentoModal ou EditarEmprestimoModal mesmo em modo pasta", () => {
    const mounted = nodesWhere(card, n => (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) && ["PagamentoModal", "EditarEmprestimoModal"].includes(n.tagName.getText(ast)));
    expect(mounted).toHaveLength(0);
    expect(source).toContain("{grupo.emprestimos.map(emp => (");
  });
});

describe('Ficha: falha não apaga contrato nem apresenta cache como certificado', () => {
  beforeEach(() => { h.query.data = []; });
  it('observer real pendente/pausado não informa que o empréstimo não existe', () => {
    const client = new QueryClient();
    const onlineBefore = onlineManager.isOnline();
    onlineManager.setOnline(false);
    const queryFn = vi.fn().mockResolvedValue(null);
    const observer = new QueryObserver(client, { queryKey: ['paused-loan-details'], queryFn, retry: false });
    const unsubscribe = observer.subscribe(() => {});
    try {
      h.query = observer.getCurrentResult();
      expect(h.query).toMatchObject({ status: 'pending', fetchStatus: 'paused', isPending: true, isLoading: false, data: undefined });
      const html = renderToStaticMarkup(React.createElement(EmprestimoDetalhes));
      expect(html).toContain('Carregando ficha do empréstimo');
      expect(html).toContain('Voltar para Empréstimos');
      expect(html).not.toContain('loanDetails.loanNotFound');
      expect(queryFn).not.toHaveBeenCalled(); expect(h.mutate).not.toHaveBeenCalled();
    } finally {
      unsubscribe(); client.clear(); onlineManager.setOnline(onlineBefore);
    }
  });
  it.each([
    { data: undefined, isPending: false, isLoading: false, isFetching: false },
    { data: null, isPending: false, isLoading: false, isFetching: true },
  ])('ausência sem resposta final ou em reconferência não é contrato inexistente %j', flags => {
    Object.assign(h.query, flags);
    const html = renderToStaticMarkup(React.createElement(EmprestimoDetalhes));
    expect(html).toContain('Carregando ficha do empréstimo');
    expect(html).toContain('Voltar para Empréstimos');
    expect(html).not.toContain('loanDetails.loanNotFound'); expect(h.mutate).not.toHaveBeenCalled();
  });
  it.each([undefined, { id: 31, clienteNome: 'Nome do cache não mostrar' }])('erro de leitura com data %j é recuperável e não vira não encontrado', data => {
    Object.assign(h.query, { data, isError: true });
    const html = renderToStaticMarkup(React.createElement(EmprestimoDetalhes));
    expect(html).toContain('Não foi possível carregar a ficha'); expect(html).toContain('Tentar novamente');
    expect(html).not.toContain('loanDetails.loanNotFound'); expect(html).not.toContain('Nome do cache não mostrar'); expect(h.mutate).not.toHaveBeenCalled();
  });
  it('ausência confirmada mantém mensagem de não encontrado', () => {
    h.query.data = null;
    const html = renderToStaticMarkup(React.createElement(EmprestimoDetalhes));
    expect(html).toContain('loanDetails.loanNotFound'); expect(html).not.toContain('Não foi possível carregar a ficha');
  });
});
