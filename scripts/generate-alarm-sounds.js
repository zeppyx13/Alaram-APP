/**
 * Generate simple, distinguishable alarm preset WAV tones.
 *
 * These are synthesized 16-bit PCM mono tones — no external/copyrighted audio,
 * no remote downloads, no extra dependencies. `default` already exists as
 * assets/sounds/alarm.wav and is left untouched.
 *
 * Run: node scripts/generate-alarm-sounds.js
 */
const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;
const OUT_DIR = path.join(__dirname, '..', 'assets', 'sounds');

// --- WAV encoding (16-bit PCM mono) ---
function encodeWav(samples) {
  const dataLength = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataLength);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataLength, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // audio format = PCM
  buffer.writeUInt16LE(1, 22); // channels = mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
  buffer.writeUInt16LE(2, 32); // block align
  buffer.writeUInt16LE(16, 34); // bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataLength, 40);

  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return buffer;
}

// One tone segment with a short fade to avoid clicks.
function tone(freq, durationSec, volume = 0.6) {
  const count = Math.round(SAMPLE_RATE * durationSec);
  const out = new Float32Array(count);
  const fade = Math.min(0.01 * SAMPLE_RATE, count / 2);
  for (let i = 0; i < count; i += 1) {
    let amp = volume;
    if (i < fade) amp *= i / fade;
    else if (i > count - fade) amp *= (count - i) / fade;
    out[i] = Math.sin((2 * Math.PI * freq * i) / SAMPLE_RATE) * amp;
  }
  return out;
}

function silence(durationSec) {
  return new Float32Array(Math.round(SAMPLE_RATE * durationSec));
}

function concat(segments) {
  const total = segments.reduce((sum, s) => sum + s.length, 0);
  const out = new Float32Array(total);
  let offset = 0;
  for (const seg of segments) {
    out.set(seg, offset);
    offset += seg.length;
  }
  return out;
}

// --- Preset patterns (each ~2s, loops cleanly) ---
const presets = {
  // bell-like medium repeated tone
  classic: () =>
    concat([
      tone(660, 0.35, 0.55),
      silence(0.15),
      tone(660, 0.35, 0.55),
      silence(0.15),
      tone(880, 0.4, 0.5),
      silence(0.45),
    ]),
  // short fast digital beeps
  digital: () =>
    concat([
      tone(1200, 0.08, 0.6),
      silence(0.07),
      tone(1200, 0.08, 0.6),
      silence(0.07),
      tone(1200, 0.08, 0.6),
      silence(0.07),
      tone(1500, 0.1, 0.6),
      silence(0.5),
    ]),
  // softer lower tone pattern for the morning
  morning: () =>
    concat([
      tone(392, 0.5, 0.4),
      silence(0.2),
      tone(440, 0.5, 0.4),
      silence(0.2),
      tone(523, 0.6, 0.4),
      silence(0.3),
    ]),
  // intense alternating high tones
  emergency: () =>
    concat([
      tone(1046, 0.18, 0.7),
      tone(1318, 0.18, 0.7),
      tone(1046, 0.18, 0.7),
      tone(1318, 0.18, 0.7),
      tone(1046, 0.18, 0.7),
      tone(1318, 0.18, 0.7),
      silence(0.25),
    ]),
};

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

for (const [key, build] of Object.entries(presets)) {
  const file = path.join(OUT_DIR, `${key}.wav`);
  fs.writeFileSync(file, encodeWav(build()));
  console.log(`Generated ${file}`);
}

console.log('Done. (default -> assets/sounds/alarm.wav, untouched)');
