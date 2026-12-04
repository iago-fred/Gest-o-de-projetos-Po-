import { api } from "./api";

function mapear(usuario) {
  return {
    id: String(usuario.id),
    nome: usuario.name,
    username: usuario.username || "",
    email: usuario.email,
    telefone: usuario.phone || "",
    nivel: usuario.role,
  };
}

export async function listUsuarios() {
  return (await api.get("/users")).map(mapear);
}

export async function createUsuario(data) {
  const criado = await api.post("/users", {
    name: data.nome.trim(),
    username: data.username.trim(),
    email: data.email.trim(),
    phone: data.telefone.trim() || null,
    role: data.nivel,
    password: data.senha,
  });
  return mapear(criado);
}

export async function updateUsuario(id, data) {
  const payload = {
    name: data.nome.trim(),
    username: data.username.trim(),
    email: data.email.trim(),
    phone: data.telefone.trim() || null,
    role: data.nivel,
  };
  // Só envia a senha quando o gestor preencheu o campo (vazio = manter).
  if (data.senha) payload.password = data.senha;

  const atualizado = await api.patch(`/users/${id}`, payload);
  return mapear(atualizado);
}

export async function deleteUsuario(id) {
  return mapear(await api.delete(`/users/${id}`));
}
