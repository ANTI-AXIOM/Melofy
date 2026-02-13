import { Audio } from 'expo-av';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { Dimensions, Text as RNText, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, G, Line, Path, Stop, LinearGradient as SvgGradient } from 'react-native-svg';
import { WebView } from 'react-native-webview';

const { width } = Dimensions.get('window');
const GAUGE_WIDTH = width * 0.85;
const GAUGE_HEIGHT = GAUGE_WIDTH * 0.6; // Slightly more vertical space
const RADIUS = GAUGE_WIDTH / 2;

const AnimatedText = Animated.createAnimatedComponent(RNText);


/**
 * Tuner HTML & Logic
 * 
 * Since React Native does not natively support the Web Audio API (needed for 
 * fast FFT/AnalyserNode operations), we use a hidden WebView to run the 
 * audio processing logic in a JavaScript environment that supports it.
 * 
 * The `autoCorrelate` function is the core pitch detection algorithm.
 * It detects the fundamental frequency of the microphone input.
 */
const TUNER_HTML = `
<!DOCTYPE html>
<html>
<body>
<div id="debug"></div>
<script>
    const debug = document.getElementById('debug');
    let audioContext = null;
    let analyser = null;
    let mediaStreamSource = null;
    let bufferLength = 0;
    let dataArray = null;
    let isRunning = false;

    async function start() {
      if (isRunning) return;
      try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamSource = audioContext.createMediaStreamSource(stream);
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 2048;
        mediaStreamSource.connect(analyser);
        bufferLength = analyser.fftSize;
        dataArray = new Float32Array(bufferLength);
        isRunning = true;
        updatePitch();
      } catch (err) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ error: err.message }));
      }
    }

    function stop() {
        if (audioContext) {
            audioContext.close();
            audioContext = null;
        }
        isRunning = false;
    }

    function autoCorrelate(buf, sampleRate) {
      let size = buf.length;
      let rms = 0;
      for (let i = 0; i < size; i++) { const val = buf[i]; rms += val * val; }
      rms = Math.sqrt(rms / size);
      if (rms < 0.01) return -1;
      let r1 = 0, r2 = size - 1, thres = 0.2;
      for (let i = 0; i < size / 2; i++) if (Math.abs(buf[i]) < thres) { r1 = i; break; }
      for (let i = 1; i < size / 2; i++) if (Math.abs(buf[size - i]) < thres) { r2 = size - i; break; }
      buf = buf.slice(r1, r2);
      size = buf.length;
      let c = new Array(size).fill(0);
      for (let i = 0; i < size; i++) for (let j = 0; j < size - i; j++) c[i] = c[i] + buf[j] * buf[j + i];
      let d = 0; while (c[d] > c[d + 1]) d++;
      let maxval = -1, maxpos = -1;
      for (let i = d; i < size; i++) { if (c[i] > maxval) { maxval = c[i]; maxpos = i; } }
      let T0 = maxpos;
      if (maxpos > 0) {
        let x1 = c[T0 - 1], x2 = c[T0], x3 = c[T0 + 1];
        let a = (x1 + x3 - 2 * x2) / 2;
        let b = (x3 - x1) / 2;
        if (a) T0 = T0 - b / (2 * a);
      }
      return sampleRate / T0;
    }

    function updatePitch() {
      if (!isRunning) return;
      analyser.getFloatTimeDomainData(dataArray);
      const ac = autoCorrelate(dataArray, audioContext.sampleRate);
      if (ac !== -1) window.ReactNativeWebView.postMessage(JSON.stringify({ frequency: ac }));
      requestAnimationFrame(updatePitch);
    }
    
    // Listen for messages from React Native
    document.addEventListener("message", function(event) {
        if (event.data === "START") start();
        if (event.data === "STOP") stop();
    });
    // Also support window.addEventListener for some WebView versions
    window.addEventListener("message", function(event) {
        if (event.data === "START") start();
        if (event.data === "STOP") stop();
    });

    // Auto-start if loaded
    setTimeout(start, 500);
</script>
</body>
</html>
`;

const NOTE_STRINGS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/**
 * Converts a frequency (Hz) to the nearest Musical Note and Cents deviation.
 * Formula: noteNum = 12 * log2(freq / 440) + 69
 */
function getNote(frequency: number) {
  const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2)) + 69;
  const note = Math.round(noteNum);
  const cents = Math.floor((noteNum - note) * 100);
  return {
    note: NOTE_STRINGS[note % 12],
    octave: Math.floor(note / 12) - 1,
    cents,
    frequency
  };
}

/**
 * Tuner Component
 * 
 * Visualizes the pitch of audio input using a needle gauge and cents display.
 * 
 * Features:
 * - Request Microphone permissions via `expo-av`.
 * - Injects JS into a hidden WebView to process audio.
 * - Receives frequency data via `onMessage`.
 * - Animates the needle and color using `react-native-reanimated`.
 */
export default function Tuner() {
  const [pitchData, setPitchData] = useState<{ note: string, octave: number, cents: number, frequency: number } | null>(null);
  const needleAngle = useSharedValue(0);
  const centsShared = useSharedValue(0);

  const webViewRef = useRef<WebView>(null);
  const [permissionResponse, requestPermission] = Audio.usePermissions();

  // Manage Audio Permission and WebView Focus
  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const initAudio = async () => {
        try {
          await Audio.setAudioModeAsync({
            allowsRecordingIOS: true,
            playsInSilentModeIOS: true,
            staysActiveInBackground: true,
          });

          if (!permissionResponse?.granted) {
            const { status } = await requestPermission();
            if (status !== 'granted') {
              console.warn("Microphone permission denied");
              return;
            }
          }
          // Permission granted, start tuner engine
          setTimeout(() => {
            if (isActive && webViewRef.current) {
              webViewRef.current.injectJavaScript(`start(); true;`);
            }
          }, 500);
        } catch (e) {
          console.warn("Audio setup failed", e);
        }
      };

      initAudio();

      return () => {
        isActive = false;
        // Stop tuner engine when screen loses focus to save frequency
        webViewRef.current?.injectJavaScript(`stop(); true;`);
      };
    }, [permissionResponse, requestPermission])
  );

  const onMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.frequency) {
        const info = getNote(data.frequency);
        setPitchData(info);

        // Update interpolation values
        centsShared.value = withTiming(Math.abs(info.cents), { duration: 200 });

        // Map -50..+50 cents to -60..+60 degrees
        const targetAngle = (info.cents / 50) * 60;
        needleAngle.value = withSpring(targetAngle, { damping: 15, stiffness: 90 });
      }
      if (data.error) {
        console.warn("WebView Error:", data.error);
      }
    } catch (e) {
      console.warn("JSON Parse Error", e);
    }
  };

  const animatedNeedleStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${needleAngle.value}deg` }
    ]
  }));

  // Interpolate Color: 0->Purple, 15->Amber, 50->Red
  const useStatusColor = () => {
    return useAnimatedStyle(() => {
      const color = interpolateColor(
        centsShared.value,
        [0, 15, 50],
        ['#8b54ff', '#F59E0B', '#ff4d4d']
      );
      return { color };
    });
  };



  const useNeedleColorStyle = useAnimatedStyle(() => {
    const color = interpolateColor(
      centsShared.value,
      [0, 15, 50],
      ['#8b54ff', '#F59E0B', '#ff4d4d']
    );
    return { backgroundColor: color, shadowColor: color };
  });

  const statusColorStyle = useStatusColor();



  return (
    <View style={styles.container}>
      <View style={{ height: 0, width: 0, opacity: 0 }}>
        <WebView
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: TUNER_HTML }}
          onMessage={onMessage}
          javaScriptEnabled={true}
          mediaPlaybackRequiresUserAction={false}
        />
      </View>

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tuner</Text>
        <View style={styles.freqBadge}>
          <Text style={styles.freqText}>
            {pitchData ? `${pitchData.frequency.toFixed(1)} Hz` : '--- Hz'}
          </Text>
        </View>
      </View>

      <View style={styles.displayContainer}>
        {/* Huge Note Display - The Centerpiece */}
        <AnimatedText style={[styles.noteText, statusColorStyle]}>
          {pitchData ? pitchData.note : '-'}
        </AnimatedText>
        <Text style={styles.octaveText}>
          {pitchData ? pitchData.octave : ''}
        </Text>

        {/* Cents Info */}
        <View style={styles.centsContainer}>
          <AnimatedText style={[styles.centsText, statusColorStyle]}>
            {pitchData ? `${pitchData.cents > 0 ? '+' : ''}${pitchData.cents}` : '0'}
          </AnimatedText>
          <Text style={styles.centsLabel}>CENTS</Text>
        </View>
      </View>

      {/* The Premium Arc Gauge */}
      <View style={styles.gaugeContainer}>
        <Svg width={GAUGE_WIDTH} height={100} viewBox={`0 0 ${GAUGE_WIDTH} 100`}>
          <Defs>
            {/* Gradient for the trail - Static visualization of Pitch */}
            <SvgGradient id="arcGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#ff4d4d" stopOpacity={1} />
              <Stop offset="0.45" stopColor="#8b54ff" stopOpacity={1} />
              <Stop offset="0.55" stopColor="#8b54ff" stopOpacity={1} />
              <Stop offset="1" stopColor="#ff4d4d" stopOpacity={1} />
            </SvgGradient>
          </Defs>

          {/* Center marker */}
          <Line x1={GAUGE_WIDTH / 2} y1={0} x2={GAUGE_WIDTH / 2} y2={20} stroke="#8b54ff" strokeWidth={3} />

          {/* Main Curved Track */}
          <Path
            d={`M 10 60 Q ${GAUGE_WIDTH / 2} 10 ${GAUGE_WIDTH - 10} 60`}
            stroke="url(#arcGrad)"
            strokeWidth={8}
            fill="none"
            strokeLinecap="round"
          />

          {/* Tick marks along the curve */}
          <Line x1={20} y1={70} x2={20} y2={80} stroke="#DDD" strokeWidth={2} />
          <Line x1={GAUGE_WIDTH - 20} y1={70} x2={GAUGE_WIDTH - 20} y2={80} stroke="#DDD" strokeWidth={2} />
          <Text style={{ position: 'absolute', left: 10, bottom: 0, color: '#AAA', fontFamily: 'Inter_400Regular', fontSize: 12 }}>-50</Text>
          <Text style={{ position: 'absolute', right: 10, bottom: 0, color: '#AAA', fontFamily: 'Inter_400Regular', fontSize: 12 }}>+50</Text>

          {/* Needle */}
          <G x={GAUGE_WIDTH / 2} y={150}>
            <Animated.View style={animatedNeedleStyle}>
              {/* The Beam */}
              <Animated.View style={[{
                width: 4,
                height: 120,
                borderRadius: 2,
                marginTop: -140, // Move up to intersect arc
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.8,
                shadowRadius: 10
              }, useNeedleColorStyle]} />
            </Animated.View>
          </G>
        </Svg>
      </View>

      <View style={styles.footer}>
        <View style={styles.modePill}>
          <Text style={styles.modeText}>Chromatic</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff', // New background
    alignItems: 'center',
    paddingTop: 70,
  },
  header: {
    flexDirection: 'row',
    width: '100%',
    paddingHorizontal: 30,
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 40,
  },
  headerTitle: {
    fontFamily: 'Inter_800ExtraBold', // Font update
    fontSize: 42,
    color: '#000',
    letterSpacing: -0.5,
  },
  freqBadge: {
    backgroundColor: '#e5e5ea', // Updated badge
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12, // slightly reduced radius for standard feel? or kept high.
  },
  freqText: {
    fontVariant: ['tabular-nums'],
    fontFamily: 'Inter_800ExtraBold',
    color: '#505050',
  },
  displayContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  noteText: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 140,
    lineHeight: 140,
    textShadowColor: 'rgba(0,0,0,0.1)',
    textShadowOffset: { width: 0, height: 10 },
    textShadowRadius: 20,
  },
  octaveText: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 32,
    color: '#505050', // Updated Subtitle color
    position: 'absolute',
    right: -30,
    bottom: 40,
  },
  centsContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    marginTop: 10,
  },
  centsText: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 24,
    marginBottom: 0,
    fontVariant: ['tabular-nums'],
  },
  centsLabel: {
    fontFamily: 'Inter_400Regular', // Font update
    fontSize: 12,
    color: '#505050', // Updated label color
    letterSpacing: 1,
  },
  gaugeContainer: {
    width: GAUGE_WIDTH,
    height: 120,
    justifyContent: 'flex-start',
    overflow: 'hidden', // Clip the needle origin
  },
  footer: {
    marginTop: 'auto',
    marginBottom: 60,
  },
  modePill: {
    backgroundColor: '#FFF',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1, // Softened shadow
    shadowRadius: 10,
    elevation: 4,
  },
  modeText: {
    fontFamily: 'Inter_400Regular',
    color: '#000',
  }
});
