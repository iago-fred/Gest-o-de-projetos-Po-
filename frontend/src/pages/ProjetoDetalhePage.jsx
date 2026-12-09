import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styled from "styled-components";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  FileCheck2,
  Minus,
  Pencil,
  Plus,
  Tag,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { ErrorState, LoadingState } from "../components/ui/Feedback";
import { mensagemDeErro } from "../utils/erros";
import {
  ETAPAS,
  adicionarTagProjeto,
  alternarDocumentoConcluido,
  atualizarTagProjeto,
  listPedidos,
  removerTagProjeto,
  toggleTarefaPedido,
} from "../services/projetosService";
import { listContatos } from "../services/contatosService";
import { listUsuarios } from "../services/usuariosService";
import { listOrgaos } from "../services/orgaosService";
import { diferencaEmDias, formatarData, hojeISO, prazoVencido } from "../utils/datas";
import { ICONE } from "../styles/designTokens";
import { podeEscreverNoPedido, podeGerenciar } from "../utils/permissoes";

const PageStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
`;

const TopBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
`;

const Voltar = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--text-secondary);
  padding: 6px 10px 6px 4px;
  border-radius: 999px;

  &:hover {
    color: var(--azul);
    background-color: #eef2f9;
  }
`;

const Header = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
`;

const Titulo = styled.h1`
  font-size: 1.6rem;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.2;
`;

const Subtitulo = styled.p`
  font-size: 0.88rem;
  color: var(--text-secondary);
  margin-top: 6px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
`;

const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
  white-space: nowrap;
  background-color: ${({ $tom }) =>
    $tom === "ok" ? "var(--success-soft)" : $tom === "erro" ? "var(--danger-soft)" : "var(--accent-soft)"};
  color: ${({ $tom }) =>
    $tom === "ok" ? "var(--success)" : $tom === "erro" ? "var(--danger)" : "var(--warning)"};
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(260px, 1fr);
  gap: 20px;
  align-items: start;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const Coluna = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
`;

const SectionTitle = styled.h2`
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 8px;
`;

const Datas = styled.span`
  font-size: 0.76rem;
  color: ${({ $atrasada }) => ($atrasada ? "var(--danger)" : "var(--text-secondary)")};
  text-align: right;
  white-space: nowrap;

  @media (max-width: 520px) {
    grid-column: 2;
    text-align: left;
    white-space: normal;
  }
`;

const ResponsavelTarefa = styled.span`
  font-size: 0.76rem;
  color: ${({ $faltando }) => ($faltando ? "var(--danger)" : "var(--text-secondary)")};
  white-space: nowrap;
`;

const TimelineFaixa = styled.div`
  display: flex;
  align-items: stretch;
  gap: 4px;
  overflow-x: auto;
  padding-bottom: 4px;
`;

const TimelineBloco = styled.div`
  flex: ${({ $peso }) => $peso} 1 0;
  min-width: 64px;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const TimelineBarra = styled.div`
  height: 10px;
  border-radius: 999px;
  background-color: #e7e2d6;
  overflow: hidden;
`;

const TimelineFill = styled.div`
  height: 100%;
  width: ${({ $pct }) => `${Math.min(100, Math.max(0, $pct))}%`};
  border-radius: 999px;
  background-color: ${({ $estado }) =>
    $estado === "concluida"
      ? "var(--success)"
      : $estado === "atrasada"
        ? "var(--danger)"
        : $estado === "atual"
          ? "var(--azul)"
          : "transparent"};
  transition: width 0.2s ease;
`;

const TimelineNome = styled.span`
  font-size: 0.68rem;
  line-height: 1.2;
  font-weight: ${({ $atual }) => ($atual ? 700 : 550)};
  color: ${({ $atual }) =>
    $atual ? "var(--azul)" : "var(--text-secondary)"};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const TimelineDatas = styled.span`
  font-size: 0.62rem;
  line-height: 1.2;
  color: ${({ $estado }) =>
    $estado === "atrasada" ? "var(--danger)" : "var(--text-secondary)"};
  white-space: nowrap;
`;

const TagLista = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const TagChip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 650;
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

const TagNumero = styled.input`
  width: 34px;
  padding: 1px 2px;
  border: 1px solid rgba(0, 0, 0, 0.18);
  border-radius: 6px;
  background-color: rgba(255, 255, 255, 0.55);
  color: inherit;
  font: inherit;
  font-size: 0.72rem;
  font-weight: 700;
  text-align: center;

  &:focus {
    outline: 2px solid var(--azul);
    outline-offset: 1px;
  }

  &:disabled {
    opacity: 0.6;
  }
`;

const TagRemover = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background-color: rgba(0, 0, 0, 0.08);

  &:hover {
    background-color: rgba(0, 0, 0, 0.16);
  }
`;

const TagAcoes = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const TagBotao = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid var(--border-color);
  background-color: #ffffff;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--text-secondary);

  &:hover:not(:disabled) {
    border-color: var(--azul);
    color: var(--azul);
  }

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

const PessoaLista = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Pessoa = styled.li`
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.86rem;
`;

const Avatar = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 999px;
  background-color: var(--accent-soft);
  color: var(--warning);
  font-size: 0.72rem;
  font-weight: 700;
  flex-shrink: 0;
`;

const Chip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 999px;
  background-color: #eef2f9;
  color: var(--azul);
`;

const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const TarefaLista = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;
`;

const Tarefa = styled.li`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 2px;
  border-bottom: 1px solid var(--border-color);

  &:last-child {
    border-bottom: none;
  }
`;

const Check = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ $marcada }) => ($marcada ? "var(--success)" : "#a9b2c4")};
  cursor: ${({ disabled }) => (disabled ? "not-allowed" : "pointer")};
  opacity: ${({ disabled }) => (disabled ? 0.55 : 1)};
  flex-shrink: 0;
  border-radius: 999px;

  &:focus-visible {
    outline: 2px solid var(--azul);
    outline-offset: 2px;
  }
`;

const TarefaTexto = styled.span`
  flex: 1 1 140px;
  min-width: 0;
  font-size: 0.87rem;
  color: ${({ $marcada }) => ($marcada ? "var(--text-secondary)" : "var(--text-primary)")};
  text-decoration: ${({ $marcada }) => ($marcada ? "line-through" : "none")};
`;

const DocGrupo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;

  & + & {
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px dashed var(--border-color);
  }

  strong {
    font-size: 0.84rem;
  }
`;

const DocItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  color: ${({ $feito }) => ($feito ? "var(--text-secondary)" : "var(--text-primary)")};
`;

const Vazio = styled.p`
  font-size: 0.83rem;
  color: var(--text-secondary);
`;

const Aviso = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 0.82rem;
  color: var(--warning);
  background-color: var(--warning-soft);
  border-radius: var(--radius-md);
  padding: 10px 12px;
`;

function iniciais(nome = "") {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join("");
}

function EditorNumeroRevisao({ tag, disabled, onSalvar }) {
  const [valor, setValor] = useState(String(tag.numero || 1).padStart(2, "0"));

  function confirmar() {
    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero < 1) {
      setValor(String(tag.numero || 1).padStart(2, "0"));
      return;
    }
    if (numero !== tag.numero) onSalvar(tag, numero);
  }

  return (
    <TagNumero
      type="text"
      inputMode="numeric"
      value={valor}
      disabled={disabled}
      aria-label="Número da revisão"
      title="Digite o número da revisão e saia do campo para salvar"
      onChange={(event) => setValor(event.target.value.replace(/\D/g, "").slice(0, 3))}
      onBlur={confirmar}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      onFocus={(event) => event.target.select()}
    />
  );
}

function TimelineProjeto({ pedido }) {
  const hoje = hojeISO();
  const etapas = pedido.etapasHabilitadas
    .map((id) => {
      const definicao = ETAPAS.find((etapa) => etapa.id === id);
      if (!definicao) return null;
      const prazo = pedido.etapas[id] || {};
      const fim = prazo.fimEfetivo || prazo.fim;
      return { ...definicao, prazo, fim };
    })
    .filter(Boolean);

  const comDatas = etapas.filter((etapa) => etapa.prazo.inicio && etapa.fim);
  const inicioMin = comDatas.reduce(
    (menor, etapa) => (!menor || etapa.prazo.inicio < menor ? etapa.prazo.inicio : menor),
    ""
  );
  const fimMax = comDatas.reduce(
    (maior, etapa) => (!maior || etapa.fim > maior ? etapa.fim : maior),
    ""
  );
  const total =
    inicioMin && fimMax ? Math.max(1, diferencaEmDias(fimMax, inicioMin) + 1) : 0;

  return (
    <TimelineFaixa>
      {etapas.map((etapa) => {
        const { prazo, fim } = etapa;
        const concluida = Boolean(prazo.concluidoEm);
        const atrasada = !concluida && Boolean(fim) && fim < hoje;
        const atual = pedido.etapaAtual === etapa.id;
        const estado = concluida ? "concluida" : atrasada ? "atrasada" : atual ? "atual" : "futura";
        const duracao =
          prazo.inicio && fim ? Math.max(1, diferencaEmDias(fim, prazo.inicio) + 1) : 1;
        const decorrido =
          prazo.inicio && fim
            ? Math.max(0, Math.min(duracao, diferencaEmDias(hoje, prazo.inicio) + 1))
            : 0;
        const pct = concluida || atrasada ? 100 : (decorrido / duracao) * 100;
        return (
          <TimelineBloco
            key={etapa.id}
            $peso={total ? duracao : 1}
            title={`${etapa.nome}: ${formatarData(prazo.inicio)} – ${formatarData(fim)}${
              prazo.concluidoEm ? ` · concluída em ${formatarData(prazo.concluidoEm)}` : ""
            }`}
          >
            <TimelineBarra>
              <TimelineFill $estado={estado} $pct={pct} />
            </TimelineBarra>
            <TimelineNome $atual={atual}>{etapa.nome}</TimelineNome>
            <TimelineDatas $estado={estado}>
              {prazo.inicio ? formatarData(prazo.inicio) : "—"} –{" "}
              {fim ? formatarData(fim) : "—"}
            </TimelineDatas>
          </TimelineBloco>
        );
      })}
    </TimelineFaixa>
  );
}

export default function ProjetoDetalhePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const gerenciar = podeGerenciar(user);
  const [pedido, setPedido] = useState(null);
  const [contatos, setContatos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [orgaos, setOrgaos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState("");
  const [erroTag, setErroTag] = useState("");
  const [salvandoTag, setSalvandoTag] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    Promise.all([listPedidos(), listContatos(), listUsuarios(), listOrgaos()])
      .then(([listaPedidos, listaContatos, listaUsuarios, listaOrgaos]) => {
        if (!ativo) return;
        setPedido(listaPedidos.find((item) => item.id === id) || null);
        setContatos(listaContatos);
        setUsuarios(listaUsuarios);
        setOrgaos(listaOrgaos);
      })
      .catch((falha) => {
        if (ativo) setErroCarregar(mensagemDeErro(falha, "Não foi possível carregar o projeto."));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [id, tentativa]);

  function recarregar() {
    setCarregando(true);
    setErroCarregar("");
    setTentativa((valor) => valor + 1);
  }

  const cliente = useMemo(
    () => contatos.find((contato) => contato.id === pedido?.clienteId),
    [contatos, pedido]
  );
  const nomeDe = (userId) => usuarios.find((item) => item.id === userId)?.nome || "—";
  const responsaveis = (pedido?.responsavelIds || []).map((uid) => ({
    id: uid,
    nome: nomeDe(uid),
  }));
  const colaboradores = (pedido?.colaboradorIds || []).map((uid) => ({
    id: uid,
    nome: nomeDe(uid),
  }));
  const orgaosDoPedido = orgaos.filter((orgao) => (pedido?.orgaoIds || []).includes(orgao.id));
  const docs = orgaosDoPedido.flatMap((orgao) =>
    orgao.documentos.map((documento) => ({
      chave: `${orgao.id}::${documento}`,
      orgao: orgao.nome,
      documento,
    }))
  );

  if (carregando) {
    return (
      <PageStack>
        <Card title="Projeto" subtitle="Carregando os detalhes…">
          <LoadingState label="Buscando etapas, equipe e documentos…" />
        </Card>
      </PageStack>
    );
  }

  if (erroCarregar) {
    return (
      <PageStack>
        <TopBar>
          <Voltar type="button" onClick={() => navigate("/projetos")}>
            <ArrowLeft size={ICONE.sm} />
            Voltar para projetos
          </Voltar>
        </TopBar>
        <Card title="Não deu para abrir o projeto">
          <ErrorState
            description={erroCarregar}
            onRetry={recarregar}
          />
        </Card>
      </PageStack>
    );
  }

  if (!pedido) {
    return (
      <PageStack>
        <TopBar>
          <Voltar type="button" onClick={() => navigate("/projetos")}>
            <ArrowLeft size={ICONE.sm} />
            Voltar para projetos
          </Voltar>
        </TopBar>
        <Card title="Projeto não encontrado" subtitle="Ele pode ter sido excluído ou o link está errado.">
          <div>
            <Button onClick={() => navigate("/projetos")}>Ver todos os projetos</Button>
          </div>
        </Card>
      </PageStack>
    );
  }

  const etapaAtual = ETAPAS.find((etapa) => etapa.id === pedido.etapaAtual);
  const prazoAtual = pedido.etapas[pedido.etapaAtual] || {};
  const fimAtual = prazoAtual.fimEfetivo || prazoAtual.fim;
  const atrasado = Boolean(fimAtual) && prazoVencido(fimAtual) && !prazoAtual.concluidoEm;
  const marcado = Boolean(pedido.concluidoEm);
  const cancelado = Boolean(pedido.canceladoEm);
  const status = cancelado
    ? { rotulo: `Cancelado em ${formatarData(pedido.canceladoEm)}`, tom: "erro" }
    : marcado
      ? { rotulo: `Concluído em ${formatarData(pedido.concluidoEm)}`, tom: "ok" }
      : atrasado
        ? { rotulo: "Prazo da etapa vencido", tom: "erro" }
        : { rotulo: "Em andamento", tom: "info" };

  // Checkbox da tarefa: gestor em qualquer projeto; colaborador só nos projetos dele.
  // Sócio é somente leitura.
  const podeMarcarTarefa = podeEscreverNoPedido(user, pedido);
  const podeMarcarDocumento = podeMarcarTarefa;
  const tarefasConcluidas = pedido.tarefas.filter((tarefa) => tarefa.concluida).length;
  const docsFeitos = docs.filter((doc) => pedido.docsConcluidos?.[doc.chave]).length;

  async function marcarTarefa(tarefa) {
    if (!podeMarcarTarefa) return;
    const atualizado = await toggleTarefaPedido(pedido.id, tarefa.id);
    if (atualizado) setPedido(atualizado);
  }

  async function marcarDocumento(chave) {
    if (!podeMarcarDocumento) return;
    const atualizado = await alternarDocumentoConcluido(pedido.id, chave);
    if (atualizado) setPedido(atualizado);
  }

  async function adicionarTag(kind) {
    if (!gerenciar || salvandoTag) return;
    setErroTag("");
    setSalvandoTag(true);
    try {
      const atualizado = await adicionarTagProjeto(pedido.id, kind);
      if (atualizado) setPedido(atualizado);
    } catch (falha) {
      setErroTag(mensagemDeErro(falha, "Não foi possível criar a tag."));
    } finally {
      setSalvandoTag(false);
    }
  }

  async function removerTag(tagId) {
    if (!gerenciar || salvandoTag) return;
    setErroTag("");
    setSalvandoTag(true);
    try {
      const atualizado = await removerTagProjeto(pedido.id, tagId);
      if (atualizado) setPedido(atualizado);
    } catch (falha) {
      setErroTag(mensagemDeErro(falha, "Não foi possível encerrar a tag."));
    } finally {
      setSalvandoTag(false);
    }
  }

  async function salvarRevisao(tag, numero) {
    if (!gerenciar || salvandoTag) return;
    if (!Number.isInteger(numero) || numero < 1) return;
    setErroTag("");
    setSalvandoTag(true);
    try {
      const atualizado = await atualizarTagProjeto(pedido.id, tag.id, numero);
      if (atualizado) setPedido(atualizado);
    } catch (falha) {
      setErroTag(mensagemDeErro(falha, "Não foi possível editar a revisão."));
    } finally {
      setSalvandoTag(false);
    }
  }

  function alterarRevisao(tag, delta) {
    salvarRevisao(tag, (Number(tag.numero) || 1) + delta);
  }

  const tagsAtivas = (pedido.tags || []).filter((tag) => tag.ativo);
  const revisaoAtiva = tagsAtivas.find((tag) => tag.tipo === "revisao");

  return (
    <PageStack>
      <TopBar>
        <Voltar type="button" onClick={() => navigate("/projetos")}>
          <ArrowLeft size={ICONE.sm} />
          Voltar para projetos
        </Voltar>
        {gerenciar && (
          <Button onClick={() => navigate(`/projetos?editar=${pedido.id}&voltar=${pedido.id}`)}>
            <Pencil size={ICONE.md} />
            Editar projeto
          </Button>
        )}
      </TopBar>

      <Card>
        <Header>
          <div>
            <Titulo>{pedido.nome}</Titulo>
            <Subtitulo>
              <Building2 size={ICONE.xs} />
              {cliente?.nome || "Cliente não informado"}
              <span>·</span>
              <CalendarDays size={ICONE.xs} />
              Etapa atual: {etapaAtual?.nome || "—"}
              {fimAtual && ` (até ${formatarData(fimAtual)})`}
            </Subtitulo>
          </div>
          <Badge $tom={status.tom}>
            {cancelado || atrasado ? (
              <AlertTriangle size={ICONE.xs} />
            ) : marcado ? (
              <CheckCircle2 size={ICONE.xs} />
            ) : (
              <Circle size={ICONE.xs} />
            )}
            {status.rotulo}
          </Badge>
        </Header>
      </Card>

      <Grid>
        <Coluna>
          <Card>
            <SectionTitle>
              <ClipboardList size={ICONE.md} />
              Timeline das etapas
            </SectionTitle>
            <TimelineProjeto pedido={pedido} />
            {pedido.pauseDias > 0 && (
              <Vazio>
                Prazo prorrogado em {pedido.pauseDias} dia(s) por suspensão/análise com cliente.
              </Vazio>
            )}
          </Card>

          <Card>
            <SectionTitle>
              <ClipboardList size={ICONE.md} />
              Tarefas {pedido.tarefas.length > 0 && `(${tarefasConcluidas}/${pedido.tarefas.length})`}
            </SectionTitle>
            {pedido.tarefas.length === 0 ? (
              <Vazio>Nenhuma tarefa cadastrada.</Vazio>
            ) : (
              <TarefaLista>
                {pedido.tarefas.map((tarefa) => (
                  <Tarefa key={tarefa.id}>
                    <Check
                      type="button"
                      $marcada={tarefa.concluida}
                      disabled={!podeMarcarTarefa}
                      onClick={() => marcarTarefa(tarefa)}
                      aria-label={
                        tarefa.concluida
                          ? `Desmarcar tarefa ${tarefa.titulo}`
                          : `Marcar tarefa ${tarefa.titulo} como concluída`
                      }
                      title={
                        podeMarcarTarefa ? "Marcar/desmarcar" : "Só gestor ou colaborador do projeto"
                      }
                    >
                      {tarefa.concluida ? (
                        <CheckCircle2 size={ICONE.lg} />
                      ) : (
                        <Circle size={ICONE.lg} />
                      )}
                    </Check>
                    <TarefaTexto $marcada={tarefa.concluida}>{tarefa.titulo}</TarefaTexto>
                    {tarefa.responsavelId ? (
                      <ResponsavelTarefa title="Responsável pela tarefa">
                        {nomeDe(tarefa.responsavelId)}
                      </ResponsavelTarefa>
                    ) : (
                      <ResponsavelTarefa $faltando>sem responsável</ResponsavelTarefa>
                    )}
                    {tarefa.prazo ? (
                      <Datas $atrasada={!tarefa.concluida && prazoVencido(tarefa.prazo)}>
                        até {formatarData(tarefa.prazo)}
                      </Datas>
                    ) : (
                      <Datas $atrasada>sem prazo</Datas>
                    )}
                  </Tarefa>
                ))}
              </TarefaLista>
            )}
            {!podeMarcarTarefa && pedido.tarefas.length > 0 && (
              <Aviso>
                <AlertTriangle size={ICONE.sm} />
                Você pode visualizar as tarefas, mas só o gestor ou um membro do projeto pode
                alterar o checkbox.
              </Aviso>
            )}
          </Card>

          <Card>
            <SectionTitle>
              <FileCheck2 size={ICONE.md} />
              Documentos dos órgãos
              {docs.length > 0 && ` (${docsFeitos}/${docs.length})`}
            </SectionTitle>
            {docs.length === 0 ? (
              <Vazio>Nenhum órgão de aprovação vinculado a este projeto.</Vazio>
            ) : (
              orgaosDoPedido.map((orgao) => (
                <DocGrupo key={orgao.id}>
                  <strong>{orgao.nome}</strong>
                  {orgao.documentos.length === 0 && <Vazio>Sem documentos cadastrados.</Vazio>}
                  {orgao.documentos.map((documento) => {
                    const chave = `${orgao.id}::${documento}`;
                    const feito = Boolean(pedido.docsConcluidos?.[chave]);
                    return (
                      <DocItem key={chave} $feito={feito}>
                        <Check
                          type="button"
                          $marcada={feito}
                          disabled={!podeMarcarDocumento}
                          onClick={() => marcarDocumento(chave)}
                          aria-label={
                            feito
                              ? `Desmarcar documento ${documento}`
                              : `Marcar documento ${documento}`
                          }
                          title={
                            podeMarcarDocumento
                              ? "Marcar/desmarcar"
                              : "Só gestor ou colaborador do projeto"
                          }
                        >
                          {feito ? (
                            <CheckCircle2 size={ICONE.md} />
                          ) : (
                            <Circle size={ICONE.md} />
                          )}
                        </Check>
                        {documento}
                      </DocItem>
                    );
                  })}
                </DocGrupo>
              ))
            )}
            {!podeMarcarDocumento && docs.length > 0 && (
              <Aviso>
                <AlertTriangle size={ICONE.sm} />
                Você pode visualizar os documentos, mas só o gestor ou um membro do projeto pode
                alterar o checkbox.
              </Aviso>
            )}
          </Card>
        </Coluna>

        <Coluna>
          <Card>
            <SectionTitle>
              <Users size={ICONE.md} />
              Equipe
            </SectionTitle>
            <div>
              <Vazio>Responsáveis</Vazio>
              {responsaveis.length === 0 ? (
                <Vazio>Nenhum responsável.</Vazio>
              ) : (
                <PessoaLista>
                  {responsaveis.map((pessoa) => (
                    <Pessoa key={pessoa.id}>
                      <Avatar>{iniciais(pessoa.nome)}</Avatar>
                      {pessoa.nome}
                    </Pessoa>
                  ))}
                </PessoaLista>
              )}
            </div>
            <div>
              <Vazio>Colaboradores</Vazio>
              {colaboradores.length === 0 ? (
                <Vazio>Nenhum colaborador.</Vazio>
              ) : (
                <PessoaLista>
                  {colaboradores.map((pessoa) => (
                    <Pessoa key={pessoa.id}>
                      <Avatar>{iniciais(pessoa.nome)}</Avatar>
                      {pessoa.nome}
                    </Pessoa>
                  ))}
                </PessoaLista>
              )}
            </div>
          </Card>

          <Card>
            <SectionTitle>
              <Tag size={ICONE.md} />
              Tags do projeto
            </SectionTitle>
            {tagsAtivas.length === 0 ? (
              <Vazio>Nenhuma tag ativa.</Vazio>
            ) : (
              <TagLista>
                {tagsAtivas.map((tag) => (
                  <TagChip key={tag.id} $tipo={tag.tipo}>
                    {tag.tipo === "revisao" ? (
                      <>
                        <span>Revisão R</span>
                        <EditorNumeroRevisao
                          key={`${tag.id}-${tag.numero}`}
                          tag={tag}
                          disabled={salvandoTag || marcado || cancelado}
                          onSalvar={salvarRevisao}
                        />
                      </>
                    ) : (
                      tag.label
                    )}
                    {gerenciar && (
                      <>
                        {tag.tipo === "revisao" && (
                          <>
                            <TagRemover
                              type="button"
                              onClick={() => alterarRevisao(tag, -1)}
                              disabled={
                                salvandoTag ||
                                marcado ||
                                cancelado ||
                                (Number(tag.numero) || 1) <= 1
                              }
                              aria-label={`Diminuir ${tag.label}`}
                              title="Diminuir revisão"
                            >
                              <Minus size={10} />
                            </TagRemover>
                            <TagRemover
                              type="button"
                              onClick={() => alterarRevisao(tag, 1)}
                              disabled={salvandoTag || marcado || cancelado}
                              aria-label={`Aumentar ${tag.label}`}
                              title="Aumentar revisão"
                            >
                              <Plus size={10} />
                            </TagRemover>
                          </>
                        )}
                        <TagRemover
                          type="button"
                          onClick={() => removerTag(tag.id)}
                          disabled={salvandoTag || marcado || cancelado}
                          aria-label={`Encerrar tag ${tag.label}`}
                          title="Encerrar tag"
                        >
                          <X size={10} />
                        </TagRemover>
                      </>
                    )}
                  </TagChip>
                ))}
              </TagLista>
            )}
            {pedido.pauseDias > 0 && (
              <Vazio>
                {pedido.pauseDias} dia(s) de prorrogação acumulada pelas tags de pausa.
              </Vazio>
            )}
            {gerenciar && (
              <TagAcoes>
                <TagBotao
                  type="button"
                  onClick={() => adicionarTag("suspenso")}
                  disabled={
                    salvandoTag ||
                    marcado ||
                    cancelado ||
                    tagsAtivas.some((tag) => tag.tipo === "suspenso")
                  }
                >
                  <Plus size={ICONE.xs} />
                  Suspenso
                </TagBotao>
                <TagBotao
                  type="button"
                  onClick={() => adicionarTag("analise_cliente")}
                  disabled={
                    salvandoTag ||
                    marcado ||
                    cancelado ||
                    tagsAtivas.some((tag) => tag.tipo === "analise_cliente")
                  }
                >
                  <Plus size={ICONE.xs} />
                  Em análise com cliente
                </TagBotao>
                {!revisaoAtiva && (
                  <TagBotao
                    type="button"
                    onClick={() => adicionarTag("revisao")}
                    disabled={salvandoTag || marcado || cancelado}
                  >
                    <Plus size={ICONE.xs} />
                    Revisão R01
                  </TagBotao>
                )}
              </TagAcoes>
            )}
            {erroTag && (
              <Aviso>
                <AlertTriangle size={ICONE.sm} />
                {erroTag}
              </Aviso>
            )}
          </Card>

          <Card>
            <SectionTitle>
              <Building2 size={ICONE.md} />
              Órgãos de aprovação
            </SectionTitle>
            {orgaosDoPedido.length === 0 ? (
              <Vazio>Nenhum órgão vinculado.</Vazio>
            ) : (
              <Chips>
                {orgaosDoPedido.map((orgao) => (
                  <Chip key={orgao.id}>
                    <Building2 size={ICONE.xs} />
                    {orgao.nome}
                  </Chip>
                ))}
              </Chips>
            )}
          </Card>

          {atrasado && !cancelado && !marcado && (
            <Card>
              <Aviso>
                <AlertTriangle size={ICONE.sm} />
                O prazo da etapa <strong>{etapaAtual?.nome}</strong> venceu em{" "}
                {formatarData(fimAtual)}.
              </Aviso>
            </Card>
          )}
        </Coluna>
      </Grid>
    </PageStack>
  );
}
