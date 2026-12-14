import { plans, type Plan, type PlanCategory } from "./plans";

/**
 * Configurador "Arma tu plan".
 *
 * El cliente describe lo que necesita (no elige un plan). Calculamos el precio de
 * cubrir esas necesidades partiendo de CADA plan fijo de la familia y le
 * mostramos el más barato: así los planes actuales siguen siendo el punto de
 * partida y nunca pagas de más por armar a mano lo que ya trae un plan.
 *
 * Todos los precios son anuales en COP. El mensual sale igual que en el sitio:
 * (anual / 12) × 1,25.
 */

// ── Precios de los recursos adicionales (COP / año) ─────────────────────────
// Fuente: tarea HWG-1 del proyecto "Hosting Web Geniorama". Cambiar aquí.
export const ADDON_PRICES = {
  /** Por cada GB de disco por encima del plan. */
  diskPerGb: 10_000,
  /** Por cada paquete de 5 buzones por encima del plan. */
  mailboxPack: 12_000,
  mailboxPackSize: 5,
  /** Por cada paquete de 3 bases de datos por encima del plan. */
  dbPack: 12_000,
  dbPackSize: 3,
  /** Por cada dominio adicional. */
  domain: 24_000,
  /** Copias de seguridad diarias (el plan trae semanales). */
  dailyBackups: 40_000,
  /** Soporte con escalamiento a una persona. La IA 24/7 va incluida. */
  humanSupport: 238_800, // $19.900 / mes
} as const;

/**
 * Tráfico mensual: precio acumulado por nivel. El costo de subir de nivel es la
 * diferencia entre el nivel pedido y el que ya trae el plan.
 */
export const BANDWIDTH_LEVELS: { gb: number; cumulative: number }[] = [
  { gb: 2, cumulative: 0 },
  { gb: 5, cumulative: 0 },
  { gb: 20, cumulative: 24_000 },
  { gb: 50, cumulative: 120_000 },
  { gb: 100, cumulative: 300_000 },
  { gb: 120, cumulative: 400_000 },
  { gb: 200, cumulative: 520_000 },
];

export const MONTHLY_MARKUP = 1.25;

// ── Lo que el cliente necesita ──────────────────────────────────────────────
export type SupportLevel = "ai" | "human";

export type Requirements = {
  category: PlanCategory;
  diskGb: number;
  bandwidthGb: number;
  mailboxes: number;
  databases: number;
  domains: number;
  dailyBackups: boolean;
  support: SupportLevel;
};

export const LIMITS = {
  diskGb: { min: 1, max: 60 },
  mailboxes: { min: 0, max: 50 },
  databases: { min: 1, max: 20 },
  domains: { min: 1, max: 10 },
};

// ── Preguntas guía ─────────────────────────────────────────────────────────
export type ProjectType =
  | "personal"
  | "corporate"
  | "pyme"
  | "shop"
  | "media"
  | "ads-simple"
  | "ads-steady"
  | "ads-multi";

export const CATEGORY_OPTIONS: { id: PlanCategory; label: string; hint: string }[] = [
  { id: "web", label: "Hosting Web", hint: "Páginas, blogs, tiendas y correos." },
  { id: "ads", label: "Hosting Ads", hint: "Landings para campañas con pauta." },
];

export const PROJECT_OPTIONS: {
  id: ProjectType;
  label: string;
  hint: string;
  defaults: Omit<Requirements, "dailyBackups" | "support">;
}[] = [
  {
    id: "personal",
    label: "Un sitio personal o que apenas empieza",
    hint: "Portafolio, blog o página sencilla.",
    defaults: { category: "web", diskGb: 1, bandwidthGb: 2, mailboxes: 3, databases: 1, domains: 1 },
  },
  {
    id: "corporate",
    label: "La web de mi empresa",
    hint: "Páginas institucionales y un blog.",
    defaults: { category: "web", diskGb: 3, bandwidthGb: 5, mailboxes: 5, databases: 2, domains: 1 },
  },
  {
    id: "pyme",
    label: "Web y correos de todo mi equipo",
    hint: "PYME que necesita correos con su dominio.",
    defaults: { category: "web", diskGb: 10, bandwidthGb: 20, mailboxes: 10, databases: 2, domains: 2 },
  },
  {
    id: "shop",
    label: "Una tienda online",
    hint: "WooCommerce, PrestaShop o similar.",
    defaults: { category: "web", diskGb: 20, bandwidthGb: 50, mailboxes: 10, databases: 5, domains: 1 },
  },
  {
    id: "media",
    label: "Un portal de noticias o mucho contenido",
    hint: "Muchas páginas, imágenes y visitas.",
    defaults: { category: "web", diskGb: 20, bandwidthGb: 120, mailboxes: 10, databases: 5, domains: 1 },
  },
  {
    id: "ads-simple",
    label: "Una landing para una campaña",
    hint: "Tráfico bajo o medio desde Google o Meta Ads.",
    defaults: { category: "ads", diskGb: 2, bandwidthGb: 50, mailboxes: 3, databases: 1, domains: 1 },
  },
  {
    id: "ads-steady",
    label: "Una landing con pauta todo el mes",
    hint: "Tráfico sostenido y carga muy rápida.",
    defaults: { category: "ads", diskGb: 2, bandwidthGb: 100, mailboxes: 3, databases: 2, domains: 1 },
  },
  {
    id: "ads-multi",
    label: "Varias campañas al mismo tiempo",
    hint: "Muchas landings e impresiones simultáneas.",
    defaults: { category: "ads", diskGb: 4, bandwidthGb: 200, mailboxes: 10, databases: 2, domains: 2 },
  },
];

/** Lo que dice Genia en cada paso: el beneficio de la decisión, en una frase. */
export const GENIA_TIPS: Record<string, string> = {
  category: "¡Hola! Soy Genia. Pide tu hosting ideal: primero dime si es para tu web o para tus campañas.",
  project: "Elige lo que más se parezca. Yo te dejo el plan listo y después ajustas lo que quieras.",
  traffic: "Más visitas necesitan más tráfico mensual. Si te quedas corto, tu sitio se pone lento.",
  mail: "Los correos con tu dominio (ventas@tuempresa.com) le dan confianza a tus clientes.",
  tune: "Pide un deseo moviendo los controles: el precio cambia al instante.",
  support: "La IA te responde al momento, a cualquier hora. Con una persona del equipo, nadie se queda sin respuesta.",
  lead: "Revisa tu resumen y déjame tus datos. Todavía no pagas nada.",
};

export const TRAFFIC_OPTIONS: { label: string; hint: string; bandwidthGb: number }[] = [
  { label: "Menos de 1.000 visitas al mes", hint: "Está empezando.", bandwidthGb: 2 },
  { label: "Entre 1.000 y 10.000", hint: "Clientes que llegan por recomendación o Google.", bandwidthGb: 20 },
  { label: "Entre 10.000 y 50.000", hint: "Un sitio que ya se mueve.", bandwidthGb: 50 },
  { label: "Entre 50.000 y 150.000", hint: "Tienda o medio con buen tráfico.", bandwidthGb: 120 },
  { label: "Más de 150.000", hint: "Mucho tráfico o pauta constante.", bandwidthGb: 200 },
];

export const MAILBOX_OPTIONS: { label: string; mailboxes: number }[] = [
  { label: "No necesito correo", mailboxes: 0 },
  { label: "Hasta 3 personas", mailboxes: 3 },
  { label: "Hasta 5", mailboxes: 5 },
  { label: "Hasta 10", mailboxes: 10 },
  { label: "Hasta 20", mailboxes: 20 },
  { label: "Hasta 50", mailboxes: 50 },
];

// ── Lo que trae cada plan, leído de plans.ts ───────────────────────────────
export type PlanIncludes = {
  diskGb: number;
  bandwidthGb: number;
  mailboxes: number;
  databases: number;
  domains: number;
};

function numberIn(text: string | undefined): number {
  const m = text?.match(/\d+/);
  return m ? Number(m[0]) : 0;
}

/** Saca los recursos del plan de sus features, para no duplicar el catálogo. */
export function planIncludes(plan: Plan): PlanIncludes {
  const find = (needle: RegExp) => plan.features.find((f) => needle.test(f.text ?? ""));
  return {
    diskGb: numberIn(find(/almacenamiento/)?.strong),
    bandwidthGb: numberIn(find(/ancho de banda/)?.strong),
    mailboxes: numberIn(find(/email/)?.strong),
    databases: numberIn(find(/base/)?.strong),
    domains: numberIn(plan.features.find((f) => /dominio/.test(f.strong ?? ""))?.strong),
  };
}

function bandwidthCumulative(gb: number): number {
  // El nivel que cubre esos GB: el primero que sea igual o mayor.
  const level = BANDWIDTH_LEVELS.find((l) => l.gb >= gb) ?? BANDWIDTH_LEVELS[BANDWIDTH_LEVELS.length - 1];
  return level.cumulative;
}

// ── Cálculo ─────────────────────────────────────────────────────────────────
export type QuoteLine = { id: string; label: string; annual: number };

export type Quote = {
  plan: Plan;
  includes: PlanIncludes;
  lines: QuoteLine[];
  annual: number;
  monthly: number;
  /** Lo que cuesta al año pagando mes a mes (para mostrar el ahorro). */
  monthlyYear: number;
};

export function monthlyFromAnnual(annual: number): number {
  return Math.round(((annual / 12) * MONTHLY_MARKUP) / 100) * 100;
}

/** Precio de cubrir `req` partiendo de `plan`. */
export function quoteFor(plan: Plan, req: Requirements): Quote {
  const inc = planIncludes(plan);
  const lines: QuoteLine[] = [
    { id: "base", label: `Plan ${plan.name}`, annual: plan.price.annual },
  ];

  const extraDisk = Math.max(0, req.diskGb - inc.diskGb);
  if (extraDisk) {
    lines.push({ id: "disk", label: `+${extraDisk} GB de disco`, annual: extraDisk * ADDON_PRICES.diskPerGb });
  }

  const bw = bandwidthCumulative(req.bandwidthGb) - bandwidthCumulative(inc.bandwidthGb);
  if (req.bandwidthGb > inc.bandwidthGb && bw > 0) {
    lines.push({ id: "bandwidth", label: `Tráfico hasta ${req.bandwidthGb} GB/mes`, annual: bw });
  }

  const extraMail = Math.max(0, req.mailboxes - inc.mailboxes);
  if (extraMail) {
    const packs = Math.ceil(extraMail / ADDON_PRICES.mailboxPackSize);
    lines.push({ id: "mail", label: `+${extraMail} cuenta${extraMail > 1 ? "s" : ""} de correo`, annual: packs * ADDON_PRICES.mailboxPack });
  }

  const extraDb = Math.max(0, req.databases - inc.databases);
  if (extraDb) {
    const packs = Math.ceil(extraDb / ADDON_PRICES.dbPackSize);
    lines.push({ id: "db", label: `+${extraDb} base${extraDb > 1 ? "s" : ""} de datos`, annual: packs * ADDON_PRICES.dbPack });
  }

  const extraDomains = Math.max(0, req.domains - inc.domains);
  if (extraDomains) {
    lines.push({
      id: "domains",
      label: `+${extraDomains} dominio${extraDomains > 1 ? "s" : ""}`,
      annual: extraDomains * ADDON_PRICES.domain,
    });
  }

  if (req.dailyBackups) {
    lines.push({ id: "backups", label: "Copias de seguridad diarias", annual: ADDON_PRICES.dailyBackups });
  }

  if (req.support === "human") {
    lines.push({ id: "support", label: "Soporte con escalamiento a persona", annual: ADDON_PRICES.humanSupport });
  }

  const annual = lines.reduce((sum, l) => sum + l.annual, 0);
  const monthly = monthlyFromAnnual(annual);
  return { plan, includes: inc, lines, annual, monthly, monthlyYear: monthly * 12 };
}

/** El plan de la familia desde el que sale más barato cubrir lo pedido. */
export function bestQuote(req: Requirements): Quote {
  const quotes = plans[req.category].map((p) => quoteFor(p, req));
  return quotes.reduce((best, q) => (q.annual < best.annual ? q : best));
}

export function clampRequirements(input: Partial<Requirements>): Requirements {
  const clamp = (n: unknown, { min, max }: { min: number; max: number }, fallback: number) => {
    const v = typeof n === "number" && Number.isFinite(n) ? Math.round(n) : fallback;
    return Math.min(max, Math.max(min, v));
  };
  const bwMax = BANDWIDTH_LEVELS[BANDWIDTH_LEVELS.length - 1].gb;
  return {
    category: input.category === "ads" ? "ads" : "web",
    diskGb: clamp(input.diskGb, LIMITS.diskGb, 1),
    bandwidthGb: clamp(input.bandwidthGb, { min: 1, max: bwMax }, 2),
    mailboxes: clamp(input.mailboxes, LIMITS.mailboxes, 3),
    databases: clamp(input.databases, LIMITS.databases, 1),
    domains: clamp(input.domains, LIMITS.domains, 1),
    dailyBackups: input.dailyBackups === true,
    support: input.support === "human" ? "human" : "ai",
  };
}
