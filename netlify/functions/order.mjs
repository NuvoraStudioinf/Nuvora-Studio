import { deps, fulfill, read, json } from '../lib/core.mjs';

// La web consulta aquí si hay un pago confirmado. Solo entrega enlaces si Stripe confirma el pago.
//  · ?session_id=cs_...  → al volver de Stripe con el código en la dirección
//  · ?draft=<id>         → al volver a la web por cualquier otro camino (el navegador recuerda su borrador)
export default async (req) => {
  const u = new URL(req.url);
  const paid = o => json({
    status: 'paid', n1: o.n1, n2: o.n2, count: o.count,
    downloadUrl: `/api/download/${o.token}`,
    shareUrl: `${u.origin}/q/${o.token}`
  });
  const draft = u.searchParams.get('draft');
  if (draft !== null) {
    if (!/^[a-f0-9]{32}$/.test(draft)) return json({ status: 'invalid' });
    let o = await read(`byDraft/${draft}`);
    if (!o) {
      // Por si el webhook aún no llegó: buscamos el pago en Stripe
      try {
        const page = await deps.stripe().checkout.sessions.list({ limit: 100 });
        const s = page.data.find(x => x.client_reference_id === draft && x.status === 'complete' && x.payment_status === 'paid');
        if (s) { o = await fulfill(s); if (!o) return json({ status: 'review' }); }
      } catch (e) { console.error('list error', e && e.message); }
    }
    return o ? paid(o) : json({ status: 'pending' });
  }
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
  return paid(o);
};
export const config = { path: '/api/order' };
