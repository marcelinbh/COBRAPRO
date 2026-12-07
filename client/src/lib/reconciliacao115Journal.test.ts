import { describe, expect, it } from 'vitest';
import { loadJournal115, saveJournal115, clearJournal115 } from './reconciliacao115Journal';
import { type Intent115 } from '../../../shared/reconciliacao115';

const scope = 'a'.repeat(64);
const otherScope = 'b'.repeat(64);
const intent: Intent115 = { idempotencyKey: '4b0d5e64-07b4-4f3b-8aac-50cd3470d881', contratoId: 10, contaId: 20, estadoHash: 'c'.repeat(64), motivo: 'Correção documental do vínculo de Caixa.', evidencia: 'Documento original de desembolso, registro 2026-001.' };
function memory() {
  const data = new Map<string, string>();
  return { data, getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } };
}
describe('journal115: intenção imutável por empresa e sessão', () => {
  it('ausência confirmada de registro local não inventa intenção', () => expect(loadJournal115(memory(), 1, scope)).toBeNull());
  it('salva e recupera payload completo exatamente, inclusive evidência', () => {
    const storage = memory(); saveJournal115(storage, 1, scope, intent);
    expect(loadJournal115(storage, 1, scope)).toEqual(intent);
    expect(storage.data.size).toBe(1);
  });
  it('reenviar mesma intenção não cria outra identificação', () => {
    const storage = memory(); saveJournal115(storage, 1, scope, intent); saveJournal115(storage, 1, scope, { ...intent });
    expect(storage.data.size).toBe(1); expect(loadJournal115(storage, 1, scope)).toEqual(intent);
  });
  it.each(['contaId', 'contratoId', 'motivo', 'evidencia', 'estadoHash', 'idempotencyKey'] as const)('não sobrescreve pedido pendente ao mudar %s', field => {
    const storage = memory(); saveJournal115(storage, 1, scope, intent);
    const changed = { ...intent, [field]: field === 'contaId' || field === 'contratoId' ? 99 : field === 'estadoHash' ? 'd'.repeat(64) : field === 'idempotencyKey' ? '6fc6f5d4-a6a7-4539-b606-2dd29325fbe6' : 'Outra referência documental identificada.' };
    expect(() => saveJournal115(storage, 1, scope, changed)).toThrow();
    expect(loadJournal115(storage, 1, scope)).toEqual(intent);
  });
  it('não adere ao pedido de outra empresa', () => {
    const storage = memory(); saveJournal115(storage, 1, scope, intent);
    expect(loadJournal115(storage, 2, scope)).toBeNull(); expect(loadJournal115(storage, 1, scope)).toEqual(intent);
  });
  it('não adere a sessão nova da mesma empresa, inclusive ABA', () => {
    const storage = memory(); saveJournal115(storage, 1, scope, intent);
    expect(loadJournal115(storage, 1, otherScope)).toBeNull();
    expect(loadJournal115(storage, 1, scope)).toEqual(intent);
  });
  it('registro copiado para outra sessão é recusado sem apagá-lo', () => {
    const storage = memory(); saveJournal115(storage, 1, scope, intent);
    storage.setItem(`cobrapro:reconciliacao115:2:${otherScope}`, [...storage.data.values()][0]);
    expect(() => loadJournal115(storage, 2, otherScope)).toThrow(); expect(storage.data.size).toBe(2);
  });
  it('remoção exige igualdade da intenção completa', () => {
    const storage = memory(); saveJournal115(storage, 1, scope, intent);
    expect(() => clearJournal115(storage, 1, scope, { ...intent, contaId: 21 })).toThrow();
    expect(loadJournal115(storage, 1, scope)).toEqual(intent);
    clearJournal115(storage, 1, scope, intent); expect(loadJournal115(storage, 1, scope)).toBeNull();
  });
  it('registro malformado fica preservado e impede novo envio', () => {
    const storage = memory(); const key = `cobrapro:reconciliacao115:1:${scope}`; storage.setItem(key, '{broken');
    expect(() => loadJournal115(storage, 1, scope)).toThrow(); expect(() => saveJournal115(storage, 1, scope, intent)).toThrow();
    expect(storage.getItem(key)).toBe('{broken');
  });
  it('recusa dados extras em vez de reinterpretar uma intenção salva', () => {
    const storage = memory(); saveJournal115(storage, 1, scope, intent);
    const key = [...storage.data.keys()][0]; const data = JSON.parse(storage.getItem(key)!); data.intent.valorPago = 0; storage.setItem(key, JSON.stringify(data));
    expect(() => loadJournal115(storage, 1, scope)).toThrow();
  });
  it('falha de armazenamento impede confirmação local de envio', () => {
    const storage = memory(); storage.setItem = () => { throw new Error('quota'); };
    expect(() => saveJournal115(storage, 1, scope, intent)).toThrow(); expect(storage.data.size).toBe(0);
  });
  it('falha de remoção preserva identificação para conferir de novo', () => {
    const storage = memory(); saveJournal115(storage, 1, scope, intent); storage.removeItem = () => {};
    expect(() => clearJournal115(storage, 1, scope, intent)).toThrow(); expect(loadJournal115(storage, 1, scope)).toEqual(intent);
  });
  it.each([0, -1, 2147483648, 1.5])('owner inválido %s não pode criar journal', owner => expect(() => saveJournal115(memory(), owner, scope, intent)).toThrow());
  it('scope inválido não permite criar journal', () => expect(() => saveJournal115(memory(), 1, 'bad', intent)).toThrow());
});
