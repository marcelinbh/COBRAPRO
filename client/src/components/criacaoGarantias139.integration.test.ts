import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as React from 'react';

const h = vi.hoisted(() => ({
  current: null as any, user: { id: 901 } as any, auth: {} as any, queries: {} as Record<string, any>,
  validar: vi.fn(), criarOld: vi.fn(), recOld: vi.fn(), criar139: vi.fn(), rec139: vi.fn(),
  success: vi.fn(), error: vi.fn(), onSuccess: vi.fn(), invalidate: vi.fn(), financialRecovery: vi.fn(), financialResult: vi.fn(),
}));
// Only React's scheduling and I/O boundaries are synthetic. All business functions below
// delegate to production; no routing, intent, validation, recovery or guarantee logic is copied.
vi.mock('react', async original => ({ ...await original<typeof React>(),
  useState: (initial: any) => {
    const f = h.current, i = f.cursor++;
    if (!(i in f.values)) f.values[i] = typeof initial === 'function' ? initial() : initial;
    return [f.values[i], (value: any) => { f.root.writes++; f.values[i] = typeof value === 'function' ? value(f.values[i]) : value; f.root.dirty = true; }];
  },
  useRef: (initial: any) => { const f = h.current, i = f.cursor++; return f.values[i] ?? (f.values[i] = { current: initial }); },
  useId: () => { const f = h.current, i = f.cursor++; return f.values[i] ?? (f.values[i] = `composition139-${f.path.replace(/[^a-z0-9]/gi, '-')}-${i}`); },
  useEffect: (fn: any, deps: any[]) => {
    const f = h.current, i = f.cursor++;
    if (!f.deps[i] || deps.some((value, index) => !Object.is(value, f.deps[i][index]))) {
      f.root.effects.push(() => { f.cleanups[i]?.(); f.cleanups[i] = fn(); }); f.deps[i] = deps;
    }
  },
}));
vi.mock('@/components/ui/button', () => ({ Button: 'button' }));
vi.mock('@/components/ui/input', () => ({ Input: 'input' }));
vi.mock('@/components/ui/label', () => ({ Label: 'label' }));
vi.mock('@/components/ui/textarea', () => ({ Textarea: 'textarea' }));
vi.mock('./ClienteNoEmprestimo125', () => ({ ClienteNoEmprestimo125: 'cliente-inline125' }));
vi.mock('sonner', () => ({ toast: { success: h.success, error: h.error } }));
vi.mock('@trpc/client', () => ({ httpBatchLink: () => ({}), createTRPCProxyClient: () => ({
  emprestimosProspectivos: {},
  emprestimosMultimodal: { validarCriacao: { mutate: h.validar }, criar: { mutate: h.criarOld }, reconciliar: { mutate: h.recOld } },
  garantias139: { criar: { mutate: h.criar139 }, reconciliar: { mutate: h.rec139 } },
}) }));
vi.mock('@/lib/trpc', () => {
  const query = (data: any, extra = {}) => ({ data, isError: false, isLoading: false, isFetching: false, refetch: vi.fn().mockResolvedValue({ data, isError: false }), ...extra });
  const utils = new Proxy({}, { get: () => new Proxy({}, { get: () => ({ invalidate: h.invalidate }) }) });
  return { trpc: {
    auth: { me: { useQuery: () => query(h.user, h.auth) } },
    clientes: { list: { useQuery: () => h.queries.clientes ?? query({ clientes: [{ id: 1, userId: h.user?.id, nome: 'Cliente sintético próprio' }] }) } },
    emprestimosMultimodal: {
      contasParaCadastro: { useQuery: () => h.queries.contas ?? query({ empresaId: h.user?.id, contas: [{ id: 3, nome: 'Conta sintética própria' }] }) },
      disponibilidade: { useQuery: () => h.queries.capacidade ?? query({ disponivel: true, modalidades: ['mensal', 'semanal', 'quinzenal', 'diario', 'tabela_price'] }) },
    },
    useUtils: () => utils,
  } };
});
vi.mock('../../../shared/emprestimosMultimodalCalculo', async original => {
  const real = await original<any>();
  return { ...real,
    normalizarRecuperacaoMultimodal: (...args: any[]) => { h.financialRecovery(...args); return real.normalizarRecuperacaoMultimodal(...args); },
    normalizarResultadoCriacaoMultimodal: (...args: any[]) => { h.financialResult(...args); return real.normalizarResultadoCriacaoMultimodal(...args); },
  };
});

import { canonicalIntent, recoveryRequest } from '../../../shared/financialIntentRecovery';
import { calcularMultimodal, gerarAgendaMultimodal, tipoTaxaMultimodal, validarEntradaCriacaoMultimodal, entradaMultimodalSchema } from '../../../shared/emprestimosMultimodalCalculo';

const uuid = '11111111-1111-4111-8111-111111111111';
const uuidB = '22222222-2222-4222-8222-222222222222';
const key = (owner = 901) => `cobrapro:multimodal:v1:${owner}:criar:novo:nova`;
const bens = () => [
  { descricao: 'Moto original', valorCombinado: '1500.50', observacoes: 'Sem documento' },
  { descricao: 'Relógio original', valorCombinado: null, observacoes: '' },
];
const body = (extra: any = {}) => ({ idempotencyKey: uuid, clienteId: 1, contaCaixaId: 3, modalidade: 'mensal', tipoTaxa: 'mensal', valorPrincipal: '500.00', taxaJuros: '10.00', numeroParcelas: 3, dataInicio: '2026-11-10', dataDesembolso: '2026-11-10', vencimentos: ['2027-01-31', '2027-02-28', '2027-03-31'], multaAtraso: '2.0000', jurosMoraDiario: '0.0330', ...extra });
const withBens = (extra: any = {}) => body({ garantias: bens(), ...extra });
const proof = (request: any, extra: any = {}) => ({ ...request, userId: 901, payloadHash: 'b'.repeat(64), proof: 'uuid_fenced_v1', status: 'not_executed', fenceId: uuidB, result: null, quote: null, ...extra });
// Synthetic DTO only: monetary values come from the unmocked production calculator.
function created(payload: any) {
  const { garantias: _ignored, ...financeiro } = payload;
  const validated = validarEntradaCriacaoMultimodal(financeiro), c = validated.calculo;
  return { success: true, repetida: false, id: 31, operationId: uuidB, parcelasIds: payload.vencimentos.map((_: any, i: number) => i + 2), transacaoCaixaId: '5', valorParcela: c.valorParcela, totalContrato: c.totalContrato, jurosTotal: c.jurosTotal, numeroParcelas: payload.numeroParcelas, dataDesembolso: payload.dataDesembolso, vencimentos: [...payload.vencimentos], status: 'ativo', regra: 'multimodal_v1', modalidade: payload.modalidade, tipoTaxa: payload.tipoTaxa, multaAtraso: validated.multaAtraso, jurosMoraDiario: validated.jurosMoraDiario };
}
function deferred<T = any>() {
  let resolve!: (value: T) => void, reject!: (error: Error) => void;
  const promise = new Promise<T>((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}

let Criar: any, Campos: any, Cliente133: any, generation: any, prepared: boolean;
let instances: MemoryUI[], data: Map<string, string>, storage: any, network: any;
class Frame {
  values: any[] = []; deps: any[] = []; cleanups: any[] = []; cursor = 0;
  constructor(public root: MemoryUI, public path: string) {}
}
class MemoryUI {
  frames = new Map<string, Frame>(); effects: (() => void)[] = [];
  dirty = true; mounted = true; tree: any; writes = 0;
  constructor(public props: any = { onSuccess: h.onSuccess }) { instances.push(this); }
  private invoke(component: any, props: any, path: string) {
    const frame = this.frames.get(path) ?? new Frame(this, path); this.frames.set(path, frame);
    frame.cursor = 0; h.current = frame;
    return this.expand(component(props), `${path}/tree`);
  }
  private expand(node: any, path: string): any {
    if (Array.isArray(node)) return node.map((child, i) => this.expand(child, `${path}/${i}`));
    if (!node || typeof node !== 'object') return node;
    if (node.type === Campos || node.type === Cliente133) return this.invoke(node.type, node.props, `${path}/${node.key ?? node.type.name}`);
    return { type: node.type, props: { ...node.props, children: this.expand(node.props?.children, `${path}/children`) } };
  }
  render() {
    if (!this.mounted) return this;
    let count = 0;
    do {
      this.dirty = false; this.tree = this.invoke(Criar, this.props, 'root');
      this.effects.splice(0).forEach(fn => fn());
      if (++count > 40) throw Error('Loop do harness React');
    } while (this.dirty);
    return this;
  }
  async flush() { for (let i = 0; i < 60; i++) { await Promise.resolve(); if (this.dirty && this.mounted) this.render(); } return this; }
  unmount() { if (!this.mounted) return; this.frames.forEach(f => f.cleanups.forEach(fn => fn?.())); this.mounted = false; this.dirty = false; }
  nodes(type?: any): any[] {
    const found: any[] = [];
    const walk = (node: any) => { if (Array.isArray(node)) return node.forEach(walk); if (!node || typeof node !== 'object') return; if (!type || node.type === type) found.push(node); walk(node.props?.children); };
    walk(this.tree); return found;
  }
  text(node: any = this.tree): string {
    const walk = (value: any): string => value == null || typeof value === 'boolean' ? '' : Array.isArray(value) ? value.map(walk).join(' ') : typeof value === 'object' ? walk(value.props?.children) : String(value);
    return walk(node).replace(/\s+/g, ' ');
  }
  button(fragment: string) { const found = this.nodes('button').find(node => this.text(node).includes(fragment)); if (!found) throw Error(`Botão ausente ${fragment}: ${this.text()}`); return found; }
  field(label: string) {
    const direct = this.nodes().find(node => node.props['aria-label'] === label && ['input', 'select', 'textarea'].includes(node.type));
    if (direct) return direct;
    const linked = this.nodes('label').find(node => this.text(node) === label);
    const field = this.nodes().find(node => linked && node.props.id === linked.props.htmlFor && ['input', 'select', 'textarea'].includes(node.type));
    if (!field) throw Error(`Campo ausente ${label}`); return field;
  }
  change(label: string, value: string) { this.field(label).props.onChange({ target: { value } }); this.render(); }
  async click(fragment: string) {
    const button = this.button(fragment); if (button.props.disabled) throw Error(`Botão desabilitado ${fragment}`);
    const pending = button.props.onClick(); this.render(); await this.flush(); await pending; this.render(); await this.flush();
  }
}
function prepare(g = 0) {
  if (prepared) return;
  generation.prepareGeneration131({ id: 901, dataGeneration131: g, maintenance131: false }, [storage]);
  prepared = true; storage.getItem.mockClear(); storage.setItem.mockClear(); storage.removeItem.mockClear();
}
async function createUI(g = 0) { prepare(g); return new MemoryUI().render().flush(); }
function save(payload: any, confirmacao?: any, owner = 901, physical = key(owner)) {
  data.set(physical, JSON.stringify({ versao: 1, payload, ...(confirmacao === undefined ? {} : { confirmacao }) }));
}
function fill(r: MemoryUI, modalidade: any = 'mensal') {
  r.change('Modalidade e regra de juros', modalidade);
  r.change('Cliente da empresa', '1');
  r.change('Conta própria de desembolso e recebimento', '3');
  r.change('Valor do empréstimo (R$)', '500.00'); r.change('Taxa de juros (%)', '10.00');
  r.change('Número de parcelas', '3'); r.change('Data de início e desembolso', '2026-11-10'); r.change('Primeiro vencimento', '2027-01-31');
}
async function add(r: MemoryUI, descricao = '  Moto nova  ', valor = '1500,50', observacoes = '  Sintética  ') {
  await r.click('Adicionar garantia'); r.change('Descrição do bem (obrigatória)', descricao);
  r.change('Valor combinado (opcional)', valor); r.change('Observações (opcional)', observacoes);
}
function noCreation() { expect(h.validar).not.toHaveBeenCalled(); expect(h.criar139).not.toHaveBeenCalled(); expect(h.criarOld).not.toHaveBeenCalled(); expect(crypto.randomUUID).not.toHaveBeenCalled(); }

beforeEach(async () => {
  vi.resetModules(); vi.resetAllMocks(); vi.stubGlobal('React', React);
  h.user = { id: 901 }; h.auth = {}; h.queries = {}; instances = []; prepared = false; data = new Map();
  storage = {
    get length() { return data.size; }, key: (i: number) => [...data.keys()][i] ?? null,
    getItem: vi.fn((k: string) => data.get(k) ?? null), setItem: vi.fn((k: string, value: string) => data.set(k, value)), removeItem: vi.fn((k: string) => data.delete(k)),
  };
  vi.stubGlobal('sessionStorage', storage); vi.stubGlobal('window', { sessionStorage: storage, location: { href: 'https://example.test/' } });
  vi.stubGlobal('crypto', { randomUUID: vi.fn(() => uuid) });
  network = vi.fn(() => { throw Error('Rede/DB proibidos nesta suite'); }); vi.stubGlobal('fetch', network);
  h.validar.mockImplementation(async payload => { validarEntradaCriacaoMultimodal(payload); return { validada: true }; });
  h.criarOld.mockRejectedValue(Error('timeout old sintético')); h.criar139.mockRejectedValue(Error('timeout139 sintético'));
  h.recOld.mockImplementation(async request => proof(request)); h.rec139.mockImplementation(async request => proof(request)); h.invalidate.mockResolvedValue(undefined);
  ({ EmprestimoMultimodalCriar: Criar } = await import('./EmprestimoMultimodalCriar'));
  ({ GarantiasCampos139: Campos } = await import('./GarantiasCampos139'));
  ({ ClienteEmprestimo133: Cliente133 } = await import('./ClienteEmprestimo133'));
  generation = await import('@/lib/dataGeneration131');
});
afterEach(() => { instances.forEach(r => r.unmount()); expect(network).not.toHaveBeenCalled(); vi.unstubAllGlobals(); });

describe('composição139: APP, hook, campos e cálculo reais', () => {
  it.each(['mensal', 'semanal', 'quinzenal', 'diario', 'tabela_price'])('%s acrescenta bens sem alterar dívida ou payload financeiro da validação', async modalidade => {
    const r = await createUI(); fill(r, modalidade); const preview = r.text(r.nodes().find(n => n.props['aria-label'] === 'Prévia do empréstimo'));
    await add(r); expect(r.text(r.nodes().find(n => n.props['aria-label'] === 'Prévia do empréstimo'))).toBe(preview);
    await r.click('Confirmar cadastro');
    const financeiro = h.validar.mock.calls[0][0], p = h.criar139.mock.calls[0][0];
    expect(financeiro).not.toHaveProperty('garantias'); expect(entradaMultimodalSchema.safeParse(financeiro).success).toBe(true);
    expect(p).toEqual({ ...financeiro, garantias: [{ descricao: 'Moto nova', valorCombinado: '1500.50', observacoes: 'Sintética' }] });
    expect(p.tipoTaxa).toBe(tipoTaxaMultimodal[modalidade as keyof typeof tipoTaxaMultimodal]);
    expect(p.vencimentos).toEqual(gerarAgendaMultimodal('2027-01-31', 3, modalidade as any));
    expect(calcularMultimodal(p.valorPrincipal, p.taxaJuros, p.numeroParcelas, modalidade as any)).toEqual(calcularMultimodal(financeiro.valorPrincipal, financeiro.taxaJuros, financeiro.numeroParcelas, modalidade as any));
    expect(JSON.parse(data.get(key())!).payload).toEqual(p); expect(h.criarOld).not.toHaveBeenCalled(); expect(crypto.randomUUID).toHaveBeenCalledOnce();
  });
  it.each(['sem-bens', 'adicionar-remover'])('financeiro %s mantém old path literal sem array nem chamada139', async mode => {
    const r = await createUI(); fill(r); if (mode === 'adicionar-remover') { await add(r); await r.click('Remover'); }
    h.criarOld.mockImplementation(async payload => created(payload)); await r.click('Confirmar cadastro');
    expect(h.criarOld).toHaveBeenCalledWith(body()); expect(JSON.parse(data.get(key())!).payload).toEqual(body());
    expect(JSON.parse(data.get(key())!).payload).not.toHaveProperty('garantias'); expect(h.criar139).not.toHaveBeenCalled(); expect(h.rec139).not.toHaveBeenCalled();
    expect(r.text()).toContain('Confirmada'); expect(h.onSuccess).toHaveBeenCalledWith(31);
  });
  it.each([['', '1500,50', ''], ['Bem', '1.000,00', ''], ['Bem', '-1', ''], ['Bem', '1,234', ''], ['Bem', '10000000000', ''], ['Bem', '', 'x'.repeat(1001)]])('rascunho inválido %j não cria UUID/validação/criar/fallback', async (descricao, valor, obs) => {
    const r = await createUI(); fill(r); await add(r, descricao, valor, obs); await r.click('Confirmar cadastro'); noCreation();
    expect(data.has(key())).toBe(false); expect(storage.setItem).not.toHaveBeenCalled(); expect(h.error).toHaveBeenCalled();
  });
  it.each([['', null], ['0', '0.00']])('valor opcional %j mantém null distinto de zero', async (valor, expected) => {
    const r = await createUI(); fill(r); await add(r, 'Bem', valor); await r.click('Confirmar cadastro'); expect(h.criar139.mock.calls[0][0].garantias[0].valorCombinado).toBe(expected);
  });
  it.each(['reject', 'incompleta'])('validação financeira %s com bens não persiste/envia nem faz fallback', async mode => {
    const r = await createUI(); fill(r); await add(r);
    if (mode === 'reject') h.validar.mockRejectedValueOnce(Error('validação sintética indisponível'));
    else h.validar.mockResolvedValueOnce({ validada: false });
    await r.click('Confirmar cadastro'); expect(crypto.randomUUID).toHaveBeenCalledOnce(); expect(h.validar).toHaveBeenCalledOnce();
    expect(h.criar139).not.toHaveBeenCalled(); expect(h.criarOld).not.toHaveBeenCalled(); expect(data.has(key())).toBe(false); expect(storage.setItem).not.toHaveBeenCalled();
    expect(r.field('Descrição do bem (obrigatória)').props.value).toBe('  Moto nova  ');
  });
});

describe('journal131: adoção, erro, reload, replay e confirmação', () => {
  it('storage antigo com bens vence draft atual até inválido, sem validar nem gerar outra chave', async () => {
    const r = await createUI(); fill(r); await add(r, '', 'valor inválido'); const original = withBens({ idempotencyKey: uuidB }); save(original);
    await r.click('Confirmar cadastro'); expect(h.criar139).toHaveBeenCalledWith(original); expect(h.validar).not.toHaveBeenCalled(); expect(crypto.randomUUID).not.toHaveBeenCalled();
    expect(JSON.parse(data.get(key())!).payload).toEqual(original); expect(r.text()).toContain('2 garantia(s) preservada(s)'); expect(h.criarOld).not.toHaveBeenCalled();
  });
  it('erro e reload repetem mesmo UUID, array e bytes; confirma sem nova intenção', async () => {
    let r = await createUI(); fill(r); await add(r); await r.click('Confirmar cadastro'); const original = h.criar139.mock.calls[0][0], raw = data.get(key());
    expect(r.text()).not.toContain('Corrigir após'); r.unmount(); r = await createUI();
    await r.click('Conferir/repetir'); expect(data.get(key())).toBe(raw);
    h.criar139.mockImplementation(async payload => created(payload)); await r.click('Conferir/repetir');
    expect(h.criar139.mock.calls.map(([payload]) => payload)).toEqual([original, original, original]); expect(crypto.randomUUID).toHaveBeenCalledOnce(); expect(h.validar).toHaveBeenCalledOnce();
    expect(h.financialResult.mock.calls.at(-1)?.[1]).not.toHaveProperty('garantias'); expect(JSON.parse(data.get(key())!).payload.garantias).toEqual(original.garantias);
    r.unmount(); r = await createUI(); expect(r.text()).toContain('Confirmada'); expect(h.onSuccess).toHaveBeenCalledOnce(); expect(h.criarOld).not.toHaveBeenCalled();
  });
  it('pedido antigo sem array ignora draft novo com garantias, usa old criar e old recovery', async () => {
    const r = await createUI(); fill(r); await add(r); save(body({ idempotencyKey: uuidB }));
    await r.click('Confirmar cadastro'); await r.click('Conferir intenção');
    expect(h.criarOld).toHaveBeenCalledWith(body({ idempotencyKey: uuidB })); expect(h.recOld).toHaveBeenCalledWith(recoveryRequest('multimodal_criar', body({ idempotencyKey: uuidB })));
    expect(h.criar139).not.toHaveBeenCalled(); expect(h.rec139).not.toHaveBeenCalled(); expect(h.validar).not.toHaveBeenCalled(); expect(crypto.randomUUID).not.toHaveBeenCalled();
  });
  it('geração131 mantém prefixo lógico e UUID em namespace físico já existente', async () => {
    prepare(7); const physical = `cobrapro:131:g:7:owner:901:${key()}`; const p = withBens({ idempotencyKey: uuidB }); save(p, undefined, 901, physical);
    const r = await createUI(); await r.click('Conferir/repetir'); expect(h.criar139).toHaveBeenCalledWith(p); expect(data.has(key())).toBe(false); expect(data.has(physical)).toBe(true); expect(crypto.randomUUID).not.toHaveBeenCalled();
    expect(generation.isOperationalKey131(key(), 901)).toBe(true);
  });
  it.each([[[]], [[{ descricao: '', valorCombinado: null, observacoes: '' }]], [[{ descricao: 'Bem', valorCombinado: '1,00', observacoes: '' }]]])('pedido persistido com array inválido %j falha fechado sem old fallback', async garantias => {
    const p = withBens({ garantias }); save(p); const raw = data.get(key()); const r = await createUI();
    expect(r.button('Confirmar cadastro').props.disabled).toBe(true); noCreation(); expect(data.get(key())).toBe(raw); expect(storage.removeItem).not.toHaveBeenCalled();
  });
  it('encerrar confirmado139 só limpa bens após gesto explícito e remoção, sem novo UUID/POST', async () => {
    const p = withBens(); save(p, created(p)); const r = await createUI();
    expect(r.text()).toContain('Confirmada'); expect(r.text()).toContain('2 garantia(s) preservada(s)');
    await r.click('Iniciar outro cadastro'); expect(data.has(key())).toBe(false); expect(r.text()).toContain('Nenhuma garantia adicionada');
    expect(r.nodes('input').filter(n => n.props.required)).toHaveLength(0); expect(r.field('Valor do empréstimo (R$)').props.value).toBe('');
    expect(crypto.randomUUID).not.toHaveBeenCalled(); expect(h.criar139).not.toHaveBeenCalled(); expect(h.criarOld).not.toHaveBeenCalled(); expect(h.rec139).not.toHaveBeenCalled();
  });
});

describe('recovery139: prova completa e normalização financeira em cópia', () => {
  it.each(['not_executed', 'confirmed'])('%s recebe array/hash originais, financeiro stripa somente cópias', async status => {
    const p = withBens(); save(p); const raw = data.get(key()), expectedRequest = recoveryRequest('multimodal_criar', p); let evidence: any;
    h.rec139.mockImplementation(async req => { evidence = proof(req, status === 'confirmed' ? { status, fenceId: null, result: created(p) } : {}); return evidence; });
    const r = await createUI(); await r.click('Conferir intenção');
    expect(h.rec139).toHaveBeenCalledWith(expectedRequest); expect(h.recOld).not.toHaveBeenCalled(); expect(h.validar).not.toHaveBeenCalled();
    const [financialEvidence, owner, financialRequest] = h.financialRecovery.mock.calls[0];
    expect(owner).toBe(901); expect(financialEvidence).not.toBe(evidence); expect(financialEvidence.payload).not.toHaveProperty('garantias'); expect(financialRequest.payload).not.toHaveProperty('garantias');
    expect(financialEvidence.payloadHash).toBe(evidence.payloadHash); expect(evidence.payload.garantias).toEqual(bens()); expect(evidence.payloadHash).toBe('b'.repeat(64));
    expect(h.rec139.mock.calls[0][0]).toEqual(expectedRequest); expect(canonicalIntent(evidence.payload)).toBe(canonicalIntent(expectedRequest.payload));
    if (status === 'confirmed') { expect(JSON.parse(data.get(key())!).payload).toEqual(p); expect(h.onSuccess).toHaveBeenCalledWith(31); }
    else { expect(data.get(key())).toBe(raw); expect(r.text()).toContain('Corrigir após'); await r.click('Corrigir após'); expect(data.has(key())).toBe(false); }
    expect(h.criar139).not.toHaveBeenCalled(); expect(h.criarOld).not.toHaveBeenCalled(); expect(crypto.randomUUID).not.toHaveBeenCalled();
  });
  it('fechar somente após not_executed restaura todos os bens e dados financeiros, sem UUID implícito', async () => {
    const p = withBens(); save(p); const r = await createUI(); await r.click('Conferir intenção'); const oldReplay = r.button('Conferir/repetir').props.onClick;
    await oldReplay(); await r.flush(); expect(h.criar139).not.toHaveBeenCalled();
    await r.click('Corrigir após'); expect(data.has(key())).toBe(false); expect(r.field('Valor do empréstimo (R$)').props.value).toBe('500.00');
    const desc = r.nodes('input').filter(n => n.props.required).map(n => n.props.value);
    const valores = r.nodes('input').filter(n => n.props.placeholder === 'Ex.: 1500,00').map(n => n.props.value);
    expect(desc).toEqual(['Moto original', 'Relógio original']); expect(valores).toEqual(['1500,50', '']);
    expect(r.nodes('textarea').map(n => n.props.value)).toEqual(['Sem documento', '']); expect(crypto.randomUUID).not.toHaveBeenCalled();
    vi.mocked(crypto.randomUUID).mockReturnValueOnce(uuidB); await r.click('Confirmar cadastro'); expect(h.criar139.mock.calls[0][0]).toEqual({ ...p, idempotencyKey: uuidB });
  });
  it.each(['owner', 'uuid', 'array', 'hash', 'fence', 'financial'])('recovery divergente %s não altera journal nem autoriza close', async mode => {
    const p = withBens(); save(p); const raw = data.get(key());
    h.rec139.mockImplementation(async req => proof(req, mode === 'owner' ? { userId: 902 } : mode === 'uuid' ? { idempotencyKey: uuidB } : mode === 'array' ? { payload: { ...req.payload, garantias: [{ ...bens()[0], descricao: 'Bem trocado' }] } } : mode === 'hash' ? { payloadHash: 'invalid' } : mode === 'fence' ? { fenceId: null } : { status: 'confirmed', fenceId: null, result: { ...created(p), totalContrato: '999.00' } }));
    const r = await createUI(); await r.click('Conferir intenção'); expect(data.get(key())).toBe(raw); expect(r.text()).not.toContain('Corrigir após'); expect(h.onSuccess).not.toHaveBeenCalled(); expect(storage.removeItem).not.toHaveBeenCalled();
    expect(h.criarOld).not.toHaveBeenCalled(); expect(h.criar139).not.toHaveBeenCalled();
  });
  it('erro139 de transporte não autoriza correção nem fallback old recovery', async () => {
    save(withBens()); h.rec139.mockRejectedValueOnce(Error('NOT_FOUND sintético')); const r = await createUI(); const raw = data.get(key()); await r.click('Conferir intenção');
    expect(r.text()).not.toContain('Corrigir após'); expect(data.get(key())).toBe(raw); expect(h.recOld).not.toHaveBeenCalled(); expect(h.criarOld).not.toHaveBeenCalled(); expect(storage.removeItem).not.toHaveBeenCalled();
  });
  it('confirmação local parcial é preservada e substituída só pela recovery139 completa', async () => {
    const p = withBens(); save(p, { id: 31 }); const r = await createUI(); expect(r.button('Conferir/repetir').props.disabled).toBe(true);
    h.rec139.mockImplementation(async req => proof(req, { status: 'confirmed', fenceId: null, result: created(p) })); await r.click('Conferir intenção');
    expect(JSON.parse(data.get(key())!).payload).toEqual(p); expect(JSON.parse(data.get(key())!).confirmacao).toEqual(created(p)); expect(h.onSuccess).toHaveBeenCalledOnce(); expect(h.criar139).not.toHaveBeenCalled();
  });
});

describe('fences de storage, owner, duplo clique e lifecycle139', () => {
  it('duplo clique em draft com bens faz uma validação, um UUID e um criar139', async () => {
    const d = deferred(); h.validar.mockReturnValueOnce(d.promise); const r = await createUI(); fill(r); await add(r);
    const send = r.button('Confirmar cadastro').props.onClick, a = send(), b = send(); await r.flush();
    expect(h.validar).toHaveBeenCalledOnce(); expect(crypto.randomUUID).toHaveBeenCalledOnce(); d.resolve({ validada: true }); await Promise.all([a, b]); await r.flush(); expect(h.criar139).toHaveBeenCalledOnce(); expect(h.criarOld).not.toHaveBeenCalled();
  });
  it.each(['quota', 'silencioso'])('storage %s impede criar e handler antigo não gera outra chave', async mode => {
    const r = await createUI(); fill(r); await add(r); storage.setItem.mockImplementation(() => { if (mode === 'quota') throw Error('quota'); });
    const send = r.button('Confirmar cadastro').props.onClick; await send(); await r.flush(); await send(); await r.flush();
    expect(h.criar139).not.toHaveBeenCalled(); expect(h.criarOld).not.toHaveBeenCalled(); expect(crypto.randomUUID).toHaveBeenCalledOnce(); expect(r.button('Conferir/repetir').props.disabled).toBe(true);
  });
  it.each(['removido', 'uuid', 'array', 'confirmacao'])('storage %s após adoção bloqueia replay sem sobrescrever', async mode => {
    const p = withBens(); save(p); const r = await createUI();
    if (mode === 'removido') data.delete(key()); else save(withBens(mode === 'uuid' ? { idempotencyKey: uuidB } : mode === 'array' ? { garantias: [...bens()].reverse() } : {}), mode === 'confirmacao' ? created(p) : undefined);
    const raw = data.get(key()); await r.click('Conferir/repetir'); expect(data.get(key())).toBe(raw); expect(storage.setItem).not.toHaveBeenCalled(); expect(h.criar139).not.toHaveBeenCalled(); expect(h.criarOld).not.toHaveBeenCalled();
  });
  it.each(['criar', 'recovery'])('storage muda durante %s: callback e confirmação/fence tardios não sobrescrevem', async kind => {
    const p = withBens(); save(p); const d = deferred(); (kind === 'criar' ? h.criar139 : h.rec139).mockReturnValueOnce(d.promise);
    const r = await createUI(); const pending = r.click(kind === 'criar' ? 'Conferir/repetir' : 'Conferir intenção'); await r.flush();
    const request = h.rec139.mock.calls[0]?.[0]; save(withBens({ garantias: [...bens()].reverse() })); const raw = data.get(key());
    d.resolve(kind === 'criar' ? created(p) : proof(request)); await pending; expect(data.get(key())).toBe(raw); expect(storage.setItem).not.toHaveBeenCalled(); expect(h.onSuccess).not.toHaveBeenCalled(); expect(r.text()).not.toContain('Corrigir após');
  });
  it('fence not_executed antigo não apaga array substituído', async () => {
    save(withBens()); const r = await createUI(); await r.click('Conferir intenção'); save(withBens({ garantias: [...bens()].reverse() })); const raw = data.get(key());
    await r.click('Corrigir após'); expect(data.get(key())).toBe(raw); expect(storage.removeItem).not.toHaveBeenCalled(); expect(r.nodes('input')).toHaveLength(0);
  });
  it('falha de remoção após not_executed mantém intenção e bens sem draft novo', async () => {
    save(withBens()); const r = await createUI(); await r.click('Conferir intenção'); const raw = data.get(key()); storage.removeItem.mockImplementation(() => {});
    await r.click('Corrigir após'); expect(data.get(key())).toBe(raw); expect(r.nodes('input')).toHaveLength(0); expect(crypto.randomUUID).not.toHaveBeenCalled();
  });
  it.each(['isError', 'isLoading', 'isFetching'])('auth %s não adota bens do owner antigo nem libera envio', async flag => {
    save(withBens()); h.auth = { [flag]: true }; const r = await createUI(); expect(r.text()).not.toContain(uuid); expect(storage.getItem).not.toHaveBeenCalled(); noCreation();
  });
  it('owner B não lê journal A nem conserva rascunho de garantias A', async () => {
    const r = await createUI(); fill(r); await add(r); save(withBens()); storage.getItem.mockClear(); h.user = { id: 902 }; r.render(); await r.flush();
    expect(storage.getItem.mock.calls.every(([k]) => k === key(902))).toBe(true); expect(r.text()).not.toContain(uuid); expect(r.text()).toContain('Nenhuma garantia adicionada'); expect(data.has(key())).toBe(true); noCreation();
  });
  it('bloqueio131 após load impede replay139 e mantém journal/UUID', async () => {
    save(withBens()); const r = await createUI(), raw = data.get(key()); generation.blockGeneration131(); await r.click('Conferir/repetir');
    expect(data.get(key())).toBe(raw); expect(h.criar139).not.toHaveBeenCalled(); expect(h.criarOld).not.toHaveBeenCalled(); expect(crypto.randomUUID).not.toHaveBeenCalled();
  });
  it.each(['validacao', 'criar', 'recovery'])('late A→B→A em %s não escreve/callback/repovoamento de bens', async kind => {
    const p = withBens(), d = deferred(); if (kind !== 'validacao') save(p);
    (kind === 'validacao' ? h.validar : kind === 'criar' ? h.criar139 : h.rec139).mockReturnValueOnce(d.promise);
    const r = await createUI(); if (kind === 'validacao') { fill(r); await add(r); }
    const pending = r.click(kind === 'validacao' ? 'Confirmar cadastro' : kind === 'criar' ? 'Conferir/repetir' : 'Conferir intenção'); await r.flush();
    const request = h.rec139.mock.calls[0]?.[0], raw = data.get(key()); h.user = { id: 902 }; r.render(); h.user = { id: 901 }; r.render(); await r.flush(); const writes = r.writes;
    d.resolve(kind === 'validacao' ? { validada: true } : kind === 'criar' ? created(p) : proof(request, { status: 'confirmed', fenceId: null, result: created(p) })); await pending;
    expect(r.writes).toBe(writes); expect(data.get(key())).toBe(raw); expect(h.onSuccess).not.toHaveBeenCalled(); expect(h.success).not.toHaveBeenCalled(); expect(h.error).not.toHaveBeenCalled();
    if (kind === 'validacao') expect(h.criar139).not.toHaveBeenCalled();
  });
  it.each(['criar', 'recovery'])('handler velho de %s não ressuscita após A→B→A', async kind => {
    save(withBens()); const r = await createUI(); const old = r.button(kind === 'criar' ? 'Conferir/repetir' : 'Conferir intenção').props.onClick;
    h.user = { id: 902 }; r.render(); h.user = { id: 901 }; r.render(); await r.flush(); await old(); await r.flush(); expect(h.criar139).not.toHaveBeenCalled(); expect(h.rec139).not.toHaveBeenCalled(); expect(h.onSuccess).not.toHaveBeenCalled();
  });
  it.each([['validacao', 'resolve'], ['validacao', 'reject'], ['criar', 'resolve'], ['criar', 'reject'], ['recovery', 'resolve'], ['recovery', 'reject']])('%s após unmount %s não escreve estado/storage/toast', async (kind, mode) => {
    const p = withBens(), d = deferred(); if (kind !== 'validacao') save(p);
    (kind === 'validacao' ? h.validar : kind === 'criar' ? h.criar139 : h.rec139).mockReturnValueOnce(d.promise);
    const r = await createUI(); if (kind === 'validacao') { fill(r); await add(r); }
    const pending = r.click(kind === 'validacao' ? 'Confirmar cadastro' : kind === 'criar' ? 'Conferir/repetir' : 'Conferir intenção'); await r.flush();
    const request = h.rec139.mock.calls[0]?.[0], raw = data.get(key()); r.unmount(); const writes = r.writes;
    if (mode === 'reject') d.reject(Error('late sintético')); else d.resolve(kind === 'validacao' ? { validada: true } : kind === 'criar' ? created(p) : proof(request, { status: 'confirmed', fenceId: null, result: created(p) }));
    await pending; expect(r.writes).toBe(writes); expect(data.get(key())).toBe(raw); expect(h.onSuccess).not.toHaveBeenCalled(); expect(h.success).not.toHaveBeenCalled(); expect(h.error).not.toHaveBeenCalled();
    if (kind === 'validacao') expect(h.criar139).not.toHaveBeenCalled();
  });
});
