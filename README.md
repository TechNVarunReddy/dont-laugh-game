# DON'T LAUGH 😐

An AI-powered webcam game: keep a straight face while jokes and memes try to break you.
Smile past the threshold and you lose. Outlast the timer to win.

Face tracking uses **Google MediaPipe Face Landmarker** running **entirely in your browser**.
No video is recorded or uploaded, and there is no backend.

![Home](docs/home.png)

## Run it

Requires Node.js 18+ (tested on Node 22).

```bash
npm install
npm run dev
```

Open http://localhost:5173 and allow camera access.

> Browsers only allow webcam access on `https://` pages or `localhost`.
> Testing on your phone over Wi-Fi (`http://192.168.x.x`) will be blocked by the browser. Deploy to an https host instead (see below).

Production build:

```bash
npm run build
npm run preview
```

`dist/` is a static site you can host anywhere (Vercel, Netlify, GitHub Pages, Cloudflare Pages).
The MediaPipe WASM runtime and the face model (`public/models/face_landmarker.task`, ~3.7 MB) are bundled,
so the game works without any CDN. If the local files are missing, it falls back to Google's CDN.

## How detection works

1. **Calibration (~2.5 s):** you hold a neutral face; the app records a median baseline of your face.
   If you are already smiling, or your head is turned, calibration waits.
2. **Smile score (0-100%)**, computed per frame against *your* baseline:
   - 60%: MediaPipe `mouthSmileLeft/Right` blendshapes (learned smile-muscle activation)
   - 28%: geometry from 478 landmarks: mouth width / eye distance and mouth-corner lift, corrected for head roll
   - 12%: `cheekSquint` blendshapes (cheeks rise in a genuine smile)
   - Geometry is down-weighted when the smile blendshape is low or the jaw is open, so **talking and yawning** don't count as smiling.
     Blinking doesn't affect any of the signals.
3. **Smoothing:** a time-based exponential filter (rises slower than it falls), so single noisy frames can't trigger a loss.
4. **Lose condition:** the smoothed score must stay above the difficulty's threshold for a continuous confirmation time.

| Difficulty | Smile threshold | Must hold for | New joke every |
|-----------|-----------------|---------------|----------------|
| Easy      | 60%             | 1.0 s         | 15 s           |
| Normal    | 48%             | 0.65 s        | 12 s           |
| Extreme   | 36%             | 0.35 s        | 8 s            |

Thresholds live in `src/utils/gameConfig.ts` if you want to tune them.

**Honest limits:** this is a *smile* detector, not a laugh detector. A silent laugh with a perfectly straight mouth can get past it.
Bad lighting, a strongly turned head, or a face very far from the camera lowers accuracy (shown as "Tracking quality").

## Features

- Live mirrored webcam with landmark overlay; green / yellow / red smile indicator and a "smile lock-in" bar
- Neutral-face calibration, 3-2-1 countdown, 30 / 60 / 120 s rounds, three difficulties
- 38 local jokes in 6 categories with a punchline reveal, plus **Meme Mode** (22 original emoji memes). Nothing repeats within a game.
- Auto-pause when your face leaves the frame or a second face appears, with auto-resume when only you are back
- Pause/resume (button or **Space**), camera on/off, fullscreen, sound toggle (Web Audio, nothing plays before you click)
- Win and lose screens showing the joke that got you, stats, and confetti or laughing-emoji rain
- localStorage stats: personal best, games played, wins/losses, win rate
- **Leaderboard with friends:** scores are weighted by difficulty. "Challenge a friend" creates a link with your score encoded in it.
  When a friend opens the link, your score is added to their leaderboard and they get a banner inviting them to beat it. No server needed.
- Friendly errors for: permission denied, no camera, camera in use, camera unplugged, unsupported/insecure browser, model load failure
- The camera is always released when you exit, finish, or close the page. You get a warning before closing during a round.

## Project structure

```
src/
  components/  Navbar, WebcamView, SmileIndicator, GameTimer, JokeCard, GameStats,
               Leaderboard, ShareChallenge, ResultScreen (effects), DetectionPreview, ...
  hooks/       useWebcam, useFaceDetection (MediaPipe + rAF loop), useGameTimer
  data/        jokes.ts, memes.ts, content.ts (no-repeat deck)
  utils/       smileDetection.ts, gameConfig.ts, sound.ts, storage.ts
  pages/       Home, Game, Results
scripts/       copy-wasm.mjs, download-model.mjs (run automatically before dev/build)
```

Performance: detection runs in a `requestAnimationFrame` loop capped at 30 fps. Per-frame data stays in refs, and
React state updates about 12×/s. The game page (with MediaPipe) is lazy-loaded, and the model is closed when you leave the game.
