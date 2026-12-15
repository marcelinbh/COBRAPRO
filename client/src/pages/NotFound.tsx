import "./auxiliarVisual143.css";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home } from "lucide-react";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";

export default function NotFound() {
  const { i18n } = useTranslation();
  const es143 = i18n.language.toLowerCase().startsWith("es");
  const [, setLocation] = useLocation();

  const handleGoHome = () => {
    setLocation("/");
  };

  return (
    <div className="cp-public143 cp-auxiliar143 cp-notfound143 min-h-screen w-full flex items-center justify-center">
      <Card className="cp-auxiliar143-card w-full max-w-lg mx-4 shadow-lg">
        <CardContent className="pt-8 pb-8 text-center">
          <div className="flex flex-col items-center gap-2 mb-6">
            <div className="cp-auxiliar143-logo-wrap">
              <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp" alt="CobraPro" className="cp-auxiliar143-logo" width="150" height="44" />
            </div>
            <span className="text-xs font-semibold tracking-wide">2.0</span>
          </div>
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="cp-auxiliar143-icon-halo absolute inset-0 rounded-full animate-pulse" />
              <AlertCircle className="relative h-16 w-16 cp-auxiliar143-icon" />
            </div>
          </div>

          <h1 className="text-4xl font-bold mb-2">404</h1>

          <h2 className="text-xl font-semibold mb-4">
            {es143 ? "Página no encontrada" : "Página não encontrada"}
          </h2>

          <p className="cp-auxiliar143-copy mb-8 leading-relaxed">
            {es143 ? "La página que busca no existe." : "A página que você procura não existe."}
            <br />
            {es143 ? "Puede haber sido movida o eliminada." : "Ela pode ter sido movida ou removida."}
          </p>

          <div
            id="not-found-button-group"
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <Button
              onClick={handleGoHome}
              className="cp-auxiliar143-primary px-6 py-2.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
            >
              <Home className="w-4 h-4 mr-2" />
              {es143 ? "Ir al inicio" : "Ir para o início"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
