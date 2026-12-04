// Pedidos/projetos do escritório + kanban por etapa.
// Persistido no navegador (localStorage) enquanto não existe backend.

import { hojeISO, somarDias } from "../utils/datas.js";

const STORAGE_KEY = "poa_pedidos";

export const ETAPAS = [
  { id: "viabilidade", nome: "Viabilidade" },
  { id: "estudo-preliminar", nome: "Estudo Preliminar" },
  { id: "iphan", nome: "IPHAN" },
  { id: "legal", nome: "Legal" },
  { id: "anteprojeto", nome: "Anteprojeto" },
  { id: "executivo", nome: "Executivo" },
  { id: "obra-pos-obra", nome: "Obra e pós-obra" },
];

// Nomes das etapas (compatibilidade com quem já importava esta constante).
export const ETAPAS_KANBAN = ETAPAS.map((etapa) => etapa.nome);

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

const SEED = [
  {
    id: "1",
    nome: "Residência Igatu",
    clienteId: "1",
    responsavelIds: ["1"],
    colaboradorIds: ["3"],
    orgaoIds: ["1"],
    etapaAtual: "iphan",
    tarefas: [
      { id: "1-1", titulo: "Entrega intermediária IPHAN", prazo: "2026-12-10", concluida: false },
      { id: "1-2", titulo: "Revisar memorial descritivo", prazo: "2026-11-15", concluida: true },
    ],
    etapas: {
      viabilidade: { inicio: "2026-09-01", fim: "2026-09-30", concluidoEm: "2026-09-28" },
      "estudo-preliminar": { inicio: "2026-10-01", fim: "2026-10-31", concluidoEm: "2026-10-29" },
      iphan: { inicio: "2026-11-01", fim: "2026-12-20", concluidoEm: null },
      legal: { inicio: "2026-12-21", fim: "2027-01-31", concluidoEm: null },
      anteprojeto: { inicio: "2027-02-01", fim: "2027-03-15", concluidoEm: null },
      executivo: { inicio: "2027-03-16", fim: "2027-05-31", concluidoEm: null },
      "obra-pos-obra": { inicio: "2027-06-01", fim: "2027-12-20", concluidoEm: null },
    },
  },
  {
    id: "2",
    nome: "Clínica de Hemodiálise",
    clienteId: "2",
    responsavelIds: ["2"],
    colaboradorIds: ["1", "3"],
    orgaoIds: ["2"],
    etapaAtual: "executivo",
    tarefas: [
      { id: "2-1", titulo: "Compatibilizar elétrica e hidráulica", prazo: "2027-01-20", concluida: false },
      { id: "2-2", titulo: "Enviar ART ao cliente", prazo: "2026-12-15", concluida: true },
    ],
    etapas: {
      viabilidade: { inicio: "2026-06-01", fim: "2026-06-30", concluidoEm: "2026-06-27" },
      "estudo-preliminar": { inicio: "2026-07-01", fim: "2026-07-31", concluidoEm: "2026-07-30" },
      iphan: { inicio: "2026-08-01", fim: "2026-08-31", concluidoEm: "2026-08-25" },
      legal: { inicio: "2026-09-01", fim: "2026-10-15", concluidoEm: "2026-10-10" },
      anteprojeto: { inicio: "2026-10-16", fim: "2026-11-30", concluidoEm: "2026-11-28" },
      executivo: { inicio: "2026-12-01", fim: "2027-01-31", concluidoEm: null },
      "obra-pos-obra": { inicio: "2027-02-01", fim: "2027-07-31", concluidoEm: null },
    },
  },
];

function carregar() {
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    if (salvo) {
      const lista = JSON.parse(salvo);
      if (Array.isArray(lista)) {
        return lista.map((pedido) => ({
          ...pedido,
          etapas: normalizarEtapas(pedido.etapas),
          tarefas: (pedido.tarefas || []).map((tarefa) => ({ ...tarefa })),
          responsavelIds: [...(pedido.responsavelIds || [])],
          colaboradorIds: [...(pedido.colaboradorIds || [])],
          orgaoIds: [...(pedido.orgaoIds || [])],
        }));
      }
    }
  } catch {
    // conteúdo inválido: volta ao seed
  }
  return SEED.map((pedido) => ({
    ...pedido,
    etapas: normalizarEtapas(pedido.etapas),
    tarefas: pedido.tarefas.map((tarefa) => ({ ...tarefa })),
  }));
}

function salvar(lista) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
  } catch {
    // sem persistência: mantém em memória
  }
}

let pedidos = carregar();

function copiar(pedido) {
  return {
    ...pedido,
    etapas: normalizarEtapas(pedido.etapas),
    tarefas: (pedido.tarefas || []).map((tarefa) => ({ ...tarefa })),
    responsavelIds: [...(pedido.responsavelIds || [])],
    colaboradorIds: [...(pedido.colaboradorIds || [])],
    orgaoIds: [...(pedido.orgaoIds || [])],
  };
}

export async function listPedidos() {
  return pedidos.map(copiar);
}

export async function createPedido(data) {
  const agora = new Date().toISOString();
  const novo = {
    id: String(Date.now()),
    nome: data.nome.trim(),
    clienteId: data.clienteId,
    responsavelIds: [...(data.responsavelIds || [])],
    colaboradorIds: [...(data.colaboradorIds || [])],
    orgaoIds: [...(data.orgaoIds || [])],
    etapaAtual: ETAPAS[0].id,
    tarefas: (data.tarefas || [])
      .filter((tarefa) => tarefa.titulo && tarefa.titulo.trim())
      .map((tarefa, indice) => ({
        id: `${Date.now()}-${indice}`,
        titulo: tarefa.titulo.trim(),
        prazo: tarefa.prazo || "",
        concluida: Boolean(tarefa.concluida),
      })),
    etapas: normalizarEtapas(data.prazosEtapas),
    concluidoEm: null,
    canceladoEm: null,
    docsConcluidos: { ...(data.docsConcluidos || {}) },
    criadoEm: agora,
    atualizadoEm: agora,
  };
  novo.etapas[ETAPAS[0].id].inicio = novo.etapas[ETAPAS[0].id].inicio || hojeISO();
  pedidos = [...pedidos, novo];
  salvar(pedidos);
  return copiar(novo);
}

export async function updatePedido(id, data) {
  let atualizado = null;
  pedidos = pedidos.map((pedido) => {
    if (pedido.id !== id) return pedido;
    atualizado = copiar(pedido);
    atualizado.nome = data.nome.trim();
    atualizado.clienteId = data.clienteId;
    atualizado.responsavelIds = [...(data.responsavelIds || [])];
    atualizado.colaboradorIds = [...(data.colaboradorIds || [])];
    atualizado.orgaoIds = [...(data.orgaoIds || [])];
    atualizado.tarefas = (data.tarefas || [])
      .filter((tarefa) => tarefa.titulo && tarefa.titulo.trim())
      .map((tarefa, indice) => ({
        id: tarefa.id || `${Date.now()}-${indice}`,
        titulo: tarefa.titulo.trim(),
        prazo: tarefa.prazo || "",
        concluida: Boolean(tarefa.concluida),
      }));
    atualizado.docsConcluidos = { ...(data.docsConcluidos || {}) };
    atualizado.etapas = normalizarEtapas(data.prazosEtapas);
    // Preserva a data de conclusão das etapas que já foram concluídas
    // (editar o pedido não pode apagar o histórico do kanban).
    const anteriores = normalizarEtapas(pedido.etapas);
    ETAPAS.forEach((etapa) => {
      atualizado.etapas[etapa.id].concluidoEm = anteriores[etapa.id].concluidoEm;
    });
    atualizado.atualizadoEm = new Date().toISOString();
    return atualizado;
  });
  salvar(pedidos);
  return atualizado ? copiar(atualizado) : null;
}

export async function deletePedido(id) {
  pedidos = pedidos.filter((pedido) => pedido.id !== id);
  salvar(pedidos);
}

// Move o pedido no kanban e ajusta as datas automaticamente:
// - saindo de uma etapa (avançando), a data de CONCLUSÃO dela vira hoje;
// - entrando numa etapa, o início vira hoje se estiver vazio e o prazo
//   (término) é reajustado pra frente se já tiver vencido;
// - voltando etapas, a conclusão das etapas reabertas é limpa.
export async function moverPedido(id, novaEtapaId) {
  const indiceDestino = ETAPAS.findIndex((etapa) => etapa.id === novaEtapaId);
  if (indiceDestino < 0) return null;

  const hoje = hojeISO();
  let atualizado = null;

  pedidos = pedidos.map((pedido) => {
    if (pedido.id !== id || pedido.concluidoEm || pedido.canceladoEm) return pedido;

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
        const chave = ETAPAS[i].id;
        etapas[chave].concluidoEm = null;
      }
      etapas[novaEtapaId].inicio = etapas[novaEtapaId].inicio || hoje;
    }

    atualizado = {
      ...copiar(pedido),
      etapaAtual: novaEtapaId,
      etapas,
      atualizadoEm: new Date().toISOString(),
    };
    return atualizado;
  });

  salvar(pedidos);
  return atualizado ? copiar(atualizado) : null;
}

// Conclui o pedido: ele sai do kanban e passa a aparecer na lista de concluídos.
// A etapa atual (onde o card estava) é marcada como concluída hoje.
export async function concluirPedido(id) {
  let atualizado = null;
  pedidos = pedidos.map((pedido) => {
    if (pedido.id !== id || pedido.canceladoEm) return pedido;
    const base = copiar(pedido);
    const etapas = normalizarEtapas(base.etapas);
    if (!etapas[base.etapaAtual].concluidoEm) {
      etapas[base.etapaAtual].concluidoEm = hojeISO();
    }
    atualizado = {
      ...base,
      etapas,
      concluidoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };
    return atualizado;
  });
  salvar(pedidos);
  return atualizado ? copiar(atualizado) : null;
}

// Reabre um pedido concluído: volta para o kanban na etapa em que foi concluído.
export async function reabrirPedido(id) {
  let atualizado = null;
  pedidos = pedidos.map((pedido) => {
    if (pedido.id !== id) return pedido;
    const base = copiar(pedido);
    const etapas = normalizarEtapas(base.etapas);
    etapas[base.etapaAtual].concluidoEm = null;
    atualizado = {
      ...base,
      etapas,
      concluidoEm: null,
      canceladoEm: null,
      atualizadoEm: new Date().toISOString(),
    };
    return atualizado;
  });
  salvar(pedidos);
  return atualizado ? copiar(atualizado) : null;
}

// Cancela o pedido: sai do kanban e vai para a lista de cancelados.
export async function cancelarPedido(id) {
  let atualizado = null;
  pedidos = pedidos.map((pedido) => {
    if (pedido.id !== id) return pedido;
    const base = copiar(pedido);
    atualizado = {
      ...base,
      concluidoEm: null,
      canceladoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };
    return atualizado;
  });
  salvar(pedidos);
  return atualizado ? copiar(atualizado) : null;
}

// Marca/desmarca a conclusão de uma etapa (usado no check-list da timeline).
export async function alternarEtapaConcluida(id, etapaId) {
  let atualizado = null;
  pedidos = pedidos.map((pedido) => {
    if (pedido.id !== id || pedido.canceladoEm || pedido.concluidoEm) return pedido;
    const base = copiar(pedido);
    if (!base.etapas[etapaId]) return pedido;
    const etapas = normalizarEtapas(base.etapas);
    etapas[etapaId].concluidoEm = etapas[etapaId].concluidoEm ? null : hojeISO();
    atualizado = {
      ...base,
      etapas,
      atualizadoEm: new Date().toISOString(),
    };
    return atualizado;
  });
  salvar(pedidos);
  return atualizado ? copiar(atualizado) : null;
}

// Marca/desmarca um documento do check-list (usado pela timeline/órgãos).
export async function alternarDocumentoConcluido(id, chave) {
  let atualizado = null;
  pedidos = pedidos.map((pedido) => {
    if (pedido.id !== id) return pedido;
    const base = copiar(pedido);
    atualizado = {
      ...base,
      docsConcluidos: {
        ...(base.docsConcluidos || {}),
        [chave]: !(base.docsConcluidos || {})[chave],
      },
      atualizadoEm: new Date().toISOString(),
    };
    return atualizado;
  });
  salvar(pedidos);
  return atualizado ? copiar(atualizado) : null;
}

export async function toggleTarefaPedido(pedidoId, tarefaId) {
  let atualizado = null;
  pedidos = pedidos.map((pedido) => {
    if (pedido.id !== pedidoId) return pedido;
    const base = copiar(pedido);
    atualizado = {
      ...base,
      tarefas: base.tarefas.map((tarefa) =>
        tarefa.id === tarefaId ? { ...tarefa, concluida: !tarefa.concluida } : tarefa
      ),
      atualizadoEm: new Date().toISOString(),
    };
    return atualizado;
  });
  salvar(pedidos);
  return atualizado ? copiar(atualizado) : null;
}
