import { CHORDS, getChordNotes, getScaleNotes, NOTES, SCALES } from '@/constants/music-data';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Chip, Divider, SegmentedButtons, Text, useTheme } from 'react-native-paper';

/**
 * Library Component
 * 
 * An interactive dictionary for Musical Scales and Chords.
 * 
 * Functionality:
 * - Switch between 'Scales' and 'Chords' modes.
 * - Select a Root Note (C, C#, etc.).
 * - Select a Type (Major, Minor, Dorian, etc.).
 * - Visualizes the notes in the selected scale/chord using `constants/music-data`.
 */
export default function Library() {
    const [selectedRoot, setSelectedRoot] = useState("C");
    const [mode, setMode] = useState<"scales" | "chords">("scales");
    const [selectedType, setSelectedType] = useState<string>("Major");
    const theme = useTheme();

    const notes = mode === "scales"
        ? getScaleNotes(selectedRoot, selectedType as any)
        : getChordNotes(selectedRoot, selectedType as any);

    const types = mode === "scales" ? Object.keys(SCALES) : Object.keys(CHORDS);

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <LinearGradient
                colors={[theme.colors.background, theme.colors.surface]}
                style={StyleSheet.absoluteFill}
            />

            <View style={styles.selectorContainer}>
                <SegmentedButtons
                    value={mode}
                    onValueChange={val => { setMode(val as any); setSelectedType(val === "scales" ? "Major" : "Major"); }}
                    buttons={[
                        { value: 'scales', label: 'Scales' },
                        { value: 'chords', label: 'Chords' },
                    ]}
                    style={styles.segmentedButton}
                    density="medium"
                />

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rootScroll} contentContainerStyle={{ paddingHorizontal: 4 }}>
                    {NOTES.map(note => (
                        <Chip
                            key={note}
                            selected={selectedRoot === note}
                            onPress={() => setSelectedRoot(note)}
                            style={[styles.chip, selectedRoot === note && { backgroundColor: theme.colors.primaryContainer }]}
                            textStyle={selectedRoot === note && { color: theme.colors.onPrimaryContainer }}
                            showSelectedOverlay
                        >
                            {note}
                        </Chip>
                    ))}
                </ScrollView>

                <Divider style={{ marginVertical: 15, opacity: 0.2 }} />

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll} contentContainerStyle={{ paddingHorizontal: 4 }}>
                    {types.map(type => (
                        <Chip
                            key={type}
                            selected={selectedType === type}
                            onPress={() => setSelectedType(type)}
                            style={[styles.chip, selectedType === type && { backgroundColor: theme.colors.secondaryContainer }]}
                            textStyle={selectedType === type && { color: theme.colors.onSecondaryContainer }}
                            showSelectedOverlay
                        >
                            {type}
                        </Chip>
                    ))}
                </ScrollView>
            </View>

            <BlurView intensity={20} tint="systemMaterial" style={styles.resultContainer}>
                <Text variant="headlineMedium" style={[styles.resultTitle, { color: theme.colors.onSurface }]}>
                    {selectedRoot} {selectedType}
                </Text>

                {/* Visualizer - Styled as Piano Keys or Simple Blocks */}
                <View style={styles.notesContainer}>
                    {notes.map((note, index) => (
                        <View key={index} style={[styles.noteBox, {
                            backgroundColor: theme.colors.elevation.level3,
                            borderColor: theme.colors.primary,
                            borderWidth: 1,
                        }]}>
                            <Text variant="titleLarge" style={[styles.noteText, { color: theme.colors.primary }]}>{note}</Text>
                        </View>
                    ))}
                </View>
            </BlurView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    selectorContainer: {
        marginBottom: 20,
    },
    segmentedButton: {
        marginBottom: 16,
    },
    rootScroll: {
        maxHeight: 50,
        marginBottom: 8,
    },
    typeScroll: {
        maxHeight: 50,
    },
    chip: {
        marginRight: 8,
    },
    resultContainer: {
        flex: 1,
        padding: 24,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    resultTitle: {
        marginBottom: 40,
        fontWeight: '300',
        letterSpacing: 1,
    },
    notesContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 16,
    },
    noteBox: {
        width: 64,
        height: 64,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    noteText: {
        fontWeight: 'bold',
    }
});
