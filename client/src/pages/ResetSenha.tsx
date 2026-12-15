import { useTranslation } from 'react-i18next';
import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, CheckCircle2, AlertCircle, Lock } from "lucide-react";
import "./ResetSenha143.css";

// Ownership143: reset — apresentação pública exclusiva; contrato de reset preservado.
export default function ResetSenha() {
  const { i18n } = useTranslation();
  const es143 = i18n.language.toLowerCase().startsWith("es");
  const [, setLocation] = useLocation();
  const search = useSearch();
  const token = new URLSearchParams(search).get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setError("Link invalido ou expirado. Solicite um novo link de recuperacao.");
    }
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As senhas nao coincidem.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccess(true);
      } else {
        setError(data.error ?? "Erro ao redefinir senha.");
      }
    } catch {
      setError("Erro de conexao. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="cp-public143 cp-reset143">
      <div className="cp-reset143-shell">
        <header className="cp-reset143-brand">
          <img
            src="https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp"
            alt="CobraPro"
            className="cp-reset143-logo"
            width="180"
            height="44"
          />
          <span className="cp-reset143-version">2.0</span>
          <h1 className="sr-only">CobraPro</h1>
          <p className="cp-reset143-tagline">Sistema de Gestao de Cobranças</p>
        </header>

        <div className="cp-reset143-card">
          {success ? (
            <div className="text-center" role="status">
              <div className="flex justify-center mb-4">
                <div className="cp-reset143-success-icon">
                  <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
                </div>
              </div>
              <h2 className="cp-reset143-title mb-2">Senha redefinida!</h2>
              <p className="cp-reset143-description mb-6">
                Sua senha foi alterada com sucesso. Agora voce pode entrar com a nova senha.
              </p>
              <Button
                onClick={() => setLocation("/login")}
                className="cp-reset143-primary"
              >
                Ir para o login
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="cp-reset143-title mb-1">Criar nova senha</h2>
                <p className="cp-reset143-description">
                  Escolha uma nova senha segura para sua conta CobraPro.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="password" className="cp-reset143-label">
                    Nova senha
                  </Label>
                  <div className="relative mt-1">
                    <Lock className="cp-reset143-field-icon" aria-hidden="true" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Minimo 6 caracteres"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      className="cp-reset143-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={es143 ? (showPassword ? "Ocultar nueva contraseña" : "Mostrar nueva contraseña") : (showPassword ? "Ocultar nova senha" : "Mostrar nova senha")}
                      aria-pressed={showPassword}
                      aria-controls="password"
                      className="cp-reset143-visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="confirm" className="cp-reset143-label">
                    Confirmar nova senha
                  </Label>
                  <div className="relative mt-1">
                    <Lock className="cp-reset143-field-icon" aria-hidden="true" />
                    <Input
                      id="confirm"
                      type={showConfirm ? "text" : "password"}
                      placeholder="Repita a nova senha"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      required
                      autoComplete="new-password"
                      className="cp-reset143-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      aria-label={es143 ? (showConfirm ? "Ocultar confirmación de contraseña" : "Mostrar confirmación de contraseña") : (showConfirm ? "Ocultar confirmação de senha" : "Mostrar confirmação de senha")}
                      aria-pressed={showConfirm}
                      aria-controls="confirm"
                      className="cp-reset143-visibility"
                    >
                      {showConfirm ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                {password.length > 0 && (
                  <div className="space-y-1">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className={`cp-reset143-strength-track h-1 flex-1 rounded-full transition-colors ${
                            password.length >= i * 3
                              ? password.length >= 12
                                ? "bg-green-500"
                                : password.length >= 8
                                ? "bg-yellow-500"
                                : "bg-red-500"
                              : "bg-[#2d3748]"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="cp-reset143-strength-copy text-xs">
                      {password.length < 6
                        ? "Senha muito curta"
                        : password.length < 8
                        ? "Senha fraca"
                        : password.length < 12
                        ? "Senha razoavel"
                        : "Senha forte"}
                    </p>
                  </div>
                )}

                {error && (
                  <div className="cp-reset143-error" role="alert">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                    <p className="text-sm">{error}</p>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading || !password || !confirm || !token}
                  className="cp-reset143-primary mt-2"
                >
                  {loading ? "Salvando..." : "Salvar nova senha"}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <button
                  onClick={() => setLocation("/recuperar-senha")}
                  className="cp-reset143-recovery"
                >
                  Solicitar novo link de recuperacao
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
