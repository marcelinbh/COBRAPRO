// Ownership143: recuperar. Ensaios somente RAM, sem rede, e-mail, reset ou banco.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import RecuperarSenha from "../client/src/pages/RecuperarSenha";

const runtime143 = vi.hoisted(() => ({
  values: [] as unknown[],
  cursor: 0,
  language: "pt-BR",
  translations: {} as Record<string, string>,
  navigate: vi.fn(),
}));

vi.mock("react", async importOriginal => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState(initial: unknown) {
      const index = runtime143.cursor++;
      if (!(index in runtime143.values)) runtime143.values[index] = initial;
      return [runtime143.values[index], (value: unknown) => { runtime143.values[index] = value; }];
    },
  };
});
vi.mock("wouter", () => ({ useLocation: () => ["/recuperar-senha", runtime143.navigate] }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => runtime143.translations[key],
    i18n: { resolvedLanguage: runtime143.language, language: runtime143.language },
  }),
}));
vi.mock("@/components/ui/button", () => ({ Button: (props: object) => React.createElement("button", props) }));
vi.mock("@/components/ui/input", () => ({ Input: (props: object) => React.createElement("input", props) }));
vi.mock("@/components/ui/label", () => ({ Label: (props: object) => React.createElement("label", props) }));

type Node143 = React.ReactElement<Record<string, any>>;
function tree143() {
  runtime143.cursor = 0;
  return RecuperarSenha() as Node143;
}
function find143(node: unknown, predicate: (node: Node143) => boolean): Node143 | undefined {
  if (!React.isValidElement(node)) return undefined;
  const element = node as Node143;
  if (predicate(element)) return element;
  for (const child of React.Children.toArray(element.props.children)) {
    const found = find143(child, predicate);
    if (found) return found;
  }
  return undefined;
}
function required143(node: Node143, predicate: (node: Node143) => boolean): Node143 {
  const result = find143(node, predicate);
  expect(result).toBeDefined();
  return result!;
}
function locale143(language: "pt-BR" | "es") {
  runtime143.language = language;
  const json = JSON.parse(readFileSync(new URL(`../client/src/i18n/locales/${language}.json`, import.meta.url), "utf8"));
  runtime143.translations = Object.fromEntries(Object.entries(json.recoverPassword).map(([key, value]) => [`recoverPassword.${key}`, value as string]));
}
function email143(value: string) {
  required143(tree143(), node => node.props.id === "email").props.onChange({ target: { value } });
}
function submit143() {
  const preventDefault = vi.fn();
  const result = required143(tree143(), node => node.type === "form").props.onSubmit({ preventDefault });
  expect(preventDefault).toHaveBeenCalledOnce();
  return result as Promise<void>;
}
function luminance143(hex: string) {
  const rgb = hex.match(/[a-f\d]{2}/gi)!.map(value => {
    const channel = parseInt(value, 16) / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}

beforeEach(() => {
  runtime143.values = [];
  runtime143.cursor = 0;
  runtime143.navigate.mockReset();
  locale143("pt-BR");
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Network forbidden in recuperar143 tests"); }));
});
afterEach(() => { vi.unstubAllGlobals(); });

describe("recuperarVisual143 — apresentação pública isolada", () => {
  it("renderiza PT com marca oficial, wrapper próprio e sem request automático", () => {
    const tree = tree143();
    const markup = renderToStaticMarkup(tree);
    expect(tree.type).toBe("main");
    expect(tree.props.className).toBe("cp-public143 cp-recuperar143");
    expect(tree.props.lang).toBe("pt-BR");
    expect(markup).toContain("Recuperar senha");
    expect(markup).toContain("Enviar instruções");
    expect(markup).toContain("Sistema de Gestão de Cobranças");
    expect(markup).toContain("cobrapro-logo_ca1f0d34.webp");
    expect(markup).toContain('alt="CobraPro"');
    expect(fetch).not.toHaveBeenCalled();
    expect(runtime143.navigate).not.toHaveBeenCalled();
  });

  it("preserva input controlado, obrigatório e tipo email; agrega associação acessível", () => {
    const tree = tree143();
    const input = required143(tree, node => node.props.id === "email");
    const label = required143(tree, node => node.props.htmlFor === "email");
    expect(label.props.children).toBe("E-mail");
    expect(input.props).toMatchObject({ type: "email", required: true, value: "", placeholder: "seu@email.com", name: "email", autoComplete: "email", autoCapitalize: "none", spellCheck: false, inputMode: "email", "aria-invalid": false, "aria-describedby": "recuperar-help143" });
    expect(required143(tree, node => node.props.type === "submit").props.disabled).toBe(true);
    email143("  ensaio@example.invalid  ");
    expect(required143(tree143(), node => node.props.id === "email").props.value).toBe("  ensaio@example.invalid  ");
    expect(required143(tree143(), node => node.props.type === "submit").props.disabled).toBe(false);
  });

  it("preserva endpoint, método, headers e payload literalmente sem normalização", async () => {
    email143("  ensaio@example.invalid  ");
    vi.mocked(fetch).mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) } as Response);
    await submit143();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "  ensaio@example.invalid  " }),
    });
    const tree = tree143();
    expect(find143(tree, node => node.type === "form")).toBeUndefined();
    expect(renderToStaticMarkup(tree)).toContain("E-mail enviado!");
    expect(renderToStaticMarkup(tree)).toContain("estiver cadastrado, você receberá as instruções");
    expect(renderToStaticMarkup(tree)).toContain("Verifique também a pasta de spam ou lixo eletrônico.");
    expect(runtime143.navigate).not.toHaveBeenCalled();
  });

  it("expõe estado pendente com aria-busy, anúncio e botão desabilitado até concluir", async () => {
    email143("ensaio@example.invalid");
    let complete!: (response: Response) => void;
    vi.mocked(fetch).mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }));
    const pending = submit143();
    const tree = tree143();
    expect(required143(tree, node => node.type === "section").props["aria-busy"]).toBe(true);
    expect(required143(tree, node => node.props.type === "submit").props.disabled).toBe(true);
    expect(required143(tree, node => node.props.role === "status").props).toMatchObject({ "aria-live": "polite", "aria-atomic": "true", children: "Enviando..." });
    complete({ ok: true, json: async () => ({ success: true }) } as Response);
    await pending;
    expect(required143(tree143(), node => node.type === "section").props["aria-busy"]).toBe(false);
    expect(required143(tree143(), node => node.props.role === "status").props.children).toBe("E-mail enviado!");
  });

  it("não confirma sucesso se res.ok for falso mesmo com data.success", async () => {
    email143("ensaio@example.invalid");
    vi.mocked(fetch).mockResolvedValueOnce({ ok: false, json: async () => ({ success: true, error: "Resposta controlada143" }) } as Response);
    await submit143();
    const tree = tree143();
    expect(find143(tree, node => node.type === "form")).toBeDefined();
    expect(required143(tree, node => node.props.role === "alert").props.id).toBe("recuperar-error143");
    expect(renderToStaticMarkup(tree)).toContain("Resposta controlada143");
    expect(required143(tree, node => node.props.id === "email").props).toMatchObject({ "aria-invalid": true, "aria-describedby": "recuperar-help143 recuperar-error143" });
    expect(required143(tree, node => node.props.type === "submit").props.disabled).toBe(false);
  });

  it("preserva mensagem traduzida fallback quando resposta não confirma sucesso", async () => {
    email143("ensaio@example.invalid");
    vi.mocked(fetch).mockResolvedValueOnce({ ok: true, json: async () => ({ success: false }) } as Response);
    await submit143();
    expect(renderToStaticMarkup(tree143())).toContain("Erro ao solicitar recuperação de senha.");
  });

  it("preserva erro de conexão, limpa erro anterior e não repete a solicitação", async () => {
    email143("ensaio@example.invalid");
    vi.mocked(fetch).mockRejectedValueOnce(new Error("offline143"));
    await submit143();
    expect(renderToStaticMarkup(tree143())).toContain("Erro de conexão. Tente novamente.");
    let complete!: (response: Response) => void;
    vi.mocked(fetch).mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }));
    const pending = submit143();
    expect(find143(tree143(), node => node.props.role === "alert")).toBeUndefined();
    complete({ ok: true, json: async () => ({ success: true }) } as Response);
    await pending;
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("trata falha ao ler JSON com a mesma mensagem e libera o botão", async () => {
    email143("ensaio@example.invalid");
    vi.mocked(fetch).mockResolvedValueOnce({ ok: true, json: async () => { throw new Error("json143"); } } as unknown as Response);
    await submit143();
    const tree = tree143();
    expect(renderToStaticMarkup(tree)).toContain("Erro de conexão. Tente novamente.");
    expect(required143(tree, node => node.props.type === "submit").props.disabled).toBe(false);
    expect(runtime143.navigate).not.toHaveBeenCalled();
  });

  it("mantém handlers de retorno /login nos dois estados sem request adicional", async () => {
    required143(tree143(), node => node.props.className === "cp-recuperar143-back").props.onClick();
    expect(runtime143.navigate).toHaveBeenLastCalledWith("/login");
    expect(fetch).not.toHaveBeenCalled();
    email143("ensaio@example.invalid");
    vi.mocked(fetch).mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) } as Response);
    await submit143();
    required143(tree143(), node => node.props.className === "cp-recuperar143-primary").props.onClick();
    expect(runtime143.navigate).toHaveBeenCalledTimes(2);
    expect(runtime143.navigate).toHaveBeenLastCalledWith("/login");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("renderiza ES nos estados de formulário, erro e sucesso com mensagens equivalentes", async () => {
    locale143("es");
    expect(tree143().props.lang).toBe("es");
    let markup = renderToStaticMarkup(tree143());
    expect(markup).toContain("Recuperar contraseña");
    expect(markup).toContain("Correo electrónico");
    expect(markup).toContain("Enviar instrucciones");
    expect(markup).toContain("Volver al inicio de sesión");
    email143("ensaio@example.invalid");
    vi.mocked(fetch).mockRejectedValueOnce(new Error("offline143"));
    await submit143();
    expect(renderToStaticMarkup(tree143())).toContain("Error de conexión. Inténtelo de nuevo.");
    vi.mocked(fetch).mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) } as Response);
    await submit143();
    markup = renderToStaticMarkup(tree143());
    expect(markup).toContain("¡Correo enviado!");
    expect(markup).toContain("está registrado, recibirá las instrucciones");
    expect(markup).toContain("Revise también la carpeta de spam o correo no deseado.");
    expect(markup).not.toContain("estiver cadastrado");
  });

  it("restringe todos os seletores ao wrapper exclusivo e garante alvos/foco/reflow", () => {
    const css = readFileSync(new URL("../client/src/pages/recuperarVisual143.css", import.meta.url), "utf8");
    const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of clean.matchAll(/(?:^|[{}])\s*([^{}]+)\{/g)) {
      if (match[1].trim().startsWith("@media")) continue;
      for (const selector of match[1].split(",")) expect(selector.trim()).toMatch(/^\.cp-public143\.cp-recuperar143(?:\s|$)/);
    }
    expect(css).not.toMatch(/(?:^|[},])\s*(?:html|body|:root|\.dark)\b/m);
    expect(css).toMatch(/\.cp-recuperar143-input\s*\{[^}]*min-height: 48px/);
    expect(css).toMatch(/\.cp-recuperar143-primary\s*\{[^}]*min-height: 48px/);
    expect(css).toMatch(/\.cp-recuperar143-back\s*\{[^}]*min-height: 44px; min-width: 44px/);
    expect(css).toContain("outline: 2px solid #365b40");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("overflow-wrap: anywhere");
    expect(css).toContain("font-size: 16px");
    expect(css).toContain("env(safe-area-inset-bottom)");
    expect(css).not.toContain("@import");
  });

  it("mantém contraste mínimo AA nos pares de texto, CTA, erro e foco", () => {
    for (const [foreground, background] of [["#21372e", "#ffffff"], ["#586b60", "#ffffff"], ["#586b60", "#f4f6f3"], ["#ffffff", "#365b40"], ["#9f2d2d", "#fff3f3"], ["#365b40", "#ffffff"]]) {
      const values = [luminance143(foreground), luminance143(background)].sort((a, b) => b - a);
      expect((values[0] + .05) / (values[1] + .05)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
