import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { getMyPaymentReceipt } from '@/features/client/api/ordersApi';
import palette from '@/shared/theme/palette.json';
import { formatMoney } from '@/shared/format/formatMoney';
import { formatDateTime } from '@/shared/format/formatDateTime';

const STATUS_LABELS = { pendingVerification: 'Pendiente de revisión', confirmed: 'Confirmado', rejected: 'Rechazado' };

function errorMessage(error) {
  const message = error?.response?.data?.message;
  if (Array.isArray(message)) return message.join(' ');
  if (message) return message;
  if (!error?.response) return 'No se pudo conectar. Revisa tu conexión.';
  return 'No se pudo cargar el comprobante.';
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

function PaymentRow({ payment }) {
  const [receipt, setReceipt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(null);

  const viewReceipt = async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    try {
      const result = await getMyPaymentReceipt(payment.id, controller.signal);
      const dataUri = await toDataUri(result.blob, result.mime);
      if (!controller.signal.aborted) setReceipt(dataUri);
    } catch (requestError) {
      if (!controller.signal.aborted) setError(errorMessage(requestError));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  return (
    <View className="mt-2 rounded-xl border border-mp-line bg-white p-3">
      <View className="flex-row justify-between">
        <Text className="text-xs font-bold text-mp-forest">{payment.method === 'cash' ? 'Efectivo' : 'Transferencia'} · {STATUS_LABELS[payment.status] || payment.status}</Text>
        <Text className="text-xs font-bold text-mp-green">{formatMoney(payment.amountCents, payment.currency)}</Text>
      </View>
      <Text className="mt-1 text-xs text-mp-muted">{formatDateTime(payment.createdAt)}</Text>
      {payment.rejectionReason ? <Text className="mt-1 text-xs text-mp-red">Motivo de rechazo: {payment.rejectionReason}</Text> : null}
      {payment.receipt && !receipt ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Ver comprobante" disabled={loading} onPress={() => void viewReceipt()} className="mt-1 min-h-[44px] justify-center self-start">
          {loading ? <ActivityIndicator color={palette.green} /> : <Text className="text-xs font-bold text-mp-green">Ver comprobante</Text>}
        </Pressable>
      ) : null}
      {error ? <Text accessibilityRole="alert" className="mt-1 text-xs text-mp-red">{error}</Text> : null}
      {receipt ? <Image accessibilityLabel="Comprobante de transferencia" source={{ uri: receipt }} resizeMode="contain" className="mt-2 h-72 w-full" /> : null}
    </View>
  );
}

export default function OrderPayments({ account, payments }) {
  if (!account) return null;
  return (
    <View className="mt-3">
      <Text className="text-sm font-bold text-mp-forest">Pagos de la cuenta</Text>
      <Text className="mt-1 text-xs leading-5 text-mp-muted">
        Total {formatMoney(account.totalCents, account.currency)} · Pagado {formatMoney(account.paidCents, account.currency)} · Pendiente {formatMoney(account.pendingCents, account.currency)}
      </Text>
      {payments.length ? payments.map((payment) => <PaymentRow key={payment.id} payment={payment} />) : <Text className="mt-2 text-xs text-mp-muted">Aún no hay pagos registrados.</Text>}
    </View>
  );
}
