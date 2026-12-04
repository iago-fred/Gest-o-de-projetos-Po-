// Regras de acesso do app:
// - gestor: cria, edita, move, conclui e cancela
// - sócio: somente leitura
// - colaborador: leitura + check de documentos e de etapas dos projetos em que está inserido

export function podeGerenciar(user) {
  return user?.role === "gestor";
}

export function podeCheckar(user) {
  return user?.role === "gestor" || user?.role === "colaborador";
}

export function participaDoPedido(user, pedido) {
  if (!user || !pedido) return false;
  return (
    (pedido.responsavelIds || []).includes(user.id) ||
    (pedido.colaboradorIds || []).includes(user.id)
  );
}

// Colaborador só enxerga os projetos em que está inserido; gestor e sócio veem tudo.
export function podeVerPedido(user, pedido) {
  if (!user) return false;
  if (user.role !== "colaborador") return true;
  return participaDoPedido(user, pedido);
}
