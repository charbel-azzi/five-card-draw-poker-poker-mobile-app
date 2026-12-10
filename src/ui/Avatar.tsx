import { StyleSheet, Text, View } from 'react-native';
import { colors } from './theme';

export function Avatar(props: { name: string; color: string; size?: number; dim?: boolean; ring?: boolean }) {
  const size = props.size || 44;
  return (
    <View style={[styles.a, { width: size, height: size, borderRadius: size / 2, backgroundColor: props.color }, props.dim && { opacity: 0.45 }, props.ring && styles.ring]} importantForAccessibility="no-hide-descendants">
      <Text style={[styles.t, { fontSize: size * 0.45 }, props.color === colors.cream && { color: colors.felt }]}>{props.name.slice(0, 1)}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  a: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  ring: { borderColor: colors.gold, borderWidth: 3 },
  t: { color: '#fff', fontWeight: '800' },
});
