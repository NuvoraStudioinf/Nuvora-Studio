import { deps, fulfill, json } from '../lib/core.mjs';

// Webhook de Stripe: confirma pagos aunque el cliente cierre el navegador antes de volver a la web.
// La firma se verifica con STRIPE_WEBHOOK_SECRET; sin firma válida no se hace nada.
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) { console.error('Falta STRIPE_WEBHOOK_SECRET'); return json({ error: 'Webhook no configurado' }, 500); }
  const sig = req.headers.get('stripe-signature');
  if (!sig) return json({ error: 'Falta la firma' }, 400);
  const raw = await req.text(); // cuerpo EXACTO, sin tocar: la firma depende de él
  let event;
  try {
    const s = deps.stripe();
    event = s.webhooks.constructEventAsync ? await s.webhooks.constructEventAsync(raw, sig, secret) : s.webhooks.constructEvent(raw, sig, secret);
  } catch (e) { return json({ error: 'Firma no válida' }, 400); }
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    try {
      const o = await fulfill(event.data.object);
      if (!o && event.data.object.payment_status === 'paid') console.error('Pago confirmado que NO se pudo entregar (revisión manual):', event.data.object.id);
    } catch (e) { console.error('webhook fulfill error', e && e.message); return json({ error: 'Error temporal' }, 500); } // Stripe reintenta
  }
  return json({ received: true });
};
export const config = { path: '/api/webhook' };
