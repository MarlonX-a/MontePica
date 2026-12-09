import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Chips } from '@/features/admin/components/AdminUI';
import { getOperationsAdminError, listOperatingDays } from '@/features/admin/api/operationsAdminApi';
import { Section } from '@/features/admin/components/operations/OperationsParts';
import { formatBusinessDate } from '@/features/admin/data/formatBusinessDate';

const filters = [{ value: 'open', label: 'Abiertas' }, { value: 'closed', label: 'Cerradas' }, { value: 'all', label: 'Todas' }];

export default function OperatingDaysList({ onSelectDay, disabled, selectedDay, current }) {
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    listOperatingDays({ page, limit: 20, ...(status === 'all' ? {} : { status }) }, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(data.total / 20));
        if (page > lastPage) setPage(lastPage);
        else setResult(data);
      })
      .catch((err) => { if (!controller.signal.aborted) setError(getOperationsAdminError(err)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, status, revision, selectedDay?.status, current?.operatingDay?.id]);

  return <Section title="Jornadas e historial">
    <Chips items={filters} value={status} onChange={(value) => { setPage(1); setStatus(value); }} />
    <Button disabled={loading} onPress={refresh}>Actualizar jornadas</Button>
    {loading ? <Text className="mt-3 text-xs text-mp-muted">Cargando jornadas…</Text> : null}
    {error ? <Text accessibilityRole="alert" className="mt-3 text-xs text-mp-red">{error}</Text> : null}
    {!loading && !error && !result?.items?.length ? <Text className="mt-3 text-xs text-mp-muted">No hay jornadas en este filtro.</Text> : null}
    {!loading && !error ? result?.items?.map((day) => <Pressable key={day.id} accessibilityRole="button" disabled={disabled} onPress={() => onSelectDay(day.id)} className="mt-2 min-h-11 justify-center rounded-xl bg-white p-3">
      <Text className="text-xs font-bold text-mp-forest">{formatBusinessDate(day.businessDate, 'Sin fecha')} · {day.status === 'open' ? 'Abierta' : 'Cerrada'}</Text>
      <Text className="mt-1 text-xs text-mp-muted">Ver detalle y cierre</Text>
    </Pressable>) : null}
    <View className="mt-3 flex-row gap-2"><Button disabled={loading || page <= 1} onPress={() => setPage(page - 1)}>Anterior</Button><Button disabled={loading || page * 20 >= (result?.total || 0)} onPress={() => setPage(page + 1)}>Siguiente</Button></View>
    <Text className="mt-2 text-center text-xs text-mp-muted">Página {page} · {result?.total || 0} jornadas</Text>
  </Section>;
}
