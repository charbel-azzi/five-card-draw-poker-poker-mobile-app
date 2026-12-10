import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Action, betSize, canToggle, chipsInPot, drawLimit, GameState, legalActions } from '../engine/game';
import { RULES } from '../engine/rules';
import { useGame } from '../game/useGame';
import { useGameSounds } from '../game/useGameSounds';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Confirm } from '../ui/Confirm';
import { PlayerHand } from '../ui/PlayerHand';
import { RefillSheet } from '../ui/RefillSheet';
import { Screen } from '../ui/Screen';
import { SeatView } from '../ui/SeatView';
import { colors, fmt } from '../ui/theme';
import { Toast } from '../ui/Toast';
import { IconButton, TopBar } from '../ui/TopBar';
import { HelpSheet } from './HelpScreen';

/** Opponent seats clockwise from the player (who sits at the bottom). */
const LAYOUT: Record<number, ViewStyle[]> = {
  1: [{ top: 0, left: '50%', marginLeft: -58 }],
  2: [{ top: 6, left: 18 }, { top: 6, right: 18 }],
  3: [{ top: 120, left: 0 }, { top: 0, left: '50%', marginLeft: -58 }, { top: 120, right: 0 }],
  4: [{ top: 130, left: 0 }, { top: 0, left: 40 }, { top: 0, right: 40 }, { top: 130, right: 0 }],
};

function header(st: GameState): [string, string] {
  if (st.phase === 'bet1') return ['Round 1 · before the draw', `Bets ${RULES.smallBet} · max ${RULES.maxRaises} raises`];
  if (st.phase === 'bet2') return ['Round 2 · after the draw', `Bets ${RULES.bigBet} · max ${RULES.maxRaises} raises`];
  if (st.phase === 'draw') return ['Draw', `Up to ${RULES.maxDraw} cards · ${RULES.maxDrawWithAce} if you keep an ace`];
  if (st.result?.kind === 'showdown') return ['Showdown', 'Best hand wins the pot'];
  return ['Hand over', st.result ? 'Everyone else folded' : `Next hand needs a ${RULES.ante}-chip ante`];
}

function actionLabel(a: Action): string {
  switch (a.type) {
    case 'check': return 'Check';
    case 'fold': return 'Fold';
    case 'bet': return `Bet ${a.amount}`;
    case 'call': return `Call ${a.amount}`;
    case 'raise': return `Raise to ${a.to}`;
    case 'allin': return `All in ${a.amount}`;
  }
}

function hint(st: GameState, legal: Action[]): string {
  const me = st.seats[0];
  const toCall = st.fullBet - me.inRound;
  const b = betSize(st);
  if (toCall <= 0) {
    if (legal.some((a) => a.type === 'allin')) return `You have ${me.chips} chips, less than the ${b} bet. Check, or go all in.`;
    return `Nobody has bet yet. Check to pass, or bet ${b}.`;
  }
  if (legal.length === 2 && legal[1].type === 'allin') return `You have ${me.chips} chips, less than the ${toCall} to call. All in: you can only win what you matched from each player.`;
  const raise = legal.find((a) => a.type === 'raise');
  if (raise) return `Call ${toCall} to stay in, or raise to ${raise.to}.`;
  if (st.raises >= RULES.maxRaises) return `Raise cap reached (${RULES.maxRaises} of ${RULES.maxRaises}). Call ${toCall} more or fold.`;
  return `Call ${toCall} to stay in, or fold.`;
}

export function TableScreen(props: {
  opponents: number; balance: number; animations: boolean; onBalance: (n: number) => void; onLeave: () => void; onSettings: () => void; settingsOpen: boolean; refilled?: boolean;
}) {
  const [helpOpen, setHelpOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const game = useGame({ opponents: props.opponents, balance: props.balance, paused: helpOpen || props.settingsOpen || leaving, animations: props.animations, onBalance: props.onBalance, refilled: props.refilled });
  const st = game.state;
  useGameSounds(st);
  const me = st.seats[0];
  const [marked, setMarked] = useState<number[]>([]);
  const [refused, setRefused] = useState<{ i: number; k: number } | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'error' | 'success' } | null>(null);

  useEffect(() => {
    setMarked([]);
    if (st.handNo === 0) return;
    setToast(game.justRefilled ? { text: `${fmt(RULES.startingChips)} free chips added`, tone: 'success' } : { text: st.notice || '', tone: 'info' });
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [st.handNo]);

  const [title, subtitle] = header(st);
  const myTurn = st.toAct === 0 && st.phase !== 'over';
  const legal = myTurn && st.phase !== 'draw' ? legalActions(st, 0) : [];
  const drawing = myTurn && st.phase === 'draw';
  const limit = drawLimit(me.cards, marked);

  const toggle = (i: number) => {
    if (!drawing) return;
    if (!canToggle(me.cards, marked, i)) {
      setRefused({ i, k: Date.now() });
      setToast({ text: `You can draw up to ${RULES.maxDraw} cards, or ${RULES.maxDrawWithAce} if you keep an ace.`, tone: 'error' });
      setTimeout(() => setToast(null), 2200);
      return;
    }
    setMarked((m) => (m.includes(i) ? m.filter((x) => x !== i) : [...m, i]));
  };

  const back = () => (chipsInPot(st) > 0 && !me.folded ? setLeaving(true) : props.onLeave());
  const waitingFor = st.toAct !== null && st.toAct !== 0 ? st.seats[st.toAct].name : null;
  const potSub = st.phase === 'bet1' || st.phase === 'bet2' ? `Bets ${betSize(st)} · Raises ${st.raises} of ${RULES.maxRaises}` : st.phase === 'draw' ? 'Betting round 1 done' : st.handNo ? '' : '';

  return (
    <Screen>
      <TopBar
        title={title}
        subtitle={subtitle}
        onBack={back}
        backLabel="Leave the table"
        right={
          <>
            <IconButton testID="table-settings" icon="⚙" label="Settings" onPress={props.onSettings} />
            <IconButton testID="table-help" icon="?" label="Help" ring onPress={() => setHelpOpen(true)} />
          </>
        }
      />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.felt}>
          <View style={styles.oval} />
          {st.seats.slice(1).map((s, k) => (
            <View key={k} style={[styles.seatPos, LAYOUT[st.seats.length - 1][k]]}>
              <SeatView seat={s} index={k + 1} dealer={st.dealer === k + 1} turn={st.toAct === k + 1} thinking={game.thinking === k + 1} dealKey={st.handNo} />
            </View>
          ))}
          <View style={styles.center} pointerEvents="none">
            <View style={styles.pot} accessible accessibilityLabel={`Pot ${st.pot} chips`} testID="pot">
              <Text style={styles.potText}>● Pot {fmt(st.pot)}</Text>
            </View>
            {potSub ? <Text style={styles.potSub}>{potSub}</Text> : null}
            <View style={{ marginTop: 8, minHeight: 34 }}>
              <Toast text={toast?.text || null} tone={toast?.tone} testID="toast" />
            </View>
          </View>
        </View>

        <View style={styles.me} accessible accessibilityLabel={`You, ${fmt(me.chips)} chips${st.dealer === 0 ? ', dealer' : ''}${me.label ? ', ' + me.label : ''}, in pot this round ${me.inRound}`}>
          <View>
            <Avatar name="You" color={colors.cream} size={34} ring={myTurn} />
            {st.dealer === 0 ? <Text style={styles.dealer}>D</Text> : null}
          </View>
          <Text style={styles.myChips} testID="my-chips">{fmt(me.chips)} chips</Text>
          {me.label ? <Text style={[styles.myLabel, me.labelKind === 'win' && { backgroundColor: colors.green, color: colors.ink }, me.labelKind === 'raise' && { color: colors.orange }]}>{me.label}</Text> : null}
          <Text style={styles.inPot}>In pot: {st.phase === 'over' ? 0 : me.inRound}</Text>
        </View>
        <PlayerHand
          cards={me.cards}
          marked={marked}
          canMark={drawing}
          folded={me.folded}
          onToggle={toggle}
          refusedIndex={refused?.i ?? null}
          refusedKey={refused?.k ?? 0}
          scoring={me.revealed && me.hand ? me.hand.scoring : undefined}
          won={!!st.result && st.result.winners.includes(0) && st.result.kind === 'showdown'}
          dealKey={st.handNo}
        />

        <View style={styles.bottom}>
          {st.phase === 'over' && st.result ? (
            <View style={styles.result} testID="result">
              <Text style={[styles.headline, { color: st.result.playerWon ? colors.green : colors.cream }]} accessibilityLiveRegion="polite">{st.result.headline}</Text>
              <Text style={styles.detail}>{st.result.detail}</Text>
              {st.result.pots.map((p, k) => (
                <View key={k} style={styles.potRow}>
                  <Text style={styles.potRowText}>{p.label} · {fmt(p.amount)}</Text>
                  <Text style={[styles.potRowText, { color: colors.gold }]}>
                    → {p.returned ? 'returned to ' : ''}{p.winners.map((w) => (w === 0 ? 'You' : st.seats[w].name)).join(' & ')}
                    {p.winners.length > 1 ? ` · ${p.shares.map(fmt).join(' / ')}` : ''}
                  </Text>
                </View>
              ))}
              {st.result.oddChipNote ? <Text style={styles.detail}>{st.result.oddChipNote}</Text> : null}
              <View style={styles.actions}>
                <Button testID="next-hand" label="Next Hand" onPress={game.nextHand} />
              </View>
            </View>
          ) : drawing ? (
            <>
              <Text style={styles.hint}>
                {marked.length ? `${marked.length} card${marked.length > 1 ? 's' : ''} marked · you can draw up to ${limit}` : `Tap the cards to throw away: up to ${limit}${limit === RULES.maxDraw ? `, or ${RULES.maxDrawWithAce} if you keep an ace` : ''}.`}
              </Text>
              <View style={styles.actions}>
                <Button testID="draw" label={marked.length ? `Draw ${marked.length}` : 'Stand Pat'} onPress={() => { game.playerDraw(marked); setMarked([]); }} />
              </View>
            </>
          ) : legal.length ? (
            <>
              <Text style={styles.hint} testID="hint">{hint(st, legal)}</Text>
              <View style={styles.actions}>
                {legal.map((a) => (
                  <Button key={a.type} testID={`action-${a.type}`} label={actionLabel(a)} kind={a.type === 'fold' ? 'dark' : 'gold'} onPress={() => game.playerAct(a)} />
                ))}
              </View>
            </>
          ) : (
            <>
              <Text style={styles.hint}>
                {me.folded ? 'You are out of this hand.' : me.allIn ? 'You are all in. The rest of the hand plays out without you acting.' : waitingFor && game.thinking ? `${waitingFor} is thinking…` : ''}
              </Text>
              <Text style={styles.status} testID="status">{waitingFor ? `Waiting for ${waitingFor}…` : ''}</Text>
            </>
          )}
        </View>
      </ScrollView>

      <HelpSheet visible={helpOpen} onClose={() => setHelpOpen(false)} />
      <Confirm
        visible={leaving}
        title="Leave the table?"
        body={`You have ${chipsInPot(st)} chips in this pot. Leaving now counts as a fold, so you lose them. Your other chips are saved on this phone.`}
        ok="Leave"
        cancel="Stay"
        onOk={() => { setLeaving(false); props.onLeave(); }}
        onCancel={() => setLeaving(false)}
      />
      <RefillSheet visible={game.needsRefill} balance={me.chips} onRefill={game.refill} onNotNow={props.onLeave} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  felt: { height: 330, marginHorizontal: 8, marginTop: 4 },
  oval: { position: 'absolute', top: 40, bottom: 10, left: 26, right: 26, borderRadius: 160, backgroundColor: colors.felt, borderWidth: 6, borderColor: colors.rim },
  seatPos: { position: 'absolute' },
  center: { position: 'absolute', top: 150, left: 0, right: 0, alignItems: 'center' },
  pot: { backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: colors.goldDark },
  potText: { color: colors.gold, fontWeight: '800', fontSize: 17 },
  potSub: { color: colors.cream, fontSize: 12, marginTop: 4, fontWeight: '600' },
  me: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginTop: 6 },
  dealer: { position: 'absolute', right: -8, bottom: -4, backgroundColor: colors.cream, color: colors.ink, width: 18, height: 18, borderRadius: 9, textAlign: 'center', fontSize: 11, fontWeight: '800', lineHeight: 18, overflow: 'hidden' },
  myChips: { color: colors.gold, fontWeight: '800', fontSize: 15 },
  myLabel: { color: colors.cream, fontWeight: '700', fontSize: 12, backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  inPot: { color: colors.muted, marginLeft: 'auto', fontWeight: '700', fontSize: 13 },
  bottom: { padding: 16, paddingTop: 30, marginTop: 'auto' },
  hint: { color: colors.cream, textAlign: 'center', fontSize: 14, marginBottom: 10, minHeight: 20 },
  status: { color: colors.muted, textAlign: 'center', fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10 },
  result: { backgroundColor: colors.panel, borderRadius: 18, padding: 16, borderTopWidth: 2, borderColor: colors.gold, gap: 6 },
  headline: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  detail: { color: colors.cream, textAlign: 'center', fontSize: 14 },
  potRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: colors.line, paddingTop: 6 },
  potRowText: { color: colors.cream, fontWeight: '700', fontSize: 13 },
});
