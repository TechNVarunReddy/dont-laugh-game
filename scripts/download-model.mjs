// Downloads the MediaPipe Face Landmarker model into /public/models if missing.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'public/models/face_landmarker.task');
const URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

if (existsSync(out)) process.exit(0);
mkdirSync(dirname(out), { recursive: true });
try {
  const res = await fetch(URL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
  console.log('[download-model] Face Landmarker model saved to public/models');
} catch (e) {
  console.warn(`[download-model] Could not download model (${e.message}). The app will fall back to loading it from Google's CDN at runtime.`);
}
