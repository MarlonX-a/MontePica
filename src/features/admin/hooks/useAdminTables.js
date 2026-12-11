import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createAdminTable,
  getAdminFloor,
  getAdminTable,
  getAllAdminTables,
  getTablesApiError,
  updateAdminTable,
} from '@/features/admin/api/tablesAdminApi';
import {
  mapAdminTable,
  validateTableCode,
} from '@/features/admin/data/adminTableMapper';
import { mergeFloorIntoTables } from '@/features/admin/data/tableFloorMapper';
import useLivePolling from '@/shared/hooks/useLivePolling';

function prepareTableSave(values, table) {
  const validation = validateTableCode(values.code);
  if (validation) return { error: validation };
  if (!table) return { mode: 'create', code: values.code.trim() };

  const active = values.status === 'Activa';
  const changes = {};
  if (values.code.trim() !== table.code) changes.code = values.code.trim();
  if (active !== table.active) changes.active = active;
  if (!active && table.openVisitId) {
    return { error: 'No se puede desactivar una mesa ocupada.' };
  }
  return Object.keys(changes).length
    ? { mode: 'update', changes }
    : { unchanged: true };
}

async function loadLiveTables(signal) {
  const [tables, floor] = await Promise.all([
    getAllAdminTables(signal),
    getAdminFloor(signal),
  ]);
  return {
    tables: mergeFloorIntoTables(tables.map(mapAdminTable), floor),
    isLive: floor !== null,
  };
}

export default function useAdminTables(canRead, canManage) {
  const [tables, setTables] = useState([]);
  const [isLive, setIsLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState('all');
  const [editor, setEditor] = useState(null);
  const mounted = useRef(false);
  const request = useRef(null);
  const saving = useRef(false);
  const hasLoaded = useRef(false);

  // `silent` refreshes come from polling: they keep the current list on screen and only
  // replace it when the new one arrives.
  const reload = useCallback(
    async ({ silent = false } = {}) => {
      if (!canRead) {
        setError('Tu cuenta no tiene permiso para consultar mesas.');
        setLoading(false);
        return false;
      }
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      if (!silent) setLoading(true);
      try {
        const result = await loadLiveTables(controller.signal);
        if (!mounted.current || controller.signal.aborted) return false;
        hasLoaded.current = true;
        setTables(result.tables);
        setIsLive(result.isLive);
        setError('');
        return true;
      } catch (requestError) {
        if (!mounted.current || controller.signal.aborted) return false;
        // A failed background refresh keeps the last list; the next tick retries.
        if (!silent || !hasLoaded.current)
          setError(getTablesApiError(requestError));
        return false;
      } finally {
        if (mounted.current && !controller.signal.aborted) setLoading(false);
      }
    },
    [canRead],
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      request.current?.abort();
    };
  }, []);

  const poll = useCallback(() => reload({ silent: true }), [reload]);
  useLivePolling(poll);

  async function openEdit(table) {
    if (!canManage) return;
    setEditor({ mode: 'edit', table: null, loading: true, error: '' });
    try {
      const latest = mapAdminTable(await getAdminTable(table.id));
      if (mounted.current)
        setEditor({ mode: 'edit', table: latest, loading: false, error: '' });
    } catch (requestError) {
      if (mounted.current)
        setEditor({
          mode: 'edit',
          table: null,
          loading: false,
          error: getTablesApiError(requestError),
          retryId: table.id,
        });
    }
  }

  async function saveTable(values) {
    if (saving.current) return undefined;
    if (!canManage) return 'Tu cuenta no tiene permiso para gestionar mesas.';
    if (editor?.mode === 'edit' && !editor.table) return undefined;
    const prepared = prepareTableSave(values, editor?.table);
    if (prepared.error) return prepared.error;
    if (prepared.unchanged) {
      setEditor(null);
      return undefined;
    }
    saving.current = true;
    try {
      const saved =
        prepared.mode === 'update'
          ? await updateAdminTable(editor.table.id, prepared.changes)
          : await createAdminTable(prepared.code);
      if (!mounted.current) return undefined;
      setEditor(null);
      setFilter('all');
      setNotice(
        `Mesa ${saved.code} ${prepared.mode === 'update' ? 'actualizada' : 'creada'}.`,
      );
      await reload({ silent: true });
    } catch (requestError) {
      if (mounted.current) return getTablesApiError(requestError);
    } finally {
      saving.current = false;
    }
    return undefined;
  }

  return {
    tables,
    isLive,
    loading,
    error,
    notice,
    clearNotice: () => setNotice(''),
    filter,
    setFilter,
    canManage,
    editor,
    openCreate: () =>
      setEditor({ mode: 'create', table: null, loading: false, error: '' }),
    openEdit,
    retryEdit: () => editor?.retryId && openEdit({ id: editor.retryId }),
    closeEditor: () => {
      if (!saving.current) setEditor(null);
    },
    saveTable,
    reload,
  };
}
