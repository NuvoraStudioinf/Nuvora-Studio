import { deps, fulfill, read, json } from '../lib/core.mjs';

// La web consulta aquí al volver de Stripe. Solo entrega enlaces si Stripe confirma el pago.
export default async (req) => {
  const u = new URL(req.url);
  const sid = u.searchParams.get('session_id') || '';
  if (!/^cs_(test|live)_[A-Za-z0-9]{8,200}$/.test(sid)) return json({ status: 'invalid' });
  let o = await read(`orders/${sid}`);
  if (!o) {
    let s;
    try { s = await deps.stripe().checkout.sessions.retrieve(sid); }
    catch (e) { return json({ status: e && e.statusCode === 404 ? 'invalid' : 'pending' }); }
    if (s.status !== 'complete' || s.payment_status !== 'paid') return json({ status: 'pending' });
    o = await fulfill(s);
    if (!o) return json({ status: 'review' });
  }
  return json({
    status: 'paid', n1: o.n1, n2: o.n2, count: o.count,
    downloadUrl: `/api/download/${o.token}`,
    shareUrl: `${u.origin}/q/${o.token}`
  });
};
export const config = { path: '/api/order' };
