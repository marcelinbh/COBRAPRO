import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { CATALOGO145, CATEGORIAS147, ORDENS_RANKING147, consulta145, type Visao145 } from '../../../../shared/relatorios145';

// SSR usa a página e os controles reais; apenas identidade e navegação são
// isoladas. Nenhuma leitura privada, consulta, exportação ou navegador é aberto.
vi.mock('@/lib/useEscopoPrivado145',()=>({useEscopoPrivado145:()=>({
  scope:{ownerId:901,sessionScope:'a'.repeat(64),generation:3},ownerKey:1,
  ready:true,erro:false,epoch:1,vigente:()=>true,
})}));
vi.mock('wouter',()=>({useLocation:()=>['/relatorios',vi.fn()]}));
import Relatorios from '../../pages/Relatorios';

const source=readFileSync(new URL('../../pages/Relatorios.tsx',import.meta.url),'utf8');
const ast=ts.createSourceFile('Relatorios.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const escopo={ownerId:901,sessionScope:'a'.repeat(64),generation:3};
const categorias=[['todas','Todas'],['mau','Mau'],['atencao','Atenção'],['bom','Bom'],['otimo','Ótimo'],['sem-historico','Sem histórico comprovado']];
const ordens=[['piores','Piores pagadores'],['melhores','Melhores pagadores'],['mais-multa','Maior multa'],['maior-atraso','Maior atraso atual'],['nome','Nome']];
function pagina(visao:Visao145){
  vi.stubGlobal('React',React);
  vi.stubGlobal('window',{location:{search:`?visao=${visao}`}});
  return renderToStaticMarkup(React.createElement(Relatorios));
}
function seletor(html:string,id:string){
  const match=html.match(new RegExp(`<select\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?</select>`));
  expect(match,`Seletor nativo ${id}`).not.toBeNull();
  return match![0];
}
function opcoes(html:string){
  return Array.from(html.matchAll(/<option\b[^>]*value="([^"]*)"[^>]*>([^<]*)<\/option>/g),m=>[m[1],m[2]]);
}
function atributo(node:ts.JsxOpeningElement,name:string){
  return node.attributes.properties.find((p):p is ts.JsxAttribute=>ts.isJsxAttribute(p)&&p.name.getText(ast)===name);
}
function selectBonsPagadores(){
  let found:ts.JsxOpeningElement|undefined;
  function visit(node:ts.Node){
    if(ts.isJsxOpeningElement(node)&&node.tagName.getText(ast)==='select'){
      const id=atributo(node,'id')?.initializer;
      if(id&&ts.isStringLiteral(id)&&id.text==='r145-bonsPagadores')found=node;
    }
    ts.forEachChild(node,visit);
  }
  visit(ast);expect(found).toBeDefined();return found!;
}
function trecho(inicio:string,fim?:string){
  const start=source.indexOf(inicio);expect(start).toBeGreaterThanOrEqual(0);
  const end=fim?source.indexOf(fim,start):source.length;expect(end).toBeGreaterThan(start);
  return source.slice(start,end);
}
afterEach(()=>vi.unstubAllGlobals());

describe('APP147: filtros de produção na página real',()=>{
  it('ranking mostra as seis categorias e cinco ordenações com rótulos associados e alvos de 44px',()=>{
    const html=pagina('ranking-atraso'),categoria=seletor(html,'r145-categoria'),ordem=seletor(html,'r145-ordem');
    expect(opcoes(categoria)).toEqual(categorias);expect(opcoes(ordem)).toEqual(ordens);
    expect(html).toMatch(/<label\b[^>]*for="r145-categoria"[^>]*>Categoria do pagador<\/label>/);
    expect(html).toMatch(/<label\b[^>]*for="r145-ordem"[^>]*>Ordenar<\/label>/);
    expect(categoria).toMatch(/<option\b(?=[^>]*value="todas")(?=[^>]*selected)[^>]*>/);
    expect(ordem).toMatch(/<option\b(?=[^>]*value="maior-atraso")(?=[^>]*selected)[^>]*>/);
    for(const select of [categoria,ordem])expect(select).toContain('class="h-11 w-full');
    expect(html).toContain('[&amp;_select]:min-h-11');
    expect(html).not.toContain('id="r145-bonsPagadores"');
  });
  it('contratos terminando oferece Todos e Somente bons pagadores sem mudar o limite de parcelas',()=>{
    const html=pagina('terminando'),bons=seletor(html,'r145-bonsPagadores');
    expect(opcoes(bons)).toEqual([['false','Todos'],['true','Somente bons pagadores']]);
    expect(bons).toMatch(/<option\b(?=[^>]*value="false")(?=[^>]*selected)[^>]*>/);
    expect(bons).toContain('class="h-11 w-full');expect(bons).toContain('aria-describedby="r147-regra-pagadores"');
    expect(html).toMatch(/<label\b[^>]*for="r145-bonsPagadores"[^>]*>Perfil de pagamento<\/label>/);
    expect(opcoes(seletor(html,'r145-restantes'))).toEqual(['1','2','3','4','5'].map(v=>[v,v]));
    expect(html).not.toContain('id="r145-categoria"');expect(html).not.toContain('id="r145-ordem"');
  });
  it('vendas conserva somente suas ordenações, sem filtros de pagador',()=>{
    const html=pagina('vendas');
    expect(opcoes(seletor(html,'r145-ordem'))).toEqual([['valor','Maior valor'],['quantidade','Maior quantidade']]);
    expect(html).not.toContain('id="r145-categoria"');expect(html).not.toContain('id="r145-bonsPagadores"');
    expect(html).not.toContain('id="r147-regra-pagadores"');
  });
  it.each(['ranking-atraso','terminando'] as const)('explica prova, desconhecidos e regra versionada sem prometer aprovação em %s',visao=>{
    const html=pagina(visao);
    for(const texto of ['Bom ou Ótimo comprovada','sem histórico ou com classificação desconhecida não são aprovados como bons pagadores','regra versionada no servidor','não alteram a pontuação (score) nem a lista de bloqueio (blacklist)'])expect(html).toContain(texto);
    expect(html).not.toMatch(/\b(beta|em breve|teste)\b/i);
  });
  it('handler real extraído por AST envia booleanos true e false ao alterar existente, nunca a string false',()=>{
    const node=selectBonsPagadores(),attr=atributo(node,'onChange')?.initializer;
    expect(attr&&ts.isJsxExpression(attr)).toBe(true);
    const expression=(attr as ts.JsxExpression).expression!;
    expect(ts.isArrowFunction(expression)).toBe(true);
    expect(expression.getText(ast)).toBe("e=>alterar('bonsPagadores',e.target.value==='true')");
    // Executa somente o handler síncrono da fonte real, não a página nem seus hooks.
    const alterar=vi.fn();
    const handler=new Function('alterar',`return (${expression.getText(ast)});`)(alterar) as (event:{target:{value:string}})=>void;
    handler({target:{value:'true'}});handler({target:{value:'false'}});
    expect(alterar.mock.calls).toEqual([['bonsPagadores',true],['bonsPagadores',false]]);
    for(const [,value] of alterar.mock.calls){
      expect(typeof value).toBe('boolean');expect(consulta145.parse({...escopo,visao:'terminando',bonsPagadores:value}).bonsPagadores).toBe(value);
    }
    expect(atributo(node,'value')?.initializer?.getText(ast)).toBe("{filtros.bonsPagadores===true?'true':'false'}");
  });
});

describe('APP147: contrato compartilhado e fronteiras preservadas',()=>{
  it('opções da UI correspondem exatamente ao catálogo tipado e passam na consulta existente',()=>{
    expect(categorias.map(([value])=>value)).toEqual([...CATEGORIAS147]);expect(ordens.map(([value])=>value)).toEqual([...ORDENS_RANKING147]);
    expect(CATALOGO145.find(c=>c.visao==='ranking-atraso')!.filtros).toEqual(['inicio','fim','busca','ordem','categoria']);
    expect(CATALOGO145.find(c=>c.visao==='terminando')!.filtros).toEqual(['busca','restantes','modalidade','bonsPagadores']);
    for(const categoria of CATEGORIAS147)for(const ordem of ORDENS_RANKING147){
      expect(consulta145.safeParse({...escopo,visao:'ranking-atraso',categoria,ordem}).success).toBe(true);
    }
  });
  it('recusa strings booleanas, categorias e ordens alheias, filtros fora da visão e campos não declarados',()=>{
    for(const patch of [{bonsPagadores:'false'},{bonsPagadores:'true'},{bonsPagadores:0},{bonsPagadores:1},{bonsPagadores:null},{categoria:'bom'},{ordem:'piores'},{restantes:0},{restantes:6},{restantes:1.5},{injetado:true}]){
      expect(consulta145.safeParse({...escopo,visao:'terminando',...patch}).success).toBe(false);
    }
    for(const patch of [{categoria:'desconhecido'},{ordem:'valor'},{ordem:'quantidade'},{bonsPagadores:false},{restantes:5}]){
      expect(consulta145.safeParse({...escopo,visao:'ranking-atraso',...patch}).success).toBe(false);
    }
    expect(consulta145.safeParse({...escopo,visao:'vendas',ordem:'piores'}).success).toBe(false);
    for(const restantes of [1,5])expect(consulta145.safeParse({...escopo,visao:'terminando',restantes,bonsPagadores:false}).success).toBe(true);
  });
  it('conserva limites, datas civis e validação do escopo privado',()=>{
    const base={...escopo,visao:'ranking-atraso'};
    expect(consulta145.parse(base)).toMatchObject({pagina:1,limite:25});
    expect(consulta145.safeParse({...base,pagina:100000,limite:100}).success).toBe(true);
    for(const patch of [{pagina:0},{pagina:100001},{limite:0},{limite:101},{limite:1.5},{ownerId:0},{sessionScope:'false'},{generation:-1},{inicio:'2026-12-01'},{inicio:'2026-12-15',fim:'2026-12-01'},{inicio:'2026-02-30',fim:'2026-03-01'}]){
      expect(consulta145.safeParse({...base,...patch}).success).toBe(false);
    }
  });
  it('mantém byte a byte hooks, owner/session/generation, tickets, seq/live, consulta, exportação e composição do baseline',()=>{
    // SHA-256 registrados da página original antes da alteração focal de UI.
    const baselines:[string,string|undefined,string][]=[
      ['export default function Relatorios(){','  const permitidos=','751ca190dfb4b048c75511193532439bee4c41230ae8c8fbf1832464cfbb4e45'],
      ['  function atalhos(','\n\n  if(!visao)','e8709bfdb61a072ed31f6c7b194482f593ce1ea5f9edb216ee38d01e4999a80b'],
      ['const quebraComposicao145=','export default function Relatorios(){','5532109d323d22a5a6a414cd6b353f75a2e7f559cf0140d0bd2db18b17637b74'],
      ['    {!escopo.ready&&',undefined,'cfd61d677cc980f9dd124a5fce6341ba2e38ba568db44811a9075631615821da'],
    ];
    for(const [inicio,fim,hash] of baselines)expect(createHash('sha256').update(trecho(inicio,fim)).digest('hex')).toBe(hash);
    expect(source).toContain("const nativeSelect='h-11 w-full rounded-md border border-input bg-background px-3 text-sm'");
    expect(source).toContain('grid sm:grid-cols-2 lg:grid-cols-4 gap-4');
    expect(source).toContain("visao==='fechamento'&&<Button");expect(source).toContain("navigate('/caixa/fechamento')");
    expect(source).not.toMatch(/localStorage|sessionStorage|indexedDB/);
  });
});
