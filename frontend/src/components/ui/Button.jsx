import styled, { css } from "styled-components";
import { BOTAO } from "../../styles/designTokens";

// Padrão único de botões do app:
// - pill (border-radius 999px), hover com "lift" + sombra, foco visível
// - variantes: primary | secondary | ghost | perigo
// - tamanhos: sm | md (o ícone acompanha o tamanho automaticamente)
const variantStyles = {
  primary: css`
    background-image: linear-gradient(135deg, #e68a16 0%, #cf7410 100%);
    color: var(--areia);
  `,
  secondary: css`
    background-color: #ffffff;
    color: var(--text-primary);
    border: 1px solid var(--border-color);

    &:hover:not(:disabled) {
      border-color: var(--azul);
    }
  `,
  ghost: css`
    background-color: transparent;
    color: inherit;
  `,
  perigo: css`
    background-image: linear-gradient(135deg, #c04424 0%, #a8340f 100%);
    color: #ffffff;
  `,
};

const StyledButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: ${({ $size }) => BOTAO.altura[$size] || BOTAO.altura.md};
  padding: ${({ $size }) => BOTAO.padding[$size] || BOTAO.padding.md};
  font-size: ${({ $size }) => BOTAO.fonte[$size] || BOTAO.fonte.md};
  font-weight: 600;
  line-height: 1;
  border-radius: ${BOTAO.raio};
  width: ${({ $fullWidth }) => ($fullWidth ? "100%" : "auto")};
  transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease,
    border-color 0.15s ease, opacity 0.15s ease;

  /* O tamanho do ícone vem do padrão — independe do size passado no ícone. */
  svg {
    width: ${({ $size }) => BOTAO.icone[$size] || BOTAO.icone.md}px;
    height: ${({ $size }) => BOTAO.icone[$size] || BOTAO.icone.md}px;
    flex-shrink: 0;
  }

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: var(--shadow-md);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
    box-shadow: var(--shadow-sm);
  }

  &:focus-visible {
    outline: 2px solid var(--azul);
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  ${({ $variant = "primary" }) => variantStyles[$variant] || variantStyles.primary}
`;

export default function Button({
  children,
  variant = "primary",
  size = "md",
  fullWidth = false,
  type = "button",
  ...props
}) {
  return (
    <StyledButton
      type={type}
      $variant={variant}
      $size={size}
      $fullWidth={fullWidth}
      {...props}
    >
      {children}
    </StyledButton>
  );
}
