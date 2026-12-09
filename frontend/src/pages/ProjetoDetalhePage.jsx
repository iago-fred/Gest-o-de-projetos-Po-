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
  Pencil,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { ErrorState, LoadingState } from "../components/ui/Feedback";
import { mensagemDeErro } from "../utils/erros";
import {
  ETAPAS,
  alternarDocumentoConcluido,
  listPedidos,
  toggleTarefaPedido,
} from "../services/projetosService";
import { listContatos } from "../services/contatosService";
import { listUsuarios } from "../services/usuariosService";
import { listOrgaos } from "../services/orgaosService";
import { formatarData, prazoVencido } from "../utils/datas";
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

const EtapaLista = styled.ol`
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const EtapaRow = styled.li`
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  border: 1px solid
    ${({ $estado }) =>
      $estado === "atual" ? "var(--azul)" : $estado === "concluida" ? "#bcdcc8" : "var(--border-color)"};
  background-color: ${({ $estado }) =>
    $estado === "atual" ? "#eef2f9" : $estado === "concluida" ? "#f0f8f3" : "transparent"};

  @media (max-width: 520px) {
    grid-template-columns: 22px minmax(0, 1fr);
    row-gap: 6px;
  }
`;

const EtapaNome = styled.div`
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-primary);

  small {
    display: block;
    font-size: 0.76rem;
    font-weight: 400;
    color: var(--text-secondary);
    margin-top: 2px;
  }
`;

const EtapaIcone = styled.span`
  display: inline-flex;
  color: ${({ $estado }) =>
    $estado === "atual" ? "var(--azul)" : $estado === "concluida" ? "var(--success)" : "#a9b2c4"};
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
  const atrasado = Boolean(prazoAtual.fim) && prazoVencido(prazoAtual.fim) && !prazoAtual.concluidoEm;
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
              {prazoAtual.fim && ` (até ${formatarData(prazoAtual.fim)})`}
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
              Progresso das etapas
            </SectionTitle>
            <EtapaLista>
              {ETAPAS.map((etapa) => {
                const prazo = pedido.etapas[etapa.id] || {};
                const concluida = Boolean(prazo.concluidoEm);
                const atual = pedido.etapaAtual === etapa.id;
                const estado = concluida ? "concluida" : atual ? "atual" : "futura";
                const vencida = !concluida && Boolean(prazo.fim) && prazoVencido(prazo.fim);
                return (
                  <EtapaRow key={etapa.id} $estado={estado}>
                    <EtapaIcone $estado={estado}>
                      {concluida ? (
                        <CheckCircle2 size={ICONE.md} />
                      ) : atual ? (
                        <Circle size={ICONE.md} />
                      ) : (
                        <Circle size={ICONE.md} />
                      )}
                    </EtapaIcone>
                    <EtapaNome>
                      {etapa.nome}
                      <small>
                        {concluida
                          ? `Concluída em ${formatarData(prazo.concluidoEm)}`
                          : atual
                            ? "Etapa atual"
                            : "Ainda não iniciada"}
                      </small>
                    </EtapaNome>
                    <Datas $atrasada={vencida}>
                      {prazo.inicio ? formatarData(prazo.inicio) : "—"}
                      {" – "}
                      {prazo.fim ? formatarData(prazo.fim) : "—"}
                    </Datas>
                  </EtapaRow>
                );
              })}
            </EtapaLista>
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
                {formatarData(prazoAtual.fim)}.
              </Aviso>
            </Card>
          )}
        </Coluna>
      </Grid>
    </PageStack>
  );
}
