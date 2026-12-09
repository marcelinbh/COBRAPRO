import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const source = fs.readFileSync(new URL('./AutocadastroClientes122.tsx', import.meta.url), 'utf8');
const sql = fs.readFileSync(new URL('../../../drizzle/0076_autocadastro_clientes.sql', import.meta.url), 'utf8');
const old = fs.readFileSync(new URL('../../../drizzle/0075_reconciliacao_vinculos.sql', import.meta.url), 'utf8');
// Contratos ESTÁTICOS; não substituem o harness React19 de sessão do pai.
describe('painel122 privado e intenções estáveis', () => {
  it('cache separado por owner/mount, reset, cancelamento e sem PII em caches/storage', () => {
    expect(source).toContain('key={auth.data.id}'); expect(source).toContain('new QueryClient'); expect(source).toContain('privateQueryClient.clear()'); expect(source).toContain('privateQueryClient.cancelQueries()');
    expect(source).toContain('key={session.data.sessionScope}'); expect(source).toContain('generation.current++'); expect(source).toContain('controller.abort()');
    expect(source).toContain('intentMemory.current?.owner === owner && intentMemory.current.scope === scope');
    expect(source).toContain('intentMemory.current = next ? { owner, scope, intent: next } : null');
    expect(source).toContain('useEffect(() => () => { intentMemory.current = null; }, [])');
    expect(source).not.toMatch(/localStorage|sessionStorage|innerHTML|console\.|\.useMutation\(|\bfetch\(/);
    expect(source).not.toMatch(/clientes\.create|contratos\.|parcelas\.|pagamentos\./);
  });
  it('sessão autoritativa antes/depois da resposta; não só closure para A->B/ABA', () => {
    expect(source).toContain('utils.client.auth.me.query'); expect(source).toContain('utils.client.autocadastro122.sessao.query');
    expect(source).toContain('auth?.id !== owner'); expect(source).toContain('session.sessionScope !== scope');
    expect(source).toContain('if (!(await authoritative(epoch))) return null');
    expect(source).toContain('if (!(await authoritative(epoch)) || result.ownerId !== owner) return null');
    expect(source).toContain("setSecret(''); setLinks(null); setRows(null)");
    expect(source).toMatch(/await authoritative\(epoch\)\) \{\s*if \(!active.current \|\| epoch !== generation.current\) return;\s*await invalidarClientes\(\)/);
  });
  it('UI própria confirma pessoa/contato, revoga, pagina e recupera mesma UUID', () => {
    for (const text of ['Confirmar somente esta ação', 'confirmation.row.nome', 'confirmation.row.telefone', 'confirmation.row.email', 'Revogar este link', 'offset + 25', 'Consultar resultado da mesma UUID', 'Reenviar exatamente a mesma decisão', 'Copiar link', 'Ocultar segredo']) expect(source).toContain(text);
    expect(source).toContain("execute({ acao: 'decidir', intent: intent.intent }, intent)");
    expect(source).toContain("tipo: intent.tipo }, intent)");
    expect(source).not.toContain('window.confirm'); expect(source).not.toContain('NovoClienteModal');
  });
});
describe('instalador122 nominal', () => {
  it('raw37 literal byte-exato de75, só três fachadas e CAS linha inteira', () => {
    const raw = (text: string, tag: string) => text.split(`AS $raw${tag}$`)[1].split(`$raw${tag}$;`)[0];
    expect(raw(sql, '122')).toBe(raw(old, '115'));
    const publicFunctions = [...sql.matchAll(/CREATE FUNCTION public\.([a-z0-9_]+)\(/g)].map(m => m[1]);
    expect(publicFunctions).toEqual(['rpc_ingresso_autocadastro122', 'rpc_publico_autocadastro122', 'rpc_privado_autocadastro122']);
    expect(sql).toContain('cardinality(ids)<>3'); expect(sql).toContain('reduced IS DISTINCT FROM prev'); expect(sql).toContain('to_jsonb(caixa37_manifesto)=seal');
    expect(sql).toContain('IF n<>1 THEN'); expect(sql).toContain('PERFORM obrigacoes51.verificar()');
    expect(sql).not.toMatch(/CREATE OR REPLACE|ALTER TABLE public\.|DISABLE TRIGGER|REFERENCES public\.|UPDATE public\.(?:contratos|parcelas|contas_caixa|transacoes_caixa|contrato_historico)/);
  });
  it('runners têm fonte/proveniência e75 byte-exato, sem alegação de execução', () => {
    const original = fs.readFileSync(new URL('../../../tests/composition-obrigacoes/pg115.mjs', import.meta.url));
    const runner = fs.readFileSync(new URL('../../../tests/autocadastro122/pg122.mjs', import.meta.url), 'utf8');
    expect(runner).toContain(createHash('sha256').update(original).digest('hex')); expect(runner).toContain("import('./real122.mjs')");
    expect(runner).toContain('beforeAllPredecessorSeals:true'); expect(runner).toContain("../reconciliacao115/real115.mjs");
  });
});
