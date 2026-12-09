import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import * as finance from "../../../shared/finance";
import { calcularMultimodal } from "../../../shared/emprestimosMultimodalCalculo";
import { valorCadastroEmprestimo116 } from "../../../shared/cadastroEmprestimo116";
import pt from "../i18n/locales/pt-BR.json";
import es from "../i18n/locales/es.json";

const h = vi.hoisted(() => ({ current: null as any, language: "pt-BR", t: null as any,
  location: vi.fn(), config: vi.fn(), pdf: vi.fn(), table: vi.fn(), docs: [] as any[],
}));
vi.mock("react", async original => {
  const actual = await original<typeof React>();
  return { ...actual,
    useState: (initial: any) => {
      const r = h.current, i = r.cursor++;
      if (!(i in r.values)) r.values[i] = typeof initial === "function" ? initial() : initial;
      return [r.values[i], (next: any) => { r.values[i] = typeof next === "function" ? next(r.values[i]) : next; }];
    },
    useCallback: (fn: any) => fn,
  };
});
vi.mock("@/components/ui/card", () => ({ Card: "article", CardContent: "div", CardHeader: "header", CardTitle: "h2" }));
vi.mock("@/components/ui/button", () => ({ Button: "button" }));
vi.mock("@/components/ui/input", () => ({ Input: "input" }));
vi.mock("@/components/ui/label", () => ({ Label: "label" }));
vi.mock("@/components/ui/select", () => ({ Select: "select", SelectContent: "div", SelectItem: "option", SelectTrigger: "div", SelectValue: "span" }));
vi.mock("@/components/ui/badge", () => ({ Badge: "span" }));
vi.mock("@/components/ui/separator", () => ({ Separator: "hr" }));
vi.mock("@/components/ui/switch", () => ({ Switch: "switch" }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: h.t, i18n: { language: h.language } }) }));
vi.mock("wouter", () => ({ useLocation: () => ["/simulador", h.location] }));
vi.mock("@/lib/trpc", () => ({ trpc: { configuracoes: { get: { useQuery: h.config } } } }));
vi.mock("jspdf", () => ({ default: class { constructor() { h.pdf(); const doc = {
  setFontSize: vi.fn(), setFont: vi.fn(), setTextColor: vi.fn(), text: vi.fn(), addImage: vi.fn(), save: vi.fn(),
}; h.docs.push(doc); return doc; } } }));
vi.mock("jspdf-autotable", () => ({ default: h.table }));
import Simulador from "./Simulador";

// Hooks executam o componente e os handlers reais. Só UI, config, PDF e navegação são fronteiras.
class UI {
  cursor = 0; values: any[] = []; tree: any;
  constructor(private component: any = Simulador) { this.render(); }
  render() { this.cursor = 0; h.current = this; this.tree = this.component(); return this; }
  nodes(type?: any, root = this.tree) {
    const list: any[] = [];
    const walk = (n: any) => {
      if (Array.isArray(n)) return n.forEach(walk);
      if (!n || typeof n !== "object") return;
      if (!type || n.type === type) list.push(n);
      walk(n.props?.children);
    };
    walk(root); return list;
  }
  text(root = this.tree): string {
    const walk = (n: any): string => n == null || typeof n === "boolean" ? "" : Array.isArray(n) ? n.map(walk).join(" ") : typeof n === "object" ? walk(n.props?.children) : String(n);
    return walk(root).replace(/\s+/g, " ");
  }
  button(label: string, root = this.tree) {
    const node = this.nodes("button", root).find(n => this.text(n).includes(label));
    if (!node) throw Error(`Botão ausente: ${label}`);
    return node;
  }
  click(label: string, root = this.tree) { this.button(label, root).props.onClick(); return this.render(); }
  change(node: any, value: string) { node.props.onChange({ target: { value } }); return this.render(); }
  choose(mod: string) { this.nodes("select")[0].props.onValueChange(mod); return this.render(); }
  compare(checked = true) { this.nodes("switch")[0].props.onCheckedChange(checked); return this.render(); }
  principal(value: string) { return this.change(this.nodes("input")[0], value); }
  taxa(value: string) { return this.change(this.nodes("input").filter(n => n.props.placeholder === "0,00").at(-1), value); }
  n(value: string) { return this.change(this.nodes("input").find(n => n.props.type === "number"), value); }
  desired(value: string) { return this.change(this.nodes("input").find(n => n.props.placeholder === "Ex: 300,00"), value); }
  date(value: string) { return this.change(this.nodes("input").find(n => n.props.type === "date"), value); }
  calc() { return this.click(h.t(this.nodes("switch")[0].props.checked ? "simulator.compareModalities" : "simulator.calculate")); }
  row(mod: string) {
    const node = this.nodes("tr").find(n => n.key === mod);
    if (!node) throw Error(`Linha ausente: ${mod}`);
    return node;
  }
  // Lê a saída do estado real, sem substituir handlers nem fórmulas da aplicação.
  result() { return this.values[6]; }
  comparisons() { return this.values[10] as any[]; }
}
function fill(r: UI, mod = "emprestimo_diario", principal = "1000", taxa = "10", n = "3") {
  return r.choose(mod).principal(principal).taxa(taxa).n(n).date("2026-11-10");
}
function oracle(principal = "1000", taxa = "10", n = 3) {
  return calcularMultimodal(valorCadastroEmprestimo116(principal), valorCadastroEmprestimo116(taxa), n, "diario");
}
function expectDaily(r: any, c = oracle()) {
  expect(r).toMatchObject({ modalidade: "emprestimo_diario", tipoTaxa: "diaria", valorPrincipal: Number(c.valorPrincipal), taxaJuros: Number(c.taxaJuros),
    valorParcela: Number(c.valorParcela), totalPagar: Number(c.totalContrato), totalJuros: Number(c.jurosTotal), numeroParcelas: c.parcelas.length });
  expect(r.parcelas.map((p: any) => p.valor)).toEqual(c.parcelas.map(p => Number(p.valor)));
  const sum = r.parcelas.reduce((s: bigint, p: any) => s + BigInt(p.valor.toFixed(2).replace(".", "")), BigInt(0));
  expect(sum).toBe(BigInt(c.totalContrato.replace(".", "")));
}
const money = (v: number | string) => finance.formatarMoeda(v).replace(/\s+/g, " ");
let forbidden: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.clearAllMocks(); h.docs = []; h.language = "pt-BR";
  h.t = (key: string, args?: Record<string, unknown>) => {
    const dict: any = h.language === "es" ? es : pt;
    const value = key.split(".").reduce((obj: any, part) => obj?.[part], dict);
    return typeof value === "string" ? value.replace(/\{\{(\w+)\}\}/g, (_, name) => String(args?.[name] ?? "")) : key;
  };
  h.config.mockReturnValue({ data: { nomeEmpresa: "Empresa teste", logoUrl: "data:image/png;base64,teste" } });
  forbidden = vi.fn(() => { throw Error("Rede/storage proibidos na etapa 120"); });
  const storage = { getItem: forbidden, setItem: forbidden, removeItem: forbidden, clear: forbidden, key: forbidden };
  vi.stubGlobal("React", React); vi.stubGlobal("fetch", forbidden); vi.stubGlobal("XMLHttpRequest", forbidden);
  vi.stubGlobal("WebSocket", forbidden); vi.stubGlobal("localStorage", storage); vi.stubGlobal("sessionStorage", storage);
  vi.stubGlobal("window", { localStorage: storage, sessionStorage: storage, fetch: forbidden, open: forbidden });
});
afterEach(() => { expect(forbidden).not.toHaveBeenCalled(); vi.unstubAllGlobals(); });

// Fixture integral do blob HEAD c385780c22468b65bbef272b0109eced938a9aa4, não uma reimplementação.
const originalSource = readFileSync(new URL("./simulador120.original.txt", import.meta.url), "utf8");
function originalComponent() {
  const boundaries: Record<string, any> = {
    react: React, "react/jsx-runtime": jsxRuntime,
    "react-i18next": { useTranslation: () => ({ t: h.t, i18n: { language: h.language } }) },
    "../../../shared/finance": finance,
    wouter: { useLocation: () => ["/simulador", h.location] },
    "@/lib/trpc": { trpc: { configuracoes: { get: { useQuery: h.config } } } },
    jspdf: { __esModule: true, default: function () { throw Error("PDF original fora do caracterizador"); } },
    "jspdf-autotable": { __esModule: true, default: () => { throw Error("PDF original fora do caracterizador"); } },
    "@/components/ui/card": { Card: "article", CardContent: "div", CardHeader: "header", CardTitle: "h2" },
    "@/components/ui/button": { Button: "button" }, "@/components/ui/input": { Input: "input" },
    "@/components/ui/label": { Label: "label" }, "@/components/ui/badge": { Badge: "span" },
    "@/components/ui/separator": { Separator: "hr" }, "@/components/ui/switch": { Switch: "switch" },
    "@/components/ui/select": { Select: "select", SelectContent: "div", SelectItem: "option", SelectTrigger: "div", SelectValue: "span" },
    "lucide-react": Object.fromEntries(["Calculator", "TrendingUp", "Calendar", "DollarSign", "FileText", "ChevronDown", "ChevronUp", "GitCompare", "Download"].map(k => [k, "icon"])),
  };
  const compiled = ts.transpileModule(originalSource, { fileName: "Simulador.tsx", compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const context = { exports: {} as any, Date, URLSearchParams, require: (name: string) => {
    if (!Object.hasOwn(boundaries, name)) throw Error(`Importação proibida no original: ${name}`);
    return boundaries[name];
  } };
  vm.runInNewContext(compiled, context, { timeout: 2000 });
  return context.exports.default;
}

describe("original congelado e candidato: handler real, sem backend", () => {
  it("fixture é o blob original; 300/100/15 expõe 320/4800 contra motor e candidato 40/600", () => {
    expect(createHash("sha1").update(`blob ${Buffer.byteLength(originalSource)}\0`).update(originalSource).digest("hex")).toBe("6de4d130a8998980879d53f1c8d3eedb27071974");
    const old = fill(new UI(originalComponent()), "emprestimo_diario", "300", "100", "15").calc();
    expect(old.result()).toMatchObject({ valorParcela: 320, totalPagar: 4800, totalJuros: 4500 });
    const candidate = fill(new UI(), "emprestimo_diario", "300", "100", "15").calc();
    expectDaily(candidate.result(), oracle("300", "100", 15));
    expect(candidate.result()).toMatchObject({ valorParcela: 40, totalPagar: 600, totalJuros: 300 });
  });
  it.each(["emprestimo_padrao", "emprestimo_semanal", "emprestimo_quinzenal", "tabela_price", "desconto_cheque"])("%s preserva saída e datas originais", mod => {
    for (const [principal, taxa, n] of [["1000", "10", "3"], ["300,25", "0", "1"], ["1000", "5", "7"]]) {
      const old = fill(new UI(originalComponent()), mod, principal, taxa, n).calc();
      const candidate = fill(new UI(), mod, principal, taxa, n).calc();
      expect(candidate.result()).toEqual(old.result());
    }
  });
  it.each(["emprestimo_padrao", "emprestimo_semanal", "emprestimo_quinzenal", "tabela_price"])("parcela desejada não diária %s mantém inversão original", mod => {
    const old = fill(new UI(originalComponent()), mod).desired("400").calc();
    const candidate = fill(new UI(), mod).desired("400").calc();
    expect(candidate.result()).toEqual(old.result());
  });
  it.each(["anual", "diaria"])("periodicidade manual %s fora do diário mantém cálculo e rótulo originais", tipo => {
    const run = (ui: UI) => {
      fill(ui, "emprestimo_padrao"); const select = ui.nodes("select").find(n => n.props.value === "mensal" && n.props.onValueChange);
      select.props.onValueChange(tipo); ui.render().calc(); return ui;
    };
    const old = run(new UI(originalComponent())), candidate = run(new UI());
    expect(candidate.result()).toEqual(old.result()); expect(candidate.text()).toContain(h.t(`simulator.taxaLabelCurto.${tipo}`));
  });
});

describe("página diária: resultado, feedback e parcelas reais", () => {
  it.each(["pt-BR", "es"])("%s mostra regra única, referência e última parcela, com datas existentes", language => {
    h.language = language; const r = fill(new UI()).calc(); expectDaily(r.result());
    expect(r.text()).toContain(h.t("simulator.dailySingleRate")); expect(r.text()).toContain(h.t("simulator.dailyRule"));
    expect(r.text()).toContain(`10 % ${h.t("simulator.dailySingleRateShort")}`);
    expect(r.result().parcelas.map((p: any) => p.vencimento)).toEqual(["11/11/2026", "12/11/2026", "13/11/2026"]);
    r.click(h.t("simulator.installmentPlan"));
    expect(r.text()).toContain(money(366.66)); expect(r.text()).toContain(money(1100)); expect(r.text()).toContain(money(100));
    expect(r.nodes().filter(n => n.props.role === "alert")).toHaveLength(0);
  });
  it.each([["300", "40", "15", "100"], ["1000", "366,67", "3", "10"]])("desejada %s/%s/N%s usa taxa única %s do motor", (principal, desired, n, taxa) => {
    const r = fill(new UI(), "emprestimo_diario", principal, "0", n).desired(desired).calc();
    expectDaily(r.result(), oracle(principal, taxa, Number(n))); expect(r.result().taxaJuros).toBe(Number(taxa));
  });
  it.each([
    ["principal", "1000.001", "principal"], ["principal", "1e3", "principal"], ["principal", "-1", "principal"],
    ["taxa", "10.001", "taxa"], ["taxa", "10lixo", "taxa"], ["taxa", "-1", "taxa"],
    ["n", "0", "parcelas"], ["n", "61", "parcelas"], ["n", "3.5", "parcelas"], ["n", "3lixo", "parcelas"], ["n", "3e0", "parcelas"],
    ["desired", "300", "abaixoPrincipal"], ["desired", "333.35", "naoReproduz"], ["desired", "4000", "faixa"],
  ])("entrada %s=%s dá feedback traduzido e limpa resultado anterior", (field, value, code) => {
    const r = fill(new UI()).calc(); expect(r.result()).not.toBeNull();
    (r[field as "principal" | "taxa" | "n" | "desired"] as (s: string) => UI).call(r, value); r.calc();
    expect(r.result()).toBeNull(); expect(r.comparisons()).toEqual([]);
    const alert = r.nodes().find(n => n.props.role === "alert"); expect(r.text(alert)).toBe(h.t(`simulator.dailyError.${code}`));
    expect(r.text()).not.toContain(h.t("simulator.simulationResult"));
    expect(r.nodes("button").some(n => r.text(n).includes(h.t("simulator.exportarPDF")))).toBe(false);
    r.taxa("10").principal("1000").n("3").calc(); expectDaily(r.result());
    expect(r.nodes().filter(n => n.props.role === "alert")).toHaveLength(0);
  });
  it("feedback diário em espanhol não exibe código interno nem mantém saída antiga", () => {
    h.language = "es"; const r = fill(new UI()).calc().n("61").calc();
    expect(r.result()).toBeNull(); expect(r.text()).toContain(es.simulator.dailyError.parcelas);
    expect(r.text()).not.toContain("simulator.dailyError");
  });
  it("taxa zero e N extremos mantêm linhas e soma exatas do motor", () => {
    for (const [taxa, n] of [["0", "3"], ["10", "1"], ["10", "60"]]) {
      const r = fill(new UI(), "emprestimo_diario", "1000", taxa, n).calc(); expectDaily(r.result(), oracle("1000", taxa, Number(n)));
      if (taxa === "0") expect(r.result().parcelas.at(-1).valor).toBe(333.34);
    }
  });
});

describe("comparação, Usar, atalho e PDF: só fronteiras mockadas", () => {
  it("ativar comparação limpa desejada oculta e preserva Price e demais modalidades", () => {
    const r = fill(new UI()).desired("400"); r.compare();
    expect(r.nodes("input").some(n => n.props.placeholder === "Ex: 300,00")).toBe(false);
    expect(r.nodes("input").filter(n => n.props.placeholder === "0,00").at(-1).props.readOnly).toBe(false);
    r.taxa("10").calc(); const results = r.comparisons(); expect(results).toHaveLength(5);
    expectDaily(results.find(v => v.modalidade === "emprestimo_diario"));
    for (const candidate of results.filter(v => v.modalidade !== "emprestimo_diario")) {
      const old = fill(new UI(originalComponent()), candidate.modalidade).calc(); expect(candidate).toEqual(old.result());
    }
    r.render(); expect(r.text(r.row("emprestimo_diario"))).toContain(h.t("simulator.dailySingleRateShort"));
    expect(r.text(r.row("emprestimo_diario"))).not.toContain(h.t("simulator.taxaLabelCurto.diaria"));
    // Uma taxa vazia não pode ser preenchida por desejada escondida.
    const empty = fill(new UI()).desired("400").compare().calc();
    expect(empty.result()).toBeNull(); expect(empty.comparisons()).toEqual([]);
    expect(empty.text()).toContain(h.t("simulator.dailyError.taxa"));
  });
  it.each(["61", "0", "3.5", "3lixo"])("diário inválido N=%s não desaparece silenciosamente da comparação", n => {
    const r = fill(new UI()).compare().calc(); expect(r.comparisons()).toHaveLength(5);
    r.n(n).calc(); expect(r.comparisons()).toEqual([]); expect(r.result()).toBeNull();
    expect(r.text()).toContain(h.t("simulator.dailyError.parcelas"));
  });
  it.each(["999999999", "9".repeat(300)])("N enorme é recusado antes de gerar agendas: %s", n => {
    const r = fill(new UI()).compare().calc(); expect(r.comparisons()).toHaveLength(5);
    // Falha imediatamente se uma regressão alcançar a geração; nunca aloca N linhas.
    const agenda = vi.spyOn(Date.prototype, "toLocaleDateString").mockImplementation(() => { throw Error("Agenda antes da validação diária"); });
    try {
      expect(() => r.n(n).calc()).not.toThrow();
      expect(agenda).not.toHaveBeenCalled();
      expect(r.result()).toBeNull(); expect(r.comparisons()).toEqual([]);
      expect(r.text()).toContain(h.t("simulator.dailyError.parcelas"));
    } finally { agenda.mockRestore(); }
  });
  it("Usar diário mantém rótulo do resultado quando formulário ainda é Price; navegação só no clique do atalho", () => {
    const r = fill(new UI(), "tabela_price").compare().calc();
    r.click(h.t("simulator.usar"), r.row("emprestimo_diario")); expectDaily(r.result());
    expect(h.location).not.toHaveBeenCalled(); expect(r.text()).toContain(`10 % ${h.t("simulator.dailySingleRateShort")}`);
    expect(r.text()).not.toContain(`10 % ${h.t("simulator.taxaLabelCurto.diaria")}`);
    r.click(h.t("simulator.exportarPDF"));
    expect(h.docs[0].text.mock.calls.map((c: any[]) => c[0]).join(" ")).toContain(`10% ${h.t("simulator.dailySingleRateShort")}`);
    expect(h.table.mock.calls[0][1].body.at(-1)[2]).toBe(finance.formatarMoeda(366.66));
    expect(h.location).not.toHaveBeenCalled();
    r.click(h.t("simulator.createContractWithData")); expect(h.location).toHaveBeenCalledOnce();
    const url = new URL(h.location.mock.calls[0][0], "https://local.invalid");
    expect(url.pathname).toBe("/contratos/novo");
    expect(Object.fromEntries(url.searchParams)).toEqual({ modalidade: "diario", valorPrincipal: "1000", taxaJuros: "10", tipoTaxa: "diaria", numeroParcelas: "3", valorParcela: "366.67", dataInicio: "2026-11-10", diaVencimento: "5" });
  });
  it.each([["emprestimo_padrao", "mensal"], ["emprestimo_semanal", "semanal"], ["emprestimo_quinzenal", "quinzenal"], ["tabela_price", "tabela_price"], ["desconto_cheque", "mensal"]])("atalho %s preserva mapa %s e conjunto de parâmetros", (mod, mapped) => {
    const r = fill(new UI(), mod).calc(); expect(h.location).not.toHaveBeenCalled(); const result = r.result();
    r.click(h.t("simulator.createContractWithData")); const params = new URL(h.location.mock.calls[0][0], "https://local.invalid").searchParams;
    expect([...params.keys()].sort()).toEqual(["modalidade", "valorPrincipal", "taxaJuros", "tipoTaxa", "numeroParcelas", "valorParcela", "dataInicio", "diaVencimento"].sort());
    expect(params.get("modalidade")).toBe(mapped); expect(params.get("valorParcela")).toBe(String(result.valorParcela)); expect(params.get("taxaJuros")).toBe(String(result.taxaJuros));
  });
  it.each(["pt-BR", "es"])("PDF diário %s individual e consolidado usam números/labels reais sem arquivos", language => {
    h.language = language; const r = fill(new UI()).calc();
    r.click(h.t("simulator.exportarPDF")); const doc = h.docs[0];
    expect(doc.addImage).toHaveBeenCalledWith("data:image/png;base64,teste", "PNG", 14, 15, 40, 15);
    const text = doc.text.mock.calls.map((c: any[]) => c[0]).join(" ").replace(/\s+/g, " ");
    expect(text).toContain(`10% ${h.t("simulator.dailySingleRateShort")}`);
    for (const value of [1000, 366.67, 1100, 100]) expect(text).toContain(money(value));
    expect(text).not.toContain(h.t("simulator.taxaLabelCurto.diaria"));
    const body = h.table.mock.calls[0][1].body;
    expect(body).toEqual([["1a", "11/11/2026", finance.formatarMoeda(366.67)], ["2a", "12/11/2026", finance.formatarMoeda(366.67)], ["3a", "13/11/2026", finance.formatarMoeda(366.66)]]);
    expect(doc.save).toHaveBeenCalledWith(expect.stringMatching(/^simulacao-emprestimo_diario-\d{4}-\d{2}-\d{2}\.pdf$/));
    r.compare().calc(); const dailyRow = r.row("emprestimo_diario"); r.click("PDF", dailyRow);
    expect(h.table.mock.calls[1][1].body.at(-1)[2]).toBe(finance.formatarMoeda(366.66));
    r.click(h.t("simulator.exportarPDF"));
    const consolidated = h.table.mock.calls[2][1].body;
    expect(consolidated).toHaveLength(5);
    expect(consolidated[3]).toEqual([h.t("common.daily"), h.t("simulator.dailySingleRateShort"), finance.formatarMoeda(366.67), finance.formatarMoeda(100), finance.formatarMoeda(1100), "10.00%"]);
    expect(h.docs[2].save).toHaveBeenCalledWith(expect.stringMatching(/^comparacao-modalidades-\d{4}-\d{2}-\d{2}\.pdf$/));
    expect(h.pdf).toHaveBeenCalledTimes(3); expect(h.location).not.toHaveBeenCalled();
  });
});
