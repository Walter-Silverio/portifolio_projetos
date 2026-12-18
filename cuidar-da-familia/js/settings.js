/* Ajustes: nome da família, backup, dados de exemplo. */

function renderSettings() {
  return `
    <header class="page-head"><div><h1><span aria-hidden="true">⚙️</span> Ajustes</h1>
      <p class="muted">Personalize o app e cuide dos seus dados.</p></div></header>

    <section class="card">
      <h2>Nome da família</h2>
      <form class="inline-form" data-settings-form="nome">
        <input name="nome" type="text" placeholder="Ex.: Família Silva" value="${esc(Store.data.config.nomeFamilia)}" aria-label="Nome da família">
        <button class="btn primary">Salvar</button>
      </form>
    </section>

    <section class="card">
      <h2>Backup dos dados</h2>
      <p class="muted small">Os dados ficam salvos apenas neste navegador. Exporte um arquivo de backup de vez em quando — ele também serve para passar os dados para outro celular ou computador.</p>
      <div class="btn-row">
        <button class="btn" data-settings="export">⬇️ Exportar backup</button>
        <label class="btn">⬆️ Importar backup<input type="file" accept="application/json,.json" data-settings-file hidden></label>
      </div>
    </section>

    <section class="card">
      <h2>Dados de exemplo</h2>
      <p class="muted small">Preenche o app com uma família fictícia para você conhecer as funções.</p>
      <div class="btn-row">
        <button class="btn" data-settings="demo">Carregar exemplo</button>
        <button class="btn danger ghost" data-settings="wipe">Apagar todos os dados</button>
      </div>
    </section>

    <p class="muted small center">Cuidar da Família · funciona offline e pode ser instalado na tela inicial do celular.</p>`;
}

function handleSettings(action) {
  if (action === 'export') {
    const json = JSON.stringify(Store.data, null, 2);
    const nome = `cuidar-da-familia-backup-${today()}.json`;
    if (isNativeApp()) return exportNative(json, nome);
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Backup exportado.');
  } else if (action === 'demo') {
    if (!Store.isEmpty() && !confirm('Isso vai substituir os dados atuais pelos de exemplo. Continuar?')) return;
    Store.replace(demoData());
    toast('Dados de exemplo carregados.');
    location.hash = '#/inicio';
    render();
  } else if (action === 'wipe') {
    if (!confirm('Apagar TODOS os dados deste aparelho? Essa ação não pode ser desfeita.')) return;
    Store.replace({ config: { nomeFamilia: '' } });
    toast('Todos os dados foram apagados.');
    location.hash = '#/inicio';
    render();
  }
}

/* Dentro do APK (Capacitor) não existe "download": salvamos o arquivo e abrimos
 * o menu Compartilhar do Android (Drive, WhatsApp, e-mail...). */
function isNativeApp() {
  return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}

async function exportNative(json, nome) {
  try {
    const { Filesystem, Share } = window.Capacitor.Plugins;
    const res = await Filesystem.writeFile({ path: nome, data: json, directory: 'CACHE', encoding: 'utf8' });
    await Share.share({ title: 'Backup — Cuidar da Família', dialogTitle: 'Salvar ou enviar o backup', files: [res.uri] });
  } catch (e) {
    if (!/cancel/i.test(String(e && e.message))) toast('Não foi possível exportar o backup.');
  }
}

function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('formato');
      for (const [k, v] of Object.entries(data)) {
        if (k !== 'config' && !Array.isArray(v)) throw new Error('formato');
      }
      if (!confirm('Substituir os dados atuais pelos do backup?')) return;
      Store.replace(data);
      toast('Backup importado com sucesso.');
      render();
    } catch (e) {
      toast('Arquivo inválido. Escolha um backup exportado por este app.');
    }
  };
  reader.readAsText(file);
}

function demoData() {
  const t = today();
  const d = (n) => addDays(t, n);
  const ids = { ana: uid(), carlos: uid(), lucas: uid(), bia: uid(), thor: uid() };
  const y = new Date().getFullYear();
  return {
    config: { nomeFamilia: 'Família Exemplo' },
    membros: [
      { id: ids.ana, nome: 'Ana', tipo: 'pessoa', parentesco: 'Mãe', nascimento: `${y - 38}-${d(5).slice(5)}`, tipoSanguineo: 'O+', planoSaude: 'Saúde Mais 1234', alergias: '', observacoes: '' },
      { id: ids.carlos, nome: 'Carlos', tipo: 'pessoa', parentesco: 'Pai', nascimento: `${y - 41}-03-14`, tipoSanguineo: 'A+', planoSaude: 'Saúde Mais 1235', alergias: 'Dipirona', observacoes: '' },
      { id: ids.lucas, nome: 'Lucas', tipo: 'pessoa', parentesco: 'Filho', nascimento: `${y - 9}-08-02`, tipoSanguineo: 'O+', planoSaude: 'Saúde Mais 1236', alergias: 'Camarão', observacoes: 'Escola Estrela, 4º ano. Roupa tam. 10.' },
      { id: ids.bia, nome: 'Bia', tipo: 'pessoa', parentesco: 'Filha', nascimento: `${y - 4}-11-20`, tipoSanguineo: 'A+', planoSaude: 'Saúde Mais 1237', alergias: '', observacoes: 'Creche Pequeno Mundo.' },
      { id: ids.thor, nome: 'Thor', tipo: 'pet', parentesco: 'Cachorro', nascimento: `${y - 3}-06-10`, tipoSanguineo: '', planoSaude: '', alergias: '', observacoes: 'Ração 10 kg por mês. Vet: Dra. Paula.' },
    ],
    consultas: [
      { id: uid(), tipo: 'Consulta', membro: ids.bia, titulo: 'Pediatra (rotina)', data: d(2), hora: '09:30', profissional: 'Dr. Marcos', local: 'Clínica Centro', realizada: false, notas: 'Levar caderneta de vacinação.' },
      { id: uid(), tipo: 'Exame', membro: ids.carlos, titulo: 'Hemograma completo', data: t, hora: '07:00', profissional: '', local: 'Laboratório Vida', realizada: false, notas: 'Jejum de 8h.' },
      { id: uid(), tipo: 'Dentista', membro: ids.lucas, titulo: 'Limpeza', data: d(12), hora: '15:00', profissional: 'Dra. Júlia', local: '', realizada: false, notas: '' },
      { id: uid(), tipo: 'Veterinário', membro: ids.thor, titulo: 'Vacina anual', data: d(20), hora: '10:00', profissional: 'Dra. Paula', local: 'PetVida', realizada: false, notas: '' },
    ],
    medicamentos: [
      { id: uid(), membro: ids.lucas, nome: 'Amoxicilina', dosagem: '5 ml', horarios: '08:00, 16:00, 00:00', inicio: d(-3), fim: d(4), usoContinuo: false, observacoes: 'Tomar até o fim, mesmo se melhorar.' },
      { id: uid(), membro: ids.ana, nome: 'Vitamina D', dosagem: '1 cápsula', horarios: '08:00', inicio: d(-60), fim: '', usoContinuo: true, observacoes: '' },
    ],
    vacinas: [
      { id: uid(), membro: ids.bia, vacina: 'Tríplice viral', dose: 'Reforço', data: d(-200), proximaDose: '', local: 'UBS do bairro' },
      { id: uid(), membro: ids.bia, vacina: 'Gripe (Influenza)', dose: 'Anual', data: d(-340), proximaDose: d(25), local: 'UBS do bairro' },
      { id: uid(), membro: ids.carlos, vacina: 'Antitetânica', dose: 'Reforço', data: d(-3000), proximaDose: d(650), local: '' },
    ],
    eventos: [
      { id: uid(), titulo: 'Reunião de pais', data: d(3), hora: '19:00', membro: ids.lucas, categoria: 'Escola', repete: 'nao', local: 'Escola Estrela', notas: '' },
      { id: uid(), titulo: 'Natação', data: d(-6), hora: '17:30', membro: ids.lucas, categoria: 'Lazer', repete: 'semanal', local: 'Clube', notas: 'Levar touca e toalha.' },
      { id: uid(), titulo: 'Almoço na casa da vó', data: d(5), hora: '12:00', membro: '', categoria: 'Lazer', repete: 'nao', local: '', notas: 'Levar sobremesa.' },
      { id: uid(), titulo: 'Festa junina da creche', data: d(14), hora: '15:00', membro: ids.bia, categoria: 'Escola', repete: 'nao', local: 'Creche Pequeno Mundo', notas: '' },
    ],
    tarefas: [
      { id: uid(), titulo: 'Tirar o lixo reciclável', responsavel: ids.lucas, comodo: 'Cozinha', frequencia: 'semanal', proxima: t, notas: '' },
      { id: uid(), titulo: 'Trocar roupa de cama', responsavel: ids.ana, comodo: 'Quartos', frequencia: 'semanal', proxima: d(-1), notas: '' },
      { id: uid(), titulo: 'Limpar banheiro', responsavel: ids.carlos, comodo: 'Banheiro', frequencia: 'semanal', proxima: d(2), notas: '' },
      { id: uid(), titulo: 'Regar as plantas', responsavel: ids.bia, comodo: 'Quintal / jardim', frequencia: 'diaria', proxima: t, notas: 'Com ajuda de um adulto 🙂' },
      { id: uid(), titulo: 'Dar banho no Thor', responsavel: ids.carlos, comodo: 'Quintal / jardim', frequencia: 'quinzenal', proxima: d(6), notas: '' },
      { id: uid(), titulo: 'Limpar a geladeira', responsavel: '', comodo: 'Cozinha', frequencia: 'mensal', proxima: d(10), notas: '' },
    ],
    compras: [
      { id: uid(), item: 'Leite', quantidade: '6 caixas', categoria: 'Laticínios', comprado: false, urgente: true },
      { id: uid(), item: 'Pão de forma', quantidade: '1', categoria: 'Padaria', comprado: false, urgente: false },
      { id: uid(), item: 'Banana', quantidade: '1 dúzia', categoria: 'Hortifruti', comprado: false, urgente: false },
      { id: uid(), item: 'Detergente', quantidade: '2', categoria: 'Limpeza', comprado: false, urgente: false },
      { id: uid(), item: 'Ração do Thor', quantidade: '10 kg', categoria: 'Pet', comprado: false, urgente: false },
      { id: uid(), item: 'Papel higiênico', quantidade: '12 rolos', categoria: 'Higiene', comprado: true, urgente: false },
    ],
    refeicoes: [
      { id: uid(), dia: 'seg', refeicao: 'almoco', prato: 'Arroz, feijão, frango grelhado e salada', responsavel: ids.ana, ingredientes: 'arroz, feijão, frango, alface, tomate' },
      { id: uid(), dia: 'ter', refeicao: 'jantar', prato: 'Sopa de legumes', responsavel: ids.carlos, ingredientes: 'batata, cenoura, abobrinha, cebola' },
      { id: uid(), dia: 'qua', refeicao: 'almoco', prato: 'Macarrão à bolonhesa', responsavel: ids.carlos, ingredientes: 'macarrão, carne moída, molho de tomate' },
      { id: uid(), dia: 'sex', refeicao: 'jantar', prato: 'Pizza caseira', responsavel: ids.ana, ingredientes: 'farinha, queijo, molho de tomate, orégano' },
    ],
    contas: [
      { id: uid(), descricao: 'Conta de luz', valor: 245.9, vencimento: d(4), categoria: 'Energia', responsavel: ids.carlos, recorrente: true, pago: false, notas: '' },
      { id: uid(), descricao: 'Internet', valor: 119.9, vencimento: d(-1), categoria: 'Internet / telefone', responsavel: ids.ana, recorrente: true, pago: false, notas: 'Débito automático cancelado — pagar pelo app.' },
      { id: uid(), descricao: 'Mensalidade escola', valor: 980, vencimento: d(8), categoria: 'Escola', responsavel: ids.ana, recorrente: true, pago: false, notas: '' },
      { id: uid(), descricao: 'Água', valor: 88.4, vencimento: d(-5), categoria: 'Água', responsavel: ids.carlos, recorrente: true, pago: true, pagoEm: d(-6), notas: '' },
    ],
    manutencoes: [
      { id: uid(), item: 'Trocar filtro do purificador', categoria: 'Hidráulica', frequencia: 'semestral', ultima: d(-170), proxima: d(10), profissional: '', custo: 90, notas: '' },
      { id: uid(), item: 'Limpeza do ar-condicionado', categoria: 'Ar-condicionado', frequencia: 'semestral', ultima: d(-200), proxima: d(-20), profissional: 'Clima Frio', custo: 180, notas: '' },
      { id: uid(), item: 'Limpar caixa d’água', categoria: 'Hidráulica', frequencia: 'semestral', ultima: d(-60), proxima: d(120), profissional: '', custo: 250, notas: '' },
      { id: uid(), item: 'Revisão do carro', categoria: 'Veículo', frequencia: 'anual', ultima: d(-330), proxima: d(35), profissional: 'Oficina do Zé', custo: 600, notas: '' },
    ],
    contatos: [
      { id: uid(), nome: 'Dr. Marcos', categoria: 'Saúde', funcao: 'Pediatra', telefone: '(11) 98888-1111', email: '', endereco: 'Clínica Centro', notas: '' },
      { id: uid(), nome: 'Escola Estrela', categoria: 'Escola', funcao: 'Secretaria', telefone: '(11) 3333-2222', email: 'secretaria@exemplo.com', endereco: '', notas: '' },
      { id: uid(), nome: 'João', categoria: 'Serviços da casa', funcao: 'Eletricista', telefone: '(11) 97777-3333', email: '', endereco: '', notas: 'Atende aos sábados.' },
      { id: uid(), nome: 'Vó Maria', categoria: 'Família', funcao: 'Avó', telefone: '(11) 96666-4444', email: '', endereco: '', notas: '' },
    ],
    recados: [
      { id: uid(), titulo: 'Senha do Wi-Fi', texto: 'Rede: CasaExemplo · Senha: troque-aqui', autor: ids.carlos, fixado: true, criadoEm: new Date().toISOString() },
      { id: uid(), titulo: 'Combinado das telas', texto: 'Celular e TV só depois da lição de casa. 📚', autor: ids.ana, fixado: true, criadoEm: new Date().toISOString() },
      { id: uid(), titulo: 'Thor tomou vermífugo', texto: 'Dia ' + fmtDate(d(-2)) + '. Próximo em 3 meses.', autor: ids.carlos, fixado: false, criadoEm: new Date(Date.now() - 2 * 864e5).toISOString() },
    ],
  };
}
