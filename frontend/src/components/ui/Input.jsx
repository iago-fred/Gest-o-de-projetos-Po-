import styled from "styled-components";
import { ICONE, ICONE_STROKE } from "../../styles/designTokens";

const Field = styled.label`
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-primary);
  width: 100%;
`;

const InputWrap = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid #c9c4b4;
  border-radius: 8px;
  background-color: #ffffff;
  color: var(--text-secondary);

  &:focus-within {
    border-color: var(--azul);
    outline: 2px solid rgba(14, 65, 148, 0.15);
  }

  svg {
    flex-shrink: 0;
  }

  input {
    border: none;
    outline: none;
    width: 100%;
    font-size: 0.92rem;
    color: var(--text-primary);
    background: transparent;
  }
`;

export default function Input({ label, icon: Icon, ...props }) {
  const control = (
    <InputWrap>
      {Icon && <Icon size={ICONE.sm} strokeWidth={ICONE_STROKE} />}
      <input {...props} />
    </InputWrap>
  );

  if (!label) return control;

  return (
    <Field>
      {label}
      {control}
    </Field>
  );
}
