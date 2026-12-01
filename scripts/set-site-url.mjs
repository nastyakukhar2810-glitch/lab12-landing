// Після першого деплою: node scripts/set-site-url.mjs https://ваш-сайт.netlify.app
// Додає canonical / og:url у index.html, створює sitemap.xml і доповнює robots.txt (покращує SEO у Lighthouse).
import fs from 'node:fs';

const base = (process.argv[2] || '').replace(/\/+$/, '');
if (!/^https:\/\/[^/\s]+$/.test(base)) {
  console.error('Вкажіть адресу сайту, напр.: node scripts/set-site-url.mjs https://ukrmovych.netlify.app');
  process.exit(1);
}

let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/\s*<link rel="canonical"[^>]*>/, '').replace(/\s*<meta property="og:url"[^>]*>/, '');
html = html.replace('<meta property="og:type" content="website">',
  `<link rel="canonical" href="${base}/">\n  <meta property="og:url" content="${base}/">\n  <meta property="og:type" content="website">`);
fs.writeFileSync('index.html', html);

const pages = ['', 'qr-generator.html', 'oferta.html', 'privacy.html'];
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync('sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.map((p) => `  <url><loc>${base}/${p}</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>\n');

const robots = fs.readFileSync('robots.txt', 'utf8').replace(/^Sitemap:.*\n?/gm, '').trimEnd();
fs.writeFileSync('robots.txt', `${robots}\nSitemap: ${base}/sitemap.xml\n`);
console.log('Готово: canonical, og:url, sitemap.xml, robots.txt →', base);
