import { createGlobalStyle } from 'styled-components';

const GlobalStyle = createGlobalStyle`
  :root {
    --azul: #0e4194;
    --laranja: #e68a16;
    --tinta: #1b2440;
    --areia: #f5f2ea;
    --papel: #fcfbf7;
    --grafite: #4f5b73;
    --linha: #e0dccf;
    --erro: #a8340f;

    --bg-app: var(--areia);
    --bg-surface: var(--papel);
    --bg-nav: var(--azul);
    --bg-nav-hover: #ffffff14;
    --bg-nav-active: #e6881646;
    --text-primary: var(--tinta);
    --text-secondary: var(--grafite);
    --text-nav: #d4dcf0;
    --text-nav-active: #ffffff;
    --border-color: var(--linha);
    --accent: var(--laranja);
    --accent-soft: #fdebc8;
    --success: #1f6b43;
    --success-soft: #d8eee1;
    --warning: #7a4a05;
    --warning-soft: #fdebc8;
    --danger: var(--erro);
    --danger-soft: #f8d9cd;
    --shadow-sm: 0 1px 2px 0 rgba(27, 36, 64, 0.05);
    --shadow-md: 0 4px 6px -1px rgba(27, 36, 64, 0.07), 0 2px 4px -2px rgba(27, 36, 64, 0.05);
    --radius-md: 10px;
    --radius-lg: 14px;
    --nav-width: 232px;
    --nav-collapsed-width: 72px;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  html,
  body,
  #root {
    height: 100%;
    max-width: 100%;
    overflow-x: hidden;
    font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background-color: var(--bg-app);
    color: var(--text-primary);
    -webkit-font-smoothing: antialiased;
  }

  button {
    font-family: inherit;
    cursor: pointer;
    border: none;
    background: none;
  }

  input {
    font-family: inherit;
  }

  img {
    max-width: 100%;
  }
`;

export default GlobalStyle;
