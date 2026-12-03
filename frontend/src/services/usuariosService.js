let mockUsuarios = [
  {
    id: "1",
    nome: "Lucas Gestor",
    username: "lucas.gestor",
    email: "gestor@poa.com",
    telefone: "(71) 99999-0001",
    nivel: "gestor",
  },
  {
    id: "2",
    nome: "Alexandre Sócio",
    username: "alexandre.socio",
    email: "socio@poa.com",
    telefone: "",
    nivel: "socio",
  },
  {
    id: "3",
    nome: "Gabriela Colaboradora",
    username: "gabriela.colab",
    email: "colaborador@poa.com",
    telefone: "",
    nivel: "colaborador",
  },
];

// Substitua o conteúdo destas funções por chamadas HTTP (fetch/axios) quando conectar ao backend.
export async function listUsuarios() {
  return [...mockUsuarios];
}

export async function createUsuario(data) {
  const { senha: _, ...rest } = data;
  const novo = {
    id: String(Date.now()),
    ...rest,
  };
  mockUsuarios = [...mockUsuarios, novo];
  return novo;
}

export async function updateUsuario(id, data) {
  const { senha: _, ...rest } = data;
  let atualizado = null;
  mockUsuarios = mockUsuarios.map((item) => {
    if (item.id === id) {
      atualizado = { ...item, ...rest };
      return atualizado;
    }
    return item;
  });
  return atualizado;
}

export async function deleteUsuario(id) {
  mockUsuarios = mockUsuarios.filter((item) => item.id !== id);
}
