export const CHANGELOG_ENTRIES = [
  {
    version: "6.6.7",
    date: "2026-04-05",
    entries: [
      "Added OSHA compliance warnings for excessive shaking",
      "Volume no longer resets when answering a phone call (finally)",
      "Fixed bug where phone entered orbit at 100% volume",
      "Added seismograph integration for California users",
    ],
  },
  {
    version: "6.6.6",
    date: "2026-03-28",
    entries: [
      "Introduced professional mixing console (you're welcome)",
      "Session Wrapped stats now track calories (spoiler: it's 3)",
      "Added desktop mouse-shake fallback for office workers",
      "Removed slider. Sliders are for cowards.",
    ],
  },
  {
    version: "6.5.0",
    date: "2026-03-15",
    entries: [
      "Shake algorithm now 40% more judgmental",
      "Added neighbor notification system at 80% volume",
      "Fixed accelerometer reading that counted sneezes as shakes",
      "Legal disclaimer updated per wrist injury lawsuits",
    ],
  },
];

export const PRO_FEATURES = [
  {
    name: "MIDI Shake Controller Support",
    desc: "Connect your professional shake controller via MIDI. Supports up to 16 channels of simultaneous shaking.",
  },
  {
    name: "7.1 Surround Shaking",
    desc: "Directional shake detection maps to 7.1 surround channels. Shake left for left speaker. Physics.",
  },
  {
    name: "AI Shake Prediction",
    desc: "Machine learning predicts your next shake 0.3ms before it happens. Volume adjusts preemptively.",
  },
  {
    name: "Haptic Feedback Pro",
    desc: "Your phone shakes back. An endless feedback loop of mutual shaking respect.",
  },
  {
    name: "Cloud Shake Sync",
    desc: "Sync your shake sessions across devices. Start shaking on phone, continue on tablet, finish on fridge.",
  },
  {
    name: "Shake-to-MIDI Export",
    desc: "Export your shake patterns as MIDI files. Your flailing is now a drum track.",
  },
];

const GLITCH_CHARS = "!@#$%^&*[]|/?";

export function glitchText(text: string, intensity: number) {
  return text
    .split("")
    .map((c) =>
      Math.random() < intensity
        ? GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)]
        : c
    )
    .join("");
}

export const MESSAGES = [
  "SHAKE TO INCREASE VOLUME",
  "HARDER. SHAKE HARDER.",
  "ARE YOU EVEN TRYING?",
  "SHAKE IT LIKE YOU MEAN IT",
  "YOUR ANCESTORS SHOOK HARDER",
  "PATHETIC. SHAKE MORE.",
  "ALMOST THERE. KEEP SHAKING.",
  "YOUR PHONE IS DISAPPOINTED",
  "TRY SPINNING WHILE SHAKING",
  "HAVE YOU CONSIDERED A CD PLAYER?",
  "MAXIMUM SHAKE ACHIEVED",
  "YOUR ARM IS TOO WEAK",
  "IS THAT ALL YOU'VE GOT?",
  "EVEN MY GRANDMA SHAKES HARDER",
  "YOUR WRIST IS FILING A COMPLAINT",
];

export const DESKTOP_MESSAGES = [
  "SHAKE YOUR MOUSE LIKE YOU MEAN IT",
  "MOUSE DETECTED. SHAKE IT.",
  "DESKTOP MODE: VIOLENT MOUSE REQUIRED",
  "YOUR MOUSE IS NOT A DECORATION",
  "TRACKPAD USERS: GOOD LUCK",
  "MOUSE SHAKE INTENSITY: PATHETIC",
  "YOUR MOUSE DESERVES BETTER",
];

export const VOLUME_LABELS = [
  { v: 0, label: "MUTED (shake to fix)" },
  { v: 10, label: "BARELY AUDIBLE" },
  { v: 20, label: "WHISPER MODE" },
  { v: 30, label: "LIBRARY SAFE" },
  { v: 40, label: "STILL TOO QUIET" },
  { v: 50, label: "MEDIUM (boring)" },
  { v: 60, label: "GETTING SOMEWHERE" },
  { v: 70, label: "NOW WE'RE TALKING" },
  { v: 80, label: "NEIGHBORS NOTIFIED" },
  { v: 90, label: "STRUCTURAL DAMAGE" },
  { v: 100, label: "MAXIMUM CHAOS" },
];

export const DECAY_RATE = 1.5;
export const DECAY_INTERVAL = 200;

export const IDLE_MESSAGES = [
  "Still there? Your phone is getting cold.",
  "Hello? The volume won't shake itself.",
  "Your device misses you. Shake it.",
  "Idle detected. Deploying sadness.",
  "The silence is deafening. Literally.",
];

export const THOUSAND_MESSAGES = [
  "Your phone is filing for worker's compensation.",
  "HR has been notified of your shaking habits.",
  "1000 shakes. Your chiropractor says thanks.",
];
