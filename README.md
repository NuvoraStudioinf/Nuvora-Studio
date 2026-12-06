# Nuvora Studio · Netlify + Stripe

Cuestionario digital personalizable para parejas (packs de 5, 10, 20 y 30 preguntas) con pago por Stripe Payment Links y entrega automática.
Guía completa de despliegue: `docs/GUIA-DESPLIEGUE.md`. Informe de la auditoría: `docs/INFORME.md`.

## Estructura
```
public/index.html            Web + cuestionario (la plantilla va incrustada en el bloque "appdata")
public/admin-prueba.html     Panel privado del modo de prueba (/admin/prueba)
netlify/functions/           checkout, order, webhook, download, q, admin-test
netlify/lib/core.mjs         Lógica común (enlaces de pago, verificación con Stripe, entrega)
scripts/make-template.mjs    Se ejecuta en cada despliegue: extrae la plantilla de public/index.html
netlify.toml                 Configuración de Netlify (Node 22)
```
`netlify/lib/template.mjs` se genera solo en el despliegue; no hace falta subirlo.

## Variables de entorno (Netlify)
| Variable | Obligatoria | Valor |
|---|---|---|
| `STRIPE_SECRET_KEY` | Sí | Secret key de Stripe (`sk_live_…`) |
| `STRIPE_WEBHOOK_SECRET` | Sí | Signing secret del webhook (`whsec_…`) |
| `ADMIN_PASSWORD` | Solo si quieres el modo de prueba | Mínimo 10 caracteres. Si no existe, el modo de prueba queda apagado |

## Enlaces de pago
Están en `netlify/lib/core.mjs` (`LINKS`). Si creas enlaces nuevos en Stripe, cámbialos ahí.
