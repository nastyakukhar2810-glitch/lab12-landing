// Форма зворотного зв’язку: валідація RegExp, маска телефону, відправка у Netlify Forms.
(() => {
  const form = document.getElementById('contact');
  const status = document.getElementById('status'), btn = form.querySelector('[type="submit"]');
  const phone = form.elements.phone, msg = form.elements.message, counter = document.getElementById('message-count');

  const RE = {
    name: /^\p{L}[\p{L}'’ʼ\- ]{1,49}$/u,                        // літери, апостроф, дефіс; 2–50 символів
    email: /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i,
    phone: /^\+380 \(\d{2}\) \d{3}-\d{2}-\d{2}$/,
  };
  const rules = {
    name: (v) => RE.name.test(v) || 'Вкажіть ім’я: 2–50 літер, без цифр.',
    email: (v) => RE.email.test(v) || 'Введіть коректну пошту, наприклад name@mail.com.',
    phone: (v) => RE.phone.test(v) || 'Введіть номер у форматі +380 (50) 123-45-67.',
    topic: (v) => !!v || 'Оберіть тему звернення.',
    message: (v) => (v.length >= 10 && v.length <= 500) || 'Напишіть від 10 до 500 символів.',
    consent: (v) => v || 'Потрібна згода на обробку даних.',
  };

  const validate = (f) => {
    const v = f.type === 'checkbox' ? f.checked : f.value.trim();
    const r = rules[f.name](v), ok = r === true;
    f.setAttribute('aria-invalid', String(!ok));
    document.getElementById(`${f.id}-err`).textContent = ok ? '' : r;
    return ok;
  };
  const fields = [...form.elements].filter((f) => rules[f.name]);

  // Маска +380 (XX) XXX-XX-XX
  const mask = (v) => {
    const d = v.replace(/^\+?380/, '').replace(/\D/g, '').replace(/^0/, '').slice(0, 9);
    if (!d) return '';
    return `+380 (${d.slice(0, 2)}${d.length > 2 ? `) ${d.slice(2, 5)}` : ''}${d.length > 5 ? `-${d.slice(5, 7)}` : ''}${d.length > 7 ? `-${d.slice(7, 9)}` : ''}`;
  };
  phone.addEventListener('input', () => { phone.value = mask(phone.value); });
  msg.addEventListener('input', () => { counter.textContent = `${msg.value.length} / 500`; });

  fields.forEach((f) => {
    f.addEventListener('blur', () => validate(f));
    f.addEventListener('input', () => { if (f.getAttribute('aria-invalid') === 'true') validate(f); });
  });

  const show = (text, ok) => { status.textContent = text; status.className = `min-h-6 font-semibold ${ok ? 'text-green-400' : 'text-red-300'}`; };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = fields.filter((f) => !validate(f));
    if (bad.length) { bad[0].focus(); show(`Виправте поля з помилками: ${bad.length}.`, false); return; }
    btn.disabled = true; btn.textContent = 'Надсилаємо…'; show('', true);
    try {
      const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString() });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset(); fields.forEach((f) => f.removeAttribute('aria-invalid')); counter.textContent = '0 / 500';
      show('Дякуємо! Повідомлення надіслано.', true);
    } catch (err) {
      console.error(err);
      show('Не вдалося надіслати повідомлення. Спробуйте пізніше.', false);
    } finally { btn.disabled = false; btn.textContent = 'Надіслати'; }
  });
})();
