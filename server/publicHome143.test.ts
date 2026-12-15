// @vitest-environment node
// Ownership143: home. Ensaios locais em RAM; sem imports de auth/DB/rede da aplicação.
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { parse } from 'postcss';
import { describe, expect, it, vi } from 'vitest';
import { code, compile, Hooks, nodes, source, text, treeNodes } from '../client/src/lib/r1BoundaryHarness';

const ast143 = source('pages/Home.tsx');
const css143 = readFileSync(new URL('../client/src/pages/publicHome143.css', import.meta.url), 'utf8');
const logo143 = 'https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp';
const links143 = {
  mensal: 'https://pay.kiwify.com.br/6CcDjtJ',
  trimestral: 'https://pay.kiwify.com.br/Z4bG2vK',
  anual: 'https://pay.kiwify.com.br/muLvvtO',
};
function fixture143(idioma = 'pt-BR') {
  const hooks = new Hooks();
  const translations = JSON.parse(readFileSync(new URL(`../client/src/i18n/locales/${idioma}.json`, import.meta.url), 'utf8'));
  const t = (key: string): string => key.split('.').reduce((value, part) => value?.[part], translations) ?? key;
  let auth = { isAuthenticated: false, loading: false };
  const navigate = vi.fn();
  const trackPageView = vi.fn();
  const trackLead = vi.fn();
  const trackMetaEvent = vi.fn();
  const scrollIntoView = vi.fn();
  let pricingPresent = true;
  const getElementById = vi.fn(() => pricingPresent ? { scrollIntoView } : null);
  const icons: Record<string, string> = {};
  for (const statement of ast143.statements) {
    if (!ts.isImportDeclaration(statement) || (statement.moduleSpecifier as ts.StringLiteral).text !== 'lucide-react') continue;
    const bindings = statement.importClause?.namedBindings;
    if (bindings && ts.isNamedImports(bindings)) for (const name of bindings.elements) icons[name.name.text] = name.name.text;
  }
  const declarations = ast143.statements.filter(statement => ts.isVariableStatement(statement) || ts.isTypeAliasDeclaration(statement)).map(statement => statement.getText(ast143)).join('\n');
  const component = compile(`${declarations}\n${code(ast143, 'Home')}\nreturn Home;`, {
    ...hooks.bindings(), ...icons,
    useTranslation: () => ({ t }),
    useAuth: () => auth,
    useLocation: () => ['/', navigate],
    Button: 'Button', LanguageSwitcher: 'LanguageSwitcher',
    trackPageView, trackLead, trackMetaEvent,
    document: { getElementById },
  });
  return {
    render: () => hooks.render(component), hooks, t, navigate, trackPageView, trackLead, trackMetaEvent, scrollIntoView, getElementById,
    setAuth: (next: typeof auth) => { auth = next; },
    withoutPricing: () => { pricingPresent = false; },
  };
}
const button143 = (tree: unknown, label: string) => {
  const found = treeNodes(tree, node => ['Button', 'button'].includes(node.type) && text(node) === label);
  expect(found, label).toHaveLength(1);
  return found[0];
};

describe('home143: página pública real e escopo', () => {
  it('a rota ativa continua Home e não incorpora sidebar ou layout privado', () => {
    const app = source('App.tsx').getFullText();
    expect(app).toContain('<Route path="/" component={Home} />');
    const tree = fixture143().render();
    expect(tree.props.className.split(' ')).toContain('cp-public143');
    expect(treeNodes(tree, node => node.type === 'main')).toHaveLength(1);
    expect(treeNodes(tree, node => node.type === 'header')).toHaveLength(1);
    expect(treeNodes(tree, node => node.type === 'footer')).toHaveLength(1);
    expect(treeNodes(tree, node => /Sidebar|DashboardLayout|PublicHome/.test(String(node.type)))).toHaveLength(0);
  });
  it('preserva a imagem CDN oficial sem recriar marca ou baixar recursos', () => {
    const images = treeNodes(fixture143().render(), node => node.type === 'img');
    expect(images).toHaveLength(1);
    expect(images[0].props.src).toBe(logo143);
    expect(images[0].props.alt).toBe('CobraPro');
    expect(images[0].props.className).toContain('cp-public-logo143');
    expect(css143).not.toMatch(/filter\s*:|mask\s*:|url\s*\(|@import/);
  });
  it('CSS fica inteiramente no wrapper, sem alterar tokens privados ou root', () => {
    expect(ast143.getFullText()).toContain('import "./publicHome143.css";');
    const withoutComments = css143.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(withoutComments).not.toMatch(/:root|\bhtml\b|\bbody\b|\.dark\b|data-workspace|--(?:primary|destructive|success|chart|background|foreground)\s*:/);
    const selectors: string[] = [];
    parse(withoutComments).walkRules(rule => { selectors.push(...rule.selectors); });
    expect(selectors.length).toBeGreaterThan(20);
    for (const selector of selectors) expect(selector.trim(), selector).toMatch(/^\.cp-public143\.cp-home143(?:\s|$)/);
    expect(withoutComments).toContain('#f4f6f3');
    expect(withoutComments).toContain('#183b2e');
    expect(withoutComments).toContain('focus-visible');
    expect(withoutComments).toContain('prefers-reduced-motion: reduce');
    expect(withoutComments).toContain('@media (max-width: 639px)');
  });
});

describe('home143: handlers e guardas preservados em RAM', () => {
  it.each([
    { loading: true, isAuthenticated: false },
    { loading: true, isAuthenticated: true },
    { loading: false, isAuthenticated: false },
    { loading: false, isAuthenticated: true },
  ])('redirect depende da autenticação resolvida: %j', auth => {
    const f = fixture143(); f.setAuth(auth); f.render();
    expect(f.navigate).not.toHaveBeenCalled();
    f.hooks.flush();
    if (!auth.loading && auth.isAuthenticated) expect(f.navigate).toHaveBeenCalledWith('/dashboard');
    else expect(f.navigate).not.toHaveBeenCalled();
    expect(f.trackPageView).toHaveBeenCalledTimes(1);
    f.render(); f.hooks.flush();
    expect(f.trackPageView).toHaveBeenCalledTimes(1);
  });
  it('auth pendente não redireciona até a resolução verdadeira', () => {
    const f = fixture143(); f.setAuth({ loading: true, isAuthenticated: true }); f.render(); f.hooks.flush();
    expect(f.navigate).not.toHaveBeenCalled();
    f.setAuth({ loading: false, isAuthenticated: true }); f.render(); f.hooks.flush();
    expect(f.navigate).toHaveBeenCalledTimes(1); expect(f.navigate).toHaveBeenCalledWith('/dashboard');
  });
  it('três ações existentes de login ainda navegam somente para /login', () => {
    const f = fixture143(); const tree = f.render();
    for (const key of ['landing.accessSystem', 'landing.ctaLogin', 'landing.iphoneCtaBtn']) button143(tree, f.t(key)).props.onClick();
    expect(f.navigate.mock.calls).toEqual([['/login'], ['/login'], ['/login']]);
    expect(f.trackLead).not.toHaveBeenCalled(); expect(f.trackMetaEvent).not.toHaveBeenCalled();
  });
  it('CTA principal mantém lead e scroll, inclusive sem alvo montado', () => {
    const f = fixture143(); const action = button143(f.render(), f.t('landing.ctaMain'));
    action.props.onClick();
    expect(f.trackLead).toHaveBeenCalledTimes(1); expect(f.getElementById).toHaveBeenCalledWith('precos');
    expect(f.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });
    f.withoutPricing(); expect(() => action.props.onClick()).not.toThrow();
    expect(f.trackLead).toHaveBeenCalledTimes(2); expect(f.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(f.navigate).not.toHaveBeenCalled();
  });
  it.each(['pt-BR', 'es'])('copy traduzida, abas e preços originais seguem funcionais em %s', idioma => {
    const f = fixture143(idioma); let tree = f.render();
    expect(text(tree)).toContain(f.t('landing.heroTitle1'));
    expect(text(tree)).toContain(f.t('landing.faqTitle'));
    expect(treeNodes(tree, node => node.type === 'LanguageSwitcher')).toHaveLength(1);
    expect(treeNodes(tree, node => node.type === 'button' && node.props['aria-pressed'] === true).map(node => text(node))).toEqual([f.t('landing.planAnnual')]);
    const plans = [
      { key: 'mensal', label: 'landing.planMonthly', price: 'R$ 65,00', installments: null },
      { key: 'trimestral', label: 'landing.planQuarterly', price: 'R$ 185,00', installments: 'ou 3x de R$ 61,67' },
      { key: 'anual', label: 'landing.planAnnual', price: 'R$ 517,00', installments: 'ou 12x de R$ 43,08' },
    ] as const;
    for (const plan of plans) {
      const tab = button143(tree, f.t(plan.label)); expect(tab.props.type).toBe('button'); tab.props.onClick(); tree = f.render();
      const pricing = treeNodes(tree, node => node.props?.id === 'precos')[0];
      expect(text(pricing)).toContain(plan.price);
      if (plan.installments) expect(text(pricing)).toContain(plan.installments);
      expect(treeNodes(pricing, node => node.type === 'button' && node.props['aria-pressed'] === true).map(node => text(node))).toEqual([f.t(plan.label)]);
      const checkout = treeNodes(pricing, node => node.type === 'a')[0];
      expect(checkout.props.href).toBe(links143[plan.key]); expect(checkout.props.target).toBe('_blank'); expect(checkout.props.rel).toBe('noopener noreferrer');
      checkout.props.onClick(); expect(f.trackMetaEvent).toHaveBeenLastCalledWith('InitiateCheckout', { customData: { content_name: plan.key } });
    }
    expect(f.navigate).not.toHaveBeenCalled();
  });
  it('CTAs existentes da blacklist e final mantêm payloads e destinos exatos', () => {
    const f = fixture143(); const tree = f.render();
    const blacklist = treeNodes(tree, node => node.type === 'section' && node.props.className?.includes('cp-public-blacklist143'))[0];
    const final = treeNodes(tree, node => node.type === 'section' && node.props.className?.includes('cp-public-final143'))[0];
    const first = treeNodes(blacklist, node => node.type === 'a')[0];
    const last = treeNodes(final, node => node.type === 'a')[0];
    for (const link of [first, last]) { expect(link.props.href).toBe(links143.anual); expect(link.props.target).toBe('_blank'); expect(link.props.rel).toBe('noopener noreferrer'); }
    first.props.onClick(); expect(f.trackMetaEvent).toHaveBeenLastCalledWith('InitiateCheckout', { customData: { content_name: 'blacklist_cta' } });
    last.props.onClick(); expect(f.trackMetaEvent).toHaveBeenLastCalledWith('InitiateCheckout', { customData: { content_name: 'anual', content_ids: ['anual'], content_type: 'product' } });
    expect(f.navigate).not.toHaveBeenCalled();
  });
  it.each(['pt-BR', 'es'])('FAQ abre, alterna e fecha com ARIA coerente em %s', idioma => {
    const f = fixture143(idioma); let tree = f.render();
    const questions = () => treeNodes(tree, node => node.type === 'button' && node.props['aria-expanded'] !== undefined);
    expect(questions()).toHaveLength(7); expect(questions().every(node => node.props['aria-expanded'] === false)).toBe(true);
    expect(treeNodes(tree, node => node.props?.role === 'region')).toHaveLength(0);
    questions()[0].props.onClick(); tree = f.render();
    expect(questions()[0].props['aria-expanded']).toBe(true);
    let regions = treeNodes(tree, node => node.props?.role === 'region'); expect(regions).toHaveLength(1);
    expect(regions[0].props.id).toBe(questions()[0].props['aria-controls']);
    expect(regions[0].props['aria-labelledby']).toBe(questions()[0].props.id); expect(text(regions[0])).toBe(f.t('landing.faq1a'));
    questions()[1].props.onClick(); tree = f.render();
    expect(questions()[0].props['aria-expanded']).toBe(false); expect(questions()[0].props['aria-controls']).toBeUndefined();
    regions = treeNodes(tree, node => node.props?.role === 'region'); expect(regions).toHaveLength(1); expect(text(regions[0])).toBe(f.t('landing.faq2a'));
    questions()[1].props.onClick(); tree = f.render(); expect(treeNodes(tree, node => node.props?.role === 'region')).toHaveLength(0);
    expect(f.navigate).not.toHaveBeenCalled();
  });
  it('a home não introduz dados privados, caches ou chamadas de rede', () => {
    const src = ast143.getFullText();
    expect(src).not.toMatch(/fetch\s*\(|axios|supabase|localStorage|sessionStorage|useQuery|useMutation|invalidate|journal|reset|generation131/);
    const imports = ast143.statements.filter(ts.isImportDeclaration).map(statement => (statement.moduleSpecifier as ts.StringLiteral).text);
    expect(imports).toEqual(['react-i18next', 'react', '@/lib/metaEvents', 'wouter', '@/_core/hooks/useAuth', '@/components/ui/button', 'lucide-react', '@/components/LanguageSwitcher', './publicHome143.css']);
    expect(nodes(ast143, node => ts.isCallExpression(node) && node.expression.getText(ast143) === 'useEffect')).toHaveLength(2);
  });
});
