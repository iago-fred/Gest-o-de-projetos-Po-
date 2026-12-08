import { createContext, useContext, useEffect, useState } from "react";
import { login as loginRequest, me as meRequest } from "../services/api";

const STORAGE_KEY = "poa_auth";

const ROLE_LABELS = {
  gestor: "Gestor",
  socio: "Sócio",
  colaborador: "Colaborador",
};

const AuthContext = createContext(null);

function normalizarUsuario(usuario) {
  return {
    ...usuario,
    // O resto do app compara ids como string (dados antigos do kanban).
    id: String(usuario.id),
    roleLabel: ROLE_LABELS[usuario.role] || usuario.role,
  };
}

function lerSessao() {
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    if (!salvo) return null;
    const sessao = JSON.parse(salvo);
    if (!sessao?.token || !sessao?.user) return null;
    return { token: sessao.token, user: normalizarUsuario(sessao.user) };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(lerSessao);

  // Confere o token salvo em segundo plano: se expirou/foi revogado, desloga.
  useEffect(() => {
    if (!sessao?.token) return undefined;
    let ativo = true;
    meRequest(sessao.token)
      .then((usuario) => {
        if (!ativo) return;
        setSessao((atual) =>
          atual ? { ...atual, user: normalizarUsuario(usuario) } : atual
        );
      })
      .catch((erro) => {
        if (ativo && erro?.status === 401) {
          setSessao(null);
          localStorage.removeItem(STORAGE_KEY);
        }
      });
    return () => {
      ativo = false;
    };
  }, [sessao?.token]);

  // Valida as credenciais sem abrir a sessão (permite animar a entrada antes).
  async function validarLogin(usuario, password) {
    try {
      const dados = await loginRequest(usuario.trim(), password);
      const usuarioLogado = normalizarUsuario(await meRequest(dados.access_token));
      return {
        ok: true,
        sessao: { token: dados.access_token, user: usuarioLogado },
      };
    } catch (erro) {
      return {
        ok: false,
        error:
          erro?.status === 401
            ? "Usuário ou senha inválidos."
            : erro?.message || "Não foi possível entrar. Tente novamente.",
      };
    }
  }

  function iniciarSessao(nova) {
    setSessao(nova);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nova));
  }

  async function login(usuario, password) {
    const resultado = await validarLogin(usuario, password);
    if (resultado.ok) iniciarSessao(resultado.sessao);
    return { ok: resultado.ok, error: resultado.error };
  }

  function logout() {
    setSessao(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <AuthContext.Provider
      value={{
        user: sessao?.user || null,
        token: sessao?.token || null,
        login,
        validarLogin,
        iniciarSessao,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
