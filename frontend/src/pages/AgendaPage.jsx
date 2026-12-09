import { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import {
  AlertTriangle,
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  ListChecks,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ChipPicker from "../components/ui/ChipPicker";
import ConfirmModal from "../components/ui/ConfirmModal";
import IconButton from "../components/ui/IconButton";
import Input from "../components/ui/Input";
import Modal from "../components/ui/Modal";
import {
  ErrorState,
  InlineError,
  PageSkeleton,
} from "../components/ui/Feedback";
import { mensagemDeErro } from "../utils/erros";
import { useAuth } from "../context/AuthContext";
import { ETAPAS, listPedidos } from "../services/projetosService";
import { listContatos } from "../services/contatosService";
import { listUsuarios } from "../services/usuariosService";
import {
  createEvento,
  deleteEvento,
  listEventos,
  updateEvento,
} from "../services/agendaService";
import { formatarData, hojeISO, prazoVencido } from "../utils/datas";
import { participaDoPedido, podeGerenciar } from "../utils/permissoes";
import { ICONE } from "../styles/designTokens";

const DIAS_SEMANA = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

const PageStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const MesAtual = styled.span`
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--text-primary);
  text-transform: capitalize;
  min-width: 220px;
  text-align: center;

  @media (max-width: 640px) {
    min-width: 0;
    flex: 1;
    font-size: 0.95rem;
  }
`;

const NavGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;

  @media (max-width: 640px) {
    flex: 1;
    min-width: 0;
  }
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

const Legenda = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 0.76rem;
  color: var(--text-secondary);
`;

const LegendaItem = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;

  i {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 3px;
    background-color: ${({ $cor }) => $cor};
  }
`;

const Layout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 20px;
  align-items: start;

  @media (max-width: 980px) {
    grid-template-columns: 1fr;
  }
`;

const CalendarioScroll = styled.div`
  overflow-x: hidden;
  padding-bottom: 4px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;

  @media (max-width: 640px) {
    gap: 4px;
  }

  @media (max-width: 420px) {
    gap: 2px;
  }
`;

const DiaSemana = styled.div`
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-secondary);
  text-align: center;
  padding: 4px 0;

  @media (max-width: 420px) {
    font-size: 0.58rem;
    padding: 2px 0;
  }
`;

const Celula = styled.button`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  min-height: 92px;
  padding: 6px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background-color: #ffffff;
  text-align: left;
  transition: border-color 0.15s ease, background-color 0.15s ease;

  &:hover {
    border-color: var(--azul);
  }

  ${({ $fora }) =>
    $fora &&
    `
    background-color: transparent;
    border-color: transparent;
    pointer-events: none;
  `}

  ${({ $hoje }) =>
    $hoje &&
    `
    border-color: var(--laranja);
    box-shadow: inset 0 0 0 1px var(--laranja);
  `}

  ${({ $selecionado }) =>
    $selecionado &&
    `
    background-color: #f7f9ff;
    border-color: var(--azul);
    box-shadow: inset 0 0 0 1px var(--azul);
  `}

  @media (max-width: 640px) {
    min-height: 78px;
    padding: 4px;
    gap: 3px;
  }

  @media (max-width: 420px) {
    min-height: 64px;
    padding: 2px;
    gap: 2px;
    border-radius: 6px;
  }
`;

const NumeroDia = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--text-primary);

  ${({ $hoje }) =>
    $hoje &&
    `
    background-color: var(--laranja);
    color: var(--tinta);
  `}

  @media (max-width: 420px) {
    width: 18px;
    height: 18px;
    font-size: 0.66rem;
  }
`;

const Chip = styled.span`
  display: block;
  width: 100%;
  padding: 3px 6px;
  border-radius: 6px;
  font-size: 0.68rem;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  border: 1px solid transparent;
  background-color: var(--bg-app);
  color: var(--text-secondary);

  ${({ $tom }) =>
    $tom === "evento" &&
    `
    background-color: var(--success-soft);
    color: var(--success);
  `}

  ${({ $tom }) =>
    $tom === "tarefa" &&
    `
    background-color: #e8eefb;
    color: var(--azul);
  `}

  ${({ $tom }) =>
    $tom === "etapa" &&
    `
    background-color: var(--accent-soft);
    color: var(--warning);
  `}

  @media (max-width: 640px) {
    padding: 2px 3px;
    font-size: 0.6rem;
    border-radius: 4px;
  }

  @media (max-width: 420px) {
    padding: 1px 2px;
    font-size: 0.54rem;
    border-radius: 3px;
  }
`;

const Mais = styled.span`
  font-size: 0.66rem;
  font-weight: 600;
  color: var(--text-secondary);
  padding-left: 2px;

  @media (max-width: 420px) {
    font-size: 0.54rem;
    padding-left: 0;
  }
`;

const Painel = styled.aside`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const PainelTopo = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
`;

const PainelTitulo = styled.h3`
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--text-primary);
`;

const PainelSub = styled.p`
  font-size: 0.78rem;
  color: var(--text-secondary);
`;

const Lista = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Evento = styled.li`
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border: 1px solid var(--border-color);
  border-left: 3px solid var(--azul);
  border-radius: var(--radius-md);
  background-color: #ffffff;

  strong {
    font-size: 0.86rem;
    color: var(--text-primary);
  }

  ${({ $tom }) =>
    $tom === "evento" &&
    `
    border-left-color: var(--success);
    background-color: #f3fbf6;
  `}

  ${({ $tom }) =>
    $tom === "tarefa" &&
    `
    border-left-color: var(--azul);
    background-color: #f5f8ff;
  `}

  ${({ $tom }) =>
    $tom === "etapa" &&
    `
    border-left-color: var(--laranja);
    background-color: #fffaf1;
  `}
`;

const EventoTopo = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
`;

const EventoAcoes = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const EventoMeta = styled.span`
  font-size: 0.76rem;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: flex-start;
  gap: 5px;
  line-height: 1.35;

  svg {
    flex-shrink: 0;
    margin-top: 1px;
  }
`;

const Vazio = styled.p`
  font-size: 0.82rem;
  color: var(--text-secondary);
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const Dupla = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const Campo = styled.label`
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-primary);
  width: 100%;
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

const TextArea = styled.textarea`
  min-height: 82px;
  resize: vertical;
  padding: 10px 12px;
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

const FormAcoes = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 4px;
`;

function chaveDia(ano, mes, dia) {
  return `${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function tomDoEvento(evento) {
  if (evento.tipo === "evento") return "evento";
  if (evento.tipo === "tarefa") return "tarefa";
  return "etapa";
}

function horaCurta(hora) {
  return hora ? hora.slice(0, 5) : "";
}

function intervaloHorario(evento) {
  const inicio = horaCurta(evento.horaInicio);
  const fim = horaCurta(evento.horaFim);
  if (inicio && fim) return `${inicio} – ${fim}`;
  if (inicio) return `às ${inicio}`;
  return "dia inteiro";
}

function formEventoInicial(data = hojeISO()) {
  return {
    titulo: "",
    data,
    horaInicio: "",
    horaFim: "",
    descricao: "",
    participanteIds: [],
  };
}

export default function AgendaPage() {
  const { user } = useAuth();
  const gerenciar = podeGerenciar(user);
  const restrito = user?.role === "colaborador";
  const [pedidos, setPedidos] = useState([]);
  const [contatos, setContatos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [eventosEquipe, setEventosEquipe] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState("");
  const [tentativa, setTentativa] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [formEvento, setFormEvento] = useState(() => formEventoInicial());
  const [erroForm, setErroForm] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [excluirTarget, setExcluirTarget] = useState(null);

  const hoje = hojeISO();
  const [ano, setAno] = useState(() => new Date().getFullYear());
  const [mes, setMes] = useState(() => new Date().getMonth());
  const [selecionado, setSelecionado] = useState(hoje);

  useEffect(() => {
    let ativo = true;
    const usuariosPromise = gerenciar ? listUsuarios() : Promise.resolve([]);
    Promise.all([listPedidos(), listContatos(), usuariosPromise, listEventos()])
      .then(([listaPedidos, listaContatos, listaUsuarios, listaEventos]) => {
        if (!ativo) return;
        setPedidos(listaPedidos);
        setContatos(listaContatos);
        setUsuarios(listaUsuarios);
        setEventosEquipe(listaEventos);
      })
      .catch((falha) => {
        if (ativo) setErroCarregar(mensagemDeErro(falha, "Não foi possível carregar a agenda."));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [tentativa, gerenciar]);

  // Colaborador só vê prazos dos projetos em que está envolvido.
  const pedidosVisiveis = useMemo(
    () =>
      restrito ? pedidos.filter((pedido) => participaDoPedido(user, pedido)) : pedidos,
    [pedidos, restrito, user]
  );
  function recarregar() {
    setCarregando(true);
    setErroCarregar("");
    setTentativa((valor) => valor + 1);
  }


  // Cada etapa de cada pedido gera um evento de PRAZO (data de término).
  const eventos = useMemo(() => {
    const lista = [];
    pedidosVisiveis.forEach((pedido) => {
      if (pedido.concluidoEm || pedido.canceladoEm) return; // concluído/cancelado não tem prazo pendente
      const cliente = contatos.find((contato) => contato.id === pedido.clienteId);
      ETAPAS.forEach((etapa) => {
        const prazo = pedido.etapas[etapa.id];
        if (!prazo) return;
        const base = {
          pedidoId: pedido.id,
          pedidoNome: pedido.nome,
          cliente: cliente ? cliente.nome : "",
          etapaNome: etapa.nome,
          fim: prazo.fim,
          inicio: prazo.inicio,
          concluida: Boolean(prazo.concluidoEm),
          concluidoEm: prazo.concluidoEm,
          etapaAtual: pedido.etapaAtual === etapa.id,
        };
        if (prazo.inicio) {
          lista.push({
            ...base,
            id: `${pedido.id}-${etapa.id}-inicio`,
            tipo: "inicio",
            data: prazo.inicio,
          });
        }
        if (prazo.fim) {
          lista.push({
            ...base,
            id: `${pedido.id}-${etapa.id}-fim`,
            tipo: "fim",
            data: prazo.fim,
          });
        }
      });
      (pedido.tarefas || []).forEach((tarefa) => {
        if (!tarefa.prazo) return;
        lista.push({
          pedidoId: pedido.id,
          pedidoNome: pedido.nome,
          cliente: cliente ? cliente.nome : "",
          id: `${pedido.id}-tarefa-${tarefa.id}`,
          tipo: "tarefa",
          data: tarefa.prazo,
          tarefaTitulo: tarefa.titulo,
          tarefaConcluida: Boolean(tarefa.concluida),
          responsavelId: tarefa.responsavelId || "",
        });
      });
    });
    eventosEquipe.forEach((evento) => {
      lista.push({
        ...evento,
        eventoId: evento.id,
        id: `ev-${evento.id}`,
        tipo: "evento",
        tipoOriginal: "evento",
      });
    });
    return lista;
  }, [pedidosVisiveis, contatos, eventosEquipe]);

  const porDia = useMemo(() => {
    const mapa = new Map();
    eventos.forEach((evento) => {
      if (!mapa.has(evento.data)) mapa.set(evento.data, []);
      mapa.get(evento.data).push(evento);
    });
    return mapa;
  }, [eventos]);

  const primeiroDia = new Date(ano, mes, 1);
  const deslocamento = (primeiroDia.getDay() + 6) % 7; // segunda = 0
  const totalDias = new Date(ano, mes + 1, 0).getDate();
  const celulas = [];

  for (let i = 0; i < deslocamento; i += 1) {
    celulas.push({ vazia: true, chave: `vazio-${i}` });
  }
  for (let dia = 1; dia <= totalDias; dia += 1) {
    const chave = chaveDia(ano, mes, dia);
    celulas.push({ vazia: false, dia, chave, eventos: porDia.get(chave) || [] });
  }

  function mudarMes(delta) {
    const novaData = new Date(ano, mes + delta, 1);
    setAno(novaData.getFullYear());
    setMes(novaData.getMonth());
  }

  function irParaHoje() {
    const agora = new Date();
    setAno(agora.getFullYear());
    setMes(agora.getMonth());
    setSelecionado(hoje);
  }

  function formatarMes() {
    return new Date(ano, mes, 1).toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric",
    });
  }

  function abrirNovoEvento(data = selecionado) {
    setEditando(null);
    setFormEvento(formEventoInicial(data));
    setErroForm("");
    setShowForm(true);
  }

  function abrirEdicao(evento) {
    setEditando(evento);
    setSelecionado(evento.data);
    setFormEvento({
      titulo: evento.titulo,
      data: evento.data,
      horaInicio: evento.horaInicio || "",
      horaFim: evento.horaFim || "",
      descricao: evento.descricao || "",
      participanteIds: [...(evento.participanteIds || [])],
    });
    setErroForm("");
    setShowForm(true);
  }

  function fecharForm() {
    setShowForm(false);
    setEditando(null);
    setErroForm("");
  }

  function updateCampo(campo, valor) {
    setFormEvento((prev) => ({ ...prev, [campo]: valor }));
  }

  async function salvarEvento(event) {
    event.preventDefault();
    setErroForm("");

    if (!formEvento.titulo.trim()) {
      setErroForm("Dê um nome para o compromisso.");
      return;
    }
    if (!formEvento.data) {
      setErroForm("Escolha a data do compromisso.");
      return;
    }
    if (formEvento.participanteIds.length === 0) {
      setErroForm("Selecione pelo menos uma pessoa para receber o evento na agenda.");
      return;
    }
    if (formEvento.horaInicio && formEvento.horaFim && formEvento.horaFim < formEvento.horaInicio) {
      setErroForm("O horário final não pode ser antes do inicial.");
      return;
    }

    setSalvando(true);
    try {
      if (editando) {
        const atualizado = await updateEvento(editando.eventoId, formEvento);
        setEventosEquipe((prev) =>
          prev.map((item) => (item.id === atualizado.id ? atualizado : item))
        );
      } else {
        const novo = await createEvento(formEvento);
        setEventosEquipe((prev) => [...prev, novo]);
      }
      setAno(Number(formEvento.data.slice(0, 4)));
      setMes(Number(formEvento.data.slice(5, 7)) - 1);
      setSelecionado(formEvento.data);
      fecharForm();
    } catch (falha) {
      setErroForm(mensagemDeErro(falha, "Não foi possível salvar o evento. Tente novamente."));
    } finally {
      setSalvando(false);
    }
  }

  async function confirmarExclusao() {
    if (!excluirTarget) return;
    try {
      await deleteEvento(excluirTarget.eventoId);
      setEventosEquipe((prev) => prev.filter((item) => item.id !== excluirTarget.eventoId));
      setExcluirTarget(null);
    } catch (falha) {
      setErroCarregar(mensagemDeErro(falha, "Não foi possível excluir o evento."));
      setExcluirTarget(null);
    }
  }

  const eventosDoDia = porDia.get(selecionado) || [];

  const proximosSeteDias = eventos.filter((evento) => {
    if (evento.concluida) return false;
    const alvo = new Date(`${evento.data}T12:00:00`).getTime();
    const agora = new Date(`${hoje}T12:00:00`).getTime();
    return alvo >= agora && alvo <= agora + 7 * 86400000;
  }).length;

  const atrasados = eventos.filter(
    (evento) =>
      evento.tipo === "fim" && !evento.concluida && prazoVencido(evento.fim)
  ).length;

  const opcoesParticipantes = usuarios.map((pessoa) => ({
    id: pessoa.id,
    label: pessoa.nome,
  }));

  if (carregando) {
    return (
      <PageStack>
        <Card title="Agenda" subtitle="Carregando prazos e compromissos…">
          <PageSkeleton cards={3} rows={2} />
        </Card>
      </PageStack>
    );
  }

  if (erroCarregar && eventosEquipe.length === 0 && pedidos.length === 0) {
    return (
      <PageStack>
        <Card title="Agenda" subtitle="Não deu para abrir a agenda">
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
        title="Agenda"
        subtitle="Prazos das etapas dos projetos e compromissos da equipe"
        action={
          <NavGroup>
            {gerenciar && (
              <Button onClick={() => abrirNovoEvento()}>
                <CalendarPlus size={ICONE.md} />
                Novo evento
              </Button>
            )}
            <Button variant="secondary" onClick={irParaHoje}>
              <CalendarDays />
              Hoje
            </Button>
          </NavGroup>
        }
      >
        {erroCarregar && <InlineError>{erroCarregar}</InlineError>}
        <Resumo>
          <ResumoItem>
            <Flag size={ICONE.sm} />
            <strong>{proximosSeteDias}</strong> evento(s) nos próximos 7 dias
          </ResumoItem>
          <ResumoItem>
            <AlertTriangle size={ICONE.sm} />
            <strong>{atrasados}</strong> prazo(s) de etapa vencido(s)
          </ResumoItem>
          <ResumoItem>
            <CalendarDays size={ICONE.sm} />
            Hoje: {formatarData(hoje)}
          </ResumoItem>
        </Resumo>

        <Legenda>
          <LegendaItem $cor="var(--success-soft)">Compromisso da equipe</LegendaItem>
          <LegendaItem $cor="#e8eefb">Tarefa</LegendaItem>
          <LegendaItem $cor="var(--accent-soft)">Etapa (início e prazo)</LegendaItem>
          <span>▸ início da etapa · sem prefixo = prazo (término)</span>
          {restrito && <span>Filtrado pelos seus projetos e compromissos.</span>}
        </Legenda>
      </Card>

      <Card
        padding="18px"
        title="Calendário"
        subtitle="Prazos e compromissos por dia"
        action={
          <NavGroup>
            <IconButton aria-label="Mês anterior" title="Mês anterior" onClick={() => mudarMes(-1)}>
              <ChevronLeft />
            </IconButton>
            <MesAtual>{formatarMes()}</MesAtual>
            <IconButton aria-label="Próximo mês" title="Próximo mês" onClick={() => mudarMes(1)}>
              <ChevronRight />
            </IconButton>
          </NavGroup>
        }
      >
        <Layout>
          <CalendarioScroll>
            <Grid>
              {DIAS_SEMANA.map((dia) => (
                <DiaSemana key={dia}>{dia}</DiaSemana>
              ))}

              {celulas.map((celula) => {
                if (celula.vazia) {
                  return <Celula key={celula.chave} $fora as="div" aria-hidden="true" />;
                }
                const visiveis = celula.eventos.slice(0, 2);
                const restantes = celula.eventos.length - visiveis.length;
                return (
                  <Celula
                    key={celula.chave}
                    type="button"
                    $hoje={celula.chave === hoje}
                    $selecionado={celula.chave === selecionado}
                    onClick={() => setSelecionado(celula.chave)}
                    aria-label={`Dia ${celula.dia} de ${formatarMes()}, ${celula.eventos.length} evento(s)`}
                  >
                    <NumeroDia $hoje={celula.chave === hoje}>{celula.dia}</NumeroDia>
                    {visiveis.map((evento) => (
                      <Chip
                        key={evento.id}
                        $tom={tomDoEvento(evento)}
                        title={
                          evento.tipo === "evento"
                            ? `${evento.titulo} · ${intervaloHorario(evento)}`
                            : evento.tipo === "tarefa"
                              ? `Tarefa: ${evento.tarefaTitulo} · ${evento.pedidoNome} · ${formatarData(evento.data)}`
                              : `${evento.pedidoNome} · ${evento.etapaNome} · ${
                                  evento.tipo === "inicio" ? "início" : "prazo"
                                } ${formatarData(evento.data)}`
                        }
                      >
                        {evento.tipo === "evento"
                          ? `${evento.horaInicio ? `${horaCurta(evento.horaInicio)} ` : ""}${evento.titulo}`
                          : evento.tipo === "tarefa"
                            ? `Tarefa · ${evento.tarefaTitulo}`
                            : `${evento.tipo === "inicio" ? "▸ " : ""}${evento.etapaNome} · ${evento.pedidoNome}`}
                      </Chip>
                    ))}
                    {restantes > 0 && <Mais>+{restantes} evento(s)</Mais>}
                  </Celula>
                );
              })}
            </Grid>
          </CalendarioScroll>

          <Painel>
            <PainelTopo>
              <div>
                <PainelTitulo>{formatarData(selecionado)}</PainelTitulo>
                <PainelSub>
                  {eventosDoDia.length === 0
                    ? "Nenhum compromisso nesta data."
                    : `${eventosDoDia.length} evento(s) neste dia`}
                </PainelSub>
              </div>
              {gerenciar && (
                <IconButton
                  aria-label="Criar evento neste dia"
                  title="Criar evento neste dia"
                  onClick={() => abrirNovoEvento(selecionado)}
                >
                  <CalendarPlus />
                </IconButton>
              )}
            </PainelTopo>

            {eventosDoDia.length === 0 ? (
              <Vazio>
                Selecione outro dia no calendário ou navegue entre os meses.
                {gerenciar ? " Use “Novo evento” para incluir um compromisso da equipe." : ""}
              </Vazio>
            ) : (
              <Lista>
                {eventosDoDia.map((evento) =>
                  evento.tipo === "evento" ? (
                    <Evento key={evento.id} $tom="evento">
                      <EventoTopo>
                        <strong>{evento.titulo}</strong>
                        {gerenciar && (
                          <EventoAcoes>
                            <IconButton
                              size="sm"
                              aria-label="Editar evento"
                              title="Editar evento"
                              onClick={() => abrirEdicao(evento)}
                            >
                              <Pencil />
                            </IconButton>
                            <IconButton
                              size="sm"
                              tom="perigo"
                              aria-label="Excluir evento"
                              title="Excluir evento"
                              onClick={() => setExcluirTarget(evento)}
                            >
                              <Trash2 />
                            </IconButton>
                          </EventoAcoes>
                        )}
                      </EventoTopo>
                      <EventoMeta>
                        <Clock size={ICONE.xs} />
                        {intervaloHorario(evento)}
                      </EventoMeta>
                      {evento.participantes?.length > 0 && (
                        <EventoMeta>
                          <Users size={ICONE.xs} />
                          {evento.participantes.join(", ")}
                        </EventoMeta>
                      )}
                      {evento.descricao && <EventoMeta>{evento.descricao}</EventoMeta>}
                      {evento.autor && <EventoMeta>Criado por {evento.autor}</EventoMeta>}
                    </Evento>
                  ) : evento.tipo === "tarefa" ? (
                    <Evento key={evento.id} $tom="tarefa">
                      <strong>{evento.tarefaTitulo}</strong>
                      <EventoMeta>
                        <ListChecks size={ICONE.xs} />
                        Tarefa · {evento.pedidoNome}
                      </EventoMeta>
                      {evento.responsavelId && (
                        <EventoMeta>
                          <Users size={ICONE.xs} />
                          {usuarios.find((usuario) => usuario.id === evento.responsavelId)?.nome ||
                            "—"}
                        </EventoMeta>
                      )}
                      <EventoMeta>
                        {evento.tarefaConcluida
                          ? "Concluída"
                          : evento.data < hoje
                            ? `Vencida em ${formatarData(evento.data)}`
                            : `Prazo: ${formatarData(evento.data)}`}
                      </EventoMeta>
                    </Evento>
                  ) : (
                    <Evento key={evento.id} $tom="etapa">
                      <strong>{evento.pedidoNome}</strong>
                      <EventoMeta>
                        <Flag size={ICONE.xs} />
                        {evento.tipo === "inicio" ? "Início" : "Prazo"} · {evento.etapaNome}
                        {evento.etapaAtual ? " · etapa atual" : ""}
                      </EventoMeta>
                      {evento.cliente && <EventoMeta>Cliente: {evento.cliente}</EventoMeta>}
                      <EventoMeta>
                        {evento.tipo === "inicio"
                          ? `Início em ${formatarData(evento.data)}`
                          : evento.concluida
                            ? `Concluída em ${formatarData(evento.concluidoEm)}`
                            : evento.fim < hoje
                              ? `Vencido em ${formatarData(evento.fim)}`
                              : `Prazo: ${formatarData(evento.fim)}`}
                      </EventoMeta>
                    </Evento>
                  )
                )}
              </Lista>
            )}
          </Painel>
        </Layout>
      </Card>

      <Modal
        open={showForm}
        onClose={fecharForm}
        title={editando ? "Editar evento" : "Novo evento da equipe"}
        subtitle="O compromisso aparece na agenda das pessoas selecionadas"
        maxWidth="520px"
      >
        <Form onSubmit={salvarEvento}>
          {erroForm && <InlineError>{erroForm}</InlineError>}

          <Input
            label="Título *"
            placeholder="Ex.: Reunião de alinhamento do projeto"
            value={formEvento.titulo}
            onChange={(e) => updateCampo("titulo", e.target.value)}
            maxLength={200}
            required
          />

          <Dupla>
            <Campo>
              Data *
              <DateInput
                type="date"
                value={formEvento.data}
                onChange={(e) => updateCampo("data", e.target.value)}
                required
              />
            </Campo>
            <Campo>
              Horário (opcional)
              <Dupla>
                <DateInput
                  type="time"
                  aria-label="Hora de início"
                  value={formEvento.horaInicio}
                  onChange={(e) => updateCampo("horaInicio", e.target.value)}
                />
                <DateInput
                  type="time"
                  aria-label="Hora de término"
                  value={formEvento.horaFim}
                  onChange={(e) => updateCampo("horaFim", e.target.value)}
                />
              </Dupla>
            </Campo>
          </Dupla>

          <Campo>
            Participantes *
            <ChipPicker
              options={opcoesParticipantes}
              value={formEvento.participanteIds}
              onChange={(ids) => updateCampo("participanteIds", ids)}
              emptyLabel="Nenhum usuário cadastrado."
            />
          </Campo>

          <Campo>
            Descrição (opcional)
            <TextArea
              value={formEvento.descricao}
              onChange={(e) => updateCampo("descricao", e.target.value)}
              placeholder="Pauta, local ou observações do compromisso"
              maxLength={2000}
            />
          </Campo>

          <FormAcoes>
            <Button type="button" variant="secondary" onClick={fecharForm}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando}>
              {salvando ? "Salvando…" : editando ? "Salvar alterações" : "Criar evento"}
            </Button>
          </FormAcoes>
        </Form>
      </Modal>

      <ConfirmModal
        open={Boolean(excluirTarget)}
        title="Excluir evento"
        message={
          excluirTarget
            ? `Excluir "${excluirTarget.titulo}" da agenda de todos? Essa ação não pode ser desfeita.`
            : ""
        }
        confirmLabel="Sim, excluir"
        cancelLabel="Voltar"
        confirmVariant="perigo"
        onConfirm={confirmarExclusao}
        onCancel={() => setExcluirTarget(null)}
      />
    </PageStack>
  );
}
