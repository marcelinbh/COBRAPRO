import { TRPCError } from '@trpc/server';
import { canonical51, int32_51 } from '../../shared/obrigacoes51';
import { abertoCentavosRelatorio, adicionarDiasRelatorio, centavosRelatorio, hojeRelatorio, reaisRelatorio, somarCentavosRelatorio } from '../../shared/reporting';
import { comProjecaoFinancialReporting145, listarFinancialReporting } from '../financialReporting';
import { diferencaDiasData } from './businessDate';
import { lerMarcadoresExclusoes145 } from './emprestimosExcluidos145';
import { readDataGeneration131 } from './dataGeneration131';
import type { Fonte145 } from './relatorios145Fontes';

const SEMANTICA145 = 'Projeção operacional145; livro REAL preservado. Saldo vencido é obrigação residual efetiva51 por data civil de Brasília, sem estimativa de encargos nem nova soma da multa.';
const falhar = (): never => { throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Fonte completa ou vínculos não confirmados; leitura operacional145 indisponível.' }); };
const soma = (xs: { valor: unknown }[]) => reaisRelatorio(somarCentavosRelatorio(xs.map(x => centavosRelatorio(x.valor))));

/** Todos os vínculos, inclusive retirados, são validados; cliente não é excluído
 * do cadastro porque um de seus contratos saiu da operação. */
async function base145(fonte: Fonte145, uid: number) {
  const [contratos, clientes] = await Promise.all([
    listarFinancialReporting(fonte, 'contratos', 'id, user_id, cliente_id, status', uid),
    listarFinancialReporting(fonte, 'clientes', 'id, user_id, nome, whatsapp, telefone', uid),
  ]);
  const cm = new Map(clientes.map(c => [c.id, c]));
  for (const c of clientes) if (typeof c.nome !== 'string' || !c.nome.trim() ||
    [c.whatsapp, c.telefone].some(v => v !== null && typeof v !== 'string')) falhar();
  for (const c of contratos) if (!cm.has(c.cliente_id) || !['ativo', 'quitado', 'inadimplente', 'cancelado'].includes(c.status)) falhar();
  return { contratos, clientes, cm, ct: new Map(contratos.map(c => [c.id, c])) };
}
function conferirParcelas145(parcelas: readonly { contratoId: number; clienteId: number }[], b: Awaited<ReturnType<typeof base145>>) {
  for (const p of parcelas) if (!b.cm.has(p.clienteId) || b.ct.get(p.contratoId)?.cliente_id !== p.clienteId) falhar();
}

export async function lerRecebimentosLegados145(fonte: Fonte145 | null, uid: number, periodo: 'hoje' | 'semana' | 'mes' | 'todos', hoje = hojeRelatorio()) {
  return comProjecaoFinancialReporting145(fonte, uid, hoje, async p => {
    const contas = await listarFinancialReporting(fonte, 'contas_caixa', 'id, user_id, nome', uid);
    if (contas.some(c => typeof c.nome !== 'string' || !c.nome.trim())) falhar();
    const cm = new Map(contas.map(c => [c.id, c.nome]));
    const inicio = periodo === 'hoje' ? hoje : periodo === 'semana' ? adicionarDiasRelatorio(hoje, -7) : periodo === 'mes' ? `${hoje.slice(0, 7)}-01` : null;
    const selecionados = p.movimentos.filter(m => m.tipo === 'entrada' && ['pagamento_parcela', 'pagamento_juros', 'pagamento_total'].includes(m.categoria) && (!inicio || m.data_transacao >= inicio));
    selecionados.sort((a, b) => b.data_transacao.localeCompare(a.data_transacao) || b.id - a.id);
    if (selecionados.some(m => !cm.has(m.conta_caixa_id))) falhar();
    // Descrição é metadado adicional, não outra fonte de valor nem embed de conta.
    const descricoes = await listarFinancialReporting(fonte, 'transacoes_caixa', 'id, user_id, descricao', uid);
    const dm = new Map(descricoes.map(m => [m.id, m.descricao]));
    if (selecionados.some(m => !dm.has(m.id) || (dm.get(m.id) !== null && typeof dm.get(m.id) !== 'string'))) falhar();
    const recebimentos = selecionados.map(m => ({ id: m.id, descricao: dm.get(m.id) ?? 'Pagamento', valor: reaisRelatorio(centavosRelatorio(m.valor)), dataTransacao: m.data_transacao, categoria: m.categoria, contaNome: cm.get(m.conta_caixa_id)! }));
    // Sem cap visual: lista e totais cobrem toda a seleção já paginada/validada.
    return { recebimentos, total: recebimentos.length, totalValor: soma(selecionados), completo: true as const, semantica145: SEMANTICA145 };
  });
}

export async function lerResumoGeralLegado145(fonte: Fonte145 | null, uid: number, hoje = hojeRelatorio()) {
  return comProjecaoFinancialReporting145(fonte, uid, hoje, async p => {
    const b = await base145(fonte!, uid); conferirParcelas145(p.parcelas, b);
    const contratos = b.contratos.filter(c => !p.contratosRetirados.has(c.id));
    const vencidas = p.parcelas.filter(x => x.dataVencimento < hoje && abertoCentavosRelatorio(x) > 0);
    return { totalContratos: contratos.length, contratosAtivos: contratos.filter(c => c.status === 'ativo').length, totalClientes: b.clientes.length,
      totalRecebido: soma(p.movimentos.filter(m => m.tipo === 'entrada')),
      totalLiberado: soma(p.movimentos.filter(m => m.tipo === 'saida' && m.categoria === 'emprestimo_liberado')),
      totalInadimplente: reaisRelatorio(somarCentavosRelatorio(vencidas.map(abertoCentavosRelatorio))), qtdInadimplentes: vencidas.length,
      completo: true as const, semantica145: `${SEMANTICA145} totalRecebido mantém todas as entradas operacionais; totalClientes mantém o cadastro próprio inteiro; qtdInadimplentes conta parcelas vencidas, não clientes.` };
  });
}

export async function lerInadimplentesLegados145(fonte: Fonte145 | null, uid: number, input?: { diasMinimos?: number; ordenarPor?: 'valor' | 'dias' | 'nome' }, hoje = hojeRelatorio()) {
  const minimo = input?.diasMinimos ?? 1;
  if (!Number.isFinite(minimo) || minimo < 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Dias mínimos inválidos.' });
  return comProjecaoFinancialReporting145(fonte, uid, hoje, async p => {
    const b = await base145(fonte!, uid); conferirParcelas145(p.parcelas, b);
    type Parcela = { id: number; contratoId: number; numeroParcela: number; valorOriginal: number; valorMulta: number; totalParcela: number; dataVencimento: string; diasAtraso: number; saldoEfetivo51: number; semantica145: string };
    type Grupo = { clienteId: number; clienteNome: string; clienteWhatsapp: string | null; clienteTelefone: string | null; parcelas: Parcela[]; totalDevido: number; maiorDiasAtraso: number; semantica145: string };
    const grupos = new Map<number, Grupo>();
    const totais = new Map<number, number[]>();
    for (const x of p.parcelas) {
      const saldo = abertoCentavosRelatorio(x), dias = Math.max(0, diferencaDiasData(x.dataVencimento, hoje));
      if (saldo <= 0 || x.dataVencimento >= hoje || dias < minimo) continue;
      const c = b.cm.get(x.clienteId)!;
      if (!Number.isSafeInteger(x.numeroParcela) || x.numeroParcela <= 0) falhar();
      const g: Grupo = grupos.get(x.clienteId) ?? { clienteId: x.clienteId, clienteNome: c.nome, clienteWhatsapp: c.whatsapp, clienteTelefone: c.telefone, parcelas: [], totalDevido: 0, maiorDiasAtraso: 0, semantica145: SEMANTICA145 };
      // Original e multa são campos registrados informativos, NÃO componentes do
      // saldo residual51 e NÃO somados entre si para construir totalParcela.
      g.parcelas.push({ id: x.id, contratoId: x.contratoId, numeroParcela: x.numeroParcela, valorOriginal: reaisRelatorio(centavosRelatorio(x.valorOriginal ?? x.valor)), valorMulta: reaisRelatorio(centavosRelatorio(x.valorMulta)), totalParcela: reaisRelatorio(saldo), saldoEfetivo51: reaisRelatorio(saldo), dataVencimento: x.dataVencimento, diasAtraso: dias, semantica145: SEMANTICA145 });
      g.maiorDiasAtraso = Math.max(g.maiorDiasAtraso, dias); grupos.set(x.clienteId, g);
      totais.set(x.clienteId, [...(totais.get(x.clienteId) ?? []), saldo]);
    }
    const result = [...grupos.values()];
    for (const g of result) { g.totalDevido = reaisRelatorio(somarCentavosRelatorio(totais.get(g.clienteId)!)); g.parcelas.sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento) || a.id - b.id); }
    const ordem = input?.ordenarPor ?? 'dias';
    return result.sort((a, b) => (ordem === 'valor' ? b.totalDevido - a.totalDevido : ordem === 'nome' ? a.clienteNome.localeCompare(b.clienteNome) : b.maiorDiasAtraso - a.maiorDiasAtraso) || a.clienteId - b.clienteId);
  });
}

const META_PARCELA = 'id, user_id, contrato_id, cliente_id';
/** Sem owner na consulta de metadados de filhos: um filho estrangeiro invalida
 * o pai próprio, em vez de desaparecer silenciosamente pelo filtro de tenant. */
async function metadadosParcelas145(fonte: Fonte145, uid: number, ids: number[]) {
  const rows: any[] = [], seen = new Set<number>();
  for (let start = 0; start < ids.length; start += 200) {
    const batch = ids.slice(start, start + 200); let total: number | undefined, collected = 0;
    for (let page = 0; page < 200; page++) {
      const r = await fonte.from('parcelas').select(META_PARCELA, { count: 'exact' }).in('contrato_id', batch).order('id').range(page * 500, page * 500 + 499);
      if (!r || r.error !== null || !Array.isArray(r.data) || !Number.isSafeInteger(r.count) || r.count < 0 ||
        (r.status !== undefined && (!Number.isInteger(r.status) || r.status < 200 || r.status >= 300)) ||
        (total !== undefined && r.count !== total) || r.data.length !== Math.min(500, r.count - collected)) falhar();
      total = r.count;
      for (const x of r.data) { if (!int32_51.safeParse(x.id).success || seen.has(x.id) || x.user_id !== uid || !batch.includes(x.contrato_id) || !int32_51.safeParse(x.cliente_id).success) falhar(); seen.add(x.id); rows.push(x); }
      collected += r.data.length;
      if (collected === total) break;
      if (page === 199) falhar();
    }
  }
  return rows;
}

/** Apenas geração de URL, não envio/fila. Gate ANTES de nomes/dinheiro; lote
 * com qualquer alvo retirado/indisponível é recusado inteiro, sem URL parcial. */
export async function prepararWhatsappManual145(fonte: Fonte145 | null, uid: number, alvo: { contratoIds: number[] } | { parcelaId: number }) {
  if (!fonte || !int32_51.safeParse(uid).success) falhar();
  const f = fonte!;
  const generation = await readDataGeneration131(async () => f as any);
  if (generation.maintenance) falhar();
  const markers = await lerMarcadoresExclusoes145(f, uid, undefined, generation.generation);
  const parcelaAlvo = 'parcelaId' in alvo ? int32_51.parse(alvo.parcelaId) : null;
  const resolver = async () => parcelaAlvo === null ? [] : listarFinancialReporting(f, 'parcelas', META_PARCELA, uid, q => q.eq('id', parcelaAlvo));
  const resolvida = await resolver();
  if (parcelaAlvo !== null && (resolvida.length !== 1 || resolvida[0].id !== parcelaAlvo)) falhar();
  const ids = 'contratoIds' in alvo ? alvo.contratoIds.map(cid => int32_51.parse(cid)) : [int32_51.parse(resolvida[0].contrato_id)];
  if (ids.length !== new Set(ids).size) falhar();
  const ler = async () => {
    const contratos: any[] = [];
    for (let n = 0; n < ids.length; n += 200) contratos.push(...await listarFinancialReporting(f, 'contratos', 'id, user_id, cliente_id', uid, q => q.in('id', ids.slice(n, n + 200))));
    if (contratos.length !== ids.length || contratos.some(c => !ids.includes(c.id) || !int32_51.safeParse(c.cliente_id).success)) falhar();
    const clientes: any[] = [], cids = [...new Set(contratos.map(c => c.cliente_id))];
    for (let n = 0; n < cids.length; n += 200) clientes.push(...await listarFinancialReporting(f, 'clientes', 'id, user_id', uid, q => q.in('id', cids.slice(n, n + 200))));
    if (clientes.length !== cids.length || clientes.some(c => !cids.includes(c.id))) falhar();
    const parcelas = await metadadosParcelas145(f, uid, ids), cm = new Map(contratos.map(c => [c.id, c]));
    if (parcelas.some(p => cm.get(p.contrato_id)?.cliente_id !== p.cliente_id)) falhar();
    if (parcelaAlvo !== null && !parcelas.some(p => p.id === parcelaAlvo && canonical51(p) === canonical51(resolvida[0]))) falhar();
    return { contratos, clientes, parcelas };
  };
  const meta = await ler(), retirados = new Set(markers.map(m => m.contratoId)), parcelasRetiradas = new Set(markers.flatMap(m => m.parcelaIds));
  if (ids.some(cid => retirados.has(cid)) || meta.parcelas.some(p => parcelasRetiradas.has(p.id))) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Contrato excluído da operação; nenhuma URL de cobrança foi gerada.' });
  return { contratos: new Map(meta.contratos.map(c => [c.id, c])),
    lerClientes: async () => {
      const out = new Map<number, any>();
      for (const c of meta.clientes) {
        const rows = await listarFinancialReporting(f, 'clientes', 'id, user_id, nome, whatsapp, telefone, chave_pix', uid, q => q.eq('id', c.id));
        if (rows.length !== 1 || rows[0].id !== c.id || typeof rows[0].nome !== 'string' || [rows[0].whatsapp, rows[0].telefone, rows[0].chave_pix].some(v => v !== null && typeof v !== 'string')) falhar();
        out.set(c.id, rows[0]);
      }
      return out;
    },
    conferir145: async () => {
      if (canonical51(meta) !== canonical51(await ler()) || canonical51(resolvida) !== canonical51(await resolver())) falhar();
      const atual = await readDataGeneration131(async () => f as any);
      if (atual.maintenance || atual.generation !== generation.generation || canonical51(markers) !== canonical51(await lerMarcadoresExclusoes145(f, uid, undefined, atual.generation))) falhar();
    } };
}
