// DESACTIVADO: la entrega es solo por enlace privado (/q/<código>). Esta ruta ya no entrega ningún archivo.
// Se mantiene la ruta para que cualquier dirección antigua /api/download/... responda siempre "No encontrado".
export default async () => new Response('No encontrado', { status: 404, headers: { 'Cache-Control': 'no-store' } });
export const config = { path: '/api/download/:token' };
