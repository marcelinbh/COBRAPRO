import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
const h = vi.hoisted(() => ({ current: null as any }));
vi.mock("react", async original => {
  const real = await original<typeof React>();
  return { ...real,
    useState: (initial: any) => { const r = h.current, i = r.cursor++; if (!(i in r.values)) r.values[i] = typeof initial === "function" ? initial() : initial; return [r.values[i], (v: any) => { r.writes++; r.values[i] = typeof v === "function" ? v(r.values[i]) : v; r.dirty = true; }]; },
    useRef: (v: any) => { const r = h.current, i = r.cursor++; return r.values[i] ?? (r.values[i] = { current: v }); },
    useEffect: (f: any, deps: any[]) => { const r = h.current, i = r.cursor++; if (!r.deps[i] || deps.some((v, n) => !Object.is(v, r.deps[i][n]))) { r.effects.push(() => { r.cleanups[i]?.(); r.cleanups[i] = f(); }); r.deps[i] = deps; } },
  };
});
vi.mock("@/components/ui/button", () => ({ Button: "button" }));
vi.mock("@/pages/Clientes", () => ({ NovoClienteModal: "modal-cliente125" }));
import { ClienteNoEmprestimo125 } from "./ClienteNoEmprestimo125";

// Elementos/handlers de produção; hooks determinísticos. Sem ReactDOM ou rede.
class UI {
  values: any[] = []; deps: any[] = []; cleanups: any[] = []; effects: any[] = [];
  cursor = 0; writes = 0; dirty = true; mounted = true; tree: any;
  constructor(public props: any) { instances.push(this); }
  render() { let count = 0; do { this.dirty = false; this.cursor = 0; h.current = this; this.tree = ClienteNoEmprestimo125(this.props); this.effects.splice(0).forEach(f => f()); if (++count > 20) throw Error("loop"); } while (this.dirty); return this; }
  async flush() { for (let i = 0; i < 30; i++) { await Promise.resolve(); if (this.dirty && this.mounted) this.render(); } return this; }
  unmount() { this.cleanups.forEach(f => f?.()); this.mounted = false; this.dirty = false; }
  nodes(type: string) { const list: any[] = []; const walk = (n: any) => { if (Array.isArray(n)) return n.forEach(walk); if (!n || typeof n !== "object") return; if (n.type === type) list.push(n); walk(n.props?.children); }; walk(this.tree); return list; }
  text(n = this.tree): string { const walk = (v: any): string => v == null || typeof v === "boolean" ? "" : Array.isArray(v) ? v.map(walk).join(" ") : typeof v === "object" ? walk(v.props?.children) : String(v); return walk(n).replace(/\s+/g, " "); }
  button(text: string) { return this.nodes("button").find(n => this.text(n).includes(text))!; }
  async click(text: string) { const b = this.button(text); expect(b.props.disabled).toBeFalsy(); const p = b.props.onClick(); this.render(); await this.flush(); await p; if (this.mounted) this.render(); await this.flush(); }
  modal() { return this.nodes("modal-cliente125")[0]; }
}
function deferred() { let resolve!: (v: any) => void, reject!: (e: Error) => void; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; }
const cliente = (id = 7, userId = 901) => ({ id, userId, nome: "Cliente sintético", endereco: "Dado existente", documentosUrls: '[{"url":"https://example.test/a.pdf","nome":"a.pdf"}]' });
const leitura = (clientes = [cliente()]) => ({ data: { clientes }, isError: false, isLoading: false, isFetching: false });
let instances: UI[], read: any, select: any, busy: any, props: any, network: any;
beforeEach(() => {
  vi.stubGlobal("React", React); instances = []; read = vi.fn().mockResolvedValue(leitura()); select = vi.fn(); busy = vi.fn();
  props = { userId: 901, clienteId: "7", disabled: false, podeAbrir: () => true, reconsultar: read, onSelect: select, onBusyChange: busy };
  network = vi.fn(() => { throw Error("rede proibida"); }); vi.stubGlobal("fetch", network);
});
afterEach(() => { instances.forEach(r => r.unmount()); expect(network).not.toHaveBeenCalled(); vi.unstubAllGlobals(); });

describe("cliente inline125 sem abandonar o empréstimo", () => {
  it("abre cadastro vazio sem consulta financeira ou seleção otimista", async () => {
    const r = new UI(props).render(); await r.click("Cadastrar cliente"); expect(r.modal().props.clienteEditar).toBeUndefined(); expect(r.modal().props.abaInicial).toBe("dados"); expect(read).not.toHaveBeenCalled(); expect(select).not.toHaveBeenCalled(); expect(busy).toHaveBeenLastCalledWith(true);
  });
  it("seleciona somente depois de releitura confirmada do mesmo owner", async () => {
    const d = deferred(); read.mockReturnValueOnce(d.promise); const r = new UI(props).render(); await r.click("Cadastrar cliente");
    const p = r.modal().props.onSave(7); await r.flush(); expect(select).not.toHaveBeenCalled();
    d.resolve(leitura()); await p; await r.flush(); expect(select).toHaveBeenCalledOnce(); expect(select).toHaveBeenCalledWith(7);
    r.modal().props.onClose(); r.render(); expect(r.modal()).toBeUndefined(); expect(busy).toHaveBeenLastCalledWith(false);
  });
  it.each(["7", 0, -1, null, undefined, NaN, Infinity, 1.5, Number.MAX_SAFE_INTEGER + 1])("ID inválido %s não consulta nem seleciona", async id => {
    const r = new UI(props).render(); await r.click("Cadastrar cliente"); await r.modal().props.onSave(id); await r.flush(); expect(read).not.toHaveBeenCalled(); expect(select).not.toHaveBeenCalled(); expect(r.text()).toContain("não o crie novamente");
  });
  it.each([leitura([cliente(7, 902)]), leitura([]), leitura([cliente(), cliente()]), leitura([cliente(), cliente(7, 902)]), { ...leitura(), isError: true }, { ...leitura(), isFetching: true }, { data: undefined }])("resultado incompleto ou estrangeiro nunca seleciona %j", async result => {
    read.mockResolvedValueOnce(result); const r = new UI(props).render(); await r.click("Cadastrar cliente"); await r.modal().props.onSave(7); await r.flush(); expect(select).not.toHaveBeenCalled(); expect(r.text()).toContain("cadastro foi salvo");
  });
  it("falha de releitura não recria nem repete cadastro automaticamente", async () => {
    read.mockRejectedValueOnce(Error("timeout")); const r = new UI(props).render(); await r.click("Cadastrar cliente"); await r.modal().props.onSave(7); await r.flush(); expect(read).toHaveBeenCalledOnce(); expect(select).not.toHaveBeenCalled(); expect(r.text()).toContain("Atualize os dados e selecione o cadastro existente");
  });
  it("edição recebe o cliente completo e snapshot estável na aba documentos", async () => {
    const original = cliente(); read.mockResolvedValueOnce(leitura([original])); const r = new UI(props).render(); await r.click("Documentos do cliente");
    expect(r.modal().props.abaInicial).toBe("documentos"); expect(r.modal().props.clienteEditar).toEqual(original); expect(r.modal().props.clienteEditar).not.toBe(original);
    const snapshot = r.modal().props.clienteEditar; r.render(); expect(r.modal().props.clienteEditar).toBe(snapshot); expect(select).not.toHaveBeenCalled();
  });
  it("documentos de cliente estrangeiro não abrem", async () => {
    read.mockResolvedValueOnce(leitura([cliente(7, 902)])); const r = new UI(props).render(); await r.click("Documentos do cliente"); expect(r.modal()).toBeUndefined(); expect(select).not.toHaveBeenCalled(); expect(busy).toHaveBeenLastCalledWith(false);
  });
  it("duplo gesto abre uma só consulta e modal", async () => {
    const d = deferred(); read.mockReturnValueOnce(d.promise); const r = new UI(props).render(); const click = r.button("Documentos do cliente").props.onClick;
    const a = click(), b = click(); expect(read).toHaveBeenCalledOnce(); d.resolve(leitura()); await Promise.all([a, b]); await r.flush(); expect(r.nodes("modal-cliente125")).toHaveLength(1);
  });
  it.each(["close", "reopen", "unmount", "ABA"])("resposta antiga após %s não seleciona nem atualiza UI", async mode => {
    const d = deferred(); read.mockReturnValueOnce(d.promise); const r = new UI(props).render(); await r.click("Cadastrar cliente"); const modal = r.modal().props; const p = modal.onSave(7); await r.flush();
    if (mode === "unmount") r.unmount();
    else if (mode === "ABA") { r.props = { ...props, userId: 902 }; r.render(); r.props = props; r.render(); }
    else { modal.onClose(); r.render(); if (mode === "reopen") await r.click("Cadastrar cliente"); }
    const writes = r.writes, busyWrites = busy.mock.calls.length; d.resolve(leitura()); await p; await r.flush(); expect(select).not.toHaveBeenCalled(); expect(r.writes).toBe(writes); expect(busy.mock.calls.length).toBe(busyWrites);
  });
  it("callback de modal fechado não altera abertura nova", async () => {
    const r = new UI(props).render(); await r.click("Cadastrar cliente"); const old = r.modal().props; old.onClose(); r.render(); await r.click("Cadastrar cliente"); const current = r.modal().key;
    old.onClose(); await old.onSave(7); r.render(); expect(r.modal().key).toBe(current); expect(select).not.toHaveBeenCalled(); expect(read).not.toHaveBeenCalled();
  });
  it.each(["disabled", "permission"])("bloqueio %s impede handler antigo de abrir cadastro", async kind => {
    const r = new UI(props).render(); const old = r.button("Cadastrar cliente").props.onClick; r.props = { ...props, disabled: kind === "disabled", podeAbrir: () => kind !== "permission" }; r.render(); await old(); await r.flush(); expect(r.modal()).toBeUndefined(); expect(read).not.toHaveBeenCalled();
  });
});
