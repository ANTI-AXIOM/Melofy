import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Utility object for handling data persistence using AsyncStorage.
 * AsyncStorage is like a small database on the phone where we can save simple data
 * (like settings or user preferences) that stays even after the app is closed.
 */
export const storage = {
    /**
     * Retrieves a string value from storage.
     * @param key - The unique name of the item to retrieve.
     * @returns The value stored, or null if it doesn't exist or there was an error.
     */
    getString: async (key: string) => {
        try {
            return await AsyncStorage.getItem(key);
        } catch (e) {
            console.error('Failed to load from storage', e);
            return null;
        }
    },
    /**
     * Saves a string value to storage.
     * @param key - The unique name for the item.
     * @param value - The value to save.
     */
    set: async (key: string, value: string) => {
        try {
            await AsyncStorage.setItem(key, value);
        } catch (e) {
            console.error('Failed to save to storage', e);
        }
    }
};
