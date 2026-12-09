import { useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import styled from "styled-components";
import {
  Building2,
  Calendar,
  Contact,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  UserCog,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTransicao } from "../../context/TransitionContext";
import { ICONE, ICONE_STROKE } from "../../styles/designTokens";
import logo from "../../assets/logo.svg";
import InteractiveLines from "./InteractiveLines";
import ConfirmModal from "../ui/ConfirmModal";

const Section = styled.aside`
  width: var(--nav-width);
  background-image: linear-gradient(180deg, var(--bg-nav) 25%, #233451 100%);
  background-color: var(--bg-nav);
  color: var(--text-nav);
  height: 100vh;
  position: sticky;
  top: 0;
  flex-shrink: 0;
  overflow: hidden;
  padding: 20px 14px;
  transition: opacity 0.18s ease;

  @media (max-width: 768px) {
    position: fixed;
    top: auto;
    bottom: 0;
    left: 0;
    right: 0;
    width: 100%;
    height: calc(64px + env(safe-area-inset-bottom));
    padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
    border-top: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 -8px 24px rgba(15, 23, 42, 0.22);
    z-index: 40;
  }
`;

const LinesWrapper = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;

  @media (max-width: 768px) {
    display: none;
  }
`;

const Content = styled.div`
  position: relative;
  z-index: 1;

  @media (max-width: 768px) {
    height: 100%;
  }
`;

const Logo = styled.img`
  width: 50%;
  display: block;
  position: absolute;
  left: 50%;
  top: -20px;
  transform: translate(-50%, 0);

  @media (max-width: 768px) {
    display: none;
  }
`;

const MenuContainer = styled.nav`
  position: absolute;
  display: flex;
  top: 100px;
  width: 100%;
  padding: 0 6px;
  flex-direction: column;
  gap: 6px;

  @media (max-width: 768px) {
    position: static;
    top: auto;
    width: 100%;
    height: 100%;
    padding: 0;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: 2px;
  }
`;

const NavItem = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  color: var(--text-nav);
  text-decoration: none;
  font-size: 0.94rem;
  font-weight: 500;
  transition: background-color 0.2s, color 0.2s;

  &:hover {
    background-color: var(--bg-nav-hover);
    color: #ffffff;
  }

  &.active {
    background-color: var(--bg-nav-active);
    color: var(--text-nav-active);

    span {
        color: var(--accent);
    }

    svg {
      color: var(--accent);
    }
  }

  .curto {
    display: none;
  }

  @media (max-width: 768px) {
    flex-direction: column;
    justify-content: center;
    gap: 3px;
    padding: 6px 2px;
    font-size: 0.6rem;
    line-height: 1.05;
    text-align: center;
    height: 100%;

    svg {
      width: 18px;
      height: 18px;
    }

    .completo {
      display: none;
    }

    .curto {
      display: inline;
    }

    span {
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
`;

const MobileLogout = styled.button`
  display: none;

  @media (max-width: 768px) {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    padding: 6px 2px;
    font-size: 0.6rem;
    line-height: 1.05;
    color: var(--text-nav);
    border-radius: var(--radius-md);
    height: 100%;

    svg {
      width: 18px;
      height: 18px;
    }

    &:hover {
      background-color: var(--bg-nav-hover);
      color: #ffffff;
    }
  }
`;

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", shortLabel: "Dashboard", icon: LayoutDashboard, roles: ["gestor", "socio", "colaborador"] },
  { to: "/projetos", label: "Projetos", shortLabel: "Projetos", icon: FolderKanban, roles: ["gestor", "socio", "colaborador"] },
  { to: "/agenda", label: "Agenda", shortLabel: "Agenda", icon: Calendar, roles: ["gestor", "socio", "colaborador"] },
  { to: "/usuarios", label: "Usuários", shortLabel: "Usuários", icon: UserCog, roles: ["gestor", "socio"] },
  { to: "/orgaos", label: "Órgãos de Aprovação", shortLabel: "Órgãos", icon: Building2, roles: ["gestor", "socio"] },
  { to: "/contatos", label: "Contatos", shortLabel: "Contatos", icon: Contact, roles: ["gestor", "socio"] },
];

const NavFooter = styled.div`
  position: absolute;
  bottom: 16px;
  left: 14px;
  right: 14px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  @media (max-width: 768px) {
    display: none;
  }
`;

const UserMeta = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;

  strong {
    font-size: 0.85rem;
    color: #ffffff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  small {
    font-size: 0.75rem;
    color: #b9c6e6;
  }
`;

const LogoutButton = styled.button`
  color: #d4dcf0;
  padding: 6px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s, color 0.2s;

  &:hover {
    background-color: var(--bg-nav-hover);
    color: #ffffff;
  }
`;


export default function NavSection() {
  const { user, logout } = useAuth();
  const { navOculta } = useTransicao();
  const sectionRef = useRef(null);
  const [confirmarSaida, setConfirmarSaida] = useState(false);

  function pedirSaida() {
    setConfirmarSaida(true);
  }

  function sair() {
    setConfirmarSaida(false);
    logout();
  }

  return (
    <Section
      ref={sectionRef}
      data-nav-root
      aria-label="Navegação principal"
      style={{ opacity: navOculta ? 0 : 1 }}
    >
      <LinesWrapper>
        <InteractiveLines targetRef={sectionRef} />
      </LinesWrapper>

      <Content>
        <Logo src={logo} alt="Poã" data-nav-logo />
        <MenuContainer>
          {NAV_ITEMS.filter((item) => !user || item.roles.includes(user.role)).map((item) => {
            const Icon = item.icon;
            return (
              <NavItem key={item.to} to={item.to}>
                <Icon size={ICONE.md} strokeWidth={ICONE_STROKE} />
                <span className="completo">{item.label}</span>
                <span className="curto">{item.shortLabel}</span>
              </NavItem>
            );
          })}
          {user && (
            <MobileLogout type="button" onClick={pedirSaida} aria-label="Sair">
              <LogOut strokeWidth={ICONE_STROKE} />
              Sair
            </MobileLogout>
          )}
        </MenuContainer>
      </Content>

      {user && (
        <NavFooter>
          <UserMeta>
            <strong>{user.name}</strong>
            <small>{user.roleLabel}</small>
          </UserMeta>
          <LogoutButton type="button" onClick={pedirSaida} title="Sair" aria-label="Sair">
            <LogOut size={ICONE.md} strokeWidth={ICONE_STROKE} />
          </LogoutButton>
        </NavFooter>
      )}
      <ConfirmModal
        open={confirmarSaida}
        title="Sair da conta"
        message="Tem certeza que deseja sair? Você precisará entrar novamente."
        confirmLabel="Sim, sair"
        cancelLabel="Continuar aqui"
        confirmVariant="perigo"
        onConfirm={sair}
        onCancel={() => setConfirmarSaida(false)}
      />
    </Section>
  );
}
