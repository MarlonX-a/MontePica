const GENERIC_MESSAGE = "No se pudo completar la acción. Inténtalo de nuevo.";

// Raised before sending anything, when fresh data shows the action no longer applies.
export class ActionBlockedError extends Error {
  constructor(message) {
    super(message);
    this.name = "ActionBlockedError";
  }
}

export function waiterErrorMessage(error, { notFound } = {}) {
  if (error instanceof ActionBlockedError) return error.message;
  const status = error?.response?.status;
  // A missing route answers 404 with a raw "Cannot GET …" text; never show it.
  if (status === 404 && notFound) return notFound;
  const message = error?.response?.data?.message;
  if (Array.isArray(message) && message.length) return message.join(" ");
  if (typeof message === "string" && message) return message;
  if (status === 401) return "Tu sesión expiró. Vuelve a iniciar sesión.";
  if (status === 403) return "Tu cuenta no tiene permiso para esta acción.";
  if (status === 409)
    return "La mesa cambió mientras tanto. Revisa los datos actualizados.";
  if (!error?.response)
    return "No se pudo conectar. Revisa la conexión e inténtalo de nuevo.";
  return GENERIC_MESSAGE;
}

export function isUncertainResult(error) {
  if (error instanceof ActionBlockedError) return false;
  const status = error?.response?.status;
  return !status || status === 408 || status >= 500;
}

export function isCanceledRequest(error) {
  return (
    error?.code === "ERR_CANCELED" ||
    error?.name === "CanceledError" ||
    error?.name === "AbortError"
  );
}
