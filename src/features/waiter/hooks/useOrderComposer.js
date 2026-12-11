import { useCallback, useEffect, useMemo, useState } from "react";
import { randomUUID } from "expo-crypto";
import {
  getFloorTable,
  getStaffOrder,
  getStaffProducts,
} from "@/features/waiter/api/floorApi";
import {
  createTableOrder,
  editStaffOrder,
} from "@/features/waiter/api/tableActionsApi";
import {
  addProductLine,
  buildAddToTablePayload,
  buildOrderEditPayload,
  changeLineQuantity,
  editorLinesFromOrder,
  editorTotalCents,
  editPrimaryAction,
  removeLine,
} from "@/features/waiter/data/orderEditor";
import { mapTableDetail } from "@/features/waiter/data/tableDetail";
import {
  ActionBlockedError,
  isCanceledRequest,
  waiterErrorMessage,
} from "@/features/waiter/data/waiterErrors";
import { FLOOR_UNAVAILABLE } from "@/features/waiter/hooks/useFloor";
import { cancelOrder } from "@/features/waiter/hooks/tableOperations";
import useWaiterActions from "@/features/waiter/hooks/useWaiterActions";

const EDIT_UNAVAILABLE =
  "La edición de pedidos aún no está disponible. Puedes cancelarlo y agregar uno nuevo a la mesa.";
const ADD_UNAVAILABLE = "Agregar pedidos desde la mesa aún no está disponible.";
const noReload = async () => {};

async function loadComposer({ tableId, orderId, signal }) {
  const [products, source] = await Promise.all([
    getStaffProducts(signal),
    orderId ? getStaffOrder(orderId, signal) : getFloorTable(tableId, signal),
  ]);
  if (!orderId) {
    const table = mapTableDetail(source);
    return { products, table, order: null };
  }
  if (source.status !== "submitted") {
    throw new ActionBlockedError(
      "Este pedido ya no se puede editar: la cocina ya lo tomó.",
    );
  }
  return { products, table: null, order: source };
}

// Builds a new order for the table (POST /admin/visits/:id/orders) or edits a received one (PUT /admin/orders/:id).
export default function useOrderComposer({ tableId, orderId }) {
  const isEdit = Boolean(orderId);
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [lines, setLines] = useState([]);
  const [notes, setNotes] = useState("");
  const [participantId, setParticipantId] = useState(null);
  const actions = useWaiterActions(noReload);

  const load = useCallback(
    async (signal) => {
      setLoadError("");
      try {
        const result = await loadComposer({ tableId, orderId, signal });
        const names = new Map(
          result.products.map((product) => [product.id, product.name]),
        );
        setData(result);
        if (result.order) {
          setLines(editorLinesFromOrder(result.order, names));
          setNotes(result.order.notes || "");
        }
        // With a single client at the table there is nothing to choose.
        if (result.table?.approvedParticipants.length === 1)
          setParticipantId(result.table.approvedParticipants[0].id);
      } catch (error) {
        if (!isCanceledRequest(error))
          setLoadError(
            waiterErrorMessage(error, { notFound: FLOOR_UNAVAILABLE }),
          );
      }
    },
    [tableId, orderId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const primaryAction =
    isEdit && data?.order ? editPrimaryAction(data.order, lines, notes) : "add";

  const save = () => {
    if (isEdit) {
      return actions.run("save", async () => {
        const result = buildOrderEditPayload(lines, {
          notes,
          expectedVersion: data.order.version,
        });
        if (result.error) throw new ActionBlockedError(result.error);
        const key = randomUUID();
        return {
          send: () => editStaffOrder(orderId, result.payload, key),
          success: () => "Pedido actualizado.",
          notFound: EDIT_UNAVAILABLE,
        };
      });
    }
    return actions.run("save", async () => {
      const result = buildAddToTablePayload(lines, { participantId, notes });
      if (result.error) throw new ActionBlockedError(result.error);
      const key = randomUUID();
      return {
        send: () => createTableOrder(data.table.visitId, result.payload, key),
        success: () => "Pedido agregado a la mesa.",
        notFound: ADD_UNAVAILABLE,
      };
    });
  };

  const cancel = (reason) =>
    actions.run("cancel", () => cancelOrder({ id: orderId }, reason));

  return {
    isEdit,
    data,
    loadError,
    retryLoad: () => load(),
    lines,
    notes,
    setNotes,
    participantId,
    setParticipantId,
    totalCents: useMemo(() => editorTotalCents(lines), [lines]),
    primaryAction,
    addProduct: (product) =>
      setLines((current) => addProductLine(current, product)),
    changeQuantity: (productId, delta) =>
      setLines((current) => changeLineQuantity(current, productId, delta)),
    remove: (productId) =>
      setLines((current) => removeLine(current, productId)),
    save,
    cancel,
    actions,
  };
}
