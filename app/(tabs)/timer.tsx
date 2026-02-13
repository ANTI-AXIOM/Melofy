import PracticeTimer from '@/components/PracticeTimer';
import { StyleSheet, View } from 'react-native';

/**
 * Timer Screen
 * 
 * Wraps the `PracticeTimer` component.
 * Accessible via the "Timer" tab.
 */
export default function TimerScreen() {
    return (
        <View style={styles.container}>
            <PracticeTimer />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
