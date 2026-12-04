// Regras de acesso do app:
// - gestor: cria, edita, move, conclui e cancela qualquer projeto
// - sócio: somente leitura
// - colaborador: lê todos os projetos; só marca o checkbox de tarefas dos projetos
//   em que está inserido (responsável ou colaborador)

export function podeGerenciar(user) {
  return user?.role === "gestor";
}

export function participaDoPedido(user, pedido) {
  if (!user || !pedido) return false;
  return (
    (pedido.responsavelIds || []).includes(user.id) ||
    (pedido.colaboradorIds || []).includes(user.id)
  );
}

// Leitura: gestor, sócio e colaborador veem todos os projetos do escritório.
// A escrita (checkbox de tarefa) é limitada aos projetos em que o usuário participa.
export function podeEscreverNoPedido(user, pedido) {
  if (!user) return false;
  if (user.role === "gestor") return true;
  if (user.role !== "colaborador") return false;
  return participaDoPedido(user, pedido);
}
