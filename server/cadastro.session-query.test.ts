import { QueryClient, QueryObserver, focusManager } from '@tanstack/react-query';
import ts from 'typescript';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

async function flush() { for (let i = 0; i < 25; i++) await Promise.resolve(); await new Promise(r => setTimeout(r, 0)); }

describe('sessão conferida sem loop de remontagem', () => {
  it('React Query real monta o filho sem refetch, mas reconfere identidade após invalidação', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    let owner = 901;
    const queryFn = vi.fn(async () => ({ id: owner }));
    const key = ['auth', 'me'];
    const parent = new QueryObserver<{ id: number }>(client, { queryKey: key, queryFn });
    let child: QueryObserver<{ id: number }> | undefined;
    const seen: number[] = [];
    const unsub = parent.subscribe(result => {
      if (result.isFetching || !result.data) { child?.destroy(); child = undefined; return; }
      if (!child) {
        child = new QueryObserver<{ id: number }>(client, { queryKey: key, queryFn, refetchOnMount: false });
        child.subscribe(value => { if (!value.isFetching && value.data) seen.push(value.data.id); });
        seen.push(child.getCurrentResult().data!.id);
      }
    });
    try {
      await flush(); expect(queryFn).toHaveBeenCalledTimes(1); expect(child?.getCurrentResult().data?.id).toBe(901);
      owner = 902; await client.invalidateQueries({ queryKey: key }); await flush();
      expect(queryFn).toHaveBeenCalledTimes(2); expect(child?.getCurrentResult().data?.id).toBe(902);
      expect(seen).toContain(901); expect(seen).toContain(902);
    } finally { unsub(); child?.destroy(); parent.destroy(); client.clear(); }
  });
  it('filhos financeiros adotam a política e recusam envio enquanto a sessão é reconferida', () => {
    for (const path of ['EmprestimoMultimodalCriar.tsx', 'EmprestimoMultimodalOperacoes.tsx', 'EmprestimoSeguroCriar.tsx']) {
      const source = readFileSync(new URL('../client/src/components/' + path, import.meta.url), 'utf8');
      expect(source).not.toMatch(/auth\.me\.useQuery\(\)/);
      expect(source).toContain('refetchOnMount: false');
      expect(source).toContain('!auth.isFetching');
    }
    const parent = readFileSync(new URL('../client/src/pages/NovoContrato.tsx', import.meta.url), 'utf8');
    expect(parent).toContain('auth.isError || auth.isLoading ? null : auth.data');
    expect(parent).toContain('user && !auth.isFetching');
    expect(parent).toContain('key={user.id}');
  });
});


describe('cadastro125 — foco da sessão compartilhada', () => {
  function opcoesReais125(path: string) {
    const source = readFileSync(new URL('../client/src/' + path, import.meta.url), 'utf8');
    const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    let options: Record<string, any> | undefined;
    function visit(node: ts.Node) {
      if (ts.isCallExpression(node) && node.expression.getText(ast) === 'trpc.auth.me.useQuery') {
        const value = node.arguments[1];
        if (!value || !ts.isObjectLiteralExpression(value)) throw Error('Opções explícitas ausentes: ' + path);
        options = vm.runInNewContext('(' + value.getText(ast) + ')');
      }
      ts.forEachChild(node, visit);
    }
    visit(ast); if (!options) throw Error('Observer real ausente: ' + path);
    return options;
  }
  it.each([false, true])('observers reais mantêm foco seguro; controle inseguro=%s', async inseguro => {
    const paths = ['_core/hooks/useAuth.ts', 'pages/NovoContrato.tsx', 'components/EmprestimoMultimodalCriar.tsx', 'pages/Clientes.tsx'];
    const options = paths.map(opcoesReais125);
    options.forEach(o => expect(o.refetchOnWindowFocus).toBe(false));
    // Controle negativo reproduz a política anterior na rota, mantendo false no modal.
    if (inseguro) options[1] = { ...options[1], refetchOnWindowFocus: true };
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    const previousFocus = focusManager.isFocused(); let owner = 901;
    const queryFn = vi.fn(async () => ({ id: owner }));
    const observers = options.map(o => new QueryObserver<{ id: number }>(client, { queryKey: ['auth', 'me', undefined], queryFn, ...o }));
    const parentFetching: boolean[] = []; client.mount();
    const unsubscribe = observers.map((o, index) => o.subscribe(r => { if (index === 2) parentFetching.push(r.isFetching); }));
    try {
      await flush(); expect(queryFn).toHaveBeenCalledTimes(1); parentFetching.length = 0;
      focusManager.setFocused(false); focusManager.setFocused(true); await flush();
      expect(queryFn).toHaveBeenCalledTimes(inseguro ? 2 : 1);
      if (inseguro) expect(parentFetching).toContain(true); else expect(parentFetching).not.toContain(true);
      // A política de foco não impede reconferência explícita nem troca real de owner.
      owner = 902; await client.invalidateQueries({ queryKey: ['auth', 'me', undefined] }); await flush();
      expect(queryFn).toHaveBeenCalledTimes(inseguro ? 3 : 2);
      observers.forEach(o => expect(o.getCurrentResult().data?.id).toBe(902));
    } finally { unsubscribe.forEach(f => f()); observers.forEach(o => o.destroy()); client.unmount(); client.clear(); focusManager.setFocused(previousFocus); }
  });
});
