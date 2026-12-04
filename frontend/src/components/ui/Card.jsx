import styled from "styled-components";

const StyledCard = styled.article`
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: ${({ $padding }) => $padding || "22px"};
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 16px;

  @media (max-width: 480px) {
    padding: ${({ $padding }) => $padding || "16px"};
    gap: 14px;
  }
`;

const CardHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
`;

const CardTitle = styled.h2`
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--text-primary);
`;

const CardSubtitle = styled.p`
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin-top: 2px;
`;

export default function Card({ title, subtitle, action, padding, children, ...props }) {
  return (
    <StyledCard $padding={padding} {...props}>
      {(title || subtitle || action) && (
        <CardHeader>
          <div>
            {title && <CardTitle>{title}</CardTitle>}
            {subtitle && <CardSubtitle>{subtitle}</CardSubtitle>}
          </div>
          {action}
        </CardHeader>
      )}
      {children}
    </StyledCard>
  );
}
