// Ownership: AUTHOR-promessas / 143. Fixtures exclusivamente em RAM/PG privado novo.
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import pg from 'pg';
import { dataCivil143, intencaoInput143, listarInput143, request143, validarLista143, validarResultado143, jsonbCanonical143 } from '../shared/promessas143';
import { consultarIntencao143, hashPayload143, listarPromessas143, salvarPromessa143 } from './services/promessas143';
import { COOKIE_NAME } from '../shared/const';
import { sessionScope51 } from './services/obrigacoes51Rpc';
import type { TrpcContext } from './_core/context';

const spies143 = vi.hoisted(() => ({ generation: vi.fn(async () => {}), provider: vi.fn(async () => null) }));
vi.mock('./db', () => ({ getSupabaseClientAsync: spies143.provider }));
vi.mock('./services/dataGeneration131', () => ({ assertDataGeneration131: spies143.generation }));
vi.mock('../client/src/lib/trpc', () => ({ trpc: {
  auth: { me: { useQuery: () => ({ isSuccess: false, isFetching: false }) } },
  promessas143: { listar: { useQuery: () => ({ isError: false }) }, salvar: { useMutation: () => ({}) } },
  useUtils: () => ({}),
} }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'pt-BR' } }) }));
import { promessas143Router, checkGeneration143 } from './routers/promessas143';
import { Promessas143, confirm143 } from '../client/src/components/Promessas143';

const scope = { ownerId: 1, sessionScope: 'a'.repeat(64), generation: 3, contratoId: 41 };
const request = { acao: 'criar' as const, contratoId: 41, tipo: 'promessa' as const, dataPrometida: '2026-12-31', descricao: 'Descrição de ensaio em RAM' };
const input = () => ({ ...scope, requestId: randomUUID(), request });
const row = () => ({ id: randomUUID(), ownerId: 1, generation: 3, contratoId: 41, clienteId: 21, tipo: 'promessa' as const,
  dataPrometida: request.dataPrometida, descricao: request.descricao, estado: 'pendente' as const, revisao: 1, criadoPor: 1,
  criadoEm: '2026-12-15T12:00:00+00:00', atualizadoEm: '2026-12-15T12:00:00+00:00' });
const result = (i = input()) => ({ ownerId: 1, generation: 3, contratoId: 41, requestId: i.requestId,
  payloadHash: hashPayload143(i.request), request: i.request, evento: { ordem: 1, requestId: i.requestId,
    payloadHash: hashPayload143(i.request), request: i.request, anterior: null, registro: row(), actorId: 1, registradoEm: '2026-12-15T12:00:00+00:00' } });
function client(data: unknown, error: unknown = null, status = 200) {
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  return { calls, rpc: async (name: string, args: Record<string, unknown>) => { calls.push({ name, args }); return { data, error, status }; } };
}
describe('promessas143 — contratos e parsing', () => {
  it.each(['0001-01-01','2000-02-29','2026-12-31','9999-12-31'])('data civil válida %s', value => expect(dataCivil143(value)).toBe(true));
  it.each(['0000-01-01','1900-02-29','2026-02-29','2026-04-31','2026-13-01','2026-12-00','2026-1-01','2026-12-31T00:00:00Z'])('recusa data civil %s', value => expect(dataCivil143(value)).toBe(false));
  it('normaliza descrição e UUID apenas antes da intenção', () => { const i = input(); expect(intencaoInput143.parse({ ...i, requestId: i.requestId.toUpperCase(), request: { ...request, descricao: '  descrição  ' } }).request.descricao).toBe('descrição'); });
  it.each([{ ...request, userId: 2 }, { ...request, valor: '10.00' }, { ...request, descricao: ' ' }, { ...request, descricao: 'x'.repeat(1001) }, { ...request, estado: 'cumprida' }])('recusa propriedades inválidas %#', r => expect(request143.safeParse(r).success).toBe(false));
  it('recusa contrato divergente e revisão sem CAS', () => { expect(intencaoInput143.safeParse({ ...input(), contratoId: 42 }).success).toBe(false); expect(request143.safeParse({ ...request, acao: 'alterar', id: randomUUID(), revisaoEsperada: 0, estado: 'cumprida' }).success).toBe(false); });
  it('canonização é estável e suporta Unicode/newline sem dependência de timezone', () => { expect(jsonbCanonical143({ b: 'é\n', aa: 3, a: true })).toBe('{"a": true, "b": "é\\n", "aa": 3}'); expect(hashPayload143({ a: 1, bb: 2 })).toBe(hashPayload143({ bb: 2, a: 1 })); });
  it('recusa resposta de owner/geração/contrato/revisão divergente', () => { const i = input(), r = result(i); for (const patch of [{ownerId:2},{generation:4},{contratoId:42}]) expect(() => validarResultado143({ ...r, ...patch }, i)).toThrow(); expect(() => validarResultado143({ ...r, evento: { ...r.evento, registro: { ...r.evento.registro, revisao:2 } } },i)).toThrow(); });
  it('declaração cumprida só confirma com anterior pendente e revisão exata', () => { const base = row(), i = { ...input(), request: { ...request, acao: 'alterar' as const, id: base.id, revisaoEsperada:1, estado:'cumprida' as const } }; const r = { ...result(), requestId:i.requestId, request:i.request, payloadHash:hashPayload143(i.request), evento:{ ...result().evento, requestId:i.requestId, request:i.request,payloadHash:hashPayload143(i.request),anterior:base,registro:{...base,estado:'cumprida' as const,revisao:2}} }; expect(validarResultado143(r,i).evento.registro.estado).toBe('cumprida'); expect(() => validarResultado143({...r,evento:{...r.evento,anterior:{...base,estado:'cancelada'}}},i)).toThrow(); });
});
describe('promessas143 — serviços, confirmação e recuperação', () => {
  it('passa owner ctx, geração, UUID e request imutável a uma única RPC', async () => { const i=input(),r=result(i),c=client(r); expect(await salvarPromessa143(c,1,i)).toEqual(r); expect(c.calls).toEqual([{name:'rpc_salvar_promessas143_emprestimos_excluidos145',args:{p_user_id:1,p_generation:3,p_contrato_id:41,p_request_id:i.requestId,p_request:i.request}}]); });
  it('deduplicação usa UUID/payload originais, sem gerar chave no serviço', async () => { const i=input(),r=result(i),c=client(r); expect(await salvarPromessa143(c,1,i)).toEqual(await salvarPromessa143(c,1,i)); expect(c.calls[0].args).toEqual(c.calls[1].args); });
  it('owner e parse invalidam antes da chamada', async () => { const c=client(null); await expect(salvarPromessa143(c,2,input())).rejects.toThrow('Empresa'); await expect(salvarPromessa143(c,1,{...input(),requestId:'x'})).rejects.toThrow(); expect(c.calls).toHaveLength(0); });
  it.each([null,{}, {data:null,error:null,status:503}, {data:null,error:null,extra:true}])('envelope malformado nunca confirma %#', async raw => { await expect(salvarPromessa143({rpc:async()=>raw},1,input())).rejects.toThrow('sem confirmação'); });
  it.each(['PGRST202','42P01','55000'])('migração/base indisponível %s é explícita', async code => { await expect(salvarPromessa143(client(null,{code}),1,input())).rejects.toMatchObject({code:'PRECONDITION_FAILED'}); });
  it.each(['23505','40001','55P03'])('conflito %s não faz reenvio', async code => { const c=client(null,{code}); await expect(salvarPromessa143(c,1,input())).rejects.toMatchObject({code:'CONFLICT'}); expect(c.calls).toHaveLength(1); });
  it('timeout não reenvia nem faz fallback', async () => { const rpc=vi.fn(async()=>{throw Error('timeout');}); await expect(salvarPromessa143({rpc},1,input())).rejects.toThrow('rollback'); expect(rpc).toHaveBeenCalledTimes(1); });
  it('hash divergente não confirma sucesso', async () => { const i=input(); await expect(salvarPromessa143(client({...result(i),payloadHash:'0'.repeat(64)}),1,i)).rejects.toThrow('sem confirmação'); });
  it('consulta exata confirma evento, nunca UUID sozinho', async () => { const i=input(),r={...result(i),status:'confirmada' as const}; expect(await consultarIntencao143(client(r),1,i)).toEqual(r); await expect(consultarIntencao143(client({...r,requestId:randomUUID()}),1,i)).rejects.toThrow('sem confirmação'); });
  it('ausência é nao_confirmada, nunca fence ou sucesso', async () => { const i=input(),r={status:'nao_confirmada',ownerId:1,generation:3,contratoId:41,requestId:i.requestId,request:i.request,payloadHash:hashPayload143(i.request)}; expect(await consultarIntencao143(client(r),1,i)).toEqual(r); await expect(consultarIntencao143(client({...r,status:'nao_executada'}),1,i)).rejects.toThrow(); });
  it('lista vazia somente com vínculo próprio confirmado', async () => { const i=listarInput143.parse(scope),r={ownerId:1,generation:3,contratoId:41,clienteId:21,registros:[],eventos:[],nextCursor:null,nextEventosCursor:null}; expect(await listarPromessas143(client(r),1,i)).toEqual(r); await expect(listarPromessas143(client({...r,ownerId:2}),1,i)).rejects.toThrow(); expect(()=>validarLista143({...r,nextCursor:randomUUID()},i)).toThrow(); });
  it('cliente confirma hash e conteúdo, sem receber financeiro', async () => { const i=input(),r=result(i); expect(await confirm143(r,i)).toEqual(r); await expect(confirm143({...r,payloadHash:'0'.repeat(64)},i)).rejects.toThrow(); });
});
describe('promessas143 — guardas reais do router e SSR', () => {
  function ctx(uid: number | null = 1): TrpcContext { return {user: uid===null ? null : { id:uid,role:'user' },req:{headers:{cookie:`${COOKIE_NAME}=ensaio143`, 'x-cobrapro-generation131':'3'}},res:{}} as unknown as TrpcContext; }
  it('sem auth recusa antes da geração/fonte', async () => { spies143.provider.mockClear(); spies143.generation.mockClear(); await expect(promessas143Router.createCaller(ctx(null)).listar(listarInput143.parse(scope))).rejects.toMatchObject({code:'UNAUTHORIZED'}); expect(spies143.provider).not.toHaveBeenCalled(); expect(spies143.generation).not.toHaveBeenCalled(); });
  it('recovery query usa ingress131 e sessão exata antes da fonte', async () => { spies143.provider.mockClear(); spies143.generation.mockClear(); await expect(promessas143Router.createCaller(ctx()).consultarIntencao(input())).rejects.toMatchObject({code:'CONFLICT'}); expect(spies143.generation).toHaveBeenCalledTimes(1); expect(spies143.provider).not.toHaveBeenCalled(); });
  it('owner diferente mesmo cookie recusa', async () => { spies143.provider.mockClear(); const i={...input(),sessionScope:sessionScope51(2,`${COOKIE_NAME}=ensaio143`)}; await expect(promessas143Router.createCaller(ctx(2)).salvar(i)).rejects.toMatchObject({code:'CONFLICT'}); expect(spies143.provider).not.toHaveBeenCalled(); });
  it('header diferente do payload recusa', () => { expect(()=>checkGeneration143({'x-cobrapro-generation131':'4'},3)).toThrow(); expect(()=>checkGeneration143({'x-cobrapro-generation131':['3']},3)).toThrow(); });
  it('SSR sem window/storage mostra indisponibilidade, sem falso vazio', () => { const html=renderToStaticMarkup(createElement(Promessas143,{ownerId:1,sessionScope:scope.sessionScope,contratoId:41})); expect(html).toContain('Promessas indisponíveis'); expect(html).not.toContain('Nenhum registro nesta página confirmada'); expect(html).toContain('disabled'); });
  it('não altera handlers financeiros e mantém proteção de queries/mutex/cache privado', () => { const s=readFileSync(new URL('../client/src/components/Promessas143.tsx',import.meta.url),'utf8'); expect(s).not.toMatch(/atualizarFinanceiro|localStorage|sessionStorage|parcelas\./); expect(s).toContain('lock.busy = true'); expect(s).toContain('abortOnUnmount: true'); expect(s).toContain('gcTime: 0'); expect(s).toContain('current.current.active = false'); expect(s).toContain('life.controllers.forEach(c => c.abort())'); const router=readFileSync(new URL('./routers/promessas143.ts',import.meta.url),'utf8'); expect(router).toContain('await assertDataGeneration131'); expect(router).not.toContain('publicProcedure'); });
});

// Opt-in exige somente socket local criado especificamente para143. Nunca lê env de produção.
const privateSocket = process.env.PROMESSAS143_PRIVATE_SOCKET;
const sqlDescribe = privateSocket === '/dev/shm/promessas143-private/socket' ? describe : describe.skip;
sqlDescribe('promessas143 — PostgreSQL17 privado novo, fixtures RAM', () => {
  let db: pg.Client;
  const req = JSON.stringify(request);
  const call = async (key: string, q = request, uid=1, gen=3, cid=41) => (await db.query('SELECT public.rpc_salvar_promessas143($1,$2,$3,$4,$5::jsonb) r LIMIT 1',[uid,gen,cid,key,JSON.stringify(q)])).rows[0].r;
  beforeAll(async () => {
    db = new pg.Client({host:privateSocket,port:55443,user:'postgres',database:process.env.PROMESSAS143_PRIVATE_DATABASE === 'promessas143_third' ? 'promessas143_third' : process.env.PROMESSAS143_PRIVATE_DATABASE === 'promessas143_second' ? 'promessas143_second' : 'postgres'}); await db.connect();
    const version=(await db.query("SELECT current_setting('server_version_num') v LIMIT 1")).rows[0].v; expect(Number(version)/10000|0).toBe(17);
    await db.query(`
      DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon' LIMIT 1) THEN CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; END IF; END $$;
      CREATE TABLE public.users(id integer PRIMARY KEY,role text); CREATE TABLE public.clientes(id integer PRIMARY KEY,user_id integer);
      CREATE TABLE public.contratos(id integer PRIMARY KEY,user_id integer,cliente_id integer,koletor_id integer,status text NOT NULL DEFAULT 'ativo');
      CREATE TABLE public.koletores(id integer PRIMARY KEY,user_id integer,perfil text,ativo boolean);
      CREATE TABLE public.configuracoes(id integer PRIMARY KEY,user_id integer,chave text,valor text);
      CREATE TABLE public.caixa37_manifesto(id integer PRIMARY KEY,assinatura text);
      CREATE SCHEMA obrigacoes51; CREATE SCHEMA lista_controles67; CREATE TABLE obrigacoes51.encerramentos(user_id integer,contrato_id integer PRIMARY KEY,operacao_id uuid); CREATE TABLE obrigacoes51.arquivos(user_id integer,contrato_id integer,parcela_id integer,operacao_id uuid);
      -- Somente adapters dos selos antigos, não prova de compatibilidade do baseline completo.
      CREATE FUNCTION public.caixa37_metadata() RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
        SELECT encode(sha256(convert_to(coalesce(jsonb_agg(jsonb_build_array(p.oid,to_jsonb(p),pg_get_functiondef(p.oid)) ORDER BY p.oid),'[]'::jsonb)::text,'UTF8')),'hex') FROM pg_proc p WHERE p.pronamespace='public'::regnamespace LIMIT 1;
      $$;
      CREATE FUNCTION public.caixa37_verificar() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ BEGIN
        IF (SELECT assinatura FROM public.caixa37_manifesto WHERE id=1 LIMIT 1) IS DISTINCT FROM public.caixa37_metadata() THEN RAISE EXCEPTION 'seal drift'; END IF; END $$;
      CREATE FUNCTION obrigacoes51.verificar() RETURNS void LANGUAGE plpgsql AS $$ BEGIN RETURN; END $$;
      CREATE FUNCTION lista_controles67.verificar() RETURNS void LANGUAGE plpgsql AS $$ BEGIN RETURN; END $$;
      INSERT INTO public.users VALUES(1,'user'),(2,'user'),(3,'user'),(4,'user');
      INSERT INTO public.clientes VALUES(21,1),(22,2),(23,3),(24,4);
      INSERT INTO public.contratos VALUES(41,1,21,NULL,'ativo'),(42,2,22,NULL,'ativo'),(43,1,22,NULL,'ativo'),(44,3,23,31,'ativo'),(45,3,23,32,'ativo'),(46,4,24,NULL,'ativo');
      INSERT INTO public.koletores VALUES(31,3,'koletor',true),(40,4,'gerente',true),(41,4,'admin',true);
      INSERT INTO public.configuracoes VALUES(1,NULL,'__cobrapro_data_generation131','{"generation":3,"maintenance":false}');
      INSERT INTO public.caixa37_manifesto SELECT 1,public.caixa37_metadata() LIMIT 1;
    `);
    await db.query(readFileSync(new URL('../drizzle/0078_promessas143.sql',import.meta.url),'utf8'));
  },30000);
  afterAll(async () => { if(db) await db.end(); });
  it('SQL real cria pendente e evento no mesmo commit, hash igual ao Node e replay exato', async () => { const key=randomUUID(),r=await call(key); expect(r.payloadHash).toBe(hashPayload143(request)); expect(r.evento.registro.estado).toBe('pendente'); expect(r.evento.registro.clienteId).toBe(21); expect(await call(key)).toEqual(r); expect((await db.query('SELECT count(*)::int n FROM promessas143.eventos WHERE request_id=$1 LIMIT 1',[key])).rows[0].n).toBe(1); await expect(call(key,{...request,descricao:'Outro payload'})).rejects.toMatchObject({code:'23505'}); });
  it('SQL CAS manual cumpre sem alterar nenhum contrato; terminal não reabre', async () => { const r=await call(randomUUID()),x=r.evento.registro; const q={...request,acao:'alterar',id:x.id,revisaoEsperada:1,estado:'cumprida'} as any; const before=(await db.query('SELECT to_jsonb(c) r FROM public.contratos c WHERE id=41 LIMIT 1')).rows[0].r; const k=randomUUID(),next=await call(k,q); expect(next.evento.registro.revisao).toBe(2); expect(next.evento.anterior.revisao).toBe(1); expect(await call(k,q)).toEqual(next); expect((await db.query('SELECT to_jsonb(c) r FROM public.contratos c WHERE id=41 LIMIT 1')).rows[0].r).toEqual(before); await expect(call(randomUUID(),q)).rejects.toMatchObject({code:'40001'}); await expect(call(randomUUID(),{...q,revisaoEsperada:2,estado:'pendente'})).rejects.toMatchObject({code:'40001'}); });
  it('SQL conflito de revisão em pendente não produz evento', async () => { const r=await call(randomUUID()),q={...request,acao:'alterar',id:r.evento.registro.id,revisaoEsperada:99,estado:'pendente'} as any,k=randomUUID(); await expect(call(k,q)).rejects.toMatchObject({code:'40001'}); expect((await db.query('SELECT count(*)::int n FROM promessas143.eventos WHERE request_id=$1 LIMIT 1',[k])).rows[0].n).toBe(0); });
  it('SQL owner/cliente/perfil/assignment são revalidados na transação', async () => { await expect(call(randomUUID(),{...request,contratoId:42},1,3,42)).rejects.toMatchObject({code:'42501'}); await expect(call(randomUUID(),{...request,contratoId:43},1,3,43)).rejects.toMatchObject({code:'42501'}); expect((await call(randomUUID(),{...request,contratoId:44},3,3,44)).ownerId).toBe(3); await expect(call(randomUUID(),{...request,contratoId:45},3,3,45)).rejects.toMatchObject({code:'42501'}); await expect(call(randomUUID(),{...request,contratoId:46},4,3,46)).rejects.toMatchObject({code:'42501'}); });
  it('SQL perfil inativo ou NULL recusa sem ocultar perfil; atribuição revogada bloqueia replay', async () => { await db.query('UPDATE public.koletores SET ativo=false WHERE id=31');try{await expect(call(randomUUID(),{...request,contratoId:44},3,3,44)).rejects.toMatchObject({code:'42501'});}finally{await db.query('UPDATE public.koletores SET ativo=true WHERE id=31');} await db.query('UPDATE public.koletores SET perfil=NULL WHERE id=31');try{await expect(call(randomUUID(),{...request,contratoId:44},3,3,44)).rejects.toMatchObject({code:'42501'});}finally{await db.query("UPDATE public.koletores SET perfil='koletor' WHERE id=31");} const k=randomUUID(),q={...request,contratoId:44};await call(k,q,3,3,44);await db.query('UPDATE public.contratos SET koletor_id=32 WHERE id=44');try{await expect(call(k,q,3,3,44)).rejects.toMatchObject({code:'42501'});}finally{await db.query('UPDATE public.contratos SET koletor_id=31 WHERE id=44');} });
  it('SQL vínculo de cliente alterado bloqueia replay/recovery, sem adotar agregado anterior', async () => { const k=randomUUID();await call(k);await db.query('UPDATE public.contratos SET cliente_id=999 WHERE id=41');await db.query('INSERT INTO public.clientes VALUES(999,1)');try{await expect(call(k)).rejects.toMatchObject({code:'23505'});await expect(db.query('SELECT public.rpc_consultar_intencao_promessas143(1,3,41,$1,$2::jsonb) r LIMIT 1',[k,req])).rejects.toMatchObject({code:'23505'});}finally{await db.query('UPDATE public.contratos SET cliente_id=21 WHERE id=41');} });
  it('SQL recovery estrito: payload diferente conflita e ausência não prova execução', async () => { const k=randomUUID(),r=await call(k); const recovery=(await db.query('SELECT public.rpc_consultar_intencao_promessas143(1,3,41,$1,$2::jsonb) r LIMIT 1',[k,req])).rows[0].r; expect(recovery).toEqual({...r,status:'confirmada'}); await expect(db.query('SELECT public.rpc_consultar_intencao_promessas143(1,3,41,$1,$2::jsonb) r LIMIT 1',[k,JSON.stringify({...request,tipo:'acordo'})])).rejects.toMatchObject({code:'23505'}); expect((await db.query('SELECT public.rpc_consultar_intencao_promessas143(1,3,41,$1,$2::jsonb) r LIMIT 1',[randomUUID(),req])).rows[0].r.status).toBe('nao_confirmada'); });
  it('SQL datas e propriedades inválidas recusam sem fallback', async () => { await expect(call(randomUUID(),{...request,dataPrometida:'2026-02-29'})).rejects.toThrow(); await expect(call(randomUUID(),{...request,valor:100} as any)).rejects.toMatchObject({code:'22023'}); await expect(call(randomUUID(),{...request,descricao:' '})).rejects.toMatchObject({code:'22023'}); });
  it('SQL geração obsoleta/maintenance bloqueia escrita e recovery', async () => { await expect(call(randomUUID(),request,1,2)).rejects.toMatchObject({code:'55000'}); await db.query(`UPDATE public.configuracoes SET valor='{"generation":3,"maintenance":true}' WHERE id=1`); try { await expect(call(randomUUID())).rejects.toMatchObject({code:'55000'}); await expect(db.query('SELECT public.rpc_consultar_intencao_promessas143(1,3,41,$1,$2::jsonb) r LIMIT 1',[randomUUID(),req])).rejects.toMatchObject({code:'55000'}); } finally { await db.query(`UPDATE public.configuracoes SET valor='{"generation":3,"maintenance":false}' WHERE id=1`); } });
  it('SQL ACL service only, tabelas sem acesso direto e append-only inclusive owner', async () => { const acl=(await db.query("SELECT has_function_privilege('service_role','public.rpc_salvar_promessas143(integer,bigint,integer,uuid,jsonb)','EXECUTE') s,has_function_privilege('anon','public.rpc_salvar_promessas143(integer,bigint,integer,uuid,jsonb)','EXECUTE') a,has_schema_privilege('service_role','promessas143','USAGE') u,has_table_privilege('service_role','promessas143.eventos','SELECT') t LIMIT 1")).rows[0]; expect(acl).toEqual({s:true,a:false,u:false,t:false}); await db.query('SET ROLE service_role'); try { expect((await db.query('SELECT public.rpc_listar_promessas143(1,3,41) r LIMIT 1')).rows[0].r.ownerId).toBe(1); await expect(db.query('SELECT ordem FROM promessas143.eventos LIMIT 1')).rejects.toMatchObject({code:'42501'}); } finally { await db.query('RESET ROLE'); } const k=randomUUID();await call(k); await expect(db.query('UPDATE promessas143.eventos SET request_hash=$1 WHERE request_id=$2',['0'.repeat(64),k])).rejects.toMatchObject({code:'42501'}); });
  it('SQL agregado sem evento é recusado no commit diferido', async () => { await db.query('BEGIN'); await db.query("INSERT INTO promessas143.registros(id,owner_id,generation,contrato_id,cliente_id,tipo,data_prometida,descricao,estado,revisao,criado_por) VALUES($1,1,3,41,21,'promessa','2026-12-31','ensaio sem evento','pendente',1,1)",[randomUUID()]); await expect(db.query('COMMIT')).rejects.toMatchObject({code:'23514'}); });

  it('SQL lifecycle fechado/arquivado bloqueia nova escrita e mantém replay histórico explícito', async () => {
    const k=randomUUID(), r=await call(k);
    await db.query("UPDATE public.contratos SET status='encerrado' WHERE id=41");
    try { await expect(call(randomUUID())).rejects.toMatchObject({code:'55000'}); expect(await call(k)).toEqual(r); }
    finally { await db.query("UPDATE public.contratos SET status='ativo' WHERE id=41"); }
  });
  it('SQL lifecycle arquivo de contrato bloqueia nova escrita e recovery mantém evento histórico', async () => {
    const k=randomUUID(), r=await call(k);
    await db.query("INSERT INTO obrigacoes51.arquivos(user_id,contrato_id,parcela_id,operacao_id) VALUES(1,41,NULL,gen_random_uuid())");
    try { await expect(call(randomUUID())).rejects.toMatchObject({code:'55000'}); expect(await call(k)).toEqual(r); }
    finally { await db.query('DELETE FROM obrigacoes51.arquivos WHERE contrato_id=41 AND parcela_id IS NULL'); }
  });
  it('SQL runtime metadata drift falha fechado antes de ausência/lista/recovery', async () => {
    await db.query('BEGIN'); await db.query('ALTER TABLE promessas143.registros DISABLE ROW LEVEL SECURITY');
    try { await expect(db.query('SELECT public.rpc_listar_promessas143(1,3,41) r LIMIT 1')).rejects.toMatchObject({code:'55000'}); } finally { await db.query('ROLLBACK'); }
  });

  it('SQL pagina registros e eventos explicitamente, sem apresentar truncamento como completo', async () => { for(let n=0;n<23;n++) await call(randomUUID()); const page=(await db.query('SELECT public.rpc_listar_promessas143(1,3,41) r LIMIT 1')).rows[0].r; expect(page.registros).toHaveLength(20);expect(page.eventos).toHaveLength(20);expect(page.nextCursor).not.toBeNull();expect(page.nextEventosCursor).not.toBeNull(); expect(validarLista143(page,listarInput143.parse(scope))).toEqual(page); const next=(await db.query('SELECT public.rpc_listar_promessas143(1,3,41,$1,$2) r LIMIT 1',[page.nextCursor,page.nextEventosCursor])).rows[0].r; expect(next.registros.every((r:any)=>r.id>page.nextCursor)).toBe(true);expect(next.eventos.every((e:any)=>e.ordem>page.nextEventosCursor)).toBe(true); });
  it('SQL CAS concorrente: duas alterações da mesma revisão só confirmam uma', async () => { const original=await call(randomUUID()),q={...request,acao:'alterar',id:original.evento.registro.id,revisaoEsperada:1,estado:'pendente'};const other=new pg.Client({host:privateSocket,port:55443,user:'postgres',database:process.env.PROMESSAS143_PRIVATE_DATABASE === 'promessas143_third' ? 'promessas143_third' : process.env.PROMESSAS143_PRIVATE_DATABASE === 'promessas143_second' ? 'promessas143_second' : 'postgres'});await other.connect();try{const results=await Promise.allSettled([call(randomUUID(),q as any),other.query('SELECT public.rpc_salvar_promessas143(1,3,41,$1,$2::jsonb) r LIMIT 1',[randomUUID(),JSON.stringify(q)])]);expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);const failed=results.find(r=>r.status==='rejected') as PromiseRejectedResult;expect(failed.reason.code).toBe('40001');}finally{await other.end();} });
  it('SQL recovery concorrente aguarda writer e confirma o evento, sem ausência prematura', async () => { const other=new pg.Client({host:privateSocket,port:55443,user:'postgres',database:process.env.PROMESSAS143_PRIVATE_DATABASE === 'promessas143_third' ? 'promessas143_third' : process.env.PROMESSAS143_PRIVATE_DATABASE === 'promessas143_second' ? 'promessas143_second' : 'postgres'});await other.connect();const k=randomUUID();try{await db.query('BEGIN');const r=await call(k);let finished=false;const pending=other.query('SELECT public.rpc_consultar_intencao_promessas143(1,3,41,$1,$2::jsonb) r LIMIT 1',[k,req]).then(x=>{finished=true;return x.rows[0].r;});await new Promise(resolve=>setTimeout(resolve,40));expect(finished).toBe(false);await db.query('COMMIT');expect(await pending).toEqual({...r,status:'confirmada'});}finally{await db.query('ROLLBACK');await other.end();} });
  it('SQL concorrência: dois pedidos no mesmo UUID produzem um único evento', async () => { const other=new pg.Client({host:privateSocket,port:55443,user:'postgres',database:process.env.PROMESSAS143_PRIVATE_DATABASE === 'promessas143_third' ? 'promessas143_third' : process.env.PROMESSAS143_PRIVATE_DATABASE === 'promessas143_second' ? 'promessas143_second' : 'postgres'});await other.connect();const k=randomUUID();try { const [a,b]=await Promise.all([call(k),other.query('SELECT public.rpc_salvar_promessas143(1,3,41,$1,$2::jsonb) r LIMIT 1',[k,req]).then(r=>r.rows[0].r)]);expect(a).toEqual(b);expect((await db.query('SELECT count(*)::int n FROM promessas143.eventos WHERE request_id=$1 LIMIT 1',[k])).rows[0].n).toBe(1); }finally{await other.end();} });
});
