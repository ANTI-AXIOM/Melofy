import { MD3DarkTheme, MD3LightTheme, configureFonts } from 'react-native-paper';
import { Colors } from './Colors';

/**
 * Confugure the default font family for the app to be 'Inter'.
 */
const fontConfig = {
  fontFamily: 'Inter_400Regular',
};

/**
 * Custom Light Theme for the app, extending React Native Paper's MD3 theme.
 * We override specific colors to match our defined color palette.
 */
export const MelofyLightTheme = {
  ...MD3LightTheme,
  fonts: configureFonts({ config: fontConfig }),
  colors: {
    ...MD3LightTheme.colors,
    primary: Colors.light.primary,
    secondary: Colors.light.secondary,
    background: Colors.light.background,
    surface: Colors.light.surface,
  },
};

/**
 * Custom Dark Theme for the app.
 */
export const MelofyDarkTheme = {
  ...MD3DarkTheme,
  fonts: configureFonts({ config: fontConfig }),
  colors: {
    ...MD3DarkTheme.colors,
    primary: Colors.dark.primary,
    secondary: Colors.dark.secondary,
    background: Colors.dark.background,
    surface: Colors.dark.surface,
  },
};
