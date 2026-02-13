
import { LinearGradient } from 'expo-linear-gradient';
import React, { memo, useMemo } from 'react';
import { Dimensions, Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
    cancelAnimation,
    FadeIn,
    FadeOut,
    runOnJS,
    SharedValue,
    useAnimatedStyle,
    useSharedValue
} from 'react-native-reanimated';
import Svg, { Defs, Path, TextPath, Text as TextSVG } from 'react-native-svg';

const { width } = Dimensions.get('window');
const WHEEL_SIZE = Math.floor((width * 0.5) / 2) * 2;
const RADIUS = WHEEL_SIZE / 2;

// Pre-computed constants (hoisted out of component)
const MIN_BPM = 30;
const MAX_BPM = 300;
const RAD_PER_BPM = (2 * Math.PI) / 60;
const MIN_ROTATION = (MIN_BPM - 120) * RAD_PER_BPM;
const MAX_ROTATION = (MAX_BPM - 120) * RAD_PER_BPM;

interface MetronomeWheelProps {
    bpm: number;
    setBpm: (bpm: number) => void;
    isPlaying: boolean;
    onTogglePlay: () => void;
    rotation: SharedValue<number>;
    onBpmChange: (newBpm: number) => void;
}

const MetronomeWheel = ({
    bpm,
    setBpm,
    isPlaying,
    onTogglePlay,
    rotation,
    onBpmChange
}: MetronomeWheelProps) => {

    const previousTouchAngle = useSharedValue(0);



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

            let nextRotation = rotation.value + delta;
            if (nextRotation > MAX_ROTATION) nextRotation = MAX_ROTATION;
            if (nextRotation < MIN_ROTATION) nextRotation = MIN_ROTATION;

            rotation.value = nextRotation;
            previousTouchAngle.value = currentAngle;

            const rawBpm = 120 + rotation.value / RAD_PER_BPM;
            const roundedBpm = Math.round(rawBpm);

            if (roundedBpm !== bpm) {
                runOnJS(onBpmChange)(roundedBpm);

            }
        }), [rotation, previousTouchAngle, bpm, onBpmChange]);

    const wheelTapGesture = useMemo(() => Gesture.Tap().onEnd(() => {
        runOnJS(onTogglePlay)();

    }), [onTogglePlay]);

    // Memoize the composed gesture so it isn't recreated every render
    const wheelGesture = useMemo(
        () => Gesture.Race(panGesture, wheelTapGesture),
        [panGesture, wheelTapGesture]
    );

    const wheelStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${rotation.value}rad` }]
    }));

    return (
        <GestureDetector gesture={wheelGesture}>
            <View style={styles.wheelWrapper}>
                <LinearGradient
                    colors={['#D8B4FE', '#8b54ff']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 0.75 }}
                    style={styles.gradientRing}
                >
                    {/* Replaced SVG Circle with a simple View border for performance */}
                    <View style={styles.innerWheelBackground}>
                    </View>

                    <Animated.View style={[styles.jogWheel, wheelStyle]}>
                        <View style={styles.notchIndicator} />
                    </Animated.View>
                </LinearGradient>

                {/* Curved Text Hint */}
                {!isPlaying && (
                    <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.hintContainer}>
                        <Svg width={200} height={60} viewBox="0 0 200 60">
                            <Defs>
                                <Path
                                    id="curvePath"
                                    d="M 50,50 Q 100,25 150,50"
                                    fill="none"
                                />
                            </Defs>
                            <TextSVG fill="#e7e7e7" fontSize="14" fontFamily="Inter_600SemiBold" textAnchor="middle">
                                <TextPath href="#curvePath" startOffset="50%">
                                    Click Me
                                </TextPath>
                            </TextSVG>
                        </Svg>
                    </Animated.View>
                )}
            </View>
        </GestureDetector>
    );
};

const styles = StyleSheet.create({
    wheelWrapper: {
        width: WHEEL_SIZE,
        height: WHEEL_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
        shadowColor: "#e7e7e7ff",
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
        ...Platform.select({
            android: { elevation: 0 },
            web: {
                // @ts-ignore
                boxShadow: '0px 10px 15px #e7e7e7ff',
            }
        })
    },
    innerWheelBackground: {
        position: 'absolute',
        width: WHEEL_SIZE - 16,
        height: WHEEL_SIZE - 16,
        borderRadius: (WHEEL_SIZE - 16) / 2,
        backgroundColor: '#fff',
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    jogWheel: {
        width: WHEEL_SIZE,
        height: WHEEL_SIZE,
        borderRadius: WHEEL_SIZE / 2,
        backgroundColor: 'transparent',
    },
    notchIndicator: {
        position: 'absolute',
        top: 15,
        alignSelf: 'center',
        width: 16,
        height: 40,
        borderColor: '#e7e7e7',
        borderWidth: 1,
        borderRadius: 8,
        backgroundColor: '#fff',
    },
    hintContainer: {
        position: 'absolute',
        top: -40,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default memo(MetronomeWheel);
