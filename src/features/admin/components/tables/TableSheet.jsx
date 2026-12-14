import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import SheetModal from '@/features/admin/components/SheetModal';
import { Button } from '@/features/admin/components/AdminUI';
import TableQrPanel from '@/features/admin/components/tables/TableQrPanel';
import useTableQr from '@/features/admin/hooks/useTableQr';
import { formatDateTime } from '@/shared/format/formatDateTime';
import { formatMoney } from '@/shared/format/formatMoney';

function TableState({ table }) {
  return (
    <View className="mb-4 rounded-2xl bg-white p-4">
      <Text className="text-base font-semibold text-mp-forest">
        {table.liveLabel}
      </Text>
      {table.attentionText ? (
        <Text className="mt-1 text-sm text-mp-red">{table.attentionText}</Text>
      ) : null}
      {table.totalCents ? (
        <Text className="mt-1 text-sm text-mp-ink">
          Cuenta: {formatMoney(table.totalCents)}
        </Text>
      ) : null}
      {table.openedAt ? (
        <Text className="mt-1 text-sm text-mp-muted">
          Desde {formatDateTime(table.openedAt)}
        </Text>
      ) : null}
    </View>
  );
}

// Detail of one table: its live state, the printed QR and the edit action.
export default function TableSheet({
  table,
  canManage,
  canSeeVisit,
  onClose,
  onEdit,
  onOpenVisit,
}) {
  const [showQr, setShowQr] = useState(false);
  const qr = useTableQr(table?.id);
  if (!table) return null;

  function close() {
    if (qr.issuing) return;
    setShowQr(false);
    onClose();
  }

  return (
    <SheetModal
      visible
      title={`Mesa ${table.code}`}
      onClose={close}
      closeDisabled={qr.issuing}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        {showQr ? (
          <TableQrPanel model={qr} tableCode={table.code} />
        ) : (
          <>
            <TableState table={table} />
            <View className="gap-2">
              {canManage && table.active ? (
                <Button onPress={() => setShowQr(true)}>QR de la mesa</Button>
              ) : null}
              {canManage ? (
                <Button secondary onPress={onEdit}>
                  Editar mesa
                </Button>
              ) : null}
              {canSeeVisit && table.openVisitId ? (
                <Button
                  onPress={() => {
                    close();
                    router.push({
                      pathname: '/admin/table/[tableId]',
                      params: { tableId: table.id, code: table.code },
                    });
                  }}
                >
                  Atender mesa
                </Button>
              ) : null}
              {canSeeVisit && (table.openVisitId || table.active) ? (
                <Button secondary onPress={onOpenVisit}>
                  {table.openVisitId ? 'Ver o cerrar visita' : 'Abrir mesa'}
                </Button>
              ) : null}
            </View>
            {canManage && !table.active ? (
              <Text className="mt-3 text-sm text-mp-muted">
                Activa la mesa para generar su QR.
              </Text>
            ) : null}
          </>
        )}
      </ScrollView>
    </SheetModal>
  );
}
