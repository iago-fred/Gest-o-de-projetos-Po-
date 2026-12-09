import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Clock,
  FolderKanban,
  ListChecks,
  Plus,
  TrendingUp,
  Users,
} from "lucide-react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { ErrorState, PageSkeleton } from "../components/ui/Feedback";
import { useAuth } from "../context/AuthContext";
import { ETAPAS, listPedidos } from "../services/projetosService";
import { listContatos } from "../services/contatosService";
import { listUsuarios } from "../services/usuariosService";
import { listEventos } from "../services/agendaService";
import { diferencaEmDias, hojeISO, prazoVencido } from "../utils/datas";
import { mensagemDeErro } from "../utils/erros";
import { participaDoPedido, podeGerenciar } from "../utils/permissoes";
import { ICONE } from "../styles/designTokens";

const PageStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const Hero = styled.section`
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-lg);
  padding: 26px 28px;
  color: #ffffff;
  background-image: linear-gradient(120deg, var(--bg-nav) 0%, #163a72 55%, #244a86 100%);
  box-shadow: var(--shadow-md);
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;

  &::before,
  &::after {
    content: "";
    position: absolute;
    border-radius: 50%;
    pointer-events: none;
  }

  &::before {
    width: 340px;
    height: 340px;
    left: calc(var(--hero-x, 82%) - 170px);
    top: calc(var(--hero-y, 12%) - 170px);
    background: radial-gradient(circle, rgba(230, 138, 22, 0.32), transparent 65%);
    transition: left 0.55s cubic-bezier(0.16, 1, 0.3, 1),
      top 0.55s cubic-bezier(0.16, 1, 0.3, 1);
    will-change: left, top;
  }

  &::after {
    width: 260px;
    height: 260px;
    left: calc(var(--hero-x, 70%) - 130px);
    top: calc(100% - var(--hero-y, 20%) - 130px);
    background: radial-gradient(circle, rgba(255, 255, 255, 0.14), transparent 70%);
    transition: left 0.75s cubic-bezier(0.16, 1, 0.3, 1),
      top 0.75s cubic-bezier(0.16, 1, 0.3, 1);
    will-change: left, top;
  }

  @media (max-width: 640px) {
    padding: 20px 18px;
  }
`;

const HeroConteudo = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 640px;
`;

const Saudacao = styled.span`
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #f3c98b;
`;

const HeroTitulo = styled.h1`
  font-size: clamp(1.35rem, 2.2vw, 1.75rem);
  font-weight: 650;
  line-height: 1.2;
`;

const HeroSub = styled.p`
  font-size: 0.88rem;
  line-height: 1.5;
  color: #d7e1f4;
`;

const HeroAcoes = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
`;

const HeroData = styled.div`
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background-color: rgba(255, 255, 255, 0.1);
  font-size: 0.82rem;
  color: #eef3fc;
  white-space: nowrap;

  svg {
    color: var(--accent);
  }
`;

const KpiGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;

  @media (max-width: 980px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 420px) {
    grid-template-columns: 1fr;
  }
`;

const Kpi = styled.article`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 18px;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
`;

const KpiTopo = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  span {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--text-secondary);
  }
`;

const KpiIcone = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background-color: ${({ $tom }) =>
    $tom === "danger"
      ? "var(--danger-soft)"
      : $tom === "success"
        ? "var(--success-soft)"
        : $tom === "accent"
          ? "var(--accent-soft)"
          : "#e8eefb"};
  color: ${({ $tom }) =>
    $tom === "danger"
      ? "var(--danger)"
      : $tom === "success"
        ? "var(--success)"
        : $tom === "accent"
          ? "var(--warning)"
          : "var(--azul)"};
`;

const KpiValor = styled.strong`
  font-size: 1.75rem;
  line-height: 1.1;
  color: var(--text-primary);
`;

const KpiDica = styled.span`
  font-size: 0.76rem;
  line-height: 1.35;
  color: var(--text-secondary);
`;

const Grade = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(290px, 1fr);
  gap: 20px;
  align-items: start;

  @media (max-width: 980px) {
    grid-template-columns: 1fr;
  }
`;

const Coluna = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
`;

const EtapaLista = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const EtapaLinha = styled.button`
  display: grid;
  grid-template-columns: 160px minmax(0, 1fr) 30px;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 6px 4px;
  border-radius: 8px;
  text-align: left;

  &:hover {
    background-color: var(--bg-app);
  }

  @media (max-width: 520px) {
    grid-template-columns: 110px minmax(0, 1fr) 26px;
    gap: 8px;
  }
`;

const EtapaNome = styled.span`
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const BarraTrilho = styled.span`
  height: 10px;
  border-radius: 999px;
  background-color: var(--bg-app);
  overflow: hidden;
  display: block;
`;

const BarraPreenchida = styled.span`
  display: block;
  height: 100%;
  border-radius: 999px;
  background-image: linear-gradient(90deg, #2d60a7, var(--azul));
  width: ${({ $largura }) => `${$largura}%`};
  transition: width 0.4s ease;
`;

const EtapaContagem = styled.span`
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--text-secondary);
  text-align: right;
`;

const Lista = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;
`;

const Linha = styled.li`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--border-color);

  &:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  &:first-child {
    padding-top: 0;
  }
`;

const DataCaixa = styled.span`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 46px;
  padding: 5px 0;
  border-radius: 10px;
  background-color: ${({ $tom }) =>
    $tom === "atraso"
      ? "var(--danger-soft)"
      : $tom === "hoje"
        ? "var(--accent-soft)"
        : "var(--bg-app)"};
  color: ${({ $tom }) =>
    $tom === "atraso"
      ? "var(--danger)"
      : $tom === "hoje"
        ? "var(--warning)"
        : "var(--text-secondary)"};

  strong {
    font-size: 0.9rem;
    line-height: 1.1;
    color: inherit;
  }

  small {
    font-size: 0.62rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
`;

const LinhaInfo = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;

  strong {
    font-size: 0.86rem;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  span {
    font-size: 0.76rem;
    color: var(--text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const Etiqueta = styled.span`
  flex-shrink: 0;
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 999px;
  background-color: var(--bg-app);
  color: var(--text-secondary);

  ${({ $tom }) =>
    $tom === "atraso" &&
    `
    background-color: var(--danger-soft);
    color: var(--danger);
  `}

  ${({ $tom }) =>
    $tom === "hoje" &&
    `
    background-color: var(--accent-soft);
    color: var(--warning);
  `}
`;

const ListaLinhaBotao = styled.button`
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
  text-align: left;

  &:hover strong {
    color: var(--azul);
  }
`;

const Vazio = styled.p`
  font-size: 0.82rem;
  line-height: 1.45;
  color: var(--text-secondary);
  padding: 12px 0;
`;

const AlertaLinha = styled.button`
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 0;
  text-align: left;
  border-bottom: 1px solid var(--border-color);

  &:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  &:hover span {
    color: var(--azul);
  }
`;

const AlertaIcone = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: 9px;
  background-color: ${({ $tom }) =>
    $tom === "danger"
      ? "var(--danger-soft)"
      : $tom === "warn"
        ? "var(--accent-soft)"
        : "var(--bg-app)"};
  color: ${({ $tom }) =>
    $tom === "danger" ? "var(--danger)" : $tom === "warn" ? "var(--warning)" : "var(--azul)"};
`;

const AlertaTexto = styled.span`
  flex: 1;
  min-width: 0;
  font-size: 0.82rem;
  color: var(--text-secondary);
`;

const AlertaNumero = styled.strong`
  font-size: 0.95rem;
  color: var(--text-primary);
`;

const EquipeLinha = styled.li`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px solid var(--border-color);

  &:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  &:first-child {
    padding-top: 0;
  }
`;

const Avatar = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 50%;
  background-color: var(--azul);
  color: #ffffff;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
`;

const EquipeInfo = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;

  strong {
    font-size: 0.84rem;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  small {
    font-size: 0.72rem;
    color: var(--text-secondary);
  }
`;

const VerTudo = styled(Button)``;

function iniciaisDe(nome) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join("");
}

function diaMes(iso) {
  const [, mes, dia] = iso.split("-");
  return { dia, mes };
}

function textoPrazo(iso, hoje) {
  const dias = diferencaEmDias(iso, hoje);
  if (dias < 0) return `Vencido há ${Math.abs(dias)}d`;
  if (dias === 0) return "Hoje";
  if (dias === 1) return "Amanhã";
  return `Em ${dias}d`;
}

function tomPrazo(iso, hoje) {
  if (prazoVencido(iso)) return "atraso";
  if (iso === hoje) return "hoje";
  return "neutro";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const gerenciar = podeGerenciar(user);
  const restrito = user?.role === "colaborador";
  const hoje = hojeISO();

  const [pedidos, setPedidos] = useState([]);
  const [contatos, setContatos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [eventos, setEventos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState("");
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    Promise.all([listPedidos(), listContatos(), listUsuarios(), listEventos()])
      .then(([listaPedidos, listaContatos, listaUsuarios, listaEventos]) => {
        if (!ativo) return;
        setPedidos(listaPedidos);
        setContatos(listaContatos);
        setUsuarios(listaUsuarios);
        setEventos(listaEventos);
      })
      .catch((falha) => {
        if (ativo) setErroCarregar(mensagemDeErro(falha, "Não foi possível carregar o dashboard."));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [tentativa]);

  function recarregar() {
    setCarregando(true);
    setErroCarregar("");
    setTentativa((valor) => valor + 1);
  }

  // Colaborador só entra nos indicadores com os projetos em que participa.
  const pedidosVisiveis = useMemo(
    () =>
      restrito ? pedidos.filter((pedido) => participaDoPedido(user, pedido)) : pedidos,
    [pedidos, restrito, user]
  );

  const dados = useMemo(() => {
    const clientesPorId = Object.fromEntries(
      contatos.map((contato) => [contato.id, contato.nome])
    );
    const ativos = pedidosVisiveis.filter(
      (pedido) => !pedido.concluidoEm && !pedido.canceladoEm
    );
    const concluidos = pedidosVisiveis.filter((pedido) => pedido.concluidoEm);
    const cancelados = pedidosVisiveis.filter(
      (pedido) => pedido.canceladoEm && !pedido.concluidoEm
    );

    const atrasados = ativos.filter((pedido) => {
      const prazo = pedido.etapas[pedido.etapaAtual];
      return prazo && !prazo.concluidoEm && prazoVencido(prazo.fim);
    });

    const limites = [];
    ativos.forEach((pedido) => {
      ETAPAS.forEach((etapa) => {
        const prazo = pedido.etapas[etapa.id];
        if (!prazo?.fim || prazo.concluidoEm) return;
        limites.push({
          id: `${pedido.id}-${etapa.id}`,
          pedidoId: pedido.id,
          projeto: pedido.nome,
          cliente: clientesPorId[pedido.clienteId] || "",
          etapa: etapa.nome,
          data: prazo.fim,
          atual: pedido.etapaAtual === etapa.id,
        });
      });
    });

    const prazosSemana = limites.filter(
      (limite) => limite.data >= hoje && diferencaEmDias(limite.data, hoje) <= 7
    );
    const criticos = limites
      .filter(
        (limite) =>
          (limite.atual && prazoVencido(limite.data)) ||
          (limite.data >= hoje && diferencaEmDias(limite.data, hoje) <= 14)
      )
      .sort((a, b) => a.data.localeCompare(b.data))
      .slice(0, 6);

    const etapasContagem = ETAPAS.map((etapa) => ({
      ...etapa,
      total: ativos.filter((pedido) => pedido.etapaAtual === etapa.id).length,
    }));
    const maxEtapa = Math.max(1, ...etapasContagem.map((etapa) => etapa.total));

    const tarefasAbertas = ativos.flatMap((pedido) =>
      pedido.tarefas
        .filter((tarefa) => !tarefa.concluida)
        .map((tarefa) => ({ ...tarefa, projeto: pedido.nome, pedidoId: pedido.id }))
    );
    const tarefasAtrasadas = tarefasAbertas.filter(
      (tarefa) => tarefa.prazo && prazoVencido(tarefa.prazo)
    );
    const tarefasSemana = tarefasAbertas.filter(
      (tarefa) =>
        tarefa.prazo &&
        tarefa.prazo >= hoje &&
        diferencaEmDias(tarefa.prazo, hoje) <= 7
    );

    const semResponsavel = ativos.filter((pedido) => pedido.responsavelIds.length === 0);
    const semPrazo = ativos.filter((pedido) => {
      const prazo = pedido.etapas[pedido.etapaAtual];
      return !prazo?.fim;
    });

    const progressoMedio = ativos.length
      ? Math.round(
          (ativos.reduce(
            (soma, pedido) =>
              soma + ETAPAS.filter((etapa) => pedido.etapas[etapa.id]?.concluidoEm).length,
            0
          ) /
            (ativos.length * ETAPAS.length)) *
            100
        )
      : 0;

    const eventosSemana = eventos
      .filter(
        (evento) =>
          evento.data >= hoje && diferencaEmDias(evento.data, hoje) <= 7
      )
      .sort((a, b) =>
        `${a.data}${a.horaInicio || ""}`.localeCompare(`${b.data}${b.horaInicio || ""}`)
      );

    const usuariosVisiveis =
      restrito && user ? usuarios.filter((pessoa) => pessoa.id === user.id) : usuarios;

    const equipe = usuariosVisiveis
      .map((pessoa) => {
        const meus = ativos.filter(
          (pedido) =>
            pedido.responsavelIds.includes(pessoa.id) ||
            pedido.colaboradorIds.includes(pessoa.id)
        );
        const meusAtrasados = meus.filter((pedido) => {
          const prazo = pedido.etapas[pedido.etapaAtual];
          return prazo && !prazo.concluidoEm && prazoVencido(prazo.fim);
        });
        return { ...pessoa, projetos: meus.length, atrasados: meusAtrasados.length };
      })
      .filter((pessoa) => pessoa.projetos > 0)
      .sort((a, b) => b.projetos - a.projetos || a.nome.localeCompare(b.nome))
      .slice(0, 5);

    return {
      ativos,
      concluidos,
      cancelados,
      atrasados,
      prazosSemana,
      criticos,
      etapasContagem,
      maxEtapa,
      tarefasAbertas,
      tarefasAtrasadas,
      tarefasSemana,
      semResponsavel,
      semPrazo,
      progressoMedio,
      eventosSemana,
      equipe,
    };
  }, [pedidosVisiveis, contatos, eventos, usuarios, hoje, restrito, user]);

  const primeiroNome = (user?.name || "").split(" ")[0] || "olá";

  function moverBrilho(event) {
    const area = event.currentTarget.getBoundingClientRect();
    if (!area.width || !area.height) return;
    const x = Math.max(0, Math.min(100, ((event.clientX - area.left) / area.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - area.top) / area.height) * 100));
    event.currentTarget.style.setProperty("--hero-x", `${x}%`);
    event.currentTarget.style.setProperty("--hero-y", `${y}%`);
  }

  function sairBrilho(event) {
    event.currentTarget.style.removeProperty("--hero-x");
    event.currentTarget.style.removeProperty("--hero-y");
  }
  const dataLonga = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
  if (carregando) {
    return (
      <PageStack>
        <Card title="Dashboard" subtitle="Carregando os números do escritório…">
          <PageSkeleton cards={4} rows={3} />
        </Card>
      </PageStack>
    );
  }

  if (erroCarregar) {
    return (
      <PageStack>
        <Card title="Dashboard" subtitle="Não deu para carregar a visão geral">
          <ErrorState description={erroCarregar} onRetry={recarregar} />
        </Card>
      </PageStack>
    );
  }

  return (
    <PageStack>
      <Hero onMouseMove={moverBrilho} onMouseLeave={sairBrilho}>
        <HeroConteudo>
          <Saudacao>Olá, {primeiroNome}</Saudacao>
          <HeroTitulo>Visão geral do escritório</HeroTitulo>
          <HeroSub>
            {dados.ativos.length} projeto(s) ativo(s) · {dados.concluidos.length} concluído(s) ·{" "}
            {dados.atrasados.length} com prazo vencido na etapa atual
          </HeroSub>
          <HeroAcoes>
            {gerenciar && (
              <Button onClick={() => navigate("/projetos?novo=1")}>
                <Plus size={ICONE.md} />
                Novo projeto
              </Button>
            )}
            <Button variant="secondary" onClick={() => navigate("/agenda")}>
              <CalendarPlus size={ICONE.md} />
              Abrir agenda
            </Button>
          </HeroAcoes>
        </HeroConteudo>
        <HeroData>
          <CalendarDays size={ICONE.sm} />
          {dataLonga}
        </HeroData>
      </Hero>

      <KpiGrid>
        <Kpi>
          <KpiTopo>
            <span>Projetos ativos</span>
            <KpiIcone>
              <FolderKanban size={ICONE.md} />
            </KpiIcone>
          </KpiTopo>
          <KpiValor>{dados.ativos.length}</KpiValor>
          <KpiDica>
            {dados.concluidos.length} concluídos · {dados.cancelados.length} cancelados
          </KpiDica>
        </Kpi>

        <Kpi>
          <KpiTopo>
            <span>Prazos vencidos</span>
            <KpiIcone $tom="danger">
              <AlertTriangle size={ICONE.md} />
            </KpiIcone>
          </KpiTopo>
          <KpiValor>{dados.atrasados.length}</KpiValor>
          <KpiDica>Etapas atuais com término antes de hoje</KpiDica>
        </Kpi>

        <Kpi>
          <KpiTopo>
            <span>Progresso médio</span>
            <KpiIcone $tom="success">
              <TrendingUp size={ICONE.md} />
            </KpiIcone>
          </KpiTopo>
          <KpiValor>{dados.progressoMedio}%</KpiValor>
          <KpiDica>Das 7 etapas dos projetos ativos</KpiDica>
        </Kpi>

        <Kpi>
          <KpiTopo>
            <span>Próximos 7 dias</span>
            <KpiIcone $tom="accent">
              <CalendarDays size={ICONE.md} />
            </KpiIcone>
          </KpiTopo>
          <KpiValor>{dados.prazosSemana.length + dados.eventosSemana.length}</KpiValor>
          <KpiDica>
            {dados.prazosSemana.length} prazo(s) de etapa · {dados.eventosSemana.length} evento(s)
          </KpiDica>
        </Kpi>
      </KpiGrid>

      <Grade>
        <Coluna>
          <Card
            title="Projetos por etapa"
            subtitle="Onde estão os projetos ativos hoje"
            action={
              <VerTudo variant="ghost" size="sm" onClick={() => navigate("/projetos")}>
                Ver kanban
                <ArrowRight size={ICONE.sm} />
              </VerTudo>
            }
          >
            <EtapaLista>
              {dados.etapasContagem.map((etapa) => (
                <EtapaLinha key={etapa.id} type="button" onClick={() => navigate("/projetos")}>
                  <EtapaNome>{etapa.nome}</EtapaNome>
                  <BarraTrilho>
                    <BarraPreenchida
                      $largura={etapa.total === 0 ? 0 : Math.max(8, (etapa.total / dados.maxEtapa) * 100)}
                    />
                  </BarraTrilho>
                  <EtapaContagem>{etapa.total}</EtapaContagem>
                </EtapaLinha>
              ))}
            </EtapaLista>
          </Card>

          <Card
            title="Próximos prazos"
            subtitle="Etapas vencidas e datas dos próximos 14 dias"
            action={
              <VerTudo variant="ghost" size="sm" onClick={() => navigate("/agenda")}>
                Ver agenda
                <ArrowRight size={ICONE.sm} />
              </VerTudo>
            }
          >
            {dados.criticos.length === 0 ? (
              <Vazio>Nenhum prazo crítico nos próximos dias. Kanban em dia. 🎉</Vazio>
            ) : (
              <Lista>
                {dados.criticos.map((limite) => {
                  const { dia, mes } = diaMes(limite.data);
                  const tom = tomPrazo(limite.data, hoje);
                  return (
                    <Linha key={limite.id}>
                      <DataCaixa $tom={tom}>
                        <strong>{dia}</strong>
                        <small>{mes}</small>
                      </DataCaixa>
                      <ListaLinhaBotao
                        type="button"
                        onClick={() => navigate(`/projetos/${limite.pedidoId}`)}
                      >
                        <LinhaInfo>
                          <strong>{limite.projeto}</strong>
                          <span>
                            {limite.etapa}
                            {limite.atual ? " · etapa atual" : ""}
                            {limite.cliente ? ` · ${limite.cliente}` : ""}
                          </span>
                        </LinhaInfo>
                        <Etiqueta $tom={tom}>{textoPrazo(limite.data, hoje)}</Etiqueta>
                      </ListaLinhaBotao>
                    </Linha>
                  );
                })}
              </Lista>
            )}
          </Card>
        </Coluna>

        <Coluna>
          <Card title="Precisa de atenção" subtitle="Pontos para resolver primeiro">
            <div>
              <AlertaLinha type="button" onClick={() => navigate("/projetos")}>
                <AlertaIcone $tom="danger">
                  <AlertTriangle size={ICONE.sm} />
                </AlertaIcone>
                <AlertaTexto>Prazos de etapa vencidos</AlertaTexto>
                <AlertaNumero>{dados.atrasados.length}</AlertaNumero>
              </AlertaLinha>
              <AlertaLinha type="button" onClick={() => navigate("/projetos")}>
                <AlertaIcone $tom="warn">
                  <Clock size={ICONE.sm} />
                </AlertaIcone>
                <AlertaTexto>Tarefas com prazo vencido</AlertaTexto>
                <AlertaNumero>{dados.tarefasAtrasadas.length}</AlertaNumero>
              </AlertaLinha>
              <AlertaLinha type="button" onClick={() => navigate("/projetos")}>
                <AlertaIcone>
                  <Users size={ICONE.sm} />
                </AlertaIcone>
                <AlertaTexto>Projetos sem responsável</AlertaTexto>
                <AlertaNumero>{dados.semResponsavel.length}</AlertaNumero>
              </AlertaLinha>
              <AlertaLinha type="button" onClick={() => navigate("/projetos")}>
                <AlertaIcone $tom="warn">
                  <ListChecks size={ICONE.sm} />
                </AlertaIcone>
                <AlertaTexto>Etapa atual sem data de término</AlertaTexto>
                <AlertaNumero>{dados.semPrazo.length}</AlertaNumero>
              </AlertaLinha>
            </div>
          </Card>

          <Card
            title={restrito ? "Minha agenda" : "Agenda da equipe"}
            subtitle={
              restrito
                ? "Seus compromissos dos próximos 7 dias"
                : "Compromissos dos próximos 7 dias"
            }
            action={
              <VerTudo variant="ghost" size="sm" onClick={() => navigate("/agenda")}>
                Abrir
                <ArrowRight size={ICONE.sm} />
              </VerTudo>
            }
          >
            {dados.eventosSemana.length === 0 ? (
              <Vazio>Nenhum compromisso da equipe nos próximos 7 dias.</Vazio>
            ) : (
              <Lista>
                {dados.eventosSemana.slice(0, 5).map((evento) => {
                  const { dia, mes } = diaMes(evento.data);
                  return (
                    <Linha key={evento.id}>
                      <DataCaixa $tom={evento.data === hoje ? "hoje" : "neutro"}>
                        <strong>{dia}</strong>
                        <small>{mes}</small>
                      </DataCaixa>
                      <LinhaInfo>
                        <strong>{evento.titulo}</strong>
                        <span>
                          {evento.horaInicio ? `${evento.horaInicio} · ` : ""}
                          {evento.participantes?.join(", ") || "Equipe"}
                        </span>
                      </LinhaInfo>
                    </Linha>
                  );
                })}
              </Lista>
            )}
          </Card>

          {!restrito && (
            <Card title="Carga da equipe" subtitle="Projetos ativos por pessoa">
              {dados.equipe.length === 0 ? (
                <Vazio>Nenhum projeto ativo com responsável ou colaborador definido.</Vazio>
              ) : (
                <ul style={{ listStyle: "none" }}>
                  {dados.equipe.map((pessoa) => (
                    <EquipeLinha key={pessoa.id}>
                      <Avatar>{iniciaisDe(pessoa.nome)}</Avatar>
                      <EquipeInfo>
                        <strong>{pessoa.nome}</strong>
                        <small>
                          {pessoa.projetos} projeto(s)
                          {pessoa.atrasados > 0 ? ` · ${pessoa.atrasados} atrasado(s)` : ""}
                        </small>
                      </EquipeInfo>
                      <Etiqueta $tom={pessoa.atrasados > 0 ? "atraso" : "neutro"}>
                        {pessoa.projetos}
                      </Etiqueta>
                    </EquipeLinha>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </Coluna>
      </Grade>

      {dados.ativos.length === 0 && (
        <Card
          title="Comece por aqui"
          subtitle={
            restrito ? "Você ainda não participa de projetos ativos" : "Ainda não há projetos ativos"
          }
        >
          <Vazio>
            {restrito
              ? "Quando você for incluído em um projeto, os prazos e indicadores aparecem aqui."
              : "Crie o primeiro projeto para acompanhar etapas, prazos e a equipe no dashboard."}
          </Vazio>
          <div>
            <Button onClick={() => navigate(gerenciar ? "/projetos?novo=1" : "/projetos")}>
              <FolderKanban size={ICONE.md} />
              Ver projetos
            </Button>
          </div>
        </Card>
      )}
    </PageStack>
  );
}
