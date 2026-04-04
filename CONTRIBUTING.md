# Contributing to Shake to Unmute

Welcome, shaker. You've found the only volume control that demands physical commitment. No sliders. No buttons. Just you, your device, and the primal urge to hear sound.

## Getting Started

```bash
git clone https://github.com/arnoldwender/shake-to-unmute.git
cd shake-to-unmute
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and start shaking. On desktop, shake your mouse cursor. On mobile, shake the actual device. We're not kidding.

## Submitting a Pull Request

1. Fork the repo and create your branch from `main`
2. Make your changes
3. Make sure the app still builds (`npm run build`)
4. Open a PR with a clear description of your changes
5. Bonus: record a video of yourself shaking your device while testing. Not required, but deeply appreciated.

## Code Style

- **TypeScript** — strictly typed, unlike your shaking technique
- **React** functional components with hooks
- Web Audio API and DeviceMotion API are core — handle browser permissions gracefully
- Keep the humor in the UX, not in hacky code. The shake detection should actually work well.

## Bug Reports

Open an issue with:
- What you expected to happen
- What actually happened
- Your browser, OS, and device
- How hard you were shaking (gentle, moderate, or "concerned my coworkers")

## Feature Requests

New shake challenges, sound effects, or leaderboard ideas? Open an issue! The weirder the physical interaction, the better.

## The Golden Rule

The volume slider was a mistake. We're here to fix that. Keep it absurd, keep it functional, and never add a mute button.
