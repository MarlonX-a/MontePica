import { useCallback, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';
import {
  getTableAccessError,
  joinTable,
  resolveTableQr,
} from '@/features/client/api/tableAccessApi';
import { validateAlias } from '@/features/client/data/tableParticipation';

const MAX_QR_TOKEN_LENGTH = 128;
const initial = {
  step: 'scan',
  table: null,
  error: '',
  errorStatus: null,
  joining: false,
  uncertain: false,
};

const isUncertain = (error) => !error.response || error.response.status >= 500;

/**
 * Steps: scan (camera) or list (manual) → resolving → name → join.
 * The scanned QR token stays in memory only and is cleared on every reset.
 */
export default function useTableEntry() {
  const [state, setState] = useState(initial);
  const stateRef = useRef(initial);
  const token = useRef('');
  const operation = useRef(null);
  const request = useRef(null);

  const update = useCallback((changes) => {
    stateRef.current = { ...stateRef.current, ...changes };
    setState(stateRef.current);
  }, []);

  const reset = useCallback((step = 'scan') => {
    request.current?.abort();
    request.current = null;
    token.current = '';
    operation.current = null;
    stateRef.current = { ...initial, step };
    setState(stateRef.current);
  }, []);

  const resolveQr = useCallback(
    async (qrToken) => {
      if (stateRef.current.step !== 'scan') return;
      if (
        typeof qrToken !== 'string' ||
        !qrToken.trim() ||
        qrToken.length > MAX_QR_TOKEN_LENGTH
      ) {
        update({
          step: 'scanError',
          error:
            'Este código no es de una mesa. Escanea el QR impreso en tu mesa.',
        });
        return;
      }
      token.current = qrToken;
      update({ step: 'resolving', error: '', errorStatus: null });
      const controller = new AbortController();
      request.current = controller;
      try {
        const table = await resolveTableQr(qrToken, controller.signal);
        if (controller.signal.aborted) return;
        update({ step: 'name', table });
      } catch (error) {
        if (controller.signal.aborted) return;
        token.current = '';
        update({
          step: 'scanError',
          error: getTableAccessError(error),
          errorStatus: error.response?.status ?? null,
        });
      }
    },
    [update],
  );

  // Picking from the list keeps the list on screen; the join form appears under it.
  const chooseTable = useCallback(
    (table) => {
      if (stateRef.current.joining || stateRef.current.uncertain) return;
      token.current = '';
      operation.current = null;
      update({
        table,
        error: '',
        errorStatus: null,
        uncertain: false,
      });
    },
    [update],
  );

  // A retry after an uncertain answer reuses the same key and alias so the API can deduplicate it.
  const join = useCallback(
    async (aliasInput) => {
      const current = stateRef.current;
      if (
        !['name', 'list'].includes(current.step) ||
        current.joining ||
        !current.table
      )
        return null;
      if (!operation.current) {
        const { alias, error } = validateAlias(aliasInput);
        if (error) {
          update({ error, errorStatus: null });
          return null;
        }
        operation.current = {
          key: `table-join-${Crypto.randomUUID()}`,
          body: token.current
            ? { alias, qrToken: token.current }
            : { alias, tableId: current.table.tableId },
        };
      }
      update({ joining: true, error: '', errorStatus: null });
      try {
        const participant = await joinTable(
          operation.current.body,
          operation.current.key,
        );
        operation.current = null;
        token.current = '';
        update({ joining: false, uncertain: false });
        return {
          ...participant,
          tableCode: participant.tableCode || current.table.tableCode,
        };
      } catch (error) {
        const uncertain = isUncertain(error);
        if (!uncertain) operation.current = null;
        update({
          joining: false,
          uncertain,
          error: uncertain
            ? 'No pudimos confirmar tu solicitud. Reintenta: no se duplicará.'
            : getTableAccessError(error),
          errorStatus: error.response?.status ?? null,
        });
        return null;
      }
    },
    [update],
  );

  return {
    ...state,
    resolveQr,
    chooseTable,
    join,
    openList: () => reset('list'),
    scanAgain: () => reset('scan'),
    reset,
  };
}
