import { describe, expect, it } from "vitest";
import { valorCadastroEmprestimo116 } from "../../../shared/cadastroEmprestimo116";

describe("cadastro116 — inteiros e centavos opcionais, sem float", () => {
  it.each([
    ["1000", "1000.00"], ["1", "1.00"], ["0", "0.00"],
    ["1000,50", "1000.50"], ["1000.50", "1000.50"],
    ["1000,5", "1000.50"], ["1000.5", "1000.50"],
    [" 1000 ", "1000.00"], [" 1000,50 ", "1000.50"],
    ["0001,2", "1.20"], ["0,01", "0.01"], ["9999999999,99", "9999999999.99"],
    ["10,5", "10.50"], ["10", "10.00"],
  ])("%s vira exatamente %s", (entrada, esperado) => {
    expect(valorCadastroEmprestimo116(entrada)).toBe(esperado);
    expect(valorCadastroEmprestimo116(esperado)).toBe(esperado);
  });
  it.each(["", " ", "-1", "+1", "1e3", "NaN", "Infinity", "10000000000", "0.001", "0,001", "1.000,50", "1,000.50", "1.000", "1,000", "1 000", "1,", "1.", ",50", ".50", "R$ 1000", "1,2,3", "1.2.3"])("recusa %j sem truncar ou arredondar", entrada => {
    expect(() => valorCadastroEmprestimo116(entrada)).toThrow(/1000 ou 1000,50/);
  });
});
