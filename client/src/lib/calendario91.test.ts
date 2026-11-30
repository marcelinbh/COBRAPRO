// @vitest-environment node
/** PREPARADO91, NÃO EXECUTADO. Cal01 RO/AST fixture; sem forced render no segundo
 * clique semanal. Modelo hooks não prova scheduler/DOM/React19/concurrency. */
import { describe, expect, it } from 'vitest';
import { calendarUI90, nodes90, text90, button90, modules90 } from './calendario90.harness';
import { B90, MIXED90, FULL90, ALL_A90, OWNER90, SCOPE90, SCOPE_ALT90, snapshot90 } from './calendario90.fixture';
const Q = 'parcelas.listCobertura90', S = 'contratos.historicoSessao', AUTH = 'auth.me';
const PARTIAL91 = { ...MIXED90, validatedContractCollectors: [{ contratoId: 202, koletorId: 301 }] };
const SECOND_B91 = { ...B90, id: 211, contratoId: 212, clienteId: 213, clienteNome: 'Outro B sintético' };
const TWO_CONTRACTS91 = { ...MIXED90, rows: [B90, SECOND_B91],
  validatedContractCollectors: [{ contratoId: 202, koletorId: 301 }, { contratoId: 212, koletorId: null }, { contratoId: 222, koletorId: 302 }],
  coverage: { scopedContracts: 4, validatedContracts: 3, unavailableContracts: 1,
    scopedParcelas: 5, validatedParcelas: 4, returnedParcelas: 2, complete: false, filterMembership: 'unknown' } };
function day91(tree: any, day = '2026-11-30') {
  const cell = nodes90(tree, n => n.props?.['aria-label']?.startsWith('Dia ' + day + ':'))[0];
  expect(cell).toBeDefined(); return cell;
}
function selectedWeek91(f: ReturnType<typeof calendarUI90>) {
  button90(f.render(), 'Semanal').props.onClick();
  day91(f.render()).props.onClick(); return f.render();
}
function actions91(tree: any) {
  return { whatsapp: button90(tree, 'WhatsApp').props.onClick,
    menu: button90(tree, 'Ver contrato').props.onClick,
    financial: nodes90(tree, n => n.type === 'RecebimentoValidado')[0].props.onSuccess,
    capture: nodes90(tree, n => !!n.props?.onClickCapture)[0].props.onClickCapture };
}
function capture91(fn: (event: any) => void) {
  let prevented = 0, stopped = 0; fn({ preventDefault: () => prevented++, stopPropagation: () => stopped++ });
  return [prevented, stopped];
}
describe('CAL90-02 regressão aditiva — no-op semanal sem render intermediário', () => {
  it('segundo clique da mesma célula não revoga capture/lembrete atuais sem render', () => {
    const f = calendarUI90(); try {
      f.states[Q] = snapshot90(PARTIAL91); const tree = selectedWeek91(f), a = actions91(tree);
      const values = [f.values[0], f.values[1], f.values[6]];
      // Intencionalmente NÃO chama f.render() entre clique no-op e callbacks.
      day91(tree).props.onClick(); expect([f.values[0], f.values[1], f.values[6]]).toEqual(values);
      expect(capture91(a.capture)).toEqual([0, 0]); a.whatsapp(); expect(f.opened).toHaveLength(1);
      expect(f.actions).toEqual([]);
    } finally { f.unmount(); }
  });
  it.each(['menu', 'financial'])('no-op preserva ação atual %s sem render forçado', async kind => {
    const f = calendarUI90(); try {
      f.states[Q] = snapshot90(PARTIAL91); const tree = selectedWeek91(f), a = actions91(tree);
      day91(tree).props.onClick();
      if (kind === 'menu') { a.menu(); expect(f.navigated).toEqual(['/emprestimos/202']); }
      else { a.financial(); await Promise.resolve(); expect(f.actions).toEqual([AUTH]); }
    } finally { f.unmount(); }
  });
  it('grupo agendado mantém timers no segundo clique igual, mas data real revoga restante antes do render', () => {
    const f = calendarUI90(); try {
      f.states[Q] = snapshot90({ ...PARTIAL91, rows: [B90, { ...B90, id: 206 }], coverage: { ...PARTIAL91.coverage, returnedParcelas: 2 } });
      const tree = selectedWeek91(f), send = nodes90(tree, n => n.type === 'button' && text90(n).includes('Enviar WhatsApp'))[0];
      send.props.onClick(); expect(f.timers).toHaveLength(2);
      day91(tree).props.onClick(); f.timers[0](); expect(f.opened).toHaveLength(1);
      day91(tree, '2026-12-01').props.onClick(); f.timers[1](); expect(f.opened).toHaveLength(1);
    } finally { f.unmount(); }
  });
  it.each(['day', 'month-day', 'month', 'collector', 'owner', 'scope', 'route'])('mudança real %s ainda revoga callbacks/menu/financeiro antigos', async reason => {
    const f = calendarUI90(); try {
      f.states[Q] = snapshot90(PARTIAL91); const tree = selectedWeek91(f), a = actions91(tree);
      if (reason === 'day') day91(tree, '2026-11-29').props.onClick(); // unknown A permite seleção, tripla distinta.
      if (reason === 'month-day') day91(tree, '2026-12-01').props.onClick();
      if (reason === 'month') { f.values[0] = 11; f.render(false); }
      if (reason === 'collector') nodes90(tree, n => n.type === 'Select')[0].props.onValueChange('302');
      if (reason === 'owner') { f.states[AUTH] = snapshot90({ id: 42 }); f.render(false); }
      if (reason === 'scope') { f.states[S] = snapshot90({ ownerId: OWNER90, sessionScope: SCOPE_ALT90 }); f.render(false); }
      if (reason === 'route') { f.route.path = '/outra'; f.render(false); }
      // Eventos de data/collector são verificados sem render; owner/scope/route são observados em render.
      expect(capture91(a.capture)).toEqual([1, 1]); a.whatsapp(); a.menu(); a.financial(); await Promise.resolve();
      expect(f.opened).toEqual([]); expect(f.navigated).toEqual([]); expect(f.actions).toEqual([]);
    } finally { f.unmount(); }
  });
});
describe('CAL90-01 collectors91 — somente B por metadado contrato, sem atribuição A', () => {
  it('map filtra B por contrato; null fica Todos e específico sem metadados continua aviso90', () => {
    const { boundary: b } = modules90();
    expect(b.filtrarCobradorCalendario91(TWO_CONTRACTS91, '301').rows.map((p: any) => p.id)).toEqual([201]);
    expect(b.filtrarCobradorCalendario91(TWO_CONTRACTS91, '302')).toEqual({ bloqueado: false, rows: [] });
    expect(b.filtrarCobradorCalendario91(TWO_CONTRACTS91, 'todos').rows.map((p: any) => p.id)).toEqual([201, 211]);
    expect(b.filtrarCobradorCalendario91(MIXED90, '301')).toEqual({ bloqueado: true, rows: [] });
    for (const invalid of ['null', '', '0301', '-1', '2147483648']) expect(b.filtrarCobradorCalendario91(TWO_CONTRACTS91, invalid).bloqueado).toBe(true);
  });
  it.each(['mensal', 'semanal', 'lista'])('modo %s: cobrador específico mostra apenas B correspondente, counts pré-filtro e A unknown estáveis', mode => {
    const f = calendarUI90(); try {
      f.states[Q] = snapshot90(TWO_CONTRACTS91); f.values[2] = mode;
      nodes90(f.render(), n => n.type === 'Select')[0].props.onValueChange('301');
      let tree = f.render(); expect(text90(tree)).toContain('4 contratos no escopo'); expect(text90(tree)).toContain('3 comprovados B');
      expect(text90(tree)).not.toContain('Filtro por cobrador não comprovável');
      expect(text90(tree)).toContain('Contrato #101');
      const a = nodes90(tree, n => n.props?.['data-calendario90-placeholder'] === 'A'); expect(a).toHaveLength(1);
      expect(text90(a[0])).not.toMatch(/Cobrador|301|302|R\$|2026|PIX|WhatsApp/);
      const openDay = mode === 'lista'
        ? nodes90(tree, n => n.type === 'div' && typeof n.props?.onClick === 'function' && text90(n).includes('30 de Novembro'))[0]
        : day91(tree);
      expect(openDay).toBeDefined(); openDay.props.onClick(); tree = f.render();
      expect(text90(tree)).toContain('B sintético'); expect(text90(tree)).not.toContain('Outro B sintético');
      expect(nodes90(tree, n => n.type === 'RecebimentoValidado').map(n => n.props.parcelaId)).toEqual([201]);
      expect(Object.keys(f.call(Q).input).sort()).toEqual(['arquivo', 'sessionScope']);
      expect(f.call(Q).input).toEqual({ arquivo: 'operacional', sessionScope: SCOPE90 });
      expect(f.calls.filter(c => c.path === Q)).toHaveLength(1); expect(f.denied).not.toHaveBeenCalled();
    } finally { f.unmount(); }
  });
  it('BNone zero sob específico com A não confirma vazio; Todos restaura inclusive null', () => {
    const f = calendarUI90(); try {
      f.states[Q] = snapshot90(TWO_CONTRACTS91); nodes90(f.render(), n => n.type === 'Select')[0].props.onValueChange('302');
      let tree = f.render(); expect(text90(tree)).toContain('Não é vazio confirmado'); expect(text90(tree)).toContain('Contrato #101');
      expect(nodes90(tree, n => n.type === 'RecebimentoValidado')).toHaveLength(0);
      nodes90(tree, n => n.type === 'Select')[0].props.onValueChange('todos'); tree = f.render(); day91(tree).props.onClick();
      tree = f.render(); expect(text90(tree)).toContain('Outro B sintético');
    } finally { f.unmount(); }
  });
  it('ausência extensão segue aviso honesto; presente inválido mascara globalmente', () => {
    const f = calendarUI90(); try {
      nodes90(f.render(), n => n.type === 'Select')[0].props.onValueChange('301');
      expect(text90(f.render())).toContain('Filtro por cobrador não comprovável');
      f.states[Q] = snapshot90({ ...PARTIAL91, validatedContractCollectors: [{ contratoId: 202, koletorId: '301' }] });
      const tree = f.render(); expect(text90(tree)).toContain('Consulta indisponível');
      expect(text90(tree)).not.toContain('Contrato #101'); expect(text90(tree)).not.toContain('B sintético');
    } finally { f.unmount(); }
  });
  it('coletores stale/erro não exibem lista antiga; Todos acessível e associação não vem da lista', () => {
    const f = calendarUI90(); try {
      f.states[Q] = snapshot90(PARTIAL91); nodes90(f.render(), n => n.type === 'Select')[0].props.onValueChange('301');
      f.states['koletores.list'] = snapshot90([{ id: 999, nome: 'Cobrador stale proibido' }], { isFetching: true, fetchStatus: 'fetching' });
      const tree = f.render(); expect(text90(tree)).not.toContain('Cobrador stale proibido'); expect(text90(tree)).toContain('Todos');
      day91(tree).props.onClick(); expect(text90(f.render())).toContain('B sintético');
    } finally { f.unmount(); }
  });
  it('Aall metadata[] específico segue unknown sem inferência collector', () => {
    const f = calendarUI90(); try {
      f.states[Q] = snapshot90({ ...ALL_A90, validatedContractCollectors: [], coverage: { ...ALL_A90.coverage, scopedParcelas: 0 } });
      nodes90(f.render(), n => n.type === 'Select')[0].props.onValueChange('301');
      const tree = f.render(); expect(text90(tree)).toContain('Contrato #101'); expect(text90(tree)).toContain('Não é vazio confirmado');
      expect(text90(tree)).not.toContain('Filtro por cobrador não comprovável');
      expect(nodes90(tree, n => n.type === 'RecebimentoValidado')).toHaveLength(0);
    } finally { f.unmount(); }
  });
  it('full específico BNone confirma só critério vazio sem mudar global null', () => {
    const f = calendarUI90(); try {
      f.states[Q] = snapshot90({ ...FULL90, validatedContractCollectors: [{ contratoId: 202, koletorId: null }] });
      nodes90(f.render(), n => n.type === 'Select')[0].props.onValueChange('301'); const tree = f.render();
      expect(text90(tree)).toContain('Nenhuma parcela comprovada correspondente ao mês/filtro');
      expect(text90(tree)).toContain('Totais globais: não calculados'); expect(text90(tree)).not.toContain('Filtro por cobrador não comprovável');
    } finally { f.unmount(); }
  });
});
