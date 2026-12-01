# UkrMovych — лендинг (ЛР №12: аудит, оптимізація, CI/CD)

Лендинг тренажера української мови **UkrMovych** («+1 бал на НМТ за 20 секунд щодня»). Це продовження ЛР №9–11: у ЛР №12 сайт пройшов аудит Lighthouse, отримав оптимізацію продуктивності, доступності та SEO, QR-генератор і автоматичний деплой на Netlify через GitHub Actions.

Детальний опис змін, таблиця «проблема → рішення», приклади промптів і чекліст — у [`docs/lab12-notes.md`](docs/lab12-notes.md).

## Що нового в ЛР №12

- **Tailwind CSS v4 збирається заздалегідь** (`src/input.css` → `assets/css/tailwind.css`) замість `cdn.tailwindcss.com`.
- **Font Awesome → інлайн SVG-іконки** (`src/icons.json` → `scripts/inline-icons.mjs`).
- **WebP-зображення** потрібних розмірів, `width`/`height` на всіх `<img>`, `defer` для скриптів, неблокувальні шрифти та CSS плагінів.
- **Доступність:** контраст ≥ 4,5:1, цілі дотику ≥ 48 px, коректні `role`/`aria-*`, унікальні `id`.
- **SEO / Best Practices:** Open Graph, `theme-color`, `robots.txt`, заголовки безпеки та кешу (`_headers`), YouTube без cookies.
- **QR-генератор** — [`qr-generator.html`](qr-generator.html): кольори, рівень корекції L/M/Q/H, розмір, копіювання посилання/зображення, завантаження PNG, історія, адреса текстом поруч із кодом.
- **CI/CD:** [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) — перевірка → збірка → деплой на Netlify.

## Технології

HTML5, Tailwind CSS v4 (локальна збірка), `custom-styles.css`, vanilla JS, Swiper / Fancybox / Typed.js / qrcodejs (CDN), Git, GitHub Actions, Netlify.

## Структура

```
lab12-landing/
├── index.html · pay.html · oferta.html · privacy.html · qr-generator.html
├── custom-styles.css          токени, флешкартки, іконки, стани тренажера
├── _headers · netlify.toml    заголовки безпеки/кешу, налаштування Netlify
├── robots.txt
├── src/
│   ├── input.css              вхід Tailwind: @theme з токенами дизайну
│   └── icons.json             бібліотека SVG-іконок (Font Awesome 6 Free)
├── assets/
│   ├── css/tailwind.css       зібраний і мініфікований Tailwind (комітиться)
│   ├── images/ icons/ gallery/   WebP + favicon
│   └── js/                    plugins · validation · widget · interactions · qr · main · qr-generator · pay
├── scripts/
│   ├── check.mjs              перевірки для CI
│   ├── prepare-dist.mjs       збирає dist/ для хостингу
│   ├── inline-icons.mjs       вставляє SVG-спрайт у сторінки
│   ├── set-site-url.mjs       canonical, og:url, sitemap.xml після деплою
│   ├── build-sprite.cjs       (разово) наповнює src/icons.json з react-icons
│   └── optimize-images.cjs    (разово) PNG/JPG → WebP через sharp
├── .github/workflows/deploy.yml
└── docs/lab12-notes.md
```

## Локальний запуск

```bash
npm install            # потрібен лише для перезбирання CSS
npm start              # або VS Code → Live Server → index.html
```

Змінили класи Tailwind у HTML/JS? Перезберіть CSS: `npm run build:css` (або `npm run watch:css` під час роботи). Змінили набір іконок — `node scripts/inline-icons.mjs`.

Перевірки як у CI: `npm run ci` (перевірка + збірка `dist/`).

## Деплой: GitHub Actions → Netlify

1. Створіть порожній репозиторій на GitHub, потім:
   ```bash
   git remote add origin https://github.com/<користувач>/<репозиторій>.git
   git push -u origin main
   git push -u origin lab12/audit-optimization
   ```
2. **Netlify:** Add new site → *Deploy manually* (перетягніть будь-яку папку з `index.html`, щоб створився сайт) — або `npx netlify-cli sites:create`. Не підключайте репозиторій у Netlify, щоб деплой робив лише Actions.
3. Скопіюйте **Site ID** (Site configuration → Site details) і створіть **Personal access token** (User settings → Applications).
4. GitHub → Settings → Secrets and variables → Actions → New repository secret: `NETLIFY_AUTH_TOKEN` і `NETLIFY_SITE_ID`.
5. На GitHub відкрийте Pull Request `lab12/audit-optimization → main`, дочекайтесь зеленого `check`, змерджте — після злиття у `main` запуститься `deploy`. Зелений запуск у вкладці **Actions** — скриншот для звіту.
6. Коли з’явиться адреса сайту: `node scripts/set-site-url.mjs https://ваш-сайт.netlify.app`, потім commit + push.

## Демо

- GitHub: _посилання на репозиторій_
- Live Demo: _посилання Netlify_
