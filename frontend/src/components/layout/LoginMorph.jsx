import { useLayoutEffect, useRef } from "react";
import {
  CalendarDays,
  FileCheck2,
  FolderKanban,
  Users,
} from "lucide-react";
import { useTransicao } from "../../context/TransitionContext";
import { ICONE } from "../../styles/designTokens";
import logo from "../../assets/logo.svg";

// Desenho da transição: o painel azul do login (esquerda) encolhe e desliza
// até o lugar da barra de navegação do dashboard. O logo acompanha o caminho.
// No fim, o overlay some e revela a navegação real, já no lugar.

const FEATURES = [
  { icon: FolderKanban, label: "Projetos e etapas em um kanban claro" },
  { icon: CalendarDays, label: "Prazos e agenda sempre à vista" },
  { icon: Users, label: "Equipe e responsáveis organizados" },
  { icon: FileCheck2, label: "Documentos dos órgãos sob controle" },
];

const GRADIENTE = "linear-gradient(180deg, var(--bg-nav) 25%, #233451 100%)";

export default function LoginMorph() {
  const { morph, revelarNav, finalizar } = useTransicao();
  const overlayRef = useRef(null);
  const logoRef = useRef(null);
  const conteudoRef = useRef(null);

  useLayoutEffect(() => {
    if (!morph) return undefined;

    const overlay = overlayRef.current;
    const nav = document.querySelector("[data-nav-root]");
    if (!overlay || !nav) {
      finalizar();
      return undefined;
    }

    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const origem = morph.origem || nav.getBoundingClientRect();
    const destino = nav.getBoundingClientRect();
    const navLogo = document.querySelector("[data-nav-logo]");
    const logoInicio = morph.logoOrigem || logoRef.current?.getBoundingClientRect();
    const logoFim = navLogo?.getBoundingClientRect();

    // Primeiro frame: exatamente em cima do painel do login.
    overlay.style.left = `${origem.left}px`;
    overlay.style.top = `${origem.top}px`;
    overlay.style.width = `${origem.width}px`;
    overlay.style.height = `${origem.height}px`;
    if (logoRef.current && logoInicio) {
      logoRef.current.style.left = `${logoInicio.left}px`;
      logoRef.current.style.top = `${logoInicio.top}px`;
      logoRef.current.style.width = `${logoInicio.width}px`;
      logoRef.current.style.height = `${logoInicio.height}px`;
    }

    if (reduzido || destino.width < 40) {
      revelarNav();
      finalizar();
      return undefined;
    }

    let cancelado = false;
    const animacoes = [];

    animacoes.push(
      overlay.animate(
        [
          { left: `${origem.left}px`, top: `${origem.top}px`, width: `${origem.width}px`, height: `${origem.height}px` },
          { left: `${destino.left}px`, top: `${destino.top}px`, width: `${destino.width}px`, height: `${destino.height}px` },
        ],
        { duration: 780, easing: "cubic-bezier(0.66, 0, 0.34, 1)", fill: "forwards" }
      )
    );

    if (conteudoRef.current) {
      animacoes.push(
        conteudoRef.current.animate(
          [
            { opacity: 1, transform: "translateY(0)" },
            { opacity: 0, transform: "translateY(-16px)" },
          ],
          { duration: 420, easing: "ease-in", fill: "forwards" }
        )
      );
    }

    if (logoRef.current && logoInicio && logoFim) {
      animacoes.push(
        logoRef.current.animate(
          [
            {
              left: `${logoInicio.left}px`,
              top: `${logoInicio.top}px`,
              width: `${logoInicio.width}px`,
              height: `${logoInicio.height}px`,
            },
            {
              left: `${logoFim.left}px`,
              top: `${logoFim.top}px`,
              width: `${logoFim.width}px`,
              height: `${logoFim.height}px`,
            },
          ],
          { duration: 780, easing: "cubic-bezier(0.66, 0, 0.34, 1)", fill: "forwards" }
        )
      );
    }

    Promise.allSettled(animacoes.map((animacao) => animacao.finished)).then(async () => {
      if (cancelado) return;
      revelarNav();
      const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 200,
        easing: "ease-out",
        fill: "forwards",
      });
      await fade.finished.catch(() => {});
      if (!cancelado) finalizar();
    });

    return () => {
      cancelado = true;
      animacoes.forEach((animacao) => animacao.cancel());
    };
  }, [morph, revelarNav, finalizar]);

  if (!morph) return null;

  return (
    <div aria-hidden="true">
      <div
        ref={overlayRef}
        style={{
          position: "fixed",
          zIndex: 90,
          overflow: "hidden",
          backgroundImage: GRADIENTE,
          backgroundColor: "var(--bg-nav)",
          pointerEvents: "none",
        }}
      >
        <div
          ref={conteudoRef}
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            padding: "44px 48px 40px",
            color: "#ffffff",
          }}
        >
          <div style={{ height: "clamp(80px, 20%, 130px)", flexShrink: 0 }} />
          <div
            style={{
              margin: "auto 0",
              display: "flex",
              flexDirection: "column",
              gap: "22px",
              padding: "40px 0",
            }}
          >
            <p
              style={{
                fontSize: "1.5rem",
                lineHeight: 1.35,
                maxWidth: "24ch",
                color: "#eef2fb",
              }}
            >
              Acompanhe prazos, etapas e equipes em um só lugar.
            </p>
            <ul
              style={{
                listStyle: "none",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                borderTop: "1px solid rgba(255,255,255,0.16)",
                paddingTop: "18px",
              }}
            >
              {FEATURES.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "10px 12px",
                    fontSize: "0.9rem",
                    color: "#d4dcf0",
                  }}
                >
                  <Icon size={ICONE.md} style={{ color: "var(--laranja)", flexShrink: 0 }} />
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <div
            style={{
              borderTop: "1px solid rgba(255,255,255,0.16)",
              paddingTop: "16px",
              fontSize: "0.76rem",
              color: "#b9c6e6",
            }}
          >
            poã arquitetura · acesso restrito à equipe
          </div>
        </div>
      </div>

      <img
        ref={logoRef}
        src={logo}
        alt=""
        style={{
          position: "fixed",
          zIndex: 91,
          pointerEvents: "none",
          objectFit: "contain",
        }}
      />
    </div>
  );
}
