let mockOrgaos = [
  {
    id: "1",
    nome: "IPHAN",
    documentos: ["RRT/ART", "Projeto Arquitetônico", "Memorial Descritivo"],
  },
  {
    id: "2",
    nome: "Pref. Salvador",
    documentos: ["Alvará de Construção", "Planta de Situação", "IPTU"],
  },
];

// Substitua o conteúdo destas funções por chamadas HTTP (fetch/axios) quando conectar ao backend.
export async function listOrgaos() {
  return [...mockOrgaos];
}

export async function createOrgao(data) {
  const novo = {
    id: String(Date.now()),
    nome: data.nome,
    documentos: [...data.documentos],
  };
  mockOrgaos = [...mockOrgaos, novo];
  return novo;
}

export async function updateOrgao(id, data) {
  let atualizado = null;
  mockOrgaos = mockOrgaos.map((item) => {
    if (item.id === id) {
      atualizado = { ...item, nome: data.nome, documentos: [...data.documentos] };
      return atualizado;
    }
    return item;
  });
  return atualizado;
}

export async function deleteOrgao(id) {
  mockOrgaos = mockOrgaos.filter((item) => item.id !== id);
}
