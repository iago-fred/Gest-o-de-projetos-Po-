import { useEffect, useState } from "react";
import styled from "styled-components";
import { Mail, Pencil, Phone, Plus, Trash2, User } from "lucide-react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ConfirmModal from "../components/ui/ConfirmModal";
import Input from "../components/ui/Input";
import Modal from "../components/ui/Modal";
import { ErrorState, PageSkeleton } from "../components/ui/Feedback";
import { mensagemDeErro } from "../utils/erros";
import { ICONE } from "../styles/designTokens";
import {
  createContato,
  deleteContato,
  listContatos,
  updateContato,
} from "../services/contatosService";

const PageStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const FormActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 6px;
`;

const ContatosGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const CardActions = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;

const MetaList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.86rem;
  color: var(--text-secondary);
`;

const MetaItem = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;

  svg {
    flex-shrink: 0;
    color: var(--azul);
  }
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

const EmptyState = styled.p`
  font-size: 0.9rem;
  color: var(--text-secondary);
`;

const INITIAL_FORM = { nome: "", email: "", telefone: "" };

function iniciaisDe(nome) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join("");
}

export default function ContatosPage() {
  const [contatos, setContatos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  useEffect(() => {
    let ativo = true;
    listContatos()
      .then((lista) => {
        if (ativo) setContatos(lista);
      })
      .catch((falha) => {
        if (ativo) setErroCarregar(mensagemDeErro(falha, "Não foi possível carregar os contatos."));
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


  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function resetForm() {
    setShowForm(false);
    setShowConfirmCancel(false);
    setEditingId(null);
    setForm(INITIAL_FORM);
  }

  function handleEdit(contato) {
    setEditingId(contato.id);
    setForm({
      nome: contato.nome,
      email: contato.email || "",
      telefone: contato.telefone || "",
    });
    setShowForm(true);
  }

  async function handleDelete(id) {
    await deleteContato(id);
    setContatos((prev) => prev.filter((contato) => contato.id !== id));
    if (editingId === id) {
      resetForm();
    }
    setDeleteTarget(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.nome.trim()) return;

    const payload = {
      nome: form.nome.trim(),
      email: form.email.trim(),
      telefone: form.telefone.trim(),
    };

    if (editingId) {
      const atualizado = await updateContato(editingId, payload);
      setContatos((prev) =>
        prev.map((contato) => (contato.id === editingId ? atualizado : contato))
      );
    } else {
      const novo = await createContato(payload);
      setContatos((prev) => [...prev, novo]);
    }
    resetForm();
  }

  if (carregando) {
    return (
      <PageStack>
        <Card title="Contatos" subtitle="Carregando os clientes do escritório…">
          <PageSkeleton cards={3} />
        </Card>
      </PageStack>
    );
  }

  if (erroCarregar) {
    return (
      <PageStack>
        <Card title="Contatos" subtitle="Não deu para abrir a lista">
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
        title="Contatos"
        subtitle="Clientes do escritório — nome, e-mail e telefone"
        action={
          <Button onClick={() => setShowForm(true)}>
            <Plus size={ICONE.md} />
            Criar
          </Button>
        }
      />

      <Modal
        open={showForm}
        onClose={() => setShowConfirmCancel(true)}
        title={editingId ? "Editar Contato" : "Novo Contato"}
        subtitle="Nome é obrigatório; e-mail e telefone são opcionais"
      >
        <Form onSubmit={handleSubmit}>
          <Input
            label="Nome *"
            icon={User}
            placeholder="Nome do cliente ou empresa"
            value={form.nome}
            onChange={(e) => updateField("nome", e.target.value)}
            required
          />

          <Input
            label="E-mail (opcional)"
            icon={Mail}
            type="email"
            placeholder="cliente@email.com"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
          />

          <Input
            label="Telefone (opcional)"
            icon={Phone}
            type="tel"
            placeholder="(00) 00000-0000"
            value={form.telefone}
            onChange={(e) => updateField("telefone", e.target.value)}
          />

          <FormActions>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowConfirmCancel(true)}
            >
              Cancelar
            </Button>
            <Button type="submit">Salvar contato</Button>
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
            ? `Tem certeza que deseja excluir o contato "${deleteTarget.nome}"?`
            : ""
        }
        confirmLabel="Sim, excluir"
        cancelLabel="Voltar"
        confirmVariant="perigo"
        onConfirm={() => deleteTarget && handleDelete(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />

      {contatos.length === 0 && (
        <EmptyState>Nenhum contato cadastrado. Use o botão "Criar" para adicionar o primeiro cliente.</EmptyState>
      )}

      {contatos.length > 0 && (
        <ContatosGrid>
          {contatos.map((contato) => (
            <Card
              key={contato.id}
              title={
                <span>
                  <Iniciais>{iniciaisDe(contato.nome)}</Iniciais>
                  {contato.nome}
                </span>
              }
              action={
                <CardActions>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleEdit(contato)}
                    aria-label={`Editar ${contato.nome}`}
                  >
                    <Pencil size={ICONE.sm} />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setDeleteTarget(contato)}
                    aria-label={`Excluir ${contato.nome}`}
                  >
                    <Trash2 size={ICONE.sm} />
                  </Button>
                </CardActions>
              }
            >
              <MetaList>
                {contato.email && (
                  <MetaItem>
                    <Mail size={ICONE.xs} />
                    {contato.email}
                  </MetaItem>
                )}
                {contato.telefone && (
                  <MetaItem>
                    <Phone size={ICONE.xs} />
                    {contato.telefone}
                  </MetaItem>
                )}
                {!contato.email && !contato.telefone && (
                  <MetaItem>Sem e-mail e sem telefone cadastrados.</MetaItem>
                )}
              </MetaList>
            </Card>
          ))}
        </ContatosGrid>
      )}
    </PageStack>
  );
}
