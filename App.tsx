import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, BackHandler, Modal, View } from 'react-native';
import { RULES } from './src/engine/rules';
import { HelpScreen } from './src/screens/HelpScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TableScreen } from './src/screens/TableScreen';
import { setSoundEnabled } from './src/services/sound';
import { deviceStorage } from './src/store/deviceStorage';
import { loadProfile, saveBalance, saveOpponents } from './src/store/profile';
import { loadSettings, saveSettings, Settings } from './src/store/settings';
import { MotionContext } from './src/ui/motion';
import { RefillSheet } from './src/ui/RefillSheet';
import { colors } from './src/ui/theme';

type Route = 'home' | 'table' | 'help' | 'settings';

export default function App() {
  const [ready, setReady] = useState(false);
  const [route, setRoute] = useState<Route>('home');
  const [balance, setBalance] = useState<number>(RULES.startingChips);
  const [opponents, setOpponents] = useState<number>(RULES.defaultOpponents);
  const [settings, setSettings] = useState<Settings>({ sound: true, animations: true });
  const [tableSettings, setTableSettings] = useState(false);
  const [homeRefill, setHomeRefill] = useState(false);
  const [tableKey, setTableKey] = useState(0);
  const [refilled, setRefilled] = useState(false);

  // Saved balance, opponent count and settings are loaded before Home renders.
  useEffect(() => {
    (async () => {
      const reduceMotion = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false);
      const [p, s] = await Promise.all([loadProfile(deviceStorage), loadSettings(deviceStorage, reduceMotion)]);
      setBalance(p.balance);
      setOpponents(p.opponents);
      setSettings(s);
      setSoundEnabled(s.sound);
      setReady(true);
    })();
  }, []);

  // Android back returns to Home (the table asks first through its own Back button).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tableSettings) {
        setTableSettings(false);
        return true;
      }
      if (route !== 'home') {
        setRoute('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [route, tableSettings]);

  const onBalance = useCallback((n: number) => {
    setBalance(n);
    saveBalance(deviceStorage, n).catch(() => {});
  }, []);
  const changeOpponents = (n: number) => {
    setOpponents(n);
    saveOpponents(deviceStorage, n).catch(() => {});
  };
  const changeSettings = (s: Settings) => {
    setSettings(s);
    setSoundEnabled(s.sound);
    saveSettings(deviceStorage, s).catch(() => {});
  };
  const play = () => {
    if (balance < RULES.ante) return setHomeRefill(true);
    setRefilled(false);
    setTableKey((k) => k + 1);
    setRoute('table');
  };

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }

  const settingsScreen = (onBack: () => void) => <SettingsScreen settings={settings} onChange={changeSettings} onBack={onBack} />;

  return (
    <MotionContext.Provider value={{ animations: settings.animations }}>
      <StatusBar style="light" />
      {route === 'home' ? (
        <>
          <HomeScreen balance={balance} opponents={opponents} onOpponents={changeOpponents} onPlay={play} onHelp={() => setRoute('help')} onSettings={() => setRoute('settings')} />
          <RefillSheet
            visible={homeRefill}
            balance={balance}
            onRefill={() => {
              setHomeRefill(false);
              onBalance(RULES.startingChips);
              setRefilled(true);
              setTableKey((k) => k + 1);
              setRoute('table');
            }}
            onNotNow={() => setHomeRefill(false)}
          />
        </>
      ) : null}
      {route === 'table' ? (
        <>
          <TableScreen
            key={tableKey}
            opponents={opponents}
            balance={balance}
            animations={settings.animations}
            onBalance={onBalance}
            onLeave={() => setRoute('home')}
            onSettings={() => setTableSettings(true)}
            settingsOpen={tableSettings}
            refilled={refilled}
          />
          <Modal visible={tableSettings} animationType="slide" onRequestClose={() => setTableSettings(false)}>
            {settingsScreen(() => setTableSettings(false))}
          </Modal>
        </>
      ) : null}
      {route === 'help' ? <HelpScreen onBack={() => setRoute('home')} /> : null}
      {route === 'settings' ? settingsScreen(() => setRoute('home')) : null}
    </MotionContext.Provider>
  );
}
