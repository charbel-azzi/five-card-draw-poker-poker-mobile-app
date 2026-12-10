import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from './theme';

export function Segmented(props: { values: number[]; value: number; onChange: (v: number) => void; label: string }) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={props.label}>
      {props.values.map((v, i) => {
        const on = v === props.value;
        return (
          <Pressable
            key={v}
            testID={`opponents-${v}`}
            accessibilityRole="radio"
            accessibilityState={{ selected: on, checked: on }}
            accessibilityLabel={`${props.label}, ${v}${on ? ' selected' : ''}, ${i + 1} of ${props.values.length}`}
            onPress={() => props.onChange(v)}
            style={[styles.seg, on && styles.on]}
          >
            <Text style={[styles.text, on && styles.onText]}>{v}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 12, padding: 4, width: 320 },
  seg: { flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  on: { backgroundColor: colors.cream },
  text: { color: colors.cream, fontSize: 20, fontWeight: '700' },
  onText: { color: colors.felt },
});
