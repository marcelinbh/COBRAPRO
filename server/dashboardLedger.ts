import { TRPCError } from "@trpc/server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { contasCaixa, contratos, parcelas, transacoesCaixa } from "../drizzle/schema";
import { calcularSaldoAtual, calcularSaldoAtualDecimal, type MovimentoCaixa } from "../shared/caixa";
import { dataRelatorio } from "../shared/reporting";
import { exigirFonteDashboard } from "./dashboardQueries";
import { lerMarcadoresExclusoes145, particionarLedgerExcluidos145 } from './services/emprestimosExcluidos145';
import { canonical51 } from '../shared/obrigacoes51';
import {
  REPORTING_MAX_PAGES, REPORTING_PAGE_SIZE,
} from "./financialReporting";

function revisao(): never {
  throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Livro-caixa com vínculo ou valor inválido; revisão necessária." });
}

function decimal(valor: unknown, negativo = false): string {
  const texto = typeof valor === "number" ? String(valor) : valor;
  if (typeof texto !== "string" || !(negativo ? /^-?\d+(?:\.\d{1,2})?$/ : /^\d+(?:\.\d{1,2})?$/).test(texto)) revisao();
  return texto;
}

/** Preserva decimais na entrada e BigInt no acumulador, inclusive entre contas. */
function totalDecimal(valores: readonly string[]): number {
  return calcularSaldoAtual("0.00", valores.map(valor => ({
    tipo: valor.startsWith("-") ? "saida" : "entrada",
    valor: valor.startsWith("-") ? valor.slice(1) : valor,
  })));
}

function validarMovimento(row: any, userId: number, contas: ReadonlySet<number>): MovimentoCaixa {
  if (row.user_id !== userId || !contas.has(row.conta_caixa_id) || !["entrada", "saida"].includes(row.tipo)
    || typeof row.categoria !== "string" || !row.categoria) revisao();
  dataRelatorio(row.data_transacao);
  return { tipo: row.tipo, valor: decimal(row.valor) };
}

/** SQL não tem teto REST, mas ainda exige ordem, limites e contagem confirmada.
 * SELECTs de integridade projetam só metadados e ficam restritos às contas próprias. */
async function listarDrizzle(db: any, tabela: any, colunas: Record<string, any>, condicao: any, validar: (row: any) => boolean): Promise<any[]> {
  const contar = async () => {
    const rows = await db.select({ qtd: sql<string>`COUNT(*)` }).from(tabela).where(condicao).limit(1);
    const raw = rows?.[0]?.qtd;
    if ((typeof raw !== "number" && (typeof raw !== "string" || !/^\d+$/.test(raw))) || !Number.isSafeInteger(Number(raw)) || Number(raw) < 0) revisao();
    return Number(raw);
  };
  const esperado = await contar();
  const rows: any[] = [];
  const ids = new Set<number>();
  for (let pagina = 0; pagina < REPORTING_MAX_PAGES; pagina++) {
    const lote = await db.select(colunas).from(tabela).where(condicao).orderBy(tabela.id)
      .limit(REPORTING_PAGE_SIZE).offset(pagina * REPORTING_PAGE_SIZE);
    if (!Array.isArray(lote) || lote.length > REPORTING_PAGE_SIZE) revisao();
    for (const row of lote) {
      if (!row || !Number.isSafeInteger(row.id) || row.id <= 0 || ids.has(row.id) || !validar(row)) revisao();
      ids.add(row.id);
      rows.push(row);
    }
    if (rows.length > esperado) revisao();
    if (lote.length < REPORTING_PAGE_SIZE) {
      if (rows.length !== esperado || await contar() !== esperado) revisao();
      return rows;
    }
  }
  throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Limite de leitura excedido; total incompleto não apresentado." });
}

/** Mesmo catálogo físico e paginação integral. Não adota filtros financeiros de
 * relatórios; fonte503/error:null ou página curta nunca confirma saldo/vazio. */
async function listarRest145(fonte: any, tabela: string, colunas: string, configurar: (q: any) => any, validar: (r: any) => boolean): Promise<any[]> {
  const rows: any[] = [], seen = new Set<number>(); let total: number | undefined;
  for (let page = 0; page < REPORTING_MAX_PAGES; page++) {
    let response: any;
    try { response = await configurar(fonte.from(tabela).select(colunas, { count: 'exact' }).order('id'))
      .range(page * REPORTING_PAGE_SIZE, (page + 1) * REPORTING_PAGE_SIZE - 1); }
    catch { throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Não foi possível consultar o livro-caixa integral.' }); }
    if (!response || response.error !== null || !Array.isArray(response.data) || !Number.isSafeInteger(response.count) || response.count < 0 ||
      (response.status !== undefined && (!Number.isInteger(response.status) || response.status < 200 || response.status >= 300)) ||
      (total !== undefined && total !== response.count) || response.data.length !== Math.min(REPORTING_PAGE_SIZE, response.count - rows.length))
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Completude do livro-caixa não confirmada; valores indisponíveis.' });
    total = response.count;
    for (const row of response.data) {
      if (!row || !Number.isSafeInteger(row.id) || row.id <= 0 || seen.has(row.id) || !validar(row)) revisao();
      seen.add(row.id); rows.push(row);
    }
    if (rows.length === total) return rows;
  }
  throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Limite de leitura excedido; total incompleto não apresentado.' });
}

async function lerFonteDrizzle(db: any, userId: number) {
  const contas = await listarDrizzle(db, contasCaixa,
    { id: contasCaixa.id, user_id: contasCaixa.userId, nome: contasCaixa.nome, tipo: contasCaixa.tipo, saldo: contasCaixa.saldo, ativo: contasCaixa.ativo },
    eq(contasCaixa.userId, userId), row => row.user_id === userId);
  const contaIds = contas.map(c => c.id);
  for (let inicio = 0; inicio < contaIds.length; inicio += 100) {
    const lote = contaIds.slice(inicio, inicio + 100);
    await listarDrizzle(db, transacoesCaixa,
      { id: transacoesCaixa.id, user_id: transacoesCaixa.userId, conta_caixa_id: transacoesCaixa.contaCaixaId },
      inArray(transacoesCaixa.contaCaixaId, lote), row => row.user_id === userId && lote.includes(row.conta_caixa_id));
  }
  const transacoes = await listarDrizzle(db, transacoesCaixa, {
    id: transacoesCaixa.id, user_id: transacoesCaixa.userId, conta_caixa_id: transacoesCaixa.contaCaixaId,
    tipo: transacoesCaixa.tipo, categoria: transacoesCaixa.categoria, valor: transacoesCaixa.valor,
    descricao: transacoesCaixa.descricao, contrato_id: transacoesCaixa.contratoId, parcela_id: transacoesCaixa.parcelaId,
    createdAt: transacoesCaixa.createdAt,
    data_transacao: sql<string>`DATE(${transacoesCaixa.dataTransacao})::text`,
  }, eq(transacoesCaixa.userId, userId), row => row.user_id === userId);
  return { contas, transacoes };
}

/** Livro INTEIRO, inclusive inativas e retirados145: valida antes de recortar.
 * Drizzle exige também fonte RPC145; não há fallback que retire o filtro.
 * A conferência manual permanece separada, sobre o livro REAL imutado. */
export async function lerLivroCaixaOperacional145(db: any, fonte: any, userId: number) {
  const supabase = exigirFonteDashboard(fonte);
  let dados: { contas: any[]; transacoes: any[] };
  if (db) {
    dados = await lerFonteDrizzle(db, userId);
  } else {
    const contas = await listarRest145(supabase, 'contas_caixa', 'id, user_id, nome, tipo, saldo, ativo', q => q.eq('user_id', userId), r => r.user_id === userId);
    const accountIds = contas.map(c => c.id);
    for (let start = 0; start < accountIds.length; start += 100) {
      const batch = accountIds.slice(start, start + 100);
      // SEM filtro owner: detecta vínculo cruzado no livro inteiro antes de valores.
      await listarRest145(supabase, 'transacoes_caixa', 'id, user_id, conta_caixa_id', q => q.in('conta_caixa_id', batch),
        r => r.user_id === userId && batch.includes(r.conta_caixa_id));
    }
    const transacoes = await listarRest145(supabase, 'transacoes_caixa',
      'id, conta_caixa_id, tipo, categoria, descricao, valor, data_transacao, contrato_id, parcela_id, createdAt, user_id', q => q.eq('user_id', userId), r => r.user_id === userId);
    dados = { contas, transacoes };
  }
  const { contas, transacoes } = dados;
  const contasProprias = new Set<number>(contas.map(c => c.id));
  for (const conta of contas) {
    if (typeof conta.ativo !== 'boolean' || typeof conta.nome !== 'string' || typeof conta.tipo !== 'string') revisao();
    decimal(conta.saldo, true);
  }
  for (const t of transacoes) {
    validarMovimento(t, userId, contasProprias);
    if ([t.contrato_id, t.parcela_id].some(v => v !== null && (!Number.isSafeInteger(v) || v <= 0)) ||
      (t.descricao !== null && typeof t.descricao !== 'string') ||
      !Number.isFinite(t.createdAt instanceof Date ? t.createdAt.getTime() : typeof t.createdAt === 'string' ? Date.parse(t.createdAt) : NaN)) revisao();
  }
  const marcadores = await lerMarcadoresExclusoes145(supabase, userId);
  const operacionais = particionarLedgerExcluidos145(transacoes, marcadores).operacionais;
  const conferir145 = async () => {
    if (canonical51(marcadores) !== canonical51(await lerMarcadoresExclusoes145(supabase, userId))) revisao();
  };
  return { contas, transacoes: operacionais, marcadores, conferir145 };
}

/** Somente a projeção operacional muda; saldo-base e livro real não são escritos. */
export async function lerResumoCaixaDashboard(db: any, fonte: any, userId: number, hoje: string) {
  dataRelatorio(hoje);
  const { contas, transacoes, marcadores, conferir145 } = await lerLivroCaixaOperacional145(db, fonte, userId);
  const contratosData = db ? await listarDrizzle(db, contratos,
    { id: contratos.id, user_id: contratos.userId, valor_principal: contratos.valorPrincipal },
    and(eq(contratos.status, 'ativo'), eq(contratos.userId, userId)), row => row.user_id === userId)
    : await listarRest145(fonte, 'contratos', 'id, user_id, valor_principal', q => q.eq('user_id', userId).eq('status', 'ativo'), r => r.user_id === userId);
  for (const c of contratosData) decimal(c.valor_principal);
  const removed = new Set(marcadores.map(t => t.contratoId));
  const removedParcels = [...new Set(marcadores.flatMap(t => t.parcelaIds))];
  for (let start = 0; start < removedParcels.length; start += 100) {
    const batch = removedParcels.slice(start, start + 100);
    const contextual = db ? await listarDrizzle(db, parcelas,
      { id: parcelas.id, user_id: parcelas.userId, contrato_id: parcelas.contratoId },
      and(eq(parcelas.userId, userId), inArray(parcelas.id, batch)), r => r.user_id === userId && batch.includes(r.id))
      : await listarRest145(fonte, 'parcelas', 'id, user_id, contrato_id', q => q.eq('user_id', userId).in('id', batch), r => r.user_id === userId && batch.includes(r.id));
    for (const p of contextual) {
      if (!Number.isSafeInteger(p.contrato_id) || p.contrato_id <= 0) revisao();
      removed.add(p.contrato_id);
    }
  }
  const contratosOperacionais = contratosData.filter(c => !removed.has(c.id));
  const contasProprias = new Set<number>(contas.map(c => c.id));
  const movimentos = new Map<number, MovimentoCaixa[]>();
  const recebidos: string[] = [];
  for (const t of transacoes) {
    const movimento = validarMovimento(t, userId, contasProprias);
    const lote = movimentos.get(t.conta_caixa_id) ?? [];
    lote.push(movimento);
    movimentos.set(t.conta_caixa_id, lote);
    if (t.tipo === "entrada" && t.categoria === "pagamento_parcela" && t.data_transacao === hoje) recebidos.push(decimal(t.valor));
  }
  const saldos: string[] = [];
  for (const conta of contas) {
    if (typeof conta.ativo !== "boolean") revisao();
    if (conta.ativo) saldos.push(calcularSaldoAtualDecimal(decimal(conta.saldo, true), movimentos.get(conta.id) ?? []));
  }
  const result = {
    saldoTotal: totalDecimal(saldos),
    capitalCirculacao: totalDecimal(contratosOperacionais.map(c => decimal(c.valor_principal))),
    recebidoHoje: totalDecimal(recebidos), contratosAtivos: contratosOperacionais.length,
  };
  await conferir145();
  return result;
}
