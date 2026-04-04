# :iphone: Shake to Unmute

**Volume control that requires physical device shaking — the only honest volume slider.**

Built by [Arnold Wender](https://arnoldwender.com)

[:rocket: Live Demo](https://shake-to-unmute.netlify.app)

![Screenshot](./screenshot.png)

## Features

- Real device shake detection via accelerometer API
- Desktop mouse-shake support — shake your cursor to unmute
- Real-time audio synthesis via Web Audio API — no audio files needed
- Progressive challenges that require increasingly vigorous shaking
- Global leaderboard for the most dedicated shakers
- Calm Mode toggle — activates, does absolutely nothing, exactly as intended
- Unlockable achievements for shaking milestones
- Confetti explosions when you finally reach full volume
- Volume decays over time — keep shaking or lose it all

## Tech Stack

- **React 18** + **TypeScript**
- **Vite** — lightning-fast dev server and builds
- **Tailwind CSS** — utility-first styling
- **Framer Motion** — shake animations and transitions
- **canvas-confetti** — celebration effects
- **html2canvas** — achievement card export
- **Lucide React** — icon set
- **Web Audio API** — real-time audio synthesis

## Getting Started

```bash
# Clone the repository
git clone https://github.com/arnoldwender/shake-to-unmute.git
cd shake-to-unmute

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Build

```bash
npm run build
npm run preview
```

## Contributing

Contributions are welcome! Check out [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on how to get involved.

## License

This project is licensed under the [MIT License](LICENSE).
