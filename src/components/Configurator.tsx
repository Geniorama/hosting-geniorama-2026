"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ADDON_PRICES,
  CATEGORY_OPTIONS,
  GENIA_TIPS,
  LIMITS,
  MAILBOX_OPTIONS,
  PROJECT_OPTIONS,
  TRAFFIC_OPTIONS,
  bestQuote,
  type ProjectType,
  type Quote,
  type Requirements,
} from "@/lib/configurator";
import { formatCOP } from "@/lib/format";
import { trackConfiguratorStep, trackLead } from "@/lib/gtm";
import type { PlanCategory } from "@/lib/plans";

type Billing = "monthly" | "annual";

const STEPS = ["Proyecto", "Visitas", "Correos", "Ajustes", "Soporte", "Listo"] as const;
const LAST = STEPS.length - 1;

const DIAL_CODES = ["+57", "+1", "+52", "+34", "+51", "+56", "+54", "+593", "+58", "+507"];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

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

function Genia({ tip }: { tip: string }) {
  return (
    <div className="cfg-genia" role="note">
      <span className="cfg-genia-avatar" aria-hidden="true">
        G
      </span>
      <p>
        <strong>Genia</strong>
        {tip}
      </p>
    </div>
  );
}

function StepNav({
  onBack,
  onNext,
  nextDisabled,
  nextLabel = "Siguiente",
}: {
  onBack?: () => void;
  onNext?: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
}) {
  return (
    <div className="cfg-nav">
      {onBack ? (
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Atrás
        </button>
      ) : (
        <span />
      )}
      {onNext && (
        <button type="button" className="btn btn-primary" onClick={onNext} disabled={nextDisabled}>
          {nextLabel}
        </button>
      )}
    </div>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="cfg-stepper">
      <span className="cfg-stepper-label">{label}</span>
      <div className="cfg-stepper-ctrl">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Menos ${label}`}>
          −
        </button>
        <output aria-live="polite">{value}</output>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`Más ${label}`}>
          +
        </button>
      </div>
    </div>
  );
}

export function Configurator() {
  const [step, setStep] = useState(0);
  const [category, setCategory] = useState<PlanCategory>("web");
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
    if (next > step) trackConfiguratorStep(STEPS[step].toLowerCase(), { next: STEPS[next]?.toLowerCase() });
    setStep(next);
  }
  const back = () => setStep((s) => Math.max(0, s - 1));

  function pickCategory(id: PlanCategory) {
    setCategory(id);
    if (id !== req.category) {
      setProject(null);
      set({ category: id });
    }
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
  const projects = PROJECT_OPTIONS.filter((o) => o.defaults.category === category);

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
            <Genia tip={GENIA_TIPS.category} />
            <div className="cfg-billing cfg-category" role="group" aria-label="Tipo de hosting">
              {CATEGORY_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={category === c.id ? "is-active" : ""}
                  onClick={() => pickCategory(c.id)}
                  aria-pressed={category === c.id}
                >
                  <strong>{c.label}</strong>
                  <span>{c.hint}</span>
                </button>
              ))}
            </div>
            <h2 className="cfg-q">¿Qué vas a montar?</h2>
            <p className="cfg-help">{GENIA_TIPS.project}</p>
            <div className="cfg-options">
              {projects.map((o) => (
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
            <StepNav onNext={() => go(1)} nextDisabled={!project} />
          </section>
        )}

        {step === 1 && (
          <section className="cfg-step">
            <Genia tip={GENIA_TIPS.traffic} />
            <h2 className="cfg-q">¿Cuántas visitas esperas al mes?</h2>
            <p className="cfg-help">Si no sabes, deja la opción marcada: es lo normal para tu proyecto.</p>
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
            <StepNav onBack={back} onNext={() => go(2)} nextDisabled={trafficIdx === null} />
          </section>
        )}

        {step === 2 && (
          <section className="cfg-step">
            <Genia tip={GENIA_TIPS.mail} />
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
            <StepNav onBack={back} onNext={() => go(3)} nextDisabled={mailIdx === null} />
          </section>
        )}

        {step === 3 && (
          <section className="cfg-step">
            <Genia tip={GENIA_TIPS.tune} />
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
              <span className="cfg-note">Una web corporativa usa 1–3 GB. Una tienda con muchas fotos, 10–20 GB.</span>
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

            <StepNav onBack={back} onNext={() => go(4)} />
          </section>
        )}

        {step === 4 && (
          <section className="cfg-step">
            <Genia tip={GENIA_TIPS.support} />
            <h2 className="cfg-q">¿Cómo quieres tu soporte?</h2>
            <p className="cfg-help">Los dos responden 24/7 por chat y tickets.</p>
            <div className="cfg-options">
              <button
                type="button"
                className={`cfg-option ${req.support === "ai" ? "is-active" : ""}`}
                onClick={() => set({ support: "ai" })}
              >
                <strong>Asistente con IA · incluido</strong>
                <span>Responde al instante dudas de correo, DNS, WordPress y cPanel.</span>
              </button>
              <button
                type="button"
                className={`cfg-option ${req.support === "human" ? "is-active" : ""}`}
                onClick={() => set({ support: "human" })}
              >
                <strong>IA + persona del equipo · +{formatCOP(ADDON_PRICES.humanSupport / 12)}/mes</strong>
                <span>Si la IA no lo resuelve, una persona toma tu caso en horario hábil.</span>
              </button>
            </div>
            <StepNav onBack={back} onNext={() => go(LAST)} nextLabel="Ver mi plan" />
          </section>
        )}

        {step === LAST && <LeadStep req={req} quote={quote} billing={billing} project={project} onBack={back} />}
      </div>

      <div className="cfg-mobilebar">
        <a href="#cfg-summary" className="cfg-mobilebar-link">
          Ver detalle
        </a>
        <span>
          <strong key={price} className="cfg-bump">
            {formatCOP(price)}
          </strong>{" "}
          {priceSuffix}
        </span>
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
          <span key={`${price}-${billing}`} className="cfg-bump">
            {formatCOP(price)}
          </span>{" "}
          <small>{priceSuffix}</small>
        </p>
        {billing === "annual" ? (
          <p className="cfg-sub">Equivale a {formatCOP(Math.round(quote.annual / 12))}/mes</p>
        ) : (
          <p className="cfg-sub">Pagando anual ahorras {formatCOP(savings)}</p>
        )}

        <QuoteLines quote={quote} billing={billing} />
        <Includes req={req} quote={quote} />
        <p className="cfg-note">
          Partimos del plan {quote.plan.name} porque es el que te sale más barato para lo que necesitas.
        </p>
      </aside>
    </div>
  );
}

function QuoteLines({ quote, billing }: { quote: Quote; billing: Billing }) {
  return (
    <ul className="cfg-lines">
      {quote.lines.map((l) => (
        <li key={l.id}>
          <span>{l.label}</span>
          <span>{formatCOP(billing === "annual" ? l.annual : Math.round(l.annual / 12))}</span>
        </li>
      ))}
    </ul>
  );
}

function Includes({ req, quote }: { req: Requirements; quote: Quote }) {
  return (
    <ul className="cfg-includes">
      <li>{Math.max(req.diskGb, quote.includes.diskGb)} GB SSD NVMe</li>
      <li>{Math.max(req.bandwidthGb, quote.includes.bandwidthGb)} GB de tráfico al mes</li>
      <li>{plural(Math.max(req.mailboxes, quote.includes.mailboxes), "cuenta de correo", "cuentas de correo")}</li>
      <li>{plural(Math.max(req.databases, quote.includes.databases), "base de datos", "bases de datos")}</li>
      <li>{plural(Math.max(req.domains, quote.includes.domains), "dominio", "dominios")}</li>
      <li>SSL gratis, cPanel, LiteSpeed</li>
      <li>{req.support === "human" ? "Soporte IA + persona" : "Soporte con IA 24/7"}</li>
    </ul>
  );
}

function LeadStep({
  req,
  quote,
  billing,
  project,
  onBack,
}: {
  req: Requirements;
  quote: Quote;
  billing: Billing;
  project: ProjectType | null;
  onBack: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [dial, setDial] = useState("+57");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  const price = billing === "annual" ? quote.annual : quote.monthly;
  const priceSuffix = billing === "annual" ? "/ año" : "/ mes";

  useEffect(() => {
    if (!confirming) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setConfirming(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirming]);

  if (sent) {
    return (
      <section className="cfg-step" role="status">
        <Genia tip={`¡Deseo concedido, ${name.split(" ")[0]}! Guardamos tu plan.`} />
        <h2 className="cfg-q">¡Listo!</h2>
        <p className="cfg-help">
          Te escribimos a {email} o por WhatsApp para activarlo. Mientras tanto puedes{" "}
          <Link href="/#planes">ver los planes fijos</Link>.
        </p>
      </section>
    );
  }

  function review(e: React.FormEvent) {
    e.preventDefault();
    if (digits.length < 7 || digits.length > 14) {
      setError("Revisa tu celular: solo los dígitos, sin el indicativo.");
      return;
    }
    setError(null);
    setConfirming(true);
  }

  async function send() {
    if (sending) return;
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
        setConfirming(false);
        setError(data.error ?? "No pudimos guardar tus datos. Intenta de nuevo.");
        return;
      }
      trackLead({ planId: quote.plan.id, value: price, source: "configurador" });
      trackConfiguratorStep("lead", { value: quote.annual });
      setSent(true);
    } catch {
      setConfirming(false);
      setError("No pudimos conectar. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="cfg-step">
      <Genia tip={GENIA_TIPS.lead} />
      <h2 className="cfg-q">Tu plan está listo</h2>
      <p className="cfg-help">Déjanos tus datos y lo activamos contigo. No pagas nada todavía.</p>
      <form className="lead-form" onSubmit={review}>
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
        <div className="cfg-nav">
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            Atrás
          </button>
          <button type="submit" className="btn btn-primary btn-lg" disabled={!consent}>
            Lo quiero
          </button>
        </div>
      </form>

      {confirming && (
        <div className="cfg-modal" role="dialog" aria-modal="true" aria-labelledby="cfg-modal-title" onClick={() => !sending && setConfirming(false)}>
          <div className="cfg-modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 id="cfg-modal-title" className="cfg-q">
              Resumen de tu plan
            </h3>
            <p className="cfg-help">
              {name} · {email} · {dial} {digits}
            </p>
            <QuoteLines quote={quote} billing={billing} />
            <Includes req={req} quote={quote} />
            <p className="cfg-total">
              {formatCOP(price)} <small>{priceSuffix}</small>
            </p>
            <p className="cfg-sub">No pagas nada todavía: te contactamos para activarlo.</p>
            <div className="cfg-nav">
              <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)} disabled={sending}>
                Editar
              </button>
              <button type="button" className="btn btn-primary" onClick={send} disabled={sending}>
                {sending ? "Enviando…" : "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
