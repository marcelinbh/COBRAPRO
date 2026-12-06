// @vitest-environment node
/** PREPARADO, NÃO RODADO. Harness Hooks/ReactTree, não React DOM/E2E.
 * Corpo UI/controller/export reais; só query snapshots/Excel/PDF em memória. */
import { describe, expect, it } from 'vitest';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { ui90, dto90, snapshot90, button90, text, treeNodes, deferred,
  PAID90, CANCELLED90, ADDITIONAL90, WARN90, SCOPE_A90, SCOPE_B90 } from './parcelasCobertura90.ui-fixture';
const QUERY = 'parcelas.listCobertura90', SESSION = 'contratos.historicoSessao';
const tick = async () => { for (let i = 0; i < 16; i++) await Promise.resolve(); };
const key = (c: any) => [c.path.split('.'), { input: c.input, type: 'query' }];
const qhash = (c: any) => c.options.queryKeyHashFn(key(c));
function hidden(tree: any) { expect(text(tree)).not.toContain('Obrigação A'); expect(text(tree)).not.toContain('R$'); expect(text(tree)).not.toContain('Contrato #1'); expect(text(tree)).not.toContain('Nenhuma parcela no escopo autorizado desta leitura completa; isso não confirma ausência de contratos.'); }
function useFilter(f: ReturnType<typeof ui90>, value: string) {
  const tree = f.render(); const input = treeNodes(tree, (n: any) => n.type === 'Input')[0];
  input.props.onChange({ target: { value } }); return f.render();
}
describe('UI01: cobertura honesta e erros globais sem fallback financeiro', () => {
  it('mixed A/B mostra aviso exato, cobertura antes dos filtros e só placeholder mínimo', () => {
    const f = ui90(); try {
      const t = f.render(); expect(text(t)).toContain(WARN90); expect(text(t)).toContain('2 contratos no escopo');
      expect(text(t)).toContain('Totais globais da carteira: desconhecidos / não calculados');
      expect(text(t)).toContain('Subtotal APENAS de B comprovado exibido:'); expect(text(t)).toContain('75,00');
      const unavailable = treeNodes(t, (n: any) => n.props?.role === 'note'); expect(unavailable).toHaveLength(1);
      expect(text(unavailable[0])).toContain('Contrato #1');
      expect(treeNodes(unavailable[0], (n: any) => n.type === 'RecebimentoValidado' || n.props?.href || n.props?.onClick)).toHaveLength(0);
      const children = treeNodes(t, (n: any) => n.type === 'RecebimentoValidado'); expect(children.map((n: any) => n.props.parcelaId)).toEqual([151]);
      expect(children[0].props.revalidarSessaoAoMontar).toBe(false);
      expect(f.calls.map(c => c.path)).toEqual(['auth.me', SESSION, QUERY]); expect(f.denied).not.toHaveBeenCalled();
      const astOrder = treeNodes(t, (n: any) => n.type === 'section' || n.type === 'Input'); expect(astOrder[0].props['aria-label']).toBe('Cobertura de leitura');
    } finally { f.unmount(); }
  });
  it('all A não é nenhuma parcelas; empty completo legítimo é distinto', () => {
    const f = ui90(); try {
      f.states[QUERY] = snapshot90(dto90([], true)); const all = f.render();
      expect(text(all)).toContain('Não é vazio confirmado'); expect(text(all)).not.toContain('Nenhuma parcela no escopo autorizado desta leitura completa; isso não confirma ausência de contratos.'); expect(text(all)).toContain(WARN90);
      f.states[QUERY] = snapshot90(dto90([], false)); const empty = f.render();
      expect(text(empty)).toContain('Nenhuma parcela no escopo autorizado desta leitura completa; isso não confirma ausência de contratos.'); expect(text(empty)).not.toContain(WARN90);
    } finally { f.unmount(); }
  });
  it('busca filtra B, nunca A; membership/cobertura permanecem desconhecidos pré-filtro', () => {
    const f = ui90(); try {
      const t = useFilter(f, 'não corresponde'); expect(text(t)).not.toContain('Obrigação A');
      expect(text(t)).toContain('Contrato #1'); expect(text(t)).toContain('2 contratos no escopo');
      expect(text(t)).toContain('Correspondência dos contratos indisponíveis aos filtros é desconhecida');
      expect(text(t)).toContain('Não é vazio confirmado'); expect(f.call(QUERY).input).not.toHaveProperty('busca');
    } finally { f.unmount(); }
  });
  it.each([
    { isError: true, error: new Error('late fatal') }, { isPending: true }, { isLoading: true },
    { isFetching: true, fetchStatus: 'fetching' }, { fetchStatus: 'paused' }, { data: undefined },
  ])('late fatal/pendente/pausa mascara TOTAL inclusive B stale %j', flags => {
    const f = ui90(); try { f.states[QUERY] = snapshot90(dto90(), flags); hidden(f.render()); expect(f.calls.some(c => c.path === 'parcelas.list')).toBe(false); } finally { f.unmount(); }
  });
  it.each(['auth.me', SESSION])('%s fetching/erro/pausa invalida B e export callback antigo no render', async path => {
    const f = ui90(); try {
      const before = f.render(), exportOld = button90(before, 'Excel').props.onClick;
      f.states[path] = snapshot90(f.states[path].data, { isFetching: true, fetchStatus: 'fetching' }); hidden(f.render(false));
      await exportOld(); expect(f.imports).toEqual([]); expect(f.downloads).toEqual([]);
      f.states[path] = snapshot90(f.states[path].data, { isError: true, error: new Error('auth/scope') }); hidden(f.render());
      f.states[path] = snapshot90(f.states[path].data, { fetchStatus: 'paused' }); hidden(f.render());
    } finally { f.unmount(); }
  });
  it('auth local false/false/false e query sem placeholder/initialData, owner só no hash', () => {
    const f = ui90(); try {
      f.render(); expect(f.call('auth.me').options).toEqual({ retry: false, refetchOnMount: false, refetchOnWindowFocus: false });
      for (const path of [SESSION, QUERY]) {
        const c = f.call(path); expect(c.options).toMatchObject({ retry: false, staleTime: 0, gcTime: 0, trpc: { abortOnUnmount: true } });
        expect(c.options.placeholderData).toBeUndefined(); expect(c.options.initialData).toBeUndefined(); expect(c.options.keepPreviousData).not.toBe(true);
      }
      expect(f.call(QUERY).input).toEqual({ arquivo: 'operacional', sessionScope: SCOPE_A90 }); expect(f.call(QUERY).input).not.toHaveProperty('ownerId');
    } finally { f.unmount(); }
  });
});
describe('UI01: cache isolado real TanStack, geração/owner/scope/ABA/unmount/filtro', () => {
  it('A→B→A, scope ABA e filtro têm hashes novos; cache anterior não aparece no observer novo', () => {
    const f = ui90(), client = new QueryClient(); try {
      f.render(); const a = f.call(QUERY); client.setQueryData(key(a), dto90()); const seen = [qhash(a)];
      f.states['auth.me'] = snapshot90({ id: 42 }); f.states[SESSION] = snapshot90({ ownerId: 42, sessionScope: SCOPE_B90 });
      f.states[QUERY] = snapshot90(dto90([ADDITIONAL90], false, 42)); f.render(); seen.push(qhash(f.call(QUERY)));
      f.states['auth.me'] = snapshot90({ id: 41 }); f.states[SESSION] = snapshot90({ ownerId: 41, sessionScope: SCOPE_A90 });
      f.states[QUERY] = snapshot90(dto90()); f.render(); seen.push(qhash(f.call(QUERY)));
      f.states[SESSION] = snapshot90(null); hidden(f.render()); f.states[SESSION] = snapshot90({ ownerId: 41, sessionScope: SCOPE_A90 }); f.render(); seen.push(qhash(f.call(QUERY)));
      // FINAL02: este caso continua a provar filtro REMOTO novo; busca local é coberta separadamente.
      const remote = treeNodes(f.render(), (n: any) => n.type === 'Select')[0]; remote.props.onValueChange('mensal'); f.render(); const filtered = f.call(QUERY); seen.push(qhash(filtered)); expect(new Set(seen).size).toBe(seen.length);
      const observer = new QueryObserver(client, { ...filtered.options, queryKey: key(filtered), enabled: false, queryFn: async () => dto90() });
      expect(observer.getCurrentResult().data).toBeUndefined(); observer.destroy();
      f.unmount(); const remount = ui90(); try { remount.render(); expect(qhash(remount.call(QUERY))).not.toBe(seen[0]); } finally { remount.unmount(); }
    } finally { f.unmount(); client.clear(); }
  });
  it('pendência de filtro não exibe dados/cache anterior nem placeholder; volta só com resposta atual', () => {
    const f = ui90(); try {
      useFilter(f, 'abc'); f.states[QUERY] = snapshot90(dto90(), { isPending: true, isFetching: true, fetchStatus: 'fetching' }); hidden(f.render());
      f.states[QUERY] = snapshot90(dto90()); expect(text(f.render())).toContain('Contrato #1');
    } finally { f.unmount(); }
  });
  it('unmount observer aborta; resposta tardia não enche nova geração', async () => {
    const f = ui90(), client = new QueryClient(), wait = deferred(); let signal: AbortSignal | undefined;
    let stop: (() => void) | undefined;
    try {
      f.render(); const c = f.call(QUERY);
      const observer = new QueryObserver(client, { ...c.options, queryKey: key(c), queryFn: (ctx: any) => { signal = ctx.signal; return wait.promise; } });
      stop = observer.subscribe(() => {}); await tick(); stop(); stop = undefined; f.unmount();
      expect(signal?.aborted).toBe(true); wait.resolve(dto90()); await tick();
      expect(client.getQueryCache().getAll().find(q => q.queryHash === qhash(c))?.state.data).toBeUndefined();
    } finally { stop?.(); wait.resolve(dto90()); f.unmount(); client.clear(); }
  });
});
describe('UI01: exports reais, partial zero import/download, full conteúdo antigo preservado', () => {
  it('partial mixed e all A: disabled E guard handlers, nem import nem download', async () => {
    for (const data of [dto90(), dto90([], true)]) {
      const f = ui90(); try {
        f.states[QUERY] = snapshot90(data); const t = f.render();
        for (const label of ['Excel', 'PDF']) { const b = button90(t, label); expect(b.props.disabled).toBe(true); await b.props.onClick(); }
        expect(f.imports).toEqual([]); expect(f.downloads).toEqual([]); expect(f.sheets).toEqual([]); expect(f.tables).toEqual([]);
      } finally { f.unmount(); }
    }
  });
  it('full Excel/PDF preserva campo-a-campo e colunas/body do export original integral', async () => {
    const old = ui90(true), fresh = ui90(); try {
      fresh.states[QUERY] = snapshot90(dto90([PAID90, CANCELLED90, ADDITIONAL90], false));
      await button90(old.render(), 'Excel').props.onClick(); await button90(fresh.render(), 'Excel').props.onClick();
      expect(fresh.sheets[0].columns).toEqual(old.sheets[0].columns); expect(fresh.sheets[0].rows).toEqual(old.sheets[0].rows);
      await button90(old.render(), 'PDF').props.onClick(); await button90(fresh.render(), 'PDF').props.onClick();
      expect(fresh.tables).toEqual(old.tables); expect(fresh.downloads.map(x => x.kind)).toEqual(['excel', 'pdf']);
      const t = fresh.render(); expect(text(t)).toContain('1 pagas reais'); expect(text(t)).toContain('1 canceladas');
      expect(text(t)).toContain('Referência registrada51'); expect(text(t)).toContain('75,00'); expect(text(t)).toContain('Original histórico: R$ 500.00'); expect(text(t)).toContain('Arquivada');
    } finally { old.unmount(); fresh.unmount(); }
  });
  it.each(['owner-ABA', 'scope-ABA', 'filtro', 'unmount', 'latefatal', 'partial'])('export após await import revogado por %s: zero download', async mode => {
    const f = ui90(), wait = deferred(); try {
      f.states[QUERY] = snapshot90(dto90([ADDITIONAL90], false)); f.importWork.exceljs = () => wait.promise;
      const exportA = button90(f.render(), 'Excel').props.onClick; const work = exportA(); await tick();
      if (mode === 'owner-ABA') {
        f.states['auth.me'] = snapshot90({ id: 42 }); f.states[SESSION] = snapshot90({ ownerId: 42, sessionScope: SCOPE_B90 }); f.render(false);
        f.states['auth.me'] = snapshot90({ id: 41 }); f.states[SESSION] = snapshot90({ ownerId: 41, sessionScope: SCOPE_A90 }); f.render(false);
      } else if (mode === 'scope-ABA') {
        f.states[SESSION] = snapshot90({ ownerId: 41, sessionScope: SCOPE_B90 }); f.render(false);
        f.states[SESSION] = snapshot90({ ownerId: 41, sessionScope: SCOPE_A90 }); f.render(false);
      } else if (mode === 'filtro') useFilter(f, 'changed');
      else if (mode === 'unmount') f.unmount();
      else if (mode === 'latefatal') { f.states[QUERY] = snapshot90(dto90(), { isError: true, error: new Error('late') }); f.render(false); }
      else { f.states[QUERY] = snapshot90(dto90()); f.render(false); }
      wait.resolve(f.modules.exceljs); await work; expect(f.downloads).toEqual([]); expect(f.sheets).toEqual([]);
    } finally { wait.resolve(f.modules.exceljs); f.unmount(); }
  });
  it('overlap Excel/PDF bloqueado na ref antes do rerender; revogação após writeBuffer impede click', async () => {
    const f = ui90(), buffer = deferred(); try {
      f.states[QUERY] = snapshot90(dto90([ADDITIONAL90], false)); f.importWork.buffer = () => buffer.promise;
      const t = f.render(); const first = button90(t, 'Excel').props.onClick(); await tick();
      await button90(t, 'PDF').props.onClick(); expect(f.imports).toEqual(['exceljs']);
      f.states['auth.me'] = snapshot90(null); hidden(f.render(false)); buffer.resolve(new Uint8Array([1])); await first; expect(f.downloads).toEqual([]);
    } finally { buffer.resolve(new Uint8Array([1])); f.unmount(); }
  });
  it('PDF confere após cada import e antes/depois save; parcial durante import não salva', async () => {
    const f = ui90(), wait = deferred(); try {
      f.states[QUERY] = snapshot90(dto90([ADDITIONAL90], false)); f.importWork['jspdf-autotable'] = () => wait.promise;
      const work = button90(f.render(), 'PDF').props.onClick(); await tick();
      f.states[QUERY] = snapshot90(dto90()); f.render(false); wait.resolve(f.modules['jspdf-autotable']); await work;
      expect(f.downloads).toEqual([]); expect(f.tables).toEqual([]);
    } finally { wait.resolve(f.modules['jspdf-autotable']); f.unmount(); }
  });
});

describe('UI01: handlers antigos revogados e guard pós-save', () => {
  it('retry overlap não duplica; unmount após await auth não chama sessão/lista', async () => {
    const f = ui90(), wait = deferred(); try {
      f.states['auth.me'] = snapshot90({ id: 41 }, { isError: true, error: new Error('auth') });
      f.work['auth.me'] = () => wait.promise;
      const retry = button90(f.render(), 'Reconsultar parcelas').props.onClick;
      retry(); retry(); await tick(); expect(f.actions.map(x => x.path)).toEqual(['auth.me']);
      f.unmount(); wait.resolve(snapshot90({ id: 41 })); await tick();
      expect(f.actions.map(x => x.path)).toEqual(['auth.me']);
    } finally { wait.resolve(snapshot90(null)); f.unmount(); }
  });
  it('B onSuccess/capture antigo é inerte após filtro/ABA, antes de cleanup', async () => {
    const f = ui90(); try {
      const t = f.render(); const child = treeNodes(t, (n: any) => n.type === 'RecebimentoValidado')[0];
      const card = treeNodes(t, (n: any) => n.type === 'Card' && n.props?.onClickCapture)[0];
      useFilter(f, 'x'); child.props.onSuccess(); expect(f.actions).toEqual([]);
      let prevented = 0, stopped = 0; card.props.onClickCapture({ preventDefault: () => prevented++, stopPropagation: () => stopped++ });
      expect([prevented, stopped]).toEqual([1, 1]);
    } finally { f.unmount(); }
  });
  it('pós-save revogado não emite toast de sucesso na seleção seguinte', async () => {
    const f = ui90(); try {
      f.states[QUERY] = snapshot90(dto90([ADDITIONAL90], false));
      f.modules.jspdf = { default: class { setFontSize() {} text() {} save(name: string) {
        f.downloads.push({ kind: 'pdf', name }); f.states['auth.me'] = snapshot90(null); f.render(false);
      } } };
      await button90(f.render(), 'PDF').props.onClick(); expect(f.downloads).toHaveLength(1);
      expect(f.bindings.toast.success).not.toHaveBeenCalled();
    } finally { f.unmount(); }
  });
});

// FINAL02: adições causais. Nenhum caso foi executado nesta preparação privada.
import { ui90Final02 } from './parcelasCobertura90.ui-fixture';
function readyFinal02(f: ReturnType<typeof ui90Final02>) {
  f.accept(SESSION); f.accept(QUERY); return f.current;
}
function quietFinal02(f: ReturnType<typeof ui90Final02>) {
  expect(f.downloads).toEqual([]); expect(f.actions).toEqual([]); expect(f.denied).not.toHaveBeenCalled();
  expect(f.bindings.toast.success).not.toHaveBeenCalled(); expect(f.bindings.toast.error).not.toHaveBeenCalled();
}
describe('FINAL02 UI90-01: observer remoto estável e Input reconciliável durante busca/loading/retry', () => {
  it('digita sequência longa mantendo identidade/foco/seleção hooktree; zero auth/session/reader novos e snapshots/children antigos revogados', async () => {
    const f = ui90Final02(), wait = deferred(); try {
      f.states[QUERY] = snapshot90(dto90([ADDITIONAL90], false)); f.importWork.exceljs = () => wait.promise;
      const first = f.render(), identity = f.inputIdentity(); f.focusInput();
      const oldChild = treeNodes(first, (n: any) => n.type === 'RecebimentoValidado')[0];
      const oldCard = treeNodes(first, (n: any) => n.type === 'Card' && n.props?.onClickCapture)[0];
      const oldExcel = button90(first, 'Excel').props.onClick, oldPDF = button90(first, 'PDF').props.onClick;
      const exporting = oldExcel(); await tick(); const starts = f.starts.slice();
      const hashes = [qhash(f.call(QUERY)), qhash(f.call(SESSION))];
      const remoteInput = f.call(QUERY).input, remoteObserver = f.observers.get(QUERY).identity;
      const phrase = 'Obrigação A procura local contínua';
      for (let i = 1; i <= phrase.length; i++) {
        const value = phrase.slice(0, i); f.type(value); await tick();
        expect(f.inputIdentity()).toBe(identity); expect(f.focusIdentity()).toBe(identity);
        expect(f.selection()).toEqual([value.length, value.length]);
        expect(treeNodes(f.current, (n: any) => n.type === 'Input')[0].props.value).toBe(value);
        expect([qhash(f.call(QUERY)), qhash(f.call(SESSION))]).toEqual(hashes);
        expect(f.call(QUERY).input).toBe(remoteInput); expect(f.observers.get(QUERY).identity).toBe(remoteObserver);
        expect(f.starts).toEqual(starts); expect(f.calls.map((c: any) => c.path)).toEqual(['auth.me', SESSION, QUERY]);
      }
      f.type(''); await tick(); // Busca ABA não reanima seleção/ticket anteriores.
      oldChild.props.onSuccess(); let prevented = 0, stopped = 0;
      oldCard.props.onClickCapture({ preventDefault: () => prevented++, stopPropagation: () => stopped++ });
      expect([prevented, stopped]).toEqual([1, 1]);
      wait.resolve(f.modules.exceljs); await exporting; await tick();
      await oldExcel(); await oldPDF(); quietFinal02(f); expect(f.sheets).toEqual([]); expect(f.tables).toEqual([]);
      expect(f.imports).toEqual(['exceljs']); expect(button90(f.current, 'Excel').props.disabled).toBe(false);
    } finally { wait.resolve(f.modules.exceljs); f.unmount(); }
  });
  it('filtro remoto muda epoch/hash e mascara tudo financeiro; Input permanece no mesmo lugar durante pending/paused/erro/retry', async () => {
    const f = ui90Final02(), retryWait = deferred(); try {
      f.render(); f.focusInput(); const identity = f.inputIdentity(), oldHash = qhash(f.call(QUERY)), starts = f.starts.length;
      treeNodes(f.current, (n: any) => n.type === 'Select')[0].props.onValueChange('mensal'); await tick();
      expect(qhash(f.call(QUERY))).not.toBe(oldHash); expect(f.starts.length).toBe(starts + 1); hidden(f.current);
      expect(treeNodes(f.current, (n: any) => ['RecebimentoValidado', 'Card'].includes(n.type))).toEqual([]);
      expect(f.inputIdentity()).toBe(identity); expect(f.focusIdentity()).toBe(identity);
      f.type('procura durante loading'); await tick(); hidden(f.current); const pendingHash = qhash(f.call(QUERY));
      f.accept(QUERY); expect(text(f.current)).toContain('Contrato #1');
      for (const flags of [{ fetchStatus: 'paused' }, { isError: true, error: Error('reader') }, { isFetching: true, fetchStatus: 'fetching' }]) {
        f.states[QUERY] = snapshot90(dto90(), flags); f.render(); hidden(f.current);
        expect(f.inputIdentity()).toBe(identity); expect(f.focusIdentity()).toBe(identity);
        expect(qhash(f.call(QUERY))).toBe(pendingHash);
      }
      f.states[QUERY] = snapshot90(dto90(), { isError: true, error: Error('retry') }); f.render();
      f.work[SESSION] = () => retryWait.promise; button90(f.current, 'Reconsultar parcelas').props.onClick(); await tick();
      f.type('procura durante retry'); await tick(); hidden(f.current);
      expect(f.inputIdentity()).toBe(identity); expect(f.focusIdentity()).toBe(identity);
      retryWait.resolve(snapshot90({ ownerId: 41, sessionScope: SCOPE_A90 })); await tick();
      expect(f.actions.map((a: any) => a.path)).toEqual([SESSION]); // Busca revogou o continuation antes de query.refetch.
      expect(f.downloads).toEqual([]); expect(f.denied).not.toHaveBeenCalled();
    } finally { retryWait.resolve(snapshot90(null)); f.unmount(); }
  });
});
describe('FINAL02 UI90-02: settle antigo libera consumidor atual só por identidade request/mount', () => {
  it.each(['Excel', 'PDF'])('%s A settle depois de B estável agenda reatividade, não efeito antigo; voo novo permanece ocupado até próprio settle', async label => {
    const f = ui90Final02(), wait = deferred(), newWait = deferred(); try {
      f.states[QUERY] = snapshot90(dto90([ADDITIONAL90], false));
      const module = label === 'Excel' ? 'exceljs' : 'jspdf'; f.importWork[module] = () => wait.promise;
      const old = button90(f.render(), label).props.onClick, work = old(); await tick();
      f.focusInput(); f.type('Obrigação'); await tick(); const stableB = f.current;
      expect(button90(stableB, 'Excel').props.disabled).toBe(true); expect(button90(stableB, 'PDF').props.disabled).toBe(true);
      const renders = f.renders.length, updates = f.updates.length;
      wait.resolve(f.modules[module]); await work; await tick();
      expect(f.renders.length).toBeGreaterThan(renders); expect(f.updates.length).toBeGreaterThan(updates);
      expect(button90(f.current, 'Excel').props.disabled).toBe(false); expect(button90(f.current, 'PDF').props.disabled).toBe(false);
      quietFinal02(f); expect(f.sheets).toEqual([]); expect(f.tables).toEqual([]);
      f.importWork[module] = () => newWait.promise; const next = button90(f.current, label).props.onClick(); await tick();
      expect(button90(f.current, label).props.disabled).toBe(true); await old(); await tick();
      expect(button90(f.current, label).props.disabled).toBe(true); // callback antigo não adota nem libera voo novo.
      newWait.resolve(f.modules[module]); await next; await tick();
      expect(f.downloads).toHaveLength(1); expect(button90(f.current, label).props.disabled).toBe(false);
    } finally { wait.resolve(f.modules.exceljs); newWait.resolve(f.modules.exceljs); f.unmount(); }
  });
  it.each(['owner-ABA', 'scope-ABA', 'busca-ABA', 'unmount'])('export revogado %s não adota resultado/toast; cleanup sem unmounted setState', async mode => {
    const f = ui90Final02(), wait = deferred(); try {
      f.states[QUERY] = snapshot90(dto90([ADDITIONAL90], false)); f.importWork.buffer = () => wait.promise;
      const work = button90(f.render(), 'Excel').props.onClick(); await tick();
      if (mode === 'busca-ABA') { f.focusInput(); f.type('x'); await tick(); f.type(''); await tick(); }
      else if (mode === 'unmount') f.unmount();
      else {
        if (mode === 'owner-ABA') { f.states['auth.me'] = snapshot90({ id: 42 }); f.states[SESSION] = snapshot90({ ownerId: 42, sessionScope: SCOPE_B90 }); }
        else f.states[SESSION] = snapshot90({ ownerId: 41, sessionScope: SCOPE_B90 });
        f.render(); readyFinal02(f);
        f.states['auth.me'] = snapshot90({ id: 41 }); f.states[SESSION] = snapshot90({ ownerId: 41, sessionScope: SCOPE_A90 });
        f.render(); readyFinal02(f); expect(button90(f.current, 'Excel').props.disabled).toBe(true);
      }
      const updates = f.updates.length; wait.resolve(new Uint8Array([1])); await work; await tick(); quietFinal02(f);
      if (mode === 'unmount') { expect(f.updates.length).toBe(updates); expect(f.updates.some((u: any) => !u.mounted)).toBe(false); }
      else expect(button90(f.current, 'Excel').props.disabled).toBe(false);
    } finally { wait.resolve(new Uint8Array([1])); f.unmount(); }
  });
  it.each(['busca-ABA', 'owner-ABA', 'scope-ABA', 'unmount'])('retry A %s settle não chama continuação velha e B reabilita sem outer render', async mode => {
    const f = ui90Final02(), wait = deferred(), nextWait = deferred(); try {
      f.states[QUERY] = snapshot90(dto90(), { isError: true, error: Error('reader') }); f.work[SESSION] = () => wait.promise;
      const old = button90(f.render(), 'Reconsultar parcelas').props.onClick; old(); old(); await tick();
      if (mode === 'unmount') f.unmount();
      else if (mode === 'busca-ABA') { f.focusInput(); f.type('x'); await tick(); f.type(''); await tick(); }
      else {
        if (mode === 'owner-ABA') { f.states['auth.me'] = snapshot90({ id: 42 }); f.states[SESSION] = snapshot90({ ownerId: 42, sessionScope: SCOPE_B90 }); }
        else f.states[SESSION] = snapshot90({ ownerId: 41, sessionScope: SCOPE_B90 });
        f.render(); readyFinal02(f); f.states['auth.me'] = snapshot90({ id: 41 });
        f.states[SESSION] = snapshot90({ ownerId: 41, sessionScope: SCOPE_A90 }); f.render(); readyFinal02(f);
      }
      if (mode !== 'unmount') expect(button90(f.current, 'Reconsultar parcelas').props.disabled).toBe(true);
      const updates = f.updates.length, renders = f.renders.length;
      wait.resolve(snapshot90({ ownerId: 41, sessionScope: SCOPE_A90 })); await tick();
      expect(f.actions.map((a: any) => a.path)).toEqual([SESSION]); expect(f.downloads).toEqual([]); expect(f.denied).not.toHaveBeenCalled();
      expect(f.bindings.toast.success).not.toHaveBeenCalled(); expect(f.bindings.toast.error).not.toHaveBeenCalled(); hidden(f.current);
      if (mode === 'unmount') expect(f.updates.length).toBe(updates);
      else {
        expect(f.renders.length).toBeGreaterThan(renders); expect(button90(f.current, 'Reconsultar parcelas').props.disabled).toBe(false);
        f.work[SESSION] = () => nextWait.promise; button90(f.current, 'Reconsultar parcelas').props.onClick(); await tick();
        expect(button90(f.current, 'Reconsultar parcelas').props.disabled).toBe(true); old(); await tick();
        expect(f.actions.map((a: any) => a.path)).toEqual([SESSION, SESSION]); expect(button90(f.current, 'Reconsultar parcelas').props.disabled).toBe(true);
        f.focusInput(); f.type('revoga novo'); await tick(); nextWait.resolve(snapshot90(null)); await tick();
        expect(button90(f.current, 'Reconsultar parcelas').props.disabled).toBe(false);
      }
    } finally { wait.resolve(snapshot90(null)); nextWait.resolve(snapshot90(null)); f.unmount(); }
  });
  it.each(['export', 'retry'])('%s ownership defense: finally antigo não limpa request novo (whitebox de identidade, não fluxo de overlap)', async kind => {
    const f = ui90Final02(), wait = deferred(); try {
      f.states[QUERY] = snapshot90(dto90([ADDITIONAL90], false), kind === 'retry' ? { isError: true, error: Error('retry') } : {});
      let work: any;
      if (kind === 'export') { f.importWork.exceljs = () => wait.promise; work = button90(f.render(), 'Excel').props.onClick(); }
      else { f.work[SESSION] = () => wait.promise; button90(f.render(), 'Reconsultar parcelas').props.onClick(); }
      await tick();
      // Request refs identificadas estruturalmente, sem índices mágicos de hooks.
      const flight = f.hooks.slots.find((s: any) => s?.current?.selecao && !s.current.data);
      expect(flight).toBeDefined(); const ticketOld = flight.current, ticketNew = Object.freeze({ selecao: ticketOld.selecao });
      const busySlot = f.hooks.slots.findIndex((s: any) => s === ticketOld); expect(busySlot).toBeGreaterThanOrEqual(0);
      flight.current = ticketNew; f.hooks.slots[busySlot] = ticketNew;
      f.focusInput(); f.type('revogado'); await tick(); const updates = f.updates.length;
      wait.resolve(kind === 'export' ? f.modules.exceljs : snapshot90({ ownerId: 41, sessionScope: SCOPE_A90 }));
      if (work) await work; await tick();
      expect(flight.current).toBe(ticketNew); expect(f.hooks.slots[busySlot]).toBe(ticketNew); expect(f.updates.length).toBe(updates);
      expect(f.downloads).toEqual([]); expect(f.denied).not.toHaveBeenCalled();
      expect(f.bindings.toast.success).not.toHaveBeenCalled(); expect(f.bindings.toast.error).not.toHaveBeenCalled();
    } finally { wait.resolve(snapshot90(null)); f.unmount(); }
  });
});

describe('FINAL02: retry por fronteira await e rejeição antiga', () => {
  it.each(['auth', 'session', 'query'])('retry %s settle não adota resultado antigo nem continua refetch; libera B erro estável', async phase => {
    const f = ui90Final02(), wait = deferred(); try {
      f.states[QUERY] = snapshot90(dto90(), { isError: true, error: Error('reader') });
      if (phase === 'auth') {
        f.states['auth.me'] = snapshot90({ id: 41 }, { isError: true, error: Error('auth') }); f.work['auth.me'] = () => wait.promise;
      } else if (phase === 'session') f.work[SESSION] = () => wait.promise;
      else f.work[QUERY] = () => wait.promise;
      f.render(); button90(f.current, 'Reconsultar parcelas').props.onClick(); await tick();
      const expectedActions = phase === 'auth' ? ['auth.me'] : phase === 'session' ? [SESSION] : [SESSION, QUERY];
      expect(f.actions.map((a: any) => a.path)).toEqual(expectedActions);
      f.focusInput(); f.type('B estável'); await tick();
      expect(button90(f.current, 'Reconsultar parcelas').props.disabled).toBe(true); const renders = f.renders.length;
      wait.resolve(phase === 'auth' ? snapshot90({ id: 41 }) : phase === 'session' ? snapshot90({ ownerId: 41, sessionScope: SCOPE_A90 }) : snapshot90(dto90([ADDITIONAL90], false)));
      await tick(); expect(f.actions.map((a: any) => a.path)).toEqual(expectedActions);
      expect(f.renders.length).toBeGreaterThan(renders); expect(button90(f.current, 'Reconsultar parcelas').props.disabled).toBe(false);
      hidden(f.current); expect(f.states[QUERY].isError).toBe(true); expect(f.downloads).toEqual([]);
      expect(f.bindings.toast.success).not.toHaveBeenCalled(); expect(f.bindings.toast.error).not.toHaveBeenCalled(); expect(f.denied).not.toHaveBeenCalled();
    } finally { wait.resolve(snapshot90(null)); f.unmount(); }
  });
  it.each(['exceljs', 'buffer', 'jspdf-autotable'])('rejeição antiga em %s libera B sem toast nem download', async boundary => {
    const f = ui90Final02(), wait = deferred(); try {
      f.states[QUERY] = snapshot90(dto90([ADDITIONAL90], false)); f.importWork[boundary] = () => wait.promise;
      const work = button90(f.render(), boundary === 'jspdf-autotable' ? 'PDF' : 'Excel').props.onClick(); await tick();
      f.focusInput(); f.type('Obrigação'); await tick(); expect(button90(f.current, 'Excel').props.disabled).toBe(true);
      wait.reject(Error('old rejection')); await work; await tick();
      expect(button90(f.current, 'Excel').props.disabled).toBe(false); expect(button90(f.current, 'PDF').props.disabled).toBe(false); quietFinal02(f);
    } finally { wait.resolve(null); f.unmount(); }
  });
});
