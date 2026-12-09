// Простой пикер мелодий для мастерской: список пресетов без секвенсора.
// Выбор мелодии одним кликом — сразу применяет темп, ноты, барабаны и тембры.
import { useState, useMemo } from "react";
import { MELODY_PRESETS } from "../lib/music.js";
import { EXTENDED_MELODY_PRESETS } from "../lib/melodyPresetsExtended.js";
import { musicBoxSynth } from "../lib/music.js";
import { glassPanel } from "./styles.js";

export const CATEGORY_ORDER = [
  { id: "christmas", label: "🎄 Новогодние", emoji: "🎄" },
  { id: "classical", label: "🎻 Классика", emoji: "🎻" },
  { id: "folk", label: "🌍 Народные", emoji: "🌍" },
  { id: "soundtracks", label: "🎬 Саундтреки", emoji: "🎬" },
];

// Объединяем базовые и расширенные пресеты
const ALL_PRESETS = [...MELODY_PRESETS, ...EXTENDED_MELODY_PRESETS];

function getCategory(preset) {
  const name = preset.name.toLowerCase();
  const genre = (preset.genre || "").toLowerCase();
  if (name.includes("тихая ночь") || name.includes("дзингл") || name.includes("колокольная") || name.includes("we wish") || name.includes("jelly") || name.includes("рождеств") || name.includes("новогодн") || name.includes("снег") || name.includes("зимн") || name.includes("ёлк") || name.includes("елк") || genre.includes("рождеств") || genre.includes("новогодн")) {
    return "christmas";
  }
  if (genre.includes("классик") || genre.includes("бетховен") || genre.includes("мозарт") || genre.includes("бах") || genre.includes("чайковск") || genre.includes("шопен") || genre.includes("брамс") || genre.includes("пахельбел") || genre.includes("грюбер") || genre.includes("леонтович") || genre.includes("пиерпонт") || genre.includes("вивальди") || genre.includes("моцарт") || genre.includes("григ") || genre.includes("штраус") || genre.includes("оффенбах") || genre.includes("хачатурян") || genre.includes("прокофьев") || genre.includes("шостакович") || genre.includes("шуберт") || genre.includes("гуно") || genre.includes("лист") || genre.includes("рахманинов") || genre.includes("равель")) {
    return "classical";
  }
  if (genre.includes("народн") || genre.includes("английск") || genre.includes("фолк") || name.includes("зелёные") || name.includes("скарборо") || name.includes("greensleeves") || name.includes("scarborough")) {
    return "folk";
  }
  return "soundtracks";
}

export function MelodyPresetPicker({
  value,
  onChange,
  player,
  playing,
  onTogglePlay,
  selectedPresetId,
  onSelectPreset,
}) {
  const [category, setCategory] = useState("christmas");
  const [previewId, setPreviewId] = useState(null);

  const presetsByCategory = useMemo(() => {
    const grouped = { christmas: [], classical: [], folk: [], soundtracks: [] };
    ALL_PRESETS.forEach((p) => {
      const cat = getCategory(p);
      grouped[cat].push(p);
    });
    return grouped;
  }, []);

  const currentPresets = presetsByCategory[category] || [];
  const selectedPreset = ALL_PRESETS.find((p) => p.name === selectedPresetId) || currentPresets[0];

  const applyPreset = (preset) => {
    onChange({
      ...value,
      tempo: preset.tempo,
      celesta: [...preset.celesta],
      harp: [...preset.harp],
      cello: [...preset.cello],
      flute: [...preset.flute],
      drum_track: [...preset.drum_track],
      voices: { ...value.voices, celesta: "musicbox", harp: "harp", cello: "cello", flute: "flute" },
    });
    onSelectPreset?.(preset.name);
    setPreviewId(preset.name);
    // Автовоспроизведение при выборе
    if (player) {
      player.playMelody?.(
        preset.tempo,
        preset.celesta,
        preset.harp,
        preset.cello,
        preset.flute,
        preset.drum_track,
        null,
        "workshop-preset-preview",
        { celesta: "musicbox", harp: "harp", cello: "cello", flute: "flute" }
      );
    }
  };

  const handlePreview = (preset) => {
    if (previewId === preset.name) {
      musicBoxSynth.stop();
      setPreviewId(null);
    } else {
      setPreviewId(preset.name);
      musicBoxSynth.playMelody(
        preset.tempo,
        preset.celesta,
        preset.harp,
        preset.cello,
        preset.flute,
        preset.drum_track,
        null,
        "workshop-preset-preview",
        { celesta: "musicbox", harp: "harp", cello: "cello", flute: "flute" }
      );
    }
  };

  return (
    <div className="space-y-3 p-3 rounded-2xl bg-white/[0.04] border border-sky-200/20">
      {/* Категории */}
      <div className="flex gap-1.5 flex-wrap" role="tablist" aria-label="Категории мелодий">
        {CATEGORY_ORDER.map((cat) => {
          const count = presetsByCategory[cat.id]?.length || 0;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 rounded-full text-[11px] transition ${
                category === cat.id
                  ? "bg-amber-300 text-slate-950 font-semibold"
                  : "bg-white/10 text-slate-300 hover:bg-white/20"
              }`}
            >
              {cat.emoji} {cat.label} <span className="opacity-60">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Список пресетов */}
      <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
        {currentPresets.map((preset) => {
          const isSelected = selectedPresetId === preset.name;
          const isPreviewing = previewId === preset.name;
          return (
            <button
              key={preset.name}
              type="button"
              onClick={() => applyPreset(preset)}
              onMouseEnter={() => !isSelected && handlePreview(preset)}
              onMouseLeave={() => !isSelected && previewId && handlePreview(preset)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition ${
                isSelected
                  ? "bg-amber-300/15 border-amber-300"
                  : isPreviewing
                    ? "bg-sky-300/10 border-sky-300"
                    : "bg-white/[0.04] border-white/10 hover:bg-white/10"
              }`}
            >
              <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                isSelected ? "bg-amber-300 text-slate-950" : isPreviewing ? "bg-sky-300 text-slate-950 animate-pulse" : "bg-white/10 text-white"
              }`}>
                {isPreviewing ? "❚❚" : "▶"}
              </span>
              <div className="flex-1 min-w-0">
                <div className={`block text-sm font-semibold ${isSelected ? "text-amber-50" : "text-slate-100"}`}>
                  {preset.name.replace("🎵 ", "").replace("🎄 ", "").replace("🎻 ", "").replace("🌍 ", "").replace("🎬 ", "")}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <span>{preset.genre}</span>
                  <span>·</span>
                  <span>{preset.tempo} BPM</span>
                  <span>·</span>
                  <span>{[preset.celesta, preset.harp, preset.cello, preset.flute].flat().filter(n => n > 0).length} нот</span>
                </div>
              </div>
              {isSelected && <span className="text-amber-300 text-lg">✓</span>}
            </button>
          );
        })}
      </div>

      {/* Инфо о выбранной мелодии */}
      {selectedPreset && (
        <div className="rounded-xl bg-black/30 border border-white/10 p-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-300">
            <span className="px-2 py-0.5 rounded bg-amber-300/20 text-amber-200">Выбрано:</span>
            <span className="font-semibold text-white">{selectedPreset.name.replace("🎵 ", "")}</span>
            <span className="text-slate-500">·</span>
            <span>{selectedPreset.genre}</span>
            <span className="text-slate-500">·</span>
            <span>{selectedPreset.tempo} BPM</span>
            <span className="text-slate-500">·</span>
            <span>{[selectedPreset.celesta, selectedPreset.harp, selectedPreset.cello, selectedPreset.flute].flat().filter(n => n > 0).length} нот</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[
              { key: "celesta", label: "Мотив", color: "#ffd98a" },
              { key: "harp", label: "Аккомпанемент", color: "#9fd0ff" },
              { key: "cello", label: "Бас", color: "#ff9fb8" },
              { key: "flute", label: "Голос", color: "#a8f0c0" },
              { key: "drum_track", label: "Ритм", color: "#c4b5fd" },
            ].map((track) => {
              const notes = selectedPreset[track.key] || [];
              const activeNotes = notes.filter((n) => n > 0).length;
              return activeNotes > 0 && (
                <span key={track.key} className="px-2 py-0.5 rounded-full text-[10px] border" style={{ borderColor: track.color, color: track.color }}>
                  {track.label}: {activeNotes}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Кнопка "Слушать" внизу */}
      <button
        type="button"
        onClick={onTogglePlay}
        disabled={!selectedPresetId}
        className="w-full py-2.5 rounded-xl bg-sky-200 text-slate-950 text-sm font-semibold disabled:opacity-40"
      >
        {playing ? "❚❚ Остановить" : "▶ Послушать выбранную мелодию"}
      </button>
    </div>
  );
}

export default MelodyPresetPicker;