# Nuvora Studio · pago con Stripe (Netlify)

Usa tus 4 enlaces de pago de Stripe (5, 10, 20 y 30 preguntas). El archivo no se puede descargar hasta que Stripe confirma el pago.

## Cómo funciona
1. La persona crea su cuestionario y pulsa **Pagar**. El servidor lo guarda como borrador privado y la lleva al enlace de Stripe de su pack.
2. Tras pagar, Stripe la devuelve a `https://TU-WEB/?session_id=...`.
3. La web pregunta al servidor, que consulta a Stripe. **Solo si el pago está confirmado y es del enlace del pack correcto** aparecen los botones de descarga y compartir.
4. El archivo HTML y el enlace para compartir (`/q/...`) funcionan siempre, sin volver a pagar.
Sin pago confirmado no existe ni la descarga ni el enlace.

## Variables de entorno (Netlify → Site configuration → Environment variables)
| Variable | Valor |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys → Secret key (`sk_live_…`) |
| `STRIPE_WEBHOOK_SECRET` | Signing secret del webhook (`whsec_…`, paso 5) |

## Puesta en marcha
1. Sube TODO el contenido de esta carpeta a un repositorio de GitHub.
2. Netlify → Add new site → Import an existing project → elige el repositorio → Deploy (no cambies nada, `netlify.toml` lo configura). Te dará una dirección tipo `https://nuvora.netlify.app`.
3. En **cada uno de los 4 Payment Links** (Stripe → Payment Links → Editar → After payment): elige *Don't show confirmation page* y pon como URL
   `https://TU-WEB.netlify.app/?session_id={CHECKOUT_SESSION_ID}` (deja `{CHECKOUT_SESSION_ID}` tal cual). Guarda los 4.
4. Netlify → Environment variables: crea `STRIPE_SECRET_KEY`.
5. Stripe → Developers → Webhooks → Add endpoint. URL: `https://TU-WEB.netlify.app/api/webhook`. Eventos: `checkout.session.completed` y `checkout.session.async_payment_succeeded`. Copia el Signing secret en `STRIPE_WEBHOOK_SECRET` (Netlify).
6. Netlify → Deploys → Trigger deploy → **Deploy site** (para que lea las variables).
7. Prueba: crea un cuestionario, paga el pack más barato (2,99 €), comprueba que salen los botones y abre el enlace compartido en incógnito. Después devuelve el pago desde Stripe.

## Notas
- Los enlaces de pago están en `netlify/lib/core.mjs` (`LINKS`). Si creas enlaces nuevos, cámbialos ahí.
- Los borradores se guardan en Netlify Blobs (sin configuración). No los borres: los cuestionarios pagados dependen de ellos.
- En iPhone el archivo se guarda en la app Archivos; el enlace para compartir es lo más cómodo en móvil.
- Si editas el cuestionario dentro de `public/index.html`, cada despliegue regenera la plantilla solo.
