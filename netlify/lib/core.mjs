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
export const priceFor = n => (SIZES.includes(n) ? process.env['STRIPE_PRICE_' + n] : undefined);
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
// Devuelve el pedido, o null si el pago no está confirmado o no cuadra (revisión manual).
export async function fulfill(session) {
  if (!session || session.status !== 'complete' || session.payment_status !== 'paid') return null;
  const md = session.metadata || {};
  if (md.app !== 'nuvora') return null;
  const existing = await read(`orders/${session.id}`);
  if (existing) return existing;
  const draftId = md.draftId;
  if (!/^[a-f0-9]{32}$/.test(draftId || '')) return null;
  const cfg = await read(`drafts/${draftId}`);
  if (!cfg || cfg.qs.length !== Number(md.count)) return null;
  const token = newId();
  const order = { token, draftId, n1: cfg.n1, n2: cfg.n2, count: cfg.qs.length };
  await write(`tokens/${token}`, { draftId });
  await write(`orders/${session.id}`, order);
  return order;
}

export function buildHtml(cfg) {
  const data = JSON.stringify(cfg).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return TEMPLATE.replace('<script id="cfg" type="application/json">null</script>',
    () => `<script id="cfg" type="application/json">${data}</script>`);
}
