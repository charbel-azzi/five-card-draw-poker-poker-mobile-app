import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, cardName } from '../engine/cards';
import { DealIn } from './DealIn';
import { useMotion } from './motion';
import { PlayingCard } from './PlayingCard';
import { colors } from './theme';

function HandCard(props: { card: Card; index: number; marked: boolean; canMark: boolean; dim: boolean; win?: boolean; kicker?: boolean; onPress: () => void; shakeKey: number; refused: boolean; dealKey: number }) {
  const { duration } = useMotion();
  const lift = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(lift, { toValue: props.marked || props.win ? 1 : 0, duration: duration(150), useNativeDriver: false }).start();
  }, [props.marked, props.win]);
  useEffect(() => {
    if (!props.refused) return;
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: duration(60), useNativeDriver: false }),
      Animated.timing(shake, { toValue: -1, duration: duration(60), useNativeDriver: false }),
      Animated.timing(shake, { toValue: 0, duration: duration(60), useNativeDriver: false }),
    ]).start();
  }, [props.shakeKey]);
  return (
    <DealIn dealKey={props.dealKey} delay={props.index * 70}>
      <Animated.View style={{ transform: [{ translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -22] }) }, { translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-6, 6] }) }] }}>
        <Pressable
          testID={`hand-card-${props.index}`}
          disabled={!props.canMark}
          onPress={props.onPress}
          accessibilityRole={props.canMark ? 'checkbox' : undefined}
          accessibilityState={props.canMark ? { checked: props.marked } : undefined}
          accessibilityLabel={`${cardName(props.card)}${props.marked ? ', marked to discard' : ''}`}
          style={[styles.wrap, props.marked && styles.marked]}
        >
          <PlayingCard card={props.card} size="big" dim={props.dim || props.kicker} highlight={props.win} />
          {props.marked ? <Text style={styles.tag}>DISCARD</Text> : null}
        </Pressable>
      </Animated.View>
    </DealIn>
  );
}

export function PlayerHand(props: { cards: Card[]; marked: number[]; canMark: boolean; folded: boolean; onToggle: (i: number) => void; refusedIndex: number | null; refusedKey: number; scoring?: boolean[]; won?: boolean; dealKey: number }) {
  return (
    <View style={styles.row} accessibilityLabel="Your cards">
      {props.cards.map((c, i) => (
        <HandCard
          key={i}
          card={c}
          index={i}
          dealKey={props.dealKey}
          marked={props.marked.includes(i)}
          canMark={props.canMark}
          dim={props.folded}
          win={props.won && props.scoring?.[i]}
          kicker={props.scoring ? !props.scoring[i] : false}
          onPress={() => props.onToggle(i)}
          shakeKey={props.refusedKey}
          refused={props.refusedIndex === i}
        />
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingTop: 26 },
  wrap: { borderRadius: 8, alignItems: 'center', minWidth: 48, minHeight: 48 },
  marked: { borderWidth: 2, borderColor: colors.gold, borderRadius: 9 },
  tag: { position: 'absolute', bottom: -18, color: colors.gold, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
});
