// @vitest-environment node
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as ts from 'typescript';
const language = vi.hoisted(() => ({ value: 'pt-BR' }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: language.value } }) }));
import Consultas136 from './Consultas136';
import { INTEGRACAO_CONSULTAS136, TIPOS_CONSULTA136, textosConsultas136 } from '../lib/consultas136';
import { CAMINHOS_KOLETOR129, filtrarMenuKoletor129, filtrarRecursos129, grupoDoCaminho129 } from '../lib/navegacao129';
const ROOT = new URL('../../../', import.meta.url);
const BASE = 'a486bc833486c6897d9157bdc7dc2e60f20be0cc';
const src = (path: string) => readFileSync(new URL(path, ROOT), 'utf8');
const original = (path: string) => execFileSync('git',['show',`${BASE}:${path}`],{cwd:ROOT,encoding:'utf8'});
const denied = vi.fn(() => { throw Error('136: rede/storage proibidos'); });
beforeEach(() => {
  language.value = 'pt-BR'; denied.mockClear();
  for (const name of ['fetch','XMLHttpRequest','WebSocket','localStorage','sessionStorage']) vi.stubGlobal(name, denied);
});
afterEach(() => { expect(denied).not.toHaveBeenCalled(); vi.unstubAllGlobals(); });

describe('Consultas136: estrutura sem API, resultados ou dados pessoais', () => {
  it('ponto futuro é imutável e nunca permite consulta nesta entrega', () => {
    expect(TIPOS_CONSULTA136).toEqual(['cpf','cnpj']);
    expect(INTEGRACAO_CONSULTAS136).toEqual({estado:'nao_configurada',fornecedor:null,permiteConsultar:false});
    expect(Object.isFrozen(INTEGRACAO_CONSULTAS136)).toBe(true);
    expect(Reflect.set(INTEGRACAO_CONSULTAS136,'permiteConsultar',true)).toBe(false);
  });
  it.each(['pt-BR','es','es-MX'])('página real/React/RadixSSR %s: quatro abas e CTA indisponível, sem inputs', idioma => {
    language.value=idioma; const text=textosConsultas136(idioma);
    const html=renderToStaticMarkup(React.createElement(Consultas136));
    expect(html.match(/role="tab"/g)).toHaveLength(4);
    expect(html).toContain('data-consultas136="nao-configurada"');
    for (const tab of text.tabs) expect(html).toContain(tab);
    expect(html).toContain(text.aviso); expect(html).toContain(text.botao); expect(html).toContain(text.estado);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>/);
    expect(html).not.toMatch(/<(?:input|form|select|textarea)\b/);
    expect(html.replaceAll('http://www.w3.org/2000/svg','')).not.toMatch(/https?:\/\/|R\$|NaN|CPF consultado|score:\s*\d/);
  });
  it('textos não simulam histórico nem resultado e conservam os limites de integração', () => {
    for (const idioma of ['pt-BR','es']) {
      const t=textosConsultas136(idioma);
      expect(t.tabs).toHaveLength(4); expect(t.backend).toContain('backend');
      expect(t.semHistorico).toContain(idioma==='es'?'solamente':'somente');
      expect(t.regras).toContain('blacklist');
    }
    expect(textosConsultas136().descricao).toContain('não realiza consultas');
    expect(textosConsultas136().regras).toContain('não alterará empréstimos');
  });
  it('AST da página não contém I/O, persistência, formulário, handler de consulta ou endpoint', () => {
    const text=src('client/src/pages/Consultas136.tsx');
    const file=ts.createSourceFile('Consultas136.tsx',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    expect((file as any).parseDiagnostics).toEqual([]);
    const imports=file.statements.filter(ts.isImportDeclaration).map(n=>(n.moduleSpecifier as ts.StringLiteral).text);
    expect(imports).not.toContain('@/lib/trpc');
    expect(text).not.toMatch(/useQuery|useMutation|fetch\(|axios|localStorage|sessionStorage|onSubmit|onClick|type="submit"|API_KEY|SECRET/);
    expect(text).toContain('disabled={!INTEGRACAO_CONSULTAS136.permiteConsultar}');
    expect(text).toContain('<Tabs defaultValue="cpf"');
    expect(text).toContain("['cpf','cnpj','historico','integracao']");
  });
});

describe('Consultas136: integração aditiva sem mudar autenticação ou recursos anteriores', () => {
  it('App inteiro recupera BASE byte-exato removendo somente as quatro linhas adicionadas', () => {
    let text=src('client/src/App.tsx');
    for (const addition of ['  "/consultas",\n','import Consultas136 from "./pages/Consultas136";\n','const ConsultasPage = () => <DashboardLayout><Consultas136 /></DashboardLayout>;\n','      <Route path="/consultas" component={ConsultasPage} />\n']) {
      expect(text.split(addition)).toHaveLength(2); text=text.replace(addition,'');
    }
    expect(text).toBe(original('client/src/App.tsx'));
  });
  it('DashboardLayout inteiro e guardas/Provider/menus/handlers recuperam BASE byte-exato', () => {
    let text=src('client/src/components/DashboardLayout.tsx');
    for (const addition of ["import { textosConsultas136 } from '@/lib/consultas136';\n",'    { icon: Search, label: textosConsultas136(i18n.language).menu, path: "/consultas" },\n']) {
      expect(text.split(addition)).toHaveLength(2); text=text.replace(addition,'');
    }
    expect(text).toBe(original('client/src/components/DashboardLayout.tsx'));
  });
  it('navegação integral recupera BASE removendo somente o caminho novo de Clientes', () => {
    const text=src('client/src/lib/navegacao129.ts');
    const current="paths: ['/clientes', '/scores', '/analise-risco', '/blacklist', '/consultas']";
    expect(text.split(current)).toHaveLength(2);
    expect(text.replace(current,"paths: ['/clientes', '/scores', '/analise-risco', '/blacklist']")).toBe(original('client/src/lib/navegacao129.ts'));
  });
  it('catálogo usa o mesmo item/referência e não amplia o menu de koletor', () => {
    const consulta={path:'/consultas',label:'Consultas'};const cliente={path:'/clientes',label:'Clientes'};
    expect(grupoDoCaminho129('/consultas').id).toBe('clientes');
    expect(filtrarRecursos129([cliente,consulta],'consulta')).toEqual([consulta]);
    expect(filtrarRecursos129([cliente,consulta],'consulta')[0]).toBe(consulta);
    expect((CAMINHOS_KOLETOR129 as readonly string[])).not.toContain('/consultas');
    expect(filtrarMenuKoletor129([consulta,cliente],'koletor')).toEqual([cliente]);
    expect(filtrarMenuKoletor129([consulta,cliente],'gestor')).toEqual([consulta,cliente]);
  });
});
