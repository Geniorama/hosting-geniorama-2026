import { GoogleTagManager } from "@next/third-parties/google";

const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;

/**
 * Contenedor de Google Tag Manager. Va en el layout raíz.
 *
 * Sin NEXT_PUBLIC_GTM_ID no pinta nada. Las vistas por navegación interna se
 * miden en GTM con el activador "Cambio en el historial".
 */
export function TagManager() {
  if (!GTM_ID) return null;

  return (
    <>
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
          height="0"
          width="0"
          style={{ display: "none", visibility: "hidden" }}
          title="Google Tag Manager"
        />
      </noscript>
      <GoogleTagManager gtmId={GTM_ID} />
    </>
  );
}
