import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Card, cardName, isRed, rankLabel, SUIT_SYMBOL } from '../engine/cards';
import { colors } from './theme';

export function PlayingCard(props: { card?: Card; faceDown?: boolean; size?: 'mini' | 'small' | 'big'; dim?: boolean; highlight?: boolean; style?: ViewStyle }) {
  const size = props.size || 'small';
  const dims = size === 'big' ? { width: 64, height: 92 } : size === 'small' ? { width: 34, height: 48 } : { width: 22, height: 31 };
  if (props.faceDown || !props.card) {
    return <View style={[styles.card, dims, styles.back, props.dim && { opacity: 0.4 }, props.style]} accessibilityLabel="Face-down card" />;
  }
  const c = props.card;
  const color = isRed(c) ? colors.cardRed : colors.ink;
  return (
    <View accessibilityLabel={cardName(c)} style={[styles.card, dims, styles.face, size === 'big' && styles.bigFace, props.highlight && styles.hi, props.dim && { opacity: 0.45 }, props.style]}>
      <Text style={[styles.rank, { color }, size === 'big' ? { fontSize: 22 } : size === 'small' ? { fontSize: 13 } : { fontSize: 10 }]}>{rankLabel(c.rank)}</Text>
      <Text style={[{ color }, size === 'big' ? styles.bigSuit : size === 'small' ? { fontSize: 13 } : { fontSize: 10, lineHeight: 11 }]}>{SUIT_SYMBOL[c.suit]}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  card: { borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  face: { backgroundColor: colors.cream, borderWidth: 1, borderColor: '#d9cfb6' },
  back: { backgroundColor: '#7a2230', borderWidth: 2, borderColor: colors.cream },
  bigFace: { alignItems: 'flex-start', justifyContent: 'flex-start', padding: 6 },
  hi: { borderColor: colors.green, borderWidth: 3 },
  rank: { fontWeight: '800' },
  bigSuit: { fontSize: 30, lineHeight: 34 },
});
