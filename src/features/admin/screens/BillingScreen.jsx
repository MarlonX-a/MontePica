import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import AdminShell from "@/features/admin/components/AdminShell";
import AdminResolutionPanel from "@/features/admin/components/AdminResolutionPanel";
import { Button, Chips, Empty } from "@/features/admin/components/AdminUI";
import AccountCard from "@/features/admin/components/billing/AccountCard";
import AccountSheet from "@/features/admin/components/billing/AccountSheet";
import { BILLING_TABS } from "@/features/admin/data/billingMapper";
import useAdminBilling from "@/features/admin/hooks/useAdminBilling";
import {
  adminResolutionPrefix,
  resolutionSections,
} from "@/features/admin/hooks/useAdminCancellationRefunds";
import { hasActiveOperation } from "@/shared/api/useConfirmedOperation";
import { getCurrentUser } from "@/shared/session/sessionStore";
import palette from "@/shared/theme/palette.json";

const tabPermission = {
  due: "accounts.read",
  paid: "accounts.read",
  cancellations: resolutionSections.cancellations.read,
  refunds: resolutionSections.refunds.read,
};
const emptyText = {
  due: "No hay cuentas por cobrar.",
  paid: "Aún no hay cuentas cobradas.",
};

function Accounts({ model, permissions }) {
  if (model.loading && !model.items.length) {
    return (
      <View className="items-center rounded-2xl bg-white p-8">
        <ActivityIndicator color={palette.green} />
        <Text className="mt-3 text-sm text-mp-muted">Cargando cuentas…</Text>
      </View>
    );
  }
  return (
    <>
      {model.error ? (
        <View className="mb-3 rounded-2xl bg-white p-4">
          <Text accessibilityRole="alert" className="mb-3 text-sm text-mp-red">
            {model.error}
          </Text>
          <Button onPress={() => void model.reload()}>Reintentar</Button>
        </View>
      ) : null}
      {!model.error && !model.items.length ? (
        <Empty>{emptyText[model.tab]}</Empty>
      ) : null}
      {model.items.map((account) => (
        <AccountCard
          key={account.id}
          account={account}
          places={model.places}
          onPress={() => model.open(account)}
        />
      ))}
      {model.pageCount > 1 ? (
        <View className="mt-2 flex-row items-center justify-between gap-3">
          <Button
            secondary
            disabled={model.page <= 1}
            onPress={() => model.setPage(model.page - 1)}
          >
            Anterior
          </Button>
          <Text className="text-sm text-mp-muted">
            {model.page} / {model.pageCount}
          </Text>
          <Button
            secondary
            disabled={model.page >= model.pageCount}
            onPress={() => model.setPage(model.page + 1)}
          >
            Siguiente
          </Button>
        </View>
      ) : null}
      <AccountSheet
        key={model.detail?.account.id ?? "none"}
        model={model}
        permissions={permissions}
      />
    </>
  );
}

export default function BillingScreen() {
  const [user] = useState(getCurrentUser);
  const permissions = user?.permissions || [];
  const tabs = BILLING_TABS.filter(({ value }) =>
    permissions.includes(tabPermission[value]),
  );
  const params = useLocalSearchParams();
  const [choice, setChoice] = useState(null);
  const tab =
    tabs.find(({ value }) => value === choice)?.value ?? tabs[0]?.value;
  const isResolution = Boolean(resolutionSections[tab]);
  const model = useAdminBilling(permissions, {
    active: Boolean(tab) && !isResolution,
  });

  function selectTab(value) {
    if (
      value === tab ||
      model.busy ||
      model.operation ||
      hasActiveOperation(adminResolutionPrefix(user))
    )
      return;
    if (!resolutionSections[value]) model.changeTab(value);
    setChoice(value);
  }

  // Inicio links here with ?tab=due or ?tab=cancellations.
  useEffect(() => {
    if (tabs.some(({ value }) => value === params.tab)) selectTab(params.tab);
  }, [params.tab]);

  return (
    <AdminShell title="Cuentas y cobros" showAdd={false}>
      {tabs.length ? (
        <Chips items={tabs} value={tab} onChange={selectTab} />
      ) : (
        <Empty>Tu cuenta no tiene permiso para ver cuentas ni cobros.</Empty>
      )}
      {isResolution ? (
        <AdminResolutionPanel key={tab} section={tab} user={user} />
      ) : null}
      {tab && !isResolution ? (
        <Accounts model={model} permissions={permissions} />
      ) : null}
    </AdminShell>
  );
}
