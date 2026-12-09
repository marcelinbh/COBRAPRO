import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gerarPdfContrato } from './gerarPdfContrato';
import { carregarLogo123 } from './contratoLogo123';
import { logoPermitida123 } from '../../../shared/contratoDocumento123';

const pdf = vi.hoisted(() => ({ instances: [] as any[], onImage: null as null | (() => void) }));
vi.mock('jspdf', () => ({ default: class {
  page = 1; pages = 1; internal = { pageSize: { getWidth: () => 210, getHeight: () => 297 } };
  texts: { text: string; x: number; y: number; page: number }[] = [];
  lastAutoTable = { finalY: 270 }; save = vi.fn(); addImage = vi.fn(() => { pdf.onImage?.(); });
  constructor() { pdf.instances.push(this); }
  setFillColor() {} rect() {} setTextColor() {} setFontSize() {} setFont() {}
  text(text: string, x: number, y: number) { this.texts.push({ text, x, y, page: this.page }); }
  splitTextToSize(text: string) { return text.split('\n').flatMap(s => s.match(/.{1,65}/g) ?? ['']); }
  addPage() { this.page = ++this.pages; } getNumberOfPages() { return this.pages; } setPage(n: number) { this.page = n; }
} }));
vi.mock('jspdf-autotable', () => ({ default: vi.fn((doc: any, options: any) => {
  if (options.startY + 20 > 277) { doc.addPage(); doc.lastAutoTable = { finalY: 40 }; }
  else doc.lastAutoTable = { finalY: options.startY + 20 };
}) }));
const base = 'https://storage123.invalid/storage/v1/object/public/logos/';
const url = base + '41-logo-123.png';
const dados = () => ({ id: 1, clienteNome: 'DEVEDOR Á', clienteCpfCnpj: 'DEV-DOC', clienteTelefone: 'DEV-TEL', clienteEndereco: 'DEV-RUA',
  modalidade: 'mensal', valorPrincipal: '100.00', taxaJuros: '10', tipoTaxa: 'mensal', numeroParcelas: 1, valorParcela: '110.00', totalPagar: 110,
  dataInicio: '2026-11-01', dataVencimentoPrimeira: '2026-11-26', status: 'ativo', parcelas: [{ numero: 1, dataVencimento: '2026-11-26', valorParcela: '110.00', status: 'pendente', valorPago: '0.00' }],
  credor: { nomeEmpresa: 'CREDOR Ç', documento: 'CRED-DOC', telefone: 'CRED-TEL', endereco: 'CRED-RUA', logoUrl: null as string | null,
    pixKey: 'PIX-EXATO', tipoPix: null, nomeCobranca: 'Apelido cobrança' }, ownerId: 41, logoPublicBaseUrl: base });
function guards() { return { vigente: vi.fn(() => true), confirmarSessao: vi.fn(async () => true), avisar: vi.fn() }; }
class ImageOK {
  static made: ImageOK[] = []; onload: null | (() => void) = null; onerror: null | (() => void) = null;
  crossOrigin = ''; referrerPolicy = ''; naturalWidth = 100; naturalHeight = 50; value = '';
  constructor() { ImageOK.made.push(this); }
  set src(value: string) { this.value = value; if (value) queueMicrotask(() => this.onload?.()); }
  get src() { return this.value; }
}
beforeEach(() => { pdf.instances.length = 0; pdf.onImage = null; ImageOK.made.length = 0; vi.stubGlobal('Image', ImageOK); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('PDF123 — renderizador real, sem arquivo/rede', () => {
  it('separa credor/devedor, PIX literal sem inventar CPF e só salva após confirmação final', async () => {
    const g = guards(); let resolve!: (v: boolean) => void;
    g.confirmarSessao.mockImplementation(() => new Promise(r => { resolve = r; }));
    const work = gerarPdfContrato(dados(), g); await Promise.resolve(); await Promise.resolve();
    const doc = pdf.instances[0]; expect(doc.save).not.toHaveBeenCalled();
    resolve(true); expect(await work).toBe(true);
    const text = doc.texts.map((t: any) => t.text).join('\n');
    expect(text).toContain('DADOS DO CREDOR'); expect(text).toContain('DADOS DO CLIENTE / DEVEDOR');
    expect(text).toContain('Credor: CREDOR Ç'); expect(text).toContain('CPF/CNPJ: CRED-DOC');
    expect(text).toContain('Nome: DEVEDOR Á'); expect(text).toContain('CPF/CNPJ: DEV-DOC');
    expect(text).toContain('Chave PIX: PIX-EXATO'); expect(text).not.toContain('Chave PIX (cpf)');
    expect(text.indexOf('CRED-RUA')).toBeLessThan(text.indexOf('DADOS DO CLIENTE'));
    expect(doc.save).toHaveBeenCalledOnce(); expect(g.confirmarSessao).toHaveBeenCalledOnce();
  });
  it('nome/endereço/PIX longos quebram páginas sem sair da área útil; resumo preservado', async () => {
    const d = dados(); d.credor.endereco = 'Endereço longo com acentuação e espaços '.repeat(600);
    d.credor.pixKey = 'PIX-longo '.repeat(200);
    await gerarPdfContrato(d, guards()); const doc = pdf.instances[0];
    expect(doc.pages).toBeGreaterThan(2);
    expect(doc.texts.filter((t: any) => !t.text.startsWith('Sistema emissor')).every((t: any) => t.y <= 277 && t.y >= 14)).toBe(true);
    expect(doc.texts.some((t: any) => t.text === 'RESUMO FINANCEIRO')).toBe(true);
    const bodyStart = doc.texts.findIndex((t: any) => t.text === 'DADOS DO CREDOR');
    const positional = doc.texts.slice(bodyStart).filter((t: any) => !t.text.startsWith('Sistema emissor'));
    for (let i = 1; i < positional.length; i++) if (positional[i].page === positional[i - 1].page) expect(positional[i].y).toBeGreaterThanOrEqual(positional[i - 1].y);
  });
  it('ausências explícitas não atribuem credor à marca nem usam PIX como documento', async () => {
    const d = dados(); d.credor = Object.fromEntries(Object.keys(d.credor).map(k => [k, null])) as any;
    await gerarPdfContrato(d, guards()); const text = pdf.instances[0].texts.map((t: any) => t.text).join('\n');
    expect(text).toContain('Credor: não informado'); expect(text).not.toContain('Credor: CobraPro');
    expect(text).toContain('Chave PIX: Não informada');
  });
  it('revogação depois de addImage e confirmação final negativa impedem save', async () => {
    const d = dados(); d.credor.logoUrl = url; let current = true;
    const g = guards(); g.vigente.mockImplementation(() => current); pdf.onImage = () => { current = false; };
    expect(await gerarPdfContrato(d, g)).toBe(false); expect(pdf.instances[0].addImage).toHaveBeenCalledOnce(); expect(pdf.instances[0].save).not.toHaveBeenCalled();
    const other = guards(); other.confirmarSessao.mockResolvedValue(false);
    expect(await gerarPdfContrato(dados(), other)).toBe(false); expect(pdf.instances[1].save).not.toHaveBeenCalled();
  });
  it('revogação durante confirmação final impede save mesmo quando confirmação retorna true', async () => {
    const g = guards(); let current = true; g.vigente.mockImplementation(() => current);
    g.confirmarSessao.mockImplementation(async () => { current = false; return true; });
    expect(await gerarPdfContrato(dados(), g)).toBe(false); expect(pdf.instances[0].save).not.toHaveBeenCalled();
  });
});

describe('logo123 — política pura e carregador real', () => {
  it('aceita somente HTTPS/base storage/bucket/prefixo owner reais', () => {
    expect(logoPermitida123(url, base, 41)).toBe(url);
    for (const raw of [url.replace('https:', 'http:'), url.replace('storage123.invalid', 'terceiro.invalid'), url.replace('/logos/', '/outro/'),
      url.replace('41-logo', '42-logo'), url + '?x=1', url + '#x', 'data:image/png;base64,AA', base + '../41-logo-1.png', base + '41-logo-123.svg']) {
      expect(logoPermitida123(raw, base, 41)).toBeNull();
    }
    expect(logoPermitida123(url, null, 41)).toBeNull();
  });
  it('URL recusada não cria Image; permitida usa anonymous/no-referrer', async () => {
    const g = guards();
    expect(await carregarLogo123({ url: 'https://terceiro.invalid/logo.png', base, ownerId: 41, ...g })).toBeNull();
    expect(ImageOK.made).toHaveLength(0); expect(g.avisar).toHaveBeenCalledOnce();
    expect(await carregarLogo123({ url, base, ownerId: 41, ...g })).not.toBeNull();
    expect(ImageOK.made[0].crossOrigin).toBe('anonymous'); expect(ImageOK.made[0].referrerPolicy).toBe('no-referrer');
  });
  it('timeout/CORS/imagem inválida omitem logo com aviso e sem fallback', async () => {
    vi.useFakeTimers();
    class Slow extends ImageOK { set src(v: string) { this.value = v; } }
    vi.stubGlobal('Image', Slow); const g = guards();
    const work = carregarLogo123({ url, base, ownerId: 41, ...g });
    await vi.advanceTimersByTimeAsync(5001); expect(await work).toBeNull(); expect(g.avisar).toHaveBeenCalledOnce();
    vi.useRealTimers();
    class Broken extends ImageOK { set src(v: string) { if (v) queueMicrotask(() => this.onerror?.()); } }
    vi.stubGlobal('Image', Broken); expect(await carregarLogo123({ url, base, ownerId: 41, ...g })).toBeNull();
    class Invalid extends ImageOK { naturalWidth = 0; }
    vi.stubGlobal('Image', Invalid); expect(await carregarLogo123({ url, base, ownerId: 41, ...g })).toBeNull();
  });
});
