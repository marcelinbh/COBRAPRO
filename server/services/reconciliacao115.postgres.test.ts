import { it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

// NÃO aponta para DATABASE_URL/Supabase. Não aplica predecessors: fixture mínimo + 0075.
// Guardas sintéticas são deliberadas; integração com guardas reais pertence a outra suite.
it('PG17 privado 115: seleção documental, integridade integral, replay e encerramento autoritativo', async () => {
  const root = mkdtempSync(`${tmpdir()}/recon115-pg17-`), bin = '/usr/lib/postgresql/17/bin';
  mkdirSync(`${root}/socket`, { mode: 0o700 });
  const env = { PATH: '/usr/bin:/bin', LANG: 'C.UTF-8', HOME: root };
  const run = (cmd: string, args: string[]) => execFileSync(cmd, args, { env, encoding: 'utf8' });
  const clients: pg.Client[] = [], evidence: string[] = [];
  const connect = async (role?: 'service_role' | 'anon' | 'authenticated') => {
    const c = new pg.Client({ host: `${root}/socket`, port: 55475,
      user: run('/usr/bin/id', ['-un']).trim(), database: 'postgres' });
    await c.connect(); clients.push(c);
    if (role) await c.query(`SET ROLE ${role}`);
    return c;
  };
  type Intent = { cid: number; aid: number; hash: string; motivo: string; evidencia: string; uid: number };
  const motivo = 'Responsável conferiu a vinculação no documento identificado.';
  const documento = 'Documento sintético de teste: extrato identificado REF-115-PRIVADO.';
  let started = false;
  try {
    run(`${bin}/initdb`, ['-D', `${root}/data`, '-A', 'trust', '--no-locale', '-E', 'UTF8']);
    run(`${bin}/pg_ctl`, ['-D', `${root}/data`, '-l', `${root}/postgres.log`, '-o',
      `-k ${root}/socket -p 55475 -c listen_addresses='' -c unix_socket_permissions=0700`, '-w', 'start']);
    started = true;
    const db = await connect();
    expect((await db.query('SHOW server_version')).rows[0].server_version).toMatch(/^17\./);
    expect((await db.query('SHOW listen_addresses')).rows[0].listen_addresses).toBe('');
    await db.query(readFileSync('server/services/reconciliacao115.fixture.sql', 'utf8'));
    const preserved = ['users', 'clientes', 'koletores', 'contas_caixa', 'contratos', 'parcelas',
      'transacoes_caixa', 'contrato_historico', 'emprestimos_rpc_operacoes', 'operacoes_financeiras', 'auditoria_financeira'];
    const state = async (tables = preserved) => {
      const out: Record<string, unknown> = {};
      for (const t of tables) out[t] = (await db.query(`SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY to_jsonb(x)::text),'[]'::jsonb) s FROM public.${t} x LIMIT 1`)).rows[0].s;
      return out;
    };
    const preInstall = await state();
    const guardBefore = (await db.query("SELECT oid,prosrc,proconfig,proacl FROM pg_proc WHERE oid='public.fixture115_guard()'::regprocedure LIMIT 1")).rows[0];
    await db.query(readFileSync('drizzle/0075_reconciliacao_vinculos.sql', 'utf8'));
    expect(await state()).toEqual(preInstall);
    expect((await db.query("SELECT oid,prosrc,proconfig,proacl FROM pg_proc WHERE oid='public.fixture115_guard()'::regprocedure LIMIT 1")).rows[0]).toEqual(guardBefore);
    await db.query('SELECT public.caixa37_verificar()');
    const installation = (await db.query('SELECT antes37,depois37,funcoes_novas,financeiro_hash FROM reconciliacao115.instalacao WHERE id=1 LIMIT 1')).rows[0];
    expect(installation.antes37).not.toBe(installation.depois37);
    expect(installation.funcoes_novas).toHaveLength(5);
    expect(installation.financeiro_hash).toMatch(/^[a-f0-9]{64}$/);
    await expect(db.query('DELETE FROM reconciliacao115.instalacao')).rejects.toMatchObject({ code: '42501' });
    const a = await connect('service_role'), b = await connect('service_role');
    const list = async (uid = 1, offset = 0, limit = 50, c = a) =>
      (await c.query('SELECT public.rpc_lista_reconciliacao115($1,$2,$3) r', [uid, offset, limit])).rows[0].r;
    const quote = async (cid: number, aid = 1, uid = 1, c = a) =>
      (await c.query('SELECT public.rpc_cotar_reconciliacao115($1,$2,$3) r', [uid, cid, aid])).rows[0].r;
    const intent = async (cid: number, aid = 1, uid = 1): Promise<Intent> => ({
      cid, aid, uid, hash: (await quote(cid, aid, uid)).estadoHash, motivo, evidencia: documento,
    });
    const invoke = async (rpc: 'reconciliar_vinculo' | 'encerrar_reconciliacao', key: string, p: Intent, c = a) =>
      (await c.query(`SELECT public.rpc_${rpc}115($1::integer,$2::uuid,$3::integer,$4::integer,$5::text,$6::text,$7::text) r`,
        [p.uid, key, p.cid, p.aid, p.hash, p.motivo, p.evidencia])).rows[0].r;
    const apply = (key: string, p: Intent, c = a) => invoke('reconciliar_vinculo', key, p, c);
    const close = (key: string, p: Intent, c = a) => invoke('encerrar_reconciliacao', key, p, c);
    const lookup = async (key: string, uid = 1, c = a) =>
      (await c.query('SELECT public.rpc_consultar_reconciliacao115($1,$2::uuid) r', [uid, key])).rows[0].r;
    const journalCount = async () => (await db.query('SELECT count(*)::integer n FROM reconciliacao115.journal LIMIT 1')).rows[0].n;
    const waitLock = async (c: pg.Client) => {
      for (let n = 0; n < 100; n++) {
        if ((await db.query('SELECT wait_event_type FROM pg_stat_activity WHERE pid=$1 LIMIT 1', [c.processID])).rows[0]?.wait_event_type === 'Lock') return;
        await new Promise(resolve => setTimeout(resolve, 5));
      }
      throw new Error('Espera PostgreSQL real não observada');
    };
    // Clone sintético separado para cada caso; nunca adota dados de outro owner.
    let next = 1000;
    const seed = async () => {
      const cid = next++;
      await db.query('INSERT INTO public.contratos(id,user_id,cliente_id) VALUES($1,1,1)', [cid]);
      await db.query('INSERT INTO public.parcelas(id,user_id,contrato_id,cliente_id,numero,conta_caixa_id,valor_pago) VALUES($1,1,$3,1,1,1,NULL),($2,1,$3,1,2,NULL,NULL)', [cid * 10, cid * 10 + 1, cid]);
      await db.query('INSERT INTO public.transacoes_caixa(id,user_id,contrato_id,parcela_id,conta_caixa_id) VALUES($1,1,$1,$2,1)', [cid, cid * 10]);
      return cid;
    };
    // Só service_role pode chamar as cinco RPCs; nem ela lê/escreve objetos privados.
    const signatures = ['rpc_lista_reconciliacao115(integer,integer,integer)',
      'rpc_cotar_reconciliacao115(integer,integer,integer)',
      'rpc_reconciliar_vinculo115(integer,uuid,integer,integer,text,text,text)',
      'rpc_encerrar_reconciliacao115(integer,uuid,integer,integer,text,text,text)',
      'rpc_consultar_reconciliacao115(integer,uuid)'];
    for (const role of ['anon', 'authenticated', 'service_role'] as const) {
      const c = await connect(role);
      for (const signature of signatures) expect((await db.query('SELECT has_function_privilege($1,$2,\'EXECUTE\') ok LIMIT 1', [role, `public.${signature}`])).rows[0].ok).toBe(role === 'service_role');
      for (const table of ['journal', 'fences']) {
        await expect(c.query(`SELECT owner_id FROM reconciliacao115.${table} LIMIT 1`)).rejects.toMatchObject({ code: '42501' });
        await expect(c.query(`DELETE FROM reconciliacao115.${table}`)).rejects.toMatchObject({ code: '42501' });
        await expect(c.query(`TRUNCATE reconciliacao115.${table}`)).rejects.toMatchObject({ code: '42501' });
      }
      await expect(c.query("SELECT reconciliacao115.autorizar(1)")).rejects.toMatchObject({ code: '42501' });
      if (role !== 'service_role') await expect(list(1, 0, 1, c)).rejects.toMatchObject({ code: '42501' });
    }
    for (const uid of [3, 4, 5, 999]) await expect(list(uid)).rejects.toMatchObject({ code: '42501' });
    for (const uid of [6, 7, 8]) expect((await list(uid)).ownerId).toBe(uid);
    await expect(list(0)).rejects.toMatchObject({ code: '22023' });
    await expect(quote(201)).rejects.toMatchObject({ code: '42501' });
    await expect(quote(1, 1, 2)).rejects.toMatchObject({ code: '42501' });
    expect((await quote(1, 3)).elegivel).toBe(false);
    expect((await quote(1, 4)).elegivel).toBe(false);
    expect((await quote(1, 5)).elegivel).toBe(false);
    for (const [offset, limit] of [[-1, 50], [20001, 50], [0, 0], [0, 101]])
      await expect(list(1, offset, limit)).rejects.toMatchObject({ code: '22023' });
    const initial = await list(1, 29, 5);
    expect(initial).toMatchObject({ ownerId: 1, total: 30, offset: 29, limit: 5 });
    expect(initial.contratos).toHaveLength(1);
    expect(initial.contratos[0].contratoId).toBe(30);
    expect((await list(1, 31, 5)).contratos).toEqual([]);
    expect(Object.keys(initial.contratos[0]).sort()).toEqual(['candidatas', 'contaAtualId', 'contratoId', 'estado', 'motivo']);
    expect(initial.contas.map((x: { id: number }) => x.id)).toEqual([1, 2, 5]);
    expect(JSON.stringify(initial)).not.toMatch(/SECRETO|example\.invalid|valor_pago|valor_principal|saldo|1234\.56/);
    const beforeQuote = await state();
    const q = await quote(1);
    expect(q).toMatchObject({ ownerId: 1, contratoId: 1, contaId: 1, elegivel: true, parcelasVincular: 1 });
    expect(q.estadoHash).toMatch(/^[a-f0-9]{64}$/);
    expect((await quote(1)).estadoHash).toBe(q.estadoHash);
    expect(await state()).toEqual(beforeQuote);
    expect(await journalCount()).toBe(0);
    expect((await db.query('SELECT count(*)::int n FROM reconciliacao115.fences LIMIT 1')).rows[0].n).toBe(0);
    evidence.push('ACL/RLS, ADM/koletor/perfil, ownership, paginação curta, projeção mínima, quote estável sem escrita');

    const p = await intent(1), key = randomUUID();
    await expect(apply('uuid-inválido', p)).rejects.toMatchObject({ code: '22P02' });
    await expect(close('uuid-inválido', p)).rejects.toMatchObject({ code: '22P02' });
    await expect(lookup('uuid-inválido')).rejects.toMatchObject({ code: '22P02' });
    await expect(apply(randomUUID(), { ...p, hash: 'ABC' })).rejects.toMatchObject({ code: '22023' });
    await expect(close(randomUUID(), { ...p, hash: 'ABC' })).rejects.toMatchObject({ code: '22023' });
    for (const patch of [{ motivo: 'curto' }, { evidencia: '' }, { motivo: 'x'.repeat(501) }, { evidencia: 'x'.repeat(1001) }])
      await expect(apply(randomUUID(), { ...p, ...patch })).rejects.toMatchObject({ code: '22023' });
    expect(await lookup(key)).toEqual({ ownerId: 1, status: 'not_found' });
    const before = await state();
    const result = await apply(key, p);
    expect(result).toMatchObject({ ownerId: 1, contratoId: 1, contaId: 1, status: 'confirmed', repetida: false });
    expect(result.operationId).toMatch(/^[a-f0-9-]{36}$/);
    const after = await state();
    for (const t of preserved.filter(t => !['contratos', 'parcelas'].includes(t))) expect(after[t]).toEqual(before[t]);
    const changedContracts = (before.contratos as Record<string, unknown>[]).map(c => c.id === 1 ? { ...c, conta_caixa_id: 1 } : c);
    const changedParcels = (before.parcelas as Record<string, unknown>[]).map(c => c.contrato_id === 1 && c.conta_caixa_id === null ? { ...c, conta_caixa_id: 1 } : c);
    expect(after.contratos).toEqual(changedContracts);
    expect(after.parcelas).toEqual(changedParcels);
    expect((after.parcelas as Record<string, unknown>[]).filter(x => x.contrato_id === 1).every(x => x.valor_pago === null)).toBe(true);
    expect((await db.query("SELECT count(*)::int n FROM public.fixture115_guard_calls WHERE tabela IN('contratos','parcelas') LIMIT 1")).rows[0].n).toBe(2);
    const audit = (await db.query('SELECT ator_id,motivo,evidencia,antes,depois,estado_hash,request_hash,reconciliacao115.hash(request) rh,registrado_em FROM reconciliacao115.journal WHERE owner_id=1 AND chave=$1 LIMIT 1', [key])).rows[0];
    expect(audit).toMatchObject({ ator_id: 1, motivo, evidencia: documento, estado_hash: p.hash });
    expect(audit.request_hash).toBe(audit.rh);
    expect(audit.antes.contrato.conta_caixa_id).toBeNull();
    expect(audit.depois.contrato.conta_caixa_id).toBe(1);
    expect(audit.registrado_em).toBeInstanceOf(Date);
    expect(await apply(key, p)).toEqual({ ...result, repetida: true });
    expect(await lookup(key)).toEqual({ ownerId: 1, status: 'confirmed', result });
    expect(await close(key, p)).toEqual({ ownerId: 1, status: 'confirmed', result });
    expect(await lookup(key, 2)).toEqual({ ownerId: 2, status: 'not_found' });
    for (const patch of [{ aid: 2 }, { hash: 'a'.repeat(64) }, { motivo: `${motivo} Divergente.` }, { evidencia: `${documento} Outra.` }]) {
      await expect(apply(key, { ...p, ...patch })).rejects.toMatchObject({ code: '23505' });
      await expect(close(key, { ...p, ...patch })).rejects.toMatchObject({ code: '23505' });
    }
    const filled = await quote(1);
    expect(filled).toMatchObject({ elegivel: false, motivo: 'pai_ja_vinculado' });
    await expect(apply(randomUUID(), { ...p, hash: filled.estadoHash })).rejects.toMatchObject({ code: '23514' });
    await db.query('UPDATE public.contas_caixa SET ativo=false WHERE id=1');
    expect(await apply(key, p)).toEqual({ ...result, repetida: true });
    expect(await close(key, p)).toEqual({ ownerId: 1, status: 'confirmed', result });
    await db.query('UPDATE public.contas_caixa SET ativo=true WHERE id=1');
    expect(await journalCount()).toBe(1);
    // O namespace contém uid: mesma chave não adota/revela resultado da outra empresa.
    const otherPayload = await intent(201, 3, 2);
    const otherResult = await apply(key, otherPayload, b);
    expect(otherResult).toMatchObject({ ownerId: 2, contratoId: 201, contaId: 3, repetida: false });
    expect(otherResult.operationId).not.toBe(result.operationId);
    expect(await lookup(key, 1)).toEqual({ ownerId: 1, status: 'confirmed', result });
    expect(await lookup(key, 2)).toEqual({ ownerId: 2, status: 'confirmed', result: otherResult });
    for (const table of ['journal', 'fences']) {
      if (table === 'fences') await close(randomUUID(), await intent(2));
      await expect(db.query(`UPDATE reconciliacao115.${table} SET owner_id=owner_id`)).rejects.toMatchObject({ code: '42501' });
      await expect(db.query(`DELETE FROM reconciliacao115.${table}`)).rejects.toMatchObject({ code: '42501' });
      await expect(db.query(`TRUNCATE reconciliacao115.${table}`)).rejects.toMatchObject({ code: '42501' });
    }
    evidence.push('Dois UPDATEs exatos, campos integrais/NULL preservados, ledger/saldos/operações intactos, journal imutável e replay antes da quote atual');

    // Os eventos/coortes não são adotados, inclusive sucessor e origem das duas cadeias.
    const cohorts = ['legados_estados', 'multa36_origens', 'multimodal_origens', 'emprestimos_rpc_origens',
      'ciclo_estados', 'multimodal_estados', 'multa36_estados', 'reparcelamento43_estados',
      'obrigacoes51.encerramentos', 'obrigacoes51.cancelamentos', 'obrigacoes51.adicionais', 'obrigacoes51.arquivos',
      'renovacao_provas', 'sucessores53.operacoes'];
    for (const name of cohorts) {
      const cid = await seed(), table = name.includes('.') ? name : `public.${name}`;
      const parcelEvent = /cancelamentos|adicionais|arquivos/.test(name);
      await db.query(`INSERT INTO ${table}(contrato_id,user_id${parcelEvent ? ',parcela_id' : ''}) VALUES($1,1${parcelEvent ? ',$2' : ''})`, parcelEvent ? [cid, cid * 10] : [cid]);
      const pq = await quote(cid);
      expect(pq).toMatchObject({ elegivel: false, motivo: 'coorte_ou_evento_protegido' });
      const snap = await state();
      await expect(apply(randomUUID(), { ...(await intent(cid)), hash: pq.estadoHash })).rejects.toMatchObject({ code: '23514' });
      expect(await state()).toEqual(snap);
    }
    for (const table of ['public.reparcelamento43_cadeia', 'private47.cadeia']) {
      const origem = await seed(), sucessor = await seed();
      await db.query(`INSERT INTO ${table}(origem_id,sucessor_id,user_id) VALUES($1,$2,1)`, [origem, sucessor]);
      for (const cid of [origem, sucessor]) expect((await quote(cid)).motivo).toBe('coorte_ou_evento_protegido');
    }
    // Referência existente não substitui documento, nem sua ausência impede um
    // documento original específico. Nunca escolhe conta nem preenche sem ele.
    for (const existingLedger of [false, true]) {
      const cid = await seed(), aid = existingLedger ? 1 : 2;
      await db.query('UPDATE public.parcelas SET conta_caixa_id=NULL WHERE contrato_id=$1', [cid]);
      if (!existingLedger) await db.query('DELETE FROM public.transacoes_caixa WHERE contrato_id=$1', [cid]);
      expect((await list(1, 0, 100)).contratos.find((x: { contratoId: number }) => x.contratoId === cid).estado).toBe('pendente');
      const documented = await intent(cid, aid);
      expect((await quote(cid, aid)).elegivel).toBe(true);
      expect((await quote(cid, 3)).elegivel).toBe(false);
      const untouched = await state();
      await expect(apply(randomUUID(), { ...documented, evidencia: '' })).rejects.toMatchObject({ code: '22023' });
      expect(await state()).toEqual(untouched);
      expect((await apply(randomUUID(), documented)).status).toBe('confirmed');
      const documentedAfter = await state();
      for (const table of preserved.filter(t => !['contratos', 'parcelas'].includes(t))) expect(documentedAfter[table]).toEqual(untouched[table]);
      expect((documentedAfter.contratos as Record<string, unknown>[]).find(x => x.id === cid)?.conta_caixa_id).toBe(aid);
      expect((documentedAfter.parcelas as Record<string, unknown>[]).filter(x => x.contrato_id === cid).every(x => x.conta_caixa_id === aid && x.valor_pago === null)).toBe(true);
    }
    evidence.push('Documento explícito permite zero candidatas ou referência somente no ledger; conta alheia e referência vazia continuam recusadas');
    const conflictCases: [string, (cid: number) => Promise<unknown>, string][] = [
      ['cliente alheio', cid => db.query('UPDATE public.contratos SET cliente_id=2 WHERE id=$1', [cid]), 'identidade_conflitante'],
      ['parcela alheia', cid => db.query('UPDATE public.parcelas SET user_id=2 WHERE id=$1', [cid * 10]), 'identidade_conflitante'],
      ['cliente parcela divergente', cid => db.query('UPDATE public.parcelas SET cliente_id=2 WHERE id=$1', [cid * 10]), 'identidade_conflitante'],
      ['cobrador alheio', cid => db.query('UPDATE public.contratos SET koletor_id=40 WHERE id=$1', [cid]), 'identidade_conflitante'],
      ['cobrador inativo', cid => db.query('UPDATE public.contratos SET koletor_id=81 WHERE id=$1', [cid]), 'identidade_conflitante'],
      ['ledger alheio', cid => db.query('UPDATE public.transacoes_caixa SET user_id=2 WHERE id=$1', [cid]), 'identidade_conflitante'],
      ['ledger cid conflitante', cid => db.query('UPDATE public.transacoes_caixa SET contrato_id=201 WHERE id=$1', [cid]), 'identidade_conflitante'],
      ['ledger parcela alheia', cid => db.query('UPDATE public.transacoes_caixa SET parcela_id=2010 WHERE id=$1', [cid]), 'identidade_conflitante'],
      ['histórico alheio', cid => db.query("INSERT INTO public.contrato_historico(id,contrato_id,user_id) VALUES($1,$1,'2')", [cid]), 'identidade_conflitante'],
      ['contas múltiplas', cid => db.query('UPDATE public.parcelas SET conta_caixa_id=2 WHERE id=$1', [cid * 10 + 1]), 'contas_conflitantes'],
      ['parcela renovada', cid => db.query("UPDATE public.parcelas SET status='renovada' WHERE id=$1", [cid * 10]), 'coorte_ou_evento_protegido'],
      ['sem parcelas', cid => db.query('DELETE FROM public.parcelas WHERE contrato_id=$1', [cid]), 'identidade_conflitante'],
      ['evento protegido', cid => db.query("INSERT INTO public.contrato_historico(id,contrato_id,user_id,tipo) VALUES($1,$1,'1','reparcelamento')", [cid]), 'coorte_ou_evento_protegido'],
      ['desembolso sem parcela', cid => db.query("UPDATE public.transacoes_caixa SET parcela_id=NULL,categoria='emprestimo_liberado',tipo='saida' WHERE id=$1", [cid]), 'coorte_ou_evento_protegido'],
    ];
    for (const [label, mutate, reason] of conflictCases) {
      const cid = await seed(); await mutate(cid);
      const cq = await quote(cid);
      expect(cq.elegivel, label).toBe(false);
      expect(cq.motivo, label).toBe(reason);
      // A conta é guardada globalmente: não deixar a contaminação proposital
      // de um caso bloquear a cotação dos próximos cenários independentes.
      await db.query('DELETE FROM public.transacoes_caixa WHERE id=$1', [cid]);
      await db.query('DELETE FROM public.contrato_historico WHERE contrato_id=$1', [cid]);
      await db.query('DELETE FROM public.parcelas WHERE contrato_id=$1', [cid]);
      await db.query('DELETE FROM public.contratos WHERE id=$1', [cid]);
    }
    for (const indirect of ['cliente', 'pai_da_parcela']) {
      await db.query('BEGIN');
      if (indirect === 'cliente') await db.query('INSERT INTO public.transacoes_caixa(id,user_id,cliente_id,conta_caixa_id) VALUES(99990,1,2,1)');
      else {
        await db.query('INSERT INTO public.parcelas(id,user_id,contrato_id,cliente_id,conta_caixa_id) VALUES(99990,1,201,2,NULL)');
        await db.query('INSERT INTO public.transacoes_caixa(id,user_id,parcela_id,conta_caixa_id) VALUES(99990,1,99990,1)');
      }
      expect((await quote(2, 1, 1, db)).motivo, indirect).toBe('conta_indisponivel_ou_owner_conflitante');
      await db.query('ROLLBACK');
    }
    // Lista não vaza candidatos alheios mesmo quando parcela aponta outra empresa.
    const foreign = await seed();
    await db.query('UPDATE public.parcelas SET conta_caixa_id=3 WHERE contrato_id=$1', [foreign]);
    const foreignList = await list(1, 0, 100);
    expect(foreignList.contratos.find((x: { contratoId: number }) => x.contratoId === foreign).candidatas).toEqual([{ id: 1, nome: 'Caixa próprio A' }]);
    expect((await quote(foreign)).elegivel).toBe(false);
    evidence.push('Coortes antigas/origens/sucessores/eventos protegidos recusados; identidades/cids/parcelas/candidatas conflitantes recusados');

    // Trigger lança após update do pai: parcelas e auditoria também fazem rollback.
    const rollbackId = await seed(), rollbackPayload = await intent(rollbackId);
    const beforeFailure = await state(), countBeforeFailure = await journalCount();
    await a.query("SET fixture115.fail='yes'");
    await expect(apply(randomUUID(), rollbackPayload)).rejects.toMatchObject({ code: '23514' });
    await a.query('RESET fixture115.fail');
    expect(await state()).toEqual(beforeFailure); expect(await journalCount()).toBe(countBeforeFailure);
    await a.query("SET fixture115.mutate='yes'");
    await expect(apply(randomUUID(), rollbackPayload)).rejects.toMatchObject({ code: '23514' });
    await a.query('RESET fixture115.mutate');
    expect(await state()).toEqual(beforeFailure); expect(await journalCount()).toBe(countBeforeFailure);

    // Cotação antiga após escrita concorrente confirmada => 40001, sem novas escritas.
    const staleId = await seed(), stale = await intent(staleId);
    await db.query('UPDATE public.parcelas SET valor_pago=3.21 WHERE id=$1', [staleId * 10]);
    const staleBefore = await state();
    await expect(apply(randomUUID(), stale)).rejects.toMatchObject({ code: '40001' });
    expect(await state()).toEqual(staleBefore);
    // Rowlock de uma parcela sem protocolo global também é recusado rapidamente.
    const rowId = await seed(), rowIntent = await intent(rowId);
    await db.query('BEGIN'); await db.query('SELECT id FROM public.parcelas WHERE id=$1 LIMIT 1 FOR UPDATE', [rowId * 10]);
    await expect(apply(randomUUID(), rowIntent)).rejects.toMatchObject({ code: '40001' });
    await db.query('ROLLBACK');
    // Conta -> owner -> contrato: cada lock externo causa 40001 sem espera indefinida.
    for (const ns of [22022, 34034, 34035]) {
      const cid = await seed(), pi = await intent(cid);
      await db.query('BEGIN'); await db.query('SELECT pg_advisory_xact_lock($1::integer,$2::integer)', [ns, ns === 34035 ? cid : 1]);
      await expect(apply(randomUUID(), pi)).rejects.toMatchObject({ code: '40001' });
      await db.query('ROLLBACK');
    }
    // Dois clientes, mesmo UUID/payload: uma confirmação, depois replay persistido.
    const raceId = await seed(), racePayload = await intent(raceId), raceKey = randomUUID();
    await a.query('BEGIN'); const raceResult = await apply(raceKey, racePayload, a);
    // Quote não adquire locks nem enxerga aceite não commitado do outro cliente.
    expect((await quote(raceId, 1, 1, b)).estadoHash).toBe(racePayload.hash);
    await expect(apply(randomUUID(), racePayload, b)).rejects.toMatchObject({ code: '40001' });
    const second = apply(raceKey, racePayload, b); await waitLock(b); await a.query('COMMIT');
    expect(await second).toEqual({ ...raceResult, repetida: true });
    // Outro UUID com mesma quote não repara duas vezes.
    await expect(apply(randomUUID(), racePayload, b)).rejects.toMatchObject({ code: '40001' });
    // Consulta aguarda COMMIT da mesma chave; nunca devolve not_found prematuro.
    const lookupId = await seed(), lookupPayload = await intent(lookupId), lookupKey = randomUUID();
    await a.query('BEGIN'); const lookupResult = await apply(lookupKey, lookupPayload, a);
    const querying = lookup(lookupKey, 1, b); await waitLock(b); await a.query('COMMIT');
    expect(await querying).toEqual({ ownerId: 1, status: 'confirmed', result: lookupResult });
    evidence.push('Rollback em guarda falha/efeito lateral; stale quote, rowlock, locks globais e dois clientes mesmo UUID');

    // Encerrar antes do POST: barreira real impede a intenção atrasada.
    const fenceId = await seed(), fencePayload = await intent(fenceId), fenceKey = randomUUID();
    const beforeFence = await state();
    expect(await lookup(fenceKey)).toEqual({ ownerId: 1, status: 'not_found' });
    await a.query('BEGIN'); expect(await close(fenceKey, fencePayload, a)).toEqual({ ownerId: 1, status: 'not_executed' });
    const late = apply(fenceKey, fencePayload, b).then(value => ({ value, code: 'unexpected_success' }), e => e as { code: string });
    await waitLock(b); await a.query('COMMIT'); expect((await late).code).toBe('55000');
    expect(await state()).toEqual(beforeFence);
    expect(await lookup(fenceKey)).toEqual({ ownerId: 1, status: 'not_executed' });
    expect(await close(fenceKey, fencePayload)).toEqual({ ownerId: 1, status: 'not_executed' });
    await expect(apply(fenceKey, { ...fencePayload, evidencia: `${documento} Diferente.` })).rejects.toMatchObject({ code: '23505' });
    await expect(close(fenceKey, { ...fencePayload, motivo: `${motivo} Diferente.` })).rejects.toMatchObject({ code: '23505' });
    // POST antes do encerramento: o encerramento recupera confirmed, não cria fence.
    const postId = await seed(), postPayload = await intent(postId), postKey = randomUUID();
    await a.query('BEGIN'); const postResult = await apply(postKey, postPayload, a);
    const closing = close(postKey, postPayload, b); await waitLock(b); await a.query('COMMIT');
    expect(await closing).toEqual({ ownerId: 1, status: 'confirmed', result: postResult });
    expect((await db.query('SELECT count(*)::int n FROM reconciliacao115.fences WHERE owner_id=1 AND chave=$1 LIMIT 1', [postKey])).rows[0].n).toBe(0);
    // not_found sozinho não é fence e ainda permite retry EXATO.
    const absentId = await seed(), absentPayload = await intent(absentId), absentKey = randomUUID();
    expect(await lookup(absentKey)).toEqual({ ownerId: 1, status: 'not_found' });
    expect((await apply(absentKey, absentPayload)).status).toBe('confirmed');
    // Rollback da primeira aplicação permite retry exato e uma única confirmação.
    const retryId = await seed(), retryPayload = await intent(retryId), retryKey = randomUUID();
    await a.query('BEGIN'); await apply(retryKey, retryPayload, a); await a.query('ROLLBACK');
    expect(await lookup(retryKey)).toEqual({ ownerId: 1, status: 'not_found' });
    expect((await apply(retryKey, retryPayload)).repetida).toBe(false);
    evidence.push('Fence imutável sem financeiro: fencer-before-POST, POST-before-fencer, payload divergente, not_found indeterminado e retry exato');

    // Overflow falha fechado, sem tratar uma prova truncada como completa.
    const overflow = await seed();
    await db.query('INSERT INTO public.parcelas(id,user_id,contrato_id,cliente_id,conta_caixa_id) SELECT $1*10000+n,1,$1,1,1 FROM generate_series(1,1000) n', [overflow]);
    const overflowCount = await journalCount();
    await expect(quote(overflow)).rejects.toMatchObject({ code: '54000' });
    expect(await journalCount()).toBe(overflowCount);
    await db.query('DELETE FROM public.parcelas WHERE contrato_id=$1 AND id>=$1*10000', [overflow]);
    await db.query("INSERT INTO public.contas_caixa(id,user_id,nome) SELECT 10000+n,1,'Sintética overflow '||n FROM generate_series(1,500) n");
    await expect(list()).rejects.toMatchObject({ code: '54000' });
    await db.query('DELETE FROM public.contas_caixa WHERE id>10000');

    const beforeReinstall = await state();
    await expect(db.query(readFileSync('drizzle/0075_reconciliacao_vinculos.sql', 'utf8'))).rejects.toMatchObject({ code: '55000' });
    await db.query('ROLLBACK'); expect(await state()).toEqual(beforeReinstall);
    const direct = await db.query("SELECT n.nspname,p.proname,p.prosecdef,p.proconfig FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='reconciliacao115' OR (n.nspname='public' AND p.proname LIKE 'rpc_%115') ORDER BY p.oid LIMIT 50");
    for (const row of direct.rows) {
      expect(row.prosecdef).toBe(true);
      expect(row.proconfig).toContain('search_path=pg_catalog, pg_temp');
    }
    evidence.push('Instalação one-shot, SECURITY DEFINER/search_path fixo, nenhum predecessor redefinido');
  } finally {
    // Liberar transações antes de encerrar conexões também quando uma asserção falha.
    await Promise.all(clients.map(c => c.query('ROLLBACK').catch(() => {})));
    await Promise.all(clients.map(c => c.end().catch(() => {})));
    if (started) {
      run(`${bin}/pg_ctl`, ['-D', `${root}/data`, '-m', 'fast', '-w', 'stop']);
      let status = 0;
      try { run(`${bin}/pg_ctl`, ['-D', `${root}/data`, 'status']); }
      catch (e) { status = (e as { status: number }).status; }
      expect(status).toBe(3); evidence.push('STOP_EXIT=0 FINAL_STATUS=3');
    }
    writeFileSync(`${root}/evidence.log`, `${evidence.join('\n')}\n`);
    console.log(`RECONCILIACAO115_EVIDENCE=${root}/evidence.log\n${evidence.join('\n')}`);
  }
}, 120000);
