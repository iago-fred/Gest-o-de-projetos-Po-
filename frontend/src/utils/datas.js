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
