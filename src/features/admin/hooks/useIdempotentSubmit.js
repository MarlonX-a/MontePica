import { useRef, useState } from "react";
import { randomUUID } from "expo-crypto";
import {
  getFinanceApiError,
  isUncertainResult,
} from "@/features/admin/api/financeAdminApi";

// Sends a write with an Idempotency-Key. If the result is uncertain (no response or 5xx),
// retrying the same payload reuses the key, so the server cannot record it twice.
export default function useIdempotentSubmit(send) {
  const [busy, setBusy] = useState(false);
  const pending = useRef(null);
  const lock = useRef(false);

  async function submit(payload) {
    if (lock.current) return { ok: false };
    const fingerprint = JSON.stringify(payload);
    if (pending.current?.fingerprint !== fingerprint)
      pending.current = { fingerprint, key: randomUUID() };
    lock.current = true;
    setBusy(true);
    try {
      const result = await send(payload, pending.current.key);
      pending.current = null;
      return { ok: true, result };
    } catch (error) {
      const uncertain = isUncertainResult(error);
      if (!uncertain) pending.current = null;
      const hint = uncertain
        ? " Si vuelves a intentarlo no se registrará dos veces."
        : "";
      return { ok: false, error: `${getFinanceApiError(error)}${hint}` };
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return { busy, submit };
}
