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

const TODAS_AS_ETAPAS = ETAPAS.map((etapa) => etapa.id);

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
function criarPayloadEtapas(etapas, habilitadas = TODAS_AS_ETAPAS, stagesBrutos = null) {
  const conclusaoBruta = {};
  const idsHabilitados = new Set(habilitadas);
  (stagesBrutos || []).forEach((row) => {
    conclusaoBruta[row.stage] = row.completed_at || null;
  });
  return ETAPAS.filter((etapa) => idsHabilitados.has(etapa.id)).map((etapa) => {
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
      fimEfetivo: row.effective_end_date || row.end_date || "",
      concluidoEm: row.completed_at || null,
    };
  });

  const habilitadasBackend =
    projeto.enabled_stages && projeto.enabled_stages.length > 0
      ? projeto.enabled_stages
      : (projeto.stages || []).map((row) => row.stage);
  const habilitadas = ETAPAS.filter((etapa) =>
    habilitadasBackend.includes(etapaBackend(etapa.id))
  ).map((etapa) => etapa.id);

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
    etapasHabilitadas: habilitadas.length > 0 ? habilitadas : [...TODAS_AS_ETAPAS],
    pauseDias: projeto.pause_days || 0,
    tags: (projeto.tags || []).map((tag) => ({
      id: String(tag.id),
      tipo: tag.kind,
      numero: tag.number,
      label: tag.label,
      ativo: Boolean(tag.active),
      inicio: tag.started_at,
      fim: tag.ended_at,
      dias: tag.days_active,
    })),
    tarefas: (projeto.tasks || []).map((tarefa) => ({
      id: String(tarefa.id),
      titulo: tarefa.title,
      prazo: tarefa.due_date || "",
      concluida: tarefa.done,
      responsavelId: tarefa.assignee_id != null ? String(tarefa.assignee_id) : "",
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
        assignee_id: numeroOuNull(tarefa.responsavelId),
      });
    } else {
      const criada = await api.post(`/projects/${projetoId}/tasks`, {
        title: tarefa.titulo,
        due_date: tarefa.prazo || null,
        assignee_id: numeroOuNull(tarefa.responsavelId),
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
    stages_enabled: data.etapasHabilitadas.map(etapaBackend),
    stages: criarPayloadEtapas(
      normalizarEtapas(data.prazosEtapas),
      data.etapasHabilitadas
    ),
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
    stages_enabled: data.etapasHabilitadas.map(etapaBackend),
    // O formulário é a fonte da verdade: etapa desmarcada (null) precisa ser desfeita de fato.
    stages: criarPayloadEtapas(
      normalizarEtapas(data.prazosEtapas),
      data.etapasHabilitadas
    ),
  });

  await sincronizarTarefas(id, atual.tarefas, data.tarefas || []);
  await sincronizarDocumentos(id, data.docsConcluidos || {});
  return carregarProjeto(id);
}

export async function deletePedido(id) {
  await api.delete(`/projects/${id}`);
}

// Etapa válida mais próxima na direção do movimento (mesma regra do backend).
function resolverEtapaDestino(destino, atual, habilitadas) {
  if (habilitadas.includes(destino)) return destino;
  const indicePedido = ETAPAS.findIndex((etapa) => etapa.id === destino);
  const indiceAtual = ETAPAS.findIndex((etapa) => etapa.id === atual);
  if (indicePedido >= indiceAtual) {
    const proxima = ETAPAS.slice(indicePedido).find((etapa) => habilitadas.includes(etapa.id));
    return proxima ? proxima.id : habilitadas[habilitadas.length - 1];
  }
  for (let i = indicePedido; i >= 0; i -= 1) {
    if (habilitadas.includes(ETAPAS[i].id)) return ETAPAS[i].id;
  }
  return habilitadas[0];
}

// Move o card: etapas deixadas para trás são concluídas hoje; a etapa de destino
// ganha início se estiver vazio e o prazo é reajustado se já venceu.
export async function moverPedido(id, novaEtapaId) {
  if (!ETAPAS.some((etapa) => etapa.id === novaEtapaId)) return null;

  const bruto = await api.get(`/projects/${id}`);
  const pedido = mapaProjeto(bruto);
  if (pedido.concluidoEm || pedido.canceladoEm) return pedido;

  const hoje = hojeISO();
  const indiceAtual = ETAPAS.findIndex((etapa) => etapa.id === pedido.etapaAtual);
  const habilitadas = pedido.etapasHabilitadas;
  const alvoId = resolverEtapaDestino(novaEtapaId, pedido.etapaAtual, habilitadas);
  const indiceAlvo = ETAPAS.findIndex((etapa) => etapa.id === alvoId);
  if (indiceAlvo < 0 || alvoId === pedido.etapaAtual) return pedido;
  const etapas = normalizarEtapas(pedido.etapas);

  if (indiceAlvo > indiceAtual) {
    for (let i = indiceAtual; i < indiceAlvo; i += 1) {
      const chave = ETAPAS[i].id;
      if (habilitadas.includes(chave)) {
        etapas[chave].concluidoEm = etapas[chave].concluidoEm || hoje;
      }
    }
    const alvo = etapas[alvoId];
    alvo.inicio = alvo.inicio || hoje;
    if (alvo.fim && alvo.fim < hoje) {
      alvo.fim = somarDias(hoje, 7);
    }
  } else if (indiceAlvo < indiceAtual) {
    for (let i = indiceAlvo; i <= indiceAtual; i += 1) {
      const chave = ETAPAS[i].id;
      if (habilitadas.includes(chave)) {
        etapas[chave].concluidoEm = null;
      }
    }
    etapas[alvoId].inicio = etapas[alvoId].inicio || hoje;
  }

  await api.patch(`/projects/${id}`, {
    stage: etapaBackend(alvoId),
    stages: criarPayloadEtapas(etapas, habilitadas, bruto.stages),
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
    stages: criarPayloadEtapas(etapas, pedido.etapasHabilitadas, bruto.stages),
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
    stages: criarPayloadEtapas(etapas, pedido.etapasHabilitadas, bruto.stages),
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

export async function adicionarTagProjeto(pedidoId, kind) {
  await api.post(`/projects/${pedidoId}/tags`, { kind });
  return carregarProjeto(pedidoId);
}

export async function removerTagProjeto(pedidoId, tagId) {
  await api.delete(`/projects/${pedidoId}/tags/${tagId}`);
  return carregarProjeto(pedidoId);
}

export async function atualizarTagProjeto(pedidoId, tagId, numero) {
  await api.patch(`/projects/${pedidoId}/tags/${tagId}`, { number: numero });
  return carregarProjeto(pedidoId);
}
