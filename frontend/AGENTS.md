# AGENTS.md

Instruções e convenções do projeto **Poã Frontend**.

## Stack e Bibliotecas
- **React + Vite**
- **styled-components** (não usar arquivos `.css`; estilos globais e tokens ficam em `src/styles/GlobalStyle.js`)
- **react-router-dom** (`BrowserRouter`, `Routes`, `Route`, `NavLink`, `Navigate`)
- **lucide-react** para todos os ícones

## Paleta de Cores (`GlobalStyle.js`)
- `--azul: #0e4194` (`--bg-nav`)
- `--laranja: #e68a16` (`--accent`)
- `--tinta: #1b2440` (`--text-primary`)
- `--areia: #f5f2ea` (`--bg-app`)
- `--papel: #fcfbf7` (`--bg-surface`)
- `--grafite: #4f5b73` (`--text-secondary`)
- `--linha: #e0dccf` (`--border-color`)
- `--erro: #a8340f` (`--danger`)

## Arquitetura e Componentização
- `src/components/ui/`: componentes reutilizáveis (`Button`, `Input`, `Card`, `Modal`, `ConfirmModal`).
- `src/components/layout/`: estrutura do dashboard (`DashboardContainer`, `NavSection`).
- `src/pages/`: cada página é um componente isolado (`LoginPage`, `DashboardPage`, `ProjetosPage`, `AgendaPage`, `UsuariosPage`, `OrgaosPage`, `ContatosPage`).
- `src/services/`: arquivos JS assíncronos (`orgaosService.js`, `usuariosService.js`) que funcionam inicialmente como mock e depois serão substituídos por requisições HTTP ao backend.
- `src/context/`: contextos globais (`AuthContext.jsx`).

## Regras de UX e Formulários
- Todos os formulários devem abrir sobre os outros elementos usando `<Modal>`.
- Ao cancelar um formulário ou excluir um registro, exibir `<ConfirmModal>` antes de confirmar a ação.
- Controle de acesso na `NavSection`:
  - `colaborador`: vê `Dashboard`, `Projetos` e `Agenda`.
  - `gestor` e `socio`: veem `Dashboard`, `Projetos`, `Agenda`, `Usuários`, `Órgãos de Aprovação` e `Contatos`.

## Padrão de Código
- **Funções nomeadas**: usar sempre `function nome() {}`.
- **Funções callback**: usar sempre arrow functions `() => {}` (ex.: em `.map()`, `.filter()`, `onClick`, `onChange`, `useEffect`).

## Contatos e Pedidos (03/12/2026)
- **Contatos** (`ContatosPage` + `services/contatosService.js`): clientes com `nome` (obrigatório), `email` e `telefone` (opcionais). Persistidos em `localStorage` (`poa_contatos`).
- **Pedidos/Projetos** (`ProjetosPage` + `services/projetosService.js`): cada pedido tem nome, cliente (contato), responsáveis e colaboradores (usuários), órgãos de aprovação, lista de tarefas e datas de início/término de **cada etapa**.
- **Etapas do kanban** (ordem fixa em `ETAPAS`): Viabilidade → Estudo Preliminar → IPHAN → Legal → Anteprojeto → Executivo → Obra e pós-obra.
- **Arrastar e soltar:** ao mover o card, `moverPedido()` marca `concluidoEm = hoje` nas etapas que ficaram para trás, preenche o `inicio` da etapa destino se estiver vazio e reajusta o `fim` se o prazo já venceu. Voltar etapa limpa as conclusões reabertas.
- Persistência em `localStorage` (`poa_pedidos`); ao conectar o backend, trocar o corpo das funções por chamadas HTTP mantendo as assinaturas.

## Padrão de UI — ícones e botões (03/12/2026)
Fonte única: `src/styles/designTokens.js` (importar sempre daqui, nunca número solto).

### Ícones (`lucide-react`)
- Tamanhos padronizados em `ICONE`: `xs:14` (metadados/badges), `sm:16` (campos e botões pequenos), `md:18` (botões médios/navegação), `lg:20` (destaques).
- Espessura padrão: `ICONE_STROKE` (2.2) em todos os ícones.
- Ícone de campo (`Input`) e de navegação já usam os tokens.

### Botões (`components/ui/Button.jsx`)
- Variantes: `primary` (gradiente laranja), `secondary` (branco com borda), `ghost`, `perigo` (gradiente vermelho).
- Tamanhos: `sm` (34px) e `md` (42px). Formato **pill** (`border-radius: 999px`).
- O tamanho do ícone dentro do botão é definido pelo CSS (16px no `sm`, 18px no `md`) — não precisa passar `size` no ícone.
- Hover: lift de 1px + sombra; foco visível (`:focus-visible`); `disabled` com opacidade 0.55.
- Exemplo: `<Button variant="secondary" size="sm"><Pencil /> Editar</Button>`

### Botão de ícone (`components/ui/IconButton.jsx`)
- Para ações em cards/listas (editar, excluir, avançar). Circular, `size="sm|md"`, `tom="neutro|perigo"`.
- Sempre com `aria-label` (e `title` quando fizer sentido).
- Exemplo: `<IconButton tom="perigo" aria-label="Excluir"><Trash2 /></IconButton>`

### Regras
- Cores sempre por variável CSS (`var(--azul)`, `var(--laranja)`…) — nunca hex solto em componente novo.
- Não criar botão/estilo de ícone local na página: reutilizar `Button`/`IconButton`.

## Conclusão de projetos (03/12/2026)
- **Zona "Concluir"** no fim do kanban: arrastar um card para lá abre a confirmação; confirmando, o pedido recebe `concluidoEm` (e a etapa atual ganha `concluidoEm = hoje`).
- Cards na **última etapa** (Obra e pós-obra) também têm um botão de concluir no rodapé.
- Pedidos concluídos **saem do kanban** e aparecem na seção **Concluídos** (lista com cliente, etapa, data e responsáveis), com ações **Reabrir** (`concluidoEm = null`, volta para a etapa anterior) e Excluir.
- `moverPedido()` ignora pedidos concluídos (retorna `null`); reabra antes de mover.
- A Agenda não mostra prazos de pedidos concluídos.

## Ajustes do kanban (03/12/2026 — 2ª rodada)
- **Botão primário:** texto em `var(--areia)` (antes era tinta) para contraste no laranja.
- **Timeline no formulário:** 7 segmentos + colunas com nome da etapa e **datas visíveis** (`dd/mm/aa – dd/mm/aa`) dentro do modal de visualizar/editar (não fica mais no card). Etapas concluídas mostram `✓ dd/mm/aa` em verde. Verde = concluída, laranja = atual, cinza = futura; `title` mostra início/término/conclusão.
- **Ícone de editar virou `Eye` (Visualizar)** nos cards e nas listas de concluídos/cancelados.
- **Cancelar = lixeira do card:** não existe botão separado — a lixeira (Trash2) abre a confirmação de cancelamento e envia o pedido para a lista de cancelados. Nas listas, a lixeira exclui o registro de vez.
- **Tarefas com prazo:** `tarefas[].prazo` (date) no modal; o card mostra "x/y · até dd/mm" da próxima tarefa pendente.
- **Check-list de documentos:** `docsConcluidos` = mapa `"<orgaoId>::<documento>": true`; o modal lista os documentos dos órgãos selecionados com checkbox e o card mostra "Docs x/y".
- **Cancelamento:** botão `Ban` no card → confirmação → `canceladoEm`; sai do kanban e vai para a seção **Cancelados** (lista com Reabrir/Visualizar/Excluir). Reabrir limpa `canceladoEm` e `concluidoEm`.
- Pedidos cancelados também são ignorados pelo `moverPedido`, por `concluirPedido` e pela Agenda.

## Permissões por papel (04/12/2026)
- Fonte: `src/utils/permissoes.js` — `podeGerenciar` (gestor) e `podeEscreverNoPedido` (gestor em qualquer projeto; colaborador só onde está em `responsavelIds`/`colaboradorIds`; sócio nunca).
- **Leitura:** gestor, sócio e colaborador veem **todos** os projetos do escritório (kanban e agenda sem filtro).
- **Projetos:** criar, arrastar, avançar/concluir, cancelar e editar só para gestor. Sócio e colaborador só visualizam.
- **Tarefas:** checkbox liberado para gestor e para colaborador **membro do projeto** (persistência imediata via `toggleTarefaPedido`); criar/remover tarefa é só do gestor. Sócio é somente leitura.
- **Documentos:** o checkbox fica disponível na página de detalhe para gestor (qualquer projeto) e colaborador **membro** (persistência imediata via `alternarDocumentoConcluido`); sócio é somente leitura. As **etapas** são somente leitura na página — o gestor altera pelo modal.
- **Agenda:** mostra **início e término** de cada etapa (chips com prefixo `▸` = início; sem prefixo = prazo/término) e o resumo dos próximos 7 dias + prazos vencidos.

## Responsividade (04/12/2026)
- Até 768px a navegação vira uma **barra inferior fixa** (`NavSection`), com ícones + rótulos curtos e botão Sair; logo e linhas interativas somem. `DashboardContainer` ganha padding inferior para não cobrir conteúdo.
- Modais ocupam a tela com rolagem interna; grids de cards viram 1 coluna abaixo de 480px; calendário rola dentro do card; timeline de etapas e tarefas quebram linha.
- `html/body/#root` com `overflow-x: hidden` e imagens `max-width: 100%`.

## Edição de senha de usuário (04/12/2026)
- `PATCH /users/{id}` aceita `password` (mín. 8; vazio/omitido mantém). O service gera o hash e atualiza `password_changed_at`, invalidando tokens antigos do usuário.
- Na tela **Usuários**, o campo "Senha (deixe em branco para manter)" agora envia a senha só quando preenchida; erros da API aparecem no modal.
- Ao trocar a **própria** senha, o front desloga (o token atual é invalidado). Trocar a senha de outro usuário não afeta a sessão do gestor.

## Dados 100% na API (04/12/2026)
- Todos os services (`usuarios`, `contatos`, `orgaos`, `projetos`) chamam `src/services/api.js`; não há seed nem localStorage de dados.
- `projetosService` mapeia o contrato do backend para o formato do kanban: `name→nome`, `client_id→clienteId`, `responsaveis/colaboradores→responsavelIds/colaboradorIds`, `approval_body_ids→orgaoIds`, `stage→etapaAtual` (snake_case ↔ hyphen), `tasks→tarefas`, `stages→etapas`, `checklist→docsConcluidos` e `completed_at/canceled_at→concluidoEm/canceladoEm`.
- Criar/editar projeto sincroniza tarefas (POST/PATCH/DELETE) e checklists (PATCH `done`) além do PATCH do projeto.
- A API precisa dos campos novos: `User.username/phone`, `ApprovalBody.documents`, `Project.client_id`, `Project.completed_at/canceled_at`, `Project.approval_body_ids` e papéis na equipe.

## Login real na API (04/12/2026)
- `src/services/api.js` centraliza o HTTP: base `VITE_API_URL` ou `${BASE_URL}api` (em produção `/poa/api`). Em dev, `frontend/.env.development` aponta para `http://127.0.0.1:8090`.
- `AuthContext` faz `POST /auth/login` (form-urlencoded) → `GET /auth/me`, guarda `{token, user}` em `localStorage` (`poa_auth`), normaliza `id` para string e adiciona `roleLabel`. Token inválido (401) desloga.
- A tela de login **não tem mais usuários de teste**: autentica por **username** + senha (não por e-mail).
- Painel esquerdo do login replica a aside: mesmo gradiente (`--bg-nav` → `#233451`), logo branca, e as linhas interativas do componente compartilhado `components/layout/InteractiveLines.jsx` (também usado na `NavSection`).

## Página de detalhe do projeto (04/12/2026)
- Rota `/projetos/:id` (`src/pages/ProjetoDetalhePage.jsx`). Clicar no card/nome ou no olho do kanban (e das listas de concluídos/cancelados) abre a página.
- Layout em duas colunas: progresso das 7 etapas (datas, etapa atual, concluída/vencida), tarefas, documentos dos órgãos; ao lado, equipe, órgãos e aviso de atraso.
- **Somente leitura para todos**, exceto os checkboxes de **tarefas** e **documentos** (gestor em qualquer projeto; colaborador membro). Sócio é somente leitura.
- Gestor vê o botão **Editar projeto**, que vai para `/projetos?editar=<id>&voltar=<id>` e abre o modal existente. Ao **salvar** (ou cancelar), a navegação volta para a página do projeto.
- **Toda tarefa exige data limite**: o formulário bloqueia o salvamento com mensagem clara se alguma tarefa estiver sem prazo. A página mostra "até dd/mm/aaaa" (ou "sem prazo" em dados antigos).

## Ajustes de leitura (04/12/2026 — 2ª rodada)
- **Nomes na equipe:** a página de detalhe mostra os responsáveis/colaboradores completos para todos (é leitura). No modal, só o gestor seleciona.
- **Tarefas:** ver "Permissões por papel" (checkbox para gestor e colaborador membro; criar/remover só gestor).
- **Prazos por etapa:** as datas são visíveis para todos na timeline; a edição fica no modal do gestor.

## Responsável pela tarefa (09/12/2026)
- Cada tarefa tem `responsavelId` (API: `assignee_id`), obrigatório ao salvar. O gestor escolhe no formulário do projeto, num `select` que lista **só a equipe do próprio formulário** (responsáveis + colaboradores).
- Remover alguém da equipe limpa o responsável das tarefas dele no formulário (`updateField`); o gestor precisa reatribuir antes de salvar. Sem equipe, "Adicionar tarefa" fica desabilitado.
- O detalhe do projeto mostra o nome do responsável de cada tarefa ("sem responsável" para tarefas antigas).
- O card do kanban continua sem tarefas/responsáveis (só o prazo da etapa).

## Edição do projeto só vale ao salvar (09/12/2026)
- Tudo no formulário do projeto (dados, equipe, prazos, tarefas, checklist de documentos e o checkbox de **etapa concluída**) altera apenas o estado local `form`. Nada vai para a API até o gestor clicar em **Salvar alterações** (`updatePedido` grava projeto, tarefas e documentos).
- **Cancelar**, o X ou clicar fora do modal abrem o `ConfirmModal`; confirmando, o formulário é descartado sem gravar nada.
- Concluir/desfazer etapa pelo checkbox é **só do gestor** (colaborador/sócio veem o checkbox desabilitado; a API também barra com 403). `concluidoEm` de cada etapa viaja em `form.prazosEtapas`; `updatePedido` envia o que está no formulário, então desmarcar desfaz de verdade.
- Não crie funções que gravem na API a partir do formulário (ex.: o antigo toggle imediato de etapa/documento). As ações imediatas ficam na página de detalhe (checkbox de tarefa/documento) e no kanban.

## Etapas por projeto, tags e timeline (09/12/2026)

- **Etapas do projeto:** o modal tem um `ChipPicker` "Etapas deste projeto". O formulário só
  valida/exibe/grava as etapas marcadas (`form.etapasHabilitadas`); `stages_enabled` vai no
  POST/PATCH. Projeto novo começa com todas; o gestor pode reduzir para o fluxo real (ex.: começar
  no IPHAN e não ter Anteprojeto).
- **Kanban:** as colunas continuam as 7, mas `moverPedido` resolve a etapa válida mais próxima
  (`resolverEtapaDestino`) antes de chamar a API; o backend repete a regra. O botão "Avançar"
  usa `etapasHabilitadas`, então pula etapas que o projeto não tem e vira "Concluir" na última.
- **Tags:** página de detalhe mostra as tags ativas e, para gestor, botões Suspenso, Em análise
  com cliente e Revisão R01/R02... (`adicionarTagProjeto`/`removerTagProjeto`). A revisão ativa tem
  botões **−** e **+** para diminuir/aumentar o número (PATCH `number`); diminuir para um número já
  existente desfaz o clique acidental. Cancelar a revisão (X) apaga a sequência e o próximo clique
  começa em **R01**. O card do kanban exibe as tags ativas. Pausas prorrogam o prazo em `pause_days`; a UI usa `fimEfetivo` para
  atraso e datas.
- **Timeline:** `TimelineProjeto` na página de detalhe mostra só `etapasHabilitadas`, com barras
  flex proporcionais à duração; preenchimento azul no tempo decorrido, verde quando concluída e
  vermelho quando vencida. Sem datas, a etapa ainda aparece com peso mínimo.
- **Eventos da agenda:** o lápis de editar já existia no front e agora está coberto por teste de
  UI; só aparece para gestor (`podeGerenciar`). Colaborador/sócio veem o evento sem ações.
