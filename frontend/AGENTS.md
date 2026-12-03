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
