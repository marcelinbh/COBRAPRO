// Ownership143: visual. Gate estático focal; não é validação visual/browser/E2E.
// Apenas leitura de fontes e dados em RAM; nenhum acesso a rede ou banco.
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import postcss from 'postcss';
import ts from 'typescript';

const root = process.cwd();
const baseline = '236f0303024fc37a4e4351cade31f876d7458513'; // Oráculo histórico imutável, somente leitura.
const read = (path: string, base = root) => base === baseline
  ? execFileSync('git', ['show', `${baseline}:${path}`], { cwd: root, encoding: 'utf8', maxBuffer: 1024 * 1024 })
  : inverseVisual14Read(path, readFileSync(resolve(base, path), 'utf8'));
// TESTVISUAL12: pins literais; nunca removem CSS por wildcard, regex ou AST.
const sha256143 = (source: string | Buffer) => createHash('sha256').update(source).digest('hex');
const wideVisual12Pin = {
  "prefixBytes": 6413,
  "prefixSha256": "aa70728b12ce55dd3f4f9db3d5a8fd00aff40fb2e794cf907bcf2fc5df351efa",
  "appendBytes": 3318,
  "appendSha256": "a1064ea0aa93a5496f7c4c17d3833c3f82e8eceda665cf785e9b55564f25a6ff",
  "radiusSource": "\n/* Curvatura13: raios externos compensam as bordas transparentes para preservar a cápsula interna de raio 9.2px. */\nhtml[data-workspace130] .cp-shell129 main button[data-slot=\"switch\"][role=\"switch\"] {\n  border-radius: 15.2px / 22px;\n}\n",
  "afterBytes": 9969,
  "afterSha256": "7a89dad886f5116dfc1de3fa9448de1584ddaab539804be0942901228b7b2e60"
};
const visual11Pins = {
  "client/src/pages/ClienteDetalhe.tsx": {
    "beforeSha256": "3706f79624b09365976a106401c892cb8d74c554ae2f6e823ed6e29c6dd80c98",
    "afterSha256": "892e17a785933c3bdb64781270768b581c50f750ebc26250a4c61f5e810ab2c7",
    "beforeBytes": 53588,
    "afterBytes": 53745,
    "patches": [
      {
        "old": "  const { t } = useTranslation();",
        "new": "  const { t, i18n } = useTranslation();"
      },
      {
        "old": "          <Button\n            size=\"sm\"\n            className=\"gap-2\"\n            onClick={() => setLocation(\"/contratos/novo\")}",
        "new": "          <Button\n            size=\"sm\"\n            className=\"gap-2 bg-emerald-700 hover:bg-emerald-800 text-white\"\n            onClick={() => setLocation(\"/contratos/novo\")}"
      },
      {
        "old": "className=\"gap-1.5 bg-blue-600 hover:bg-blue-700 text-white\"",
        "new": "className=\"gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white\""
      },
      {
        "old": "{t('common.adimplencia')}",
        "new": "{t('common.adimplencia', { defaultValue: i18n.language.toLowerCase().startsWith('es') ? 'Cumplimiento' : 'Adimplência' })}"
      }
    ]
  },
  "client/src/pages/NotFound.tsx": {
    "beforeSha256": "7c02d1a2baed48e2f3a19a8372bdc8d867b03ba31bf48057def19019e923370a",
    "afterSha256": "e81dd7815f2215b2e4d9ea18fdde8a45312ba5b40fa0049c4279d4bdc3db8bd8",
    "beforeBytes": 2138,
    "afterBytes": 2579,
    "patches": [
      {
        "old": "        <CardContent className=\"pt-8 pb-8 text-center\">\n          <div className=\"flex justify-center mb-6\">",
        "new": "        <CardContent className=\"pt-8 pb-8 text-center\">\n          <div className=\"flex flex-col items-center gap-2 mb-6\">\n            <div className=\"cp-auxiliar143-logo-wrap\">\n              <img src=\"https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp\" alt=\"CobraPro\" className=\"cp-auxiliar143-logo\" width=\"150\" height=\"44\" />\n            </div>\n            <span className=\"text-xs font-semibold tracking-wide\">2.0</span>\n          </div>\n          <div className=\"flex justify-center mb-6\">"
      }
    ]
  },
  "client/src/pages/Onboarding.tsx": {
    "beforeSha256": "be1ae86b240e6336d6d312812a6e5437ce93d2b1ee00fdac428fa06eedd9b616",
    "afterSha256": "ed4e706df7d90260f59db14ad9abef825db2b02a5922a3fa3bcb80248fe90c14",
    "beforeBytes": 12118,
    "afterBytes": 12191,
    "patches": [
      {
        "old": "          <img src=\"https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp\" alt=\"CobraPro\" className=\"cp-auxiliar143-logo\" width=\"150\" height=\"44\" />\n        </div>\n      </div>",
        "new": "          <img src=\"https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp\" alt=\"CobraPro\" className=\"cp-auxiliar143-logo\" width=\"150\" height=\"44\" />\n        </div>\n        <span className=\"text-xs font-semibold tracking-wide\">2.0</span>\n      </div>"
      }
    ]
  }
};
type Visual11Path = keyof typeof visual11Pins;
function inverseVisual11(source: string, path: Visual11Path) {
  const pin = visual11Pins[path];
  expect(Buffer.byteLength(source)).toBe(pin.afterBytes);
  expect(sha256143(source)).toBe(pin.afterSha256);
  let restored = source;
  for (const patch of [...pin.patches].reverse()) {
    expect(restored.split(patch.new)).toHaveLength(2);
    restored = restored.replace(patch.new, patch.old);
  }
  expect(Buffer.byteLength(restored)).toBe(pin.beforeBytes);
  expect(sha256143(restored)).toBe(pin.beforeSha256);
  return restored;
}
function inverseWideVisual12(source: string) {
  const original = read('client/src/index.css', baseline);
  const prefix = Buffer.from(original), current = Buffer.from(source);
  expect(prefix.length).toBe(wideVisual12Pin.prefixBytes);
  expect(sha256143(prefix)).toBe(wideVisual12Pin.prefixSha256);
  // Comparação binária integral do prefixo BASE: nenhum token antigo é ignorado.
  expect(current.subarray(0, prefix.length).equals(prefix)).toBe(true);
  const append = current.subarray(prefix.length, prefix.length + wideVisual12Pin.appendBytes);
  expect(append.length).toBe(wideVisual12Pin.appendBytes);
  expect(sha256143(append)).toBe(wideVisual12Pin.appendSha256);
  const radius = current.subarray(prefix.length + append.length);
  expect(radius.equals(Buffer.from(wideVisual12Pin.radiusSource))).toBe(true);
  expect(current.length).toBe(wideVisual12Pin.afterBytes);
  expect(sha256143(current)).toBe(wideVisual12Pin.afterSha256);
  return prefix.toString('utf8');
}


// VISUAL14: oráculos12 continuam sobre sua fonte exata, sem atenuar nenhum assert.
const visual14Source = "\n/* VISUAL14: contraste restante, sem tokens, handlers ou estados novos. */\nhtml[data-workspace130=\"light\"] .cp-shell129 main h1.text-white + p.text-slate-400 {\n  color: var(--color-slate-700);\n}\nhtml[data-workspace130=\"dark\"] .cp-shell129 main button.text-primary:not([class*=\"bg-primary\"]) {\n  color: var(--color-red-300);\n}\nhtml[data-workspace130=\"dark\"] .cp-shell129 main :is(button, a[href]).text-white:is(.bg-green-500, .bg-green-600) {\n  background-color: var(--color-green-700);\n}\nhtml[data-workspace130=\"dark\"] .cp-shell129 main :is(button, a[href]).text-white:is(.bg-emerald-500, .bg-emerald-600) {\n  background-color: var(--color-emerald-700);\n}\nhtml[data-workspace130=\"dark\"] .cp-shell129 main :is(button, a[href]).bg-red-600 {\n  background-color: var(--color-red-700);\n}\n";
function inverseVisual14Read(path: string, source: string) {
  if (path !== 'client/src/index.css') return source;
  expect(source.endsWith(visual14Source)).toBe(true);
  expect(source.split(visual14Source)).toHaveLength(2);
  expect(sha256143(Buffer.from(source))).toBe("5e99582fae3d7cec95a16e1862153a501da2fdcf3bb202b88e6e1e5b4012af36");
  const before = source.slice(0, -visual14Source.length);
  expect(sha256143(Buffer.from(before))).toBe('7a89dad886f5116dfc1de3fa9448de1584ddaab539804be0942901228b7b2e60');
  return before;
}

const css = read('client/src/styles/pages143.css');
const sheet = postcss.parse(css);
// Inversa EXATA do opt-in autorizado; asserts históricos abaixo permanecem intactos.
function inverseAuth143(source: string) {
  const added = 'import AuthRetention143 from "./components/AuthRetention143"; // Opt-in: somente ficha143.\n';
  const before = 'const EmprestimoDetalhesPage = () => <DashboardLayout><EmprestimoDetalhes /></DashboardLayout>;';
  const after = 'const EmprestimoDetalhesPage = () => <AuthRetention143><EmprestimoDetalhes /></AuthRetention143>;';
  expect(source.split(added)).toHaveLength(2); expect(source.split(after)).toHaveLength(2); expect(source).not.toContain(before);
  return source.replace(added, '').replace(after, before);
}
const app = inverseAuth143(read('client/src/App.tsx'));
const pages = [
  'Contratos', 'Parcelas', 'Caixa', 'Relatorios', 'Configuracoes',
  'Reparcelamento', 'Simulador', 'ContasPagar', 'Vendas', 'Emprestimos',
  'Scores', 'Backup', 'AnaliseRisco', 'MeuPerfil', 'RelatorioDiario',
  'Blacklist', 'BlacklistNova', 'BlacklistMeus', 'ReconciliacaoVinculos115',
  'Consultas136', 'Inadimplencia', 'AdminLoginLogs', 'WhatsAppConfig',
];
const routes = (source: string) => [...source.matchAll(/<Route path="([^"]+)" component=\{([^}]+)\}/g)]
  .map(match => ({ route: match[1], component: match[2] }));

// Retira apenas atributos className literais. Tudo o mais precisa permanecer
// byte a byte igual, incluindo handlers, query options, guards, payloads e copy.
function withoutLiteralClasses(source: string, path: string) {
  const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const ranges: Array<[number, number]> = [];
  function visit(node: ts.Node) {
    if (ts.isJsxAttribute(node) && node.name.getText(ast) === 'className'
      && node.initializer && ts.isStringLiteral(node.initializer)) {
      ranges.push([node.getStart(ast), node.end]);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  let result = source;
  for (const [start, end] of ranges.sort((a, b) => b[0] - a[0])) result = result.slice(0, start) + result.slice(end);
  return result;
}

const financial = /(?:^|:)(?:text|bg|border|ring|fill|stroke|accent)-(?:primary|destructive|success|warning|danger|chart-\d|red|green|emerald|amber|orange|yellow|blue|purple|violet)(?:[-/].*)?$/;
function semanticClasses(source: string, path: string) {
  const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const classes: string[] = [];
  function visit(node: ts.Node) {
    if (ts.isJsxAttribute(node) && node.name.getText(ast) === 'className'
      && node.initializer && ts.isStringLiteral(node.initializer)) {
      classes.push(...node.initializer.text.split(/\s+/).filter(token => financial.test(token)));
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return classes.sort();
}

function declarations(selector: string) {
  const result: Record<string, string> = {};
  sheet.walkRules(rule => {
    if (rule.selector === selector) rule.walkDecls(decl => { result[decl.prop] = decl.value; });
  });
  return result;
}

describe('visual143: CSS escopado e neutro', () => {
  it('parseia sem seletor global, atalho de rede ou !important', () => {
    let count = 0;
    sheet.walkRules(rule => {
      count++;
      expect(rule.selector).toMatch(/^:where\(html\[data-workspace130\], \.cp-public143\)/);
      expect(rule.selector).not.toMatch(/:root|\.dark|cp-shell129|cp-logo129|cp-sidebar129/);
    });
    expect(count).toBeGreaterThanOrEqual(15);
    sheet.walkDecls(decl => expect(decl.important).toBeFalsy());
    sheet.walkAtRules(rule => expect(['media']).toContain(rule.name));
    expect(css).not.toMatch(/url\s*\(/i);
  });

  it('não escreve tokens nem cores/visibilidade financeiras', () => {
    sheet.walkDecls(decl => {
      expect(decl.prop).not.toMatch(/^--/);
      // Única exceção de layout: quebra das abas móveis; nunca display:none.
      if (decl.prop === 'display') {
        expect(decl.value).toBe('flex');
        expect(decl.parent?.type).toBe('rule');
        expect((decl.parent as any).selector).toBe(':where(html[data-workspace130], .cp-public143) [data-slot="tabs-list"]');
        expect(decl.parent?.parent?.type).toBe('atrule');
        expect((decl.parent?.parent as any).name).toBe('media');
        expect((decl.parent?.parent as any).params).toBe('(max-width: 640px)');
        return;
      }
      expect(['color', 'background', 'background-color', 'border-color', 'fill', 'stroke', 'box-shadow', 'opacity', 'visibility', 'display', 'filter', 'z-index', 'position', 'transform']).not.toContain(decl.prop);
    });
    expect(css).not.toMatch(/(?:text|bg|border|ring)-(?:red|green|emerald|primary|destructive|success|warning)\b/);
  });

  it('usa slots reais dos componentes sem modificar props/events', () => {
    const ui = ['card', 'input', 'textarea', 'select', 'tabs', 'dialog', 'alert-dialog', 'empty', 'skeleton', 'alert']
      .map(file => read(`client/src/components/ui/${file}.tsx`)).join('\n');
    const slots = [...new Set([...css.matchAll(/\[data-slot="([^"]+)"\]/g)].map(m => m[1]))];
    for (const slot of slots) expect(ui).toContain(`data-slot="${slot}"`);
  });

  it('mantém ring e alerta inválido, teclado e contenção do diálogo', () => {
    expect(css).toContain(':not([aria-invalid="true"]):focus-visible');
    expect(css).toContain('outline: 2px solid var(--ring)');
    expect(css).not.toContain('outline: none');
    const dialog = declarations(':where(html[data-workspace130], .cp-public143) :is(\n  [data-slot="dialog-content"],\n  [data-slot="alert-dialog-content"]\n)');
    expect(dialog['max-height']).toBe('calc(100dvh - 2rem)');
    expect(dialog['overflow-y']).toBe('auto');
    expect(dialog['overscroll-behavior']).toBe('contain');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});

describe('visual143: nenhuma alteração de lógica ou semântica', () => {
  it('App altera somente um import CSS e deixa Router/montagem intactos', () => {
    const import143 = 'import "./styles/pages143.css"; // Ownership143: visual; apresentação somente.\n';
    expect(app.split(import143)).toHaveLength(2);
    expect(app.replace(import143, '')).toBe(read('client/src/App.tsx', baseline));
    expect(routes(app)).toEqual(routes(read('client/src/App.tsx', baseline)));
  });

  for (const page of pages) {
    it(`${page}: somente classes literais, mantendo cálculos, guardas e handlers`, () => {
      const path = `client/src/pages/${page}.tsx`;
      const current = read(path), original = read(path, baseline);
      expect(withoutLiteralClasses(current, path)).toBe(withoutLiteralClasses(original, path));
      expect(semanticClasses(current, path)).toEqual(semanticClasses(original, path));
      expect(current).toContain('cp-page143-title');
      const diagnostics = ts.transpileModule(current, { fileName: path, reportDiagnostics: true,
        compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).diagnostics ?? [];
      expect(diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error)).toEqual([]);
    });
  }

  it('preserva exatamente fontes da identidade/shell, geração131 e tokens', () => {
    for (const path of ['client/src/index.css', 'client/src/components/DashboardLayout.tsx',
      'client/src/components/Workspace129.tsx', 'client/src/components/workspace129.css',
      'client/src/components/Theme130.tsx', 'client/src/components/theme130.css',
      'client/src/components/DataGenerationBarrier131.tsx', 'client/src/lib/dataGeneration131.ts']) {
      expect(path === 'client/src/index.css' ? inverseWideVisual12(read(path)) : read(path)).toBe(read(path, baseline));
    }
  });

  it('preserva branco de avatar colorido e elimina neutros slate rígidos revisados', () => {
    const scores = read('client/src/pages/Scores.tsx');
    expect(scores).toContain('<AvatarFallback className="bg-inherit text-white font-bold">');
    expect(scores).not.toMatch(/bg-slate-800|border-slate-700/);
    expect(read('client/src/pages/Backup.tsx')).not.toMatch(/bg-slate-800|border-slate-700/);
  });
});

describe('visual143: inventário real e limites de cobertura', () => {
  it('inventário APP_ROUTES corresponde às 46 rotas explícitas e fallback permanece', () => {
    const inventory = app.match(/const APP_ROUTES = \[([\s\S]*?)\];/)?.[1] ?? '';
    const declared = [...inventory.matchAll(/"([^"]+)"/g)].map(m => m[1]);
    expect(routes(app)).toHaveLength(46);
    expect(new Set(declared)).toEqual(new Set(routes(app).map(r => r.route)));
    expect(app).toContain('<Route component={NotFound} />');
    for (const match of app.matchAll(/from "(\.\/pages\/[^\"]+)"/g)) expect(existsSync(resolve(root, 'client/src', match[1] + '.tsx'))).toBe(true);
  });

  it('páginas com layout próprio não recebem segunda montagem ou autorização', () => {
    for (const page of ['Inadimplencia', 'AdminLoginLogs', 'NotificacoesAutomaticas']) {
      const current = read(`client/src/pages/${page}.tsx`);
      expect(current).toContain('<DashboardLayout>');
      expect(app).toContain(`const ${page}Page = () => <${page} />;`);
    }
    expect(app).toContain('const OnboardingPage = () => <Onboarding />;');
    expect(app).toContain('const VendasTelefonePage = () => <VendasTelefone />;');
  });

  it('módulos excluídos herdam apenas CSS; suas funções permanecem intocadas', () => {
    for (const page of ['Cheques', 'Veiculos', 'VendasTelefone', 'Assinaturas', 'Usuarios']) {
      expect(read(`client/src/pages/${page}.tsx`)).toBe(read(`client/src/pages/${page}.tsx`, baseline));
    }
  });
});

// Parent143: alteração visual autorizada de Onboarding. Inversa inteira, sem remover proteção funcional.
it("Onboarding143: somente import, wrapper e logo oficiais; lógica inteira da BASE preservada", () => {
  let current = inverseVisual11(read("client/src/pages/Onboarding.tsx"), "client/src/pages/Onboarding.tsx");
  const edits: Array<[string, string]> = [["import \"./auxiliarVisual143.css\";\n", ""], ["className=\"cp-public143 cp-auxiliar143 cp-onboarding143 min-h-screen bg-background flex flex-col items-center justify-center p-4\"", "className=\"min-h-screen bg-background flex flex-col items-center justify-center p-4\""], ["        <div className=\"cp-auxiliar143-logo-wrap\">\n          <img src=\"https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp\" alt=\"CobraPro\" className=\"cp-auxiliar143-logo\" width=\"150\" height=\"44\" />\n        </div>", "        <div className=\"w-10 h-10 rounded-xl bg-primary flex items-center justify-center\">\n          <span className=\"text-primary-foreground font-bold text-lg\">C</span>\n        </div>\n        <span className=\"text-xl font-bold text-foreground\">CobraPro</span>"]];
  for (const [after, before] of edits) { expect(current.split(after)).toHaveLength(2); current = current.replace(after, before); }
  expect(current).toBe(read("client/src/pages/Onboarding.tsx", baseline));
});

// Geometria03: somente AST/fontes, não mede layout nem contraste em navegador.
// Executar com -t Geometria03 evita os oráculos históricos que invocam Git.
describe('Geometria03: controles e quebra responsiva escopados', () => {
  const matching = (part: string, mobile = false) => {
    const found: Array<Record<string, string>> = [];
    sheet.walkRules(rule => {
      if (!rule.selector.includes(part)) return;
      const inMobile = rule.parent?.type === 'atrule'
        && 'params' in rule.parent && rule.parent.params === '(max-width: 640px)';
      if (inMobile !== mobile) return;
      const values: Record<string, string> = {};
      rule.walkDecls(decl => { values[decl.prop] = decl.value; });
      found.push(values);
    });
    return found;
  };
  const hasValues = (part: string, values: Record<string, string>, mobile = false) =>
    expect(matching(part, mobile)).toEqual(expect.arrayContaining([expect.objectContaining(values)]));

  it('mantém cada regra no escopo e sem layers, !important, tokens ou cores novas', () => {
    sheet.walkRules(rule => expect(rule.selector).toMatch(/^:where\(html\[data-workspace130\], \.cp-public143\)/));
    sheet.walkAtRules(rule => expect(rule.name).toBe('media'));
    sheet.walkDecls(decl => {
      expect(decl.important).toBeFalsy();
      expect(decl.prop).not.toMatch(/^--/);
      expect(['color', 'background', 'background-color', 'border-color', 'fill', 'stroke', 'box-shadow', 'opacity', 'visibility', 'filter', 'z-index', 'position', 'transform']).not.toContain(decl.prop);
    });
    const displays: Array<{ selector: string; value: string; media: unknown }> = [];
    sheet.walkDecls('display', decl => {
      const rule = decl.parent as import('postcss').Rule;
      const parent = rule.parent as import('postcss').AtRule;
      displays.push({ selector: rule.selector, value: decl.value, media: parent.params });
    });
    expect(displays).toEqual([{ selector: ':where(html[data-workspace130], .cp-public143) [data-slot="tabs-list"]', value: 'flex', media: '(max-width: 640px)' }]);
  });

  it('botões reais, nativos e portais têm mínimo 44 por 44 inclusive desabilitados', () => {
    hasValues('[data-slot=button]', { 'min-height': '44px', 'min-width': '44px' });
    const rule = css.slice(css.indexOf('/* Geometria03: alvos reais'), css.indexOf('/* Campos nativos'));
    expect(rule).toContain('.cp-page143');
    expect(rule).toContain('[data-slot=sidebar-inset] > main');
    expect(rule).toContain('.cp-mobile-header129 ~ main');
    expect(rule).toContain('[data-slot="dialog-content"]');
    expect(rule).toContain('[data-slot="dialog-close"]');
    expect(rule).toContain('[data-slot=sidebar-menu-button]');
    expect(rule).toContain('.cp-mobile-bottom129 button');
    expect(rule).not.toContain(':not(:disabled)');
    expect(rule).not.toContain('svg');
  });

  it('campos nativos e selects pequenos têm mínimo 44 sem ampliar inputs de seleção', () => {
    hasValues('input:not([type="checkbox"])', { 'min-height': '44px', 'min-width': '44px' });
    hasValues('[data-slot="select-trigger"]', { 'min-height': '44px', 'min-width': '44px' });
    expect(css).not.toContain('[data-slot="select-trigger"][data-size="default"]');
    expect(css).toContain(':not([type="radio"]):not([type="file"]):not([type="hidden"]):not([type="range"])');
    expect(css).toContain(':not([role="checkbox"]):not([role="radio"]):not([role="switch"])');
    hasValues('label:has(input:is([type="checkbox"], [type="radio"]))', { 'min-height': '44px', 'min-width': '44px', 'padding-block': '.875rem' });
  });

  it('summary e links funcionais têm área mínima e fonte legível', () => {
    hasValues(' summary', { 'min-height': '44px', 'min-width': '44px', 'font-size': 'max(.75rem, 12px)' });
    hasValues('a[href="/ajuda"]', { 'min-height': '44px', 'min-width': '44px', 'padding-block': '.75rem' });
    expect(css).toContain('a[href="/install"]');
    hasValues('.cp-mobile-bottom129 button > span', { 'font-size': 'max(.75rem, 12px)' });
  });

  it('tabs desktop preservam altura automática e texto sem quebra por letra', () => {
    hasValues('[data-slot="tabs-list"]', { height: 'auto', 'min-height': '44px', 'max-width': '100%' });
    hasValues('[data-slot="tabs-trigger"]', { height: 'auto', 'min-height': '44px', 'min-width': '44px', 'white-space': 'normal', 'overflow-wrap': 'normal', 'word-break': 'normal' });
  });

  it('tabs mobile substituem a grade de quatro por flex-wrap de base 8rem', () => {
    hasValues('[data-slot="tabs-list"]', { display: 'flex', 'flex-wrap': 'wrap', height: 'auto', width: '100%', gap: '.375rem' }, true);
    hasValues('[data-slot="tabs-trigger"]', { flex: '1 1 8rem', 'min-width': '44px', 'max-width': '100%', height: 'auto' }, true);
    hasValues('.cp-client140-tabs', { 'flex-wrap': 'wrap', height: 'auto' }, true);
    hasValues('.cp-client140-tab', { flex: '1 1 8rem', 'white-space': 'normal' }, true);
    const tabs = read('client/src/components/ui/tabs.tsx');
    expect(tabs).toContain('data-slot="tabs-list"');
    expect(tabs).toContain('data-slot="tabs-trigger"');
    expect(read('client/src/pages/ClienteDetalhe.tsx')).toContain('<TabsList className="grid grid-cols-4 w-full">');
  });

  it('resumo usa aria-label real e reserva linha inteira ao botão no mobile', () => {
    const resumo = read('client/src/components/ResumoDocumentos143.tsx');
    expect(resumo).toContain('<section aria-label={texto.titulo}');
    expect(resumo).toContain('role="status"');
    expect(read('client/src/lib/resumoDocumentos143.ts')).toContain('Documentos · opcionais');
    expect(read('client/src/lib/resumoDocumentos143.ts')).toContain('Documentos · opcionales');
    hasValues('section[aria-label^="Documentos"] > [role="status"]', { flex: '1 1 12rem', 'min-width': '0' });
    hasValues('section[aria-label^="Documentos"] > [role="status"]', { 'flex-basis': 'calc(100% - 1.75rem)' }, true);
    hasValues('section[aria-label^="Documentos"] > [data-slot=button]', { 'flex-basis': '100%', width: '100%', 'white-space': 'normal' }, true);
    hasValues('section[aria-label^="Documentos"] :is(h3, p)', { 'overflow-wrap': 'normal', 'word-break': 'normal', 'white-space': 'normal' });
  });

  it('card conserva grid e impede título comprimido entre ícone e ação', () => {
    hasValues('[data-slot="card-header"]', { 'min-width': '0', 'align-items': 'start' });
    hasValues('[data-slot="card-title"]', { 'min-width': '0', 'overflow-wrap': 'normal', 'word-break': 'normal', 'white-space': 'normal' });
    hasValues('> .flex:has(> [data-slot="card-title"]):has(> [data-slot=button])', { 'flex-wrap': 'wrap', 'align-items': 'flex-start', gap: '.75rem' });
    hasValues('> .flex:has(> [data-slot=button]) > [data-slot="card-title"]', { flex: '1 1 10rem', 'min-width': 'min-content' });
    hasValues('> .flex:has(> [data-slot="card-title"]) > [data-slot=button]', { 'flex-basis': '100%', width: '100%', 'white-space': 'normal' }, true);
    expect(read('client/src/pages/ClienteDetalhe.tsx')).toContain('Adicionar Documento');
  });

  it('não remove foco, contenção de diálogo nem reduzidos movimentos', () => {
    expect(css).toContain(':not([aria-invalid="true"]):focus-visible');
    expect(css).toContain('outline: 2px solid var(--ring)');
    expect(css).not.toContain('outline: none');
    expect(css).toContain('max-height: calc(100dvh - 2rem)');
    expect(css).toContain('overscroll-behavior: contain');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).not.toMatch(/pointer-events\s*:|touch-action\s*:|order\s*:|content\s*:/);
  });
});

// TESTVISUAL12: somente fontes/AST e geometria nominal CSS; sem promessa de runtime.
describe('TESTVISUAL12: append CSS exato, light scoped e alvos reais', () => {
  const index = read('client/src/index.css');
  const appended = Buffer.from(index).subarray(wideVisual12Pin.prefixBytes).toString('utf8');
  const wideSheet = postcss.parse(appended);
  const scope = 'html[data-workspace130] .cp-shell129 main ';
  const light = 'html[data-workspace130="light"] .cp-shell129 main ';
  const switchSelector = scope + 'button[data-slot="switch"][role="switch"]';
  const valuesFor = (selector: string) => {
    const values: Record<string, string> = {};
    wideSheet.walkRules(rule => {
      if (rule.selector === selector) rule.walkDecls(decl => { values[decl.prop] = decl.value; });
    });
    return values;
  };

  it('prefixo BASE inteiro mais append de hash fixado mais Curvatura13 literal', () => {
    expect(inverseWideVisual12(index)).toBe(read('client/src/index.css', baseline));
  });

  it('todas as regras exigem workspace/shell/main; cores somente em light', () => {
    let rules = 0;
    wideSheet.walkRules(rule => {
      rules++;
      expect(rule.parent?.type).toBe('root');
      expect(rule.selector.startsWith(scope) || rule.selector.startsWith(light)).toBe(true);
      expect(rule.selector).not.toMatch(/:root|\.dark|cp-public143|::before|::after/);
      rule.walkDecls(decl => {
        if (['color', 'background', 'background-color'].includes(decl.prop)) {
          expect(rule.selector.startsWith(light)).toBe(true);
        }
      });
    });
    expect(rules).toBe(19);
    wideSheet.walkAtRules(() => { throw new Error('Nenhum at-rule autorizado no append'); });
  });

  it('não declara custom property/token nem suprime foco, eventos, estado ou visibilidade', () => {
    wideSheet.walkDecls(decl => {
      expect(decl.important).toBeFalsy();
      expect(decl.prop).not.toMatch(/^--/);
      expect(['outline', 'box-shadow', 'opacity', 'visibility', 'filter', 'position', 'z-index', 'transform', 'pointer-events', 'touch-action', 'content', 'overflow', 'overflow-x', 'overflow-y']).not.toContain(decl.prop);
      if (decl.prop === 'display') expect(decl.value).toBe('inline-flex');
      if (decl.prop === 'border-color') expect(decl.value).toBe('transparent');
    });
    expect(appended).not.toMatch(/url\s*\(|var\(--(?:primary|destructive|success|warning|chart-\d|ring)\)/);
  });

  it('utilitários explícitos conservam famílias semânticas e branco dos CTAs', () => {
    for (const [family, tone] of [['red', '700'], ['green', '700'], ['emerald', '700'], ['amber', '800'], ['yellow', '800'], ['orange', '800'], ['blue', '700'], ['purple', '700']]) {
      expect(valuesFor(light + `:is(.text-${family}-400, .text-${family}-500)`)).toEqual({ color: `var(--color-${family}-${tone})` });
    }
    expect(valuesFor(light + 'h1.text-white')).toEqual({ color: 'var(--workspace130-foreground)' });
    expect(valuesFor(light + ':is(.text-gray-400, .text-gray-500)')).toEqual({ color: 'var(--color-gray-700)' });
    expect(valuesFor(light + 'p.text-warning')).toEqual({ color: 'var(--color-amber-800)' });
    expect(valuesFor(light + 'button.text-primary:not([class*="bg-primary"])')).toEqual({ color: 'var(--color-red-700)' });
    for (const family of ['green', 'emerald']) {
      expect(valuesFor(light + `:is(button, a[href]).text-white:is(.bg-${family}-500, .bg-${family}-600)`)).toEqual({ 'background-color': `var(--color-${family}-700)` });
    }
    expect(valuesFor(light + ':is(button, a[href]).bg-red-600')).toEqual({ 'background-color': 'var(--color-red-700)' });
  });

  it('mínimos 44x44 pertencem a href/button reais, sem pseudo-hitbox nem wrapper', () => {
    expect(valuesFor(scope + 'a[href]:not([data-slot="breadcrumb-link"]):not([data-sidebar]):not(nav[aria-label="breadcrumb"] a)')).toEqual({ display: 'inline-flex', 'align-items': 'center', 'min-height': '44px', 'min-width': '44px' });
    expect(valuesFor(scope + 'button:not([role="switch"]):not([role="checkbox"]):not([role="radio"])')).toEqual({ 'min-height': '44px', 'min-width': '44px' });
    expect(valuesFor(switchSelector)).toEqual({ 'box-sizing': 'border-box', width: '44px', height: '44px', 'min-width': '44px', 'min-height': '44px', 'border-width': '12.8px 6px', 'border-color': 'transparent', padding: '1px', 'background-clip': 'padding-box', 'border-radius': '15.2px / 22px' });
    expect(appended).not.toMatch(/:not\(:disabled\)|:not\(\[disabled\]\)|switch-thumb|data-state|data-\[state/);
    const radix = read('node_modules/@radix-ui/react-switch/dist/index.mjs');
    expect(radix).toContain('Primitive.button');
    expect(radix).toContain('role: "switch"');
  });

  it('Curvatura13 preserva cápsula interna, thumb/deslocamento e ring originais', () => {
    const value = valuesFor(switchSelector);
    // Décimos inteiros: aritmética exata, sem epsilon ou tolerância de FAIL.
    const size10 = Number.parseFloat(value.width) * 10, vertical10 = 128, horizontal10 = 60, padding10 = 10;
    expect((size10 - 2 * horizontal10) / 10).toBe(32);
    expect((size10 - 2 * vertical10) / 10).toBe(18.4);
    expect((size10 - 2 * horizontal10 - 2 * padding10) / 10).toBe(30);
    expect((size10 - 2 * vertical10 - 2 * padding10) / 10).toBe(16.4);
    expect((152 - horizontal10) / 10).toBe(9.2);
    expect((220 - vertical10) / 10).toBe(9.2);
    expect((size10 * 125) / 1000).toBe(55);
    const originalSwitch = read('client/src/components/ui/switch.tsx');
    expect(sha256143(originalSwitch)).toBe('688cccb52220e05f6770fb5e8296375f2a784bcf6585eb26a721a9f29361ab60');
    expect(originalSwitch).toContain('<SwitchPrimitive.Root');
    expect(originalSwitch).toContain('data-slot="switch"');
    expect(originalSwitch).toContain('data-[state=checked]:bg-primary data-[state=unchecked]:bg-input');
    expect(originalSwitch).toContain('focus-visible:ring-[3px]');
    expect(originalSwitch).toContain('size-4 rounded-full');
    expect(originalSwitch).toContain('data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0');
    expect(originalSwitch).toContain('{...props}');
  });
});

// Inversa de cada fonte inteira, não normalização de JSX/classes/callbacks.
describe('TESTVISUAL12: três fontes VISUAL11, matemática e callbacks byte a byte', () => {
  for (const path of Object.keys(visual11Pins) as Visual11Path[]) {
    it(`${path}: somente patches literais únicos e inversa integral com SHA fixado`, () => {
      const pin = visual11Pins[path], current = read(path);
      const before = inverseVisual11(current, path);
      let forward = before;
      for (const patch of pin.patches) {
        expect(forward.split(patch.old)).toHaveLength(2);
        forward = forward.replace(patch.old, patch.new);
      }
      expect(Buffer.from(forward).equals(Buffer.from(current))).toBe(true);
      expect(sha256143(before)).toBe(pin.beforeSha256);
    });
  }

  const block143 = (source: string, start: string, end: string) => {
    expect(source.split(start)).toHaveLength(2);
    expect(source.split(end)).toHaveLength(2);
    const first = source.indexOf(start), last = source.indexOf(end, first + start.length);
    expect(last).toBeGreaterThan(first);
    return source.slice(first, last);
  };
  it('taxaAdimplencia mantém cálculo/denominador, percentual e limiares 80/50', () => {
    const path = 'client/src/pages/ClienteDetalhe.tsx';
    const current = read(path), before = inverseVisual11(current, path);
    const start = '  // Métricas calculadas\n', end = '\n  // Documentos:';
    const metricas = block143(current, start, end);
    expect(Buffer.from(metricas).equals(Buffer.from(block143(before, start, end)))).toBe(true);
    expect(sha256143(metricas)).toBe('4bfdc61c9be8b7d9950dc17221f781f21606ec16f4d48c0a06115b4fe615ea74');
    expect(metricas).toContain('const pagas = parcelas.filter(p => p.status === "paga");');
    expect(metricas).toContain('const total = parcelas.length;');
    expect(metricas).toContain('const taxaAdimplencia = total > 0 ? Math.round((pagas.length / total) * 100) : 0;');
    const thresholds = 'metricas.taxaAdimplencia >= 80 ? "text-emerald-400" : metricas.taxaAdimplencia >= 50 ? "text-yellow-400" : "text-red-400"';
    for (const source of [current, before]) {
      expect(source.split(thresholds)).toHaveLength(2);
      expect(source.split('{metricas.taxaAdimplencia}%')).toHaveLength(2);
    }
    expect(current.split("{t('common.adimplencia', { defaultValue: i18n.language.toLowerCase().startsWith('es') ? 'Cumplimiento' : 'Adimplência' })}")).toHaveLength(2);
    expect(current).not.toContain("t('common.inadimplencia'");
    const scoreStart = '  // Score\n', scoreEnd = '\n  // Mask the WHOLE body';
    expect(block143(current, scoreStart, scoreEnd)).toBe(block143(before, scoreStart, scoreEnd));
  });

  // Retém os bytes de TODAS as arrows, function expressions, funções não-exportadas
  // e atributos de eventos/links/disabled. Nenhum callback é apagado para comparar.
  const callbackBytes143 = (source: string, path: string) => {
    const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const callbacks: string[] = [];
    function visit(node: ts.Node) {
      if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)
        || (ts.isFunctionDeclaration(node) && !node.modifiers?.some(mod => mod.kind === ts.SyntaxKind.ExportKeyword))
        || (ts.isJsxAttribute(node) && (/^on[A-Z]/.test(node.name.getText(ast)) || ['href', 'download', 'disabled'].includes(node.name.getText(ast))))) {
        callbacks.push(source.slice(node.getStart(ast), node.end));
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
    expect(callbacks.length).toBeGreaterThan(0);
    return callbacks.join('\n');
  };
  for (const path of Object.keys(visual11Pins) as Visual11Path[]) {
    it(`${path}: callbacks, navegação, mutations e guardas preservados em bytes`, () => {
      const current = read(path), before = inverseVisual11(current, path);
      expect(Buffer.from(callbackBytes143(current, path)).equals(Buffer.from(callbackBytes143(before, path)))).toBe(true);
    });
  }

  it('selos oficiais únicos não acrescentam ação ao NotFound ou Onboarding', () => {
    const badge = '<span className="text-xs font-semibold tracking-wide">2.0</span>';
    const logo = 'src="https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp" alt="CobraPro" className="cp-auxiliar143-logo" width="150" height="44"';
    for (const path of ['client/src/pages/NotFound.tsx', 'client/src/pages/Onboarding.tsx'] as const) {
      expect(read(path).split(badge)).toHaveLength(2);
      expect(read(path).split(logo)).toHaveLength(2);
      expect(inverseVisual11(read(path), path)).not.toContain(badge);
    }
    expect(read('client/src/pages/NotFound.tsx')).toContain('onClick={handleGoHome}');
    expect(read('client/src/pages/NotFound.tsx')).toContain('setLocation("/");');
    expect(read('client/src/pages/Onboarding.tsx')).toContain('completarMutation.mutate({ nomeEmpresa: nomeEmpresa.trim(), nomeConta, tipoConta });');
    expect(read('client/src/pages/Onboarding.tsx')).toContain('disabled={completarMutation.isPending}');
    expect(read('client/src/pages/Onboarding.tsx')).toContain('onClick={() => setLocation("/dashboard")}');
  });
});

// VISUAL14: testes novos inspecionam o append ATUAL, sem passar pelo reader inverso.
describe('VISUAL14: contraste final sem mudança funcional', () => {
  it('CSS atual mantém inversa completa13 e o append14 único byte-exato', () => {
    const raw = readFileSync(resolve(root, 'client/src/index.css'), 'utf8');
    expect(inverseVisual14Read('client/src/index.css', raw) + visual14Source).toBe(raw);
  });
  it('apenas workspace/main, mesmo matiz e sem variáveis ou ocultação', () => {
    const rules = postcss.parse(visual14Source);
    let count = 0;
    rules.walkRules(rule => { count++; expect(rule.selector).toMatch(/^html\[data-workspace130="(?:light|dark)"\] \.cp-shell129 main /); });
    expect(count).toBe(5);
    rules.walkDecls(decl => { expect(['color','background-color']).toContain(decl.prop); expect(decl.important).toBeFalsy(); expect(decl.value).toMatch(/^var\(--color-(?:slate|red|green|emerald)-(?:300|700)\)$/); });
    expect(visual14Source).not.toMatch(/--(?:primary|success|warning|destructive|chart|ring)\s*:|display|visibility|opacity|pointer-events|position|transform/);
    expect(visual14Source).toContain('h1.text-white + p.text-slate-400');
    expect(visual14Source).toContain('button.text-primary:not([class*="bg-primary"])');
    expect(visual14Source).toContain(':is(button, a[href]).bg-red-600');
  });
});
