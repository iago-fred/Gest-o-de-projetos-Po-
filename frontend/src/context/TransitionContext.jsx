import { createContext, useCallback, useContext, useMemo, useState } from "react";

// Controla a transição visual do login -> dashboard (o painel azul "virando"
// a barra lateral). Fica no topo do app para sobreviver à troca de telas.

const TransitionContext = createContext(null);

export function TransitionProvider({ children }) {
  const [morph, setMorph] = useState(null);
  const [navRevelada, setNavRevelada] = useState(false);

  const iniciarMorph = useCallback((origem, logoOrigem = null) => {
    setNavRevelada(false);
    setMorph({ origem, logoOrigem });
  }, []);

  const revelarNav = useCallback(() => setNavRevelada(true), []);

  const finalizar = useCallback(() => {
    setMorph(null);
    setNavRevelada(false);
  }, []);

  const valor = useMemo(
    () => ({
      morph,
      navOculta: Boolean(morph) && !navRevelada,
      iniciarMorph,
      revelarNav,
      finalizar,
    }),
    [morph, navRevelada, iniciarMorph, revelarNav, finalizar]
  );

  return <TransitionContext.Provider value={valor}>{children}</TransitionContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTransicao() {
  const ctx = useContext(TransitionContext);
  if (!ctx) throw new Error("useTransicao must be used within TransitionProvider");
  return ctx;
}
