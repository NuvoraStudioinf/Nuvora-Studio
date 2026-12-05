# Nuvora Studio · pago con Stripe y entrega protegida

## Cómo funciona
1. La persona crea el cuestionario y pulsa **Pagar**: se guarda como borrador privado (`/api/draft`) y va a Stripe.
2. Stripe vuelve a `https://TU-DOMINIO/?session_id=cs_...`.
3. La web pregunta a `/api/order`. **Solo si Stripe confirma el pago** devuelve el enlace de descarga y el enlace para compartir.
4. Descarga (`/api/quiz?t=…&dl=1`) y enlace (`/q/…`) funcionan siempre, sin volver a pagar.
Sin pago confirmado no existe ningún enlace ni descarga. El servidor también comprueba que el importe pagado coincide con el pack.

## Puesta en marcha (≈10 min)
1. Sube esta carpeta a un repositorio de GitHub e impórtalo en **vercel.com** (New Project).
2. En Vercel → Storage → **Create → Blob** y conéctalo al proyecto (crea `BLOB_READ_WRITE_TOKEN`).
3. En Vercel → Settings → Environment Variables añade:
   - `STRIPE_SECRET_KEY` → Stripe → Developers → API keys (`sk_live_…` o `sk_test_…`)
   - `STRIPE_WEBHOOK_SECRET` → ver paso 5
4. En **cada uno de tus 4 Payment Links** (Stripe → Payment Links → Editar → After payment): elige *Don't show confirmation page* y pon como URL
   `https://TU-DOMINIO/?session_id={CHECKOUT_SESSION_ID}`
5. Stripe → Developers → Webhooks → Add endpoint: `https://TU-DOMINIO/api/webhook`, evento `checkout.session.completed` (y `checkout.session.async_payment_succeeded`). Copia el *Signing secret* (`whsec_…`) en `STRIPE_WEBHOOK_SECRET` y haz Redeploy.
6. Prueba primero con claves y enlaces de **modo test** (tarjeta 4242 4242 4242 4242).

## Precios
Si cambias precios, actualiza `PRICES` en `api/_lib.js` (en céntimos) y en `index.html`.
