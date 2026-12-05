import { TRPCError } from '@trpc/server';
import { copiarJson67 } from '../../shared/emprestimosListaControles67';
import type { ListaSeguraEmprestimos } from '../../shared/emprestimosListaSegura';
import { STATUS_ABERTOS_DASHBOARD, type resumirCarteiraDashboard, type ParcelaDashboard } from '../../shared/dashboardPortfolio';
import { centavos51, projetarParcela51, validarProjecao51 } from '../../shared/obrigacoes51Projection';
import { adicionarDiasData, diferencaDiasData } from './businessDate';
import type { Client60, Snapshot60 } from './snapshot60-reader';
import { lerSnapshot67, mapearSnapshot67 } from './snapshot67-reader';

export type ParcelaCarteira108 = {
  id: number; contratoId: number; clienteNome: string; numeroParcela: number; totalParcelas: number;
  valorOriginal: string; valorAtualizado: number; dataVencimento: string;
};
export type CarteiraDashboard108 = {
  version: 'dashboard_carteira108_v1'; userId: number; dataReferencia: string;
  coverage: ListaSeguraEmprestimos['coverage'];
  kpis: ReturnType<typeof resumirCarteiraDashboard> | null;
  parcelasHoje: ParcelaCarteira108[];
  parcelasAtrasadas: (ParcelaCarteira108 & { diasAtraso: number })[];
  atencao: { venceSemana: { qtd: number; valor: number }; atrasados30: { qtd: number; valor: number } } | null;
};
type Linha108 = ParcelaDashboard & ParcelaCarteira108 & {
  clienteId: number; obrigacaoAtual: string; componenteAdicional: string; valorJuros: string | null;
};
const fail = (): never => { throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Não foi possível confirmar a carteira desta consulta.' }); };
function valor108(centavos: bigint): number {
  if (centavos < 0n || centavos > BigInt(Number.MAX_SAFE_INTEGER)) return fail();
  return Number(centavos) / 100;
}
function somar108(rows: readonly Linha108[]): number {
  let total = 0n;
  for (const row of rows) total += centavos51(row.obrigacaoAtual);
  return valor108(total);
}
/** Mesma semântica do resumo legado, sobre valores51/60 já validados;
 * não estreita a faixa51 nem passa por multiplicação/arredondamento IEEE-754. */
function resumir108(rows: readonly Linha108[], hoje: string): ReturnType<typeof resumirCarteiraDashboard> {
  let aberto = 0n, inadimplente = 0n, juros = 0n, vencendo = 0n, qtdVenceHoje = 0;
  const clientes = new Set<number>();
  for (const p of rows) {
    if (!(STATUS_ABERTOS_DASHBOARD as readonly string[]).includes(p.status) || p.arquivada) continue;
    const valor = centavos51(p.obrigacaoAtual);
    aberto += valor;
    if (p.status === 'atrasada' || p.dataVencimento < hoje) {
      inadimplente += valor;
      if (valor > 0n) clientes.add(p.clienteId);
    }
    if (['atrasada', 'parcial'].includes(p.status) && centavos51(p.componenteAdicional) === 0n) {
      juros += p.valorJuros === null ? 0n : centavos51(p.valorJuros);
    }
    if (p.dataVencimento === hoje && ['pendente', 'vencendo_hoje'].includes(p.status)) {
      qtdVenceHoje++;
      vencendo += valor;
    }
  }
  return { totalReceber: valor108(aberto), totalInadimplente: valor108(inadimplente),
    qtdInadimplentes: clientes.size, jurosPendentes: valor108(juros), qtdVenceHoje,
    valorVenceHoje: valor108(vencendo) };
}
function publica108(p: Linha108): ParcelaCarteira108 {
  return { id: p.id, contratoId: p.contratoId, clienteNome: p.clienteNome,
    numeroParcela: p.numeroParcela, totalParcelas: p.totalParcelas, valorOriginal: p.valorOriginal,
    valorAtualizado: p.valorAtualizado, dataVencimento: p.dataVencimento };
}

/** Somente o subconjunto comprovado, com cobertura explícita; nunca infere vínculos.
 * A validação67 inclui toda a seleção60, suas provas51 e cotações36. A agregação
 * usa obrigação51, não o valor de uma cotação de recebimento36. */
export function mapearCarteiraDashboard108(raw: unknown, owner: number): CarteiraDashboard108 {
  let copied: unknown;
  try { copied = copiarJson67(raw); } catch { return fail(); }
  const validated = mapearSnapshot67(copied, owner);
  // Cast apenas APÓS validação integral do envelope e escopo pelo mapper existente.
  const snapshot = (copied as { lista60: Snapshot60 }).lista60;
  const hoje = snapshot.dataCalculo;
  const rows: Linha108[] = [];
  for (const item of snapshot.items) {
    if (item.kind !== 'validated') continue;
    const proof = validarProjecao51(item.estado51, owner, item.id, item.parcelas.map(p => p.id));
    for (const rawParcela of item.parcelas) {
      const p = projetarParcela51(rawParcela, proof, hoje);
      if (p.arquivada) continue;
      rows.push({ id: p.id, contratoId: item.id, clienteId: item.cliente.id, clienteNome: item.cliente.nome,
        numeroParcela: p.numero_parcela, totalParcelas: item.parcelas.length,
        valorOriginal: p.valor_original, valorAtualizado: valor108(centavos51(p.obrigacaoAtual)),
        dataVencimento: p.data_vencimento, status: p.status,
        obrigacaoAtual: p.obrigacaoAtual, componenteAdicional: p.componenteAdicional,
        arquivada: p.arquivada, valorJuros: p.valor_juros });
    }
  }
  rows.sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento) || a.id - b.id);
  const semValidado = validated.coverage.validatedContracts === 0 && validated.coverage.scopedContracts > 0;
  const abertas = rows.filter(p => (STATUS_ABERTOS_DASHBOARD as readonly string[]).includes(p.status));
  const em7Dias = adicionarDiasData(hoje, 7), ha30Dias = adicionarDiasData(hoje, -30);
  const semana = abertas.filter(p => p.dataVencimento >= hoje && p.dataVencimento <= em7Dias);
  const antigas = abertas.filter(p => p.dataVencimento <= ha30Dias);
  return {
    version: 'dashboard_carteira108_v1', userId: owner, dataReferencia: hoje, coverage: validated.coverage,
    kpis: semValidado ? null : resumir108(rows, hoje),
    parcelasHoje: abertas.filter(p => p.dataVencimento === hoje && ['pendente', 'vencendo_hoje'].includes(p.status))
      .slice(0, 20).map(publica108),
    parcelasAtrasadas: abertas.filter(p => p.status === 'atrasada' || p.dataVencimento < hoje)
      .slice(0, 20).map(p => ({ ...publica108(p), diasAtraso: Math.max(0, diferencaDiasData(p.dataVencimento, hoje)) })),
    atencao: semValidado ? null : { venceSemana: { qtd: semana.length, valor: somar108(semana) },
      atrasados30: { qtd: new Set(antigas.map(p => p.clienteId)).size, valor: somar108(antigas) } },
  };
}

/** Uma leitura67 (salvo retry nativo exato já existente), sem REST/fanout51. */
export async function lerCarteiraDashboard108(client: Client60 | null | undefined, owner: unknown): Promise<CarteiraDashboard108> {
  return mapearCarteiraDashboard108(await lerSnapshot67(client, owner), owner as number);
}
