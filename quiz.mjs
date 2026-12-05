import { read, buildHtml } from '../lib/core.mjs';

// /q/<token> abre el cuestionario · /api/download/<token> lo descarga. Sin límite de usos y sin volver a pagar.
// Los tokens solo existen después de un pago verificado.
export default async (req) => {
  const u = new URL(req.url);
  const t = u.pathname.split('/').pop();
  const nf = () => new Response('Cuestionario no encontrado', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  if (!/^[a-f0-9]{32}$/.test(t)) return nf();
  const tk = await read(`tokens/${t}`);
  const cfg = tk && await read(`drafts/${tk.draftId}`);
  if (!cfg) return nf();
  const h = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };
  if (u.pathname.startsWith('/api/download/')) {
    const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) || 'x';
    h['Content-Disposition'] = `attachment; filename="cuestionario-${slug(cfg.n1)}-${slug(cfg.n2)}.html"`;
  }
  return new Response(buildHtml(cfg), { headers: h });
};
export const config = { path: ['/q/:token', '/api/download/:token'] };
