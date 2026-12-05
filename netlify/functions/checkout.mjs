import { deps, priceFor, newId, validCfg, write, json } from '../lib/core.mjs';

// 1) Guarda el cuestionario como borrador privado. 2) Crea la sesión de Stripe Checkout del pack correspondiente.
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  const text = await req.text();
  if (text.length > 4400000) return json({ error: 'El cuestionario pesa demasiado. Usa menos fotos o más pequeñas.' }, 413);
  let b; try { b = JSON.parse(text); } catch { return json({ error: 'Datos no válidos.' }, 400); }
  const cfg = b && b.cfg;
  if (!validCfg(cfg)) return json({ error: 'Cuestionario no válido.' }, 400);
  const n = cfg.qs.length, price = priceFor(n);
  if (!price) return json({ error: 'Este pack aún no está configurado en el servidor.' }, 500);
  const id = newId();
  try {
    await write(`drafts/${id}`, cfg);
    const origin = new URL(req.url).origin;
    const s = await deps.stripe().checkout.sessions.create({
      mode: 'payment',
      line_items: [{ price, quantity: 1 }],
      client_reference_id: id,
      metadata: { app: 'nuvora', draftId: id, count: String(n) },
      success_url: `${origin}/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/`,
      locale: 'es'
    });
    return json({ url: s.url });
  } catch (e) {
    console.error('checkout error', e && e.message);
    return json({ error: 'No se pudo iniciar el pago. Inténtalo de nuevo.' }, 502);
  }
};
export const config = { path: '/api/checkout' };
