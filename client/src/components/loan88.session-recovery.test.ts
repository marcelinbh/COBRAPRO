// @vitest-environment node
/** PREPARADO88 — NÃO EXECUTADO. QueryObserver/TanStack real, sem rede.
 * A wrapper48 real é extraída por AST; ReactTree é só um harness de JSX, não ReactDOM.
 * JurosSessao48 é um tipo inerte: não lê journal, não cria UUID e não chama writer.
 * O original é fixado por hash e caracteriza o RED; o candidato exige GREEN.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { ReactTree, compile, declaration, text, treeNodes, deferred } from '../lib/r1BoundaryHarness';

const APP = new URL('../../../', import.meta.url);
const ORIGINAL = pathToFileURL((process.env.APP88_ORIGINAL_ROOT ?? '/home/ubuntu/cobrapro').replace(/\/$/, '') + '/');
const WRAPPER = 'client/src/components/ManutencaoJuros48.tsx';
const SUCCESSOR = 'client/src/components/ManutencaoSucessor53.tsx';
const READER = 'server/services/parcelas51Leitura.ts';
const PINS: Record<string, string> = {
  [WRAPPER]: 'f8426ce5986d52d6ecb2b1c663e6194afa302354665eb0d5b3f469ea1de8f579',
  [SUCCESSOR]: '944a421acfcc39855e6f5640dce63345d38be6d7f8bb8e65cfb05e4e0fd2c91f',
  [READER]: '784c20f5612050bbc2e6cfbe4f7bf1b30814884862f2694905345a485b093430',
};
function bytes(path: string, root = APP) {
  const b = readFileSync(new URL(path, root));
  if (root === ORIGINAL) expect(createHash('sha256').update(b).digest('hex'), `original88 ${path}`).toBe(PINS[path]);
  return b.toString('utf8');
}
function ast(path: string, root = APP) { return ts.createSourceFile(path, bytes(path, root), ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS); }
function wrapper(query: () => any, root = APP) {
  const f = ast(WRAPPER, root);
  const queryCall = vi.fn((_input: unknown, opts: any) => {
    expect(opts).toEqual({ refetchOnMount: 'always', refetchOnWindowFocus: true, retry: false });
    return query();
  });
  const fn = compile(declaration(f, 'ManutencaoJuros48').getText(f).replace(/^export\s+/, '') + '\nreturn ManutencaoJuros48;', {
    React: ReactTree, Button: 'Button', JurosSessao48: 'JurosSessao48',
    trpc: { manutencaoFinanceira48: { sessao: { useQuery: queryCall } } },
  });
  const callback = vi.fn();
  return { render: () => fn({ contratoId: 31, parcelasIds: [91, 92], onSuccess: callback }), callback, queryCall };
}
function buttons(tree: any) { return treeNodes(tree, n => n.type === 'Button'); }
function retry(tree: any) { const b = buttons(tree).filter(n => text(n).includes('Conferir sessão novamente')); expect(b).toHaveLength(1); return b[0]; }
function child(tree: any) { return treeNodes(tree, n => n.type === 'JurosSessao48'); }
const own = { userId: 17, sessionScope: 'a'.repeat(64) };
async function ticks() { for (let i = 0; i < 24; i++) await Promise.resolve(); }

describe('loan88 sessão48 — erro distinto, retry RO explícito e dados atuais', () => {
  it('falha transitória real → botão RO → releitura pendente → dados válidos', async () => {
    const qc = new QueryClient(), gate = deferred<typeof own>(); let requests = 0;
    const observer = new QueryObserver(qc, { queryKey: [['manutencaoFinanceira48', 'sessao'], { type: 'query' }], retry: false,
      queryFn: async () => { if (++requests === 1) throw Error('transitória sintética88'); return gate.promise; } });
    const stop = observer.subscribe(() => undefined);
    const h = wrapper(() => observer.getCurrentResult());
    try {
      expect(text(h.render())).toContain('Conferindo sessão');
      await observer.refetch({ cancelRefetch: false });
      expect(observer.getCurrentResult().isError).toBe(true); expect(requests).toBe(1);
      const failed = h.render();
      expect(treeNodes(failed, n => n.props.role === 'alert')).toHaveLength(1);
      expect(text(failed)).not.toContain('Conferindo sessão');
      expect(child(failed)).toEqual([]); expect(retry(failed).props.disabled).not.toBe(true);
      retry(failed).props.onClick();
      expect(observer.getCurrentResult().isFetching).toBe(true);
      const loading = h.render();
      expect(text(loading)).toContain('Conferindo sessão'); expect(child(loading)).toEqual([]);
      expect(buttons(loading).every(b => b.props.disabled === true)).toBe(true);
      gate.resolve(own); await observer.refetch({ cancelRefetch: false }); await ticks();
      expect(requests).toBe(2);
      const fresh = h.render(), children = child(fresh);
      expect(children).toHaveLength(1);
      expect(children[0].props).toMatchObject({ contratoId: 31, parcelasIds: [91, 92], userId: 17, scope: own.sessionScope, onSuccess: h.callback });
      expect(buttons(fresh)).toEqual([]); expect(h.callback).not.toHaveBeenCalled();
    } finally { stop(); observer.destroy(); qc.clear(); }
  });
  it('RED causal original: snapshot de falha terminal fica em loading desabilitado, sem retry', () => {
    const refetch = vi.fn();
    const h = wrapper(() => ({ data: undefined, isError: true, error: Error('transitória'), isFetching: false, isPending: false, isLoading: false, status: 'error', fetchStatus: 'idle', refetch }), ORIGINAL);
    const failed = h.render();
    expect(text(failed)).toContain('Conferindo sessão');
    expect(treeNodes(failed, n => n.props.role === 'alert')).toEqual([]);
    expect(buttons(failed)).toHaveLength(1); expect(buttons(failed)[0].props.disabled).toBe(true);
    expect(buttons(failed)[0].props.onClick).toBeUndefined(); expect(refetch).not.toHaveBeenCalled();
  });
  it.each([
    { isError: true, error: Error('erro com cache antigo'), status: 'error', isSuccess: false },
    { error: Error('erro presente') }, { isSuccess: false },
    { data: undefined }, { data: null }, { data: { userId: '17', sessionScope: own.sessionScope } },
    { data: { userId: 0, sessionScope: own.sessionScope } }, { data: { userId: 2147483648, sessionScope: own.sessionScope } },
    { data: { userId: 17, sessionScope: 'curto' } }, { data: { userId: 17, sessionScope: 'A'.repeat(64) } },
  ])('dados cacheados/malformados não autorizam filho após erro %#', flags => {
    const refetch = vi.fn().mockResolvedValue(undefined);
    const h = wrapper(() => ({ data: own, error: null, isError: false, isSuccess: true, isFetching: false, isPending: false, isLoading: false, status: 'success', fetchStatus: 'idle', ...flags, refetch }));
    expect(child(h.render())).toEqual([]); retry(h.render()).props.onClick();
    expect(refetch).toHaveBeenCalledTimes(1); expect(refetch).toHaveBeenCalledWith(); expect(h.callback).not.toHaveBeenCalled();
  });
  it.each([{ isFetching: true }, { isPending: true }, { isLoading: true }, { status: 'pending' }, { fetchStatus: 'fetching' }, { fetchStatus: 'paused' }])('dados antigos durante leitura/pausa não montam manutenção %#', flags => {
    const refetch = vi.fn();
    const h = wrapper(() => ({ data: own, error: null, isError: false, isSuccess: true, isFetching: false, isPending: false, isLoading: false, status: 'success', fetchStatus: 'idle', ...flags, refetch }));
    const tree = h.render(); expect(child(tree)).toEqual([]); expect(text(tree)).toContain('Conferindo sessão');
    expect(buttons(tree).every(b => b.props.disabled === true)).toBe(true); expect(refetch).not.toHaveBeenCalled();
  });
  it('rejeição inesperada de refetch é consumida sem autorizar filho, callback ou writer', async () => {
    const refetch = vi.fn().mockRejectedValue(Error('falha RO'));
    const h = wrapper(() => ({ data: own, isError: true, isFetching: false, refetch }));
    expect(retry(h.render()).props.onClick()).toBeUndefined(); await ticks();
    expect(refetch).toHaveBeenCalledTimes(1); expect(child(h.render())).toEqual([]); expect(h.callback).not.toHaveBeenCalled();
  });
});

describe('loan88 — preservação estática estrita; não é prova runtime', () => {
  it('53: inversa de uma única política auth recupera o arquivo original inteiro', () => {
    const current = bytes(SUCCESSOR), from = 'const auth=trpc.auth.me.useQuery(undefined,{retry:false,refetchOnMount:false});';
    expect(current.split(from)).toHaveLength(2);
    expect(current.replace(from, 'const auth=trpc.auth.me.useQuery(undefined,{retry:false});')).toBe(bytes(SUCCESSOR, ORIGINAL));
  });
  it('48: filho inteiro, financeiro, journal, owner, Web Locks, CAS, recover e close permanecem byte-idênticos', () => {
    const current = ast(WRAPPER), original = ast(WRAPPER, ORIGINAL);
    expect(declaration(current, 'JurosSessao48').getText(current)).toBe(declaration(original, 'JurosSessao48').getText(original));
    const withoutWrapper = (file: ts.SourceFile) => { const f = declaration(file, 'ManutencaoJuros48'); return file.text.slice(0, f.getStart(file)) + file.text.slice(f.end); };
    expect(withoutWrapper(current)).toBe(withoutWrapper(original));
  });
  it('51: nenhuma cobertura parcial, catch local ou atalho para recusa foi acrescentado', () => {
    const current = bytes(READER);
    expect(current).not.toMatch(/lerProjecaoLista51|coverage|unavailable|recusaLista51/);
    const a = ast(READER), b = ast(READER, ORIGINAL);
    const bodyA = declaration(a, 'listarParcelasEfetivas51').body!, bodyB = declaration(b, 'listarParcelasEfetivas51').body!;
    // Desde a seleção de clientes, inclusive loop, releitura e duas provas, o resto é idêntico.
    const tail = (f: ts.SourceFile, body: ts.Block) => { const s = body.statements.find(n => n.getText(f).startsWith('const customerIds =')); expect(s).toBeDefined(); return f.text.slice(s!.getStart(f)); };
    expect(tail(a, bodyA)).toBe(tail(b, bodyB));
  });
});
