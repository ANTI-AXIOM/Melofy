/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/use-color-scheme';

/**
 * A helper function to get the correct color based on the current theme (light or dark).
 * 
 * @param props - Optional overrides: you can specifically say "use red for light mode and blue for dark mode".
 * @param colorName - The name of the color from our Colors constant (e.g., 'text', 'background').
 * @returns The hex color string to use.
 */
export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark
) {
  // 1. Get the current theme (default to 'light' if unsure)
  const theme = useColorScheme() ?? 'light';

  // 2. Check if the caller provided a specific override for this theme
  const colorFromProps = props[theme];

  if (colorFromProps) {
    return colorFromProps;
  } else {
    // 3. Otherwise, return the standard color from our palette
    return Colors[theme][colorName];
  }
}
