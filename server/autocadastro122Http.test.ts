import { beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import vm from 'node:vm';
const mocks = vi.hoisted(() => ({ ingresso: vi.fn(), client: vi.fn() }));
vi.mock('./services/autocadastro122Rpc', async importOriginal => {
  const original = await importOriginal<typeof import('./services/autocadastro122Rpc')>();
  return { ...original, client122: mocks.client, ingresso122: mocks.ingresso };
});
vi.mock('./db', () => ({ getSupabaseClientAsync: vi.fn() }));
import { guard122, html122, publicAutocadastro122Router } from './autocadastro122Http';
function req(change: Record<string, unknown> = {}) { return { method: 'POST', url: '/contexto', originalUrl: '/api/autocadastro122/contexto', headers: { 'content-type': 'application/json', host: 'synthetic.invalid', origin: 'https://synthetic.invalid', 'sec-fetch-site': 'same-origin' }, ...change } as any; }
function res() { const r = { set: vi.fn(), status: vi.fn(), json: vi.fn() }; r.status.mockReturnValue(r); return r as any; }
beforeEach(() => { vi.clearAllMocks(); mocks.client.mockResolvedValue({}); mocks.ingresso.mockResolvedValue(true); });
describe('entrada pública122 isolada', () => {
  it('ingresso deve confirmar antes do próximo middleware/parser', async () => {
    let resolve!: (value: boolean) => void; mocks.ingresso.mockReturnValue(new Promise<boolean>(r => { resolve = r; }));
    const next = vi.fn(), response = res(); const pending = guard122(req(), response, next);
    await Promise.resolve(); expect(next).not.toHaveBeenCalled(); resolve(true); await pending;
    expect(next).toHaveBeenCalledTimes(1); expect(mocks.ingresso).toHaveBeenCalledTimes(1);
    expect(response.set).toHaveBeenCalledWith(expect.objectContaining({ 'Cache-Control': 'no-store, max-age=0', 'Referrer-Policy': 'no-referrer' }));
  });
  it.each([
    { method: 'GET' }, { url: '/contexto,submeter' }, { url: '/contexto?batch=1', originalUrl: '/api/autocadastro122/contexto?batch=1' },
    { headers: { 'content-type': 'text/plain' } }, { headers: { 'content-type': 'application/json', 'content-length': '8193' } },
    { headers: { 'content-type': 'application/json', 'content-encoding': 'gzip' } },
    { headers: { 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' } },
    { headers: { 'content-type': 'application/json', host: 'synthetic.invalid', origin: 'https://foreign.invalid' } },
  ])('recusa envelope não nominal antes de parser %j', async delta => {
    const next = vi.fn(), response = res(); await guard122(req(delta), response, next); expect(next).not.toHaveBeenCalled(); expect(response.json).toHaveBeenCalledWith({ error: 'AUTOCADASTRO_INDISPONIVEL' });
  });
  it('indisponibilidade e limite falham fechados sem log/payload', async () => {
    const next = vi.fn(), response = res(); mocks.ingresso.mockResolvedValue(false); await guard122(req(), response, next); expect(response.status).toHaveBeenCalledWith(429); expect(next).not.toHaveBeenCalled();
    mocks.ingresso.mockRejectedValue(new Error('CANARIO122')); await guard122(req(), response, next); expect(response.status).toHaveBeenCalledWith(503); expect(JSON.stringify(response.json.mock.calls)).not.toContain('CANARIO122');
  });
  it('router independente não contém sessão privada e parser usa erro fixo', async () => {
    const caller = publicAutocadastro122Router.createCaller({});
    await expect(caller.contexto({ token: 'CANARIO122' })).rejects.toMatchObject({ message: 'Pedido de autocadastro inválido.' });
    expect(Object.keys(publicAutocadastro122Router._def.procedures).sort()).toEqual(['contexto', 'submeter']);
  });
  it('primeiro script captura/remove fragmento sincronicamente, sem terceiros/storage/innerHTML', () => {
    const page = html122('nonce-test'); const script = page.match(/<script nonce="nonce-test">([\s\S]*?)<\/script>/)![1];
    const callbacks: Function[] = []; const history = { replaceState: vi.fn() };
    vm.runInNewContext(script, { location: { hash: '#t=' + 'A'.repeat(43) }, history, window: { addEventListener: (_name: string, callback: Function) => callbacks.push(callback) } });
    expect(history.replaceState).toHaveBeenCalledWith(null, '', '/api/autocadastro122/form'); expect(callbacks).toHaveLength(1);
    expect(page).not.toMatch(/src=|https?:|innerHTML|localStorage|sessionStorage|console\.|MetaPixel|analytics|@import/);
    expect(page).toContain("credentials:'omit'"); expect(page).toContain("cache:'no-store'"); expect(page).toContain('textContent');
  });
  it('registro antes de parsers/SPA e /api/ ignorado antes do fallback pelo SW', () => {
    const source = fs.readFileSync(new URL('./_core/index.ts', import.meta.url), 'utf8');
    expect(source.indexOf('registerAutocadastro122Http(app)')).toBeLessThan(source.indexOf('express.json('));
    expect(source.indexOf('registerAutocadastro122Http(app)')).toBeLessThan(source.indexOf('await setupVite('));
    const sw = fs.readFileSync(new URL('../client/public/sw.js', import.meta.url), 'utf8');
    const bypass = sw.indexOf("if (url.pathname.startsWith('/api/')) return;");
    expect(bypass).toBeGreaterThanOrEqual(0); expect(bypass).toBeLessThan(sw.indexOf("request.mode === 'navigate'"));
    const legacy = sw.replace(/  \/\/ Entrada pública122[\s\S]*?(?=  \/\/ Ignorar requisições não-GET)/, '');
    for (const worker of [sw, legacy]) {
      let handler: ((event: any) => void) | undefined;
      const respondWith = vi.fn(), fetch = vi.fn(), match = vi.fn();
      vm.runInNewContext(worker, { URL, self: { location: { origin: 'https://synthetic.invalid' }, addEventListener: (name: string, fn: any) => { if (name === 'fetch') handler = fn; } }, fetch, caches: { match } });
      handler!({ request: { url: 'https://synthetic.invalid/api/autocadastro122/form', method: 'GET', mode: 'navigate' }, respondWith });
      expect(respondWith).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled(); expect(match).not.toHaveBeenCalled();
    }
    const http = fs.readFileSync(new URL('./autocadastro122Http.ts', import.meta.url), 'utf8');
    expect(http.indexOf("app.use('/api/autocadastro122/form'")).toBeLessThan(http.indexOf('const isolated = express.Router()'));
    expect(http).toContain('allowBatching: false'); expect(http).toContain('limit: 8192'); expect(http).toContain("script-src 'nonce-${nonce}'");
    expect(http).not.toMatch(/from ['"].*(?:_core\/context|vite|sdk|App|main)/);
  });
});
