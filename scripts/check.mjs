// Мінімальні перевірки якості (крок CI перед деплоєм), без залежностей: node scripts/check.mjs
// 1) усі локальні href/src існують; 2) немає дублікатів id; 3) <img> має alt, width, height;
// 4) на сторінках немає Tailwind CDN; 5) JS-файли проходять node --check.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const errors = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);
const pages = fs.readdirSync('.').filter((f) => f.endsWith('.html'));

for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');

  const ids = new Map();
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) ids.set(m[1], (ids.get(m[1]) || 0) + 1);
  for (const [id, n] of ids) if (n > 1) fail(file, `дубль id="${id}" (${n}×)`);

  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    const tag = m[0];
    if (!/\salt="/.test(tag)) fail(file, `<img> без alt: ${tag.slice(0, 80)}`);
    if (!/\swidth="\d+"/.test(tag) || !/\sheight="\d+"/.test(tag)) fail(file, `<img> без width/height (CLS): ${tag.slice(0, 80)}`);
  }

  if (html.includes('cdn.tailwindcss.com')) fail(file, 'підключено Tailwind CDN — використовуйте assets/css/tailwind.css');

  for (const m of html.matchAll(/\b(?:href|src)="([^"#?]+)(?:[?#][^"]*)?"/g)) {
    const link = m[1];
    if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(link)) continue;
    if (!fs.existsSync(path.normalize(link))) fail(file, `немає файлу для посилання "${link}"`);
  }
  for (const m of html.matchAll(/href="#([^"]+)"/g)) {
    if (!ids.has(m[1])) fail(file, `якір #${m[1]} не знайдено на сторінці`);
  }
}

for (const f of fs.readdirSync('assets/js').filter((n) => n.endsWith('.js'))) {
  try {
    execFileSync(process.execPath, ['--check', path.join('assets/js', f)], { stdio: 'pipe' });
  } catch (error) {
    fail(`assets/js/${f}`, 'синтаксична помилка: ' + String(error.stderr).split('\n')[0]);
  }
}

if (!fs.existsSync('assets/css/tailwind.css')) fail('assets/css/tailwind.css', 'файл не зібрано: npm run build:css');

if (errors.length) {
  console.error('✖ Знайдено проблем: ' + errors.length + '\n' + errors.map((e) => ' - ' + e).join('\n'));
  process.exit(1);
}
console.log(`✔ Перевірено ${pages.length} сторінок і JS-файли — проблем не знайдено`);
