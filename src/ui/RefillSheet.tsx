import { Modal, StyleSheet, Text, View } from 'react-native';
import { RULES } from '../engine/rules';
import { Button } from './Button';
import { colors, fmt } from './theme';

export function RefillSheet(props: { visible: boolean; balance: number; onRefill: () => void; onNotNow: () => void }) {
  return (
    <Modal visible={props.visible} transparent animationType="slide" onRequestClose={props.onNotNow}>
      <View style={styles.back}>
        <View style={styles.sheet} accessibilityViewIsModal testID="refill-sheet">
          <View style={styles.chip}><Text style={styles.chipText}>1K</Text></View>
          <Text style={styles.title} accessibilityRole="header">You're out of chips</Text>
          <Text style={styles.body}>
            You have {fmt(props.balance)} chips, and a hand needs a {RULES.ante}-chip ante.
          </Text>
          <Button testID="refill" big label={`Get ${fmt(RULES.startingChips)} free chips`} onPress={props.onRefill} style={{ alignSelf: 'center' }} />
          <Button testID="refill-not-now" kind="ghost" label="Not now" onPress={props.onNotNow} style={{ flex: 0, marginTop: 6 }} />
          <Text style={styles.note}>Free, always. There's nothing to buy. Chips are saved on this phone only and are lost if you delete the app.</Text>
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { backgroundColor: colors.panel, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 22, paddingBottom: 30, width: '100%', maxWidth: 480, borderTopWidth: 2, borderColor: colors.gold, alignItems: 'stretch' },
  chip: { alignSelf: 'center', width: 64, height: 64, borderRadius: 32, backgroundColor: colors.gold, borderWidth: 4, borderColor: colors.cream, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  chipText: { color: colors.ink, fontWeight: '900', fontSize: 18 },
  title: { color: colors.cream, fontSize: 22, fontWeight: '800', textAlign: 'center' },
  body: { color: colors.muted, fontSize: 15, textAlign: 'center', marginVertical: 12 },
  note: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 8 },
});
