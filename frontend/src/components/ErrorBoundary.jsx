import { Component } from "react";
import styled from "styled-components";
import { AlertTriangle, RotateCcw } from "lucide-react";
import Button from "./ui/Button";
import { ICONE } from "../styles/designTokens";

// Captura erros inesperados de renderização para o usuário não ficar com a
// tela em branco: mostra uma explicação simples e a opção de recarregar.

const Tela = styled.main`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background-color: var(--bg-app);
`;

const Caixa = styled.div`
  width: 100%;
  max-width: 460px;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  padding: 30px 26px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 12px;
`;

const Icone = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background-color: var(--danger-soft);
  color: var(--danger);
`;

const Titulo = styled.h1`
  font-size: 1.15rem;
  color: var(--text-primary);
`;

const Texto = styled.p`
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--text-secondary);
`;

const Detalhe = styled.pre`
  width: 100%;
  max-height: 120px;
  overflow: auto;
  text-align: left;
  font-size: 0.72rem;
  color: var(--text-secondary);
  background-color: var(--bg-app);
  border-radius: 8px;
  padding: 10px;
  white-space: pre-wrap;
`;

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { erro: null };
  }

  static getDerivedStateFromError(erro) {
    return { erro };
  }

  componentDidCatch(erro, info) {
    // Mantém o detalhe no console para diagnóstico.
    console.error("Erro não tratado na aplicação:", erro, info);
  }

  componentDidUpdate(prevProps) {
    // Ao navegar para outra rota, limpa o erro e tenta renderizar de novo.
    if (this.state.erro && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ erro: null });
    }
  }

  render() {
    const { erro } = this.state;
    if (!erro) return this.props.children;

    return (
      <Tela>
        <Caixa>
          <Icone>
            <AlertTriangle size={26} />
          </Icone>
          <Titulo>Ops, algo saiu do previsto</Titulo>
          <Texto>
            A tela encontrou um problema inesperado. Seus dados estão salvos — recarregue a página
            para voltar ao normal.
          </Texto>
          {erro?.message && <Detalhe>{erro.message}</Detalhe>}
          <Button onClick={() => window.location.reload()}>
            <RotateCcw size={ICONE.md} />
            Recarregar página
          </Button>
        </Caixa>
      </Tela>
    );
  }
}
