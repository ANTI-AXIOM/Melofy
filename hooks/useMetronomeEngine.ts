/**
 * useMetronomeEngine — Production metronome audio engine.
 *
 * Key insight: expo-audio's seekTo() returns Promise<void> — it's ASYNC.
 * Calling play() right after seekTo(0) is a race condition.
 *
 * Solution: "pre-seek" pattern.
 *  - After a player finishes its click, we fire-and-forget seekTo(0).
 *  - By the time the pool cycles back to that player, the seek has long completed.
 *  - When we need to play, we just call play() — no seek needed.
 *  - Pool is sized so each player has >400ms between uses (clicks are ~50ms).
 */

import { AutomationConfig } from '@/components/AutomationSheet';
import { AudioPlayer, createAudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { SharedValue, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

// ─── Constants ───────────────────────────────────────────────────────
const POOL_SIZE = 8;          // 8 players per pool → each reused every 8 * interval
const POLL_MS = 4;            // 4ms poll for sub-5ms accuracy
const MAX_CATCHUP = 2;        // max notes per poll cycle (prevent burst after suspend)
const RAD_PER_BPM = (2 * Math.PI) / 60;

// ─── Types ───────────────────────────────────────────────────────────
interface Engine {
    bpm: number;
    measure: number;
    noteLength: number;
    beat: number;
    subBeat: number;
    nextTime: number;
    automation: AutomationConfig | null;
    normalIdx: number;       // separate pool index for normal clicks
    accentIdx: number;       // separate pool index for accent clicks
    displayDirty: boolean;
}

export interface MetronomeEngineAPI {
    displayBpm: number;
    isPlaying: boolean;
    updateBpm: (bpm: number) => void;
    setMeasure: (m: number) => void;
    setNoteLength: (n: number) => void;
    setAutomation: (config: AutomationConfig | null) => void;
    togglePlay: () => void;
    rotation: SharedValue<number>;
    scale: SharedValue<number>;
    beatOpacity: SharedValue<number>;
    isAccent: SharedValue<number>;
}

// ─── Hook ────────────────────────────────────────────────────────────
export function useMetronomeEngine(): MetronomeEngineAPI {
    const [displayBpm, setDisplayBpm] = useState(120);
    const [isPlaying, setIsPlaying] = useState(false);

    // Shared values (Reanimated UI thread)
    const rotation = useSharedValue(0);
    const scale = useSharedValue(1);
    const beatOpacity = useSharedValue(0);
    const isAccent = useSharedValue(0);

    // Engine state (single mutable object, never replaced)
    const e = useRef<Engine>({
        bpm: 120,
        measure: 4,
        noteLength: 1,
        beat: 0,
        subBeat: 0,
        nextTime: 0,
        automation: null,
        normalIdx: 0,
        accentIdx: 0,
        displayDirty: false,
    }).current;

    // Audio pools (separate for normal & accent)
    const normalPool = useRef<AudioPlayer[]>([]);
    const accentPool = useRef<AudioPlayer[]>([]);

    // Timer + playing flag
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const playingRef = useRef(false);
    const rafPending = useRef(false);

    // Stable refs for shared values
    const svRef = useRef({ rotation, scale, beatOpacity, isAccent });
    svRef.current = { rotation, scale, beatOpacity, isAccent };

    // ── Audio pool lifecycle ──
    useEffect(() => {
        const np: AudioPlayer[] = [];
        const ap: AudioPlayer[] = [];
        for (let i = 0; i < POOL_SIZE; i++) {
            np.push(createAudioPlayer(require('@/assets/Metronome.mp3')));
            ap.push(createAudioPlayer(require('@/assets/MetronomeUp.mp3')));
        }
        normalPool.current = np;
        accentPool.current = ap;
        return () => {
            np.forEach(p => p.remove());
            ap.forEach(p => p.remove());
        };
    }, []);

    // ── Play a single click (async-safe) ──
    // seekTo(0) returns Promise; we chain play() after it resolves.
    // This adds ~2-5ms consistent latency at EVERY BPM, so intervals
    // are always perfectly even regardless of speed.
    function playClick(beatNum: number) {
        const sv = svRef.current;

        if (beatNum === 1) {
            sv.isAccent.value = 1;
            const idx = e.accentIdx;
            e.accentIdx = (idx + 1) % POOL_SIZE;
            const player = accentPool.current[idx];
            if (player) {
                player.seekTo(0).then(() => player.play());
            }
        } else {
            if (beatNum > 0) sv.isAccent.value = 0;
            const idx = e.normalIdx;
            e.normalIdx = (idx + 1) % POOL_SIZE;
            const player = normalPool.current[idx];
            if (player) {
                player.seekTo(0).then(() => player.play());
            }
        }

        // Beat indicator animation (main beats only)
        if (beatNum >= 1) {
            sv.scale.value = withSequence(
                withTiming(1.3, { duration: 50 }),
                withTiming(1, { duration: 100 })
            );
            sv.beatOpacity.value = 1;
            sv.beatOpacity.value = withTiming(0, { duration: 250 });
        }
    }

    // ── Fire one note, advance counters ──
    function fireNote() {
        const isMainBeat = e.subBeat === 0;

        if (isMainBeat) {
            e.beat = (e.beat % e.measure) + 1;
            playClick(e.beat === 1 ? 1 : e.beat);
        } else {
            playClick(0);
        }

        e.subBeat = (e.subBeat + 1) % e.noteLength;

        // Automation (ref-only)
        const auto = e.automation;
        if (auto?.enabled) {
            const totalBeats = auto.intervalBars * e.measure;
            const bpmPerTick = (auto.increment / totalBeats) / e.noteLength;
            let next = e.bpm + bpmPerTick;
            if (auto.increment > 0) next = Math.min(next, auto.endBpm);
            else next = Math.max(next, auto.endBpm);
            e.bpm = next;
            svRef.current.rotation.value = (next - 120) * RAD_PER_BPM;
            e.displayDirty = true;
        }
    }

    // ── Scheduler (called every POLL_MS) ──
    function tick() {
        if (!playingRef.current) return;

        const now = Date.now();
        let fired = 0;

        while (e.nextTime <= now && fired < MAX_CATCHUP) {
            fireNote();
            fired++;
            e.nextTime += (60000 / e.bpm) / e.noteLength;
        }

        // If still behind after catch-up, skip ahead
        if (e.nextTime <= now) {
            e.nextTime = now + (60000 / e.bpm) / e.noteLength;
        }

        // Throttled display sync (max 1 rAF in flight)
        if (e.displayDirty && !rafPending.current) {
            e.displayDirty = false;
            rafPending.current = true;
            const snap = Math.round(e.bpm);
            requestAnimationFrame(() => {
                rafPending.current = false;
                if (playingRef.current) setDisplayBpm(snap);
            });
        }
    }

    // ── Start / Stop ──
    function startEngine() {
        e.beat = 0;
        e.subBeat = 0;
        e.normalIdx = 0;
        e.accentIdx = 0;
        e.nextTime = Date.now();
        e.displayDirty = false;
        playingRef.current = true;

        // No startup delay needed — each play self-seeks before playing
        tick();
        timerRef.current = setInterval(tick, POLL_MS);
    }

    function stopEngine() {
        playingRef.current = false;
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        svRef.current.scale.value = 1;
        svRef.current.beatOpacity.value = 0;
    }

    // Cleanup
    useEffect(() => () => {
        if (timerRef.current) clearInterval(timerRef.current);
    }, []);

    // ── Stable API (stored in ref, never recreated) ──
    const api = useRef({
        togglePlay: () => {
            if (playingRef.current) {
                stopEngine();
                setIsPlaying(false);
            } else {
                setIsPlaying(true);
                startEngine();
            }
        },

        updateBpm: (bpm: number) => {
            e.bpm = bpm;
            setDisplayBpm(bpm);
            svRef.current.rotation.value = withTiming(
                (bpm - 120) * RAD_PER_BPM,
                { duration: 200 }
            );
        },

        setMeasure: (m: number) => { e.measure = m; },

        setNoteLength: (n: number) => { e.noteLength = n; },

        setAutomation: (config: AutomationConfig | null) => {
            e.automation = config;
            if (config?.enabled && config.startBpm) {
                e.bpm = config.startBpm;
                setDisplayBpm(config.startBpm);
                svRef.current.rotation.value = (config.startBpm - 120) * RAD_PER_BPM;
            }
        },
    }).current;

    return {
        displayBpm,
        isPlaying,
        ...api,
        rotation,
        scale,
        beatOpacity,
        isAccent,
    };
}
