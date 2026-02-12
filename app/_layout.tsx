import { Inter_400Regular, Inter_800ExtraBold, useFonts } from '@expo-google-fonts/inter';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { PaperProvider } from 'react-native-paper';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

import { ToastProvider } from '@/components/ToastProvider';
import { MelofyDarkTheme, MelofyLightTheme } from '@/constants/theme';
import { setAudioModeAsync } from "expo-audio";

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

import { useKeepAwake } from 'expo-keep-awake';

export default function RootLayout() {
  useKeepAwake();
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? MelofyDarkTheme : MelofyLightTheme;

  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_800ExtraBold,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  // Configure Audio Session for playback in silent mode
  useEffect(() => {
    const configureAudio = async () => {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          staysActiveInBackground: true,
          interruptionMode: 'doNotMix',
          shouldDuckAndroid: true,
          // playThroughEarpieceAndroid: false // Not typically needed/supported in new API the same way or defaults are fine
        });
      } catch (error) {
        console.warn("Failed to set audio mode", error);
      }
    };
    configureAudio();
  }, []);

  if (!loaded) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <PaperProvider theme={theme}>
        <ToastProvider>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          </Stack>
          <StatusBar style="dark" />
        </ToastProvider>
      </PaperProvider>
    </ThemeProvider>
  );
}
