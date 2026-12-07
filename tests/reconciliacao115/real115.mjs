// Integração REAL115: mesmo cluster/conexão do pg-profile5253; nunca carrega a fixture115 com stubs.
// Fixtures exclusivamente sintéticas novas, depois dos 31 casos51/adversarial52/53 originais.
export async function run({db,sql,rpc,reject,assert,save,financial,result,config,read,hash,candidate,randomUUID}){
 assert.equal(result.mode,'green');assert.equal(process.argv[3],'private');assert.equal(result.regressions51,31);
 const role=(await sql("SELECT rolsuper,rolbypassrls FROM pg_roles WHERE rolname=current_user LIMIT 1"))[0];assert.deepEqual(role,{rolsuper:false,rolbypassrls:false});
 assert.equal(db.connectionParameters.host,config.host);await rpc('obrigacoes51.verificar');await rpc('public.caixa37_verificar');
 const exact=(a,b,label)=>assert.equal(JSON.stringify(a),JSON.stringify(b),label);
 const guards=['public.ciclo_guardar()','public.legados_guardar()','public.multimodal_guardar()','public.multa36_guardar()','public.caixa37_conta_guardar()','obrigacoes51.guardar()'];
 const guardState=()=>sql("SELECT p.oid,p.oid::regprocedure::text signature,to_jsonb(p) metadata,pg_get_functiondef(p.oid) definition FROM pg_proc p WHERE p.oid=ANY(ARRAY(SELECT to_regprocedure(x) FROM unnest($1::text[]) x)) ORDER BY p.oid LIMIT 6",[guards]);
 const triggers=()=>sql("SELECT t.oid,to_jsonb(t) metadata,pg_get_triggerdef(t.oid) definition FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN('public','obrigacoes51','inclusao52','sucessores53','private47') ORDER BY t.oid LIMIT 10000");
 const g0=await guardState(),t0=await triggers();assert.equal(g0.length,6);
 for(const g of g0)assert.ok(t0.some(t=>String(t.metadata.tgfoid)===String(g.oid)&&['O','A'].includes(t.metadata.tgenabled)),g.signature+' enabled');
 // Fixture PRIVADA sintética, sem documentação produtiva; colunas preparadas no pg115 ANTES de todos os selos.
 // Aqui apenas se verifica a preparação antecipada: nenhum DDL, UPDATE de selo ou reseal.
 const legacyFinancial=await financial(),fixtureSealBefore=await rpc('public.caixa37_metadata');
 assert.deepEqual(result.fixtureExtension115,{privateOnly:true,synthetic:true,productionDocumentation:false,beforeAllPredecessorSeals:true,columns:['users.role IF NOT EXISTS','koletores.perfil IF NOT EXISTS']});
 const fixtureColumns=await sql("SELECT table_name,column_name FROM information_schema.columns WHERE table_schema='public' AND ((table_name='users' AND column_name='role') OR (table_name='koletores' AND column_name='perfil')) ORDER BY table_name,column_name LIMIT 2");
 assert.deepEqual(fixtureColumns,[{table_name:'koletores',column_name:'perfil'},{table_name:'users',column_name:'role'}],'colunas sintéticas devem existir antes da integração real115');
 const fixtureSealAfter=await rpc('public.caixa37_metadata');
 assert.equal(fixtureSealAfter,fixtureSealBefore,'verificação da preparação antecipada sem alteração de selo');
 result.fixtureExtension115={...result.fixtureExtension115,preparationVerified:true,fixtureSealBefore,fixtureSealAfter,financialUnchanged:true};
 exact(await financial(),legacyFinancial,'fixture extension sem DML financeiro');await rpc('public.caixa37_verificar');
 // IDs novos e reservados; nenhum UPDATE/DELETE em contrato/parcela/histórico legado.
 await sql("INSERT INTO public.users(id,role) VALUES(1115,'user'),(1116,'user'),(1117,'admin'); INSERT INTO public.clientes(id,user_id,nome) VALUES(1115001,1115,'Sintético REAL115'),(1115002,1116,'Sintético outra empresa115'),(1115003,1117,'Sintético ADM115'); INSERT INTO public.contas_caixa(id,user_id,nome,saldo,ativo) VALUES(1115001,1115,'Caixa sintético115',123.45,true),(1115002,1116,'Caixa foreign115',67.89,true),(1115003,1117,'Caixa ADM115',98.76,true)");
 await sql("INSERT INTO public.contratos(id,user_id,cliente_id,conta_caixa_id,modalidade,tipo_taxa,valor_principal,valor_parcela,total_contrato,num_parcelas,numero_parcelas,data_inicio,data_vencimento,status,observacoes) SELECT i,CASE WHEN i<1115003 THEN 1115 WHEN i=1115003 THEN 1116 ELSE 1117 END,CASE WHEN i<1115003 THEN 1115001 WHEN i=1115003 THEN 1115002 ELSE 1115003 END,NULL,'mensal','mensal',100,50,100,2,2,'2026-11-01','2027-02-10','ativo',NULL FROM generate_series(1115001,1115004) i");
 await sql("INSERT INTO public.parcelas(id,contrato_id,user_id,cliente_id,conta_caixa_id,numero,numero_parcela,valor,valor_original,valor_juros,valor_pago,data_vencimento,status,observacoes) SELECT i*10+j,i,CASE WHEN i<1115003 THEN 1115 WHEN i=1115003 THEN 1116 ELSE 1117 END,CASE WHEN i<1115003 THEN 1115001 WHEN i=1115003 THEN 1115002 ELSE 1115003 END,CASE WHEN i=1115001 AND j=1 THEN 1115001 ELSE NULL END,j,j,50,CASE WHEN j=1 THEN 50 ELSE NULL END,0,CASE WHEN j=1 THEN NULL ELSE 0 END,make_date(2027,j,10),'pendente',NULL FROM generate_series(1115001,1115004) i CROSS JOIN generate_series(1,2) j");
 exact(await guardState(),g0,'seed com seis guardas reais intactas');exact(await triggers(),t0,'seed sem desabilitar guardas');await rpc('public.caixa37_verificar');
 const preserved=['users','clientes','koletores','contas_caixa','transacoes_caixa','contrato_historico','emprestimos_rpc_operacoes','operacoes_financeiras','auditoria_financeira','legados_estados','multimodal_origens','multa36_origens','ciclo_estados','multimodal_estados','multa36_estados','reparcelamento43_estados','reparcelamento43_cadeia','private47.cadeia','obrigacoes51.operacoes','obrigacoes51.encerramentos','obrigacoes51.cancelamentos','obrigacoes51.adicionais','obrigacoes51.arquivos','inclusao52.adicionais','sucessores53.operacoes','renovacao_provas'];
 const proofs=async()=>{const o={};for(const name of preserved){assert.match(name,/^[a-z0-9_.]+$/);o[name]=(await sql(`SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY to_jsonb(x)::text),'[]'::jsonb) s FROM ${name.includes('.')?name:'public.'+name} x LIMIT 1`))[0].s;}return o;};
 const beforeInstall=await financial(),proofBefore=await proofs(),sealBefore=await rpc('public.caixa37_metadata');
 // Texto JSONB emitido pelo PG mantém a escala NUMERIC; não reserializar via Number/JSON.stringify.
 const financialText=async()=>(await sql("SELECT jsonb_build_object('contas',(SELECT jsonb_agg(to_jsonb(a) ORDER BY id) FROM public.contas_caixa a LIMIT 1),'ledger',(SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM public.transacoes_caixa t LIMIT 1),'contratos',(SELECT jsonb_agg(to_jsonb(c) ORDER BY id) FROM public.contratos c LIMIT 1),'parcelas',(SELECT jsonb_agg(to_jsonb(p) ORDER BY id) FROM public.parcelas p LIMIT 1),'historico',(SELECT jsonb_agg(to_jsonb(h) ORDER BY id) FROM public.contrato_historico h LIMIT 1))::text s LIMIT 1"))[0].s;
 const beforeInstallText=await financialText();save('real115-financial-before-install.canonical.json',beforeInstallText);
 const ddl=read(candidate+'/drizzle/0075_reconciliacao_vinculos.sql');result.ddl115Sha256=hash(ddl);save('real115-production-source.sql',ddl);
 await sql(ddl);exact(await financial(),beforeInstall,'install75 financial byte-json exact');exact(await proofs(),proofBefore,'install75 proofs intactas');
 assert.equal(await financialText(),beforeInstallText,'instalação preserva texto JSONB canônico integral, inclusive escala NUMERIC');
 exact(await guardState(),g0,'install75 seis funções metadata integral');exact(await triggers(),t0,'install75 triggers originais intactos');await rpc('public.caixa37_verificar');
 const sealAfter=await rpc('public.caixa37_metadata');assert.notEqual(sealAfter,sealBefore);
 // A linha instalada/commitada, com hashes conferidos, confirma o avanço install-only37.
 const audit=(await sql('SELECT id,antes37,depois37,funcoes_novas,financeiro_hash,registrado_em FROM reconciliacao115.instalacao ORDER BY id LIMIT 2'));
 assert.equal(audit.length,1);assert.equal(audit[0].id,1);assert.equal(audit[0].antes37,sealBefore);assert.equal(audit[0].depois37,sealAfter);
 assert.equal(audit[0].funcoes_novas.length,5);assert.equal(new Set(audit[0].funcoes_novas).size,5);assert.equal(audit[0].financeiro_hash,hash(beforeInstallText));
 const api=async(name,args)=>{await sql('SET ROLE service_role');try{return await rpc('public.rpc_'+name+'115',args);}finally{await sql('RESET ROLE');}};
 const list=(uid=1115)=>api('lista_reconciliacao',[uid,0,100]);const quote=(cid,aid=1115001,uid=1115)=>api('cotar_reconciliacao',[uid,cid,aid]);
 const beforeRead=await financial(),listed=await list();assert.equal(listed.ownerId,1115);assert.equal(listed.total,2);assert.deepEqual(listed.contratos.map(x=>x.contratoId),[1115001,1115002]);
 assert.deepEqual(listed.contratos[0].candidatas,[{id:1115001,nome:'Caixa sintético115'}]);assert.deepEqual(listed.contratos[1].candidatas,[]);assert.deepEqual(listed.contas,[{id:1115001,nome:'Caixa sintético115'}]);
 for(const c of listed.contratos){assert.equal(c.contaAtualId,null);assert.equal(c.estado,'pendente');}
 await reject(()=>list(1117),'42501');await reject(()=>quote(1115003),'42501');await reject(()=>quote(1115004),'42501');assert.equal((await quote(1115001,1115002)).elegivel,false);
 const quotes=[];for(const cid of [1115001,1115002]){const q=await quote(cid);assert.equal(q.elegivel,true);assert.equal(q.parcelasVincular,cid===1115001?1:2);assert.match(q.estadoHash,/^[a-f0-9]{64}$/);exact(await quote(cid),q,'quote estável');quotes.push(q);}
 exact(await financial(),beforeRead,'listar/cotar/user ADM foreign sem escrita');exact(await proofs(),proofBefore,'leituras preservam NULL e provas');
 const motivo='Responsável conferiu documento SINTÉTICO para integração REAL115.';const documento='DOCUMENTO SINTÉTICO EXPLÍCITO REAL115, REF-1115: teste privado, não comprova origem histórica.';
 const invoke=(name,key,q,e=documento)=>api(name,[1115,key,q.contratoId,1115001,q.estadoHash,motivo,e]);
 const lookup=key=>api('consultar_reconciliacao',[1115,key]);
 // Fence é apenas intenção não executada; não altera dados nem consome o caso2.
 const fenceKey=randomUUID(),fenceBefore=await financial();assert.deepEqual(await lookup(fenceKey),{ownerId:1115,status:'not_found'});
 assert.deepEqual(await invoke('encerrar_reconciliacao',fenceKey,quotes[1]),{ownerId:1115,status:'not_executed'});await reject(()=>invoke('reconciliar_vinculo',fenceKey,quotes[1]),'55000');
 assert.deepEqual(await lookup(fenceKey),{ownerId:1115,status:'not_executed'});exact(await financial(),fenceBefore,'fence sem DML financeiro');
 const operations=[];
 for(const q of quotes){
  const cid=q.contratoId,key=randomUUID(),before=await financial();await reject(()=>invoke('reconciliar_vinculo',key,q,''),'22023');exact(await financial(),before,'documento ausente rollback');
  const confirmed=await invoke('reconciliar_vinculo',key,q);assert.equal(confirmed.status,'confirmed');assert.equal(confirmed.repetida,false);assert.equal(confirmed.contratoId,cid);
  const expected=structuredClone(before);expected.contratos=expected.contratos.map(c=>c.id===cid?{...c,conta_caixa_id:1115001}:c);expected.parcelas=expected.parcelas.map(p=>p.contrato_id===cid&&p.conta_caixa_id===null?{...p,conta_caixa_id:1115001}:p);
  const after=await financial();exact(after,expected,'somente contrato/parcelas conta_caixa_id; todos outros campos/NULL byte-exact');exact(await proofs(),proofBefore,'ledger/contas/histórico/provas byte-exact');
  const j=(await sql('SELECT to_jsonb(j) snapshot,reconciliacao115.hash(request) rh,reconciliacao115.hash(antes) eh FROM reconciliacao115.journal j WHERE owner_id=1115 AND chave=$1 LIMIT 1',[key]))[0];assert.ok(j);assert.equal(j.snapshot.request_hash,j.rh);assert.equal(j.snapshot.estado_hash,j.eh);assert.equal(j.eh,q.estadoHash);assert.equal(j.snapshot.evidencia,documento);assert.equal(j.snapshot.ator_id,1115);
  assert.equal(j.snapshot.antes.contrato.conta_caixa_id,null);assert.equal(j.snapshot.depois.contrato.conta_caixa_id,1115001);assert.equal(j.snapshot.operation_id,confirmed.operationId);
  assert.deepEqual(j.snapshot.antes.contrato,before.contratos.find(c=>c.id===cid));assert.deepEqual(j.snapshot.depois.contrato,after.contratos.find(c=>c.id===cid));assert.deepEqual(j.snapshot.antes.parcelas,before.parcelas.filter(p=>p.contrato_id===cid));assert.deepEqual(j.snapshot.depois.parcelas,after.parcelas.filter(p=>p.contrato_id===cid));
  // Envelopes preservam todos os campos/valores; a ordem das chaves não faz parte do contrato JSON.
  assert.deepEqual(await invoke('reconciliar_vinculo',key,q),{...confirmed,repetida:true},'replay exato');assert.deepEqual(await lookup(key),{ownerId:1115,status:'confirmed',result:confirmed},'consulta confirmada');assert.deepEqual(await invoke('encerrar_reconciliacao',key,q),{ownerId:1115,status:'confirmed',result:confirmed},'encerrar após confirmar');
  await reject(()=>invoke('reconciliar_vinculo',key,q,documento+' divergente'),'23505');exact(await financial(),after,'replay/lookup/close sem DML');operations.push({cid,key,confirmed,journal:j});
 }
 assert.deepEqual(await list(),{ownerId:1115,total:0,offset:0,limit:100,contratos:[],contas:[{id:1115001,nome:'Caixa sintético115'}]});
 assert.equal((await sql('SELECT count(*)::integer n FROM reconciliacao115.journal WHERE owner_id=1115 LIMIT 1'))[0].n,2);assert.equal((await sql('SELECT count(*)::integer n FROM reconciliacao115.fences WHERE owner_id=1115 AND chave=$1 LIMIT 1',[fenceKey]))[0].n,1);
 exact(await guardState(),g0,'seis guardas finais byte-exact');exact(await triggers(),t0,'todos triggers antigos finais enabled/intactos');await rpc('public.caixa37_verificar');await rpc('inclusao52.verificar');await rpc('obrigacoes51.verificar');
 result.real115={status:'GREEN',singleRunnerCluster:true,productionSQLSha256:hash(ddl),guards:g0,installFinancialByteExact:true,proofsByteExact:true,sealBefore,sealAfter,metadataAudit:audit,operations,fenceKey,verifier51AfterNewObjects:true};
 save('real115-evidence.json',result.real115);save('real115-financial-before-install.json',beforeInstall);save('real115-financial-final.json',await financial());console.log('PASS115 REAL52/53 guardas intactas, 2 casos documentais, journal/replay/fence e verifier51 final');
}
