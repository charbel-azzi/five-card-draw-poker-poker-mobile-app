import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from './theme';

export function IconButton(props: { icon: string; label: string; onPress: () => void; testID?: string; ring?: boolean }) {
  return (
    <Pressable testID={props.testID} accessibilityRole="button" accessibilityLabel={props.label} onPress={props.onPress} hitSlop={8} style={[styles.icon, props.ring && styles.ring]}>
      <Text style={[styles.iconText, props.ring && { color: colors.gold }]}>{props.icon}</Text>
    </Pressable>
  );
}

export function TopBar(props: { title: string; subtitle?: string; onBack?: () => void; right?: ReactNode; backLabel?: string }) {
  return (
    <View style={styles.bar}>
      <View style={styles.side}>{props.onBack ? <IconButton testID="back" icon="‹" label={props.backLabel || 'Back'} onPress={props.onBack} /> : null}</View>
      <View style={styles.mid}>
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{props.title}</Text>
        {props.subtitle ? <Text style={styles.sub}>{props.subtitle}</Text> : null}
      </View>
      <View style={[styles.side, { alignItems: 'flex-end' }]}>{props.right}</View>
    </View>
  );
}
const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8, minHeight: 60 },
  side: { width: 96, flexDirection: 'row', gap: 0 },
  mid: { flex: 1, alignItems: 'center' },
  title: { color: colors.cream, fontSize: 16, fontWeight: '700' },
  sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
  ring: { borderWidth: 2, borderColor: colors.gold, width: 40, height: 40, borderRadius: 20, margin: 4 },
  iconText: { color: colors.cream, fontSize: 28, fontWeight: '600', lineHeight: 30 },
});
