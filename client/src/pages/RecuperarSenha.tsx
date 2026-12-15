import { useTranslation } from 'react-i18next';
import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Mail, CheckCircle2, AlertCircle } from "lucide-react";
import "./recuperarVisual143.css";

// Ownership143: recuperar — somente apresentação pública; contrato de autenticação intacto.
const textosRecuperar143 = {
  pt: {
    title: "Recuperar senha",
    instructions: "Informe seu e-mail cadastrado e enviaremos as instruções para redefinir sua senha.",
    email: "E-mail",
    sent: "E-mail enviado!",
    successStart: "Se o e-mail",
    successEnd: "estiver cadastrado, você receberá as instruções para redefinir sua senha em breve.",
    spam: "Verifique também a pasta de spam ou lixo eletrônico.",
    back: "Voltar ao login",
    sending: "Enviando...",
  },
  es: {
    title: "Recuperar contraseña",
    instructions: "Introduzca su correo registrado y le enviaremos las instrucciones para restablecer su contraseña.",
    email: "Correo electrónico",
    sent: "¡Correo enviado!",
    successStart: "Si el correo",
    successEnd: "está registrado, recibirá las instrucciones para restablecer su contraseña en breve.",
    spam: "Revise también la carpeta de spam o correo no deseado.",
    back: "Volver al inicio de sesión",
    sending: "Enviando...",
  },
};

export default function RecuperarSenha() {
  const { t, i18n } = useTranslation();
  const espanhol143 = (i18n.resolvedLanguage || i18n.language || "pt-BR").toLowerCase().startsWith("es");
  const textos143 = textosRecuperar143[espanhol143 ? "es" : "pt"];
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccess(true);
      } else {
        setError(data.error ?? t('recoverPassword.errorRecoverPassword'));
      }
    } catch {
      setError(t('recoverPassword.connectionError'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="cp-public143 cp-recuperar143" lang={espanhol143 ? "es" : "pt-BR"}>
      <div className="cp-recuperar143-layout">
        <header className="cp-recuperar143-brand">
          <span className="cp-recuperar143-logo">
            <img
              src="https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp"
              alt="CobraPro"
              decoding="async"
            />
          </span>
          <span className="cp-recuperar143-version">2.0</span>
          <p>{t('recoverPassword.managementSystem')}</p>
        </header>

        <p className="cp-recuperar143-sr" role="status" aria-live="polite" aria-atomic="true">
          {loading ? textos143.sending : success ? textos143.sent : ""}
        </p>
        <section className="cp-recuperar143-card" aria-labelledby="recuperar-title143" aria-busy={loading}>
          {success ? (
            <div className="cp-recuperar143-success">
              <div className="cp-recuperar143-success-icon">
                <CheckCircle2 aria-hidden="true" />
              </div>
              <h1 id="recuperar-title143">{textos143.sent}</h1>
              <p className="cp-recuperar143-description">
                {textos143.successStart} <strong>{email}</strong> {textos143.successEnd}
              </p>
              <p className="cp-recuperar143-note">{textos143.spam}</p>
              <Button
                onClick={() => setLocation("/login")}
                className="cp-recuperar143-primary"
              >
                {textos143.back}
              </Button>
            </div>
          ) : (
            <>
              <div className="cp-recuperar143-intro">
                <h1 id="recuperar-title143">{textos143.title}</h1>
                <p id="recuperar-help143" className="cp-recuperar143-description">
                  {textos143.instructions}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="cp-recuperar143-form">
                <div>
                  <Label htmlFor="email" className="cp-recuperar143-label">
                    {textos143.email}
                  </Label>
                  <div className="cp-recuperar143-field">
                    <Mail className="cp-recuperar143-mail" aria-hidden="true" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="seu@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      name="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      inputMode="email"
                      aria-invalid={!!error}
                      aria-describedby={error ? "recuperar-help143 recuperar-error143" : "recuperar-help143"}
                      className="cp-recuperar143-input"
                    />
                  </div>
                </div>

                {error && (
                  <div id="recuperar-error143" role="alert" className="cp-recuperar143-error">
                    <AlertCircle aria-hidden="true" />
                    <p>{error}</p>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading || !email}
                  className="cp-recuperar143-primary"
                >
                  {loading ? textos143.sending : t('recoverPassword.sendInstructions')}
                </Button>
              </form>

              <div className="cp-recuperar143-back-wrap">
                <button
                  onClick={() => setLocation("/login")}
                  className="cp-recuperar143-back"
                  type="button"
                >
                  <ArrowLeft aria-hidden="true" />
                  {textos143.back}
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
