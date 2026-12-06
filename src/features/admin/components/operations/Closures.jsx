import { Text } from "react-native";
import { LabelValue, Section } from "@/features/admin/components/operations/OperationsParts";
import { formatMoney } from '@/shared/format/formatMoney';
import { formatDateTime } from '@/shared/format/formatDateTime';

export function CashClosure({ closure }) {
  if (!closure) return null;
  return (
    <Section title="Cierre de caja registrado">
      <LabelValue
        label="Fecha"
        value={formatDateTime(closure.closedAt)}
      />
      <LabelValue
        label="Saldo esperado"
        value={formatMoney(closure.expectedCents, closure.currency)}
      />
      <LabelValue
        label="Efectivo contado"
        value={formatMoney(closure.countedCents, closure.currency)}
      />
      <LabelValue
        label="Diferencia"
        value={formatMoney(closure.differenceCents, closure.currency)}
      />
      <LabelValue label="Motivo" value={closure.reason || "Sin diferencia"} />
      <Text className="mt-2 text-xs text-mp-muted">
        Registro {closure.id}
      </Text>
    </Section>
  );
}

export function DayClosure({ closure }) {
  if (!closure) return null;
  return (
    <Section title="Cierre de jornada registrado">
      <LabelValue
        label="Fecha"
        value={formatDateTime(closure.closedAt)}
      />
      <LabelValue
        label="Cierre de caja asociado"
        value={closure.cashClosureId || "Sin caja asociada"}
      />
      {Object.entries(closure.summary || {}).map(([key, value]) => (
        <LabelValue key={key} label={key} value={value} />
      ))}
      <Text className="mt-2 text-xs text-mp-muted">
        Registro {closure.id}
      </Text>
    </Section>
  );
}

