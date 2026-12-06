# Informe de auditoría · Nuvora Studio

## Aviso importante: lo que recibí
No llegó ningún ZIP. Recibí 13 archivos sueltos. **Faltan tres funciones que el resto del código necesita**:
`webhook`, `download` y la del enlace compartido `/q/...`. Las he **reescrito** (no recuperado) siguiendo exactamente lo que el README, `core.mjs` y la web esperan.
Si tienes los originales en algún ZIP antiguo, compáralos antes de publicar.

## A. Archivos
| Archivo | Veredicto |
|---|---|
| `netlify_a97263.toml` | **Versión elegida** (la más completa: /gracias + panel de pruebas). Cambiado a Node 22 |
| `netlify.toml` | Antiguo: no tiene la ruta del panel de pruebas `/admin/prueba` |
| `netlify_1.toml` | Antiguo/incompleto: sin /gracias ni panel de pruebas |
| `index.html`, `checkout.mjs`, `order.mjs`, `core.mjs`, `admin-test.mjs`, `admin-prueba.html`, `make-template.mjs`, `package.json`, `package-lock.json` | Vigentes, coherentes entre sí. Conservados |
| `README.md` | Vigente pero incompleto (no mencionaba ADMIN_PASSWORD ni Node). Sustituido |

Duplicados reales: los tres `netlify*.toml` (son versiones sucesivas del mismo archivo).

## B. Errores encontrados y qué se hizo
1. **Faltaban webhook, descarga y enlace compartido.** Reescritos. El webhook verifica la firma de Stripe; descarga y `/q/` solo responden a tokens creados tras un pago confirmado (o por el administrador).
2. **Node 20 incompatible**: `@netlify/blobs 11.1.12` exige Node ≥ 22.12 (lo dice el `package-lock.json`) y el toml pedía Node 20. Corregido a 22.
3. **Posible entrega duplicada**: si el webhook y la web confirmaban el mismo pago a la vez, podían crear dos enlaces distintos. El token ahora se calcula a partir de la sesión de pago, así que ambos obtienen el mismo.
4. **Enlace `/q/` sin aislamiento**: ahora se sirve con CSP sandbox (mismos permisos que la vista previa de la web), para que un cuestionario con contenido malicioso no pueda tocar el sitio.
5. Estructura de carpetas: los archivos llegaron planos; ahora están donde Netlify y `make-template.mjs` los esperan.

Revisado y sin hallazgos: no hay claves `sk_`/`whsec_`/contraseñas en el código público; la web solo contiene los enlaces públicos de pago (no son secretos); los precios de la web (2,99 / 4,99 / 7,99 / 9,99 €) coinciden con los packs.

## C. Pruebas realizadas (56/56 correctas) — ¡leer la limitación!
Se ejecutaron con **Stripe y Netlify Blobs SIMULADOS** (no tengo red ni tus credenciales). Prueban la lógica del código, **no** que tu cuenta de Stripe esté bien configurada.
- Packs 5/10/20/30: creación del borrador, enlace de pago correcto, sin pago → sin entrega, pago confirmado → entrega con el nº de preguntas correcto, descarga y enlace compartido.
- Pagar un pack con el cuestionario de otro (pack 5 con borrador de 30) → rechazado.
- Tokens/URLs inventados, id de borrador usado como token, `session_id` falsos → 404/invalid.
- Webhook sin firma o con firma falsa → rechazado. Web + webhook a la vez → una sola entrega.
- Modo de prueba: contraseña, bloqueo tras 5 fallos, apagado sin `ADMIN_PASSWORD`, imposible entregar borradores reales no pagados, packs 5/10/20/30.

## D. NO comprobado (necesita tu cuenta)
- Pago real o de prueba contra Stripe, y que los 4 Payment Links tengan la redirección correcta.
- Que el webhook de Stripe llegue a tu dominio.
- Despliegue real en Netlify y funcionamiento de Blobs.
- Aspecto y funcionamiento visual del cuestionario en navegador (pistas, puzzle, ayuda asistida): comprobé por código que existen y que la plantilla se extrae bien, pero no lo ejecuté en un navegador.
- `npm install` real: sin red, no pude instalar `stripe` ni `@netlify/blobs`.

## E. Limitaciones conocidas
- Si un cliente vuelve por `?draft=` y hay más de 100 pagos recientes en Stripe, depende del webhook (por eso es obligatorio configurarlo).
- Si alguien paga dos veces el mismo borrador, cada pago genera su pedido.
- El modo de prueba y los pedidos reales comparten el mismo almacén, pero los de prueba solo los crea el administrador y nunca leen borradores reales.
