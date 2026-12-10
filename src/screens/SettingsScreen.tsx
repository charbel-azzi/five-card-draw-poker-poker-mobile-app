import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Settings } from '../store/settings';
import { Screen } from '../ui/Screen';
import { colors } from '../ui/theme';
import { TopBar } from '../ui/TopBar';
import { APP_VERSION } from '../version';

function Row(props: { icon: string; title: string; sub: string; value: boolean; onChange: (v: boolean) => void; testID: string }) {
  return (
    <Pressable
      testID={props.testID}
      style={styles.row}
      accessibilityRole="switch"
      accessibilityLabel={props.title}
      accessibilityState={{ checked: props.value }}
      onPress={() => props.onChange(!props.value)}
    >
      <Text style={styles.icon}>{props.icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{props.title}</Text>
        <Text style={styles.sub}>{props.sub}</Text>
      </View>
      <Text style={[styles.state, { color: props.value ? colors.green : colors.muted }]}>{props.value ? 'On' : 'Off'}</Text>
      <Switch
        value={props.value}
        onValueChange={props.onChange}
        trackColor={{ true: colors.green, false: '#56605b' }}
        thumbColor={colors.cream}
        importantForAccessibility="no"
        accessibilityElementsHidden
      />
    </Pressable>
  );
}

export function SettingsScreen(props: { settings: Settings; onChange: (s: Settings) => void; onBack: () => void }) {
  const s = props.settings;
  return (
    <Screen>
      <TopBar title="Settings" onBack={props.onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <View style={styles.card}>
          <Row testID="setting-sound" icon="♪" title="Sound" sub="Card, chip and win sounds" value={s.sound} onChange={(v) => props.onChange({ ...s, sound: v })} />
          <View style={styles.sep} />
          <Row testID="setting-animations" icon="✦" title="Animations" sub="Off: cards appear instantly, no movement" value={s.animations} onChange={(v) => props.onChange({ ...s, animations: v })} />
        </View>
        <Text style={styles.note}>Your choices are saved on this phone and apply straight away. Your chips are saved on this phone only.</Text>
        <View style={styles.card}>
          <Text style={styles.title}>About</Text>
          <Text style={styles.sub}>Play money only. No purchases, no ads, no account. Works offline: no data leaves the phone.</Text>
          <Text style={[styles.sub, { marginTop: 6 }]}>Version {APP_VERSION}</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.panel, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  sep: { height: 1, backgroundColor: colors.line, marginVertical: 6 },
  icon: { color: colors.gold, fontSize: 22, width: 28, textAlign: 'center' },
  title: { color: colors.cream, fontSize: 16, fontWeight: '700' },
  sub: { color: colors.muted, fontSize: 13, marginTop: 2 },
  state: { fontWeight: '700', fontSize: 13 },
  note: { color: colors.muted, fontSize: 13, paddingHorizontal: 4 },
});
