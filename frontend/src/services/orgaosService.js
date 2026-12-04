import { api } from "./api";

function mapear(orgao) {
  return {
    id: String(orgao.id),
    nome: orgao.name,
    documentos: [...(orgao.documents || [])],
  };
}

export async function listOrgaos() {
  return (await api.get("/approval-bodies")).map(mapear);
}

export async function createOrgao(data) {
  const criado = await api.post("/approval-bodies", {
    name: data.nome.trim(),
    documents: data.documentos,
  });
  return mapear(criado);
}

export async function updateOrgao(id, data) {
  const atualizado = await api.patch(`/approval-bodies/${id}`, {
    name: data.nome.trim(),
    documents: data.documentos,
  });
  return mapear(atualizado);
}

export async function deleteOrgao(id) {
  await api.delete(`/approval-bodies/${id}`);
}
