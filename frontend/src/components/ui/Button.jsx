import styled, { css } from "styled-components";

const variantStyles = {
  primary: css`
    background-color: var(--laranja);
    color: var(--tinta);
    font-weight: 600;

    &:hover:not(:disabled) {
      opacity: 0.92;
    }
  `,
  secondary: css`
    background-color: var(--bg-app);
    color: var(--text-primary);
    border: 1px solid var(--border-color);
    font-weight: 500;

    &:hover:not(:disabled) {
      border-color: var(--azul);
      background-color: #ffffff;
    }
  `,
  ghost: css`
    background-color: transparent;
    color: inherit;

    &:hover:not(:disabled) {
      background-color: var(--bg-nav-hover);
    }
  `,
};

const StyledButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: ${({ $size }) => ($size === "sm" ? "8px 10px" : "11px 16px")};
  font-size: ${({ $size }) => ($size === "sm" ? "0.82rem" : "0.94rem")};
  border-radius: 8px;
  transition: opacity 0.2s, border-color 0.2s, background-color 0.2s;
  width: ${({ $fullWidth }) => ($fullWidth ? "100%" : "auto")};

  &:disabled {
    opacity: 0.6;
    cursor: default;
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
