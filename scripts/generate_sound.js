const fs = require('fs');
const path = require('path');

/**
 * This script generates a short audio file (WAV format) programmatically.
 * It creates a "tick" sound used by the Metronome.
 * 
 * We use math (Sine waves) to create the audio data byte-by-byte.
 */
function createWavFile() {
    const sampleRate = 44100; // CD quality audio (44.1kHz)
    const duration = 0.05; // 50ms click (very short)
    const frequency = 1000; // 1kHz beep
    const volume = 0.5;
    const numSamples = Math.floor(sampleRate * duration);
    const bytesPerSample = 2; // 16-bit audio
    const blockAlign = bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = numSamples * blockAlign;
    const fileSize = 36 + dataSize;

    const buffer = Buffer.alloc(44 + dataSize);

    // RIFF header (Standard WAV file structure)
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(fileSize, 4);
    buffer.write('WAVE', 8);

    // fmt chunk (Describes the format of the audio)
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16); // Subchunk1Size
    buffer.writeUInt16LE(1, 20); // AudioFormat (1 = PCM/Uncompressed)
    buffer.writeUInt16LE(1, 22); // NumChannels (1 = Mono)
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(byteRate, 28);
    buffer.writeUInt16LE(blockAlign, 32);
    buffer.writeUInt16LE(16, 34); // BitsPerSample

    // data chunk (The actual sound data)
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);

    // Generate samples for a "Woodblock" or "Dry Click" style sound
    // High frequency sine with very fast decay + some noise (static)
    for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        // Woodblock-ish: two combined tones (800Hz and 1200Hz)
        const tone = Math.sin(2 * Math.PI * 800 * t) * 0.5 + Math.sin(2 * Math.PI * 1200 * t) * 0.5;
        const noise = (Math.random() * 2 - 1) * 0.3; // white noise burst (like static)

        // Very short percussive envelope (fades out instantly)
        const envelope = Math.exp(-80 * t); // Fast decay

        const sample = (tone + noise) * envelope;

        // Clamp value between -1 and 1 to prevent distortion
        const value = Math.max(-1, Math.min(1, sample));

        // Convert to 16-bit integer for the WAV file
        const intValue = value < 0 ? value * 0x8000 : value * 0x7FFF;
        buffer.writeInt16LE(Math.floor(intValue), 44 + i * 2);
    }

    const outputPath = path.join(__dirname, '../assets/click.wav');
    fs.writeFileSync(outputPath, buffer);
    console.log(`Created ${outputPath}`);
}

createWavFile();
