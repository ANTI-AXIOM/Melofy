
import { Image } from 'expo-image';
import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS, useSharedValue } from 'react-native-reanimated';

// Hoisted to module scope to avoid GC pressure from re-creation
const DENOMINATOR_OPTIONS = [1, 2, 4, 8, 16, 32] as const;

interface MetronomeControlPanelProps {
    bpm: number;
    setBpm: (bpm: number) => void;
    measure: number;
    setMeasure: (m: number) => void;
    measureBottom: number;
    setMeasureBottom: (m: number) => void;
    noteLength: number;
    setNoteLength: (n: number) => void;
    // Callbacks for notifying parent of important changes if needed, 
    // or we just pass the setters.
    onBpmChange: (bpm: number) => void; // Used to update the engine ref
}

const MetronomeControlPanel = ({
    bpm,
    setBpm,
    measure,
    setMeasure,
    measureBottom,
    setMeasureBottom,
    noteLength,
    setNoteLength,
    onBpmChange
}: MetronomeControlPanelProps) => {

    // --- Time Sig Logic ---
    const updateMeasure = useCallback((diff: number) => {
        setMeasure(Math.min(32, Math.max(1, measure + diff)));

    }, [measure, setMeasure]);

    const updateMeasureBottom = useCallback((diff: number) => {
        let idx = DENOMINATOR_OPTIONS.indexOf(measureBottom as typeof DENOMINATOR_OPTIONS[number]);
        if (idx === -1) idx = 2; // default 4
        let newIdx = idx + diff;
        if (newIdx < 0) newIdx = 0;
        if (newIdx >= DENOMINATOR_OPTIONS.length) newIdx = DENOMINATOR_OPTIONS.length - 1;
        setMeasureBottom(DENOMINATOR_OPTIONS[newIdx]);

    }, [measureBottom, setMeasureBottom]);

    // Gestures
    const lastNumY = useSharedValue(0);
    const numPan = useMemo(() => Gesture.Pan().onBegin(() => { lastNumY.value = 0; })
        .onUpdate((e) => {
            if (Math.abs(e.translationY - lastNumY.value) > 30) {
                const diff = (e.translationY - lastNumY.value) > 0 ? -1 : 1;
                runOnJS(updateMeasure)(diff);
                lastNumY.value = e.translationY;
            }
        }), [updateMeasure, lastNumY]);

    const lastDenY = useSharedValue(0);
    const denPan = useMemo(() => Gesture.Pan().onBegin(() => { lastDenY.value = 0; })
        .onUpdate((e) => {
            if (Math.abs(e.translationY - lastDenY.value) > 30) {
                const diff = (e.translationY - lastDenY.value) > 0 ? -1 : 1;
                runOnJS(updateMeasureBottom)(diff);
                lastDenY.value = e.translationY;
            }
        }), [updateMeasureBottom, lastDenY]);


    // --- Editing State ---
    const [editField, setEditField] = useState<'numerator' | 'denominator' | null>(null);
    const [tempMeasure, setTempMeasure] = useState(String(measure));
    const [tempMeasureBottom, setTempMeasureBottom] = useState(String(measureBottom));
    const numInputRef = useRef<TextInput>(null);
    const denInputRef = useRef<TextInput>(null);

    const saveNumerator = useCallback(() => {
        const val = parseInt(tempMeasure);
        if (!isNaN(val) && val > 0) setMeasure(Math.min(val, 32));
    }, [tempMeasure, setMeasure]);

    const saveDenominator = useCallback(() => {
        const val = parseInt(tempMeasureBottom);
        if (!isNaN(val) && val > 0) setMeasureBottom(Math.min(val, 32));
    }, [tempMeasureBottom, setMeasureBottom]);

    const handleNumNext = useCallback(() => {
        saveNumerator();
        setEditField('denominator');
        setTempMeasureBottom(String(measureBottom)); // Refresh temp
        setTimeout(() => denInputRef.current?.focus(), 50);
    }, [saveNumerator, measureBottom]);

    const handleNumExit = useCallback(() => {
        saveNumerator();
        setEditField(null);
    }, [saveNumerator]);

    const handleDenSubmit = useCallback(() => {
        saveDenominator();
        setEditField(null);
    }, [saveDenominator]);


    // Taps
    const numeratorTapGesture = useMemo(() => Gesture.Tap().onEnd(() => {
        if (editField === 'denominator') runOnJS(saveDenominator)();
        runOnJS(setTempMeasure)(String(measure));
        runOnJS(setEditField)('numerator');
    }), [measure, editField, saveDenominator]);

    const denTapGesture = useMemo(() => Gesture.Tap().onEnd(() => {
        if (editField === 'numerator') runOnJS(saveNumerator)();
        runOnJS(setTempMeasureBottom)(String(measureBottom));
        runOnJS(setEditField)('denominator');
    }), [measureBottom, editField, saveNumerator]);


    // --- BPM Editing ---
    const [isEditingBpm, setIsEditingBpm] = useState(false);
    const [manualBpmText, setManualBpmText] = useState('');

    const handleBpmSubmit = useCallback(() => {
        const val = parseInt(manualBpmText);
        if (!isNaN(val) && val >= 30 && val <= 300) {
            setBpm(val);
            onBpmChange(val);
        }
        setIsEditingBpm(false);
    }, [manualBpmText, setBpm, onBpmChange]);

    const bpmTapGesture = useMemo(() => Gesture.Tap().onEnd(() => {
        runOnJS(setManualBpmText)(String(bpm));
        runOnJS(setIsEditingBpm)(true);
    }), [bpm]);


    // --- Note Menu ---
    const [isNoteMenuVisible, setIsNoteMenuVisible] = useState(false);

    return (
        <View style={styles.controlsRow}>
            {/* LEFT: Time Signature */}
            <View style={styles.sideControl}>
                <View style={styles.timeSigStack}>
                    {/* Numerator */}
                    {editField === 'numerator' ? (
                        <TextInput
                            ref={numInputRef}
                            style={[styles.timeSigNumber, styles.inlineInput]}
                            value={tempMeasure}
                            onChangeText={setTempMeasure}
                            keyboardType="number-pad"
                            returnKeyType="next"
                            onSubmitEditing={handleNumNext}
                            onBlur={handleNumExit}
                            autoFocus
                            selectTextOnFocus
                        />
                    ) : (
                        <GestureDetector gesture={numeratorTapGesture}>
                            <View>
                                <GestureDetector gesture={numPan}>
                                    <View style={styles.hitArea}><Text style={styles.timeSigNumber}>{measure}</Text></View>
                                </GestureDetector>
                            </View>
                        </GestureDetector>
                    )}

                    {/* Denominator */}
                    {editField === 'denominator' ? (
                        <TextInput
                            ref={denInputRef}
                            style={[styles.timeSigNumber, styles.inlineInput]}
                            value={tempMeasureBottom}
                            onChangeText={setTempMeasureBottom}
                            keyboardType="number-pad"
                            returnKeyType="done"
                            onSubmitEditing={handleDenSubmit}
                            onBlur={handleDenSubmit}
                            autoFocus
                            selectTextOnFocus
                        />
                    ) : (
                        <GestureDetector gesture={denTapGesture}>
                            <View>
                                <GestureDetector gesture={denPan}>
                                    <View style={styles.hitArea}><Text style={styles.timeSigNumber}>{measureBottom}</Text></View>
                                </GestureDetector>
                            </View>
                        </GestureDetector>
                    )}
                </View>
            </View>

            {/* CENTER: BPM */}
            <View style={styles.bpmContainer}>
                {isEditingBpm ? (
                    <TextInput
                        style={[styles.bpmText, styles.bpmInput]}
                        value={manualBpmText}
                        onChangeText={setManualBpmText}
                        keyboardType="number-pad"
                        autoFocus
                        onBlur={handleBpmSubmit}
                        onSubmitEditing={handleBpmSubmit}
                        selectionColor="#8b54ff"
                        maxLength={3}
                        allowFontScaling={false}
                    />
                ) : (
                    <GestureDetector gesture={bpmTapGesture}>
                        <Text style={styles.bpmText}>{bpm}</Text>
                    </GestureDetector>
                )}
                <Text style={styles.bpmLabel}>BPM</Text>
            </View>

            {/* RIGHT: Note Icon */}
            <View style={[styles.sideControl, { top: 5, zIndex: 1000 }]}>
                <TouchableOpacity onPress={() => setIsNoteMenuVisible(!isNoteMenuVisible)}>
                    <View style={styles.noteShadowContainer}>
                        <Image
                            source={
                                noteLength === 1 ? require('@/assets/images/fourth note.svg') :
                                    noteLength === 2 ? require('@/assets/images/eighth note.svg') :
                                        noteLength === 3 ? require('@/assets/images/triplet eighth note.svg') :
                                            require('@/assets/images/sixteenth note.svg')
                            }
                            style={{ width: 60, height: 60 }}
                            contentFit="contain"
                            tintColor="#8b54ff"
                        />
                    </View>
                </TouchableOpacity>

                {/* Menu */}
                {isNoteMenuVisible && (
                    <View style={styles.noteMenu}>
                        {[1, 2, 3, 4].map((v) => (
                            <TouchableOpacity
                                key={v}
                                style={[styles.noteMenuItem, noteLength === v && styles.noteMenuItemActive]}
                                onPress={() => {
                                    setNoteLength(v);
                                    setIsNoteMenuVisible(false);

                                }}
                            >
                                <Image
                                    source={
                                        v === 1 ? require('@/assets/images/fourth note.svg') :
                                            v === 2 ? require('@/assets/images/eighth note.svg') :
                                                v === 3 ? require('@/assets/images/triplet eighth note.svg') :
                                                    require('@/assets/images/sixteenth note.svg')
                                    }
                                    style={{ width: 24, height: 36 }}
                                    contentFit="contain"
                                    tintColor={noteLength === v ? "#fff" : "#505050"}
                                />
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    controlsRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        width: 'auto',
        gap: 24,
        marginTop: '10%',
    },
    sideControl: {
        width: 'auto',
        alignItems: 'center',
        justifyContent: 'center',
    },
    timeSigStack: {
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        top: 5,
    },
    hitArea: {
        paddingVertical: 0,
    },
    timeSigNumber: {
        fontSize: 32,
        fontFamily: 'Inter_800ExtraBold',
        color: '#8b54ff',
        textAlign: 'center',
        lineHeight: 32,
        width: 60,
    },
    inlineInput: {
        padding: 0,
        margin: 0,
        minWidth: 40,
        height: 32
    },
    bpmContainer: {
        alignItems: 'center',
        minWidth: 100,
        width: 'auto',
        height: 60,
    },
    bpmText: {
        fontSize: 48,
        fontFamily: 'Inter_800ExtraBold',
        color: '#8b54ff',
        lineHeight: 52,
        textAlign: 'center',
        fontVariant: ['tabular-nums'],
        overflow: 'visible'
    },
    bpmInput: {
        padding: 0,
        margin: 0,
        height: 52,
    },
    bpmLabel: {
        fontSize: 18,
        fontFamily: 'Inter_400Regular',
        color: '#505050',
        marginTop: 0,
        lineHeight: 20,
        textTransform: 'uppercase',
        overflow: 'visible'
    },
    noteMenu: {
        position: 'absolute',
        top: 70,
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 8,
        elevation: 8,
        shadowColor: '#e7e7e7FF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 8,
        gap: 8,
        width: 60,
        alignItems: 'center',
        zIndex: 2000,
    },
    noteMenuItem: {
        borderRadius: 16,
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    noteMenuItemActive: {
        backgroundColor: '#8b54ff',
    },
    noteShadowContainer: {
        // Shadow removed
    }
});

export default memo(MetronomeControlPanel);
