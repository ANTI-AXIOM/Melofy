import React, { memo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface MetronomeFooterProps {
    onOpenPresets: () => void;
    onOpenAutomation: () => void;
}

const MetronomeFooter = ({ onOpenPresets, onOpenAutomation }: MetronomeFooterProps) => {
    return (
        <View style={styles.bottomButtonContainer}>
            <TouchableOpacity style={styles.bottomButton} onPress={onOpenPresets}>
                <Text style={styles.bottomButtonText}>Presets</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.bottomButton} onPress={onOpenAutomation}>
                <Text style={styles.bottomButtonText}>Automate</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    bottomButtonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: 'auto',
        marginTop: '15%',
        gap: 48
    },
    bottomButton: {
        backgroundColor: '#FFF',
        paddingVertical: 10,
        paddingHorizontal: 30,
        borderRadius: 15,
        shadowColor: "#e7e7e7",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.33,
        shadowRadius: 5,
        elevation: 5,
        minWidth: 120,
        alignItems: 'center',
    },
    bottomButtonText: {
        fontSize: 16,
        fontFamily: 'Inter_400Regular',
        color: '#505050',
    },
});

export default memo(MetronomeFooter);
