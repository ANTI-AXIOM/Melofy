import { StyleSheet, View } from 'react-native';

import Tuner from '@/components/Tuner';

/**
 * Tuner Screen
 * 
 * Wraps the `Tuner` component.
 * Accessible via the "Tuner" tab.
 */
export default function TunerScreen() {
    return (
        <View style={styles.container}>
            <Tuner />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    text: {
        fontSize: 20,
        fontWeight: 'bold',
    },
});
