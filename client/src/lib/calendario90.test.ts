// @vitest-environment node
/** PREPARADO, NÃO EXECUTADO; futuros testes em checkout isolado com dependências já disponíveis.
 * Oráculos literais/ROOT88 integral pinado; nunca helper produção gerando expected.
 * Harness Hooks não substitui gates DOM/portais/financeiros/SQL. */
import { describe, expect, it } from 'vitest';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { calendarUI90, modules90, nodes90, text90, button90, deferred90, original90, candidate90 } from './calendario90.harness';
import { B90, PAID90, CANCELLED90, MIXED90, FULL90, ALL_A90, EMPTY90, OWNER90, SCOPE90, SCOPE_ALT90, TODAY90, WARNING90, snapshot90 } from './calendario90.fixture';
const Q = 'parcelas.listCobertura90', S = 'contratos.historicoSessao', AUTH = 'auth.me';
const key = (c: any) => [c.path.split('.'), { input: c.input, type: 'query' }];
const hash = (c: any) => c.options.queryKeyHashFn(key(c));
const tick = async () => { for (let i = 0; i < 16; i++) await Promise.resolve(); };
function hidden(tree: any) {
  const t = text90(tree); expect(t).not.toContain('B sintético'); expect(t).not.toContain('R$');
  expect(t).not.toContain('Contrato #101'); expect(t).not.toContain('vazio confirmado');
  expect(nodes90(tree, n => n.type === 'RecebimentoValidado')).toHaveLength(0);
}
function selectDay(f: ReturnType<typeof calendarUI90>, day = '2026-11-30') {
  const n = nodes90(f.render(), n => n.props?.['aria-label']?.startsWith('Dia ' + day + ':'))[0];
  expect(n).toBeDefined(); n.props.onClick(); return f.render();
}
function collector(f: ReturnType<typeof calendarUI90>, value: string) {
  nodes90(f.render(), n => n.type === 'Select')[0].props.onValueChange(value); return f.render();
}
describe('Calendario90: cobertura anterior aos filtros, A sem dados/ações, critério unknown', () => {
  it('mixed: contagens pré-filtro e subtotal75 só B, A não é parcela nem dia', () => {
    const f = calendarUI90(); try {
      const tree = f.render(), t = text90(tree);
      const ordered = nodes90(tree, n => n.type === 'section' || n.type === 'Select');
      expect(ordered[0].props['aria-label']).toBe('Cobertura de leitura do calendário');
      expect(t).toContain(WARNING90); expect(t).toContain('2 contratos no escopo'); expect(t).toContain('1 comprovados B');
      expect(t).toContain('3 parcelas comprovadas de 4'); expect(t).toContain('Totais globais: desconhecidos');
      expect(t).toContain('Subtotal obrigação no mês — APENAS B comprovado exibido'); expect(t).toContain('75,00');
      expect(t).toContain('pendências globais desconhecidas');
      const a = nodes90(tree, n => n.props?.['data-calendario90-placeholder'] === 'A'); expect(a).toHaveLength(1);
      expect(text90(a[0])).toContain('Contrato #101'); expect(text90(a[0])).toContain('residual_parcial_ambiguo51');
      expect(text90(a[0])).not.toMatch(/R\$|2026|B sintético|Parcela|PIX|WhatsApp/);
      expect(nodes90(a[0], n => !!n.props?.onClick || !!n.props?.href || n.type === 'RecebimentoValidado')).toHaveLength(0);
      const days = nodes90(tree, n => n.props?.['aria-label']?.startsWith('Dia ')); expect(days).toHaveLength(30);
      expect(days.every(n => n.props['aria-label'].endsWith('cobertura desconhecida'))).toBe(true);
      const emptyDay = days[0]; emptyDay.props.onClick(); expect(text90(f.render())).toContain('Sem B neste dia não é vazio confirmado');
      expect(f.calls.some(c => c.path === 'parcelas.list')).toBe(false); expect(f.denied).not.toHaveBeenCalled();
    } finally { f.unmount(); }
  });
  it('allA nunca falso vazio; full empty distingue escopo vazio de filtro sem B', () => {
    const f = calendarUI90(); try {
      f.states[Q] = snapshot90(ALL_A90); expect(text90(f.render())).toContain('Não é vazio confirmado');
      expect(text90(f.render())).toContain(WARNING90);
      f.states[Q] = snapshot90(EMPTY90); const empty = f.render(); expect(text90(empty)).toContain('Escopo comprovado sem parcelas');
      expect(text90(empty)).not.toContain(WARNING90);
      f.states[Q] = snapshot90({ ...FULL90, rows: [], coverage: { ...FULL90.coverage, returnedParcelas: 0 } });
      expect(text90(f.render())).toContain('Nenhuma parcela comprovada correspondente ao mês/filtro');
    } finally { f.unmount(); }
  });
  it('mês sem B e lista todos os dias unknown não inferem datas de A', () => {
    const f = calendarUI90(); try {
      f.values[0] = 8; // setembro; altera estado do consumidor, não fórmula/oráculo.
      let t = f.render(); expect(text90(t)).toContain('Sem B comprovado correspondente ao mês/filtro');
      expect(text90(t)).toContain('Contrato #101'); expect(text90(t)).toContain('Não é vazio confirmado');
      button90(t, 'Lista').props.onClick(); t = f.render(); expect(text90(t)).toContain('0 parcelas B comprovadas');
      expect(text90(t)).toContain('correspondência A desconhecida');
      expect(f.call(Q).input).toEqual({ arquivo: 'operacional', sessionScope: SCOPE90 });
    } finally { f.unmount(); }
  });
  it('lacuna koletorId: recusa filtro sem inferir vínculo nem eliminar A; Todos restaura B', () => {
    const f = calendarUI90(); try {
      let t = collector(f, '301'); expect(text90(t)).toContain('Filtro por cobrador não comprovável');
      expect(text90(t)).not.toContain('B sintético'); expect(text90(t)).toContain('Contrato #101');
      expect(text90(t)).toContain('não é vazio confirmado'); expect(f.call(Q).input).not.toHaveProperty('koletorId');
      t = collector(f, 'todos'); expect(text90(selectDay(f))).toContain('B sintético');
    } finally { f.unmount(); }
  });
});
describe('Calendario90: máscaras globais e contrato não permissivo', () => {
  it.each([AUTH, S, Q])('%s flags prevalecem sobre cache stale e removem callbacks B', path => {
    for (const flags of [{ isError: true, error: Error('fatal') }, { isPending: true }, { isLoading: true },
      { isFetching: true, fetchStatus: 'fetching' }, { fetchStatus: 'paused' }, { data: undefined }, { status: 'error' }, { isSuccess: false }]) {
      const f = calendarUI90(); try { selectDay(f); f.states[path] = snapshot90(f.states[path].data, flags); hidden(f.render(false)); }
      finally { f.unmount(); }
    }
  });
  it.each(['42501', '23514 outro', 'timeout', 'CONFLICT', 'UNAUTHORIZED'])('erro global %s não vira A nem fallback', error => {
    const f = calendarUI90(); try { f.states[Q] = snapshot90(MIXED90, { isError: true, error: Error(error) }); hidden(f.render()); expect(f.denied).not.toHaveBeenCalled(); }
    finally { f.unmount(); }
  });
  it('owner mismatch, sessão inválida, data stale e envelope contraditório são máscaras', () => {
    const bad = [{ ...MIXED90, userId: 42 }, { ...MIXED90, dataReferencia: '2026-11-29' },
      { ...MIXED90, coverage: { ...MIXED90.coverage, complete: true } }, { ...MIXED90, totals: { ...MIXED90.totals, global: 75 } },
      { ...MIXED90, unavailableContracts: [{ ...MIXED90.unavailableContracts[0], clienteNome: 'não expor' }] }];
    for (const value of bad) { const f = calendarUI90(); try { f.states[Q] = snapshot90(value); hidden(f.render()); } finally { f.unmount(); } }
    const f = calendarUI90(); try { f.states[S] = snapshot90({ ownerId: 42, sessionScope: SCOPE90 }); hidden(f.render()); expect(f.call(Q).options.enabled).toBe(false); }
    finally { f.unmount(); }
  });
  it('boundary real valida protocolo e preserva objeto/campos/datas; esperados literais', () => {
    const { boundary: b } = modules90();
    expect(b.coberturaCalendario90(FULL90, OWNER90, TODAY90)).toBe(FULL90);
    expect(b.criterioCalendario90(ALL_A90, 0)).toEqual({ desconhecido: true, vazioConfirmado: false, contagemGlobal: null, totalGlobal: null });
    expect(b.criterioCalendario90(EMPTY90, 0)).toEqual({ desconhecido: false, vazioConfirmado: true, contagemGlobal: 0, totalGlobal: null });
    expect(b.coberturaCalendario90(FULL90, OWNER90, TODAY90).rows[1].dataPagamento).toBe('2026-11-29T18:03:04.123456+03:00');
    expect(b.coberturaCalendario90({ ...MIXED90, rows: [{ ...B90, contratoId: 101 }] }, OWNER90, TODAY90)).toBeNull();
    expect(b.coberturaCalendario90({ ...MIXED90, dataReferencia: '2026-02-29' }, OWNER90, TODAY90)).toBeNull();
  });
});
describe('Calendario90: owner/sessionfresh/mount/route/filter/month/generation/ABA/cache', () => {
  it('session fresh por montagem/critério, input mínimo, cache sem defaults/placeholder', () => {
    const f = calendarUI90(); try {
      f.render(); expect(f.call(AUTH).options).toEqual({ retry: false, refetchOnMount: false, refetchOnWindowFocus: false });
      for (const p of [S, Q]) { const c = f.call(p); expect(c.options).toMatchObject({ retry: false, staleTime: 0, gcTime: 0, refetchOnMount: 'always', trpc: { abortOnUnmount: true } });
        expect(c.options.initialData).toBeUndefined(); expect(c.options.placeholderData).toBeUndefined(); expect(c.options.keepPreviousData).toBeUndefined(); }
      expect(Object.keys(f.call(Q).input).sort()).toEqual(['arquivo', 'sessionScope']);
      const s0 = hash(f.call(S)); selectDay(f); expect(hash(f.call(S))).not.toBe(s0);
      const current = hash(f.call(S)); f.states[S] = snapshot90(f.states[S].data, { isFetching: true, fetchStatus: 'fetching' }); hidden(f.render());
      expect(hash(f.call(S))).toBe(current); // próprio fetching não remonta a si mesmo.
    } finally { f.unmount(); }
  });
  it('A→B→A owner/scope/route/filtermonth não reutiliza epochs nem cache anterior', () => {
    const f = calendarUI90(), cache = new QueryClient(); try {
      f.render(); const initial = f.call(Q); const hashes = [hash(initial)]; cache.setQueryData(key(initial), MIXED90);
      f.states[AUTH] = snapshot90({ id: 42 }); f.states[S] = snapshot90({ ownerId: 42, sessionScope: SCOPE_ALT90 });
      f.states[Q] = snapshot90({ ...MIXED90, userId: 42 }); f.render(); hashes.push(hash(f.call(Q)));
      f.states[AUTH] = snapshot90({ id: 41 }); f.states[S] = snapshot90({ ownerId: 41, sessionScope: SCOPE90 }); f.states[Q] = snapshot90(MIXED90); f.render(); hashes.push(hash(f.call(Q)));
      f.states[S] = snapshot90({ ownerId: 41, sessionScope: SCOPE_ALT90 }); f.render(); hashes.push(hash(f.call(Q)));
      f.states[S] = snapshot90({ ownerId: 41, sessionScope: SCOPE90 }); f.render(); hashes.push(hash(f.call(Q)));
      f.route.path = '/outra'; hidden(f.render()); f.route.path = '/calendario'; f.render(); hashes.push(hash(f.call(Q)));
      f.route.search = '?filtro=a'; f.render(); hashes.push(hash(f.call(Q))); f.route.search = ''; f.render(); hashes.push(hash(f.call(Q)));
      f.values[0] = 11; f.render(); hashes.push(hash(f.call(Q))); f.values[0] = 10; f.render(); hashes.push(hash(f.call(Q)));
      collector(f, '301'); hashes.push(hash(f.call(Q))); collector(f, 'todos'); hashes.push(hash(f.call(Q)));
      expect(new Set(hashes).size).toBe(hashes.length);
      const c = f.call(Q), observer = new QueryObserver(cache, { ...c.options, queryKey: key(c), enabled: false, queryFn: async () => MIXED90 });
      expect(observer.getCurrentResult().data).toBeUndefined(); observer.destroy();
      f.unmount(); const remount = calendarUI90(); try { remount.render(); expect(hash(remount.call(Q))).not.toBe(hashes[0]); } finally { remount.unmount(); }
    } finally { f.unmount(); cache.clear(); }
  });
  it('TanStack aborta observer desmontado; resposta tardia não é adotada na montagem nova', async () => {
    const f = calendarUI90(), cache = new QueryClient(), wait = deferred90(); let signal: AbortSignal | undefined, stop: (() => void) | undefined;
    try { f.render(); const c = f.call(Q); const observer = new QueryObserver(cache, { ...c.options, queryKey: key(c),
      queryFn: (ctx: any) => { signal = ctx.signal; return wait.promise; } }); stop = observer.subscribe(() => {}); await tick(); stop(); stop = undefined; f.unmount();
      expect(signal?.aborted).toBe(true); wait.resolve(MIXED90); await tick(); expect(observer.getCurrentResult().data).toBeUndefined(); observer.destroy();
    } finally { stop?.(); wait.resolve(MIXED90); f.unmount(); cache.clear(); }
  });
});
describe('Calendario90: B conserva ações originais; callbacks/reentrância/timers revogados', () => {
  it('B mantém RecebimentoValidado/menu/WhatsApp manual e nunca ação financeira em A', () => {
    const f = calendarUI90(); try {
      const tree = selectDay(f); const child = nodes90(tree, n => n.type === 'RecebimentoValidado')[0];
      expect(child.props).toMatchObject({ contratoId: 202, parcelaId: 201, permitirRenovacao: true, revalidarSessaoAoMontar: false });
      button90(tree, 'WhatsApp').props.onClick(); expect(f.opened).toHaveLength(1); expect(decodeURIComponent(f.opened[0])).toContain('cotação atual'); expect(decodeURIComponent(f.opened[0])).not.toContain('R$');
      button90(tree, 'Ver contrato').props.onClick(); expect(f.navigated).toEqual(['/emprestimos/202']);
    } finally { f.unmount(); }
  });
  it.each(['filter-before-render', 'owner-ABA', 'scope-ABA', 'month', 'route', 'fatal', 'unmount'])('callbacks B antigos inertes por %s', async reason => {
    const f = calendarUI90(); try {
      const tree = selectDay(f), child = nodes90(tree, n => n.type === 'RecebimentoValidado')[0];
      const whatsapp = button90(tree, 'WhatsApp').props.onClick, menu = button90(tree, 'Ver contrato').props.onClick;
      const card = nodes90(tree, n => !!n.props?.onClickCapture)[0];
      if (reason === 'filter-before-render') nodes90(tree, n => n.type === 'Select')[0].props.onValueChange('301');
      if (reason === 'owner-ABA') { f.states[AUTH] = snapshot90({ id: 42 }); f.render(false); f.states[AUTH] = snapshot90({ id: 41 }); f.render(false); }
      if (reason === 'scope-ABA') { f.states[S] = snapshot90({ ownerId: 41, sessionScope: SCOPE_ALT90 }); f.render(false); f.states[S] = snapshot90({ ownerId: 41, sessionScope: SCOPE90 }); f.render(false); }
      if (reason === 'month') { f.values[0] = 11; f.render(false); }
      if (reason === 'route') { f.route.path = '/outra'; f.render(false); }
      if (reason === 'fatal') { f.states[Q] = snapshot90(MIXED90, { isError: true, error: Error('latefatal') }); f.render(false); }
      if (reason === 'unmount') f.unmount();
      whatsapp(); menu(); child.props.onSuccess(); let prevented = 0, stopped = 0;
      card.props.onClickCapture({ preventDefault: () => prevented++, stopPropagation: () => stopped++ });
      expect([prevented, stopped]).toEqual([1, 1]); expect(f.opened).toEqual([]); expect(f.navigated).toEqual([]); expect(f.actions).toEqual([]);
    } finally { f.unmount(); }
  });
  it('grupo só B verifica geração a CADA timer, não envia tardio após filtro', () => {
    const f = calendarUI90(); try {
      f.states[Q] = snapshot90({ ...MIXED90, rows: [B90, { ...B90, id: 206 }], coverage: { ...MIXED90.coverage, returnedParcelas: 2 } });
      const tree = selectDay(f), send = nodes90(tree, n => n.type === 'button' && text90(n).includes('Enviar WhatsApp'))[0];
      send.props.onClick(); expect(f.timers).toHaveLength(2); f.timers[0](); expect(f.opened).toHaveLength(1);
      nodes90(tree, n => n.type === 'Select')[0].props.onValueChange('301'); f.timers[1](); expect(f.opened).toHaveLength(1);
    } finally { f.unmount(); }
  });
  it('retry overlap/unmount após await auth não dispara sessão/lista nem adota resposta', async () => {
    const f = calendarUI90(), wait = deferred90(); try {
      f.states[AUTH] = snapshot90({ id: 41 }, { isError: true, error: Error('auth') }); f.work[AUTH] = () => wait.promise;
      const retry = button90(f.render(), 'Tentar novamente').props.onClick; retry(); retry(); await tick(); expect(f.actions).toEqual([AUTH]);
      f.unmount(); wait.resolve(snapshot90({ id: 41 })); await tick(); expect(f.actions).toEqual([AUTH]);
    } finally { wait.resolve(snapshot90(null)); f.unmount(); }
  });
});
describe('Calendario90: pinos integrais, fórmulas e dias civis originais88 preservados', () => {
  it('quatro funções civis/texto são byte-exatas ao original integral, não AST oráculo', () => {
    const old = original90('client/src/pages/Calendario.tsx'), fresh = candidate90('client/src/pages/Calendario.tsx');
    const a = old.indexOf('export function chaveCalendario'), b = old.indexOf('export default function Calendario');
    expect(fresh).toContain(old.slice(a, b));
    for (const rel of ['server/calendario.operational.ui.test.ts', 'server/calendario.operational.finance.test.ts',
      'server/calendario.operational.heartbeat.test.ts', 'server/parcelasCalendar.test.ts']) expect(original90(rel).length).toBeGreaterThan(100);
    expect(candidate90('client/src/pages/Calendario.tsx')).not.toMatch(/(?:getFullYear|getMonth|getDate|getDay|toDateString)\(/);
  });
  it('mensal/lista/semanal full reproduzem subtotal B75, paga30, cancelada/arquivo sem saldoOriginal500', () => {
    for (const mode of ['mensal', 'lista', 'semanal']) {
      const f = calendarUI90(); try { f.states[Q] = snapshot90(FULL90); f.values[2] = mode;
        const tree = f.render(); expect(text90(tree)).toContain('75,00');
        const cards = nodes90(tree, n => n.type === 'CardContent').slice(0, 3); expect(text90(cards[0])).not.toContain('500,00');
        expect(f.m.apresentacao.somaOperacional51([B90, PAID90, CANCELLED90])).toBe(75);
        expect(f.m.apresentacao.somaRecebidoHistorico51([B90, PAID90, CANCELLED90])).toBe(30);
        expect(f.m.apresentacao.somaAdicional51([B90, PAID90, CANCELLED90])).toBe(10);
      } finally { f.unmount(); }
    }
  });
  it('agrupamento e semana cruzam mês/ano, leap-day válido e inválido não normalizado', () => {
    const f = calendarUI90(); try {
      expect([...f.api.agruparParcelasCalendario([B90, PAID90, CANCELLED90]).keys()]).toEqual(['2026-11-30', '2026-12-01', '2027-01-01']);
      expect(f.api.semanaCalendario('2026-12-31').map((d: Date) => d.toISOString().slice(0, 10))).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
      expect([...f.api.agruparParcelasCalendario([{ ...B90, dataVencimento: '2028-02-29' }]).keys()]).toEqual(['2028-02-29']);
      expect(f.api.agruparParcelasCalendario([{ ...B90, dataVencimento: '2026-02-29' }]).size).toBe(0);
      expect(f.m.financeiro.dataHojeBrasilia(new Date('2027-01-01T00:00:00.999Z'))).toBe('2026-12-31');
      expect(f.m.financeiro.dataHojeBrasilia(new Date('2027-01-01T03:00:00.000Z'))).toBe('2027-01-01');
      expect(f.m.civil.statusCalendarioParcela('paga', '2026-11-01', TODAY90)).toBe('paga');
      expect(f.m.civil.statusCalendarioParcela('parcial', '2026-11-01', TODAY90)).toBe('parcial');
    } finally { f.unmount(); }
  });
});
