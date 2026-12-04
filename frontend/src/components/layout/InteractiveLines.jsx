import { useEffect, useState } from "react";
import styled from "styled-components";

// Linhas curvas que reagem ao mouse — usadas na navegação lateral e no login.
// O componente escuta o mouse no elemento alvo (`targetRef`) e desenha no SVG.
const Canvas = styled.svg`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
`;

export default function InteractiveLines({
  targetRef,
  lineCount = 12,
  viewBoxWidth = 240,
  viewBoxHeight = 900,
  stroke = "rgba(255, 255, 255, 0.1)",
  strokeWidth = 1,
}) {
  const [mouse, setMouse] = useState({ x: 0.5, y: 0.5, strength: 0 });

  useEffect(() => {
    const element = targetRef.current;
    if (!element) return undefined;
    // No mobile a navegação vira barra inferior e o login esconde o painel:
    // não vale gastar um RAF + setState por frame.
    if (window.matchMedia("(max-width: 768px)").matches) return undefined;

    const target = { x: 0.5, y: 0.5, active: false };
    const current = { x: 0.5, y: 0.5, strength: 0 };
    let frameId;

    const animate = () => {
      const targetStrength = target.active ? 1 : 0;
      current.x += (target.x - current.x) * 0.14;
      current.y += (target.y - current.y) * 0.14;
      current.strength += (targetStrength - current.strength) * 0.1;
      setMouse({ x: current.x, y: current.y, strength: current.strength });
      frameId = requestAnimationFrame(animate);
    };

    const handleMove = (event) => {
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      target.x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      target.y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      target.active = true;
    };

    const handleLeave = () => {
      target.active = false;
    };

    frameId = requestAnimationFrame(animate);
    element.addEventListener("pointermove", handleMove);
    element.addEventListener("pointerleave", handleLeave);

    return () => {
      cancelAnimationFrame(frameId);
      element.removeEventListener("pointermove", handleMove);
      element.removeEventListener("pointerleave", handleLeave);
    };
  }, [targetRef]);

  const mouseX = mouse.x * viewBoxWidth;
  const mouseY = mouse.y * viewBoxHeight;

  return (
    <Canvas
      viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {Array.from({ length: lineCount }, (_, i) => {
        // Topo mais estreito e saindo da esquerda fora da tela; base mais larga e inclinada.
        const topX = -100 + i * 9;
        const bottomX = 20 + i * 21;

        // Pontos ao longo da altura para permitir deformação regional.
        const yPoints = [-20, 260, 580, 920];
        const points = yPoints.map((y, index) => {
          const t = index / (yPoints.length - 1);
          const organicWave = Math.sin(t * Math.PI * 1.3 + i * 0.35) * (18 + i * 1.2);
          const baseX = topX + (bottomX - topX) * t + organicWave;

          // Influência regional do mouse (mais forte perto do cursor).
          const dy = (y - mouseY) / 220;
          const dx = baseX - mouseX;
          const regionalFalloff = Math.exp(-(dy * dy)) * mouse.strength;
          const pushDirection = dx >= 0 ? 1 : -1;
          const proximityX = Math.exp(-Math.abs(dx) / 95);
          const displacement = pushDirection * (85 * regionalFalloff * (0.35 + proximityX));

          return { x: baseX + displacement, y };
        });

        const [p0, p1, p2, p3] = points;
        const d = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;

        return <path key={i} d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} />;
      })}
    </Canvas>
  );
}
