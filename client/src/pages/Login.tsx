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

// Ownership143: login — somente apresentação; autenticação própria preservada.
import { useTheme } from "@/contexts/ThemeContext";
import "./loginVisual143.css";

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
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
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
    <div className="cp-public143 cp-login143" data-login-theme143={theme}>

      {/* ── LADO ESQUERDO ─────────────────────────────────────────────────── */}
      <aside className="cp-login-brand-panel143">
        {/* Logo */}
        <div>
          <a href="/" className="cp-login-brand-link143" aria-label={t('login.backToHome')}>
            <span className="cp-login-logo143"><img
              src="https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp"
              alt="CobraPro"
              width={2048}
              height={1143}
            /></span>
            <span className="cp-login-version143">2.0</span>
          </a>
        </div>

        {/* Conteúdo central */}
        <div className="cp-login-hero143">
          <h2 className="cp-login-hero-title143">
            {t('login.heroTitle')}<br />
            <span>{t('login.heroHighlight')}</span>
          </h2>
          <p className="cp-login-hero-description143">
            {t('login.heroSubtitle')}
          </p>

          {/* Stats grid */}
          <div className="cp-login-stats143">
            {[
              { icon: <Infinity className="w-5 h-5 text-green-400" />, value: "∞", label: t('login.activeClients') },
              { icon: <BarChart3 className="w-5 h-5 text-green-400" />, value: "12+", label: t('login.availableModules') },
              { icon: <Clock className="w-5 h-5 text-green-400" />, title: t('login.realTime'), label: t('login.reports') },
              { icon: <Zap className="w-5 h-5 text-green-400" />, title: t('login.automatic'), label: t('login.cronJobs') },
            ].map((item, i) => (
              <div
                key={i}
                className="cp-login-stat143"
              >
                <span className="cp-login-stat-icon143" aria-hidden="true">{item.icon}</span>
                {item.value ? (
                  <>
                    <div className="cp-login-stat-value143">{item.value}</div>
                    <div className="cp-login-stat-label143">{item.label}</div>
                  </>
                ) : (
                  <>
                    <div className="cp-login-stat-title143">{item.title}</div>
                    <div className="cp-login-stat-label143">{item.label}</div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="cp-login-copyright143">
          {t('login.copyright')}
        </div>

      </aside>

      {/* ── LADO DIREITO ──────────────────────────────────────────────────── */}
      <main className="cp-login-main143">
        <div className="cp-login-content143">

          {/* Logo mobile */}
          <div className="cp-login-mobile-brand143">
            <a href="/" className="cp-login-brand-link143" aria-label={t('login.backToHome')}>
              <span className="cp-login-logo143"><img
                src="https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp"
                alt="CobraPro"
                width={2048}
                height={1143}
              /></span>
              <span className="cp-login-version143">2.0</span>
            </a>
          </div>

          <div className="cp-login-card143">
            <h1 id="cp-login-title143" className="cp-login-title143">{t('login.enterPlatform')}</h1>
            <p className="cp-login-description143">
              {t('login.useCredentials109', { defaultValue: 'Use seu e-mail e sua senha de acesso' })}
            </p>

            {tipoObservacao ? (
              <div className="cp-login-observation143">
                <ObservacaoDisponibilidade109 tipo={tipoObservacao} compacta />
                <p role="status" className="cp-login-status143">
                  {observacaoLogin === "resultado"
                    ? t('login.resultadoNaoConfirmado109', { defaultValue: LOGIN_UNAVAILABLE_MESSAGE })
                    : error
                      ? t('login.sessaoNaoConfirmada109', { defaultValue: 'Não foi possível confirmar sua sessão. Isso não confirma que sua conta foi excluída ou que o acesso terminou. Reconsultar a sessão apenas verifica o acesso; não repete a tentativa de login.' })
                      : t('login.esperaSessao109', { defaultValue: 'Ainda verificando a sessão. A demora não confirma falha nem encerramento do acesso; aguarde o resultado da verificação.' })}
                </p>
                {(observacaoLogin === "resultado" || error) && (
                  <Button type="button" variant="outline" onClick={refresh} disabled={loading || submitting} className="cp-login-refresh143">
                    {t('login.reconsultarSessao109', { defaultValue: 'Reconsultar sessão (somente leitura)' })}
                  </Button>
                )}
              </div>
            ) : <ObservacaoConsultas109 />}
            {observacaoLogin === "credenciais" && (
              <p role="status" className="cp-login-status143">
                {t('login.conferirCredenciais109', { defaultValue: 'Confira o e-mail e a senha; se necessário, use “Esqueceu a senha?”. Esta resposta não confirma que a conta não existe ou foi perdida.' })}
              </p>
            )}
            {observacaoLogin === "endereco" && (
              <p role="status" className="cp-login-status143">
                {t('login.conferirEndereco109', { defaultValue: 'Esta resposta não confirma bloqueio da conta. Confira se está no endereço oficial https://cobrapro.online.' })}
              </p>
            )}

            <form onSubmit={handleSubmit} className="cp-login-form143" aria-labelledby="cp-login-title143" aria-busy={submitting}>
              {/* Email */}
              <div>
                <Label htmlFor="cp-login-email143" className="cp-login-label143">{t('login.emailLabel')}</Label>
                <div className="cp-login-field143">
                  <Mail className="cp-login-field-icon143" aria-hidden="true" />
                  <Input
                    id="cp-login-email143"
                    name="email"
                    autoComplete="username"
                    type="email"
                    placeholder="seu@email.com"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    required
                    className="cp-login-input143"
                  />
                </div>
              </div>

              {/* Senha */}
              <div>
                <div className="cp-login-password-header143">
                  <Label htmlFor="cp-login-password143" className="cp-login-label143">{t('login.passwordLabel')}</Label>
                  <a
                    href="/recuperar-senha"
                    className="cp-login-forgot143"
                  >
                    {t('login.forgotPassword')}
                  </a>
                </div>
                <div className="cp-login-field143">
                  <Lock className="cp-login-field-icon143" aria-hidden="true" />
                  <Input
                    id="cp-login-password143"
                    name="password"
                    autoComplete="current-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    required
                    className="cp-login-input143 cp-login-password143"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="cp-login-password-toggle143"
                    aria-controls="cp-login-password143"
                    aria-pressed={showPassword}
                    aria-label={i18n.language.toLowerCase().startsWith('es')
                      ? (showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña')
                      : (showPassword ? 'Ocultar senha' : 'Mostrar senha')}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              {/* Botão */}
              <Button
                type="submit"
                disabled={submitting}
                className="cp-login-submit143"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="cp-login-spinner143" aria-hidden="true" />
                    {t('login.signingIn')}
                  </span>
                ) : (
                  t('login.signIn')
                )}
              </Button>
            </form>

            {/* Info box */}
            <div className="cp-login-info143">
              <p>
                {t('login.credentialsInfo109', { defaultValue: 'Se recebeu credenciais por e-mail, confira também a caixa de spam. Se não lembrar a senha, use “Esqueceu a senha?”.' })}
              </p>
            </div>

            {/* Voltar */}
            <div className="cp-login-back143">
              <a href="/" className="cp-login-home-link143">
                {t('login.backToHome')}
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
