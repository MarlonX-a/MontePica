import { useState } from 'react';
import { Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Button } from '@/features/admin/components/AdminUI';

const QR_SIZE = 240;

function IssuedQr({ qr, tableCode }) {
  return (
    <View className="items-center">
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Código QR de la mesa ${tableCode}`}
        className="rounded-2xl bg-white p-5"
      >
        <QRCode value={qr.token} size={QR_SIZE} ecl="M" />
      </View>
      <Text className="mt-3 text-xl font-bold text-mp-forest">
        Mesa {qr.code || tableCode}
      </Text>
      <Text className="mt-2 text-center text-sm text-mp-muted">
        Imprímelo o toma una captura ahora: al cerrar esta ventana ya no se
        vuelve a mostrar.
      </Text>
    </View>
  );
}

export default function TableQrPanel({ model, tableCode }) {
  const [confirming, setConfirming] = useState(false);

  async function generate() {
    const issued = await model.issue();
    if (issued) setConfirming(false);
  }

  if (model.qr) return <IssuedQr qr={model.qr} tableCode={tableCode} />;
  return (
    <View>
      <Text className="mb-3 text-sm text-mp-ink">
        El QR fijo se imprime una vez y sirve para todas las visitas de la mesa.
      </Text>
      {model.error ? (
        <Text accessibilityRole="alert" className="mb-3 text-sm text-mp-red">
          {model.error}
        </Text>
      ) : null}
      {confirming ? (
        <View className="rounded-2xl border border-mp-line bg-white p-4">
          <Text className="mb-3 text-sm text-mp-ink">
            Si esta mesa ya tiene un QR impreso, dejará de funcionar y tendrás
            que reemplazarlo.
          </Text>
          <View className="gap-2">
            <Button disabled={model.issuing} onPress={() => void generate()}>
              {model.issuing ? 'Generando…' : 'Generar QR'}
            </Button>
            <Button
              secondary
              disabled={model.issuing}
              onPress={() => setConfirming(false)}
            >
              Cancelar
            </Button>
          </View>
        </View>
      ) : (
        <Button onPress={() => setConfirming(true)}>
          Generar QR de la mesa
        </Button>
      )}
    </View>
  );
}
