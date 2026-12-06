import { htmlForToken } from '../lib/core.mjs';

// Enlace privado para compartir con la pareja: /q/<token>. Solo existe tras un pago confirmado.
// CSP sandbox: el cuestionario se ejecuta aislado (mismos permisos que la vista previa de la web) y nunca con acceso al sitio.
export default async (req) => {
  const token = new URL(req.url).pathname.split('/').pop();
  let r = null;
  try { r = await htmlForToken(token); } catch (e) { console.error('q error', e && e.message); }
  if (!r) return new Response('No encontrado', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(r.html, { status: 200, headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow',
    'Content-Security-Policy': 'sandbox allow-scripts allow-modals allow-downloads allow-popups allow-popups-to-escape-sandbox'
  } });
};
export const config = { path: '/q/:token' };
