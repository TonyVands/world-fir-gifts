import { WEATHER_PRESETS } from "../scene/atmosphere.js";
import { ADVENT_VOICES, ADVENT_WEATHER } from "./advent.js";



export const DRUM_INSTRUMENTS = [
  { index: 6, label: "✨ Треугольник", short: "Tri" },
  { index: 5, label: "❄️ Шейкер инея", short: "Shk" },
  { index: 4, label: "🔔 Бубенцы саней", short: "Bell" },
  { index: 3, label: "🪵 Римшот (Щелчок)", short: "Rim" },
  { index: 2, label: "🥁 Мягкий Малый", short: "Snr" },
  { index: 1, label: "💓 Тёплая Бочка", short: "Kick" },
  { index: 0, label: "— Пауза", short: "—" },
];

export const DRUM_GROOVE_PRESETS = [
  {
    id: "sleigh_bells",
    title: "🔔 Снежные бубенцы",
    pattern: [1, 4, 5, 4, 2, 4, 5, 4, 1, 4, 5, 4, 2, 4, 6, 4],
  },
  {
    id: "nutcracker_march",
    title: "👑 Марш Щелкунчика",
    pattern: [1, 0, 3, 3, 2, 0, 4, 0, 1, 1, 3, 0, 2, 3, 6, 0],
  },
  {
    id: "lofi_hearth",
    title: "🕯️ Lo-Fi Уют у камина",
    pattern: [1, 5, 4, 5, 2, 5, 1, 4, 1, 5, 4, 5, 2, 5, 3, 6],
  },
  {
    id: "crystal_waltz",
    title: "❄️ Хрустальный вальс",
    pattern: [1, 4, 4, 2, 4, 4, 1, 4, 4, 2, 6, 4, 1, 4, 4, 6],
  },
  {
    id: "polar_pulse",
    title: "💓 Полярный пульс",
    pattern: [1, 5, 2, 5, 1, 1, 2, 4, 1, 5, 2, 5, 1, 3, 2, 6],
  },
];

export const NOTE_FREQUENCIES = {
  0: 0,
  1: 261.63,  // C4
  2: 293.66,  // D4
  3: 329.63,  // E4
  4: 392.0,   // G4
  5: 440.0,   // A4
  6: 493.88,  // B4
  7: 523.25,  // C5
  8: 587.33,  // D5
  9: 659.25,  // E5
  10: 783.99, // G5
  11: 880.0,  // A5
  12: 987.77, // B5
  13: 1046.5, // C6
  14: 1174.66,// D6
  15: 349.23, // F4 (Субдоминанта / Миксолидийский)
  16: 369.99, // F#4 (Сказочный Лидийский IV#)
  17: 415.3,  // G#4 (Зимний Гармонический минор VII#)
  18: 698.46, // F5 (Верхняя субдоминанта)
};

export const NOTE_META = [
  { index: 14, label: "D6" },
  { index: 13, label: "C6" },
  { index: 12, label: "B5" },
  { index: 11, label: "A5" },
  { index: 10, label: "G5" },
  { index: 18, label: "F5" },
  { index: 9, label: "E5" },
  { index: 8, label: "D5" },
  { index: 7, label: "C5" },
  { index: 6, label: "B4" },
  { index: 5, label: "A4" },
  { index: 17, label: "G#4" },
  { index: 4, label: "G4" },
  { index: 16, label: "F#4" },
  { index: 15, label: "F4" },
  { index: 3, label: "E4" },
  { index: 2, label: "D4" },
  { index: 1, label: "C4" },
  { index: 0, label: "Пауза" },
];

export const SCALE_MODES = [
  {
    id: "pentatonic",
    title: "✨ Хрустальная Пентатоника",
    badge: "Безошибочный",
    mood: "Чистая волшебная шкатулка без резких полутонов — любые нажатые ноты звучат идеально",
    notes: [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 13, 14],
  },
  {
    id: "c_major",
    title: "☀️ Светлый Мажор (Ионийский)",
    badge: "Радость и гимн",
    mood: "Лучезарный, открытый праздничный строй новогоднего утра и солнечного инея",
    notes: [1, 2, 3, 15, 4, 5, 6, 7, 8, 9, 18, 10, 11, 12, 13, 14],
  },
  {
    id: "a_minor",
    title: "🌙 Северный Минор (Эолийский)",
    badge: "Зимняя лирика",
    mood: "Глубокая арктическая сказка, полярная ночь и тёплый свет далёкого маяка",
    notes: [3, 15, 4, 5, 6, 7, 8, 9, 18, 10, 11, 12, 13],
  },
  {
    id: "dorian",
    title: "❄️ Скандинавский Дорийский",
    badge: "Северный эпос",
    mood: "Старинный былинный лад северных мореплавателей со светлой VI ступенью надежды",
    notes: [2, 3, 15, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14],
  },
  {
    id: "lydian",
    title: "🪄 Сказочный Лидийский (IV#)",
    badge: "Магия кино",
    mood: "Высокая IV# ступень (F#) создаёт ощущение чуда, полёта совы и звёздного волшебства",
    notes: [1, 2, 3, 16, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  },
  {
    id: "harmonic_minor",
    title: "👑 Зимний Гармонический (Щелкунчик)",
    badge: "Классика Чайковского",
    mood: "Утончённая барочная и классическая таинственность с острой вводной ступенью G#",
    notes: [3, 15, 17, 5, 6, 7, 8, 9, 18, 11, 12, 13],
  },
  {
    id: "mixolydian",
    title: "🕯️ Полярный Миксолидийский",
    badge: "Тёплый хоровод",
    mood: "Уютный ярмарочный и балладный строй с мягкой низкой VII ступенью",
    notes: [1, 2, 3, 15, 4, 5, 7, 8, 9, 18, 10, 11, 13, 14],
  },
  {
    id: "phrygian",
    title: "💎 Хрупкий Фригийский",
    badge: "Ледяной кристалл",
    mood: "Загадочное мерцание ледяных пещер и хрустальных граней на морозе",
    notes: [3, 15, 4, 5, 6, 7, 9, 18, 10, 11, 12, 13],
  },
];

// 12 секторов Квинто-Квартового Круга (по часовой стрелке — шаг в чистую квинту)
export const CIRCLE_OF_FIFTHS_SECTORS = [
  {
    idx: 0,
    major: "C",
    minor: "Am",
    majorTitle: "До мажор (C)",
    minorTitle: "Ля минор (Am)",
    majorVoicing: { cello: 1, harp: [1, 3, 4, 7], flute: 9, celesta: [7, 9, 10, 13] },
    minorVoicing: { cello: 5, harp: [5, 7, 9, 11], flute: 11, celesta: [11, 9, 7, 9] },
  },
  {
    idx: 1,
    major: "G",
    minor: "Em",
    majorTitle: "Соль мажор (G)",
    minorTitle: "Ми минор (Em)",
    majorVoicing: { cello: 4, harp: [4, 6, 8, 10], flute: 10, celesta: [10, 12, 14, 10] },
    minorVoicing: { cello: 3, harp: [3, 4, 6, 9], flute: 9, celesta: [9, 10, 12, 9] },
  },
  {
    idx: 2,
    major: "D",
    minor: "Bm",
    majorTitle: "Ре мажор (D)",
    minorTitle: "Си минор (Bm)",
    majorVoicing: { cello: 2, harp: [2, 16, 5, 8], flute: 8, celesta: [8, 11, 14, 11] },
    minorVoicing: { cello: 6, harp: [6, 8, 16, 12], flute: 12, celesta: [12, 8, 11, 8] },
  },
  {
    idx: 3,
    major: "A",
    minor: "F#m",
    majorTitle: "Ля мажор (A)",
    minorTitle: "Фа# минор (F#m)",
    majorVoicing: { cello: 5, harp: [5, 17, 9, 11], flute: 11, celesta: [11, 9, 13, 11] },
    minorVoicing: { cello: 16, harp: [16, 5, 7, 11], flute: 11, celesta: [11, 7, 9, 11] },
  },
  {
    idx: 4,
    major: "E",
    minor: "C#m",
    majorTitle: "Ми мажор (E)",
    minorTitle: "До# минор (C#m)",
    majorVoicing: { cello: 3, harp: [3, 17, 6, 9], flute: 9, celesta: [9, 12, 17, 9] },
    minorVoicing: { cello: 3, harp: [3, 4, 7, 9], flute: 9, celesta: [9, 7, 10, 9] },
  },
  {
    idx: 5,
    major: "B",
    minor: "G#m",
    majorTitle: "Си мажор (B)",
    minorTitle: "Соль# минор (G#m)",
    majorVoicing: { cello: 6, harp: [6, 16, 9, 12], flute: 12, celesta: [12, 9, 11, 12] },
    minorVoicing: { cello: 17, harp: [17, 6, 9, 12], flute: 12, celesta: [12, 17, 9, 12] },
  },
  {
    idx: 6,
    major: "F#",
    minor: "D#m",
    majorTitle: "Фа# мажор (F#)",
    minorTitle: "Ре# минор (D#m)",
    majorVoicing: { cello: 16, harp: [16, 5, 17, 11], flute: 11, celesta: [16, 11, 13, 11] },
    minorVoicing: { cello: 2, harp: [2, 16, 5, 8], flute: 8, celesta: [8, 16, 11, 8] },
  },
  {
    idx: 7,
    major: "Db",
    minor: "Bbm",
    majorTitle: "Реb мажор (Db)",
    minorTitle: "Сиb минор (Bbm)",
    majorVoicing: { cello: 1, harp: [1, 15, 17, 7], flute: 18, celesta: [7, 18, 10, 13] },
    minorVoicing: { cello: 5, harp: [5, 7, 18, 11], flute: 18, celesta: [11, 18, 7, 11] },
  },
  {
    idx: 8,
    major: "Ab",
    minor: "Fm",
    majorTitle: "Ляb мажор (Ab)",
    minorTitle: "Фа минор (Fm)",
    majorVoicing: { cello: 17, harp: [17, 7, 8, 13], flute: 13, celesta: [17, 7, 13, 10] },
    minorVoicing: { cello: 15, harp: [15, 17, 7, 18], flute: 18, celesta: [18, 7, 17, 7] },
  },
  {
    idx: 9,
    major: "Eb",
    minor: "Cm",
    majorTitle: "Миb мажор (Eb)",
    minorTitle: "До минор (Cm)",
    majorVoicing: { cello: 2, harp: [2, 4, 5, 8], flute: 10, celesta: [8, 10, 11, 14] },
    minorVoicing: { cello: 1, harp: [1, 2, 4, 7], flute: 10, celesta: [7, 10, 8, 7] },
  },
  {
    idx: 10,
    major: "Bb",
    minor: "Gm",
    majorTitle: "Сиb мажор (Bb)",
    minorTitle: "Соль минор (Gm)",
    majorVoicing: { cello: 5, harp: [5, 2, 15, 8], flute: 8, celesta: [8, 18, 11, 14] },
    minorVoicing: { cello: 4, harp: [4, 5, 8, 10], flute: 10, celesta: [10, 8, 18, 10] },
  },
  {
    idx: 11,
    major: "F",
    minor: "Dm",
    majorTitle: "Фа мажор (F)",
    minorTitle: "Ре минор (Dm)",
    majorVoicing: { cello: 15, harp: [15, 5, 7, 18], flute: 18, celesta: [18, 11, 13, 18] },
    minorVoicing: { cello: 2, harp: [2, 15, 5, 8], flute: 18, celesta: [8, 18, 11, 8] },
  },
];

// Обучающие формулы великих композиторов на Квинто-Квартовом круге
export const GUIDED_CIRCLE_PROGRESSIONS = [
  {
    id: "canon_light",
    title: "🌟 Канон Света (I → V → vi → IV)",
    formula: "Тоника (Дом) → Доминанта (Взлёт) → Параллельный минор (Душа) → Субдоминанта (Тепло)",
    steps: [
      { sectorIdx: 0, ring: "major", role: "I (Тоника)" },
      { sectorIdx: 1, ring: "major", role: "V (Доминанта)" },
      { sectorIdx: 0, ring: "minor", role: "vi (Паралл. минор)" },
      { sectorIdx: 11, ring: "major", role: "IV (Субдоминанта)" },
    ],
  },
  {
    id: "northern_ballad",
    title: "❄️ Северная Баллада (vi → IV → I → V)",
    formula: "Начинается с лирического минора и раскрывается в широком мажорном припеве",
    steps: [
      { sectorIdx: 0, ring: "minor", role: "vi (Минорный зачин)" },
      { sectorIdx: 11, ring: "major", role: "IV (Субдоминанта)" },
      { sectorIdx: 0, ring: "major", role: "I (Светлая Тоника)" },
      { sectorIdx: 1, ring: "major", role: "V (Доминанта)" },
    ],
  },
  {
    id: "classical_cadence",
    title: "👑 Классический Каданс (I → IV → V → I)",
    formula: "Фундамент европейской классики: шаг против часовой (S), шаг по часовой (D) и возврат домой (T)",
    steps: [
      { sectorIdx: 0, ring: "major", role: "I (Тоника)" },
      { sectorIdx: 11, ring: "major", role: "IV (Квартовый шаг S)" },
      { sectorIdx: 1, ring: "major", role: "V (Квинтовый шаг D)" },
      { sectorIdx: 0, ring: "major", role: "I (Разрешение в Дом)" },
    ],
  },
  {
    id: "fairytale_turn",
    title: "🪄 Сказочный Оборот (IV → V → iii → vi)",
    formula: "Любимая прогрессия японских и зимних анимационных сказок — плавное скольжение по кругу",
    steps: [
      { sectorIdx: 11, ring: "major", role: "IV (Мечта)" },
      { sectorIdx: 1, ring: "major", role: "V (Взлёт)" },
      { sectorIdx: 1, ring: "minor", role: "iii (Тайна)" },
      { sectorIdx: 0, ring: "minor", role: "vi (Уютное эхо)" },
    ],
  },
];

export function quantizeTrackToScale(track, scaleId) {
  const scaleObj = SCALE_MODES.find((s) => s.id === scaleId) || SCALE_MODES[0];
  const allowed = scaleObj.notes;
  return normalizeTrackTo16Steps(track).map((noteIdx) => {
    if (!noteIdx || noteIdx <= 0) return 0;
    if (allowed.includes(noteIdx)) return noteIdx;
    const targetFreq = NOTE_FREQUENCIES[noteIdx] || 440;
    let bestNote = allowed[0];
    let minDiff = Infinity;
    for (const candidate of allowed) {
      const diff = Math.abs((NOTE_FREQUENCIES[candidate] || 440) - targetFreq);
      if (diff < minDiff) {
        minDiff = diff;
        bestNote = candidate;
      }
    }
    return bestNote;
  });
}

export function build16StepTracksFrom4Bars(barSlots, currentDrums = null) {
  const celesta = Array(16).fill(0);
  const harp = Array(16).fill(0);
  const cello = Array(16).fill(0);
  const flute = Array(16).fill(0);
  const drums =
    currentDrums && currentDrums.some((d) => d > 0)
      ? normalizeTrackTo16Steps(currentDrums)
      : [...DRUM_GROOVE_PRESETS[0].pattern];

  barSlots.forEach((slot, barIdx) => {
    const sector =
      CIRCLE_OF_FIFTHS_SECTORS[slot.sectorIdx % 12] ||
      CIRCLE_OF_FIFTHS_SECTORS[0];
    const voicing =
      slot.ring === "minor" ? sector.minorVoicing : sector.majorVoicing;
    const offset = barIdx * 4;

    cello[offset] = voicing.cello;
    cello[offset + 2] = barIdx === 3 ? voicing.cello : 0;

    for (let i = 0; i < 4; i++) {
      harp[offset + i] = voicing.harp[i % voicing.harp.length];
      celesta[offset + i] =
        i === 3 && barIdx === 3
          ? voicing.celesta[0]
          : voicing.celesta[i % voicing.celesta.length];
    }

    flute[offset + 1] = voicing.flute;
    flute[offset + 3] = barIdx % 2 === 0 ? voicing.flute : 0;
  });

  return { celesta, harp, cello, flute, drums };
}

export const ORCHESTRA_INSTRUMENTS = [
  {
    id: "celesta",
    title: "🔔 Челеста",
    subtitle: "Колокольчики",
    colorClass: "bg-amber-400 border-amber-200 text-slate-950",
  },
  {
    id: "harp",
    title: "🪕 Арфа",
    subtitle: "Щипковый перебор",
    colorClass: "bg-sky-400 border-sky-200 text-slate-950",
  },
  {
    id: "cello",
    title: "🎻 Виолончель",
    subtitle: "Бархатный смычок",
    colorClass: "bg-rose-500 border-rose-200 text-white",
  },
  {
    id: "flute",
    title: "🪈 Флейта",
    subtitle: "Деревянное соло",
    colorClass: "bg-emerald-400 border-emerald-200 text-slate-950",
  },
  {
    id: "drums",
    title: "🥁 Барабаны",
    subtitle: "Ритм и бубенцы",
    colorClass: "bg-purple-400 border-purple-200 text-slate-950",
  },
];

export function normalizeTrackToSteps(track = [], steps = 16) {
  const targetLen = Math.max(16, steps);
  if (!Array.isArray(track) || track.length === 0) {
    return Array(targetLen).fill(0);
  }
  if (track.length >= targetLen) {
    return track.slice(0, targetLen);
  }
  if (track.length === 8 && targetLen === 16) {
    return [...track, ...track];
  }
  const padded = [...track];
  while (padded.length < targetLen) {
    padded.push(track[padded.length % track.length] || 0);
  }
  return padded;
}

export function normalizeTrackTo16Steps(track = []) {
  return normalizeTrackToSteps(track, 16);
}

export function harmonizeOrchestraFromWish(wishText, scaleId = "pentatonic") {
  const clean = (wishText || "Свет сквозь снега").trim();
  const scaleObj =
    SCALE_MODES.find((s) => s.id === scaleId) || SCALE_MODES[0];
  const highScale = scaleObj.notes.filter((n) => n >= 7);
  const lowScale = scaleObj.notes.filter((n) => n <= 8);
  const effHigh = highScale.length > 0 ? highScale : [7, 8, 9, 10, 11, 13];
  const effLow = lowScale.length > 0 ? lowScale : [1, 2, 3, 4, 5, 7];

  const celesta = [];
  const harp = [];
  const cello = [];
  const flute = [];
  let sumCode = 0;

  for (let step = 0; step < 16; step++) {
    const charA = clean.charCodeAt((step * 5) % clean.length) || 70;
    const charB = clean.charCodeAt((step * 11 + 3) % clean.length) || 40;
    sumCode += charA + charB;

    celesta.push(
      step % 4 === 3 && step > 10
        ? 0
        : effHigh[(charA + step) % effHigh.length]
    );
    harp.push(
      step % 2 === 0
        ? effLow[(charB + step) % effLow.length]
        : effLow[charA % effLow.length]
    );
    cello.push(step % 4 === 0 ? effLow[charA % Math.min(4, effLow.length)] : 0);
    flute.push(
      step % 2 === 1 ? effHigh[(charB + step + 2) % effHigh.length] : 0
    );
  }
  const groove =
    DRUM_GROOVE_PRESETS[sumCode % DRUM_GROOVE_PRESETS.length].pattern;
  return {
    tempo: 96 + (sumCode % 36),
    celesta,
    harp,
    cello,
    flute,
    drum_track: [...groove],
  };
}

export function generateTrackPatternByRole(roleInstrument, scaleId = "pentatonic") {
  if (roleInstrument === "drums") {
    const randomGroove =
      DRUM_GROOVE_PRESETS[
        Math.floor(Math.random() * DRUM_GROOVE_PRESETS.length)
      ];
    return [...randomGroove.pattern];
  }
  const scaleObj =
    SCALE_MODES.find((s) => s.id === scaleId) || SCALE_MODES[0];
  const notes = scaleObj.notes;
  const high = notes.filter((n) => n >= 7);
  const low = notes.filter((n) => n <= 7);
  const result = [];

  for (let s = 0; s < 16; s++) {
    if (roleInstrument === "celesta") {
      result.push(
        s % 8 === 7 ? 0 : high[(s * 2 + (s % 3)) % high.length] || 10
      );
    } else if (roleInstrument === "harp") {
      const arpIdx = [0, 1, 2, 3, 2, 1, 0, 2][s % 8];
      result.push(low[arpIdx % low.length] || 4);
    } else if (roleInstrument === "cello") {
      result.push(s % 4 === 0 ? low[(s / 4) % low.length] || 1 : 0);
    } else {
      result.push(
        s % 2 === 1 ? high[(s + 3) % high.length] || 9 : 0
      );
    }
  }
  return result;
}

export const MELODY_PRESETS = [
  {
    name: "🎵 Лунная соната",
    genre: "Л. ван Бетховен",
    tempo: 60,
    celesta: [9, 0, 0, 0, 9, 0, 0, 0, 8, 0, 0, 0, 8, 0, 0, 0],
    harp: [5, 7, 9, 5, 5, 7, 9, 5, 4, 6, 8, 4, 4, 6, 8, 4],
    cello: [5, 0, 0, 0, 5, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    drum_track: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
  },
  {
    name: "🎵 Для Элизы",
    genre: "Л. ван Бетховен",
    tempo: 72,
    celesta: [9, 8, 9, 8, 9, 6, 5, 3, 1, 0, 0, 0, 0, 0, 0, 0],
    harp: [1, 0, 3, 0, 5, 0, 3, 0, 1, 0, 3, 0, 5, 0, 3, 0],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    drum_track: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
  },
  {
    name: "🎵 Канон Пахельбеля",
    genre: "И. Пахельбель",
    tempo: 68,
    celesta: [2, 0, 5, 0, 6, 0, 16, 0, 4, 0, 2, 0, 4, 0, 5, 0],
    harp: [2, 5, 6, 16, 4, 2, 4, 5, 2, 5, 6, 16, 4, 2, 4, 5],
    cello: [2, 0, 0, 0, 6, 0, 0, 0, 4, 0, 0, 0, 5, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    drum_track: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
  },
  {
    name: "🎵 Ода к радости",
    genre: "Л. ван Бетховен",
    tempo: 88,
    celesta: [3, 3, 15, 4, 4, 15, 3, 2, 1, 1, 2, 3, 3, 2, 2, 0],
    harp: [1, 3, 4, 3, 1, 3, 4, 3, 2, 15, 4, 15, 2, 15, 4, 15],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    drum_track: [1, 4, 5, 4, 1, 4, 5, 4, 1, 4, 5, 4, 1, 4, 5, 4],
  },
  {
    name: "🎵 Тихая ночь",
    genre: "Ф. Грюбер",
    tempo: 76,
    celesta: [4, 5, 4, 3, 4, 5, 4, 3, 2, 2, 6, 4, 1, 1, 5, 15],
    harp: [4, 0, 1, 0, 4, 0, 1, 0, 2, 0, 6, 0, 1, 0, 5, 0],
    cello: [4, 0, 0, 0, 4, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    drum_track: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
  },
  {
    name: "🎵 Дзингл Беллз",
    genre: "Дж. Пиерпонт",
    tempo: 104,
    celesta: [3, 3, 3, 0, 3, 3, 3, 0, 3, 4, 1, 2, 3, 0, 0, 0],
    harp: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    drum_track: [1, 4, 5, 4, 2, 4, 5, 4, 1, 4, 5, 4, 2, 4, 6, 4],
  },
  {
    name: "🎵 Колокольная песня",
    genre: "М. Леонтович",
    tempo: 120,
    celesta: [4, 16, 4, 3, 4, 16, 4, 3, 2, 17, 2, 6, 1, 6, 5, 4],
    harp: [4, 0, 16, 0, 4, 0, 16, 0, 2, 0, 17, 0, 1, 0, 6, 0],
    cello: [4, 0, 0, 0, 4, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    drum_track: [1, 4, 5, 4, 2, 4, 5, 4, 1, 4, 5, 4, 2, 4, 6, 4],
  },
  {
    name: "🎵 Лебединое озеро",
    genre: "П. Чайковский",
    tempo: 70,
    celesta: [6, 5, 3, 5, 6, 6, 6, 0, 5, 5, 5, 0, 6, 7, 7, 0],
    harp: [6, 0, 3, 0, 6, 0, 3, 0, 5, 0, 3, 0, 6, 0, 3, 0],
    cello: [6, 0, 0, 0, 6, 0, 0, 0, 5, 0, 0, 0, 4, 0, 0, 0],
    flute: [9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 11, 0, 9, 0],
    drum_track: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
  },
  {
    name: "🎵 Марш Щелкунчика",
    genre: "П. Чайковский",
    tempo: 118,
    celesta: [4, 3, 4, 3, 4, 3, 4, 3, 1, 3, 4, 3, 2, 16, 4, 16],
    harp: [1, 0, 4, 0, 5, 0, 4, 0, 3, 0, 5, 0, 4, 0, 1, 0],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],
    flute: [0, 0, 13, 0, 0, 0, 10, 0, 0, 0, 11, 0, 9, 0, 7, 0],
    drum_track: [1, 0, 3, 3, 2, 0, 4, 0, 1, 1, 3, 0, 2, 3, 6, 0],
  },
  {
    name: "🎵 Прелюдия ми минор",
    genre: "Ф. Шопен",
    tempo: 56,
    celesta: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    harp: [5, 7, 9, 5, 7, 9, 5, 7, 5, 7, 9, 5, 7, 9, 5, 7],
    cello: [5, 0, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0],
    flute: [9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 18, 0, 9, 0],
    drum_track: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
  },
  {
    name: "🎵 Ария (Бах)",
    genre: "И. С. Бах",
    tempo: 58,
    celesta: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    harp: [2, 3, 16, 4, 5, 4, 16, 3, 2, 1, 6, 5, 2, 1, 6, 5],
    cello: [2, 0, 2, 0, 5, 0, 5, 0, 1, 0, 1, 0, 4, 0, 4, 0],
    flute: [9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 11, 18, 8, 7, 6, 7],
    drum_track: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
  },
  {
    name: "🎵 Колыбельная Брамса",
    genre: "И. Брамс",
    tempo: 76,
    celesta: [4, 3, 4, 3, 4, 3, 4, 3, 1, 3, 4, 3, 2, 16, 4, 16],
    harp: [1, 3, 4, 3, 1, 3, 4, 3, 2, 15, 4, 15, 2, 15, 4, 15],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    drum_track: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
  },
  {
    name: "🎵 Зелёные рукава",
    genre: "Англ. народная",
    tempo: 66,
    celesta: [4, 6, 1, 2, 3, 2, 1, 6, 5, 4, 5, 6, 1, 5, 4, 0],
    harp: [4, 0, 1, 0, 4, 0, 1, 0, 5, 0, 1, 0, 4, 0, 1, 0],
    cello: [4, 0, 0, 0, 4, 0, 0, 0, 5, 0, 0, 0, 4, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    drum_track: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
  },
  {
    name: "🎵 Скарборо ярмарка",
    genre: "Англ. народная",
    tempo: 72,
    celesta: [3, 4, 5, 6, 5, 4, 3, 2, 3, 4, 5, 6, 1, 6, 5, 4],
    harp: [3, 0, 5, 0, 3, 0, 5, 0, 3, 0, 5, 0, 3, 0, 5, 0],
    cello: [3, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    drum_track: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
  },
  {
    name: "🎵 We Wish You Merry Christmas",
    genre: "Англ. народная",
    tempo: 96,
    celesta: [4, 3, 3, 0, 15, 2, 2, 0, 1, 1, 6, 0, 1, 2, 1, 0],
    harp: [4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0],
    cello: [4, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    drum_track: [1, 4, 5, 4, 2, 4, 5, 4, 1, 4, 5, 4, 2, 4, 6, 4],
  },
  // Оригинальные мелодии проекта
  {
    name: "✨ Северное Сияние",
    genre: "Ambient Symphonic",
    tempo: 104,
    celesta: [7, 9, 10, 13, 12, 10, 9, 7, 8, 10, 11, 14, 13, 10, 9, 7],
    harp: [1, 4, 5, 7, 5, 4, 3, 1, 2, 4, 5, 8, 7, 5, 4, 1],
    cello: [1, 0, 0, 0, 4, 0, 0, 0, 2, 0, 0, 0, 5, 0, 1, 0],
    flute: [0, 10, 0, 13, 0, 12, 0, 9, 0, 11, 0, 14, 0, 13, 10, 0],
    drum_track: [1, 4, 5, 4, 2, 4, 5, 4, 1, 4, 5, 4, 2, 4, 6, 4],
  },
  {
    name: "🦉 Зимняя Колыбельная",
    genre: "Уютный Lo-Fi Вальс",
    tempo: 84,
    celesta: [5, 7, 8, 10, 8, 7, 5, 3, 7, 8, 10, 11, 10, 8, 7, 5],
    harp: [1, 3, 5, 0, 4, 5, 7, 0, 3, 5, 7, 0, 2, 4, 1, 0],
    cello: [1, 0, 0, 0, 4, 0, 0, 0, 3, 0, 0, 0, 2, 0, 1, 0],
    flute: [0, 8, 0, 10, 0, 9, 0, 7, 0, 10, 0, 11, 0, 9, 7, 0],
    drum_track: [1, 5, 4, 5, 2, 5, 1, 4, 1, 5, 4, 5, 2, 5, 3, 6],
  },
  {
    name: "❄️ Хрустальный Вальс",
    genre: "Вальс цветов и льда",
    tempo: 112,
    celesta: [7, 0, 10, 12, 13, 0, 12, 10, 11, 0, 9, 7, 8, 0, 7, 0],
    harp: [1, 4, 4, 1, 5, 7, 7, 5, 4, 6, 6, 4, 1, 4, 4, 1],
    cello: [1, 0, 0, 5, 0, 0, 4, 0, 0, 2, 0, 0, 1, 0, 0, 0],
    flute: [0, 10, 12, 0, 13, 14, 12, 0, 11, 9, 0, 7, 8, 9, 7, 0],
    drum_track: [1, 4, 4, 2, 4, 4, 1, 4, 4, 2, 6, 4, 1, 4, 4, 6],
  },
  {
    name: "🌟 Звёздный Хорал",
    genre: "Торжественный гимн",
    tempo: 92,
    celesta: [7, 8, 9, 10, 11, 10, 9, 13, 12, 11, 10, 9, 8, 9, 7, 7],
    harp: [1, 2, 3, 4, 5, 4, 3, 7, 6, 5, 4, 3, 2, 4, 1, 1],
    cello: [1, 0, 3, 0, 4, 0, 7, 0, 5, 0, 4, 0, 2, 0, 1, 0],
    flute: [7, 0, 9, 0, 11, 0, 13, 0, 12, 0, 10, 0, 8, 0, 7, 0],
    drum_track: [1, 0, 4, 0, 2, 0, 4, 0, 1, 0, 4, 0, 2, 0, 6, 0],
  },
  {
    name: "⚓ Огни Мурманска",
    genre: "Полярная романтика",
    tempo: 98,
    celesta: [9, 11, 13, 11, 9, 7, 5, 7, 8, 10, 12, 10, 9, 7, 5, 0],
    harp: [3, 5, 7, 9, 7, 5, 3, 5, 2, 4, 6, 8, 5, 7, 3, 0],
    cello: [3, 0, 0, 0, 5, 0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0],
    flute: [0, 13, 0, 11, 0, 9, 0, 7, 0, 12, 0, 10, 0, 9, 0, 0],
    drum_track: [1, 5, 4, 5, 2, 5, 1, 4, 1, 5, 4, 5, 2, 5, 3, 6],
  },
  {
    name: "🌲 Таёжная Сказка",
    genre: "Эпический фолк",
    tempo: 110,
    celesta: [10, 9, 7, 5, 7, 9, 10, 13, 14, 13, 10, 9, 7, 8, 7, 0],
    harp: [4, 1, 4, 5, 4, 1, 4, 7, 5, 2, 5, 7, 4, 2, 1, 0],
    cello: [4, 0, 1, 0, 4, 0, 7, 0, 5, 0, 2, 0, 4, 0, 1, 0],
    flute: [10, 0, 7, 0, 9, 0, 13, 0, 14, 0, 10, 0, 9, 0, 7, 0],
    drum_track: [1, 4, 5, 4, 2, 4, 5, 4, 1, 4, 5, 4, 2, 4, 6, 4],
  },
  {
    id: "rockin",
    name: "🎄 Rockin' Around the Christmas Tree",
    genre: "Рок-н-ролл рождественский",
    tempo: 144,
    celesta: [8, 8, 10, 8, 8, 8, 10, 8, 12, 10, 8, 7, 5, 5, 5, 5],
    harp: [1, 5, 8, 12, 1, 5, 8, 12, 1, 5, 8, 12, 1, 5, 8, 12],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 6, 0, 0, 0, 6, 0, 0, 0],
    flute: [0, 10, 0, 8, 0, 10, 0, 8, 0, 12, 0, 10, 0, 12, 0, 10],
    drum_track: [1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5],
  },
  {
    id: "lastxmas",
    name: "🎅 Last Christmas",
    genre: "Синт-поп 80-х",
    tempo: 108,
    celesta: [10, 10, 10, 9, 8, 8, 7, 7, 10, 10, 10, 9, 8, 8, 7, 7],
    harp: [3, 7, 10, 12, 2, 6, 9, 11, 3, 7, 10, 12, 2, 6, 9, 11],
    cello: [2, 0, 2, 0, 6, 0, 6, 0, 2, 0, 2, 0, 6, 0, 6, 0],
    flute: [0, 12, 0, 10, 0, 12, 0, 10, 0, 12, 0, 10, 0, 12, 0, 10],
    drum_track: [1, 4, 1, 4, 1, 4, 1, 4, 1, 4, 1, 4, 1, 4, 1, 4],
  },
  {
    id: "jingle",
    name: "🔔 Jingle Bells",
    genre: "Классика рождественская",
    tempo: 120,
    celesta: [8, 8, 8, 0, 8, 8, 8, 0, 8, 10, 12, 13, 8, 0, 0, 0],
    harp: [1, 5, 8, 12, 1, 5, 8, 12, 1, 5, 8, 12, 1, 5, 8, 12],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    flute: [0, 10, 0, 8, 0, 10, 0, 8, 0, 12, 0, 10, 0, 0, 0, 0],
    drum_track: [1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5],
  },
  {
    id: "wishyou",
    name: "🎁 We Wish You a Merry Christmas",
    genre: "Традиционный гимн",
    tempo: 130,
    celesta: [8, 8, 8, 8, 10, 10, 10, 10, 8, 8, 8, 8, 7, 7, 7, 7],
    harp: [1, 5, 8, 12, 1, 5, 8, 12, 1, 5, 8, 12, 1, 5, 8, 12],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    flute: [0, 10, 0, 8, 0, 10, 0, 8, 0, 10, 0, 8, 0, 10, 0, 8],
    drum_track: [1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5],
  },
];

// ============================================================================
// 2. ZERO-OVERLAP 5-VOICE CHAMBER ORCHESTRA & DRUMS DAW ENGINE (v12.0)
// ============================================================================
export const EXTRA_TIMBRES = new Set([
  "piano", "musicbox", "bells", "glock", "epiano", "guitar",
  "strings", "pad", "violin", "bass", "clarinet", "choir",
  // адвент-звуки
  "organ", "xylophone", "marimba", "kalimba", "harpsichord", "sleighbells", "accordion",
]);

// Тихий WAV (0,25 с) для разблокировки аудиосессии старых iOS
export let _silentWav = null;
export function silentWavUrl() {
  if (_silentWav) return _silentWav;
  const rate = 8000;
  const n = rate / 4;
  const buf = new ArrayBuffer(44 + n);
  const v = new DataView(buf);
  const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + n, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  w(36, "data");
  v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  _silentWav = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  return _silentWav;
}

export class ChamberOrchestraSynth {
  constructor() {
    this.ctx = null;
    this.sessionMasterGain = null;
    this.activeOscillators = new Set();
    this.timers = [];
    this.activePlayingId = null;
    this.isLooping = false;
    this.trackConfig = {
      celesta: { muted: false, solo: false, volume: 0.9 },
      harp: { muted: false, solo: false, volume: 0.85 },
      cello: { muted: false, solo: false, volume: 0.85 },
      flute: { muted: false, solo: false, volume: 0.85 },
      drums: { muted: false, solo: false, volume: 0.85 },
    };
    this.listeners = new Set();
    this.activeVoices = {};
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify(step = null) {
    const state = {
      playingId: this.activePlayingId,
      step,
      isPlaying: Boolean(this.activePlayingId),
      isLooping: this.isLooping,
    };
    this.listeners.forEach((fn) => fn(state));
  }

  setTrackMix(instId, patch) {
    if (!this.trackConfig[instId]) return;
    this.trackConfig[instId] = { ...this.trackConfig[instId], ...patch };
  }

  setLooping(loopFlag) {
    this.isLooping = Boolean(loopFlag);
    this.notify(null);
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx({ latencyHint: "interactive" });
    }
    // iOS: после звонка/сворачивания контекст бывает в состоянии "interrupted"
    if (this.ctx && this.ctx.state !== "running" && this.ctx.state !== "closed") {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Разблокировка звука на iPhone/iPad. Вызывается из первого касания:
   *  1) audioSession.type = "playback" (Safari 17+) — звук идёт даже при
   *     включённом беззвучном режиме, как у видео;
   *  2) для старых iOS — тихий зацикленный <audio>, который переводит
   *     аудиосессию в режим воспроизведения;
   *  3) создаём/возобновляем AudioContext и проигрываем пустой буфер — без
   *     этого Safari держит контекст «на паузе».
   */
  unlock() {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== "playback") {
        navigator.audioSession.type = "playback";
      }
    } catch {
      /* старый Safari */
    }
    const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isIOS && !navigator.audioSession && !this.silentEl) {
      try {
        this.silentEl = document.createElement("audio");
        this.silentEl.src = silentWavUrl();
        this.silentEl.loop = true;
        this.silentEl.setAttribute("playsinline", "");
        this.silentEl.volume = 0.01;
        this.silentEl.play().catch(() => {});
      } catch {
        this.silentEl = null;
      }
    }
    this.init();
    if (this.ctx && !this.unlockedOnce) {
      try {
        const b = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = b;
        src.connect(this.ctx.destination);
        src.start(0);
        this.unlockedOnce = this.ctx.state === "running";
      } catch {
        /* ignore */
      }
    }
  }

  stop() {
    if (this.liveTimer) {
      window.clearInterval(this.liveTimer);
      this.liveTimer = null;
    }
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers = [];

    if (this.ctx && this.sessionMasterGain) {
      const oldBus = this.sessionMasterGain;
      this.sessionMasterGain = null;
      try {
        const now = this.ctx.currentTime;
        oldBus.gain.cancelScheduledValues(now);
        oldBus.gain.setValueAtTime(Math.max(0.0001, oldBus.gain.value), now);
        oldBus.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
        window.setTimeout(() => {
          try {
            oldBus.disconnect();
          } catch {}
        }, 25);
      } catch {
        try {
          oldBus.disconnect();
        } catch {}
      }
    }

    this.activeOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {}
    });
    this.activeOscillators.clear();
    this.activePlayingId = null;
    this.notify(null);
  }

  createFreshSessionBus() {
    this.init();
    if (!this.ctx) return null;
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(1.0, this.ctx.currentTime);
    bus.connect(this.ctx.destination);
    this.sessionMasterGain = bus;
    return bus;
  }

  isInstrumentAudible(instrument) {
    const anySolo = Object.values(this.trackConfig).some((cfg) => cfg.solo);
    const cfg = this.trackConfig[instrument] || {
      muted: false,
      solo: false,
      volume: 0.85,
    };
    if (anySolo) return cfg.solo;
    return !cfg.muted;
  }

  registerOsc(osc) {
    this.activeOscillators.add(osc);
    osc.onended = () => {
      this.activeOscillators.delete(osc);
    };
  }

  triggerDrumHit(drumIdx, startTime, targetBus = null) {
    if (!this.ctx || drumIdx <= 0) return;
    if (!this.isInstrumentAudible("drums")) return;
    const destination =
      targetBus || this.sessionMasterGain || this.ctx.destination;
    const vol = this.trackConfig.drums?.volume ?? 0.85;

    if (drumIdx === 1) {
      // 1: Warm Kick (Тёплая Бочка)
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(130, startTime);
      osc.frequency.exponentialRampToValueAtTime(34, startTime + 0.14);
      gain.gain.setValueAtTime(0.36 * vol, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.22);
      osc.connect(gain);
      gain.connect(destination);
      this.registerOsc(osc);
      osc.start(startTime);
      osc.stop(startTime + 0.24);
    } else if (drumIdx === 2 || drumIdx === 5) {
      // 2: Brush Snare (Мягкий Малый) или 5: Frost Shaker (Шейкер инея)
      const dur = drumIdx === 2 ? 0.14 : 0.065;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = drumIdx === 2 ? "bandpass" : "highpass";
      filter.frequency.setValueAtTime(drumIdx === 2 ? 1850 : 5400, startTime);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime((drumIdx === 2 ? 0.2 : 0.11) * vol, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      this.registerOsc(noise);
      noise.start(startTime);
    } else if (drumIdx === 3) {
      // 3: Wood Rimshot (Щелчок)
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(840, startTime);
      osc.frequency.exponentialRampToValueAtTime(280, startTime + 0.045);
      gain.gain.setValueAtTime(0.22 * vol, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.055);
      osc.connect(gain);
      gain.connect(destination);
      this.registerOsc(osc);
      osc.start(startTime);
      osc.stop(startTime + 0.06);
    } else if (drumIdx === 4 || drumIdx === 6) {
      // 4: Sleigh Bells (Бубенцы саней) или 6: Crystal Triangle (Треугольник)
      const partials =
        drumIdx === 4 ? [2650, 3480, 4920] : [3120, 6240];
      const decay = drumIdx === 6 ? 0.42 : 0.15;
      partials.forEach((f) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, startTime);
        gain.gain.setValueAtTime(0.065 * vol, startTime);
        gain.gain.exponentialRampToValueAtTime(0.0008, startTime + decay);
        osc.connect(gain);
        gain.connect(destination);
        this.registerOsc(osc);
        osc.start(startTime);
        osc.stop(startTime + decay + 0.02);
      });
    }
  }

  /**
   * Дополнительные «обычные» тембры: пианино, шкатулка, колокола, гитара,
   * струнные, хор и т.д. Всё синтезируется на лету через Web Audio — без
   * загрузки сэмплов, поэтому работает и на слабом мобильном интернете.
   */
  synthExtra(timbre, freq, t, duration, dest, vol) {
    if (!EXTRA_TIMBRES.has(timbre)) return false;
    const ctx = this.ctx;
    const env = (g, peak, attack, release) => {
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(peak * vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0008, t + attack + release);
      return t + attack + release + 0.05;
    };
    const osc = (type, f, detune = 0) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (detune) o.detune.setValueAtTime(detune, t);
      this.registerOsc(o);
      return o;
    };
    const run = (oscs, end) => {
      oscs.forEach((o) => {
        o.start(t);
        o.stop(end);
      });
    };
    const out = ctx.createGain();
    out.connect(dest);

    switch (timbre) {
      case "piano": {
        const a = osc("triangle", freq);
        const b = osc("sine", freq * 2, 4);
        const bg = ctx.createGain();
        bg.gain.value = 0.35;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(freq * 6, t);
        lp.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.9);
        a.connect(lp);
        b.connect(bg).connect(lp);
        lp.connect(out);
        run([a, b], env(out, 0.24, 0.006, Math.min(1.6, 0.5 + duration * 2.5)));
        break;
      }
      case "musicbox": {
        const f = freq * 2;
        const a = osc("sine", f);
        const b = osc("sine", f * 4.02);
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.25, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        a.connect(out);
        b.connect(bg).connect(out);
        run([a, b], env(out, 0.16, 0.003, 0.9));
        break;
      }
      case "bells": {
        // FM-колокол: негармонический модулятор даёт «церковный» призвук
        const car = osc("sine", freq);
        const mod = osc("sine", freq * 1.4);
        const mg = ctx.createGain();
        mg.gain.setValueAtTime(freq * 2.2, t);
        mg.gain.exponentialRampToValueAtTime(freq * 0.1, t + 1.6);
        mod.connect(mg).connect(car.frequency);
        car.connect(out);
        run([car, mod], env(out, 0.17, 0.004, 2.2));
        break;
      }
      case "glock": {
        const a = osc("sine", freq * 2);
        const b = osc("sine", freq * 2 * 2.76);
        const bg = ctx.createGain();
        bg.gain.value = 0.2;
        a.connect(out);
        b.connect(bg).connect(out);
        run([a, b], env(out, 0.15, 0.002, 0.7));
        break;
      }
      case "epiano": {
        const car = osc("sine", freq);
        const mod = osc("sine", freq * 7);
        const mg = ctx.createGain();
        mg.gain.setValueAtTime(freq * 0.9, t);
        mg.gain.exponentialRampToValueAtTime(1, t + 0.4);
        mod.connect(mg).connect(car.frequency);
        car.connect(out);
        run([car, mod], env(out, 0.22, 0.005, Math.min(1.4, 0.4 + duration * 2)));
        break;
      }
      case "guitar": {
        const a = osc("sawtooth", freq * 0.5);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.Q.value = 2;
        lp.frequency.setValueAtTime(freq * 5, t);
        lp.frequency.exponentialRampToValueAtTime(freq * 0.8, t + 0.35);
        a.connect(lp).connect(out);
        run([a], env(out, 0.2, 0.004, 0.75));
        break;
      }
      case "strings":
      case "pad": {
        const isPad = timbre === "pad";
        const a = osc("sawtooth", freq * (isPad ? 1 : 0.5), -8);
        const b = osc("sawtooth", freq * (isPad ? 1 : 0.5), 8);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(isPad ? freq * 2.5 : freq * 3, t);
        a.connect(lp);
        b.connect(lp);
        lp.connect(out);
        const att = isPad ? 0.25 : 0.12;
        run([a, b], env(out, isPad ? 0.08 : 0.1, att, duration * 1.8 + 0.3));
        break;
      }
      case "violin": {
        const a = osc("sawtooth", freq);
        const vib = osc("sine", 5.6);
        const vg = ctx.createGain();
        vg.gain.value = freq * 0.006;
        vib.connect(vg).connect(a.frequency);
        const bp = ctx.createBiquadFilter();
        bp.type = "lowpass";
        bp.frequency.value = freq * 4;
        a.connect(bp).connect(out);
        run([a, vib], env(out, 0.1, 0.07, duration * 1.4 + 0.15));
        break;
      }
      case "bass": {
        const a = osc("triangle", freq * 0.25);
        const b = osc("sine", freq * 0.5);
        const bg = ctx.createGain();
        bg.gain.value = 0.4;
        a.connect(out);
        b.connect(bg).connect(out);
        run([a, b], env(out, 0.3, 0.01, Math.min(1.0, duration * 1.6 + 0.2)));
        break;
      }
      case "clarinet": {
        const a = osc("square", freq);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = freq * 2.2;
        a.connect(lp).connect(out);
        run([a], env(out, 0.07, 0.05, duration * 1.3 + 0.1));
        break;
      }
      case "choir": {
        // три голоса + форманты гласной «а»
        const vs = [-10, 0, 9].map((d) => osc("sawtooth", freq, d));
        const f1 = ctx.createBiquadFilter();
        f1.type = "bandpass";
        f1.frequency.value = 750;
        f1.Q.value = 4;
        const f2 = ctx.createBiquadFilter();
        f2.type = "bandpass";
        f2.frequency.value = 1150;
        f2.Q.value = 5;
        vs.forEach((v) => {
          v.connect(f1);
          v.connect(f2);
        });
        f1.connect(out);
        f2.connect(out);
        run(vs, env(out, 0.22, 0.18, duration * 1.6 + 0.35));
        break;
      }
      case "organ": {
        const parts = [
          [1, 0.5],
          [2, 0.35],
          [3, 0.18],
          [4, 0.12],
        ].map(([m, g]) => {
          const o = osc("sine", freq * m);
          const gg = ctx.createGain();
          gg.gain.value = g;
          o.connect(gg).connect(out);
          return o;
        });
        run(parts, env(out, 0.16, 0.04, duration * 1.5 + 0.12));
        break;
      }
      case "xylophone":
      case "marimba": {
        const isX = timbre === "xylophone";
        const f = isX ? freq * 2 : freq;
        const a = osc("sine", f);
        const b = osc("sine", f * (isX ? 3.93 : 4.0));
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(isX ? 0.4 : 0.18, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + (isX ? 0.08 : 0.15));
        a.connect(out);
        b.connect(bg).connect(out);
        run([a, b], env(out, isX ? 0.2 : 0.26, 0.002, isX ? 0.35 : 0.65));
        break;
      }
      case "kalimba": {
        const a = osc("sine", freq * 2);
        const b = osc("sine", freq * 2 * 5.4);
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.3, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        a.connect(out);
        b.connect(bg).connect(out);
        run([a, b], env(out, 0.2, 0.003, 1.1));
        break;
      }
      case "harpsichord": {
        const a = osc("sawtooth", freq);
        const b = osc("square", freq * 2);
        const bg = ctx.createGain();
        bg.gain.value = 0.25;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = freq * 0.8;
        a.connect(hp);
        b.connect(bg).connect(hp);
        hp.connect(out);
        run([a, b], env(out, 0.09, 0.002, 0.6));
        break;
      }
      case "sleighbells": {
        const a = osc("sine", freq * 2);
        a.connect(out);
        // «звяканье» бубенцов — короткий высокий шум
        const len = Math.floor(ctx.sampleRate * 0.18);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 6500;
        const ng = ctx.createGain();
        ng.gain.value = 0.5;
        src.connect(hp).connect(ng).connect(out);
        src.start(t);
        run([a], env(out, 0.16, 0.002, 0.5));
        break;
      }
      case "accordion": {
        const a = osc("square", freq, -6);
        const b = osc("square", freq, 7);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = freq * 2.6;
        const trem = osc("sine", 5.5);
        const tg = ctx.createGain();
        tg.gain.value = 0.25;
        const amp = ctx.createGain();
        amp.gain.value = 0.75;
        trem.connect(tg).connect(amp.gain);
        a.connect(lp);
        b.connect(lp);
        lp.connect(amp).connect(out);
        run([a, b, trem], env(out, 0.07, 0.05, duration * 1.4 + 0.12));
        break;
      }
      default:
        return false;
    }
    return true;
  }

  triggerVoice(track, freq, startTime, duration, targetBus = null, timbreOverride = null) {
    if (!this.ctx || freq <= 0) return;
    if (!this.isInstrumentAudible(track)) return;

    const destination = targetBus || this.sessionMasterGain || this.ctx.destination;
    const vol = this.trackConfig[track]?.volume ?? 0.85;
    // Дорожка (track) — это «слот», а звучит выбранный для неё тембр.
    const instrument = timbreOverride || this.activeVoices?.[track] || track;
    if (this.synthExtra(instrument, freq, startTime, duration, destination, vol)) return;

    if (instrument === "celesta") {
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const overGain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);
      overtone.type = "sine";
      overtone.frequency.setValueAtTime(freq * 3.0, startTime);

      overGain.gain.setValueAtTime(0.08 * vol, startTime);
      overGain.gain.exponentialRampToValueAtTime(
        0.0008,
        startTime + duration * 0.4
      );

      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(0.18 * vol, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(
        0.0008,
        startTime + duration * 1.35
      );

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(destination);

      this.registerOsc(osc);
      this.registerOsc(overtone);
      osc.start(startTime);
      overtone.start(startTime);
      osc.stop(startTime + duration * 1.45);
      overtone.stop(startTime + duration * 1.45);
    } else if (instrument === "harp") {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq * 0.5, startTime);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(freq * 3.0, startTime);
      filter.frequency.exponentialRampToValueAtTime(
        freq * 0.7,
        startTime + duration
      );

      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(0.22 * vol, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(
        0.0008,
        startTime + duration * 1.55
      );

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(destination);

      this.registerOsc(osc);
      osc.start(startTime);
      osc.stop(startTime + duration * 1.65);
    } else if (instrument === "cello") {
      const osc = this.ctx.createOscillator();
      const vibrato = this.ctx.createOscillator();
      const vibratoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq * 0.5, startTime);

      vibrato.frequency.setValueAtTime(5.2, startTime);
      vibratoGain.gain.setValueAtTime(2.5, startTime);
      vibrato.connect(vibratoGain);
      vibratoGain.connect(osc.frequency);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(freq * 1.8, startTime);

      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(0.16 * vol, startTime + 0.09);
      gain.gain.exponentialRampToValueAtTime(
        0.0008,
        startTime + duration * 1.9
      );

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(destination);

      this.registerOsc(osc);
      this.registerOsc(vibrato);
      osc.start(startTime);
      vibrato.start(startTime);
      osc.stop(startTime + duration * 2.0);
      vibrato.stop(startTime + duration * 2.0);
    } else if (instrument === "flute") {
      const osc = this.ctx.createOscillator();
      const vibrato = this.ctx.createOscillator();
      const vibratoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * 1.5, startTime);

      vibrato.frequency.setValueAtTime(6.0, startTime);
      vibratoGain.gain.setValueAtTime(4.0, startTime);
      vibrato.connect(vibratoGain);
      vibratoGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(0.15 * vol, startTime + 0.06);
      gain.gain.exponentialRampToValueAtTime(
        0.0008,
        startTime + duration * 1.4
      );

      osc.connect(gain);
      gain.connect(destination);

      this.registerOsc(osc);
      this.registerOsc(vibrato);
      osc.start(startTime);
      vibrato.start(startTime);
      osc.stop(startTime + duration * 1.5);
      vibrato.stop(startTime + duration * 1.5);
    }
  }

  playSingleNote(instr, noteIdx, timbre = null) {
    this.init();
    if (!this.ctx || noteIdx <= 0) return;
    if (instr === "drums") {
      this.triggerDrumHit(
        noteIdx,
        this.ctx.currentTime + 0.01,
        this.ctx.destination
      );
      return;
    }
    const freq = NOTE_FREQUENCIES[noteIdx] || 440;
    this.triggerVoice(
      instr,
      freq,
      this.ctx.currentTime + 0.01,
      0.38,
      this.ctx.destination,
      timbre
    );
  }

  toggleMelody(
    playbackId,
    tempoBpm,
    celestaTrack = [],
    harpTrack = [],
    celloTrack = [],
    fluteTrack = [],
    drumTrack = [],
    onStepCallback = null,
    voices = null
  ) {
    if (this.activePlayingId === playbackId) {
      this.stop();
      if (onStepCallback) onStepCallback(null);
      return false;
    }
    this.playMelody(
      tempoBpm,
      celestaTrack,
      harpTrack,
      celloTrack,
      fluteTrack,
      drumTrack,
      onStepCallback,
      playbackId,
      voices
    );
    return true;
  }

  playMelody(
    tempoBpm,
    celestaTrack = [],
    harpTrack = [],
    celloTrack = [],
    fluteTrack = [],
    drumTrack = [],
    onStepCallback = null,
    playbackId = "studio-preview",
    voices = null,
    { steps = 16, swing = 0, mute = {}, solo = {} } = {}
  ) {
    this.stop();
    const bus = this.createFreshSessionBus();
    if (!this.ctx || !bus) return;

    this.activePlayingId = playbackId;
    this.activeVoices = voices || {};
    const c16 = normalizeTrackToSteps(celestaTrack, steps);
    const h16 = normalizeTrackToSteps(harpTrack, steps);
    const v16 = normalizeTrackToSteps(celloTrack, steps);
    const f16 = normalizeTrackToSteps(fluteTrack, steps);
    const d16 = normalizeTrackToSteps(drumTrack, steps);

    const totalSteps = steps;
    const stepSec = 60 / (tempoBpm || 104) / 2;
    const now = this.ctx.currentTime + 0.04;

    const isMuted = (track) => mute[track] === true;
    const isSoloed = (track) => solo[track] === true;
    const anySolo = Object.values(solo).some((v) => v === true);

    for (let step = 0; step < totalSteps; step++) {
      const swingOffset = step % 2 === 1 ? swing * stepSec : 0;
      const t = now + step * stepSec + swingOffset;
      const cNote = c16[step] || 0;
      const hNote = h16[step] || 0;
      const vNote = v16[step] || 0;
      const fNote = f16[step] || 0;
      const dHit = d16[step] || 0;

      if (cNote > 0 && !isMuted("celesta") && (!anySolo || solo.celesta))
        this.triggerVoice("celesta", NOTE_FREQUENCIES[cNote], t, stepSec, bus);
      if (hNote > 0 && !isMuted("harp") && (!anySolo || solo.harp))
        this.triggerVoice("harp", NOTE_FREQUENCIES[hNote], t, stepSec, bus);
      if (vNote > 0 && !isMuted("cello") && (!anySolo || solo.cello))
        this.triggerVoice(
          "cello",
          NOTE_FREQUENCIES[vNote],
          t,
          stepSec * 1.4,
          bus
        );
      if (fNote > 0 && !isMuted("flute") && (!anySolo || solo.flute))
        this.triggerVoice(
          "flute",
          NOTE_FREQUENCIES[fNote],
          t,
          stepSec * 1.1,
          bus
        );
      if (dHit > 0 && !isMuted("drums") && (!anySolo || solo.drums))
        this.triggerDrumHit(dHit, t, bus);

      const tid = window.setTimeout(() => {
        if (this.activePlayingId !== playbackId) return;
        this.notify(step);
        if (onStepCallback) onStepCallback(step);
      }, step * stepSec * 1000 + swingOffset * 1000);
      this.timers.push(tid);
    }

    const totalDurationMs = totalSteps * stepSec * 1000 + 70;
    const endTid = window.setTimeout(() => {
      if (this.activePlayingId !== playbackId) return;
      if (this.isLooping) {
        this.playMelody(
          tempoBpm,
          c16,
          h16,
          v16,
          f16,
          d16,
          onStepCallback,
          playbackId,
          voices,
          { steps, swing, mute, solo }
        );
      } else {
        this.activePlayingId = null;
        this.notify(null);
        if (onStepCallback) onStepCallback(null);
      }
    }, totalDurationMs);
    this.timers.push(endTid);
  }

  /**
   * «Живое» воспроизведение для секвенсора: шаги планируются с опережением
   * ~120 мс и каждый раз читают актуальный паттерн через getPattern(), поэтому
   * правки нот и темпа слышны сразу, без перезапуска. getPattern() → {tempo,
   * loop, celesta, harp, cello, flute, drums}. Шаг сообщается через notify().
   */
  playLive(playbackId, getPattern, startStep = 0) {
    this.stop();
    const bus = this.createFreshSessionBus();
    if (!this.ctx || !bus) return;
    this.activePlayingId = playbackId;
    const pat0 = getPattern() || {};
    const totalSteps = pat0.steps || 16;
    let step = Math.max(0, Math.min(totalSteps - 1, startStep | 0));
    let nextTime = this.ctx.currentTime + 0.05;
    const voices = ["celesta", "harp", "cello", "flute"];
    const lengthMul = { celesta: 1, harp: 1, cello: 1.4, flute: 1.1 };
    const tick = () => {
      if (this.activePlayingId !== playbackId || !this.ctx) return;
      const pat = getPattern() || {};
      this.activeVoices = pat.voices || {};
      const steps = pat.steps || 16;
      const swing = pat.swing || 0;
      const mute = pat.mute || {};
      const solo = pat.solo || {};
      const stepSec = 60 / Math.max(40, Math.min(220, pat.tempo || 104)) / 2;
      while (nextTime < this.ctx.currentTime + 0.12) {
        const swingOffset = step % 2 === 1 ? swing * stepSec : 0;
        for (const v of voices) {
          const n = (pat[v] || [])[step] || 0;
          const isMuted = mute[v] === true;
          const isSoloed = solo[v] === true;
          const anySolo = Object.values(solo).some((v2) => v2 === true);
          if (n > 0 && !isMuted && (!anySolo || isSoloed) && this.isInstrumentAudible(v)) {
            this.triggerVoice(v, NOTE_FREQUENCIES[n], nextTime + swingOffset, stepSec * lengthMul[v], bus);
          }
        }
        const d = (pat.drums || [])[step] || 0;
        const drumsMuted = mute.drums === true;
        const drumsSoloed = solo.drums === true;
        if (d > 0 && !drumsMuted && (!Object.values(solo).some((v) => v === true) || drumsSoloed) && this.isInstrumentAudible("drums")) {
          this.triggerDrumHit(d, nextTime + swingOffset, bus);
        }
        const shown = step;
        const delay = Math.max(0, (nextTime + swingOffset - this.ctx.currentTime) * 1000);
        this.timers.push(
          window.setTimeout(() => {
            if (this.activePlayingId === playbackId) this.notify(shown);
          }, delay)
        );
        if (this.timers.length > 96) this.timers = this.timers.slice(-48);
        nextTime += stepSec;
        step += 1;
        if (step >= steps) {
          step = 0;
          if (!pat.loop) {
            window.clearInterval(this.liveTimer);
            this.liveTimer = null;
            const endDelay = Math.max(0, (nextTime - this.ctx.currentTime) * 1000);
            this.timers.push(
              window.setTimeout(() => {
                if (this.activePlayingId === playbackId) {
                  this.activePlayingId = null;
                  this.notify(null);
                }
              }, endDelay)
            );
            return;
          }
        }
      }
    };
    this.liveTimer = window.setInterval(tick, 25);
    tick();
  }

  playOwlChime() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + 0.02;
    [523.25, 659.25, 783.99, 1046.5, 1174.66].forEach((f, idx) => {
      this.triggerVoice(
        "celesta",
        f,
        now + idx * 0.1,
        0.55,
        this.ctx.destination
      );
    });
  }

  toggleCozyHearthAmbient(enable) {
    this.init();
    if (!this.ctx) return false;
    if (this.hearthInterval) {
      window.clearInterval(this.hearthInterval);
      this.hearthInterval = null;
    }
    if (this.hearthWindNode) {
      try {
        this.hearthWindNode.stop();
        this.hearthWindNode.disconnect();
      } catch {}
      this.hearthWindNode = null;
    }
    if (!enable) return false;

    // 1. Мягкий фоновый гул камина и зимнего ветра
    const dur = 4.0;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.35;
    }
    const windSource = this.ctx.createBufferSource();
    windSource.buffer = buffer;
    windSource.loop = true;

    const lowFilter = this.ctx.createBiquadFilter();
    lowFilter.type = "lowpass";
    lowFilter.frequency.setValueAtTime(290, this.ctx.currentTime);

    const windGain = this.ctx.createGain();
    windGain.gain.setValueAtTime(0.055, this.ctx.currentTime);

    windSource.connect(lowFilter);
    lowFilter.connect(windGain);
    windGain.connect(this.ctx.destination);
    windSource.start();
    this.hearthWindNode = windSource;

    // 2. Потрескивание угольков и далёкие рождественские бубенцы
    this.hearthInterval = window.setInterval(() => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      // Щелчок уголька в камине
      if (Math.random() < 0.78) {
        const crackleOsc = this.ctx.createOscillator();
        const crackleGain = this.ctx.createGain();
        crackleOsc.type = "triangle";
        crackleOsc.frequency.setValueAtTime(
          900 + Math.random() * 1900,
          now
        );
        crackleGain.gain.setValueAtTime(0.025, now);
        crackleGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.035);
        crackleOsc.connect(crackleGain);
        crackleGain.connect(this.ctx.destination);
        crackleOsc.start(now);
        crackleOsc.stop(now + 0.04);
      }
      // Далёкий звон рождественского колокольчика
      if (Math.random() < 0.32) {
        const bellFreqs = [1046.5, 1318.5, 1567.98, 2093.0];
        const f = bellFreqs[Math.floor(Math.random() * bellFreqs.length)];
        const bellOsc = this.ctx.createOscillator();
        const bellGain = this.ctx.createGain();
        bellOsc.type = "sine";
        bellOsc.frequency.setValueAtTime(f, now);
        bellGain.gain.setValueAtTime(0.022, now);
        bellGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.9);
        bellOsc.connect(bellGain);
        bellGain.connect(this.ctx.destination);
        bellOsc.start(now);
        bellOsc.stop(now + 0.95);
      }
    }, 320);

    return true;
  }
}

export const musicBoxSynth = new ChamberOrchestraSynth();

// Первое касание/клик/клавиша разблокирует звук (обязательно для iPhone).
// Повторяем на каждом жесте — iOS «прерывает» контекст после звонков и фона.
if (typeof window !== "undefined") {
  const unlockAudio = () => musicBoxSynth.unlock();
  ["touchend", "pointerup", "click", "keydown"].forEach((ev) =>
    window.addEventListener(ev, unlockAudio, { capture: true, passive: true })
  );
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && musicBoxSynth.ctx) musicBoxSynth.init();
  });
}

// Тембры для мелодических дорожек: от шкатулки до хора
export const VOICE_OPTIONS = [
  { id: "musicbox", icon: "🎁", name: "Шкатулка" },
  { id: "celesta", icon: "🔔", name: "Челеста" },
  { id: "piano", icon: "🎹", name: "Пианино" },
  { id: "bells", icon: "🛎️", name: "Колокола" },
  { id: "glock", icon: "✨", name: "Глокеншпиль" },
  { id: "epiano", icon: "🎛️", name: "Электропиано" },
  { id: "harp", icon: "🪕", name: "Арфа" },
  { id: "guitar", icon: "🎸", name: "Гитара" },
  { id: "strings", icon: "🎻", name: "Струнные" },
  { id: "violin", icon: "🎻", name: "Скрипка" },
  { id: "cello", icon: "🎻", name: "Виолончель" },
  { id: "bass", icon: "🔊", name: "Бас" },
  { id: "flute", icon: "🪈", name: "Флейта" },
  { id: "clarinet", icon: "🎷", name: "Кларнет" },
  { id: "choir", icon: "👼", name: "Хор" },
  { id: "pad", icon: "🌌", name: "Синт-пэд" },
];
export const ALL_WEATHER = [...WEATHER_PRESETS, ...ADVENT_WEATHER];
export const VOICE_BY_ID = Object.fromEntries([...VOICE_OPTIONS, ...ADVENT_VOICES].map((v) => [v.id, v]));
export const DEFAULT_VOICES = { celesta: "celesta", harp: "harp", cello: "cello", flute: "flute" };