import { Modal, StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';
import { colors } from './theme';

export function Confirm(props: { visible: boolean; title: string; body: string; ok: string; cancel: string; onOk: () => void; onCancel: () => void }) {
  return (
    <Modal visible={props.visible} transparent animationType="fade" onRequestClose={props.onCancel}>
      <View style={styles.back}>
        <View style={styles.box} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">{props.title}</Text>
          <Text style={styles.body}>{props.body}</Text>
          <View style={styles.row}>
            <Button testID="confirm-ok" label={props.ok} kind="danger" onPress={props.onOk} />
            <Button testID="confirm-cancel" label={props.cancel} onPress={props.onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  box: { backgroundColor: colors.panel, borderRadius: 18, padding: 20, width: '100%', maxWidth: 360, borderWidth: 1, borderColor: colors.line },
  title: { color: colors.cream, fontSize: 20, fontWeight: '800', marginBottom: 8 },
  body: { color: colors.muted, fontSize: 15, lineHeight: 21, marginBottom: 18 },
  row: { flexDirection: 'row', gap: 10 },
});
