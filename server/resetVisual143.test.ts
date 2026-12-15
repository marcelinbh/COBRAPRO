// Ownership143: reset — teste focal; nenhum HTTP, banco ou reset real.
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { parse } from "postcss";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h143 = vi.hoisted(() => ({
  state: [] as unknown[], setters: [] as ReturnType<typeof vi.fn>[], cursor: 0,
  effects: [] as Array<() => void>, search: "", language: "pt-BR", navigate: vi.fn(),
  fetch: vi.fn(),
}));
vi.mock("react", async importOriginal => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: (initial: unknown) => {
      const index = h143.cursor++;
      h143.setters[index] ??= vi.fn();
      return [index < h143.state.length ? h143.state[index] : initial, h143.setters[index]];
    },
    useEffect: (effect: () => void) => { h143.effects.push(effect); },
  };
});
vi.mock("wouter", () => ({ useLocation: () => ["", h143.navigate], useSearch: () => h143.search }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ i18n: { language: h143.language } }) }));
// Componentes de campo são stubs de apresentação; a página e seu handler são reais.
vi.mock("../client/src/components/ui/button", () => ({ Button: (props: any) => React.createElement("button", props) }));
vi.mock("../client/src/components/ui/input", () => ({ Input: (props: any) => React.createElement("input", props) }));
vi.mock("../client/src/components/ui/label", () => ({ Label: (props: any) => React.createElement("label", props) }));
import ResetSenha from "../client/src/pages/ResetSenha";

const source143 = readFileSync(new URL("../client/src/pages/ResetSenha.tsx", import.meta.url), "utf8");
const css143 = readFileSync(new URL("../client/src/pages/ResetSenha143.css", import.meta.url), "utf8");
const ast143 = ts.createSourceFile("ResetSenha.tsx", source143, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const nodes143: ts.Node[] = [];
(function visit(node: ts.Node) { nodes143.push(node); ts.forEachChild(node, visit); })(ast143);
const hash143 = (text: string) => createHash("sha256").update(text).digest("hex");
const tree143 = () => { h143.cursor = 0; return ResetSenha(); };
const render143 = () => renderToStaticMarkup(tree143());
function elements143(node: any): React.ReactElement<any>[] {
  if (Array.isArray(node)) return node.flatMap(elements143);
  if (!React.isValidElement(node)) return [];
  const element = node as React.ReactElement<any>;
  return [element, ...elements143(element.props.children)];
}
const find143 = (tree: unknown, predicate: (el: React.ReactElement<any>) => boolean) => {
  const found = elements143(tree).find(predicate);
  if (!found) throw new Error("Elemento real ausente");
  return found;
};
function states143(password = "", confirm = "", loading = false, success = false, error = "", showPassword = false, showConfirm = false) {
  h143.state = [password, confirm, showPassword, showConfirm, loading, success, error];
}
const event143 = () => ({ preventDefault: vi.fn() });
const submit143 = (tree: unknown) => find143(tree, el => el.type === "form").props.onSubmit(event143());

beforeEach(() => {
  h143.cursor = 0; h143.state = []; h143.setters = []; h143.effects = [];
  h143.search = "token=ensaio143%2Blocal%3D"; h143.language = "pt-BR";
  h143.navigate.mockReset(); h143.fetch.mockReset();
  h143.fetch.mockImplementation(() => { throw new Error("HTTP real proibido no ensaio143"); });
  vi.stubGlobal("fetch", h143.fetch);
  vi.stubGlobal("React", React);
});
afterEach(() => vi.unstubAllGlobals());

describe("reset143 — preservação do contrato base236f0303", () => {
  it("mantém handler e guarda de token byte-exatos", () => {
    const handler = nodes143.find(n => ts.isFunctionDeclaration(n) && n.name?.text === "handleSubmit")!;
    const effect = nodes143.find(n => ts.isCallExpression(n) && n.expression.getText(ast143) === "useEffect")!;
    expect(hash143(handler.getText(ast143))).toBe("a59851f743b03f6f5fb7e8514b702542abe1d20b21502d4fe330e867a0e1e31b");
    expect(hash143(effect.getText(ast143))).toBe("38435748ff4e400fa8d6c210c3ae902eb3bc8a28f40bf022902c56fcb6c6f19f");
    expect(source143).toContain('const token = new URLSearchParams(search).get("token") ?? "";');
  });
  it("preserva todos os handlers JSX literais e guardas disabled", () => {
    const events = nodes143.filter(n => ts.isJsxAttribute(n) && n.name.getText(ast143).startsWith("on")).map(n => n.getText(ast143));
    expect(events).toEqual([
      'onClick={() => setLocation("/login")}', 'onSubmit={handleSubmit}',
      'onChange={(e) => setPassword(e.target.value)}', 'onClick={() => setShowPassword(!showPassword)}',
      'onChange={(e) => setConfirm(e.target.value)}', 'onClick={() => setShowConfirm(!showConfirm)}',
      'onClick={() => setLocation("/recuperar-senha")}',
    ]);
    expect(source143).toContain("disabled={loading || !password || !confirm || !token}");
    expect(source143).toContain("minLength={6}");
  });
  it("token ausente mantém alerta e bloqueia o botão sem HTTP", () => {
    h143.search = ""; states143("abcdef", "abcdef");
    const tree = tree143();
    expect(find143(tree, el => el.props.type === "submit").props.disabled).toBe(true);
    h143.effects.forEach(effect => effect());
    expect(h143.setters[6]).toHaveBeenCalledWith("Link invalido ou expirado. Solicite um novo link de recuperacao.");
    expect(h143.fetch).not.toHaveBeenCalled();
  });
  it.each([
    ["abc", "abc", "A senha deve ter pelo menos 6 caracteres."],
    ["abcdef", "abcdeg", "As senhas nao coincidem."],
  ])("valida localmente %s sem tentativa HTTP", async (password, confirm, error) => {
    states143(password, confirm); await submit143(tree143());
    expect(h143.setters[6]).toHaveBeenLastCalledWith(error);
    expect(h143.fetch).not.toHaveBeenCalled();
  });
  it("payload e endpoint reais continuam exatos em fetch estritamente simulado", async () => {
    h143.fetch.mockResolvedValue({ ok: true, json: async () => ({ success: true }) });
    states143("abcdef", "abcdef"); await submit143(tree143());
    expect(h143.fetch).toHaveBeenCalledTimes(1);
    expect(h143.fetch).toHaveBeenCalledWith("/api/auth/reset-password", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: "ensaio143+local=", password: "abcdef" }),
    });
    expect(h143.setters[5]).toHaveBeenCalledWith(true);
    expect(h143.setters[4].mock.calls).toEqual([[true], [false]]);
    expect(h143.navigate).not.toHaveBeenCalled();
  });
  it("erro de servidor e falha de conexão preservam copy e encerram loading", async () => {
    states143("abcdef", "abcdef");
    h143.fetch.mockResolvedValueOnce({ ok: false, json: async () => ({ error: "erro-local143" }) });
    await submit143(tree143());
    expect(h143.setters[6]).toHaveBeenLastCalledWith("erro-local143");
    expect(h143.setters[5]).not.toHaveBeenCalled();
    h143.fetch.mockRejectedValueOnce(new Error("ensaio143"));
    await submit143(tree143());
    expect(h143.setters[6]).toHaveBeenLastCalledWith("Erro de conexao. Tente novamente.");
    expect(h143.setters[4]).toHaveBeenLastCalledWith(false);
  });
});

describe("reset143 — apresentação e acessibilidade", () => {
  it("renderiza wrapper exclusivo e marca oficial sem filtros", () => {
    const html = render143();
    expect(html).toContain('<main class="cp-public143 cp-reset143">');
    expect(html).toContain("cobrapro-logo_ca1f0d34.webp");
    expect(html).toContain('alt="CobraPro"');
    expect(html).toContain("Criar nova senha");
    expect(css143).not.toMatch(/(?:^|[;\s])filter\s*:/);
    expect(h143.fetch).not.toHaveBeenCalled();
  });
  it("campos são mascarados e toggles nomeados alternam os estados atuais", () => {
    const tree = tree143();
    expect(find143(tree, el => el.props.id === "password").props.type).toBe("password");
    expect(find143(tree, el => el.props.id === "confirm").props.autoComplete).toBe("new-password");
    const toggle = find143(tree, el => el.props["aria-controls"] === "password");
    expect(toggle.props["aria-label"]).toBe("Mostrar nova senha");
    expect(toggle.props["aria-pressed"]).toBe(false);
    toggle.props.onClick(); expect(h143.setters[2]).toHaveBeenCalledWith(true);
    states143("", "", false, false, "", true, true);
    const shown = tree143();
    expect(find143(shown, el => el.props.id === "password").props.type).toBe("text");
    expect(find143(shown, el => el.props["aria-controls"] === "confirm").props["aria-label"]).toBe("Ocultar confirmação de senha");
    find143(shown, el => el.props["aria-controls"] === "confirm").props.onClick();
    expect(h143.setters[3]).toHaveBeenCalledWith(false);
  });
  it("os novos rótulos acessíveis também respeitam espanhol", () => {
    h143.language = "es";
    const html = render143();
    expect(html).toContain('aria-label="Mostrar nueva contraseña"');
    expect(html).toContain('aria-label="Mostrar confirmación de contraseña"');
  });
  it.each([["abc", "Senha muito curta"], ["abcdef", "Senha fraca"], ["abcdefgh", "Senha razoavel"], ["abcdefghijkl", "Senha forte"]])("preserva status de senha para %s", (password, label) => {
    states143(password);
    expect(render143()).toContain(label);
  });
  it("estado de loading mantém copy, guardas e nenhum envio automático", () => {
    states143("abcdef", "abcdef", true);
    const tree = tree143();
    expect(find143(tree, el => el.props.type === "submit").props.disabled).toBe(true);
    h143.cursor = 0;
    expect(render143()).toContain("Salvando...");
    expect(h143.fetch).not.toHaveBeenCalled();
  });
  it("sucesso e erro são anunciados; navegação continua pelos handlers existentes", () => {
    states143("", "", false, true);
    const tree = tree143();
    expect(find143(tree, el => el.props.role === "status")).toBeDefined();
    find143(tree, el => typeof el.props.onClick === "function").props.onClick();
    expect(h143.navigate).toHaveBeenCalledWith("/login");
    states143("", "", false, false, "erro-local143");
    const failed = tree143();
    expect(find143(failed, el => el.props.role === "alert")).toBeDefined();
    find143(failed, el => el.props.className === "cp-reset143-recovery").props.onClick();
    expect(h143.navigate).toHaveBeenLastCalledWith("/recuperar-senha");
    expect(h143.fetch).not.toHaveBeenCalled();
  });
  it("CSS é exclusivo, usa paleta130, dimensões responsivas e foco visível", () => {
    const selectors: string[] = [];
    parse(css143).walkRules(rule => { selectors.push(...rule.selectors); });
    expect(selectors.length).toBeGreaterThan(20);
    selectors.forEach(selector => expect(selector).toMatch(/^\.cp-public143\.cp-reset143/));
    expect(css143).toContain("background: #f4f6f3;");
    expect(css143).toContain("background: #183b2e;");
    expect(css143).toContain("width: 44px;");
    expect(css143).toContain("height: 44px;");
    expect(css143).toContain("min-height: 44px;");
    expect(css143).toContain("height: 48px;");
    expect(css143).toContain(":focus-visible");
    expect(css143).toContain("@media (max-width: 380px)");
    expect(css143).not.toMatch(/(?:^|\})\s*(?:html|body|:root)\b/);
  });
});
