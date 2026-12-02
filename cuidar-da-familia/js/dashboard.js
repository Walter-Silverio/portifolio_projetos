/* Tela inicial: resumo do dia e do que vem pela frente. */

function dashRow({ href, title, sub, badge }) {
  return `<li><a href="${esc(href)}" class="dash-row">
    <span><span class="dash-title">${esc(title)}</span>${sub ? `<span class="dash-sub">${esc(sub)}</span>` : ''}</span>
    ${badge ? `<span class="badge ${esc(badge.tone || '')}">${esc(badge.text)}</span>` : ''}
  </a></li>`;
}

function dashCard(title, icon, href, rows, emptyText, extra = '') {
  return `<section class="card dash-card">
    <header class="card-head"><h2><span aria-hidden="true">${icon}</span> ${esc(title)}</h2><a href="${esc(href)}" class="see-all">Ver tudo</a></header>
    ${extra}
    ${rows.length ? `<ul class="dash-list">${rows.map(dashRow).join('')}</ul>` : `<p class="muted small">${esc(emptyText)}</p>`}
  </section>`;
}

function renderDashboard() {
  const t = today();
  const in7 = addDays(t, 7);
  const h = new Date().getHours();
  const saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const familia = Store.data.config.nomeFamilia;

  if (Store.isEmpty()) {
    return `
      <section class="hero">
        <h1>${saud}! 👋</h1>
        <p>Este é o app para cuidar da sua família e da sua casa: saúde, agenda, tarefas, compras, cardápio, contas, manutenção, contatos e recados — tudo num só lugar.</p>
        <div class="hero-actions">
          <a class="btn primary" href="#/familia">Começar cadastrando a família</a>
          <button class="btn" data-settings="demo">Ver com dados de exemplo</button>
        </div>
        <p class="muted small">Seus dados ficam salvos só neste aparelho. Você pode exportar um backup em Ajustes.</p>
      </section>
      ${renderTiles()}`;
  }

  /* --- Hoje --- */
  const hoje = [];
  for (const e of Store.all('eventos')) {
    const d = nextOccurrence(e.data, e.repete);
    if (d === t) hoje.push({ ord: e.hora || '99', href: '#/agenda', title: `${e.hora ? e.hora + ' · ' : ''}${e.titulo}`, sub: memberName(e.membro) || 'Família toda', badge: { text: e.categoria || 'Agenda', tone: 'info' } });
  }
  for (const c of Store.all('consultas')) {
    if (c.data === t && !c.realizada) hoje.push({ ord: c.hora || '99', href: '#/saude/consultas', title: `${c.hora ? c.hora + ' · ' : ''}${c.tipo}: ${c.titulo}`, sub: memberName(c.membro), badge: { text: 'Saúde', tone: 'info' } });
  }
  for (const r of Store.all('refeicoes')) {
    const dia = DIAS[(new Date().getDay() + 6) % 7][0];
    if (r.dia === dia) hoje.push({ ord: '98' + REFEICOES.findIndex((x) => x[0] === r.refeicao), href: '#/cardapio', title: `${REFEICAO_LABEL[r.refeicao] || 'Refeição'}: ${r.prato}`, sub: memberName(r.responsavel) && `Quem cozinha: ${memberName(r.responsavel)}` });
  }
  hoje.sort((a, b) => a.ord.localeCompare(b.ord));

  /* --- Próximos 7 dias --- */
  const prox = [];
  for (const e of Store.all('eventos')) {
    const d = nextOccurrence(e.data, e.repete);
    if (d > t && d <= in7) prox.push({ d, href: '#/agenda', title: e.titulo, sub: joinDot(fmtDateLong(d), e.hora, memberName(e.membro)), badge: dueBadge(d) });
  }
  for (const c of Store.all('consultas')) {
    if (!c.realizada && c.data > t && c.data <= in7) prox.push({ d: c.data, href: '#/saude/consultas', title: `${c.tipo}: ${c.titulo}`, sub: joinDot(fmtDateLong(c.data), c.hora, memberName(c.membro)), badge: dueBadge(c.data) });
  }
  for (const m of Store.all('membros')) {
    const nb = nextBirthday(m.nascimento);
    if (nb && nb.dias > 0 && nb.dias <= 7) prox.push({ d: nb.data, href: '#/familia', title: `🎂 Aniversário de ${m.nome}`, sub: joinDot(fmtDateLong(nb.data), m.tipo !== 'pet' ? `faz ${nb.idade} anos` : ''), badge: dueBadge(nb.data) });
  }
  prox.sort((a, b) => a.d.localeCompare(b.d));

  /* --- Tarefas --- */
  const tarefas = Store.all('tarefas').filter((x) => !x.feito && x.proxima && x.proxima <= t).sort(byDate('proxima'));
  /* --- Contas --- */
  const contas = Store.all('contas').filter((x) => !x.pago && x.vencimento && x.vencimento <= in7).sort(byDate('vencimento'));
  const totalContas = contas.reduce((s, c) => s + Number(c.valor || 0), 0);
  /* --- Remédios --- */
  const meds = Store.all('medicamentos').filter(medAtivo);
  /* --- Compras --- */
  const compras = Store.all('compras').filter((x) => !x.comprado);
  const urg = compras.filter((x) => x.urgente);
  /* --- Manutenção --- */
  const manut = Store.all('manutencoes').filter((x) => !x.feito && x.proxima && diffDays(x.proxima, t) <= 30).sort(byDate('proxima'));
  /* --- Mural --- */
  const fixados = Store.all('recados').filter((x) => x.fixado);

  const alertas = [];
  const atrasT = tarefas.filter((x) => x.proxima < t).length;
  const atrasC = contas.filter((x) => x.vencimento < t).length;
  if (atrasC) alertas.push(`<a href="#/financas" class="alert danger">⚠️ ${atrasC} conta(s) atrasada(s)</a>`);
  if (atrasT) alertas.push(`<a href="#/tarefas" class="alert warn">🧹 ${atrasT} tarefa(s) atrasada(s)</a>`);
  if (urg.length) alertas.push(`<a href="#/compras" class="alert warn">🛒 ${urg.length} compra(s) urgente(s)</a>`);

  return `
    <section class="hero compact">
      <h1>${saud}${familia ? ', ' + esc(familia) : ''}!</h1>
      <p class="muted">${esc(fmtDateLong(t).replace(/^./, (c) => c.toUpperCase()))}</p>
      ${alertas.length ? `<div class="alerts">${alertas.join('')}</div>` : ''}
    </section>

    <div class="dash-grid">
      ${dashCard('Hoje', '☀️', '#/agenda', hoje, 'Nada marcado para hoje. Aproveite! 😊')}
      ${dashCard('Próximos 7 dias', '📅', '#/agenda', prox.slice(0, 6), 'Nenhum compromisso na próxima semana.')}
      ${dashCard('Tarefas para hoje', '🧹', '#/tarefas', tarefas.slice(0, 6).map((x) => ({ href: '#/tarefas', title: x.titulo, sub: memberName(x.responsavel) || 'Qualquer um', badge: dueBadge(x.proxima) })), 'Tudo em dia por aqui. ✨')}
      ${dashCard('Contas a vencer', '💰', '#/financas', contas.slice(0, 6).map((x) => ({ href: '#/financas', title: x.descricao, sub: money(x.valor), badge: dueBadge(x.vencimento) })), 'Nenhuma conta vencendo nos próximos 7 dias.', contas.length ? `<p class="big-number">${esc(money(totalContas))}</p>` : '')}
      ${dashCard('Remédios em uso', '💊', '#/saude/medicamentos', meds.slice(0, 6).map((x) => ({ href: '#/saude/medicamentos', title: `${x.nome}${x.dosagem ? ' — ' + x.dosagem : ''}`, sub: joinDot(memberName(x.membro), x.horarios && '⏰ ' + x.horarios) })), 'Ninguém tomando remédio no momento.')}
      ${dashCard('Lista de compras', '🛒', '#/compras', (urg.length ? urg : compras).slice(0, 6).map((x) => ({ href: '#/compras', title: x.item, sub: x.quantidade, badge: x.urgente ? { text: 'Urgente', tone: 'danger' } : null })), 'A lista está vazia.', compras.length ? `<p class="big-number">${compras.length} <small>item(ns)</small></p>` : '')}
      ${manut.length ? dashCard('Manutenção', '🔧', '#/manutencao', manut.slice(0, 5).map((x) => ({ href: '#/manutencao', title: x.item, sub: x.categoria, badge: dueBadge(x.proxima) })), '') : ''}
      ${fixados.length ? dashCard('Mural', '📌', '#/mural', fixados.slice(0, 4).map((x) => ({ href: '#/mural', title: x.titulo, sub: x.texto })), '') : ''}
    </div>
    ${renderTiles()}`;
}

function renderTiles() {
  return `<h2 class="section-title">Todas as seções</h2>
    <nav class="tiles" aria-label="Atalhos">
      ${MODULES.map((m) => {
        const n = m.sections.reduce((s, sec) => s + Store.all(sec.collection).length, 0);
        return `<a class="tile" href="#/${m.id}"><span class="tile-ic" aria-hidden="true">${m.icon}</span><span class="tile-title">${esc(m.title)}</span><span class="tile-count">${n ? n + ' registro' + (n > 1 ? 's' : '') : 'vazio'}</span></a>`;
      }).join('')}
    </nav>`;
}
