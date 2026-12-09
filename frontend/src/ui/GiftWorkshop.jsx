import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import VoxelPaintEditor from "./VoxelPaintEditor.jsx";
import MelodyPresetPicker from "./MelodyPresetPicker.jsx";
import { SEASON_YEAR } from "../lib/season.js";
import { inspectVoxelGeometrySafety } from "../lib/voxelSafety.js";
import { inspectContentSafety } from "../lib/moderation.js";
import { ADVENT_VOICES } from "../lib/advent.js";
import { CIRCLE_OF_FIFTHS_SECTORS, DEFAULT_VOICES, DRUM_GROOVE_PRESETS, DRUM_INSTRUMENTS, GUIDED_CIRCLE_PROGRESSIONS, MELODY_PRESETS, NOTE_META, SCALE_MODES, VOICE_BY_ID, VOICE_OPTIONS, build16StepTracksFrom4Bars, harmonizeOrchestraFromWish, musicBoxSynth, normalizeTrackTo16Steps, quantizeTrackToScale } from "../lib/music.js";
import { BASE_MAT_COLOR_MAP, TOTEM_PETS, VOXEL_BLUEPRINTS, VOXEL_PALETTE, WISH_INSPIRATION_PROMPTS, computeAntiSybilScoreDetails } from "../lib/craft.js";
import { glassPanel } from "./styles.js";
import { loadDraft, saveDraft, clearDraft } from "../lib/workshopDraft.js";

// ============================================================================
// 4. МОДАЛЬНОЕ ОКНО МАСТЕРСКОЙ 3D-ШАРА, КВИНТОВОГО КРУГА И 5 ДОРОЖЕК (v14.0)
// ============================================================================
// ============================================================================
// 4.1. СТУДИЯ МЕЛОДИИ: привычный шаговый секвенсор (16 шагов × 5 дорожек)
// ============================================================================
export const SCALE_SHORT = {
  pentatonic: "Пентатоника",
  c_major: "Мажор",
  a_minor: "Минор",
  dorian: "Северный",
  lydian: "Сказочный",
  harmonic_minor: "Щелкунчик",
  mixolydian: "Хоровод",
  phrygian: "Кристалл",
};

export const MELODY_MOODS = [
  { id: "tale", label: "❄️ Сказка", text: "сказочный рождественский вальс со снежными бубенцами",
    voices: { celesta: "musicbox", harp: "harp", cello: "strings", flute: "flute" } },
  { id: "lullaby", label: "🌙 Колыбельная", text: "тихая нежная колыбельная зимней ночи",
    voices: { celesta: "celesta", harp: "piano", cello: "pad", flute: "choir" } },
  { id: "party", label: "🎉 Праздник", text: "весёлый праздничный марш, бубенцы и смех",
    voices: { celesta: "glock", harp: "guitar", cello: "bass", flute: "clarinet" } },
  { id: "aurora", label: "✨ Сияние", text: "волшебное северное сияние и звёзды над тайгой",
    voices: { celesta: "bells", harp: "epiano", cello: "pad", flute: "choir" } },
  // --- Рождественские хиты ---
  { id: "rockin", label: "🎄 Rockin' Around", text: "Рок-н-ролл рождественский, свинговый ритм",
    voices: { celesta: "musicbox", harp: "harp", cello: "strings", flute: "flute" },
    melody: MELODY_PRESETS.find(p => p.id === "rockin") || MELODY_PRESETS.find(p => p.name.includes("Rockin")) },
  { id: "lastxmas", label: "🎅 Last Christmas", text: "Синт-поп 80-х, знаковый синт-хук",
    voices: { celesta: "musicbox", harp: "epiano", cello: "bass", flute: "flute" },
    melody: MELODY_PRESETS.find(p => p.id === "lastxmas") || MELODY_PRESETS.find(p => p.name.includes("Last Christmas")) },
  { id: "jingle", label: "🔔 Jingle Bells", text: "Классика рождественская, бодрый темп",
    voices: { celesta: "glock", harp: "harp", cello: "strings", flute: "flute" },
    melody: MELODY_PRESETS.find(p => p.id === "jingle") || MELODY_PRESETS.find(p => p.name.includes("Jingle")) },
  { id: "wishyou", label: "🎁 We Wish You a Merry Christmas", text: "Традиционный гимн, торжественный темп",
    voices: { celesta: "bells", harp: "harp", cello: "strings", flute: "choir" },
    melody: MELODY_PRESETS.find(p => p.id === "wishyou") || MELODY_PRESETS.find(p => p.name.includes("Wish You")) },
];

export const INSTRUMENT_SHORT = {
  celesta: { icon: "🔔", name: "Челеста", cell: "bg-amber-300", ring: "ring-amber-300" },
  harp: { icon: "🪕", name: "Арфа", cell: "bg-sky-300", ring: "ring-sky-300" },
  cello: { icon: "🎻", name: "Виолончель", cell: "bg-rose-400", ring: "ring-rose-400" },
  flute: { icon: "🪈", name: "Флейта", cell: "bg-emerald-300", ring: "ring-emerald-300" },
  drums: { icon: "🥁", name: "Ритм", cell: "bg-violet-300", ring: "ring-violet-300" },
};

export const STUDIO_PLAYBACK_ID = "workshop-live";

export function StudioTip({ step, total, onNext, onSkip, arrow = "up", children }) {
  return (
    <div className="relative rounded-2xl bg-amber-300 text-slate-950 p-3 shadow-lg shadow-amber-500/20" role="note">
      <span
        className={`absolute left-8 w-3 h-3 rotate-45 bg-amber-300 ${arrow === "up" ? "-top-1.5" : "-bottom-1.5"}`}
        aria-hidden="true"
      />
      <div className="text-sm leading-snug">{children}</div>
      <div className="flex items-center gap-2 mt-2">
        <span className="text-[11px] opacity-70">
          {step + 1} из {total}
        </span>
        <button type="button" onClick={onSkip} className="ml-auto text-xs underline opacity-70">
          Пропустить
        </button>
        <button type="button" onClick={onNext} className="h-8 px-3 rounded-lg bg-slate-950 text-amber-200 text-xs font-semibold">
          {step + 1 >= total ? "Понятно" : "Дальше"}
        </button>
      </div>
    </div>
  );
}

// Эльф-музыкант для студии: колпак цвета дорожки, инструмент в руках.
export function StudioElf({ color, icon, hit, muted, selected, size = 64 }) {
  return (
    <div className="relative" style={{ width: size, height: size * 1.15 }}>
      <svg
        viewBox="0 0 64 74"
        width={size}
        height={size * 1.15}
        aria-hidden="true"
        style={{
          transition: "transform .12s ease-out, filter .2s",
          transform: hit ? "translateY(-5px) scale(1.06)" : "none",
          filter: muted ? "grayscale(1) brightness(.6)" : selected ? `drop-shadow(0 0 8px ${color})` : "none",
        }}
      >
        {/* колпак */}
        <path d="M18 30 L36 2 Q40 0 42 6 L46 30 Z" fill={color} />
        <circle cx="40" cy="4" r="4" fill="#f8fafc" />
        <rect x="14" y="27" width="36" height="7" rx="3.5" fill="#f8fafc" />
        {/* лицо */}
        <circle cx="32" cy="42" r="12" fill="#fde2c8" />
        <circle cx="27.5" cy="41" r="1.6" fill="#1e293b" />
        <circle cx="36.5" cy="41" r="1.6" fill="#1e293b" />
        <circle cx="25" cy="46" r="2.2" fill="#fca5a5" opacity=".7" />
        <circle cx="39" cy="46" r="2.2" fill="#fca5a5" opacity=".7" />
        {muted ? (
          <path d="M28 48 h8" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
        ) : (
          <path d="M28 47 q4 4 8 0" stroke="#1e293b" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        )}
        {/* ушки */}
        <path d="M20 40 l-5 -3 l3 7 z" fill="#fde2c8" />
        <path d="M44 40 l5 -3 l-3 7 z" fill="#fde2c8" />
        {/* кафтан */}
        <path d="M18 74 Q18 56 32 54 Q46 56 46 74 Z" fill={color} opacity=".85" />
        <path d="M32 55 V74" stroke="#f8fafc" strokeWidth="1.5" opacity=".6" />
      </svg>
      <span
        className="absolute text-[22px] leading-none"
        style={{ right: -4, bottom: 2, transition: "transform .12s", transform: hit ? "rotate(-14deg)" : "none", filter: muted ? "grayscale(1)" : "none" }}
      >
        {icon}
      </span>
      {hit && <span className="absolute -top-1 -right-1 text-sm text-white animate-ping">♪</span>}
      {muted && <span className="absolute -top-1 right-0 text-xs text-slate-300">💤</span>}
    </div>
  );
}

export function MelodyStudio({
  tracks,
  setTrack,
  tempo,
  setTempo,
  scaleId,
  onScaleChange,
  onCompose,
  autoplayTick = 0,
  harmonyPanel,
  voices = DEFAULT_VOICES,
  setVoice,
  extraVoices = [],
  lockedVoices = 0,
  melodies = [],
  onMelody,
}) {
  const [active, setActive] = useState("celesta");
  const [isPlaying, setIsPlaying] = useState(false);
  const [playStep, setPlayStep] = useState(null);
  const [pausedAt, setPausedAt] = useState(0);
  const [loop, setLoop] = useState(true);
  const [showHarmony, setShowHarmony] = useState(false);
  const [mutes, setMutes] = useState({});
  const patternRef = useRef(null);
  patternRef.current = { tempo, loop, voices, ...tracks };

  useEffect(() => {
    const unsub = musicBoxSynth.subscribe((st) => {
      const mine = st.playingId === STUDIO_PLAYBACK_ID;
      setIsPlaying(mine);
      if (mine && st.step != null) setPlayStep(st.step);
      if (!mine) setPlayStep(null);
    });
    return () => {
      unsub();
      if (musicBoxSynth.activePlayingId === STUDIO_PLAYBACK_ID) musicBoxSynth.stop();
      // заглушки студии не должны влиять на прослушивание шаров на Ёлке
      Object.keys(INSTRUMENT_SHORT).forEach((id) => musicBoxSynth.setTrackMix(id, { muted: false }));
    };
  }, []);

  useEffect(() => {
    Object.keys(INSTRUMENT_SHORT).forEach((id) => musicBoxSynth.setTrackMix(id, { muted: Boolean(mutes[id]) }));
  }, [mutes]);

  const play = (from = pausedAt) => musicBoxSynth.playLive(STUDIO_PLAYBACK_ID, () => patternRef.current, from);

  // «Сочинить», смена лада или аккордов — сразу слышим результат с начала
  const seenTickRef = useRef(autoplayTick);
  useEffect(() => {
    if (autoplayTick === seenTickRef.current) return;
    seenTickRef.current = autoplayTick;
    play(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplayTick]);
  const pause = () => {
    setPausedAt(playStep == null ? 0 : (playStep + 1) % 16);
    musicBoxSynth.stop();
  };
  const stop = () => {
    setPausedAt(0);
    musicBoxSynth.stop();
  };

  const scale = SCALE_MODES.find((m) => m.id === scaleId) || SCALE_MODES[0];
  const cursor = isPlaying ? playStep : null;

  // ---------- общие данные ----------
  const MUSICIANS = [
    { id: "celesta", role: "Мелодия", hint: "главный голос", color: "#fcd34d", cell: "bg-amber-300" },
    { id: "harp", role: "Аккорды", hint: "подыгрывает", color: "#7dd3fc", cell: "bg-sky-300" },
    { id: "cello", role: "Бас", hint: "низкие ноты", color: "#fb7185", cell: "bg-rose-400" },
    { id: "flute", role: "Соло", hint: "украшения", color: "#6ee7b7", cell: "bg-emerald-300" },
    { id: "drums", role: "Ритм", hint: "бубенцы и удары", color: "#c4b5fd", cell: "bg-violet-300" },
  ];
  const allVoices = [...VOICE_OPTIONS, ...extraVoices];
  const voiceOf = (id) => (id === "drums" ? null : VOICE_BY_ID[voices[id] || DEFAULT_VOICES[id]]);
  const SOLFEGE = { C: "До", D: "Ре", E: "Ми", F: "Фа", G: "Соль", A: "Ля", B: "Си" };
  const ruNote = (label) => {
    const m = /^([A-G])(#?)(\d)$/.exec(label || "");
    if (!m) return { name: label, oct: "" };
    return { name: `${SOLFEGE[m[1]]}${m[2] ? "♯" : ""}`, oct: m[3] };
  };
  const DRUM_RU = { 6: "Треуг.", 5: "Шейкер", 4: "Бубенцы", 3: "Щелчок", 2: "Малый", 1: "Бочка" };

  // ---------- отмена ----------
  const historyRef = useRef([]);
  const snapshot = () => {
    historyRef.current.push({ ...tracks });
    if (historyRef.current.length > 40) historyRef.current.shift();
  };
  const undo = () => {
    const prev = historyRef.current.pop();
    if (!prev) return;
    Object.keys(INSTRUMENT_SHORT).forEach((id) => setTrack(id, () => [...(prev[id] || Array(16).fill(0))]));
  };
  const editTrack = (id, updater) => {
    snapshot();
    setTrack(id, updater);
  };

  // ---------- режим ----------
  const [mode, setModeState] = useState(() => {
    try {
      return localStorage.getItem("wfg_studio_mode") || "simple";
    } catch {
      return "simple";
    }
  });
  const setMode = (m) => {
    setModeState(m);
    try {
      localStorage.setItem("wfg_studio_mode", m);
    } catch {
      /* без хранилища */
    }
  };

  // ---------- подсказки при первом входе в «Подробно» ----------
  const [tourStep, setTourStep] = useState(null);
  useEffect(() => {
    if (mode !== "pro") return;
    try {
      if (!localStorage.getItem("wfg_studio_tour")) setTourStep(0);
    } catch {
      /* без хранилища — без тура */
    }
  }, [mode]);
  const endTour = () => {
    setTourStep(null);
    try {
      localStorage.setItem("wfg_studio_tour", "1");
    } catch {
      /* ок */
    }
  };
  const nextTour = () => (tourStep >= 2 ? endTour() : setTourStep(tourStep + 1));

  // ---------- простой режим: настроение → вариант → инструмент ----------
  const [moodId, setMoodId] = useState(null);
  const [batch, setBatch] = useState(0);
  const [variantIdx, setVariantIdx] = useState(null);
  const [showAllVoices, setShowAllVoices] = useState(false);
  const moods = [...MELODY_MOODS, ...melodies.map((m) => ({ id: `advent_${m.id}`, label: `🎁 ${m.title}`, melody: m }))];
  const mood = moods.find((m) => m.id === moodId) || null;
  const variants = useMemo(() => {
    if (!mood) return [];
    if (mood.melody) return [{ ...mood.melody, title: "Как в окошке календаря" }];
    return [0, 1, 2].map((k) => {
      const h = harmonizeOrchestraFromWish(`${mood.text} #${batch * 3 + k}`, scaleId);
      return { ...h, voices: mood.voices, title: ["Вариант А", "Вариант Б", "Вариант В"][k] };
    });
  }, [mood, batch, scaleId]);
  const pickVariant = (i) => {
    snapshot();
    setVariantIdx(i);
    onMelody?.(variants[i]); // применяет темп, ноты и звуки — и запускает воспроизведение
  };
  const pickMood = (id) => {
    setMoodId(id);
    setVariantIdx(null);
    setBatch(0);
  };
  const LEAD_TOP = ["musicbox", "piano", "bells", "celesta", "glock", "harp", "flute", "choir"];

  // ---------- подробный режим ----------
  const [voiceMenuFor, setVoiceMenuFor] = useState(null);
  const meta = MUSICIANS.find((m) => m.id === active) || MUSICIANS[0];
  const rows =
    active === "drums"
      ? DRUM_INSTRUMENTS.filter((r) => r.index > 0)
      : NOTE_META.filter((r) => r.index > 0 && scale.notes.includes(r.index));
  const track = tracks[active] || [];
  const toggleCell = (stepIdx, noteVal) => {
    musicBoxSynth.playSingleNote(active, noteVal, active === "drums" ? null : voices[active] || DEFAULT_VOICES[active]);
    editTrack(active, (prev) => prev.map((n, i) => (i === stepIdx ? (n === noteVal ? 0 : noteVal) : n)));
  };
  const sectionTitle = "text-[11px] uppercase tracking-[0.14em] text-slate-400";
  const iconBtn = "h-11 rounded-xl flex items-center justify-center transition";

  // мини-дорожка: столбики по высоте ноты
  const MiniPattern = ({ arr, color }) => (
    <div className="flex-1 grid gap-[2px] items-end h-6" style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }} aria-hidden="true">
      {Array.from({ length: 16 }).map((_, i) => {
        const v = arr?.[i] || 0;
        const h = v > 0 ? 25 + Math.min(75, (v / 18) * 75) : 8;
        return (
          <div
            key={i}
            style={{ height: `${h}%`, background: v > 0 ? color : "rgba(255,255,255,0.12)", opacity: cursor === i ? 1 : v > 0 ? 0.85 : 1 }}
            className={`rounded-[2px] ${cursor === i ? "ring-1 ring-white" : ""}`}
          />
        );
      })}
    </div>
  );

  return (
    <div className="space-y-3">
      {/* Переключатель режимов */}
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm text-slate-300">
          {mode === "simple" ? "Мелодия за три касания" : "В шкатулке играют 5 музыкантов"}
        </div>
        <div className="flex gap-1 p-1 rounded-xl bg-white/5 shrink-0" role="tablist" aria-label="Режим студии">
          {[
            { id: "simple", label: "Просто" },
            { id: "pro", label: "Подробно" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`h-9 px-3 rounded-lg text-sm ${mode === m.id ? "bg-white/15 text-white font-semibold" : "text-slate-400"}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {mode === "simple" ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className={sectionTitle}>Шаг 1 · Настроение</div>
            <div className="grid grid-cols-2 gap-2">
              {moods.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => pickMood(m.id)}
                  className={`text-left px-3.5 py-3 rounded-2xl border transition ${
                    moodId === m.id ? "bg-amber-300/15 border-amber-300 text-amber-50" : "bg-white/[0.04] border-white/10 text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <div className="text-sm font-semibold">{m.label}</div>
                  {m.voices && (
                    <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                      {Object.values(m.voices)
                        .slice(0, 3)
                        .map((v) => VOICE_BY_ID[v]?.name)
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className={`space-y-2 ${mood ? "" : "opacity-40 pointer-events-none"}`} aria-disabled={!mood}>
            <div className={sectionTitle}>Шаг 2 · Послушайте и выберите</div>
            {variants.map((v, i) => {
              const selected = variantIdx === i;
              return (
                <button
                  key={`${batch}-${i}`}
                  type="button"
                  onClick={() => (selected && isPlaying ? stop() : pickVariant(i))}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-left ${
                    selected ? "bg-amber-300/15 border-amber-300" : "bg-white/[0.04] border-white/10 hover:bg-white/10"
                  }`}
                >
                  <span className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${selected ? "bg-amber-300 text-slate-950" : "bg-white/10 text-white"}`}>
                    {selected && isPlaying ? "❚❚" : "▶"}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className={`block text-sm font-semibold ${selected ? "text-amber-50" : "text-slate-100"}`}>{v.title}</span>
                    <span className="block text-[11px] text-slate-400">
                      {selected ? (isPlaying ? "играет…" : "выбран") : `темп ${v.tempo}`}
                    </span>
                  </span>
                  <MiniPattern arr={v.celesta} color={selected ? "#fcd34d" : "#94a3b8"} />
                </button>
              );
            })}
            {mood && !mood.melody && (
              <button
                type="button"
                onClick={() => {
                  setBatch((b) => b + 1);
                  setVariantIdx(null);
                }}
                className="w-full h-11 rounded-2xl border border-dashed border-white/20 text-sm text-slate-300 hover:bg-white/5"
              >
                🎲 Сочинить ещё три
              </button>
            )}
            {!mood && <div className="text-xs text-slate-500">Сначала выберите настроение</div>}
          </div>

          <div className={`space-y-2 ${variantIdx != null ? "" : "opacity-40 pointer-events-none"}`}>
            <div className={sectionTitle}>Шаг 3 · Главный инструмент</div>
            <div className="grid grid-cols-4 gap-2">
              {(showAllVoices ? allVoices : allVoices.filter((v) => LEAD_TOP.includes(v.id))).map((v) => {
                const on = (voices.celesta || DEFAULT_VOICES.celesta) === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setVoice("celesta", v.id);
                      musicBoxSynth.playSingleNote("celesta", 9, v.id);
                    }}
                    className={`h-16 rounded-2xl border flex flex-col items-center justify-center gap-0.5 ${
                      on ? "bg-amber-300/15 border-amber-300 text-amber-50" : "bg-white/[0.04] border-white/10 text-slate-200"
                    }`}
                  >
                    <span className="text-lg leading-none">{v.icon}</span>
                    <span className="text-[11px]">{v.name}</span>
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={() => setShowAllVoices((s) => !s)} className="text-xs text-amber-200/90 underline-offset-2 hover:underline">
              {showAllVoices ? "Свернуть" : `Все инструменты (${allVoices.length})`}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMode("pro")}
            className="w-full flex items-center gap-2 p-2.5 rounded-2xl border border-white/10 bg-gradient-to-r from-indigo-500/15 to-fuchsia-500/10 hover:from-indigo-500/25 text-left"
          >
            <span className="flex -space-x-3 shrink-0">
              {MUSICIANS.map((m) => (
                <StudioElf key={m.id} color={m.color} icon="" size={30} />
              ))}
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-white">В шкатулке играют 5 музыкантов</span>
              <span className="block text-[11px] text-slate-400">Мелодия, аккорды, бас, соло и ритм — каждому свой инструмент</span>
            </span>
            <span className="text-amber-200 text-sm shrink-0">Подробно →</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Сцена: 5 эльфов-музыкантов */}
          <div className="rounded-2xl bg-gradient-to-b from-indigo-500/10 to-transparent border border-white/10 p-2">
            <div className="grid grid-cols-5 gap-1">
              {MUSICIANS.map((m, i) => {
                const v = voiceOf(m.id);
                const arr = tracks[m.id] || [];
                const notes = arr.filter((n) => n > 0).length;
                const muted = Boolean(mutes[m.id]);
                const hit = cursor != null && !muted && (arr[cursor] || 0) > 0;
                return (
                  <div key={m.id} className="flex flex-col items-center gap-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setMutes((p) => ({ ...p, [m.id]: !p[m.id] }));
                        if (muted && !isPlaying) musicBoxSynth.playSingleNote(m.id, m.id === "drums" ? 4 : 9, m.id === "drums" ? null : voices[m.id] || DEFAULT_VOICES[m.id]);
                      }}
                      aria-pressed={!muted}
                      aria-label={`${m.role}: ${muted ? "молчит — нажмите, чтобы заиграл" : "играет — нажмите, чтобы замолчал"}`}
                      className={`rounded-2xl p-1 transition ${active === m.id ? "bg-white/10" : ""}`}
                    >
                      <StudioElf color={m.color} icon={v?.icon || "🥁"} hit={hit} muted={muted} selected={active === m.id} size={52} />
                    </button>
                    <div className="text-[11px] font-semibold leading-tight text-center" style={{ color: muted ? "#64748b" : m.color }}>
                      {i + 1}. {m.role}
                    </div>
                    {m.id !== "drums" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActive(m.id);
                          setVoiceMenuFor((x) => (x === m.id ? null : m.id));
                        }}
                        aria-expanded={voiceMenuFor === m.id}
                        title="Сменить инструмент"
                        className={`w-full h-8 px-1 rounded-lg text-[10px] flex items-center justify-center gap-0.5 border ${
                          voiceMenuFor === m.id ? "bg-white/20 border-white/40 text-white" : "bg-white/[0.06] border-white/10 text-slate-200"
                        }`}
                      >
                        <span className="truncate">{v?.name}</span>
                        <span className="text-slate-400 shrink-0">▾</span>
                      </button>
                    ) : (
                      <span className="w-full h-8 px-1 rounded-lg text-[10px] flex items-center justify-center bg-white/[0.03] text-slate-400">ударные</span>
                    )}
                    {notes === 0 && <span className="text-[9px] text-slate-500 -mt-0.5">без нот</span>}
                  </div>
                );
              })}
            </div>
            {voiceMenuFor && (
              <div className="mt-2 space-y-1.5">
                <div className="text-[11px] text-slate-400 px-1">
                  На чём играет «{MUSICIANS.find((x) => x.id === voiceMenuFor)?.role}»:
                </div>
                <div className="flex flex-wrap gap-1.5 p-2 rounded-2xl bg-black/30 border border-white/10">
                  {allVoices.map((vo) => (
                    <button
                      key={vo.id}
                      type="button"
                      onClick={() => {
                        setVoice(voiceMenuFor, vo.id);
                        musicBoxSynth.playSingleNote(voiceMenuFor, 7, vo.id);
                      }}
                      className={`px-2.5 py-1.5 rounded-full text-xs border ${
                        (voices[voiceMenuFor] || DEFAULT_VOICES[voiceMenuFor]) === vo.id
                          ? "bg-white/20 border-white/40 text-white"
                          : "bg-white/[0.04] border-white/10 text-slate-300"
                      }`}
                    >
                      {vo.icon} {vo.name}
                    </button>
                  ))}
                  {lockedVoices > 0 && (
                    <span className="px-2.5 py-1.5 rounded-full text-[11px] border border-dashed border-white/15 text-slate-500">
                      🔒 ещё {lockedVoices} в адвент-календаре
                    </span>
                  )}
                  <button type="button" onClick={() => setVoiceMenuFor(null)} className="ml-auto px-3 py-1.5 rounded-full text-xs bg-amber-300 text-slate-950 font-semibold">
                    Готово
                  </button>
                </div>
              </div>
            )}
          </div>

          {tourStep != null && tourStep < 2 && (
            <StudioTip step={tourStep} total={3} onNext={nextTour} onSkip={endTour}>
              {tourStep === 0
                ? "Это 5 музыкантов вашей шкатулки — у каждого своя партия. Нажмите на эльфа: он замолчит, нажмите ещё раз — снова заиграет."
                : "Кнопка ▾ под эльфом — выбрать, на чём он играет: пианино, скрипка, колокольчики и ещё 20 инструментов."}
            </StudioTip>
          )}

          {/* Ноты выбранного музыканта */}
          <div className="rounded-2xl bg-black/30 border border-white/10 p-1.5 sm:p-2">
            <div className="flex items-center gap-1 px-1 pb-1.5">
              <span className="text-[11px] text-slate-400 mr-1 shrink-0">Ноты:</span>
              <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Чьи ноты редактировать">
                {MUSICIANS.map((m, i) => (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active === m.id}
                    onClick={() => setActive(m.id)}
                    className={`h-7 px-2 rounded-lg text-[11px] whitespace-nowrap border ${active === m.id ? "font-semibold text-slate-950" : "text-slate-300 bg-white/5 border-white/10"}`}
                    style={active === m.id ? { background: m.color, borderColor: m.color } : undefined}
                  >
                    {i + 1}. {m.role}
                  </button>
                ))}
              </div>
            </div>
            <div className="px-1 pb-1.5 text-[10px] text-slate-500">Нажмите клетку — нота сразу зазвучит. Нажмите на название ноты слева — услышите её.</div>
            <div className="grid grid-cols-[38px_repeat(16,minmax(0,1fr))] sm:grid-cols-[50px_repeat(16,minmax(0,1fr))] gap-[2px] sm:gap-[3px] mb-1">
              <div />
              {Array.from({ length: 16 }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => (isPlaying ? play(i) : setPausedAt(i))}
                  title="Играть с этого шага"
                  className={`h-4 rounded text-[9px] font-mono ${
                    cursor === i
                      ? "bg-amber-300 text-slate-950"
                      : !isPlaying && pausedAt === i
                      ? "bg-amber-300/30 text-amber-100"
                      : i % 4 === 0
                      ? "text-slate-300"
                      : "text-slate-600"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            {rows.map((row) => {
              const rn = active === "drums" ? { name: DRUM_RU[row.index] || row.short, oct: "" } : ruNote(row.label);
              return (
                <div key={row.index} className="grid grid-cols-[38px_repeat(16,minmax(0,1fr))] sm:grid-cols-[50px_repeat(16,minmax(0,1fr))] gap-[2px] sm:gap-[3px] mb-[2px] sm:mb-[3px]">
                  <button
                    type="button"
                    onClick={() => musicBoxSynth.playSingleNote(active, row.index, active === "drums" ? null : voices[active] || DEFAULT_VOICES[active])}
                    className="text-[10px] text-slate-300 text-right pr-1 self-center truncate rounded hover:bg-white/10 active:bg-white/20 h-6"
                    title="Послушать ноту"
                  >
                    {rn.name}
                    {rn.oct && <sup className="text-slate-500 ml-px">{rn.oct}</sup>}
                  </button>
                  {Array.from({ length: 16 }).map((_, sIdx) => {
                    const on = track[sIdx] === row.index;
                    const isCur = cursor === sIdx;
                    return (
                      <button
                        key={sIdx}
                        type="button"
                        onClick={() => toggleCell(sIdx, row.index)}
                        aria-label={`Шаг ${sIdx + 1}, ${rn.name}${rn.oct}`}
                        aria-pressed={on}
                        className={`h-6 rounded-[5px] transition-colors ${
                          on
                            ? `${meta.cell} ${isCur ? "brightness-125 scale-105" : ""}`
                            : isCur
                            ? "bg-amber-200/25"
                            : Math.floor(sIdx / 4) % 2 === 0
                            ? "bg-white/[0.07] hover:bg-white/15"
                            : "bg-white/[0.035] hover:bg-white/15"
                        }`}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => editTrack(active, () => Array(16).fill(0))}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-300"
            >
              Очистить «{meta.role}»
            </button>
            {active === "drums" &&
              DRUM_GROOVE_PRESETS.map((gr) => (
                <button
                  key={gr.id}
                  type="button"
                  onClick={() => editTrack("drums", () => [...gr.pattern])}
                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-violet-200"
                >
                  {gr.title}
                </button>
              ))}
            <button
              type="button"
              onClick={() => setShowHarmony((v) => !v)}
              aria-expanded={showHarmony}
              className="ml-auto px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-300"
            >
              Лад и аккорды {showHarmony ? "▴" : "▾"}
            </button>
          </div>

          {showHarmony && (
            <div className="space-y-3 rounded-2xl bg-white/5 border border-white/10 p-3">
              <div className="flex flex-wrap gap-1.5">
                {SCALE_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onScaleChange(m.id)}
                    title={m.mood}
                    className={`px-3 py-1.5 rounded-full text-xs border ${
                      scaleId === m.id
                        ? "bg-amber-300 text-slate-950 border-amber-200 font-semibold"
                        : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {SCALE_SHORT[m.id] || m.title}
                  </button>
                ))}
              </div>
              {harmonyPanel}
            </div>
          )}
        </div>
      )}

      {mode === "pro" && tourStep === 2 && (
        <StudioTip step={2} total={3} onNext={nextTour} onSkip={endTour} arrow="down">
          ▶ внизу — послушать всех музыкантов вместе. Ноты выбранного эльфа меняются в сетке выше, ↶ отменяет шаг.
        </StudioTip>
      )}

      {/* Плеер: всегда под рукой внизу */}
      <div className="sticky bottom-0 z-10 -mx-4 sm:-mx-5 px-4 sm:px-5 py-2 bg-[#0a1226]/95 backdrop-blur border-t border-white/10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => (isPlaying ? pause() : play())}
          aria-label={isPlaying ? "Пауза" : "Играть"}
          className="w-12 h-12 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 text-lg font-bold flex items-center justify-center shrink-0"
        >
          {isPlaying ? "❚❚" : "▶"}
        </button>
        <button type="button" onClick={stop} aria-label="Стоп" className={`${iconBtn} w-11 bg-white/5 text-slate-200 shrink-0`}>
          ■
        </button>
        <button
          type="button"
          onClick={undo}
          aria-label="Отменить"
          title="Отменить"
          className={`${iconBtn} w-11 bg-white/5 text-slate-200 shrink-0`}
        >
          ↶
        </button>
        <button
          type="button"
          onClick={() => setLoop((v) => !v)}
          aria-pressed={loop}
          aria-label="Повтор"
          title="Повтор"
          className={`${iconBtn} w-11 shrink-0 ${loop ? "bg-amber-300/20 text-amber-200 ring-1 ring-amber-300/50" : "bg-white/5 text-slate-400"}`}
        >
          🔁
        </button>
        <div className="flex-1 min-w-0 px-1">
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>Темп {tempo}</span>
            <span className="font-mono">{String((cursor ?? pausedAt) + 1).padStart(2, "0")}/16</span>
          </div>
          <input
            type="range"
            min={60}
            max={160}
            step={2}
            value={tempo}
            onChange={(e) => setTempo(Number(e.target.value))}
            aria-label="Темп"
            className="w-full accent-amber-300"
          />
        </div>
      </div>
    </div>
  );
}

export function GiftWorkshopModal({
  isOpen,
  onClose,
  onGiftCreated,
  onGiftUpdated,
  editGift = null,
  remainingGifts = null,
  maxGifts = 3,
  advent = null,
}) {
  const isEdit = Boolean(editGift);
  const blueprints = advent?.templates?.length ? [...VOXEL_BLUEPRINTS, ...advent.templates] : VOXEL_BLUEPRINTS;
  const palette = advent?.colors?.length ? [...VOXEL_PALETTE, ...advent.colors] : VOXEL_PALETTE;
  const [stepTab, setStepTab] = useState(0);
  const [voxels, setVoxels] = useState(() => [...VOXEL_BLUEPRINTS[0].blocks]);
  const [activeLayerY, setActiveLayerY] = useState(2);
  const [selectedColor, setSelectedColor] = useState("#fbbf24");
  const [baseMaterial, setBaseMaterial] = useState("mahogany");
  const [glitterColor, setGlitterColor] = useState("#fde047");
  const [engravingText, setEngravingText] = useState(`Ручная работа • ${SEASON_YEAR}`);

  const [scaleId, setScaleId] = useState("pentatonic");
  const [tempoBpm, setTempoBpm] = useState(104);
  const [celestaTrack, setCelestaTrack] = useState(() => [
    ...MELODY_PRESETS[0].celesta,
  ]);
  const [harpTrack, setHarpTrack] = useState(() => [...MELODY_PRESETS[0].harp]);
  const [celloTrack, setCelloTrack] = useState(() => [
    ...MELODY_PRESETS[0].cello,
  ]);
  const [fluteTrack, setFluteTrack] = useState(() => [
    ...MELODY_PRESETS[0].flute,
  ]);
  const [drumTrack, setDrumTrack] = useState(() => [
    ...MELODY_PRESETS[0].drum_track,
  ]);

  const [tonicSectorIdx, setTonicSectorIdx] = useState(0);
  const [activeBarIdx, setActiveBarIdx] = useState(0);
  const [barSlots, setBarSlots] = useState([
    { sectorIdx: 0, ring: "major", label: "C" },
    { sectorIdx: 1, ring: "major", label: "G" },
    { sectorIdx: 0, ring: "minor", label: "Am" },
    { sectorIdx: 11, ring: "major", label: "F" },
  ]);
  const [autoplayTick, setAutoplayTick] = useState(0);
  const [voices, setVoices] = useState(() => ({ ...DEFAULT_VOICES, celesta: "musicbox" }));
  const [selectedPresetId, setSelectedPresetId] = useState(MELODY_PRESETS[0].name);
  const [playing, setPlaying] = useState(false);
  const [playStep, setPlayStep] = useState(null);
  const composeSeedRef = useRef(0);

  const onTogglePlay = useCallback(() => {
    if (playing) {
      musicBoxSynth.stop();
      setPlaying(false);
      setPlayStep(null);
    } else if (selectedPresetId) {
      const preset = MELODY_PRESETS.find(p => p.name === selectedPresetId);
      if (preset) {
        musicBoxSynth.playMelody(
          preset.tempo,
          preset.celesta,
          preset.harp,
          preset.cello,
          preset.flute,
          preset.drum_track,
          (step) => setPlayStep(step),
          "workshop-preset-preview",
          { celesta: "musicbox", harp: "harp", cello: "cello", flute: "flute" }
        );
        setPlaying(true);
      }
    }
  }, [playing, selectedPresetId]);

  const [teaserTag, setTeaserTag] = useState("Тёплый маяк Севера");
  const [secretWish, setSecretWish] = useState(
    WISH_INSPIRATION_PROMPTS[0].text
  );
  const [authorName, setAuthorName] = useState("Хранитель Огня");
  const [city, setCity] = useState("Санкт-Петербург");
  const [totemPet, setTotemPet] = useState(TOTEM_PETS[0]);
  const [contactHandle, setContactHandle] = useState("");
  const [boxShape, setBoxShape] = useState("cube");
  const [waxSeal, setWaxSeal] = useState("owl");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);
  // 152-ФЗ: три отдельных отметки, ни одна не стоит заранее.
  // Хуки обязаны стоять ДО «if (!isOpen) return null» — иначе React #310
  // («Rendered more hooks…») роняет всё приложение при открытии мастерской.
  const [pdConsent, setPdConsent] = useState(false);
  const [publishConsent, setPublishConsent] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    // каждое открытие мастерской — согласия заново, без «залипших» галочек
    setPdConsent(false);
    setPublishConsent(false);
    setTermsAccepted(false);
  }, [isOpen]);

  // Режим правки: загружаем шар мастера в мастерскую; после правки новая
  // мастерская снова открывается с чистого шаблона.
  const loadedKeyRef = useRef("new");
  useEffect(() => {
    if (!isOpen) return;
    const key = editGift ? `edit:${editGift.id}` : "new";
    if (key === loadedKeyRef.current) return;
    loadedKeyRef.current = key;
    const g = editGift;
    const sg = g?.snowglobe || {};
    const mel = g?.melody || {};
    const card = g?.card_preview || {};
    const pick = (arr, fallback) => (Array.isArray(arr) && arr.length ? normalizeTrackTo16Steps(arr) : [...fallback]);
    setStepTab(0);
    setSubmitError("");
    setVoxels(g ? (sg.voxels || []).map((v) => ({ ...v })) : [...VOXEL_BLUEPRINTS[0].blocks]);
    setBaseMaterial(sg.base_material || "mahogany");
    setGlitterColor(sg.glitter_color || "#fde047");
    setEngravingText(g ? sg.engraving_text || "" : `Ручная работа • ${SEASON_YEAR}`);
    setTempoBpm(mel.tempo_bpm || 104);
    setCelestaTrack(pick(g && mel.celesta_track, MELODY_PRESETS[0].celesta));
    setHarpTrack(pick(g && mel.harp_track, MELODY_PRESETS[0].harp));
    setCelloTrack(pick(g && mel.cello_track, MELODY_PRESETS[0].cello));
    setFluteTrack(pick(g && mel.flute_track, MELODY_PRESETS[0].flute));
    setDrumTrack(pick(g && mel.drum_track, MELODY_PRESETS[0].drum_track));
    setVoices(g ? { ...DEFAULT_VOICES, ...(mel.voices || {}) } : { ...DEFAULT_VOICES, celesta: "musicbox" });
    setTeaserTag(g ? card.teaser_tag || "" : "Тёплый маяк Севера");
    setSecretWish(g ? g.secret_wish || "" : WISH_INSPIRATION_PROMPTS[0].text);
    setAuthorName(g ? card.author_display_name || "" : "Хранитель Огня");
    setCity(g ? card.city || "" : "Санкт-Петербург");
    setTotemPet(card.totem_pet || TOTEM_PETS[0]);
    setContactHandle("");
    setBoxShape(g?.packaging?.box_shape || "cube");
    setWaxSeal(g?.packaging?.wax_seal_stamp || "owl");
  }, [isOpen, editGift]);

  // --- Автосохранение прогресса в localStorage ---
  const [progressRestored, setProgressRestored] = useState(false);
  const AUTOSAVE_KEY = "giftworkshop_autosave";
  const AUTOSAVE_INTERVAL = 1500; // 1.5 секунды

  // Собираем текущее состояние формы в объект для сохранения
  const collectFormState = useCallback(() => ({
    voxels: voxels.map(v => ({ ...v })),
    baseMaterial,
    glitterColor,
    engravingText,
    tempoBpm,
    celestaTrack: [...celestaTrack],
    harpTrack: [...harpTrack],
    celloTrack: [...celloTrack],
    fluteTrack: [...fluteTrack],
    drumTrack: [...drumTrack],
    voices: { ...voices },
    teaserTag,
    secretWish,
    authorName,
    city,
    totemPet,
    boxShape,
    waxSeal,
    stepTab,
  }), [voxels, baseMaterial, glitterColor, engravingText, tempoBpm,
       celestaTrack, harpTrack, celloTrack, fluteTrack, drumTrack,
       voices, teaserTag, secretWish, authorName, city, totemPet,
       boxShape, waxSeal, stepTab]);

  // Восстановление прогресса при открытии (только для нового подарка)
  useEffect(() => {
    if (!isOpen || editGift) return;
    try {
      const saved = localStorage.getItem(AUTOSAVE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        setVoxels(data.voxels || [...VOXEL_BLUEPRINTS[0].blocks]);
        setBaseMaterial(data.baseMaterial || "mahogany");
        setGlitterColor(data.glitterColor || "#fde047");
        setEngravingText(data.engravingText || `Ручная работа • ${SEASON_YEAR}`);
        setTempoBpm(data.tempoBpm || 104);
        setCelestaTrack(data.celestaTrack || [...MELODY_PRESETS[0].celesta]);
        setHarpTrack(data.harpTrack || [...MELODY_PRESETS[0].harp]);
        setCelloTrack(data.celloTrack || [...MELODY_PRESETS[0].cello]);
        setFluteTrack(data.fluteTrack || [...MELODY_PRESETS[0].flute]);
        setDrumTrack(data.drumTrack || [...MELODY_PRESETS[0].drum_track]);
        setVoices(data.voices || { ...DEFAULT_VOICES, celesta: "musicbox" });
        setTeaserTag(data.teaserTag || "Тёплый маяк Севера");
        setSecretWish(data.secretWish || WISH_INSPIRATION_PROMPTS[0].text);
        setAuthorName(data.authorName || "Хранитель Огня");
        setCity(data.city || "Санкт-Петербург");
        setTotemPet(data.totemPet || TOTEM_PETS[0]);
        setBoxShape(data.boxShape || "cube");
        setWaxSeal(data.waxSeal || "owl");
        setStepTab(data.stepTab || 0);
        setProgressRestored(true);
        setTimeout(() => setProgressRestored(false), 3000);
      }
    } catch {
      // Игнорируем ошибки парсинга
    }
  }, [isOpen, editGift]);

  // Автосохранение каждые 1.5 секунды (только для нового подарка)
  useEffect(() => {
    if (!isOpen || editGift) return;
    const interval = setInterval(() => {
      try {
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(collectFormState()));
      } catch {
        // localStorage может быть недоступен
      }
    }, AUTOSAVE_INTERVAL);
    return () => clearInterval(interval);
  }, [isOpen, editGift, collectFormState]);

  // Очистка автосохранения при успешной отправке
  useEffect(() => {
    if (submitSuccess) {
      try {
        localStorage.removeItem(AUTOSAVE_KEY);
      } catch {
        // Игнорируем
      }
    }
  }, [submitSuccess]);

  if (!isOpen) return null;

  const voxelSafety = inspectVoxelGeometrySafety(voxels);
  const effectiveContact = contactHandle.trim();
  // Контакт не модерируется как публичный текст: его видит только партнёр
  // после двойного согласия, а ссылки вида t.me/nick здесь законны.
  const contactIsValid = isEdit ? effectiveContact.length === 0 || effectiveContact.length >= 3 : effectiveContact.length >= 3;
  const textSafety = inspectContentSafety({
    Пожелание: secretWish,
    Бирка: teaserTag,
    Гравировка: engravingText,
    Автор: authorName,
    Город: city,
  });
  const limitReached = !isEdit && remainingGifts === 0;
  const consentsOk = isEdit || (pdConsent && publishConsent && termsAccepted);
  const canSubmit =
    voxelSafety.isSafe && textSafety.isSafe && contactIsValid && consentsOk && !isSubmitting && !limitReached;

  const liveScore = computeAntiSybilScoreDetails({
    wishText: secretWish,
    celestaTrack,
    harpTrack,
    celloTrack,
    fluteTrack,
    drumTrack,
    voxelsCount: voxels.length,
    engravingText,
    candlesCount: 1,
  });

  const handleScaleChange = (newScaleId) => {
    setScaleId(newScaleId);
    const qCelesta = quantizeTrackToScale(celestaTrack, newScaleId);
    const qHarp = quantizeTrackToScale(harpTrack, newScaleId);
    const qCello = quantizeTrackToScale(celloTrack, newScaleId);
    const qFlute = quantizeTrackToScale(fluteTrack, newScaleId);
    setCelestaTrack(qCelesta);
    setHarpTrack(qHarp);
    setCelloTrack(qCello);
    setFluteTrack(qFlute);
    setAutoplayTick((t) => t + 1);
  };

  const handleSelectCircleSector = (sectorIdx, ring = "major") => {
    const sector = CIRCLE_OF_FIFTHS_SECTORS[sectorIdx];
    const nextBars = [...barSlots];
    nextBars[activeBarIdx] = {
      sectorIdx,
      ring,
      label: ring === "minor" ? sector.minor : sector.major,
    };
    setBarSlots(nextBars);
    setTonicSectorIdx(sectorIdx);
    const built = build16StepTracksFrom4Bars(nextBars, drumTrack);
    setCelestaTrack(built.celesta);
    setHarpTrack(built.harp);
    setCelloTrack(built.cello);
    setFluteTrack(built.flute);
    setActiveBarIdx((prev) => (prev + 1) % 4);
    musicBoxSynth.playSingleNote(
      "celesta",
      ring === "minor"
        ? sector.minorVoicing.celesta[0]
        : sector.majorVoicing.celesta[0]
    );
  };

  const handleAiGenerateSymphony = (moodText = "", moodVoices = null) => {
    if (moodVoices) setVoices({ ...moodVoices });
    composeSeedRef.current += 1;
    const harmonized = harmonizeOrchestraFromWish(
      `${moodText} ${secretWish} #${composeSeedRef.current}`,
      scaleId
    );
    setTempoBpm(harmonized.tempo);
    setCelestaTrack(harmonized.celesta);
    setHarpTrack(harmonized.harp);
    setCelloTrack(harmonized.cello);
    setFluteTrack(harmonized.flute);
    setDrumTrack(harmonized.drum_track);
    setAutoplayTick((t) => t + 1);
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    setSubmitError("");
    setSubmitSuccess(false);
    try {
      await (isEdit ? onGiftUpdated : onGiftCreated)({
      snowglobe: {
        sculpture_id: "cottage",
        voxels,
        base_material: baseMaterial,
        glitter_color: glitterColor,
        custom_craft_title: teaserTag,
        engraving_text: engravingText,
      },
      packaging: {
        box_shape: boxShape,
        paper_pattern: "nordic_knit",
        ribbon_color: "#fbbf24",
        wax_seal_stamp: waxSeal,
      },
      melody: {
        tempo_bpm: tempoBpm,
        celesta_track: celestaTrack,
        harp_track: harpTrack,
        cello_track: celloTrack,
        flute_track: fluteTrack,
        drum_track: drumTrack,
        voices,
      },
      card: {
        teaser_tag: teaserTag,
        secret_wish: secretWish,
        author_display_name: authorName,
        city,
        totem_pet: totemPet,
        contact_handle: effectiveContact,
      },
      ...(isEdit ? {} : { pd_consent: pdConsent, publish_consent: publishConsent, terms_accepted: termsAccepted }),
      });
      setSubmitSuccess(true);
      onClose();
    } catch (err) {
      setSubmitError(err?.message || "Не удалось повесить шар. Попробуйте ещё раз.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const subdominantIdx = (tonicSectorIdx + 11) % 12;
  const dominantIdx = (tonicSectorIdx + 1) % 12;

  const trackSetters = {
    celesta: setCelestaTrack,
    harp: setHarpTrack,
    cello: setCelloTrack,
    flute: setFluteTrack,
    drums: setDrumTrack,
  };
  const setTrack = (id, updater) => trackSetters[id]?.(updater);
  const applyBars = (nextBars) => {
    const built = build16StepTracksFrom4Bars(nextBars, drumTrack);
    setCelestaTrack(built.celesta);
    setHarpTrack(built.harp);
    setCelloTrack(built.cello);
    setFluteTrack(built.flute);
  };

  const STEPS = [
    { label: "Фигурка", icon: "🧊" },
    { label: "Мелодия", icon: "🎵" },
    { label: "Пожелание", icon: "✉️" },
  ];
  const isLast = stepTab === STEPS.length - 1;
  const field =
    "w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 focus:border-amber-300/60 outline-none text-sm text-white placeholder:text-slate-500";
  const chipCls = "px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200";

  const closeWorkshop = () => {
    musicBoxSynth.stop();
    onClose();
  };

  const harmonyPanel = (
    <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-3 items-center">
      <svg viewBox="0 0 240 240" className="w-48 h-48 mx-auto" aria-label="Круг аккордов">
        {CIRCLE_OF_FIFTHS_SECTORS.map((sec, idx) => {
          const angle = (idx * 30 - 90) * (Math.PI / 180);
          const xMaj = 120 + Math.cos(angle) * 88;
          const yMaj = 120 + Math.sin(angle) * 88;
          const xMin = 120 + Math.cos(angle) * 52;
          const yMin = 120 + Math.sin(angle) * 52;
          const isTonic = idx === tonicSectorIdx;
          const fillMaj = isTonic
            ? "#fcd34d"
            : idx === subdominantIdx
            ? "#34d399"
            : idx === dominantIdx
            ? "#fb7185"
            : "rgba(255,255,255,0.07)";
          return (
            <g key={sec.major}>
              <circle cx={xMaj} cy={yMaj} r="18" fill={fillMaj} className="cursor-pointer" onClick={() => handleSelectCircleSector(idx, "major")} />
              <text x={xMaj} y={yMaj + 4} textAnchor="middle" fill={isTonic ? "#0f172a" : "#f8fafc"} fontSize="11" fontWeight="bold" className="pointer-events-none">
                {sec.major}
              </text>
              <circle cx={xMin} cy={yMin} r="13" fill={isTonic ? "#a78bfa" : "rgba(255,255,255,0.04)"} className="cursor-pointer" onClick={() => handleSelectCircleSector(idx, "minor")} />
              <text x={xMin} y={yMin + 3} textAnchor="middle" fill="#cbd5e1" fontSize="9" className="pointer-events-none">
                {sec.minor}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="space-y-2">
        <div className="text-[11px] text-slate-400">Выберите такт, затем аккорд на круге</div>
        <div className="grid grid-cols-4 gap-1.5">
          {barSlots.map((slot, bIdx) => (
            <button
              key={bIdx}
              type="button"
              onClick={() => setActiveBarIdx(bIdx)}
              className={`py-1.5 rounded-xl border text-center ${
                activeBarIdx === bIdx ? "border-amber-300 bg-amber-300/15" : "border-white/10 bg-white/5"
              }`}
            >
              <div className="text-[10px] text-slate-400">Такт {bIdx + 1}</div>
              <div className="text-sm font-mono font-bold text-amber-200">{slot.label}</div>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {GUIDED_CIRCLE_PROGRESSIONS.map((prog) => (
            <button
              key={prog.id}
              type="button"
              title={prog.formula}
              onClick={() => {
                const next = prog.steps.map((st) => ({
                  sectorIdx: st.sectorIdx,
                  ring: st.ring,
                  label:
                    st.ring === "minor"
                      ? CIRCLE_OF_FIFTHS_SECTORS[st.sectorIdx].minor
                      : CIRCLE_OF_FIFTHS_SECTORS[st.sectorIdx].major,
                }));
                setBarSlots(next);
                applyBars(next);
                setAutoplayTick((t) => t + 1);
              }}
              className={chipCls}
            >
              {prog.title.replace(/\s*\(.*\)\s*$/, "")}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Новый шар"
        className={`${glassPanel} w-full max-w-4xl rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col wfg-h-94 sm:h-auto sm:max-h-[92vh]`}
      >
        {/* Шапка: заголовок + шаги */}
        <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-white/10">
          <div className="flex items-center justify-between gap-3">
            <div className="font-serif text-xl text-amber-50">{isEdit ? "Переделать шар" : "Новый шар"}</div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 hidden sm:inline">✨ {liveScore.total}</span>
              <button
                type="button"
                onClick={closeWorkshop}
                aria-label="Закрыть"
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-lg"
              >
                ✕
              </button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {STEPS.map((st, i) => (
              <button
                key={st.label}
                type="button"
                onClick={() => setStepTab(i)}
                aria-current={stepTab === i ? "step" : undefined}
                className="text-left"
              >
                <div className={`h-1 rounded-full ${i <= stepTab ? "bg-amber-300" : "bg-white/10"}`} />
                <div className={`mt-1.5 text-xs ${stepTab === i ? "text-amber-100" : "text-slate-400"}`}>
                  {st.icon} {st.label}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Тело шага */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1">
          {stepTab === 0 && (
            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-4 items-start">
              <VoxelPaintEditor
                voxels={voxels}
                setVoxels={setVoxels}
                palette={palette}
                color={selectedColor}
                setColor={setSelectedColor}
                baseColor={BASE_MAT_COLOR_MAP[baseMaterial] || "#5c2409"}
              />

              <div className="space-y-3.5">
                <div>
                  <div className="text-[11px] text-slate-400 mb-1.5">Начать с шаблона</div>
                  <div className="flex flex-wrap gap-1.5">
                    {blueprints.map((bp) => (
                      <button key={bp.id} type="button" onClick={() => setVoxels(bp.blocks.map((b) => ({ ...b })))} className={chipCls}>
                        {bp.title}
                      </button>
                    ))}
                    <button type="button" onClick={() => setVoxels([])} className={chipCls + " text-slate-400"}>
                      С нуля
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  maxLength={44}
                  value={engravingText}
                  onChange={(e) => setEngravingText(e.target.value)}
                  placeholder="Надпись на подставке"
                  aria-label="Надпись на подставке"
                  className={field + " text-center"}
                />

                <details className="rounded-2xl bg-white/[0.03] border border-white/10 p-2.5">
                  <summary className="text-xs text-slate-300 cursor-pointer select-none">Точная сетка по этажам</summary>
                  <div className="mt-2.5 space-y-2">
                <div className="flex gap-3 items-start">
                  <div className="grid grid-cols-8 gap-1 p-2 rounded-2xl bg-black/30 border border-white/10">
                    {Array.from({ length: 64 }).map((_, idx) => {
                      const vx = idx % 8;
                      const vz = Math.floor(idx / 8);
                      const existing = voxels.find((b) => b.x === vx && b.y === activeLayerY && b.z === vz);
                      const below = !existing && voxels.some((b) => b.x === vx && b.y === activeLayerY - 1 && b.z === vz);
                      return (
                        <button
                          key={idx}
                          type="button"
                          aria-label={`Кубик ${vx + 1}×${vz + 1}`}
                          onClick={() => {
                            if (existing) {
                              setVoxels((prev) =>
                                prev.filter((b) => !(b.x === vx && b.y === activeLayerY && b.z === vz))
                              );
                            } else {
                              setVoxels((prev) => [...prev, { x: vx, y: activeLayerY, z: vz, color: selectedColor }]);
                            }
                          }}
                          style={{ backgroundColor: existing ? existing.color : undefined }}
                          className={`w-8 h-8 sm:w-7 sm:h-7 rounded-md transition ${
                            existing ? "ring-1 ring-white/60" : below ? "bg-white/15" : "bg-white/5 hover:bg-white/15"
                          }`}
                        />
                      );
                    })}
                  </div>
                  <div className="flex flex-col-reverse gap-1" aria-label="Этаж">
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((ly) => (
                      <button
                        key={ly}
                        type="button"
                        onClick={() => setActiveLayerY(ly)}
                        aria-label={`Этаж ${ly + 1}`}
                        className={`w-8 h-7 rounded-lg text-xs ${
                          activeLayerY === ly ? "bg-amber-300 text-slate-950 font-bold" : "bg-white/5 text-slate-400"
                        }`}
                      >
                        {ly + 1}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="text-[11px] text-slate-500">Этаж {activeLayerY + 1} из 8 · светлые клетки — кубики этажом ниже</div>

                  </div>
                </details>

                {!voxelSafety.isSafe && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/40 text-xs text-rose-200">
                    ⚠️ {voxelSafety.reason}
                  </div>
                )}
              </div>
            </div>
          )}

          {stepTab === 1 && (
            <MelodyPresetPicker
              value={{
                tempo: tempoBpm,
                celesta: celestaTrack,
                harp: harpTrack,
                cello: celloTrack,
                flute: fluteTrack,
                drum_track: drumTrack,
                voices,
              }}
              onChange={(next) => {
                setTempoBpm(next.tempo);
                setCelestaTrack(next.celesta);
                setHarpTrack(next.harp);
                setCelloTrack(next.cello);
                setFluteTrack(next.flute);
                setDrumTrack(next.drum_track);
                setVoices(next.voices);
                setAutoplayTick((t) => t + 1);
              }}
              player={musicBoxSynth}
              playing={playing}
              onTogglePlay={onTogglePlay}
              selectedPresetId={selectedPresetId}
              onSelectPreset={setSelectedPresetId}
            />
          )}

          {stepTab === 2 && (
            <div className="space-y-3 max-w-2xl mx-auto">
              <input
                type="text"
                value={teaserTag}
                onChange={(e) => setTeaserTag(e.target.value)}
                placeholder="Название шара"
                aria-label="Название шара"
                className={field + " font-serif text-base"}
              />
              <div>
                <textarea
                  rows={4}
                  value={secretWish}
                  onChange={(e) => setSecretWish(e.target.value)}
                  placeholder="Пожелание получателю"
                  aria-label="Пожелание"
                  className={field + " resize-none"}
                />
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500">Откроется в новогоднюю ночь. Идея:</span>
                  {WISH_INSPIRATION_PROMPTS.map((w) => (
                    <button key={w.label} type="button" onClick={() => setSecretWish(w.text)} className={chipCls + " py-1"}>
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Имя"
                  aria-label="Имя"
                  className={field}
                />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Город"
                  aria-label="Город"
                  className={field}
                />
              </div>
              <div>
                <input
                  type="text"
                  value={contactHandle}
                  onChange={(e) => setContactHandle(e.target.value)}
                  placeholder={isEdit ? "Новый контакт (пусто — оставить прежний)" : "Контакт: @ник, телефон или e-mail"}
                  aria-label="Контакт"
                  maxLength={120}
                  autoComplete="off"
                  className={field + (contactIsValid ? "" : " border-amber-400/60")}
                />
                <div className="mt-1 text-[11px] text-slate-500">
                  🔒 Увидит только ваш партнёр по обмену — и только если вы оба согласитесь.
                </div>
              </div>

              {!isEdit && (
                <div className="space-y-2 p-3 rounded-xl bg-white/[0.03] border border-white/10 text-[12px] leading-snug text-slate-300">
                  {[
                    [pdConsent, setPdConsent, <>Даю <a href="/legal/consent" target="_blank" rel="noopener" className="underline text-sky-300">согласие на обработку</a> персональных данных</>],
                    [publishConsent, setPublishConsent, <>Даю <a href="/legal/publish" target="_blank" rel="noopener" className="underline text-sky-300">согласие на показ</a> имени и города на Ёлке</>],
                    [termsAccepted, setTermsAccepted, <>Принимаю <a href="/legal/terms" target="_blank" rel="noopener" className="underline text-sky-300">соглашение</a> и ознакомлен(а) с <a href="/legal/privacy" target="_blank" rel="noopener" className="underline text-sky-300">политикой</a></>],
                  ].map(([val, set, label], i) => (
                    <label key={i} className="flex items-start gap-2 cursor-pointer">
                      <input type="checkbox" checked={val} onChange={(e) => set(e.target.checked)} className="mt-0.5 h-4 w-4 accent-amber-300 shrink-0" />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              )}

              {!textSafety.isSafe && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/40 text-xs text-rose-200">
                  ⚠️ «{textSafety.field}»: {textSafety.reason}
                </div>
              )}
              {submitError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/40 text-xs text-rose-200">
                  ⚠️ {submitError}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Низ: назад / далее / повесить */}
        <div className="px-4 sm:px-5 pt-3 border-t border-white/10 flex items-center gap-2 wfg-safe-b">
          {stepTab > 0 ? (
            <button
              type="button"
              onClick={() => setStepTab((v) => v - 1)}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-slate-200"
            >
              ← Назад
            </button>
          ) : (
            <span />
          )}
          <div className="flex-1 min-w-0 text-[11px] text-slate-400 truncate text-center">
            {isEdit
              ? "Свечи сохранятся"
              : limitReached
              ? `У вас уже ${maxGifts} шара — это максимум`
              : isLast && !contactIsValid
              ? "Добавьте контакт для обмена"
              : isLast && !consentsOk
              ? "Отметьте согласия внизу"
              : remainingGifts != null
              ? `Ещё ${remainingGifts} из ${maxGifts} шаров`
              : ""}
          </div>
          {isLast ? (
            <div className="flex flex-col sm:flex-row gap-2">
              {progressRestored && (
                <span className="text-xs text-emerald-400/80 flex items-center gap-1">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                  </svg>
                  Прогресс восстановлен
                </span>
              )}
              <button
                type="button"
                disabled={!canSubmit}
                onClick={handleSubmit}
                className="px-5 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 disabled:opacity-40 text-slate-950 font-semibold text-sm flex-1"
              >
                {isSubmitting ? (isEdit ? "Сохраняем…" : "Вешаем…") : isEdit ? "💾 Сохранить шар" : "🎄 Повесить на Ёлку"}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearDraft();
                  closeWorkshop();
                }}
                className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-semibold text-xs sm:text-sm"
              >
                Отмена
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setStepTab((v) => v + 1)}
              className="px-5 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 font-semibold text-sm"
            >
              Далее →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}