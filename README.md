# Melofy 🎵

Welcome to **Melofy**, a beautiful and feature-rich music practice companion app built with **React Native** and **Expo**.

This project is designed to be a perfect starting point for learning how to build high-quality mobile apps. It uses modern technologies like **TypeScript**, **Reanimated**, and **Expo Router**.

---

## 🌟 Features

- **Metronome**: A precise, self-correcting timing engine with a custom BPM wheel.
- **Tuner**: A chromatic tuner that uses your microphone to detect pitch (Web/iOS compatible).
- **Library**: An interactive dictionary of Musical Scales and Chords.
- **Practice Timer**: A simple stopwatch to track your sessions.
- **Speed Trainer**: Automate tempo changes to build speed and endurance.
- **Themes**: Beautiful Dark and Light modes.

---

## 🚀 Getting Started

Follow these steps to run the app on your computer:

1.  **Install Node.js**: Ensure you have Node.js installed (v18 or higher recommended).
2.  **Install Dependencies**:
    ```bash
    npm install
    ```
3.  **Start the App**:
    ```bash
    npx expo start
    ```
4.  **Run on Device**:
    - Download the **Expo Go** app on your iPhone or Android.
    - Scan the QR code shown in your terminal.

---

## 📂 Project Structure

Here is a quick overview of the most important files and folders:

- **`app/`**: Contains the screens and navigation structure (File-based routing).
  - `(tabs)/`: The main bottom tab screens (`index`, `tuner`, `library`, `timer`).
  - `_layout.tsx`: Global configuration (Fonts, Providers).
- **`components/`**: Reusable UI blocks and Feature Logic.
  - `Metronome.tsx`: The heart of the app. Handles timing and audio.
  - `Tuner.tsx`: Handles microphone input and pitch detection.
  - `ui/`: Generic UI components like `Button`, `IconSymbol`.
- **`constants/`**: Strategic "Magic Values" used throughout the app.
  - `Colors.ts`: Color palette for Light/Dark modes.
  - `music-data.ts`: Music theory database (Notes, Scales).
- **`hooks/`**: Custom React Hooks for shared logic.
  - `use-color-scheme.ts`: Detects if user prefers Dark Mode.
- **`utils/`**: Helper functions.
  - `storage.ts`: Saves data to your device (AsyncStorage).

---

## 🧠 Core Concepts for Beginners

If you are new to React Native, here are the key concepts used in Melofy:

### 1. Components
Everything you see on screen is a **Component**. Think of them as Lego bricks.
Example: `PracticeTimer.tsx` is a component that shows a timer. It is used inside the `TimerScreen`.

### 2. Props (Properties)
Props are how we pass data *down* to components.
Example: `<IconSymbol name="home" />` passes the string `"home"` to the icon component so it knows what to draw.

### 3. State (`useState`)
State is the "memory" of a component. When state changes, the component re-draws itself.
Example: `const [bpm, setBpm] = useState(120);` keeps track of the current tempo.

### 4. Effects (`useEffect`)
Effects run when the component mounts or when specific data changes.
Example: We use `useEffect` in the Metronome to start/stop the timer loop whenever `isPlaying` changes.

### 5. Refs (`useRef`)
Refs are like state, but changing them *doesn't* trigger a re-draw.
We use them in the Metronome engine to store the BPM so the timer loop can access the latest value without restarting.

---

## 🛠️ Tech Stack

- **Expo**: The framework that makes React Native easy.
- **React Native Paper**: Material Design UI library.
- **React Native Reanimated**: For buttery smooth 60fps animations.
- **Expo Audio / AV**: For playing sounds and recording audio.

---

## 📝 License

This project is open source and available under the MIT license. Feel free to use it to learn!
