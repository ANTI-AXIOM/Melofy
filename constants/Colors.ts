/**
 * This file defines the color palette for the application.
 * We define colors for both "light" (day mode) and "dark" (night mode) themes.
 * Using a central file for colors makes it easy to change the look of the app later.
 */

const tintColorLight = '#6200ea'; // Deep Purple - used for active elements in light mode
const tintColorDark = '#b388ff'; // Light Purple Accent - used for active elements in dark mode

export const Colors = {
    light: {
        text: '#11181C', // Almost black, easier on eyes than pure black
        background: '#F5F5F7', // Off-white background
        tint: tintColorLight, // Accent color
        icon: '#687076', // Gray for inactive icons
        tabIconDefault: '#687076',
        tabIconSelected: tintColorLight,
        surface: '#FFFFFF', // Cards and sheets background
        primary: '#6200ea', // Main brand color
        secondary: '#03DAC6', // Secondary accent (Teal)
        error: '#B00020', // Red for errors
    },
    dark: {
        text: '#ECEDEE', // Light gray text for dark mode
        background: '#121212', // Very dark gray (Material Design recommendation)
        tint: tintColorDark,
        icon: '#9BA1A6',
        tabIconDefault: '#9BA1A6',
        tabIconSelected: tintColorDark,
        surface: '#1E1E1E', // Slightly lighter dark for cards
        primary: '#b388ff',
        secondary: '#03DAC6',
        error: '#CF6679',
    },
};
