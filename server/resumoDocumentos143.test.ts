// Ownership143: documentos. Fixtures só em RAM, sem rede, DB, storage ou download.
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
import {
  interpretarDocumentos143, resumirDocumentos143, textoResumoDocumentos143,
} from "../client/src/lib/resumoDocumentos143";
import * as ticketBindings143 from "../client/src/lib/documentosTicket143";
import * as generationBindings143 from "../client/src/lib/dataGeneration131";

const read143 = (file: string) => fs.readFileSync(new URL(`../client/src/${file}`, import.meta.url), "utf8");
const ast143 = (file: string) => ts.createSourceFile(file, read143(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const clientes143 = ast143("pages/Clientes.tsx");
function declaration143(ast: ts.SourceFile, name: string) {
  const node = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === name);
  if (!node) throw new Error(`Função real ausente: ${name}`);
  return node.getText(ast);
}
const transpile143 = (source: string) => ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
}).outputText;
const parser125 = vm.runInNewContext(transpile143(`${declaration143(clientes143, "interpretarDocumentosCliente125")}; interpretarDocumentosCliente125;`));
const docs143 = [{ url: "https://arquivo.example.test/rg.pdf", nome: "RG.pdf", descricao: "Identificação", tamanho: 1024 }];
const normalized143 = (value: unknown) => JSON.parse(JSON.stringify(value));
const createElement143 = (type: unknown, props: any, ...children: any[]) => ({ type, props: props ?? {}, children });
function text143(node: any): string {
  if (Array.isArray(node)) return node.map(text143).join(" ");
  if (node == null || typeof node === "boolean") return "";
  return typeof node === "object" ? text143(node.children) : String(node);
}
function nodes143(node: any, predicate: (node: any) => boolean): any[] {
  if (Array.isArray(node)) return node.flatMap(n => nodes143(n, predicate));
  if (!node || typeof node !== "object") return [];
  return [...(predicate(node) ? [node] : []), ...nodes143(node.children, predicate)];
}
function component143(props: any, idioma = "pt-BR") {
  const ast = ast143("components/ResumoDocumentos143.tsx");
  const context: any = {
    exports: {}, React: { createElement: createElement143 }, FileText: "FileText", Button: "Button",
    useTranslation: () => ({ i18n: { resolvedLanguage: idioma } }), resumirDocumentos143, textoResumoDocumentos143,
  };
  vm.runInNewContext(transpile143(declaration143(ast, "ResumoDocumentos143")), context);
  return context.exports.ResumoDocumentos143(props);
}
function detail143(documentosUrls: unknown, flags: Record<string, any> = {}) {
  const ast = ast143("pages/ClienteDetalhe.tsx");
  const values: any[] = [];
  let cursor = 0;
  const calls: any[] = [];
  const mutation = vi.fn();
  generationBindings143.prepareGeneration131({ id: 1, dataGeneration131: 0, maintenance131: false }, []);
  const fresh = { isSuccess: true, isLoading: false, isPending: false, isError: false, isFetching: false, fetchStatus: "idle", isFetchedAfterMount: true };
  const context: any = {
    exports: {}, React: { createElement: createElement143 }, interpretarDocumentos143,
    ...ticketBindings143, ...generationBindings143, AbortController, DOMException, URL,
    useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pt-BR' } }),
    useParams: () => ({ id: "9" }), useLocation: () => ["/clientes/9", vi.fn()],
    useState: (initial: unknown) => {
      const index = cursor++;
      if (!(index in values)) values[index] = initial;
      return [values[index], (value: any) => { values[index] = typeof value === "function" ? value(values[index]) : value; }];
    },
    useMemo: (fn: () => unknown) => fn(), useRef: (value: unknown) => {
      const index = cursor++;
      if (!(index in values)) values[index] = { current: value };
      return values[index];
    },
    useEffect: () => {}, useSyncExternalStore: (_subscribe: unknown, snapshot: () => unknown) => snapshot(),
    toast: { success: vi.fn(), error: vi.fn() }, formatarMoeda: String, formatarData: String,
    MODALIDADE_LABELS: {}, STATUS_CONTRATO_LABELS: {},
    trpc: {
      useUtils: () => ({ clientes: { byId: { invalidate: vi.fn() } } }),
      auth: { me: { useQuery: () => ({ ...fresh, data: { id: 1, openId: "owner-real-1", sessionVersion: 0, role: "user", dataGeneration131: 0, maintenance131: false }, refetch: vi.fn() }) } },
      contratos: { historicoSessao: { useQuery: () => ({ ...fresh, data: { ownerId: 1, sessionScope: "a".repeat(64) }, refetch: vi.fn() }) } },
      clientes: {
        byId: { useQuery: (input: unknown) => {
          calls.push(input);
          return { ...fresh, data: { id: 9, userId: 1, nome: "Cliente em RAM", documentosUrls }, refetch: vi.fn(), ...flags };
        } },
        contratosByCliente: { useQuery: () => ({ data: [], isSuccess: true, isFetching: false }) },
        updateDocumentos: { useMutation: () => ({ isError: false, isPending: false, mutateAsync: mutation, reset: vi.fn() }) },
      },
      parcelas: { list: { useQuery: () => ({ data: [], isSuccess: true, isFetching: false }) } },
    },
  };
  // Componentes/ícones permanecem nós, não executam DOM, rede ou lógica externa.
  for (const statement of ast.statements) {
    if (ts.isImportDeclaration(statement) && statement.importClause?.namedBindings && ts.isNamedImports(statement.importClause.namedBindings)) {
      for (const item of statement.importClause.namedBindings.elements) context[item.name.text] ??= item.name.text;
    }
  }
  vm.runInNewContext(transpile143(["getInitials", "getScoreBadge", "getStatusColor", "ClienteDetalhe"].map(name => declaration143(ast, name)).join("\n")), context);
  return { calls, mutation, render: () => { cursor = 0; return context.exports.default(); } };
}

describe("ResumoDocumentos143 — fonte real e apresentação honesta", () => {
  it.each([
    undefined, null, "", "[]", JSON.stringify(docs143), "{", "null", "{}", "[null]", "[1]", "[[]]",
    [{ url: "x", nome: "n" }], JSON.stringify([{ url: "", nome: "" }]),
    JSON.stringify([{ url: "x", nome: "n", descricao: 1 }]),
    JSON.stringify([{ url: "x", nome: "n", tamanho: -1 }]),
  ])("reutiliza exatamente o contrato125 para %j", value => {
    expect(normalized143(interpretarDocumentos143(value))).toEqual(normalized143(parser125(value)));
  });

  it("não modifica dados nem remove metadados desconhecidos do registro", () => {
    const original = JSON.stringify([{ ...docs143[0], journal: "referencia-original" }]);
    const parsed = interpretarDocumentos143(original)!;
    resumirDocumentos143({ documentos: parsed, fonteConfirmada: true });
    expect(JSON.stringify(parsed)).toBe(original);
  });

  it.each(["{", "null", "{}", "[null]", '[{"url":"x"}]'])("JSON inválido %s nunca vira sem documentos ou zero", source => {
    const summary = resumirDocumentos143({ documentos: interpretarDocumentos143(source), fonteConfirmada: true });
    expect(summary).toMatchObject({ estado: "invalido", total: null, semReferencia: null, acesso: "nao_verificado" });
    expect(textoResumoDocumentos143(summary, "pt").principal).toContain("não pôde ser interpretada");
  });

  it.each([
    { fonteConfirmada: false }, { resultadoNaoConfirmado: true }, { emAndamento: true },
  ])("consulta ou operação sem confirmação não certifica contagem: %j", flags => {
    const summary = resumirDocumentos143({ documentos: docs143, fonteConfirmada: true, ...flags });
    expect(summary.estado).toBe("nao_confirmado"); expect(summary.total).toBeNull();
  });

  it("conta registros, mas nunca afirma acessibilidade de URL presente, vazia ou indisponível", () => {
    const summary = resumirDocumentos143({ documentos: [...docs143, { url: "", nome: "Sem URL" }, { url: "https://arquivo.example.test/indisponivel", nome: "Não consultado" }], fonteConfirmada: true });
    expect(summary).toMatchObject({ total: 3, semReferencia: 1, acesso: "nao_verificado" });
    expect(summary).not.toHaveProperty("acessiveis");
    expect(textoResumoDocumentos143(summary, "pt").detalhe).toContain("Acesso aos arquivos não verificado");
  });

  it("lista vazia e lista local preservam documentos opcionais e vínculo só após salvar", () => {
    const empty = resumirDocumentos143({ documentos: [], fonteConfirmada: true });
    expect(empty.estado).toBe("vazio"); expect(empty.total).toBe(0);
    expect(textoResumoDocumentos143(empty, "es").detalhe).toContain("opcionales");
    const draft = resumirDocumentos143({ documentos: docs143, fonteConfirmada: true, rascunho: true });
    expect(textoResumoDocumentos143(draft, "pt").detalhe).toContain("depende de salvar");
  });

  it.each(["pt-BR", "es-PY"])("resumo %s exibe estado e só chama atalho informado", idioma => {
    const onAbrir = vi.fn();
    const tree = component143({ documentos: docs143, fonteConfirmada: true, onAbrir }, idioma);
    expect(text143(tree)).toContain(idioma.startsWith("es") ? "Acceso a los archivos no verificado" : "Acesso aos arquivos não verificado");
    const button = nodes143(tree, n => n.type === "Button")[0];
    expect(button.props.type).toBe("button"); expect(button.props.disabled).toBe(false);
    button.props.onClick(); expect(onAbrir).toHaveBeenCalledOnce();
    expect(nodes143(tree, n => n.type === "a" || n.type === "img" || n.props.href || n.props.download)).toHaveLength(0);
  });

  it("erro sem dados confirmados é visível, com atalho desabilitado", () => {
    const tree = component143({ documentos: docs143, fonteConfirmada: false, onAbrir: vi.fn() });
    expect(text143(tree)).toContain("não confirmada");
    expect(text143(tree)).not.toContain("1 anexo");
    expect(nodes143(tree, n => n.type === "Button")[0].props.disabled).toBe(true);
  });

  it("ficha usa a mesma byId e o atalho real abre sua aba de documentos sem mutation", () => {
    const mounted = detail143(JSON.stringify(docs143));
    let tree = mounted.render();
    const summary = nodes143(tree, n => n.type === "ResumoDocumentos143")[0];
    expect(summary.props.fonteConfirmada).toBe(true);
    expect(summary.props.documentos).toEqual(docs143);
    summary.props.onAbrir(); tree = mounted.render();
    expect(nodes143(tree, n => n.type === "Tabs")[0].props.value).toBe("documentos");
    expect(mounted.calls).toEqual([{ id: 9 }, { id: 9 }]);
    expect(mounted.mutation).not.toHaveBeenCalled();
  });

  it("JSON inválido na ficha não habilita upload ou remoção e mantém aviso", () => {
    const mounted = detail143("[null]"); const tree = mounted.render();
    const summary = nodes143(tree, n => n.type === "ResumoDocumentos143")[0];
    expect(summary.props.documentos).toBeNull();
    expect(text143(component143(summary.props))).toContain("não pôde ser interpretada");
    const input = nodes143(tree, n => n.type === "input" && n.props.type === "file")[0];
    expect(input.props.disabled).toBe(true);
    input.props.onChange({ target: { files: [{ name: "não-enviar.pdf" }] } });
    expect(mounted.mutation).not.toHaveBeenCalled();
  });

  it.each([{ isFetching: true }, { isSuccess: false }])("ficha não usa cache em estado não confirmado %j", flags => {
    const mounted = detail143(JSON.stringify(docs143), flags);
    let tree = mounted.render();
    const summary = nodes143(tree, n => n.type === "ResumoDocumentos143")[0];
    expect(summary.props.fonteConfirmada).toBe(false);
    summary.props.onAbrir(); tree = mounted.render();
    expect(nodes143(tree, n => n.type === "Tabs")[0].props.value).toBe("resumo");
    expect(mounted.mutation).not.toHaveBeenCalled();
  });

  it("modal reaproveita estado125 e atalho guardado sem acrescentar query/payload", () => {
    const source = read143("pages/Clientes.tsx");
    expect(source).toContain('onAbrir={() => { if (geracaoValida125()) setAba("documentos"); }}');
    expect(source).toContain("documentos={documentosNaoInterpretaveis ? null : documentos}");
    expect(source).toContain("fonteConfirmada={snapshotVisivel125 && sessaoPronta125 && ownerCompativel125}");
    expect(source).toContain("rascunho={!isEdit || documentosAlterados}");
    expect(source).toContain('...(!isEdit || (documentosAlterados && !documentosNaoInterpretaveis) ? { documentosUrls: JSON.stringify(documentos) } : {})');
    const component = read143("components/ResumoDocumentos143.tsx");
    expect(component).not.toMatch(/trpc|fetch\(|window\.|localStorage|sessionStorage|upload|download/);
  });

  it.each(["pages/Clientes.tsx", "pages/ClienteDetalhe.tsx", "components/ResumoDocumentos143.tsx", "lib/resumoDocumentos143.ts"])("sintaxe íntegra no arquivo autorizado %s", path => {
    expect((ast143(path) as any).parseDiagnostics).toEqual([]);
  });
});
