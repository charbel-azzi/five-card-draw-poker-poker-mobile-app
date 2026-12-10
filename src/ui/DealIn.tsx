import { ReactNode, useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { useMotion } from './motion';

/** Slides and fades a card in when it is dealt; instant with animations off. */
export function DealIn(props: { children: ReactNode; delay?: number; dealKey: string | number }) {
  const { animations, duration } = useMotion();
  const v = useRef(new Animated.Value(animations ? 0 : 1)).current;
  useEffect(() => {
    if (!animations) {
      v.setValue(1);
      return;
    }
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: duration(220), delay: props.delay || 0, useNativeDriver: false }).start();
  }, [props.dealKey, animations]);
  return (
    <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] }) }] }}>
      {props.children}
    </Animated.View>
  );
}
