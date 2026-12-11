import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { logoutUser } from '@/shared/api/apiClient';
import { getCurrentUser } from '@/shared/session/sessionStore';
import palette from '@/shared/theme/palette.json';

const labels = {
  pending: 'Pendiente de aprobación',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  cancelled: 'Cancelada',
  finished: 'Finalizada',
};
function Button({ label, onPress, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      className={`mt-3 min-h-11 items-center justify-center rounded-xl bg-mp-green px-4 ${disabled ? 'opacity-50' : ''}`}
    >
      <Text className="text-xs font-semibold text-white">{label}</Text>
    </Pressable>
  );
}
function LeaveControls({ participation: p }) {
  const blocked = p.loading || p.saving;
  const active = ['pending', 'approved'].includes(p.participant?.status);
  const pending = p.participant?.status === 'pending';
  return (
    <>
      {p.notice ? (
        <Text accessibilityRole="alert" className="mt-2 text-xs text-mp-flag">
          {p.notice}
        </Text>
      ) : null}
      {p.leaveUncertain ? (
        <>
          <Text className="mt-3 text-xs text-mp-green">
            La salida no está confirmada. Consulta el estado o reintenta con la
            misma clave. Si la solicitud ya fue aprobada, la salida finalizará
            esa participación.
          </Text>
          <Button
            label="Consultar estado"
            disabled={blocked}
            onPress={p.refresh}
          />
          <Button
            label="Reintentar salida"
            disabled={blocked}
            onPress={p.leave}
          />
        </>
      ) : null}
      {active &&
      !blocked &&
      !p.error &&
      !p.leaveUncertain &&
      !p.leaveConfirmation ? (
        <Button
          label={pending ? 'Cancelar solicitud' : 'Salir de la mesa'}
          onPress={p.prepareLeave}
        />
      ) : null}
      {p.leaveConfirmation ? (
        <View className="mt-3 rounded-xl border border-mp-line p-3">
          <Text className="text-sm text-mp-forest">
            {p.leaveConfirmation.status === 'pending'
              ? '¿Cancelar tu solicitud? Si el personal la aprueba mientras se procesa la cancelación, se finalizará tu participación.'
              : '¿Salir de la mesa? Se finalizará tu participación y su cuenta de consumo.'}
          </Text>
          <Text className="mt-2 text-xs text-mp-muted">
            No se puede salir si hay consumos pendientes. No
            podrás solicitar nuevamente ingreso en esta misma visita.
          </Text>
          <Button
            label="Confirmar salida"
            disabled={blocked}
            onPress={p.leave}
          />
          <Button label="Volver" disabled={blocked} onPress={p.cancelLeave} />
        </View>
      ) : null}
      {['cancelled', 'finished'].includes(p.participant?.status) ? (
        <Text className="mt-2 text-xs text-mp-muted">
          Esta participación se conserva. No se puede solicitar
          nuevamente ingreso en la misma visita.
        </Text>
      ) : null}
    </>
  );
}
export default function VisitParticipationPanel({
  scanner,
  participation: p,
  onContinue,
  onRewards,
}) {
  const [alias, setAlias] = useState(getCurrentUser()?.name ?? '');
  const blocked = p.loading || p.saving;
  const canSubmit =
    p.checked &&
    p.errorKind !== 'query' &&
    !p.participant &&
    ![401, 403, 404, 409].includes(p.errorStatus);
  return (
    <View className="rounded-[24px] bg-mp-cream p-5">
      <Text className="text-xs font-semibold text-mp-flag">
        {scanner.table.manual ? 'MESA ELEGIDA SIN QR' : 'QR RECONOCIDO'}
      </Text>
      <Text className="mt-1 text-xl font-bold text-mp-forest">
        {scanner.table.tableCode}
      </Text>
      {blocked ? <ActivityIndicator color={palette.green} /> : null}
      {p.participant ? (
        <>
          <Text className="mt-3 font-bold text-mp-forest">
            {labels[p.participant.status] ?? 'Estado desconocido'}
          </Text>
          <Text className="mt-1 text-sm text-mp-muted">
            {p.participant.alias}
          </Text>
          {p.participant.rejectionReason ? (
            <Text className="mt-1 text-sm text-mp-green">
              {p.participant.rejectionReason}
            </Text>
          ) : null}
        </>
      ) : null}
      {p.error ? (
        <Text accessibilityRole="alert" className="mt-2 text-sm text-mp-green">
          {p.error}
        </Text>
      ) : null}
      {p.uncertain ? (
        <Text className="mt-2 text-xs text-mp-muted">
          El resultado no está confirmado. Consulta tus participaciones o
          reintenta la misma solicitud. Se conservarán el nombre y la clave
          originales.
        </Text>
      ) : null}
      {canSubmit ? (
        <>
          {scanner.table.manual ? (
            <Text className="mt-3 text-xs leading-5 text-mp-forest">
              El mesero confirmará que estás en esta mesa antes de que puedas pedir.
            </Text>
          ) : null}
          <Text className="mt-3 text-sm text-mp-forest">
            Nombre para la mesa
          </Text>
          <TextInput
            value={alias}
            onChangeText={setAlias}
            editable={!blocked && !p.uncertain}
            accessibilityLabel="Nombre para la mesa"
            className="mt-2 h-11 rounded-xl border border-mp-line bg-white px-3 text-mp-forest"
          />
          <Button
            label={p.uncertain ? 'Reintentar solicitud' : 'Solicitar ingreso'}
            disabled={blocked}
            onPress={() =>
              scanner.withResolvedQr(
                (_visitId, qrToken, name) => p.submit(qrToken, name),
                alias,
              )
            }
          />
        </>
      ) : null}
      <LeaveControls participation={p} />
      <Button
        label={
          p.participant ? 'Actualizar estado' : 'Consultar participaciones'
        }
        onPress={p.refresh}
        disabled={blocked}
      />
      {p.errorStatus === 401 ? (
        <Button
          label="Volver al login"
          disabled={blocked}
          onPress={async () => {
            await logoutUser();
          }}
        />
      ) : null}
      {!scanner.table.manual && p.errorKind !== 'leave' && [400, 404].includes(p.errorStatus) ? (
        <Text className="mt-2 text-xs text-mp-green">
          Escanea el QR vigente de la mesa.
        </Text>
      ) : null}
      <Text className="mt-3 text-xs leading-5 text-mp-muted">
        Explorar el menú no confirma tu participación. Los pedidos todavía son
        de demostración. Abandonar esta pantalla no cancela una solicitud
        ya recibida.
      </Text>
      <Button label="Ver menú" onPress={onContinue} disabled={p.saving} />
      {p.participant?.status === 'approved' ? <Button label="Solicitar una recompensa" onPress={onRewards} disabled={p.saving} /> : null}
      <Button
        label="Escanear otro QR"
        onPress={scanner.scanAnother}
        disabled={p.saving}
      />
    </View>
  );
}
