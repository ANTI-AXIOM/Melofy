import PracticeTimer from '@/components/PracticeTimer';
import { StyleSheet, View } from 'react-native';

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
