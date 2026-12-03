import styled from "styled-components";

const Wrap = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const Chip = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 999px;
  border: 1px solid var(--border-color);
  background-color: #ffffff;
  color: var(--text-secondary);
  font-size: 0.82rem;
  font-weight: 500;
  transition: border-color 0.15s, background-color 0.15s, color 0.15s;

  &:hover {
    border-color: var(--azul);
  }

  ${({ $ativo }) =>
    $ativo &&
    `
    background-color: var(--azul);
    border-color: var(--azul);
    color: #ffffff;
  `}
`;

const Vazio = styled.p`
  font-size: 0.82rem;
  color: var(--text-secondary);
`;

export default function ChipPicker({ options, value, onChange, emptyLabel }) {
  function toggle(id) {
    if (value.includes(id)) {
      onChange(value.filter((item) => item !== id));
      return;
    }
    onChange([...value, id]);
  }

  if (!options || options.length === 0) {
    return <Vazio>{emptyLabel || "Nenhuma opção cadastrada."}</Vazio>;
  }

  return (
    <Wrap>
      {options.map((option) => (
        <Chip
          key={option.id}
          type="button"
          $ativo={value.includes(option.id)}
          onClick={() => toggle(option.id)}
          aria-pressed={value.includes(option.id)}
        >
          {option.label}
        </Chip>
      ))}
    </Wrap>
  );
}
