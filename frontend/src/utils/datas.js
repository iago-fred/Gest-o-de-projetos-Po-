// Utilitários de data (ISO yyyy-mm-dd) usados pelo kanban de projetos.

export function paraISO(data) {
  const dia = String(data.getDate()).padStart(2, "0");
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  return `${data.getFullYear()}-${mes}-${dia}`;
}

export function hojeISO() {
  return paraISO(new Date());
}

export function somarDias(iso, dias) {
  if (!iso) return "";
  const data = new Date(`${iso}T12:00:00`);
  data.setDate(data.getDate() + dias);
  return paraISO(data);
}

export function formatarData(iso) {
  if (!iso) return "—";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

export function diferencaEmDias(isoA, isoB) {
  if (!isoA || !isoB) return 0;
  const a = new Date(`${isoA}T12:00:00`);
  const b = new Date(`${isoB}T12:00:00`);
  return Math.round((a - b) / 86400000);
}

export function prazoVencido(iso) {
  return Boolean(iso) && iso < hojeISO();
}

// ---------------------------------------------------------------------------
// Prazos por quantidade de dias (corridos ou úteis)
// ---------------------------------------------------------------------------

export function ehFimDeSemana(iso) {
  if (!iso) return false;
  const diaDaSemana = new Date(`${iso}T12:00:00`).getDay();
  return diaDaSemana === 0 || diaDaSemana === 6;
}

export function proximoDiaUtil(iso) {
  let cursor = iso;
  let seguranca = 0;
  while (cursor && ehFimDeSemana(cursor) && seguranca < 14) {
    cursor = somarDias(cursor, 1);
    seguranca += 1;
  }
  return cursor;
}

// Fim de um bloco de `quantidade` dias úteis começando em `inicio`.
// Se o início cair no fim de semana, começa na segunda seguinte.
export function fimDeBlocoUtil(inicio, quantidade) {
  let cursor = proximoDiaUtil(inicio);
  let restantes = Math.max(1, Number(quantidade) || 1) - 1;
  while (restantes > 0) {
    cursor = proximoDiaUtil(somarDias(cursor, 1));
    restantes -= 1;
  }
  return cursor;
}

export function contarDiasUteis(inicio, fim) {
  if (!inicio || !fim || fim < inicio) return 0;
  let cursor = inicio;
  let total = 0;
  let seguranca = 0;
  while (cursor <= fim && seguranca < 4000) {
    if (!ehFimDeSemana(cursor)) total += 1;
    cursor = somarDias(cursor, 1);
    seguranca += 1;
  }
  return total;
}

// Divide um total de dias entre etapas, proporcional aos "pesos" informados.
// Se nenhum peso for preenchido, divide por igual. Sempre pelo menos 1 dia
// por etapa — por isso o total precisa ser >= quantidade de etapas.
export function distribuirDias(total, pesos = []) {
  const quantidadeEtapas = pesos.length;
  if (quantidadeEtapas === 0) return [];
  const totalInteiro = Math.floor(Number(total) || 0);
  if (totalInteiro < quantidadeEtapas) return null;

  const numeros = pesos.map((peso) => Math.max(0, Number(peso) || 0));
  const somaPesos = numeros.reduce((soma, valor) => soma + valor, 0);
  const efetivos = somaPesos > 0 ? numeros : numeros.map(() => 1);
  const somaEfetiva = efetivos.reduce((soma, valor) => soma + valor, 0);

  const ideais = efetivos.map((peso) => (peso / somaEfetiva) * totalInteiro);
  const resultado = ideais.map((valor) => Math.max(1, Math.floor(valor)));
  let diferenca = totalInteiro - resultado.reduce((soma, valor) => soma + valor, 0);

  // Sobra: dá o dia extra para quem tem a maior fração. Falta: tira de quem tem mais dias.
  const ordemSobra = ideais
    .map((valor, indice) => ({ indice, fracao: valor - Math.floor(valor) }))
    .sort((a, b) => b.fracao - a.fracao || b.indice - a.indice);
  let ponteiro = 0;
  while (diferenca > 0) {
    resultado[ordemSobra[ponteiro % ordemSobra.length].indice] += 1;
    diferenca -= 1;
    ponteiro += 1;
  }
  while (diferenca < 0) {
    const candidatos = resultado
      .map((valor, indice) => ({ indice, valor }))
      .filter((item) => item.valor > 1)
      .sort((a, b) => b.valor - a.valor);
    if (candidatos.length === 0) break;
    resultado[candidatos[0].indice] -= 1;
    diferenca += 1;
  }

  return resultado;
}

// Gera {inicio, fim} para cada etapa a partir da data-base e das quantidades.
export function blocosDePrazo(base, quantidades, tipoDia = "corridos") {
  const blocos = [];
  let cursor = base;
  quantidades.forEach((quantidade) => {
    const dias = Math.max(1, Number(quantidade) || 1);
    if (tipoDia === "uteis") {
      const inicio = proximoDiaUtil(cursor);
      const fim = fimDeBlocoUtil(inicio, dias);
      blocos.push({ inicio, fim });
      cursor = somarDias(fim, 1);
      return;
    }
    const inicio = cursor;
    const fim = somarDias(inicio, dias - 1);
    blocos.push({ inicio, fim });
    cursor = somarDias(fim, 1);
  });
  return blocos;
}

// Distribui as etapas para terminar exatamente em `dataFinal`.
// Usa os dias por etapa como proporção; sem eles, divide por igual.
export function prazosAteDataFinal(base, dataFinal, pesos, tipoDia = "corridos") {
  if (!base || !dataFinal || dataFinal < base || pesos.length === 0) return null;
  const total =
    tipoDia === "uteis"
      ? contarDiasUteis(base, dataFinal)
      : diferencaEmDias(dataFinal, base) + 1;
  const quantidades = distribuirDias(total, pesos);
  if (!quantidades) return null;

  const blocos = blocosDePrazo(base, quantidades, tipoDia);
  if (tipoDia === "uteis") {
    // A última etapa fecha no último dia útil até a data escolhida.
    let ultimoDiaUtil = dataFinal;
    let seguranca = 0;
    while (ehFimDeSemana(ultimoDiaUtil) && seguranca < 14) {
      ultimoDiaUtil = somarDias(ultimoDiaUtil, -1);
      seguranca += 1;
    }
    if (blocos.length > 0) blocos[blocos.length - 1].fim = ultimoDiaUtil;
  } else if (blocos.length > 0) {
    blocos[blocos.length - 1].fim = dataFinal;
  }
  return blocos;
}
