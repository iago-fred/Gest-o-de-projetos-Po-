import { useState } from "react";
import styled from "styled-components";
import { Lock, LogIn, Mail } from "lucide-react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import { TEST_USERS } from "../context/testUsers";
import { useAuth } from "../context/AuthContext";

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
  background-color: var(--azul);
  color: #ffffff;
  padding: 56px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;

  @media (max-width: 768px) {
    display: none;
  }
`;

const BrandTitle = styled.div`
  font-size: 3rem;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.5px;

  span {
    display: block;
    font-size: 0.78rem;
    font-weight: 400;
    color: var(--laranja);
    letter-spacing: 3px;
    margin-top: 8px;
    text-transform: uppercase;
  }
`;

const Tagline = styled.p`
  font-size: 1.45rem;
  line-height: 1.35;
  max-width: 22ch;
  color: #e2e8f0;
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

const TestUsersBox = styled.div`
  border-top: 1px solid var(--border-color);
  padding-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;

  span {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
`;

const TestButtons = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
`;

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const res = login(email, password);
    if (!res.ok) {
      setError(res.error);
    }
  }

  function handleQuickLogin(testUser) {
    setError("");
    login(testUser.email, testUser.password);
  }

  return (
    <PageWrapper>
      <LeftPanel>
        <BrandTitle>
          poã
          <span>Gestão de projetos</span>
        </BrandTitle>
        <Tagline>Acompanhe prazos, etapas e equipes em um só lugar.</Tagline>
      </LeftPanel>

      <RightPanel>
        <LoginCard
          as="form"
          onSubmit={handleSubmit}
          padding="32px"
          title="Entrar"
          subtitle="Acesse com seu e-mail e senha"
        >
          {error && <ErrorText>{error}</ErrorText>}

          <Input
            label="E-mail"
            icon={Mail}
            type="email"
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            label="Senha"
            icon={Lock}
            type="password"
            placeholder="••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <Button type="submit" fullWidth>
            <LogIn size={18} />
            Entrar
          </Button>

          <TestUsersBox>
            <span>Usuários de teste (senha: 123456)</span>
            <TestButtons>
              {TEST_USERS.map((u) => (
                <Button
                  key={u.id}
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleQuickLogin(u)}
                  title={`${u.email} / ${u.password}`}
                >
                  {u.roleLabel}
                </Button>
              ))}
            </TestButtons>
          </TestUsersBox>
        </LoginCard>
      </RightPanel>
    </PageWrapper>
  );
}
