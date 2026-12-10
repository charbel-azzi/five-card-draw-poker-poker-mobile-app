import { StyleSheet, Text, View } from 'react-native';
import { Seat } from '../engine/game';
import { Avatar } from './Avatar';
import { DealIn } from './DealIn';
import { PlayingCard } from './PlayingCard';
import { colors, fmt } from './theme';

const labelColor = (k: Seat['labelKind']) =>
  k === 'raise' ? colors.orange : k === 'win' ? colors.green : k === 'fold' ? colors.muted : k === 'allin' ? colors.red : colors.cream;

export function SeatView(props: { seat: Seat; index: number; dealer: boolean; turn: boolean; thinking: boolean; dealKey: number }) {
  const s = props.seat;
  const label = props.thinking ? '• • •' : s.label;
  const a11y = `${s.name}, ${fmt(s.chips)} chips${s.folded ? ', folded' : ''}${s.allIn ? ', all in' : ''}${props.dealer ? ', dealer' : ''}${props.thinking ? ', thinking' : ''}${s.label && !props.thinking ? ', ' + s.label : ''}`;
  return (
    <View style={styles.seat} testID={`seat-${props.index}`} accessible accessibilityLabel={a11y}>
      <View>
        <Avatar name={s.name} color={s.color} dim={s.folded} ring={props.turn} />
        {props.dealer ? <Text style={styles.dealer}>D</Text> : null}
      </View>
      <Text style={[styles.name, s.folded && { opacity: 0.5 }]}>{s.name}</Text>
      <Text style={[styles.chips, s.folded && { opacity: 0.5 }]}>{fmt(s.chips)}</Text>
      {s.isNew ? <Text style={styles.newTag}>New player</Text> : null}
      <View style={styles.cards}>
        {s.cards.map((c, i) => (
          <DealIn key={i} dealKey={props.dealKey} delay={i * 60}>
            <PlayingCard card={c} faceDown={!s.revealed} size={s.revealed ? 'mini' : 'mini'} dim={s.folded || (s.revealed && s.hand ? !s.hand.scoring[i] : false)} style={s.revealed && s.hand?.scoring[i] && s.labelKind === 'win' ? { borderColor: colors.green, borderWidth: 2 } : undefined} />
          </DealIn>
        ))}
      </View>
      {label ? <Text style={[styles.label, { color: props.thinking ? colors.cream : labelColor(s.labelKind) }]} numberOfLines={2}>{label}</Text> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  seat: { alignItems: 'center', width: 116 },
  dealer: { position: 'absolute', right: -8, bottom: -4, backgroundColor: colors.cream, color: colors.ink, width: 20, height: 20, borderRadius: 10, textAlign: 'center', fontSize: 12, fontWeight: '800', lineHeight: 20, overflow: 'hidden' },
  name: { color: colors.cream, fontWeight: '700', fontSize: 13, marginTop: 2, backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 8, borderRadius: 8 },
  chips: { color: colors.gold, fontWeight: '700', fontSize: 12 },
  newTag: { color: colors.ink, backgroundColor: colors.gold, fontSize: 10, fontWeight: '800', paddingHorizontal: 6, borderRadius: 6, overflow: 'hidden' },
  cards: { flexDirection: 'row', gap: 2, marginTop: 3 },
  label: { fontSize: 12, fontWeight: '700', marginTop: 3, textAlign: 'center', backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 6, borderRadius: 6, overflow: 'hidden' },
});
