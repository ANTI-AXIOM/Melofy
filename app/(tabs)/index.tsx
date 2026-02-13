import { StyleSheet, View } from 'react-native';


import Metronome from '@/components/Metronome';

/**
 * Metronome Screen (Home)
 * 
 * Wraps the `Metronome` component.
 * This is the default screen when the app opens.
 */
export default function MetronomeScreen() {
  return (
    <View style={styles.container}>
      <Metronome />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginBottom: 20,
    fontWeight: 'bold',
  },
});
