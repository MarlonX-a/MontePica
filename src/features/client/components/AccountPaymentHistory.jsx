import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import {
  getMyAccount,
  getMyAccounts,
  getMyPayment,
  getMyPayments,
  getMyPaymentReceipt,
} from '@/features/client/api/ordersApi';
import { X } from 'lucide-react-native';
import palette from '@/shared/theme/palette.json';
import { formatMoney } from '@/shared/format/formatMoney';
import { formatDateTime } from '@/shared/format/formatDateTime';

const LIMIT = 20;
const statusLabel = (status) => ({ pendingVerification: 'Pendiente de revisión', confirmed: 'Confirmado', rejected: 'Rechazado' }[status] || status || '—');

function errorMessage(error) {
  const message = error?.response?.data?.message;
  if (Array.isArray(message)) return message.join(' ');
  if (message) return message;
  if (!error?.response) return 'No se pudo conectar. Revisa tu conexión.';
  return 'No se pudo cargar la información.';
}

function toDataUri(blob, mime) {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('Este dispositivo no puede mostrar el comprobante aquí.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('No se pudo leer el archivo del comprobante.'));
    reader.readAsDataURL(blob.type ? blob : new Blob([blob], { type: mime || 'image/jpeg' }));
  });
}

export default function AccountPaymentHistory() {
  const [tab, setTab] = useState('accounts');
  const [accounts, setAccounts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [receipt, setReceipt] = useState('');
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');
  const requestRef = useRef(null);
  const sequence = useRef(0);

  const load = useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const current = ++sequence.current;
    setLoading(true);
    setError('');
    try {
      const result = tab === 'accounts'
        ? await getMyAccounts({ page, limit: LIMIT }, controller.signal)
        : await getMyPayments({ page, limit: LIMIT }, controller.signal);
      if (controller.signal.aborted || current !== sequence.current) return;
      if (tab === 'accounts') setAccounts(result.items || []);
      else setPayments(result.items || []);
      setTotal(result.total || 0);
    } catch (requestError) {
      if (!controller.signal.aborted && current === sequence.current) setError(errorMessage(requestError));
    } finally {
      if (!controller.signal.aborted && current === sequence.current) setLoading(false);
    }
  }, [page, tab]);

  useEffect(() => {
    void load();
    return () => requestRef.current?.abort();
  }, [load]);

  const openDetail = async (item) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const current = ++sequence.current;
    setSelected({ ...item, detailLoading: true });
    setReceipt('');
    setReceiptError('');
    try {
      const detail = tab === 'accounts'
        ? await getMyAccount(item.id, controller.signal)
        : await getMyPayment(item.id, controller.signal);
      if (!controller.signal.aborted && current === sequence.current) setSelected(detail);
    } catch (requestError) {
      if (!controller.signal.aborted && current === sequence.current) {
        setSelected({ ...item, detailLoading: false, detailError: errorMessage(requestError) });
      }
    }
  };

  const closeDetail = () => {
    requestRef.current?.abort();
    setSelected(null);
    setReceipt('');
    setReceiptError('');
  };

  const viewReceipt = async () => {
    if (!selected) return;
    const controller = new AbortController();
    requestRef.current?.abort();
    requestRef.current = controller;
    setReceiptLoading(true);
    setReceiptError('');
    try {
      const result = await getMyPaymentReceipt(selected.id, controller.signal);
      const dataUri = await toDataUri(result.blob, result.mime);
      if (!controller.signal.aborted) setReceipt(dataUri);
    } catch (requestError) {
      if (!controller.signal.aborted) setReceiptError(errorMessage(requestError));
    } finally {
      if (!controller.signal.aborted) setReceiptLoading(false);
    }
  };

  const selectTab = (value) => {
    requestRef.current?.abort();
    setSelected(null);
    setTab(value);
    setPage(1);
  };
  const items = tab === 'accounts' ? accounts : payments;

  return <View className="mt-4 rounded-2xl bg-mp-sand p-4">
    <Text className="mb-3 text-sm font-bold text-mp-forest">Cuentas y pagos</Text>
    <View className="mb-3 flex-row gap-2">
      {['accounts', 'payments'].map((value) => <Pressable key={value} onPress={() => selectTab(value)} accessibilityRole="tab" accessibilityState={{ selected: tab === value }} className={`min-h-[44px] justify-center rounded-full px-4 ${tab === value ? 'bg-mp-forest' : 'border border-mp-line bg-white'}`}><Text className={`text-xs ${tab === value ? 'text-white' : 'text-mp-muted'}`}>{value === 'accounts' ? 'Mis cuentas' : 'Mis pagos'}</Text></Pressable>)}
    </View>
    {loading ? <ActivityIndicator color={palette.green} /> : null}
    {error ? <><Text accessibilityRole="alert" className="text-xs text-mp-red">{error}</Text><Pressable accessibilityRole="button" accessibilityLabel="Reintentar" className="min-h-[44px] justify-center" onPress={() => void load()}><Text className="text-xs font-bold text-mp-green">Reintentar</Text></Pressable></> : null}
    {!loading && !error && items.map((item) => <Pressable accessibilityRole="button" key={item.id} onPress={() => void openDetail(item)} className="mb-2 rounded-xl border border-mp-line bg-white p-3">
      {tab === 'accounts' ? <>
        <Text className="text-xs font-bold text-mp-forest">{item.modality === 'local' ? 'Salón' : 'Domicilio'} · {item.status === 'open' ? 'Cuenta abierta' : 'Cuenta cerrada'}</Text>
        <Text className="mt-1 text-xs text-mp-muted">Total {formatMoney(item.totalCents, item.currency)} · Pagado {formatMoney(item.paidCents, item.currency)}</Text>
        <Text className="mt-1 text-xs text-mp-muted">Pendiente {formatMoney(item.pendingCents, item.currency)} · Reembolsado {formatMoney(item.refundedCents, item.currency)}</Text>
      </> : <>
        <Text className="text-xs font-bold text-mp-forest">{item.method === 'cash' ? 'Efectivo' : 'Transferencia'} · {statusLabel(item.status)}</Text>
        <Text className="mt-1 text-xs text-mp-muted">{formatMoney(item.amountCents, item.currency)} · {formatDateTime(item.createdAt)}</Text>
        {item.rejectionReason ? <Text className="mt-1 text-xs text-mp-red">Motivo: {item.rejectionReason}</Text> : null}
      </>}
    </Pressable>)}
    {!loading && !error && !items.length ? <Text className="py-2 text-xs text-mp-muted">Todavía no hay registros.</Text> : null}
    {total > LIMIT ? <View className="mt-2 flex-row justify-between"><Pressable accessibilityRole="button" accessibilityLabel="Página anterior" className="min-h-[44px] justify-center" disabled={page <= 1} onPress={() => setPage(page - 1)}><Text className="text-xs font-bold text-mp-green">Anterior</Text></Pressable><Text className="text-xs text-mp-muted">Página {page} de {Math.ceil(total / LIMIT)}</Text><Pressable accessibilityRole="button" accessibilityLabel="Página siguiente" className="min-h-[44px] justify-center" disabled={page * LIMIT >= total} onPress={() => setPage(page + 1)}><Text className="text-xs font-bold text-mp-green">Siguiente</Text></Pressable></View> : null}
    <Modal visible={Boolean(selected)} transparent animationType="slide" onRequestClose={closeDetail}>
      <View className="flex-1 justify-end bg-black/40"><View className="max-h-[85%] rounded-t-3xl bg-mp-cream p-5">
        <View className="mb-3 flex-row justify-between"><Text className="text-base font-bold text-mp-forest">Detalle de {tab === 'accounts' ? 'cuenta' : 'pago'}</Text><Pressable accessibilityRole="button" accessibilityLabel="Cerrar detalle" onPress={closeDetail} className="h-11 w-11 items-center justify-center"><X size={24} color={palette.green} /></Pressable></View>
        {selected?.detailLoading || receiptLoading ? <ActivityIndicator color={palette.green} /> : null}
        {selected && !selected.detailLoading ? <ScrollView>
          {selected.detailError ? <Text accessibilityRole="alert" className="text-xs text-mp-red">{selected.detailError}</Text> : tab === 'accounts' ? <>
            <Text className="text-xs leading-5 text-mp-ink">{selected.modality === 'local' ? 'Salón' : 'Domicilio'} · {selected.status === 'open' ? 'Abierta' : 'Cerrada'}{`\n`}Total: {formatMoney(selected.totalCents, selected.currency)}{`\n`}Pagado: {formatMoney(selected.paidCents, selected.currency)}{`\n`}Pendiente: {formatMoney(selected.pendingCents, selected.currency)}{`\n`}Reembolso pendiente: {formatMoney(selected.refundPendingCents, selected.currency)}{`\n`}Reembolsado: {formatMoney(selected.refundedCents, selected.currency)}</Text>
            {selected.items?.map((line) => <Text key={line.id} className="mt-2 text-xs text-mp-ink">{line.quantity} x {line.productName} · {formatMoney(line.subtotalCents, selected.currency)}</Text>)}
            {selected.pendingSettlement ? <Text className="mt-3 text-xs text-mp-muted">Liquidación pendiente: {formatMoney(selected.pendingSettlement.totalCents, selected.currency)}</Text> : null}
          </> : <>
            <Text className="text-xs leading-5 text-mp-ink">Estado: {statusLabel(selected.status)}{`\n`}Método: {selected.method === 'cash' ? 'Efectivo' : 'Transferencia'}{`\n`}Importe: {formatMoney(selected.amountCents, selected.currency)}{`\n`}Pagado: {formatMoney(selected.paidCents, selected.currency)}{`\n`}Reembolso pendiente: {formatMoney(selected.refundPendingCents, selected.currency)}{`\n`}Reembolsado: {formatMoney(selected.refundedCents, selected.currency)}{`\n`}Fecha: {formatDateTime(selected.createdAt)}</Text>
            {selected.rejectionReason ? <Text className="mt-2 text-xs text-mp-red">Motivo de rechazo: {selected.rejectionReason}</Text> : null}
            {selected.receipt ? <Pressable accessibilityRole="button" accessibilityLabel="Ver comprobante" onPress={() => void viewReceipt()} className="mt-4 min-h-[44px] justify-center rounded-xl bg-mp-green px-3"><Text className="text-center text-xs font-bold text-white">Ver comprobante</Text></Pressable> : null}
            {receiptError ? <Text accessibilityRole="alert" className="mt-2 text-xs text-mp-red">{receiptError}</Text> : null}
            {receipt ? <Image accessibilityLabel="Comprobante de transferencia" source={{ uri: receipt }} resizeMode="contain" className="mt-3 h-72 w-full" /> : null}
          </>}
        </ScrollView> : null}
      </View></View>
    </Modal>
  </View>;
}
