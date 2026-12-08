import { useEffect, useState } from "react";
import styled from "styled-components";
import { Building2, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ConfirmModal from "../components/ui/ConfirmModal";
import Input from "../components/ui/Input";
import Modal from "../components/ui/Modal";
import { ErrorState, PageSkeleton } from "../components/ui/Feedback";
import { mensagemDeErro } from "../utils/erros";
import { ICONE } from "../styles/designTokens";
import {
  createOrgao,
  deleteOrgao,
  listOrgaos,
  updateOrgao,
} from "../services/orgaosService";

const PageStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const DocsSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const DocsHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  span {
    font-size: 0.85rem;
    font-weight: 500;
    color: var(--text-primary);
  }
`;

const DocRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const FormActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 4px;
`;

const OrgaosGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const DocList = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;

  li {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.86rem;
    color: var(--text-secondary);

    svg {
      flex-shrink: 0;
      color: var(--azul);
    }
  }
`;

const CardActions = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;

const Iniciais = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background-color: var(--accent-soft);
  color: var(--tinta);
  font-size: 0.8rem;
  font-weight: 700;
  margin-right: 10px;
`;

function iniciaisDe(nome) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join("");
}

export default function OrgaosPage() {
  const [orgaos, setOrgaos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [nome, setNome] = useState("");
  const [documentos, setDocumentos] = useState([""]);

  useEffect(() => {
    let ativo = true;
    listOrgaos()
      .then((lista) => {
        if (ativo) setOrgaos(lista);
      })
      .catch((falha) => {
        if (ativo) setErroCarregar(mensagemDeErro(falha, "Não foi possível carregar os órgãos."));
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


  function handleAddDocumento() {
    setDocumentos((prev) => [...prev, ""]);
  }

  function handleChangeDocumento(index, value) {
    setDocumentos((prev) => prev.map((doc, i) => (i === index ? value : doc)));
  }

  function handleRemoveDocumento(index) {
    setDocumentos((prev) => prev.filter((_, i) => i !== index));
  }

  function resetForm() {
    setShowForm(false);
    setShowConfirmCancel(false);
    setEditingId(null);
    setNome("");
    setDocumentos([""]);
  }

  function handleRequestCancel() {
    setShowConfirmCancel(true);
  }

  function handleEdit(orgao) {
    setEditingId(orgao.id);
    setNome(orgao.nome);
    setDocumentos(orgao.documentos.length > 0 ? orgao.documentos : [""]);
    setShowForm(true);
  }

  async function handleDelete(id) {
    await deleteOrgao(id);
    setOrgaos((prev) => prev.filter((o) => o.id !== id));
    if (editingId === id) {
      resetForm();
    }
    setDeleteTarget(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const docsLimpos = documentos.map((d) => d.trim()).filter(Boolean);
    if (!nome.trim() || docsLimpos.length === 0) return;

    const payload = { nome: nome.trim(), documentos: docsLimpos };

    if (editingId) {
      const atualizado = await updateOrgao(editingId, payload);
      setOrgaos((prev) => prev.map((o) => (o.id === editingId ? atualizado : o)));
    } else {
      const novo = await createOrgao(payload);
      setOrgaos((prev) => [...prev, novo]);
    }
    resetForm();
  };

  if (carregando) {
    return (
      <PageStack>
        <Card title="Órgãos de Aprovação" subtitle="Carregando os órgãos e documentos…">
          <PageSkeleton cards={3} />
        </Card>
      </PageStack>
    );
  }

  if (erroCarregar) {
    return (
      <PageStack>
        <Card title="Órgãos de Aprovação" subtitle="Não deu para abrir a lista">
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
        title="Órgãos de Aprovação"
        subtitle="Cadastro e acompanhamento de órgãos"
        action={
          <Button onClick={() => setShowForm(true)}>
            <Plus size={ICONE.md} />
            Criar
          </Button>
        }
      />

      <Modal
        open={showForm}
        onClose={handleRequestCancel}
        title={editingId ? "Editar Órgão de Aprovação" : "Novo Órgão de Aprovação"}
        subtitle="Preencha o nome do órgão e os documentos necessários"
      >
        <Form onSubmit={handleSubmit}>
          <Input
            label="Nome do órgão"
            icon={Building2}
            placeholder="Ex.: IPHAN, Pref. Salvador..."
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
          />

          <DocsSection>
            <DocsHeader>
              <span>Documentos necessários</span>
              <Button type="button" variant="secondary" size="sm" onClick={handleAddDocumento}>
                <Plus size={ICONE.sm} />
                Adicionar documento
              </Button>
            </DocsHeader>

            {documentos.map((doc, index) => (
              <DocRow key={index}>
                <Input
                  icon={FileText}
                  placeholder={`Nome do documento ${index + 1}`}
                  value={doc}
                  onChange={(e) => handleChangeDocumento(index, e.target.value)}
                  required
                />
                {documentos.length > 1 && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleRemoveDocumento(index)}
                    aria-label="Remover documento"
                  >
                    <Trash2 size={ICONE.sm} />
                  </Button>
                )}
              </DocRow>
            ))}
          </DocsSection>

          <FormActions>
            <Button type="button" variant="secondary" onClick={handleRequestCancel}>
              Cancelar
            </Button>
            <Button type="submit">Salvar órgão</Button>
          </FormActions>
        </Form>
      </Modal>

      <ConfirmModal
        open={showConfirmCancel}
        onConfirm={resetForm}
        onCancel={() => setShowConfirmCancel(false)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Confirmar exclusão"
        message={
          deleteTarget
            ? `Tem certeza que deseja excluir o órgão "${deleteTarget.nome}"?`
            : ""
        }
        confirmLabel="Sim, excluir"
        cancelLabel="Voltar"
        confirmVariant="perigo"
        onConfirm={() => deleteTarget && handleDelete(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />

      {orgaos.length > 0 && (
        <OrgaosGrid>
          {orgaos.map((orgao) => (
            <Card
              key={orgao.id}
              title={
                <span>
                  <Iniciais>{iniciaisDe(orgao.nome)}</Iniciais>
                  {orgao.nome}
                </span>
              }
              subtitle={`${orgao.documentos.length} documento(s) necessário(s)`}
              action={
                <CardActions>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleEdit(orgao)}
                    aria-label={`Editar ${orgao.nome}`}
                  >
                    <Pencil size={ICONE.sm} />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setDeleteTarget(orgao)}
                    aria-label={`Excluir ${orgao.nome}`}
                  >
                    <Trash2 size={ICONE.sm} />
                  </Button>
                </CardActions>
              }
            >
              <DocList>
                {orgao.documentos.map((doc, idx) => (
                  <li key={idx}>
                    <FileText size={ICONE.xs} />
                    <span>{doc}</span>
                  </li>
                ))}
              </DocList>
            </Card>
          ))}
        </OrgaosGrid>
      )}
    </PageStack>
  );
}
