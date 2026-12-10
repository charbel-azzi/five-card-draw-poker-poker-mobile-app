import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { parseCards } from '../engine/cards';
import { evaluate, HAND_TYPES } from '../engine/evaluate';
import { RULES } from '../engine/rules';
import { Button } from '../ui/Button';
import { PlayingCard } from '../ui/PlayingCard';
import { colors } from '../ui/theme';

export type HelpTab = 'rankings' | 'howto';

function Rankings() {
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.legend}>
        <PlayingCard card={parseCards('Ks')[0]} size="mini" />
        <Text style={styles.legendText}>counts in the hand</Text>
        <PlayingCard card={parseCards('3c')[0]} size="mini" dim />
        <Text style={styles.legendText}>extra card (kicker)</Text>
      </View>
      {HAND_TYPES.map((h, i) => {
        const cards = parseCards(h.example);
        const scoring = evaluate(cards).scoring; // the showdown's own evaluator: examples can never disagree
        return (
          <View key={h.name} style={styles.rank} accessible accessibilityLabel={`${i + 1}. ${h.name}. ${h.description}`}>
            <Text style={styles.num}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.rankName}>{h.name}</Text>
              <Text style={styles.desc}>{h.description}</Text>
              <View style={styles.cards}>
                {cards.map((c, k) => <PlayingCard key={k} card={c} size="small" dim={!scoring[k]} />)}
              </View>
            </View>
          </View>
        );
      })}
      <Text style={styles.note}>Same hand? The higher cards win, then the kickers. Suits never break a tie: the pot is split.</Text>
    </View>
  );
}

function HowTo(props: { onRankings: () => void }) {
  const steps: [string, string][] = [
    ['Ante', `Everyone pays ${RULES.ante} into the pot before the deal.`],
    ['Deal', 'Everyone gets five cards. Only you see yours.'],
    ['First betting round', `Check, Bet ${RULES.smallBet}, Call, Raise or Fold. Up to ${RULES.maxRaises} raises.`],
    ['Draw', `Tap the cards to throw away and draw new ones: up to ${RULES.maxDraw}, or ${RULES.maxDrawWithAce} if you keep an ace.`],
    ['Second betting round', `Same as the first, with bets of ${RULES.bigBet}.`],
    ['Showdown', 'The best hand wins the pot. If everyone else folds, you win without showing.'],
  ];
  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.intro}>Make the best five-card hand, or get everyone else to fold.</Text>
      {steps.map(([t, d], i) => (
        <View key={t} style={styles.rank} accessible accessibilityLabel={`Step ${i + 1}, ${t}. ${d}`}>
          <Text style={styles.num}>{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.rankName}>{t}</Text>
            <Text style={styles.desc}>{d}</Text>
          </View>
        </View>
      ))}
      <View style={styles.rules} testID="house-rules">
        <Text style={styles.rankName}>House rules</Text>
        <Text style={styles.desc}>• Ante: {RULES.ante} chips</Text>
        <Text style={styles.desc}>• Bets: {RULES.smallBet} chips before the draw, {RULES.bigBet} after it</Text>
        <Text style={styles.desc}>• Raises: up to {RULES.maxRaises} per round</Text>
        <Text style={styles.desc}>• Draw: up to {RULES.maxDraw} cards, {RULES.maxDrawWithAce} if you keep an ace</Text>
        <Text style={styles.desc}>• Out of chips? Get {RULES.startingChips.toLocaleString('en-US')} free chips. Play money only.</Text>
      </View>
      <Button label="See hand rankings" kind="dark" onPress={props.onRankings} style={{ flex: 0 }} />
    </View>
  );
}

export function HelpContent(props: { initialTab?: HelpTab }) {
  const [tab, setTab] = useState<HelpTab>(props.initialTab || 'rankings');
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['rankings', 'howto'] as HelpTab[]).map((t) => (
          <Pressable key={t} testID={`help-tab-${t}`} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabOn]}>
            <Text style={[styles.tabText, tab === t && { color: colors.felt }]}>{t === 'rankings' ? 'Hand Rankings' : 'How to Play'}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {tab === 'rankings' ? <Rankings /> : <HowTo onRankings={() => setTab('rankings')} />}
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', margin: 16, marginBottom: 0, backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 12, padding: 4 },
  tab: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  tabOn: { backgroundColor: colors.cream },
  tabText: { color: colors.cream, fontWeight: '700' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  legendText: { color: colors.muted, fontSize: 12, marginRight: 8 },
  rank: { flexDirection: 'row', gap: 12, backgroundColor: colors.panel, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: colors.line },
  num: { color: colors.gold, fontSize: 18, fontWeight: '800', width: 22 },
  rankName: { color: colors.cream, fontSize: 16, fontWeight: '700' },
  desc: { color: colors.muted, fontSize: 14, marginTop: 2, lineHeight: 20 },
  cards: { flexDirection: 'row', gap: 4, marginTop: 8 },
  note: { color: colors.muted, fontSize: 13, marginTop: 4 },
  intro: { color: colors.cream, fontSize: 15 },
  rules: { backgroundColor: colors.panel2, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: colors.gold },
});
