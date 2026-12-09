// Мелодии и «энергия жизни» для шаров памяти.
// Ноты — индексы шкатулки Ёлки (NOTE_FREQUENCIES в App.jsx):
// 1 C4 · 2 D4 · 3 E4 · 15 F4 · 16 F#4 · 4 G4 · 17 G#4 · 5 A4 · 6 B4 ·
// 7 C5 · 8 D5 · 9 E5 · 18 F5 · 10 G5 · 11 A5 · 12 B5 · 13 C6 · 14 D6
// Виолончель звучит октавой ниже. 16 шагов = два такта восьмыми, играется по кругу.
// Классика — мотивы произведений в общественном достоянии, переложенные для шкатулки.
// Список id совпадает с app/services/memorial.py → MELODIES.

const Z = () => new Array(16).fill(0);

export const MEMORIAL_MELODIES = [
  {
    id: "moonlight",
    title: "Лунная соната",
    author: "Л. ван Бетховен",
    tempo: 60,
    // Знаменитое вступление: C#2 G#2 C#3 E3 | C#2 G#2 C#3 E3 | ...
    // Адаптировано: основной мотив в челесте, аккорды в арфе, бас в виолончели
    celesta: [9, 0, 0, 0, 9, 0, 0, 0, 8, 0, 0, 0, 8, 0, 0, 0], // E5 E5 D#5 D#5 (верхний голос)
    harp: [5, 7, 9, 5, 5, 7, 9, 5, 4, 6, 8, 4, 4, 6, 8, 4],     // A4 C#5 E5 | A4 C#5 E5 | G#4 B4 D#5 | G#4 B4 D#5
    cello: [5, 0, 0, 0, 5, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],     // A2 A2 G#2 G#2 (бас)
    flute: Z(),
  },
  {
    id: "fur_elise",
    title: "Для Элизы",
    author: "Л. ван Бетховен",
    tempo: 72,
    // Знаменитая тема: E D# E D# E B D C A | ...
    celesta: [9, 8, 9, 8, 9, 6, 5, 3, 1, 0, 0, 0, 0, 0, 0, 0],   // E5 D#5 E5 D#5 E5 B4 D5 C5 A4
    harp: [1, 0, 3, 0, 5, 0, 3, 0, 1, 0, 3, 0, 5, 0, 3, 0],       // A3 C4 E4 | A3 C4 E4 | A3 C4 E4 | A3 C4 E4
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],       // A2 пульсация
    flute: Z(),
  },
  {
    id: "chopin_prelude",
    title: "Прелюдия ми минор",
    author: "Ф. Шопен",
    tempo: 56,
    // Знаменитые аккорды: Am E Am | E Am | ...
    celesta: Z(),
    harp: [5, 7, 9, 5, 7, 9, 5, 7, 5, 7, 9, 5, 7, 9, 5, 7],       // A4 C5 E5 | A4 C5 E5 | A4 C5 E5 | A4 C5 E5 (повторяющиеся аккорды)
    cello: [5, 0, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0],       // A2 бас
    flute: [9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 18, 0, 9, 0],      // E5 ... F5 E5 (мелодия сверху)
  },
  {
    id: "bach_air",
    title: "Ария (Бах)",
    author: "И. С. Бах",
    tempo: 58,
    // Air on G String: D E F# G | A G F# E | D C# B A | ...
    celesta: Z(),
    harp: [2, 3, 16, 4, 5, 4, 16, 3, 2, 1, 6, 5, 2, 1, 6, 5],     // D4 E4 F#4 G4 | A4 G4 F#4 E4 | D4 C#4 B3 A3 | D4 C#4 B3 A3
    cello: [2, 0, 2, 0, 5, 0, 5, 0, 1, 0, 1, 0, 4, 0, 4, 0],       // D3 D3 G3 G3 | A2 A2 D3 D3
    flute: [9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 11, 18, 8, 7, 6, 7],      // E5 ... A5 F5 G5 F5 (солистская флейта)
  },
  {
    id: "brahms_lullaby",
    title: "Колыбельная",
    author: "И. Брамс",
    tempo: 76,
    // Wiegenlied: G E G E | G E G E | C E G E | D F# A F# | ...
    celesta: [4, 3, 4, 3, 4, 3, 4, 3, 1, 3, 4, 3, 2, 16, 4, 16],   // G4 E4 G4 E4 | G4 E4 G4 E4 | C4 E4 G4 E4 | D4 F#4 G4 F#4
    harp: [1, 3, 4, 3, 1, 3, 4, 3, 2, 15, 4, 15, 2, 15, 4, 15],     // A3 C4 E4 | A3 C4 E4 | B3 D4 F#4 | B3 D4 F#4
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],        // A2 A2 D3 D3
    flute: Z(),
  },
  {
    id: "pachelbel_canon",
    title: "Канон Пахельбеля",
    author: "И. Пахельбель",
    tempo: 68,
    // Знаменитая прогрессия: D A Bm F#m | G D G A | ...
    celesta: [2, 0, 5, 0, 6, 0, 16, 0, 4, 0, 2, 0, 4, 0, 5, 0],     // D4 A4 B4 F#4 | G4 D4 G4 A4 (мелодия)
    harp: [2, 5, 6, 16, 4, 2, 4, 5, 2, 5, 6, 16, 4, 2, 4, 5],       // D4 A4 B4 F#4 | G4 D4 G4 A4 (аккорды)
    cello: [2, 0, 0, 0, 6, 0, 0, 0, 4, 0, 0, 0, 5, 0, 0, 0],        // D3 B3 G3 A3 (бас)
    flute: Z(),
  },
  {
    id: "swan_lake",
    title: "Лебединое озеро",
    author: "П. Чайковский",
    tempo: 70,
    // Знаменитая тема: B A G A | B B B | A A A | B D D | ...
    celesta: [6, 5, 3, 5, 6, 6, 6, 0, 5, 5, 5, 0, 6, 7, 7, 0],       // B4 A4 G4 A4 | B4 B4 B4 | A4 A4 A4 | B4 C#5 C#5
    harp: [6, 0, 3, 0, 6, 0, 3, 0, 5, 0, 3, 0, 6, 0, 3, 0],          // B3 G3 B3 G3 | A3 G3 A3 G3 | B3 G3 B3 G3
    cello: [6, 0, 0, 0, 6, 0, 0, 0, 5, 0, 0, 0, 4, 0, 0, 0],          // B2 B2 A2 G2
    flute: [9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 11, 0, 9, 0],         // E5 ... A5 E5 (сверху)
  },
  {
    id: "nutcracker_march",
    title: "Марш Щелкунчика",
    author: "П. Чайковский",
    tempo: 118,
    // Марш: G E G E | G E G E | C E G E | D F# A F# | ...
    celesta: [4, 3, 4, 3, 4, 3, 4, 3, 1, 3, 4, 3, 2, 16, 4, 16],     // G4 E4 G4 E4 | G4 E4 G4 E4 | C4 E4 G4 E4 | D4 F#4 G4 F#4
    harp: [1, 0, 4, 0, 5, 0, 4, 0, 3, 0, 5, 0, 4, 0, 1, 0],           // A3 C4 E4 | A3 C4 E4 | B3 D4 F#4 | B3 D4 F#4
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],           // A2 A2 D3 D3
    flute: [0, 0, 13, 0, 0, 0, 10, 0, 0, 0, 11, 0, 9, 0, 7, 0],        // C6 G5 A5 G5 (сверху)
  },
  {
    id: "ode_to_joy",
    title: "Ода к радости",
    author: "Л. ван Бетховен",
    tempo: 88,
    // Знаменитая тема: E E F G | G F E D | C C D E | E D D | ...
    celesta: [3, 3, 15, 4, 4, 15, 3, 2, 1, 1, 2, 3, 3, 2, 2, 0],      // E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4 D4 D4
    harp: [1, 3, 4, 3, 1, 3, 4, 3, 2, 15, 4, 15, 2, 15, 4, 15],       // A3 C4 E4 | A3 C4 E4 | B3 D4 F#4 | B3 D4 F#4
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],           // A2 A2 D3 D3
    flute: Z(),
  },
  {
    id: "greensleeves",
    title: "Зелёные рукава",
    author: "Англ. народная",
    tempo: 66,
    // Greensleeves: G B C D | E D C B | A G A B | C A G | ...
    celesta: [4, 6, 1, 2, 3, 2, 1, 6, 5, 4, 5, 6, 1, 5, 4, 0],        // G4 B4 C5 D5 | E5 D5 C5 B4 | A4 G4 A4 B4 | C5 A4 G4
    harp: [4, 0, 1, 0, 4, 0, 1, 0, 5, 0, 1, 0, 4, 0, 1, 0],            // G3 B3 G3 B3 | G3 B3 G3 B3 | G3 B3 G3 B3 | G3 B3 G3 B3
    cello: [4, 0, 0, 0, 4, 0, 0, 0, 5, 0, 0, 0, 4, 0, 0, 0],            // G2 G2 A2 G2
    flute: Z(),
  },
  {
    id: "scarborough_fair",
    title: "Скарборо ярмарка",
    author: "Англ. народная",
    tempo: 72,
    // Scarborough Fair: E G A B | A G E D | E G A B | C B A G | ...
    celesta: [3, 4, 5, 6, 5, 4, 3, 2, 3, 4, 5, 6, 1, 6, 5, 4],         // E4 G4 A4 B4 | A4 G4 E4 D4 | E4 G4 A4 B4 | C5 B4 A4 G4
    harp: [3, 0, 5, 0, 3, 0, 5, 0, 3, 0, 5, 0, 3, 0, 5, 0],             // E3 G3 E3 G3 | E3 G3 E3 G3 | E3 G3 E3 G3 | E3 G3 E3 G3
    cello: [3, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0],             // E2 E2 E2 E2
    flute: Z(),
  },
  {
    id: "silent_night",
    title: "Тихая ночь",
    author: "Ф. Грюбер",
    tempo: 76,
    // Silent Night: G A G E | G A G E | D D B G | C C A F | ...
    celesta: [4, 5, 4, 3, 4, 5, 4, 3, 2, 2, 6, 4, 1, 1, 5, 15],         // G4 A4 G4 E4 | G4 A4 G4 E4 | D4 D4 B4 G4 | C5 C5 A4 F4
    harp: [4, 0, 1, 0, 4, 0, 1, 0, 2, 0, 6, 0, 1, 0, 5, 0],              // G3 B3 G3 B3 | G3 B3 G3 B3 | D3 F3 D3 F3 | C3 E3 C3 E3
    cello: [4, 0, 0, 0, 4, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0],              // G2 G2 D2 C2
    flute: Z(),
  },
  {
    id: "jingle_bells",
    title: "Дзингл Беллз",
    author: "Дж. Пиерпонт",
    tempo: 104,
    // Jingle Bells: E E E | E E E | E G C D E | ...
    celesta: [3, 3, 3, 0, 3, 3, 3, 0, 3, 4, 1, 2, 3, 0, 0, 0],           // E4 E4 E4 | E4 E4 E4 | E4 G4 C5 D5 E5
    harp: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],               // A3 C4 A3 C4 | A3 C4 A3 C4 | A3 C4 A3 C4 | A3 C4 A3 C4
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],               // A2 A2 A2 A2
    flute: Z(),
  },
  {
    id: "we_wish_you",
    title: "We Wish You a Merry Christmas",
    author: "Англ. народная",
    tempo: 96,
    // We Wish You: G E E | F D D | C C B | C D C | ...
    celesta: [4, 3, 3, 0, 15, 2, 2, 0, 1, 1, 6, 0, 1, 2, 1, 0],           // G4 E4 E4 | F4 D4 D4 | C4 C4 B4 | C4 D4 C4
    harp: [4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0],               // G3 B3 G3 B3 | G3 B3 G3 B3 | G3 B3 G3 B3 | G3 B3 G3 B3
    cello: [4, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],               // G2 G2 G2 G2
    flute: Z(),
  },
  {
    id: "carol_of_bells",
    title: "Колокольная песня",
    author: "М. Леонтович",
    tempo: 120,
    // Carol of the Bells: G F# G E | G F# G E | D C# D B | C B A G | ...
    celesta: [4, 16, 4, 3, 4, 16, 4, 3, 2, 17, 2, 6, 1, 6, 5, 4],         // G4 F#4 G4 E4 | G4 F#4 G4 E4 | D4 C#4 D4 B4 | C5 B4 A4 G4
    harp: [4, 0, 16, 0, 4, 0, 16, 0, 2, 0, 17, 0, 1, 0, 6, 0],             // G3 F#3 G3 F#3 | G3 F#3 G3 F#3 | D3 C#3 D3 C#3 | C4 B3 A3 G3
    cello: [4, 0, 0, 0, 4, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0],               // G2 G2 D2 C2
    flute: Z(),
  },
  {
    id: "quiet_candle",
    title: "Тихая свеча",
    author: "мелодия Ёлки мира",
    tempo: 60,
    celesta: [9, 0, 8, 7, 6, 0, 7, 0, 5, 0, 0, 0, 6, 0, 0, 0],
    harp: [5, 9, 11, 9, 5, 9, 11, 9, 8, 18, 11, 18, 17, 6, 9, 6],
    cello: [5, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0],
    flute: Z(),
  },
  {
    id: "warm_light",
    title: "Тёплый свет",
    author: "мелодия Ёлки мира",
    tempo: 72,
    celesta: [7, 0, 9, 0, 10, 0, 9, 8, 7, 0, 8, 9, 8, 0, 0, 0],
    harp: [1, 4, 7, 9, 1, 4, 7, 9, 15, 5, 7, 18, 4, 6, 8, 10],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 15, 0, 0, 0, 4, 0, 0, 0],
    flute: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 10, 9, 7],
  },
  {
    id: "snow_city",
    title: "Снег над городом",
    author: "мелодия Ёлки мира",
    tempo: 66,
    celesta: [13, 0, 0, 12, 0, 0, 11, 0, 0, 10, 0, 0, 9, 0, 0, 0],
    harp: [5, 7, 9, 7, 5, 7, 9, 7, 4, 6, 8, 6, 3, 17, 6, 17],
    cello: [5, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 3, 0, 0, 0],
    flute: Z(),
  },
  {
    id: "way_home",
    title: "Дорога домой",
    author: "мелодия Ёлки мира",
    tempo: 80,
    celesta: Z(),
    harp: [1, 4, 7, 4, 5, 7, 9, 7, 15, 5, 7, 5, 4, 6, 8, 6],
    cello: [1, 0, 0, 0, 5, 0, 0, 0, 15, 0, 0, 0, 4, 0, 0, 0],
    flute: [9, 0, 10, 0, 11, 0, 10, 9, 8, 0, 9, 0, 7, 0, 0, 0],
  },
];

export const melodyById = (id) => MEMORIAL_MELODIES.find((m) => m.id === id) || MEMORIAL_MELODIES[14];

// «Жизненная энергия» — свет, который кружит внутри шара вокруг портрета
export const MEMORIAL_ENERGIES = [
  { id: "light", title: "Свет", color: "#cfe6ff" },
  { id: "warm", title: "Тепло", color: "#ffb35c" },
  { id: "love", title: "Любовь", color: "#ff8fb3" },
  { id: "wisdom", title: "Мудрость", color: "#b79cff" },
  { id: "nature", title: "Природа", color: "#8fe3a1" },
  { id: "strength", title: "Сила", color: "#ff7a4a" },
  { id: "sea", title: "Море", color: "#6fd3ff" },
];

export const energyById = (id) => MEMORIAL_ENERGIES.find((e) => e.id === id) || MEMORIAL_ENERGIES[0];

// ---------------------------------------------------------------------------
// Своя мелодия близких. Все ноты — пентатоника до мажора: любое сочетание звучит мягко.
// Ряды сверху вниз: D6 C6 A5 G5 E5 D5 C5 A4 G4 E4 D4 C4. Бэкенд принимает только эти тембры.
// ---------------------------------------------------------------------------
export const CUSTOM_ROWS = [
  { note: 14, label: "D6" },
  { note: 13, label: "C6" },
  { note: 11, label: "A5" },
  { note: 10, label: "G5" },
  { note: 9, label: "E5" },
  { note: 8, label: "D5" },
  { note: 7, label: "C5" },
  { note: 5, label: "A4" },
  { note: 4, label: "G4" },
  { note: 3, label: "E4" },
  { note: 2, label: "D4" },
  { note: 1, label: "C4" },
];

export const CUSTOM_TRACKS = [
  { slot: "celesta", key: "celesta", title: "Мотив", hint: "главная мелодия", color: "#ffd98a" },
  { slot: "harp", key: "harp", title: "Аккомпанемент", hint: "плавный перебор", color: "#9fd0ff" },
  { slot: "cello", key: "cello", title: "Бас", hint: "долгие низкие ноты", color: "#ff9fb8" },
  { slot: "flute", key: "flute", title: "Голос", hint: "тихая линия сверху", color: "#a8f0c0" },
];

export const CUSTOM_VOICES = {
  celesta: [["celesta", "Челеста"], ["musicbox", "Шкатулка"], ["piano", "Пианино"], ["bells", "Колокольчики"]],
  harp: [["harp", "Арфа"], ["guitar", "Гитара"], ["piano", "Пианино"], ["epiano", "Электропиано"]],
  cello: [["cello", "Виолончель"], ["strings", "Струнные"], ["pad", "Пэд"], ["bass", "Бас"]],
  flute: [["flute", "Флейта"], ["choir", "Хор"], ["pad", "Пэд"], ["clarinet", "Кларнет"], ["violin", "Скрипка"]],
};

export const CUSTOM_TEMPO = [60, 92];

// Заготовки: запускают сочинение, чтобы не начинать с тишины
// Теперь это узнаваемые мотивы из известных мелодий
export const CUSTOM_STARTERS = [
  {
    title: "🎵 Лунная соната",
    tempo: 60,
    celesta: [9, 0, 0, 0, 9, 0, 0, 0, 8, 0, 0, 0, 8, 0, 0, 0],
    harp: [5, 7, 9, 5, 5, 7, 9, 5, 4, 6, 8, 4, 4, 6, 8, 4],
    cello: [5, 0, 0, 0, 5, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],
  },
  {
    title: "🎵 Для Элизы",
    tempo: 72,
    celesta: [9, 8, 9, 8, 9, 6, 5, 3, 1, 0, 0, 0, 0, 0, 0, 0],
    harp: [1, 0, 3, 0, 5, 0, 3, 0, 1, 0, 3, 0, 5, 0, 3, 0],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  },
  {
    title: "🎵 Канон Пахельбеля",
    tempo: 68,
    celesta: [2, 0, 5, 0, 6, 0, 16, 0, 4, 0, 2, 0, 4, 0, 5, 0],
    harp: [2, 5, 6, 16, 4, 2, 4, 5, 2, 5, 6, 16, 4, 2, 4, 5],
    cello: [2, 0, 0, 0, 6, 0, 0, 0, 4, 0, 0, 0, 5, 0, 0, 0],
  },
  {
    title: "🎵 Ода к радости",
    tempo: 88,
    celesta: [3, 3, 15, 4, 4, 15, 3, 2, 1, 1, 2, 3, 3, 2, 2, 0],
    harp: [1, 3, 4, 3, 1, 3, 4, 3, 2, 15, 4, 15, 2, 15, 4, 15],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0],
  },
  {
    title: "🎵 Тихая ночь",
    tempo: 76,
    celesta: [4, 5, 4, 3, 4, 5, 4, 3, 2, 2, 6, 4, 1, 1, 5, 15],
    harp: [4, 0, 1, 0, 4, 0, 1, 0, 2, 0, 6, 0, 1, 0, 5, 0],
    cello: [4, 0, 0, 0, 4, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0],
  },
  {
    title: "🎵 Дзингл Беллз",
    tempo: 104,
    celesta: [3, 3, 3, 0, 3, 3, 3, 0, 3, 4, 1, 2, 3, 0, 0, 0],
    harp: [1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0, 1, 0, 4, 0],
    cello: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  },
  {
    title: "🎵 Колокольная песня",
    tempo: 120,
    celesta: [4, 16, 4, 3, 4, 16, 4, 3, 2, 17, 2, 6, 1, 6, 5, 4],
    harp: [4, 0, 16, 0, 4, 0, 16, 0, 2, 0, 17, 0, 1, 0, 6, 0],
    cello: [4, 0, 0, 0, 4, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0],
  },
  {
    title: "🎵 Спокойный перебор",
    tempo: 66,
    harp: [1, 0, 4, 0, 7, 0, 4, 0, 2, 0, 5, 0, 8, 0, 5, 0],
    cello: [1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    title: "🎵 Светлая нота",
    tempo: 72,
    celesta: [9, 0, 0, 10, 0, 0, 9, 0, 8, 0, 0, 7, 0, 0, 0, 0],
    cello: [1, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    title: "🎵 Длинные голоса",
    tempo: 60,
    flute: [10, 0, 0, 0, 9, 0, 0, 0, 8, 0, 0, 0, 7, 0, 0, 0],
    cello: [1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0],
  },
];

export const emptyCustom = () => ({
  tempo: 68,
  celesta: Z(),
  harp: Z(),
  cello: Z(),
  flute: Z(),
  voices: { celesta: "celesta", harp: "harp", cello: "cello", flute: "flute" },
});

export const customNoteCount = (c) =>
  c ? ["celesta", "harp", "cello", "flute"].reduce((n, k) => n + (c[k] || []).filter((v) => v > 0).length, 0) : 0;

// → тело для API (melody_custom)
export const customToApi = (c) => ({
  tempo_bpm: c.tempo,
  celesta_track: c.celesta,
  harp_track: c.harp,
  cello_track: c.cello,
  flute_track: c.flute,
  voices: c.voices,
});

// ← из ответа API в форму, понятную плееру
export const customFromApi = (api) => ({
  id: "custom",
  title: "Мелодия близких",
  author: "сочинена своими руками",
  tempo: api.tempo_bpm,
  celesta: api.celesta_track,
  harp: api.harp_track,
  cello: api.cello_track,
  flute: api.flute_track,
  voices: api.voices || {},
});

// Готовая или своя мелодия по данным памяти
export const resolveMelody = (id, customApi) => (id === "custom" && customApi ? customFromApi(customApi) : melodyById(id));