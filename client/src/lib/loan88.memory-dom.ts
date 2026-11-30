/** PREPARADO88 — NÃO EXECUTADO. Host mínimo de DOM em memória para ReactDOM19.
 * Não substitui React/reconciler/TanStack, não é navegador/DOM conformance e não
 * implementa layout, eventos de usuário ou storage. Suporta somente p/text/div.
 * Não deve ser usado para autorizar testes fullApp, formulários ou financeiro.
 */
export class MemoryNode88 {
  parentNode: MemoryNode88 | null = null;
  childNodes: MemoryNode88[] = [];
  attributes = new Map<string, string>();
  style = { setProperty() {}, removeProperty() {} };
  namespaceURI = 'http://www.w3.org/1999/xhtml';
  private value = '';
  constructor(public nodeType: number, public nodeName: string, public ownerDocument: any) {}
  get tagName() { return this.nodeName; }
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild(): MemoryNode88 | null { return this.childNodes.at(-1) ?? null; }
  get nextSibling(): MemoryNode88 | null { const siblings = this.parentNode?.childNodes; return siblings ? siblings[siblings.indexOf(this) + 1] ?? null : null; }
  get previousSibling(): MemoryNode88 | null { const siblings = this.parentNode?.childNodes; return siblings ? siblings[siblings.indexOf(this) - 1] ?? null : null; }
  get textContent(): string { return this.nodeType === 3 ? this.value : this.value + this.childNodes.map(n => n.textContent).join(''); }
  set textContent(v: string) { this.childNodes.forEach(n => { n.parentNode = null; }); this.childNodes = []; this.value = String(v ?? ''); }
  get nodeValue() { return this.value; }
  set nodeValue(v: string) { this.value = String(v); }
  appendChild(n: MemoryNode88) { if (n.parentNode) n.parentNode.removeChild(n); this.childNodes.push(n); n.parentNode = this; return n; }
  insertBefore(n: MemoryNode88, before: MemoryNode88) { if (n.parentNode) n.parentNode.removeChild(n); const index = this.childNodes.indexOf(before); if (index < 0) throw Error('Host88: referência ausente'); this.childNodes.splice(index, 0, n); n.parentNode = this; return n; }
  removeChild(n: MemoryNode88) { const index = this.childNodes.indexOf(n); if (index < 0) throw Error('Host88: remoção ausente'); this.childNodes.splice(index, 1); n.parentNode = null; return n; }
  setAttribute(k: string, v: string) { this.attributes.set(k, String(v)); }
  removeAttribute(k: string) { this.attributes.delete(k); }
  getAttribute(k: string) { return this.attributes.get(k) ?? null; }
  hasAttribute(k: string) { return this.attributes.has(k); }
  addEventListener() {}
  removeEventListener() {}
  contains(n: MemoryNode88 | null): boolean { return n === this || this.childNodes.some(c => c.contains(n)); }
}
export function memoryDom88() {
  const document: any = new MemoryNode88(9, '#document', null);
  document.createElement = (name: string) => new MemoryNode88(1, name.toUpperCase(), document);
  document.createElementNS = (ns: string, name: string) => { const n = document.createElement(name); n.namespaceURI = ns; return n; };
  document.createTextNode = (value: string) => { const n = new MemoryNode88(3, '#text', document); n.nodeValue = value; return n; };
  document.documentElement = document.createElement('html'); document.body = document.createElement('body');
  document.documentElement.appendChild(document.body); document.activeElement = document.body;
  document.getSelection = () => null;
  const window: any = { document, HTMLIFrameElement: class {}, HTMLElement: MemoryNode88,
    addEventListener() {}, removeEventListener() {}, getSelection: () => null, event: undefined };
  document.defaultView = window;
  const container = document.createElement('div'); document.body.appendChild(container);
  return { window, document, container };
}
