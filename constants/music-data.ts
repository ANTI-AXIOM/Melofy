/**
 * This file contains the music theory logic for the app.
 * It defines notes, scales, and chords, and provides functions to calculate them.
 */

// The 12 notes of the chromatic scale
export const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/**
 * Scale definitions using intervals (semitones from the root).
 * For example, a Major scale is constructed with intervals: 0 (root), 2, 4, 5, 7, 9, 11
 */
export const SCALES = {
    "Major": [0, 2, 4, 5, 7, 9, 11],
    "Natural Minor": [0, 2, 3, 5, 7, 8, 10],
    "Harmonic Minor": [0, 2, 3, 5, 7, 8, 11],
    "major Pentatonic": [0, 2, 4, 7, 9],
    "Minor Pentatonic": [0, 3, 5, 7, 10],
    "Blues": [0, 3, 5, 6, 7, 10],
};

/**
 * Chord definitions using intervals.
 * For example, a Major chord is the Root (0), Major Third (4), and Perfect Fifth (7).
 */
export const CHORDS = {
    "Major": [0, 4, 7],
    "Minor": [0, 3, 7],
    "7": [0, 4, 7, 10],
    "Maj7": [0, 4, 7, 11],
    "Min7": [0, 3, 7, 10],
    "Diminished": [0, 3, 6],
    "Augmented": [0, 4, 8],
};

/**
 * Calculates the notes in a scale.
 * @param root - The starting note (e.g., "C")
 * @param scaleName - The type of scale (e.g., "Major")
 * @returns An array of note names in the scale
 */
export function getScaleNotes(root: string, scaleName: keyof typeof SCALES) {
    const rootIndex = NOTES.indexOf(root);
    if (rootIndex === -1) return []; // Return empty if note not found

    const intervals = SCALES[scaleName];
    // Calculate each note in the scale by adding the interval to the root index
    // The % 12 ensures we wrap around if we go past "B"
    return intervals.map(interval => NOTES[(rootIndex + interval) % 12]);
}

/**
 * Calculates the notes in a chord.
 * @param root - The root note of the chord
 * @param chordName - The type of chord (e.g., "Major")
 * @returns An array of note names in the chord
 */
export function getChordNotes(root: string, chordName: keyof typeof CHORDS) {
    const rootIndex = NOTES.indexOf(root);
    if (rootIndex === -1) return [];

    const intervals = CHORDS[chordName];
    return intervals.map(interval => NOTES[(rootIndex + interval) % 12]);
}
