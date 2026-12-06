import { afterEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import {
  resumoConsultas109,
  textosObservacao109,
  PRAZO_OBSERVACAO109_MS,
  type TipoObservacao109,
} from "../client/src/lib/observacoesDisponibilidade109";
import { ObservacaoDisponibilidade109 } from "../client/src/components/ObservacaoDisponibilidade109";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (_key: string, options: { defaultValue: string }) => options.defaultValue }),
}));

const clients: QueryClient[] = [];
afterEach(() => {
  for (const client of clients) client.clear();
  clients.length = 0;
  vi.restoreAllMocks();
});

function client() {
  const c = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  clients.push(c);
  return c;
}

function active(c: QueryClient, key: string) {
  const queryKey = [[key], { type: "query" }] as const;
  c.setQueryData(queryKey, { private: "never-render-this" });
  const observer = new QueryObserver(c, { queryKey, staleTime: Infinity, queryFn: async () => ({ private: "never-render-this" }) });
  const unsubscribe = observer.subscribe(() => {});
  const query = c.getQueryCache().find({ queryKey })!;
  return { query, observer, unsubscribe };
}

function failed(query: ReturnType<typeof active>["query"]) {
  query.setState({ status: "error", fetchStatus: "idle", error: new Error("private backend details") });
}

describe("observacoes109 — estados de consultas existentes", () => {
  it("não cria consultas, RPCs ou fetch para produzir o resumo", () => {
    const c = client();
    expect(resumoConsultas109(c)).toBe("0:0");
    expect(c.getQueryCache().getAll()).toHaveLength(0);
  });
  it("uma consulta ativa com erro é sinalizada mesmo com dados antigos", () => {
    const c = client(); const q = active(c, "emprestimos"); failed(q.query);
    expect(resumoConsultas109(c)).toBe("1:0");
    q.unsubscribe();
  });
  it("ignora erro de consulta inativa de outra tela", () => {
    const c = client(); const q = active(c, "caixa"); failed(q.query); q.unsubscribe();
    expect(resumoConsultas109(c)).toBe("0:0");
  });
  it("ignora consulta que permanece observada mas está desabilitada", () => {
    const c = client(); const q = active(c, "relatorios"); failed(q.query);
    q.observer.setOptions({ queryKey: q.query.queryKey, enabled: false });
    expect(resumoConsultas109(c)).toBe("0:0"); q.unsubscribe();
  });
  it("a sessão tem observação própria e não vira erro financeiro genérico", () => {
    const c = client(); const q = active(c, "auth"); failed(q.query);
    expect(resumoConsultas109(c)).toBe("0:0"); q.unsubscribe();
  });
  it("consulta pendente não é exibida como falha concluída", () => {
    const c = client(); const q = active(c, "clientes");
    q.query.setState({ status: "pending", fetchStatus: "fetching" });
    expect(resumoConsultas109(c)).toBe("0:1"); q.unsubscribe();
  });
  it("consulta pausada e não confirmada participa da espera", () => {
    const c = client(); const q = active(c, "parcelas");
    q.query.setState({ status: "pending", fetchStatus: "paused" });
    expect(resumoConsultas109(c)).toBe("0:1"); q.unsubscribe();
  });
  it("refetch de sucesso não gera aviso de falha nem demora de primeiro carregamento", () => {
    const c = client(); const q = active(c, "clientes");
    q.query.setState({ status: "success", fetchStatus: "fetching" });
    expect(resumoConsultas109(c)).toBe("0:0"); q.unsubscribe();
  });
  it("recuperação confirmada remove o estado de falha", () => {
    const c = client(); const q = active(c, "caixa"); failed(q.query);
    expect(resumoConsultas109(c)).toBe("1:0");
    q.query.setState({ status: "success", fetchStatus: "idle", error: null });
    expect(resumoConsultas109(c)).toBe("0:0"); q.unsubscribe();
  });
  it("falhas e pendências são contadas separadamente", () => {
    const c = client(); const a = active(c, "caixa"), b = active(c, "parcelas"); failed(a.query);
    b.query.setState({ status: "pending", fetchStatus: "fetching" });
    expect(resumoConsultas109(c)).toBe("1:1"); a.unsubscribe(); b.unsubscribe();
  });
  it("o prazo é somente de apresentação, com 30 segundos", () => {
    expect(PRAZO_OBSERVACAO109_MS).toBe(30_000);
  });
});

describe("observacoes109 — mensagens passivas e honestas", () => {
  for (const tipo of Object.keys(textosObservacao109) as TipoObservacao109[]) {
    it(`${tipo}: informa significado/próximo passo sem ação ou dados privados`, () => {
      const html = renderToStaticMarkup(React.createElement(ObservacaoDisponibilidade109, { tipo }));
      expect(html).toContain('role="note"');
      expect(html).toContain(`data-observacao109="${tipo}"`);
      expect(html).toContain(textosObservacao109[tipo].titulo);
      expect(html).not.toMatch(/<(button|form|input|a)\b/);
      expect(html).not.toContain("never-render-this");
      expect(html).not.toContain("private backend details");
      expect(textosObservacao109[tipo].significado.length).toBeGreaterThan(40);
      expect(textosObservacao109[tipo].proximoPasso.length).toBeGreaterThan(40);
    });
  }
  it("só a modalidade registro afirma que o registro foi encontrado", () => {
    expect(textosObservacao109.registro.significado).toContain("registro foi encontrado");
    expect(textosObservacao109.consulta.significado).not.toContain("registro foi encontrado");
    expect(textosObservacao109.arquivo.significado).toContain("conteúdo também não está confirmado");
  });
  it("resultado incerto nunca recomenda reenviar, apagar UUID ou cadastrar novamente", () => {
    expect(textosObservacao109.operacao.proximoPasso).toContain("Não repita");
    expect(textosObservacao109.operacao.proximoPasso).toContain("preservando seu pedido e identificador");
    expect(textosObservacao109.operacao.significado).toContain("não comprova que nenhuma alteração ocorreu");
  });
  it("consulta parcial não apresenta ausência ou zero como dívida confirmada", () => {
    expect(textosObservacao109.parcial.significado).toContain("não representam todos os registros");
    expect(textosObservacao109.parcial.proximoPasso).toContain("não recadastre");
    expect(textosObservacao109.parcial.proximoPasso).toContain("saldo zero");
  });
});
