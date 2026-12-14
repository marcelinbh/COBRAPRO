import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient } from "@tanstack/react-query";

const h = vi.hoisted(() => ({
  current: null as any,
  raw: undefined as any,
  readError: false,
  fetching: false,
  calls: [] as any[],
  mutate: vi.fn(), auth: vi.fn(), session: vi.fn(), refetch: vi.fn(), uuid: vi.fn(),
}));
// Hooks em memória para handlers reais; SSR usa React real. Sem DOM, rede ou DB.
vi.mock("react", async original => {
  const actual = await original<typeof React>();
  return { ...actual,
    useState: (initial: any) => {
      if (!h.current) return actual.useState(initial);
      const r = h.current, i = r.cursor++;
      if (!(i in r.values)) r.values[i] = typeof initial === "function" ? initial() : initial;
      return [r.values[i], (next: any) => {
        r.values[i] = typeof next === "function" ? next(r.values[i]) : next; r.dirty = true; r.writes++;
      }];
    },
    useRef: (initial: any) => {
      if (!h.current) return actual.useRef(initial);
      const r = h.current, i = r.cursor++;
      return r.values[i] ?? (r.values[i] = { current: initial });
    },
    useId: () => {
      if (!h.current) return actual.useId();
      const r = h.current, i = r.cursor++;
      return r.values[i] ?? (r.values[i] = `test139-${i}`);
    },
    useEffect: (fn: any, deps: any[]) => {
      if (!h.current) return actual.useEffect(fn, deps);
      const r = h.current, i = r.cursor++;
      if (!r.deps[i] || deps.some((value, index) => value !== r.deps[i][index])) {
        r.effects.push(() => { r.cleanups[i]?.(); r.cleanups[i] = fn(); }); r.deps[i] = deps;
      }
    },
  };
});
vi.mock("@/components/ui/button", () => ({ Button: "button" }));
vi.mock("@/components/ui/input", () => ({ Input: "input" }));
vi.mock("@/components/ui/textarea", () => ({ Textarea: "textarea" }));
vi.mock("@/components/ui/label", () => ({ Label: "label" }));
vi.mock("@/lib/trpc", () => ({ trpc: {
  useUtils: () => ({ client: { auth: { me: { query: h.auth } }, contratos: { historicoSessao: { query: h.session } } } }),
  garantias139: {
    estado: { useQuery: (input: any, options: any) => {
      h.calls.push({ input, options });
      return { data: h.raw, isError: h.readError, isFetching: h.fetching, refetch: h.refetch };
    } },
    salvar: { useMutation: (options: any) => { expect(options).toMatchObject({ retry: false, gcTime: 0 }); return { mutateAsync: h.mutate }; } },
  },
} }));

import {
  GarantiasCampos139, novoRascunhoGarantia139, garantiasParaRascunhos139, rascunhosParaGarantias139,
  normalizarRascunhoGarantias139, rascunhoGarantias139,
  type RascunhoGarantia139,
} from "./GarantiasCampos139";
import { GarantiasEmprestimo139, validarEstadoGarantias139, type GarantiasEmprestimo139Props } from "./GarantiasEmprestimo139";

const props = (): GarantiasEmprestimo139Props => ({ ownerId: 7, contratoId: 10, sessionScope: "a".repeat(64) });
const item = { descricao: "Motocicleta", valorCombinado: "1500.00", observacoes: "Conferir condições" };
const state = (ownerId = 7, contratoId = 10, versao = 0, garantias = [item]) => ({ ownerId, contratoId, versao, garantias });
const uuid = "20000000-0000-4000-8000-000000000139";
function deferred() {
  let resolve!: (value: any) => void;
  const promise = new Promise<any>(r => { resolve = r; });
  return { promise, resolve };
}
class Harness139 {
  values: any[] = []; deps: any[] = []; effects: any[] = []; cleanups: any[] = [];
  cursor = 0; dirty = true; writes = 0; tree: any; mounted = true;
  constructor(public input = props()) {}
  render() {
    if (!this.mounted) return this;
    let count = 0;
    do {
      this.cursor = 0; this.dirty = false; h.current = this;
      try { this.tree = GarantiasEmprestimo139(this.input); } finally { h.current = null; }
      this.effects.splice(0).forEach(fn => fn());
      if (++count > 25) throw new Error("Loop de render");
    } while (this.dirty);
    return this;
  }
  async flush() {
    for (let index = 0; index < 30; index++) { await Promise.resolve(); if (this.dirty) this.render(); }
    return this;
  }
  nodes(type?: any) {
    const nodes: any[] = [];
    const walk = (node: any) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(walk);
      if (!type || node.type === type) nodes.push(node);
      walk(node.props?.children);
    };
    walk(this.tree); return nodes;
  }
  text(node: any = this.tree): string {
    const walk = (value: any): string => {
      if (value == null || typeof value === "boolean") return "";
      if (Array.isArray(value)) return value.map(walk).join(" ");
      return typeof value === "object" ? walk(value.props?.children) : String(value);
    };
    return walk(node);
  }
  button(label: string) {
    const node = this.nodes("button").find(n => this.text(n).includes(label));
    if (!node) throw new Error(`Botão ausente: ${label}`); return node;
  }
  async click(label: string) {
    const node = this.button(label);
    if (node.props.disabled) throw new Error(`Botão desabilitado: ${label}`);
    node.props.onClick(); this.render(); await this.flush(); return this;
  }
  draft(value: RascunhoGarantia139[]) {
    this.nodes(GarantiasCampos139)[0].props.onChange(value); this.render();
  }
  unmount() { this.cleanups.forEach(fn => fn?.()); this.mounted = false; this.dirty = false; }
}
beforeEach(() => {
  vi.stubGlobal("React", React); vi.clearAllMocks();
  h.current = null; h.raw = state(); h.readError = false; h.fetching = false; h.calls = [];
  h.uuid.mockReturnValue(uuid); vi.stubGlobal("crypto", { randomUUID: h.uuid });
  h.auth.mockResolvedValue({ id: 7 }); h.session.mockResolvedValue({ ownerId: 7, sessionScope: "a".repeat(64) });
  h.refetch.mockImplementation(async () => ({ data: h.raw, isError: false }));
  h.mutate.mockImplementation(async (pedido: any) => {
    h.raw = state(pedido.ownerId, pedido.contratoId, pedido.versaoEsperada + 1, pedido.garantias);
    return h.raw;
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); h.current = null; });

describe("garantias139: rascunhos puros e SSR", () => {
  it("normaliza só ao converter, distinguindo vazio e zero sem precisão binária", () => {
    const drafts = [
      { descricao: " Bem ", valorCombinado: "0001,2", observacoes: " Nota " },
      { descricao: "Outro", valorCombinado: "", observacoes: "" },
      { descricao: "Zero", valorCombinado: "0", observacoes: "" },
    ];
    expect(rascunhosParaGarantias139(drafts).map(i => i.valorCombinado)).toEqual(["1.20", null, "0.00"]);
    expect(drafts[0].valorCombinado).toBe("0001,2");
    expect(rascunhosParaGarantias139(drafts)[0]).toEqual({ descricao: "Bem", valorCombinado: "1.20", observacoes: "Nota" });
    expect(garantiasParaRascunhos139([item])[0].valorCombinado).toBe("1500,00");
    expect(garantiasParaRascunhos139([{ ...item, valorCombinado: null }])[0].valorCombinado).toBe("");
    expect(novoRascunhoGarantia139()).toEqual({ descricao: "", valorCombinado: "", observacoes: "" });
    expect(normalizarRascunhoGarantias139).toBe(rascunhosParaGarantias139);
    expect(rascunhoGarantias139).toBe(garantiasParaRascunhos139);
  });
  it.each(["1,", "1,234", "1.000,00", "NaN", "Infinity", "1e3", "-1", "12345678901"])("não apaga nem aceita valor inválido %s", valor => {
    const draft = { descricao: "Bem", valorCombinado: valor, observacoes: "" };
    expect(() => rascunhosParaGarantias139([draft])).toThrow(/valor/);
    expect(draft.valorCombinado).toBe(valor);
  });
  it("limita a 20, exige descrição e limita observações", () => {
    expect(rascunhosParaGarantias139([])).toEqual([]);
    expect(() => rascunhosParaGarantias139([novoRascunhoGarantia139()])).toThrow(/descrição/);
    expect(() => rascunhosParaGarantias139(Array.from({ length: 21 }, () => ({ ...item, valorCombinado: "1" })))).toThrow(/20/);
    expect(() => rascunhosParaGarantias139([{ ...item, observacoes: "x".repeat(1001) }])).toThrow(/observações/);
  });
  it("SSR preserva inválidos, associa labels, gera IDs únicos e não usa upload", () => {
    const value = [{ descricao: "", valorCombinado: "1,abc", observacoes: "" }];
    const html = renderToStaticMarkup(<><GarantiasCampos139 value={value} onChange={() => {}} mostrarErros />
      <GarantiasCampos139 value={value} onChange={() => {}} mostrarErros /></>);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const label of html.matchAll(/for="([^"]+)"/g)) expect(ids).toContain(label[1]);
    expect(html).toContain('value="1,abc"'); expect(html).toContain('inputMode="decimal"');
    expect(html).toContain('aria-invalid="true"'); expect(html).toContain("min-h-11");
    expect(html).not.toContain('type="file"'); expect(html).toContain('type="button"');
  });
  it("SSR do painel não inventa estado vazio, valor ou datas", () => {
    h.raw = undefined;
    const html = renderToStaticMarkup(<GarantiasEmprestimo139 {...props()} />);
    expect(html).toContain("Aguardando leitura validada");
    expect(html).not.toContain("Nenhuma garantia cadastrada"); expect(html).not.toContain("R$ 0");
  });
  it("handlers controlados adicionam/removem sem mutar props e preservam vírgula inválida", () => {
    const value = [{ descricao: "Bem", valorCombinado: "1,", observacoes: "Nota" }];
    const onChange = vi.fn();
    h.current = new Harness139();
    let tree: any;
    try { tree = GarantiasCampos139({ value, onChange }); } finally { h.current = null; }
    const nodes: any[] = [];
    const walk = (node: any) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(walk);
      nodes.push(node); walk(node.props?.children);
    };
    walk(tree);
    const valor = nodes.find(n => n.type === "input" && n.props.inputMode === "decimal");
    valor.props.onChange({ target: { value: "1,abc" } });
    expect(onChange).toHaveBeenLastCalledWith([{ ...value[0], valorCombinado: "1,abc" }]);
    expect(value[0].valorCombinado).toBe("1,");
    const remove = nodes.find(n => n.type === "button" && n.props["aria-label"] === "Remover garantia 1");
    remove.props.onClick(); expect(onChange).toHaveBeenLastCalledWith([]);
    nodes.filter(n => n.type === "button").at(-1).props.onClick();
    expect(onChange).toHaveBeenLastCalledWith([value[0], novoRascunhoGarantia139()]);
  });
  it("limite e disabled bloqueiam inclusive handlers chamados diretamente", () => {
    for (const disabled of [false, true]) {
      const value = Array.from({ length: 20 }, () => ({ ...item, valorCombinado: "1," }));
      const onChange = vi.fn(); h.current = new Harness139();
      let tree: any;
      try { tree = GarantiasCampos139({ value, onChange, disabled }); } finally { h.current = null; }
      const add = tree.props.children[4];
      expect(add.props.disabled).toBe(true); add.props.onClick(); expect(onChange).not.toHaveBeenCalled();
      if (disabled) {
        const fieldset = tree.props.children[3][0];
        fieldset.props.children[1].props.children[1].props.onChange({ target: { value: "Outro" } });
        fieldset.props.children[4].props.onClick(); expect(onChange).not.toHaveBeenCalled();
      }
    }
  });
});

describe("garantias139: consulta e ações reais em memória", () => {
  it("cache privado por montagem e A→B→A, sem stale/gc/retry e com abort", () => {
    const a = new Harness139().render();
    const options = h.calls.at(-1).options;
    expect(options).toMatchObject({ enabled: true, staleTime: 0, gcTime: 0, retry: false,
      refetchOnMount: "always", refetchOnWindowFocus: false, refetchOnReconnect: false, trpc: { abortOnUnmount: true } });
    expect(options.initialData).toBeUndefined(); expect(options.placeholderData).toBeUndefined();
    const hashA = options.queryKeyHashFn(["estado"]);
    a.input = { ...props(), ownerId: 8 }; h.raw = state(8); a.render();
    const hashB = h.calls.at(-1).options.queryKeyHashFn(["estado"]);
    a.input = props(); h.raw = state(); a.render();
    const hashA2 = h.calls.at(-1).options.queryKeyHashFn(["estado"]);
    const b = new Harness139().render(); const hashMount = h.calls.at(-1).options.queryKeyHashFn(["estado"]);
    expect(new Set([hashA, hashB, hashA2, hashMount]).size).toBe(4);
    const cache = new QueryClient(); cache.setQueryData(["estado"], { segredo: true });
    expect(cache.getQueryCache().find({ queryKey: ["estado"], exact: true })?.queryHash).not.toBe(hashA);
    cache.clear(); a.unmount(); b.unmount();
  });
  it.each([{ ownerId: 0 }, { contratoId: NaN }, { sessionScope: "" }, { sessionScope: "z".repeat(64) }])("bloqueia identidade inválida %j", patch => {
    const r = new Harness139({ ...props(), ...patch }).render();
    expect(h.calls.at(-1).options.enabled).toBe(false);
    expect(r.text()).toContain("Nenhum dado será consultado ou salvo"); expect(h.auth).not.toHaveBeenCalled(); r.unmount();
  });
  it.each([state(8), state(7, 11), { ...state(), versao: -1 }, { ...state(), garantias: [{ ...item, descricao: "" }] }])("rejeita leitura de tenant/contrato/versão/items inválidos", raw => {
    h.raw = raw; const r = new Harness139().render();
    expect(r.text()).toContain("Não foi possível validar"); expect(r.text()).not.toContain("Motocicleta");
    expect(() => validarEstadoGarantias139(raw, props())).toThrow(); r.unmount();
  });
  it("mostra empty validado sem zero inventado e null como Não informado", () => {
    h.raw = state(7, 10, 0, []); const r = new Harness139().render();
    expect(r.text()).toContain("Nenhuma garantia cadastrada nesta versão"); expect(r.text()).not.toContain("R$ 0");
    h.raw = state(7, 10, 1, [{ ...item, valorCombinado: null as any, observacoes: "" }]); r.render();
    expect(r.text()).toContain("Não informado"); expect(r.text()).not.toContain("Observações:"); r.unmount();
  });
  it("editar/cancelar não envia; clique manual único confirma sessão e preserva dívida", async () => {
    const r = new Harness139().render(); await r.click("Editar garantias");
    r.draft([{ ...item, valorCombinado: "12,3" }]); await r.click("Cancelar edição");
    expect(h.uuid).not.toHaveBeenCalled(); expect(h.mutate).not.toHaveBeenCalled();
    await r.click("Adicionar garantia"); expect(r.nodes(GarantiasCampos139)[0].props.value).toHaveLength(2);
    r.draft([{ ...item, valorCombinado: "12,3" }]);
    const save = r.button("Salvar garantias"); save.props.onClick(); save.props.onClick();
    r.render(); await r.flush();
    expect(h.uuid).toHaveBeenCalledTimes(1); expect(h.mutate).toHaveBeenCalledTimes(1);
    expect(h.auth.mock.invocationCallOrder[0]).toBeLessThan(h.session.mock.invocationCallOrder[0]);
    expect(h.session.mock.invocationCallOrder[0]).toBeLessThan(h.mutate.mock.invocationCallOrder[0]);
    expect(h.mutate).toHaveBeenCalledWith({ ...props(), chave: uuid, versaoEsperada: 0, garantias: [{ ...item, valorCombinado: "12.30" }] });
    expect(r.nodes(GarantiasCampos139)).toHaveLength(0); expect(r.text()).toContain("salvas e confirmadas");
    expect(h.refetch).toHaveBeenCalledTimes(1); r.unmount();
  });
  it("campos inválidos preservam rascunho sem UUID/rede e permitem correção", async () => {
    const r = new Harness139().render(); await r.click("Editar garantias");
    const draft = [{ ...item, valorCombinado: "2,abc" }]; r.draft(draft); await r.click("Salvar garantias");
    expect(r.nodes(GarantiasCampos139)[0].props.value).toEqual(draft);
    expect(r.nodes(GarantiasCampos139)[0].props.disabled).toBe(false);
    expect(h.uuid).not.toHaveBeenCalled(); expect(h.auth).not.toHaveBeenCalled(); expect(h.mutate).not.toHaveBeenCalled(); r.unmount();
  });
  it.each(["owner", "scope", "null"])("fresh auth/sessão divergente %s não envia e mantém pedido", async kind => {
    if (kind === "owner") h.auth.mockResolvedValue({ id: 8 });
    if (kind === "scope") h.session.mockResolvedValue({ ownerId: 7, sessionScope: "b".repeat(64) });
    if (kind === "null") h.auth.mockResolvedValue(null);
    const r = new Harness139().render(); await r.click("Editar garantias"); await r.click("Salvar garantias");
    expect(h.mutate).not.toHaveBeenCalled(); expect(r.text()).toContain("nenhum salvamento foi enviado nesta tentativa");
    expect(r.nodes(GarantiasCampos139)[0].props.disabled).toBe(true); expect(h.uuid).toHaveBeenCalledTimes(1); r.unmount();
  });
  it("erro de envio retém a MESMA UUID e pedido exato, sem edição/cancelamento/refresh implícito", async () => {
    h.mutate.mockRejectedValueOnce(new Error("timeout"));
    const r = new Harness139().render(); await r.click("Editar garantias"); await r.click("Salvar garantias");
    const sent = h.mutate.mock.calls[0][0];
    expect(r.text()).toContain("não comprova falha definitiva"); expect(h.refetch).not.toHaveBeenCalled();
    expect(r.button("Cancelar edição").props.disabled).toBe(true);
    r.draft([{ ...item, valorCombinado: "99" }]);
    expect(r.nodes(GarantiasCampos139)[0].props.value[0].valorCombinado).toBe("1500,00");
    await r.click("Tentar novamente"); expect(h.uuid).toHaveBeenCalledTimes(1);
    expect(h.mutate.mock.calls[1][0]).toBe(sent); expect(r.text()).toContain("salvas e confirmadas"); r.unmount();
  });
  it("releitura durante pedido incerto não o confirma, descarta nem habilita nova UUID", async () => {
    h.mutate.mockRejectedValueOnce(new Error("conexão"));
    const r = new Harness139().render(); await r.click("Editar garantias"); await r.click("Salvar garantias");
    h.raw = state(7, 10, 1); await r.click("Reler garantias");
    expect(r.text()).toContain("não confirma nem cancela");
    expect(r.button("Cancelar edição").props.disabled).toBe(true);
    expect(r.nodes(GarantiasCampos139)[0].props.disabled).toBe(true);
    const sent = h.mutate.mock.calls[0][0];
    await r.click("Tentar novamente"); expect(h.mutate.mock.calls[1][0]).toBe(sent);
    expect(h.uuid).toHaveBeenCalledTimes(1); r.unmount();
  });
  it.each([state(8, 10, 1), state(7, 11, 1), state(7, 10, 2), state(7, 10, 1, [])])("resultado divergente não confirma nem limpa rascunho", async raw => {
    h.mutate.mockResolvedValue(raw); const r = new Harness139().render(); await r.click("Editar garantias"); await r.click("Salvar garantias");
    expect(r.text()).not.toContain("salvas e confirmadas"); expect(r.nodes(GarantiasCampos139)).toHaveLength(1);
    expect(r.text()).toContain("mesmo pedido foram mantidos"); expect(h.refetch).not.toHaveBeenCalled(); r.unmount();
  });
  it("conflito exige releitura explícita, mantém rascunho e não sobrescreve automaticamente", async () => {
    h.mutate.mockRejectedValueOnce({ data: { code: "CONFLICT" } });
    const r = new Harness139().render(); await r.click("Editar garantias"); r.draft([{ ...item, valorCombinado: "2,50" }]);
    await r.click("Salvar garantias"); expect(r.button("Tentar novamente").props.disabled).toBe(true);
    h.raw = state(7, 10, 4, [{ ...item, descricao: "Outra edição" }]); r.render();
    expect(r.button("Tentar novamente").props.disabled).toBe(true); expect(h.mutate).toHaveBeenCalledTimes(1);
    await r.click("Reler garantias"); expect(r.text()).toContain("Versão atual relida");
    expect(r.nodes(GarantiasCampos139)[0].props.value[0].valorCombinado).toBe("2,50");
    expect(h.mutate).toHaveBeenCalledTimes(1); await r.click("Salvar garantias");
    expect(h.mutate.mock.calls[1][0].versaoEsperada).toBe(4); expect(h.uuid).toHaveBeenCalledTimes(2); r.unmount();
  });
  it.each(["unmount", "ABA", "contrato", "scope"])("retorno tardio após %s não mostra sucesso nem faz refresh", async kind => {
    const d = deferred(); h.mutate.mockReturnValueOnce(d.promise);
    const r = new Harness139().render(); await r.click("Editar garantias"); await r.click("Salvar garantias");
    if (kind === "unmount") r.unmount();
    else {
      r.input = { ...props(), ...(kind === "ABA" ? { ownerId: 8 } : kind === "contrato" ? { contratoId: 11 } : { sessionScope: "b".repeat(64) }) };
      h.raw = state(r.input.ownerId, r.input.contratoId); r.render();
      if (kind === "ABA") { r.input = props(); h.raw = state(); r.render(); }
    }
    const writes = r.writes; d.resolve(state(7, 10, 1)); await r.flush();
    expect(r.writes).toBe(writes); expect(h.refetch).not.toHaveBeenCalled();
    expect(r.text()).not.toContain("salvas e confirmadas"); if (kind !== "unmount") r.unmount();
  });
  it("troca de identidade durante fresh auth impede envio de negócios", async () => {
    const d = deferred(); h.auth.mockReturnValueOnce(d.promise);
    const r = new Harness139().render(); await r.click("Editar garantias"); await r.click("Salvar garantias");
    r.input = { ...props(), ownerId: 8 }; h.raw = state(8); r.render();
    d.resolve({ id: 7 }); await r.flush(); expect(h.session).not.toHaveBeenCalled(); expect(h.mutate).not.toHaveBeenCalled(); r.unmount();
  });
  it("prazo local não é rollback; resultado posterior não confirma e reenvio mantém pedido", async () => {
    vi.useFakeTimers(); const d = deferred(); h.mutate.mockReturnValueOnce(d.promise);
    const r = new Harness139().render(); await r.click("Editar garantias"); await r.click("Salvar garantias");
    await vi.advanceTimersByTimeAsync(30_000); await r.flush();
    expect(r.text()).toContain("não comprova falha definitiva"); const writes = r.writes;
    d.resolve(state(7, 10, 1)); await r.flush(); expect(r.writes).toBe(writes); expect(h.refetch).not.toHaveBeenCalled();
    const sent = h.mutate.mock.calls[0][0]; await r.click("Tentar novamente");
    expect(h.mutate.mock.calls[1][0]).toBe(sent); expect(h.uuid).toHaveBeenCalledTimes(1); r.unmount();
  });
});
