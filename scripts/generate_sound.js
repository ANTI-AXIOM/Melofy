const fs = require('fs');
const path = require('path');

function createWavFile() {
    const sampleRate = 44100;
    const duration = 0.05; // 50ms click
    const frequency = 1000; // 1kHz beep
    const volume = 0.5;
    const numSamples = Math.floor(sampleRate * duration);
    const bytesPerSample = 2; // 16-bit
    const blockAlign = bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = numSamples * blockAlign;
    const fileSize = 36 + dataSize;

    const buffer = Buffer.alloc(44 + dataSize);

    // RIFF header
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(fileSize, 4);
    buffer.write('WAVE', 8);

    // fmt chunk
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16); // Subchunk1Size
    buffer.writeUInt16LE(1, 20); // AudioFormat (PCM)
    buffer.writeUInt16LE(1, 22); // NumChannels (Mono)
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(byteRate, 28);
    buffer.writeUInt16LE(blockAlign, 32);
    buffer.writeUInt16LE(16, 34); // BitsPerSample

    // data chunk
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);

    // Generate samples for a "Woodblock" or "Dry Click" style sound
    // High frequency sine with very fast decay + some noise
    for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        // Woodblock-ish: two dissonance tones + noise
        const tone = Math.sin(2 * Math.PI * 800 * t) * 0.5 + Math.sin(2 * Math.PI * 1200 * t) * 0.5;
        const noise = (Math.random() * 2 - 1) * 0.3; // white noise burst

        // Very short percussive envelope
        const envelope = Math.exp(-80 * t); // Fast decay

        const sample = (tone + noise) * envelope;
        const value = Math.max(-1, Math.min(1, sample));
        const intValue = value < 0 ? value * 0x8000 : value * 0x7FFF;
        buffer.writeInt16LE(Math.floor(intValue), 44 + i * 2);
    }

    const outputPath = path.join(__dirname, '../assets/click.wav');
    fs.writeFileSync(outputPath, buffer);
    console.log(`Created ${outputPath}`);
}

createWavFile();
