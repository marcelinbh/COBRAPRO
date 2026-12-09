// PG122-03: composição da fixture real74, derivada de bootstrap74/session-r05.
// Não substitui função/trigger, não edita migration/pin e não emite reseal ad hoc.
const pins={
 'tests/autocadastro122/products-fixture122.sql':'a4916bfcd6a583e355a73ccbd21f0c0e9397826748e3c919fa285dc17aab9703',
 'tests/autocadastro122/managed-r11-fixtures122.sql':'582642b92aaba51bd8182d64fd93afc05926870892dfef6f3f13e613b9ea71b6',
 'tests/controles67/fixtures67.sql':'398caef76f9ba74dfb80f915242e26c10fe498668f7ce8dad789c6500c4a8218',
 'drizzle/0058_quitacao_conta_alvo.sql':'cf0e949d9628b6de51a1b9cd9c52272cfbda072ffc3e9a80ea89c4f975cd6b72',
 'drizzle/0060_lista_emprestimos_snapshot.sql':'254fb02d2b52be3670b76b93cc14984631f4ea309fa45f3a9d491bb9f9a7b770',
 'drizzle/0067_lista_controles_organizacao.sql':'2d7c0f381f2d44b3b22e99f0b46b6ee29b62eca7e7e99d5d5bc335cb1316e4be',
 'drizzle/0068_recorrencia_despesas.sql':'3083d3bd2ceddf2dfbdf0e514224571bd4aa425cb279d2f8ef02a7075f5b6a90',
 'drizzle/0069_substituicao_valor_despesa.sql':'ecc74e907934a41b8ba48b0feec4cc8b7195f65331f005cd703bdbebdce0b8e1',
 'drizzle/0074_vendas_produtos.sql':'e12563924fdc88b432cda1ea89c1dbb756193671f0339a1c61a5bec16ee31f79',
};
export function exact74Fixture122(file,{read,hash,assert,candidate,result}) {
 const source=read(candidate+'/'+file);assert.ok(pins[file],file+' fonte nominal autorizada');assert.equal(hash(source),pins[file],file+' bytes integrais');
 result.pg12203Sources??=[];result.pg12203Sources.push({path:file,sha256:hash(source),bytes:Buffer.byteLength(source)});return source;
}
export const verifiers74_122=['public.legados_verificar','public.multimodal_verificar','public.multa36_verificar','public.caixa37_verificar','telefone41.verificar','manutencao44.verificar','caixa_manutencao45.verificar','calendario46.verificar','private47.verificar','manutencao48.verificar','despesas49.verificar','obrigacoes51.verificar','inclusao52.verificar','sucessores53.verificar','emprestimos_lista60.verificar','lista_controles67.verificar','despesas68.verificar','despesas69.verificar','vendas73.verificar'];
export async function install74_122(ctx) {
 const {sql,rpc,financial,assert,save,result}=ctx;
 assert.equal(result.regressions51,31);assert.equal(result.results53.length,11);assert.ok(result.adversarial52.length>0);
 result.real74_122={status:'STARTED',sourceByteExact:true,adHocReseal:false,fixtureBeforeAllSeals:true,installed:[],verifiers:[]};
 save('real74-122-evidence.json',result.real74_122);
 for(const file of Object.keys(pins).filter(f=>f.startsWith('drizzle/'))){
  const source=exact74Fixture122(file,ctx),before=await financial();
  console.log('INSTALL_REAL74_122 '+file);await sql(source);assert.deepEqual(await financial(),before,file+' sem DML financeiro');
  result.real74_122.installed.push({file,sha256:pins[file],financialUnchanged:true});save('real74-122-evidence.json',result.real74_122);
 }
 for(const f of verifiers74_122){await rpc(f);result.real74_122.verifiers.push(f);}
 result.real74_122.status='GREEN';save('real74-122-evidence.json',result.real74_122);console.log('PASS74_122 byte-exact 58/60/67/68/69/74, 19 verificadores reais');
}
