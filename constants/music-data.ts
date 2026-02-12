export const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export const SCALES = {
    "Major": [0, 2, 4, 5, 7, 9, 11],
    "Natural Minor": [0, 2, 3, 5, 7, 8, 10],
    "Harmonic Minor": [0, 2, 3, 5, 7, 8, 11],
    "major Pentatonic": [0, 2, 4, 7, 9],
    "Minor Pentatonic": [0, 3, 5, 7, 10],
    "Blues": [0, 3, 5, 6, 7, 10],
};

export const CHORDS = {
    "Major": [0, 4, 7],
    "Minor": [0, 3, 7],
    "7": [0, 4, 7, 10],
    "Maj7": [0, 4, 7, 11],
    "Min7": [0, 3, 7, 10],
    "Diminished": [0, 3, 6],
    "Augmented": [0, 4, 8],
};

export function getScaleNotes(root: string, scaleName: keyof typeof SCALES) {
    const rootIndex = NOTES.indexOf(root);
    if (rootIndex === -1) return [];
    const intervals = SCALES[scaleName];
    return intervals.map(interval => NOTES[(rootIndex + interval) % 12]);
}

export function getChordNotes(root: string, chordName: keyof typeof CHORDS) {
    const rootIndex = NOTES.indexOf(root);
    if (rootIndex === -1) return [];
    const intervals = CHORDS[chordName];
    return intervals.map(interval => NOTES[(rootIndex + interval) % 12]);
}
