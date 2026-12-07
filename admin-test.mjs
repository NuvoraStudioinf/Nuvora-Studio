import crypto from 'node:crypto';
import { SIZES, newId, validCfg, read, write, json } from '../lib/core.mjs';

// MODO DE PRUEBA PRIVADO (solo administrador)
// Simula un pago confirmado SIN Stripe y SIN cobrar, para comprobar la entrega completa:
// cuestionario personalizado y enlace privado para compartir.
//
// Garantías de seguridad:
//  · Necesita la variable ADMIN_PASSWORD (mínimo 10 caracteres). Si no existe, este endpoint está apagado (404).
//  · Sin la contraseña correcta no hace nada. Tras 5 fallos seguidos desde la misma conexión se bloquea 15 minutos.
//  · NUNCA recibe ni acepta un borrador, pedido o enlace ya existente: solo crea cuestionarios de prueba nuevos
//    con los datos que envía el administrador. Por eso no puede dar acceso a ningún cuestionario real de un cliente.
//  · No toca el proceso de compra real (checkout, webhook ni comprobación con Stripe).
const MAX_FAILS = 5, LOCK_MS = 15 * 60 * 1000;
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const str = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

// Normaliza el cuestionario de prueba; devuelve null si algo no cuadra
function cleanCfg(c) {
  if (!validCfg(c)) return null;
  const qs = [];
  for (const x of c.qs) {
    if (!x || !str(x.q, 300)) return null;
    const q = { type: x.type, q: x.q.trim(), hk: '', ht: '', img: null };
    if (x.hk === 'text') { if (!str(x.ht, 300)) return null; q.hk = 'text'; q.ht = x.ht.trim(); }
    if (x.type === 'abc') {
      if (!Array.isArray(x.opts) || x.opts.length < 2 || x.opts.length > 3 || !x.opts.every(o => str(o, 120))) return null;
      if (!Number.isInteger(x.ans) || x.ans < 0 || x.ans >= x.opts.length) return null;
      q.opts = x.opts.map(o => o.trim()); q.ans = x.ans;
    } else if (x.type === 'tf') {
      if (x.ans !== 0 && x.ans !== 1) return null;
      q.ans = x.ans;
    } else if (x.type === 'write') {
      if (!Array.isArray(x.keys) || x.keys.length < 1 || x.keys.length > 10 || !x.keys.every(k => str(k, 80))) return null;
      q.keys = x.keys.map(k => k.trim());
    } else return null;
    qs.push(q);
  }
  const dates = (Array.isArray(c.dates) ? c.dates : []).slice(0, 5)
    .filter(d => d && str(d.l, 60) && typeof d.v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.v))
    .map(d => ({ l: d.l.trim(), v: d.v }));
  return { n1: c.n1.trim(), n2: c.n2.trim(), title: str(c.title, 60) ? c.title.trim() : 'Prueba', cover: null, dates, qs };
}

export default async (req, context) => {
  const off = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const secret = process.env.ADMIN_PASSWORD || '';
  if (secret.length < 10) return off();
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  const text = await req.text();
  if (text.length > 300000) return json({ error: 'Datos demasiado grandes.' }, 413);
  let b; try { b = JSON.parse(text); } catch { return json({ error: 'Datos no válidos.' }, 400); }
  if (!b || typeof b.password !== 'string') return json({ error: 'Falta la contraseña.' }, 401);

  // Límite de intentos por conexión
  const ip = (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || 'desconocida';
  const fk = 'admin/fails/' + crypto.createHash('sha256').update(String(ip)).digest('hex').slice(0, 32);
  let f = null; try { f = await read(fk); } catch {}
  f = f || { n: 0, t: 0 };
  if (f.n >= MAX_FAILS) {
    if (Date.now() - f.t < LOCK_MS) return json({ error: 'Demasiados intentos. Espera 15 minutos.' }, 429);
    f = { n: 0, t: 0 };
  }
  if (!crypto.timingSafeEqual(sha(b.password), sha(secret))) {
    try { await write(fk, { n: f.n + 1, t: Date.now() }); } catch {}
    await sleep(800);
    return json({ error: 'Contraseña incorrecta.' }, 401);
  }
  if (f.n) { try { await write(fk, { n: 0, t: 0 }); } catch {} }

  // Comprobar contraseña sin crear nada (para la pantalla de acceso)
  if (b.action === 'check') return json({ ok: true, sizes: SIZES });

  if (b.action !== 'create') return json({ error: 'Acción no válida.' }, 400);
  const cfg = cleanCfg(b.cfg);
  if (!cfg) return json({ error: 'Cuestionario de prueba no válido.' }, 400);

  // Entrega simulada: mismos registros que deja un pago real confirmado, pero con un código de sesión propio
  // (cs_test_NUVORAPRUEBA…) que solo existe porque lo crea el administrador.
  const draftId = newId(), token = newId(), sid = 'cs_test_NUVORAPRUEBA' + newId();
  const order = { token, draftId, n1: cfg.n1, n2: cfg.n2, count: cfg.qs.length, test: true };
  try {
    await write(`drafts/${draftId}`, cfg);
    await write(`tokens/${token}`, { draftId, test: true });
    await write(`orders/${sid}`, order);
    await write(`byDraft/${draftId}`, order); // mismo registro que usa la recuperación con ?draft=
  } catch (e) {
    console.error('admin-test error', e && e.message);
    return json({ error: 'No se pudo guardar la prueba. Inténtalo de nuevo.' }, 502);
  }
  const origin = new URL(req.url).origin;
  return json({
    ok: true, count: order.count, n1: cfg.n1, n2: cfg.n2,
    doneUrl: `${origin}/?session_id=${sid}`,
    recoverUrl: `${origin}/api/order?draft=${draftId}`,
    shareUrl: `${origin}/q/${token}`
  });
};
export const config = { path: '/api/admin-test' };
