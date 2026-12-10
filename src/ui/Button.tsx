import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors } from './theme';

type Kind = 'gold' | 'dark' | 'danger' | 'ghost';
export function Button(props: { label: string; onPress: () => void; kind?: Kind; big?: boolean; style?: ViewStyle; testID?: string; accessibilityLabel?: string; disabled?: boolean }) {
  const kind = props.kind || 'gold';
  return (
    <Pressable
      testID={props.testID}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel || props.label}
      disabled={props.disabled}
      onPress={props.onPress}
      style={({ pressed }) => [styles.base, props.big && styles.big, styles[kind], pressed && { transform: [{ translateY: 3 }], opacity: 0.9 }, props.style]}
    >
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.text, props.big && styles.bigText, kind !== 'gold' && { color: kind === 'ghost' ? colors.muted : colors.cream }]}>{props.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, flex: 1 },
  big: { minHeight: 64, borderRadius: 16, maxWidth: 320, width: '100%', flex: 0 },
  gold: { backgroundColor: colors.gold, borderBottomWidth: 4, borderBottomColor: colors.goldDark },
  dark: { backgroundColor: colors.panel2, borderWidth: 1, borderColor: colors.line },
  danger: { backgroundColor: '#5a1d20', borderWidth: 1, borderColor: colors.red },
  ghost: { backgroundColor: 'transparent' },
  text: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  bigText: { fontSize: 26, letterSpacing: 4, fontWeight: '800' },
});
