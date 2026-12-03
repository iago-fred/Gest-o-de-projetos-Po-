export const ETAPAS_KANBAN = [
  "Viabilidade",
  "Estudo Preliminar",
  "IPHAN",
  "Legal",
  "Anteprojeto",
  "Executivo",
  "Obra e pós-obra",
];

let mockProjetos = [
  {
    id: "1",
    codigo: "RIG",
    nome: "Residência Igatu",
    etapaAtual: "IPHAN",
    prazosEtapas: {
      Viabilidade: "2026-10-10",
      "Estudo Preliminar": "2026-10-28",
      IPHAN: "2026-11-25",
      Legal: "2026-12-18",
      Anteprojeto: "2027-01-15",
      Executivo: "2027-02-20",
      "Obra e pós-obra": "2027-06-30",
    },
    tarefas: [
      { id: "t1", titulo: "Entrega intermediária IPHAN", prazo: "2026-11-20", concluida: false },
      { id: "t2", titulo: "Revisar memorial descritivo", prazo: "2026-12-10", concluida: true },
    ],
  },
  {
    id: "2",
    codigo: "CHE",
    nome: "Clínica de Hemodiálise",
    etapaAtual: "Executivo",
    prazosEtapas: {
      Viabilidade: "2026-09-15",
      "Estudo Preliminar": "2026-10-05",
      IPHAN: "2026-10-20",
      Legal: "2026-11-10",
      Anteprojeto: "2026-11-30",
      Executivo: "2026-12-22",
      "Obra e pós-obra": "2027-05-15",
    },
    tarefas: [
      { id: "t3", titulo: "Compatibilizar elétrica e hidráulica", prazo: "2026-12-15", concluida: false },
    ],
  },
];

// Substitua o conteúdo destas funções por chamadas HTTP (fetch/axios) quando conectar ao backend.
export async function listProjetos() {
  return mockProjetos.map((p) => ({
    ...p,
    prazosEtapas: { ...p.prazosEtapas },
    tarefas: p.tarefas.map((t) => ({ ...t })),
  }));
}

export async function createProjeto(data) {
  const novo = {
    id: String(Date.now()),
    codigo: data.codigo.trim().toUpperCase(),
    nome: data.nome.trim(),
    etapaAtual: ETAPAS_KANBAN[0],
    prazosEtapas: { ...data.prazosEtapas },
    tarefas: data.tarefas.map((t, idx) => ({
      id: `${Date.now()}-${idx}`,
      titulo: t.titulo.trim(),
      prazo: t.prazo,
      concluida: false,
    })),
  };
  mockProjetos = [...mockProjetos, novo];
  return novo;
}

export async function moveProjetoEtapa(id, novaEtapa) {
  let atualizado = null;
  mockProjetos = mockProjetos.map((p) => {
    if (p.id === id) {
      atualizado = { ...p, etapaAtual: novaEtapa };
      return atualizado;
    }
    return p;
  });
  return atualizado;
}

export async function toggleTarefaProjeto(projetoId, tarefaId) {
  let atualizado = null;
  mockProjetos = mockProjetos.map((p) => {
    if (p.id === projetoId) {
      atualizado = {
        ...p,
        tarefas: p.tarefas.map((t) =>
          t.id === tarefaId ? { ...t, concluida: !t.concluida } : t
        ),
      };
      return atualizado;
    }
    return p;
  });
  return atualizado;
}
