import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createTRPCUntypedClient, httpBatchLink, httpLink, splitLink, TRPCClientError } from '@trpc/client';
import { initTRPC, TRPCError } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import superjson from 'superjson';

const APP = new URL('../../../', import.meta.url);
const requireInfra = createRequire(new URL('package.json', APP));
const ts = requireInfra('typescript');
const compile = (path: string, names: string[], bindings: Record<string, unknown> = {}) => {
  const source = readFileSync(new URL(path, APP), 'utf8');
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const body = file.statements.filter((s: any) => !ts.isImportDeclaration(s)).map((s: any) => s.getText(file).replace(/^export\s+/, '')).join('\n');
  const output = ts.transpileModule(body + '\nreturn {' + names.join(',') + '}', { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } });
  return new Function(...Object.keys(bindings), output.outputText)(...Object.values(bindings));
};
const availability = compile('client/src/lib/availabilityRead71.ts', ['availabilityRead71Paths', 'createAvailabilityRead71Fetch']);
const { shouldIsolateReadOnlyQuery } = compile('client/src/lib/readOnlyTransport.ts', ['shouldIsolateReadOnlyQuery'], availability);
const main = readFileSync(new URL('client/src/main.tsx', APP), 'utf8');
const marker = 'const trpcClient = trpc.createClient(';
const configuration = main.slice(main.indexOf(marker) + marker.length, main.indexOf('\n// Remove splash')).trim().replace(/\);$/, '');
const path79 = 'recebimentosLegados.comprovante';
const nativeFetch = globalThis.fetch.bind(globalThis);
async function bounded<T>(work: Promise<T>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([work, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(Error('Deadline da fixture de transporte79')), 1000); })]); }
  finally { clearTimeout(timer); }
}

describe('79 transporte da configuração APP real, somente leitura', () => {
  it('isola somente a query exata79 e não muda mutation/subscription ou near matches', () => {
    expect(shouldIsolateReadOnlyQuery({ type: 'query', path: path79 })).toBe(true);
    expect(shouldIsolateReadOnlyQuery({ type: 'mutation', path: path79 })).toBe(false);
    expect(shouldIsolateReadOnlyQuery({ type: 'subscription', path: path79 })).toBe(false);
    for (const path of [path79 + 'Extra', 'x.' + path79, 'recebimentosLegados.receber', 'recebimentosLegados.reconciliar']) {
      expect(shouldIsolateReadOnlyQuery({ type: 'query', path })).toBe(false);
    }
  });

  it('prova GET individual com credentials enquanto batch alheio aguarda; mutations continuam batch e erro se preserva', async () => {
    let release!: () => void, started!: () => void;
    const hold = new Promise<void>(r => { release = r; });
    const pending = new Promise<void>(r => { started = r; });
    const requests: { path: string; method?: string; batch: string | null }[] = [];
    const t = initTRPC.context<{ owner: number | null }>().create({ transformer: superjson });
    const own = t.procedure.use(({ ctx, next }) => { if (ctx.owner === null) throw new TRPCError({ code: 'UNAUTHORIZED' }); return next({ ctx }); });
    const router = t.router({
      caixa: t.router({ contas: own.query(async () => { started(); await hold; return ['fixture']; }) }),
      recebimentosLegados: t.router({ comprovante: own.query(() => { throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Recibo sintético indisponível' }); }) }),
      fixture: t.router({ echo: own.mutation(() => 'echo'), note: own.mutation(() => 'note') }),
    });
    const server = createHTTPServer({ router, basePath: '/api/trpc/', createContext({ req }) {
      const url = new URL(req.url!, 'http://127.0.0.1');
      requests.push({ path: url.pathname.slice('/api/trpc/'.length), method: req.method, batch: url.searchParams.get('batch') });
      return { owner: req.headers.cookie === 'fixtureOwner=17' ? 17 : null };
    } });
    await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
    const address = server.address();
    if (!address || typeof address === 'string') throw Error('Porta da fixture ausente');
    const url = `http://127.0.0.1:${address.port}/api/trpc`;
    const fetcher: typeof fetch = (input, init) => {
      expect(new URL(String(input)).origin).toBe(new URL(url).origin);
      expect(init?.credentials).toBe('include');
      const headers = new Headers(init?.headers); headers.set('cookie', 'fixtureOwner=17');
      return nativeFetch(input, { ...init, headers, signal: AbortSignal.timeout(2000) });
    };
    const config = new Function('httpBatchLink', 'httpLink', 'splitLink', 'superjson', 'shouldIsolateReadOnlyQuery', 'availabilityFetch', 'globalThis', `return (${configuration});`)(
      (options: any) => httpBatchLink({ ...options, url }), (options: any) => httpLink({ ...options, url }), splitLink,
      superjson, shouldIsolateReadOnlyQuery, availability.createAvailabilityRead71Fetch(fetcher, url), { fetch: fetcher });
    const client = createTRPCUntypedClient<typeof router>(config);
    const other = client.query('caixa.contas');
    try {
      await bounded(pending);
      let error: unknown;
      try { await bounded(client.query(path79)); } catch (e) { error = e; }
      expect(error).toBeInstanceOf(TRPCClientError);
      expect((error as TRPCClientError<any>).data?.code).toBe('PRECONDITION_FAILED');
      expect((error as TRPCClientError<any>).data?.httpStatus).toBe(412);
      expect(requests.some(r => r.path === path79 && r.method === 'GET' && r.batch === null)).toBe(true);
      expect(await bounded(Promise.all([client.mutation('fixture.echo'), client.mutation('fixture.note')]))).toEqual(['echo', 'note']);
      expect(requests.some(r => r.path === 'fixture.echo,fixture.note' && r.method === 'POST' && r.batch === '1')).toBe(true);
    } finally { release(); await other.catch(() => {}); await new Promise<void>(r => { server.close(() => r()); server.closeAllConnections(); }); }
  }, 10000);
});
