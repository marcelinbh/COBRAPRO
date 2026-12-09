import { valorCadastroEmprestimo116 } from "../../../shared/cadastroEmprestimo116";
import { calcularMultimodal } from "../../../shared/emprestimosMultimodalCalculo";

export type ErroDiario120 = "principal" | "taxa" | "parcelas" | "desejada" | "abaixoPrincipal" | "faixa" | "naoReproduz" | "calculo";
export class SimuladorDiario120Error extends Error {
  constructor(public readonly codigo: ErroDiario120) {
    super(`simulator.dailyError.${codigo}`);
    this.name = "SimuladorDiario120Error";
  }
}
export interface EntradaSimuladorDiario120 {
  valorPrincipal: string;
  taxaJuros: string;
  numeroParcelas: string;
  parcelaDesejada: string;
}

function decimal(value: unknown, codigo: ErroDiario120): string {
  if (typeof value !== "string") throw new SimuladorDiario120Error(codigo);
  try { return valorCadastroEmprestimo116(value); }
  catch { throw new SimuladorDiario120Error(codigo); }
}
function centavos(value: string): bigint { return BigInt(value.replace(".", "")); }
function percentual(value: bigint): string {
  return `${value / BigInt(100)}.${String(value % BigInt(100)).padStart(2, "0")}`;
}

/** Diário: taxa única; a parcela desejada é referência, nunca override do motor. */
export function simularDiario120(input: EntradaSimuladorDiario120) {
  const principal = decimal(input.valorPrincipal, "principal");
  const capital = centavos(principal);
  if (capital <= BigInt(0)) throw new SimuladorDiario120Error("principal");
  if (typeof input.numeroParcelas !== "string" || !/^\d{1,2}$/.test(input.numeroParcelas.trim())) {
    throw new SimuladorDiario120Error("parcelas");
  }
  const quantidade = BigInt(input.numeroParcelas.trim());
  if (quantidade < BigInt(1) || quantidade > BigInt(60)) throw new SimuladorDiario120Error("parcelas");
  if (typeof input.parcelaDesejada !== "string") throw new SimuladorDiario120Error("desejada");
  const desejada = input.parcelaDesejada.trim() === "" ? null : decimal(input.parcelaDesejada, "desejada");
  if (typeof input.taxaJuros !== "string") throw new SimuladorDiario120Error("taxa");
  const informada = desejada !== null && input.taxaJuros.trim() === "" ? null : decimal(input.taxaJuros, "taxa");
  if (informada !== null && centavos(informada) > BigInt(99999)) throw new SimuladorDiario120Error("faixa");
  let taxa: string;
  if (desejada !== null) {
    const alvo = centavos(desejada) * quantidade;
    if (alvo < capital) throw new SimuladorDiario120Error("abaixoPrincipal");
    if (alvo > BigInt("999999999999")) throw new SimuladorDiario120Error("faixa");
    // Half-up em centésimos de percentual: ((parcela * N - capital) / capital) * 100.
    // N compõe o total desejado; não divide a taxa única.
    const numerador = (alvo - capital) * BigInt(10000);
    taxa = percentual((numerador * BigInt(2) + capital) / (capital * BigInt(2)));
  } else {
    taxa = informada!;
  }
  if (centavos(taxa) > BigInt(99999)) throw new SimuladorDiario120Error("faixa");
  // Só a contagem inteira vira Number antes do motor, cuja API exige N numérico.
  const numeroParcelas = Number(quantidade);
  let motor: ReturnType<typeof calcularMultimodal>;
  try { motor = calcularMultimodal(principal, taxa, numeroParcelas, "diario"); }
  catch { throw new SimuladorDiario120Error("calculo"); }
  if (desejada !== null && motor.valorParcela !== desejada) throw new SimuladorDiario120Error("naoReproduz");
  // Valores financeiros chegam à UI somente depois de validados/calculados pelo motor.
  return {
    valorPrincipal: Number(motor.valorPrincipal), taxaJuros: Number(motor.taxaJuros), numeroParcelas,
    valorParcela: Number(motor.valorParcela), totalPagar: Number(motor.totalContrato),
    totalJuros: Number(motor.jurosTotal), parcelas: motor.parcelas.map(p => ({ valor: Number(p.valor) })),
  };
}
