// Eventos de agenda avulsos (compromissos criados pelo gestor para a equipe).
import { api } from "./api.js";

function mapaEvento(evento) {
  return {
    id: String(evento.id),
    titulo: evento.title,
    descricao: evento.description || "",
    data: String(evento.date).slice(0, 10),
    horaInicio: evento.start_time ? String(evento.start_time).slice(0, 5) : "",
    horaFim: evento.end_time ? String(evento.end_time).slice(0, 5) : "",
    participanteIds: (evento.participants || []).map((pessoa) => String(pessoa.id)),
    participantes: (evento.participants || []).map((pessoa) => pessoa.name),
    autor: evento.created_by ? evento.created_by.name : "",
  };
}

export async function listEventos({ inicio, fim } = {}) {
  const params = new URLSearchParams();
  if (inicio) params.set("start", inicio);
  if (fim) params.set("end", fim);
  const query = params.toString();
  const dados = await api.get(`/agenda/events${query ? `?${query}` : ""}`);
  return dados.map(mapaEvento);
}

function payload(evento) {
  return {
    title: evento.titulo.trim(),
    description: evento.descricao?.trim() || null,
    date: evento.data,
    start_time: evento.horaInicio || null,
    end_time: evento.horaFim || null,
    participant_ids: (evento.participanteIds || []).map(Number).filter((id) => !Number.isNaN(id)),
  };
}

export async function createEvento(evento) {
  return mapaEvento(await api.post("/agenda/events", payload(evento)));
}

export async function updateEvento(id, evento) {
  return mapaEvento(await api.patch(`/agenda/events/${id}`, payload(evento)));
}

export async function deleteEvento(id) {
  await api.delete(`/agenda/events/${id}`);
}
