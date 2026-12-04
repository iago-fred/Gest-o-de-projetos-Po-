// Pedidos/projetos do escritório + kanban por etapa, 100% na API.
import { hojeISO, somarDias } from "../utils/datas.js";
import { api } from "./api.js";

export const ETAPAS = [
  { id: "viabilidade", nome: "Viabilidade" },
  { id: "estudo-preliminar", nome: "Estudo Preliminar" },
  { id: "iphan", nome: "IPHAN" },
  { id: "legal", nome: "Legal" },
  { id: "anteprojeto", nome: "Anteprojeto" },
  { id: "executivo", nome: "Executivo" },
  { id: "obra-pos-obra", nome: "Obra e pós-obra" },
];

export const ETAPAS_KANBAN = ETAPAS.map((etapa) => etapa.nome);

// O backend usa snake_case nas etapas.
const PARA_BACKEND = {
  "estudo-preliminar": "estudo_preliminar",
  "obra-pos-obra": "obra_pos_obra",
};
const PARA_FRONT = {
  estudo_preliminar: "estudo-preliminar",
  obra_pos_obra: "obra-pos-obra",
};

function etapaBackend(id) {
  return PARA_BACKEND[id] || id;
}

function etapaFront(id) {
  return PARA_FRONT[id] || id;
}

function numeroOuNull(valor) {
  return valor === "" || valor === null || valor === undefined ? null : Number(valor);
}

function idsNumericos(lista = []) {
  return lista.map(Number).filter((id) => !Number.isNaN(id));
}

function etapasVazias() {
  const prazos = {};
  ETAPAS.forEach((etapa) => {
    prazos[etapa.id] = { inicio: "", fim: "", concluidoEm: null };
  });
  return prazos;
}

function normalizarEtapas(prazos = {}) {
  const base = etapasVazias();
  ETAPAS.forEach((etapa) => {
    const prazo = prazos[etapa.id] || {};
    base[etapa.id] = {
      inicio: prazo.inicio || "",
      fim: prazo.fim || "",
      concluidoEm: prazo.concluidoEm || null,
    };
  });
  return base;
}

// Converte as etapas do front para o payload da API. `stagesBrutos` preserva
// conclusões antigas quando o formulário não envia `concluidoEm`.
function criarPayloadEtapas(etapas, stagesBrutos = null) {
  const conclusaoBruta = {};
  (stagesBrutos || []).forEach((row) => {
    conclusaoBruta[row.stage] = row.completed_at || null;
  });
  return ETAPAS.map((etapa) => {
    const backend = etapaBackend(etapa.id);
    const prazo = etapas[etapa.id] || {};
    return {
      stage: backend,
      start_date: prazo.inicio || null,
      end_date: prazo.fim || null,
      completed_at:
        prazo.concluidoEm !== undefined && prazo.concluidoEm !== null
          ? prazo.concluidoEm
          : conclusaoBruta[backend] || null,
    };
  });
}

function mapaProjeto(projeto) {
  const etapas = etapasVazias();
  (projeto.stages || []).forEach((row) => {
    const id = etapaFront(row.stage);
    etapas[id] = {
      inicio: row.start_date || "",
      fim: row.end_date || "",
      concluidoEm: row.completed_at || null,
    };
  });

  const docsConcluidos = {};
  (projeto.checklist || []).forEach((item) => {
    docsConcluidos[`${item.approval_body_id}::${item.title}`] = item.done;
  });

  return {
    id: String(projeto.id),
    nome: projeto.name,
    clienteId: projeto.client_id != null ? String(projeto.client_id) : "",
    responsavelIds: (projeto.responsaveis || []).map((u) => String(u.id)),
    colaboradorIds: (projeto.colaboradores || []).map((u) => String(u.id)),
    orgaoIds: (projeto.approval_body_ids || []).map(String),
    etapaAtual: etapaFront(projeto.stage),
    tarefas: (projeto.tasks || []).map((tarefa) => ({
      id: String(tarefa.id),
      titulo: tarefa.title,
      prazo: tarefa.due_date || "",
      concluida: tarefa.done,
    })),
    etapas,
    docsConcluidos,
    concluidoEm: projeto.completed_at || null,
    canceladoEm: projeto.canceled_at || null,
    criadoEm: projeto.created_at,
    atualizadoEm: projeto.updated_at,
  };
}

async function carregarProjeto(id) {
  return mapaProjeto(await api.get(`/projects/${id}`));
}

async function sincronizarTarefas(projetoId, atuais, desejadas) {
  const desejadasComId = new Set(
    desejadas.filter((tarefa) => tarefa.id).map((tarefa) => String(tarefa.id))
  );

  for (const tarefa of atuais) {
    if (!desejadasComId.has(String(tarefa.id))) {
      await api.delete(`/projects/${projetoId}/tasks/${tarefa.id}`);
    }
  }

  for (const tarefa of desejadas) {
    if (tarefa.id) {
      await api.patch(`/projects/${projetoId}/tasks/${tarefa.id}`, {
        title: tarefa.titulo,
        due_date: tarefa.prazo || null,
        done: Boolean(tarefa.concluida),
      });
    } else {
      const criada = await api.post(`/projects/${projetoId}/tasks`, {
        title: tarefa.titulo,
        due_date: tarefa.prazo || null,
      });
      if (tarefa.concluida) {
        await api.patch(`/projects/${projetoId}/tasks/${criada.id}`, { done: true });
      }
    }
  }
}

async function sincronizarDocumentos(projetoId, docsConcluidos = {}) {
  const projeto = await api.get(`/projects/${projetoId}`);
  for (const item of projeto.checklist || []) {
    const chave = `${item.approval_body_id}::${item.title}`;
    const desejado = Boolean(docsConcluidos[chave]);
    if (item.done !== desejado) {
      await api.patch(`/projects/${projetoId}/checklist/${item.id}`, { done: desejado });
    }
  }
}

export async function listPedidos() {
  return (await api.get("/projects")).map(mapaProjeto);
}

export async function createPedido(data) {
  const projeto = await api.post("/projects", {
    name: data.nome.trim(),
    client_id: numeroOuNull(data.clienteId),
    responsavel_ids: idsNumericos(data.responsavelIds),
    colaborador_ids: idsNumericos(data.colaboradorIds),
    approval_body_ids: idsNumericos(data.orgaoIds),
    stages: criarPayloadEtapas(normalizarEtapas(data.prazosEtapas)),
  });

  await sincronizarTarefas(projeto.id, [], data.tarefas || []);
  await sincronizarDocumentos(projeto.id, data.docsConcluidos || {});
  return carregarProjeto(projeto.id);
}

export async function updatePedido(id, data) {
  const bruto = await api.get(`/projects/${id}`);
  const atual = mapaProjeto(bruto);

  await api.patch(`/projects/${id}`, {
    name: data.nome.trim(),
    client_id: numeroOuNull(data.clienteId),
    responsavel_ids: idsNumericos(data.responsavelIds),
    colaborador_ids: idsNumericos(data.colaboradorIds),
    approval_body_ids: idsNumericos(data.orgaoIds),
    stages: criarPayloadEtapas(normalizarEtapas(data.prazosEtapas), bruto.stages),
  });

  await sincronizarTarefas(id, atual.tarefas, data.tarefas || []);
  await sincronizarDocumentos(id, data.docsConcluidos || {});
  return carregarProjeto(id);
}

export async function deletePedido(id) {
  await api.delete(`/projects/${id}`);
}

// Move o card: etapas deixadas para trás são concluídas hoje; a etapa de destino
// ganha início se estiver vazio e o prazo é reajustado se já venceu.
export async function moverPedido(id, novaEtapaId) {
  const indiceDestino = ETAPAS.findIndex((etapa) => etapa.id === novaEtapaId);
  if (indiceDestino < 0) return null;

  const bruto = await api.get(`/projects/${id}`);
  const pedido = mapaProjeto(bruto);
  if (pedido.concluidoEm || pedido.canceladoEm) return pedido;

  const hoje = hojeISO();
  const indiceAtual = ETAPAS.findIndex((etapa) => etapa.id === pedido.etapaAtual);
  const etapas = normalizarEtapas(pedido.etapas);

  if (indiceDestino > indiceAtual) {
    for (let i = indiceAtual; i < indiceDestino; i += 1) {
      const chave = ETAPAS[i].id;
      etapas[chave].concluidoEm = etapas[chave].concluidoEm || hoje;
    }
    const alvo = etapas[novaEtapaId];
    alvo.inicio = alvo.inicio || hoje;
    if (alvo.fim && alvo.fim < hoje) {
      alvo.fim = somarDias(hoje, 7);
    }
  } else if (indiceDestino < indiceAtual) {
    for (let i = indiceDestino; i <= indiceAtual; i += 1) {
      etapas[ETAPAS[i].id].concluidoEm = null;
    }
    etapas[novaEtapaId].inicio = etapas[novaEtapaId].inicio || hoje;
  }

  await api.patch(`/projects/${id}`, {
    stage: etapaBackend(novaEtapaId),
    stages: criarPayloadEtapas(etapas, bruto.stages),
  });
  return carregarProjeto(id);
}

export async function concluirPedido(id) {
  const bruto = await api.get(`/projects/${id}`);
  const pedido = mapaProjeto(bruto);
  const etapas = normalizarEtapas(pedido.etapas);
  const hoje = hojeISO();
  if (!etapas[pedido.etapaAtual].concluidoEm) {
    etapas[pedido.etapaAtual].concluidoEm = hoje;
  }
  await api.patch(`/projects/${id}`, {
    completed_at: hoje,
    stages: criarPayloadEtapas(etapas, bruto.stages),
  });
  return carregarProjeto(id);
}

export async function reabrirPedido(id) {
  const bruto = await api.get(`/projects/${id}`);
  const pedido = mapaProjeto(bruto);
  const etapas = normalizarEtapas(pedido.etapas);
  etapas[pedido.etapaAtual].concluidoEm = null;
  await api.patch(`/projects/${id}`, {
    completed_at: null,
    canceled_at: null,
    stages: criarPayloadEtapas(etapas, bruto.stages),
  });
  return carregarProjeto(id);
}

export async function cancelarPedido(id) {
  await api.patch(`/projects/${id}`, {
    completed_at: null,
    canceled_at: hojeISO(),
  });
  return carregarProjeto(id);
}

export async function alternarEtapaConcluida(id, etapaId) {
  const bruto = await api.get(`/projects/${id}`);
  const pedido = mapaProjeto(bruto);
  if (pedido.canceladoEm || pedido.concluidoEm || !pedido.etapas[etapaId]) return pedido;

  const etapas = normalizarEtapas(pedido.etapas);
  etapas[etapaId].concluidoEm = etapas[etapaId].concluidoEm ? null : hojeISO();
  await api.patch(`/projects/${id}`, {
    stages: criarPayloadEtapas(etapas, bruto.stages),
  });
  return carregarProjeto(id);
}

export async function alternarDocumentoConcluido(id, chave) {
  const bruto = await api.get(`/projects/${id}`);
  const item = (bruto.checklist || []).find(
    (row) => `${row.approval_body_id}::${row.title}` === chave
  );
  if (!item) return mapaProjeto(bruto);
  await api.patch(`/projects/${id}/checklist/${item.id}`, { done: !item.done });
  return carregarProjeto(id);
}

export async function toggleTarefaPedido(pedidoId, tarefaId) {
  const pedido = await carregarProjeto(pedidoId);
  const tarefa = pedido.tarefas.find((item) => item.id === String(tarefaId));
  if (!tarefa) return pedido;
  await api.patch(`/projects/${pedidoId}/tasks/${tarefaId}`, {
    done: !tarefa.concluida,
  });
  return carregarProjeto(pedidoId);
}
