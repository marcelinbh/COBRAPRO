/** Entrada do cadastro: centavos opcionais; transporte financeiro continua decimal exato. */
export function valorCadastroEmprestimo116(value: string): string {
  const texto = value.trim();
  if (!/^\d{1,10}(?:[.,]\d{1,2})?$/.test(texto)) {
    throw new Error("Informe um número como 1000 ou 1000,50. Centavos são opcionais, com até duas casas; não use separador de milhar.");
  }
  const [inteiro, centavos = ""] = texto.replace(",", ".").split(".");
  return `${BigInt(inteiro)}.${centavos.padEnd(2, "0")}`;
}
