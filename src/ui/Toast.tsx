import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useMotion } from './motion';
import { colors } from './theme';

export function Toast(props: { text: string | null; tone?: 'info' | 'error' | 'success'; testID?: string }) {
  const { duration } = useMotion();
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!props.text) return;
    o.setValue(duration(1) ? 0 : 1);
    Animated.timing(o, { toValue: 1, duration: duration(180), useNativeDriver: false }).start();
  }, [props.text]);
  if (!props.text) return null;
  const bg = props.tone === 'error' ? colors.red : props.tone === 'success' ? colors.green : 'rgba(0,0,0,0.75)';
  return (
    <Animated.View style={[styles.t, { backgroundColor: bg, opacity: o }]} accessibilityLiveRegion="polite" testID={props.testID}>
      <Text style={[styles.text, props.tone === 'success' && { color: colors.ink }]}>{props.text}</Text>
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  t: { alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, maxWidth: '92%' },
  text: { color: colors.cream, fontSize: 13, fontWeight: '600', textAlign: 'center' },
});
