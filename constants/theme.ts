import { MD3DarkTheme, MD3LightTheme, configureFonts } from 'react-native-paper';
import { Colors } from './Colors';

const fontConfig = {
  fontFamily: 'Inter_400Regular',
};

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
