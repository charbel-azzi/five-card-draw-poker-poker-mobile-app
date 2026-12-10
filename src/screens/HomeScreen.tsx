import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { parseCards } from '../engine/cards';
import { RULES } from '../engine/rules';
import { Button } from '../ui/Button';
import { PlayingCard } from '../ui/PlayingCard';
import { Screen } from '../ui/Screen';
import { Segmented } from '../ui/Segmented';
import { colors, fmt, serif } from '../ui/theme';
import { IconButton } from '../ui/TopBar';

const FAN = parseCards('As Ks Qs Js 10s');

export function HomeScreen(props: { balance: number; opponents: number; onOpponents: (n: number) => void; onPlay: () => void; onHelp: () => void; onSettings: () => void }) {
  const out = props.balance < RULES.ante;
  const n = props.opponents;
  return (
    <Screen felt>
      <View style={styles.top}>
        <IconButton testID="open-help" icon="?" label="Help" onPress={props.onHelp} />
        <IconButton testID="open-settings" icon="⚙" label="Settings" onPress={props.onSettings} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.suits} importantForAccessibility="no">
          <Text>♠  </Text><Text style={{ color: colors.red }}>♥  ♦  </Text><Text>♣</Text>
        </Text>
        <Text style={[styles.title, serif]} accessibilityRole="header">Five-Card Draw Poker</Text>
        <View style={styles.fan} importantForAccessibility="no-hide-descendants">
          {FAN.map((c, i) => (
            <PlayingCard key={i} card={c} size="big" style={{ marginLeft: i ? -26 : 0, transform: [{ rotate: `${(i - 2) * 8}deg` }, { translateY: Math.abs(i - 2) * 5 }] }} />
          ))}
        </View>
        <View style={styles.balance} accessible accessibilityLabel={`Chip balance, ${fmt(props.balance)} chips`} testID="balance">
          <Text style={styles.balanceLabel}>Your chips</Text>
          <Text style={styles.balanceValue}>● {fmt(props.balance)}</Text>
        </View>
        {out ? (
          <View style={styles.banner} testID="out-of-chips">
            <Text style={styles.bannerText}>⚠ You are out of chips. Tap Play to get a free refill to {fmt(RULES.startingChips)}.</Text>
          </View>
        ) : null}
        <Text style={styles.label}>Computer opponents</Text>
        <Segmented label="Computer opponents" values={[1, 2, 3, 4]} value={n} onChange={props.onOpponents} />
        <Text style={styles.hint}>You + {n} computer player{n > 1 ? 's' : ''}</Text>
        <Button testID="play" big label="PLAY" onPress={props.onPlay} style={{ marginTop: 18 }} />
        <Text style={styles.footer}>Play money only · no real gambling · works offline</Text>
      </ScrollView>
    </Screen>
  );
}
const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 8 },
  body: { alignItems: 'center', paddingHorizontal: 24, paddingBottom: 24, flexGrow: 1 },
  suits: { color: colors.cream, fontSize: 22 },
  title: { color: colors.cream, fontSize: 32, fontWeight: '700', textAlign: 'center', marginTop: 4 },
  fan: { flexDirection: 'row', marginVertical: 18, height: 104, alignItems: 'flex-start' },
  balance: { width: 320, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: colors.line, paddingVertical: 10, alignItems: 'center' },
  balanceLabel: { color: colors.muted, fontSize: 13 },
  balanceValue: { color: colors.gold, fontSize: 32, fontWeight: '800' },
  banner: { width: 320, marginTop: 10, backgroundColor: 'rgba(229,72,77,0.18)', borderColor: colors.red, borderWidth: 1, borderRadius: 12, padding: 10 },
  bannerText: { color: colors.cream, fontSize: 14 },
  label: { color: colors.cream, fontWeight: '700', marginTop: 18, marginBottom: 8, fontSize: 15 },
  hint: { color: colors.muted, marginTop: 8, fontSize: 13 },
  footer: { color: colors.muted, fontSize: 12, marginTop: 'auto', paddingTop: 24, textAlign: 'center' },
});
