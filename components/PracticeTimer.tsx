import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, FAB, Text, useTheme } from 'react-native-paper';

/**
 * PracticeTimer Component
 * 
 * A simple stopwatch to track practice sessions.
 * Visualized with a large blurred circle and digital time display.
 * 
 * Features:
 * - Start/Pause functionality
 * - Reset capability
 * - Background persistence (via ref) while component is mounted
 */
export default function PracticeTimer() {
    const [seconds, setSeconds] = useState(0);
    const [isActive, setIsActive] = useState(false);
    const intervalRef = useRef<any>(null);
    const theme = useTheme();

    useEffect(() => {
        if (isActive) {
            intervalRef.current = setInterval(() => {
                setSeconds(s => s + 1);
            }, 1000);
        } else {
            if (intervalRef.current) clearInterval(intervalRef.current);
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [isActive]);

    const toggleTimer = () => setIsActive(!isActive);
    const resetTimer = () => {
        setIsActive(false);
        setSeconds(0);
    };

    const formatTime = (totalSeconds: number) => {
        const hours = Math.floor(totalSeconds / 3600);
        const mins = Math.floor((totalSeconds % 3600) / 60);
        const secs = totalSeconds % 60;
        return `${hours > 0 ? `${hours}:` : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <LinearGradient
                colors={[theme.colors.tertiaryContainer, theme.colors.background]}
                style={StyleSheet.absoluteFill}
                start={{ x: 1, y: 0 }}
                end={{ x: 0, y: 1 }}
            />

            <BlurView intensity={20} tint="light" style={styles.timerCircle}>
                <Text variant="displayLarge" style={[styles.timeText, { color: theme.colors.primary }]}>
                    {formatTime(seconds)}
                </Text>
                <Text variant="labelLarge" style={[styles.label, { color: theme.colors.onSurfaceVariant }]}>
                    {isActive ? 'Practicing...' : 'Ready?'}
                </Text>
            </BlurView>

            <View style={styles.controls}>
                <FAB
                    icon={isActive ? "pause" : "play"}
                    style={{ backgroundColor: theme.colors.primary }}
                    color={theme.colors.onPrimary}
                    onPress={toggleTimer}
                    label={isActive ? "Pause" : "Start"}
                />
                <Button mode="text" onPress={resetTimer} style={styles.resetBtn} textColor={theme.colors.secondary}>
                    Reset
                </Button>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    timerCircle: {
        width: 280,
        height: 280,
        borderRadius: 140,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 60,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        overflow: 'hidden',
    },
    timeText: {
        fontWeight: 'bold',
        fontVariant: ['tabular-nums'],
    },
    label: {
        marginTop: 8,
        letterSpacing: 2,
        textTransform: 'uppercase',
        opacity: 0.6,
    },
    controls: {
        alignItems: 'center',
        gap: 20,
    },
    resetBtn: {
        marginTop: 10,
    }
});
