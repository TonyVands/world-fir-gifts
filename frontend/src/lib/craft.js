
export const VOXEL_PALETTE = [
  { id: "gold", name: "Золото", hex: "#fbbf24", emissive: true },
  { id: "ruby", name: "Рубин", hex: "#e11d48", emissive: false },
  { id: "pine", name: "Хвоя", hex: "#059669", emissive: false },
  { id: "snow", name: "Снег", hex: "#f8fafc", emissive: false },
  { id: "ice", name: "Сияющий лёд", hex: "#38bdf8", emissive: true },
  { id: "wood", name: "Кедр", hex: "#92400e", emissive: false },
  { id: "amber", name: "Янтарь", hex: "#f97316", emissive: true },
  { id: "amethyst", name: "Аметист", hex: "#a855f7", emissive: true },
  { id: "obsidian", name: "Обсидиан", hex: "#1e293b", emissive: false },
];

export function buildVoxelPreset(presetId) {
  const blocks = [];
  const add = (x, y, z, color) => blocks.push({ x, y, z, color });

  if (presetId === "pine_tree") {
    for (let y = 0; y < 2; y++) {
      add(3, y, 3, "#92400e");
      add(4, y, 3, "#92400e");
      add(3, y, 4, "#92400e");
      add(4, y, 4, "#92400e");
    }
    for (let x = 1; x <= 6; x++)
      for (let z = 1; z <= 6; z++) add(x, 2, z, "#059669");
    for (let x = 2; x <= 5; x++)
      for (let z = 2; z <= 5; z++) {
        add(x, 3, z, "#059669");
        add(x, 4, z, "#10b981");
      }
    for (let x = 3; x <= 4; x++)
      for (let z = 3; z <= 4; z++) {
        add(x, 5, z, "#10b981");
        add(x, 6, z, "#f8fafc");
      }
    add(3, 7, 3, "#fbbf24");
    add(4, 7, 4, "#fbbf24");
    add(1, 2, 1, "#e11d48");
    add(6, 2, 6, "#fbbf24");
    add(2, 4, 5, "#38bdf8");
  } else if (presetId === "snowman") {
    for (let x = 2; x <= 5; x++)
      for (let z = 2; z <= 5; z++) {
        add(x, 0, z, "#f8fafc");
        add(x, 1, z, "#f8fafc");
        add(x, 2, z, "#f8fafc");
      }
    for (let x = 2; x <= 5; x++)
      for (let z = 2; z <= 5; z++) add(x, 3, z, "#e11d48");
    for (let x = 3; x <= 4; x++)
      for (let z = 3; z <= 4; z++) {
        add(x, 4, z, "#f8fafc");
        add(x, 5, z, "#f8fafc");
      }
    add(3, 4, 5, "#f97316");
    add(3, 5, 5, "#1e293b");
    add(4, 5, 5, "#1e293b");
    for (let x = 2; x <= 5; x++)
      for (let z = 2; z <= 5; z++) add(x, 6, z, "#1e293b");
    add(3, 7, 3, "#fbbf24");
    add(4, 7, 4, "#fbbf24");
  } else if (presetId === "train") {
    for (let z = 1; z <= 6; z++) {
      add(2, 0, z, "#1e293b");
      add(5, 0, z, "#1e293b");
      for (let x = 2; x <= 5; x++) add(x, 1, z, "#e11d48");
    }
    for (let x = 2; x <= 5; x++)
      for (let y = 2; y <= 4; y++) {
        add(x, y, 1, "#fbbf24");
        add(x, y, 2, "#fbbf24");
      }
    for (let x = 3; x <= 4; x++)
      for (let z = 3; z <= 6; z++) {
        add(x, 2, z, "#1e293b");
        add(x, 3, z, "#1e293b");
      }
    add(3, 4, 5, "#fbbf24");
    add(3, 5, 5, "#f8fafc");
    add(3, 6, 4, "#f8fafc");
    add(4, 7, 3, "#38bdf8");
  } else if (presetId === "star_heart") {
    const coords = [
      [3, 1, 3], [4, 1, 3],
      [2, 2, 3], [3, 2, 3], [4, 2, 3], [5, 2, 3],
      [1, 3, 3], [2, 3, 3], [3, 3, 3], [4, 3, 3], [5, 3, 3], [6, 3, 3],
      [1, 4, 3], [2, 4, 3], [3, 4, 3], [4, 4, 3], [5, 4, 3], [6, 4, 3],
      [2, 5, 3], [3, 5, 3], [4, 5, 3], [5, 5, 3],
      [2, 6, 3], [5, 6, 3],
    ];
    coords.forEach(([x, y, z]) => {
      add(x, y, z, "#e11d48");
      add(x, y, z + 1, "#fbbf24");
    });
    add(3, 3, 2, "#38bdf8");
    add(4, 4, 5, "#38bdf8");
  } else {
    for (let x = 1; x <= 6; x++)
      for (let z = 1; z <= 6; z++) add(x, 0, z, "#f8fafc");
    for (let y = 1; y <= 3; y++) {
      for (let x = 2; x <= 5; x++)
        for (let z = 2; z <= 5; z++) {
          const isWindow =
            y === 2 && (x === 2 || x === 5 || z === 2 || z === 5);
          add(x, y, z, isWindow ? "#fbbf24" : "#92400e");
        }
    }
    for (let x = 1; x <= 6; x++)
      for (let z = 1; z <= 6; z++) add(x, 4, z, "#e11d48");
    for (let x = 2; x <= 5; x++)
      for (let z = 2; z <= 5; z++) add(x, 5, z, "#f8fafc");
    for (let x = 3; x <= 4; x++)
      for (let z = 3; z <= 4; z++) add(x, 6, z, "#f8fafc");
    add(5, 5, 5, "#92400e");
    add(5, 6, 5, "#92400e");
    add(5, 7, 5, "#38bdf8");
  }
  return blocks;
}

export const VOXEL_BLUEPRINTS = [
  { id: "cottage", title: "🏡 Лесной терем", blocks: buildVoxelPreset("cottage") },
  { id: "pine_tree", title: "🎄 Ёлка с игрушками", blocks: buildVoxelPreset("pine_tree") },
  { id: "snowman", title: "⛄ Снеговик в шляпе", blocks: buildVoxelPreset("snowman") },
  { id: "train", title: "🚂 Полярный экспресс", blocks: buildVoxelPreset("train") },
  { id: "star_heart", title: "💖 Рубиновое сердце", blocks: buildVoxelPreset("star_heart") },
];


export const BOX_SHAPES = [
  { id: "cube", title: "Классическая сфера", badge: "🔮" },
  { id: "cylinder", title: "Высокий купол", badge: "🏛️" },
  { id: "hex_prism", title: "Гранёный хрусталь", badge: "💎" },
  { id: "pyramid_box", title: "Звёздный фонарь", badge: "✨" },
];

export const WAX_SEALS = [
  { id: "owl", title: "Полярная сова", symbol: "🦉" },
  { id: "snowflake", title: "Снежинка", symbol: "❄️" },
  { id: "crown", title: "Корона", symbol: "👑" },
  { id: "star", title: "Путеводная звезда", symbol: "✦" },
  { id: "compass", title: "Роза ветров", symbol: "🧭" },
];

export const WAX_SEAL_MAP = Object.fromEntries(WAX_SEALS.map((w) => [w.id, w]));

export const BASE_MATERIALS = [
  { id: "mahogany", title: "Красное дерево", color: "#5c2409" },
  { id: "brass", title: "Старинная латунь", color: "#b45309" },
  { id: "obsidian", title: "Звёздный обсидиан", color: "#1e293b" },
  { id: "birch", title: "Карельская берёза", color: "#d6d3d1" },
];

export const BASE_MAT_COLOR_MAP = Object.fromEntries(
  BASE_MATERIALS.map((m) => [m.id, m.color])
);

export const WISH_INSPIRATION_PROMPTS = [
  {
    label: "🤲 Тепло человеческих рук",
    text: "В мире, где так много машин и алгоритмов, я собрал этот снежный шар для тебя вручную — кубик за кубиком, нота за нотой. Пусть в новом году вокруг тебя всегда будет живое человеческое участие и настоящее тепло!",
  },
  {
    label: "🧭 Напутствие Навигатора",
    text: "Приветствую тебя, добрый друг! Посылаю тебе этот хрустальный шар с авторской миниатюрой как путеводный маяк сквозь зимние метели.",
  },
];

export function computeAntiSybilScoreDetails({
  wishText = "",
  wishCharCount = 0,
  uniqueWordCount = 0,
  celestaTrack = [],
  harpTrack = [],
  celloTrack = [],
  fluteTrack = [],
  drumTrack = [],
  voxelsCount = 24,
  engravingText = "",
  candlesCount = 0,
}) {
  const effectiveLen = wishText ? wishText.trim().length : wishCharCount;
  const effectiveWords = wishText
    ? new Set(wishText.trim().toLowerCase().split(/\s+/).filter(Boolean)).size
    : uniqueWordCount || Math.max(8, Math.floor(effectiveLen / 7));

  const wishScore = Math.min(effectiveLen / 12.0 + effectiveWords * 0.8, 45.0);
  const allTracks = [
    ...celestaTrack,
    ...harpTrack,
    ...celloTrack,
    ...fluteTrack,
    ...drumTrack,
  ];
  const activeNotes = allTracks.filter((n) => n > 0).length;
  const uniquePitches = new Set(allTracks.filter((n) => n > 0)).size;
  const melodyScore = Math.min(activeNotes * 0.8 + uniquePitches * 1.8, 30.0);

  const craftScore = Math.min(
    (engravingText || "").trim().length * 0.2 + Math.min(voxelsCount * 0.15, 6.0),
    10.0
  );
  const candlesBonus = Math.min(Math.log2(candlesCount + 1) * 5.0, 15.0);

  const total = Number(
    (wishScore + melodyScore + craftScore + candlesBonus).toFixed(1)
  );

  let echelon = {
    id: "crystal",
    title: "Хрустальный Эшелон",
    label: "❄️ Хрустальный Эшелон (<45)",
    colorClass: "bg-sky-950/80 text-sky-300 border-sky-400/40",
  };
  if (total >= 75) {
    echelon = {
      id: "gold",
      title: "Золотой Мастер",
      label: "🏆 Золотой Эшелон (75–100)",
      colorClass: "bg-amber-500/20 text-amber-300 border-amber-400/50",
    };
  } else if (total >= 45) {
    echelon = {
      id: "silver",
      title: "Серебряный Резонанс",
      label: "🥈 Серебряный Эшелон (45–74)",
      colorClass: "bg-emerald-950/80 text-emerald-300 border-emerald-400/40",
    };
  }

  return {
    wishScore: Number(wishScore.toFixed(1)),
    melodyScore: Number(melodyScore.toFixed(1)),
    craftScore: Number(craftScore.toFixed(1)),
    candlesBonus: Number(candlesBonus.toFixed(1)),
    total,
    echelon,
  };
}

export const TOTEM_PETS = ["Полярная сова", "Северный лис", "Таёжная рысь", "Белый медведь"];