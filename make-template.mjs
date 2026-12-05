// Extrae el cuestionario (plantilla) de public/index.html y lo convierte en un módulo para las funciones.
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const m = /<script id="appdata" type="text\/plain">([^<]+)<\/script>/.exec(src);
if (!m) throw new Error('No se encontró el bloque appdata en public/index.html');
const html = Buffer.from(m[1].trim(), 'base64').toString('utf8');
if (!html.includes('<script id="cfg" type="application/json">null</script>')) throw new Error('La plantilla no tiene el hueco de datos (cfg).');
fs.mkdirSync(new URL('../netlify/lib/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../netlify/lib/template.mjs', import.meta.url), 'export default ' + JSON.stringify(html) + ';\n');
console.log('Plantilla generada (' + html.length + ' caracteres)');
