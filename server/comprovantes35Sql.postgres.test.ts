import { expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { comprovanteSql35, descobertaSql35, rawCursor35, requestDescobrir35, requestLer35 } from '../shared/comprovantes35Ro';

/** TEST_ONLY_PRIVATE. Não é installer85, CAS37, closure transitiva ou certificado produtivo.
 * Não importa harnesses que reescrevem helpers, desativam guardas ou ressela predecessores.
 * O pai executa futuramente num overlay novo, env-i, net/mount namespaces, ROOT masked.
 */
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fixtureDir = 'tests/comprovantes35-ro';
const sha = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');
const stableJson = (v: unknown): string => {
  if (Array.isArray(v)) return '[' + v.map(stableJson).join(',') + ']';
  if (v !== null && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + stableJson(o[k])).join(',') + '}';
  }
  return JSON.stringify(v) ?? 'null';
};
const read = (relative: string) => {
  expect(relative).not.toMatch(/(^\/|\.\.|\.env)/);
  const p = join(repo, relative);
  expect(lstatSync(p).isFile()).toBe(true);
  expect(lstatSync(p).isSymbolicLink()).toBe(false);
  expect(realpathSync(p).startsWith(realpathSync(repo) + '/')).toBe(true);
  return readFileSync(p, 'utf8');
};
const unique = (source: string, marker: string) => {
  expect(source.split(marker).length - 1, `marcador exato e único: ${marker}`).toBe(1);
  return source.indexOf(marker);
};
const compact = (s: string) => s.replace(/\btimestamptz\b/g, 'timestamp with time zone').replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ').trim();
const quoteIdentifier = (s: string) => '"' + s.replace(/"/g, '""') + '"';
const appFilter = "n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'";
const exclusions = [
  'public.multa36_operacoes', 'public.multa36_origens',
  'public.reparcelamento43_operacoes', 'public.reparcelamento43_cadeia',
  'private47.operacoes', 'private47.cadeia', 'obrigacoes51.operacoes',
  'obrigacoes51.adicionais', 'obrigacoes51.cancelamentos', 'obrigacoes51.encerramentos', 'inclusao52.adicionais',
];
const migrations = [
  'drizzle/0020_rpc_despesas_prospectivas.sql', 'drizzle/0021_rpc_emprestimos_prospectivos.sql',
  'drizzle/0022_rpc_ciclo_emprestimos_prospectivos.sql', 'drizzle/0025_integrar_rpc_despesas_ciclo.sql',
  'drizzle/0031_rpc_renovacao_juros_prospectiva.sql', 'drizzle/0033_rpc_reconciliacao_intencoes_financeiras.sql',
  'drizzle/0034_rpc_recebimento_legado_validado.sql', 'drizzle/0035_rpc_ciclo_emprestimos_multimodal.sql',
];
const exclusionSources = [
  'drizzle/0036_rpc_multa_manual_fixa.sql', 'drizzle/0043_reparcelamento_execucao.sql',
  'drizzle/0047_reparcelamento_atual.sql', 'drizzle/0051_composicao_obrigacoes.sql',
  'drizzle/0052_inclusao_expandida.sql', 'drizzle/0053_sucessores_financeiros.sql', 'drizzle/0074_vendas_produtos.sql',
];

it('TEST_ONLY_PRIVATE PG17.12: 22 corpos r02 de fonte, recebimentos35 genuínos, DTO20/21 e READ ONLY NOWRITES no laboratório', async () => {
  // Nenhuma leitura de .env, process.env, ROOT real ou conexão fornecida externamente.
  const manifest = JSON.parse(read(`${fixtureDir}/manifest.json`));
  expect(manifest.status).toBe('TEST_ONLY_PRIVATE_NOT_EXECUTED');
  expect(manifest.sourceClosure).toBe('NEW22_DIRECT_SOURCE_BODY_ACL_CONFIG_ONLY_NOT_TRANSITIVE_CLOSURE');
  expect(manifest.baselineProfile).toBe('LAB-PROOFONLY-NOTFULLPREDECESSOR');
  for (const f of [...manifest.sourceFiles, ...manifest.artifacts]) expect(sha(read(f.path)), f.path).toBe(f.sha256);
  const candidate = read(`${fixtureDir}/CANDIDATO-TEST-ONLY.sql`);
  const frozen = JSON.parse(read(`${fixtureDir}/expected-bodies-source.json`));
  expect(sha(candidate)).toBe(frozen.candidate_sha256);
  expect(frozen.complete_create_function_count).toBe(22);
  expect(frozen.delimiter).toBe('$ro$');
  // Preserve o arquivo integral bloqueado; somente a substring é executável no laboratório.
  unique(candidate, "RAISE EXCEPTION 'RO35 NOT_CERTIFIED: candidato privado, certificacao nao executada' USING ERRCODE='55000';");
  unique(candidate, 'DECLARE certification jsonb:=NULL;');
  unique(candidate, "RAISE EXCEPTION 'RO35 NOT_CERTIFIED: fechamento independente do modulo ausente' USING ERRCODE='55000';");
  const start = 'CREATE SCHEMA comprovantes35_ro AUTHORIZATION postgres;';
  const end = 'GRANT EXECUTE ON FUNCTION public.rpc_comprovantes35_ro(integer,jsonb) TO service_role;';
  const beginAt = unique(candidate, start), endAt = unique(candidate, end) + end.length;
  expect(beginAt).toBeLessThan(endAt);
  const ddlOnly = candidate.slice(beginAt, endAt);
  expect(ddlOnly).not.toContain('$bloqueio_not_certified$');
  expect(ddlOnly).not.toContain('$source_closure_not_certified$');
  expect(ddlOnly).not.toContain('$delta37_derivado_ro35$');
  expect(ddlOnly).not.toContain('INSERT INTO comprovantes35_ro.manifesto');
  const parsed = [...ddlOnly.matchAll(/CREATE FUNCTION ([a-z0-9_]+\.[a-z0-9_]+)\(([^\n]*)\) RETURNS ([^\n]+)\n([^\n]+) AS \$ro\$([\s\S]*?)\$ro\$;/g)].map(m => ({
    name: m[1]!, arguments_source: m[2]!, returns_source: m[3]!, attributes_source: m[4]!, body: m[5]!, body_sha256: sha(m[5]!),
  }));
  expect(parsed).toHaveLength(22);
  expect(new Set(parsed.map(f => f.name)).size).toBe(22);
  expect(parsed.map(f => f.name).sort()).toEqual(frozen.functions.map((f: any) => f.name).sort());
  for (const f of parsed) {
    const expected = frozen.functions.find((x: any) => x.name === f.name);
    expect(f).toEqual({ name: expected.name, arguments_source: expected.arguments_source,
      returns_source: expected.returns_source, attributes_source: expected.attributes_source,
      body: expected.body, body_sha256: expected.body_sha256 });
    expect(f.attributes_source).toMatch(/^STABLE LANGUAGE (sql|plpgsql) SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET TimeZone='UTC' SET DateStyle='ISO,YMD'$/);
  }
  // As tabelas vazias são derivadas da fonte ORIGINAL, não do catálogo observado.
  const lab = read(`${fixtureDir}/lab-exclusions.sql`);
  expect(lab).not.toMatch(/^\s*(INSERT|UPDATE|DELETE|TRUNCATE|CREATE (?:OR REPLACE )?FUNCTION|CREATE TRIGGER)\b/m);
  const tables = [...lab.matchAll(/^CREATE TABLE ([a-z0-9_]+\.[a-z0-9_]+)\([\s\S]*?\);/gm)];
  expect(tables.map(m => m[1]).sort()).toEqual([...exclusions].sort());
  const originalExclusions = exclusionSources.map(read);
  for (const m of tables) expect(originalExclusions.filter(source => source.includes(m[0])), m[1]).toHaveLength(1);
  for (const stmt of lab.match(/^CREATE SCHEMA [^;]+;/gm) ?? []) expect(originalExclusions.some(source => source.includes(stmt)), stmt).toBe(true);

  // Falha fechada fora do isolamento imposto pelo pai. Nunca examina o conteúdo do ROOT.
  expect(readFileSync('/proc/net/dev', 'utf8').split('\n').filter(l => l.includes(':')).map(l => l.split(':')[0]!.trim())).toEqual(['lo']);
  const rootMask = readFileSync('/proc/self/mountinfo', 'utf8').split('\n').filter(l => {
    const parts = l.split(' ');
    return parts[4] === '/home/ubuntu/cobrapro' && parts[5]?.split(',').includes('ro') && l.includes(' - tmpfs ');
  });
  expect(rootMask).toHaveLength(1);

  const root = mkdtempSync(join(tmpdir(), 'comprovantes35-private-pg17-'));
  const data = join(root, 'data'), socket = join(root, 'socket'), bin = '/usr/lib/postgresql/17/bin', port = 55485;
  mkdirSync(socket, { mode: 0o700 });
  const env = { PATH: '/usr/bin:/bin', LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', HOME: root, TZ: 'UTC' };
  const run = (name: string, args: string[]) => execFileSync(join(bin, name), args, { env, encoding: 'utf8', timeout: 30000 });
  const db = new pg.Client({ host: socket, port, user: 'postgres', database: 'postgres', connectionTimeoutMillis: 15000 });
  let connected = false, startAttempted = false, ownPid: number | null = null, ownTicks: string | null = null;
  let phase = 'native-PG17.12';
  const report: any = { status: 'TEST_ONLY_PRIVATE_IN_PROGRESS', baselineProfile: manifest.baselineProfile,
    sourceClosure: manifest.sourceClosure, candidateSha256: sha(candidate), ddlOnlySha256: sha(ddlOnly),
    installerExecuted: false, CAS37Executed: false, productionCertified: false, datadir: data,
    testedCases: [], untested: ['installer85', 'CAS37', '1517', '19-verifiers', 'RO-transitive-closure', 'production-profile', 'account37-causal-chain-replay', 'adversarial-financial-mutation'] };
  const save = () => writeFileSync(join(root, 'evidence.json'), JSON.stringify(report, null, 2) + '\n');
  const sql = async (q: string, values: unknown[] = []) => (await db.query(q, values)).rows;
  const rpc = async (name: string, args: unknown[]) => {
    expect(name).toMatch(/^rpc_[a-z0-9_]+$/);
    const startedAt = performance.now();
    const measured = name === 'rpc_comprovantes35_ro';
    const request = args[1] as Record<string, unknown> | undefined;
    try {
      const result = (await sql(`SELECT public.${name}(${args.map((_, i) => '$' + (i + 1)).join(',')}) AS r LIMIT 1`, args))[0]!.r;
      if (measured) {
        const elapsedMs = performance.now() - startedAt;
        (report.runtimeRpcTimings ??= []).push({ action: request?.acao ?? null, page: result?.page ?? null,
          itemCount: result?.items?.length ?? null, sentinelPresent: result?.sentinel != null,
          elapsedMs, clock: 'performance.now-monotonic', statementTimeoutMs: 5000,
          status: elapsedMs > 5000 ? 'FAIL_OVER_APP_DEADLINE' : 'RETURNED_WITHIN_DEADLINE' });
        save();
        // Inclui a RPC SQL inteira, inclusive verificar/metadata/catalogo por item.
        // Não infere custo universal; uma resposta após deadline não vira PASS.
        expect(elapsedMs, 'RPC inteira excedeu deadlineAPP5s; não aumentar timeout/reescrever SQL').toBeLessThanOrEqual(5000);
      }
      return result;
    } catch (error) {
      if (measured) {
        (report.runtimeRpcTimings ??= []).push({ action: request?.acao ?? null,
          elapsedMs: performance.now() - startedAt, clock: 'performance.now-monotonic',
          statementTimeoutMs: 5000, status: 'THREW_PRESERVED', sqlstate: (error as any)?.code ?? null });
        save();
      }
      throw error; // Inclui 57014 real; nunca converte timeout em vazio/sem_prova.
    }
  };
  const tx = async <T>(readOnly: boolean, role: 'postgres' | 'service_role' | 'anon' | 'authenticated', body: () => Promise<T>): Promise<T> => {
    await sql(`BEGIN ISOLATION LEVEL READ COMMITTED ${readOnly ? 'READ ONLY' : 'READ WRITE'}`);
    try {
      await sql(`SET LOCAL ROLE ${role}`);
      if (readOnly) await sql("SET LOCAL statement_timeout='5s'");
      const state = (await sql("SELECT current_user AS role,current_setting('transaction_isolation') AS isolation,current_setting('transaction_read_only') AS readonly LIMIT 1"))[0]!;
      expect(state).toEqual({ role, isolation: 'read committed', readonly: readOnly ? 'on' : 'off' });
      if (readOnly) expect((await sql("SELECT current_setting('statement_timeout') AS timeout LIMIT 1"))[0]!.timeout).toBe('5s');
      const result = await body();
      if (!readOnly) await sql('COMMIT');
      return result;
    } finally { await sql('ROLLBACK'); }
  };
  const ro = <T>(body: () => Promise<T>, role: 'postgres' | 'service_role' | 'anon' | 'authenticated' = 'service_role') => tx(true, role, body);
  const rejected = async (name: string, body: () => Promise<unknown>, code: string, role: 'service_role' | 'anon' | 'authenticated' = 'service_role') => {
    await expect(ro(body, role), name).rejects.toMatchObject({ code });
    report.testedCases.push({ name, sqlstate: code, transaction: 'READ COMMITTED READ ONLY ROLLBACK', role });
  };
  const functions = async () => sql(`SELECT n.nspname||'.'||p.proname AS name,p.oid::text AS oid,
    to_jsonb(p) AS row,pg_get_functiondef(p.oid) AS definition
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE ${appFilter} ORDER BY n.nspname,p.proname,p.oid`);
  const identityTables = async () => sql(`SELECT n.nspname AS schema,c.relname AS name,c.relkind AS kind
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE ${appFilter} AND c.relkind IN('r','p','S') ORDER BY n.nspname,c.relname`);
  const capture = async () => ro(async () => {
    const relations: any[] = [], sequences: any[] = [];
    for (const r of await identityTables()) {
      const qualified = quoteIdentifier(r.schema) + '.' + quoteIdentifier(r.name), identity = r.schema + '.' + r.name;
      if (r.kind === 'S') {
        sequences.push({ identity, state: (await sql(`SELECT jsonb_build_object('last_value',s.last_value,'log_cnt',s.log_cnt,'is_called',s.is_called) AS state FROM ${qualified} s LIMIT 1`))[0]!.state });
      } else {
        // All rows são sintéticas, ordenação JSON textual evita depender de PK/OID e de CTID.
        const row = (await sql(`SELECT count(*)::integer AS count,coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text COLLATE "C"),'[]'::jsonb) AS rows FROM ${qualified} t LIMIT 1`))[0]!;
        relations.push({ identity, count: row.count, sha256: sha(stableJson(row.rows)) });
      }
    }
    const catalog = (await sql(`SELECT jsonb_build_object(
      'functions',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE ${appFilter}),
      'schemas',(SELECT jsonb_agg(to_jsonb(n) ORDER BY n.oid) FROM pg_namespace n WHERE ${appFilter}),
      'relations',(SELECT jsonb_agg(to_jsonb(c)-ARRAY['relpages','reltuples','relallvisible','relallfrozen','relfrozenxid','relminmxid'] ORDER BY c.oid) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE ${appFilter}),
      'attributes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(a),pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE ${appFilter}),
      'constraints',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(k),pg_get_constraintdef(k.oid)) ORDER BY k.oid) FROM pg_constraint k JOIN pg_namespace n ON n.oid=k.connamespace WHERE ${appFilter}),
      'indexes',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(i),pg_get_indexdef(i.indexrelid)) ORDER BY i.indexrelid) FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE ${appFilter}),
      'triggers',(SELECT jsonb_agg(jsonb_build_array(to_jsonb(t),pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE ${appFilter}),
      'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE ${appFilter}),
      'types',(SELECT jsonb_agg(to_jsonb(t) ORDER BY t.oid) FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace WHERE ${appFilter}),
      'roles',(SELECT jsonb_agg(to_jsonb(r) ORDER BY r.oid) FROM pg_roles r),
      'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY m.roleid,m.member,m.grantor) FROM pg_auth_members m),
      'defaultacl',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.oid) FROM pg_default_acl d),
      'settings',(SELECT jsonb_agg(to_jsonb(s) ORDER BY s.setdatabase,s.setrole) FROM pg_db_role_setting s),
      'dependencies',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.classid,d.objid,d.objsubid,d.refclassid,d.refobjid,d.refobjsubid,d.deptype) FROM pg_depend d),
      'sharedDependencies',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.dbid,d.classid,d.objid,d.objsubid,d.refclassid,d.refobjid,d.deptype) FROM pg_shdepend d),
      'extensions',(SELECT jsonb_agg(to_jsonb(e) ORDER BY e.oid) FROM pg_extension e)
      ) AS c LIMIT 1`))[0]!.c;
    return { relations, sequences, catalogSha256: sha(stableJson(catalog)), functionsSha256: sha(stableJson(await functions())) };
  }, 'postgres');
  const ticks = (pid: number) => {
    const path = `/proc/${pid}/stat`;
    return existsSync(path) ? readFileSync(path, 'utf8').split(')').slice(1).join(')').trim().split(/\s+/)[19]! : null;
  };
  const recordPid = () => {
    const lines = readFileSync(join(data, 'postmaster.pid'), 'utf8').split('\n');
    expect(realpathSync(lines[1]!)).toBe(realpathSync(data));
    expect(lines[3]).toBe(String(port));
    expect(lines[4]).toBe(socket);
    const pid = Number(lines[0]); expect(Number.isSafeInteger(pid) && pid > 1).toBe(true);
    expect(readFileSync(`/proc/${pid}/cmdline`, 'utf8')).toContain(join(bin, 'postgres'));
    expect(realpathSync(`/proc/${pid}/cwd`)).toBe(realpathSync(data));
    ownPid = pid; ownTicks = ticks(pid); expect(ownTicks).not.toBeNull();
  };
  try {
    expect(run('postgres', ['--version'])).toMatch(/PostgreSQL\) 17\.12(?:\s|$)/);
    run('initdb', ['-D', data, '-U', 'postgres', '-A', 'trust', '--no-locale', '-E', 'UTF8']);
    startAttempted = true;
    run('pg_ctl', ['-D', data, '-l', join(root, 'postgres.log'), '-o', `-k ${socket} -p ${port} -c listen_addresses='' -c unix_socket_permissions=0700`, '-w', 'start']);
    recordPid();
    await db.connect(); connected = true;
    await sql("SET statement_timeout='30s'; SET TimeZone='UTC'; SET DateStyle='ISO,YMD'");
    expect((await sql("SELECT current_setting('server_version_num')::integer AS version,current_setting('listen_addresses') AS listen,current_setting('data_directory') AS dir LIMIT 1"))[0]).toEqual({ version: 170012, listen: '', dir: data });
    phase = 'bootstrap-original20-through35'; save();
    for (const f of ['tests/postgres-loans/fixture.sql', 'tests/postgres-financial-coexistence/fixture.sql']) await sql(read(f));
    // Mesma preparação original de multimodal.postgres.test.ts, antes do selo34/35.
    await sql('ALTER TABLE public.users ADD COLUMN "passwordHash" text, ADD COLUMN session_version integer NOT NULL DEFAULT 0, ADD CONSTRAINT users_session_version_nonnegative CHECK(session_version>=0)');
    for (const f of migrations) await sql(read(f));
    const old35 = (await sql('SELECT public.multimodal_metadata() AS metadata,(SELECT assinatura FROM public.multimodal_manifesto WHERE id=1) AS seal LIMIT 1'))[0]!;
    expect(old35.metadata).toBe(old35.seal);
    // Não inventa 100000, não troca conta para contornar guardas. Caixa1/saldo1000 é original.
    expect((await sql('SELECT id,user_id,tipo,saldo::text,ativo FROM public.contas_caixa WHERE id=1 LIMIT 1'))[0]).toEqual({ id: 1, user_id: 1, tipo: 'caixa', saldo: '1000.00', ativo: true });
    expect((await sql('SELECT count(*)::integer AS n FROM public.transacoes_caixa WHERE conta_caixa_id=1 AND user_id IS DISTINCT FROM 1 LIMIT 1'))[0]!.n).toBe(0);
    expect((await sql('SELECT count(*)::integer AS n FROM public.koletores WHERE user_id=1 AND ativo AND perfil=\'koletor\' LIMIT 1'))[0]!.n).toBe(1);

    phase = 'genuine-writers-BEFORE-new-DDL'; save();
    const day = (await sql("SELECT (clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date::text AS d LIMIT 1"))[0]!.d as string;
    const dates = (await sql("SELECT array_agg(public.multimodal_data($1::date,'mensal',i)::text ORDER BY i) AS d FROM generate_series(0,1) i LIMIT 1", [day]))[0]!.d;
    const createKey = randomUUID();
    const created = await tx(false, 'service_role', () => rpc('rpc_criar_emprestimo_multimodal',
      [1, createKey, 1, 1, 'mensal', 'mensal', '200.06', '0.00', 2, day, day, dates, 'Fixture35 privada', null, '0.0000', '0.0000']));
    expect(created).toMatchObject({ success: true, repetida: false, numeroParcelas: 2, totalContrato: '200.06', valorParcela: '100.03' });
    expect(created.operationId).not.toBe(createKey);
    expect(created.parcelasIds).toHaveLength(2);
    const cid = created.id as number, pid = created.parcelasIds[0] as number, secondPid = created.parcelasIds[1] as number;
    const receipts: any[] = [];
    const receive = async (parcelaId: number, value: string | null, modo: 'parcial' | 'integral') => {
      // Quote e writer ORIGINAIS35 em setup READ WRITE. Jamais no intervalo NOWRITES.
      const q = await tx(false, 'service_role', () => rpc('rpc_cotar_emprestimo_multimodal', [1, cid, parcelaId]));
      expect(q).toMatchObject({ elegivel: true, contratoId: cid, parcelaId, contaCaixaId: 1 });
      const amount = value ?? q.totalExigido;
      const key = randomUUID();
      const result = await tx(false, 'service_role', () => rpc('rpc_receber_emprestimo_multimodal',
        [1, key, cid, parcelaId, amount, q.totalExigido, q.dataPagamento, q.estadoHash, modo, null]));
      expect(result).toMatchObject({ success: true, repetida: false, contratoId: cid, parcelaId, contaCaixaId: 1, valorRecebido: amount, dataPagamento: q.dataPagamento });
      expect(result.operationId).not.toBe(key);
      const own = (await sql(`SELECT id::text,chave::text,user_id,family,request,resultado,auditoria IS NOT NULL AS audited,
        concluida_em IS NOT NULL AS concluded FROM public.multimodal_operacoes WHERE id=$1::uuid LIMIT 1`, [result.operationId]))[0]!;
      expect(own).toMatchObject({ id: result.operationId, chave: key, user_id: 1, family: 'multimodal_receber', audited: true, concluded: true, resultado: result });
      expect(own.request).toMatchObject({ contratoId: cid, parcelaId, valorRecebido: amount, totalExigido: q.totalExigido, dataPagamento: q.dataPagamento, estadoHash: q.estadoHash, modo, observacoes: null });
      const physical = (await sql(`SELECT l.transacao_id::text AS id,l.snapshot=to_jsonb(t) AS exact,t.user_id,t.conta_caixa_id,t.contrato_id,t.parcela_id,
        t.valor::text AS value,t.data_transacao::text AS date FROM public.multimodal_pernas l JOIN public.transacoes_caixa t ON t.id=l.transacao_id WHERE l.operacao_id=$1::uuid LIMIT 1`, [result.operationId]))[0]!;
      expect(physical).toEqual({ id: result.transacaoCaixaId, exact: true, user_id: 1, conta_caixa_id: 1, contrato_id: cid, parcela_id: parcelaId, value: amount, date: q.dataPagamento });
      receipts.push({ key, result, modo });
      report.genuineReceiptCount = receipts.length; save();
      return result;
    };
    // 19 frações em uma parcela + integral exato da cotação = 20 receipts próprios.
    // A 2ª fração é diferente da 1ª; eventuais falhas não são 'corrigidas' nas guardas.
    await receive(pid, '0.01', 'parcial');
    await receive(pid, '0.02', 'parcial');
    for (let i = 0; i < 17; i++) await receive(pid, '0.03', 'parcial');
    const firstIntegral = await receive(pid, null, 'integral');
    expect(firstIntegral.saldoResidual).toBe('0.00');
    expect(firstIntegral.status).toBe('paga');
    expect(firstIntegral.contratoStatus).toBe('ativo');
    const secondIntegral = await receive(secondPid, null, 'integral');
    expect(secondIntegral.contratoStatus).toBe('quitado');
    expect(receipts).toHaveLength(21);
    expect(new Set(receipts.map(r => r.result.operationId)).size).toBe(21);
    const actualReceipts = (await sql(`SELECT count(*)::integer AS n FROM public.multimodal_operacoes
      WHERE user_id=1 AND family='multimodal_receber' AND payload->>'contratoId'=$1::text
      AND resultado IS NOT NULL AND auditoria IS NOT NULL AND concluida_em IS NOT NULL LIMIT 1`, [cid]))[0]!.n;
    expect(actualReceipts).toBe(21);
    report.actualGenuineReceiptJournalCount = actualReceipts;
    const cents = (v: string) => BigInt(v.replace('.', ''));
    expect(receipts.filter(r => r.result.parcelaId === pid).reduce((sum, r) => sum + cents(r.result.valorRecebido), 0n)).toBe(10003n);
    expect(receipts.reduce((sum, r) => sum + cents(r.result.valorRecebido), 0n)).toBe(20006n);
    // Criação genuína21 na MESMA conta DEPOIS das entradas35: prova vínculos antigos
    // próprios coexistindo. Nenhuma perna/banco/journal fake é produzido para RO.
    const oldCreate = await tx(false, 'service_role', () => rpc('rpc_criar_emprestimo',
      [1, randomUUID(), 1, 1, 'mensal', 'mensal', '1.00', '0.00', 1, day, day, [day], null, null]));
    expect(oldCreate.success).toBe(true);
    expect((await sql('SELECT contrato_id,user_id,conta_caixa_id FROM public.transacoes_caixa WHERE contrato_id=$1 LIMIT 1', [oldCreate.id]))[0]).toEqual({ contrato_id: oldCreate.id, user_id: 1, conta_caixa_id: 1 });
    const missingId = randomUUID();
    expect((await sql('SELECT count(*)::integer AS n FROM public.multimodal_operacoes WHERE id=$1::uuid LIMIT 1', [missingId]))[0]!.n).toBe(0);
    expect((await sql('SELECT count(*)::integer AS n FROM public.multimodal_operacoes WHERE id=$1::uuid LIMIT 1', [receipts[0].key]))[0]!.n).toBe(0);
    expect((await sql('SELECT id::text,user_id,family FROM public.multimodal_operacoes WHERE id=$1::uuid LIMIT 1', [created.operationId]))[0]).toEqual({ id: created.operationId, user_id: 1, family: 'multimodal_criar' });

    // Additional GENUINE original35 setup, not financial repair or frozen-clock fiction.
    const modalReceipts: any[] = [];
    const lateDates = (await sql("SELECT ($1::date-5)::text AS start,($1::date-4)::text AS first LIMIT 1", [day]))[0]!;
    for (const modality of ['mensal', 'semanal', 'quinzenal', 'diario', 'tabela_price'] as const) {
      const tipo = modality === 'diario' ? 'diaria' : modality === 'tabela_price' ? 'mensal' : modality;
      const schedule = (await sql('SELECT array_agg(public.multimodal_data($1::date,$2,i)::text ORDER BY i) AS d FROM generate_series(0,1) i LIMIT 1', [lateDates.first, modality]))[0]!.d;
      const loan = await tx(false, 'service_role', () => rpc('rpc_criar_emprestimo_multimodal',
        [1, randomUUID(), 1, 1, modality, tipo, '25.01', '3.25', 2, lateDates.start, lateDates.start, schedule, 'Modalidade35 privada', null, '2.0000', '0.0330']));
      expect(loan).toMatchObject({ success: true, repetida: false, modalidade: modality, numeroParcelas: 2 });
      for (const mode of ['parcial', 'integral'] as const) {
        const quote = await tx(false, 'service_role', () => rpc('rpc_cotar_emprestimo_multimodal', [1, loan.id, loan.parcelasIds[0]]));
        expect(quote).toMatchObject({ elegivel: true, contratoId: loan.id, parcelaId: loan.parcelasIds[0], contaCaixaId: 1, dataPagamento: day });
        expect(cents(quote.multa)).toBeGreaterThan(0n); expect(cents(quote.mora)).toBeGreaterThan(0n); expect(cents(quote.jurosEmbutidos)).toBeGreaterThan(0n);
        const amount = mode === 'parcial' ? '1.11' : quote.totalExigido;
        const result = await tx(false, 'service_role', () => rpc('rpc_receber_emprestimo_multimodal',
          [1, randomUUID(), loan.id, loan.parcelasIds[0], amount, quote.totalExigido, quote.dataPagamento, quote.estadoHash, mode, 'Observação histórica35']));
        expect(result).toMatchObject({ success: true, repetida: false, contratoId: loan.id, parcelaId: loan.parcelasIds[0], valorRecebido: amount, dataPagamento: day });
        modalReceipts.push({ modality, mode, result, quote });
      }
    }
    expect(modalReceipts).toHaveLength(10);
    report.genuineModalReceipts = modalReceipts.map(x => ({ modality: x.modality, mode: x.mode, journalOperationId: x.result.operationId, fine: x.quote.multa, mora: x.quote.mora, interest: x.quote.jurosEmbutidos }));
    // Genuine original35 renewal supplies an ACTUAL nonempty exclusion, no fake row.
    const renewLoan = await tx(false, 'service_role', () => rpc('rpc_criar_emprestimo_multimodal',
      [1, randomUUID(), 1, 1, 'mensal', 'mensal', '25.00', '4.00', 1, day, day, [day], 'Renovação35 excluída', null, '0.0000', '0.0000']));
    const nextDue = (await sql("SELECT public.multimodal_data($1::date,'mensal',1)::text AS d LIMIT 1", [day]))[0]!.d;
    const rq = await tx(false, 'service_role', () => rpc('rpc_cotar_renovacao_multimodal', [1, renewLoan.id, renewLoan.parcelasIds[0], nextDue]));
    expect(rq.renovavel).toBe(true);
    const renewal = await tx(false, 'service_role', () => rpc('rpc_renovar_emprestimo_multimodal',
      [1, randomUUID(), renewLoan.id, renewLoan.parcelasIds[0], rq.totalExigido, rq.totalExigido, rq.dataPagamento, rq.estadoHash, nextDue, null]));
    expect(renewal).toMatchObject({ success: true, repetida: false, status: 'renovada' });
    expect((await sql('SELECT count(*)::integer AS n FROM public.multimodal_renovacoes WHERE contrato_id=$1 LIMIT 1', [renewLoan.id]))[0]!.n).toBe(1);
    report.genuineRenewalExclusion = { contratoId: renewLoan.id, journalOperationId: renewal.operationId, physicalRenewalCount: 1 };

    phase = 'LAB-empty-exclusions'; save();
    // A partir daqui, tipos compostos em identity_arguments são qualificados;
    // nenhuma definição/configuração de função predecessora é modificada.
    await sql('SET search_path=pg_catalog,pg_temp');
    await tx(false, 'postgres', () => sql(lab));
    for (const table of exclusions) expect((await sql(`SELECT count(*)::integer AS n FROM ${table} LIMIT 1`))[0]!.n).toBe(0);
    const beforeDDL = await capture(), oldFunctions = await functions();
    const oldSchemas = await sql(`SELECT n.nspname,to_jsonb(n) AS row FROM pg_namespace n WHERE ${appFilter} ORDER BY n.nspname`);
    phase = 'compile22-DDLONLY-NOT-INSTALLER'; save();
    await tx(false, 'postgres', () => sql(ddlOnly));

    phase = 'independent-source-body-owner-ACL-config-gate'; save();
    const observed = await sql(`SELECT n.nspname||'.'||p.proname AS name,p.prosrc AS body,
      pg_get_function_identity_arguments(p.oid) AS arguments,pg_get_function_result(p.oid) AS returns,
      l.lanname AS language,r.rolname AS owner,p.prokind,p.provolatile,p.proparallel,p.prosecdef,p.proisstrict,p.proleakproof,
      p.pronargdefaults,p.proargdefaults IS NULL AS defaults_null,p.proconfig,
      (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE gr.rolname END,
        'grantor',gt.rolname,'privilege',a.privilege_type,'grantable',a.is_grantable)
        ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE gr.rolname END,a.privilege_type)
        FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a LEFT JOIN pg_roles gr ON gr.oid=a.grantee JOIN pg_roles gt ON gt.oid=a.grantor) AS acl
      FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang JOIN pg_roles r ON r.oid=p.proowner
      WHERE n.nspname='comprovantes35_ro' OR p.proname='rpc_comprovantes35_ro' ORDER BY n.nspname,p.proname`);
    // Expected é fonte estática + contrato declarado, não um snapshot aceito de pg_proc.
    expect(observed).toHaveLength(22);
    expect(observed.map(o => o.name)).toEqual(parsed.map(f => f.name).sort());
    const proven: any[] = [];
    for (const source of parsed) {
      const o = observed.find(x => x.name === source.name)!;
      expect(o.body, source.name).toBe(source.body);
      expect(sha(o.body)).toBe(source.body_sha256);
      expect(compact(o.arguments)).toBe(compact(source.arguments_source));
      expect(compact(o.returns)).toBe(compact(source.returns_source));
      expect(o.language).toBe(source.attributes_source.match(/LANGUAGE (sql|plpgsql)/)![1]);
      expect({ owner: o.owner, kind: o.prokind, volatility: o.provolatile, parallel: o.proparallel,
        definer: o.prosecdef, strict: o.proisstrict, leakproof: o.proleakproof, defaults: o.pronargdefaults, defaultsNull: o.defaults_null,
        config: o.proconfig }).toEqual({ owner: 'postgres', kind: 'f', volatility: 's', parallel: 'u', definer: true, strict: false,
        leakproof: false, defaults: 0, defaultsNull: true, config: ['search_path=pg_catalog, pg_temp', 'TimeZone=UTC', 'DateStyle=ISO,YMD'] });
      const acl = [{ grantee: 'postgres', grantor: 'postgres', privilege: 'EXECUTE', grantable: false }];
      if (source.name === 'public.rpc_comprovantes35_ro') acl.push({ grantee: 'service_role', grantor: 'postgres', privilege: 'EXECUTE', grantable: false });
      expect(o.acl).toEqual(acl);
      proven.push({ name: source.name, bodySha256: source.body_sha256, owner: o.owner, acl: o.acl, config: o.proconfig });
    }
    const newFunctions = await functions();
    for (const f of oldFunctions) expect(newFunctions.find(x => x.oid === f.oid), f.name).toEqual(f);
    const newSchemas = await sql(`SELECT n.nspname,to_jsonb(n) AS row FROM pg_namespace n WHERE ${appFilter} ORDER BY n.nspname`);
    for (const s of oldSchemas) expect(newSchemas.find(x => x.nspname === s.nspname)).toEqual(s);
    expect((await sql("SELECT r.rolname AS owner,NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a WHERE a.grantee<>n.nspowner) AS private FROM pg_namespace n JOIN pg_roles r ON r.oid=n.nspowner WHERE n.nspname='comprovantes35_ro' LIMIT 1"))[0]).toEqual({ owner: 'postgres', private: true });
    expect((await sql("SELECT r.rolname AS owner,c.relrowsecurity,c.relforcerowsecurity,NOT EXISTS(SELECT 1 FROM pg_policy WHERE polrelid=c.oid) AS no_policy,NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a WHERE a.grantee<>c.relowner) AS private,NOT EXISTS(SELECT 1 FROM pg_attribute a WHERE a.attrelid=c.oid AND a.attacl IS NOT NULL) AS no_column_acl FROM pg_class c JOIN pg_roles r ON r.oid=c.relowner WHERE c.oid='comprovantes35_ro.manifesto'::regclass LIMIT 1"))[0]).toEqual({ owner: 'postgres', relrowsecurity: true, relforcerowsecurity: false, no_policy: true, private: true, no_column_acl: true });
    report.sourceProof = { functionCount: observed.length, proofSha256: sha(stableJson(proven)), expectedOrigin: 'PARSED_IMMUTABLE_R02_SOURCE_NOT_OBSERVED', proven };
    // Selo NOVO TEST_ONLY inserido APENAS após prova source/owner/ACL/config acima.
    // Não toca o NULL/bloqueio do candidato nem qualquer manifesto predecessor.
    phase = 'NEW-TEST_ONLY_PRIVATE-manifest-after-sourceproof'; save();
    const signature = (await sql('SELECT comprovantes35_ro.metadata() AS s LIMIT 1'))[0]!.s;
    expect(signature).toMatch(/^[a-f0-9]{64}$/);
    await tx(false, 'postgres', () => sql(`INSERT INTO comprovantes35_ro.manifesto(id,assinatura,certified,fonte)
      VALUES(1,$1,true,$2::jsonb)`, [signature, JSON.stringify({ version: 'TEST_ONLY_PRIVATE',
        moduleSignature: signature, candidateSha256: sha(candidate), sourceProofSha256: report.sourceProof.proofSha256,
        sourceClosure: manifest.sourceClosure, baselineProfile: manifest.baselineProfile, productionCertified: false, installerExecuted: false, CAS37Executed: false })]));
    const afterDDL = await capture();
    for (const r of beforeDDL.relations) expect(afterDDL.relations.find(x => x.identity === r.identity)).toEqual(r);
    expect(afterDDL.sequences).toEqual(beforeDDL.sequences);
    expect((await sql('SELECT public.multimodal_metadata() AS metadata,(SELECT assinatura FROM public.multimodal_manifesto WHERE id=1) AS seal LIMIT 1'))[0]).toEqual(old35);

    // Adversarial ONLY NEW TEST-ONLY manifest. Old35/34/37/pins are not touched.
    // READ WRITE setup transaction intentionally rolls back; not a positive proof.
    await expect(tx(false, 'postgres', async () => {
      await sql("UPDATE comprovantes35_ro.manifesto SET assinatura=repeat('0',64) WHERE id=1");
      await sql('SET LOCAL ROLE service_role');
      return rpc('rpc_comprovantes35_ro', [1, { acao: 'descobrir', familia: 'multimodal_receber', contratoId: cid, parcelaId: null, clienteId: 1, pageSize: 20, cursor: null }]);
    }), 'entry full seal still enforced').rejects.toMatchObject({ code: '55000' });
    report.testedCases.push({ name: 'NEW-module-seal-mismatch-entry-rejected', sqlstate: '55000', oldFinancialSealsUntouched: true, transaction: 'NEWmanifest-only READ WRITE ROLLBACK' });
    expect((await sql('SELECT assinatura FROM comprovantes35_ro.manifesto WHERE id=1 LIMIT 1'))[0]!.assinatura).toBe(signature);
    phase = 'READ-ONLY-RUNTIME-WITNESS'; save();
    const before = await capture();
    writeFileSync(join(root, 'witness-before.json'), JSON.stringify(before, null, 2) + '\n');
    const reader = (request: unknown, uid = 1) => ro(() => rpc('rpc_comprovantes35_ro', [uid, request]));
    const reference = (journalOperationId: string, parcelaId = pid, clienteId = 1) =>
      requestLer35.parse({ acao: 'ler', familia: 'multimodal_receber', journalOperationId, contratoId: cid, parcelaId, clienteId });
    const discover = (parcelaId: number | null, cursor: unknown = null) =>
      requestDescobrir35.parse({ acao: 'descobrir', familia: 'multimodal_receber', contratoId: cid, parcelaId, clienteId: 1, pageSize: 20, cursor });
    for (const receipt of [receipts[0], receipts[1], receipts[19], receipts[20]]) {
      const result = comprovanteSql35.parse(await reader(reference(receipt.result.operationId, receipt.result.parcelaId)));
      expect(result).toEqual({ version: 'comprovante_recebimento35_v1', status: 'comprovado', familia: 'multimodal_receber',
        journalOperationId: receipt.result.operationId, contratoId: cid, parcelaId: receipt.result.parcelaId, clienteId: 1,
        transacaoCaixaId: receipt.result.transacaoCaixaId, contaCaixaId: 1, modo: receipt.modo,
        valorRecebido: receipt.result.valorRecebido, dataPagamento: receipt.result.dataPagamento });
      report.testedCases.push({ name: `genuine-${receipt.modo}-${receipt.result.operationId}`, transaction: 'READ COMMITTED READ ONLY ROLLBACK' });
    }
    for (const receipt of modalReceipts) {
      const request = requestLer35.parse({ acao: 'ler', familia: 'multimodal_receber', journalOperationId: receipt.result.operationId, contratoId: receipt.result.contratoId, parcelaId: receipt.result.parcelaId, clienteId: 1 });
      const result = comprovanteSql35.parse(await reader(request));
      expect(result).toEqual({ version: 'comprovante_recebimento35_v1', status: 'comprovado', familia: 'multimodal_receber', journalOperationId: receipt.result.operationId, contratoId: receipt.result.contratoId, parcelaId: receipt.result.parcelaId, clienteId: 1, transacaoCaixaId: receipt.result.transacaoCaixaId, contaCaixaId: 1, modo: receipt.mode, valorRecebido: receipt.result.valorRecebido, dataPagamento: receipt.result.dataPagamento });
      report.testedCases.push({ name: `genuine-${receipt.modality}-${receipt.mode}-nonzero-interest-fine-mora`, transaction: 'READ COMMITTED READ ONLY ROLLBACK' });
    }
    await rejected('genuine-renewal-nonempty-origin-excluded', () => rpc('rpc_comprovantes35_ro', [1, { acao: 'ler', familia: 'multimodal_receber', journalOperationId: renewal.operationId, contratoId: renewLoan.id, parcelaId: renewLoan.parcelasIds[0], clienteId: 1 }]), '55000');
    // UUID ausente só vira sem_prova APÓS validar origem própria genuína.
    for (const id of [missingId, receipts[0].key]) {
      expect(comprovanteSql35.parse(await reader(reference(id)))).toEqual({ version: 'comprovante_recebimento35_v1', status: 'sem_prova',
        familia: 'multimodal_receber', journalOperationId: id, contratoId: cid, parcelaId: pid, clienteId: 1,
        reason: 'operacao_nao_localizada_no_escopo' });
    }
    report.testedCases.push({ name: 'missing-own-journal-and-key-not-journal-sem_prova' });
    await rejected('real-create-journal-wrong-family', () => rpc('rpc_comprovantes35_ro', [1, reference(created.operationId)]), '23514');
    await rejected('wrong-owner', () => rpc('rpc_comprovantes35_ro', [2, reference(receipts[0].result.operationId)]), '42501');
    await rejected('wrong-client', () => rpc('rpc_comprovantes35_ro', [1, reference(receipts[0].result.operationId, pid, 2)]), '42501');
    await rejected('wrong-parcel-in-same-contract', () => rpc('rpc_comprovantes35_ro', [1, reference(receipts[0].result.operationId, secondPid)]), '23514');
    await rejected('malformed-unknown-field', () => rpc('rpc_comprovantes35_ro', [1, { ...reference(receipts[0].result.operationId), extra: true }]), '22023');
    await rejected('malformed-uuid', () => rpc('rpc_comprovantes35_ro', [1, { ...reference(receipts[0].result.operationId), journalOperationId: 'not-a-uuid' }]), '22023');
    await rejected('malformed-page-size', () => rpc('rpc_comprovantes35_ro', [1, { ...discover(null), pageSize: 21 }]), '22023');
    for (const role of ['anon', 'authenticated'] as const) {
      await rejected(`ACL-${role}-facade`, () => rpc('rpc_comprovantes35_ro', [1, reference(receipts[0].result.operationId)]), '42501', role);
      await rejected(`ACL-${role}-private`, () => sql('SELECT comprovantes35_ro.metadata() LIMIT 1'), '42501', role);
    }
    await rejected('ACL-service-private-helper', () => sql('SELECT comprovantes35_ro.executar($1,$2::jsonb) LIMIT 1', [1, reference(receipts[0].result.operationId)]), '42501');
    await rejected('ACL-service-private-manifest', () => sql('SELECT assinatura FROM comprovantes35_ro.manifesto WHERE id=1 LIMIT 1'), '42501');
    const exact20 = descobertaSql35.parse(await reader(discover(pid)));
    expect(exact20).toMatchObject({ page: 1, hasMore: false, continuation: 'fim', nextCursor: null, sentinel: null, parcelaId: pid });
    expect(exact20.items).toHaveLength(20);
    expect(new Set(exact20.items.map(x => x.journalOperationId))).toEqual(new Set(receipts.slice(0, 20).map(r => r.result.operationId)));
    const page1 = descobertaSql35.parse(await reader(discover(null)));
    expect(page1).toMatchObject({ page: 1, hasMore: true, continuation: 'proxima', parcelaId: null });
    expect(page1.items).toHaveLength(20);
    expect(page1.sentinel).not.toBeNull();
    const last = page1.items[19]!;
    // Cursor RAW capturado do 20º DTO genuíno; não Date JS nem ordinal10 fabricado.
    const cursor = rawCursor35.parse(page1.nextCursor);
    expect(cursor).toEqual({ afterCreatedAt: last.createdAt, afterJournalOperationId: last.journalOperationId, page: page1.page });
    expect(last.createdAt).toMatch(/\.\d{6}Z$/);
    const pgAnchor = await ro(async () => (await sql("SELECT to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') AS stamp FROM public.multimodal_operacoes WHERE id=$1::uuid LIMIT 1", [last.journalOperationId]))[0]!.stamp, 'postgres');
    expect(cursor.afterCreatedAt).toBe(pgAnchor);
    const page2 = descobertaSql35.parse(await reader(discover(null, cursor)));
    expect(page2).toMatchObject({ page: 2, hasMore: false, continuation: 'fim', nextCursor: null, sentinel: null });
    expect(page2.items).toHaveLength(1);
    expect(page2.items[0]).toEqual(page1.sentinel);
    expect(new Set([...page1.items, ...page2.items].map(x => x.journalOperationId))).toEqual(new Set(receipts.map(r => r.result.operationId)));
    for (const item of [...exact20.items, ...page1.items, page1.sentinel!, ...page2.items]) {
      const original = receipts.find(r => r.result.operationId === item.journalOperationId)!;
      expect(typeof item.valorRecebido).toBe('string');
      expect(item.valorRecebido).toBe(original.result.valorRecebido);
      expect(item.modo).toBe(original.modo);
      expect(typeof item.transacaoCaixaId).toBe('string');
      expect(item.transacaoCaixaId).toBe(original.result.transacaoCaixaId);
      expect(item.dataPagamento).toBe(original.result.dataPagamento);
      expect(item.dataPagamento).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(typeof item.createdAt).toBe('string');
    }
    report.testedCases.push({ name: 'DTO-exact20-no-sentinel' }, { name: 'DTO-21-proven-sentinel' }, { name: 'DTO-second-page-real-microsecond-cursor' }, { name: 'DTO-money-date-text-original-intents' });
    await rejected('malformed-cursor-extra-field', () => rpc('rpc_comprovantes35_ro', [1, { ...discover(null), cursor: { ...cursor, extra: true } }]), '22023');
    // Não testa pagina10 nem corrige ordinal; não reivindica negativos de mutação.
    const after = await capture();
    writeFileSync(join(root, 'witness-after.json'), JSON.stringify(after, null, 2) + '\n');
    expect(after).toEqual(before);
    report.nowrites = { exact: true, beforeSha256: sha(stableJson(before)), afterSha256: sha(stableJson(after)),
      relationCount: before.relations.length, sequenceCount: before.sequences.length,
      actualSyntheticRowCount: before.relations.reduce((n, r) => n + r.count, 0),
      coverage: 'ALL_SYNTHETIC_APP_TABLE_ROWS_ALL_APP_SEQUENCES_APP_FUNCTION_SCHEMA_ACL_CATALOG_DEPENDENCIES' };
    report.status = 'TEST_ONLY_PRIVATE_PASS_NOT_INSTALLER_NOT_PRODUCTION_CERTIFIED';
    phase = 'completed-limited-lab-proof';
  } catch (error) {
    report.status = 'TEST_ONLY_PRIVATE_FAILED_NO_GUARD_PATCH_NO_RESEAL';
    report.failure = { phase, code: (error as any)?.code ?? null, message: error instanceof Error ? error.message : String(error) };
    throw error;
  } finally {
    report.lastPhase = phase;
    try {
      if (connected) await db.end();
      if (startAttempted && existsSync(join(data, 'postmaster.pid'))) {
        // Só o processo nativo com datadir NOVO desta fixture. Sem old-cluster cleanup.
        if (ownPid === null) recordPid();
        expect(ticks(ownPid!)).toBe(ownTicks);
        recordPid();
        run('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop']);
        expect(existsSync(join(data, 'postmaster.pid'))).toBe(false);
        const remainingTicks = ticks(ownPid!);
        let zombieAwaitingNamespaceReaper = false;
        if (remainingTicks === ownTicks) {
          // pg_ctl proved shutdown; namespace PID1 may retain the stopped orphan as a zombie.
          // A zombie has no native executable or socket; never accept a living postmaster.
          const stat = readFileSync(`/proc/${ownPid!}/stat`, 'utf8').split(')').slice(1).join(')').trim().split(/\s+/);
          expect(stat[0], 'same-PID residue must be zombie, never sleeping/running').toBe('Z');
          expect(readFileSync(`/proc/${ownPid!}/cmdline`).length).toBe(0);
          zombieAwaitingNamespaceReaper = true;
        }
        const control = run('pg_controldata', [data]);
        writeFileSync(join(root, 'pg_controldata-after-stop.txt'), control);
        expect(control).toMatch(/Database cluster state:\s+shut down\s*(?:\n|$)/);
        report.shutdown = { ownPid, pidFileAbsent: true, originalNativeProcessGone: remainingTicks !== ownTicks, originalNativeProcessInactive: true, zombieAwaitingNamespaceReaper, pgControlState: 'shut down', datadirPreserved: true, logsPreserved: true };
      }
    } catch (error) {
      report.status = 'TEST_ONLY_PRIVATE_FAILED_SHUTDOWN_PROOF';
      report.shutdownError = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      save();
      console.info(`RO35 TEST_ONLY_PRIVATE evidence preserved: ${root}; status=${report.status}`);
    }
  }
}, 180000);
