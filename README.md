# Nuvora Studio · Netlify + Stripe

Pago con Stripe Checkout y entrega protegida del cuestionario. Solo Netlify y Stripe (sin Vercel).

## Cómo funciona
1. La persona crea su cuestionario y pulsa **Pagar** → `POST /api/checkout` guarda un borrador privado y crea una sesión de **Stripe Checkout** con el precio de su pack (5, 10, 20 o 30 preguntas).
2. Stripe cobra y vuelve a `https://TU-WEB/?session_id=cs_...`.
3. Stripe avisa además a `POST /api/webhook` (firma verificada). La web pregunta a `GET /api/order`, que **solo entrega enlaces si Stripe confirma el pago**.
4. Descarga (`/api/download/<token>`) y enlace para compartir (`/q/<token>`): ilimitados y sin volver a pagar.
Sin pago confirmado no existe ningún token, así que no hay descarga posible. Los cuestionarios se guardan en **Netlify Blobs** (sin configuración).

## Variables de entorno (Netlify → Site configuration → Environment variables)
Crea estas 6, con ámbito que incluya **Functions**:

| Variable | Valor |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys → Secret key (`sk_test_…` o `sk_live_…`) |
| `STRIPE_WEBHOOK_SECRET` | Signing secret del webhook (`whsec_…`, paso 5) |
| `STRIPE_PRICE_5` | ID del precio del pack de 5 preguntas (`price_…`) |
| `STRIPE_PRICE_10` | ID del precio del pack de 10 |
| `STRIPE_PRICE_20` | ID del precio del pack de 20 |
| `STRIPE_PRICE_30` | ID del precio del pack de 30 |

El ID `price_…` está en Stripe → Product catalog → tu producto → el precio → «API ID».

## Puesta en marcha
1. Sube esta carpeta (todo su contenido) a un repositorio de GitHub.
2. Netlify → Add new site → Import an existing project → elige el repositorio. No cambies nada: `netlify.toml` ya lo configura. Pulsa Deploy.
3. Añade las 6 variables de arriba (las de `STRIPE_WEBHOOK_SECRET` puedes dejarla para el paso 5).
4. Stripe: comprueba que existen los 4 precios (2,99 € · 4,99 € · 7,99 € · 9,99 €) y copia sus `price_…`.
5. Stripe → Developers → Webhooks → Add endpoint. URL: `https://TU-WEB.netlify.app/api/webhook`. Eventos: `checkout.session.completed` y `checkout.session.async_payment_succeeded`. Copia el Signing secret en `STRIPE_WEBHOOK_SECRET`.
6. Netlify → Deploys → Trigger deploy → **Deploy site** (para que lea las variables).
7. Prueba: crea un cuestionario, paga y comprueba que al volver salen los botones. Abre el enlace compartido en una ventana de incógnito.
8. Desactiva en Stripe los 4 Payment Links antiguos: ya no se usan.

**Modo test:** usa `sk_test_`, los `price_` de modo test y un webhook creado en modo test (tarjeta `4242 4242 4242 4242`). Para pasar a real, cambia las 6 variables por las de modo real y crea el webhook también en modo real.

## Notas
- Si cambias un precio: crea el nuevo Price en Stripe, actualiza `STRIPE_PRICE_n` y el texto de `PRICES` en `public/index.html`.
- Si editas el cuestionario dentro de `public/index.html`, el despliegue regenera la plantilla solo (`scripts/make-template.mjs`).
- Los borradores se conservan en Blobs (los cuestionarios pagados dependen de ellos): no los borres.
- En iPhone el archivo descargado se guarda en la app Archivos; el enlace para compartir es lo más cómodo en móvil.
