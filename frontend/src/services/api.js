// Cliente HTTP da API do Poã.
// Em produção o front é servido em /poa/ e a API em /poa/api (mesma origem).
// Em desenvolvimento, defina VITE_API_URL (ex.: http://127.0.0.1:8090).
const BASE_URL = (
  import.meta.env.VITE_API_URL || `${import.meta.env.BASE_URL}api`
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(path, { method = "GET", token, body, headers } = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body,
  });

  if (!response.ok) {
    let detalhe = "";
    try {
      const data = await response.json();
      if (typeof data?.detail === "string") detalhe = data.detail;
      else if (Array.isArray(data?.detail)) detalhe = data.detail[0]?.msg || "";
    } catch {
      // resposta sem JSON (ex.: 502 do proxy)
    }
    throw new ApiError(detalhe || `Erro ${response.status}`, response.status);
  }

  if (response.status === 204) return null;
  return response.json();
}

export function login(email, password) {
  const form = new URLSearchParams({ username: email, password });
  return request("/auth/login", {
    method: "POST",
    body: form,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
}

export function me(token) {
  return request("/auth/me", { token });
}
