import { useRef } from "react";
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
import { ICONE, ICONE_STROKE } from "../../styles/designTokens";
import logo from "../../assets/logo.svg";
import InteractiveLines from "./InteractiveLines";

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
`;

const Content = styled.div`
  position: relative;
  z-index: 1;
`;

const Logo = styled.img`
  width: 50%;
  display: block;
  position: absolute;
  left: 50%;
  top: -20px;
  transform: translate(-50%, 0);
`;

const MenuContainer = styled.nav`
  position: absolute;
  display: flex;
  top: 100px;
  width: 100%;
  padding: 0 6px;
  flex-direction: column;
  gap: 6px;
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
`;

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["gestor", "socio", "colaborador"] },
  { to: "/projetos", label: "Projetos", icon: FolderKanban, roles: ["gestor", "socio", "colaborador"] },
  { to: "/agenda", label: "Agenda", icon: Calendar, roles: ["gestor", "socio", "colaborador"] },
  { to: "/usuarios", label: "Usuários", icon: UserCog, roles: ["gestor", "socio"] },
  { to: "/orgaos", label: "Órgãos de Aprovação", icon: Building2, roles: ["gestor", "socio"] },
  { to: "/contatos", label: "Contatos", icon: Contact, roles: ["gestor", "socio"] },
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
  const sectionRef = useRef(null);

  return (
    <Section ref={sectionRef} aria-label="Navegação principal">
      <InteractiveLines targetRef={sectionRef} />

      <Content>
        <Logo src={logo} alt="Poã" />
        <MenuContainer>
          {NAV_ITEMS.filter((item) => !user || item.roles.includes(user.role)).map((item) => {
            const Icon = item.icon;
            return (
              <NavItem key={item.to} to={item.to}>
                <Icon size={ICONE.md} strokeWidth={ICONE_STROKE} />
                <span>{item.label}</span>
              </NavItem>
            );
          })}
        </MenuContainer>
      </Content>

      {user && (
        <NavFooter>
          <UserMeta>
            <strong>{user.name}</strong>
            <small>{user.roleLabel}</small>
          </UserMeta>
          <LogoutButton type="button" onClick={logout} title="Sair" aria-label="Sair">
            <LogOut size={ICONE.md} strokeWidth={ICONE_STROKE} />
          </LogoutButton>
        </NavFooter>
      )}
    </Section>
  );
}
