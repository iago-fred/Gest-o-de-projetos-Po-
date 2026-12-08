import styled, { keyframes } from "styled-components";
import { AlertTriangle, Inbox, Loader2, RefreshCw } from "lucide-react";
import Button from "./Button";
import { ICONE } from "../../styles/designTokens";

// Componentes de feedback do app: carregamento, vazio e erro.
// Todos seguem o mesmo padrão visual (ícone em círculo + texto curto + ação).

const girar = keyframes`
  to { transform: rotate(360deg); }
`;

const pulsar = keyframes`
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
`;

const brilho = keyframes`
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
`;

const Spinner = styled(Loader2)`
  animation: ${girar} 0.8s linear infinite;
`;

const Box = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 34px 20px;
  text-align: center;
  color: var(--text-secondary);
`;

const Icone = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background-color: ${({ $tom }) =>
    $tom === "erro" ? "var(--danger-soft)" : "var(--bg-app)"};
  color: ${({ $tom }) => ($tom === "erro" ? "var(--danger)" : "var(--azul)")};
`;

const Titulo = styled.strong`
  font-size: 0.98rem;
  color: var(--text-primary);
`;

const Descricao = styled.p`
  font-size: 0.85rem;
  line-height: 1.45;
  max-width: 46ch;
`;

const Acao = styled.div`
  margin-top: 4px;
`;

export function LoadingState({ label = "Carregando…", compact = false }) {
  return (
    <Box style={compact ? { padding: "18px 12px" } : undefined} role="status" aria-live="polite">
      <Icone>
        <Spinner size={24} aria-hidden="true" />
      </Icone>
      <Descricao>{label}</Descricao>
    </Box>
  );
}

const SkeletonGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
`;

const SkeletonCard = styled.div`
  height: ${({ $altura }) => $altura || "96px"};
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  background: linear-gradient(
    100deg,
    #ffffff 20%,
    var(--bg-app) 40%,
    #ffffff 60%
  );
  background-size: 200% 100%;
  animation: ${brilho} 1.4s ease-in-out infinite;
`;

const SkeletonLinha = styled.div`
  height: 12px;
  width: ${({ $largura }) => $largura || "100%"};
  border-radius: 999px;
  background-color: var(--border-color);
  animation: ${pulsar} 1.4s ease-in-out infinite;
`;

export function PageSkeleton({ cards = 3, rows = 0 }) {
  return (
    <div aria-hidden="true" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {rows > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {Array.from({ length: rows }).map((_, indice) => (
            <SkeletonLinha
              key={indice}
              $largura={indice % 3 === 0 ? "88%" : indice % 3 === 1 ? "96%" : "72%"}
            />
          ))}
        </div>
      )}
      <SkeletonGrid>
        {Array.from({ length: cards }).map((_, indice) => (
          <SkeletonCard key={indice} />
        ))}
      </SkeletonGrid>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title = "Nada por aqui ainda",
  description = "Quando houver registros, eles aparecem nesta área.",
  action = null,
}) {
  return (
    <Box>
      <Icone>
        <Icon size={24} aria-hidden="true" />
      </Icone>
      <Titulo>{title}</Titulo>
      <Descricao>{description}</Descricao>
      {action && <Acao>{action}</Acao>}
    </Box>
  );
}

export function ErrorState({
  title = "Não foi possível carregar",
  description = "Verifique sua conexão e tente de novo. Se continuar, avise o gestor.",
  onRetry,
  retryLabel = "Tentar novamente",
}) {
  return (
    <Box role="alert">
      <Icone $tom="erro">
        <AlertTriangle size={24} aria-hidden="true" />
      </Icone>
      <Titulo>{title}</Titulo>
      <Descricao>{description}</Descricao>
      {onRetry && (
        <Acao>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RefreshCw size={ICONE.sm} />
            {retryLabel}
          </Button>
        </Acao>
      )}
    </Box>
  );
}

const InlineErro = styled.p`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 0.84rem;
  line-height: 1.4;
  color: var(--danger);
  background-color: var(--danger-soft);
  padding: 10px 12px;
  border-radius: 8px;

  svg {
    flex-shrink: 0;
    margin-top: 1px;
  }
`;

export function InlineError({ children }) {
  if (!children) return null;
  return (
    <InlineErro role="alert">
      <AlertTriangle size={ICONE.sm} />
      <span>{children}</span>
    </InlineErro>
  );
}
