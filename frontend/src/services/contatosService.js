// Contatos = clientes do escritório. Persistidos no navegador (localStorage)
// enquanto não existe backend — mesma ideia dos outros services (mock),
// mas com persistência pra não perder o cadastro ao recarregar a página.

const STORAGE_KEY = "poa_contatos";

const SEED = [
  {
    id: "1",
    nome: "Marina Albuquerque",
    email: "marina@albuquerque.arq.br",
    telefone: "(71) 98812-3344",
  },
  {
    id: "2",
    nome: "Condomínio Solar das Águas",
    email: "sindico@solardasaguas.com.br",
    telefone: "(71) 3345-8890",
  },
  {
    id: "3",
    nome: "Rafael Nogueira",
    email: "",
    telefone: "(71) 99123-7788",
  },
];

function carregar() {
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    if (salvo) return JSON.parse(salvo);
  } catch {
    // localStorage indisponível ou conteúdo inválido: cai no seed
  }
  return SEED.map((contato) => ({ ...contato }));
}

function salvar(lista) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
  } catch {
    // sem persistência disponível: mantém só em memória
  }
}

let contatos = carregar();

export async function listContatos() {
  return contatos.map((contato) => ({ ...contato }));
}

export async function createContato(data) {
  const novo = {
    id: String(Date.now()),
    nome: data.nome.trim(),
    email: (data.email || "").trim(),
    telefone: (data.telefone || "").trim(),
  };
  contatos = [...contatos, novo];
  salvar(contatos);
  return { ...novo };
}

export async function updateContato(id, data) {
  let atualizado = null;
  contatos = contatos.map((contato) => {
    if (contato.id !== id) return contato;
    atualizado = {
      ...contato,
      nome: data.nome.trim(),
      email: (data.email || "").trim(),
      telefone: (data.telefone || "").trim(),
    };
    return atualizado;
  });
  salvar(contatos);
  return atualizado ? { ...atualizado } : null;
}

export async function deleteContato(id) {
  contatos = contatos.filter((contato) => contato.id !== id);
  salvar(contatos);
}
