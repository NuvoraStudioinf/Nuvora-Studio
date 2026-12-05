import { deps, fulfill } from '../lib/core.mjs';

// Stripe avisa aquí de cada pago. La firma se verifica con STRIPE_WEBHOOK_SECRET.
export default async (req) => {
  if (req.method !== 'POST') return new Response('Método no permitido', { status: 405 });
  let ev;
  try {
    ev = deps.stripe().webhooks.constructEvent(await req.text(), req.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET);
  } catch { return new Response('Firma no válida', { status: 400 }); }
  if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') {
    try { await fulfill(ev.data.object); }
    catch (e) { console.error('fulfill error', e && e.message); return new Response('Error', { status: 500 }); } // Stripe reintentará
  }
  return new Response(JSON.stringify({ received: true }), { headers: { 'Content-Type': 'application/json' } });
};
export const config = { path: '/api/webhook' };
