// Оптимізація зображень: PNG/JPG → WebP потрібних розмірів.
// Запуск: npm i -D sharp && node scripts/optimize-images.cjs  (оригінали лежать у git-історії lab11)
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

(async () => {
  const jobs = [];
  // hero: 687x814 → WebP (для 440px CSS потрібно ≤ 2x = 880 → лишаємо оригінальну ширину)
  jobs.push(['assets/images/hero.png', 'assets/images/hero.webp', (s) => s.webp({ quality: 80, effort: 6 })]);
  // логотип: показується 40px → 96px (2x+)
  jobs.push(['assets/images/logo.png', 'assets/images/logo-96.webp', (s) => s.resize(96, 96).webp({ quality: 85, effort: 6 })]);
  jobs.push(['assets/images/logo.png', 'assets/images/favicon-192.png', (s) => s.resize(192, 192).png({ compressionLevel: 9, palette: true })]);
  jobs.push(['assets/images/logo.png', 'assets/images/apple-touch-icon.png', (s) => s.resize(180, 180).png({ compressionLevel: 9, palette: true })]);
  // іконки карток: показуються 68px висотою → 136px
  for (const f of fs.readdirSync('assets/icons').filter((n) => /^icon-.*\.png$/.test(n))) {
    jobs.push([`assets/icons/${f}`, `assets/icons/${f.replace('.png', '.webp')}`, (s) => s.resize({ height: 136 }).webp({ quality: 85, effort: 6 })]);
  }
  // галерея
  for (const f of fs.readdirSync('assets/gallery').filter((n) => n.endsWith('.jpg'))) {
    jobs.push([`assets/gallery/${f}`, `assets/gallery/${f.replace('.jpg', '.webp')}`, (s) => s.webp({ quality: 78, effort: 6 })]);
    jobs.push([`assets/gallery/thumbs/${f}`, `assets/gallery/thumbs/${f.replace('.jpg', '.webp')}`, (s) => s.webp({ quality: 72, effort: 6 })]);
  }
  let before = 0, after = 0;
  for (const [src, dst, fn] of jobs) {
    await fn(sharp(src)).toFile(dst + '.tmp');
    fs.renameSync(dst + '.tmp', dst);
    const a = fs.statSync(src).size, b = fs.statSync(dst).size;
    before += a; after += b;
    console.log(path.basename(src).padEnd(28), String(a).padStart(7), '→', String(b).padStart(6), path.basename(dst));
  }
  console.log('Разом:', before, '→', after);
})();
