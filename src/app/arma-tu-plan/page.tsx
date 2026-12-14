import Link from "next/link";
import type { Metadata } from "next";
import { Configurator } from "@/components/Configurator";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = {
  title: "Arma tu plan de hosting — paga solo por lo que usas | Geniorama",
  description:
    "Responde 5 preguntas y arma tu hosting a la medida: disco, tráfico, correos y soporte. Ves el precio en pesos mientras armas.",
  alternates: { canonical: "/arma-tu-plan" },
  // En validación: fuera de Google hasta decidir si se lanza.
  robots: { index: false, follow: false },
};

export default function ArmaTuPlanPage() {
  return (
    <div className="lp">
      <header className="lp-bar">
        <div className="container-page lp-bar-inner">
          <Link href="/" aria-label="Geniorama" className="inline-flex items-center">
            <Logo width={132} height={21} idSuffix="cfg" />
            <span className="lp-bar-tag">Hosting</span>
          </Link>
          <span className="lp-bar-note">Precios en pesos · sin permanencia</span>
        </div>
      </header>

      <main>
        <section className="lp-hero cfg-hero">
          <div className="container-page">
            <span className="eyebrow">
              <span className="eyebrow-dot" />
              Hosting a la medida
            </span>
            <h1 className="lp-title">
              Arma tu plan.
              <br />
              <span className="text-pink">Paga solo lo que usas.</span>
            </h1>
            <p className="lp-subtitle">
              Cuéntanos qué vas a montar y te armamos el plan. Ajusta lo que quieras y mira el precio
              al instante.
            </p>
            <Configurator />
          </div>
        </section>
      </main>

      <footer className="lp-foot">
        <div className="container-page lp-foot-inner">
          <span>© Geniorama · Hosting en Colombia</span>
          <nav className="lp-foot-links" aria-label="Legal">
            <Link href="/privacidad">Privacidad</Link>
            <Link href="/terminos">Términos</Link>
            <a href="mailto:soporte@geniorama.co">soporte@geniorama.co</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
