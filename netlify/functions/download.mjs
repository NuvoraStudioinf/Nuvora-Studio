import { htmlForToken } from '../lib/core.mjs';

// Descarga del archivo HTML del cuestionario. Solo existe para tokens creados tras un pago confirmado.
export default async (req) => {
  const token = new URL(req.url).pathname.split('/').pop();
  let r = null;
  try { r = await htmlForToken(token); } catch (e) { console.error('download error', e && e.message); }
  if (!r) return new Response('No encontrado', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const name = ('cuestionario-' + r.cfg.n1 + '-' + r.cfg.n2).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_-]+/g, '-').slice(0, 60) || 'cuestionario';
  return new Response(r.html, { status: 200, headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Disposition': `attachment; filename="${name}.html"`,
    'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex'
  } });
};
export const config = { path: '/api/download/:token' };
