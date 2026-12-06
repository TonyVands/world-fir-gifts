import { SEASON_YEAR } from "./season.js";
import { DRUM_GROOVE_PRESETS, MELODY_PRESETS } from "./music.js";
import { BASE_MATERIALS, BOX_SHAPES, TOTEM_PETS, VOXEL_BLUEPRINTS, WAX_SEALS, computeAntiSybilScoreDetails } from "./craft.js";

// ============================================================================
// 1. CONSTANTS, VOXEL BLUEPRINTS & ORCHESTRA SYNTHESIZER (v10.0 CRYSTAL ORBS)
// ============================================================================
export const GOLDEN_ANGLE_RAD = Math.PI * (3.0 - Math.sqrt(5.0));
export const GIFTS_PER_TIER = 12;
export const VERTICAL_STEP_PER_GIFT = 0.42;

export function getConeEnvelopeRadius(yHeight) {
  const clampedY = Math.max(0, yHeight);
  return 1.85 + clampedY * 0.24 + 0.35 * Math.sqrt(clampedY);
}

export function computeFibonacciSpiralSlot(sequenceNumber) {
  const tierIndex = Math.floor(sequenceNumber / GIFTS_PER_TIER);
  const branchAngleRad = (sequenceNumber * GOLDEN_ANGLE_RAD) % (2.0 * Math.PI);
  const yHeight = Number((sequenceNumber * VERTICAL_STEP_PER_GIFT).toFixed(4));
  // Кромка листвы яруса и подвес подарочных шаров СНАРУЖИ — за кончиками лап
  const foliageEdge = getConeEnvelopeRadius(yHeight + 1.2) * 0.88;
  const tierWave = 0.24 * Math.sin(sequenceNumber * 0.7);
  const radiusOffset = Number((foliageEdge + 3.3 + tierWave).toFixed(4));

  return {
    sequence_number: sequenceNumber,
    tier_index: tierIndex,
    branch_angle_rad: Number(branchAngleRad.toFixed(6)),
    radius_offset: radiusOffset,
    y_height: yHeight,
  };
}

// Раскладка шаров для нового облика: верхний шар висит ниже звезды и макушки,
// нижний — над снежной «юбкой». Шаг подстраивается под число шаров, поэтому
// ни 10, ни 500 подарков не уходят ни в звезду, ни под снег.
export const DISPLAY_TOP_Y = 6.2; // y_height верхнего шара (мир: 60 - 6.2 = 53.8)
export const DISPLAY_BOTTOM_Y = 52.2; // y_height нижнего шара (мир ≈ 7.8); ниже — «Ярус памяти»
export const DISPLAY_MAX_STEP = 1.15;
export function computeDisplaySlot(sequenceNumber, total) {
  const base = computeFibonacciSpiralSlot(sequenceNumber);
  const span = DISPLAY_BOTTOM_Y - DISPLAY_TOP_Y;
  const step = total > 1 ? Math.min(DISPLAY_MAX_STEP, span / (total - 1)) : 0;
  const yHeight = DISPLAY_TOP_Y + sequenceNumber * step;
  // Кончики лап новой ели: envelope + 1.25. Шар висит сразу за ними, а не в
  // пустоте на 3 единицы дальше — иначе ветка-подвес торчит в воздухе.
  const foliageTip = getConeEnvelopeRadius(yHeight) + 1.25;
  const tierWave = 0.22 * Math.sin(sequenceNumber * 0.7);
  return {
    ...base,
    radius_offset: Number((foliageTip + 1.35 + tierWave).toFixed(4)),
    y_height: Number(yHeight.toFixed(4)),
  };
}

export function generateProceduralGifts(count = 144) {
  const shapes = BOX_SHAPES.map((b) => b.id);
  const seals = WAX_SEALS.map((w) => w.id);
  const ribbons = ["#fbbf24", "#fef08a", "#38bdf8", "#f43f5e", "#34d399"];
  const cities = ["Мирный", "Архангельск", "Санкт-Петербург", "Ярославль", "Уфа", "Мурманск", "Казань"];
  const names = ["Мастер Илья", "Анна (Ручная лепка)", "Тимур", "Елена", "Дмитрий", "София", "Артём"];
  const list = [];

  for (let seq = 0; seq < count; seq++) {
    const preset = MELODY_PRESETS[seq % MELODY_PRESETS.length];
    const blueprint = VOXEL_BLUEPRINTS[seq % VOXEL_BLUEPRINTS.length];

    const wishLen = 150 + ((seq * 31) % 250);
    const candles = seq % 4 === 0 ? 0 : (seq * 2) % 9;
    const engrave = `Ручная работа • ${SEASON_YEAR}`;

    const scoreObj = computeAntiSybilScoreDetails({
      wishCharCount: wishLen,
      celestaTrack: preset.celesta,
      harpTrack: preset.harp,
      celloTrack: preset.cello,
      fluteTrack: preset.flute,
      voxelsCount: blueprint.blocks.length,
      engravingText: engrave,
      candlesCount: candles,
    });

    list.push({
      id: `gift-node-${seq}`,
      author_id: `user-${seq}`,
      created_order: seq,
      offline: true,
      quality_score: scoreObj.total,
      coordinates: computeFibonacciSpiralSlot(seq),
      snowglobe: {
        sculpture_id: blueprint.id,
        voxels: blueprint.blocks,
        base_material: BASE_MATERIALS[seq % BASE_MATERIALS.length].id,
        glitter_color: ["#fde047", "#38bdf8", "#f472b6", "#34d399"][seq % 4],
        custom_craft_title: blueprint.title,
        engraving_text: engrave,
      },
      packaging: {
        box_shape: shapes[seq % shapes.length],
        paper_pattern: "nordic_knit",
        ribbon_color: ribbons[seq % ribbons.length],
        wax_seal_stamp: seals[seq % seals.length],
      },
      melody: {
        tempo_bpm: preset.tempo,
        celesta_track: [...preset.celesta],
        harp_track: [...preset.harp],
        cello_track: [...preset.cello],
        flute_track: [...preset.flute],
        drum_track: [...(preset.drum_track || DRUM_GROOVE_PRESETS[0].pattern)],
      },
      card_preview: {
        teaser_tag: `${blueprint.title} • Шар #${seq + 1}`,
        author_display_name: `${names[seq % names.length]}`,
        city: cities[seq % cities.length],
        totem_pet: TOTEM_PETS[seq % TOTEM_PETS.length],
      },
      secret_wish:
        "В мире, переполненном машинами, я собрал этот снежный шар для тебя вручную — кубик за кубиком. Пусть в новом году дома ждёт живое тепло и уют!",
      wish_char_count: wishLen,
      candles_count: candles,
    });
  }

  list.sort(
    (a, b) =>
      b.quality_score - a.quality_score || a.created_order - b.created_order
  );
  list.forEach((gift, sortedSeq) => {
    gift.coordinates = computeFibonacciSpiralSlot(sortedSeq);
  });
  return list;
}