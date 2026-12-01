// Складає у dist/ лише те, що має потрапити на хостинг (без src/, scripts/, .github/ тощо).
// Запуск: node scripts/prepare-dist.mjs  (команда build у netlify.toml і в GitHub Actions)
import fs from 'node:fs';

fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist', { recursive: true });

const files = fs.readdirSync('.').filter((f) => /\.(html|css|txt|xml|webmanifest)$/.test(f) || f === '_headers');
for (const f of files) fs.copyFileSync(f, `dist/${f}`);
fs.cpSync('assets', 'dist/assets', { recursive: true });

console.log('dist/ готово:', files.join(', '), '+ assets/');
