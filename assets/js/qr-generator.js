/* qr-generator.js — ЛР №12: QR-генератор на qrcodejs (CDN).
   Можливості: свої кольори, рівень корекції L/M/Q/H, розмір, копіювання посилання/зображення,
   завантаження PNG, історія останніх кодів (localStorage), перевірка контрасту.
   Безпека: приймаємо лише http(s)-посилання; увесь вивід — через textContent. */
(() => {
  'use strict';

  const HISTORY_KEY = 'ukrmovych.qr.history.v1';
  const HISTORY_MAX = 5;
  // Місткість QR версії 10 у байтах (ліміт qrcodejs) для рівнів L / M / Q / H
  const CAPACITY = { L: 271, M: 213, Q: 151, H: 119 };
  const ECC_LABEL = { L: '7%', M: '15%', Q: '25%', H: '30%' };

  const $ = (id) => document.getElementById(id);

  const root = document.querySelector('[data-widget="qr-generator"]');
  if (!root) return;

  const el = {
    form: $('qr-form'), url: $('qr-url'), urlError: $('qr-url-error'),
    fg: $('qr-fg'), bg: $('qr-bg'), ecc: $('qr-ecc'), size: $('qr-size'), sizeOut: $('qr-size-out'),
    contrast: $('qr-contrast'), output: $('qr-output'), caption: $('qr-caption'), status: $('qr-status'),
    copyLink: $('qr-copy-link'), copyImg: $('qr-copy-img'), download: $('qr-download'),
    history: $('qr-history'), historyEmpty: $('qr-history-empty'), historyClear: $('qr-history-clear'),
  };

  let current = null; // { url, fg, bg, ecc, size, canvas }
  let timer = 0;

  // ---------- допоміжні ----------
  function setStatus(text, isError) {
    el.status.textContent = text || '';
    el.status.classList.toggle('text-red-900', Boolean(isError));
  }

  function showUrlError(message) {
    const has = Boolean(message);
    el.urlError.textContent = message || '';
    el.urlError.classList.toggle('hidden', !has);
    el.url.setAttribute('aria-invalid', String(has));
    el.url.classList.toggle('border-red-500', has);
  }

  function parseHttpUrl(value) {
    const text = value.trim();
    if (!text) return { error: 'Вкажіть посилання.' };
    let parsed;
    try {
      parsed = new URL(text);
    } catch (error) {
      return { error: 'Це не схоже на посилання. Приклад: https://example.com' };
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { error: 'Дозволені лише посилання, що починаються з http:// або https://' };
    }
    return { url: parsed.href === text || parsed.href === text + '/' ? text : parsed.href };
  }

  // ---------- контраст (WCAG) ----------
  function luminance(hex) {
    const channel = (offset) => {
      const v = parseInt(hex.slice(offset, offset + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  }

  function contrastRatio(a, b) {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }

  function updateContrast() {
    const ratio = contrastRatio(el.fg.value, el.bg.value);
    const inverted = luminance(el.fg.value) > luminance(el.bg.value);
    let text = 'Контраст кольорів ' + ratio.toFixed(1) + ' : 1 — ';
    if (ratio < 3) text += 'замало: камера може не прочитати код. Збільш різницю між кольорами.';
    else if (ratio < 4.5) text += 'прийнятно, але краще темніший код на світлому фоні.';
    else text += 'добре.';
    if (inverted && ratio >= 3) text += ' Світлий код на темному фоні читається не всіма сканерами.';
    el.contrast.textContent = text;
    el.contrast.classList.toggle('text-red-400', ratio < 3);
    el.contrast.classList.toggle('text-muted', ratio >= 3);
    return ratio;
  }

  // ---------- малювання ----------
  function render(url, fg, bg, ecc, size) {
    if (typeof window.QRCode !== 'function') {
      throw new Error('Бібліотеку qrcodejs не завантажено. Перевірте інтернет і оновіть сторінку.');
    }
    const bytes = new TextEncoder().encode(url).length;
    if (bytes > CAPACITY[ecc]) {
      throw new Error('Посилання задовге для рівня ' + ecc + ' (' + bytes + ' із ' + CAPACITY[ecc] +
        ' байтів). Скоротіть його або оберіть нижчий рівень корекції.');
    }

    // qrcodejs малює у прихований контейнер, а ми додаємо «тиху зону» навколо коду
    const holder = document.createElement('div');
    holder.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden';
    document.body.append(holder);
    try {
      // eslint-disable-next-line no-new
      new window.QRCode(holder, {
        text: url, width: size, height: size,
        colorDark: fg, colorLight: bg, correctLevel: window.QRCode.CorrectLevel[ecc],
      });
      const source = holder.querySelector('canvas');
      if (!source) throw new Error('Не вдалося намалювати код у цьому браузері.');

      const margin = Math.round(size * 0.1); // ≈ 4 модулі — рекомендована тиха зона
      const canvas = document.createElement('canvas');
      canvas.width = size + margin * 2;
      canvas.height = size + margin * 2;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source, margin, margin, size, size);
      return canvas;
    } finally {
      holder.remove();
    }
  }

  function showCanvas(canvas, url) {
    canvas.className = 'block h-auto w-full max-w-[360px]';
    el.output.replaceChildren(canvas);
    el.output.style.backgroundColor = el.bg.value;
    el.output.setAttribute('aria-label', 'QR-код для посилання ' + url);
    el.caption.textContent = url;
  }

  function showEmpty(message) {
    const p = document.createElement('p');
    p.className = 'text-sm font-semibold text-ink';
    p.textContent = message;
    el.output.replaceChildren(p);
    el.output.style.backgroundColor = '';
    el.output.setAttribute('aria-label', 'QR-код ще не створено');
    el.caption.textContent = '—';
    current = null;
    [el.copyLink, el.copyImg, el.download].forEach((b) => { b.disabled = true; });
  }

  // ---------- головна дія ----------
  function generate(options) {
    const save = Boolean(options && options.save);
    el.sizeOut.textContent = el.size.value + ' px';
    updateContrast();

    const parsed = parseHttpUrl(el.url.value);
    if (parsed.error) {
      // порожнє поле не вважаємо помилкою, поки користувач не почав вводити
      showUrlError(el.url.value.trim() ? parsed.error : '');
      showEmpty(el.url.value.trim() ? 'Виправте посилання, щоб оновити код.' : 'Введи посилання, щоб створити код.');
      setStatus('');
      return;
    }
    showUrlError('');

    const settings = {
      url: parsed.url, fg: el.fg.value, bg: el.bg.value, ecc: el.ecc.value, size: Number(el.size.value),
    };
    try {
      const canvas = render(settings.url, settings.fg, settings.bg, settings.ecc, settings.size);
      current = Object.assign({ canvas }, settings);
      showCanvas(canvas, settings.url);
      [el.copyLink, el.copyImg, el.download].forEach((b) => { b.disabled = false; });
      setStatus('');
      if (save) pushHistory(settings);
    } catch (error) {
      showEmpty('Код не створено.');
      setStatus(error.message, true);
    }
  }

  function scheduleGenerate() {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => generate({ save: false }), 200);
  }

  // ---------- копіювання і завантаження ----------
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) throw new Error('copy failed');
  }

  function toBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))), 'image/png');
    });
  }

  function fileName() {
    let host = 'link';
    try { host = new URL(current.url).hostname.replace(/[^a-z0-9.-]/gi, '-'); } catch (error) { /* лишаємо link */ }
    return 'qr-' + host + '-' + current.size + 'px.png';
  }

  el.copyLink.addEventListener('click', async () => {
    if (!current) return;
    try {
      await copyText(current.url);
      setStatus('Посилання скопійовано.');
      pushHistory(current);
    } catch (error) {
      setStatus('Не вдалося скопіювати. Виділіть посилання вручну.', true);
    }
  });

  el.copyImg.addEventListener('click', async () => {
    if (!current) return;
    try {
      if (!navigator.clipboard || !window.ClipboardItem || !window.isSecureContext) throw new Error('unsupported');
      const blob = await toBlob(current.canvas);
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
      setStatus('Зображення QR-коду скопійовано.');
      pushHistory(current);
    } catch (error) {
      setStatus('Браузер не дозволяє копіювати зображення. Скористайтеся кнопкою «Завантажити PNG».', true);
    }
  });

  el.download.addEventListener('click', async () => {
    if (!current) return;
    try {
      const blob = await toBlob(current.canvas);
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = fileName();
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
      setStatus('Файл ' + link.download + ' завантажено.');
      pushHistory(current);
    } catch (error) {
      setStatus('Не вдалося створити файл.', true);
    }
  });

  // ---------- історія ----------
  function loadHistory() {
    try {
      const data = JSON.parse(window.localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(data) ? data.filter((x) => x && typeof x.url === 'string').slice(0, HISTORY_MAX) : [];
    } catch (error) {
      return [];
    }
  }

  function saveHistory(items) {
    try { window.localStorage.setItem(HISTORY_KEY, JSON.stringify(items)); } catch (error) { /* приватний режим */ }
  }

  function pushHistory(settings) {
    const entry = { url: settings.url, fg: settings.fg, bg: settings.bg, ecc: settings.ecc, size: settings.size };
    const same = (x) => x.url === entry.url && x.fg === entry.fg && x.bg === entry.bg && x.ecc === entry.ecc && x.size === entry.size;
    const items = [entry].concat(loadHistory().filter((x) => !same(x))).slice(0, HISTORY_MAX);
    saveHistory(items);
    renderHistory(items);
  }

  function renderHistory(items) {
    el.history.replaceChildren();
    items.forEach((item) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'flex min-h-12 w-full items-center gap-3 rounded-xl border border-surface-2 bg-ink p-3 text-left text-sm transition-colors hover:border-brand';

      const chip = document.createElement('span');
      chip.className = 'grid size-8 shrink-0 place-items-center rounded border border-surface-2 text-[10px] font-black';
      chip.style.backgroundColor = item.bg;
      chip.style.color = item.fg;
      chip.textContent = item.ecc;
      chip.setAttribute('aria-hidden', 'true');

      const text = document.createElement('span');
      text.className = 'min-w-0 flex-1';
      const link = document.createElement('span');
      link.className = 'block break-all font-semibold';
      link.textContent = item.url;
      const meta = document.createElement('span');
      meta.className = 'block text-xs text-muted';
      meta.textContent = item.size + ' px • корекція ' + item.ecc + ' (' + (ECC_LABEL[item.ecc] || '') + ')';
      text.append(link, meta);

      btn.append(chip, text);
      btn.setAttribute('aria-label', 'Відновити код: ' + item.url);
      btn.addEventListener('click', () => restore(item));
      li.append(btn);
      el.history.append(li);
    });
    el.historyEmpty.classList.toggle('hidden', items.length > 0);
    el.historyClear.disabled = items.length === 0;
  }

  function restore(item) {
    el.url.value = item.url;
    el.fg.value = item.fg;
    el.bg.value = item.bg;
    if (CAPACITY[item.ecc]) el.ecc.value = item.ecc;
    el.size.value = String(item.size);
    generate({ save: false });
    setStatus('Код відновлено з історії.');
  }

  el.historyClear.addEventListener('click', () => {
    saveHistory([]);
    renderHistory([]);
    setStatus('Історію очищено.');
  });

  // ---------- події форми ----------
  ['input', 'change'].forEach((type) => el.form.addEventListener(type, scheduleGenerate));
  el.form.addEventListener('submit', (event) => {
    event.preventDefault();
    window.clearTimeout(timer);
    generate({ save: true });
  });
  // «Enter» у полі URL — це submit (зберігає в історію); копіювання й завантаження теж зберігають код

  root.querySelectorAll('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => {
      el.url.value = new URL(button.dataset.preset, document.baseURI).href;
      window.clearTimeout(timer);
      generate({ save: true });
    });
  });

  // ---------- старт ----------
  renderHistory(loadHistory());
  // на хостингу підставляємо адресу цього ж сайту, а при відкритті через file:// — приклад
  el.url.value = /^https?:$/.test(window.location.protocol)
    ? new URL('index.html', document.baseURI).href
    : 'https://example.com';
  generate({ save: false });
})();
