// @vitest-environment node
/** Correção100 privada: PREPARADA, NÃO EXECUTADA.
 * Importa/transpila via Vitest as fontes TSX reais completas, não cópias do handler.
 * Fixture original adjacente; mesmas entradas e hooks em memória do harness69.
 * Não é ReactDOM/E2E. Sem DB, SQL, rede ou browser; timers virtuais.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as React from 'react';

const h = vi.hoisted(() => ({
  current: null as any,
  quote: vi.fn(), edit: vi.fn(), recover: vi.fn(), invalidate: vi.fn(), refetch: vi.fn(),
  forbidden: vi.fn((): never => { throw Error('Fronteira100 proibida'); }),
  capEnabled: true, capError: false,
}));
vi.mock('react', async original => {
  const actual = await original<typeof React>();
  return { ...actual,
    useState: (initial: any) => {
      const r = h.current, i = r.cursor++;
      if (!(i in r.values)) r.values[i] = typeof initial === 'function' ? initial() : initial;
      return [r.values[i], (next: any) => {
        r.values[i] = typeof next === 'function' ? next(r.values[i]) : next;
        r.dirty = true; r.writes.push({ i, value: r.values[i] });
      }];
    },
    useRef: (initial: any) => {
      const r = h.current, i = r.cursor++;
      return r.values[i] ?? (r.values[i] = { current: initial });
    },
    useMemo: (fn: any, deps: any[]) => {
      const r = h.current, i = r.cursor++;
      if (!r.deps[i] || deps.some((v, n) => v !== r.deps[i][n])) {
        r.values[i] = fn(); r.deps[i] = deps;
      }
      return r.values[i];
    },
    useEffect: (fn: any, deps: any[]) => {
      const r = h.current, i = r.cursor++;
      if (!r.deps[i] || deps.some((v, n) => v !== r.deps[i][n])) {
        r.effects.push(() => { r.cleanups[i]?.(); r.cleanups[i] = fn(); }); r.deps[i] = deps;
      }
    },
  };
});
vi.mock('@/components/ui/button', () => ({ Button: 'button' }));
vi.mock('@/components/ui/input', () => ({ Input: 'input' }));
vi.mock('@/components/ui/textarea', () => ({ Textarea: 'textarea' }));
vi.mock('@/lib/trpc', () => ({ trpc: {
  useUtils: () => ({ contasPagar: { listar: { invalidate: h.invalidate }, resumo: { invalidate: h.invalidate } } }),
  despesas69: {
    capacidades: { useQuery: () => ({ data: { habilitado: h.capEnabled }, isError: h.capError, refetch: h.refetch }) },
    cotar: { useMutation: () => ({ mutateAsync: h.quote }) },
    editar: { useMutation: () => ({ mutateAsync: h.edit }) },
    recuperar: { useMutation: () => ({ mutateAsync: h.recover }) },
  },
} }));
import Candidate from '../client/src/components/EdicaoDespesa69';
import Original from '../client/src/components/EdicaoDespesa69.original100';
import { Despesas69Journal } from '../client/src/lib/despesas69Journal';

const BASE_SHA256 = '1f28009a605f9ac440836dbe3bcadd32b5f8722226868823d5d2fec72bfe7a0e';
const ORIGINAL_URL = new URL('../client/src/components/EdicaoDespesa69.original100.tsx', import.meta.url);
const CANDIDATE_URL = new URL('../client/src/components/EdicaoDespesa69.tsx', import.meta.url);
const TIMEOUT = 30_000;
const UUID = '20000000-0000-4000-8000-000000000001'; // provenance inerte; jamais randomUUID.
const MESSAGE = 'Cotação69 não confirmada. Tente cotar novamente; nenhuma UUID foi preparada.';
function dto(owner = 7, label = 'Original') {
  return { contrato: 'despesas69_v1', habilitado: true, somenteEstaOcorrencia: true,
    quote49: { contrato: 'despesas49_v1', userId: owner, despesaId: 10,
      origemOperationId: UUID, estadoHash: 'a'.repeat(64), valor: '1.01', habilitado: false,
      semMovimentoCaixa: true, modo: 'sucessao20', original: {
        id: 10, user_id: owner, descricao: label, categoria: 'outros', data_vencimento: '2030-01-31',
        observacoes: null, valor: 1.01, status: 'pendente', data_pagamento: null,
        conta_caixa_id: null, recorrente: false, frequencia: null,
      } },
  };
}
function deferred() {
  let resolve!: (v: any) => void, reject!: (e: any) => void;
  const promise = new Promise<any>((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}
class Memory {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem = vi.fn((k: string, v: string) => { this.m.set(k, v); });
  removeItem = vi.fn((k: string) => { this.m.delete(k); });
}
class Harness {
  values: any[] = []; deps: any[] = []; cleanups: any[] = []; effects: any[] = [];
  cursor = 0; dirty = true; tree: any; writes: any[] = []; mounted = true; owner = 7;
  constructor(readonly Component = Candidate) { instances.push(this); }
  render() {
    if (!this.mounted) throw Error('Harness100 desmontado');
    let turns = 0;
    do {
      this.dirty = false; this.cursor = 0; h.current = this;
      this.tree = this.Component({ userId: this.owner, itens: [{ id: 10, descricao: 'Inerte100', podePagar: true }] });
      this.effects.splice(0).forEach(f => f());
      if (++turns > 30) throw Error('Loop de render100');
    } while (this.dirty);
    return this;
  }
  async flush() {
    for (let i = 0; i < 24; i++) { await Promise.resolve(); if (this.dirty && this.mounted) this.render(); }
    return this;
  }
  unmount() { if (this.mounted) this.cleanups.forEach(f => f?.()); this.mounted = false; this.dirty = false; }
  nodes(type?: string) {
    const found: any[] = [];
    const walk = (n: any) => {
      if (!n) return; if (Array.isArray(n)) return n.forEach(walk); if (typeof n !== 'object') return;
      if (!type || n.type === type) found.push(n); walk(n.props?.children);
    };
    walk(this.tree); return found;
  }
  text(n: any = this.tree): string {
    const walk = (v: any): string => v == null || typeof v === 'boolean' ? '' :
      Array.isArray(v) ? v.map(walk).join(' ') : typeof v === 'object' ? walk(v.props?.children) : String(v);
    return walk(n);
  }
  button(label: string) {
    const node = this.nodes('button').find(n => this.text(n).includes(label));
    if (!node) throw Error(`Botão ausente100: ${label}`); return node;
  }
  field(id: string) { return this.nodes().find(n => n.props?.id === id); }
  select() { this.field('edicao69-id').props.onChange({ target: { value: '10' } }); return this.render(); }
  async click() {
    const n = this.button('Cotar edição69');
    if (n.props.disabled) throw Error('Cotação100 desabilitada');
    n.props.onClick(); this.render(); await this.flush();
  }
  flight() { return this.values.find(v => v && typeof v.current === 'boolean')?.current; }
}
let memory: Memory;
let instances: Harness[];
let prepare: ReturnType<typeof vi.spyOn>;
let run: ReturnType<typeof vi.spyOn>;
const locks = { request: vi.fn(h.forbidden) };
async function advance(r: Harness, ms: number) { await vi.advanceTimersByTimeAsync(ms); await r.flush(); }
function empty(r: Harness) {
  expect(r.field('edicao69-valor')).toBeUndefined();
  expect(r.text()).not.toContain('Valor anterior:');
}
function busy(r: Harness, value: boolean) {
  expect(r.flight()).toBe(value);
  expect(r.button('Revalidar persistência').props.disabled).toBe(value);
  expect(r.button('Cotar edição69').props.disabled).toBe(value);
}
function inert() {
  expect(h.edit).not.toHaveBeenCalled(); expect(h.recover).not.toHaveBeenCalled();
  expect(prepare).not.toHaveBeenCalled(); expect(run).not.toHaveBeenCalled();
  expect(locks.request).not.toHaveBeenCalled(); expect(h.invalidate).not.toHaveBeenCalled();
  expect(h.refetch).not.toHaveBeenCalled(); expect(h.forbidden).not.toHaveBeenCalled();
  expect(memory.m.size).toBe(0); expect(memory.setItem).not.toHaveBeenCalled(); expect(memory.removeItem).not.toHaveBeenCalled();
}
beforeEach(() => {
  vi.useFakeTimers(); vi.resetAllMocks(); instances = []; memory = new Memory();
  h.capEnabled = true; h.capError = false;
  h.forbidden.mockImplementation((): never => { throw Error('Fronteira100 proibida'); });
  h.edit.mockImplementation(h.forbidden); h.recover.mockImplementation(h.forbidden);
  locks.request.mockImplementation(h.forbidden);
  prepare = vi.spyOn(Despesas69Journal.prototype, 'prepare');
  run = vi.spyOn(Despesas69Journal.prototype, 'run');
  vi.stubGlobal('React', React); vi.stubGlobal('window', { sessionStorage: memory });
  vi.stubGlobal('navigator', { locks }); vi.stubGlobal('crypto', { randomUUID: h.forbidden });
  for (const key of ['fetch', 'XMLHttpRequest', 'WebSocket', 'document', 'localStorage', 'sessionStorage']) vi.stubGlobal(key, h.forbidden);
});
afterEach(() => {
  try { inert(); instances.forEach(r => r.unmount()); expect(vi.getTimerCount()).toBe(0); }
  finally { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); }
});

describe('correção100: caracterização original legítima, não RED executado', () => {
  it('original continua pendente após30s: flight/busy ligados, sem formulário ou UUID', async () => {
    const d = deferred(); h.quote.mockReturnValue(d.promise);
    const r = new Harness(Original).render().select(); await r.click();
    await advance(r, TIMEOUT); busy(r, true); empty(r);
    expect(r.text()).not.toContain(MESSAGE); expect(vi.getTimerCount()).toBe(0);
    // A promise continua pendente de propósito; não existe asserção falsa de timeout original.
    r.unmount();
  });
  it('fixture original tem hash pinado; todo texto fora do bloco cotar permanece idêntico', () => {
    const old = readFileSync(ORIGINAL_URL, 'utf8'), candidate = readFileSync(CANDIDATE_URL, 'utf8');
    expect(createHash('sha256').update(old).digest('hex')).toBe(BASE_SHA256);
    const start = '  async function cotar() {', end = '  function refreshReads() {';
    for (const text of [old, candidate]) {
      expect(text.split(start)).toHaveLength(2); expect(text.split(end)).toHaveLength(2);
    }
    expect(candidate.slice(0, candidate.indexOf(start))).toBe(old.slice(0, old.indexOf(start)));
    expect(candidate.slice(candidate.indexOf(end))).toBe(old.slice(old.indexOf(end)));
  });
});
describe('correção100: promise crua limitada antes de validar/publicar', () => {
  it('promise nunca liquidada: mantém busy até29999ms e libera no prazo30s', async () => {
    h.quote.mockReturnValue(new Promise(() => {}));
    const r = new Harness().render().select(); await r.click();
    expect(vi.getTimerCount()).toBe(1); await advance(r, 29_999); busy(r, true); empty(r);
    await advance(r, 1); busy(r, false); empty(r); expect(r.text()).toContain(MESSAGE);
    expect(vi.getTimerCount()).toBe(0); expect(h.quote.mock.calls).toEqual([[{ despesaId: 10 }]]);
  });
  it('sucesso válido aos29999ms publica cotação/form próprios e limpa timer', async () => {
    const d = deferred(); h.quote.mockReturnValue(d.promise);
    const r = new Harness().render().select(); await r.click(); await advance(r, 29_999);
    d.resolve(dto()); await r.flush(); busy(r, false);
    expect(r.field('edicao69-valor').props.value).toBe('1.01');
    expect(r.field('edicao69-descricao').props.value).toBe('Original');
    expect(r.text()).toContain('Valor anterior: R$  1.01'); expect(vi.getTimerCount()).toBe(0);
    const writes = r.writes.length; await advance(r, TIMEOUT); expect(r.writes).toHaveLength(writes);
  });
  it('rejeição antes do prazo usa catch existente e limpa timer sem publicar', async () => {
    const d = deferred(); h.quote.mockReturnValue(d.promise);
    const r = new Harness().render().select(); await r.click(); await advance(r, 100);
    d.reject(Error('RAW100 não exibir')); await r.flush(); busy(r, false); empty(r);
    expect(r.text()).toContain(MESSAGE); expect(r.text()).not.toContain('RAW100'); expect(vi.getTimerCount()).toBe(0);
  });
  it('throw síncrono da mutation não deixa flight preso nem timer pendente', async () => {
    h.quote.mockImplementation(() => { throw Error('RAW100 síncrono'); });
    const r = new Harness().render().select(); await r.click(); busy(r, false); empty(r);
    expect(r.text()).toContain(MESSAGE); expect(vi.getTimerCount()).toBe(0);
  });
  it('DTO inválido antes do prazo continua no validador/catch real e não publica', async () => {
    h.quote.mockResolvedValue({ contrato: 'inválido100' });
    const r = new Harness().render().select(); await r.click(); busy(r, false); empty(r);
    expect(r.text()).toContain(MESSAGE); expect(vi.getTimerCount()).toBe(0);
  });
  it('resolve tardio após timeout não valida nem publica quoted/form ou setters', async () => {
    const d = deferred(); h.quote.mockReturnValue(d.promise);
    const r = new Harness().render().select(); await r.click(); await advance(r, TIMEOUT);
    const writes = r.writes.length;
    const late = dto(); Object.defineProperty(late, 'quote49', { get: h.forbidden });
    d.resolve(late); await r.flush(); expect(r.writes).toHaveLength(writes); busy(r, false); empty(r);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('reject tardio após timeout é absorvido pela race sem novos setters', async () => {
    const d = deferred(); h.quote.mockReturnValue(d.promise);
    const r = new Harness().render().select(); await r.click(); await advance(r, TIMEOUT);
    const writes = r.writes.length; d.reject(Error('Late100')); await r.flush();
    expect(r.writes).toHaveLength(writes); busy(r, false); empty(r); expect(vi.getTimerCount()).toBe(0);
  });
  it('segunda cotação ativa: resolve tardio da primeira não desbloqueia nem publica', async () => {
    const first = deferred(), second = deferred(); h.quote.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const r = new Harness().render().select(); await r.click(); await advance(r, TIMEOUT); await r.click();
    const writes = r.writes.length; first.resolve(dto(7, 'Primeira tardia')); await r.flush();
    expect(r.writes).toHaveLength(writes); busy(r, true); empty(r); expect(vi.getTimerCount()).toBe(1);
    second.resolve(dto(7, 'Segunda confirmada')); await r.flush(); busy(r, false);
    expect(r.field('edicao69-descricao').props.value).toBe('Segunda confirmada'); expect(vi.getTimerCount()).toBe(0);
  });
  it('segunda cotação ativa: reject tardio da primeira não afeta novo flight/timer', async () => {
    const first = deferred(), second = deferred(); h.quote.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const r = new Harness().render().select(); await r.click(); await advance(r, TIMEOUT); await r.click();
    const writes = r.writes.length; first.reject(Error('Late100')); await r.flush();
    expect(r.writes).toHaveLength(writes); busy(r, true); empty(r); expect(vi.getTimerCount()).toBe(1);
    await advance(r, TIMEOUT); busy(r, false); empty(r); expect(vi.getTimerCount()).toBe(0);
  });
  it('lateABA A→B→A: finally da sessão anterior não libera segunda cotação', async () => {
    const first = deferred(), second = deferred(); h.quote.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const r = new Harness().render().select(); await r.click(); await advance(r, 10_000);
    r.owner = 8; r.render(); r.owner = 7; r.render().select(); await r.click();
    const writes = r.writes.length; await advance(r, 20_000);
    expect(r.writes).toHaveLength(writes); busy(r, true); empty(r); expect(vi.getTimerCount()).toBe(1);
    first.resolve(dto(7, 'A antigo')); await r.flush(); expect(r.writes).toHaveLength(writes); busy(r, true);
    second.resolve(dto(7, 'A novo')); await r.flush(); busy(r, false);
    expect(r.field('edicao69-descricao').props.value).toBe('A novo'); expect(vi.getTimerCount()).toBe(0);
  });
  it('unmount com promise pendente: timeout limpa timer sem publicação', async () => {
    const d = deferred(); h.quote.mockReturnValue(d.promise);
    const r = new Harness().render().select(); await r.click(); r.unmount(); const writes = r.writes.length;
    await advance(r, TIMEOUT); expect(r.writes).toHaveLength(writes); expect(vi.getTimerCount()).toBe(0);
    d.resolve(dto()); await r.flush(); expect(r.writes).toHaveLength(writes);
  });
  it('unmount com sucesso antes do prazo não publica e finally limpa timer', async () => {
    const d = deferred(); h.quote.mockReturnValue(d.promise);
    const r = new Harness().render().select(); await r.click(); r.unmount(); const writes = r.writes.length;
    d.resolve(dto()); await r.flush(); expect(r.writes).toHaveLength(writes); expect(vi.getTimerCount()).toBe(0);
  });
  it('unmount seguido de reject tardio após timeout não publica nem deixa timer', async () => {
    const d = deferred(); h.quote.mockReturnValue(d.promise);
    const r = new Harness().render().select(); await r.click(); r.unmount(); const writes = r.writes.length;
    await advance(r, TIMEOUT); d.reject(Error('Late unmount100')); await r.flush();
    expect(r.writes).toHaveLength(writes); expect(vi.getTimerCount()).toBe(0);
  });
  it('resposta primeira tardia após sucesso da segunda não substitui form já publicado', async () => {
    const first = deferred(), second = deferred(); h.quote.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const r = new Harness().render().select(); await r.click(); await advance(r, TIMEOUT); await r.click();
    second.resolve(dto(7, 'Cotação vigente')); await r.flush(); const writes = r.writes.length;
    first.resolve(dto(7, 'Cotação vencida')); await r.flush(); expect(r.writes).toHaveLength(writes);
    expect(r.field('edicao69-descricao').props.value).toBe('Cotação vigente'); busy(r, false); expect(vi.getTimerCount()).toBe(0);
  });
});
