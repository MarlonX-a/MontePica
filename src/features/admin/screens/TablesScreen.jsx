import { useCallback, useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { Pressable, Text } from "react-native";
import AdminShell from "@/features/admin/components/AdminShell";
import { Button, Editor } from "@/features/admin/components/AdminUI";
import TableSheet from "@/features/admin/components/tables/TableSheet";
import TablesGrid from "@/features/admin/components/tables/TablesGrid";
import TableVisitModal from "@/features/admin/components/TableVisitModal";
import useAdminTables from "@/features/admin/hooks/useAdminTables";
import useAdminVisits from "@/features/admin/hooks/useAdminVisits";
import { getCurrentUser } from "@/shared/session/sessionStore";

const codeField = { key: "code", label: "Código de mesa", required: true };
const statusField = {
  key: "status",
  label: "Estado",
  options: ["Activa", "Inactiva"],
};

function TableEditor({ model }) {
  const { editor } = model;
  const table = editor.table;
  const isEdit = editor.mode === "edit";
  const ready = !isEdit || Boolean(table);
  const editableFields = isEdit ? [codeField, statusField] : [codeField];
  return (
    <Editor
      key={table?.id || editor.mode}
      title={isEdit ? "Editar mesa" : "Nueva mesa"}
      initial={
        table
          ? { code: table.code, status: table.active ? "Activa" : "Inactiva" }
          : { code: "" }
      }
      fields={ready ? editableFields : []}
      onSave={ready ? model.saveTable : undefined}
      onClose={model.closeEditor}
      saveHint={
        isEdit
          ? "Una mesa ocupada no se puede desactivar."
          : "Después podrás generar su QR."
      }
    >
      {editor.loading ? (
        <Text className="text-sm text-mp-muted">Cargando mesa…</Text>
      ) : null}
      {editor.error ? (
        <>
          <Text accessibilityRole="alert" className="mb-3 text-sm text-mp-ink">
            {editor.error}
          </Text>
          <Button onPress={model.retryEdit}>Reintentar</Button>
        </>
      ) : null}
    </Editor>
  );
}

export default function TablesScreen() {
  const permissions = getCurrentUser()?.permissions || [];
  const canRead = permissions.includes("tables.read");
  const canManage = permissions.includes("tables.manage");
  const canReadVisits = permissions.includes("visits.read");
  const model = useAdminTables(canRead, canManage);
  const params = useLocalSearchParams();
  const { setFilter } = model;
  // Inicio links here with ?filter=attention.
  useEffect(() => {
    if (params.filter) setFilter(params.filter);
  }, [params.filter, setFilter]);
  const reloadSilently = useCallback(
    () => model.reload({ silent: true }),
    [model.reload],
  );
  const visits = useAdminVisits({
    canReadTables: canRead,
    canReadVisits,
    canManageVisits: permissions.includes("visits.manage"),
    reloadTables: reloadSilently,
  });
  const [selectedId, setSelectedId] = useState(null);
  const selected =
    model.tables.find((table) => table.id === selectedId) ?? null;

  function openVisit() {
    const table = selected;
    setSelectedId(null);
    visits.selectTable(table);
  }

  function editSelected() {
    const table = selected;
    setSelectedId(null);
    void model.openEdit(table);
  }

  return (
    <AdminShell
      title="Mesas"
      subtitle={
        model.isLive
          ? "Estado en vivo de cada mesa."
          : "Ocupación según las visitas abiertas."
      }
      addLabel="Agregar mesa"
      showAdd={canManage && !model.loading}
      onAdd={model.openCreate}
    >
      {model.notice ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${model.notice} Ocultar aviso`}
          onPress={model.clearNotice}
          className="mb-3 min-h-11 justify-center rounded-xl bg-mp-mist px-4 py-3"
        >
          <Text className="text-sm text-mp-forest">{model.notice}</Text>
        </Pressable>
      ) : null}
      <TablesGrid model={model} onSelect={(table) => setSelectedId(table.id)} />
      <TableSheet
        key={selectedId}
        table={selected}
        canManage={canManage}
        canSeeVisit={canReadVisits || permissions.includes("visits.manage")}
        onClose={() => setSelectedId(null)}
        onEdit={editSelected}
        onOpenVisit={openVisit}
      />
      <TableVisitModal
        model={visits}
        canManageParticipants={permissions.includes("participants.manage")}
      />
      {model.editor ? <TableEditor model={model} /> : null}
    </AdminShell>
  );
}
