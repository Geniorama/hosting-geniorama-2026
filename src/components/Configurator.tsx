"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ADDON_PRICES,
  LIMITS,
  MAILBOX_OPTIONS,
  PROJECT_OPTIONS,
  TRAFFIC_OPTIONS,
  bestQuote,
  type ProjectType,
  type Requirements,
} from "@/lib/configurator";
import { formatCOP } from "@/lib/format";
import { trackConfiguratorStep, trackLead } from "@/lib/gtm";

type Billing = "monthly" | "annual";

const STEPS = ["Proyecto", "Visitas", "Correos", "Ajustes", "Soporte", "Listo"] as const;

const DIAL_CODES = ["+57", "+1", "+52", "+34", "+51", "+56", "+54", "+593", "+58", "+507"];

function readUtm(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const out: Record<string, string> = {};
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"]) {
    const v = params.get(key);
    if (v) out[key] = v;
  }
  if (document.referrer) out.referrer = document.referrer;
  return out;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Stepper({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="cfg-stepper">
      <span className="cfg-stepper-label">{label}</span>
      <div className="cfg-stepper-ctrl">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Menos ${label}`}>
          −
        </button>
        <output aria-live="polite">
          {value}
          {unit ? ` ${unit}` : ""}
        </output>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`Más ${label}`}>
          +
        </button>
      </div>
    </div>
  );
}

export function Configurator() {
  const [step, setStep] = useState(0);
  const [project, setProject] = useState<ProjectType | null>(null);
  const [trafficIdx, setTrafficIdx] = useState<number | null>(null);
  const [mailIdx, setMailIdx] = useState<number | null>(null);
  const [billing, setBilling] = useState<Billing>("annual");
  const [req, setReq] = useState<Requirements>({
    category: "web",
    diskGb: 1,
    bandwidthGb: 2,
    mailboxes: 3,
    databases: 1,
    domains: 1,
    dailyBackups: false,
    support: "ai",
  });

  const started = useRef(false);
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      trackConfiguratorStep("start");
    }
  }, []);

  const quote = useMemo(() => bestQuote(req), [req]);
  const set = (patch: Partial<Requirements>) => setReq((r) => ({ ...r, ...patch }));

  function go(next: number) {
    trackConfiguratorStep(STEPS[step].toLowerCase(), { next: STEPS[next]?.toLowerCase() });
    setStep(next);
  }

  function pickProject(id: ProjectType) {
    const opt = PROJECT_OPTIONS.find((o) => o.id === id)!;
    setProject(id);
    setReq((r) => ({ ...r, ...opt.defaults }));
    // Las respuestas siguientes parten de lo típico para este proyecto.
    setTrafficIdx(TRAFFIC_OPTIONS.findIndex((t) => t.bandwidthGb >= opt.defaults.bandwidthGb));
    setMailIdx(MAILBOX_OPTIONS.findIndex((m) => m.mailboxes >= opt.defaults.mailboxes));
    go(1);
  }

  const price = billing === "annual" ? quote.annual : quote.monthly;
  const priceSuffix = billing === "annual" ? "/ año" : "/ mes";
  const savings = quote.monthlyYear - quote.annual;

  return (
    <div className="cfg">
      <div className="cfg-main">
        <ol className="cfg-progress" aria-label="Pasos">
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? "is-current" : i < step ? "is-done" : ""}>
              <button type="button" onClick={() => i < step && setStep(i)} disabled={i > step}>
                <span className="cfg-progress-n">{i + 1}</span>
                <span className="cfg-progress-l">{s}</span>
              </button>
            </li>
          ))}
        </ol>

        {step === 0 && (
          <section className="cfg-step">
            <h2 className="cfg-q">¿Qué vas a montar?</h2>
            <p className="cfg-help">Elige lo que más se parezca. Después ajustas todo.</p>
            <div className="cfg-options">
              {PROJECT_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`cfg-option ${project === o.id ? "is-active" : ""}`}
                  onClick={() => pickProject(o.id)}
                >
                  <strong>{o.label}</strong>
                  <span>{o.hint}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="cfg-step">
            <h2 className="cfg-q">¿Cuántas visitas esperas al mes?</h2>
            <p className="cfg-help">Si no sabes, elige la opción marcada: es lo normal para tu proyecto.</p>
            <div className="cfg-options">
              {TRAFFIC_OPTIONS.map((t, i) => (
                <button
                  key={t.label}
                  type="button"
                  className={`cfg-option ${trafficIdx === i ? "is-active" : ""}`}
                  onClick={() => {
                    setTrafficIdx(i);
                    set({ bandwidthGb: t.bandwidthGb });
                    go(2);
                  }}
                >
                  <strong>{t.label}</strong>
                  <span>
                    {t.hint} · {t.bandwidthGb} GB de tráfico
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="cfg-step">
            <h2 className="cfg-q">¿Cuántas personas usarán correo con tu dominio?</h2>
            <p className="cfg-help">Por ejemplo: ventas@tuempresa.com, ana@tuempresa.com.</p>
            <div className="cfg-options cfg-options-grid">
              {MAILBOX_OPTIONS.map((m, i) => (
                <button
                  key={m.label}
                  type="button"
                  className={`cfg-option ${mailIdx === i ? "is-active" : ""}`}
                  onClick={() => {
                    setMailIdx(i);
                    set({ mailboxes: m.mailboxes });
                    go(3);
                  }}
                >
                  <strong>{m.label}</strong>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="cfg-step">
            <h2 className="cfg-q">Ajusta tu plan</h2>
            <p className="cfg-help">Ya lo dejamos listo para tu proyecto. Cambia lo que quieras y mira el precio.</p>

            <div className="cfg-slider">
              <label htmlFor="cfg-disk">
                Espacio en disco <strong>{req.diskGb} GB</strong>
              </label>
              <input
                id="cfg-disk"
                type="range"
                min={LIMITS.diskGb.min}
                max={LIMITS.diskGb.max}
                value={req.diskGb}
                onChange={(e) => set({ diskGb: Number(e.target.value) })}
              />
              <span className="cfg-note">
                Una web corporativa usa 1–3 GB. Una tienda con muchas fotos, 10–20 GB.
              </span>
            </div>

            <Stepper label="Bases de datos" value={req.databases} {...LIMITS.databases} onChange={(v) => set({ databases: v })} />
            <span className="cfg-note">Cada WordPress o tienda usa una.</span>

            <Stepper label="Dominios" value={req.domains} {...LIMITS.domains} onChange={(v) => set({ domains: v })} />
            <span className="cfg-note">¿Tienes más de una web? Cada una necesita su dominio.</span>

            <label className="cfg-toggle">
              <input type="checkbox" checked={req.dailyBackups} onChange={(e) => set({ dailyBackups: e.target.checked })} />
              <span>
                <strong>Copias de seguridad diarias</strong> (+{formatCOP(ADDON_PRICES.dailyBackups)}/año)
                <br />
                <span className="cfg-note">Todos los planes traen copia semanal. Elige diaria si tu sitio cambia todos los días.</span>
              </span>
            </label>

            <div className="cfg-nav">
              <button type="button" className="btn btn-ghost" onClick={() => setStep(2)}>
                Atrás
              </button>
              <button type="button" className="btn btn-primary" onClick={() => go(4)}>
                Seguir
              </button>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="cfg-step">
            <h2 className="cfg-q">¿Cómo quieres tu soporte?</h2>
            <p className="cfg-help">Los dos responden 24/7 por chat y tickets.</p>
            <div className="cfg-options">
              <button
                type="button"
                className={`cfg-option ${req.support === "ai" ? "is-active" : ""}`}
                onClick={() => {
                  set({ support: "ai" });
                  go(5);
                }}
              >
                <strong>Asistente con IA · incluido</strong>
                <span>Responde al instante dudas de correo, DNS, WordPress y cPanel.</span>
              </button>
              <button
                type="button"
                className={`cfg-option ${req.support === "human" ? "is-active" : ""}`}
                onClick={() => {
                  set({ support: "human" });
                  go(5);
                }}
              >
                <strong>IA + persona del equipo · +{formatCOP(ADDON_PRICES.humanSupport / 12)}/mes</strong>
                <span>Si la IA no lo resuelve, una persona toma tu caso en horario hábil.</span>
              </button>
            </div>
          </section>
        )}

        {step === 5 && <LeadStep req={req} quote={quote} billing={billing} project={project} />}
      </div>

      <div className="cfg-mobilebar">
        <span>
          <strong>{formatCOP(price)}</strong> {priceSuffix}
        </span>
        <a href="#cfg-summary">Ver detalle</a>
      </div>

      <aside id="cfg-summary" className="cfg-summary" aria-live="polite">
        <div className="cfg-billing" role="group" aria-label="Forma de pago">
          <button type="button" className={billing === "annual" ? "is-active" : ""} onClick={() => setBilling("annual")}>
            Anual −20%
          </button>
          <button type="button" className={billing === "monthly" ? "is-active" : ""} onClick={() => setBilling("monthly")}>
            Mensual
          </button>
        </div>

        <p className="cfg-total">
          {formatCOP(price)} <span>{priceSuffix}</span>
        </p>
        {billing === "annual" ? (
          <p className="cfg-sub">Equivale a {formatCOP(Math.round(quote.annual / 12))}/mes</p>
        ) : (
          <p className="cfg-sub">Pagando anual ahorras {formatCOP(savings)}</p>
        )}

        <ul className="cfg-lines">
          {quote.lines.map((l) => (
            <li key={l.id}>
              <span>{l.label}</span>
              <span>{formatCOP(billing === "annual" ? l.annual : Math.round(l.annual / 12))}</span>
            </li>
          ))}
        </ul>

        <ul className="cfg-includes">
          <li>{Math.max(req.diskGb, quote.includes.diskGb)} GB SSD NVMe</li>
          <li>{Math.max(req.bandwidthGb, quote.includes.bandwidthGb)} GB de tráfico al mes</li>
          <li>{Math.max(req.mailboxes, quote.includes.mailboxes)} cuentas de correo</li>
          <li>{plural(Math.max(req.databases, quote.includes.databases), "base de datos", "bases de datos")}</li>
          <li>{plural(Math.max(req.domains, quote.includes.domains), "dominio", "dominios")}</li>
          <li>SSL gratis, cPanel, LiteSpeed</li>
          <li>{req.support === "human" ? "Soporte IA + persona" : "Soporte con IA 24/7"}</li>
        </ul>
        <p className="cfg-note">
          Partimos del plan {quote.plan.name} porque es el que te sale más barato para lo que necesitas.
        </p>
      </aside>
    </div>
  );
}

function LeadStep({
  req,
  quote,
  billing,
  project,
}: {
  req: Requirements;
  quote: ReturnType<typeof bestQuote>;
  billing: Billing;
  project: ProjectType | null;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [dial, setDial] = useState("+57");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (sent) {
    return (
      <section className="cfg-step" role="status">
        <h2 className="cfg-q">¡Listo, {name.split(" ")[0]}!</h2>
        <p className="cfg-help">
          Guardamos tu plan. Te escribimos a {email} o por WhatsApp para activarlo. Mientras tanto puedes{" "}
          <Link href="/#planes">ver los planes fijos</Link>.
        </p>
      </section>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
    if (digits.length < 7 || digits.length > 14) {
      setError("Revisa tu celular: solo los dígitos, sin el indicativo.");
      return;
    }
    setError(null);
    setSending(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: `${dial}${digits}`,
          consent,
          planId: quote.plan.id,
          billing,
          source: "configurador",
          configuration: { project, requirements: req },
          utm: readUtm(),
          eventId: crypto.randomUUID(),
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "No pudimos guardar tus datos. Intenta de nuevo.");
        return;
      }
      trackLead({
        planId: quote.plan.id,
        value: billing === "annual" ? quote.annual : quote.monthly,
        source: "configurador",
      });
      trackConfiguratorStep("lead", { value: quote.annual });
      setSent(true);
    } catch {
      setError("No pudimos conectar. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="cfg-step">
      <h2 className="cfg-q">Tu plan está listo</h2>
      <p className="cfg-help">Déjanos tus datos y lo activamos contigo. No pagas nada todavía.</p>
      <form className="lead-form" onSubmit={submit}>
        <div className="lead-fields">
          <input className="lead-input" placeholder="Tu nombre" value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} aria-label="Tu nombre" />
          <input className="lead-input" type="email" placeholder="Tu correo" value={email} maxLength={160} required onChange={(e) => setEmail(e.target.value)} aria-label="Tu correo" />
          <div className="lead-phone">
            <select className="lead-dial" value={dial} onChange={(e) => setDial(e.target.value)} aria-label="Indicativo del país">
              {DIAL_CODES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input className="lead-input" type="tel" inputMode="numeric" placeholder="Celular para WhatsApp" value={phone} maxLength={18} required onChange={(e) => setPhone(e.target.value)} aria-label="Celular para WhatsApp" />
          </div>
        </div>
        <label className="lead-consent">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
          <span>
            Autorizo el tratamiento de mis datos para que me contacten por correo o WhatsApp.{" "}
            <Link href="/privacidad" target="_blank">
              Política de privacidad
            </Link>
            .
          </span>
        </label>
        {error && <p className="lead-error">{error}</p>}
        <div className="lead-actions">
          <button type="submit" className="btn btn-primary btn-lg" disabled={sending || !consent}>
            {sending ? "Enviando…" : "Lo quiero"}
          </button>
        </div>
      </form>
    </section>
  );
}
