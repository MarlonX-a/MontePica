import { useSyncExternalStore } from "react";
import { getFloor } from "@/features/waiter/api/floorApi";
import {
  countTablesNeedingAttention,
  mapFloorTables,
} from "@/features/waiter/data/floorBoard";
import {
  isCanceledRequest,
  waiterErrorMessage,
} from "@/features/waiter/data/waiterErrors";
import { getSessionSnapshot } from "@/shared/session/sessionStore";

export const FLOOR_UNAVAILABLE =
  "El tablero de mesas aún no está disponible. Inténtalo más tarde.";

const EMPTY = { tables: [], attentionCount: 0, loaded: false, error: "" };
const listeners = new Set();
let state = EMPTY;
let sessionGeneration = null;
let inFlight = null;

function publish(next) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getState = () => state;

// One shared copy of the floor: the tab badge, the board and the comandas read it,
// so a single 5 s poll keeps all of them current.
export function refreshFloor() {
  const generation = getSessionSnapshot().generation;
  if (generation !== sessionGeneration) {
    sessionGeneration = generation;
    inFlight = null;
    publish(EMPTY);
  }
  if (inFlight) return inFlight;
  const request = (async () => {
    try {
      const data = await getFloor();
      if (generation !== sessionGeneration) return;
      const tables = mapFloorTables(data.items || []);
      publish({
        tables,
        attentionCount: countTablesNeedingAttention(tables),
        loaded: true,
        error: "",
      });
    } catch (error) {
      if (generation !== sessionGeneration || isCanceledRequest(error)) return;
      publish({
        ...state,
        loaded: true,
        error: waiterErrorMessage(error, { notFound: FLOOR_UNAVAILABLE }),
      });
    } finally {
      if (inFlight === request) inFlight = null;
    }
  })();
  inFlight = request;
  return request;
}

export default function useFloor() {
  return useSyncExternalStore(subscribe, getState, getState);
}
