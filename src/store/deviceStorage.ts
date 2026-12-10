import AsyncStorage from '@react-native-async-storage/async-storage';
import { KV } from './storage';

export const deviceStorage: KV = {
  getItem: (k) => AsyncStorage.getItem(k),
  setItem: (k, v) => AsyncStorage.setItem(k, v),
};
