import { useEffect, useRef, useState } from "react";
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
import logo from "../../../../imgs/logo.svg";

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

const LinesCanvas = styled.svg`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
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

const LINE_COUNT = 12;

export default function NavSection() {
  const { user, logout } = useAuth();
  const sectionRef = useRef(null);
  const targetMouse = useRef({ x: 0.5, y: 0.5, active: false });
  const currentMouse = useRef({ x: 0.5, y: 0.5, strength: 0 });
  const [mouse, setMouse] = useState({ x: 0.5, y: 0.5, strength: 0 });

  useEffect(() => {
    let frameId;

    const animate = () => {
      const targetStrength = targetMouse.current.active ? 1 : 0;
      currentMouse.current.x += (targetMouse.current.x - currentMouse.current.x) * 0.14;
      currentMouse.current.y += (targetMouse.current.y - currentMouse.current.y) * 0.14;
      currentMouse.current.strength += (targetStrength - currentMouse.current.strength) * 0.1;

      setMouse({
        x: currentMouse.current.x,
        y: currentMouse.current.y,
        strength: currentMouse.current.strength,
      });

      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, []);

  function handleMouseMove(e) {
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    targetMouse.current = {
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
      active: true,
    };
  }

  function handleMouseLeave() {
    targetMouse.current = { ...targetMouse.current, active: false };
  }

  const mouseSvgX = mouse.x * 240;
  const mouseSvgY = mouse.y * 900;

  return (
    <Section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label="Navegação principal"
    >
      <LinesCanvas viewBox="0 0 240 900" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({ length: LINE_COUNT }, (_, i) => {
          // Topo mais estreito e saindo da esquerda fora da tela; base mais larga e inclinada
          const topX = -100 + i * 9;
          const bottomX = 20 + i * 21;

          // 4 pontos ao longo da altura para permitir deformação regional
          const yPoints = [-20, 260, 580, 920];
          const basePoints = yPoints.map((y, idx) => {
            const t = idx / (yPoints.length - 1);
            const organicWave = Math.sin(t * Math.PI * 1.3 + i * 0.35) * (18 + i * 1.2);
            const baseX = topX + (bottomX - topX) * t + organicWave;

            // Influência regional do mouse (mais forte perto do cursor)
            const dy = (y - mouseSvgY) / 220;
            const dx = baseX - mouseSvgX;
            const regionalFalloff = Math.exp(-(dy * dy)) * mouse.strength;
            const pushDirection = dx >= 0 ? 1 : -1;
            const proximityX = Math.exp(-Math.abs(dx) / 95);
            const displacement = pushDirection * (85 * regionalFalloff * (0.35 + proximityX));

            return { x: baseX + displacement, y };
          });

          const [p0, p1, p2, p3] = basePoints;
          const d = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;

          return (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="rgba(255, 255, 255, 0.1)"
              strokeWidth="1"
            />
          );
        })}
      </LinesCanvas>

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
