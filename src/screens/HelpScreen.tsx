import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { colors } from '../ui/theme';
import { IconButton, TopBar } from '../ui/TopBar';
import { HelpContent, HelpTab } from './HelpContent';

/** From Home: a full screen with Back; its rows open the Hand Rankings / How to Play pages. */
export function HelpScreen(props: { onBack: () => void }) {
  const [tab, setTab] = useState<HelpTab | null>(null);
  if (tab) {
    return (
      <Screen>
        <TopBar title="Help" onBack={() => setTab(null)} />
        <HelpContent initialTab={tab} />
      </Screen>
    );
  }
  const rows: [string, string, string, HelpTab][] = [
    ['♠', 'Hand rankings', 'The 10 hands, best to worst', 'rankings'],
    ['?', 'How to play', 'The six steps of a hand', 'howto'],
    ['≡', 'House rules', 'Ante, bet sizes, raises, draw limit', 'howto'],
  ];
  return (
    <Screen>
      <TopBar title="Help" onBack={props.onBack} />
      <View style={{ padding: 16, gap: 10 }}>
        {rows.map(([icon, title, sub, t]) => (
          <Pressable key={title} testID={`help-row-${title}`} accessibilityRole="button" accessibilityLabel={`${title}. ${sub}`} onPress={() => setTab(t)} style={styles.row}>
            <Text style={styles.icon}>{icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.sub}>{sub}</Text>
            </View>
            <Text style={styles.chev}>›</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

/** At the table: a page sheet over the paused hand. X, swipe down and Android back close it. */
export function HelpSheet(props: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={props.visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={props.onClose} transparent={false}>
      <View style={styles.sheet} testID="help-sheet">
        <View style={styles.sheetTop}>
          <View style={{ width: 48 }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.title} accessibilityRole="header">Help</Text>
            <Text style={styles.paused}>Game paused</Text>
          </View>
          <IconButton testID="close-help" icon="✕" label="Close help" onPress={props.onClose} />
        </View>
        <HelpContent />
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, backgroundColor: colors.panel, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: colors.line },
  icon: { color: colors.gold, fontSize: 20, width: 26, textAlign: 'center' },
  title: { color: colors.cream, fontSize: 16, fontWeight: '700' },
  sub: { color: colors.muted, fontSize: 13 },
  chev: { color: colors.muted, fontSize: 26 },
  sheet: { flex: 1, backgroundColor: colors.bg, width: '100%', maxWidth: 480, alignSelf: 'center' },
  sheetTop: { flexDirection: 'row', alignItems: 'center', padding: 8 },
  paused: { color: colors.gold, fontSize: 12, fontWeight: '700' },
});
