// CANDIDATO PRIVADO90. Sem router, writes, autorização financeira ou fallback.
import { TRPCError } from '@trpc/server';
import { dataHojeBrasilia } from './businessDate';
import { lerProjecaoListaResidual90, type FonteLeitura51, type LeituraResidual90 } from './obrigacoes51Leitura';
import type { FiltroParcelas51 } from './parcelas51Leitura';
import { canonical51, date51, int32_51 } from '../../shared/obrigacoes51';
import { projetarParcela51, projetarContrato51, type MetadadoParcela51 } from '../../shared/obrigacoes51Projection';
import { AVISO_COBERTURA90, MENSAGEM_INDISPONIVEL90, type ParcelaComprovada90, type ParcelasCobertura90 } from '../../shared/parcelas90Leitura';

type Row = Record<string, any>;
const PAGE = 1000, CAP = 20000;
const COLLECTOR = 'id, user_id, perfil, ativo';
const CONTRACT = 'id, user_id, cliente_id, koletor_id';
const CUSTOMER = 'id, user_id';
const META = 'id, user_id, contrato_id, cliente_id';
const CONTRACT_DETAIL = `${CONTRACT}, modalidade, status, numero_parcelas, taxa_juros, tipo_taxa, valor_principal`;
const CUSTOMER_DETAIL = `${CUSTOMER}, nome, whatsapp, chave_pix`;
const PARCEL_DETAIL = `${META}, numero_parcela, valor_original, valor_pago, valor_juros, valor_multa, saldo_residual, data_vencimento, data_pagamento, status`;
const fail = (): never => { throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Não foi possível confirmar o escopo/estado51 das parcelas; nenhuma cobertura foi publicada.' }); };
const id = (v: unknown): v is number => int32_51.safeParse(v).success;
const date = (v: unknown): v is string => date51.safeParse(v).success;

/** Timestamp ISO do adaptador para timestamptz: segundos, fração opcional de
 * até seis dígitos e Z/offset explícito. Não é DATE civil nem normaliza a string.
 * Calendário gregoriano real, ano 0001..9999; sem rollover, leap second ou 24h. */
function timestamp(v: unknown): v is string {
  if (typeof v !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(?:Z|[+-](\d{2}):(\d{2}))$/.exec(v);
  if (!m || m[0] !== v) return false;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1 || hour > 23 || minute > 59 || second > 59) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= days[month - 1] && (m[7] === undefined || (Number(m[7]) <= 23 && Number(m[8]) <= 59));
}

/** Dados JSON planos e próprios. Nunca invoca getters; colunas e envelope fechados.
 * Todos os campos selecionados devem existir, inclusive os explicitamente null. */
function plain(value: unknown, allowed: readonly string[], required = allowed): Row {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return fail();
  const copy: Row = Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== 'string' || !allowed.includes(key)) return fail();
    const d = Object.getOwnPropertyDescriptor(value, key)!;
    if (!d.enumerable || !('value' in d)) return fail();
    copy[key] = d.value;
  }
  if (required.some(k => !Object.hasOwn(copy, k))) return fail();
  return copy;
}
function arrayData(value: unknown): unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) return fail();
  const ds = Object.getOwnPropertyDescriptors(value), n = Object.getOwnPropertyDescriptor(value, 'length')?.value;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > PAGE || Reflect.ownKeys(ds).length !== n + 1) return fail();
  return Array.from({ length: n }, (_, i) => {
    const d = ds[String(i)];
    if (!d?.enumerable || !('value' in d)) return fail();
    return d.value;
  });
}
/** Sequencial, exact-count, cap exclusivo20k por seleção. Erro/cap/timeout/página
 * curta/contagem mutável nunca vira cobertura parcial. Cópia antes de outro await. */
async function readAll(create: () => any, uid: number, projection: string, valid: (r: Row) => boolean): Promise<Row[]> {
  const out: Row[] = [], seen = new Set<number>();
  const fields = projection.split(',').map(s => s.trim());
  let total: number | undefined;
  for (let page = 0; page < CAP / PAGE; page++) {
    let raw: unknown;
    try { raw = await create().range(page * PAGE, (page + 1) * PAGE - 1); } catch { return fail(); }
    const r = plain(raw, ['data', 'error', 'count', 'status', 'statusText', 'success'], ['data', 'error', 'count']);
    if (r.error !== null || !Number.isSafeInteger(r.count) || r.count < 0 || r.count >= CAP ||
      (Object.hasOwn(r, 'status') && (!Number.isInteger(r.status) || r.status < 200 || r.status >= 300)) ||
      (Object.hasOwn(r, 'statusText') && typeof r.statusText !== 'string') ||
      (Object.hasOwn(r, 'success') && r.success !== true) || (total !== undefined && r.count !== total)) return fail();
    const data = arrayData(r.data);
    if (data.length !== Math.min(PAGE, r.count - out.length)) return fail();
    total = r.count;
    for (const rawRow of data) {
      const row = plain(rawRow, fields);
      // Todas as seleções aqui são escalares; recusa objetos/arrays/undefined/functions.
      if (Object.values(row).some(v => v !== null && !['string', 'number', 'boolean'].includes(typeof v)) ||
        Object.values(row).some(v => typeof v === 'number' && !Number.isFinite(v)) ||
        row.user_id !== uid || !id(row.id) || seen.has(row.id) || !valid(row)) return fail();
      seen.add(row.id); out.push(Object.freeze(row));
    }
    if (out.length === total) return out;
  }
  return fail();
}
function same(a: readonly Row[], b: readonly Row[], fields: string[]): boolean {
  if (a.length !== b.length) return false;
  const byId = new Map(b.map(r => [r.id, r]));
  return a.every(r => { const next = byId.get(r.id); return !!next && fields.every(k => r[k] === next[k]); });
}
const keys = (s: string) => s.split(',').map(k => k.trim());
const meta51 = (rows: readonly Row[]): MetadadoParcela51[] => rows.map(r => ({ id: r.id, user_id: r.user_id, contrato_id: r.contrato_id, cliente_id: r.cliente_id }));
const money = (v: unknown, nullable = false) => v === null ? nullable :
  (typeof v === 'string' && /^(0|[1-9][0-9]{0,12})(?:\.[0-9]{1,2})?$/.test(v)) ||
  (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 9999999999999.99);

/** Cobertura do escopo autorizado PRÉ-filtro. Nenhuma chamada concede permissão
 * de receber/cobrar/editar; fluxos originais permanecem estritos e independentes.
 * Reprovas detectam mudanças observáveis, não snapshot SQL, lock ou ABA. */
export async function listarParcelasCobertura90(
  source: FonteLeitura51 | null | undefined, uid: number, filtro: FiltroParcelas51 = {}, hoje = dataHojeBrasilia(),
): Promise<ParcelasCobertura90> {
  if (!id(uid) || !date(hoje)) return fail();
  // Copiar filtros também antes do primeiro await; sem IDs de escopo do caller.
  const filterCopy = plain(filtro, ['status', 'clienteId', 'contratoId', 'dataInicio', 'dataFim', 'modalidade', 'arquivo'], []);
  // O contrato51 permite undefined próprio: é ausência, mas só DEPOIS de plain
  // fechar chaves/descritores. Null, extras e accessors continuam recusados.
  for (const key of Object.keys(filterCopy)) if (filterCopy[key] === undefined) delete filterCopy[key];
  const f = Object.freeze(filterCopy);
  if (['clienteId', 'contratoId'].some(k => Object.hasOwn(f, k) && !id(f[k])) ||
    ['dataInicio', 'dataFim'].some(k => Object.hasOwn(f, k) && !date(f[k])) ||
    ['status', 'modalidade'].some(k => Object.hasOwn(f, k) && typeof f[k] !== 'string') ||
    (Object.hasOwn(f, 'arquivo') && !['operacional', 'historico', 'todos'].includes(f.arquivo))) return fail();
  if (!source) return fail();
  const db = source;
  const read = (q: () => any, p: string, v: (r: Row) => boolean = () => true) => readAll(q, uid, p, v);
  const collectorQuery = () => db.from('koletores').select(COLLECTOR, { count: 'exact' }).eq('user_id', uid).eq('ativo', true).order('id');
  const collectorValid = (r: Row) => r.ativo === true && ['koletor', 'admin', 'gerente'].includes(r.perfil);
  const collectors = await read(collectorQuery, COLLECTOR, collectorValid);
  if (collectors.length > 1) return fail();
  const collectorId = collectors[0]?.perfil === 'koletor' ? collectors[0].id : null;
  const contractQuery = (projection: string, ids?: number[]) => {
    let q = db.from('contratos').select(projection, { count: 'exact' }).eq('user_id', uid);
    if (collectorId !== null) q = q.eq('koletor_id', collectorId);
    if (ids) q = q.in('id', [...ids]);
    return q.order('id');
  };
  const contractValid = (r: Row) => id(r.cliente_id) && (r.koletor_id === null || id(r.koletor_id)) && (collectorId === null || r.koletor_id === collectorId);
  // Não aplicar contratoId, clienteId, status, modalidade, data ou arquivo aqui.
  const contracts = await read(() => contractQuery(CONTRACT), CONTRACT, contractValid);
  const contractIds = contracts.map(c => c.id), byContract = new Map(contracts.map(c => [c.id, c]));
  const customerIds = [...new Set(contracts.map(c => c.cliente_id))], customerSet = new Set(customerIds);
  const customerQuery = (projection: string, ids: number[]) => db.from('clientes').select(projection, { count: 'exact' }).eq('user_id', uid).in('id', [...ids]).order('id');
  const customers = customerIds.length ? await read(() => customerQuery(CUSTOMER, customerIds), CUSTOMER, r => customerSet.has(r.id)) : [];
  if (customers.length !== customerIds.length) return fail();
  const metadataRead = (ids: number[]) => {
    const allowed = new Set(ids);
    // SEM owner filter: TODAS filhas dos pais autorizados. Foreign é GLOBAL fatal.
    return read(() => db.from('parcelas').select(META, { count: 'exact' }).in('contrato_id', [...ids]).order('id'), META,
      r => allowed.has(r.contrato_id) && byContract.has(r.contrato_id) && r.cliente_id === byContract.get(r.contrato_id)!.cliente_id);
  };
  const metadata = contractIds.length ? await metadataRead(contractIds) : [];
  const groups = new Map<number, Row[]>();
  for (const cid of contractIds) groups.set(cid, metadata.filter(p => p.contrato_id === cid));
  const proof = (cid: number) => lerProjecaoListaResidual90(db, uid, cid, meta51(groups.get(cid)!), async () => {
    const reviewed = await metadataRead([cid]);
    if (!same(groups.get(cid)!, reviewed, keys(META))) return fail();
    return meta51(reviewed);
  });
  // Snapshots escalares próprios de TODO o escopo, inclusive A, antes de RPC.
  const reviewGlobal = async () => {
    const c = await read(collectorQuery, COLLECTOR, collectorValid);
    const p = await read(() => contractQuery(CONTRACT), CONTRACT, contractValid);
    const u = customerIds.length ? await read(() => customerQuery(CUSTOMER, customerIds), CUSTOMER, r => customerSet.has(r.id)) : [];
    const m = contractIds.length ? await metadataRead(contractIds) : [];
    if (!same(collectors, c, keys(COLLECTOR)) || !same(contracts, p, keys(CONTRACT)) ||
      !same(customers, u, keys(CUSTOMER)) || !same(metadata, m, keys(META))) return fail();
  };
  const states = new Map<number, LeituraResidual90>();
  for (const cid of contractIds) states.set(cid, await proof(cid));
  await reviewGlobal();
  const safeIds = contractIds.filter(cid => states.get(cid)!.kind === 'validated'), safeSet = new Set(safeIds);
  const safeCustomerIds = [...new Set(safeIds.map(cid => byContract.get(cid)!.cliente_id))], safeCustomers = new Set(safeCustomerIds);
  const details = safeIds.length ? await read(() => contractQuery(CONTRACT_DETAIL, safeIds), CONTRACT_DETAIL,
    r => safeSet.has(r.id) && contractValid(r) && typeof r.status === 'string' && typeof r.modalidade === 'string' &&
      Number.isInteger(r.numero_parcelas) && r.numero_parcelas >= 0 && money(r.valor_principal) && money(r.taxa_juros, true) && (r.tipo_taxa === null || typeof r.tipo_taxa === 'string')) : [];
  if (!same(contracts.filter(c => safeSet.has(c.id)), details, keys(CONTRACT))) return fail();
  const names = safeCustomerIds.length ? await read(() => customerQuery(CUSTOMER_DETAIL, safeCustomerIds), CUSTOMER_DETAIL,
    r => safeCustomers.has(r.id) && typeof r.nome === 'string' && (r.whatsapp === null || typeof r.whatsapp === 'string') && (r.chave_pix === null || typeof r.chave_pix === 'string')) : [];
  if (names.length !== safeCustomerIds.length) return fail();
  const safeMeta = metadata.filter(p => safeSet.has(p.contrato_id)), byMeta = new Map(safeMeta.map(p => [p.id, p]));
  // Sem status/data/archive/id filters: TODAS irmãs B; bijeção física obrigatória.
  const parcels = safeIds.length ? await read(() => db.from('parcelas').select(PARCEL_DETAIL, { count: 'exact' }).eq('user_id', uid).in('contrato_id', [...safeIds]).order('data_vencimento').order('id'), PARCEL_DETAIL,
    r => { const m = byMeta.get(r.id); return !!m && r.contrato_id === m.contrato_id && r.cliente_id === m.cliente_id &&
      Number.isInteger(r.numero_parcela) && r.numero_parcela > 0 && typeof r.status === 'string' && date(r.data_vencimento) &&
      (r.data_pagamento === null || timestamp(r.data_pagamento)) && ['valor_original', 'valor_pago', 'valor_juros', 'valor_multa', 'saldo_residual'].every(k => money(r[k], k !== 'valor_original')); }) : [];
  if (!same(safeMeta, parcels, keys(META))) return fail();
  const byCustomer = new Map(names.map(c => [c.id, c]));
  const result: ParcelaComprovada90[] = [];
  for (const c of details) {
    const state = states.get(c.id)!;
    if (state.kind !== 'validated') return fail();
    const ps = parcels.filter(p => p.contrato_id === c.id), customer = byCustomer.get(c.cliente_id)!;
    const contract = projetarContrato51(c.status, state.projection);
    for (const raw of ps) {
      // Helpers REAIS51; não inferir saldo por REST nem adotar dívida A.
      const p = projetarParcela51(raw as Row & { id: number; status: string; data_vencimento: string }, state.projection, hoje);
      result.push({ id: p.id, contratoId: c.id, clienteId: c.cliente_id,
        clienteNome: customer.nome, clienteWhatsapp: customer.whatsapp ?? null, clienteChavePix: customer.chave_pix ?? null,
        numeroParcela: p.numero_parcela, valorOriginal: p.valor_original, valorPago: p.valor_pago,
        valorJuros: p.valor_juros, valorMulta: p.valor_multa, saldoResidual: p.saldo_residual,
        dataVencimento: p.data_vencimento, dataPagamento: p.data_pagamento,
        status: p.status, statusFinanceiroOriginal: p.statusFinanceiroOriginal, statusObrigacao: p.statusObrigacao,
        obrigacaoAtual: p.obrigacaoAtual, componenteAdicional: p.componenteAdicional, arquivada: p.arquivada,
        contratoStatus: contract.status, contratoStatusFinanceiroOriginal: c.status, contratoArquivado: state.projection.arquivado,
        modalidade: c.modalidade, numeroParcelas: ps.length, totalParcelas: ps.length, taxaJuros: c.taxa_juros,
        tipoTaxa: c.tipo_taxa, valorPrincipal: c.valor_principal });
    }
  }
  // Reprova depois dos dados sensíveis, incluindo a recusa A; mudança nunca degrada B.
  for (const cid of contractIds) if (canonical51(await proof(cid)) !== canonical51(states.get(cid))) return fail();
  await reviewGlobal();
  // As projeções51 não contêm os campos REST de apresentação (p.ex. valorPago).
  // Não inventar igualdade saldo/original: exigir estabilidade física observável.
  if (safeIds.length) {
    const d = await read(() => contractQuery(CONTRACT_DETAIL, safeIds), CONTRACT_DETAIL, r => safeSet.has(r.id) && contractValid(r));
    const n = await read(() => customerQuery(CUSTOMER_DETAIL, safeCustomerIds), CUSTOMER_DETAIL, r => safeCustomers.has(r.id));
    const p = await read(() => db.from('parcelas').select(PARCEL_DETAIL, { count: 'exact' }).eq('user_id', uid).in('contrato_id', [...safeIds]).order('data_vencimento').order('id'), PARCEL_DETAIL, r => byMeta.has(r.id));
    if (!same(details, d, keys(CONTRACT_DETAIL)) || !same(names, n, keys(CUSTOMER_DETAIL)) || !same(parcels, p, keys(PARCEL_DETAIL))) return fail();
  }
  // Provas em ambos os lados da reconferência GLOBAL (também todos recusados).
  for (const cid of contractIds) if (canonical51(await proof(cid)) !== canonical51(states.get(cid))) return fail();
  await reviewGlobal();
  const archive = f.arquivo ?? 'operacional';
  const rows = result.filter(p => (archive === 'todos' || (archive === 'historico' ? p.arquivada : !p.arquivada)) &&
    (!f.status || p.status === f.status) && (!f.clienteId || p.clienteId === f.clienteId) &&
    (!f.contratoId || p.contratoId === f.contratoId) && (!f.modalidade || p.modalidade === f.modalidade) &&
    (!f.dataInicio || p.dataVencimento >= f.dataInicio) && (!f.dataFim || p.dataVencimento <= f.dataFim))
    .sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento) || a.id - b.id);
  const unavailableContracts = contractIds.filter(cid => !safeSet.has(cid)).map(contratoId => ({
    contratoId, reason: 'residual_parcial_ambiguo51' as const, message: MENSAGEM_INDISPONIVEL90,
  } as const));
  const complete = unavailableContracts.length === 0;
  // Extensão91: somente B e somente IDs escalares do snapshot próprio reconferido.
  // Não consulta novamente, não filtra por rows e não atribui cobrador a A.
  const validatedContractCollectors = safeIds.map(contratoId => ({
    contratoId, koletorId: byContract.get(contratoId)!.koletor_id as number | null,
  }));
  return { version: 'parcelas_read_coverage90_v1', userId: uid, dataReferencia: hoje, rows, unavailableContracts,
    validatedContractCollectors,
    coverage: { scopedContracts: contracts.length, validatedContracts: safeIds.length, unavailableContracts: unavailableContracts.length,
      scopedParcelas: metadata.length, validatedParcelas: safeMeta.length, returnedParcelas: rows.length,
      complete, filterMembership: complete ? 'known' : 'unknown' },
    totals: { scope: 'carteira_autorizada', state: complete ? 'not_calculated' : 'unknown', global: null },
    warning: complete ? null : AVISO_COBERTURA90 };
}
