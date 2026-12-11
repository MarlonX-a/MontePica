import { Text, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { getOrderSteps, stepTimes } from '@/features/client/data/orderProgress';
import { formatTime } from '@/shared/format/formatDateTime';
import palette from '@/shared/theme/palette.json';

const DOT = {
  done: 'bg-mp-green',
  current: 'border-2 border-mp-green bg-white',
  upcoming: 'border border-mp-line bg-white',
};
const LABEL = {
  done: 'text-mp-forest',
  current: 'font-bold text-mp-forest',
  upcoming: 'text-mp-muted',
};
const STATE_NAMES = {
  done: 'completado',
  current: 'en curso',
  upcoming: 'pendiente',
};

export default function OrderStatusStepper({ order, events }) {
  const { steps, isCancelled } = getOrderSteps(order);
  const times = stepTimes(events);

  if (isCancelled) {
    return (
      <View className="flex-row items-center rounded-2xl bg-mp-rose p-4">
        <X size={20} color={palette.red} />
        <Text className="ml-2 flex-1 text-base font-bold text-mp-red">
          Pedido cancelado
          {times.cancelled ? ` · ${formatTime(times.cancelled)}` : ''}
        </Text>
      </View>
    );
  }

  return (
    <View
      accessibilityRole="progressbar"
      className="rounded-2xl border border-mp-line bg-white p-4"
    >
      {steps.map((step, index) => (
        <View
          key={step.status}
          accessible
          accessibilityLabel={`${step.label}, ${STATE_NAMES[step.state]}`}
          className="flex-row"
        >
          <View className="mr-3 items-center">
            <View
              className={`h-6 w-6 items-center justify-center rounded-full ${DOT[step.state]}`}
            >
              {step.state === 'done' ? (
                <Check size={14} color={palette.white} />
              ) : null}
            </View>
            {index < steps.length - 1 ? (
              <View
                className={`w-0.5 flex-1 ${step.state === 'done' ? 'bg-mp-green' : 'bg-mp-line'}`}
                style={{ minHeight: 18 }}
              />
            ) : null}
          </View>
          <View className="flex-1 flex-row justify-between pb-3">
            <Text className={`text-base ${LABEL[step.state]}`}>
              {step.label}
            </Text>
            {times[step.status] && step.state !== 'upcoming' ? (
              <Text className="text-xs text-mp-muted">
                {formatTime(times[step.status])}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}
