# Guía de despliegue (paso a paso)

## 1. Qué subir a GitHub
Descomprime `NUVORA-STUDIO-DEFINITIVO.zip` y sube **el contenido de la carpeta** (no el ZIP) a un repositorio **nuevo**. Debe verse `netlify.toml`, `package.json`, `public/`, `netlify/`, `scripts/` en la raíz del repositorio.
Tus archivos antiguos déjalos fuera; no los mezcles.

## 2. Netlify
Add new site → Import an existing project → elige el repositorio → Deploy (no cambies nada; `netlify.toml` lo configura, con Node 22).

## 3. Variables de entorno (Site configuration → Environment variables)
- `STRIPE_SECRET_KEY` = tu clave secreta (`sk_live_…`). Stripe → Developers → API keys.
- `STRIPE_WEBHOOK_SECRET` = `whsec_…` (se obtiene en el paso 4).
- `ADMIN_PASSWORD` = contraseña larga (≥ 10). Solo si quieres el modo de prueba. Nunca la escribas en ningún archivo.
Después: Deploys → Trigger deploy → Deploy site.

## 4. Stripe
a) En **cada uno de los 4 Payment Links** → Editar → After payment → *Don't show confirmation page* → URL:
`https://TU-WEB.netlify.app/?session_id={CHECKOUT_SESSION_ID}` (deja `{CHECKOUT_SESSION_ID}` tal cual).
b) Developers → Webhooks → Add endpoint: `https://TU-WEB.netlify.app/api/webhook`, eventos `checkout.session.completed` y `checkout.session.async_payment_succeeded`. Copia el *Signing secret* a Netlify.
c) Comprueba que los 4 enlaces de `netlify/lib/core.mjs` son los tuyos y que cada uno cobra su precio (2,99 / 4,99 / 7,99 / 9,99 €).

## 5. Cómo comprobar
1. Abre `https://TU-WEB.netlify.app/admin/prueba`, entra con `ADMIN_PASSWORD` y simula un pack: debe aparecer la pantalla de compra completada, el enlace y la descarga. (No usa Stripe.)
2. Compra real del pack más barato (2,99 €) con tu tarjeta: debe volver a la web con botones de descarga y enlace. Abre el enlace en incógnito. Después reembolsa el pago desde Stripe.
3. Repite con los demás packs si quieres confirmar cada enlace.
4. Sin pagar: abre `https://TU-WEB.netlify.app/q/0000` o `/api/download/abc` → debe dar "No encontrado".
5. Stripe → Webhooks → tu endpoint: los envíos deben aparecer con respuesta 200.
