import { logoPermitida123 } from '../../../shared/contratoDocumento123';

/** Não lê perfil nem faz fetch no servidor. Falha de imagem é opcional e avisada. */
export async function carregarLogo123(options: {
  url: string | null; base: string | null; ownerId: number;
  vigente: () => boolean; avisar: (message: string) => void;
}): Promise<HTMLImageElement | null> {
  if (!options.url || !options.vigente()) return null;
  const allowed = logoPermitida123(options.url, options.base, options.ownerId);
  const warn = () => { if (options.vigente()) options.avisar('Logo omitida: origem, imagem ou carregamento não confirmado.'); };
  if (!allowed) { warn(); return null; }
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true; clearTimeout(timer); img.onload = null; img.onerror = null;
        if (ok && img.naturalWidth > 0 && img.naturalHeight > 0 && img.naturalWidth * img.naturalHeight <= 16000000) resolve(img);
        else { img.src = ''; reject(Error('Logo não confirmada.')); }
      };
      const timer = setTimeout(() => finish(false), 5000);
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => finish(true);
      img.onerror = () => finish(false);
      img.src = allowed;
    });
    return options.vigente() ? image : null;
  } catch { warn(); return null; }
}
