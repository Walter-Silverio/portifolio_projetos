/* Utilitários gerais: DOM, escape de HTML, datas, dinheiro e avisos. */

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- Datas (sempre no formato ISO AAAA-MM-DD, horário local) ---------- */
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => toISO(new Date());
const parseISO = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
const addDays = (s, n) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
const addMonths = (s, n) => {
  const d = parseISO(s);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return toISO(d);
};
const diffDays = (a, b) => Math.round((parseISO(a) - parseISO(b)) / 86400000);

const fmtDate = (s, opts = { day: '2-digit', month: 'short' }) =>
  s ? parseISO(s).toLocaleDateString('pt-BR', opts).replace('.', '') : '';

const fmtDateLong = (s) =>
  s ? parseISO(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';

function relDate(s) {
  if (!s) return '';
  const d = diffDays(s, today());
  if (d === 0) return 'Hoje';
  if (d === 1) return 'Amanhã';
  if (d === -1) return 'Ontem';
  if (d < 0) return `há ${-d} dias`;
  if (d < 7) return `em ${d} dias`;
  return fmtDate(s);
}

/* Avança uma data conforme a frequência (usada em tarefas, manutenção, eventos). */
function advance(date, freq) {
  switch (freq) {
    case 'diaria': return addDays(date, 1);
    case 'semanal': return addDays(date, 7);
    case 'quinzenal': return addDays(date, 14);
    case 'mensal': return addMonths(date, 1);
    case 'trimestral': return addMonths(date, 3);
    case 'semestral': return addMonths(date, 6);
    case 'anual': return addMonths(date, 12);
    default: return date;
  }
}

/* Próxima ocorrência (>= hoje) de algo que se repete. */
function nextOccurrence(date, freq) {
  if (!date) return null;
  if (!freq || freq === 'nao' || freq === 'unica') return date;
  const t = today();
  let d = date;
  for (let i = 0; d < t && i < 5000; i++) d = advance(d, freq);
  return d;
}

function age(nasc) {
  if (!nasc) return null;
  const b = parseISO(nasc);
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a >= 0 ? a : null;
}

function nextBirthday(nasc) {
  if (!nasc) return null;
  const b = parseISO(nasc);
  const t = parseISO(today());
  const make = (y) => {
    const last = new Date(y, b.getMonth() + 1, 0).getDate();
    return new Date(y, b.getMonth(), Math.min(b.getDate(), last));
  };
  let next = make(t.getFullYear());
  if (next < t) next = make(t.getFullYear() + 1);
  const iso = toISO(next);
  return { data: iso, dias: diffDays(iso, today()), idade: next.getFullYear() - b.getFullYear() };
}

/* ---------- Dinheiro ---------- */
const money = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/* ---------- Selo de prazo ---------- */
function dueBadge(date, done) {
  if (done) return { text: 'Feito', tone: 'ok' };
  if (!date) return null;
  const d = diffDays(date, today());
  if (d < 0) return { text: `Atrasado ${-d}d`, tone: 'danger' };
  if (d === 0) return { text: 'Hoje', tone: 'warn' };
  if (d <= 3) return { text: relDate(date), tone: 'warn' };
  return { text: relDate(date), tone: 'info' };
}

function dueGroup(date) {
  if (!date) return 'Sem data';
  const d = diffDays(date, today());
  if (d < 0) return 'Atrasadas';
  if (d === 0) return 'Hoje';
  if (d <= 7) return 'Próximos 7 dias';
  return 'Mais adiante';
}

/* ---------- Telefones ---------- */
const phoneDigits = (s) => String(s || '').replace(/[^\d+]/g, '');
function whatsappLink(s) {
  let d = String(s || '').replace(/\D/g, '');
  if (d.length < 10) return null;
  if (d.length <= 11) d = '55' + d; // número brasileiro sem DDI
  return `https://wa.me/${d}`;
}

/* ---------- Aviso rápido ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  if (!el || !msg) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}
