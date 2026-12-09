import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import styled from "styled-components";
import {
  AlertTriangle,
  Ban,
  Calculator,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Eye,
  FileCheck2,
  ListChecks,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ChipPicker from "../components/ui/ChipPicker";
import ConfirmModal from "../components/ui/ConfirmModal";
import Input from "../components/ui/Input";
import IconButton from "../components/ui/IconButton";
import Modal from "../components/ui/Modal";
import {
  ErrorState,
  InlineError,
  PageSkeleton,
} from "../components/ui/Feedback";
import { mensagemDeErro } from "../utils/erros";
import {
  ETAPAS,
  cancelarPedido,
  concluirPedido,
  createPedido,
  deletePedido,
  listPedidos,
  moverPedido,
  reabrirPedido,
  updatePedido,
} from "../services/projetosService";
import { listContatos } from "../services/contatosService";
import { listUsuarios } from "../services/usuariosService";
import { listOrgaos } from "../services/orgaosService";
import {
  blocosDePrazo,
  diferencaEmDias,
  formatarData,
  hojeISO,
  prazosAteDataFinal,
  prazoVencido,
  somarDias,
} from "../utils/datas";
import { ICONE } from "../styles/designTokens";
import { podeGerenciar } from "../utils/permissoes";

const PageStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const BoardScroll = styled.div`
  overflow-x: auto;
  padding-bottom: 6px;
  max-width: 100%;
  -webkit-overflow-scrolling: touch;
`;

const Board = styled.div`
  display: grid;
  grid-template-columns: repeat(${ETAPAS.length}, minmax(250px, 1fr)) 230px;
  gap: 14px;
  min-width: max-content;
`;

const ZonaConcluir = styled.section`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 1px dashed ${({ $alvo }) => ($alvo ? "var(--success)" : "#c9d5c9")};
  border-radius: var(--radius-lg);
  background-color: ${({ $alvo }) => ($alvo ? "var(--success-soft)" : "#f1f0e8")};
  min-height: 220px;
  transition: background-color 0.15s, border-color 0.15s;
`;

const ZonaIcone = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: var(--success-soft);
  color: var(--success);
`;

const ZonaTexto = styled.p`
  font-size: 0.8rem;
  color: var(--text-secondary);
  line-height: 1.4;
  text-align: center;
`;

const ConcluidosLista = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;
`;

const ConcluidoRow = styled.li`
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  padding: 12px 4px;
  border-bottom: 1px solid var(--border-color);

  &:last-child {
    border-bottom: none;
  }
`;

const ConcluidoInfo = styled.div`
  flex: 1;
  min-width: 220px;
  display: flex;
  flex-direction: column;
  gap: 3px;

  strong {
    font-size: 0.95rem;
    color: var(--text-primary);
  }
`;

const ConcluidoMeta = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.78rem;
  color: var(--text-secondary);
`;

const ConcluidoAcoes = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;

const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 600;
  background-color: var(--success-soft);
  color: var(--success);

  ${({ $tom }) =>
    $tom === "cancelado" &&
    `
    background-color: var(--danger-soft);
    color: var(--danger);
  `}
`;

const Column = styled.section`
  display: flex;
  flex-direction: column;
  gap: 10px;
  background-color: ${({ $alvo }) => ($alvo ? "#e8eefb" : "#efece2")};
  border: 1px dashed ${({ $alvo }) => ($alvo ? "var(--azul)" : "transparent")};
  border-radius: var(--radius-lg);
  padding: 12px;
  min-height: 220px;
  transition: background-color 0.15s, border-color 0.15s;
`;

const ColumnHeader = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  h3 {
    font-size: 0.86rem;
    font-weight: 700;
    color: var(--text-primary);
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }
`;

const Count = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 999px;
  background-color: #ffffff;
  color: var(--text-secondary);
  font-size: 0.75rem;
  font-weight: 600;
`;

const CardItem = styled.article`
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: grab;
  box-shadow: var(--shadow-sm);
  transition: box-shadow 0.15s, transform 0.15s;

  &:hover {
    box-shadow: var(--shadow-md);
  }

  &:active {
    cursor: grabbing;
  }

  ${({ $arrastando }) =>
    $arrastando &&
    `
    opacity: 0.55;
    transform: scale(0.98);
  `}
`;

const TimelineComRotulos = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const TimelineRotulos = styled.div`
  display: grid;
  grid-template-columns: repeat(${({ $total }) => $total || ETAPAS.length}, minmax(0, 1fr));
  gap: 3px;
`;

const RotuloColuna = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  text-align: center;
  padding: 0 2px;
`;

const RotuloEtapa = styled.span`
  font-size: 0.66rem;
  line-height: 1.2;
  font-weight: ${({ $atual }) => ($atual ? 700 : 500)};
  color: ${({ $atual }) => ($atual ? "var(--azul)" : "var(--text-secondary)")};
`;

const RotuloData = styled.span`
  font-size: 0.6rem;
  line-height: 1.2;
  color: var(--text-secondary);
  white-space: nowrap;
`;

const EtapaCheck = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 2px;
  font-size: 0.6rem;
  color: var(--text-secondary);
  cursor: pointer;

  input {
    width: 12px;
    height: 12px;
    accent-color: var(--success);
    flex-shrink: 0;
  }
`;

const RotuloConcluida = styled.span`
  font-size: 0.6rem;
  line-height: 1.2;
  font-weight: 600;
  color: var(--success);
  white-space: nowrap;
`;

const Timeline = styled.div`
  display: flex;
  gap: 3px;
  margin-bottom: 2px;
`;

const EtapaSeg = styled.span`
  flex: 1;
  height: 5px;
  border-radius: 999px;
  background-color: ${({ $estado }) =>
    $estado === "concluida"
      ? "var(--success)"
      : $estado === "atual"
        ? "var(--laranja)"
        : "#e7e2d6"};
`;

const CardTitle = styled.button`
  text-align: left;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.25;

  &:hover {
    color: var(--azul);
    text-decoration: underline;
  }
`;

const CardCliente = styled.p`
  font-size: 0.8rem;
  color: var(--text-secondary);
`;

const TagLinha = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
`;

const TagPill = styled.span`
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 0.64rem;
  font-weight: 650;
  line-height: 1.3;
  background-color: ${({ $tipo }) =>
    $tipo === "suspenso"
      ? "var(--warning-soft)"
      : $tipo === "analise_cliente"
        ? "var(--accent-soft)"
        : "var(--success-soft)"};
  color: ${({ $tipo }) =>
    $tipo === "suspenso"
      ? "var(--warning)"
      : $tipo === "analise_cliente"
        ? "var(--azul)"
        : "var(--success)"};
`;

const CardMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.76rem;
  color: var(--text-secondary);
`;

const MetaPill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  background-color: var(--bg-app);
  border: 1px solid var(--border-color);
  white-space: nowrap;

  ${({ $tom }) =>
    $tom === "atraso" &&
    `
    background-color: var(--danger-soft);
    border-color: transparent;
    color: var(--danger);
    font-weight: 600;
  `}

  ${({ $tom }) =>
    $tom === "ok" &&
    `
    background-color: var(--success-soft);
    border-color: transparent;
    color: var(--success);
    font-weight: 600;
  `}
`;

const Avatares = styled.div`
  display: flex;
  align-items: center;

  span {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    margin-right: -6px;
    border-radius: 50%;
    border: 2px solid var(--bg-surface);
    background-color: var(--azul);
    color: #ffffff;
    font-size: 0.65rem;
    font-weight: 700;
    text-transform: uppercase;
  }
`;

const CardFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  border-top: 1px solid var(--border-color);
  padding-top: 8px;
`;

const FooterActions = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const EmptyColumn = styled.p`
  font-size: 0.78rem;
  color: var(--text-secondary);
  text-align: center;
  padding: 12px 4px;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 18px;
`;

const Section = styled.fieldset`
  border: none;
  display: flex;
  flex-direction: column;
  gap: 10px;

  legend {
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-secondary);
    margin-bottom: 8px;
  }
`;

const Field = styled.label`
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-primary);
  width: 100%;
`;

const FieldBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-primary);
  width: 100%;
`;

const SelectWrap = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid #c9c4b4;
  border-radius: 8px;
  background-color: #ffffff;
  color: var(--text-secondary);

  &:focus-within {
    border-color: var(--azul);
    outline: 2px solid rgba(14, 65, 148, 0.15);
  }

  select {
    border: none;
    outline: none;
    width: 100%;
    font-size: 0.92rem;
    color: var(--text-primary);
    background: transparent;
    font-family: inherit;
  }
`;

const DateInput = styled.input`
  padding: 9px 10px;
  border: 1px solid #c9c4b4;
  border-radius: 8px;
  background-color: #ffffff;
  font-family: inherit;
  font-size: 0.86rem;
  color: var(--text-primary);
  width: 100%;

  &:focus {
    border-color: var(--azul);
    outline: 2px solid rgba(14, 65, 148, 0.15);
  }
`;

const TarefaRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

const TarefaCheck = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 200px;
  min-width: 0;

  input {
    width: 16px;
    height: 16px;
    accent-color: var(--azul);
    flex-shrink: 0;
  }
`;

const TarefaResponsavel = styled.select`
  width: 170px;
  flex-shrink: 0;
  padding: 8px 8px;
  border: 1px solid ${({ $faltando }) => ($faltando ? "var(--danger)" : "#c9c4b4")};
  border-radius: 8px;
  background-color: #ffffff;
  font-family: inherit;
  font-size: 0.8rem;
  color: var(--text-primary);

  &:focus {
    border-color: var(--azul);
    outline: 2px solid rgba(14, 65, 148, 0.15);
  }

  &:disabled {
    background-color: transparent;
    color: var(--text-secondary);
  }
`;

const TarefaData = styled.input`
  width: 140px;
  flex-shrink: 0;
  padding: 8px 8px;
  border: 1px solid #c9c4b4;
  border-radius: 8px;
  font-family: inherit;
  font-size: 0.8rem;
  color: var(--text-primary);

  &:focus {
    border-color: var(--azul);
    outline: 2px solid rgba(14, 65, 148, 0.15);
  }
`;

const DocsGrupo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;

  & + & {
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px dashed var(--border-color);
  }

  strong {
    font-size: 0.82rem;
    color: var(--text-primary);
  }
`;

const DocItem = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.84rem;
  color: var(--text-secondary);
  cursor: pointer;

  input {
    width: 16px;
    height: 16px;
    accent-color: var(--azul);
    flex-shrink: 0;
  }
`;

const TarefaTexto = styled.input`
  flex: 1;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid #c9c4b4;
  border-radius: 8px;
  font-family: inherit;
  font-size: 0.86rem;

  &:focus {
    border-color: var(--azul);
    outline: 2px solid rgba(14, 65, 148, 0.15);
  }
`;

const PrazosTable = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const PrazoRow = styled.div`
  display: grid;
  grid-template-columns: 1.1fr 1fr 1fr;
  align-items: center;
  gap: 10px;

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }

  strong {
    font-size: 0.84rem;
    font-weight: 600;
    color: var(--text-primary);
  }
`;

const ModoTabs = styled.div`
  display: inline-flex;
  padding: 4px;
  gap: 4px;
  background-color: var(--bg-app);
  border: 1px solid var(--border-color);
  border-radius: 999px;
  align-self: flex-start;
`;

const ModoTab = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-secondary);
  transition: background-color 0.15s, color 0.15s, box-shadow 0.15s;

  ${({ $ativo }) =>
    $ativo &&
    `
    background-color: #ffffff;
    color: var(--azul);
    box-shadow: var(--shadow-sm);
  `}
`;

const ConfigGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  align-items: end;
`;

const Segmentado = styled.div`
  display: inline-flex;
  padding: 3px;
  gap: 3px;
  background-color: var(--bg-app);
  border: 1px solid var(--border-color);
  border-radius: 8px;
`;

const Segmento = styled.button`
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-secondary);
  white-space: nowrap;

  ${({ $ativo }) =>
    $ativo &&
    `
    background-color: #ffffff;
    color: var(--azul);
    box-shadow: var(--shadow-sm);
  `}
`;

const DiasGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 10px;
`;

const DiasCampo = styled.label`
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--text-secondary);

  input {
    padding: 8px 10px;
    border: 1px solid #c9c4b4;
    border-radius: 8px;
    font-family: inherit;
    font-size: 0.86rem;
    color: var(--text-primary);
    background-color: #ffffff;
    width: 100%;

    &:focus {
      border-color: var(--azul);
      outline: 2px solid rgba(14, 65, 148, 0.15);
    }
  }
`;

const Previa = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  border-radius: var(--radius-md);
  background-color: var(--bg-app);
  border: 1px dashed var(--border-color);
`;

const PreviaLinha = styled.div`
  display: grid;
  grid-template-columns: 1.2fr 1fr 1fr;
  gap: 8px;
  font-size: 0.8rem;
  color: var(--text-secondary);

  strong {
    color: var(--text-primary);
    font-weight: 600;
  }

  span:last-child {
    text-align: right;
  }
`;

const Dica = styled.small`
  font-size: 0.76rem;
  line-height: 1.4;
  color: var(--text-secondary);
`;

const FormActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 4px;
`;

const Resumo = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 0.84rem;
  color: var(--text-secondary);
`;

const ResumoItem = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;

  strong {
    color: var(--text-primary);
  }
`;

function dataCurta(iso) {
  if (!iso) return "—";
  const [ano, mes, dia] = String(iso).slice(0, 10).split("-");
  return `${dia}/${mes}/${ano.slice(2)}`;
}

function iniciaisDe(nome) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join("");
}

function diasEntreDatas(inicio, fim) {
  if (!inicio || !fim || fim < inicio) return "";
  return String(diferencaEmDias(fim, inicio) + 1);
}

function configDePrazos(prazosEtapas, habilitadas = ETAPAS.map((etapa) => etapa.id)) {
  const doProjeto = ETAPAS.filter((etapa) => habilitadas.includes(etapa.id));
  const dias = {};
  doProjeto.forEach((etapa) => {
    const prazo = prazosEtapas?.[etapa.id] || {};
    dias[etapa.id] = diasEntreDatas(prazo.inicio, prazo.fim) || "30";
  });
  const primeira = doProjeto[0]?.id || ETAPAS[0].id;
  const ultima = doProjeto[doProjeto.length - 1]?.id || ETAPAS[ETAPAS.length - 1].id;
  return {
    modo: "datas", // "datas" | "dias"
    base: prazosEtapas?.[primeira]?.inicio || hojeISO(),
    tipoDia: "corridos", // "corridos" | "uteis"
    alvo: "etapas", // "etapas" | "final"
    dataFinal: prazosEtapas?.[ultima]?.fim || "",
    dias,
  };
}

// Calcula as datas de todas as etapas no modo "por dias".
function calcularBlocosPorDias(config, habilitadas = ETAPAS.map((etapa) => etapa.id)) {
  if (!config || config.modo !== "dias") return null;
  const doProjeto = ETAPAS.filter((etapa) => habilitadas.includes(etapa.id));
  const quantidades = doProjeto.map((etapa) => Number(config.dias?.[etapa.id]) || 1);
  if (config.alvo === "final") {
    if (!config.dataFinal || !config.base) return null;
    return prazosAteDataFinal(config.base, config.dataFinal, quantidades, config.tipoDia);
  }
  if (!config.base) return null;
  return blocosDePrazo(config.base, quantidades, config.tipoDia);
}

function formInicial() {
  const prazosEtapas = {};
  ETAPAS.forEach((etapa, indice) => {
    prazosEtapas[etapa.id] = {
      inicio: somarDias(hojeISO(), indice * 30),
      fim: somarDias(hojeISO(), indice * 30 + 29),
      concluidoEm: null,
    };
  });
  return {
    nome: "",
    clienteId: "",
    responsavelIds: [],
    colaboradorIds: [],
    orgaoIds: [],
    tarefas: [],
    etapasHabilitadas: ETAPAS.map((etapa) => etapa.id),
    prazosEtapas,
    prazoConfig: configDePrazos(
      prazosEtapas,
      ETAPAS.map((etapa) => etapa.id)
    ),
    docsConcluidos: {},
  };
}

function formDoPedido(pedido) {
  const prazosEtapas = {};
  ETAPAS.forEach((etapa) => {
    const prazo = pedido.etapas[etapa.id] || {};
    prazosEtapas[etapa.id] = {
      inicio: prazo.inicio || "",
      fim: prazo.fim || "",
      concluidoEm: prazo.concluidoEm || null,
    };
  });
  return {
    nome: pedido.nome,
    clienteId: pedido.clienteId,
    responsavelIds: [...pedido.responsavelIds],
    colaboradorIds: [...pedido.colaboradorIds],
    orgaoIds: [...pedido.orgaoIds],
    tarefas: pedido.tarefas.map((tarefa) => ({ ...tarefa })),
    etapasHabilitadas: [...pedido.etapasHabilitadas],
    prazosEtapas,
    prazoConfig: configDePrazos(prazosEtapas, pedido.etapasHabilitadas),
    docsConcluidos: { ...(pedido.docsConcluidos || {}) },
  };
}

export default function ProjetosPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const gerenciar = podeGerenciar(user);
  const [pedidos, setPedidos] = useState([]);
  const [contatos, setContatos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [orgaos, setOrgaos] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(formInicial);
  const [erro, setErro] = useState("");
  const [colunaAlvo, setColunaAlvo] = useState(null);
  const [concluirTarget, setConcluirTarget] = useState(null);
  const [cancelarTarget, setCancelarTarget] = useState(null);
  const [arrastandoId, setArrastandoId] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const arrastandoRef = useRef(null);
  const arrastouRef = useRef(false);
  const cliqueRef = useRef(null);

  // A página de detalhes manda `?editar=<id>&voltar=<id>` quando o gestor clica em "Editar projeto".
  const editarPendenteRef = useRef(searchParams.get("editar"));
  const novoPendenteRef = useRef(searchParams.get("novo") === "1");
  const voltarParaRef = useRef(searchParams.get("voltar"));

  useEffect(() => {
    let ativo = true;
    Promise.all([listPedidos(), listContatos(), listUsuarios(), listOrgaos()])
      .then(([listaPedidos, listaContatos, listaUsuarios, listaOrgaos]) => {
        if (!ativo) return;
        setPedidos(listaPedidos);
        setContatos(listaContatos);
        setUsuarios(listaUsuarios);
        setOrgaos(listaOrgaos);

        if (novoPendenteRef.current) {
          novoPendenteRef.current = false;
          if (gerenciar) {
            setEditingId(null);
            setForm(formInicial());
            setErro("");
            setShowForm(true);
          }
          setSearchParams({}, { replace: true });
        }

        const alvo = editarPendenteRef.current;
        if (alvo) {
          editarPendenteRef.current = null;
          const pedido = listaPedidos.find((item) => item.id === alvo);
          if (pedido && gerenciar) {
            setEditingId(pedido.id);
            setForm(formDoPedido(pedido));
            setErro("");
            setShowForm(true);
          }
          setSearchParams({}, { replace: true });
        }
      })
      .catch((falha) => {
        if (ativo) setErroCarregar(mensagemDeErro(falha, "Não foi possível carregar os projetos."));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [gerenciar, setSearchParams, tentativa]);

  function recarregar() {
    setCarregando(true);
    setErroCarregar("");
    setTentativa((valor) => valor + 1);
  }

  function nomeCliente(id) {
    const contato = contatos.find((item) => item.id === id);
    return contato ? contato.nome : "Cliente removido";
  }

  function abrirCriar() {
    setEditingId(null);
    setForm(formInicial());
    setErro("");
    setShowForm(true);
  }

  function abrirDetalhe(pedido) {
    navigate(`/projetos/${pedido.id}`);
  }

  function resetForm() {
    setShowForm(false);
    setShowConfirmCancel(false);
    setEditingId(null);
    setErro("");
    setForm(formInicial());
  }

  // Volta para a página do projeto depois de salvar/cancelar uma edição aberta por ela.
  function voltarAoProjeto() {
    const destino = voltarParaRef.current;
    voltarParaRef.current = null;
    if (destino) navigate(`/projetos/${destino}`);
  }

  function cancelarEdicao() {
    resetForm();
    voltarAoProjeto();
  }

  function updateField(campo, valor) {
    setForm((prev) => {
      const proximo = { ...prev, [campo]: valor };
      if (campo === "responsavelIds" || campo === "colaboradorIds") {
        // Quem saiu da equipe deixa de poder ser responsável por tarefas: o gestor reatribui.
        const equipe = new Set([...proximo.responsavelIds, ...proximo.colaboradorIds]);
        proximo.tarefas = proximo.tarefas.map((tarefa) =>
          tarefa.responsavelId && !equipe.has(tarefa.responsavelId)
            ? { ...tarefa, responsavelId: "" }
            : tarefa
        );
      }
      return proximo;
    });
  }

  function updatePrazo(etapaId, campo, valor) {
    setForm((prev) => ({
      ...prev,
      prazosEtapas: {
        ...prev.prazosEtapas,
        [etapaId]: { ...prev.prazosEtapas[etapaId], [campo]: valor },
      },
    }));
  }

  // Atualiza a configuração de prazos e, no modo "por dias", recalcula as datas na hora.
  function aplicarConfigPrazo(prev, prazoConfig) {
    if (prazoConfig.modo !== "dias") return { ...prev, prazoConfig };
    const blocos = calcularBlocosPorDias(prazoConfig, prev.etapasHabilitadas);
    if (!blocos) return { ...prev, prazoConfig };
    const prazosEtapas = { ...prev.prazosEtapas };
    ETAPAS.filter((etapa) => prev.etapasHabilitadas.includes(etapa.id)).forEach(
      (etapa, indice) => {
      prazosEtapas[etapa.id] = {
        ...prazosEtapas[etapa.id],
        inicio: blocos[indice].inicio,
        fim: blocos[indice].fim,
      };
      }
    );
    return { ...prev, prazoConfig, prazosEtapas };
  }

  function updatePrazoConfig(campo, valor) {
    setForm((prev) =>
      aplicarConfigPrazo(prev, {
        ...prev.prazoConfig,
        [campo]: valor,
        ...(campo === "alvo" && valor === "final" && !prev.prazoConfig.dataFinal
          ? {
              dataFinal:
                prev.prazosEtapas[
                  prev.etapasHabilitadas[prev.etapasHabilitadas.length - 1]
                ]?.fim || "",
            }
          : {}),
      })
    );
  }

  function updateDiasEtapa(etapaId, valor) {
    setForm((prev) =>
      aplicarConfigPrazo(prev, {
        ...prev.prazoConfig,
        dias: { ...prev.prazoConfig.dias, [etapaId]: valor },
      })
    );
  }

  function atualizarEtapasHabilitadas(novas) {
    setForm((prev) => {
      if (novas.length === 0) {
        setErro("O projeto precisa ter pelo menos uma etapa.");
        return prev;
      }
      const etapasHabilitadas = ETAPAS.filter((etapa) => novas.includes(etapa.id)).map(
        (etapa) => etapa.id
      );
      const prazoConfig = configDePrazos(prev.prazosEtapas, etapasHabilitadas);
      return {
        ...prev,
        etapasHabilitadas,
        prazoConfig:
          prev.prazoConfig.modo === "dias"
            ? {
                ...prazoConfig,
                modo: prev.prazoConfig.modo,
                tipoDia: prev.prazoConfig.tipoDia,
                alvo: prev.prazoConfig.alvo,
                dataFinal: prev.prazoConfig.dataFinal,
                dias: prev.prazoConfig.dias,
              }
            : prazoConfig,
      };
    });
  }

  function adicionarTarefa() {
    setForm((prev) => ({
      ...prev,
      tarefas: [...prev.tarefas, { titulo: "", prazo: "", concluida: false, responsavelId: "" }],
    }));
  }

  // Tudo que o gestor mexe no formulário fica só no estado local: nada vai para a API até
  // clicar em "Salvar alterações". Cancelar ou clicar fora descarta o formulário inteiro.
  function alternarTarefa(indice, valor) {
    if (!gerenciar) return;
    alterarTarefa(indice, "concluida", valor);
  }

  function alternarDocumento(chave) {
    if (!gerenciar) return;
    setForm((prev) => ({
      ...prev,
      docsConcluidos: {
        ...prev.docsConcluidos,
        [chave]: !prev.docsConcluidos[chave],
      },
    }));
  }

  function alterarTarefa(indice, campo, valor) {
    setForm((prev) => ({
      ...prev,
      tarefas: prev.tarefas.map((tarefa, i) =>
        i === indice ? { ...tarefa, [campo]: valor } : tarefa
      ),
    }));
  }

  function removerTarefa(indice) {
    setForm((prev) => ({
      ...prev,
      tarefas: prev.tarefas.filter((_, i) => i !== indice),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.nome.trim()) {
      setErro("Informe o nome do projeto.");
      return;
    }
    if (!form.clienteId) {
      setErro("Selecione o cliente (cadastre um contato primeiro, se a lista estiver vazia).");
      return;
    }

    if (form.prazoConfig.modo === "dias") {
      if (!form.prazoConfig.base) {
        setErro("Informe a data-base dos prazos (início da primeira etapa).");
        return;
      }
      if (
        form.prazoConfig.alvo === "final" &&
        !calcularBlocosPorDias(form.prazoConfig, form.etapasHabilitadas)
      ) {
        setErro(
          "A data final do projeto precisa ser depois da data-base e ter dias suficientes para todas as etapas."
        );
        return;
      }
    }

    const prazoInvalido = ETAPAS.filter((etapa) =>
      form.etapasHabilitadas.includes(etapa.id)
    ).find((etapa) => {
      const prazo = form.prazosEtapas[etapa.id] || {};
      return !prazo.inicio || !prazo.fim || prazo.fim < prazo.inicio;
    });
    if (prazoInvalido) {
      setErro(`Confira as datas da etapa "${prazoInvalido.nome}" (término precisa ser depois do início).`);
      return;
    }

    const tarefaSemTitulo = form.tarefas.find((tarefa) => !tarefa.titulo.trim());
    if (tarefaSemTitulo) {
      setErro("Toda tarefa precisa de uma descrição.");
      return;
    }

    const tarefaSemResponsavel = form.tarefas.find((tarefa) => !tarefa.responsavelId);
    if (tarefaSemResponsavel) {
      setErro(
        `Escolha quem fica responsável pela tarefa "${tarefaSemResponsavel.titulo}" (só aparecem as pessoas da equipe do projeto).`
      );
      return;
    }

    const tarefaSemPrazo = form.tarefas.find((tarefa) => !tarefa.prazo);
    if (tarefaSemPrazo) {
      setErro(`Toda tarefa precisa de uma data limite. Preencha o prazo de "${tarefaSemPrazo.titulo}".`);
      return;
    }

    const payload = {
      nome: form.nome,
      clienteId: form.clienteId,
      responsavelIds: form.responsavelIds,
      colaboradorIds: form.colaboradorIds,
      orgaoIds: form.orgaoIds,
      tarefas: form.tarefas,
      etapasHabilitadas: form.etapasHabilitadas,
      prazosEtapas: form.prazosEtapas,
      docsConcluidos: form.docsConcluidos,
    };

    const eraEdicao = Boolean(editingId);
    if (editingId) {
      const atualizado = await updatePedido(editingId, payload);
      setPedidos((prev) => prev.map((pedido) => (pedido.id === editingId ? atualizado : pedido)));
    } else {
      const novo = await createPedido(payload);
      setPedidos((prev) => [...prev, novo]);
    }
    resetForm();
    if (eraEdicao) voltarAoProjeto();
  }

  async function handleDelete(id) {
    await deletePedido(id);
    setPedidos((prev) => prev.filter((pedido) => pedido.id !== id));
    if (editingId === id) resetForm();
    setDeleteTarget(null);
  }

  async function aplicarMovimento(pedidoId, etapaId) {
    if (!pedidoId) return;
    const atualizado = await moverPedido(pedidoId, etapaId);
    if (!atualizado) return;
    setPedidos((prev) => prev.map((pedido) => (pedido.id === atualizado.id ? atualizado : pedido)));
  }

  async function avancarEtapa(pedido) {
    const indice = pedido.etapasHabilitadas.indexOf(pedido.etapaAtual);
    const proxima = ETAPAS.find(
      (etapa) => etapa.id === pedido.etapasHabilitadas[indice + 1]
    );
    if (!proxima) return;
    await aplicarMovimento(pedido.id, proxima.id);
  }

  async function confirmarConclusao() {
    if (!concluirTarget) return;
    const atualizado = await concluirPedido(concluirTarget.id);
    setPedidos((prev) => prev.map((pedido) => (pedido.id === atualizado.id ? atualizado : pedido)));
    setConcluirTarget(null);
  }

  // Concluir/desfazer uma etapa (só gestor). Fica no formulário até salvar; ao marcar de novo uma
  // etapa que já estava concluída, volta a data original em vez de "hoje".
  function alternarEtapa(etapaId) {
    if (!editingId || !gerenciar) return;
    const dataOriginal = pedidoEmEdicao?.etapas[etapaId]?.concluidoEm || hojeISO();
    setForm((prev) => {
      const atual = prev.prazosEtapas[etapaId] || {};
      return {
        ...prev,
        prazosEtapas: {
          ...prev.prazosEtapas,
          [etapaId]: { ...atual, concluidoEm: atual.concluidoEm ? null : dataOriginal },
        },
      };
    });
  }

  async function handleReabrir(pedido) {
    const atualizado = await reabrirPedido(pedido.id);
    setPedidos((prev) => prev.map((item) => (item.id === atualizado.id ? atualizado : item)));
  }

  async function confirmarCancelamento() {
    if (!cancelarTarget) return;
    const atualizado = await cancelarPedido(cancelarTarget.id);
    setPedidos((prev) => prev.map((item) => (item.id === atualizado.id ? atualizado : item)));
    setCancelarTarget(null);
  }

  function iniciarArrasto(event, pedido) {
    arrastouRef.current = true;
    arrastandoRef.current = pedido.id;
    setArrastandoId(pedido.id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", pedido.id);
  }

  function finalizarArrasto() {
    arrastandoRef.current = null;
    setArrastandoId(null);
    setColunaAlvo(null);
    // O mouseup do clique simples chega depois do dragend; libera no próximo tick.
    setTimeout(() => {
      arrastouRef.current = false;
    }, 0);
  }

  function pressionarCard(event, pedido) {
    if (event.button !== 0) return;
    cliqueRef.current = {
      id: pedido.id,
      x: event.clientX,
      y: event.clientY,
    };
  }

  function soltarCard(event, pedido) {
    if (event.button !== 0) return;
    const inicio = cliqueRef.current;
    cliqueRef.current = null;
    if (!inicio || inicio.id !== pedido.id || arrastouRef.current) return;
    if (event.target.closest("button, a, input, select, textarea")) return;
    const distancia = Math.hypot(event.clientX - inicio.x, event.clientY - inicio.y);
    if (distancia <= 6) abrirDetalhe(pedido);
  }

  async function soltarNaColuna(event, etapaId) {
    event.preventDefault();
    const pedidoId = event.dataTransfer.getData("text/plain") || arrastandoRef.current;
    setColunaAlvo(null);
    setArrastandoId(null);
    arrastandoRef.current = null;
    if (!pedidoId) return;

    const pedido = pedidos.find((item) => item.id === pedidoId);
    if (!pedido || pedido.etapaAtual === etapaId) return;
    await aplicarMovimento(pedidoId, etapaId);
  }

  // Todo mundo vê todos os projetos; a permissão de escrita é por projeto.
  const visiveis = pedidos;
  const ativos = visiveis.filter((pedido) => !pedido.concluidoEm && !pedido.canceladoEm);
  const concluidos = visiveis.filter((pedido) => pedido.concluidoEm);
  const cancelados = visiveis.filter((pedido) => pedido.canceladoEm && !pedido.concluidoEm);
  function soltarNaZonaConcluir(event) {
    event.preventDefault();
    const pedidoId = event.dataTransfer.getData("text/plain") || arrastandoRef.current;
    setColunaAlvo(null);
    setArrastandoId(null);
    arrastandoRef.current = null;
    if (!pedidoId) return;
    const pedido = pedidos.find((item) => item.id === pedidoId);
    if (pedido && !pedido.concluidoEm) setConcluirTarget(pedido);
  }

  const totalPedidos = ativos.length;
  const totalAtrasados = ativos.filter((pedido) => {
    const prazo = pedido.etapas[pedido.etapaAtual];
    return prazo && !prazo.concluidoEm && prazoVencido(prazo.fimEfetivo || prazo.fim);
  }).length;

  const opcoesUsuarios = usuarios.map((usuario) => ({
    id: usuario.id,
    label: usuario.nome,
  }));

  // Responsável pela tarefa: só quem está na equipe (responsáveis + colaboradores) do formulário.
  const equipeIds = [...form.responsavelIds, ...form.colaboradorIds];
  const opcoesResponsaveisTarefa = opcoesUsuarios.filter((opcao) => equipeIds.includes(opcao.id));

  // Só o gestor enxerga os nomes de quem NÃO está selecionado.
  function opcoesVisiveis(opcoes, selecionados) {
    if (gerenciar) return opcoes;
    return opcoes.filter((opcao) => selecionados.includes(opcao.id));
  }
  const opcoesContatos = contatos.map((contato) => ({
    id: contato.id,
    label: contato.nome,
  }));
  const opcoesOrgaos = orgaos.map((orgao) => ({ id: orgao.id, label: orgao.nome }));
  const pedidoEmEdicao = editingId ? pedidos.find((pedido) => pedido.id === editingId) : null;
  const orgaosSelecionados = orgaos.filter((orgao) => form.orgaoIds.includes(orgao.id));

  if (carregando) {
    return (
      <PageStack>
        <Card title="Projetos" subtitle="Carregando o kanban e os cadastros…">
          <PageSkeleton cards={4} rows={3} />
        </Card>
      </PageStack>
    );
  }

  if (erroCarregar) {
    return (
      <PageStack>
        <Card title="Projetos" subtitle="Não deu para abrir o kanban">
          <ErrorState
            description={erroCarregar}
            onRetry={recarregar}
          />
        </Card>
      </PageStack>
    );
  }

  return (
    <PageStack>
      <Card
        title="Projetos"
        subtitle="Kanban por etapa — arraste os projetos entre as colunas"
        action={
          gerenciar ? (
            <Button onClick={abrirCriar}>
              <Plus size={ICONE.md} />
              Criar projeto
            </Button>
          ) : null
        }
      >
        <Resumo>
          <ResumoItem>
            <ListChecks size={ICONE.sm} />
            <strong>{totalPedidos}</strong> projeto(s)
          </ResumoItem>
          <ResumoItem>
            <AlertTriangle size={ICONE.sm} />
            <strong>{totalAtrasados}</strong> com prazo vencido na etapa atual
          </ResumoItem>
          <ResumoItem>
            <CheckCircle2 size={ICONE.sm} />
            <strong>{concluidos.length}</strong> concluído(s)
          </ResumoItem>
          <ResumoItem>
            <Ban size={ICONE.sm} />
            <strong>{cancelados.length}</strong> cancelado(s)
          </ResumoItem>
          <ResumoItem>
            <CalendarDays size={ICONE.sm} />
            Hoje: {formatarData(hojeISO())}
          </ResumoItem>
        </Resumo>
      </Card>

      <Modal
        open={showForm}
        onClose={() => setShowConfirmCancel(true)}
        title={editingId ? (gerenciar ? "Editar projeto" : "Detalhes do projeto") : "Criar projeto"}
        subtitle="Dados do projeto, equipe e prazos de cada etapa"
        maxWidth="820px"
      >
        <Form onSubmit={handleSubmit}>
          {erro && <InlineError>{erro}</InlineError>}

          <Section>
            <legend>Progresso das etapas</legend>
            <FieldBlock>
              <span>Etapas deste projeto</span>
              <ChipPicker
                options={ETAPAS.map((etapa) => ({ id: etapa.id, label: etapa.nome }))}
                value={form.etapasHabilitadas}
                onChange={atualizarEtapasHabilitadas}
                desabilitado={!gerenciar}
              />
              <small>
                O projeto só percorre as etapas marcadas. Arrastar para uma etapa fora do fluxo
                leva o card para a etapa válida mais próxima.
              </small>
            </FieldBlock>
            <TimelineComRotulos>
              <Timeline>
                {ETAPAS.filter((etapa) => form.etapasHabilitadas.includes(etapa.id)).map((etapa) => {
                  const prazoForm = form.prazosEtapas[etapa.id] || {};
                  const estado = prazoForm.concluidoEm
                    ? "concluida"
                    : pedidoEmEdicao && pedidoEmEdicao.etapaAtual === etapa.id
                      ? "atual"
                      : "futura";
                  const detalhe = [
                    prazoForm.inicio ? `início ${formatarData(prazoForm.inicio)}` : "",
                    prazoForm.fim ? `término ${formatarData(prazoForm.fim)}` : "",
                    prazoForm.concluidoEm ? `concluída em ${formatarData(prazoForm.concluidoEm)}` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <EtapaSeg key={etapa.id} $estado={estado} title={`${etapa.nome} · ${detalhe}`} />
                  );
                })}
              </Timeline>
              <TimelineRotulos $total={form.etapasHabilitadas.length}>
                {ETAPAS.filter((etapa) => form.etapasHabilitadas.includes(etapa.id)).map((etapa) => {
                  const prazoForm = form.prazosEtapas[etapa.id] || {};
                  const atual = Boolean(
                    pedidoEmEdicao && pedidoEmEdicao.etapaAtual === etapa.id
                  );
                  return (
                    <RotuloColuna key={etapa.id}>
                      <RotuloEtapa $atual={atual}>{etapa.nome}</RotuloEtapa>
                      <RotuloData>
                        {dataCurta(prazoForm.inicio)} – {dataCurta(prazoForm.fim)}
                      </RotuloData>
                      {prazoForm.concluidoEm && (
                        <RotuloConcluida>✓ {dataCurta(prazoForm.concluidoEm)}</RotuloConcluida>
                      )}
                      <EtapaCheck>
                        <input
                          type="checkbox"
                          checked={Boolean(prazoForm.concluidoEm)}
                          onChange={() => alternarEtapa(etapa.id)}
                          disabled={
                            !gerenciar ||
                            !pedidoEmEdicao ||
                            Boolean(pedidoEmEdicao.concluidoEm || pedidoEmEdicao.canceladoEm)
                          }
                          title={
                            gerenciar
                              ? "Marcar/desmarcar (vale ao salvar)"
                              : "Só o gestor conclui etapas"
                          }
                          aria-label={`Concluir etapa ${etapa.nome}`}
                        />
                        concluída
                      </EtapaCheck>
                    </RotuloColuna>
                  );
                })}
              </TimelineRotulos>
            </TimelineComRotulos>
          </Section>

          <Section>
            <legend>Dados do projeto</legend>
            <Input
              label="Nome do projeto *"
              placeholder="Ex.: Residência Igatu"
              value={form.nome}
              onChange={(e) => updateField("nome", e.target.value)}
              disabled={!gerenciar}
              required
            />
            <Field>
              Cliente *
              <SelectWrap>
                <Users size={ICONE.sm} />
                <select
                  value={form.clienteId}
                  onChange={(e) => updateField("clienteId", e.target.value)}
                  disabled={!gerenciar}
                  required
                >
                  <option value="">Selecione um contato…</option>
                  {opcoesContatos.map((contato) => (
                    <option key={contato.id} value={contato.id}>
                      {contato.label}
                    </option>
                  ))}
                </select>
              </SelectWrap>
              {opcoesContatos.length === 0 && (
                <small>Nenhum contato cadastrado — crie um na página Contatos.</small>
              )}
            </Field>
          </Section>

          <Section>
            <legend>Equipe</legend>
            <FieldBlock>
              <span>Responsáveis</span>
              <ChipPicker
                options={opcoesVisiveis(opcoesUsuarios, form.responsavelIds)}
                value={form.responsavelIds}
                onChange={(ids) => updateField("responsavelIds", ids)}
                emptyLabel={gerenciar ? "Nenhum usuário cadastrado." : "Nenhum responsável selecionado."}
                desabilitado={!gerenciar}
              />
            </FieldBlock>
            <FieldBlock>
              <span>Colaboradores</span>
              <ChipPicker
                options={opcoesVisiveis(opcoesUsuarios, form.colaboradorIds)}
                value={form.colaboradorIds}
                onChange={(ids) => updateField("colaboradorIds", ids)}
                emptyLabel={gerenciar ? "Nenhum usuário cadastrado." : "Nenhum colaborador selecionado."}
                desabilitado={!gerenciar}
              />
            </FieldBlock>
          </Section>

          <Section>
            <legend>Órgãos de aprovação</legend>
            <ChipPicker
              options={opcoesOrgaos}
              value={form.orgaoIds}
              onChange={(ids) => updateField("orgaoIds", ids)}
              emptyLabel="Nenhum órgão cadastrado — cadastre em Órgãos de Aprovação."
              desabilitado={!gerenciar}
            />
          </Section>

          {orgaosSelecionados.length > 0 && (
            <Section>
              <legend>Documentos dos órgãos (check-list)</legend>
              {orgaosSelecionados.map((orgao) => (
                <DocsGrupo key={orgao.id}>
                  <strong>{orgao.nome}</strong>
                  {orgao.documentos.length === 0 && <small>Sem documentos cadastrados.</small>}
                  {orgao.documentos.map((documento) => {
                    const chave = `${orgao.id}::${documento}`;
                    return (
                      <DocItem key={chave}>
                        <input
                          type="checkbox"
                          checked={Boolean(form.docsConcluidos[chave])}
                          onChange={() => alternarDocumento(chave)}
                          disabled={!gerenciar}
                        />
                        {documento}
                      </DocItem>
                    );
                  })}
                </DocsGrupo>
              ))}
            </Section>
          )}

          <Section>
            <legend>Tarefas</legend>
            {form.tarefas.length === 0 && (
              <small>Nenhuma tarefa ainda. Adicione as tarefas do projeto.</small>
            )}
            {form.tarefas.map((tarefa, indice) => (
              <TarefaRow key={tarefa.id || `nova-${indice}`}>
                <TarefaCheck>
                  <input
                    type="checkbox"
                    checked={Boolean(tarefa.concluida)}
                    onChange={(e) => alternarTarefa(indice, e.target.checked)}
                    aria-label="Tarefa concluída"
                    disabled={!gerenciar}
                  />
                  <TarefaTexto
                    placeholder="Descrição da tarefa"
                    value={tarefa.titulo}
                    onChange={(e) => alterarTarefa(indice, "titulo", e.target.value)}
                    disabled={!gerenciar}
                  />
                </TarefaCheck>
                <TarefaResponsavel
                  aria-label="Responsável pela tarefa"
                  title="Responsável pela tarefa"
                  value={tarefa.responsavelId || ""}
                  onChange={(e) => alterarTarefa(indice, "responsavelId", e.target.value)}
                  disabled={!gerenciar}
                  $faltando={gerenciar && !tarefa.responsavelId}
                >
                  <option value="">
                    {opcoesResponsaveisTarefa.length === 0 ? "Sem equipe" : "Responsável…"}
                  </option>
                  {opcoesResponsaveisTarefa.map((opcao) => (
                    <option key={opcao.id} value={opcao.id}>
                      {opcao.label}
                    </option>
                  ))}
                </TarefaResponsavel>
                <TarefaData
                  type="date"
                  aria-label="Prazo da tarefa"
                  value={tarefa.prazo || ""}
                  onChange={(e) => alterarTarefa(indice, "prazo", e.target.value)}
                  disabled={!gerenciar}
                />
                {gerenciar && (
                  <IconButton
                    type="button"
                    tom="perigo"
                    onClick={() => removerTarefa(indice)}
                    aria-label="Remover tarefa"
                  >
                    <Trash2 size={ICONE.sm} />
                  </IconButton>
                )}
              </TarefaRow>
            ))}
            {gerenciar && (
              <div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={adicionarTarefa}
                  disabled={equipeIds.length === 0}
                  title={
                    equipeIds.length === 0
                      ? "Selecione os responsáveis ou colaboradores do projeto primeiro"
                      : undefined
                  }
                >
                  <Plus size={ICONE.sm} />
                  Adicionar tarefa
                </Button>
              </div>
            )}
            {gerenciar && equipeIds.length === 0 && (
              <small>
                Selecione a equipe do projeto (acima) para poder atribuir responsáveis às tarefas.
              </small>
            )}
          </Section>

          {gerenciar && (
            <Section>
              <legend>Prazos por etapa</legend>
              <ModoTabs role="tablist" aria-label="Forma de definir os prazos">
                <ModoTab
                  type="button"
                  role="tab"
                  aria-selected={form.prazoConfig.modo === "datas"}
                  $ativo={form.prazoConfig.modo === "datas"}
                  onClick={() => updatePrazoConfig("modo", "datas")}
                >
                  <CalendarDays size={ICONE.sm} />
                  Por data
                </ModoTab>
                <ModoTab
                  type="button"
                  role="tab"
                  aria-selected={form.prazoConfig.modo === "dias"}
                  $ativo={form.prazoConfig.modo === "dias"}
                  onClick={() => updatePrazoConfig("modo", "dias")}
                >
                  <Calculator size={ICONE.sm} />
                  Por dias
                </ModoTab>
              </ModoTabs>

              {form.prazoConfig.modo === "datas" ? (
                <PrazosTable>
                  {ETAPAS.filter((etapa) => form.etapasHabilitadas.includes(etapa.id)).map((etapa) => (
                    <PrazoRow key={etapa.id}>
                      <strong>{etapa.nome}</strong>
                      <DateInput
                        type="date"
                        aria-label={`Início de ${etapa.nome}`}
                        value={form.prazosEtapas[etapa.id]?.inicio || ""}
                        onChange={(e) => updatePrazo(etapa.id, "inicio", e.target.value)}
                        disabled={!gerenciar}
                        required
                      />
                      <DateInput
                        type="date"
                        aria-label={`Término de ${etapa.nome}`}
                        value={form.prazosEtapas[etapa.id]?.fim || ""}
                        onChange={(e) => updatePrazo(etapa.id, "fim", e.target.value)}
                        disabled={!gerenciar}
                        required
                      />
                    </PrazoRow>
                  ))}
                </PrazosTable>
              ) : (
                <>
                  <ConfigGrid>
                    <Field>
                      Data-base (início da 1ª etapa)
                      <DateInput
                        type="date"
                        value={form.prazoConfig.base}
                        onChange={(e) => updatePrazoConfig("base", e.target.value)}
                      />
                    </Field>
                    <FieldBlock>
                      <span>Contagem dos dias</span>
                      <Segmentado>
                        <Segmento
                          type="button"
                          $ativo={form.prazoConfig.tipoDia === "corridos"}
                          onClick={() => updatePrazoConfig("tipoDia", "corridos")}
                        >
                          Corridos
                        </Segmento>
                        <Segmento
                          type="button"
                          $ativo={form.prazoConfig.tipoDia === "uteis"}
                          onClick={() => updatePrazoConfig("tipoDia", "uteis")}
                        >
                          Úteis
                        </Segmento>
                      </Segmentado>
                    </FieldBlock>
                    <FieldBlock>
                      <span>Definir</span>
                      <Segmentado>
                        <Segmento
                          type="button"
                          $ativo={form.prazoConfig.alvo === "etapas"}
                          onClick={() => updatePrazoConfig("alvo", "etapas")}
                        >
                          Dias por etapa
                        </Segmento>
                        <Segmento
                          type="button"
                          $ativo={form.prazoConfig.alvo === "final"}
                          onClick={() => updatePrazoConfig("alvo", "final")}
                        >
                          Data final
                        </Segmento>
                      </Segmentado>
                    </FieldBlock>
                    {form.prazoConfig.alvo === "final" && (
                      <Field>
                        Data final do projeto
                        <DateInput
                          type="date"
                          value={form.prazoConfig.dataFinal}
                          min={form.prazoConfig.base}
                          onChange={(e) => updatePrazoConfig("dataFinal", e.target.value)}
                        />
                      </Field>
                    )}
                  </ConfigGrid>

                  <DiasGrid>
                    {ETAPAS.filter((etapa) => form.etapasHabilitadas.includes(etapa.id)).map((etapa) => (
                      <DiasCampo key={etapa.id}>
                        {etapa.nome}
                        <input
                          type="number"
                          min="1"
                          max="3650"
                          inputMode="numeric"
                          aria-label={`Dias da etapa ${etapa.nome}`}
                          value={form.prazoConfig.dias[etapa.id] ?? ""}
                          onChange={(e) => updateDiasEtapa(etapa.id, e.target.value)}
                        />
                      </DiasCampo>
                    ))}
                  </DiasGrid>

                  <Dica>
                    {form.prazoConfig.alvo === "final"
                      ? "As etapas são distribuídas proporcionalmente aos dias informados e a última termina na data final escolhida."
                      : "As datas de início e término são calculadas em sequência, uma etapa após a outra."}
                  </Dica>

                  <Previa data-previa>
                    <PreviaLinha>
                      <strong>Etapa</strong>
                      <strong>Início</strong>
                      <strong>Término</strong>
                    </PreviaLinha>
                    {ETAPAS.filter((etapa) => form.etapasHabilitadas.includes(etapa.id)).map((etapa) => {
                      const prazo = form.prazosEtapas[etapa.id] || {};
                      return (
                        <PreviaLinha key={etapa.id} data-previa-linha>
                          <span>{etapa.nome}</span>
                          <span>{formatarData(prazo.inicio)}</span>
                          <span>{formatarData(prazo.fim)}</span>
                        </PreviaLinha>
                      );
                    })}
                  </Previa>

                  {form.prazoConfig.alvo === "final" &&
                    form.prazoConfig.dataFinal &&
                    !calcularBlocosPorDias(form.prazoConfig, form.etapasHabilitadas) && (
                      <Dica role="alert">
                        A data final precisa ser depois da data-base e comportar pelo menos 1 dia
                        para cada etapa.
                      </Dica>
                    )}
                </>
              )}
            </Section>
          )}

          <FormActions>
            <Button
              type="button"
              variant="secondary"
              onClick={() => (gerenciar ? setShowConfirmCancel(true) : resetForm())}
            >
              {gerenciar ? "Cancelar" : "Fechar"}
            </Button>
            {gerenciar && (
              <Button type="submit">{editingId ? "Salvar alterações" : "Criar projeto"}</Button>
            )}
          </FormActions>
        </Form>
      </Modal>

      <ConfirmModal
        open={showConfirmCancel}
        onConfirm={cancelarEdicao}
        onCancel={() => setShowConfirmCancel(false)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Confirmar exclusão"
        message={
          deleteTarget
            ? `Tem certeza que deseja excluir o projeto "${deleteTarget.nome}"?`
            : ""
        }
        confirmLabel="Sim, excluir"
        cancelLabel="Voltar"
        confirmVariant="perigo"
        onConfirm={() => deleteTarget && handleDelete(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        open={Boolean(concluirTarget)}
        title="Concluir projeto"
        message={
          concluirTarget
            ? `Concluir "${concluirTarget.nome}"? Ele sai do kanban e vai para a lista de concluídos (dá pra reabrir depois).`
            : ""
        }
        confirmLabel="Sim, concluir"
        cancelLabel="Voltar"
        onConfirm={confirmarConclusao}
        onCancel={() => setConcluirTarget(null)}
      />

      <ConfirmModal
        open={Boolean(cancelarTarget)}
        title="Cancelar projeto"
        message={
          cancelarTarget
            ? `Cancelar o projeto "${cancelarTarget.nome}"? Ele sai do kanban e vai para a lista de cancelados (dá pra reabrir depois).`
            : ""
        }
        confirmLabel="Sim, cancelar"
        cancelLabel="Voltar"
        confirmVariant="perigo"
        onConfirm={confirmarCancelamento}
        onCancel={() => setCancelarTarget(null)}
      />

      <BoardScroll>
        <Board>
          {ETAPAS.map((etapa) => {
            const itens = ativos.filter((pedido) => pedido.etapaAtual === etapa.id);
            return (
              <Column
                key={etapa.id}
                $alvo={colunaAlvo === etapa.id}
                onDragOver={(event) => {
                  event.preventDefault();
                  if (colunaAlvo !== etapa.id) setColunaAlvo(etapa.id);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setColunaAlvo((atual) => (atual === etapa.id ? null : atual));
                  }
                }}
                onDrop={(event) => soltarNaColuna(event, etapa.id)}
              >
                <ColumnHeader>
                  <h3>{etapa.nome}</h3>
                  <Count>{itens.length}</Count>
                </ColumnHeader>

                {itens.length === 0 && <EmptyColumn>Arraste um projeto para cá</EmptyColumn>}

                {itens.map((pedido) => {
                  const prazo = pedido.etapas[etapa.id] || {};
                  const atrasado =
                    !prazo.concluidoEm && prazoVencido(prazo.fimEfetivo || prazo.fim);
                  const tarefasConcluidas = pedido.tarefas.filter((tarefa) => tarefa.concluida).length;
                  const responsaveis = pedido.responsavelIds
                    .map((id) => usuarios.find((usuario) => usuario.id === id))
                    .filter(Boolean);
                  const indiceEtapa = pedido.etapasHabilitadas.indexOf(etapa.id);
                  const temProxima =
                    indiceEtapa >= 0 && indiceEtapa < pedido.etapasHabilitadas.length - 1;
                  const docsDoPedido = [];
                  pedido.orgaoIds.forEach((orgaoId) => {
                    const orgao = orgaos.find((item) => item.id === orgaoId);
                    (orgao?.documentos || []).forEach((documento) => {
                      docsDoPedido.push(`${orgaoId}::${documento}`);
                    });
                  });
                  const docsFeitos = docsDoPedido.filter(
                    (chave) => pedido.docsConcluidos && pedido.docsConcluidos[chave]
                  ).length;
                  const proximaTarefa = pedido.tarefas
                    .filter((tarefa) => !tarefa.concluida && tarefa.prazo)
                    .sort((a, b) => a.prazo.localeCompare(b.prazo))[0];

                  return (
                    <CardItem
                      key={pedido.id}
                      draggable={gerenciar}
                      $arrastando={arrastandoId === pedido.id}
                      onMouseDown={(event) => pressionarCard(event, pedido)}
                      onMouseUp={(event) => soltarCard(event, pedido)}
                      onDragStart={(event) => {
                        if (gerenciar) iniciarArrasto(event, pedido);
                      }}
                      onDragEnd={finalizarArrasto}
                    >
                      <CardTitle type="button" onClick={() => abrirDetalhe(pedido)}>
                        {pedido.nome}
                      </CardTitle>
                      <CardCliente>{nomeCliente(pedido.clienteId)}</CardCliente>

                      {pedido.tags.filter((tag) => tag.ativo).length > 0 && (
                        <TagLinha>
                          {pedido.tags
                            .filter((tag) => tag.ativo)
                            .map((tag) => (
                              <TagPill key={tag.id} $tipo={tag.tipo}>
                                {tag.label}
                              </TagPill>
                            ))}
                        </TagLinha>
                      )}

                      {responsaveis.length > 0 && (
                        <Avatares title={responsaveis.map((r) => r.nome).join(", ")}>
                          {responsaveis.slice(0, 4).map((responsavel) => (
                            <span key={responsavel.id}>{iniciaisDe(responsavel.nome)}</span>
                          ))}
                          {responsaveis.length > 4 && <span>+{responsaveis.length - 4}</span>}
                        </Avatares>
                      )}

                      <CardMeta>
                        {prazo.concluidoEm ? (
                          <MetaPill $tom="ok">
                            <CheckCircle2 size={ICONE.xs} />
                            Concluída em {formatarData(prazo.concluidoEm)}
                          </MetaPill>
                        ) : (
                          <MetaPill $tom={atrasado ? "atraso" : undefined}>
                            <CalendarDays size={ICONE.xs} />
                            Prazo: {formatarData(prazo.fimEfetivo || prazo.fim)}
                            {atrasado &&
                              ` (${Math.abs(
                                diferencaEmDias(prazo.fimEfetivo || prazo.fim, hojeISO())
                              )}d atrás)`}
                          </MetaPill>
                        )}
                        {pedido.tarefas.length > 0 && (
                          <MetaPill title={`Próxima tarefa: ${proximaTarefa ? proximaTarefa.titulo : "—"}`}>
                            <ListChecks size={ICONE.xs} />
                            {tarefasConcluidas}/{pedido.tarefas.length}
                            {proximaTarefa ? ` · até ${formatarData(proximaTarefa.prazo)}` : ""}
                          </MetaPill>
                        )}
                        {docsDoPedido.length > 0 && (
                          <MetaPill title="Documentos dos órgãos de aprovação">
                            <FileCheck2 size={ICONE.xs} />
                            Docs {docsFeitos}/{docsDoPedido.length}
                          </MetaPill>
                        )}
                      </CardMeta>

                      {gerenciar && (
                        <CardFooter>
                          <FooterActions>
                            <IconButton
                              type="button"
                              tom="perigo"
                              onClick={() => setCancelarTarget(pedido)}
                              aria-label={`Cancelar ${pedido.nome}`}
                              title="Cancelar projeto"
                            >
                              <Trash2 size={ICONE.sm} />
                            </IconButton>
                          </FooterActions>
                          {temProxima ? (
                            <IconButton
                              type="button"
                              onClick={() => avancarEtapa(pedido)}
                              aria-label={`Avançar ${pedido.nome} para a próxima etapa`}
                              title="Avançar etapa"
                            >
                              <ChevronRight size={ICONE.sm} />
                            </IconButton>
                          ) : (
                            <IconButton
                              type="button"
                              onClick={() => setConcluirTarget(pedido)}
                              aria-label={`Concluir ${pedido.nome}`}
                              title="Concluir projeto"
                            >
                              <CheckCircle2 size={ICONE.sm} />
                            </IconButton>
                          )}
                        </CardFooter>
                      )}
                    </CardItem>
                  );
                })}
              </Column>
            );
          })}

          <ZonaConcluir
            $alvo={colunaAlvo === "concluir"}
            onDragOver={(event) => {
              event.preventDefault();
              if (colunaAlvo !== "concluir") setColunaAlvo("concluir");
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setColunaAlvo((atual) => (atual === "concluir" ? null : atual));
              }
            }}
            onDrop={soltarNaZonaConcluir}
          >
            <ColumnHeader>
              <h3>Concluir</h3>
              <Count>{concluidos.length}</Count>
            </ColumnHeader>
            <ZonaIcone>
              <CheckCircle2 size={ICONE.lg} />
            </ZonaIcone>
            <ZonaTexto>
              Arraste um projeto para cá para marcá-lo como <strong>concluído</strong>.
            </ZonaTexto>
            <ZonaTexto>Ele sai do kanban e vai para a lista abaixo.</ZonaTexto>
          </ZonaConcluir>
        </Board>
      </BoardScroll>

      <Card
        title="Concluídos"
        subtitle="Projetos prontos — fora do kanban"
        action={
          <Badge>
            <CheckCircle2 size={ICONE.xs} />
            {concluidos.length} pronto(s)
          </Badge>
        }
      >
        {concluidos.length === 0 ? (
          <EmptyColumn>
            Nenhum projeto concluído ainda. Arraste um pedido para a coluna "Concluir"
            ou use o botão de concluir no card da última etapa.
          </EmptyColumn>
        ) : (
          <ConcluidosLista>
            {concluidos.map((pedido) => {
              const etapa = ETAPAS.find((item) => item.id === pedido.etapaAtual);
              const responsaveis = pedido.responsavelIds
                .map((id) => usuarios.find((usuario) => usuario.id === id))
                .filter(Boolean);
              const concluidoEm = pedido.concluidoEm
                ? formatarData(String(pedido.concluidoEm).slice(0, 10))
                : "—";
              return (
                <ConcluidoRow key={pedido.id}>
                  <ConcluidoInfo>
                    <strong>{pedido.nome}</strong>
                    <ConcluidoMeta>
                      {nomeCliente(pedido.clienteId)} · {etapa ? etapa.nome : pedido.etapaAtual} ·
                      Concluído em {concluidoEm}
                    </ConcluidoMeta>
                    {responsaveis.length > 0 && (
                      <ConcluidoMeta>
                        Responsáveis: {responsaveis.map((r) => r.nome).join(", ")}
                      </ConcluidoMeta>
                    )}
                  </ConcluidoInfo>
                  <ConcluidoAcoes>
                    <Button variant="secondary" size="sm" onClick={() => handleReabrir(pedido)}>
                      <RotateCcw size={ICONE.sm} />
                      Reabrir
                    </Button>
                    <IconButton
                      type="button"
                      onClick={() => abrirDetalhe(pedido)}
                      aria-label={`Abrir ${pedido.nome}`}
                      title="Visualizar"
                    >
                      <Eye size={ICONE.sm} />
                    </IconButton>
                    <IconButton
                      type="button"
                      tom="perigo"
                      onClick={() => setDeleteTarget(pedido)}
                      aria-label={`Excluir ${pedido.nome}`}
                      title="Excluir"
                    >
                      <Trash2 size={ICONE.sm} />
                    </IconButton>
                  </ConcluidoAcoes>
                </ConcluidoRow>
              );
            })}
          </ConcluidosLista>
        )}
      </Card>

      <Card
        title="Cancelados"
        subtitle="Pedidos cancelados — fora do kanban"
        action={
          <Badge $tom="cancelado">
            <Ban size={ICONE.xs} />
            {cancelados.length} cancelado(s)
          </Badge>
        }
      >
        {cancelados.length === 0 ? (
          <EmptyColumn>
            Nenhum projeto cancelado. Use o botão de cancelar (⊘) no card do kanban.
          </EmptyColumn>
        ) : (
          <ConcluidosLista>
            {cancelados.map((pedido) => {
              const etapa = ETAPAS.find((item) => item.id === pedido.etapaAtual);
              const canceladoEm = pedido.canceladoEm
                ? formatarData(String(pedido.canceladoEm).slice(0, 10))
                : "—";
              return (
                <ConcluidoRow key={pedido.id}>
                  <ConcluidoInfo>
                    <strong>{pedido.nome}</strong>
                    <ConcluidoMeta>
                      {nomeCliente(pedido.clienteId)} · {etapa ? etapa.nome : pedido.etapaAtual} ·
                      Cancelado em {canceladoEm}
                    </ConcluidoMeta>
                  </ConcluidoInfo>
                  <ConcluidoAcoes>
                    <Button variant="secondary" size="sm" onClick={() => handleReabrir(pedido)}>
                      <RotateCcw size={ICONE.sm} />
                      Reabrir
                    </Button>
                    <IconButton
                      type="button"
                      onClick={() => abrirDetalhe(pedido)}
                      aria-label={`Abrir ${pedido.nome}`}
                      title="Visualizar"
                    >
                      <Eye size={ICONE.sm} />
                    </IconButton>
                    <IconButton
                      type="button"
                      tom="perigo"
                      onClick={() => setDeleteTarget(pedido)}
                      aria-label={`Excluir ${pedido.nome}`}
                      title="Excluir"
                    >
                      <Trash2 size={ICONE.sm} />
                    </IconButton>
                  </ConcluidoAcoes>
                </ConcluidoRow>
              );
            })}
          </ConcluidosLista>
        )}
      </Card>
    </PageStack>
  );
}
