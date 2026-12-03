// Google Analytics 4 вантажиться ЛИШЕ після згоди користувача і після події load (не шкодить Lighthouse).
(() => {
  const ID = 'G-XXXXXXXXXX';            // ← встав свій Measurement ID із GA4
  const KEY = 'analytics-consent';
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch { /* ігноруємо */ } };
  const load = () => {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date()); gtag('config', ID);
    const s = document.createElement('script'); s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`; document.head.append(s);
  };
  const saved = read();
  if (saved === 'no') return;
  if (saved === 'yes') { addEventListener('load', load); return; }

  addEventListener('load', () => {
    const box = document.createElement('div');
    box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Згода на аналітику');
    box.className = 'fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-2xl border border-white/10 bg-surface p-4 shadow-2xl';
    const p = document.createElement('p'); p.className = 'text-sm text-slate-300';
    p.textContent = 'Ми використовуємо Google Analytics, щоб бачити, які сторінки корисні. Дозволити?';
    const row = document.createElement('div'); row.className = 'mt-3 flex gap-2';
    const mk = (label, val, cls) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.className = `min-h-12 rounded-xl px-5 font-bold ${cls}`;
      b.addEventListener('click', () => { save(val); box.remove(); if (val === 'yes') load(); });
      return b;
    };
    row.append(mk('Дозволити', 'yes', 'bg-brand text-ink'), mk('Відхилити', 'no', 'border border-white/10 text-white'));
    box.append(p, row); document.body.append(box);
  });
})();
