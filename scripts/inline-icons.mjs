// Вставляє на сторінки лише ті SVG-іконки, що реально використані: <use href="#i-назва">.
// Префікс i- потрібен, щоб id символів не збігалися з id секцій (напр. id="calculator").
// Інлайн-спрайт працює і через file://, і на хостингу, і не потребує окремого запиту.
// Запуск: node scripts/inline-icons.mjs
import fs from 'node:fs';
const icons = JSON.parse(fs.readFileSync('src/icons.json', 'utf8'));
const EXTRA = { 'index.html': ['xmark', 'bars'] }; // іконки, які підставляє JS
const START = '<!-- icons:start -->', END = '<!-- icons:end -->';

for (const file of fs.readdirSync('.').filter((f) => f.endsWith('.html'))) {
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(new RegExp(`\\n?[ \\t]*${START}[\\s\\S]*?${END}`), '');
  const used = new Set([...html.matchAll(/<use href="#i-([a-z-]+)"/g)].map((m) => m[1]).concat(EXTRA[file] || []));
  if (!used.size) { fs.writeFileSync(file, html); continue; }
  const symbols = [...used].sort().map((id) => {
    if (!icons[id]) throw new Error(`${file}: немає іконки "${id}" в src/icons.json`);
    return `<symbol id="i-${id}" viewBox="${icons[id].viewBox}">${icons[id].inner}</symbol>`;
  }).join('');
  const block = `\n  ${START}<svg xmlns="http://www.w3.org/2000/svg" class="hidden" aria-hidden="true" focusable="false">${symbols}</svg>${END}`;
  html = html.replace(/(<body[^>]*>)/, `$1${block}`);
  fs.writeFileSync(file, html);
  console.log(file, [...used].length, 'іконок');
}
