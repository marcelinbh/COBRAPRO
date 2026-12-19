// Autoria153: NÃO EXECUTADO. O pai qualifica explicitamente estes arquivos.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash, webcrypto } from 'node:crypto';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import { scope151, dados151 } from '@shared/leads151';
import { pedido153, prepararInput153, confirmarInput153, resultadoInput153, historicoInput153, serializarPedido153,
  type Resultado153, type Preparacao153,
} from '@shared/leadsEvolution153';
import { hashPedidoUI153, validarPreparoUI153, validarResultadoUI153, validarLeituraUI153, validarHistoricoUI153, delegarController153 } from './contracts153';
import type { LeadsController151 } from '@/components/leads151/useLeads151';

const scope = scope151.parse({ ownerId: 41, generation: 7, sessionScope: 'a'.repeat(64) });
const LEAD = '10000000-0000-4000-8000-000000000001', REQUEST = '20000000-0000-4000-8000-000000000001', PREP = '30000000-0000-4000-8000-000000000001';
const input = prepararInput153.parse({ ...scope, requestId: REQUEST, pedido: { leadId: LEAD, versaoEsperada: 1, texto: '  Texto manual\nlinha 2  ' } });
const hash = createHash('sha256').update(serializarPedido153(scope, input.pedido), 'utf8').digest('hex');
const base = { ...scope, versao: 'leads_evolution153_v1' as const, requestId: REQUEST, pedidoHash: hash, leadId: LEAD };
const preview: Preparacao153 = { ...base, versaoEsperada: 1, preparoId: PREP, destinoMascarado: '+55 •••••• 1234', expiraEm: '2099-12-18T18:00:00.000000Z', estado: 'preparado', motivo: null };
const result: Resultado153 = { ...base, preparoId: PREP, messageId: 'provider-own-id', instante: '2026-12-18T18:00:00.000000Z', estado: 'aceito_evolution', motivo: null };
const source = (name: string) => readFileSync(fileURLToPath(new URL(name, import.meta.url)), 'utf8');
function ast(name: string) { return ts.createSourceFile(name, source(name), ts.ScriptTarget.Latest, true, name.endsWith('tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS); }
function walk(node: ts.Node, visit: (node: ts.Node) => void) { visit(node); ts.forEachChild(node, child => walk(child, visit)); }

describe('CONTRACT153 · um contrato nominal e igualdade exata', () => {
  it('payload flat, texto trim seguro/max antes trim, sem destino/telefone/objeto scope', () => {
    expect(input.pedido.texto).toBe('Texto manual\nlinha 2');
    for (const extra of [{ phone: '11999999999' }, { destino: '11999999999' }, { scope }, { versao: 'leads_evolution153_v1' }]) expect(prepararInput153.safeParse({ ...input, ...extra }).success).toBe(false);
    expect(pedido153.safeParse({ ...input.pedido, telefone: '122' }).success).toBe(false);
    for (const texto of ['', '   ', '\u0000', ' '.repeat(4001), 'x'.repeat(4001)]) expect(pedido153.safeParse({ ...input.pedido, texto }).success).toBe(false);
    expect(confirmarInput153.safeParse({ ...input, preparoId: PREP, confirmado: false }).success).toBe(false);
    expect(confirmarInput153.parse({ ...input, preparoId: PREP, confirmado: true }).pedido).toEqual(input.pedido);
    expect(resultadoInput153.parse(input)).toEqual(input);
    expect(historicoInput153.safeParse({ ...scope, leadId: LEAD, cursor: null, limite: 24 }).success).toBe(false);
  });
  it('hash UTF8 LF canônico, requestId e sessão excluídos; WebCrypto só em ação', async () => {
    vi.stubGlobal('crypto', webcrypto);
    try {
      expect(serializarPedido153(scope, input.pedido)).toBe(['leads_evolution153_v1', '41', '7', LEAD, '1', 'Texto manual\nlinha 2'].join('\n'));
      expect(await hashPedidoUI153(input)).toBe(hash);
      expect(await hashPedidoUI153({ ...input, requestId: PREP, sessionScope: 'b'.repeat(64) })).toBe(hash);
      expect(await hashPedidoUI153({ ...input, pedido: { ...input.pedido, texto: 'Outro' } })).not.toBe(hash);
    } finally { vi.unstubAllGlobals(); }
  });
  it('preview/status/history strict recusam ownerB, geração, sessão, lead, request, hash e PII extras', () => {
    expect(validarPreparoUI153(preview, input, hash)).toEqual(preview);
    expect(validarResultadoUI153(result, input, hash, scope, PREP)).toEqual(result);
    for (const patch of [{ ownerId: 42 }, { generation: 8 }, { sessionScope: 'b'.repeat(64) }, { requestId: PREP }, { leadId: PREP }, { pedidoHash: 'b'.repeat(64) }, { phone: '11999999999' }, { texto: 'snapshot' }, { envelope: 'leads_evolution153_v1' }]) {
      expect(() => validarPreparoUI153({ ...preview, ...patch }, input, hash)).toThrow();
      expect(() => validarResultadoUI153({ ...result, ...patch }, input, hash, scope)).toThrow();
    }
    expect(() => validarPreparoUI153({ ...preview, versaoEsperada: 2 }, input, hash)).toThrow();
    expect(() => validarResultadoUI153({ ...result, messageId: null }, input, hash, scope)).toThrow();
    expect(() => validarResultadoUI153({ ...result, preparoId: REQUEST }, input, hash, scope, PREP)).toThrow();
    expect(validarLeituraUI153({ ...base, estado: 'ausente', resultado: null }, input, hash, scope).estado).toBe('ausente');
    expect(() => validarLeituraUI153({ ...base, estado: 'presente', resultado: null }, input, hash, scope)).toThrow();
    const page = { ...scope, versao: base.versao, leadId: LEAD, itens: [result], proximoCursor: null };
    expect(validarHistoricoUI153(page, scope, LEAD).itens).toHaveLength(1);
    expect(() => validarHistoricoUI153({ ...page, itens: [result, result] }, scope, LEAD)).toThrow();
    expect(() => validarHistoricoUI153({ ...page, itens: [{ ...result, ownerId: 42 }] }, scope, LEAD)).toThrow();
    expect(() => validarHistoricoUI153({ ...page, proximoCursor: { id: REQUEST, instante: result.instante } }, scope, LEAD)).toThrow();
    const itens = Array.from({ length: 25 }, (_, n) => ({ ...result, requestId: `20000000-0000-4000-8000-${String(n + 1).padStart(12, '0')}` }));
    const proximoCursor = { id: itens[24].requestId, instante: result.instante! };
    expect(validarHistoricoUI153({ ...page, itens, proximoCursor }, scope, LEAD).proximoCursor).toEqual(proximoCursor);
    expect(() => validarHistoricoUI153({ ...page, itens, proximoCursor: { ...proximoCursor, id: PREP } }, scope, LEAD)).toThrow();
  });
  it('nome151 continua obrigatório e contato continua opcional; zero guarda financeira', () => {
    const data = { nome: 'Lead manual', documento: null, whatsapp: null, email: null, origem: 'manual', origemDescricao: null, observacao: null, proximaDescricao: null, proximaEm: null };
    expect(dados151.safeParse(data).success).toBe(true); expect(dados151.safeParse({ ...data, nome: '' }).success).toBe(false);
  });
});

describe('SEAMS153 · facade vive, RAM151/152 preservada e AST', () => {
  it('mutex já bloqueia callbacks antigos sem mexer em pending151 ou permitir retryWA via151', async () => {
    let blocked = false;
    const original = { locked: false, readLocked: false, busy: false, token: {}, pending: { requestId: REQUEST },
      hasPending: vi.fn(() => false), navigationBlocked: vi.fn(() => false), execute: vi.fn(async () => null), refresh: vi.fn(async () => true),
      changeFilters: vi.fn(), changeClosed: vi.fn(), more: vi.fn(async () => undefined), openDetail: vi.fn(async () => undefined), closeDetail: vi.fn(),
      candidates: vi.fn(async () => undefined), source: vi.fn(async () => null), check: vi.fn(async () => null), releaseRefusal: vi.fn(async () => true), releaseConflict: vi.fn(async () => true),
    } as unknown as LeadsController151;
    const delegate = delegarController153(original, { blocked: () => blocked, navigationBlocked: () => blocked });
    expect(delegate.pending).toBe(original.pending); expect(delegate.token).toBe(original.token);
    blocked = true;
    expect(delegate.locked).toBe(true); expect(delegate.busy).toBe(true); expect(delegate.readLocked).toBe(true); expect(delegate.hasPending()).toBe(true); expect(delegate.navigationBlocked()).toBe(true);
    await delegate.execute(undefined, true); await delegate.refresh(); delegate.changeClosed(true); delegate.changeFilters(original.filters); delegate.closeDetail(); await delegate.openDetail(LEAD); await delegate.source(LEAD); await delegate.check();
    for (const fn of [original.execute, original.refresh, original.changeClosed, original.changeFilters, original.closeDetail, original.openDetail, original.source, original.check]) expect(fn).not.toHaveBeenCalled();
    blocked = false; await delegate.execute(undefined, true); expect(original.execute).toHaveBeenCalledWith(undefined, true);
  });
  it('UNKNOWN libera só releitura do lead original fresh, mantendo mutação, demais leituras e navegação vetadas', async () => {
    let fresh = true, retained: string | null = LEAD;
    const original = { fresh: true, locked: false, readLocked: false, busy: false, pending: { requestId: REQUEST }, token: {},
      hasPending: vi.fn(() => false), navigationBlocked: vi.fn(() => false), execute: vi.fn(async () => null), refresh: vi.fn(async () => true),
      changeFilters: vi.fn(), changeClosed: vi.fn(), more: vi.fn(async () => undefined), openDetail: vi.fn(async () => undefined), closeDetail: vi.fn(),
      candidates: vi.fn(async () => undefined), source: vi.fn(async () => null), check: vi.fn(async () => null), releaseRefusal: vi.fn(async () => true), releaseConflict: vi.fn(async () => true),
    } as unknown as LeadsController151;
    const controlled = vi.fn(async () => undefined);
    const delegate = delegarController153(original, { blocked: () => true, navigationBlocked: () => true,
      get fresh() { return fresh; }, readDetailLead: () => retained, openDetail: controlled });
    expect(delegate.pending).toBe(original.pending); expect(delegate.locked).toBe(true); expect(delegate.busy).toBe(true); expect(delegate.readLocked).toBe(false);
    await delegate.openDetail(LEAD); expect(controlled).toHaveBeenCalledWith(LEAD, false); expect(original.openDetail).not.toHaveBeenCalled();
    await delegate.openDetail(PREP); await delegate.execute(undefined, true); delegate.changeFilters(original.filters); delegate.changeClosed(true); delegate.closeDetail();
    await delegate.refresh(); await delegate.more(null); await delegate.source(LEAD); await delegate.candidates(LEAD, ''); await delegate.check(); await delegate.releaseRefusal();
    expect(controlled).toHaveBeenCalledTimes(1); expect(delegate.navigationBlocked()).toBe(true); expect(delegate.hasPending()).toBe(true);
    for (const fn of [original.execute, original.refresh, original.more, original.source, original.candidates, original.check, original.releaseRefusal, original.changeFilters, original.changeClosed, original.closeDetail]) expect(fn).not.toHaveBeenCalled();
    retained = null; expect(delegate.readLocked).toBe(true); await delegate.openDetail(LEAD); expect(controlled).toHaveBeenCalledTimes(1);
    retained = LEAD; fresh = false; expect(delegate.readLocked).toBe(true); await delegate.openDetail(LEAD); expect(controlled).toHaveBeenCalledTimes(1);
    fresh = true; original.readLocked = true; expect(delegate.readLocked).toBe(true); // never falsify original151 busy/read lock.
  });
  it('AST: só quatro handlers mutation no namespace leads151, nenhum efeito dispara WhatsApp', () => {
    const file = ast('./useLeadsEvolution153.ts'), procedures = new Set<string>();
    walk(file, node => {
      if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
        const expr = node.expression.getText(file);
        if (/EnvioTexto/.test(expr)) { expect(expr).toMatch(/^utils\.client\.leads151\.(prepararEnvioTexto|confirmarEnvioTexto|resultadoEnvioTexto|historicoEnvioTexto)\.mutate$/); procedures.add(expr.split('.').at(-2)!); }
        if (node.expression.getText(file) === 'useEffect') expect(node.getText(file)).not.toMatch(/\.mutate\(|\.prepare\(|\.confirm\(/);
      }
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'useEffect') expect(node.getText(file)).not.toMatch(/\.mutate\(|\bprepare\(|\bconfirm\(/);
    });
    expect([...procedures].sort()).toEqual(['confirmarEnvioTexto', 'historicoEnvioTexto', 'prepararEnvioTexto', 'resultadoEnvioTexto'].sort());
    for (const name of ['./useLeadsEvolution153.ts', './LeadWhatsApp153.tsx', './contracts153.ts']) {
      const text = source(name);
      expect(text).not.toMatch(/localStorage|sessionStorage|useMutation|useQuery|queryClient|setQueryData|wa\.me|window\.open|dangerouslySetInnerHTML|enviarMensagemEvolution|WhatsAppConfig|CobrancaLote|ensureConnection|fetch\(/);
      expect(text).not.toMatch(/(?:fonteAutocadastro|autocadastro122)\.(?:query|mutate)/);
    }
    expect(source('./useLeadsEvolution153.ts')).toMatch(/lock\.busy = true;.*BEFORE UUID/);
  });
  it('AST: posse acima da máscara, slot apenas ficha e nenhuma key153', () => {
    const retention = source('../leads151/Leads151Retention.tsx'), page = source('../../pages/Leads151.tsx');
    expect(retention).toContain('return <Leads151Owner153 outer=');
    expect(retention.indexOf('(delegated153, evolution153) => <AuthRetention143>')).toBeGreaterThan(retention.indexOf('return <Leads151Owner153 outer='));
    expect(retention.match(/useLeadsEvolution153\(controller\)/g)).toHaveLength(1);
    expect(retention).toContain('retainNavigation151'); expect(retention).toContain('delegarController153(controller, evolution153)');
    expect(page).toContain('{detailActions153?.(r)}');
    expect(page.indexOf("if (mode !== 'detalhe')")).toBeLessThan(page.indexOf('{detailActions153?.(r)}'));
    expect(page).not.toMatch(/key=\{[^}]*153/); expect(page).toContain('detailEscape153?.()'); expect(page).not.toContain('useLeadsEvolution153');
    const file = ast('./LeadWhatsApp153.tsx');
    walk(file, node => { if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(file);
      if (tag === 'input') expect(node.getText(file)).toContain('type="checkbox"');
      if (tag === 'Button') expect(node.getText(file)).toContain('type="button"');
    } });
  });
  it('cold-reload seam usa quadro/read guard reais e uma RAF, sem polling, retry ou override de view151', () => {
    const file = ast('./useLeadsEvolution153.ts');
    const text = source('./useLeadsEvolution153.ts');
    expect(text).toContain('c.readLocked || c.hasPending() || !c.view.board && !c.view.closed');
    expect(text).toContain('request.token !== c.token || request.epoch !== c.epoch');
    expect(text).toContain('c.openDetail(request.id, request.more)');
    expect(text).not.toMatch(/detailReading\s*=|readLocked\s*:\s*false/);
    walk(file, node => { if (ts.isCallExpression(node)) {
      if (node.expression.getText(file) === 'setInterval') expect(node.getText(file)).not.toContain('openDetail');
      if (node.expression.getText(file) === 'requestAnimationFrame') expect(node.getText(file)).not.toMatch(/requestAnimationFrame\([^]*requestAnimationFrame\(/);
    } });
    const lifecycle = source('./leadsEvolution153.lifecycle.test.tsx');
    expect(lifecycle).toContain('useDetailSession151(c, LEAD, modal, setModal)');
    expect(lifecycle).toContain('<Leads151Owner153 outer={outer}>'); expect(lifecycle).toContain('ControlledRAF153');
    expect(lifecycle.match(/unmask:.*c151\.openDetail/)).toBeNull(); expect(lifecycle.match(/ownerA:.*c151\.openDetail/)).toBeNull();
    expect(source('../../pages/Leads151.tsx')).toContain('detailRead153?.(modal.id) === false');
    expect(text).toContain('mutex.current.busy || c.hasPending() || !input || !incerto153(value)');
    expect(text).toContain('s.ownerId === input.ownerId && s.generation === input.generation && s.sessionScope === input.sessionScope');
  });
});


describe('APP153-P2-02 · closeDetail seam compatível (AUTORIA, NÃO EXECUTADO)', () => {
  it('facade usa close controlado vivo, guarda navigation e mantém fallback dos gates/mocks antigos', () => {
    let blocked = false;
    const original = { closeDetail: vi.fn() } as unknown as LeadsController151;
    const closeDetail = vi.fn();
    const gate = { blocked: () => blocked, navigationBlocked: () => blocked, closeDetail };
    const facade = delegarController153(original, gate), staleClose = facade.closeDetail;
    staleClose(); expect(closeDetail).toHaveBeenCalledTimes(1); expect(original.closeDetail).not.toHaveBeenCalled();
    blocked = true; staleClose(); expect(closeDetail).toHaveBeenCalledTimes(1); expect(original.closeDetail).not.toHaveBeenCalled();
    blocked = false;
    const legacy = delegarController153(original, { blocked: () => false, navigationBlocked: () => false });
    legacy.closeDetail(); expect(original.closeDetail).toHaveBeenCalledTimes(1); expect(closeDetail).toHaveBeenCalledTimes(1);
  });
  it('AST: close só revoga fila própria depois das guardas atuais, sem soltar lock/view/RAM ou ampliar latest-wins', () => {
    const file = ast('./useLeadsEvolution153.ts'); let close: ts.FunctionDeclaration | undefined;
    walk(file, node => { if (ts.isFunctionDeclaration(node) && node.name?.text === 'closeDetail') close = node; });
    expect(close).toBeDefined(); const text = close!.getText(file);
    expect(text).toContain('const c = live.current;');
    expect(text).toContain('!current() || navigationBlocked() || c.hasPending() || c.navigationBlocked()');
    expect(text.indexOf('return;')).toBeLessThan(text.indexOf('detailRead.current = null'));
    expect(text.indexOf('request?.resolve()')).toBeLessThan(text.indexOf('c.closeDetail()'));
    expect(text).toContain('c.closeDetail(); publish();');
    expect(text).not.toMatch(/memory\.current|mutex\.current|detailReading|readLocked|randomUUID|\.prepare\(|\.confirm\(/);
    const hook = source('./useLeadsEvolution153.ts');
    expect(hook).toContain('if (detailRead.current === request) { detailRead.current = null; publish(); }');
    expect(hook).toContain('if (old) { if (old.started) return Promise.resolve(); old.resolve(); }');
    expect(hook).toContain("Partial<Pick<Controller153, 'readDetailLead' | 'openDetail' | 'closeDetail'>>");
    expect(source('./contracts153.ts')).toContain('(gate.closeDetail ?? controller.closeDetail)()');
  });
});
