// import { ABLETON_CLICK } from '@/constants/Sounds'; // Removed
import { AudioPlayer, createAudioPlayer } from 'expo-audio';
import { AutomationConfig, AutomationSheet } from './AutomationSheet';
import { PresetsSheet } from './PresetsSheet';
// import * as FileSystem from 'expo-file-system/legacy'; // Removed
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Platform, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { Text, useTheme } from 'react-native-paper'; // added Button for modal
import Animated, {
    cancelAnimation,
    runOnJS,
    useAnimatedProps,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, FeGaussianBlur, Filter, Path, Rect, TextPath, Text as TextSVG } from 'react-native-svg';

const AnimatedSvg = Animated.createAnimatedComponent(Svg);
const AnimatedFeOffset = Animated.createAnimatedComponent(require('react-native-svg').FeOffset);
const AnimatedRect = Animated.createAnimatedComponent(Rect);


const { width } = Dimensions.get('window');
const WHEEL_SIZE = Math.floor((width * 0.5) / 2) * 2;
const RADIUS = WHEEL_SIZE / 2;

export default function Metronome() {
    const [bpm, setBpm] = useState(120);
    const [isPlaying, setIsPlaying] = useState(false);
    const insets = useSafeAreaInsets();

    // Automation & Presets State
    const [isPresetsVisible, setIsPresetsVisible] = useState(false);
    const [isAutomationVisible, setIsAutomationVisible] = useState(false);
    const [automationConfig, setAutomationConfig] = useState<AutomationConfig | null>(null);

    // Ref for Automation Logic inside tick
    const automationBarsRef = useRef(0);
    const automationConfigRef = useRef<AutomationConfig | null>(null);

    // Engine Refs (Decoupled from State)
    const bpmRef = useRef(120);
    const isPlayingRef = useRef(false);

    // Sync Ref
    useEffect(() => {
        if (automationConfig?.enabled && automationConfig !== automationConfigRef.current) {
            // New automation started
            automationBarsRef.current = 0;
            if (automationConfig.startBpm !== bpm) {
                setBpm(automationConfig.startBpm);
                bpmRef.current = automationConfig.startBpm;
                // Reset rotation to match
                const radPerBpm = (2 * Math.PI) / 60;
                rotation.value = (automationConfig.startBpm - 120) * radPerBpm;
            }
        }
        automationConfigRef.current = automationConfig;
    }, [automationConfig, bpm]); // Added bpm to ensure sync if manual change happens

    // Sync isPlaying state to ref
    useEffect(() => {
        isPlayingRef.current = isPlaying;
        if (isPlaying) {
            // Reset beat on start? specific requirement check
            // For now we just sync state.
        } else {
            // Stop logic handled in main effect
        }
    }, [isPlaying]);

    // expo-audio Player Refs - Sound Pool
    const POOL_SIZE = 4;
    const soundPoolRef = useRef<AudioPlayer[]>([]);
    const soundUpPoolRef = useRef<AudioPlayer[]>([]);
    const poolIndexRef = useRef(0);

    // Preload both sounds into pools
    useEffect(() => {
        try {
            // Load Normal Click Pool
            const normalPool: AudioPlayer[] = [];
            for (let i = 0; i < POOL_SIZE; i++) {
                normalPool.push(createAudioPlayer(require('@/assets/Metronome.wav')));
            }
            soundPoolRef.current = normalPool;

            // Load Accent Click Pool
            const accentPool: AudioPlayer[] = [];
            for (let i = 0; i < POOL_SIZE; i++) {
                accentPool.push(createAudioPlayer(require('@/assets/MetronomeUp.wav')));
            }
            soundUpPoolRef.current = accentPool;

        } catch (error) {
            console.error('[Metronome] Failed to create audio players', error);
        }

        return () => {
            soundPoolRef.current.forEach(s => s.release());
            soundUpPoolRef.current.forEach(s => s.release());
        };
    }, []);

    // Time Signature Logic
    const [measure, setMeasure] = useState(4); // Numerator
    const [measureBottom, setMeasureBottom] = useState(4); // Denominator (1, 2, 4, 8, 16, 32)
    // REMOVED currentBeat state to avoid re-renders - Verified Clean
    const currentBeatRef = useRef(0);

    // Time Signature Refs for Engine
    const measureRef = useRef(4);
    useEffect(() => { measureRef.current = measure; }, [measure]);

    // Manual Input
    const [isEditingBpm, setIsEditingBpm] = useState(false);
    const [manualBpmText, setManualBpmText] = useState('');

    const timerRef = useRef<any>(null);
    const theme = useTheme();

    // Animation Values
    const rotation = useSharedValue(0);
    const scale = useSharedValue(1);
    const beatOpacity = useSharedValue(0);
    const isAccentShared = useSharedValue(0); // 1 = Accent, 0 = Normal
    const refreshTrigger = useSharedValue(0);

    // Note Length State & Logic
    const [noteLength, setNoteLength] = useState(1); // 1, 2, 3, 4 (1/4, 1/8, 1/3 triplet, 1/16)
    const [isNoteMenuVisible, setIsNoteMenuVisible] = useState(false);

    // Engine Refs for Notes
    const noteLengthRef = useRef(1);
    useEffect(() => { noteLengthRef.current = noteLength; }, [noteLength]);
    const subBeatRef = useRef(0); // Tracks subdivision progress (0 to noteLength-1)

    // Keep refresh oscillation running
    useEffect(() => {
        refreshTrigger.value = withRepeat(
            withTiming(1, { duration: 16 }),
            -1,
            true
        );
    }, []);

    // --- NOTCH SHADOW LOGIC ---

    const AnimatedRect = Animated.createAnimatedComponent(Rect);

    // --- NOTCH SHADOW LOGIC ---

    // Rect Geometry Animation
    const notchRectProps = useAnimatedProps(() => {
        const theta = rotation.value;
        const OFFSET_MAG = 1; // User requested 1, matches diff

        // Global Light Vector: Straight Down (0, 1)
        // Project onto Local Frame (Rotated by theta)
        // Local x component: sin(theta) * MAG
        // Local y component: cos(theta) * MAG

        const sx = OFFSET_MAG * Math.sin(theta);
        const sy = OFFSET_MAG * Math.cos(theta);

        // Gap Logic:
        // If shift is positive (Right/Down), start at shift (Gap on Left/Top).
        // If shift is negative (Left/Up), end early (Gap on Right/Bottom).

        const x = sx > 0 ? sx : 0;
        const width = 20 - Math.abs(sx);

        const y = sy > 0 ? sy : 0;
        const height = 50 - Math.abs(sy);

        return {
            x,
            y,
            width,
            height,
        };
    });

    // Native: Update SVG shadow props directly (Filter Offset)
    const notchSvgProps = useAnimatedProps(() => {
        const theta = rotation.value;
        const DX = 0; // Restore some filter offset
        const DY = 0;

        const nx = DX * Math.cos(theta) + DY * Math.sin(theta);
        const ny = -DX * Math.sin(theta) + DY * Math.cos(theta);

        return {
            dx: nx,
            dy: ny,
            opacity: 0.999 + refreshTrigger.value * 0.001
        };
    });

    // Gesture logic accumulator
    const previousTouchAngle = useSharedValue(0);

    // --- MAIN ENGINE LOOP ---
    // Self-correcting timer logic
    const nextNoteTimeRef = useRef<number>(0);

    useEffect(() => {
        if (isPlaying) {
            // Start Logic
            nextNoteTimeRef.current = Date.now() + (60000 / bpmRef.current);

            // Initial Play (Beat 1) is handled immediately by the Interact event usually, 
            // but here we just start the loop. 
            // Better UX: Play immediately on "Start".
            // We'll reset currentBeat to 0 so the first tick is Beat 1.
            currentBeatRef.current = 0;

            // Play first beat immediately
            tick();

            // The tick function schedules the *next* one.
            // We define tick inside to access latest refs, or use a persistent ref.
            // To avoid closure staleness without dependency updates, we use refs for EVERYTHING mutable.
        } else {
            clearTimeout(timerRef.current);
            currentBeatRef.current = 0;
            subBeatRef.current = 0; // Reset sub-beat
            // Reset visuals
            scale.value = 1;
            beatOpacity.value = 0;
        }
        return () => clearTimeout(timerRef.current);
    }, [isPlaying]); // Only restart loop if Play/Pause toggles. NOT on BPM change.

    // Manual BPM change handler needs to update ref
    const updateBpm = (newBpm: number) => {
        setBpm(newBpm);
        bpmRef.current = newBpm;
        rotation.value = (newBpm - 120) * RAD_PER_BPM;
    };


    const tick = () => {
        if (!isPlayingRef.current) return;

        const now = Date.now();
        // 1. Determine Beat Type
        // noteLengthRef.current: 1=Quarter, 2=Eighth, 3=Triplet, 4=Sixteenth
        // subBeatRef.current: 0..(N-1)

        const isMainBeat = subBeatRef.current === 0;

        if (isMainBeat) {
            // Advance Main Beat
            let nextBeat = (currentBeatRef.current % measureRef.current) + 1;
            currentBeatRef.current = nextBeat;

            // Visual Updates (SharedValue)
            isAccentShared.value = nextBeat === 1 ? 1 : 0;

            playSound(nextBeat);
        } else {
            playSound(0); // 0 = Sub-beat
        }

        // Advance Sub Beat
        subBeatRef.current = (subBeatRef.current + 1) % noteLengthRef.current;

        // 2. Automation Logic (Smooth) - Only run on Main Beats to keep math simple? 
        // Or run every tick for super smooth? Every tick is fine.
        // But logic relies on "per beat" increment.
        // We'll scale the increment by noteLength.

        if (automationConfigRef.current?.enabled) {
            const config = automationConfigRef.current;
            const totalBeatsInInterval = config.intervalBars * measureRef.current;
            // bpmPerBeat is change per MAIN beat.
            const bpmPerBeat = config.increment / totalBeatsInInterval;
            // bpmPerTick = bpmPerBeat / noteLength
            const bpmPerTick = bpmPerBeat / noteLengthRef.current;

            let newBpm = bpmRef.current + bpmPerTick;

            // Clamp
            if (config.increment > 0) newBpm = Math.min(newBpm, config.endBpm);
            else newBpm = Math.max(newBpm, config.endBpm);

            bpmRef.current = newBpm;

            // Visual Updates
            const radPerBpm = (2 * Math.PI) / 60;
            rotation.value = (newBpm - 120) * radPerBpm;

            // Update UI State (Throttled)
            if (Math.round(newBpm) !== bpm) {
                // Determine if we should update React state (expensive)
                // Maybe throttle this? For now, we keep it as it drives the text
                // But could optimize by not doing it every single tick if high subdivision
                setBpm(Math.round(newBpm));
            }
        }

        // 3. Schedule Next
        // Interval depends on BPM and Subdivisions
        // Base Interval (Quarter): 60000 / BPM
        // Sub Interval: Base / noteLength
        const baseInterval = 60000 / bpmRef.current;
        const subInterval = baseInterval / noteLengthRef.current;

        // Drift correction: handled by continuous projection
        if (currentBeatRef.current === 1 && isMainBeat && nextNoteTimeRef.current > now + 1000) {
            nextNoteTimeRef.current = now + subInterval;
        } else {
            nextNoteTimeRef.current += subInterval;
        }

        const delay = Math.max(0, nextNoteTimeRef.current - Date.now());
        timerRef.current = setTimeout(tick, delay);
    };

    const playSound = (beatNumber: number) => {
        try {
            // Cycle index
            const idx = poolIndexRef.current;
            poolIndexRef.current = (idx + 1) % POOL_SIZE;

            if (beatNumber === 1) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); // Distinct haptic
                const player = soundUpPoolRef.current[idx];
                if (player) {
                    player.seekTo(0);
                    player.play();
                }
            } else if (beatNumber === 0) {
                // Sub-beat
                const player = soundPoolRef.current[idx];
                if (player) {
                    player.seekTo(0);
                    player.play();
                }
            } else {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                const player = soundPoolRef.current[idx];
                if (player) {
                    player.seekTo(0);
                    player.play();
                }
            }

            // Visuals: Only animate on Main Beats (beatNumber > 0)
            if (beatNumber > 0) {
                scale.value = withSequence(
                    withTiming(1.3, { duration: 50 }), // Slightly punchier
                    withTiming(1, { duration: 100 })
                );
                beatOpacity.value = 1;
                beatOpacity.value = withTiming(0, { duration: 250 });
            }
        } catch (error) {
            console.error('[Metronome] Playback error:', error);
        }
    };



    // --- WHEEL GESTURE ---
    const MIN_BPM = 30;
    const MAX_BPM = 300;
    const RAD_PER_BPM = (2 * Math.PI) / 60;
    const MIN_ROTATION = (MIN_BPM - 120) * RAD_PER_BPM;
    const MAX_ROTATION = (MAX_BPM - 120) * RAD_PER_BPM;

    const panGesture = useMemo(() => Gesture.Pan()
        .onBegin((e) => {
            cancelAnimation(rotation);
            const x = e.x - RADIUS;
            const y = e.y - RADIUS;
            previousTouchAngle.value = Math.atan2(y, x);
        })
        .onUpdate((e) => {
            const x = e.x - RADIUS;
            const y = e.y - RADIUS;
            const currentAngle = Math.atan2(y, x);
            let delta = currentAngle - previousTouchAngle.value;
            if (delta > Math.PI) delta -= 2 * Math.PI;
            if (delta < -Math.PI) delta += 2 * Math.PI;

            // If dragging, likely want to pause? Or just let it change BPM live.
            // User requested smart logic, but simple tap first.
            // We just need to distinguish tap from drag.
            // Pan handles drag. We can check if total movement was small for tap?
            // Actually, Gesture.Tap() composed with Pan is cleaner but might conflict.
            // Let's use custom tap detection or compose explicit Tap.

            let nextRotation = rotation.value + delta;
            if (nextRotation > MAX_ROTATION) nextRotation = MAX_ROTATION;
            if (nextRotation < MIN_ROTATION) nextRotation = MIN_ROTATION;

            rotation.value = nextRotation;
            previousTouchAngle.value = currentAngle;

            const rawBpm = 120 + rotation.value / RAD_PER_BPM;
            const roundedBpm = Math.round(rawBpm);

            if (roundedBpm !== bpm) {
                runOnJS(setBpm)(roundedBpm);
                // Ref is synced via useEffect now
                if (roundedBpm % 5 === 0) runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
                else runOnJS(Haptics.selectionAsync)();
            }
        }), [rotation, RADIUS, previousTouchAngle, MAX_ROTATION, MIN_ROTATION, RAD_PER_BPM, bpm]);

    // Tap Gesture for Wheel
    const wheelTapGesture = useMemo(() => Gesture.Tap().onEnd(() => {
        runOnJS(setIsPlaying)(!isPlaying);
        runOnJS(Haptics.selectionAsync)();
    }), [isPlaying]);

    // Composed Gesture
    const wheelGesture = Gesture.Race(panGesture, wheelTapGesture);

    const wheelStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${rotation.value}rad` }]
    }));
    const beatIndicatorStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        opacity: beatOpacity.value
    }));

    // --- TIME SIG GESTURES ---
    // Drag Sensitivity: Require 20px drag to change
    const updateMeasure = useCallback((diff: number) => {
        setMeasure(prev => Math.min(32, Math.max(1, prev + diff)));
        Haptics.selectionAsync();
    }, []);

    const updateMeasureBottom = useCallback((diff: number) => {
        setMeasureBottom(prev => {
            const options = [1, 2, 4, 8, 16, 32];
            let idx = options.indexOf(prev);
            if (idx === -1) idx = 2; // default 4
            let newIdx = idx + diff;
            if (newIdx < 0) newIdx = 0;
            if (newIdx >= options.length) newIdx = options.length - 1;
            return options[newIdx];
        });
        Haptics.selectionAsync();
    }, []);

    // Numerator Pan
    const lastNumY = useSharedValue(0);
    const numPan = useMemo(() => Gesture.Pan().onBegin(() => { lastNumY.value = 0; })
        .onUpdate((e) => {
            if (Math.abs(e.translationY - lastNumY.value) > 30) { // Less sensitive (30px)
                const diff = (e.translationY - lastNumY.value) > 0 ? -1 : 1; // Drag Down = Dec, Drag Up = Inc
                runOnJS(updateMeasure)(diff);
                lastNumY.value = e.translationY;
            }
        }), [updateMeasure]);

    // Denominator Pan
    const lastDenY = useSharedValue(0);
    const denPan = useMemo(() => Gesture.Pan().onBegin(() => { lastDenY.value = 0; })
        .onUpdate((e) => {
            if (Math.abs(e.translationY - lastDenY.value) > 30) {
                const diff = (e.translationY - lastDenY.value) > 0 ? -1 : 1;
                runOnJS(updateMeasureBottom)(diff);
                lastDenY.value = e.translationY;
            }
        }), [updateMeasureBottom]);



    const handleBpmSubmit = useCallback(() => {
        const val = parseInt(manualBpmText);
        if (!isNaN(val) && val >= 30 && val <= 300) {
            setBpm(val);
            bpmRef.current = val;
            rotation.value = (val - 120) * RAD_PER_BPM;
        }
        setIsEditingBpm(false);
    }, [manualBpmText, rotation, RAD_PER_BPM]);

    // Modal removed, using inline state
    const [editField, setEditField] = useState<'numerator' | 'denominator' | null>(null);
    const numInputRef = useRef<TextInput>(null);
    const denInputRef = useRef<TextInput>(null);

    // Sync Ref - BPM Fix
    useEffect(() => {
        bpmRef.current = bpm;
    }, [bpm]);

    // Temp values for inline editing
    const [tempMeasure, setTempMeasure] = useState('4');
    const [tempMeasureBottom, setTempMeasureBottom] = useState('4');

    const saveNumerator = useCallback(() => {
        const val = parseInt(tempMeasure);
        if (!isNaN(val) && val > 0) setMeasure(Math.min(val, 32));
    }, [tempMeasure]);

    const saveDenominator = useCallback(() => {
        const val = parseInt(tempMeasureBottom);
        if (!isNaN(val) && val > 0) setMeasureBottom(Math.min(val, 32));
    }, [tempMeasureBottom]);

    const handleNumNext = useCallback(() => {
        saveNumerator();
        setEditField('denominator');
        setTimeout(() => denInputRef.current?.focus(), 50);
    }, [saveNumerator]);

    const wasEditingNumerator = useRef(false);

    const handleNumExit = useCallback(() => {
        saveNumerator();
        if (editField === 'numerator') {
            wasEditingNumerator.current = true;
            // Reset after delay to cover double-tap wait duration (~250ms) plus buffer
            setTimeout(() => { wasEditingNumerator.current = false; }, 600);
        }
        setEditField(null);
    }, [saveNumerator, editField]);

    const handleDenSubmit = useCallback(() => {
        saveDenominator();
        setEditField(null);
    }, [saveDenominator]);

    const denTapGesture = useMemo(() => Gesture.Tap().runOnJS(true).onEnd(() => {
        // Force save current field before switching
        if (editField === 'numerator') runOnJS(saveNumerator)();

        setTempMeasureBottom(String(measureBottom));
        setEditField('denominator');
    }), [measureBottom, editField, saveNumerator]);

    const numeratorTapGesture = useMemo(() => Gesture.Tap().onEnd(() => {
        // Force save current field before switching
        if (editField === 'denominator') runOnJS(saveDenominator)();

        runOnJS(setTempMeasure)(String(measure));
        runOnJS(setEditField)('numerator');
    }), [measure, editField, saveDenominator]);

    const bpmTapGesture = useMemo(() => Gesture.Tap().onEnd(() => {
        runOnJS(setManualBpmText)(String(bpm));
        runOnJS(setIsEditingBpm)(true);
    }), [bpm]);

    const handleOutsideTap = useCallback(() => {
        if (editField === 'numerator') handleNumExit();
        if (editField === 'denominator') handleDenSubmit();
        if (isEditingBpm) handleBpmSubmit();
        setEditField(null);
        setIsEditingBpm(false);
    }, [editField, handleNumExit, handleDenSubmit, isEditingBpm, handleBpmSubmit]);

    const rootTapGesture = useMemo(() => Gesture.Tap().onEnd(() => runOnJS(handleOutsideTap)()), [handleOutsideTap]);

    // Derived style for indicator
    const indicatorCoreStyle = useAnimatedStyle(() => {
        return {
            backgroundColor: isAccentShared.value === 1 ? '#b894ff' : '#8b54ff',
            width: withTiming(isAccentShared.value === 1 ? 20 : 16, { duration: 50 }),
            height: withTiming(isAccentShared.value === 1 ? 20 : 16, { duration: 50 }),
            borderRadius: withTiming(isAccentShared.value === 1 ? 10 : 8, { duration: 50 }),
        };
    });

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <GestureDetector gesture={rootTapGesture}>
                <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>

                    {/* Header Title */}
                    <View style={styles.headerTitleContainer}>
                        <Text variant="headlineLarge" style={styles.title}>Metronome</Text>
                    </View>

                    {/* Controls Row */}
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
                                        onBlur={handleNumExit} // Save on interaction/blur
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
                                                Haptics.selectionAsync();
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


                    {/* Beat Visualizer & Wheel */}
                    <Animated.View style={[styles.singleBeatIndicator, beatIndicatorStyle]}>
                        <Animated.View style={[
                            styles.indicatorCore,
                            indicatorCoreStyle
                        ]} />
                    </Animated.View>

                    <GestureDetector gesture={wheelGesture}>
                        <View style={styles.wheelWrapper}>


                            {/* Gradient Ring Wrapper */}
                            <LinearGradient
                                colors={['#D8B4FE', '#8b54ff']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 0, y: 0.75 }}
                                style={styles.gradientRing}
                            >
                                {/* Wheel Face */}
                                <View style={[styles.innerWheelBackground, { backgroundColor: '#fff', overflow: 'hidden' }]}>
                                    <Svg width={WHEEL_SIZE} height={WHEEL_SIZE} style={{ position: 'absolute' }}>
                                        <Defs>
                                            <Filter id="softInset" x="-20%" y="-20%" width="140%" height="140%">
                                                <FeGaussianBlur in="SourceGraphic" stdDeviation="10" />
                                            </Filter>
                                        </Defs>
                                        {/* Create an "outbound" ring and blur it inwards */}
                                        <Circle
                                            cx={(WHEEL_SIZE - 16) / 2}
                                            cy={(WHEEL_SIZE - 4) / 2}
                                            r={(WHEEL_SIZE - 4) / 2}
                                            fill="none"
                                            stroke="#cecece"
                                            strokeWidth={5}
                                            filter="url(#softInset)"
                                            opacity={1}
                                        />
                                    </Svg>
                                </View>

                                {/* Rotating Ticks */}
                                <Animated.View style={[styles.jogWheel, wheelStyle]}>
                                    {/* Notch Indicator - Vertical & Deep */}
                                    <View style={{
                                        position: 'absolute',
                                        top: 15,
                                        alignSelf: 'center',
                                        width: 20,
                                        height: 50,
                                        borderRadius: 8,
                                        backgroundColor: '#fff',
                                        overflow: 'hidden'
                                    }}>
                                        <AnimatedSvg width={20} height={50} animatedProps={notchSvgProps}>
                                            <Defs>
                                                <Filter id="notchInset" x="0%" y="0%" width="200%" height="200%">
                                                    <FeGaussianBlur in="SourceGraphic" stdDeviation="3" />
                                                    <AnimatedFeOffset animatedProps={notchSvgProps} />
                                                </Filter>
                                            </Defs>
                                            <AnimatedRect
                                                animatedProps={notchRectProps}
                                                rx={6}
                                                fill="none"
                                                stroke="#cecece"
                                                strokeWidth={1.5}
                                                filter="url(#notchInset)"
                                            />
                                        </AnimatedSvg>
                                    </View>
                                </Animated.View>
                            </LinearGradient>

                            {/* Curved Text Hint - Under Wheel */}
                            {!isPlaying && (
                                <Animated.View entering={require('react-native-reanimated').FadeIn} exiting={require('react-native-reanimated').FadeOut} style={{ position: 'absolute', top: -40, alignItems: 'center', justifyContent: 'center' }}>
                                    <Svg width={200} height={60} viewBox="0 0 200 60">
                                        <Defs>
                                            <Path
                                                id="curvePath"
                                                d="M 50,50 Q 100,25 150,50" // Quadratic curve for smile shape
                                                fill="none"
                                            />
                                        </Defs>
                                        <TextSVG fill="#cecece" fontSize="14" fontFamily="Inter_600SemiBold" textAnchor="middle">
                                            <TextPath href="#curvePath" startOffset="50%">
                                                Click Me
                                            </TextPath>
                                        </TextSVG>
                                    </Svg>
                                </Animated.View>
                            )}
                        </View>
                    </GestureDetector>

                    {/* Bottom Buttons */}
                    <View style={styles.bottomButtonContainer}>
                        <TouchableOpacity style={styles.bottomButton} onPress={() => setIsPresetsVisible(true)}>
                            <Text style={styles.bottomButtonText}>Presets</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.bottomButton} onPress={() => setIsAutomationVisible(true)}>
                            <Text style={styles.bottomButtonText}>Automate</Text>
                        </TouchableOpacity>
                    </View>

                    <PresetsSheet
                        visible={isPresetsVisible}
                        onDismiss={() => setIsPresetsVisible(false)}
                        currentConfig={{ bpm, measure }}
                        onLoad={(preset) => {
                            setBpm(preset.bpm);
                            bpmRef.current = preset.bpm;
                            setMeasure(preset.measure);
                            // Update rotation
                            const radPerBpm = (2 * Math.PI) / 60;
                            rotation.value = (preset.bpm - 120) * radPerBpm;
                        }}
                    />

                    <AutomationSheet
                        visible={isAutomationVisible}
                        onDismiss={() => setIsAutomationVisible(false)}
                        currentBpm={bpm}
                        isAutomationEnabled={!!automationConfig?.enabled}
                        onStop={() => setAutomationConfig(null)}
                        onStart={(config) => {
                            setAutomationConfig(config);
                            // Optionally start playing if not already?
                            // setIsPlaying(true); 
                        }}
                    />
                </View>
            </GestureDetector >
        </GestureHandlerRootView >
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        alignItems: 'center',
        paddingTop: 60,
    },
    headerTitleContainer: {
        width: '100%',
        alignItems: 'flex-start',
        paddingHorizontal: 30,
        marginBottom: 20,
    },
    title: {
        fontFamily: 'Inter_800ExtraBold',
        color: '#000',
        fontSize: 42,
        letterSpacing: -1,
        marginTop: 30,
    },
    controlsRow: {
        flexDirection: 'row',
        alignItems: 'flex-start', // Top align items like screenshot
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
        lineHeight: 32, // Tighter to be vertically closer
        width: 60,
        textShadowColor: '#cecece80',
        textShadowOffset: { width: 0, height: 5 },
        textShadowRadius: 5,
    },
    bpmContainer: {
        alignItems: 'center',
        minWidth: 100,
        width: 'auto', // Expanded for 3 digits
        height: 60, // Fixed height to prevent jumps
    },
    bpmText: {
        fontSize: 48,
        fontFamily: 'Inter_800ExtraBold',
        color: '#8b54ff',
        lineHeight: 52, // Increased to prevent clipping
        textAlign: 'center',
        fontVariant: ['tabular-nums'],
        textShadowColor: '#cecece80',
        textShadowOffset: { width: 0, height: 5 },
        textShadowRadius: 5,
        overflow: 'visible'
    },
    bpmInput: {
        padding: 0,
        margin: 0,
        height: 52, // Matches lineHeight of bpmText
    },
    bpmLabel: {
        fontSize: 18,
        fontFamily: 'Inter_400Regular',
        color: '#505050',
        marginTop: 0,
        lineHeight: 20,
        textTransform: 'uppercase',
        textShadowColor: '#cecece80',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 5,
        overflow: 'visible'
    },
    singleBeatIndicator: {
        height: 30,
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: 30,
        shadowColor: '#cecece',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.5,
        shadowRadius: 10
    },
    indicatorCore: {
        width: 16,
        height: 16,
        borderRadius: 8
    },
    indicatorNormal: {
        backgroundColor: '#8b54ff',
    },
    indicatorAccent: {
        backgroundColor: '#b894ff',
        width: 20,
        height: 20,
        borderRadius: 10
    },
    wheelWrapper: {
        width: WHEEL_SIZE,
        height: WHEEL_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
        shadowColor: "#cecece80",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 1,
        shadowRadius: 10,
        elevation: 8,
    },
    gradientRing: {
        width: WHEEL_SIZE - 4,
        height: WHEEL_SIZE - 4,
        borderRadius: (WHEEL_SIZE - 4) / 2,
        alignItems: 'center',
        justifyContent: 'center',
        // Drop shadow for the wheel
        ...Platform.select({
            android: { elevation: 8 },
            web: {
                // @ts-ignore
                boxShadow: '0px 10px 15px #cecece80',
            }
        })
    },
    innerWheelBackground: {
        position: 'absolute',
        width: WHEEL_SIZE - 16,
        height: WHEEL_SIZE - 16,
        borderRadius: (WHEEL_SIZE - 16) / 2,
        backgroundColor: 'transparent',
    },
    jogWheel: {
        width: WHEEL_SIZE,
        height: WHEEL_SIZE,
        borderRadius: WHEEL_SIZE / 2,
        backgroundColor: 'transparent',
    },
    centerPlayContainer: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10
    },
    playButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
    },
    inlineInput: {
        padding: 0,
        margin: 0,
        minWidth: 40,
        height: 32 // Matches lineHeight of timeSigNumber
    },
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
        shadowColor: "#cecece",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.33,
        shadowRadius: 5,
        elevation: 5,
        minWidth: 120,
        alignItems: 'center',
    },
    bottomButtonText: {
        fontSize: 16,
        fontFamily: 'Inter_400Regular', // Updated to match
        color: '#505050',
    },
    noteMenu: {
        position: 'absolute',
        top: 70, // Push down slightly to align better below the note
        backgroundColor: '#fff',
        borderRadius: 24, // More rounded 
        padding: 8,
        elevation: 8,
        shadowColor: '#cecece80', // Updated shadow color
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5, // Increased opacity for visibility with lighter color
        shadowRadius: 8,
        gap: 8,
        width: 60,
        alignItems: 'center',
        zIndex: 2000,
    },
    noteMenuItem: {
        borderRadius: 16,
        width: 44,
        height: 44, // Make it square
        alignItems: 'center',
        justifyContent: 'center',
    },
    noteMenuItemActive: {
        backgroundColor: '#8b54ff',
    },
    noteShadowContainer: {
        shadowColor: '#cececeff', // Updated shadow color
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 1, // Full opacity for the color string which includes alpha
        shadowRadius: 12,
        elevation: 10,
    }
});
