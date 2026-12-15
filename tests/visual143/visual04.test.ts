// Parent143 visual04: testes estáticos focais, não PASS de navegador.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import postcss from 'postcss';
const read = (path: string) => readFileSync(path, 'utf8');
const originals = [
  {
    "path": "client/src/pages/publicHome143.css",
    "sha256": "01d9d53c8c75f3d00ad5c102075ba0d632ac58f9d1918684a382d425e8db030d",
    "pairs": [
      [
        ".cp-public143.cp-home143 .cp-public-header-inner143 { gap: 8px; padding-top: 12px; padding-bottom: 12px; }",
        ".cp-public143.cp-home143 .cp-public-header-inner143 { gap: 8px; padding-top: 12px; padding-bottom: 12px; flex-wrap: wrap; }"
      ],
      [
        ".cp-public143.cp-home143 .cp-public-header-actions143 { gap: 8px; }",
        ".cp-public143.cp-home143 .cp-public-header-actions143 { gap: 8px; flex: 1 1 100%; width: 100%; justify-content: flex-end; flex-wrap: wrap; }"
      ],
      [
        ".cp-public143.cp-home143 .cp-public-brand143 .cp-public-logo143 { width: 54px; height: 40px; max-width: none; }",
        ".cp-public143.cp-home143 .cp-public-brand143 .cp-public-logo143 { width: 100px; height: 44px; max-width: none; }"
      ]
    ]
  },
  {
    "path": "client/src/styles/pages143.css",
    "sha256": "eb8e83229daf787be65420ae22b8454c38d35a2d736d318099f70fe9d25f35bf",
    "pairs": [
      [
        "\n/* Geometria03: alvos reais, inclusive desabilitados e portais do workspace.",
        "\n/* Geometria04: controles desktop reais identificados pelo RUN03.\n   Não modifica marca/sidebar, eventos, tokens, visibilidade ou montagem. */\n:where(html[data-workspace130], .cp-public143) :is(\n  [data-slot=sidebar-header] button,\n  [data-slot=sidebar-content] [data-slot=sidebar-menu-button],\n  .cp-topbar129 .cp-header-actions129 button,\n  .cp-topbar129 .cp-new129,\n  .cp-nav-search129 input[type=\"search\"]\n) {\n  min-height: 44px;\n  min-width: 44px;\n}\n\n/* Geometria03: alvos reais, inclusive desabilitados e portais do workspace."
      ]
    ]
  },
  {
    "path": "client/src/pages/Clientes.tsx",
    "sha256": "db7b9b9f928ea48c8595313f5e0e071a71666d89c1fd0af5fa911ce548b475e9",
    "pairs": [
      [
        "className=\"gap-2 bg-green-600 hover:bg-green-700\"",
        "className=\"gap-2 bg-green-700 hover:bg-green-800\""
      ],
      [
        "className=\"mt-4 gap-2 bg-green-600 hover:bg-green-700\"",
        "className=\"mt-4 gap-2 bg-green-700 hover:bg-green-800\""
      ]
    ]
  },
  {
    "path": "client/src/components/TriagemAgenda143.tsx",
    "sha256": "f279ec1f4a13a23db3a70859f48b823f945be602a700ba535fb965531ed20c4f",
    "pairs": [
      [
        "className={`h-auto min-h-9 gap-2 text-xs ${estado === 'hoje' ? 'text-warning' : estado === 'atrasadas' ? 'text-destructive' : 'text-foreground'}`}",
        "className=\"h-auto min-h-9 gap-2 text-xs text-foreground\""
      ],
      [
        "          {textos[estado]} <span className=\"font-semibold tabular-nums\">",
        "          {estado !== 'proximas' && <span aria-hidden=\"true\" className={`h-2 w-2 shrink-0 rounded-full ${estado === 'hoje' ? 'bg-warning' : 'bg-destructive'}`} />}\n          {textos[estado]} <span className=\"font-semibold tabular-nums\">"
      ]
    ]
  },
  {
    "path": "client/src/pages/installVisual143.css",
    "sha256": "476a0c4c925c18ec553cfc0a2b6444454e44735de8de9a318df8c58f3ae155ea",
    "pairs": [
      [
        ".cp-public143.cp-install143 [class~=\"text-[10px]\"] { font-size: 12px; }",
        ".cp-public143.cp-install143 [class~=\"text-[10px]\"] { font-size: 12px; }\n/* Selo e URL visíveis, tema público claro fixo; não altera instalação. */\n.cp-public143.cp-install143 main p.text-emerald-600 { color: #047857; }\n.cp-public143.cp-install143 main a.break-all { min-height: 44px; min-width: 44px; padding-block: 12px; }"
      ]
    ]
  },
  {
    "path": "client/src/pages/Ajuda121.tsx",
    "sha256": "3ffb38740adeea6f4a8d7f057028119f65695f1ec57378b387c835c273f76b28",
    "pairs": [
      [
        "id=\"ajuda143-app\" className=\"text-base font-semibold text-emerald-600 dark:text-emerald-400\"",
        "id=\"ajuda143-app\" className=\"text-base font-semibold text-foreground\""
      ]
    ]
  }
];
describe('Visual04: inversas integrais e apresentação local', () => {
  for (const {path, sha256, pairs} of originals) {
    it(`${path}: somente delta autorizado sobre fonte exata do gate06`, () => {
      let current=read(path);
      if (path === "client/src/styles/pages143.css") {
        const docGeometry05 = "  /* Documento móvel: metadados legíveis, ações em linha seguinte; sem handlers. */\n  :where(html[data-workspace130], .cp-public143) [data-slot=\"tabs-content\"] .group:has(button[title=\"Visualizar\"]):has(button[title=\"Baixar\"]) {\n    flex-wrap: wrap;\n    align-items: flex-start;\n  }\n\n  :where(html[data-workspace130], .cp-public143) [data-slot=\"tabs-content\"] .group:has(button[title=\"Visualizar\"]):has(button[title=\"Baixar\"]) > .flex-1 {\n    flex: 1 1 calc(100% - 52px);\n    min-width: 0;\n  }\n\n  :where(html[data-workspace130], .cp-public143) [data-slot=\"tabs-content\"] .group:has(button[title=\"Visualizar\"]):has(button[title=\"Baixar\"]) > .flex-1 > .text-xs {\n    overflow-wrap: normal;\n    word-break: normal;\n  }\n\n";
        expect(current.split(docGeometry05)).toHaveLength(2);
        current=current.replace(docGeometry05, "");
      }
      for (const [old, next] of [...pairs].reverse()) {
        expect(current.split(next), next).toHaveLength(2);
        current=current.replace(next,old);
      }
      expect(createHash('sha256').update(current).digest('hex')).toBe(sha256);
    });
  }
  it('Home móvel quebra em duas linhas sem esconder conteúdo ou trocar logo/handlers', () => {
    const css=read('client/src/pages/publicHome143.css');
    expect(css).toContain('flex: 1 1 100%; width: 100%; justify-content: flex-end; flex-wrap: wrap;');
    expect(css).toContain('width: 100px; height: 44px; max-width: none;');
    const mobile=css.slice(css.indexOf('@media (max-width: 639px)'));
    expect(mobile).not.toContain('overflow: hidden');
    expect(mobile).not.toContain('text-overflow');
  });
  it('controles desktop usam slots e classes reais, mantendo a folha neutra', () => {
    const css=read('client/src/styles/pages143.css');
    const rule=postcss.parse(css).nodes.filter(n=>n.type==='rule').find(n=>n.type==='rule'&&n.selector.includes('[data-slot=sidebar-header] button')) as import('postcss').Rule;
    expect(rule).toBeDefined();
    const values: Record<string,string>={};rule.walkDecls(d=>{values[d.prop]=d.value;});
    expect(values).toEqual({'min-height':'44px','min-width':'44px'});
    expect(rule.selector).toContain('.cp-topbar129 .cp-new129');
    expect(rule.selector).toContain('.cp-nav-search129 input[type="search"]');
    expect(css).not.toContain('!important');
  });
  it('triagem mantém indicador semântico mas texto legível e ação original', () => {
    const s=read('client/src/components/TriagemAgenda143.tsx');
    expect(s).toContain('className="h-auto min-h-9 gap-2 text-xs text-foreground"');
    expect(s).toContain("estado === 'hoje' ? 'bg-warning' : 'bg-destructive'");
    expect(s).toContain('aria-hidden="true"');
    expect(s).toContain('if (!busy && dia !== null) onConferirDia(dia);');
    expect(s).toContain('resumo.contagens[estado]');
    expect(s).toContain('role="note" className="mt-1 text-xs text-warning"');
  });
  it('instalação conserva tema claro fixo, texto sólido e área da URL real', () => {
    const s=read('client/src/pages/installVisual143.css');
    expect(s).toContain('color-scheme: light');
    expect(s).toContain('main p.text-emerald-600 { color: #047857; }');
    expect(s).toContain('main a.break-all { min-height: 44px; min-width: 44px; padding-block: 12px; }');
  });
});
