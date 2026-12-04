import styled, { keyframes } from "styled-components";
import { X } from "lucide-react";
import Button from "./Button";
import { ICONE } from "../../styles/designTokens";

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const scaleIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: ${({ $zIndex }) => $zIndex || 50};
  animation: ${fadeIn} 0.18s ease-out;

  @media (max-width: 640px) {
    padding: 10px;
    align-items: stretch;
  }
`;

const Dialog = styled.div`
  width: 100%;
  max-width: ${({ $maxWidth }) => $maxWidth || "520px"};
  max-height: 90vh;
  overflow-y: auto;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 24px;
  box-shadow: 0 24px 48px -12px rgba(15, 23, 42, 0.35), 0 8px 16px -6px rgba(15, 23, 42, 0.15);
  display: flex;
  flex-direction: column;
  gap: 18px;
  animation: ${scaleIn} 0.2s ease-out;

  @media (max-width: 640px) {
    max-height: calc(100vh - 20px);
    padding: 18px 16px;
    gap: 14px;
  }
`;

const Header = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
`;

const Title = styled.h2`
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--text-primary);
`;

const Subtitle = styled.p`
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin-top: 2px;
`;

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth,
  zIndex,
  children,
}) {
  if (!open) return null;

  return (
    <Backdrop $zIndex={zIndex} onClick={onClose} role="dialog" aria-modal="true">
      <Dialog $maxWidth={maxWidth} onClick={(e) => e.stopPropagation()}>
        {(title || subtitle || onClose) && (
          <Header>
            <div>
              {title && <Title>{title}</Title>}
              {subtitle && <Subtitle>{subtitle}</Subtitle>}
            </div>
            {onClose && (
              <Button variant="secondary" size="sm" onClick={onClose} aria-label="Fechar">
                <X size={ICONE.sm} />
              </Button>
            )}
          </Header>
        )}
        {children}
      </Dialog>
    </Backdrop>
  );
}
