import fs from 'node:fs/promises';
import path from 'node:path';

const KEEPOPEN_SCRIPTS = {
  ne: 'फोटो पठाइँदै छ। कृपया फोनको स्क्रिन बन्द नगर्नुहोस् र यो पेज नछाड्नुहोस्, सबै फोटो पठाइसकेपछि मात्र बन्द गर्नुहोस्।',
  en: 'Your photos are uploading. Please do not lock your phone or leave this page until they finish.'
};

const SCRIPTS = {
  ne: 'नमस्ते! विवाह क्यामेरामा स्वागत छ। नाम लेख्न गाह्रो भए तलको परिवारको बटनमा एक पटक थिच्नुहोस्, अनि सिधै क्यामेरा वा फोनको ग्यालरीबाट फोटो पठाउने हरियो बटन थिच्नुहोस्।',
  en: 'Welcome to the wedding camera! You do not need to type anything. Just tap one of the family badges below, then tap the blue button to take photos or the green button to send photos from your gallery.'
};

async function loadDevVars() {
  try {
    const raw = await fs.readFile(path.resolve('.dev.vars'), 'utf8');
    for (const line of raw.split('\n')) {
      const idx = line.indexOf('=');
      if (idx > 0 && !line.trim().startsWith('#')) {
        const k = line.slice(0, idx).trim();
        const v = line.slice(idx + 1).trim();
        if (!process.env[k]) process.env[k] = v;
      }
    }
  } catch {
    // .dev.vars optional if env var already set
  }
}

async function main() {
  await loadDevVars();
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || 'EXAVITQu4vr4xnSDxMaL';
  if (!apiKey) {
    console.error('Missing ELEVENLABS_API_KEY in environment or .dev.vars');
    process.exit(1);
  }

  const outDir = path.resolve('public/audio');
  await fs.mkdir(outDir, { recursive: true });

  const jobs = [
    ...Object.entries(SCRIPTS).map(([lang, text]) => ['guide', lang, text]),
    ...Object.entries(KEEPOPEN_SCRIPTS).map(([lang, text]) => ['keepopen', lang, text])
  ];
  for (const [topic, lang, text] of jobs) {
    console.log(`Generating ${lang} voice guide via ElevenLabs eleven_v3 (voice: ${voiceId})...`);
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg'
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_v3',
          voice_settings: { stability: 0.5, similarity_boost: 0.75 }
        })
      }
    );
    if (!res.ok) {
      throw new Error(`ElevenLabs ${lang} failed (${res.status}): ${await res.text()}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const dest = path.join(outDir, `${topic}-${lang}.mp3`);
    await fs.writeFile(dest, buf);
    console.log(`Saved ${dest} (${Math.round(buf.length / 1024)} KB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
