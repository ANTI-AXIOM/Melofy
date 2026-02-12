import { StyleSheet, View } from 'react-native';

import Library from '@/components/Library';

export default function LibraryScreen() {
    return (
        <View style={styles.container}>
            <Library />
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
