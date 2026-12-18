/* Núcleo do app: navegação, listas genéricas e formulários. */

const ui = { mod: 'inicio', sec: null, section: null, q: '', member: '' };

const findModule = (id) => MODULES.find((m) => m.id === id);

/* ---------------- Navegação ---------------- */
function buildNav() {
  const items = [{ id: 'inicio', title: 'Início', icon: '🏠' }, ...MODULES, { id: 'ajustes', title: 'Ajustes', icon: '⚙️' }];
  $('#drawer').innerHTML = `
    <ul>${items.map((m) => `<li><a href="#/${m.id}" data-nav="${m.id}"><span class="nav-ic" aria-hidden="true">${m.icon}</span>${esc(m.title)}</a></li>`).join('')}</ul>
    <p class="drawer-foot">🔒 Seus dados ficam salvos neste aparelho.</p>`;
}

function openDrawer(open) {
  document.body.classList.toggle('drawer-open', open);
  $('#scrim').hidden = !open;
  $('#menuBtn').setAttribute('aria-expanded', String(open));
}

function route() {
  const [, mod = 'inicio', sec = null] = (location.hash || '#/inicio').split('/');
  if (mod !== ui.mod || sec !== ui.sec) {
    ui.q = '';
    ui.member = '';
  }
  ui.mod = mod;
  ui.sec = sec;
  render();
  openDrawer(false);
  window.scrollTo(0, 0);
}

function render() {
  const view = $('#view');
  const mod = findModule(ui.mod);
  ui.section = null;
  if (ui.mod === 'ajustes') {
    view.innerHTML = renderSettings();
  } else if (mod) {
    view.innerHTML = renderModule(mod);
    renderList();
  } else {
    ui.mod = 'inicio';
    view.innerHTML = renderDashboard();
  }
  const nome = Store.data.config.nomeFamilia;
  $('#brandName').textContent = nome || 'Cuidar da Família';
  document.title = (mod ? mod.title + ' · ' : '') + 'Cuidar da Família';
  $$('[data-nav]').forEach((a) => {
    const on = a.dataset.nav === ui.mod;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

/* ---------------- Tela de um módulo ---------------- */
function renderModule(mod) {
  const sec = mod.sections.find((s) => s.id === ui.sec) || mod.sections[0];
  ui.section = sec;
  const tabs = mod.sections.length > 1
    ? `<nav class="tabs" aria-label="Abas de ${esc(mod.title)}">${mod.sections.map((s) =>
        `<a href="#/${mod.id}/${s.id}" class="${s === sec ? 'active' : ''}" ${s === sec ? 'aria-current="page"' : ''}>${esc(s.title)} <span class="count">${Store.all(s.collection).length}</span></a>`).join('')}</nav>`
    : '';
  const membros = Store.all('membros');
  const hasMember = sec.fields.some((f) => f.type === 'member') && membros.length > 0;
  const memberSelect = hasMember
    ? `<select id="memberFilter" aria-label="Filtrar por pessoa"><option value="">Todos</option>${membros.map((m) => `<option value="${esc(m.id)}" ${ui.member === m.id ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select>`
    : '';

  return `
    <header class="page-head">
      <div><h1><span aria-hidden="true">${mod.icon}</span> ${esc(mod.title)}</h1><p class="muted">${esc(mod.desc)}</p></div>
      <button class="btn primary" data-add>+ ${esc(sec.addLabel || 'Adicionar')}</button>
    </header>
    ${tabs}
    ${sec.summary ? `<div class="summary">${sec.summary()}</div>` : ''}
    ${sec.quickAdd ? `<form class="quick" data-quick><input name="q" type="text" placeholder="${esc(sec.quickAdd.placeholder)}" aria-label="${esc(sec.quickAdd.placeholder)}" autocomplete="off" required><button class="btn primary">Adicionar</button></form>` : ''}
    <div class="toolbar">
      <input type="search" id="q" placeholder="Buscar..." value="${esc(ui.q)}" aria-label="Buscar">
      ${memberSelect}
      ${(sec.actions || []).map((a, i) => `<button class="btn ghost" data-action="${i}">${esc(a.label)}</button>`).join('')}
    </div>
    <div id="list"></div>`;
}

function searchText(sec, it) {
  return sec.fields.map((f) => {
    const v = it[f.name];
    if (f.type === 'member') return memberName(v);
    if (f.type === 'select' && Array.isArray(f.options)) {
      const o = f.options.find((x) => (Array.isArray(x) ? x[0] : x) === v);
      return Array.isArray(o) ? o[1] : v;
    }
    return typeof v === 'boolean' ? '' : v;
  }).join(' ').toLowerCase();
}

function renderList() {
  const sec = ui.section;
  const box = $('#list');
  if (!sec || !box) return;
  let items = Store.all(sec.collection).slice();
  const q = ui.q.trim().toLowerCase();
  if (q) items = items.filter((it) => searchText(sec, it).includes(q));
  if (ui.member) {
    const mf = sec.fields.filter((f) => f.type === 'member').map((f) => f.name);
    items = items.filter((it) => mf.some((k) => it[k] === ui.member));
  }
  items.sort(sec.sort || ((a, b) => String(a[sec.fields[0].name] || '').localeCompare(String(b[sec.fields[0].name] || ''), 'pt-BR')));

  if (!items.length) {
    box.innerHTML = `<div class="empty">
      <p>${q || ui.member ? 'Nada encontrado com esse filtro.' : esc(sec.empty || `Nenhum(a) ${sec.noun} cadastrado(a) ainda.`)}</p>
      ${q || ui.member ? '' : `<button class="btn primary" data-add>+ Adicionar ${esc(sec.noun)}</button>`}
    </div>`;
    return;
  }

  const groups = new Map();
  for (const it of items) {
    const g = sec.group ? sec.group(it) : '';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(it);
  }
  let keys = [...groups.keys()];
  if (sec.groupOrder) {
    const idx = (k) => (sec.groupOrder.indexOf(k) === -1 ? 999 : sec.groupOrder.indexOf(k));
    keys.sort((a, b) => idx(a) - idx(b));
  }
  box.innerHTML = keys.map((k) => `
    ${k ? `<h2 class="group-title">${esc(k)} <span class="count">${groups.get(k).length}</span></h2>` : ''}
    <ul class="items">${groups.get(k).map((it) => itemHtml(sec, it)).join('')}</ul>`).join('');
}

function itemHtml(sec, it) {
  const c = sec.card(it);
  const meta = (c.meta || []).filter(Boolean);
  const checked = sec.toggle && it[sec.toggle.field];
  return `<li class="item${c.done ? ' is-done' : ''}">
    ${sec.toggle ? `<label class="check"><input type="checkbox" data-toggle="${esc(it.id)}" ${checked ? 'checked' : ''} aria-label="${esc(sec.toggle.label)}: ${esc(c.title)}"><span aria-hidden="true"></span></label>` : ''}
    <button type="button" class="item-body" data-edit="${esc(it.id)}" aria-label="Editar ${esc(c.title)}">
      <span class="item-title">${esc(c.title)}</span>
      ${c.sub ? `<span class="item-sub">${esc(c.sub)}</span>` : ''}
      ${meta.length ? `<span class="item-meta">${meta.map((m) => `<span>${esc(m)}</span>`).join('')}</span>` : ''}
    </button>
    ${c.badge || (c.links && c.links.length) ? `<div class="item-side">
      ${c.badge ? `<span class="badge ${esc(c.badge.tone || '')}">${esc(c.badge.text)}</span>` : ''}
      ${(c.links || []).map((l) => `<a class="btn small ghost" href="${esc(l.href)}" ${l.external ? 'target="_blank" rel="noopener"' : ''}>${esc(l.text)}</a>`).join('')}
    </div>` : ''}
  </li>`;
}

/* ---------------- Formulário (modal) ---------------- */
function optionList(f) {
  if (f.type === 'member') {
    return [['', f.emptyLabel || 'Selecione...'], ...Store.all('membros').map((m) => [m.id, m.nome])];
  }
  return f.options.map((o) => (Array.isArray(o) ? o : [o, o || '—']));
}

function fieldHtml(f, val) {
  const id = 'f_' + f.name;
  const req = f.required ? 'required' : '';
  const label = `<label for="${id}">${esc(f.label)}${f.required ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>`;
  const cls = `field${f.full ? ' full' : ''}`;
  const ph = f.placeholder ? `placeholder="${esc(f.placeholder)}"` : '';
  switch (f.type) {
    case 'textarea':
      return `<div class="${cls}">${label}<textarea id="${id}" name="${f.name}" rows="3" ${ph} ${req}>${esc(val)}</textarea></div>`;
    case 'select':
    case 'member': {
      const opts = optionList(f);
      const extra = f.type === 'member' && !Store.all('membros').length ? '<small class="hint">Cadastre pessoas em “Família” para escolher aqui.</small>' : '';
      return `<div class="${cls}">${label}<select id="${id}" name="${f.name}" ${req}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(val ?? '') === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>${extra}</div>`;
    }
    case 'checkbox':
      return `<div class="${cls} check-field"><label><input type="checkbox" id="${id}" name="${f.name}" ${val ? 'checked' : ''}> ${esc(f.label)}</label></div>`;
    case 'money':
      return `<div class="${cls}">${label}<input id="${id}" name="${f.name}" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(val)}" ${ph} ${req}></div>`;
    default:
      return `<div class="${cls}">${label}<input id="${id}" name="${f.name}" type="${f.type}" value="${esc(val)}" ${ph} ${req}></div>`;
  }
}

function openForm(sec, id) {
  const editing = id ? Store.get(sec.collection, id) : null;
  const data = editing ? { ...editing } : {};
  if (!editing) {
    for (const f of sec.fields) {
      if (f.default !== undefined) data[f.name] = typeof f.default === 'function' ? f.default() : f.default;
    }
    Object.assign(data, sec.defaults ? sec.defaults() : {});
    if (ui.member) {
      const mf = sec.fields.find((f) => f.type === 'member');
      if (mf) data[mf.name] = ui.member;
    }
  }

  const dlg = $('#modal');
  dlg.innerHTML = `
    <form class="form" id="itemForm">
      <header class="form-head">
        <h2>${editing ? 'Editar' : 'Novo(a)'} ${esc(sec.noun)}</h2>
        <button type="button" class="icon-btn" data-close aria-label="Fechar">✕</button>
      </header>
      <div class="form-grid">${sec.fields.map((f) => fieldHtml(f, data[f.name])).join('')}</div>
      <footer class="form-foot">
        ${editing ? '<button type="button" class="btn danger ghost" data-delete>Excluir</button>' : ''}
        <span class="spacer"></span>
        <button type="button" class="btn" data-close>Cancelar</button>
        <button type="submit" class="btn primary">Salvar</button>
      </footer>
    </form>`;

  const form = $('#itemForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const out = {};
    for (const f of sec.fields) {
      const el = form.elements[f.name];
      if (!el) continue;
      if (f.type === 'checkbox') out[f.name] = el.checked;
      else if (f.type === 'money' || f.type === 'number') out[f.name] = el.value === '' ? '' : Number(el.value);
      else out[f.name] = el.value.trim();
    }
    const item = Object.assign(editing ? { ...editing } : {}, out);
    if (!editing && sec.toggle) item[sec.toggle.field] = false;
    Store.upsert(sec.collection, item);
    dlg.close();
    toast(editing ? 'Alterações salvas.' : 'Adicionado!');
    render();
  });
  $$('[data-close]', form).forEach((b) => b.addEventListener('click', () => dlg.close()));
  const del = $('[data-delete]', form);
  if (del) {
    del.addEventListener('click', () => {
      if (!confirm('Excluir este registro?')) return;
      Store.remove(sec.collection, editing.id);
      dlg.close();
      toast('Excluído.');
      render();
    });
  }
  dlg.showModal();
  const first = $('input:not([type=checkbox]), select, textarea', form);
  if (first && window.matchMedia('(pointer: fine)').matches) first.focus();
}

/* ---------------- Eventos ---------------- */
function bindEvents() {
  $('#menuBtn').addEventListener('click', () => openDrawer(!document.body.classList.contains('drawer-open')));
  $('#scrim').addEventListener('click', () => openDrawer(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openDrawer(false); });

  const dlg = $('#modal');
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  const view = $('#view');
  view.addEventListener('click', (e) => {
    const t = e.target.closest('[data-add],[data-edit],[data-action],[data-settings]');
    if (!t) return;
    if (t.hasAttribute('data-add') && ui.section) openForm(ui.section);
    else if (t.dataset.edit && ui.section) openForm(ui.section, t.dataset.edit);
    else if (t.dataset.action && ui.section) {
      ui.section.actions[Number(t.dataset.action)].run();
      render();
    } else if (t.dataset.settings) handleSettings(t.dataset.settings);
  });

  view.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.toggle && ui.section) {
      const sec = ui.section;
      const it = Store.get(sec.collection, t.dataset.toggle);
      if (!it) return;
      const msg = sec.toggle.apply ? sec.toggle.apply(it, t.checked) : ((it[sec.toggle.field] = t.checked), null);
      Store.save();
      if (msg) toast(msg);
      render();
    } else if (t.id === 'memberFilter') {
      ui.member = t.value;
      renderList();
    } else if (t.hasAttribute('data-settings-file') && t.files[0]) {
      importBackup(t.files[0]);
      t.value = '';
    }
  });

  view.addEventListener('input', (e) => {
    if (e.target.id === 'q') {
      ui.q = e.target.value;
      renderList();
    }
  });

  view.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.hasAttribute('data-quick') && ui.section) {
      e.preventDefault();
      const txt = f.elements.q.value.trim();
      if (!txt) return;
      Store.upsert(ui.section.collection, ui.section.quickAdd.build(txt));
      render();
      const inp = $('[data-quick] input');
      if (inp) inp.focus();
    } else if (f.dataset.settingsForm === 'nome') {
      e.preventDefault();
      Store.data.config.nomeFamilia = f.elements.nome.value.trim();
      Store.save();
      toast('Nome salvo.');
      render();
    }
  });

  window.addEventListener('hashchange', route);
  window.addEventListener('storage', (e) => { if (e.key === Store.KEY) { Store.load(); render(); } });
}

/* ---------------- Início ---------------- */
Store.load();
buildNav();
bindEvents();
route();

// No APK os arquivos já estão dentro do app; o service worker só é usado na versão web.
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
