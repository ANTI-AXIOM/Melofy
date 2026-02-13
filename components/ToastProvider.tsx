
import { Ionicons } from '@expo/vector-icons';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Portal, Text } from 'react-native-paper';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ToastType = 'success' | 'error' | 'info';

interface ToastContextType {
    showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};

/**
 * ToastProvider Context and Hook
 * 
 * Implements a global toast notification system using React Context.
 * Allows any component in the app to show temporary success/error/info messages.
 * 
 * Uses `react-native-reanimated` for smooth entry/exit animations of the toast pill.
 */
export const ToastProvider = ({ children }: { children: ReactNode }) => {
    const [toast, setToast] = useState<{ message: string; type: ToastType; id: number } | null>(null);
    const insets = useSafeAreaInsets();

    const showToast = useCallback((message: string, type: ToastType = 'info') => {
        setToast({ message, type, id: Date.now() });
    }, []);

    // Clear toast after 3 seconds
    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => {
                setToast(null);
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            {toast && (
                <Portal>
                    <ToastMessage key={toast.id} message={toast.message} type={toast.type} insets={insets} />
                </Portal>
            )}
        </ToastContext.Provider>
    );
};

const ToastMessage = ({ message, type, insets }: { message: string; type: ToastType, insets: any }) => {

    // Determine colors
    const getColors = () => {
        switch (type) {
            case 'success': return { bg: '#4CAF50', icon: 'checkmark-circle' };
            case 'error': return { bg: '#FF5252', icon: 'alert-circle' };
            default: return { bg: '#2196F3', icon: 'information-circle' };
        }
    };

    const { bg, icon } = getColors();

    return (
        <Animated.View
            entering={FadeInUp.springify().damping(30).mass(0.8).stiffness(300)}
            exiting={FadeOutUp}
            style={[
                styles.toastContainer,
                {
                    top: insets.top + 10,
                    backgroundColor: bg
                }
            ]}
        >
            <Ionicons name={icon as any} size={24} color="white" style={styles.icon} />
            <Text style={styles.toastText}>{message}</Text>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    toastContainer: {
        position: 'absolute',
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 30,
        zIndex: 99999, // Ensure it's above everything including modals
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 6,
        maxWidth: '90%',
    },
    icon: {
        marginRight: 10,
    },
    toastText: {
        color: 'white',
        fontFamily: 'Inter_600SemiBold',
        fontSize: 15,
    },
});
