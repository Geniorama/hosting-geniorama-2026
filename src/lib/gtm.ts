/**
 * Eventos de conversión para Google Tag Manager, con los nombres y la forma de
 * comercio electrónico de GA4. Meta no pasa por aquí: ver meta-pixel.ts.
 */
import { sendGTMEvent } from "@next/third-parties/google";
import { plans } from "@/lib/plans";
import type { PaymentProvider } from "@/lib/checkout";

type Billing = "monthly" | "annual";

type EcommerceEvent = {
  planId: string;
  value: number;
  billing?: Billing;
  transactionId?: string;
  coupon?: string;
  /** Solo add_payment_info: la pasarela que eligió el cliente. */
  paymentProvider?: PaymentProvider;
};

/** Máximo que esperamos a GTM antes de seguir (p. ej. antes de ir a la pasarela). */
const GTM_WAIT_MS = 800;

function buildItem({ planId, value, billing }: EcommerceEvent) {
  const isAds = plans.ads.some((p) => p.id === planId);
  const plan = [...plans.web, ...plans.ads].find((p) => p.id === planId);

  return {
    // Con la periodicidad en el id, GA4 separa mensual de anual sin parámetros extra.
    item_id: billing ? `${planId}-${billing}` : planId,
    item_name: plan?.name ?? planId,
    item_category: isAds ? "Hosting Ads" : "Hosting Web",
    item_variant: billing,
    price: value,
    quantity: 1,
  };
}

/**
 * Envía el evento y devuelve una promesa que se resuelve cuando GTM lo procesó,
 * o a los GTM_WAIT_MS si GTM no responde (bloqueador, sin cargar). Quien no
 * necesite esperar puede ignorar la promesa.
 */
export function trackEcommerce(
  event: "begin_checkout" | "add_payment_info" | "purchase",
  data: EcommerceEvent,
): Promise<void> {
  const { value, transactionId, coupon, paymentProvider } = data;

  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve();

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    window.setTimeout(finish, GTM_WAIT_MS);

    // GA4 pide limpiar el objeto anterior para que no se mezclen los items.
    sendGTMEvent({ ecommerce: null });
    sendGTMEvent({
      event,
      eventCallback: finish,
      eventTimeout: GTM_WAIT_MS,
      ecommerce: {
        currency: "COP",
        value,
        transaction_id: transactionId,
        coupon: coupon || undefined,
        payment_type: paymentProvider,
        // El checkout factura IVA exento.
        ...(event === "purchase" ? { tax: 0 } : {}),
        items: [buildItem(data)],
      },
    });
  });
}

/** Alguien dejó sus datos en el asesor. */
export function trackLead({ planId, value, source }: { planId: string; value: number; source: string }): void {
  sendGTMEvent({ event: "generate_lead", currency: "COP", value, plan_id: planId, lead_source: source });
}

/**
 * Embudo del configurador "Arma tu plan": cada paso que el cliente completa.
 * Con esto medimos dónde se cae la gente (inicio, abandono, fin).
 */
export function trackConfiguratorStep(step: string, extra: Record<string, unknown> = {}): void {
  sendGTMEvent({ event: "configurator_step", configurator_step: step, ...extra });
}
