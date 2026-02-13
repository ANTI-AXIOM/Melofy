import { useToast } from '@/components/ToastProvider';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { IconButton, Portal, Text, TextInput, useTheme } from 'react-native-paper';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface AutomationConfig {
    enabled: boolean;
    startBpm: number;
    endBpm: number;
    increment: number;
    intervalBars: number;
}

interface AutomationSheetProps {
    visible: boolean;
    onDismiss: () => void;
    onStart: (config: AutomationConfig) => void;
    onStop: () => void;
    currentBpm: number;
    isAutomationEnabled: boolean;
}

/**
 * AutomationSheet Component
 * 
 * Configures the "Speed Trainer" or Automation feature of the Metronome.
 * 
 * Mechanism:
 * - Allows user to set Start BPM, End BPM, Increment Amount, and Interval (Bars).
 * - calculated values are passed back to the Metronome engine to automatically 
 *   adjust tempo while playing.
 */
export function AutomationSheet({ visible, onDismiss, onStart, onStop, currentBpm, isAutomationEnabled }: AutomationSheetProps) {
    const theme = useTheme();
    const { showToast } = useToast();
    const [startBpm, setStartBpm] = useState(currentBpm.toString());
    const [endBpm, setEndBpm] = useState((currentBpm + 20).toString());
    const [increment, setIncrement] = useState('5');
    const [intervalBars, setIntervalBars] = useState('4');

    const [showModal, setShowModal] = useState(visible);
    const [showContent, setShowContent] = useState(visible);

    useEffect(() => {
        if (visible) {
            setShowModal(true);
            requestAnimationFrame(() => setShowContent(true));
            // Reset logic if needed, or keep previous state
            setStartBpm(currentBpm.toString());
            setEndBpm((currentBpm + 20).toString());
        } else {
            setShowContent(false);
            const timer = setTimeout(() => {
                setShowModal(false);
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [visible, currentBpm]);

    const handleStart = () => {
        const start = parseInt(startBpm) || currentBpm;
        const end = parseInt(endBpm) || (start + 20);
        const inc = parseInt(increment) || 5;
        const bars = parseInt(intervalBars) || 4;

        onStart({
            enabled: true,
            startBpm: start,
            endBpm: end,
            increment: inc,
            intervalBars: bars
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast('Automation started', 'success');
    };

    const keyboardHeight = useSharedValue(0);
    const buttonScale = useSharedValue(1);

    const animatedButtonStyle = useAnimatedStyle(() => ({
        transform: [{ scale: buttonScale.value }]
    }));

    useEffect(() => {
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

        const showSubscription = Keyboard.addListener(showEvent, (e) => {
            keyboardHeight.value = withTiming(e.endCoordinates.height, { duration: 300 });
        });
        const hideSubscription = Keyboard.addListener(hideEvent, () => {
            keyboardHeight.value = withTiming(0, { duration: 300 });
        });

        return () => {
            showSubscription.remove();
            hideSubscription.remove();
        };
    }, []);

    const animatedKeyboardStyles = useAnimatedStyle(() => ({
        paddingBottom: keyboardHeight.value,
    }));

    const insets = useSafeAreaInsets();

    if (!visible) return null;

    return (
        <Portal>
            <View style={[StyleSheet.absoluteFill, { zIndex: 100 }]} pointerEvents="box-none">
                <View style={styles.overlay}>
                    {/* Blur Backdrop */}
                    {showContent && (
                        <Animated.View
                            entering={FadeIn.duration(300)}
                            exiting={FadeOut.duration(300)}
                            style={StyleSheet.absoluteFill}
                        >
                            <TouchableOpacity
                                style={StyleSheet.absoluteFill}
                                onPress={onDismiss}
                                activeOpacity={1}
                            >
                                <BlurView
                                    intensity={30}
                                    style={StyleSheet.absoluteFill}
                                    tint="extraLight"
                                />
                            </TouchableOpacity>
                        </Animated.View>
                    )}

                    {/* Sheet Content Container - Animated Keyboard Handling */}
                    <Animated.View
                        style={[styles.sheetContainer, animatedKeyboardStyles]}
                        pointerEvents="box-none"
                    >
                        {showContent && (
                            <Animated.View
                                entering={SlideInDown.duration(300)}
                                exiting={SlideOutDown.duration(300)}
                                style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) + 20 }]}
                            >
                                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                                    <View>
                                        <View style={styles.header}>
                                            <Text style={styles.title}>Automation</Text>
                                            <IconButton icon="close" size={24} onPress={onDismiss} iconColor="#000" />
                                        </View>

                                        <Text style={styles.subtitle}>
                                            Automatically increase tempo over time to build speed and endurance.
                                        </Text>

                                        {/* Inputs */}
                                        <View style={styles.inputGroup}>
                                            <View style={styles.row}>
                                                <View style={styles.inputWrapper}>
                                                    <Text style={styles.label}>Start BPM</Text>
                                                    <View style={styles.inputContainer}>
                                                        <View style={styles.inputBorder}>
                                                            <TextInput
                                                                value={startBpm}
                                                                onChangeText={setStartBpm}
                                                                keyboardType="numeric"
                                                                style={styles.input}
                                                                mode="flat"
                                                                textColor="#8b54ff"
                                                                underlineColor="transparent"
                                                                activeUnderlineColor="transparent"
                                                                selectionColor="#8b54ff"
                                                            />
                                                        </View>
                                                    </View>
                                                </View>
                                                <View style={styles.inputWrapper}>
                                                    <Text style={styles.label}>Target BPM</Text>
                                                    <View style={styles.inputContainer}>
                                                        <View style={styles.inputBorder}>
                                                            <TextInput
                                                                value={endBpm}
                                                                onChangeText={setEndBpm}
                                                                keyboardType="numeric"
                                                                style={styles.input}
                                                                mode="flat"
                                                                textColor="#8b54ff"
                                                                underlineColor="transparent"
                                                                activeUnderlineColor="transparent"
                                                                selectionColor="#8b54ff"
                                                            />
                                                        </View>
                                                    </View>
                                                </View>
                                            </View>

                                            <View style={styles.row}>
                                                <View style={styles.inputWrapper}>
                                                    <Text style={styles.label}>Increase by</Text>
                                                    <View style={styles.suffixInputContainer}>
                                                        <View style={styles.inputBorder}>
                                                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 16 }}>
                                                                <TextInput
                                                                    value={increment}
                                                                    onChangeText={setIncrement}
                                                                    keyboardType="numeric"
                                                                    style={[styles.input, { flex: 1 }]}
                                                                    mode="flat"
                                                                    textColor="#8b54ff"
                                                                    underlineColor="transparent"
                                                                    activeUnderlineColor="transparent"
                                                                    selectionColor="#8b54ff"
                                                                />
                                                                <Text style={styles.suffix}>bpm</Text>
                                                            </View>
                                                        </View>
                                                    </View>
                                                </View>
                                                <View style={styles.inputWrapper}>
                                                    <Text style={styles.label}>Every</Text>
                                                    <View style={styles.suffixInputContainer}>
                                                        <View style={styles.inputBorder}>
                                                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 16 }}>
                                                                <TextInput
                                                                    value={intervalBars}
                                                                    onChangeText={setIntervalBars}
                                                                    keyboardType="numeric"
                                                                    style={[styles.input, { flex: 1 }]}
                                                                    mode="flat"
                                                                    textColor="#8b54ff"
                                                                    underlineColor="transparent"
                                                                    activeUnderlineColor="transparent"
                                                                    selectionColor="#8b54ff"
                                                                />
                                                                <Text style={styles.suffix}>bars</Text>
                                                            </View>
                                                        </View>
                                                    </View>
                                                </View>
                                            </View>

                                            <Pressable
                                                onPress={() => {
                                                    if (isAutomationEnabled) {
                                                        onStop();
                                                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                                        showToast('Automation stopped', 'info');
                                                    } else {
                                                        handleStart();
                                                    }
                                                }}
                                                onPressIn={() => {
                                                    buttonScale.value = withSpring(0.96, { damping: 50, stiffness: 500 });
                                                }}
                                                onPressOut={() => {
                                                    buttonScale.value = withSpring(1, { damping: 50, stiffness: 500 });
                                                }}
                                            >
                                                <Animated.View style={[
                                                    styles.startButton,
                                                    isAutomationEnabled && styles.stopButton,
                                                    {
                                                        height: 56,
                                                        justifyContent: 'center',
                                                        alignItems: 'center',
                                                        backgroundColor: isAutomationEnabled ? "#ff4d4d" : "#8b54ff"
                                                    },
                                                    animatedButtonStyle
                                                ]}>
                                                    <Text style={[styles.startButtonLabel, { color: '#fff' }]}>
                                                        {isAutomationEnabled ? "Stop Automation" : "Start Automation"}
                                                    </Text>
                                                </Animated.View>
                                            </Pressable>
                                        </View>
                                    </View>
                                </TouchableWithoutFeedback>
                            </Animated.View>
                        )}
                    </Animated.View>
                </View>
            </View>
        </Portal >
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
    },
    sheetContainer: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 24,
        elevation: 24,
        shadowColor: '#e7e7e7',
        shadowOffset: { width: 0, height: -5 },
        shadowOpacity: 0.25,
        shadowRadius: 24,
        width: '100%',
        maxHeight: '90%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
        marginTop: -8,
    },
    title: {
        fontFamily: 'Inter_800ExtraBold',
        fontSize: 28,
        color: '#000',
        letterSpacing: -0.5,
    },
    subtitle: {
        fontFamily: 'Inter_500Medium',
        fontSize: 16,
        color: '#666',
        marginBottom: 32,
        lineHeight: 22,
    },
    inputGroup: {
        gap: 16,
        marginBottom: 32,
    },
    row: {
        flexDirection: 'row',
        gap: 16,
    },
    inputWrapper: {
        flex: 1,
    },
    label: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 14,
        color: '#666',
        marginBottom: 8,
    },
    inputContainer: {
        backgroundColor: '#fff',
        borderRadius: 16,
        overflow: 'hidden', // Clip corners
        height: 50,
    },
    input: {
        backgroundColor: 'transparent',
        height: 50,
        fontSize: 18,
        fontFamily: 'Inter_700Bold',
        textAlign: 'center',
    },
    suffixInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 16,
        overflow: 'hidden',
        height: 50,
    },
    suffix: {
        fontFamily: 'Inter_600SemiBold',
        color: '#999',
        fontSize: 14,
    },
    startButton: {
        borderRadius: 20,
        shadowColor: "#8b54ff",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
    },
    stopButton: {
        backgroundColor: '#ff4d4d',
        shadowColor: "#ff4d4d",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
    },
    startButtonLabel: {
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
        lineHeight: 24,
    },
    inputBorder: {
        width: '100%',
        height: '100%',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#e0e0e080', // Subtle border instead of shadow
        backgroundColor: '#fff'
    }
});
