import { useEffect, useState } from "react";
import styled from "styled-components";
import { AtSign, Lock, Mail, Pencil, Phone, Plus, Shield, Trash2, User } from "lucide-react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ConfirmModal from "../components/ui/ConfirmModal";
import Input from "../components/ui/Input";
import Modal from "../components/ui/Modal";
import { ErrorState, PageSkeleton } from "../components/ui/Feedback";
import { mensagemDeErro } from "../utils/erros";
import { ICONE } from "../styles/designTokens";
import { useAuth } from "../context/AuthContext";
import {
  createUsuario,
  deleteUsuario,
  listUsuarios,
  updateUsuario,
} from "../services/usuariosService";

const NIVEIS = [
  { value: "colaborador", label: "Colaborador" },
  { value: "socio", label: "Sócio" },
  { value: "gestor", label: "Gestor" },
];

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

const ErrorText = styled.p`
  font-size: 0.84rem;
  color: var(--danger);
  background-color: var(--danger-soft);
  padding: 8px 12px;
  border-radius: 8px;
`;

const SelectField = styled.label`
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

const FormActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 6px;
`;

const UsersGrid = styled.div`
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

const NivelBadge = styled.span`
  display: inline-block;
  width: fit-content;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  background-color: var(--accent-soft);
  color: var(--tinta);
`;

const INITIAL_FORM = {
  nome: "",
  username: "",
  senha: "",
  email: "",
  telefone: "",
  nivel: "colaborador",
};

export default function UsuariosPage() {
  const { user: usuarioLogado, logout } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [erro, setErro] = useState("");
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
    listUsuarios()
      .then((lista) => {
        if (ativo) setUsuarios(lista);
      })
      .catch((falha) => {
        if (ativo) setErroCarregar(mensagemDeErro(falha, "Não foi possível carregar os usuários."));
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
    setErro("");
    setForm(INITIAL_FORM);
  }

  function handleEdit(usuario) {
    setErro("");
    setEditingId(usuario.id);
    setForm({
      nome: usuario.nome,
      username: usuario.username,
      senha: "",
      email: usuario.email || "",
      telefone: usuario.telefone || "",
      nivel: usuario.nivel,
    });
    setShowForm(true);
  }

  async function handleDelete(id) {
    await deleteUsuario(id);
    setUsuarios((prev) => prev.filter((u) => u.id !== id));
    if (editingId === id) {
      resetForm();
    }
    setDeleteTarget(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");

    if (!form.nome.trim() || !form.username.trim() || !form.email.trim() || !form.nivel) {
      setErro("Preencha nome, usuário, e-mail e nível.");
      return;
    }
    if (!editingId && !form.senha) {
      setErro("Informe a senha do novo usuário.");
      return;
    }
    if (form.senha && form.senha.length < 8) {
      setErro("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    const trocouPropriaSenha = Boolean(
      editingId && String(editingId) === String(usuarioLogado?.id) && form.senha
    );

    const payload = {
      nome: form.nome.trim(),
      username: form.username.trim(),
      senha: form.senha,
      email: form.email.trim(),
      telefone: form.telefone.trim(),
      nivel: form.nivel,
    };

    try {
      if (editingId) {
        const atualizado = await updateUsuario(editingId, payload);
        setUsuarios((prev) => prev.map((u) => (u.id === editingId ? atualizado : u)));
      } else {
        const novo = await createUsuario(payload);
        setUsuarios((prev) => [...prev, novo]);
      }
    } catch (falha) {
      setErro(falha?.message || "Não foi possível salvar o usuário.");
      return;
    }

    resetForm();
    // Trocar a própria senha invalida o token atual: volta para o login.
    if (trocouPropriaSenha) logout();
  };

  function getNivelLabel(nivel) {
    return NIVEIS.find((n) => n.value === nivel)?.label || nivel;
  }

  if (carregando) {
    return (
      <PageStack>
        <Card title="Usuários" subtitle="Carregando a equipe do escritório…">
          <PageSkeleton cards={3} />
        </Card>
      </PageStack>
    );
  }

  if (erroCarregar) {
    return (
      <PageStack>
        <Card title="Usuários" subtitle="Não deu para abrir a lista">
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
        title="Usuários"
        subtitle="Gerenciamento de gestores, sócios e colaboradores"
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
        title={editingId ? "Editar Usuário" : "Novo Usuário"}
        subtitle="E-mail é o login; senha é obrigatória no cadastro"
      >
        <Form onSubmit={handleSubmit}>
          {erro && <ErrorText role="alert">{erro}</ErrorText>}

          <Input
            label="Nome *"
            icon={User}
            placeholder="Nome completo"
            value={form.nome}
            onChange={(e) => updateField("nome", e.target.value)}
            required
          />

          <Input
            label="Username *"
            icon={AtSign}
            placeholder="nome.usuario"
            value={form.username}
            onChange={(e) => updateField("username", e.target.value)}
            required
          />

          <Input
            label={editingId ? "Senha (deixe em branco para manter)" : "Senha *"}
            icon={Lock}
            type="password"
            placeholder="••••••"
            value={form.senha}
            onChange={(e) => updateField("senha", e.target.value)}
            required={!editingId}
          />

          <Input
            label="E-mail *"
            icon={Mail}
            type="email"
            placeholder="usuario@poa.com"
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

          <SelectField>
            Nível *
            <SelectWrap>
              <Shield size={ICONE.sm} />
              <select
                value={form.nivel}
                onChange={(e) => updateField("nivel", e.target.value)}
                required
              >
                {NIVEIS.map((n) => (
                  <option key={n.value} value={n.value}>
                    {n.label}
                  </option>
                ))}
              </select>
            </SelectWrap>
          </SelectField>

          <FormActions>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowConfirmCancel(true)}
            >
              Cancelar
            </Button>
            <Button type="submit">Salvar usuário</Button>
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
            ? `Tem certeza que deseja excluir o usuário "${deleteTarget.nome}"?`
            : ""
        }
        confirmLabel="Sim, excluir"
        cancelLabel="Voltar"
        confirmVariant="perigo"
        onConfirm={() => deleteTarget && handleDelete(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />

      {usuarios.length > 0 && (
        <UsersGrid>
          {usuarios.map((usuario) => (
            <Card
              key={usuario.id}
              title={
                <span>
                  <Iniciais>{iniciaisDe(usuario.nome)}</Iniciais>
                  {usuario.nome}
                </span>
              }
              subtitle={`@${usuario.username}`}
              action={
                <CardActions>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleEdit(usuario)}
                    aria-label={`Editar ${usuario.nome}`}
                  >
                    <Pencil size={ICONE.sm} />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setDeleteTarget(usuario)}
                    aria-label={`Excluir ${usuario.nome}`}
                  >
                    <Trash2 size={ICONE.sm} />
                  </Button>
                </CardActions>
              }
            >
              <NivelBadge>{getNivelLabel(usuario.nivel)}</NivelBadge>
              <MetaList>
                {usuario.email && (
                  <MetaItem>
                    <Mail size={ICONE.xs} />
                    {usuario.email}
                  </MetaItem>
                )}
                {usuario.telefone && (
                  <MetaItem>
                    <Phone size={ICONE.xs} />
                    {usuario.telefone}
                  </MetaItem>
                )}
              </MetaList>
            </Card>
          ))}
        </UsersGrid>
      )}
    </PageStack>
  );
}
