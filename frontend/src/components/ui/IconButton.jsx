import styled from "styled-components";
import { ICONE_BOTAO } from "../../styles/designTokens";

// Botão só de ícone (ações em cards/listas). Sempre circular, com tooltip via
// `title` e rótulo acessível via `aria-label`.
const StyledIconButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: ${({ $size }) => ICONE_BOTAO.tamanho[$size] || ICONE_BOTAO.tamanho.md};
  height: ${({ $size }) => ICONE_BOTAO.tamanho[$size] || ICONE_BOTAO.tamanho.md};
  border-radius: ${ICONE_BOTAO.raio};
  color: var(--text-secondary);
  transition: background-color 0.15s ease, color 0.15s ease, transform 0.15s ease;

  svg {
    width: ${({ $size }) => ICONE_BOTAO.icone[$size] || ICONE_BOTAO.icone.md}px;
    height: ${({ $size }) => ICONE_BOTAO.icone[$size] || ICONE_BOTAO.icone.md}px;
  }

  &:hover {
    background-color: var(--bg-app);
    color: var(--azul);
    transform: translateY(-1px);
  }

  &:focus-visible {
    outline: 2px solid var(--azul);
    outline-offset: 2px;
  }

  ${({ $tom }) =>
    $tom === "perigo" &&
    `
    &:hover {
      background-color: var(--danger-soft);
      color: var(--danger);
    }
  `}
`;

export default function IconButton({
  children,
  size = "md",
  tom = "neutro",
  type = "button",
  ...props
}) {
  return (
    <StyledIconButton type={type} $size={size} $tom={tom} {...props}>
      {children}
    </StyledIconButton>
  );
}
