/*
 * Definição das seções do app.
 * Cada módulo tem uma ou mais "abas" (sections), e cada aba descreve:
 *  - collection: onde os dados são guardados
 *  - fields: campos do formulário
 *  - card(item): como o item aparece na lista
 *  - sort / group / groupOrder: ordenação e agrupamento
 *  - toggle: caixinha de marcar (feito, pago, comprado...)
 *  - summary / actions / quickAdd: extras opcionais
 */

const FREQ = [
  ['unica', 'Uma vez'], ['diaria', 'Todo dia'], ['semanal', 'Toda semana'], ['quinzenal', 'A cada 15 dias'],
  ['mensal', 'Todo mês'], ['trimestral', 'A cada 3 meses'], ['semestral', 'A cada 6 meses'], ['anual', 'Todo ano'],
];
const FREQ_LABEL = Object.fromEntries(FREQ);
const REPETE = [['nao', 'Não repete'], ['semanal', 'Toda semana'], ['mensal', 'Todo mês'], ['anual', 'Todo ano']];
const DIAS = [['seg', 'Segunda'], ['ter', 'Terça'], ['qua', 'Quarta'], ['qui', 'Quinta'], ['sex', 'Sexta'], ['sab', 'Sábado'], ['dom', 'Domingo']];
const DIA_LABEL = Object.fromEntries(DIAS);
const REFEICOES = [['cafe', 'Café da manhã'], ['almoco', 'Almoço'], ['lanche', 'Lanche'], ['jantar', 'Jantar']];
const REFEICAO_LABEL = Object.fromEntries(REFEICOES);
const CAT_COMPRAS = ['Hortifruti', 'Açougue', 'Padaria', 'Laticínios', 'Mercearia', 'Bebidas', 'Limpeza', 'Higiene', 'Farmácia', 'Pet', 'Outros'];

const byText = (k) => (a, b) => String(a[k] || '').localeCompare(String(b[k] || ''), 'pt-BR');
const byDate = (k) => (a, b) => String(a[k] || '9999').localeCompare(String(b[k] || '9999'));
const joinDot = (...xs) => xs.filter(Boolean).join(' · ');

function medAtivo(m) {
  const t = today();
  if (m.inicio && m.inicio > t) return false;
  if (m.usoContinuo) return true;
  return !m.fim || m.fim >= t;
}

/* Tenta adivinhar a categoria de um item de compras pelo nome. */
const PALAVRAS_COMPRAS = {
  Hortifruti: ['banana', 'maçã', 'maca', 'tomate', 'alface', 'cebola', 'alho', 'batata', 'cenoura', 'fruta', 'laranja', 'limão', 'limao', 'verdura', 'legume', 'mamão', 'abacate'],
  Açougue: ['carne', 'frango', 'peixe', 'linguiça', 'linguica', 'bife', 'patinho', 'costela', 'presunto'],
  Padaria: ['pão', 'pao', 'bolo', 'torrada', 'biscoito', 'bolacha'],
  Laticínios: ['leite', 'queijo', 'iogurte', 'manteiga', 'requeijão', 'requeijao', 'creme de leite', 'ovo', 'ovos'],
  Mercearia: ['arroz', 'feijão', 'feijao', 'macarrão', 'macarrao', 'açúcar', 'acucar', 'café', 'cafe', 'óleo', 'oleo', 'farinha', 'sal', 'molho', 'azeite', 'aveia'],
  Bebidas: ['suco', 'refrigerante', 'água', 'agua', 'cerveja', 'vinho'],
  Limpeza: ['detergente', 'sabão', 'sabao', 'amaciante', 'água sanitária', 'desinfetante', 'esponja', 'saco de lixo', 'papel toalha', 'multiuso'],
  Higiene: ['papel higiênico', 'papel higienico', 'shampoo', 'xampu', 'sabonete', 'pasta de dente', 'creme dental', 'escova', 'desodorante', 'fralda', 'absorvente'],
  Farmácia: ['remédio', 'remedio', 'dipirona', 'paracetamol', 'curativo', 'band-aid', 'vitamina', 'termômetro'],
  Pet: ['ração', 'racao', 'areia', 'petisco'],
};
function guessCategoria(nome) {
  const n = String(nome).toLowerCase();
  for (const [cat, words] of Object.entries(PALAVRAS_COMPRAS)) if (words.some((w) => n.includes(w))) return cat;
  return 'Outros';
}

const MODULES = [
  /* ============================ FAMÍLIA ============================ */
  {
    id: 'familia', title: 'Família', icon: '👨‍👩‍👧‍👦',
    desc: 'Quem faz parte da casa — pessoas e pets — com as informações importantes sempre à mão.',
    sections: [{
      id: 'membros', collection: 'membros', title: 'Membros', noun: 'membro',
      empty: 'Cadastre as pessoas (e pets!) da casa para usar nas outras seções.',
      fields: [
        { name: 'nome', label: 'Nome', type: 'text', required: true },
        { name: 'tipo', label: 'Tipo', type: 'select', options: [['pessoa', 'Pessoa'], ['pet', 'Pet']], default: 'pessoa' },
        { name: 'parentesco', label: 'Parentesco / papel', type: 'text', placeholder: 'Mãe, filho, avó, cachorro...' },
        { name: 'nascimento', label: 'Data de nascimento', type: 'date' },
        { name: 'tipoSanguineo', label: 'Tipo sanguíneo', type: 'select', options: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
        { name: 'planoSaude', label: 'Plano de saúde / carteirinha', type: 'text' },
        { name: 'alergias', label: 'Alergias e restrições', type: 'text', full: true },
        { name: 'observacoes', label: 'Observações', type: 'textarea', full: true, placeholder: 'Tamanho de roupa, escola, veterinário...' },
      ],
      sort: (a, b) => (a.tipo === 'pet') - (b.tipo === 'pet') || byText('nome')(a, b),
      card: (it) => {
        const idade = age(it.nascimento);
        const nb = nextBirthday(it.nascimento);
        return {
          title: (it.tipo === 'pet' ? '🐾 ' : '') + it.nome,
          sub: joinDot(it.parentesco, idade != null ? `${idade} ${idade === 1 ? 'ano' : 'anos'}` : ''),
          meta: [
            it.tipoSanguineo && `Sangue ${it.tipoSanguineo}`,
            it.alergias && `⚠️ ${it.alergias}`,
            it.planoSaude && `Plano: ${it.planoSaude}`,
          ],
          badge: nb && nb.dias <= 30 ? { text: nb.dias === 0 ? '🎂 Hoje!' : `🎂 em ${nb.dias}d`, tone: 'info' } : null,
        };
      },
    }],
  },

  /* ============================ SAÚDE ============================ */
  {
    id: 'saude', title: 'Saúde', icon: '🩺',
    desc: 'Consultas, exames, remédios e vacinas de cada um.',
    sections: [
      {
        id: 'consultas', collection: 'consultas', title: 'Consultas e exames', noun: 'consulta',
        fields: [
          { name: 'tipo', label: 'Tipo', type: 'select', options: ['Consulta', 'Exame', 'Retorno', 'Terapia', 'Dentista', 'Veterinário', 'Outro'], default: 'Consulta' },
          { name: 'membro', label: 'Para quem', type: 'member', required: true },
          { name: 'titulo', label: 'Especialidade / descrição', type: 'text', required: true, placeholder: 'Pediatra, hemograma...' },
          { name: 'data', label: 'Data', type: 'date', required: true, default: today },
          { name: 'hora', label: 'Horário', type: 'time' },
          { name: 'profissional', label: 'Profissional', type: 'text' },
          { name: 'local', label: 'Local', type: 'text' },
          { name: 'realizada', label: 'Já foi realizada', type: 'checkbox' },
          { name: 'notas', label: 'Anotações (o que levar, resultado, orientações)', type: 'textarea', full: true },
        ],
        sort: byDate('data'),
        group: (it) => (it.realizada ? 'Realizadas' : it.data < today() ? 'Pendentes (data passou)' : dueGroup(it.data)),
        groupOrder: ['Pendentes (data passou)', 'Hoje', 'Próximos 7 dias', 'Mais adiante', 'Realizadas'],
        toggle: { field: 'realizada', label: 'Realizada' },
        card: (it) => ({
          title: `${it.tipo}: ${it.titulo}`,
          sub: joinDot(memberName(it.membro), it.profissional),
          meta: [joinDot(fmtDate(it.data), it.hora), it.local],
          done: it.realizada,
          badge: it.realizada ? { text: 'Realizada', tone: 'ok' } : dueBadge(it.data),
        }),
      },
      {
        id: 'medicamentos', collection: 'medicamentos', title: 'Medicamentos', noun: 'medicamento',
        fields: [
          { name: 'membro', label: 'Para quem', type: 'member', required: true },
          { name: 'nome', label: 'Medicamento', type: 'text', required: true },
          { name: 'dosagem', label: 'Dose', type: 'text', placeholder: '1 comprimido, 5 ml...' },
          { name: 'horarios', label: 'Horários', type: 'text', placeholder: '08:00, 20:00' },
          { name: 'inicio', label: 'Início', type: 'date', default: today },
          { name: 'fim', label: 'Término', type: 'date' },
          { name: 'usoContinuo', label: 'Uso contínuo', type: 'checkbox' },
          { name: 'observacoes', label: 'Observações', type: 'textarea', full: true, placeholder: 'Tomar após as refeições...' },
        ],
        sort: (a, b) => medAtivo(b) - medAtivo(a) || byText('nome')(a, b),
        group: (it) => (medAtivo(it) ? 'Em uso' : 'Encerrados ou futuros'),
        groupOrder: ['Em uso', 'Encerrados ou futuros'],
        card: (it) => ({
          title: `💊 ${it.nome}${it.dosagem ? ' — ' + it.dosagem : ''}`,
          sub: joinDot(memberName(it.membro), it.horarios && `⏰ ${it.horarios}`),
          meta: [it.usoContinuo ? 'Uso contínuo' : it.fim ? `Até ${fmtDate(it.fim)}` : '', it.observacoes],
          done: !medAtivo(it),
          badge: medAtivo(it) ? { text: 'Em uso', tone: 'ok' } : { text: 'Encerrado', tone: 'muted' },
        }),
      },
      {
        id: 'vacinas', collection: 'vacinas', title: 'Vacinas', noun: 'vacina',
        fields: [
          { name: 'membro', label: 'Para quem', type: 'member', required: true },
          { name: 'vacina', label: 'Vacina', type: 'text', required: true },
          { name: 'dose', label: 'Dose', type: 'text', placeholder: '1ª dose, reforço...' },
          { name: 'data', label: 'Data de aplicação', type: 'date' },
          { name: 'proximaDose', label: 'Próxima dose', type: 'date' },
          { name: 'local', label: 'Local', type: 'text' },
        ],
        sort: (a, b) => byText('vacina')(a, b),
        group: (it) => memberName(it.membro) || 'Sem pessoa',
        card: (it) => ({
          title: `💉 ${it.vacina}${it.dose ? ' (' + it.dose + ')' : ''}`,
          sub: joinDot(memberName(it.membro), it.data && `Aplicada em ${fmtDate(it.data, { day: '2-digit', month: 'short', year: 'numeric' })}`),
          meta: [it.proximaDose && `Próxima dose: ${fmtDate(it.proximaDose, { day: '2-digit', month: 'short', year: 'numeric' })}`, it.local],
          badge: it.proximaDose ? dueBadge(it.proximaDose) : { text: 'Em dia', tone: 'ok' },
        }),
      },
    ],
  },

  /* ============================ AGENDA ============================ */
  {
    id: 'agenda', title: 'Agenda', icon: '📅',
    desc: 'Compromissos da família: escola, reuniões, aniversários, passeios.',
    sections: [{
      id: 'eventos', collection: 'eventos', title: 'Compromissos', noun: 'compromisso',
      fields: [
        { name: 'titulo', label: 'O quê', type: 'text', required: true },
        { name: 'data', label: 'Data', type: 'date', required: true, default: today },
        { name: 'hora', label: 'Horário', type: 'time' },
        { name: 'membro', label: 'Quem', type: 'member', emptyLabel: 'Família toda' },
        { name: 'categoria', label: 'Categoria', type: 'select', options: ['Escola', 'Saúde', 'Trabalho', 'Lazer', 'Aniversário', 'Casa', 'Outro'], default: 'Outro' },
        { name: 'repete', label: 'Repetição', type: 'select', options: REPETE, default: 'nao' },
        { name: 'local', label: 'Local', type: 'text' },
        { name: 'notas', label: 'Anotações', type: 'textarea', full: true },
      ],
      sort: (a, b) => String(nextOccurrence(a.data, a.repete)).localeCompare(String(nextOccurrence(b.data, b.repete))) || byText('hora')(a, b),
      group: (it) => {
        const d = nextOccurrence(it.data, it.repete);
        if (d < today()) return 'Já passaram';
        const g = dueGroup(d);
        return g;
      },
      groupOrder: ['Hoje', 'Próximos 7 dias', 'Mais adiante', 'Já passaram'],
      card: (it) => {
        const d = nextOccurrence(it.data, it.repete);
        return {
          title: it.titulo,
          sub: joinDot(memberName(it.membro) || 'Família toda', it.categoria),
          meta: [joinDot(fmtDateLong(d), it.hora), it.local, it.repete && it.repete !== 'nao' ? `🔁 ${REPETE.find((r) => r[0] === it.repete)[1]}` : ''],
          done: d < today(),
          badge: d < today() ? { text: 'Passou', tone: 'muted' } : dueBadge(d),
        };
      },
    }],
  },

  /* ============================ TAREFAS ============================ */
  {
    id: 'tarefas', title: 'Tarefas da casa', icon: '🧹',
    desc: 'Rotina de limpeza e afazeres, com responsável e frequência. Ao marcar uma tarefa que se repete, ela é reagendada sozinha.',
    sections: [{
      id: 'tarefas', collection: 'tarefas', title: 'Tarefas', noun: 'tarefa',
      fields: [
        { name: 'titulo', label: 'Tarefa', type: 'text', required: true, placeholder: 'Trocar roupa de cama...' },
        { name: 'responsavel', label: 'Responsável', type: 'member', emptyLabel: 'Qualquer um' },
        { name: 'comodo', label: 'Cômodo', type: 'select', options: ['Geral', 'Cozinha', 'Sala', 'Quartos', 'Banheiro', 'Área de serviço', 'Quintal / jardim'], default: 'Geral' },
        { name: 'frequencia', label: 'Frequência', type: 'select', options: FREQ, default: 'semanal' },
        { name: 'proxima', label: 'Quando', type: 'date', required: true, default: today },
        { name: 'notas', label: 'Anotações', type: 'textarea', full: true },
      ],
      sort: byDate('proxima'),
      group: (it) => (it.feito ? 'Concluídas' : dueGroup(it.proxima)),
      groupOrder: ['Atrasadas', 'Hoje', 'Próximos 7 dias', 'Mais adiante', 'Concluídas'],
      toggle: {
        field: 'feito', label: 'Feito',
        apply(it, on) {
          if (on && it.frequencia && it.frequencia !== 'unica') {
            it.ultimaVez = today();
            it.proxima = advance(it.proxima && it.proxima > today() ? it.proxima : today(), it.frequencia);
            it.feito = false;
            return `Feito! Próxima vez: ${fmtDate(it.proxima)}.`;
          }
          it.feito = on;
          if (on) it.ultimaVez = today();
          return on ? 'Tarefa concluída.' : null;
        },
      },
      card: (it) => ({
        title: it.titulo,
        sub: joinDot(memberName(it.responsavel) || 'Qualquer um', it.comodo),
        meta: [FREQ_LABEL[it.frequencia], it.ultimaVez && `Última vez: ${fmtDate(it.ultimaVez)}`],
        done: it.feito,
        badge: dueBadge(it.proxima, it.feito),
      }),
    }],
  },

  /* ============================ COMPRAS ============================ */
  {
    id: 'compras', title: 'Lista de compras', icon: '🛒',
    desc: 'Lista compartilhada do mercado e da farmácia. Digite e aperte Enter para adicionar rápido.',
    sections: [{
      id: 'compras', collection: 'compras', title: 'Compras', noun: 'item', addLabel: 'Item detalhado',
      quickAdd: {
        placeholder: 'Adicionar item… (ex.: leite, 2 pacotes de arroz)',
        build: (txt) => ({ item: txt, quantidade: '', categoria: guessCategoria(txt), comprado: false, urgente: false }),
      },
      fields: [
        { name: 'item', label: 'Item', type: 'text', required: true },
        { name: 'quantidade', label: 'Quantidade', type: 'text', placeholder: '2 kg, 1 caixa...' },
        { name: 'categoria', label: 'Categoria', type: 'select', options: CAT_COMPRAS, default: 'Outros' },
        { name: 'urgente', label: 'Urgente', type: 'checkbox' },
      ],
      sort: (a, b) => b.urgente - a.urgente || byText('item')(a, b),
      group: (it) => (it.comprado ? '✔ Já no carrinho' : it.categoria || 'Outros'),
      groupOrder: [...CAT_COMPRAS, '✔ Já no carrinho'],
      toggle: { field: 'comprado', label: 'Comprado' },
      summary: () => {
        const all = Store.all('compras');
        const pend = all.filter((x) => !x.comprado).length;
        return `<div class="stat"><b>${pend}</b><span>para comprar</span></div><div class="stat"><b>${all.length - pend}</b><span>no carrinho</span></div>`;
      },
      actions: [
        {
          label: 'Limpar comprados',
          run() {
            const n = Store.all('compras').filter((x) => x.comprado).length;
            if (!n) return toast('Nenhum item marcado como comprado.');
            Store.data.compras = Store.all('compras').filter((x) => !x.comprado);
            Store.save();
            toast(`${n} ${n === 1 ? 'item removido' : 'itens removidos'}.`);
          },
        },
      ],
      card: (it) => ({
        title: it.item,
        sub: it.quantidade,
        done: it.comprado,
        badge: it.urgente && !it.comprado ? { text: 'Urgente', tone: 'danger' } : null,
      }),
    }],
  },

  /* ============================ CARDÁPIO ============================ */
  {
    id: 'cardapio', title: 'Cardápio da semana', icon: '🍲',
    desc: 'Planeje as refeições e mande os ingredientes direto para a lista de compras.',
    sections: [{
      id: 'refeicoes', collection: 'refeicoes', title: 'Refeições', noun: 'refeição',
      fields: [
        { name: 'dia', label: 'Dia', type: 'select', options: DIAS, required: true },
        { name: 'refeicao', label: 'Refeição', type: 'select', options: REFEICOES, default: 'almoco' },
        { name: 'prato', label: 'Prato', type: 'text', required: true },
        { name: 'responsavel', label: 'Quem cozinha', type: 'member', emptyLabel: '—' },
        { name: 'ingredientes', label: 'Ingredientes (separe por vírgula ou linha)', type: 'textarea', full: true },
      ],
      defaults: () => {
        const idx = (new Date().getDay() + 6) % 7; // segunda = 0
        return { dia: DIAS[idx][0] };
      },
      sort: (a, b) =>
        DIAS.findIndex((d) => d[0] === a.dia) - DIAS.findIndex((d) => d[0] === b.dia) ||
        REFEICOES.findIndex((r) => r[0] === a.refeicao) - REFEICOES.findIndex((r) => r[0] === b.refeicao),
      group: (it) => DIA_LABEL[it.dia] || 'Sem dia',
      card: (it) => ({
        title: it.prato,
        sub: joinDot(REFEICAO_LABEL[it.refeicao], memberName(it.responsavel) && `👩‍🍳 ${memberName(it.responsavel)}`),
        meta: [it.ingredientes && `Ingredientes: ${it.ingredientes.replace(/\n+/g, ', ')}`],
      }),
      actions: [
        {
          label: 'Ingredientes → compras',
          run() {
            const pend = new Set(Store.all('compras').filter((x) => !x.comprado).map((x) => x.item.trim().toLowerCase()));
            let n = 0;
            for (const r of Store.all('refeicoes')) {
              for (const raw of String(r.ingredientes || '').split(/[,\n;]+/)) {
                const ing = raw.trim();
                if (!ing || pend.has(ing.toLowerCase())) continue;
                pend.add(ing.toLowerCase());
                Store.all('compras').push({ id: uid(), item: ing, quantidade: '', categoria: guessCategoria(ing), comprado: false, urgente: false });
                n++;
              }
            }
            Store.save();
            toast(n ? `${n} ingrediente(s) adicionados à lista de compras.` : 'Os ingredientes já estão na lista.');
          },
        },
        {
          label: 'Limpar semana',
          run() {
            if (!Store.all('refeicoes').length) return;
            if (!confirm('Apagar todo o cardápio da semana?')) return;
            Store.data.refeicoes = [];
            Store.save();
            toast('Cardápio limpo.');
          },
        },
      ],
    }],
  },

  /* ============================ FINANÇAS ============================ */
  {
    id: 'financas', title: 'Contas da casa', icon: '💰',
    desc: 'Contas a pagar e vencimentos. Contas mensais se relançam sozinhas para o mês seguinte quando pagas.',
    sections: [{
      id: 'contas', collection: 'contas', title: 'Contas', noun: 'conta',
      fields: [
        { name: 'descricao', label: 'Descrição', type: 'text', required: true, placeholder: 'Conta de luz, escola...' },
        { name: 'valor', label: 'Valor (R$)', type: 'money', required: true },
        { name: 'vencimento', label: 'Vencimento', type: 'date', required: true, default: today },
        { name: 'categoria', label: 'Categoria', type: 'select', options: ['Moradia', 'Energia', 'Água', 'Gás', 'Internet / telefone', 'Escola', 'Saúde', 'Mercado', 'Transporte', 'Cartão', 'Lazer', 'Outros'], default: 'Outros' },
        { name: 'responsavel', label: 'Quem paga', type: 'member', emptyLabel: '—' },
        { name: 'recorrente', label: 'Repete todo mês', type: 'checkbox' },
        { name: 'notas', label: 'Anotações (código de barras, forma de pagamento...)', type: 'textarea', full: true },
      ],
      // Pagas: mais recentes primeiro; em aberto: vencimento mais próximo primeiro.
      sort: (a, b) => (a.pago && b.pago ? byDate('vencimento')(b, a) : byDate('vencimento')(a, b)),
      group: (it) => {
        if (it.pago) return 'Pagas';
        if (it.vencimento < today()) return 'Atrasadas';
        return it.vencimento.slice(0, 7) === today().slice(0, 7) ? 'A pagar este mês' : 'Próximos meses';
      },
      groupOrder: ['Atrasadas', 'A pagar este mês', 'Próximos meses', 'Pagas'],
      toggle: {
        field: 'pago', label: 'Pago',
        apply(it, on) {
          it.pago = on;
          it.pagoEm = on ? today() : '';
          if (on && it.recorrente && !it.proximaGerada) {
            Store.all('contas').push({ ...it, id: uid(), pago: false, pagoEm: '', proximaGerada: false, vencimento: addMonths(it.vencimento, 1) });
            it.proximaGerada = true;
            return 'Conta paga. A do próximo mês já foi lançada.';
          }
          return on ? 'Conta marcada como paga.' : null;
        },
      },
      summary: () => {
        const mes = today().slice(0, 7);
        const doMes = Store.all('contas').filter((c) => (c.vencimento || '').slice(0, 7) === mes);
        const total = doMes.reduce((s, c) => s + Number(c.valor || 0), 0);
        const pago = doMes.filter((c) => c.pago).reduce((s, c) => s + Number(c.valor || 0), 0);
        const atras = Store.all('contas').filter((c) => !c.pago && c.vencimento < today());
        const nomeMes = parseISO(today()).toLocaleDateString('pt-BR', { month: 'long' });
        return `
          <div class="stat"><b>${esc(money(total))}</b><span>total de ${esc(nomeMes)}</span></div>
          <div class="stat ok"><b>${esc(money(pago))}</b><span>já pago</span></div>
          <div class="stat"><b>${esc(money(total - pago))}</b><span>falta pagar</span></div>
          <div class="stat ${atras.length ? 'danger' : ''}"><b>${atras.length}</b><span>atrasada(s)</span></div>`;
      },
      card: (it) => ({
        title: it.descricao,
        sub: joinDot(money(it.valor), it.categoria, memberName(it.responsavel)),
        meta: [it.pago ? `Pago em ${fmtDate(it.pagoEm)}` : `Vence ${fmtDate(it.vencimento, { day: '2-digit', month: 'short', year: 'numeric' })}`, it.recorrente && '🔁 Mensal'],
        done: it.pago,
        badge: it.pago ? { text: 'Pago', tone: 'ok' } : dueBadge(it.vencimento),
      }),
    }],
  },

  /* ============================ MANUTENÇÃO ============================ */
  {
    id: 'manutencao', title: 'Manutenção da casa', icon: '🔧',
    desc: 'Revisões e cuidados periódicos: filtro, ar-condicionado, caixa d’água, carro, dedetização...',
    sections: [{
      id: 'manutencoes', collection: 'manutencoes', title: 'Manutenções', noun: 'manutenção',
      fields: [
        { name: 'item', label: 'O que', type: 'text', required: true, placeholder: 'Limpar caixa d’água...' },
        { name: 'categoria', label: 'Categoria', type: 'select', options: ['Elétrica', 'Hidráulica', 'Ar-condicionado', 'Eletrodomésticos', 'Veículo', 'Jardim', 'Dedetização', 'Segurança', 'Outros'], default: 'Outros' },
        { name: 'frequencia', label: 'Frequência', type: 'select', options: FREQ, default: 'semestral' },
        { name: 'ultima', label: 'Última vez', type: 'date' },
        { name: 'proxima', label: 'Próxima', type: 'date', required: true },
        { name: 'profissional', label: 'Profissional / empresa', type: 'text' },
        { name: 'custo', label: 'Custo estimado (R$)', type: 'money' },
        { name: 'notas', label: 'Anotações', type: 'textarea', full: true },
      ],
      sort: byDate('proxima'),
      group: (it) => (it.feito ? 'Concluídas' : diffDays(it.proxima, today()) < 0 ? 'Atrasadas' : diffDays(it.proxima, today()) <= 30 ? 'Próximos 30 dias' : 'Mais adiante'),
      groupOrder: ['Atrasadas', 'Próximos 30 dias', 'Mais adiante', 'Concluídas'],
      toggle: {
        field: 'feito', label: 'Feito',
        apply(it, on) {
          if (on && it.frequencia && it.frequencia !== 'unica') {
            it.ultima = today();
            it.proxima = advance(today(), it.frequencia);
            it.feito = false;
            return `Registrado! Próxima: ${fmtDate(it.proxima, { day: '2-digit', month: 'short', year: 'numeric' })}.`;
          }
          it.feito = on;
          if (on) it.ultima = today();
          return null;
        },
      },
      card: (it) => ({
        title: it.item,
        sub: joinDot(it.categoria, FREQ_LABEL[it.frequencia], it.profissional),
        meta: [it.ultima && `Última: ${fmtDate(it.ultima, { day: '2-digit', month: 'short', year: 'numeric' })}`, it.custo ? `~${money(it.custo)}` : ''],
        done: it.feito,
        badge: dueBadge(it.proxima, it.feito),
      }),
    }],
  },

  /* ============================ CONTATOS ============================ */
  {
    id: 'contatos', title: 'Contatos úteis', icon: '📞',
    desc: 'Médicos, escola, emergência, prestadores de serviço — tudo num lugar só.',
    sections: [{
      id: 'contatos', collection: 'contatos', title: 'Contatos', noun: 'contato',
      fields: [
        { name: 'nome', label: 'Nome', type: 'text', required: true },
        { name: 'categoria', label: 'Categoria', type: 'select', options: ['Emergência', 'Saúde', 'Escola', 'Serviços da casa', 'Família', 'Trabalho', 'Outros'], default: 'Outros' },
        { name: 'funcao', label: 'Função', type: 'text', placeholder: 'Pediatra, eletricista, diarista...' },
        { name: 'telefone', label: 'Telefone', type: 'tel' },
        { name: 'email', label: 'E-mail', type: 'email' },
        { name: 'endereco', label: 'Endereço', type: 'text', full: true },
        { name: 'notas', label: 'Anotações', type: 'textarea', full: true },
      ],
      sort: byText('nome'),
      group: (it) => it.categoria || 'Outros',
      groupOrder: ['Emergência', 'Saúde', 'Escola', 'Serviços da casa', 'Família', 'Trabalho', 'Outros'],
      summary: () => `
        <a class="stat link" href="tel:192"><b>192</b><span>SAMU</span></a>
        <a class="stat link" href="tel:193"><b>193</b><span>Bombeiros</span></a>
        <a class="stat link" href="tel:190"><b>190</b><span>Polícia</span></a>
        <a class="stat link" href="tel:188"><b>188</b><span>CVV</span></a>`,
      card: (it) => {
        const links = [];
        if (it.telefone) {
          links.push({ href: `tel:${phoneDigits(it.telefone)}`, text: 'Ligar' });
          const wa = whatsappLink(it.telefone);
          if (wa) links.push({ href: wa, text: 'WhatsApp', external: true });
        }
        return {
          title: it.nome,
          sub: joinDot(it.funcao, it.telefone),
          meta: [it.email, it.endereco],
          links,
        };
      },
    }],
  },

  /* ============================ MURAL ============================ */
  {
    id: 'mural', title: 'Mural de recados', icon: '📌',
    desc: 'Recados, senhas do Wi-Fi, combinados da família e lembretes gerais.',
    sections: [{
      id: 'recados', collection: 'recados', title: 'Recados', noun: 'recado',
      fields: [
        { name: 'titulo', label: 'Título', type: 'text', required: true },
        { name: 'texto', label: 'Recado', type: 'textarea', full: true },
        { name: 'autor', label: 'De', type: 'member', emptyLabel: '—' },
        { name: 'fixado', label: 'Fixar no topo e na tela inicial', type: 'checkbox' },
      ],
      sort: (a, b) => b.fixado - a.fixado || String(b.criadoEm || '').localeCompare(String(a.criadoEm || '')),
      group: (it) => (it.fixado ? '📌 Fixados' : 'Recados'),
      card: (it) => ({
        title: it.titulo,
        sub: joinDot(memberName(it.autor) && `De ${memberName(it.autor)}`, it.criadoEm && fmtDate(it.criadoEm.slice(0, 10))),
        meta: [it.texto],
      }),
    }],
  },
];
