import { ReactNode } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { colors } from './theme';

export function Screen(props: { children: ReactNode; felt?: boolean }) {
  return (
    <SafeAreaView style={[styles.root, props.felt && { backgroundColor: colors.felt2 }]}>
      <View style={styles.inner}>{props.children}</View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  inner: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
});
