import { Text, View } from "react-native";
import {
  Button,
  ButtonRow,
  Card,
  ReasonForm,
  Section,
  Tag,
} from "@/features/waiter/components/WaiterUI";
import { QUICK_REASONS } from "@/features/waiter/data/reasons";
import {
  approveRequest,
  rejectRequest,
} from "@/features/waiter/hooks/tableOperations";

function RequestCard({ request, actions, form, setForm }) {
  const busy = actions.busyId === request.id;
  const isRejecting = form?.id === request.id;
  return (
    <Card highlighted={request.isManual}>
      <View className="flex-row items-center justify-between">
        <Text className="mr-2 flex-1 text-lg font-bold text-mp-forest">
          {request.alias}
        </Text>
        {request.isManual ? <Tag label="Sin QR" tone="alert" /> : null}
      </View>
      <Text className="mt-1 text-base text-mp-ink">
        {request.isManual
          ? "Confirma que esta persona está en la mesa."
          : "Escaneó el QR de la mesa."}
      </Text>
      {request.requestedLabel ? (
        <Text className="text-sm text-mp-muted">{request.requestedLabel}</Text>
      ) : null}
      {isRejecting ? (
        <ReasonForm
          title={`Rechazar a ${request.alias}`}
          quickReasons={QUICK_REASONS.participant}
          confirmLabel="Rechazar"
          busy={busy}
          onCancel={() => setForm(null)}
          onConfirm={async (reason) => {
            if (
              await actions.run(request.id, () =>
                rejectRequest(request, reason),
              )
            )
              setForm(null);
          }}
        />
      ) : (
        <ButtonRow>
          <Button
            label="Rechazar"
            tone="secondary"
            disabled={actions.isBusy}
            onPress={() => setForm({ id: request.id, kind: "reject" })}
          />
          <Button
            label="Aprobar"
            busy={busy}
            disabled={actions.isBusy}
            onPress={() =>
              actions.run(request.id, () => approveRequest(request))
            }
          />
        </ButtonRow>
      )}
    </Card>
  );
}

export default function TableRequests({ requests, actions, form, setForm }) {
  if (!requests.length) return null;
  return (
    <Section title="Solicitudes de ingreso" count={requests.length}>
      {requests.map((request) => (
        <RequestCard
          key={request.id}
          request={request}
          actions={actions}
          form={form}
          setForm={setForm}
        />
      ))}
    </Section>
  );
}
