import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Text } from 'react-native-paper';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMetronomeEngine } from '@/hooks/useMetronomeEngine';
import { AutomationConfig, AutomationSheet } from './AutomationSheet';
import MetronomeControlPanel from './Metronome/MetronomeControlPanel';
import MetronomeFooter from './Metronome/MetronomeFooter';
import MetronomeWheel from './Metronome/MetronomeWheel';
import { PresetsSheet } from './PresetsSheet';

export default function Metronome() {
    const insets = useSafeAreaInsets();

    // ── Engine (owns ALL audio/timing) ──
    const engine = useMetronomeEngine();

    // ── UI-only state ──
    const [measure, setMeasure] = useState(4);
    const [measureBottom, setMeasureBottom] = useState(4);
    const [noteLength, setNoteLength] = useState(1);
    const [isPresetsVisible, setIsPresetsVisible] = useState(false);
    const [isAutomationVisible, setIsAutomationVisible] = useState(false);

    // Sync UI state changes into the engine
    const handleSetMeasure = useCallback((m: number) => {
        setMeasure(m);
        engine.setMeasure(m);
    }, [engine.setMeasure]);

    const handleSetNoteLength = useCallback((n: number) => {
        setNoteLength(n);
        engine.setNoteLength(n);
    }, [engine.setNoteLength]);

    // ── Animated styles ──
    const beatIndicatorStyle = useAnimatedStyle(() => ({
        transform: [{ scale: engine.scale.value }],
        opacity: engine.beatOpacity.value,
    }));

    const indicatorCoreStyle = useAnimatedStyle(() => {
        const accent = engine.isAccent.value === 1;
        return {
            backgroundColor: accent ? '#b894ff' : '#8b54ff',
            width: accent ? 20 : 16,
            height: accent ? 20 : 16,
            borderRadius: accent ? 10 : 8,
        };
    });

    const presetConfig = React.useMemo(
        () => ({ bpm: engine.displayBpm, measure }),
        [engine.displayBpm, measure]
    );

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>

                <View style={styles.headerTitleContainer}>
                    <Text variant="headlineLarge" style={styles.title}>Metronome</Text>
                </View>

                <MetronomeControlPanel
                    bpm={engine.displayBpm}
                    setBpm={(b: number) => engine.updateBpm(b)}
                    measure={measure}
                    setMeasure={handleSetMeasure}
                    measureBottom={measureBottom}
                    setMeasureBottom={setMeasureBottom}
                    noteLength={noteLength}
                    setNoteLength={handleSetNoteLength}
                    onBpmChange={engine.updateBpm}
                />

                <Animated.View style={[styles.singleBeatIndicator, beatIndicatorStyle]}>
                    <Animated.View style={[styles.indicatorCore, indicatorCoreStyle]} />
                </Animated.View>

                <MetronomeWheel
                    bpm={engine.displayBpm}
                    setBpm={(b: number) => engine.updateBpm(b)}
                    isPlaying={engine.isPlaying}
                    onTogglePlay={engine.togglePlay}
                    rotation={engine.rotation}
                    onBpmChange={engine.updateBpm}
                />

                <MetronomeFooter
                    onOpenPresets={() => setIsPresetsVisible(true)}
                    onOpenAutomation={() => setIsAutomationVisible(true)}
                />

                {isPresetsVisible && (
                    <PresetsSheet
                        visible={isPresetsVisible}
                        onDismiss={() => setIsPresetsVisible(false)}
                        currentConfig={presetConfig}
                        onLoad={(preset) => {
                            engine.updateBpm(preset.bpm);
                            handleSetMeasure(preset.measure);
                        }}
                    />
                )}

                {isAutomationVisible && (
                    <AutomationSheet
                        visible={isAutomationVisible}
                        onDismiss={() => setIsAutomationVisible(false)}
                        currentBpm={engine.displayBpm}
                        isAutomationEnabled={false}
                        onStop={() => engine.setAutomation(null)}
                        onStart={(config: AutomationConfig) => engine.setAutomation(config)}
                    />
                )}

            </View>
        </GestureHandlerRootView>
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
    singleBeatIndicator: {
        height: 30,
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: 30,
    },
    indicatorCore: {
        width: 16,
        height: 16,
        borderRadius: 8,
    },
});
