// Mensagens amigáveis para erros vindos da API (ApiError) ou falhas de rede.
export function mensagemDeErro(erro, padrao = "Algo deu errado. Tente novamente.") {
  if (!erro) return padrao;
  if (erro.name === "ApiError" && erro.message) return erro.message;
  return padrao;
}
