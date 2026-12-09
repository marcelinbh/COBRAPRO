import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import { randomBytes } from 'node:crypto';
import { initTRPC } from '@trpc/server';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { publicContext122, publicSubmit122 } from '../shared/autocadastro122';
import { client122, fixedInput122, ingresso122, publico122 } from './services/autocadastro122Rpc';

const t122 = initTRPC.context<Record<string, never>>().create({
  errorFormatter({ shape }) {
    return { message: 'Autocadastro indisponível. Confira o link ou tente o mesmo pedido mais tarde.', code: shape.code, data: { code: shape.data.code, httpStatus: shape.data.httpStatus } };
  },
});
// No imports from auth/context, App, Vite, main, telemetry, images, analytics or fonts.
export const publicAutocadastro122Router = t122.router({
  contexto: t122.procedure.input(fixedInput122(publicContext122)).mutation(async ({ input }) =>
    publico122(await client122(), 'contexto', input.token)),
  submeter: t122.procedure.input(fixedInput122(publicSubmit122)).mutation(async ({ input }) =>
    publico122(await client122(), 'submeter', input.token, input.chave, input.payload)),
});

export function headers122(res: Response) {
  res.set({ 'Cache-Control': 'no-store, max-age=0', 'Pragma': 'no-cache', 'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Cross-Origin-Resource-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" });
}
const fail122 = (res: Response, status: number) => res.status(status).json({ error: 'AUTOCADASTRO_INDISPONIVEL' });
export async function guard122(req: Request, res: Response, next: NextFunction) {
  headers122(res);
  // All rejected paths terminate here; never fall through to the SPA or general tRPC.
  if (req.method !== 'POST' || !['/contexto', '/submeter'].includes(req.url) || req.originalUrl.includes('?')
    || !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'] ?? '')
    || (req.headers['content-encoding'] && req.headers['content-encoding'] !== 'identity')
    || ['cross-site', 'same-site'].includes(String(req.headers['sec-fetch-site'] ?? ''))) return void fail122(res, 400);
  const length = req.headers['content-length'];
  if (length && (!/^\d+$/.test(length) || Number(length) > 8192)) return void fail122(res, 413);
  if (req.headers.origin) {
    try { if (new URL(req.headers.origin).host !== req.headers.host) return void fail122(res, 403); }
    catch { return void fail122(res, 403); }
  }
  try {
    // Autocommit RPC, BEFORE even express.json. Invalid JSON/domain inputs still consume ingress.
    if (!(await ingresso122(await client122()))) return void fail122(res, 429);
    next();
  } catch { fail122(res, 503); }
}

export function html122(nonce: string) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Solicitar cadastro — CobraPro</title>
<script nonce="${nonce}">'use strict';(()=>{let token='';try{const h=location.hash;history.replaceState(null,'','/api/autocadastro122/form');const m=/^#t=([A-Za-z0-9_-]{42}[AEIMQUYcgkosw048])$/.exec(h);if(m)token=m[1];}catch{token='';}
window.addEventListener('DOMContentLoaded',()=>{const form=document.getElementById('cadastro');const note=document.getElementById('aviso');const send=document.getElementById('enviar');const check=document.getElementById('conferir');const retry=document.getElementById('repetir');let intent=null;let busy=false;let ready=false;let received=false;
const text=s=>{note.textContent=s;};
function controls(){send.disabled=busy||!ready||!!intent||received;check.disabled=busy||!token||received;retry.hidden=!intent||received;retry.disabled=busy;for(const field of form.querySelectorAll('input'))field.disabled=busy||!!intent||received;}
async function rpc(path,input){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);try{const response=await fetch('/api/autocadastro122/'+path,{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:controller.signal});if(!response.ok)throw 0;const out=await response.json();const value=out&&out.result&&out.result.data;if(!value||!['ready','received','unavailable','limited','invalid','conflict'].includes(value.status))throw 0;return value.status;}finally{clearTimeout(timer);}}
async function context(){if(busy||!token||received)return;busy=true;controls();try{ready=(await rpc('contexto',{token}))==='ready';text(ready?'Informe somente seu nome e contato. A empresa precisa aprovar o cadastro.':'Link indisponível ou limite temporário. Confira com a empresa ou tente mais tarde.');}catch{ready=false;text('Não foi possível conferir o link. Tente conferir novamente mais tarde.');}finally{busy=false;controls();}}
async function submit(){if(busy||!token||received)return;if(!intent){if(!ready||!form.reportValidity())return;const nome=document.getElementById('nome').value.trim();const telefone=document.getElementById('telefone').value.trim();const email=document.getElementById('email').value.trim();if(nome.length<2||/[\\u0000-\\u001f\\u007f-\\u009f]/u.test(nome+telefone+email)){text('Confira o nome e o contato.');return;}intent={token,chave:crypto.randomUUID(),payload:{nome,telefone,email}};}
busy=true;controls();try{const status=await rpc('submeter',intent);if(status==='received'){received=true;intent=null;token='';form.reset();text('Solicitação recebida. Aguarde a conferência da empresa. Nenhuma dívida ou conta de acesso foi criada.');}else{text(status==='conflict'?'Pedido em conflito. Não crie outra solicitação; procure a empresa.':'Pedido ainda sem confirmação. Preserve esta página e repita somente o mesmo envio mais tarde.');}}catch{text('Envio sem confirmação. Não altere o pedido nem crie outro. Use Repetir o mesmo envio.');}finally{busy=false;controls();}}
form.addEventListener('submit',event=>{event.preventDefault();void submit();});check.addEventListener('click',()=>void context());retry.addEventListener('click',()=>void submit());controls();if(token)void context();else text('Link ausente ou inválido. Solicite um novo link à empresa.');
});})();</script>
<style nonce="${nonce}">:root{font-family:system-ui,sans-serif;color:#172b25;background:#f3f6f5}*{box-sizing:border-box}body{margin:0;padding:24px}main{max-width:540px;margin:5vh auto;background:white;padding:28px;border:1px solid #cddbd5;border-radius:16px}h1{font-size:1.6rem}label{display:block;margin:18px 0 6px}input{width:100%;padding:12px;font:inherit;border:1px solid #889f95;border-radius:6px}button{font:inherit;padding:12px;margin-top:20px;border:1px solid #146b4c;border-radius:6px;background:#146b4c;color:white;cursor:pointer}button:disabled{opacity:.55;cursor:default}p{line-height:1.5}#aviso{border-left:3px solid #146b4c;padding-left:12px}button:focus-visible,input:focus-visible{outline:3px solid #d39227;outline-offset:3px}</style></head>
<body><main><p>CobraPro · Solicitação de cadastro</p><h1>Envie seus dados à empresa</h1><p>Não precisa de login. Envie apenas nome e contato. Não envie documentos, dados bancários ou PIX.</p><p id="aviso" role="status" aria-live="polite">Conferindo link...</p><button id="conferir" type="button">Conferir link</button><form id="cadastro" autocomplete="off"><label for="nome">Nome</label><input id="nome" name="nome" minlength="2" maxlength="255" required autocomplete="off"><label for="telefone">Telefone (opcional)</label><input id="telefone" name="telefone" type="tel" maxlength="20" pattern="[+0-9 ()-]{3,20}" autocomplete="off"><label for="email">E-mail (opcional)</label><input id="email" name="email" type="email" maxlength="320" autocomplete="off"><button id="enviar" type="submit" disabled>Enviar solicitação</button></form><button id="repetir" type="button" hidden>Repetir o mesmo envio</button><p>O envio fica pendente por até 30 dias e depende de aprovação da empresa. Não cria dívida, pagamento ou conta de acesso.</p><noscript>Ative JavaScript para usar este formulário.</noscript></main></body></html>`;
}

export function registerAutocadastro122Http(app: Express) {
  // /api/ is already excluded by the installed legacy worker. A first offline
  // navigation cannot be replaced with cached SPA HTML before fragment removal.
  app.use('/api/autocadastro122/form', (req, res) => {
    headers122(res);
    if (req.method !== 'GET' || req.originalUrl !== '/api/autocadastro122/form') return void fail122(res, 400);
    const nonce = randomBytes(24).toString('base64');
    res.set('Content-Security-Policy', `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; img-src 'none'; font-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; worker-src 'none'`);
    res.type('html').send(html122(nonce));
  });
  // Retired entry never redirects or falls through to the SPA with a fragment.
  app.use('/autocadastro', (_req, res) => { headers122(res); fail122(res, 400); });
  const isolated = express.Router();
  isolated.use(guard122);
  isolated.use(express.json({ limit: 8192, strict: true, inflate: false }));
  isolated.use((req, res, next) => {
    if (!req.body || Array.isArray(req.body) || typeof req.body !== 'object') return void fail122(res, 400);
    next();
  });
  isolated.use(createExpressMiddleware({ router: publicAutocadastro122Router, createContext: () => ({}), allowBatching: false,
    onError() { /* Never log input/error/cause, even in development. */ },
  }));
  isolated.use((_error: unknown, _req: Request, res: Response, _next: NextFunction) => { fail122(res, 400); });
  app.use('/api/autocadastro122', isolated);
}
