import { useTranslation } from 'react-i18next';
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ObservacaoConsultas109, ObservacaoDisponibilidade109 } from "@/components/ObservacaoDisponibilidade109";
import { PRAZO_OBSERVACAO109_MS } from "@/lib/observacoesDisponibilidade109";
import { toast } from "sonner";
import { Eye, EyeOff, Lock, Mail, Infinity, Clock, Zap, BarChart3 } from "lucide-react";

const LOGIN_TIMEOUT_MS = 15_000;
const LOGIN_UNAVAILABLE_MESSAGE = "Não foi possível confirmar o resultado da tentativa de acesso. Isso não confirma que a conta não existe ou foi perdida. Verifique o estado da sessão; este aviso não orienta reenviar as credenciais.";

/** Deadline inclui o corpo; abort sozinho não garante que uma Promise trave menos. */
async function requestLogin(email: string, password: string) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(LOGIN_UNAVAILABLE_MESSAGE));
      controller.abort();
    }, LOGIN_TIMEOUT_MS);
  });
  try {
    return await Promise.race([
      (async () => {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
          credentials: "include",
          signal: controller.signal,
        });
        if (controller.signal.aborted) throw new Error(LOGIN_UNAVAILABLE_MESSAGE);
        const data: unknown = await res.json();
        return { res, data };
      })(),
      deadline,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function isLoginSuccess(data: unknown): boolean {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  const payload = data as Record<string, unknown>;
  if (payload.success !== true || !payload.user || typeof payload.user !== "object" || Array.isArray(payload.user)) return false;
  const user = payload.user as Record<string, unknown>;
  return typeof user.id === "number" && Number.isSafeInteger(user.id) && user.id > 0
    && (user.name === null || typeof user.name === "string")
    && typeof user.email === "string" && user.email.length > 0
    && (user.role === "admin" || user.role === "user");
}

export default function Login() {
  const { t } = useTranslation();
  const { isAuthenticated, loading, error, refresh } = useAuth();
  const [, setLocation] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  const [observacaoLogin, setObservacaoLogin] = useState<"resultado" | "credenciais" | "endereco" | null>(null);
  const [esperaSessao, setEsperaSessao] = useState(false);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      setLocation("/dashboard");
    }
  }, [loading, isAuthenticated, setLocation]);

  useEffect(() => {
    setEsperaSessao(false);
    if (!loading) return;
    const timer = setTimeout(() => setEsperaSessao(true), PRAZO_OBSERVACAO109_MS);
    return () => clearTimeout(timer);
  }, [loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setObservacaoLogin(null);
    try {
      const { res, data } = await requestLogin(form.email, form.password);
      if (!res.ok) {
        const error = data && typeof data === "object" && !Array.isArray(data)
          ? (data as Record<string, unknown>).error : undefined;
        toast.error([400, 401, 403, 429].includes(res.status) && typeof error === "string" && error.length > 0
          ? error : LOGIN_UNAVAILABLE_MESSAGE);
        setObservacaoLogin([400, 401, 403, 429].includes(res.status) && typeof error === "string" && error.length > 0
          ? (res.status === 400 || res.status === 401 ? "credenciais" : res.status === 403 ? "endereco" : null)
          : "resultado");
        return;
      }
      if (res.status !== 200 || !isLoginSuccess(data)) {
        toast.error(LOGIN_UNAVAILABLE_MESSAGE);
        setObservacaoLogin("resultado");
        return;
      }

      toast.success(t('toast_success.bemvindo_de_volta'));
      window.location.href = "/dashboard";
    } catch {
      toast.error(LOGIN_UNAVAILABLE_MESSAGE);
      setObservacaoLogin("resultado");
    } finally {
      setSubmitting(false);
    }
  };

  const tipoObservacao = observacaoLogin === "resultado" ? "consulta"
    : error ? "sessao" : loading && esperaSessao ? "espera" : null;

  return (
    <div className="min-h-screen flex bg-[#0A0A0A]">

      {/* ── LADO ESQUERDO ─────────────────────────────────────────────────── */}
      <div
        className="hidden md:flex flex-col justify-between w-1/2 p-12 relative overflow-hidden"
        style={{
          background: "radial-gradient(ellipse at 20% 50%, #0d2b1a 0%, #050f0a 60%, #000 100%)",
        }}
      >
        {/* Logo */}
        <div>
          <a href="/" className="inline-block">
            <img
              src="https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp"
              alt="CobraPro"
              className="h-10 w-auto object-contain"
            />
          </a>
        </div>

        {/* Conteúdo central */}
        <div>
          <h1 className="text-4xl font-black text-white leading-tight mb-3">
            {t('login.heroTitle')}<br />
            <span className="text-green-400">{t('login.heroHighlight')}</span>
          </h1>
          <p className="text-white/50 text-base mb-10">
            {t('login.heroSubtitle')}
          </p>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: <Infinity className="w-5 h-5 text-green-400" />, value: "∞", label: t('login.activeClients') },
              { icon: <BarChart3 className="w-5 h-5 text-green-400" />, value: "12+", label: t('login.availableModules') },
              { icon: <Clock className="w-5 h-5 text-green-400" />, title: t('login.realTime'), label: t('login.reports') },
              { icon: <Zap className="w-5 h-5 text-green-400" />, title: t('login.automatic'), label: t('login.cronJobs') },
            ].map((item, i) => (
              <div
                key={i}
                className="bg-white/[0.04] border border-white/[0.06] rounded-xl p-4 hover:border-green-500/20 transition-colors"
              >
                {item.value ? (
                  <>
                    <div className="text-green-400 font-black text-xl mb-0.5">{item.value}</div>
                    <div className="text-white/40 text-xs">{item.label}</div>
                  </>
                ) : (
                  <>
                    <div className="text-green-400 font-black text-base mb-0.5">{item.title}</div>
                    <div className="text-white/40 text-xs">{item.label}</div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="text-white/20 text-xs">
          {t('login.copyright')}
        </div>

        {/* Decoração de fundo */}
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-green-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 -right-10 w-40 h-40 bg-green-500/5 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* ── LADO DIREITO ──────────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-8 bg-[#0f0f0f]">
        <div className="w-full max-w-md">

          {/* Logo mobile */}
          <div className="md:hidden mb-8 text-center">
            <a href="/">
              <img
                src="https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp"
                alt="CobraPro"
                className="h-10 w-auto object-contain mx-auto"
              />
            </a>
          </div>

          <div className="bg-[#161616] border border-white/8 rounded-2xl p-8 shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-1">{t('login.enterPlatform')}</h2>
            <p className="text-white/40 text-sm mb-7">
              {t('login.useCredentials109', { defaultValue: 'Use seu e-mail e sua senha de acesso' })}
            </p>

            {tipoObservacao ? (
              <div>
                <ObservacaoDisponibilidade109 tipo={tipoObservacao} compacta />
                <p role="status" className="text-white/60 text-sm mb-3">
                  {observacaoLogin === "resultado"
                    ? t('login.resultadoNaoConfirmado109', { defaultValue: LOGIN_UNAVAILABLE_MESSAGE })
                    : error
                      ? t('login.sessaoNaoConfirmada109', { defaultValue: 'Não foi possível confirmar sua sessão. Isso não confirma que sua conta foi excluída ou que o acesso terminou. Reconsultar a sessão apenas verifica o acesso; não repete a tentativa de login.' })
                      : t('login.esperaSessao109', { defaultValue: 'Ainda verificando a sessão. A demora não confirma falha nem encerramento do acesso; aguarde o resultado da verificação.' })}
                </p>
                {(observacaoLogin === "resultado" || error) && (
                  <Button type="button" variant="outline" onClick={refresh} disabled={loading || submitting} className="mb-4">
                    {t('login.reconsultarSessao109', { defaultValue: 'Reconsultar sessão (somente leitura)' })}
                  </Button>
                )}
              </div>
            ) : <ObservacaoConsultas109 />}
            {observacaoLogin === "credenciais" && (
              <p role="status" className="text-white/60 text-sm mb-4">
                {t('login.conferirCredenciais109', { defaultValue: 'Confira o e-mail e a senha; se necessário, use “Esqueceu a senha?”. Esta resposta não confirma que a conta não existe ou foi perdida.' })}
              </p>
            )}
            {observacaoLogin === "endereco" && (
              <p role="status" className="text-white/60 text-sm mb-4">
                {t('login.conferirEndereco109', { defaultValue: 'Esta resposta não confirma bloqueio da conta. Confira se está no endereço oficial https://cobrapro.online.' })}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div>
                <Label className="text-white/60 text-sm mb-1.5 block">{t('login.emailLabel')}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <Input
                    type="email"
                    placeholder="seu@email.com"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    required
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/20 focus:border-green-500/50 pl-10 h-12"
                  />
                </div>
              </div>

              {/* Senha */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label className="text-white/60 text-sm">{t('login.passwordLabel')}</Label>
                  <a
                    href="/recuperar-senha"
                    className="text-green-400 text-xs hover:text-green-300 transition-colors"
                  >
                    {t('login.forgotPassword')}
                  </a>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    required
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/20 focus:border-green-500/50 pl-10 pr-10 h-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Botão */}
              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-green-500 hover:bg-green-400 text-black font-bold text-base h-12 rounded-xl mt-2 transition-all hover:scale-[1.01]"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    {t('login.signingIn')}
                  </span>
                ) : (
                  t('login.signIn')
                )}
              </Button>
            </form>

            {/* Info box */}
            <div className="mt-5 bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 text-center">
              <p className="text-white/30 text-xs leading-relaxed">
                {t('login.credentialsInfo109', { defaultValue: 'Se recebeu credenciais por e-mail, confira também a caixa de spam. Se não lembrar a senha, use “Esqueceu a senha?”.' })}
              </p>
            </div>

            {/* Voltar */}
            <div className="mt-5 text-center">
              <a href="/" className="text-white/20 hover:text-white/50 text-sm transition-colors">
                {t('login.backToHome')}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
