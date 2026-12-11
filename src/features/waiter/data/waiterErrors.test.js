import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ActionBlockedError,
  isCanceledRequest,
  isUncertainResult,
  waiterErrorMessage,
} from "./waiterErrors.js";

test("a blocked action shows its own message and is never uncertain", () => {
  const error = new ActionBlockedError("El pedido ya cambió de estado.");

  assert.equal(waiterErrorMessage(error), "El pedido ya cambió de estado.");
  assert.equal(isUncertainResult(error), false);
});

test("recognizes requests cancelled by navigation or a new session", () => {
  assert.equal(isCanceledRequest({ code: "ERR_CANCELED" }), true);
  assert.equal(isCanceledRequest({ name: "CanceledError" }), true);
  assert.equal(isCanceledRequest({ name: "AbortError" }), true);
  assert.equal(isCanceledRequest(new Error("Network Error")), false);
});

const response = (status, message) => ({
  response: { status, data: message ? { message } : {} },
});

test("uses the message the API sends, joining validation lists", () => {
  assert.equal(
    waiterErrorMessage(response(409, "El pedido ya no está recibido.")),
    "El pedido ya no está recibido.",
  );
  assert.equal(
    waiterErrorMessage(response(400, ["Motivo requerido.", "Monto inválido."])),
    "Motivo requerido. Monto inválido.",
  );
});

test("a missing route shows the feature message instead of the raw route error", () => {
  const message = waiterErrorMessage(response(404, "Cannot GET /admin/floor"), {
    notFound: "El tablero de mesas aún no está disponible.",
  });

  assert.equal(message, "El tablero de mesas aún no está disponible.");
});

test("expired session and missing permission read in plain Spanish", () => {
  assert.equal(
    waiterErrorMessage(response(401)),
    "Tu sesión expiró. Vuelve a iniciar sesión.",
  );
  assert.equal(
    waiterErrorMessage(response(403)),
    "Tu cuenta no tiene permiso para esta acción.",
  );
});

test("a conflict without message asks to review the current data", () => {
  assert.equal(
    waiterErrorMessage(response(409)),
    "La mesa cambió mientras tanto. Revisa los datos actualizados.",
  );
});

test("no response means a connection problem", () => {
  assert.equal(
    waiterErrorMessage(new Error("Network Error")),
    "No se pudo conectar. Revisa la conexión e inténtalo de nuevo.",
  );
});

test("any other failure has a generic retry message", () => {
  assert.equal(
    waiterErrorMessage(response(500)),
    "No se pudo completar la acción. Inténtalo de nuevo.",
  );
});

test("network errors, timeouts and server errors leave the result uncertain", () => {
  assert.equal(isUncertainResult(new Error("Network Error")), true);
  assert.equal(isUncertainResult(response(408)), true);
  assert.equal(isUncertainResult(response(503)), true);
  assert.equal(isUncertainResult(response(409)), false);
  assert.equal(isUncertainResult(response(404)), false);
});
