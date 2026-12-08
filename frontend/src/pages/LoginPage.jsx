import { useRef, useState } from "react";
import styled from "styled-components";
import {
  CalendarDays,
  FileCheck2,
  FolderKanban,
  Lock,
  LogIn,
  Users,
  UserRound,
} from "lucide-react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import InteractiveLines from "../components/layout/InteractiveLines";
import { useAuth } from "../context/AuthContext";
import { useTransicao } from "../context/TransitionContext";
import { ICONE } from "../styles/designTokens";
import logo from "../assets/logo.svg";

const PageWrapper = styled.div`
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  background-color: var(--bg-app);

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

const LeftPanel = styled.div`
  position: relative;
  overflow: hidden;
  background-image: linear-gradient(180deg, var(--bg-nav) 25%, #233451 100%);
  background-color: var(--bg-nav);
  color: #ffffff;
  padding: 44px 48px 40px;
  display: flex;
  flex-direction: column;

  @media (max-width: 768px) {
    display: none;
  }
`;

const LeftContent = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
`;

const Brand = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 6px;
`;

const Logo = styled.img`
  width: clamp(150px, 42%, 210px);
  display: block;
`;

const BrandTag = styled.span`
  font-size: 0.72rem;
  font-weight: 500;
  letter-spacing: 3.4px;
  text-transform: uppercase;
  color: var(--accent);
`;

const Middle = styled.div`
  margin: auto 0;
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: 40px 0;
`;

const Tagline = styled.p`
  font-size: 1.5rem;
  line-height: 1.35;
  max-width: 24ch;
  color: #eef2fb;
`;

const FeatureList = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
  padding-top: 18px;
`;

const Feature = styled.li`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  color: var(--text-nav);
  font-size: 0.9rem;
  transition: background-color 0.2s, color 0.2s;

  svg {
    color: var(--accent);
    flex-shrink: 0;
  }

  &:hover {
    background-color: var(--bg-nav-hover);
    color: #ffffff;
  }
`;

const PanelFooter = styled.div`
  border-top: 1px solid rgba(255, 255, 255, 0.16);
  padding-top: 16px;
  font-size: 0.76rem;
  color: #b9c6e6;
`;

const RightPanel = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 24px;
`;

const LoginCard = styled(Card)`
  width: 100%;
  max-width: 400px;
  box-shadow: var(--shadow-md);
`;

const ErrorText = styled.p`
  font-size: 0.84rem;
  color: var(--danger);
  background-color: var(--danger-soft);
  padding: 8px 12px;
  border-radius: 8px;
`;

const FEATURES = [
  { icon: FolderKanban, label: "Projetos e etapas em um kanban claro" },
  { icon: CalendarDays, label: "Prazos e agenda sempre à vista" },
  { icon: Users, label: "Equipe e responsáveis organizados" },
  { icon: FileCheck2, label: "Documentos dos órgãos sob controle" },
];

export default function LoginPage() {
  const { validarLogin, iniciarSessao } = useAuth();
  const { iniciarMorph } = useTransicao();
  const panelRef = useRef(null);
  const logoRef = useRef(null);
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [entrando, setEntrando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setEntrando(true);
    const resultado = await validarLogin(usuario, password);
    if (!resultado.ok) {
      setError(resultado.error);
      setEntrando(false);
      return;
    }

    // Mede o painel azul antes dele sair da tela: a animação começa exatamente dele.
    const painel = panelRef.current?.getBoundingClientRect();
    const podeAnimar =
      painel &&
      painel.width > 40 &&
      window.innerWidth > 768 &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (podeAnimar) {
      const logoRect = logoRef.current?.getBoundingClientRect();
      iniciarMorph(
        {
          left: painel.left,
          top: painel.top,
          width: painel.width,
          height: painel.height,
        },
        logoRect
          ? {
              left: logoRect.left,
              top: logoRect.top,
              width: logoRect.width,
              height: logoRect.height,
            }
          : null
      );
    }

    iniciarSessao(resultado.sessao);
  }

  return (
    <PageWrapper>
      <LeftPanel ref={panelRef}>
        <InteractiveLines targetRef={panelRef} lineCount={14} />
        <LeftContent>
          <Brand>
            <Logo ref={logoRef} src={logo} alt="poã arquitetura" />
            <BrandTag>Gestão de projetos</BrandTag>
          </Brand>

          <Middle>
            <Tagline>Acompanhe prazos, etapas e equipes em um só lugar.</Tagline>
            <FeatureList>
              {FEATURES.map(({ icon: Icon, label }) => (
                <Feature key={label}>
                  <Icon size={ICONE.md} />
                  {label}
                </Feature>
              ))}
            </FeatureList>
          </Middle>

          <PanelFooter>poã arquitetura · acesso restrito à equipe</PanelFooter>
        </LeftContent>
      </LeftPanel>

      <RightPanel>
        <LoginCard
          as="form"
          onSubmit={handleSubmit}
          padding="32px"
          title="Entrar"
          subtitle="Acesse com seu usuário e senha"
        >
          {error && <ErrorText role="alert">{error}</ErrorText>}

          <Input
            label="Usuário"
            icon={UserRound}
            type="text"
            placeholder="seu.usuario"
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
          />

          <Input
            label="Senha"
            icon={Lock}
            type="password"
            placeholder="••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          <Button type="submit" fullWidth disabled={entrando}>
            <LogIn size={18} />
            {entrando ? "Entrando…" : "Entrar"}
          </Button>
        </LoginCard>
      </RightPanel>
    </PageWrapper>
  );
}
