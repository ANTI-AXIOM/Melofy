/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other colors defined in the theme which you can use.
 */

const tintColorLight = '#6200ea'; // Deep Purple
const tintColorDark = '#b388ff'; // Light Purple Accent

export const Colors = {
    light: {
        text: '#11181C',
        background: '#F5F5F7', // Off-white, distinct from white
        tint: tintColorLight,
        icon: '#687076',
        tabIconDefault: '#687076',
        tabIconSelected: tintColorLight,
        surface: '#FFFFFF',
        primary: '#6200ea',
        secondary: '#03DAC6', // Teal
        error: '#B00020',
    },
    dark: {
        text: '#ECEDEE',
        background: '#121212', // Material Dark
        tint: tintColorDark,
        icon: '#9BA1A6',
        tabIconDefault: '#9BA1A6',
        tabIconSelected: tintColorDark,
        surface: '#1E1E1E',
        primary: '#b388ff',
        secondary: '#03DAC6',
        error: '#CF6679',
    },
};
