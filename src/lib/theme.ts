import { useColorScheme } from 'react-native';

const light = {
  bg: '#faf7f0', card: '#ffffff', ink: '#1a1408', mute: '#6b604a', line: '#ece4d2', hint: '#bdb39e',
  gold: '#94690a', onGold: '#ffffff', yel: '#e2b54a', red: '#d9403f', soft: '#fbf1d9', dark: '#1a1408', darkInk: '#e9c25a',
};
const dark: typeof light = {
  bg: '#14110a', card: '#221c10', ink: '#f5efe0', mute: '#b3a689', line: '#3a3020', hint: '#6a604c',
  gold: '#e2b54a', onGold: '#1a1408', yel: '#e2b54a', red: '#e5534b', soft: '#3a2e12', dark: '#1a1408', darkInk: '#e9c25a',
};
export type Theme = typeof light;
export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
