import { createContext, useContext } from 'react';

/** Animations setting: every animation reads its duration from here (0 when off, so things appear instantly). */
export const MotionContext = createContext<{ animations: boolean }>({ animations: true });

export function useMotion() {
  const { animations } = useContext(MotionContext);
  return { animations, duration: (ms: number) => (animations ? ms : 0) };
}
