import { Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import palette from '@/shared/theme/palette.json';

// Bottom sheet whose content stays above the home indicator (bottom safe area).
export default function SheetModal({ visible, title, onClose, closeDisabled = false, children }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={closeDisabled ? undefined : onClose}>
      <View className="flex-1 justify-end bg-black/40">
        <SafeAreaView edges={['bottom']} className="max-h-[90%] rounded-t-3xl bg-mp-cream">
          <View className="flex-shrink p-5 pb-3" accessibilityViewIsModal>
            <View className="mb-3 flex-row items-center justify-between gap-3">
              <Text accessibilityRole="header" className="flex-1 text-lg font-bold text-mp-forest">
                {title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar ventana"
                accessibilityState={{ disabled: closeDisabled }}
                disabled={closeDisabled}
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full bg-white"
                style={{ opacity: closeDisabled ? 0.5 : 1 }}
              >
                <X size={22} color={palette.green} />
              </Pressable>
            </View>
            {children}
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
