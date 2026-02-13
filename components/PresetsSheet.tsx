import { useToast } from '@/components/ToastProvider';
import { storage } from '@/utils/storage';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Keyboard, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { IconButton, Portal, Text, TextInput, useTheme } from 'react-native-paper';
import Animated, { FadeIn, FadeInDown, FadeOut, Layout, SlideInDown, SlideOutDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Preset {
    id: string;
    name: string;
    bpm: number;
    measure: number;
}

interface PresetsSheetProps {
    visible: boolean;
    onDismiss: () => void;
    onLoad: (preset: Preset) => void;
    currentConfig: { bpm: number; measure: number };
}

/**
 * PresetsSheet Component
 * 
 * A bottom sheet for managing Metronome presets.
 * 
 * Features:
 * - List saved presets using `FlatList`.
 * - Add new presets with the current BPM and Time Signature.
 * - Delete existing presets.
 * - Load a preset to update the global Metronome state.
 * - Persists data to `AsyncStorage` via `utils/storage`.
 */
export function PresetsSheet({ visible, onDismiss, onLoad, currentConfig }: PresetsSheetProps) {
    const theme = useTheme();
    const { showToast } = useToast();
    const [presets, setPresets] = useState<Preset[]>([]);
    const [newName, setNewName] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    const [showModal, setShowModal] = useState(visible);
    const [showContent, setShowContent] = useState(visible);

    useEffect(() => {
        if (visible) {
            setShowModal(true);
            requestAnimationFrame(() => setShowContent(true));
            loadPresets();
            setIsAdding(false);
            setNewName('');
        } else {
            setShowContent(false);
            const timer = setTimeout(() => {
                setShowModal(false);
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [visible]);

    const loadPresets = async () => {
        const json = await storage.getString('metronome_presets');
        if (json) {
            try {
                setPresets(JSON.parse(json));
            } catch (e) {
                console.error("Failed to parse presets", e);
            }
        }
    };

    const savePresets = async (newPresets: Preset[]) => {
        await storage.set('metronome_presets', JSON.stringify(newPresets));
        setPresets(newPresets);
    };

    const handleSave = async () => {
        if (!newName.trim()) return;
        const newPreset: Preset = {
            id: Date.now().toString(),
            name: newName.trim(),
            bpm: currentConfig.bpm,
            measure: currentConfig.measure,
        };
        await savePresets([...presets, newPreset]);
        setNewName('');
        setIsAdding(false);
        Keyboard.dismiss();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast('Preset saved!', 'success');
    };

    const handleDelete = async (id: string) => {
        Alert.alert(
            "Delete Preset",
            "Are you sure you want to delete this preset?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        await savePresets(presets.filter(p => p.id !== id));
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        showToast('Preset deleted', 'info');
                    }
                }
            ]
        );
    };

    const keyboardHeight = useSharedValue(0);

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

    const AnimatedBlurView = Animated.createAnimatedComponent(BlurView);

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
                                <View style={styles.header}>
                                    <Text style={styles.title}>Presets</Text>
                                    <IconButton icon="close" size={24} onPress={onDismiss} iconColor="#000" />
                                </View>

                                {/* Add New Section */}
                                <View style={styles.addSection}>
                                    {isAdding ? (
                                        <View style={styles.inputContainer}>
                                            <TextInput
                                                placeholder="Preset Name"
                                                value={newName}
                                                onChangeText={setNewName}
                                                style={styles.input}
                                                autoFocus
                                                mode="flat"
                                                underlineColor="transparent"
                                                activeUnderlineColor="transparent"
                                                textColor="#000"
                                                placeholderTextColor="#999"
                                            />
                                            <View style={styles.inputActions}>
                                                <IconButton
                                                    icon="check"
                                                    size={24}
                                                    containerColor="#8b54ff"
                                                    iconColor="white"
                                                    onPress={handleSave}
                                                />
                                            </View>
                                        </View>
                                    ) : (
                                        <TouchableOpacity style={styles.saveButton} onPress={() => setIsAdding(true)}>
                                            <Text style={styles.saveButtonText}>Save Current Settings</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>

                                {/* List */}
                                <FlatList
                                    data={presets}
                                    keyExtractor={item => item.id}
                                    contentContainerStyle={styles.listContent}
                                    keyboardDismissMode="on-drag"
                                    keyboardShouldPersistTaps="handled"
                                    renderItem={({ item, index }) => (
                                        <Animated.View
                                            entering={FadeInDown.delay(index * 100).duration(400)}
                                            layout={Layout.springify()}
                                            style={styles.itemRow}
                                        >
                                            <TouchableOpacity style={styles.itemInfo} onPress={() => {
                                                onLoad(item);
                                                onDismiss();
                                                Haptics.selectionAsync();
                                                showToast(`Loaded "${item.name}"`, 'success');
                                            }}>
                                                <Text style={styles.itemName}>{item.name}</Text>
                                                <Text style={styles.itemDetails}>{item.bpm} BPM  •  {item.measure}/4</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                onPress={() => {
                                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                                    handleDelete(item.id);
                                                }}
                                                style={{ padding: 8 }}
                                            >
                                                <Image
                                                    source={require('@/assets/images/delete.svg')}
                                                    style={{ width: 24, height: 24 }}
                                                    contentFit="contain"
                                                />
                                            </TouchableOpacity>
                                        </Animated.View>
                                    )}
                                    ListEmptyComponent={
                                        <View style={styles.emptyState}>
                                            <Image
                                                source={require('@/assets/images/double eighth note.svg')}
                                                style={{ width: 48, height: 48, marginBottom: 16, opacity: 0.3 }}
                                                contentFit="contain"
                                                tintColor="#000"
                                            />
                                            <Text style={styles.emptyText}>No presets saved yet.</Text>
                                            <Text style={styles.emptySubText}>Save your favorite tempos to access them quickly.</Text>
                                        </View>
                                    }
                                />
                            </Animated.View>
                        )}
                    </Animated.View>
                </View>
            </View>
        </Portal>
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
        marginBottom: 24,
        marginTop: -8,
    },
    title: {
        fontFamily: 'Inter_800ExtraBold',
        fontSize: 28,
        color: '#000',
        letterSpacing: -0.5,
    },
    addSection: {
        marginBottom: 24,
    },
    saveButton: {
        backgroundColor: '#8b54ff', // Primary color
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 16,
        shadowColor: "#8b54ff",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    saveButtonText: {
        fontFamily: 'Inter_600SemiBold',
        color: '#fff', // White text
        fontSize: 16,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F5F5F7',
        borderRadius: 16,
        paddingLeft: 16,
        paddingRight: 8,
        height: 56,
    },
    input: {
        flex: 1,
        backgroundColor: 'transparent',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 16,
        height: 56,
        paddingHorizontal: 0,
    },
    inputActions: {
        flexDirection: 'row',
    },
    listContent: {
        paddingBottom: 40,
    },
    itemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    itemInfo: {
        flex: 1,
    },
    itemName: {
        fontFamily: 'Inter_700Bold',
        fontSize: 18,
        color: '#1a1a1a',
        marginBottom: 4,
    },
    itemDetails: {
        fontFamily: 'Inter_500Medium',
        fontSize: 14,
        color: '#888',
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 60,
        opacity: 0.8,
    },
    emptyText: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 18,
        color: '#999',
        marginBottom: 8,
    },
    emptySubText: {
        fontFamily: 'Inter_500Medium',
        fontSize: 14,
        color: '#bbb',
        textAlign: 'center',
        paddingHorizontal: 40,
    },
});
