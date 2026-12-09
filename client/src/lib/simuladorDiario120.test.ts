import { describe, expect, it } from "vitest";
import { valorCadastroEmprestimo116 } from "../../../shared/cadastroEmprestimo116";
import { calcularMultimodal } from "../../../shared/emprestimosMultimodalCalculo";
import { simularDiario120, SimuladorDiario120Error, type EntradaSimuladorDiario120 } from "./simuladorDiario120";

const entrada = (extra: Partial<EntradaSimuladorDiario120> = {}) => ({
  valorPrincipal: "1000", taxaJuros: "10", numeroParcelas: "3", parcelaDesejada: "", ...extra,
});
const cents = (value: number) => BigInt(value.toFixed(2).replace(".", ""));
function conferirMotor(input: EntradaSimuladorDiario120, taxa = input.taxaJuros) {
  const r = simularDiario120(input);
  const motor = calcularMultimodal(valorCadastroEmprestimo116(input.valorPrincipal), valorCadastroEmprestimo116(taxa), Number(input.numeroParcelas), "diario");
  expect(r).toEqual({
    valorPrincipal: Number(motor.valorPrincipal), taxaJuros: Number(motor.taxaJuros), numeroParcelas: Number(input.numeroParcelas),
    valorParcela: Number(motor.valorParcela), totalPagar: Number(motor.totalContrato), totalJuros: Number(motor.jurosTotal),
    parcelas: motor.parcelas.map(p => ({ valor: Number(p.valor) })),
  });
  expect(r.parcelas.reduce((sum, p) => sum + cents(p.valor), BigInt(0))).toBe(cents(r.totalPagar));
  expect(cents(r.totalPagar) - cents(r.totalJuros)).toBe(cents(r.valorPrincipal));
  return r;
}
function rejeitar(extra: Record<string, unknown>, codigo?: string) {
  const run = () => simularDiario120(entrada(extra as Partial<EntradaSimuladorDiario120>));
  expect(run).toThrow(SimuladorDiario120Error);
  if (codigo) expect(run).toThrow(`simulator.dailyError.${codigo}`);
}

describe("simulador diário 120 — normalizador 116 e motor reais", () => {
  it("usa taxa única e conserva cada centavo, inclusive na última parcela", () => {
    const r = conferirMotor(entrada());
    expect(r).toMatchObject({ valorPrincipal: 1000, taxaJuros: 10, valorParcela: 366.67, totalPagar: 1100, totalJuros: 100 });
    expect(r.parcelas.map(p => p.valor)).toEqual([366.67, 366.67, 366.66]);
    const antigoCaso = conferirMotor(entrada({ valorPrincipal: "300", taxaJuros: "100", numeroParcelas: "15" }));
    expect(antigoCaso.valorParcela).toBe(40); expect(antigoCaso.totalPagar).toBe(600);
  });
  it("taxa zero ajusta a última a 333,34 sem inventar juros", () => {
    const r = conferirMotor(entrada({ taxaJuros: "0" }));
    expect(r.parcelas.map(p => p.valor)).toEqual([333.33, 333.33, 333.34]); expect(r.totalJuros).toBe(0);
  });
  it.each(["1", "60"])("limite N=%s mantém todas as linhas do motor", numeroParcelas => {
    expect(conferirMotor(entrada({ numeroParcelas })).parcelas).toHaveLength(Number(numeroParcelas));
  });
  it.each(["1000,50", "1000.50", " 1000,5 ", "0000001000"])("normaliza %s exatamente como cadastro 116", valorPrincipal => {
    conferirMotor(entrada({ valorPrincipal, taxaJuros: "10,25" }));
  });
  it.each([
    ["300", "40", "15", "100"], ["1000", "366,67", "3", "10"], ["1000", "366.67", "3", "10"],
    ["200", "66,67", "3", "0.01"],
  ])("inferência %s/%s/N%s gera taxa única %s e submete a referência ao motor", (valorPrincipal, parcelaDesejada, numeroParcelas, taxa) => {
    const r = conferirMotor(entrada({ valorPrincipal, parcelaDesejada, numeroParcelas, taxaJuros: "" }), taxa);
    expect(r.taxaJuros).toBe(Number(taxa)); expect(r.valorParcela).toBe(Number(valorCadastroEmprestimo116(parcelaDesejada)));
  });
  it("desejada não é override: taxa arredondada que não reproduz referência é recusada", () => {
    rejeitar({ parcelaDesejada: "333.35", taxaJuros: "" }, "naoReproduz");
    rejeitar({ parcelaDesejada: "300", taxaJuros: "" }, "abaixoPrincipal");
    rejeitar({ parcelaDesejada: "0", taxaJuros: "" }, "abaixoPrincipal");
    rejeitar({ parcelaDesejada: "4000", taxaJuros: "" }, "faixa");
    rejeitar({ valorPrincipal: "9999999999.99", parcelaDesejada: "9999999999.99", numeroParcelas: "2", taxaJuros: "" }, "faixa");
  });
  it.each(["0", "61", "1.5", "1,5", "3lixo", "3e0", "1e1", "-1", "", " ", "999", null, undefined, 3])("não trunca N=%s", numeroParcelas => {
    rejeitar({ numeroParcelas }, "parcelas");
  });
  it.each(["0", "-1", "1000.001", "1e3", "1000lixo", "1.000,00", "NaN", "Infinity", "", " ", null, undefined, 1000])("capital inválido %s", valorPrincipal => {
    rejeitar({ valorPrincipal }, "principal");
  });
  it.each(["-1", "10.001", "10lixo", "1e1", "NaN", "Infinity", "", " ", null, undefined, 10])("taxa inválida %s", taxaJuros => {
    rejeitar({ taxaJuros }, "taxa");
  });
  it.each(["-40", "40.001", "40lixo", "4e1", "NaN", "Infinity", null, undefined, 40])("desejada inválida %s", parcelaDesejada => {
    rejeitar({ parcelaDesejada, taxaJuros: "" }, "desejada");
  });
  it("preserva limites financeiros do motor e rejeita taxa inválida oculta pela referência", () => {
    conferirMotor(entrada({ taxaJuros: "999,99", numeroParcelas: "60" }));
    rejeitar({ taxaJuros: "1000" }, "faixa");
    rejeitar({ valorPrincipal: "9999999999.99", taxaJuros: "10" }, "calculo");
    rejeitar({ valorPrincipal: "0.01", taxaJuros: "0", numeroParcelas: "60" }, "calculo");
    rejeitar({ parcelaDesejada: "366.67", taxaJuros: "1e1" }, "taxa");
    rejeitar({ parcelaDesejada: "366.67", taxaJuros: null }, "taxa");
    rejeitar({ parcelaDesejada: "366.67", taxaJuros: "1000" }, "faixa");
  });
});
