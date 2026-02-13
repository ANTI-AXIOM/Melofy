import { IconSymbol } from '@/components/ui/icon-symbol';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

/**
 * A Custom Tab Bar component.
 * This replaces the standard navigation bar at the bottom of the screen.
 * It features a glassmorphism (blur) effect, animated selection indicators,
 * and custom icons.
 */
export function TabBar({ state, descriptors, navigation }: any) {
    // Safe area insets help us avoid overlapping with the home indicator on iPhone X+
    const insets = useSafeAreaInsets();

    // We track the layout (x position) of each tab to know where to slide the indicator
    const [layout, setLayout] = useState<({ x: number, width: number } | null)[]>(
        Array(state.routes.length).fill(null)
    );

    // Shared value for the animated indicator's X position
    const indicatorPosition = useSharedValue(0);

    // Called when a tab item is rendered and we know its size/position
    const handleLayout = (event: LayoutChangeEvent, index: number) => {
        const { x, width } = event.nativeEvent.layout;
        setLayout(prev => {
            const newLayout = [...prev];
            newLayout[index] = { x, width };
            return newLayout;
        });
    };

    // Whenever the active tab changes (state.index), we animate the indicator to the new position
    useEffect(() => {
        const activeLayout = layout[state.index];
        if (activeLayout) {
            // Center the indicator: x + width/2 - indicatorWidth/2
            // Indicator width is 44 (from styles)
            const targetX = activeLayout.x + activeLayout.width / 2 - 22;

            // withSpring creates a bouncy, natural physics-based animation
            indicatorPosition.value = withSpring(targetX, {
                damping: 15,
                stiffness: 150,
                mass: 0.5
            });
        }
    }, [state.index, layout]);

    const animatedIndicatorStyle = useAnimatedStyle(() => {
        return {
            transform: [{ translateX: indicatorPosition.value }],
            opacity: layout[state.index] ? 1 : 0 // Hide until measured
        };
    });

    return (
        <View style={[styles.container, { bottom: Math.max(insets.bottom, 10) }]}>
            {/* BlurView creates the frosted glass effect */}
            <BlurView intensity={90} tint="light" style={styles.blurContainer}>
                <View style={styles.content}>
                    {/* Floating Active Indicator (the light purple circle background) */}
                    <Animated.View style={[styles.activeIndicator, animatedIndicatorStyle]} />

                    {/* Loop through all the screens (tabs) to render them */}
                    {state.routes.map((route: any, index: number) => {
                        const { options } = descriptors[route.key];
                        const isFocused = state.index === index;

                        const onPress = () => {
                            const event = navigation.emit({
                                type: 'tabPress',
                                target: route.key,
                                canPreventDefault: true,
                            });

                            if (!isFocused && !event.defaultPrevented) {
                                navigation.navigate(route.name, route.params);
                                // Add haptic feedback (vibration) on tap for better feel
                                if (Platform.OS !== 'web') {
                                    Haptics.selectionAsync();
                                }
                            }
                        };

                        const onLongPress = () => {
                            navigation.emit({
                                type: 'tabLongPress',
                                target: route.key,
                            });
                        };

                        return (
                            <TabItem
                                key={route.key}
                                route={route}
                                isFocused={isFocused}
                                options={options}
                                onPress={onPress}
                                onLongPress={onLongPress}
                                onLayout={(e: LayoutChangeEvent) => handleLayout(e, index)}
                            />
                        );
                    })}
                </View>
            </BlurView>
        </View>
    );
}

/**
 * Renders a single tab button.
 */
function TabItem({ route, isFocused, options, onPress, onLongPress, onLayout }: any) {
    const scale = useSharedValue(1);

    // Animate the scale of the icon when focused
    useEffect(() => {
        if (isFocused) {
            scale.value = withSpring(1.1);
        } else {
            scale.value = withTiming(1);
        }
    }, [isFocused]);

    const animatedIconStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    // Icons mapping based on the route name
    let iconName: React.ComponentProps<typeof IconSymbol>['name'] = 'metronome.fill';
    if (route.name === 'index') iconName = 'metronome.fill';
    if (route.name === 'tuner') iconName = 'music.mic';
    if (route.name === 'library') iconName = 'book.fill';
    if (route.name === 'timer') iconName = 'clock.fill';

    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            testID={options.tabBarTestID}
            onPress={onPress}
            onLongPress={onLongPress}
            onLayout={onLayout}
            style={styles.tabItem}
            activeOpacity={0.8}
        >
            <View style={styles.iconContainer}>
                {/* Icon */}
                <Animated.View style={animatedIconStyle}>
                    {route.name === 'index' ? (
                        // Custom SVG for the index (Metronome) tab
                        <Svg width={26} height={26} viewBox="0 0 52.92 52.92">
                            <Path
                                d="M 26.760124 5.1138997 C 23.496289 5.2386136 20.38351 6.9180555 18.427816 9.7497925 C 16.917956 11.935984 16.254587 14.657799 15.423865 17.149858 L 11.367265 29.320691 C 9.6114794 34.590639 7.8362701 40.503338 13.022978 44.568339 C 15.924581 46.842421 19.53977 46.518576 23.008931 46.518608 L 31.475598 46.518608 C 36.721981 46.518503 41.889287 46.157349 44.033488 40.433191 C 45.220382 37.264655 44.310494 34.234516 43.292965 31.172774 C 42.402479 28.493304 41.461956 25.825684 40.64093 23.123136 A 5.953125 5.953125 0 0 1 36.870101 25.237219 L 30.418298 36.411731 C 29.379548 38.210899 27.094781 38.823007 25.295614 37.784257 C 23.496446 36.745507 22.884338 34.46074 23.923088 32.661572 L 30.444653 21.366138 A 5.953125 5.953125 0 0 1 30.089636 19.341455 A 5.953125 5.953125 0 0 1 34.99683 13.481348 L 36.37194 11.099581 C 35.964243 10.327414 35.343497 9.2615644 35.130672 8.9803304 C 34.674851 8.3779972 34.135606 7.8368198 33.550407 7.3602743 C 32.840575 6.782237 32.050852 6.3066442 31.209981 5.9453735 C 29.758349 5.3216948 28.243685 5.0572116 26.760124 5.1138997 z"
                                fill={isFocused ? '#8b54ff' : '#94a3b8'}
                            />
                            <Path
                                d="M 39.424984 12.240597 C 39.033461 12.230021 38.649852 12.428702 38.439514 12.793018 L 36.53162 16.097209 A 3.3072917 3.3072917 0 0 0 35.877913 16.032096 A 3.3072917 3.3072917 0 0 0 32.570622 19.339388 A 3.3072917 3.3072917 0 0 0 33.397445 21.526851 L 26.008232 34.325037 C 25.702286 34.854951 25.882427 35.528042 26.412341 35.833988 C 26.942255 36.139935 27.615347 35.959276 27.921293 35.429362 L 35.328076 22.600688 A 3.3072917 3.3072917 0 0 0 35.877913 22.64668 A 3.3072917 3.3072917 0 0 0 39.185205 19.339388 A 3.3072917 3.3072917 0 0 0 38.427112 17.23254 L 40.352576 13.89786 C 40.658522 13.367946 40.47838 12.694854 39.948466 12.388908 C 39.782868 12.2933 39.602948 12.245404 39.424984 12.240597 z"
                                fill={isFocused ? '#8b54ff' : '#94a3b8'}
                            />
                        </Svg>
                    ) : route.name === 'tuner' ? (
                        // Custom SVG for the Tuner tab
                        <Svg width={26} height={26} viewBox="0 0 243 189">
                            <Path
                                d="M 123.91211 19.265625 C 89.716084 19.265625 47.036064 39.290933 20.914062 61.703125 C 10.094349 70.98624 22.245704 86.241615 33.5 77 C 93.087813 28.068675 151.73119 27.207795 211.5 76 C 225.30313 87.268172 234.79551 72.295511 227 64.5 C 195.53202 33.032024 155.63128 19.265625 123.91211 19.265625 z M 122.83398 59.990234 C 122.169 59.986714 121.47609 60.825236 121.02734 62.5 C 117.50734 96.2326 114.42697 135.73991 112.02734 169.67969 C 111.94676 170.81941 112.37677 179.11719 122.53516 179.11719 C 132.78294 179.11719 132.58604 170.44384 132.52734 169.5 C 130.32992 134.16331 127.54575 97.867103 124.46875 62.533203 C 124.136 60.838599 123.49897 59.993754 122.83398 59.990234 z"
                                fill={isFocused ? '#8b54ff' : '#94a3b8'}
                            />
                        </Svg>
                    ) : (
                        // Standard Icon for other tabs
                        <IconSymbol
                            size={22}
                            name={iconName}
                            color={isFocused ? '#8b54ff' : '#94a3b8'} // Violet for active, Slate-400 for inactive
                        />
                    )}
                </Animated.View>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 100,
        overflow: 'visible', // Ensure shadow isn't clipped
        shadowColor: "#e7e7e7",
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.33,
        shadowRadius: 5,
    },
    blurContainer: {
        borderRadius: 35,
        overflow: 'hidden',
        width: 320,
        height: 70,
        // Refined Glass Effect
        backgroundColor: 'rgba(255, 255, 255, 0.9)', // Unified opacity
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.5)',
        // Sophisticated Shadow
        ...Platform.select({
            ios: {
                shadowColor: "#e7e7e7ff",
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.15,
                shadowRadius: 15,
            },
            android: {
                elevation: 10,
            },
            web: {
                // @ts-ignore
                boxShadow: '0px 10px 30px rgba(0, 0, 0, 0.1), 0px 0px 0px 1px rgba(255,255,255,0.5)'
            }
        })
    },
    content: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-evenly',
    },
    tabItem: {
        height: '100%',
        width: 60,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconContainer: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    activeIndicator: {
        position: 'absolute',
        width: 44,
        height: 44,
        backgroundColor: '#F3E8FF', // Very light violet
        borderRadius: 22,
        zIndex: -1, // Behind icons
        left: 0, // Animated via translateX
    }
});
