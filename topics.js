// Каталог тем: async/await + fetch(data/topics.json), фільтрація, обробка помилок.
(() => {
  const $ = (s) => document.querySelector(s);
  const list = $('#list'), count = $('#count'), state = $('#state'), q = $('#q'), cat = $('#cat'), lvl = $('#lvl');
  let topics = [];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const fill = (sel, vals) => vals.forEach((v) => { const o = el('option', '', v); o.value = v; sel.append(o); });

  const card = (t) => {
    const li = el('li', 'rounded-2xl border border-white/10 bg-surface p-5');
    const tags = el('div', 'flex flex-wrap gap-2 text-xs font-semibold');
    tags.append(el('span', 'rounded-full bg-surface-2 px-3 py-1 text-brand', t.category), el('span', 'rounded-full bg-surface-2 px-3 py-1 text-slate-300', t.level));
    li.append(tags, el('h2', 'mt-3 text-lg font-bold text-white', t.title), el('p', 'mt-2 text-sm', t.description),
      el('p', 'mt-4 text-sm text-slate-400', `${t.questions} завдань, близько ${t.minutes} хв`));
    return li;
  };

  const render = () => {
    const s = q.value.trim().toLowerCase();
    const res = topics.filter((t) => (!cat.value || t.category === cat.value) && (!lvl.value || t.level === lvl.value)
      && (!s || `${t.title} ${t.description}`.toLowerCase().includes(s)));
    list.replaceChildren(...res.map(card));
    count.textContent = `Знайдено тем: ${res.length} з ${topics.length}`;
    state.replaceChildren();
    if (!res.length) state.append(el('p', 'rounded-xl border border-white/10 p-4', 'Нічого не знайдено. Змініть фільтри або запит.'));
  };

  const load = async () => {
    state.replaceChildren(el('p', '', 'Завантаження…'));
    try {
      const res = await fetch('data/topics.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('Неправильний формат JSON');
      topics = data;
      if (cat.options.length < 2) { fill(cat, [...new Set(topics.map((t) => t.category))]); fill(lvl, [...new Set(topics.map((t) => t.level))]); }
      render();
    } catch (err) {
      console.error(err);
      list.replaceChildren(); count.textContent = '';
      const b = el('button', 'min-h-12 rounded-xl bg-brand px-5 font-bold text-ink', 'Спробувати ще раз');
      b.type = 'button'; b.addEventListener('click', load);
      state.replaceChildren(el('p', 'mb-3 text-red-300', 'Не вдалося завантажити каталог. Перевірте з’єднання й повторіть.'), b);
    }
  };

  [q, cat, lvl].forEach((n) => n.addEventListener('input', render));
  $('#filters').addEventListener('submit', (e) => e.preventDefault());
  load();
})();
