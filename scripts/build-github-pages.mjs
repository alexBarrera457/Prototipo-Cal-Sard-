/**
 * Prepara una copia estática de la web para GitHub Pages, que no puede ejecutar el servidor SSR y la
 * sirve dentro de una carpeta con el nombre del repositorio.
 *
 *   npm run build:pages   →   dist/github-pages/
 */
import { execSync } from 'node:child_process';
import { cp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'app/dist/cal-sarda/browser');
const target = join(root, 'dist/github-pages');
const base = process.env.PAGES_BASE ?? '/Prototipo-Cal-Sard-/';

const NOINDEX = '<meta name="robots" content="noindex" />';
const DEMO_NOTICE =
  '<p style="position:fixed;inset:auto 0 0;z-index:5;margin:0;padding:6px 16px;background:#2b211b;color:#fff;font:13px/1.4 sans-serif;text-align:center">' +
  'Versión de demostración: los pedidos y los pagos no son reales. No introduzcas datos personales ni de tarjetas.</p>';

execSync(`npm run build --workspace=@cal-sarda/app -- --base-href ${base}`, {
  cwd: root,
  stdio: 'inherit',
  // Git Bash convertiría la ruta base en una carpeta de Windows.
  env: { ...process.env, MSYS_NO_PATHCONV: '1' },
});

await rm(target, { recursive: true, force: true });
await cp(source, target, { recursive: true });
// Apuntan a calsarda.com: en la demostración no pintan nada.
await rm(join(target, 'robots.txt'), { force: true });
await rm(join(target, 'sitemap.xml'), { force: true });

for (const entry of await readdir(target, { recursive: true })) {
  const type = extname(entry);
  if (type !== '.html' && type !== '.js') continue;
  const file = join(target, entry);
  // Las imágenes usan rutas desde la raíz del dominio; aquí la web cuelga de una carpeta.
  let text = (await readFile(file, 'utf8')).replace(/(["'`(])\/images\//g, `$1${base}images/`);
  if (type === '.html') {
    text = text
      .replace('</head>', `${NOINDEX}<style>body{padding-bottom:52px}</style></head>`)
      .replace(/<body([^>]*)>/, `<body$1>${DEMO_NOTICE}`);
  }
  await writeFile(file, text);
}

// GitHub devuelve 404.html en las rutas sin archivo propio (fichas, artículos y panel).
await cp(join(target, 'index.csr.html'), join(target, '404.html'));
await writeFile(join(target, '.nojekyll'), '');
console.log(`Lista para publicar en ${target}`);
