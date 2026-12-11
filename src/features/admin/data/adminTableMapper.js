export function mapAdminTable(table) {
  return {
    id: table.id,
    code: table.code,
    active: table.active,
    openVisitId: table.openVisitId ?? null,
  };
}

export function validateTableCode(value) {
  const code = value.trim();
  if (!code || code.length > 40) {
    return "El código de mesa debe tener entre 1 y 40 caracteres.";
  }
  return "";
}
