import { useColorScheme } from 'react-native';
import colors from '@/constants/colors';

export type AppColors = typeof colors.light;

export function useColors(): AppColors {
  const scheme = useColorScheme();
  return scheme === 'dark' ? colors.dark : colors.light;
}
