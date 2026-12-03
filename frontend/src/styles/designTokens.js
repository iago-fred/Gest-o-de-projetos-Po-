// Tokens de design do Poã — fonte única de espaçamento, raios, sombras e
// tamanhos de ícone. As cores continuam em variáveis CSS (GlobalStyle.js);
// aqui ficam os valores que os componentes usam via JS.

export const ICONE = {
  xs: 14, // metadados, badges, chips
  sm: 16, // botões pequenos, campos
  md: 18, // botões médios, navegação
  lg: 20, // destaques
};

export const ICONE_STROKE = 2.2;

export const BOTAO = {
  altura: { sm: "34px", md: "42px" },
  padding: { sm: "0 14px", md: "0 18px" },
  fonte: { sm: "0.82rem", md: "0.94rem" },
  raio: "999px", // pill
  icone: { sm: ICONE.sm, md: ICONE.md },
};

export const ICONE_BOTAO = {
  tamanho: { sm: "26px", md: "32px" },
  icone: { sm: ICONE.xs, md: ICONE.sm },
  raio: "999px",
};

export const ESPACO = { xs: "6px", sm: "10px", md: "16px", lg: "20px", xl: "28px" };

export const RAIO = { sm: "8px", md: "10px", lg: "14px", pill: "999px" };

export const SOMBRA = {
  sm: "var(--shadow-sm)",
  md: "var(--shadow-md)",
  alto: "0 10px 24px -8px rgba(27, 36, 64, 0.35)",
};
