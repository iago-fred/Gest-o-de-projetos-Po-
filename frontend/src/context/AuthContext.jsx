import { createContext, useContext, useState } from "react";

export const TEST_USERS = [
  {
    id: "1",
    name: "Lucas Gestor",
    email: "gestor@poa.com",
    password: "123456",
    role: "gestor",
    roleLabel: "Gestor",
  },
  {
    id: "2",
    name: "Alexandre Sócio",
    email: "socio@poa.com",
    password: "123456",
    role: "socio",
    roleLabel: "Sócio",
  },
  {
    id: "3",
    name: "Gabriela Colaboradora",
    email: "colaborador@poa.com",
    password: "123456",
    role: "colaborador",
    roleLabel: "Colaborador",
  },
];

const STORAGE_KEY = "poa_auth_user";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  function login(email, password) {
    const found = TEST_USERS.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!found) {
      return { ok: false, error: "E-mail ou senha inválidos." };
    }
    const { password: _, ...safeUser } = found;
    setUser(safeUser);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeUser));
    return { ok: true };
  }

  function logout() {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
