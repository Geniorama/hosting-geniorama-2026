/**
 * Ayudas del pixel de Meta en el navegador. El pixel lo carga una etiqueta de
 * Google Tag Manager; aquí solo se disparan los eventos de conversión.
 *
 * El pixel es la mitad visible de la integración: la otra es la API de
 * conversiones (meta-capi.ts, en el servidor). Los eventos importantes salen
 * por los dos lados con el mismo `eventID` para que Meta los deduplique y
 * cuente uno solo — el del servidor sobrevive a bloqueadores y a Safari, el del
 * navegador llega antes y trae las cookies frescas.
 */

type Fbq = {
  (command: "init", pixelId: string): void;
  (command: "track", event: string, params?: Record<string, unknown>, options?: { eventID: string }): void;
  (command: "trackCustom", event: string, params?: Record<string, unknown>, options?: { eventID: string }): void;
  queue?: unknown[];
};

declare global {
  interface Window {
    fbq?: Fbq;
  }
}

const RETRY_MS = 250;
const MAX_RETRIES = 40; // 10 segundos

/**
 * Dispara un evento estándar. Como GTM carga el pixel por su cuenta, puede que
 * `fbq` todavía no exista cuando la página pide el evento: se reintenta un rato.
 * Si nunca aparece (bloqueador, sin consentimiento, GTM sin configurar) se
 * descarta en el navegador.
 */
export function trackPixel(
  event: string,
  params?: Record<string, unknown>,
  eventId?: string,
): void {
  if (typeof window === "undefined") return;

  let retries = 0;
  const send = () => {
    if (typeof window.fbq === "function") {
      window.fbq("track", event, params ?? {}, eventId ? { eventID: eventId } : undefined);
    } else if (retries++ < MAX_RETRIES) {
      window.setTimeout(send, RETRY_MS);
    }
  };
  send();
}

/**
 * Marca un evento como ya disparado en este navegador. Lo usamos donde el cliente
 * puede recargar (la página de gracias): la deduplicación de Meta cubre la
 * ventana corta, pero un F5 al otro día —o abrir el enlace en otra pestaña—
 * contaría otra compra. Por eso localStorage y no sessionStorage.
 */
export function markOnce(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.localStorage.getItem(key)) return false;
    window.localStorage.setItem(key, "1");
    return true;
  } catch {
    // Modo privado o cookies bloqueadas: preferimos disparar de más que perderlo.
    return true;
  }
}
