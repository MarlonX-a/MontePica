import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import palette from '@/shared/theme/palette.json';

const BUTTON_STYLES = {
  primary: { box: 'bg-mp-green', text: 'text-white', spinner: palette.white },
  secondary: {
    box: 'border border-mp-line bg-white',
    text: 'text-mp-forest',
    spinner: palette.green,
  },
  danger: {
    box: 'border border-mp-red bg-white',
    text: 'text-mp-red',
    spinner: palette.red,
  },
};

export function Button({
  label,
  onPress,
  tone = 'primary',
  disabled = false,
  busy = false,
  hint,
}) {
  const style = BUTTON_STYLES[tone];
  const isDisabled = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: isDisabled, busy }}
      disabled={isDisabled}
      onPress={onPress}
      className={`min-h-12 flex-1 flex-row items-center justify-center rounded-xl px-4 py-3 ${style.box} ${isDisabled ? 'opacity-50' : ''}`}
    >
      {busy ? (
        <ActivityIndicator color={style.spinner} style={{ marginRight: 8 }} />
      ) : null}
      <Text className={`text-center text-base font-semibold ${style.text}`}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ButtonRow({ children }) {
  return <View className="mt-3 flex-row gap-2">{children}</View>;
}

export function Card({ children, highlighted = false }) {
  return (
    <View
      className={`mb-3 rounded-2xl border bg-white p-4 ${highlighted ? 'border-mp-red' : 'border-mp-line'}`}
    >
      {children}
    </View>
  );
}

export function Section({ title, count, children }) {
  return (
    <View className="mt-5">
      <View accessibilityRole="header" className="mb-2 flex-row items-center">
        <Text className="text-lg font-bold text-mp-forest">{title}</Text>
        {count ? (
          <View className="ml-2 min-w-7 items-center rounded-full bg-mp-mist px-2 py-0.5">
            <Text className="text-sm font-bold text-mp-forest">{count}</Text>
          </View>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const TAG_STYLES = {
  alert: 'bg-mp-rose text-mp-red',
  info: 'bg-mp-mist text-mp-forest',
  neutral: 'bg-mp-sand text-mp-ink',
};

export function Tag({ label, tone = 'neutral' }) {
  const [background, color] = TAG_STYLES[tone].split(' ');
  return (
    <View className={`self-start rounded-full px-3 py-1 ${background}`}>
      <Text className={`text-sm font-semibold ${color}`}>{label}</Text>
    </View>
  );
}

export function MessageBanner({ message, onRetry, busy }) {
  if (!message) return null;
  const isError = message.tone === 'error';
  return (
    <View
      accessibilityRole={isError ? 'alert' : 'text'}
      accessibilityLiveRegion="polite"
      className={`mx-4 mt-2 rounded-xl px-4 py-3 ${isError ? 'bg-mp-rose' : 'bg-mp-mist'}`}
    >
      <Text
        className={`text-base ${isError ? 'text-mp-red' : 'text-mp-forest'}`}
      >
        {message.text}
      </Text>
      {message.canRetry && onRetry ? (
        <ButtonRow>
          <Button
            label="Reintentar"
            tone="secondary"
            busy={busy}
            onPress={onRetry}
          />
        </ButtonRow>
      ) : null}
    </View>
  );
}

export function Field({ label, ...inputProps }) {
  return (
    <View className="mt-3">
      <Text className="mb-1 text-sm font-semibold text-mp-ink">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={palette.muted}
        className="min-h-12 rounded-xl border border-mp-line bg-mp-cream px-3 py-2 text-base text-mp-forest"
        {...inputProps}
      />
    </View>
  );
}

export function Chip({ label, onPress, selected = false, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-11 justify-center rounded-full border px-4 ${selected ? 'border-mp-green bg-mp-green' : 'border-mp-line bg-white'}`}
    >
      <Text
        className={`text-sm font-semibold ${selected ? 'text-white' : 'text-mp-forest'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

// Inline reason step for rejections and cancellations: quick reasons cover the usual case in one tap.
export function ReasonForm({
  title,
  quickReasons,
  confirmLabel,
  onConfirm,
  onCancel,
  busy,
}) {
  const [reason, setReason] = useState('');
  return (
    <View className="mt-3 rounded-xl bg-mp-sand p-3">
      <Text className="text-base font-semibold text-mp-forest">{title}</Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {quickReasons.map((quick) => (
          <Chip
            key={quick}
            label={quick}
            selected={reason === quick}
            onPress={() => setReason(quick)}
          />
        ))}
      </View>
      <Field
        label="Motivo"
        value={reason}
        onChangeText={setReason}
        maxLength={500}
        placeholder="Escribe el motivo"
      />
      <ButtonRow>
        <Button
          label="Volver"
          tone="secondary"
          disabled={busy}
          onPress={onCancel}
        />
        <Button
          label={confirmLabel}
          tone="danger"
          busy={busy}
          disabled={!reason.trim()}
          onPress={() => onConfirm(reason)}
        />
      </ButtonRow>
    </View>
  );
}
