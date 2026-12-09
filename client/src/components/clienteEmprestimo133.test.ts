import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buscarClientes133, clientesProprios133, identificacaoCliente133 } from "../lib/clienteEmprestimo133";

const driver = vi.hoisted(() => ({ busca: "" }));
vi.mock("react", async original => ({ ...await original<typeof React>(),
  useId: () => "cliente133",
  useState: () => [driver.busca, (value: string) => { driver.busca = value; }],
}));
vi.mock("@/components/ui/input", () => ({ Input: "input" }));
import { ClienteEmprestimo133 } from "./ClienteEmprestimo133";

const clientes = [
  { id: 1, userId: 901, nome: "João Álvares", cpfCnpj: "123.456.789-09", telefone: "(31) 91234-5678" },
  { id: 2, userId: 901, nome: "Maria Silva", cpfCnpj: "11222333000144", telefone: "31987654321", whatsapp: "+55 (31) 98888-9999" },
  { id: 3, userId: 901, nome: "Maria Silva", cpfCnpj: null, telefone: null },
  { id: 9, userId: 902, nome: "Cliente estrangeiro", cpfCnpj: "12345678909", telefone: "31912345678" },
];
let select: ReturnType<typeof vi.fn>;
const tree = (extra = {}) => ClienteEmprestimo133({ clientes, empresaId: 901, value: "", onChange: select, ...extra });
const nodes = (root: any, type: string): any[] => {
  const result: any[] = [];
  const visit = (n: any) => { if (Array.isArray(n)) return n.forEach(visit); if (!n || typeof n !== "object") return; if (n.type === type) result.push(n); visit(n.props?.children); };
  visit(root); return result;
};
beforeEach(() => { driver.busca = ""; select = vi.fn(); vi.stubGlobal("React", React); });
afterEach(() => vi.unstubAllGlobals());

describe("busca local133 somente nos clientes da empresa", () => {
  it.each([
    ["", [1, 2, 3]], ["   ", [1, 2, 3]], ["joao", [1]], ["ÁLVARES", [1]],
    [" maria ", [2, 3]], ["12345678909", [1]], ["123.456.789-09", [1]],
    ["12.345", [1]], ["(31) 91234-5678", [1]], ["988889999", [2]],
    ["11.222.333/0001-44", [2]], ["estrangeiro", []], ["Maria 1", []], ["---", []],
  ])("busca %j retorna %j", (busca, ids) => {
    expect(buscarClientes133(clientes, 901, busca).map(c => c.id)).toEqual(ids);
  });
  it.each([0, -1, NaN, Infinity, 1.5])("empresa inválida %s não expõe dados", owner => {
    expect(clientesProprios133(clientes, owner)).toEqual([]);
  });
  it("não altera a lista original nem copia nomes de outra empresa", () => {
    const original = JSON.stringify(clientes); buscarClientes133(clientes, 901, "maria");
    expect(JSON.stringify(clientes)).toBe(original);
    expect(clientesProprios133(clientes, 902).map(c => c.id)).toEqual([9]);
  });
  it("homônimos têm códigos distintos e dados de contato mascarados", () => {
    const textos = clientes.slice(1, 3).map(identificacaoCliente133);
    expect(textos[0]).toContain("#2"); expect(textos[1]).toContain("#3");
    expect(textos[0]).toContain("final 9999"); expect(textos.join(" ")).not.toContain("988889999");
    expect(textos.join(" ")).not.toContain("11222333000144");
  });
});

describe("seletor133 real, sem POST ou escolha automática", () => {
  it("buscar filtra opções mas não seleciona o único resultado", () => {
    nodes(tree(), "input")[0].props.onChange({ target: { value: "joao" } });
    const current = tree(), options = nodes(current, "option");
    expect(options.map(n => n.props.value)).toEqual(["", 1]);
    expect(nodes(current, "select")[0].props.value).toBe(""); expect(select).not.toHaveBeenCalled();
  });
  it("a escolha explícita repassa o mesmo evento ao formulário", () => {
    const event = { target: { value: "2" } }; nodes(tree(), "select")[0].props.onChange(event);
    expect(select).toHaveBeenCalledOnce(); expect(select).toHaveBeenCalledWith(event);
  });
  it("buscar outro nome mantém a seleção identificada sem alterar o formulário", () => {
    driver.busca = "joao"; const current = tree({ value: "2" });
    expect(nodes(current, "option").map(n => n.props.value)).toEqual(["", 2, 1]);
    expect(nodes(current, "select")[0].props.value).toBe("2");
    const html = renderToStaticMarkup(current);
    expect(html).toContain("Cliente selecionado:"); expect(html).toContain("A busca não alterou sua seleção");
    expect(select).not.toHaveBeenCalled();
  });
  it("busca sem resultado informa a situação e não adota cliente de outra empresa", () => {
    driver.busca = "estrangeiro"; const current = tree({ value: "9" });
    expect(nodes(current, "option").map(n => n.props.value)).toEqual([""]);
    const html = renderToStaticMarkup(current); expect(html).toContain("0 cliente(s)");
    expect(html).not.toContain("Cliente estrangeiro"); expect(html).not.toContain("Cliente selecionado:");
    expect(select).not.toHaveBeenCalled();
  });
  it("limpar a busca devolve opções sem apagar seleção", () => {
    driver.busca = "joao"; nodes(tree({ value: "2" }), "input")[0].props.onChange({ target: { value: "" } });
    const current = tree({ value: "2" }); expect(nodes(current, "option").map(n => n.props.value)).toEqual(["", 1, 2, 3]);
    expect(nodes(current, "select")[0].props.value).toBe("2"); expect(select).not.toHaveBeenCalled();
  });
  it("os controles desabilitados têm labels associados e resultado anunciado", () => {
    const current = tree({ disabled: true });
    expect(nodes(current, "input")[0].props.disabled).toBe(true);
    expect(nodes(current, "select")[0].props.disabled).toBe(true);
    const html = renderToStaticMarkup(current);
    expect(html).toContain('for="cliente133-busca"'); expect(html).toContain('id="cliente133-busca"');
    expect(html).toContain('for="cliente133-cliente"'); expect(html).toContain('aria-live="polite"');
    expect(html).not.toContain("123.456.789-09"); expect(html).not.toContain("Cliente estrangeiro");
  });
  it("conteúdo do nome é escapado por React", () => {
    const html = renderToStaticMarkup(tree({ clientes: [{ id: 4, userId: 901, nome: '<img src=x onerror="bad()">' }] }));
    expect(html).toContain("&lt;img"); expect(html).not.toContain("<img");
  });
});

describe("CNPJ133 no campo específico do cadastro atual", () => {
  const empresas = [
    { id: 4, userId: 901, nome: "Empresa Alfa", cpfCnpj: null, cnpj: "11222333000144", telefone: null, whatsapp: null },
    { id: 8, userId: 902, nome: "Outra empresa", cpfCnpj: null, cnpj: "11222333000144" },
  ];
  it.each(["11222333000144", "11.222.333/0001-44"])("encontra somente o CNPJ próprio %s", busca => {
    expect(buscarClientes133(empresas, 901, busca).map(c => c.id)).toEqual([4]);
  });
  it("consulta mista não adota o fragmento numérico do CNPJ", () => {
    expect(buscarClientes133(empresas, 901, "Alfa 11")).toEqual([]);
  });
  it("identificação usa apenas os quatro finais do CNPJ específico", () => {
    expect(identificacaoCliente133(empresas[0])).toBe("Empresa Alfa — #4 · Doc. final 0144");
  });
  it("componente real inclui resultado com CNPJ específico sem selecionar automaticamente", () => {
    driver.busca = "11.222.333/0001-44";
    const current = tree({ clientes: empresas });
    expect(nodes(current, "option").map(n => n.props.value)).toEqual(["", 4]);
    expect(nodes(current, "select")[0].props.value).toBe("");
    expect(renderToStaticMarkup(current)).not.toContain("11222333000144");
    expect(renderToStaticMarkup(current)).not.toContain("Outra empresa");
    expect(select).not.toHaveBeenCalled();
  });
});
