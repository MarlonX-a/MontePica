import { useSyncExternalStore } from "react";
import {
  countTablesNeedingAttention,
  mapFloorTables,
} from "@/features/waiter/data/floorBoard";
import {
  isCanceledRequest,
  waiterErrorMessage,
} from "@/features/waiter/data/waiterErrors";
import { loadFloor } from "@/features/waiter/hooks/staffDirectory";
import { getSessionSnapshot } from "@/shared/session/sessionStore";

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
      const data = await loadFloor();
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
        error: waiterErrorMessage(error),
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
