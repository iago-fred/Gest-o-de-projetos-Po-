import { api } from "./api";

function mapear(contato) {
  return {
    id: String(contato.id),
    nome: contato.name,
    email: contato.email || "",
    telefone: contato.phone || "",
  };
}

export async function listContatos() {
  return (await api.get("/contacts")).map(mapear);
}

export async function createContato(data) {
  const criado = await api.post("/contacts", {
    name: data.nome.trim(),
    email: data.email.trim() || null,
    phone: data.telefone.trim() || null,
  });
  return mapear(criado);
}

export async function updateContato(id, data) {
  const atualizado = await api.patch(`/contacts/${id}`, {
    name: data.nome.trim(),
    email: data.email.trim() || null,
    phone: data.telefone.trim() || null,
  });
  return mapear(atualizado);
}

export async function deleteContato(id) {
  await api.delete(`/contacts/${id}`);
}
