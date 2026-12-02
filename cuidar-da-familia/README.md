# 🏡 Cuidar da Família

App web para organizar **a família e a casa** num lugar só. Funciona no navegador do computador e do celular, pode ser **instalado na tela inicial** (PWA) e funciona **offline**.

## Seções

| Seção | O que faz |
|---|---|
| 🏠 **Início** | Painel do dia: compromissos de hoje, próximos 7 dias, tarefas, contas a vencer, remédios em uso, compras, manutenções e alertas de atraso |
| 👨‍👩‍👧‍👦 **Família** | Cadastro de pessoas e pets: idade, tipo sanguíneo, alergias, plano de saúde, aviso de aniversário |
| 🩺 **Saúde** | Consultas e exames, medicamentos (horários, uso contínuo) e cartão de vacinas com próxima dose |
| 📅 **Agenda** | Compromissos por pessoa e categoria, com repetição semanal/mensal/anual |
| 🧹 **Tarefas da casa** | Rotina com responsável, cômodo e frequência. Ao marcar uma tarefa recorrente, ela se reagenda sozinha |
| 🛒 **Lista de compras** | Adição rápida com categoria automática, itens urgentes e “limpar comprados” |
| 🍲 **Cardápio da semana** | Refeições por dia e um botão que envia os ingredientes para a lista de compras |
| 💰 **Contas da casa** | Vencimentos, resumo do mês, contas atrasadas. Contas mensais se relançam ao serem pagas |
| 🔧 **Manutenção** | Revisões periódicas (ar-condicionado, filtro, caixa d’água, carro…) com próxima data automática |
| 📞 **Contatos úteis** | Médicos, escola, prestadores de serviço, com botões de Ligar e WhatsApp e números de emergência |
| 📌 **Mural de recados** | Recados da família; os fixados aparecem na tela inicial |
| ⚙️ **Ajustes** | Nome da família, backup (exportar/importar), dados de exemplo |

Em todas as seções você pode buscar e filtrar por pessoa.

## Como usar

É um site estático, sem build nem dependências.

```bash
cd cuidar-da-familia
python3 -m http.server 8000
# abra http://localhost:8000
```

Também dá para abrir o `index.html` direto no navegador. Nesse caso o modo offline e a instalação não ficam disponíveis.

**Publicar no GitHub Pages:** ative o Pages no repositório e acesse `https://<usuario>.github.io/portifolio_projetos/cuidar-da-familia/`. No celular, use “Adicionar à tela inicial” para instalar.

## Onde ficam os dados

Os dados ficam salvos **somente no navegador do aparelho** (`localStorage`). Não há servidor nem conta. Use **Ajustes → Exportar backup** para guardar uma cópia ou passar os dados para outro aparelho.

## Estrutura

```
cuidar-da-familia/
├── index.html            # casca do app
├── css/style.css         # visual (tema claro/escuro, responsivo)
├── js/util.js            # datas, dinheiro, avisos
├── js/store.js           # armazenamento local
├── js/modules.js         # definição de cada seção (campos, listas, regras)
├── js/dashboard.js       # tela inicial
├── js/settings.js        # ajustes, backup e dados de exemplo
├── js/app.js             # navegação, listas e formulários genéricos
├── manifest.webmanifest  # instalação como app
├── sw.js                 # funcionamento offline
└── icons/icon.svg
```

### Como adicionar uma nova seção

As seções são declarativas. Para criar uma nova, adicione um objeto em `MODULES` (`js/modules.js`) com os campos (`fields`) e o formato do cartão (`card`). O menu, a lista, a busca e o formulário são gerados automaticamente.

## Próximos passos sugeridos

- **Sincronizar entre os celulares da família** (Firebase ou Supabase, com login)
- Notificações de lembrete (remédios, contas, consultas)
- Anexos (fotos de receitas, exames e documentos)
- Gráfico de gastos por categoria
- Seção de **pets** dedicada (vacinas, banho/tosa, veterinário) e de **escola** (provas, lições, uniformes)
