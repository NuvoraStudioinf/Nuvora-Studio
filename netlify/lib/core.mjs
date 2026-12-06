import crypto from 'node:crypto';
import Stripe from 'stripe';
import { getStore } from '@netlify/blobs';
import TEMPLATE from './template.mjs';

// "deps" existe para poder sustituir Stripe/Blobs en pruebas
export const deps = {
  store: () => getStore({ name: 'nuvora', consistency: 'strong' }),
  stripe: () => new Stripe(process.env.STRIPE_SECRET_KEY)
};
export const SIZES = [5, 10, 20, 30];
// Tus enlaces de pago de Stripe, uno por pack (nº de preguntas -> enlace)
export const LINKS = {
  5: 'https://buy.stripe.com/7sY6oH7VZ2pT4D4etMgjC00',
  10: 'https://buy.stripe.com/3cI7sL2BF4y1c5wclEgjC01',
  20: 'https://buy.stripe.com/00w14nb8b3tX8Tk0CWgjC02',
  30: 'https://buy.stripe.com/dRm8wPekne8BedE2L4gjC03'
};
// Id interno (plink_...) de cada enlace, consultado a Stripe y guardado en memoria
const plinkIds = {};
export async function plinkId(n) {
  if (plinkIds[n]) return plinkIds[n];
  for await (const p of deps.stripe().paymentLinks.list({ limit: 100 })) {
    for (const k of SIZES) if (p.url === LINKS[k]) plinkIds[k] = p.id;
    if (plinkIds[n]) break;
  }
  return plinkIds[n];
}
export const newId = () => crypto.randomBytes(16).toString('hex');
export const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
export const read = key => deps.store().get(key, { type: 'json' });
export const write = (key, val) => deps.store().setJSON(key, val);

export function validCfg(c) {
  return !!c && Array.isArray(c.qs) && SIZES.includes(c.qs.length) &&
    typeof c.n1 === 'string' && typeof c.n2 === 'string' && c.n1.length < 80 && c.n2.length < 80;
}

// Convierte una sesión de Stripe PAGADA en un pedido entregable. Idempotente.
// Solo vale si se pagó EXACTAMENTE el enlace del pack que corresponde al cuestionario.
// Devuelve el pedido, o null si el pago no está confirmado o no cuadra (revisión manual).
export async function fulfill(session) {
  if (!session || session.status !== 'complete' || session.payment_status !== 'paid') return null;
  const existing = await read(`orders/${session.id}`);
  if (existing) return existing;
  const draftId = session.client_reference_id || '';
  if (!/^[a-f0-9]{32}$/.test(draftId)) return null;
  const cfg = await read(`drafts/${draftId}`);
  if (!cfg) return null;
  const expected = await plinkId(cfg.qs.length);
  if (!expected || session.payment_link !== expected) return null;
  // Token determinista por sesión de pago: si el webhook y la web llegan a la vez, ambos obtienen el MISMO enlace
  // (no se crean entregas duplicadas). Sin la clave secreta de Stripe nadie puede calcularlo.
  const token = crypto.createHmac('sha256', process.env.STRIPE_SECRET_KEY || '').update('token:' + session.id).digest('hex').slice(0, 32);
  const order = { token, draftId, n1: cfg.n1, n2: cfg.n2, count: cfg.qs.length };
  await write(`tokens/${token}`, { draftId });
  await write(`orders/${session.id}`, order);
  await write(`byDraft/${draftId}`, order);
  return order;
}

export function buildHtml(cfg) {
  const data = JSON.stringify(cfg).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return TEMPLATE.replace('<script id="cfg" type="application/json">null</script>',
    () => `<script id="cfg" type="application/json">${data}</script>`);
}

// Devuelve el cuestionario de un enlace (token) SOLO si ese token existe, es decir, si lo creó un pago confirmado
// (fulfill) o el administrador (modo de prueba). Sin token válido no hay forma de obtener el archivo.
export async function htmlForToken(token) {
  if (!/^[a-f0-9]{32}$/.test(token || '')) return null;
  const t = await read(`tokens/${token}`);
  if (!t || !t.draftId) return null;
  const cfg = await read(`drafts/${t.draftId}`);
  if (!cfg) return null;
  return { html: buildHtml(cfg), cfg };
}
