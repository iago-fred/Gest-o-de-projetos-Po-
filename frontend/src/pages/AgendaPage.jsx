import { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import {
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flag,
} from "lucide-react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import IconButton from "../components/ui/IconButton";
import { ETAPAS, listPedidos } from "../services/projetosService";
import { listContatos } from "../services/contatosService";
import { formatarData, hojeISO, prazoVencido } from "../utils/datas";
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
  overflow-x: auto;
  padding-bottom: 4px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;

  @media (max-width: 640px) {
    min-width: 560px;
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
    $tom === "atual" &&
    `
    background-color: #e8eefb;
    color: var(--azul);
  `}

  ${({ $tom }) =>
    $tom === "atraso" &&
    `
    background-color: var(--danger-soft);
    color: var(--danger);
  `}

  ${({ $tom }) =>
    $tom === "concluida" &&
    `
    background-color: var(--success-soft);
    color: var(--success);
  `}
`;

const Mais = styled.span`
  font-size: 0.66rem;
  font-weight: 600;
  color: var(--text-secondary);
  padding-left: 2px;
`;

const Painel = styled.aside`
  display: flex;
  flex-direction: column;
  gap: 12px;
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
    $tom === "atraso" &&
    `
    border-left-color: var(--danger);
  `}

  ${({ $tom }) =>
    $tom === "concluida" &&
    `
    border-left-color: var(--success);
  `}
`;

const EventoMeta = styled.span`
  font-size: 0.76rem;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  gap: 5px;
`;

const Vazio = styled.p`
  font-size: 0.82rem;
  color: var(--text-secondary);
`;

function chaveDia(ano, mes, dia) {
  return `${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function tomDoEvento(evento, hoje) {
  if (evento.concluida) return "concluida";
  if (evento.tipo === "fim" && evento.fim && evento.fim < hoje) return "atraso";
  if (evento.etapaAtual) return "atual";
  return "neutro";
}

export default function AgendaPage() {
  const [pedidos, setPedidos] = useState([]);
  const [contatos, setContatos] = useState([]);
  const hoje = hojeISO();
  const [ano, setAno] = useState(() => new Date().getFullYear());
  const [mes, setMes] = useState(() => new Date().getMonth());
  const [selecionado, setSelecionado] = useState(hoje);

  useEffect(() => {
    listPedidos().then(setPedidos);
    listContatos().then(setContatos);
  }, []);

  // Cada etapa de cada pedido gera um evento de PRAZO (data de término).
  const eventos = useMemo(() => {
    const lista = [];
    pedidos.forEach((pedido) => {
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
    });
    return lista;
  }, [pedidos, contatos]);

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

  return (
    <PageStack>
      <Card
        title="Agenda"
        subtitle="Prazos (data de término) de cada etapa dos projetos"
        action={
          <Button variant="secondary" onClick={irParaHoje}>
            <CalendarDays />
            Hoje
          </Button>
        }
      >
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
          <LegendaItem $cor="#e8eefb">Etapa atual do projeto</LegendaItem>
          <LegendaItem $cor="var(--danger-soft)">Prazo vencido</LegendaItem>
          <LegendaItem $cor="var(--success-soft)">Etapa concluída</LegendaItem>
          <span>▸ início da etapa · sem prefixo = prazo (término)</span>
        </Legenda>
      </Card>

      <Card
        padding="18px"
        title="Calendário"
        subtitle="Prazos por dia"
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
                  aria-label={`Dia ${celula.dia} de ${formatarMes()}, ${celula.eventos.length} prazo(s)`}
                >
                  <NumeroDia $hoje={celula.chave === hoje}>{celula.dia}</NumeroDia>
                  {visiveis.map((evento) => (
                    <Chip
                      key={evento.id}
                      $tom={tomDoEvento(evento, hoje)}
                      title={`${evento.pedidoNome} · ${evento.etapaNome} · ${
                        evento.tipo === "inicio" ? "início" : "prazo"
                      } ${formatarData(evento.data)}`}
                    >
                      {evento.tipo === "inicio" ? "▸ " : ""}
                      {evento.etapaNome} · {evento.pedidoNome}
                    </Chip>
                  ))}
                  {restantes > 0 && <Mais>+{restantes} prazo(s)</Mais>}
                </Celula>
              );
            })}
            </Grid>
          </CalendarioScroll>

          <Painel>
            <div>
              <PainelTitulo>{formatarData(selecionado)}</PainelTitulo>
              <PainelSub>
                {eventosDoDia.length === 0
                  ? "Nenhum prazo nesta data."
                  : `${eventosDoDia.length} data(s) de etapa`}
              </PainelSub>
            </div>

            {eventosDoDia.length === 0 ? (
              <Vazio>Selecione outro dia no calendário ou navegue entre os meses.</Vazio>
            ) : (
              <Lista>
                {eventosDoDia.map((evento) => (
                  <Evento key={evento.id} $tom={tomDoEvento(evento, hoje)}>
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
                ))}
              </Lista>
            )}
          </Painel>
        </Layout>
      </Card>
    </PageStack>
  );
}
