import AsyncStorage from '@react-native-async-storage/async-storage';

export const storage = {
    getString: async (key: string) => {
        try {
            return await AsyncStorage.getItem(key);
        } catch (e) {
            console.error('Failed to load from storage', e);
            return null;
        }
    },
    set: async (key: string, value: string) => {
        try {
            await AsyncStorage.setItem(key, value);
        } catch (e) {
            console.error('Failed to save to storage', e);
        }
    }
};
