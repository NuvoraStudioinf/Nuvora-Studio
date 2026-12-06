import { LINKS, newId, validCfg, write, json } from '../lib/core.mjs';

// Guarda el cuestionario como borrador privado y devuelve el enlace de pago del pack elegido.
// El borrador viaja a Stripe como client_reference_id; solo se entrega tras un pago verificado.
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  const text = await req.text();
  if (text.length > 4400000) return json({ error: 'El cuestionario pesa demasiado. Usa menos fotos o más pequeñas.' }, 413);
  let b; try { b = JSON.parse(text); } catch { return json({ error: 'Datos no válidos.' }, 400); }
  const cfg = b && b.cfg;
  if (!validCfg(cfg)) return json({ error: 'Cuestionario no válido.' }, 400);
  const id = newId();
  try { await write(`drafts/${id}`, cfg); }
  catch (e) { console.error('draft error', e && e.message); return json({ error: 'No se pudo guardar tu cuestionario. Inténtalo de nuevo.' }, 502); }
  const link = LINKS[cfg.qs.length];
  return json({ url: `${link}?client_reference_id=${id}`, draftId: id });
};
export const config = { path: '/api/checkout' };
