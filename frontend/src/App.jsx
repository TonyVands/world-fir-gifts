import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { HorizontalTiltShiftShader } from "three/examples/jsm/shaders/HorizontalTiltShiftShader.js";
import { VerticalTiltShiftShader } from "three/examples/jsm/shaders/VerticalTiltShiftShader.js";
import { createRealisticFir, createCapLoopGeometry } from "./scene/realisticFir.js";
import { createClearing } from "./scene/clearing.js";
import { createVoxResidents } from "./scene/voxResidents.js";
import { createDedMorozVoice } from "./lib/dedMorozVoice.js";

// Голос Деда Мороза — один на страницу, создаётся при первом обращении
let dedMorozVoiceSingleton = null;
function getDedMorozVoice() {
  if (!dedMorozVoiceSingleton) dedMorozVoiceSingleton = createDedMorozVoice();
  return dedMorozVoiceSingleton;
}
import { createMemoryTier } from "./scene/memoryTier.js";
import { SNOW_Y } from "./scene/realisticFir.js";
import { TIME_OF_DAY, WEATHER_PRESETS, createAtmosphereController } from "./scene/atmosphere.js";
import { createFireworks3D } from "./scene/fireworks3d.js";
import { CHIMES_LEAD_S } from "./lib/bells.js";
const MidnightShow = React.lazy(() => import("./ui/MidnightShow.jsx"));
// Мастерская и студия — отдельный чанк: главный экран грузится быстрее,
// а модуль подтягивается в простое браузера (prefetchWorkshop) или по первому клику.
const loadWorkshop = () => import("./ui/GiftWorkshop.jsx");
const GiftWorkshopModal = React.lazy(() => loadWorkshop().then((m) => ({ default: m.GiftWorkshopModal })));
// Ярус памяти (портреты, композитор) — тоже по требованию.
const MemorySheet = React.lazy(() => import("./ui/MemoryTier.jsx").then((m) => ({ default: m.MemorySheet })));
function prefetchWorkshop() {
  const run = () => loadWorkshop().catch(() => {});
  if (typeof window === "undefined") return;
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 8000 });
  else window.setTimeout(run, 4000);
}
import { computeDeterministicGenomeHash } from "./lib/genome.js";
import { FALLBACK_UNLOCK_MS, SEASON_YEAR } from "./lib/season.js";
import { glassPanel } from "./ui/styles.js";
import GreetingWave from "./ui/GreetingWave.jsx";
import { emitChat, emitGreetings } from "./lib/greetingBus.js";
import {
  ADVENT_DAYS,
  adventStreak,
  adventToday,
  daysUntilAdvent,
  loadOpened as loadAdventOpened,
  saveOpened as saveAdventOpened,
  unlockedItems as adventUnlockedItems,
} from "./lib/advent.js";
import {
  connectTreeEvents,
  createGift as apiCreateGift,
  deleteMyData,
  fetchWorldStats,
  fetchMemorials,
  fetchCandleLeaders as apiFetchCandleLeaders,
  fetchCandleStatus as apiFetchCandleStatus,
  fetchAchievements as apiFetchAchievements,
  fetchCityLeaders as apiFetchCityLeaders,
  fetchMyCollection as apiFetchMyCollection,
  fetchTelegramStatus as apiFetchTelegramStatus,
  createTelegramLink as apiCreateTelegramLink,
  deleteTelegramLink as apiDeleteTelegramLink,
  fetchMaxStatus as apiFetchMaxStatus,
  createMaxLink as apiCreateMaxLink,
  deleteMaxLink as apiDeleteMaxLink,
  fetchGifts as apiFetchGifts,
  fetchMyGift as apiFetchMyGift,
  updateGift as apiUpdateGift,
  fetchMyProfile as apiFetchMyProfile,
  fetchMyRing as apiFetchMyRing,
  fetchRingStatus as apiFetchRingStatus,
  giftNodeFromDTO,
  giveHandshakeConsent as apiGiveHandshakeConsent,
  isNetworkError,
  lightGiftCandle as apiLightGiftCandle,
  loadLitGiftIds,
  reportGift as apiReportGift,
  saveLitGiftIds,
} from "./api.js";

import { GIFTS_PER_TIER, GOLDEN_ANGLE_RAD, VERTICAL_STEP_PER_GIFT, computeDisplaySlot, computeFibonacciSpiralSlot, generateProceduralGifts, getConeEnvelopeRadius } from "./lib/treeLayout.js";
import { BASE_MAT_COLOR_MAP, VOXEL_BLUEPRINTS, WAX_SEALS, WAX_SEAL_MAP, computeAntiSybilScoreDetails } from "./lib/craft.js";
import { buildNftRelicMetadata, generateStandalone3DCapsuleHtml, giftShareUrl, triggerBrowserFileDownload } from "./lib/relic.js";
import { ALL_WEATHER, musicBoxSynth } from "./lib/music.js";
import { VoxelSnowglobe3DViewer } from "./ui/SnowglobeViewer.jsx";
const MAX_INSTANCES = 500;
const MAX_TOTAL_TREE_VOXELS = 18000;
// Нижняя граница полёта камеры: земля (снежное поле) на y=-2.7, камера остаётся выше
const MAX_SCROLL_DEPTH = 57;
// Жёсткий барьер высоты камеры (идея из v16.1): никогда не провалиться под землю
const MIN_CAMERA_Y = -0.3;
// Масштаб подарочных хрустальных шаров — дары должны читаться крупно на большой ёлке
// v16.1: шары уменьшены (было 2.2), чтобы Ель выглядела пропорционально.
const GIFT_ORB_SCALE = 1.65;
// Зум камеры (щипок двумя пальцами / Ctrl+колесо). Минимум дополнительно
// ограничен радиусом кроны, чтобы камера не «ныряла» в ветви.
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 1.3;
const WELCOME_SEEN_KEY = "wfg_welcome_seen_v1";
// Облик Ёлки: реалистичная процедурная ель + киношная атмосфера (v16.4 —
// по умолчанию). Прежний «конусный» вид остаётся по ссылке ?look=classic.
const LOOK_NEW =
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("look") !== "classic";
const UNLOCK_TARGET_MS = FALLBACK_UNLOCK_MS; // уточняется по /api/ring/status

// ============================================================================
// 1.1. РОЖДЕСТВЕНСКИЕ ПРЕСЕТЫ ПОГОДЫ И АТМОСФЕРЫ (v14.0)
// ============================================================================
const CHRISTMAS_ATMOSPHERE_PRESETS = [
  {
    id: "christmas_night",
    title: "🎅 Рождественская Ночь",
    temp: "-14°C",
    skyTop: "#040b1c",
    skyBottom: "#141e38",
    fogColor: "#081226",
    hemiSky: "#93c5fd",
    hemiGround: "#1e1b4b",
    dirColor: "#fef08a",
    dirIntensity: 2.4,
    auroraStrength: 1.0,
    windSpeed: 0.7,
    fallSpeed: 1.0,
    diamondSparkle: 0.4,
    frostVignette: 0.22,
  },
  {
    id: "fireplace_cozy",
    title: "🕯 Уют у Камина",
    temp: "-8°C",
    skyTop: "#1a0c18",
    skyBottom: "#361822",
    fogColor: "#1f101a",
    hemiSky: "#fde68a",
    hemiGround: "#451a03",
    dirColor: "#fbbf24",
    dirIntensity: 2.8,
    auroraStrength: 0.45,
    windSpeed: 0.4,
    fallSpeed: 0.75,
    diamondSparkle: 0.65,
    frostVignette: 0.1,
  },
  {
    id: "fluffy_blizzard",
    title: "❄️ Пушистый Снегопад",
    temp: "-18°C",
    skyTop: "#08182e",
    skyBottom: "#1e3a5f",
    fogColor: "#0f2442",
    hemiSky: "#e0f2fe",
    hemiGround: "#1e293b",
    dirColor: "#f8fafc",
    dirIntensity: 2.2,
    auroraStrength: 0.85,
    windSpeed: 1.55,
    fallSpeed: 1.45,
    diamondSparkle: 0.5,
    frostVignette: 0.45,
  },
  {
    id: "diamond_frost",
    title: "💎 Алмазный Иней",
    temp: "-32°C",
    skyTop: "#020617",
    skyBottom: "#0f172a",
    fogColor: "#061024",
    hemiSky: "#38bdf8",
    hemiGround: "#090d16",
    dirColor: "#e0f2fe",
    dirIntensity: 2.6,
    auroraStrength: 1.35,
    windSpeed: 0.5,
    fallSpeed: 0.85,
    diamondSparkle: 1.0,
    frostVignette: 0.65,
  },
  {
    id: "frosty_dawn",
    title: "🌅 Морозное Утро",
    temp: "-21°C",
    skyTop: "#1e1b4b",
    skyBottom: "#be185d",
    fogColor: "#311042",
    hemiSky: "#fbcfe8",
    hemiGround: "#1e1b4b",
    dirColor: "#fde047",
    dirIntensity: 2.9,
    auroraStrength: 0.3,
    windSpeed: 0.6,
    fallSpeed: 0.95,
    diamondSparkle: 0.8,
    frostVignette: 0.3,
  },
];

function createSnowflakeBokehTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
  grad.addColorStop(0, "rgba(255, 255, 255, 1.0)");
  grad.addColorStop(0.35, "rgba(240, 249, 255, 0.85)");
  grad.addColorStop(0.7, "rgba(186, 230, 253, 0.32)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const x2 = 64 + Math.cos(angle) * 44;
    const y2 = 64 + Math.sin(angle) * 44;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const bx = 64 + Math.cos(angle) * 26;
    const by = 64 + Math.sin(angle) * 26;
    for (const side of [-0.55, 0.55]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(
        bx + Math.cos(angle + side) * 12,
        by + Math.sin(angle + side) * 12
      );
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

// Звёздная вспышка: четыре длинных луча и четыре коротких диагональных
function createStarRaysTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const h = size / 2;
  g.translate(h, h);
  g.globalCompositeOperation = "lighter";
  const ray = (len, width, alpha) => {
    const grd = g.createLinearGradient(0, 0, len, 0);
    grd.addColorStop(0, `rgba(255,255,255,${alpha})`);
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(0, -width);
    g.lineTo(len, 0);
    g.lineTo(0, width);
    g.closePath();
    g.fill();
  };
  for (let i = 0; i < 4; i++) {
    g.save();
    g.rotate((i * Math.PI) / 2);
    ray(h, 3.2, 0.9);
    g.restore();
    g.save();
    g.rotate((i * Math.PI) / 2 + Math.PI / 4);
    ray(h * 0.55, 2.2, 0.55);
    g.restore();
  }
  const core = g.createRadialGradient(0, 0, 0, 0, 0, h * 0.35);
  core.addColorStop(0, "rgba(255,255,255,0.9)");
  core.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = core;
  g.beginPath();
  g.arc(0, 0, h * 0.35, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createRadialGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 250, 230, 1.0)");
  grad.addColorStop(0.35, "rgba(255, 214, 130, 0.55)");
  grad.addColorStop(1, "rgba(255, 190, 60, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createWhiteGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.9)");
  grad.addColorStop(0.4, "rgba(255, 255, 255, 0.35)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

// ============================================================================
// 1.5. NFT RELIC GENOME HASH & STANDALONE 3D HTML CAPSULE GENERATOR
// (канонический sha256-хэш общим модулем: src/lib/genome.js — паритет с бэкендом)
// ============================================================================

// /g/<id> или /?gift=<id> — ссылка на конкретный шар
function deepLinkGiftId() {
  if (typeof window === "undefined") return null;
  const m = window.location.pathname.match(/^\/g\/([0-9a-fA-F-]{8,40})\/?$/);
  return m ? m[1] : new URLSearchParams(window.location.search).get("gift");
}

// /memory/<id> — ссылка на память на «Ярусе памяти»
function deepLinkMemoryId() {
  if (typeof window === "undefined") return null;
  const m = window.location.pathname.match(/^\/memory\/([0-9a-fA-F-]{8,40})\/?$/);
  return m ? m[1] : null;
}

// ?kin=<токен> — приглашение второго близкого подтвердить родство
function deepLinkMemoryKin() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("kin") || "";
}

const INVITE_TEXT = "Я повесил шар на Всемирную ёлку — зажги свечу 🕯";


// ============================================================================
// 5. МОДАЛЬНОЕ ОКНО КОЛЬЦА ЧУДЕС И ПАСПОРТА NFT-РЕЛИКВИИ
// ============================================================================
function nodeFromUnlockedGift(card) {
  const details = card.gift_details;
  return {
    id: details.gift_id,
    coordinates: {
      sequence_number: 0,
      tier_index: 0,
      branch_angle_rad: 0,
      radius_offset: 0,
      y_height: 0,
    },
    snowglobe: details.snowglobe,
    packaging: details.packaging,
    melody: details.melody,
    card_preview: {
      teaser_tag: details.teaser_tag,
      author_display_name: card.partner_display_name,
      city: card.partner_city,
      totem_pet: card.partner_totem_pet,
    },
    secret_wish: details.secret_wish,
    wish_char_count: details.wish_char_count,
    quality_score: details.quality_score,
    candles_count: details.candles_count,
    genome_hash: details.genome_hash,
  };
}

function MiracleRingModal({
  isOpen,
  onClose,
  myUserId,
  myGift,
  isOfflineMode = false,
  countdownText = "",
  isUnlocked = false,
  unlockAtMs = null,
  onTriggerOwlFlight,
  onOpenNftPassport,
}) {
  const [cards, setCards] = useState([]);
  const [loadState, setLoadState] = useState("idle");
  const [myConsent, setMyConsent] = useState(false);
  const [partnerConsent, setPartnerConsent] = useState(true);

  useEffect(() => {
    if (!isOpen || !isUnlocked) return;
    if (isOfflineMode || !myUserId) {
      setLoadState("demo");
      return;
    }
    let cancelled = false;
    setLoadState("loading");
    // Первые минуты после полуночи — разносим запросы во времени (0–15 с).
    const justUnlocked = unlockAtMs != null && Date.now() - unlockAtMs < 3 * 60 * 1000;
    apiFetchMyRing({ jitterMs: justUnlocked ? 15000 : 0 })
      .then((data) => {
        if (cancelled) return;
        setCards(Array.isArray(data) ? data : []);
        setLoadState(data && data.length > 0 ? "ready" : "empty");
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadState(err?.status === 403 ? "locked" : "error");
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, isUnlocked, isOfflineMode, myUserId, unlockAtMs]);

  if (!isOpen) return null;
  const mutual = myConsent && partnerConsent;

  const handleConsent = async (card) => {
    if (!myUserId) return;
    try {
      const updated = await apiGiveHandshakeConsent(card.handshake_id);
      setCards((prev) =>
        prev.map((c) => (c.handshake_id === updated.handshake_id ? updated : c))
      );
    } catch {
      /* согласие можно повторить позже */
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-3" role="dialog" aria-modal="true" aria-label="Кольцо Чудес">
      <div className="max-w-lg w-full bg-[#091224] border border-amber-400/50 rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl wfg-mh-92 overflow-y-auto wfg-safe-b">
        <div className="wfg-sticky-head flex items-center justify-between">
          <div className="text-xs uppercase tracking-wider text-amber-400 font-bold">
            🦉 Кольцо Чудес {SEASON_YEAR}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-10 h-10 rounded-xl bg-slate-800 text-slate-200 text-lg"
          >
            ✕
          </button>
        </div>

        <h3 className="font-serif text-2xl font-bold text-white">
          Двойное Рукопожатие Мастеров
        </h3>

        {(!isUnlocked || loadState === "locked") && (
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-sky-400/30 text-center space-y-2">
            <div className="text-xs text-sky-200 font-semibold">
              ⏳ Кольцо Чудес откроется в Новогоднюю полночь
            </div>
            <div className="font-mono text-lg font-bold text-amber-300">
              {countdownText}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              До полуночи тайные пожелания и контакты мастеров запечатаны сургучом.
              Распаковка и обмен контактами — только после Новогоднего звона.
            </p>
            {myGift && (
              <button
                type="button"
                onClick={() => onOpenNftPassport?.(myGift, null)}
                className="py-2.5 px-3 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 font-bold text-xs"
              >
                📜 Паспорт моего шара
              </button>
            )}
          </div>
        )}

        {isUnlocked && loadState === "loading" && (
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-amber-400/30 text-xs text-amber-200 text-center">
            🦉 Сверяем пары Кольца Чудес…
          </div>
        )}

        {isUnlocked && loadState === "error" && (
          <div className="p-4 rounded-2xl bg-rose-950/70 border border-rose-400/40 text-xs text-rose-200 text-center">
            ⚠️ Не удалось загрузить связи обмена. Попробуйте открыть окно ещё раз.
          </div>
        )}

        {isUnlocked && loadState === "empty" && (
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-amber-400/30 text-xs text-slate-300 leading-relaxed">
            {myUserId
              ? "Ваш шар появился на Ёлке уже после того, как Кольцо Чудес этого года сомкнулось. Он остаётся украшением Ёлки, а в следующем Кольце вы будете одним из первых."
              : "Ваши связи обмена пока не сформированы. Повесьте хрустальный шар на Ёлку — и Кольцо Чудес соединит вас с другими мастерами в Новогоднюю ночь."}
          </div>
        )}

        {isUnlocked &&
          loadState === "ready" &&
          cards.map((card) => (
            <div
              key={card.handshake_id}
              className="p-3.5 rounded-2xl bg-slate-950/80 border border-amber-400/30 flex flex-col sm:flex-row items-center gap-3.5"
            >
              <VoxelSnowglobe3DViewer
                voxels={card.gift_details.snowglobe?.voxels}
                baseMaterial={card.gift_details.snowglobe?.base_material}
                glitterColor={card.gift_details.snowglobe?.glitter_color}
                engravingText={card.gift_details.snowglobe?.engraving_text}
                size="sm"
              />
              <div className="space-y-1.5 text-xs flex-1 min-w-0">
                <div className="font-bold text-amber-200">
                  {card.role === "MY_RECIPIENT" ? "🎁 Ваш получатель" : "🎅 Ваш Тайный Санта"}
                  : {card.partner_display_name} ({card.partner_city} • {card.partner_totem_pet})
                </div>
                <div className="text-amber-100">«{card.gift_details.teaser_tag}»</div>
                <p className="text-slate-300 leading-relaxed">
                  «{card.gift_details.secret_wish}»
                </p>
                <div className="text-[11px] text-emerald-300">
                  {card.mutual_unlocked
                    ? `🤝 Оба мастера дали согласие! Контакт открыт: ${card.partner_decrypted_contact}`
                    : card.my_consent
                    ? "⏳ Ожидаем согласия партнёра на обмен контактами…"
                    : "Ожидается ваше согласие на обмен прямыми контактами."}
                </div>
              </div>
              <div className="flex sm:flex-col gap-2 shrink-0">
                {!card.my_consent && (
                  <button
                    type="button"
                    onClick={() => handleConsent(card)}
                    className="py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
                  >
                    🤝 Рукопожатие
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onOpenNftPassport?.(nodeFromUnlockedGift(card), card.partner_city)
                  }
                  className="py-2.5 px-3 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 font-bold text-xs"
                >
                  📜 Паспорт шара
                </button>
              </div>
            </div>
          ))}

        {isUnlocked && loadState === "demo" && myGift && (
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-amber-400/30 flex items-center gap-3.5">
            <VoxelSnowglobe3DViewer
              voxels={myGift.snowglobe?.voxels}
              baseMaterial={myGift.snowglobe?.base_material}
              glitterColor={myGift.snowglobe?.glitter_color}
              engravingText={myGift.snowglobe?.engraving_text}
              size="sm"
            />
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-amber-200">
                {myGift.card_preview?.teaser_tag}
              </div>
              <p className="text-slate-300 leading-relaxed">
                «{myGift.secret_wish}»
              </p>
              <div className="text-[11px] text-emerald-300">
                {mutual
                  ? "🤝 Оба мастера дали согласие! Контакт открыт: @polar_navigator_2026"
                  : "Ожидается ваше согласие на обмен прямыми контактами."}
              </div>
            </div>
          </div>
        )}

        {isUnlocked && loadState === "demo" && myGift && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMyConsent(true);
                setPartnerConsent(true);
                onTriggerOwlFlight?.({
                  handshake_id: `hs-${Date.now()}`,
                  from_city: myGift.card_preview?.city || "Мирный",
                  to_city: "Санкт-Петербург",
                });
              }}
              className="flex-1 py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
            >
              🤝 Подтвердить Рукопожатие и выпустить Сову
            </button>
            <button
              type="button"
              onClick={() => onOpenNftPassport?.(myGift, "Санкт-Петербург")}
              className="py-2.5 px-3 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 font-bold text-xs"
            >
              📜 Паспорт шара
            </button>
          </div>
        )}

        {isUnlocked && loadState === "demo" && !myGift && (
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-amber-400/30 text-xs text-slate-300 leading-relaxed">
            Демо-режим: повесьте свой хрустальный шар на Ёлку, чтобы испытать
            Двойное Рукопожатие и полёт Северной Совы.
          </div>
        )}
      </div>
    </div>
  );
}

function InviteSheet({ gift, isOwn, onClose }) {
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState(gift?.offline ? "link" : "story");
  const [storyBusy, setStoryBusy] = useState(false);
  const [storyNote, setStoryNote] = useState("");
  if (!gift) return null;
  const url = giftShareUrl(gift);
  const text = isOwn ? INVITE_TEXT : `Посмотри шар «${gift.card_preview?.teaser_tag || ""}» на Всемирной ёлке 🎄`;
  const enc = encodeURIComponent;
  const storyUrl = `/api/share/story/${encodeURIComponent(gift.id)}.png?v=${gift.candles_count || 0}&own=${isOwn ? 1 : 0}`;
  const canNativeShare = typeof navigator !== "undefined" && Boolean(navigator.share);

  const copyText = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      return false;
    }
  };
  const copy = async () => {
    if (await copyText(`${text} ${url}`)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };
  const nativeShare = () => navigator.share({ title: text, text, url }).catch(() => {});

  // MAX пока не принимает ссылки «поделиться» из браузера: системное меню
  // телефона (там есть MAX), а на компьютере — копируем текст и открываем веб-версию.
  const shareToMax = async () => {
    if (canNativeShare) return nativeShare();
    await copyText(`${text} ${url}`);
    setCopied(true);
    window.open("https://web.max.ru/", "_blank", "noopener");
  };

  const links = [
    { id: "tg", label: "Telegram", color: "#38bdf8", href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}` },
    { id: "max", label: "MAX", color: "#818cf8", onClick: shareToMax },
    { id: "vk", label: "ВКонтакте", color: "#60a5fa", href: `https://vk.com/share.php?url=${enc(url)}&title=${enc(text)}` },
    { id: "wa", label: "WhatsApp", color: "#4ade80", href: `https://wa.me/?text=${enc(`${text} ${url}`)}` },
    { id: "ok", label: "Одноклассники", color: "#fb923c", href: `https://connect.ok.ru/offer?url=${enc(url)}&title=${enc(text)}` },
    { id: "viber", label: "Viber", color: "#c084fc", href: `viber://forward?text=${enc(`${text} ${url}`)}` },
  ];

  const postStory = async () => {
    setStoryBusy(true);
    setStoryNote("");
    try {
      const res = await fetch(storyUrl);
      if (!res.ok) throw new Error("no image");
      const blob = await res.blob();
      const file = new File([blob], "vsemirnaya-elka-story.png", { type: "image/png" });
      const linkCopied = await copyText(url);
      if (navigator.canShare?.({ files: [file] })) {
        // телефон: системное меню — Instagram, ВКонтакте, Telegram, MAX…
        await navigator.share({ files: [file], title: text, text: `${text} ${url}` });
        setStoryNote(linkCopied ? "Ссылка уже скопирована — вставьте её в стикер «Ссылка» на сторис." : "Добавьте в сторис стикер «Ссылка» с адресом шара.");
      } else {
        const href = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = href;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(href), 4000);
        setStoryNote(
          `Картинка сохранена. Загрузите её в сторис и добавьте стикер «Ссылка»${linkCopied ? " — адрес уже скопирован" : ""}.`
        );
      }
    } catch (err) {
      if (err?.name !== "AbortError") setStoryNote("Не получилось подготовить картинку — попробуйте ещё раз.");
    } finally {
      setStoryBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[58] bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Поделиться">
      <button type="button" aria-label="Закрыть" onClick={onClose} className="absolute inset-0" />
      <div className={`${glassPanel} relative w-full max-w-md rounded-t-3xl sm:rounded-3xl p-4 space-y-3 wfg-safe-b wfg-mh-92 overflow-y-auto`}>
        <div className="flex items-center justify-between">
          <div className="font-serif text-lg text-amber-50">{isOwn ? "Позовите друзей зажечь свечу" : "Поделиться шаром"}</div>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="w-10 h-10 rounded-xl bg-white/10 text-slate-200 text-lg">✕</button>
        </div>

        {!gift.offline && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5" role="tablist">
            {[
              { id: "story", label: "📲 В сторис" },
              { id: "link", label: "🔗 Ссылкой" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`h-9 rounded-lg text-sm ${tab === t.id ? "bg-white/15 text-white font-semibold" : "text-slate-400"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {tab === "story" && !gift.offline ? (
          <div className="space-y-3">
            <div className="flex gap-3 items-center">
              <img src={storyUrl} alt="Картинка для сторис" className="w-28 aspect-[9/16] object-cover rounded-xl border border-white/10 bg-white/5 shrink-0" />
              <div className="text-xs text-slate-300 space-y-1.5">
                <div className="text-sm text-amber-100 font-semibold">Вертикальная открытка 9:16</div>
                <div>Подходит для историй в Instagram, ВКонтакте, Telegram и MAX.</div>
                <div className="text-slate-400">Добавьте на сторис стикер «Ссылка» — друзья попадут прямо к вашему шару.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={postStory}
              disabled={storyBusy}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-pink-300 text-slate-950 font-semibold text-sm disabled:opacity-60"
            >
              {storyBusy ? "Готовим картинку…" : canNativeShare ? "Выложить в сторис" : "Скачать картинку для сторис"}
            </button>
            {storyNote && <div className="text-xs text-emerald-200">{storyNote}</div>}
          </div>
        ) : (
          <div className="space-y-3">
            {!gift.offline && (
              <img
                src={`/api/share/gift/${encodeURIComponent(gift.id)}.png?v=${gift.candles_count || 0}`}
                alt="Превью шара для мессенджеров"
                className="w-full rounded-2xl border border-white/10 aspect-[1200/630] object-cover bg-white/5"
              />
            )}
            <div className="text-xs text-slate-400">Так ссылка будет выглядеть в мессенджере. Каждая свеча поднимает шар выше.</div>
            <div className="grid grid-cols-3 gap-2">
              {links.map((l) =>
                l.href ? (
                  <a
                    key={l.id}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-center text-xs text-slate-100"
                    style={{ boxShadow: `inset 0 -2px 0 ${l.color}` }}
                  >
                    {l.label}
                  </a>
                ) : (
                  <button
                    key={l.id}
                    type="button"
                    onClick={l.onClick}
                    className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-center text-xs text-slate-100"
                    style={{ boxShadow: `inset 0 -2px 0 ${l.color}` }}
                  >
                    {l.label}
                  </button>
                )
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={copy} className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-100">
                {copied ? "✓ Скопировано" : "Скопировать ссылку"}
              </button>
              {canNativeShare && (
                <button type="button" onClick={nativeShare} className="flex-1 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-semibold">
                  Другое…
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ShareGiftButton({ gift, title }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = giftShareUrl(gift);
    try {
      if (navigator.share) {
        await navigator.share({ title, text: "Шар на Всемирной ёлке 🎄", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* окно «Поделиться» закрыли — ничего не делаем */
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-100 text-xs font-semibold"
    >
      {copied ? "✓ Ссылка скопирована" : "🔗 Поделиться ссылкой на шар"}
    </button>
  );
}

function NftRelicPassportModal({ isOpen, onClose, gift, recipientCity }) {
  if (!isOpen || !gift) return null;
  const nftMeta = buildNftRelicMetadata(gift, recipientCity);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex items-end sm:items-center justify-center sm:p-3" role="dialog" aria-modal="true" aria-label="Паспорт шара">
      <div className="max-w-lg w-full bg-[#091224] border border-sky-400/50 rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl wfg-mh-92 overflow-y-auto wfg-safe-b">
        <div className="wfg-sticky-head flex items-center justify-between">
          <span className="text-xs font-mono text-sky-300 font-bold">
            📜 Паспорт шара · {nftMeta.token_id}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-10 h-10 rounded-xl bg-slate-800 text-slate-200 text-lg"
          >
            ✕
          </button>
        </div>

        <h3 className="font-serif text-xl font-bold text-white">
          {nftMeta.name}
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          {nftMeta.description}
        </p>

        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[10px] text-sky-300 break-all">
          Отпечаток (SHA-256): {nftMeta.genome_sha256}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {nftMeta.attributes.slice(0, 8).map((attr, idx) => (
            <div
              key={idx}
              className="p-2 rounded-xl bg-slate-900/90 border border-slate-800"
            >
              <div className="text-[10px] text-slate-400 uppercase">
                {attr.trait_type}
              </div>
              <div className="text-xs font-bold text-amber-300 mt-0.5">
                {attr.value}
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-slate-400 leading-snug">
          Паспорт и 3D-открытка — память о шаре: открытка работает без сайта, её можно переслать
          или сохранить. В блокчейн шар не выпускается.
        </p>

        {!gift.offline && <ShareGiftButton gift={gift} title={nftMeta.name} />}

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              triggerBrowserFileDownload(
                `${nftMeta.token_id}-3d-capsule.html`,
                generateStandalone3DCapsuleHtml(nftMeta),
                "text/html;charset=utf-8"
              )
            }
            className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold text-xs"
          >
            ⬇ 3D-открытка (.html)
          </button>
          <button
            type="button"
            onClick={() =>
              triggerBrowserFileDownload(
                `${nftMeta.token_id}-metadata.json`,
                JSON.stringify(nftMeta, null, 2),
                "application/json;charset=utf-8"
              )
            }
            className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-400/40 font-bold text-xs"
          >
            Метаданные (.json)
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5.9. ПРИВЕТСТВИЕ И КРАТКИЙ ГАЙД (показывается при первом визите и по «❓»)
// ============================================================================
function WorkshopLoading({ text = "🎄 Открываем мастерскую…" }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm" role="status" aria-live="polite">
      <div className="px-5 py-3 rounded-2xl bg-[#070d1c]/90 border border-white/10 text-amber-100 text-sm">{text}</div>
    </div>
  );
}

const WELCOME_STEPS = [
  {
    icon: "🧊",
    title: "Слепите фигурку",
    text: "В хрустальном шаре — конструктор из кубиков 8×8×8. Возьмите готовый домик, ёлочку или снеговика или соберите что-то своё.",
  },
  {
    icon: "🎻",
    title: "Сочините мелодию",
    text: "Пять инструментов шкатулки: челеста, арфа, виолончель, флейта и бубенцы. Не уверены в себе — подберите лад и попросите ИИ гармонизировать.",
  },
  {
    icon: "📜",
    title: "Напишите тайное пожелание",
    text: "Его прочтёт только тот, кому достанется ваш шар, — в новогоднюю ночь. Оставьте контакт: он откроется, только если вы оба нажмёте «Познакомиться».",
  },
  {
    icon: "🕯",
    title: "Повесьте шар и зажигайте свечи",
    text: "Каждый день у вас 3 свечи — по одной на шар. Свеча поднимает шар выше по Ёлке, а шар, собравший больше всех свечей за сутки, становится «Шаром дня». Свечи пополняются в полночь по Москве.",
  },
  {
    icon: "🦉",
    title: "Ждите полуночи",
    text: "В Новогоднюю полночь сомкнётся Кольцо Чудес: вам достанется шар мастера из другого города, а ваш — кому-то, кто его очень ждёт.",
  },
];

function WelcomeGuideModal({ isOpen, onClose, onStart, maxGifts = 3 }) {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-[55] bg-slate-950/80 backdrop-blur-lg flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wfg-welcome-title"
    >
      <div className="w-full max-w-lg wfg-mh-92 overflow-y-auto bg-[#091224] border border-amber-400/50 rounded-3xl shadow-2xl p-5 space-y-4">
        <div className="wfg-sticky-head flex justify-end !pb-0 !bg-transparent">
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-10 h-10 rounded-xl bg-slate-800/90 text-slate-200 text-lg"
          >
            ✕
          </button>
        </div>
        <div className="text-center space-y-2 !mt-0">
          <div className="text-4xl">🎄</div>
          <h2 id="wfg-welcome-title" className="font-serif text-2xl sm:text-3xl font-bold text-amber-50">
            Добро пожаловать к Всемирной ёлке
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Здесь нет покупных подарков — только то, что сделано руками. Каждый шар на этих ветвях
            кто-то собрал по кубику, сочинил ему мелодию и вложил внутрь несколько тёплых слов.
            В новогоднюю ночь все шары разлетятся по Кольцу Чудес, и один из них станет вашим.
          </p>
          <p className="text-sm text-amber-200/90 font-semibold">
            Не бойтесь, что выйдет «не идеально». Чудо делают не пиксели, а внимание.
          </p>
        </div>

        <ol className="space-y-2.5">
          {WELCOME_STEPS.map((step, idx) => (
            <li
              key={step.title}
              className="flex gap-3 items-start p-3 rounded-2xl bg-slate-950/70 border border-slate-800"
            >
              <span className="text-2xl leading-none mt-0.5" aria-hidden="true">
                {step.icon}
              </span>
              <div>
                <div className="text-xs font-bold text-amber-300">
                  {idx + 1}. {step.title}
                </div>
                <div className="text-xs text-slate-300 leading-relaxed mt-0.5">{step.text}</div>
              </div>
            </li>
          ))}
        </ol>

        <div className="p-3 rounded-2xl bg-sky-950/40 border border-sky-400/25 text-[11px] text-sky-100 leading-relaxed space-y-1">
          <div>
            👆 <strong>Как гулять по Ёлке:</strong> свайп — облететь и подняться к вершине, щипок двумя
            пальцами (или Ctrl + колесо) — приблизить, тап по шару — послушать его мелодию.
          </div>
          <div>
            🤝 <strong>Правила тепла:</strong> до {maxGifts} шаров на мастера, 3 свечи в день (одна на шар),
            без грубостей, рекламы и ссылок — фильтр это проверит.
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={onStart}
            className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold text-sm shadow-lg"
          >
            🤲 Создать свой шар
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm"
          >
            Сначала посмотрю Ёлку
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5.95. ИНТЕРФЕЙС НОВОГО ОБЛИКА: верхняя панель, меню-шторка, компактная карточка
// ============================================================================

// Общий счётчик на главном экране: «Сегодня 🕯 N · 🎁 M», тап — неделя / всего
const PILL_PERIODS = [
  ["today", "Сегодня"],
  ["week", "За неделю"],
  ["total", "Всего"],
];
function TodayPill() {
  const [stats, setStats] = useState(null);
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () => fetchWorldStats().then((d) => alive && setStats(d)).catch(() => {});
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 60000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  if (!stats) return null;
  const [key, label] = PILL_PERIODS[idx];
  const cur = stats[key] || { candles: 0, gifts: 0 };
  const fmt = (n) => Number(n || 0).toLocaleString("ru-RU");
  return (
    <button
      type="button"
      onClick={() => setIdx((i) => (i + 1) % PILL_PERIODS.length)}
      title="Нажмите, чтобы переключить период"
      aria-label={`${label}: ${cur.candles} свечей, ${cur.gifts} шаров`}
      className={`${glassPanel} pointer-events-auto rounded-full px-3 py-1 text-[11px] text-slate-200 whitespace-nowrap tabular-nums`}
    >
      <span className="text-slate-400">{label}</span> 🕯 <b className="text-amber-100 font-semibold">{fmt(cur.candles)}</b> · 🎁{" "}
      <b className="text-amber-100 font-semibold">{fmt(cur.gifts)}</b>
    </button>
  );
}

function NewLookTopBar({ countdownText, isOfflineMode, onOpenRing, onOpenWorkshop, onOpenMenu, onOpenMine }) {
  return (
    <div className="fixed top-3 left-3 right-3 z-30 flex items-start justify-between gap-2 pointer-events-none">
      <div className="flex flex-col items-start gap-1.5 min-w-0">
      <button
        type="button"
        onClick={onOpenRing}
        className={`${glassPanel} pointer-events-auto rounded-2xl px-3.5 py-2 text-left min-w-0`}
      >
        <div className="font-serif text-base sm:text-xl text-amber-50 leading-tight truncate">
          Всемирная ёлка
        </div>
        <div className="text-[11px] text-slate-300 font-mono whitespace-nowrap">
          {isOfflineMode ? "демо-режим · " : ""}
          <span className="hidden sm:inline">до Кольца Чудес </span>⏳ {countdownText}
        </div>
      </button>
      <TodayPill />
      </div>
      <div className="flex items-center gap-2 pointer-events-auto shrink-0">
        <button
          type="button"
          onClick={onOpenWorkshop}
          aria-label="Создать шар"
          className="px-3.5 sm:px-4 py-2.5 rounded-2xl bg-amber-300 hover:bg-amber-200 text-slate-950 font-semibold text-sm shadow-lg transition"
        >
          <span className="sm:hidden">＋ Шар</span>
          <span className="hidden sm:inline">Создать шар</span>
        </button>
        <button
          type="button"
          onClick={onOpenMine}
          aria-label="Мои шары"
          title="Мои шары"
          className={`${glassPanel} w-11 h-11 rounded-2xl flex items-center justify-center text-lg`}
        >
          🎁
        </button>
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Открыть меню"
          className={`${glassPanel} w-11 h-11 rounded-2xl flex flex-col items-center justify-center gap-[5px]`}
        >
          <span className="block w-5 h-[2px] bg-slate-100 rounded" />
          <span className="block w-5 h-[2px] bg-slate-100 rounded" />
          <span className="block w-3.5 h-[2px] bg-slate-100 rounded self-center" />
        </button>
      </div>
    </div>
  );
}

function MenuSection({ title, children }) {
  return (
    <div className="space-y-2">
      <div className="text-[11px] uppercase tracking-[0.14em] text-slate-400">{title}</div>
      {children}
    </div>
  );
}

function formatResetTime(iso) {
  const t = Date.parse(iso || "");
  if (Number.isNaN(t)) return "00:00 МСК";
  const ms = t - Date.now();
  if (ms <= 0) return "вот-вот";
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `через ${h} ч ${m} мин` : `через ${m} мин`;
}

function CandleDaySection({ quota, leaders, cityInfo, onShowGift }) {
  const limit = quota?.limit || 3;
  const remaining = quota?.remaining ?? limit;
  const winner = leaders?.yesterday_winner;
  const today = leaders?.today || [];
  return (
    <div className="space-y-2.5">
      <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-200">Ваши свечи на сегодня</div>
          <div className="text-base tracking-wide" aria-label={`Осталось ${remaining} из ${limit}`}>
            {Array.from({ length: limit }).map((_, i) => (
              <span key={i} className={i < remaining ? "" : "opacity-25 grayscale"}>🕯</span>
            ))}
          </div>
        </div>
        <div className="mt-1 text-[11px] text-slate-400 leading-snug">
          Каждый день — {limit} свечи, одна на шар. Пополнятся {formatResetTime(quota?.resetsAt)}.
          Шар, собравший больше всех свечей за сутки, становится «Шаром дня».
        </div>
      </div>
      {winner && (
        <button
          type="button"
          onClick={() => onShowGift(winner.gift_id)}
          className="w-full text-left rounded-2xl bg-amber-300/10 border border-amber-300/30 p-3 hover:bg-amber-300/15"
        >
          <div className="text-[11px] uppercase tracking-[0.12em] text-amber-200/80">👑 Шар дня (итог вчера)</div>
          <div className="font-serif text-amber-50 truncate">«{winner.teaser_tag}»</div>
          <div className="text-[11px] text-slate-400 truncate">
            {winner.author_display_name} · {winner.city} · 🕯 {winner.candles} за сутки
          </div>
        </button>
      )}
      {cityInfo?.city && (
        <button
          type="button"
          disabled={!cityInfo.today}
          onClick={() => cityInfo.today && onShowGift(cityInfo.today.gift_id)}
          className="w-full text-left rounded-2xl bg-white/5 border border-white/10 p-3 hover:bg-white/10 disabled:hover:bg-white/5"
        >
          <div className="text-[11px] uppercase tracking-[0.12em] text-slate-400">🏙 Шар дня · {cityInfo.city}</div>
          <div className="text-xs text-slate-200 truncate mt-0.5">
            {cityInfo.today
              ? `«${cityInfo.today.teaser_tag}» · 🕯 ${cityInfo.today.candles} сегодня`
              : "Сегодня в вашем городе ещё не зажигали свечей"}
          </div>
        </button>
      )}
      <div className="space-y-1">
        <div className="text-[11px] text-slate-400">Гонка сегодня</div>
        {today.length === 0 ? (
          <div className="text-xs text-slate-500">Сегодня ещё никто не зажигал свечей — ваша может решить всё.</div>
        ) : (
          today.map((e, i) => (
            <button
              key={e.gift_id}
              type="button"
              onClick={() => onShowGift(e.gift_id)}
              className="w-full flex items-center gap-2 rounded-xl px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-left"
            >
              <span className="w-5 text-xs text-amber-200">{i === 0 ? "★" : i + 1}</span>
              <span className="flex-1 min-w-0 truncate text-xs text-slate-200">«{e.teaser_tag}»</span>
              <span className="text-xs text-slate-400">🕯 {e.candles}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 5.95. АДВЕНТ-КАЛЕНДАРЬ И АЧИВКИ
// ============================================================================
function AdventModal({ today, opened, onOpen, onClose }) {
  const before = today === 0;
  const streak = adventStreak(opened, today);
  const DEC = (d) => `${d} дек`;
  return (
    <div className="fixed inset-0 z-[57] bg-slate-950/80 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Адвент-календарь">
      <button type="button" aria-label="Закрыть" onClick={onClose} className="absolute inset-0" />
      <div className={`${glassPanel} relative w-full max-w-3xl wfg-mh-94 overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 space-y-3 wfg-safe-b`}>
        <div className="wfg-sticky-head flex items-start justify-between gap-3">
          <div>
            <div className="font-serif text-xl text-amber-50">Адвент-календарь</div>
            <div className="text-xs text-slate-400">
              {before
                ? `Первое окошко откроется 1 декабря — через ${daysUntilAdvent()} дн. Каждый день — новый подарок для мастерской.`
                : today > 31
                ? "Календарь этого года завершён. С Новым годом!"
                : `Сегодня ${today} декабря. Открыто ${opened.size} из 31${streak > 1 ? ` · серия ${streak} дн. подряд 🔥` : ""}`}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="w-10 h-10 shrink-0 rounded-xl bg-white/10 text-slate-200 text-lg">✕</button>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {ADVENT_DAYS.map((d) => {
            const isOpen = opened.has(d.day) && d.day <= today;
            const canOpen = !isOpen && d.day <= today && today <= 31;
            const isToday = d.day === today;
            return (
              <button
                key={d.day}
                type="button"
                disabled={!canOpen}
                onClick={() => onOpen(d)}
                title={isOpen ? d.title : canOpen ? "Открыть окошко" : `Откроется ${d.day} декабря`}
                className={`relative aspect-square rounded-2xl border p-1.5 flex flex-col items-center justify-center text-center transition ${
                  isOpen
                    ? "bg-amber-300/10 border-amber-300/30"
                    : canOpen
                    ? "bg-gradient-to-br from-rose-500/40 to-amber-400/40 border-amber-200/60 animate-pulse hover:scale-105"
                    : "bg-white/[0.03] border-white/10"
                } ${isToday ? "ring-2 ring-amber-300" : ""}`}
              >
                <span className="absolute top-1 left-1.5 text-[10px] text-slate-400">{d.day}</span>
                {isOpen ? (
                  <>
                    <span className="text-2xl leading-none">{d.icon}</span>
                    <span className="mt-1 text-[9px] leading-tight text-amber-100 line-clamp-2">{d.title}</span>
                  </>
                ) : canOpen ? (
                  <span className="text-2xl">🎁</span>
                ) : (
                  <span className="text-lg text-slate-600">🔒</span>
                )}
                {!isOpen && !canOpen && <span className="mt-1 text-[9px] text-slate-600">{DEC(d.day)}</span>}
              </button>
            );
          })}
        </div>
        <div className="text-[11px] text-slate-500">
          Пропустили день — не страшно: прошедшие окошки можно открыть позже. Фигурки, цвета и звуки появятся в мастерской, погода
          и гирлянда — в меню Ёлки.
        </div>
      </div>
    </div>
  );
}

// Значок «Поделиться»: три связанные точки — привычный по Android и мессенджерам
function ShareIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="18" cy="5" r="2.6" fill="currentColor" stroke="none" />
      <circle cx="6" cy="12" r="2.6" fill="currentColor" stroke="none" />
      <circle cx="18" cy="19" r="2.6" fill="currentColor" stroke="none" />
      <path d="M8.3 10.8 15.7 6.4M8.3 13.2l7.4 4.4" />
    </svg>
  );
}

// Миниатюра фигурки: изометрия вокселей на маленьком canvas (без WebGL)
function VoxelThumb({ voxels, size = 56 }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = size * dpr;
    c.height = size * dpr;
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    g.clearRect(0, 0, size, size);
    const grad = g.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(186,230,253,0.18)");
    grad.addColorStop(1, "rgba(186,230,253,0.04)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
    g.fill();
    const list = (voxels || []).slice(0, 512);
    const s = size / 22;
    const h = s * 1.15;
    const ox = size / 2;
    const oy = size * 0.72;
    const P = (x, y, z) => [ox + (x - z) * s, oy + (x + z) * s * 0.5 - y * h - 8 * s * 0.5];
    const shade = (hex, k) => {
      const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
      const n = m ? parseInt(m[1], 16) : 0xfbbf24;
      const r = Math.min(255, ((n >> 16) & 255) * k) | 0;
      const gg = Math.min(255, ((n >> 8) & 255) * k) | 0;
      const b = Math.min(255, (n & 255) * k) | 0;
      return `rgb(${r},${gg},${b})`;
    };
    const poly = (pts, fill) => {
      g.fillStyle = fill;
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fill();
    };
    [...list]
      .sort((a, b) => a.x + a.z - (b.x + b.z) || a.y - b.y)
      .forEach((v) => {
        const x = v.x - 3.5;
        const y = v.y;
        const z = v.z - 3.5;
        poly([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], shade(v.color, 1.08));
        poly([P(x, y + 1, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1), P(x, y, z + 1)], shade(v.color, 0.7));
        poly([P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1), P(x + 1, y, z)], shade(v.color, 0.88));
      });
  }, [voxels, size]);
  return <canvas ref={ref} style={{ width: size, height: size }} className="shrink-0 rounded-full" aria-hidden="true" />;
}

function dayLabel(day, today) {
  if (!day) return "";
  if (day === today) return "сегодня";
  const d = new Date(`${day}T12:00:00Z`);
  const t = new Date(`${today}T12:00:00Z`);
  const diff = Math.round((t - d) / 86400000);
  if (diff === 1) return "вчера";
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

function DeleteMyDataBlock() {
  const [stage, setStage] = useState("idle"); // idle | confirm | busy | done | error
  const run = async () => {
    setStage("busy");
    try {
      await deleteMyData();
      try {
        for (const k of Object.keys(localStorage)) if (k.startsWith("wfg")) localStorage.removeItem(k);
      } catch { /* хранилище недоступно */ }
      setStage("done");
      setTimeout(() => window.location.reload(), 1600);
    } catch {
      setStage("error");
    }
  };
  if (stage === "done") return <div className="text-[12px] text-emerald-300 text-center py-2">Данные удалены. Ёлка перезагружается…</div>;
  return (
    <div className="pt-3 mt-2 border-t border-white/10 text-center space-y-2">
      {stage === "idle" || stage === "error" ? (
        <>
          <button type="button" onClick={() => setStage("confirm")} className="text-[12px] text-slate-400 underline underline-offset-2 hover:text-rose-300">
            Удалить мои данные
          </button>
          {stage === "error" && <div className="text-[11px] text-rose-300">Не получилось — попробуйте ещё раз.</div>}
          <div className="text-[10px] text-slate-500">
            <a href="/legal" target="_blank" rel="noopener" className="underline">Документы и персональные данные</a>
          </div>
        </>
      ) : (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/40 space-y-2">
          <div className="text-[12px] text-rose-100">
            Удалим все ваши шары, имя, город, контакт, свечи и подписки. Это нельзя отменить, а в Кольце Чудес вы участвовать не будете.
          </div>
          <div className="flex gap-2 justify-center">
            <button type="button" onClick={() => setStage("idle")} className="px-4 py-2 rounded-lg bg-white/10 text-xs text-slate-200">Отмена</button>
            <button type="button" disabled={stage === "busy"} onClick={run} className="px-4 py-2 rounded-lg bg-rose-400 text-slate-950 text-xs font-semibold disabled:opacity-50">
              {stage === "busy" ? "Удаляем…" : "Удалить навсегда"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function WorldStatsBar() {
  const [stats, setStats] = useState(null);
  const [period, setPeriod] = useState("today");
  useEffect(() => {
    let alive = true;
    fetchWorldStats().then((d) => alive && setStats(d)).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!stats) return null;
  const cur = stats[period] || { candles: 0, gifts: 0 };
  const fmt = (n) => Number(n || 0).toLocaleString("ru-RU");
  const tabs = [["today", "Сегодня"], ["week", "Неделя"], ["total", "Всего"]];
  return (
    <div className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
      <div className="flex items-center justify-around text-amber-50">
        <div className="text-center"><div className="text-lg font-semibold tabular-nums">🕯 {fmt(cur.candles)}</div><div className="text-[10px] text-slate-400">свечей</div></div>
        <div className="w-px h-8 bg-white/10" />
        <div className="text-center"><div className="text-lg font-semibold tabular-nums">🎁 {fmt(cur.gifts)}</div><div className="text-[10px] text-slate-400">шаров</div></div>
      </div>
      <div className="mt-2 flex gap-1 p-0.5 rounded-xl bg-white/5">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setPeriod(id)} aria-pressed={period === id}
            className={`flex-1 py-1 rounded-lg text-[11px] ${period === id ? "bg-white/15 text-white font-semibold" : "text-slate-400"}`}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function MyGiftsSheet({ data, loading, error, onRetry, initialTab = "mine", litToday, candlesLeft, onShow, onShare, onEdit, onCreate, onClose }) {
  const [tab, setTab] = useState(initialTab);
  const mine = data?.mine || [];
  const lit = data?.lit || [];
  const list = tab === "mine" ? mine : lit;
  const tabBtn = (id, label, n) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      aria-pressed={tab === id}
      className={`flex-1 py-2 rounded-xl text-sm ${tab === id ? "bg-white/15 text-white font-semibold" : "text-slate-400"}`}
    >
      {label}
      {n > 0 && <span className="ml-1.5 text-xs opacity-70">{n}</span>}
    </button>
  );
  return (
    <div className="fixed inset-0 z-[57] bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Мои шары">
      <button type="button" aria-label="Закрыть фон" onClick={onClose} className="absolute inset-0" />
      <div className={`${glassPanel} relative w-full max-w-lg wfg-mh-88 flex flex-col rounded-t-3xl sm:rounded-3xl overflow-hidden`}>
        <div className="p-4 pb-3 border-b border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-serif text-xl text-amber-50">Мои шары</div>
            <button type="button" onClick={onClose} aria-label="Закрыть" className="w-10 h-10 rounded-xl bg-white/10 text-slate-200 text-lg">
              ✕
            </button>
          </div>
          <div className="flex gap-1 p-1 rounded-2xl bg-white/5">
            {tabBtn("mine", "🎄 Мои", mine.length)}
            {tabBtn("lit", "🕯 Я зажёг", lit.length)}
          </div>
        </div>
        <div className="p-3 overflow-y-auto flex-1 space-y-2">
          {loading && !data && <div className="text-sm text-slate-400 p-3">Собираем шары…</div>}
          {!loading && error && !data && (
            <div className="text-center p-6 space-y-3">
              <div className="text-sm text-slate-300">Ёлка не ответила вовремя — так бывает на слабой связи.</div>
              <button type="button" onClick={onRetry} className="px-5 py-2.5 rounded-xl bg-amber-300 text-slate-950 font-semibold text-sm">
                Попробовать ещё раз
              </button>
            </div>
          )}
          {!loading && !(error && !data) && list.length === 0 && (
            <div className="text-center p-6 space-y-3">
              <div className="text-4xl">{tab === "mine" ? "🎁" : "🕯"}</div>
              <div className="text-sm text-slate-300">
                {tab === "mine"
                  ? "Вы ещё не повесили ни одного шара."
                  : "Вы ещё не зажигали свечей. Найдите шар, который тронул, — и поддержите мастера."}
              </div>
              {tab === "mine" && (
                <button type="button" onClick={onCreate} className="px-5 py-2.5 rounded-xl bg-amber-300 text-slate-950 font-semibold text-sm">
                  Создать шар
                </button>
              )}
            </div>
          )}
          {list.map((g) => {
            const card = g.card_preview || {};
            return (
              <div key={g.id} className="flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 p-2.5">
                <button type="button" onClick={() => onShow(g.id)} className="shrink-0" aria-label={`Показать «${card.teaser_tag}» на Ёлке`}>
                  <VoxelThumb voxels={g.snowglobe?.voxels} />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-amber-50 truncate font-serif">«{card.teaser_tag}»</div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {tab === "lit" ? `${card.author_display_name} · ${card.city}` : card.city}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    #{g.rank} · 🕯 {g.candles_count}
                    {tab === "lit" &&
                      ` · ваших ${g.my_candles} · ${
                        g.last_lit_day === data?.today || litToday?.has(g.id) ? "горит сегодня" : dayLabel(g.last_lit_day, data?.today)
                      }`}
                    {tab === "mine" && g.is_quarantined && " · на проверке"}
                  </div>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button type="button" onClick={() => onShow(g.id)} className="px-3 py-1.5 rounded-lg bg-amber-300 text-slate-950 text-xs font-semibold">
                    Показать
                  </button>
                  {tab === "mine" ? (
                    <div className="flex gap-1">
                      <button type="button" onClick={() => onShare(g)} aria-label="Поделиться" className="flex-1 px-2 py-1.5 rounded-lg bg-white/10 text-slate-200 flex items-center justify-center">
                        <ShareIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(g.id)}
                        aria-label="Переделать"
                        title={g.can_edit ? "Переделать шар" : "Править можно раз в несколько дней"}
                        className={`flex-1 px-2 py-1.5 rounded-lg text-xs ${g.can_edit ? "bg-white/10 text-slate-200" : "bg-white/5 text-slate-500"}`}
                      >
                        ✏️
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => onShare(g)} className="px-3 py-1.5 rounded-lg bg-white/10 text-xs text-slate-200 flex items-center gap-1.5">
                      <ShareIcon className="w-3.5 h-3.5" /> Позвать
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {tab === "lit" && lit.length > 0 && candlesLeft != null && (
            <div className="text-[11px] text-slate-500 text-center pt-1">Свечей на сегодня: {candlesLeft}. Каждый день — новые.</div>
          )}
          {tab === "mine" && mine.length > 0 && <DeleteMyDataBlock />}
        </div>
      </div>
    </div>
  );
}

function TelegramSheet({ status, maxStatus, hasGift, onConnect, onDisconnect, onClose }) {
  const channels = [
    { id: "tg", name: "Telegram", st: status, btn: "bg-sky-400 hover:bg-sky-300", icon: "✈️" },
    { id: "max", name: "MAX", st: maxStatus, btn: "bg-indigo-400 hover:bg-indigo-300", icon: "💬" },
  ];
  const loading = !status || !maxStatus;
  const live = channels.filter((c) => c.st?.enabled);
  return (
    <div className="fixed inset-0 z-[57] bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Уведомления">
      <button type="button" aria-label="Закрыть" onClick={onClose} className="absolute inset-0" />
      <div className={`${glassPanel} relative w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-3 wfg-safe-b wfg-mh-92 overflow-y-auto`}>
        <div className="flex items-center justify-between">
          <div className="font-serif text-lg text-amber-50">🔔 Уведомления</div>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="w-10 h-10 rounded-xl bg-white/10 text-slate-200 text-lg">✕</button>
        </div>
        <ul className="text-sm text-slate-300 space-y-1.5">
          <li>🕯 «Ваш шар зажгли 5 раз»</li>
          <li>👑 «Ваш шар — Шар дня!»</li>
          <li>⏳ «До Кольца Чудес 1 час» и поздравление в полночь</li>
        </ul>
        {loading ? (
          <div className="text-xs text-slate-400">Проверяем…</div>
        ) : live.length === 0 ? (
          <div className="text-xs text-amber-200/90">Бот уведомлений скоро заработает — загляните чуть позже.</div>
        ) : !hasGift ? (
          <div className="text-xs text-amber-200/90">Сначала повесьте свой шар — уведомления приходят о нём.</div>
        ) : (
          <div className="space-y-2">
            <div className="text-xs text-slate-400">Выберите, где вам удобнее получать новости:</div>
            {live.map((c) =>
              c.st.linked ? (
                <div key={c.id} className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <span className="flex-1 text-sm text-emerald-300">
                    ✓ {c.name}
                    {c.st.bot ? ` · @${c.st.bot}` : ""}
                  </span>
                  <button type="button" onClick={() => onDisconnect(c.id)} className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-300">
                    Отключить
                  </button>
                </div>
              ) : (
                <button key={c.id} type="button" onClick={() => onConnect(c.id)} className={`w-full py-3 rounded-xl text-slate-950 font-semibold text-sm ${c.btn}`}>
                  {c.icon} Подключить в {c.name}
                </button>
              )
            )}
          </div>
        )}
        <div className="text-[11px] text-slate-500">Бот пишет только о вашем шаре и Кольце Чудес. Отключить можно в любой момент командой /stop.</div>
      </div>
    </div>
  );
}

function AchievementsModal({ data, onClose }) {
  const items = data?.items || [];
  return (
    <div className="fixed inset-0 z-[57] bg-slate-950/80 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Ачивки мастера">
      <button type="button" aria-label="Закрыть" onClick={onClose} className="absolute inset-0" />
      <div className={`${glassPanel} relative w-full max-w-2xl wfg-mh-94 overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 space-y-3 wfg-safe-b`}>
        <div className="wfg-sticky-head flex items-center justify-between">
          <div>
            <div className="font-serif text-xl text-amber-50">Ачивки мастера</div>
            <div className="text-xs text-slate-400">
              Получено {data?.unlocked ?? 0} из {data?.total ?? items.length}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="w-10 h-10 rounded-xl bg-white/10 text-slate-200 text-lg">✕</button>
        </div>
        {!data && <div className="text-sm text-slate-400">Считаем огоньки…</div>}
        <div className="grid sm:grid-cols-2 gap-2">
          {items.map((a) => (
            <div
              key={a.id}
              className={`rounded-2xl border p-3 flex gap-3 items-center ${
                a.unlocked ? "bg-amber-300/10 border-amber-300/30" : "bg-white/[0.03] border-white/10"
              }`}
            >
              <div className={`text-3xl ${a.unlocked ? "" : "grayscale opacity-40"}`}>{a.icon}</div>
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-semibold ${a.unlocked ? "text-amber-100" : "text-slate-300"}`}>{a.title}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{a.description}</div>
                {!a.unlocked && a.target > 1 && (
                  <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-amber-300/70" style={{ width: `${Math.round((a.progress / a.target) * 100)}%` }} />
                  </div>
                )}
                {!a.unlocked && a.target > 1 && (
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    {a.progress} / {a.target}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function NewLookMenu({
  isOpen,
  onClose,
  timeOfDay,
  onTimeOfDay,
  weatherId,
  onWeather,
  onToTop,
  onToGround,
  isHearthOn,
  onToggleHearth,
  isVoiceOn,
  onToggleVoice,
  onOpenRing,
  onOpenGuide,
  candleQuota,
  candleLeaders,
  onShowGift,
  garlandMode,
  onGarlandMode,
  extraWeather = [],
  extraGarlands = [],
  fest = {},
}) {
  if (!isOpen) return null;
  const chip = (active) =>
    `px-3 py-2 rounded-xl border text-xs transition ${
      active
        ? "bg-amber-300 text-slate-950 border-amber-200 font-semibold"
        : "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10"
    }`;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Меню">
      <button type="button" aria-label="Закрыть меню" onClick={onClose} className="absolute inset-0 bg-black/40" />
      <div
        className={`${glassPanel} absolute right-0 top-0 bottom-0 w-[min(360px,92vw)] rounded-l-3xl flex flex-col overflow-hidden`}
      >
        <div className="flex items-center justify-between px-5 pb-3 border-b border-white/10" style={{ paddingTop: "max(1.25rem, env(safe-area-inset-top))" }}>
          <div className="font-serif text-xl text-amber-50">Ёлка</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-10 h-10 rounded-xl bg-white/10 text-slate-200 hover:bg-white/15 text-lg"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-4 space-y-6 wfg-safe-b">

        <WorldStatsBar />

        <MenuSection title="Мои шары">
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={() => fest.onMine?.("mine")} className={chip(false)}>
              🎄 Мои шары
            </button>
            <button type="button" onClick={() => fest.onMine?.("lit")} className={chip(false)}>
              🕯 Я зажёг
            </button>
          </div>
        </MenuSection>

        <MenuSection title="Ярус памяти">
          <button type="button" onClick={fest.onMemory} className={`${chip(false)} w-full text-left`}>
            🕊 Портреты тех, кого с нами нет
          </button>
        </MenuSection>

        <MenuSection title="Праздник">
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={fest.onAdvent} className={`${chip(false)} relative`}>
              📅 Адвент
              {fest.adventBadge && <span className="absolute top-1 right-1.5 w-2 h-2 rounded-full bg-rose-400" />}
            </button>
            <button type="button" onClick={fest.onAchievements} className={chip(false)}>
              🏅 Ачивки{fest.achievementsLabel ? ` ${fest.achievementsLabel}` : ""}
            </button>
            <button type="button" onClick={fest.onTelegram} className={`${chip(Boolean(fest.telegramLinked))} col-span-2`}>
              {fest.telegramLinked ? "🔔 Telegram ✓" : "🔔 Уведомления"}
            </button>
            {fest.fireworksUnlocked && (
              <button type="button" onClick={fest.onRehearsal} className={`${chip(false)} col-span-2`}>
                🎆 Запустить салют
              </button>
            )}
          </div>
        </MenuSection>

        <MenuSection title="Свечи дня">
          <CandleDaySection quota={candleQuota} leaders={candleLeaders} cityInfo={fest.cityInfo} onShowGift={onShowGift} />
        </MenuSection>

        <MenuSection title="Время суток">
          <div className="grid grid-cols-4 gap-1.5">
            {Object.values(TIME_OF_DAY).map((t) => (
              <button key={t.id} type="button" onClick={() => onTimeOfDay(t.id)} className={chip(timeOfDay === t.id)}>
                <div className="text-base leading-none mb-1">{t.icon}</div>
                {t.label}
              </button>
            ))}
          </div>
        </MenuSection>

        <MenuSection title="Погода">
          <div className="grid grid-cols-2 gap-1.5">
            {[...WEATHER_PRESETS, ...extraWeather].map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => onWeather(w.id)}
                className={`${chip(weatherId === w.id)} text-left flex items-center gap-2`}
              >
                <span className="text-base">{w.icon}</span>
                <span className="leading-tight">
                  {w.title}
                  <span className={`block text-[10px] ${weatherId === w.id ? "text-slate-800" : "text-slate-400"}`}>
                    {w.temp}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </MenuSection>

        <MenuSection title="Прогулка">
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={onToTop} className={chip(false)}>
              К звезде
            </button>
            <button type="button" onClick={onToGround} className={chip(false)}>
              К поляне
            </button>
            <button type="button" onClick={onToggleHearth} className={chip(isHearthOn)}>
              {isHearthOn ? "Камин звучит" : "Звук камина"}
            </button>
            <button type="button" onClick={onToggleVoice} className={chip(isVoiceOn)} aria-pressed={!!isVoiceOn}>
              {isVoiceOn ? "Дед Мороз говорит" : "Голос Деда Мороза"}
            </button>
            <button type="button" onClick={onOpenRing} className={chip(false)}>
              Кольцо Чудес
            </button>
          </div>
        </MenuSection>

        <MenuSection title="Справка">
          <button type="button" onClick={onOpenGuide} className={`${chip(false)} w-full`}>
            Как это работает
          </button>
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
            <a href="/legal/privacy" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-slate-200">Политика данных</a>
            <a href="/legal/terms" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-slate-200">Соглашение</a>
            <a href="/legal" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-slate-200">Все документы</a>
          </div>
        </MenuSection>
        </div>
      </div>
    </div>
  );
}

function CompactGiftCard({
  gift,
  isPlaying,
  isLooping,
  playStep,
  isOwn,
  isLit,
  isReported,
  candlesLeft,
  badge,
  onPlay,
  onToggleLoop,
  onCandle,
  rank,
  total,
  onRankDown,
  onRankUp,
  onClose,
  onInspect,
  onNft,
  onReport,
  onEdit,
  onShare,
}) {
  const [expanded, setExpanded] = useState(false);
  const iconBtn =
    "w-9 h-9 shrink-0 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center text-sm";
  return (
    <div className={`${glassPanel} fixed z-30 left-2.5 right-2.5 bottom-2.5 md:left-auto md:right-4 md:bottom-4 md:w-[400px] rounded-3xl p-3.5`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-serif text-lg text-amber-50 leading-tight truncate">
            «{gift.card_preview.teaser_tag}»
          </div>
          <div className="text-[12px] text-slate-400 truncate">
            {gift.card_preview.author_display_name} · {gift.card_preview.city} · 🕯 {gift.candles_count}
          </div>
          {total > 0 && (
            <div className="text-[11px] text-amber-200/70">
              #{rank} из {total} в рейтинге{badge ? ` · ${badge}` : ""}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onRankDown}
          aria-label="Ниже в рейтинге"
          title="Ниже в рейтинге"
          className={iconBtn}
        >
          ‹
        </button>
        <button
          type="button"
          onClick={onRankUp}
          aria-label="Выше в рейтинге"
          title="Выше в рейтинге"
          className={iconBtn}
        >
          ›
        </button>
        <button type="button" onClick={onClose} aria-label="Закрыть" className={iconBtn}>
          ✕
        </button>
      </div>

      {isPlaying && (
        <div className="mt-2.5 flex gap-[3px]" aria-hidden="true">
          {Array.from({ length: 16 }).map((_, i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full ${playStep === i ? "bg-amber-300" : "bg-white/10"}`}
            />
          ))}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onPlay}
          className="flex-1 py-2.5 rounded-xl bg-white/8 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-100 text-sm"
        >
          {isPlaying ? "■ Стоп" : "▶ Мелодия"}
        </button>
        <button
          type="button"
          onClick={onCandle}
          disabled={isOwn || isLit || candlesLeft === 0}
          className="flex-1 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 disabled:bg-amber-300/30 disabled:text-amber-100 text-slate-950 text-sm font-semibold"
        >
          {isOwn
            ? "Ваш шар"
            : isLit
            ? "Свеча горит сегодня"
            : candlesLeft === 0
            ? "Свечи до полуночи"
            : candlesLeft != null
            ? `Зажечь свечу · ${candlesLeft}`
            : "Зажечь свечу"}
        </button>
        {!gift.offline && onShare && (
          <button type="button" onClick={onShare} aria-label="Поделиться" title="Поделиться" className={iconBtn + " h-auto w-11 flex items-center justify-center"}>
            <ShareIcon />
          </button>
        )}
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label="Ещё"
          aria-expanded={expanded}
          className={iconBtn + " h-auto w-11"}
        >
          ⋯
        </button>
      </div>

      {expanded && (
        <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-xs">
          <button type="button" onClick={onInspect} className="py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200">
            Рассмотреть шар
          </button>
          {isOwn && !gift.offline && onEdit && (
            <button type="button" onClick={onEdit} className="py-2 rounded-xl bg-amber-300/15 hover:bg-amber-300/25 text-amber-100">
              ✏️ Переделать шар
            </button>
          )}
          <button type="button" onClick={onNft} className="py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200">
            Паспорт и 3D-капсула
          </button>
          <button
            type="button"
            onClick={onToggleLoop}
            className={`py-2 rounded-xl ${isLooping ? "bg-amber-300/20 text-amber-200" : "bg-white/5 text-slate-200"} hover:bg-white/10`}
          >
            Повтор мелодии: {isLooping ? "вкл" : "выкл"}
          </button>
          {!gift.offline && (
            <button
              type="button"
              onClick={onReport}
              disabled={isReported}
              className="py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 disabled:opacity-50"
            >
              {isReported ? "Жалоба отправлена" : "Пожаловаться"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 6. MAIN 3D WORLD TREE SCENE (CRYSTAL ORBS + TRUE 3D SNOW & CHRISTMAS SANCTUARY)
// ============================================================================
export default function App() {
  const mountRef = useRef(null);
  const fgSnowCanvasRef = useRef(null);
  const giftsMapRef = useRef(new Map());
  const selectedGiftRef = useRef(null);

  const glassGlobeMeshRef = useRef(null);
  const pedestalBaseMeshRef = useRef(null);
  const pedestalRimMeshRef = useRef(null);
  const topCrownCapMeshRef = useRef(null);
  const globalVoxelsMeshRef = useRef(null);
  const globeInstanceToSeqRef = useRef([]);

  const candleFlameMeshRef = useRef(null);
  const candleHaloMeshRef = useRef(null);
  const orbHaloPointsRef = useRef(null);
  const orbHaloMatRef = useRef(null);
  const activeCandlesMetaRef = useRef([]);
  const selectionRingRef = useRef(null);
  const spawnOwlRef = useRef(null);

  const scrollTargetRef = useRef(9.5);
  // Рождественская погода и управление снегопадом (v15.1 Mobile-First)
  const [weatherPresetId, setWeatherPresetId] = useState("christmas_night");
  const [snowDensityMultiplier, setSnowDensityMultiplier] = useState(LOOK_NEW ? 0.35 : 0.7);
  // В новом облике крупные «боке»-хлопья поверх экрана выключены: они спорят с елью.
  const [isForegroundSnowOn, setIsForegroundSnowOn] = useState(!LOOK_NEW);
  const [isHearthSoundOn, setIsHearthSoundOn] = useState(false);
  // Голос Деда Мороза: включён по умолчанию, звучит только у подножия ёлки и после первого клика
  const [isVoiceOn, setIsVoiceOn] = useState(() => getDedMorozVoice().isEnabled());
  useEffect(() => {
    const voice = getDedMorozVoice();
    const unsub = voice.subscribe(setIsVoiceOn);
    const unlock = () => voice.unlock();
    window.addEventListener("pointerdown", unlock, { once: true, capture: true });
    window.addEventListener("keydown", unlock, { once: true, capture: true });
    window.addEventListener("touchstart", unlock, { once: true, capture: true });
    return () => {
      unsub();
      window.removeEventListener("pointerdown", unlock, { capture: true });
      window.removeEventListener("keydown", unlock, { capture: true });
      window.removeEventListener("touchstart", unlock, { capture: true });
    };
  }, []);
  const toggleVoice = () => {
    const voice = getDedMorozVoice();
    voice.unlock();
    voice.setEnabled(!voice.isEnabled());
  };
  const [isWeatherDrawerOpen, setIsWeatherDrawerOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileCardExpanded, setIsMobileCardExpanded] = useState(false);

  const weatherPresetRef = useRef(CHRISTMAS_ATMOSPHERE_PRESETS[0]);
  // Новый облик: время суток и погода
  const [timeOfDay, setTimeOfDay] = useState("night");
  const [newWeatherId, setNewWeatherId] = useState("clear_night");
  const atmosphereRef = useRef(null);
  const timeOfDayRef = useRef("night");
  const newWeatherRef = useRef(WEATHER_PRESETS[0]);
  const cameraFocusRef = useRef(null);
  const memoryTierRef = useRef(null);
  const memorialsRef = useRef([]);
  const openMemoryRef = useRef(null);
  const snowDensityRef = useRef(LOOK_NEW ? 0.35 : 0.7);

  const [selectedGift, setSelectedGift] = useState(null);
  const [isInspectModalOpen, setIsInspectModalOpen] = useState(false);
  const [nftModalState, setNftModalState] = useState({
    isOpen: false,
    gift: null,
    recipientCity: null,
  });

  const [currentTier, setCurrentTier] = useState(0);
  const [totalLoaded, setTotalLoaded] = useState(0);
  const [totalVoxelsOnTree, setTotalVoxelsOnTree] = useState(0);
  const [litGiftIds, setLitGiftIds] = useState(() => loadLitGiftIds());
  // Свечи дня: запас на сутки (пополняется в полночь по Москве) и лидеры дня.
  const [candleQuota, setCandleQuota] = useState({ limit: 3, remaining: null, resetsAt: null });
  const [candleLeaders, setCandleLeaders] = useState({ today: [], yesterday_winner: null });
  const [audioPlaybackState, setAudioPlaybackState] = useState({
    playingId: null,
    step: null,
    isPlaying: false,
    isLooping: false,
  });

  const [isWorkshopOpen, setIsWorkshopOpen] = useState(false);
  // Мастерская монтируется при первом открытии и дальше живёт (черновик шара не теряется)
  const [workshopMounted, setWorkshopMounted] = useState(false);
  useEffect(() => {
    if (isWorkshopOpen) setWorkshopMounted(true);
  }, [isWorkshopOpen]);
  useEffect(() => {
    prefetchWorkshop();
  }, []);
  // Обе гирлянды горят всегда (выбор гирлянды из меню убран)
  const [garlandMode, setGarlandMode] = useState("both");
  const garlandModeRef = useRef(garlandMode);
  useEffect(() => {
    garlandModeRef.current = garlandMode;
    firApiRef.current?.setGarlandMode?.(garlandMode);
  }, [garlandMode]);
  const [isRingModalOpen, setIsRingModalOpen] = useState(false);
  const [myHungGift, setMyHungGift] = useState(null);
  const [owlBanner, setOwlBanner] = useState(null);
  const owlBannerTimeoutRef = useRef(null);
  const [countdownText, setCountdownText] = useState("");
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [myUserId, setMyUserId] = useState(null);
  const [serverUnlockAtMs, setServerUnlockAtMs] = useState(null);
  // Разница «часы сервера − часы устройства»: у многих телефонов время сбито на минуты.
  const [clockOffsetMs, setClockOffsetMs] = useState(0);

  // --- праздник: адвент, карта, ачивки ---
  const [adventOpened, setAdventOpened] = useState(() => loadAdventOpened());
  const [isAdventOpen, setIsAdventOpen] = useState(false);
  const [isAchOpen, setIsAchOpen] = useState(false);
  const [achievements, setAchievements] = useState(null);
  const [myCity, setMyCity] = useState("");
  const adventDay = adventToday(Date.now() + clockOffsetMs);
  const advent = useMemo(() => adventUnlockedItems(adventOpened, adventDay), [adventOpened, adventDay]);
  const adventBadge = adventDay >= 1 && adventDay <= 31 && !adventOpened.has(adventDay);
  const [midnightShow, setMidnightShow] = useState(null);
  const [telegramStatus, setTelegramStatus] = useState(null);
  const [isTelegramOpen, setIsTelegramOpen] = useState(false);
  const [maxStatus, setMaxStatus] = useState(null);
  const telegramLinked = Boolean(telegramStatus?.linked || maxStatus?.linked);
  const refreshTelegram = useCallback(() => {
    apiFetchTelegramStatus()
      .then(setTelegramStatus)
      .catch(() => setTelegramStatus({ enabled: false, linked: false }));
    apiFetchMaxStatus()
      .then(setMaxStatus)
      .catch(() => setMaxStatus({ enabled: false, linked: false }));
  }, []);
  useEffect(() => {
    refreshTelegram();
  }, [refreshTelegram]);
  const handleTelegram = () => {
    refreshTelegram();
    setIsTelegramOpen(true);
  };
  // Скрытая репетиция полуночи для проверки: /?rehearsal=1
  useEffect(() => {
    if (typeof window === "undefined" || !new URLSearchParams(window.location.search).has("rehearsal")) return undefined;
    const t = window.setTimeout(() => {
      zoomTargetRef.current = ZOOM_MAX;
      setMidnightShow({ mode: "rehearsal", key: Date.now() });
    }, 6000);
    return () => window.clearTimeout(t);
  }, []);

  const startMidnightShow = useCallback((mode) => {
    musicBoxSynth.init();
    // отходим от Ёлки, чтобы небо с салютом было в кадре
    zoomTargetRef.current = ZOOM_MAX;
    setMidnightShow({ mode, key: Date.now() });
  }, []);
  const [reportedGiftIds, setReportedGiftIds] = useState(() => new Set());
  // Свои шары (с сервера): у них нельзя зажечь свечу, и по ним считаем лимит.
  const [myGiftIds, setMyGiftIds] = useState(() => new Set());
  const [maxGifts, setMaxGifts] = useState(3);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const zoomTargetRef = useRef(1);
  const firApiRef = useRef(null);
  const fireworksRef = useRef(null);
  const lastHangersRef = useRef([]);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState(() => {
    try {
      return !localStorage.getItem(WELCOME_SEEN_KEY);
    } catch {
      return false;
    }
  });

  const showToast = useCallback((text, tone = "info") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ text, tone, id: Date.now() });
    toastTimerRef.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const closeWelcome = useCallback(() => {
    setIsWelcomeOpen(false);
    try {
      localStorage.setItem(WELCOME_SEEN_KEY, "1");
    } catch {
      /* хранилище недоступно */
    }
  }, []);

  const activeWeatherPreset = useMemo(
    () =>
      CHRISTMAS_ATMOSPHERE_PRESETS.find((p) => p.id === weatherPresetId) ||
      CHRISTMAS_ATMOSPHERE_PRESETS[0],
    [weatherPresetId]
  );

  useEffect(() => {
    if (LOOK_NEW) return;
    weatherPresetRef.current = activeWeatherPreset;
  }, [activeWeatherPreset]);

  // Новый облик: погода задаёт снег/ветер и время суток; время можно менять отдельно
  useEffect(() => {
    if (!LOOK_NEW) return;
    const w = ALL_WEATHER.find((p) => p.id === newWeatherId) || WEATHER_PRESETS[0];
    newWeatherRef.current = w;
    weatherPresetRef.current = {
      ...CHRISTMAS_ATMOSPHERE_PRESETS[0],
      windSpeed: w.windSpeed,
      fallSpeed: w.fallSpeed,
      diamondSparkle: w.diamondSparkle,
    };
    snowDensityRef.current = w.snow;
    setSnowDensityMultiplier(w.snow);
    atmosphereRef.current?.set(timeOfDayRef.current, w);
  }, [newWeatherId]);

  useEffect(() => {
    if (!LOOK_NEW) return;
    timeOfDayRef.current = timeOfDay;
    atmosphereRef.current?.set(timeOfDay, newWeatherRef.current);
  }, [timeOfDay]);

  useEffect(() => {
    snowDensityRef.current = snowDensityMultiplier;
  }, [snowDensityMultiplier]);

  useEffect(() => {
    selectedGiftRef.current = selectedGift;
  }, [selectedGift]);

  // Новый облик: камера облетает Ёлку к выбранному шару и чуть приближается.
  // Первый автоматический выбор при загрузке пропускаем — сцена открывается общим планом.
  // По ссылке /g/<id> (или /?gift=<id>) — наоборот, сразу летим к нужному шару.
  const skipFirstFocusRef = useRef(!deepLinkGiftId());
  const focusKey = selectedGift
    ? `${selectedGift.id}:${selectedGift.coordinates?.sequence_number}`
    : "";
  useEffect(() => {
    if (!LOOK_NEW) return;
    if (!selectedGift) {
      cameraFocusRef.current = null;
      zoomTargetRef.current = 1;
      return;
    }
    if (skipFirstFocusRef.current) {
      skipFirstFocusRef.current = false;
      return;
    }
    const { branch_angle_rad, radius_offset, y_height } = selectedGift.coordinates;
    cameraFocusRef.current = {
      angle: branch_angle_rad,
      x: Math.cos(branch_angle_rad) * radius_offset,
      y: 60.0 - y_height + 0.2,
      z: Math.sin(branch_angle_rad) * radius_offset,
    };
    scrollTargetRef.current = Math.min(MAX_SCROLL_DEPTH, Math.max(0, y_height - 0.5));
    zoomTargetRef.current = 0.6;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  useEffect(() => {
    return musicBoxSynth.subscribe((st) => {
      setAudioPlaybackState(st);
    });
  }, []);

  useEffect(() => {
    return () => {
      musicBoxSynth.toggleCozyHearthAmbient(false);
    };
  }, []);

  // Передний 2D-параллакс холст рождественских снежинок (60 FPS, 100% видимость на любом экране)
  useEffect(() => {
    const canvas = fgSnowCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const MAX_FG_FLAKES = 180;
    const flakes = Array.from({ length: MAX_FG_FLAKES }, (_, i) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.4 + Math.random() * 3.6,
      vy: 0.65 + Math.random() * 1.45,
      vx: (Math.random() - 0.5) * 0.7,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.025,
      angle: Math.random() * Math.PI * 2,
      isStarFlake: i % 4 === 0,
      isGoldSparkle: i % 9 === 0,
    }));

    const renderSnowOverlay = () => {
      animId = requestAnimationFrame(renderSnowOverlay);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const density = snowDensityRef.current;
      if (!isForegroundSnowOn || density <= 0.02) return;

      const preset = weatherPresetRef.current;
      const activeCount = Math.min(
        MAX_FG_FLAKES,
        Math.floor(50 * density)
      );

      for (let i = 0; i < activeCount; i++) {
        const f = flakes[i];
        f.phase += 0.02;
        f.angle += f.spin;
        f.y += f.vy * preset.fallSpeed * (0.75 + density * 0.2);
        f.x +=
          (f.vx + Math.sin(f.phase) * 0.65) * preset.windSpeed;

        if (f.y > canvas.height + 12) {
          f.y = -10;
          f.x = Math.random() * canvas.width;
        }
        if (f.x > canvas.width + 12) f.x = -10;
        if (f.x < -12) f.x = canvas.width + 10;

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);

        if (f.isGoldSparkle) {
          const pulse = 0.45 + 0.5 * Math.sin(f.phase * 2.5);
          ctx.fillStyle = `rgba(253, 224, 71, ${pulse * 0.85})`;
          ctx.beginPath();
          ctx.arc(0, 0, f.r * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.isStarFlake && f.r > 2.6) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
          ctx.lineWidth = 1.25;
          for (let arm = 0; arm < 6; arm++) {
            const a = (arm * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * f.r * 1.9, Math.sin(a) * f.r * 1.9);
            ctx.stroke();
          }
        } else {
          const grad = ctx.createRadialGradient(0, 0, 0.2, 0, 0, f.r * 1.4);
          grad.addColorStop(0, "rgba(255, 255, 255, 0.92)");
          grad.addColorStop(0.6, "rgba(224, 242, 254, 0.55)");
          grad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, f.r * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };
    renderSnowOverlay();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [isForegroundSnowOn]);

  useEffect(() => {
    const updateTimer = () => {
      const diff = (serverUnlockAtMs ?? UNLOCK_TARGET_MS) - (Date.now() + clockOffsetMs);
      if (diff <= 0) {
        setCountdownText("Кольцо Чудес открыто!");
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);
      setCountdownText(
        `${days}д ${String(hours).padStart(2, "0")}ч ${String(mins).padStart(
          2,
          "0"
        )}м ${String(secs).padStart(2, "0")}с`
      );
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(id);
  }, [serverUnlockAtMs, clockOffsetMs]);

  // Настоящая полночь: если Ёлка открыта, за 10 секунд до обмена начинается шоу.
  useEffect(() => {
    const target = serverUnlockAtMs ?? UNLOCK_TARGET_MS;
    // куранты начинаются заранее: 12-й удар — ровно в полночь
    const msLeft = target - (Date.now() + clockOffsetMs) - (CHIMES_LEAD_S * 1000 + 500);
    if (msLeft < -5_000 || msLeft > 2 ** 31 - 1) return undefined;
    const t = window.setTimeout(() => {
      zoomTargetRef.current = ZOOM_MAX;
      setMidnightShow({ mode: "live", key: target });
    }, Math.max(0, msLeft));
    return () => window.clearTimeout(t);
  }, [serverUnlockAtMs, clockOffsetMs]);

  const syncInstancedMeshes = useCallback(() => {
    if (LOOK_NEW) {
      // Координаты меняем на месте: копии подарков в состоянии React делят
      // с картой один объект coordinates и сразу видят новую раскладку.
      const total = giftsMapRef.current.size;
      giftsMapRef.current.forEach((gift, seq) => {
        if (!gift?.coordinates) return;
        Object.assign(gift.coordinates, computeDisplaySlot(seq, total));
      });
    }
    const glassGlobeMesh = glassGlobeMeshRef.current;
    const pedestalMesh = pedestalBaseMeshRef.current;
    const rimMesh = pedestalRimMeshRef.current;
    const crownCapMesh = topCrownCapMeshRef.current;
    const voxelsMesh = globalVoxelsMeshRef.current;
    const flameMesh = candleFlameMeshRef.current;
    const haloMesh = candleHaloMeshRef.current;

    if (
      !glassGlobeMesh ||
      !pedestalMesh ||
      !rimMesh ||
      !crownCapMesh ||
      !voxelsMesh ||
      !flameMesh ||
      !haloMesh
    ) {
      return;
    }

    const dummy = new THREE.Object3D();
    const voxelDummy = new THREE.Object3D();
    const colorHelper = new THREE.Color();

    const instanceToSeq = [];
    const candleMeta = [];
    const orbHaloMeta = [];
    const hangers = [];
    let globeIdx = 0;
    let globalVoxelIdx = 0;

    const ORB = GIFT_ORB_SCALE;
    const miniVoxelSize = 0.092 * ORB;

    giftsMapRef.current.forEach((gift) => {
      if (globeIdx >= MAX_INSTANCES) return;

      const { sequence_number, branch_angle_rad, radius_offset, y_height } =
        gift.coordinates;
      const worldY = 60.0 - y_height;
      const worldX = Math.cos(branch_angle_rad) * radius_offset;
      const worldZ = Math.sin(branch_angle_rad) * radius_offset;
      const yaw = -branch_angle_rad + Math.PI * 0.5;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);

      dummy.position.set(worldX, worldY - 0.36 * ORB, worldZ);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(ORB, ORB, ORB);
      dummy.updateMatrix();
      pedestalMesh.setMatrixAt(globeIdx, dummy.matrix);

      const baseHex =
        BASE_MAT_COLOR_MAP[gift.snowglobe?.base_material] || "#5c2409";
      colorHelper.set(baseHex);
      pedestalMesh.setColorAt(globeIdx, colorHelper);

      dummy.position.set(worldX, worldY - 0.24 * ORB, worldZ);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(ORB, ORB, ORB);
      dummy.updateMatrix();
      rimMesh.setMatrixAt(globeIdx, dummy.matrix);

      dummy.position.set(worldX, worldY + 0.14 * ORB, worldZ);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(ORB, ORB, ORB);
      dummy.updateMatrix();
      glassGlobeMesh.setMatrixAt(globeIdx, dummy.matrix);
      colorHelper.set(gift.snowglobe?.glitter_color || "#e0f2fe");
      glassGlobeMesh.setColorAt(globeIdx, colorHelper);

      dummy.position.set(worldX, worldY + 0.76 * ORB, worldZ);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(ORB, ORB, ORB);
      dummy.updateMatrix();
      crownCapMesh.setMatrixAt(globeIdx, dummy.matrix);

      const voxelsList =
        gift.snowglobe?.voxels && gift.snowglobe.voxels.length > 0
          ? gift.snowglobe.voxels
          : VOXEL_BLUEPRINTS[0].blocks;

      for (let vIdx = 0; vIdx < voxelsList.length; vIdx++) {
        if (globalVoxelIdx >= MAX_TOTAL_TREE_VOXELS) break;
        const v = voxelsList[vIdx];

        const lx = (v.x - 3.5) * miniVoxelSize;
        const ly = -0.2 * ORB + v.y * miniVoxelSize;
        const lz = (v.z - 3.5) * miniVoxelSize;

        const rx = lx * cosY - lz * sinY;
        const rz = lx * sinY + lz * cosY;

        voxelDummy.position.set(worldX + rx, worldY + ly, worldZ + rz);
        voxelDummy.rotation.set(0, yaw, 0);
        voxelDummy.scale.set(
          miniVoxelSize * 0.95,
          miniVoxelSize * 0.95,
          miniVoxelSize * 0.95
        );
        voxelDummy.updateMatrix();

        voxelsMesh.setMatrixAt(globalVoxelIdx, voxelDummy.matrix);
        colorHelper.set(v.color || "#fbbf24");
        voxelsMesh.setColorAt(globalVoxelIdx, colorHelper);
        globalVoxelIdx++;
      }

      instanceToSeq.push(sequence_number);

      const cCount = gift.candles_count || 0;
      const baseScale =
        cCount > 0 ? Math.min(0.32 + cCount * 0.045, 0.78) : 0.0001;
      candleMeta.push({
        worldX,
        worldY: worldY + 0.98 * ORB,
        worldZ,
        baseScale: baseScale * ORB,
        phase: sequence_number * 1.37,
        hasCandle: cCount > 0,
      });

      hangers.push({ x: worldX, z: worldZ, topY: worldY + (LOOK_NEW ? 1.03 : 0.98) * ORB });

      orbHaloMeta.push({
        worldX,
        worldY: worldY + 0.14 * ORB,
        worldZ,
        color: gift.snowglobe?.glitter_color || "#fde047",
        size: (2.2 + Math.min(0.6, cCount * 0.05)) * ORB,
        phase: sequence_number * 0.61,
      });

      globeIdx++;
    });

    globeInstanceToSeqRef.current = instanceToSeq;
    lastHangersRef.current = hangers;
    if (firApiRef.current) firApiRef.current.setGiftHangers(hangers);

    glassGlobeMesh.count = globeIdx;
    pedestalMesh.count = globeIdx;
    rimMesh.count = globeIdx;
    crownCapMesh.count = globeIdx;
    voxelsMesh.count = globalVoxelIdx;
    flameMesh.count = globeIdx;
    haloMesh.count = globeIdx;

    glassGlobeMesh.instanceMatrix.needsUpdate = true;
    pedestalMesh.instanceMatrix.needsUpdate = true;
    rimMesh.instanceMatrix.needsUpdate = true;
    crownCapMesh.instanceMatrix.needsUpdate = true;
    voxelsMesh.instanceMatrix.needsUpdate = true;

    if (glassGlobeMesh.instanceColor)
      glassGlobeMesh.instanceColor.needsUpdate = true;
    if (pedestalMesh.instanceColor)
      pedestalMesh.instanceColor.needsUpdate = true;
    if (voxelsMesh.instanceColor) voxelsMesh.instanceColor.needsUpdate = true;

    for (const m of [
      glassGlobeMesh,
      pedestalMesh,
      rimMesh,
      crownCapMesh,
      voxelsMesh,
      flameMesh,
      haloMesh,
    ]) {
      m.frustumCulled = false;
      m.boundingSphere = null;
      m.boundingBox = null;
    }

    activeCandlesMetaRef.current = candleMeta;

    const orbHalosRef = orbHaloPointsRef.current;
    if (orbHalosRef) {
      const hPos = orbHalosRef.geometry.getAttribute("position");
      const hCol = orbHalosRef.geometry.getAttribute("aColor");
      const hSize = orbHalosRef.geometry.getAttribute("aSize");
      const hPhase = orbHalosRef.geometry.getAttribute("aPhase");
      const tmpHalo = new THREE.Color();
      orbHaloMeta.forEach((m, i) => {
        hPos.setXYZ(i, m.worldX, m.worldY, m.worldZ);
        tmpHalo.set(m.color);
        hCol.setXYZ(i, tmpHalo.r, tmpHalo.g, tmpHalo.b);
        hSize.setX(i, m.size);
        hPhase.setX(i, m.phase);
      });
      hPos.needsUpdate = true;
      hCol.needsUpdate = true;
      hSize.needsUpdate = true;
      hPhase.needsUpdate = true;
      orbHalosRef.geometry.setDrawRange(0, orbHaloMeta.length);
    }

    setTotalLoaded(globeIdx);
    setTotalVoxelsOnTree(globalVoxelIdx);
  }, []);

  // Загрузка витрины подарков из API (фолбэк на демо-данные при недоступности).
  // Размещён ПОСЛЕ syncInstancedMeshes: иначе deps-массив бьётся о TDZ.
  useEffect(() => {
    let cancelled = false;

    const loadShowcase = async () => {
      const [giftsRes, profileRes, ringRes] = await Promise.allSettled([
        apiFetchGifts(),
        apiFetchMyProfile(),
        apiFetchRingStatus(),
      ]);
      if (cancelled) return;

      if (ringRes.status === "fulfilled" && ringRes.value) {
        const serverNow = Date.parse(ringRes.value.server_time || "");
        const offset = Number.isNaN(serverNow) ? 0 : serverNow - Date.now();
        // Сдвиг меньше 2 с не трогаем — это просто задержка сети.
        if (Math.abs(offset) > 2000) setClockOffsetMs(offset);
        if (ringRes.value.unlocked) setServerUnlockAtMs(Date.now() + offset - 1);
        else if (ringRes.value.unlock_at) {
          const parsed = Date.parse(ringRes.value.unlock_at);
          if (!Number.isNaN(parsed)) setServerUnlockAtMs(parsed);
        }
      }
      if (profileRes.status === "fulfilled" && profileRes.value) {
        if (profileRes.value.user_id) setMyUserId(profileRes.value.user_id);
        if (Array.isArray(profileRes.value.gift_ids)) {
          setMyGiftIds(new Set(profileRes.value.gift_ids));
        }
        if (profileRes.value.max_gifts) setMaxGifts(profileRes.value.max_gifts);
        if (profileRes.value.city) setMyCity(profileRes.value.city);
      }

      const map = new Map();
      if (giftsRes.status === "fulfilled" && Array.isArray(giftsRes.value)) {
        giftsRes.value.forEach((dto) => {
          const node = giftNodeFromDTO(dto);
          map.set(node.coordinates.sequence_number, node);
        });
      } else {
        setIsOfflineMode(true);
        generateProceduralGifts(144).forEach((gift, idx) => map.set(idx, gift));
      }
      giftsMapRef.current = map;

      // Ссылка /?gift=<id> открывает конкретный шар (из «Поделиться» и 3D-открытки)
      const wantedId = deepLinkGiftId();
      let firstGift = map.get(0);
      if (wantedId) {
        for (const g of map.values()) {
          if (g.id === wantedId) {
            firstGift = g;
            break;
          }
        }
      }
      if (firstGift) setSelectedGift({ ...firstGift });
      syncInstancedMeshes();
    };

    loadShowcase();
    return () => {
      cancelled = true;
    };
  }, [syncInstancedMeshes]);

  // Живые события Ёлки: полёт Северной Совы после Двойного Рукопожатия
  useEffect(() => {
    const disconnect = connectTreeEvents((event, data) => {
      if (event === "CELESTIAL_OWL_FLIGHT") {
        spawnOwlRef.current?.(data);
      } else if (event === "greetings") {
        emitGreetings(data);
      } else if (event === "chat") {
        emitChat(data);
      }
    });
    return disconnect;
  }, []);

  useEffect(() => {
    const ring = selectionRingRef.current;
    if (!ring) return;
    if (LOOK_NEW) {
      // в новом облике выбранный шар выделяет камера (центрирует и приближает)
      ring.visible = false;
      return;
    }
    if (!selectedGift) {
      ring.visible = false;
      return;
    }
    const { branch_angle_rad, radius_offset, y_height } =
      selectedGift.coordinates;
    const worldY = 60.0 - y_height;
    const worldX = Math.cos(branch_angle_rad) * radius_offset;
    const worldZ = Math.sin(branch_angle_rad) * radius_offset;
    ring.position.set(worldX, worldY - 0.34 * GIFT_ORB_SCALE, worldZ);
    ring.scale.setScalar(GIFT_ORB_SCALE);
    ring.visible = true;
  }, [selectedGift]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#040914");
    scene.fog = new THREE.FogExp2("#050d1a", 0.011);

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / container.clientHeight,
      0.1,
      320
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    // Постобработка: мягкое сияние (bloom) для гирлянды, звезды, свечей и авроры
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    composer.setSize(container.clientWidth, container.clientHeight);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.35,
      0.45,
      0.85
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    const skyGeo = new THREE.SphereGeometry(210, 48, 32);
    const auroraUniforms = {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color("#040b1c") },
      uBottomColor: { value: new THREE.Color("#141e38") },
      uAuroraStrength: { value: 1.0 },
    };
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uTopColor;
        uniform vec3 uBottomColor;
        uniform float uAuroraStrength;
        varying vec2 vUv;
        void main() {
          vec3 col = mix(uBottomColor, uTopColor, smoothstep(0.0, 0.85, vUv.y));
          float wave1 = sin(vUv.x * 12.0 + uTime * 0.45) * 0.035;
          float wave2 = cos(vUv.x * 20.0 - uTime * 0.3) * 0.025;
          float band = smoothstep(0.42 + wave1, 0.58 + wave1, vUv.y) * (1.0 - smoothstep(0.62 + wave2, 0.82 + wave2, vUv.y));
          vec3 auroraCol = mix(vec3(0.06, 0.72, 0.51), vec3(0.55, 0.25, 0.92), sin(vUv.x * 6.28 + uTime * 0.2) * 0.5 + 0.5);
          col += auroraCol * band * 0.42 * uAuroraStrength;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      uniforms: auroraUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    const hemiLight = new THREE.HemisphereLight("#93c5fd", "#1e1b4b", 1.65);
    scene.add(hemiLight);
    const starPointLight = new THREE.PointLight("#fde047", 7.2, 72);
    starPointLight.position.set(0, 62.2, 0);
    scene.add(starPointLight);
    const dirLight = new THREE.DirectionalLight("#fef08a", 2.4);
    dirLight.position.set(28, 85, 34);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // ========================================================================
    // ВЕЛИЧЕСТВЕННАЯ ВСЕМИРНАЯ ЕЛЬ v15.0 (ПЫШНАЯ МНОГОСЛОЙНАЯ ХВОЯ И ШИШКИ)
    // ========================================================================
    const trunkGeo = new THREE.CylinderGeometry(0.45, 4.6, 120, 20);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: "#2c1608",
      roughness: 0.92,
    });
    const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
    trunkMesh.position.set(0, -16, 0);
    scene.add(trunkMesh);

    // 1. Внутреннее густое ядро из каскадных волнистых ярусов хвои со снежной кромкой
    // (крона достаёт до снежного поля, но не зарывается глубоко под землю)
    const CROWN_TIERS = 35;
    const coreCrownGroup = new THREE.Group();
    const crownMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.82,
      flatShading: true,
      vertexColors: true,
    });
    const forestPineMat = new THREE.MeshStandardMaterial({
      color: "#064e3b",
      roughness: 0.8,
      flatShading: true,
    });
    const tierSnowMat = new THREE.MeshStandardMaterial({
      color: "#e2e8f0",
      roughness: 0.52,
      flatShading: true,
    });

    for (let tier = 0; tier < CROWN_TIERS; tier++) {
      const yHeight = tier * 1.85;
      const worldY = 59.8 - yHeight;
      const baseR = getConeEnvelopeRadius(yHeight + 1.2) * 0.88;

      // Основной зубчатый колокол яруса (частые зубцы — рваная хвойная кромка)
      const coneG = new THREE.ConeGeometry(baseR, 3.2, 26, 3);
      const posAttr = coneG.attributes.position;
      for (let vi = 0; vi < posAttr.count; vi++) {
        const vx = posAttr.getX(vi);
        const vy = posAttr.getY(vi);
        const vz = posAttr.getZ(vi);
        if (vy < 0.2) {
          const angle = Math.atan2(vz, vx);
          const ruffle =
            1.0 +
            0.1 * Math.sin(angle * 13.0 + tier * 1.3) +
            0.05 * Math.sin(angle * 5.0 - tier * 0.7);
          posAttr.setX(vi, vx * ruffle);
          posAttr.setZ(vi, vz * ruffle);
          posAttr.setY(
            vi,
            vy + 0.16 * Math.cos(angle * 13.0) + 0.08 * Math.cos(angle * 5.0)
          );
        }
      }
      coneG.computeVertexNormals();

      // Градиент хвои: тень у верха яруса, сочная зелень и инеистая кромка внизу
      const colorArr = new Float32Array(posAttr.count * 3);
      const topTint = new THREE.Color(tier % 2 === 0 ? "#03251d" : "#053228");
      const edgeTint = new THREE.Color(tier % 2 === 0 ? "#0a6049" : "#0d7358");
      const frostTint = new THREE.Color("#bfe8dc");
      const gradColor = new THREE.Color();
      for (let vi = 0; vi < posAttr.count; vi++) {
        const vy = posAttr.getY(vi);
        const tTop = THREE.MathUtils.clamp((vy + 1.6) / 3.2, 0, 1);
        gradColor.lerpColors(edgeTint, topTint, tTop);
        if (vy < 0.2) gradColor.lerp(frostTint, 0.22);
        colorArr[vi * 3] = gradColor.r;
        colorArr[vi * 3 + 1] = gradColor.g;
        colorArr[vi * 3 + 2] = gradColor.b;
      }
      coneG.setAttribute("color", new THREE.BufferAttribute(colorArr, 3));

      const coneM = new THREE.Mesh(coneG, crownMat);
      coneM.position.set(0, worldY, 0);
      coneM.rotation.y = tier * 0.38;
      coneM.castShadow = true;
      coneM.receiveShadow = true;
      coreCrownGroup.add(coneM);

      // Снежная бахрома по краю яруса
      const snowSkirtG = new THREE.ConeGeometry(baseR * 0.96, 1.15, 22);
      const snowSkirtM = new THREE.Mesh(snowSkirtG, tierSnowMat);
      snowSkirtM.position.set(0, worldY - 0.55, 0);
      snowSkirtM.rotation.y = tier * 0.38 + 0.15;
      coreCrownGroup.add(snowSkirtM);
    }
    scene.add(coreCrownGroup);

    // 2. 1350 пушистых веерных еловых лап (5-лучевые кластеры вокруг каждого слота и между ними)
    const totalBoughs = 300;
    const SUB_FRONDS = 7;
    const totalSubFronds = totalBoughs * SUB_FRONDS;

    const boughGeo = new THREE.ConeGeometry(0.95, 2.85, 7);
    boughGeo.rotateX(Math.PI * 0.44);
    const boughMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.7,
      flatShading: true,
    });
    const boughInstanced = new THREE.InstancedMesh(
      boughGeo,
      boughMat,
      totalSubFronds
    );
    boughInstanced.castShadow = true;
    boughInstanced.receiveShadow = true;

    // Пухлые снежные подушки на лапах
    const snowCapGeo = new THREE.ConeGeometry(1.08, 1.55, 8);
    snowCapGeo.rotateX(Math.PI * 0.44);
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: "#f1f5f9",
      roughness: 0.45,
      metalness: 0.05,
      flatShading: true,
    });
    const snowCapInstanced = new THREE.InstancedMesh(
      snowCapGeo,
      snowCapMat,
      totalBoughs
    );

    // Настоящие лесные шишки под еловыми лапами
    const pineconesCount = 420;
    const pineconeGeo = new THREE.DodecahedronGeometry(0.24, 1);
    pineconeGeo.scale(0.82, 1.45, 0.82);
    const pineconeMat = new THREE.MeshStandardMaterial({
      color: "#5c2d16",
      roughness: 0.8,
      metalness: 0.1,
    });
    const pineconeInstanced = new THREE.InstancedMesh(
      pineconeGeo,
      pineconeMat,
      pineconesCount
    );

    const boughDummy = new THREE.Object3D();
    const boughColor = new THREE.Color();
    const sparkleTipArr = [];
    const pinePalette = ["#065f46", "#047857", "#064e3b", "#0f766e", "#059669"];
    let frondCursor = 0;

    for (let i = 0; i < totalBoughs; i++) {
      const coords = computeFibonacciSpiralSlot(i);
      const wy = 60.0 - coords.y_height;
      const r = Math.max(0.85, coords.radius_offset - 3.2);
      const baseAngle = coords.branch_angle_rad;

      // Веер из 7 густых хвойных побегов на каждой ветви
      const midF = (SUB_FRONDS - 1) / 2;
      for (let f = 0; f < SUB_FRONDS; f++) {
        const spread = (f - midF) * 0.105;
        const localAngle = baseAngle + spread;
        const reach = r + (f === midF ? 0.35 : f % 2 === 0 ? 0.12 : -0.15);
        const wx = Math.cos(localAngle) * reach;
        const wz = Math.sin(localAngle) * reach;
        const liftY = wy - 0.42 + (f === midF ? 0.08 : -0.06);

        boughDummy.position.set(wx, liftY, wz);
        boughDummy.lookAt(
          Math.cos(localAngle) * (reach + 5.5),
          liftY - 1.05,
          Math.sin(localAngle) * (reach + 5.5)
        );
        const scaleW = 0.85 + (i % 5) * 0.08 + (f === midF ? 0.25 : 0);
        boughDummy.scale.set(scaleW, 0.58, 0.85);
        boughDummy.updateMatrix();
        boughInstanced.setMatrixAt(frondCursor, boughDummy.matrix);

        boughColor.set(pinePalette[(i + f) % pinePalette.length]);
        boughInstanced.setColorAt(frondCursor, boughColor);
        frondCursor++;

        sparkleTipArr.push(
          Math.cos(localAngle) * (reach + 1.25),
          liftY - 0.18,
          Math.sin(localAngle) * (reach + 1.25)
        );
      }

      // Снежная шапка поверх центральной лапы
      boughDummy.position.set(
        Math.cos(baseAngle) * (r + 0.34),
        wy - 0.28,
        Math.sin(baseAngle) * (r + 0.34)
      );
      boughDummy.lookAt(
        Math.cos(baseAngle) * (r + 5.0),
        wy - 0.88,
        Math.sin(baseAngle) * (r + 5.0)
      );
      boughDummy.scale.set(1.05, 0.42, 1.08);
      boughDummy.updateMatrix();
      snowCapInstanced.setMatrixAt(i, boughDummy.matrix);
    }

    // Развешиваем 420 шишек на ветвях
    for (let p = 0; p < pineconesCount; p++) {
      const yH = (p * 0.18) % 72;
      const wy = 59.5 - yH;
      const envR = getConeEnvelopeRadius(yH) * 0.94;
      const ang = p * GOLDEN_ANGLE_RAD * 1.7;
      boughDummy.position.set(
        Math.cos(ang) * envR,
        wy - 0.58,
        Math.sin(ang) * envR
      );
      boughDummy.rotation.set(0.2, ang, 0.15);
      boughDummy.scale.setScalar(0.85 + (p % 3) * 0.2);
      boughDummy.updateMatrix();
      pineconeInstanced.setMatrixAt(p, boughDummy.matrix);
    }

    boughInstanced.instanceMatrix.needsUpdate = true;
    if (boughInstanced.instanceColor)
      boughInstanced.instanceColor.needsUpdate = true;
    snowCapInstanced.instanceMatrix.needsUpdate = true;
    pineconeInstanced.instanceMatrix.needsUpdate = true;

    scene.add(boughInstanced);
    scene.add(snowCapInstanced);
    scene.add(pineconeInstanced);

    // ========================================================================
    // МЕРЦАЮЩИЙ ИНЕЙ НА КОНЕЧКАХ ХВОИ (3D-ИСКРЫ С TWINKLE-ШЕЙДЕРОМ)
    // ========================================================================
    const sparklePosArr = [...sparkleTipArr];
    const EXTRA_CROWN_SPARKLES = 550;
    for (let i = 0; i < EXTRA_CROWN_SPARKLES; i++) {
      const yH = (i * 0.13) % 72;
      const envR = getConeEnvelopeRadius(yH) * (0.55 + Math.random() * 0.42);
      const ang = i * GOLDEN_ANGLE_RAD * 2.3;
      sparklePosArr.push(
        Math.cos(ang) * envR,
        59.6 - yH + Math.random() * 0.6,
        Math.sin(ang) * envR
      );
    }
    const sparkleCount = sparklePosArr.length / 3;
    const sparkleGeo = new THREE.BufferGeometry();
    sparkleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(sparklePosArr), 3)
    );
    const sparklePhase = new Float32Array(sparkleCount);
    const sparkleSize = new Float32Array(sparkleCount);
    for (let i = 0; i < sparkleCount; i++) {
      sparklePhase[i] = Math.random() * Math.PI * 2;
      sparkleSize[i] = 0.28 + Math.random() * 0.5;
    }
    sparkleGeo.setAttribute("aPhase", new THREE.BufferAttribute(sparklePhase, 1));
    sparkleGeo.setAttribute("aSize", new THREE.BufferAttribute(sparkleSize, 1));
    const sparkleMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        varying float vTwinkle;
        void main() {
          vTwinkle = 0.5 + 0.5 * sin(uTime * 2.1 + aPhase * 9.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (1100.0 / max(1.0, -mv.z)) * (0.55 + 0.9 * vTwinkle);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float vTwinkle;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          float core = smoothstep(0.5, 0.0, d);
          float rays = max(0.0, 1.0 - abs(uv.x) * 9.0) + max(0.0, 1.0 - abs(uv.y) * 9.0);
          float a = (core * core + rays * 0.35) * (0.25 + 0.75 * vTwinkle);
          vec3 col = mix(vec3(0.72, 0.9, 1.0), vec3(1.0, 0.96, 0.78), vTwinkle);
          gl_FragColor = vec4(col, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const frostSparkles = new THREE.Points(sparkleGeo, sparkleMat);
    frostSparkles.frustumCulled = false;
    scene.add(frostSparkles);

    // ========================================================================
    // ПРАЗДНИЧНЫЕ ДЕТАЛИ: СТЕКЛЯННЫЕ ШАРЫ, СОСУЛЬКИ, КАЛИНА И СУГРОБКИ
    // ========================================================================
    const decorGroup = new THREE.Group();
    scene.add(decorGroup);

    // 140 аккуратных игрушек — фон для подарков, не конкурент им
    const ORNAMENT_COUNT = 140;
    const ornamentGeo = new THREE.SphereGeometry(0.18, 12, 10);
    const ornamentMat = new THREE.MeshStandardMaterial({
      metalness: 0.55,
      roughness: 0.18,
    });
    const ornamentInstanced = new THREE.InstancedMesh(
      ornamentGeo,
      ornamentMat,
      ORNAMENT_COUNT
    );
    ornamentInstanced.castShadow = true;
    const ornamentPalette = [
      "#e11d48",
      "#fbbf24",
      "#38bdf8",
      "#f8fafc",
      "#a855f7",
      "#34d399",
    ];
    const ornamentColor = new THREE.Color();
    for (let i = 0; i < ORNAMENT_COUNT; i++) {
      const coords = computeFibonacciSpiralSlot(i + 3);
      const wy = 60.0 - coords.y_height;
      const r = Math.max(0.8, coords.radius_offset - 0.55);
      const ang = coords.branch_angle_rad + 0.35;      boughDummy.position.set(
        Math.cos(ang) * r,
        wy - 0.5,
        Math.sin(ang) * r
      );
      boughDummy.rotation.set(0, 0, 0);
      boughDummy.scale.setScalar(0.85 + (i % 4) * 0.12);
      boughDummy.updateMatrix();
      ornamentInstanced.setMatrixAt(i, boughDummy.matrix);
      ornamentColor.set(ornamentPalette[i % ornamentPalette.length]);
      ornamentInstanced.setColorAt(i, ornamentColor);
    }
    ornamentInstanced.instanceMatrix.needsUpdate = true;
    if (ornamentInstanced.instanceColor)
      ornamentInstanced.instanceColor.needsUpdate = true;
    decorGroup.add(ornamentInstanced);

    // 264 ледяных сосулек под снежными карнизами ярусов
    const ICICLE_COUNT = 210;
    const icicleGeo = new THREE.ConeGeometry(0.06, 0.55, 6);
    icicleGeo.rotateX(Math.PI);
    const icicleMat = new THREE.MeshStandardMaterial({
      color: "#dbeafe",
      transparent: true,
      opacity: 0.62,
      roughness: 0.08,
      metalness: 0.1,
      emissive: "#7dd3fc",
      emissiveIntensity: 0.14,
    });
    const icicleInstanced = new THREE.InstancedMesh(
      icicleGeo,
      icicleMat,
      ICICLE_COUNT
    );
    let icicleIdx = 0;
    for (let tier = 0; tier < CROWN_TIERS; tier++) {
      const yHeight = tier * 1.85;
      const worldY = 59.8 - yHeight;
      const baseR = getConeEnvelopeRadius(yHeight + 1.2) * 0.88;
      for (let k = 0; k < 6; k++) {
        const ang = tier * 0.38 + k * 1.05 + (k % 2) * 0.2;
        const rr = baseR * (0.82 + (k % 3) * 0.06);
        boughDummy.position.set(
          Math.cos(ang) * rr,
          worldY - 1.32,
          Math.sin(ang) * rr
        );
        boughDummy.rotation.set(0, 0, k % 2 ? 0.06 : -0.05);
        boughDummy.scale.setScalar(0.7 + (k % 3) * 0.3);
        boughDummy.updateMatrix();
        icicleInstanced.setMatrixAt(icicleIdx, boughDummy.matrix);
        icicleIdx++;
      }
    }
    icicleInstanced.instanceMatrix.needsUpdate = true;
    decorGroup.add(icicleInstanced);

    // 300 ягод калины — красные кисти на ветвях
    const BERRY_COUNT = 300;
    const berryGeo = new THREE.SphereGeometry(0.085, 8, 6);
    const berryMat = new THREE.MeshStandardMaterial({
      color: "#dc2626",
      roughness: 0.35,
      emissive: "#7f1d1d",
      emissiveIntensity: 0.35,
    });
    const berryInstanced = new THREE.InstancedMesh(
      berryGeo,
      berryMat,
      BERRY_COUNT
    );
    for (let i = 0; i < BERRY_COUNT; i++) {
      const cluster = Math.floor(i / 5);
      const coords = computeFibonacciSpiralSlot(cluster * 3 + 1);
      const wy = 60.0 - coords.y_height;
      const r = Math.max(0.7, coords.radius_offset - 1.1);
      const ang = coords.branch_angle_rad + (i % 5) * 0.09;
      const jx = ((i * 37) % 17) / 17 - 0.5;
      const jy = ((i * 53) % 11) / 11 - 0.5;
      const jz = ((i * 29) % 19) / 19 - 0.5;
      boughDummy.position.set(
        Math.cos(ang) * r + jx * 0.22,
        wy - 0.3 + jy * 0.12,
        Math.sin(ang) * r + jz * 0.22
      );
      boughDummy.rotation.set(0, 0, 0);
      boughDummy.scale.setScalar(0.8 + (i % 3) * 0.18);
      boughDummy.updateMatrix();
      berryInstanced.setMatrixAt(i, boughDummy.matrix);
    }
    berryInstanced.instanceMatrix.needsUpdate = true;
    decorGroup.add(berryInstanced);

    // 240 мягких сугробков на лапах
    const PUFF_COUNT = 240;
    const puffGeo = new THREE.SphereGeometry(0.3, 10, 8);
    puffGeo.scale(1.15, 0.5, 1.15);
    const puffMat = new THREE.MeshStandardMaterial({
      color: "#f8fafc",
      roughness: 0.55,
      flatShading: true,
    });
    const puffInstanced = new THREE.InstancedMesh(
      puffGeo,
      puffMat,
      PUFF_COUNT
    );
    for (let i = 0; i < PUFF_COUNT; i++) {
      const cluster = Math.floor(i / 2);
      const coords = computeFibonacciSpiralSlot(cluster * 2 + 4);
      const wy = 60.0 - coords.y_height;
      const r = Math.max(0.7, coords.radius_offset - 1.4);
      const ang = coords.branch_angle_rad + (i % 2) * 0.25;
      boughDummy.position.set(
        Math.cos(ang) * r,
        wy - 0.1 + (i % 2) * 0.1,
        Math.sin(ang) * r
      );
      boughDummy.rotation.set(0, ang, 0);
      boughDummy.scale.setScalar(0.75 + (i % 4) * 0.14);
      boughDummy.updateMatrix();
      puffInstanced.setMatrixAt(i, boughDummy.matrix);
    }
    puffInstanced.instanceMatrix.needsUpdate = true;
    decorGroup.add(puffInstanced);

    // ========================================================================
    // РОЖДЕСТВЕНСКАЯ ТЁПЛАЯ ГИРЛЯНДА (360 СВЕТЯЩИХСЯ ОГОНЬКОВ ПО СПИРАЛИ)
    // ========================================================================
    const GARLAND_BULBS = 360;
    const bulbGeo = new THREE.SphereGeometry(0.21, 10, 10);
    const bulbMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const garlandInstanced = new THREE.InstancedMesh(
      bulbGeo,
      bulbMat,
      GARLAND_BULBS
    );
    const garlandPalette = [
      new THREE.Color("#fbbf24"), // Тёплое рождественское золото
      new THREE.Color("#ef4444"), // Праздничный рубин
      new THREE.Color("#10b981"), // Изумрудная хвоя
      new THREE.Color("#fef08a"), // Сливочный огонёк
      new THREE.Color("#38bdf8"), // Морозный лазурит
    ];
    const bulbDummy = new THREE.Object3D();
    const bulbMeta = [];
    for (let i = 0; i < GARLAND_BULBS; i++) {
      const yH = i * 0.19;
      const worldY = 60.2 - yH;
      const envR = getConeEnvelopeRadius(yH) * 1.02;
      const angle = i * 0.42;
      const wx = Math.cos(angle) * envR;
      const wz = Math.sin(angle) * envR;
      bulbDummy.position.set(wx, worldY, wz);
      bulbDummy.scale.setScalar(1);
      bulbDummy.updateMatrix();
      garlandInstanced.setMatrixAt(i, bulbDummy.matrix);
      garlandInstanced.setColorAt(i, garlandPalette[i % garlandPalette.length]);
      bulbMeta.push({ wx, worldY, wz, phase: i * 0.65 });
    }
    garlandInstanced.instanceMatrix.needsUpdate = true;
    if (garlandInstanced.instanceColor)
      garlandInstanced.instanceColor.needsUpdate = true;
    scene.add(garlandInstanced);

    // Мягкие ореолы вокруг лампочек с «бегущей» по ёлке волной мерцания
    const haloGeo = new THREE.BufferGeometry();
    const haloPos = new Float32Array(GARLAND_BULBS * 3);
    const haloPhase = new Float32Array(GARLAND_BULBS);
    const haloWave = new Float32Array(GARLAND_BULBS);
    for (let i = 0; i < GARLAND_BULBS; i++) {
      const bm = bulbMeta[i];
      haloPos[i * 3] = bm.wx;
      haloPos[i * 3 + 1] = bm.worldY;
      haloPos[i * 3 + 2] = bm.wz;
      haloPhase[i] = bm.phase;
      haloWave[i] = i * 0.19;
    }
    haloGeo.setAttribute("position", new THREE.BufferAttribute(haloPos, 3));
    haloGeo.setAttribute("aPhase", new THREE.BufferAttribute(haloPhase, 1));
    haloGeo.setAttribute("aWave", new THREE.BufferAttribute(haloWave, 1));
    const garlandHaloMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uGlow: { value: createRadialGlowTexture() },
      },
      vertexShader: `
        attribute float aPhase;
        attribute float aWave;
        uniform float uTime;
        varying float vGlow;
        void main() {
          float run = 0.5 + 0.5 * sin(uTime * 1.6 - aWave * 0.5);
          float twinkle = 0.5 + 0.5 * sin(uTime * 3.4 + aPhase);
          vGlow = 0.35 + 0.65 * run * (0.6 + 0.4 * twinkle);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = 1.25 * (1100.0 / max(1.0, -mv.z)) * (0.7 + 0.5 * vGlow);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uGlow;
        varying float vGlow;
        void main() {
          vec4 tex = texture2D(uGlow, gl_PointCoord);
          gl_FragColor = vec4(tex.rgb, tex.a * vGlow * 0.55);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const garlandHalos = new THREE.Points(haloGeo, garlandHaloMat);
    garlandHalos.frustumCulled = false;
    scene.add(garlandHalos);

    // ========================================================================
    // ЗАСНЕЖЕННАЯ РОЖДЕСТВЕНСКАЯ ПОЛЯНА И ВИКТОРИАНСКИЕ ФОНАРИ У ПОДНОЖИЯ
    // ========================================================================
    const clearingGroup = new THREE.Group();
    const groundY = -4.0;
    const snowFieldGeo = new THREE.CylinderGeometry(42, 46, 2.6, 36);
    const snowFieldMat = new THREE.MeshStandardMaterial({
      color: "#f1f5f9",
      roughness: 0.65,
      metalness: 0.08,
    });
    const snowFieldMesh = new THREE.Mesh(snowFieldGeo, snowFieldMat);
    snowFieldMesh.position.set(0, groundY, 0);
    snowFieldMesh.receiveShadow = true;
    clearingGroup.add(snowFieldMesh);

    // 4 старинных рождественских фонаря с тёплым светом и подарки в сугробах
    for (let lIdx = 0; lIdx < 4; lIdx++) {
      const lAngle = (lIdx * Math.PI) / 2 + Math.PI / 4;
      const lRadius = 21.5;
      const lx = Math.cos(lAngle) * lRadius;
      const lz = Math.sin(lAngle) * lRadius;

      const postMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.24, 5.5, 10),
        new THREE.MeshStandardMaterial({
          color: "#1e293b",
          metalness: 0.7,
          roughness: 0.3,
        })
      );
      postMesh.position.set(lx, groundY + 3.8, lz);
      clearingGroup.add(postMesh);

      const lanternGlass = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 1),
        new THREE.MeshBasicMaterial({ color: "#fde047", fog: false })
      );
      lanternGlass.position.set(lx, groundY + 6.7, lz);
      clearingGroup.add(lanternGlass);

      const lanternLight = new THREE.PointLight("#fb923c", 3.2, 24);
      lanternLight.position.set(lx, groundY + 6.5, lz);
      clearingGroup.add(lanternLight);
    }

    // Окружающий сказочный рождественский лес (36 заснеженных елей вокруг поляны)
    for (let tIdx = 0; tIdx < 36; tIdx++) {
      const tAngle = (tIdx / 36) * Math.PI * 2 + (tIdx % 2) * 0.08;
      const tDist = 29.0 + (tIdx % 5) * 4.2;
      const tx = Math.cos(tAngle) * tDist;
      const tz = Math.sin(tAngle) * tDist;
      const treeScale = 0.85 + (tIdx % 4) * 0.32;

      for (let layer = 0; layer < 3; layer++) {
        const coneR = (3.2 - layer * 0.75) * treeScale;
        const coneH = (5.2 - layer * 0.8) * treeScale;
        const treeLayer = new THREE.Mesh(
          new THREE.ConeGeometry(coneR, coneH, 9),
          layer === 2 ? snowCapMat : forestPineMat
        );
        treeLayer.position.set(
          tx,
          groundY + 2.5 + layer * 2.8 * treeScale,
          tz
        );
        treeLayer.rotation.y = tIdx + layer;
        treeLayer.userData.oldForest = true;
        clearingGroup.add(treeLayer);
      }
    }
    scene.add(clearingGroup);

    // ========================================================================
    // НАСТОЯЩИЙ ТРЁХМЕРНЫЙ СНЕГОПАД (2 СЛОЯ В THREE.JS С FOG: FALSE)
    // ========================================================================
    // Слой A: 700 объёмных 3D-кристаллов снега (InstancedMesh), кружащихся прямо вокруг камеры
    const SNOW_3D_COUNT = 700;
    const snowCrystalGeo = new THREE.OctahedronGeometry(0.17, 0);
    const snowCrystalMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.92,
      fog: false,
    });
    const snowCrystalInstanced = new THREE.InstancedMesh(
      snowCrystalGeo,
      snowCrystalMat,
      SNOW_3D_COUNT
    );
    snowCrystalInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const snow3DData = [];
    const snowCrystalColor = new THREE.Color();
    for (let i = 0; i < SNOW_3D_COUNT; i++) {
      const radius = 2.5 + Math.random() * 28.0;
      const angle = Math.random() * Math.PI * 2;
      const yOffset = (Math.random() - 0.5) * 34.0;
      const speedY = 1.6 + Math.random() * 2.4;
      const scale = 0.45 + Math.random() * 0.95;
      snow3DData.push({
        radius,
        angle,
        yOffset,
        speedY,
        scale,
        phase: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 2.5,
      });
      snowCrystalColor.set(
        i % 7 === 0 ? "#fde047" : i % 5 === 0 ? "#bae6fd" : "#ffffff"
      );
      snowCrystalInstanced.setColorAt(i, snowCrystalColor);
    }
    if (snowCrystalInstanced.instanceColor)
      snowCrystalInstanced.instanceColor.needsUpdate = true;
    scene.add(snowCrystalInstanced);

    // Слой B: 1300 крупных пушистых снежинок с текстурой боке (THREE.Points, fog: false)
    const SNOW_PARTICLES_COUNT = 1300;
    const snowPositions = new Float32Array(SNOW_PARTICLES_COUNT * 3);
    const snowVel = [];
    for (let i = 0; i < SNOW_PARTICLES_COUNT; i++) {
      const r = 1.8 + Math.random() * 34.0;
      const theta = Math.random() * Math.PI * 2;
      snowPositions[i * 3] = Math.cos(theta) * r;
      snowPositions[i * 3 + 1] = Math.random() * 90.0 - 15.0;
      snowPositions[i * 3 + 2] = Math.sin(theta) * r;
      snowVel.push({
        vy: 1.5 + Math.random() * 2.4,
        swirl: (Math.random() - 0.5) * 0.8,
        phase: Math.random() * Math.PI * 2,
      });
    }
    const snowBufferGeo = new THREE.BufferGeometry();
    snowBufferGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(snowPositions, 3)
    );
    const flakeTexture = createSnowflakeBokehTexture();
    const snowPointsMat = new THREE.PointsMaterial({
      size: 1.35,
      map: flakeTexture,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: false,
    });
    const snowPointsSystem = new THREE.Points(snowBufferGeo, snowPointsMat);
    scene.add(snowPointsSystem);

    const pedestalGeo = new THREE.CylinderGeometry(0.48, 0.56, 0.24, 20);
    const pedestalMat = new THREE.MeshStandardMaterial({
      roughness: 0.4,
      metalness: 0.35,
    });
    const pedestalInstanced = new THREE.InstancedMesh(
      pedestalGeo,
      pedestalMat,
      MAX_INSTANCES
    );
    pedestalInstanced.castShadow = true;
    pedestalInstanced.receiveShadow = true;
    pedestalInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(pedestalInstanced);
    pedestalBaseMeshRef.current = pedestalInstanced;

    const rimGeo = new THREE.TorusGeometry(0.49, 0.03, 10, 24);
    const rimMat = new THREE.MeshStandardMaterial({
      color: "#fbbf24",
      metalness: 0.85,
      roughness: 0.2,
    });
    const rimInstanced = new THREE.InstancedMesh(rimGeo, rimMat, MAX_INSTANCES);
    rimInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(rimInstanced);
    pedestalRimMeshRef.current = rimInstanced;

    const crownCapGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.1, 14);
    const crownCapInstanced = new THREE.InstancedMesh(
      crownCapGeo,
      rimMat,
      MAX_INSTANCES
    );
    crownCapInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(crownCapInstanced);
    topCrownCapMeshRef.current = crownCapInstanced;

    const unitVoxelGeo = new THREE.BoxGeometry(1, 1, 1);
    const unitVoxelMat = new THREE.MeshStandardMaterial({
      roughness: 0.28,
      metalness: 0.15,
    });
    const globalVoxelsInstanced = new THREE.InstancedMesh(
      unitVoxelGeo,
      unitVoxelMat,
      MAX_TOTAL_TREE_VOXELS
    );
    globalVoxelsInstanced.castShadow = true;
    globalVoxelsInstanced.receiveShadow = true;
    globalVoxelsInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(globalVoxelsInstanced);
    globalVoxelsMeshRef.current = globalVoxelsInstanced;

    // Нимбы подарочных шаров: мягкий цветной свет в тон glitter-цвету дара —
    // главный признак «это подарок», а не игрушка на ветке
    const orbHaloGeo = new THREE.BufferGeometry();
    orbHaloGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(MAX_INSTANCES * 3), 3).setUsage(
        THREE.DynamicDrawUsage
      )
    );
    orbHaloGeo.setAttribute(
      "aColor",
      new THREE.BufferAttribute(new Float32Array(MAX_INSTANCES * 3), 3).setUsage(
        THREE.DynamicDrawUsage
      )
    );
    orbHaloGeo.setAttribute(
      "aSize",
      new THREE.BufferAttribute(new Float32Array(MAX_INSTANCES), 1).setUsage(
        THREE.DynamicDrawUsage
      )
    );
    orbHaloGeo.setAttribute(
      "aPhase",
      new THREE.BufferAttribute(new Float32Array(MAX_INSTANCES), 1).setUsage(
        THREE.DynamicDrawUsage
      )
    );
    const orbHaloMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uGlow: { value: createWhiteGlowTexture() },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        varying vec3 vColor;
        varying float vPulse;
        void main() {
          vColor = aColor;
          vPulse = 0.78 + 0.22 * sin(uTime * 1.8 + aPhase);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (1100.0 / max(1.0, -mv.z)) * vPulse;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uGlow;
        varying vec3 vColor;
        varying float vPulse;
        void main() {
          vec4 tex = texture2D(uGlow, gl_PointCoord);
          gl_FragColor = vec4(vColor, tex.a * 0.5 * vPulse);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const orbHalos = new THREE.Points(orbHaloGeo, orbHaloMat);
    orbHalos.frustumCulled = false;
    orbHalos.geometry.setDrawRange(0, 0);
    scene.add(orbHalos);
    orbHaloPointsRef.current = orbHalos;
    orbHaloMatRef.current = orbHaloMat;

    const glassGlobeGeo = new THREE.SphereGeometry(0.62, 24, 20);
    const glassGlobeMat = new THREE.MeshPhysicalMaterial({
      color: "#fff3df",
      transparent: true,
      opacity: 0.4,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const glassGlobeInstanced = new THREE.InstancedMesh(
      glassGlobeGeo,
      glassGlobeMat,
      MAX_INSTANCES
    );
    glassGlobeInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(glassGlobeInstanced);
    glassGlobeMeshRef.current = glassGlobeInstanced;

    const flameInstanced = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.16, 0.52, 10),
      new THREE.MeshBasicMaterial({
        color: "#fef08a",
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      MAX_INSTANCES
    );
    scene.add(flameInstanced);
    candleFlameMeshRef.current = flameInstanced;

    const haloInstanced = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.45, 10, 10),
      new THREE.MeshBasicMaterial({
        color: "#f59e0b",
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      MAX_INSTANCES
    );
    scene.add(haloInstanced);
    candleHaloMeshRef.current = haloInstanced;

    const selRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.045, 12, 32),
      new THREE.MeshBasicMaterial({
        color: "#fde047",
        blending: THREE.AdditiveBlending,
      })
    );
    selRingMesh.geometry.rotateX(Math.PI / 2);
    selRingMesh.visible = false;
    scene.add(selRingMesh);
    selectionRingRef.current = selRingMesh;

    const topStarGroup = new THREE.Group();
    topStarGroup.position.set(0, 61.8, 0);
    const coreOctGeo = new THREE.OctahedronGeometry(1.45, 0);
    const coreOctMat = new THREE.MeshBasicMaterial({
      color: "#fef08a",
      blending: THREE.AdditiveBlending,
    });
    const starCoreA = new THREE.Mesh(coreOctGeo, coreOctMat);
    const starCoreB = new THREE.Mesh(coreOctGeo, coreOctMat);
    starCoreB.rotation.y = Math.PI / 4;
    starCoreB.rotation.z = Math.PI / 4;
    topStarGroup.add(starCoreA, starCoreB);
    scene.add(topStarGroup);

    // Нимб вокруг верховой звезды
    const starGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createRadialGlowTexture(),
        color: "#fde047",
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    starGlow.scale.setScalar(9.5);
    topStarGroup.add(starGlow);

    syncInstancedMeshes();

    const owlFlightsGroup = new THREE.Group();
    scene.add(owlFlightsGroup);
    const activeOwlFlights = [];

    let scrollDepth = 9.5;
    let isDragging = false;
    let dragDistance = 0;
    let prevPointerY = 0;
    let prevPointerX = 0;
    let manualAzimuthOffset = 0;
    let zoomLevel = zoomTargetRef.current;
    const lookTarget = new THREE.Vector3(0, 60 - 9.5 - 1.1, 0);
    const clock = new THREE.Clock();

    spawnOwlRef.current = (payload) => {
      setOwlBanner(payload);
      if (owlBannerTimeoutRef.current)
        window.clearTimeout(owlBannerTimeoutRef.current);
      owlBannerTimeoutRef.current = window.setTimeout(
        () => setOwlBanner(null),
        6500
      );
      musicBoxSynth.playOwlChime();

      const centerCamY = 60.0 - scrollDepth;
      const baseRadius = getConeEnvelopeRadius(scrollDepth) * 1.12;
      const startAngle = scrollDepth * 0.18 + manualAzimuthOffset - 1.2;

      const controlPoints = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const angle = startAngle + t * Math.PI * 2.5;
        const r = baseRadius + 1.6 + Math.sin(t * Math.PI) * 3.5;
        const y = centerCamY - 5.5 + t * 9.5 + Math.sin(t * Math.PI) * 3.8;
        controlPoints.push(
          new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r)
        );
      }

      const curve = new THREE.CatmullRomCurve3(controlPoints);
      const sampledPoints = curve.getPoints(180);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(sampledPoints);
      lineGeo.setDrawRange(0, 2);

      const lineMat = new THREE.LineBasicMaterial({
        color: "#fde047",
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const lineMesh = new THREE.Line(lineGeo, lineMat);
      owlFlightsGroup.add(lineMesh);

      const owlHeadMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.48, 1),
        new THREE.MeshBasicMaterial({ color: "#fff" })
      );
      owlHeadMesh.position.copy(sampledPoints[0]);
      owlFlightsGroup.add(owlHeadMesh);

      activeOwlFlights.push({
        curve,
        lineMesh,
        lineMat,
        owlHeadMesh,
        totalPoints: 180,
        startTime: clock.getElapsedTime(),
        duration: 4.8,
      });
    };

    // ======================================================================
    // НОВЫЙ ОБЛИК (по умолчанию; ?look=classic — прежний): реалистичная ель, HDR-свет, туман, DOF
    // ======================================================================
    let fir = null;
    let clearing = null;
    let residents = null;
    let memoryTier = null;
    let atmosphere = null;
    let fireworks3d = null;
    let lastElapsed = 0;
    let tiltPasses = [];
    let starRaysRef = null;
    // ореолы гирлянды задаются в мировых единицах: переводим в пиксели экрана
    const syncPointScale = () =>
      fir?.setPointScale?.(
        (renderer.domElement.height || container.clientHeight) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2))
      );
    // Адаптивное качество: замеряем FPS после прогрева и упрощаем сцену на слабых устройствах
    const perf = { frames: 0, start: 0, level: 0, done: false };
    if (LOOK_NEW) {
      const isMobileGpu =
        window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 760;
      // старую ель, декор, шумные эффекты прячем (объекты остаются, но не рисуются)
      [
        trunkMesh,
        coreCrownGroup,
        boughInstanced,
        snowCapInstanced,
        pineconeInstanced,
        frostSparkles,
        decorGroup,
        garlandInstanced,
        garlandHalos,
        snowCrystalInstanced,
        orbHalos,
        haloInstanced,
      ].forEach((o) => {
        if (o) o.visible = false;
      });
      clearingGroup.children.forEach((c) => {
        if (c.userData.oldForest) c.visible = false;
      });

      fir = createRealisticFir({ isMobile: isMobileGpu });
      scene.add(fir.group);
      firApiRef.current = fir;
      fir.setGarlandMode?.(garlandModeRef.current);
      fir.setGiftHangers(lastHangersRef.current);
      syncPointScale();

      // Поляна: равнина, лес из настоящих елей, викторианские фонари, сугробы
      clearingGroup.visible = false;
      clearing = createClearing({ foliage: fir.foliage, isMobile: isMobileGpu });
      scene.add(clearing.group);

      // Жители площади в стиле «Пиксели» (≈0,5 МБ кубиков, грузятся после ёлки)
      residents = createVoxResidents({
        groundY: SNOW_Y + 0.04,
        innerR: 28,
        outerR: clearing.plazaRadius - 7,
        isMobile: isMobileGpu,
        obstacles: [...clearing.obstacles],
        voice: getDedMorozVoice(),
      });
      scene.add(residents.group);

      // «Ярус памяти»: пиксельные ангелы с портретами на нижнем ярусе
      memoryTier = createMemoryTier({
        radiusAt: (worldY) => getConeEnvelopeRadius(60 - worldY) + 1.25,
        isMobile: isMobileGpu,
      });
      scene.add(memoryTier.group);
      memoryTierRef.current = memoryTier;
      memoryTier.setMemorials(memorialsRef.current);

      // Шары — как настоящие ёлочные игрушки: без пьедестала и «пики»-свечи,
      // с классическим колпачком и петелькой, за которую они подвешены на нити
      pedestalInstanced.visible = false;
      rimInstanced.visible = false;
      flameInstanced.visible = false;
      crownCapInstanced.geometry.dispose();
      crownCapInstanced.geometry = createCapLoopGeometry();

      scene.fog = new THREE.FogExp2("#0d1830", 0.0085);
      starPointLight.intensity = 5;
      bloomPass.radius = 0.55;
      bloomPass.threshold = 0.82;

      // Время суток, погода, HDR-освещение, звёзды, луна/солнце — с плавными переходами
      atmosphere = createAtmosphereController({
        scene,
        renderer,
        camera,
        hemiLight,
        dirLight,
        auroraUniforms,
        bloomPass,
        fir,
        lanterns: clearing.lanterns,
      });
      atmosphereRef.current = atmosphere;
      atmosphere.set(timeOfDayRef.current, newWeatherRef.current);

      // Объёмный салют (полночь, репетиция, окошко 31 декабря)
      fireworks3d = createFireworks3D({
        scene,
        camera,
        isMobile: isMobileGpu,
        getAudioContext: () => musicBoxSynth.ctx,
      });
      fireworksRef.current = fireworks3d;

      // Настоящая пятиконечная звезда вместо двух жёлтых ромбов
      starCoreA.visible = false;
      starCoreB.visible = false;
      const starShape = new THREE.Shape();
      for (let i = 0; i <= 10; i++) {
        const r = i % 2 === 0 ? 1.45 : 0.6;
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const starGeo = new THREE.ExtrudeGeometry(starShape, {
        depth: 0.32,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.12,
        bevelSegments: 3,
      });
      starGeo.center();
      const newStar = new THREE.Mesh(
        starGeo,
        new THREE.MeshStandardMaterial({
          color: "#ffe2a0",
          emissive: "#ffb347",
          emissiveIntensity: 1.8,
          metalness: 0.65,
          roughness: 0.28,
        })
      );
      topStarGroup.add(newStar);
      starGlow.material.color.set("#ffc766");
      // лучи-вспышка, как у звезды в кадре с ёлкой: медленно вращаются
      const starRays = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createStarRaysTexture(),
          color: "#ffd88a",
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      starRays.scale.setScalar(9);
      topStarGroup.add(starRays);
      starRaysRef = starRays;
      // звезда садится на острие верхушки-«лидера» (он заканчивается на ~59.7)
      topStarGroup.position.y = 60.3;

      // киношная глубина резкости: ель в фокусе, верх и низ кадра мягко размыты
      const hBlur = new ShaderPass(HorizontalTiltShiftShader);
      const vBlur = new ShaderPass(VerticalTiltShiftShader);
      const blurAmount = isMobileGpu ? 1.6 : 2.4;
      hBlur.uniforms.h.value = blurAmount / container.clientWidth;
      vBlur.uniforms.v.value = blurAmount / container.clientHeight;
      hBlur.uniforms.r.value = 0.5;
      vBlur.uniforms.r.value = 0.5;
      composer.insertPass(hBlur, composer.passes.length - 1);
      composer.insertPass(vBlur, composer.passes.length - 1);
      tiltPasses = [hBlur, vBlur];

      if (typeof snowPointsMat !== "undefined" && snowPointsMat) {
        snowPointsMat.size *= 0.45;
        snowPointsMat.opacity = Math.min(snowPointsMat.opacity ?? 1, 0.6);
      }
      console.info("[WorldFir] Новый облик:", fir.stats, clearing.stats, residents.stats);
    }

    const clampZoom = (z) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
    let isPinching = false;
    let pinchStartDist = 0;
    let pinchStartZoom = 1;
    const touchDistance = (touches) =>
      Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);

    const onWheel = (e) => {
      e.preventDefault();
      if (!e.ctrlKey) cameraFocusRef.current = null;
      // Ctrl+колесо — это и «щипок» на тачпаде ноутбука: приближение/отдаление.
      if (e.ctrlKey) {
        zoomTargetRef.current = clampZoom(zoomTargetRef.current * Math.exp(e.deltaY * 0.01));
        return;
      }
      scrollTargetRef.current = Math.max(
        0,
        Math.min(MAX_SCROLL_DEPTH, scrollTargetRef.current + e.deltaY * 0.022)
      );
    };
    const onMouseDown = (e) => {
      cameraFocusRef.current = null;
      isDragging = true;
      dragDistance = 0;
      prevPointerY = e.clientY;
      prevPointerX = e.clientX;
    };
    const onMouseMove = (e) => {
      if (!isDragging) return;
      const dy = prevPointerY - e.clientY;
      const dx = prevPointerX - e.clientX;
      dragDistance += Math.abs(dy) + Math.abs(dx);
      prevPointerY = e.clientY;
      prevPointerX = e.clientX;
      scrollTargetRef.current = Math.max(
        0,
        Math.min(MAX_SCROLL_DEPTH, scrollTargetRef.current + dy * 0.05)
      );
      // без инверсии: тянем вправо — ель поворачивается вправо
      manualAzimuthOffset -= dx * 0.006;
    };
    const onMouseUp = () => {
      isDragging = false;
    };

    // Полноценная поддержка сенсорного экрана (Touch-свайпы пальцем для вращения и полёта вдоль Ели)
    const onTouchStart = (e) => {
      if (!e.touches || e.touches.length === 0) return;
      cameraFocusRef.current = null;
      if (e.touches.length >= 2) {
        // Второй палец — переходим в режим щипка, вращение не трогаем.
        isPinching = true;
        isDragging = false;
        dragDistance = 999; // чтобы щипок не засчитался как тап по шару
        pinchStartDist = touchDistance(e.touches) || 1;
        pinchStartZoom = zoomTargetRef.current;
        return;
      }
      isDragging = true;
      dragDistance = 0;
      prevPointerX = e.touches[0].clientX;
      prevPointerY = e.touches[0].clientY;
    };
    const onTouchMove = (e) => {
      if (isPinching && e.touches && e.touches.length >= 2) {
        if (e.cancelable) e.preventDefault();
        const dist = touchDistance(e.touches) || 1;
        // Пальцы разводим — приближаемся (дистанция камеры уменьшается).
        zoomTargetRef.current = clampZoom(pinchStartZoom * (pinchStartDist / dist));
        return;
      }
      if (!isDragging || !e.touches || e.touches.length === 0) return;
      if (e.cancelable) e.preventDefault();
      const cx = e.touches[0].clientX;
      const cy = e.touches[0].clientY;
      const dy = prevPointerY - cy;
      const dx = prevPointerX - cx;
      dragDistance += Math.abs(dy) + Math.abs(dx);
      prevPointerY = cy;
      prevPointerX = cx;
      scrollTargetRef.current = Math.max(
        0,
        Math.min(MAX_SCROLL_DEPTH, scrollTargetRef.current + dy * 0.065)
      );
      manualAzimuthOffset -= dx * 0.008;
    };
    const onTouchEnd = (e) => {
      if (isPinching && (!e?.touches || e.touches.length < 2)) {
        isPinching = false;
      }
      isDragging = false;
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onClick = (e) => {
      if (dragDistance > 10) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const clientX = e.clientX ?? e.changedTouches?.[0]?.clientX ?? 0;
      const clientY = e.clientY ?? e.changedTouches?.[0]?.clientY ?? 0;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const memoryHit = memoryTier?.pick(raycaster);
      if (memoryHit) {
        openMemoryRef.current?.(memoryHit);
        return;
      }
      const targets = [
        glassGlobeMeshRef.current,
        pedestalBaseMeshRef.current,
      ].filter(Boolean);
      const intersects = raycaster.intersectObjects(targets, false);

      if (intersects.length > 0 && intersects[0].instanceId !== undefined) {
        const instanceIdx = intersects[0].instanceId;
        const seqNum = globeInstanceToSeqRef.current[instanceIdx];
        if (seqNum !== undefined) {
          const hitGift = giftsMapRef.current.get(seqNum);
          if (hitGift) {
            const prevSelected = selectedGiftRef.current;
            if (prevSelected && prevSelected.id === hitGift.id) {
              musicBoxSynth.toggleMelody(
                hitGift.id,
                hitGift.melody.tempo_bpm,
                hitGift.melody.celesta_track,
                hitGift.melody.harp_track,
                hitGift.melody.cello_track,
                hitGift.melody.flute_track,
                hitGift.melody.drum_track,
                null,
                hitGift.melody.voices
              );
            } else {
              setSelectedGift({ ...hitGift });
              musicBoxSynth.playMelody(
                hitGift.melody.tempo_bpm,
                hitGift.melody.celesta_track,
                hitGift.melody.harp_track,
                hitGift.melody.cello_track,
                hitGift.melody.flute_track,
                hitGift.melody.drum_track,
                null,
                hitGift.id,
                hitGift.melody.voices
              );
            }
          }
        }
      }
    };

    const domElem = renderer.domElement;
    domElem.style.touchAction = "none";
    domElem.addEventListener("wheel", onWheel, { passive: false });
    domElem.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    domElem.addEventListener("touchstart", onTouchStart, { passive: true });
    domElem.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    domElem.addEventListener("click", onClick);

    let animFrameId;
    const flameDummy = new THREE.Object3D();
    const snowDummy = new THREE.Object3D();

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const preset = weatherPresetRef.current;
      const density = snowDensityRef.current;

      // Применяем параметры выбранной Рождественской Погоды к небу, туману и свету
      auroraUniforms.uTime.value = elapsed;
      if (fir) {
        fir.update(elapsed);
        atmosphere?.update(Math.min(0.1, elapsed - lastElapsed), elapsed);
        fireworks3d?.update(Math.min(0.1, elapsed - lastElapsed));
        residents?.update(elapsed, elapsed - lastElapsed);
        if (residents?.hosts) {
          getDedMorozVoice().setDistance(
            Math.hypot(camera.position.x - residents.hosts.x, camera.position.y - SNOW_Y, camera.position.z - residents.hosts.z)
          );
        }
        memoryTier?.update(elapsed);
        lastElapsed = elapsed;
        if (!perf.done) {
          if (elapsed > 2.5) {
            if (!perf.start) perf.start = performance.now();
            perf.frames++;
            const span = performance.now() - perf.start;
            if (span > 3000) {
              const fps = (perf.frames * 1000) / span;
              if (fps < 45 && perf.level === 0) {
                // ступень 1: меньше хвои, без размытия, обычная плотность пикселей
                perf.level = 1;
                fir.setQuality(0.65);
                tiltPasses.forEach((ps) => (ps.enabled = false));
                renderer.setPixelRatio(1);
                composer.setPixelRatio(1);
              } else if (fps < 28 && perf.level === 1) {
                // ступень 2: минимум хвои и без свечения
                perf.level = 2;
                fir.setQuality(0.45);
                bloomPass.enabled = false;
              } else {
                perf.done = true;
              }
              perf.frames = 0;
              perf.start = 0;
              if (perf.level === 2) perf.done = true;
              console.info("[WorldFir] FPS", Math.round(fps), "→ уровень качества", perf.level);
            }
          }
        }
      } else {
        auroraUniforms.uTopColor.value.set(preset.skyTop);
        auroraUniforms.uBottomColor.value.set(preset.skyBottom);
        auroraUniforms.uAuroraStrength.value = preset.auroraStrength;
        scene.background.set(preset.skyTop);
        scene.fog.color.set(preset.fogColor);
        hemiLight.color.set(preset.hemiSky);
        hemiLight.groundColor.set(preset.hemiGround);
        dirLight.color.set(preset.dirColor);
        dirLight.intensity = preset.dirIntensity;
      }

      scrollDepth += (scrollTargetRef.current - scrollDepth) * 0.08;
      const focus = cameraFocusRef.current;
      if (focus) {
        // плавно доворачиваем камеру так, чтобы шар оказался прямо перед ней
        let diff = focus.angle - scrollDepth * 0.18 - manualAzimuthOffset;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        manualAzimuthOffset += diff * 0.06;
      }
      const spiralAngle = scrollDepth * 0.18 + manualAzimuthOffset;
      zoomLevel += (zoomTargetRef.current - zoomLevel) * 0.12;
      const baseConeRadius = getConeEnvelopeRadius(scrollDepth) * 1.3 + 27.0;
      // Нижняя граница: крона чуть ниже камеры + кольцо подвешенных шаров + запас.
      // Ближе камера не подойдёт ни при каком зуме — без «погружения» в ветви.
      const minSafeDistance =
        getConeEnvelopeRadius(scrollDepth + 4.0) * 0.88 + 3.6 + 1.3 * GIFT_ORB_SCALE + 3.5;
      // На вертикальном экране (9:16) по мере спуска отъезжаем от ёлки:
      // узкий кадр иначе показывает только хвою, без жителей площади.
      const portraitK = THREE.MathUtils.clamp((0.95 - camera.aspect) / 0.45, 0, 1);
      const descentK = scrollDepth / MAX_SCROLL_DEPTH;
      let currentConeRadius =
        Math.max(minSafeDistance, baseConeRadius * zoomLevel) * (1 + 0.38 * portraitK * descentK * descentK);
      const camY = 60.0 - scrollDepth;
      let camHeight = Math.max(camY + 1.9, MIN_CAMERA_Y);

      // Внизу ёлки камера сама приходит к Деду Морозу и Снегурочке
      const hostsInfo = residents?.hosts;
      const bottomK = hostsInfo && !focus ? THREE.MathUtils.smoothstep(scrollDepth, MAX_SCROLL_DEPTH - 9, MAX_SCROLL_DEPTH - 0.5) : 0;
      if (bottomK > 0) {
        if (!isDragging && !isPinching) {
          let d = hostsInfo.angle - (scrollDepth * 0.18 + manualAzimuthOffset);
          d = Math.atan2(Math.sin(d), Math.cos(d));
          manualAzimuthOffset += d * 0.05 * bottomK;
        }
        const hostCamR = hostsInfo.radius + (13 + 9 * portraitK) * zoomLevel;
        currentConeRadius = THREE.MathUtils.lerp(currentConeRadius, Math.max(hostCamR, hostsInfo.radius + 6), bottomK);
        camHeight = THREE.MathUtils.lerp(camHeight, SNOW_Y + 4.2, bottomK);
      }
      const spiralNow = scrollDepth * 0.18 + manualAzimuthOffset;

      camera.position.set(
        Math.cos(spiralNow) * currentConeRadius,
        camHeight,
        Math.sin(spiralNow) * currentConeRadius
      );
      // точка взгляда: ось Ёлки, а при выбранном шаре — смещается к нему
      if (focus) lookTarget.lerp(new THREE.Vector3(focus.x, focus.y, focus.z), 0.08);
      else if (bottomK > 0)
        lookTarget.lerp(
          new THREE.Vector3(0, camY - 1.1, 0).lerp(new THREE.Vector3(hostsInfo.x, SNOW_Y + 2.6, hostsInfo.z), bottomK),
          0.08
        );
      else lookTarget.lerp(new THREE.Vector3(0, camY - 1.1, 0), 0.08);
      camera.lookAt(lookTarget);
      skyDome.position.y = camY;
      topStarGroup.rotation.y = elapsed * 0.85;

      // Сияние: twinkle инея, волна гирлянды, нимб звезды и дыхание ветра
      sparkleMat.uniforms.uTime.value = elapsed;
      garlandHaloMat.uniforms.uTime.value = elapsed;
      if (orbHaloMatRef.current) orbHaloMatRef.current.uniforms.uTime.value = elapsed;
      starGlow.scale.setScalar(9.5 + Math.sin(elapsed * 2.6) * 1.2);
      starGlow.material.opacity = 0.5 + 0.18 * Math.sin(elapsed * 3.1);
      if (fir) {
        // в новом облике звезда — аккуратный огонёк, а не жёлтое пятно на полнеба
        starGlow.scale.multiplyScalar(0.55);
        starGlow.material.opacity *= 0.85;
        if (starRaysRef) {
          starRaysRef.material.rotation = elapsed * 0.08;
          starRaysRef.scale.setScalar(8.5 + Math.sin(elapsed * 1.9) * 0.8);
          starRaysRef.material.opacity = 0.55 + 0.12 * Math.sin(elapsed * 2.3);
        }
      }
      coreCrownGroup.rotation.z = Math.sin(elapsed * 0.55) * 0.0035;
      coreCrownGroup.rotation.x = Math.cos(elapsed * 0.42) * 0.0025;
      boughInstanced.rotation.z = coreCrownGroup.rotation.z;
      snowCapInstanced.rotation.z = coreCrownGroup.rotation.z;
      pineconeInstanced.rotation.z = coreCrownGroup.rotation.z;
      frostSparkles.rotation.z = coreCrownGroup.rotation.z;
      decorGroup.rotation.z = coreCrownGroup.rotation.z;
      bloomPass.strength = 0.3 + preset.diamondSparkle * 0.22;

      // Анимация мерцания 360 рождественских лампочек гирлянды
      for (let i = 0; i < GARLAND_BULBS; i++) {
        const bm = bulbMeta[i];
        const pulse =
          0.75 + 0.45 * Math.sin(elapsed * 4.2 + bm.phase);
        bulbDummy.position.set(bm.wx, bm.worldY, bm.wz);
        bulbDummy.scale.setScalar(pulse);
        bulbDummy.updateMatrix();
        garlandInstanced.setMatrixAt(i, bulbDummy.matrix);
      }
      garlandInstanced.instanceMatrix.needsUpdate = true;

      // Анимация Слоя A: 700 объёмных 3D-снежинок всегда вокруг текущей высоты камеры camY
      const active3DSnowCount = Math.min(
        SNOW_3D_COUNT,
        Math.floor(270 * density)
      );
      snowCrystalInstanced.count = active3DSnowCount;
      for (let i = 0; i < active3DSnowCount; i++) {
        const sd = snow3DData[i];
        sd.yOffset -=
          0.028 * sd.speedY * preset.fallSpeed * (0.4 + density * 0.45);
        if (sd.yOffset < -17.0) sd.yOffset = 17.0;
        sd.angle += 0.004 * preset.windSpeed;

        const sway = Math.sin(elapsed * 1.8 + sd.phase) * 0.65;
        const sx = Math.cos(sd.angle) * (sd.radius + sway);
        const sz = Math.sin(sd.angle) * (sd.radius + sway);
        const sy = camY + sd.yOffset;

        snowDummy.position.set(sx, sy, sz);
        snowDummy.rotation.set(
          elapsed * sd.rotSpeed,
          elapsed * sd.rotSpeed * 0.8,
          sd.phase
        );
        const sparkleBoost =
          1.0 +
          preset.diamondSparkle *
            0.35 *
            Math.sin(elapsed * 6.0 + sd.phase);
        snowDummy.scale.setScalar(sd.scale * sparkleBoost);
        snowDummy.updateMatrix();
        snowCrystalInstanced.setMatrixAt(i, snowDummy.matrix);
      }
      snowCrystalInstanced.instanceMatrix.needsUpdate = true;

      // Анимация Слоя B: 1300 пушистых снежинок с текстурой боке (масштабируются ползунком интенсивности)
      snowPointsSystem.visible = density > 0.02;
      snowPointsMat.opacity = Math.min(1.0, 0.3 + density * 0.34);
      snowPointsMat.size = 0.9 + density * 0.28;

      const posAttr = snowBufferGeo.getAttribute("position");
      const posArr = posAttr.array;
      for (let i = 0; i < SNOW_PARTICLES_COUNT; i++) {
        const v = snowVel[i];
        let py =
          posArr[i * 3 + 1] -
          0.045 * v.vy * preset.fallSpeed * (0.35 + density * 0.5);
        if (py < camY - 26.0) {
          py = camY + 26.0;
        } else if (py > camY + 28.0) {
          py = camY - 24.0;
        }
        posArr[i * 3 + 1] = py;
        posArr[i * 3] +=
          Math.sin(elapsed * 1.4 + v.phase) * 0.03 * preset.windSpeed;
        posArr[i * 3 + 2] +=
          Math.cos(elapsed * 1.2 + v.phase) * 0.03 * preset.windSpeed;
      }
      posAttr.needsUpdate = true;

      const flameM = candleFlameMeshRef.current;
      const haloM = candleHaloMeshRef.current;
      const metas = activeCandlesMetaRef.current;
      if (flameM && haloM && metas.length > 0) {
        for (let i = 0; i < metas.length; i++) {
          const m = metas[i];
          if (!m.hasCandle) {
            flameDummy.position.set(0, -999, 0);
            flameDummy.scale.setScalar(0.0001);
            flameDummy.updateMatrix();
            flameM.setMatrixAt(i, flameDummy.matrix);
            haloM.setMatrixAt(i, flameDummy.matrix);
            continue;
          }
          const flicker = 1.0 + 0.18 * Math.sin(elapsed * 9.0 + m.phase);
          flameDummy.position.set(m.worldX, m.worldY, m.worldZ);
          flameDummy.scale.set(
            m.baseScale * 0.9,
            m.baseScale * 1.35 * flicker,
            m.baseScale * 0.9
          );
          flameDummy.updateMatrix();
          flameM.setMatrixAt(i, flameDummy.matrix);
          haloM.setMatrixAt(i, flameDummy.matrix);
        }
        flameM.instanceMatrix.needsUpdate = true;
        haloM.instanceMatrix.needsUpdate = true;
      }

      for (let i = activeOwlFlights.length - 1; i >= 0; i--) {
        const flight = activeOwlFlights[i];
        const progress = (elapsed - flight.startTime) / flight.duration;
        if (progress >= 1.25) {
          owlFlightsGroup.remove(flight.lineMesh);
          owlFlightsGroup.remove(flight.owlHeadMesh);
          flight.lineMesh.geometry.dispose();
          flight.lineMat.dispose();
          activeOwlFlights.splice(i, 1);
          continue;
        }
        const clampedT = Math.min(progress, 1.0);
        const currentPos = flight.curve.getPointAt(clampedT);
        flight.owlHeadMesh.position.copy(currentPos);
        const drawCount = Math.max(2, Math.floor(clampedT * flight.totalPoints));
        flight.lineMesh.geometry.setDrawRange(0, drawCount);
      }

      const activeSeq = Math.max(
        0,
        Math.floor(scrollDepth / VERTICAL_STEP_PER_GIFT)
      );
      setCurrentTier(Math.floor(activeSeq / GIFTS_PER_TIER));

      composer.render();
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      syncPointScale();
      composer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener("resize", handleResize);
      if (fir) {
        fir.dispose();
        firApiRef.current = null;
      }
      if (clearing) clearing.dispose();
      if (residents) residents.dispose();
      if (memoryTier) {
        memoryTier.dispose();
        memoryTierRef.current = null;
      }
      if (atmosphere) {
        atmosphere.dispose();
        atmosphereRef.current = null;
        fireworks3d?.dispose();
        fireworksRef.current = null;
      }
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("touchend", onTouchEnd);
      domElem.removeEventListener("wheel", onWheel);
      domElem.removeEventListener("mousedown", onMouseDown);
      domElem.removeEventListener("touchstart", onTouchStart);
      domElem.removeEventListener("touchmove", onTouchMove);
      domElem.removeEventListener("click", onClick);
      musicBoxSynth.stop();
      composer.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [syncInstancedMeshes]);

  const resortTreeByLightHierarchy = useCallback((focusGiftId) => {
    const allGifts = Array.from(giftsMapRef.current.values());
    allGifts.forEach((g) => {
      if (!g.offline) return;
      const details = computeAntiSybilScoreDetails({
        wishText: g.secret_wish || "",
        wishCharCount: g.wish_char_count || 180,
        celestaTrack: g.melody?.celesta_track || [],
        harpTrack: g.melody?.harp_track || [],
        celloTrack: g.melody?.cello_track || [],
        fluteTrack: g.melody?.flute_track || [],
        drumTrack: g.melody?.drum_track || [],
        voxelsCount: g.snowglobe?.voxels?.length || 24,
        engravingText: g.snowglobe?.engraving_text || "",
        candlesCount: g.candles_count || 0,
      });
      g.quality_score = details.total;
    });

    allGifts.sort(
      (a, b) =>
        b.quality_score - a.quality_score ||
        (a.created_order || 0) - (b.created_order || 0)
    );

    const newMap = new Map();
    let focusedGiftUpdated = null;
    allGifts.forEach((g, newSeq) => {
      g.coordinates = computeFibonacciSpiralSlot(newSeq);
      newMap.set(newSeq, g);
      if (g.id === focusGiftId) focusedGiftUpdated = { ...g };
    });
    giftsMapRef.current = newMap;
    return focusedGiftUpdated;
  }, []);

  const refreshCandles = useCallback(async () => {
    const [st, lead] = await Promise.allSettled([apiFetchCandleStatus(), apiFetchCandleLeaders()]);
    if (st.status === "fulfilled" && st.value) {
      const v = st.value;
      setCandleQuota({ limit: v.daily_limit, remaining: v.remaining_today, resetsAt: v.resets_at });
      const ids = new Set(v.lit_today || []);
      setLitGiftIds(ids);
      saveLitGiftIds(ids);
    }
    if (lead.status === "fulfilled" && lead.value) {
      setCandleLeaders({
        today: lead.value.today || [],
        yesterday_winner: lead.value.yesterday_winner || null,
      });
    }
  }, []);

  useEffect(() => {
    refreshCandles();
  }, [refreshCandles]);

  // В полночь по Москве свечи пополняются — подтягиваем новый запас и лидеров.
  useEffect(() => {
    if (!candleQuota.resetsAt) return undefined;
    const ms = Date.parse(candleQuota.resetsAt) - (Date.now() + clockOffsetMs);
    if (!Number.isFinite(ms)) return undefined;
    const t = setTimeout(refreshCandles, Math.max(1000, Math.min(ms + 1500, 2 ** 31 - 1)));
    return () => clearTimeout(t);
  }, [candleQuota.resetsAt, clockOffsetMs, refreshCandles]);

  const [cityInfo, setCityInfo] = useState(null);
  useEffect(() => {
    if (!myCity || !isMenuOpen) return;
    apiFetchCityLeaders(myCity)
      .then((d) => setCityInfo(d.my_city || null))
      .catch(() => {});
  }, [myCity, isMenuOpen]);

  const refreshAchievements = useCallback(async () => {
    try {
      const data = await apiFetchAchievements();
      setAchievements(data);
      const unlocked = (data.items || []).filter((a) => a.unlocked).map((a) => a.id);
      let seen = null;
      try {
        seen = JSON.parse(localStorage.getItem("wfg_ach_seen") || "null");
      } catch {
        seen = null;
      }
      if (Array.isArray(seen)) {
        const fresh = (data.items || []).filter((a) => a.unlocked && !seen.includes(a.id));
        if (fresh.length) showToast(`🏅 Новая ачивка: ${fresh.map((a) => `${a.icon} ${a.title}`).join(", ")}`, "success");
      }
      try {
        localStorage.setItem("wfg_ach_seen", JSON.stringify(unlocked));
      } catch {
        /* без хранилища */
      }
    } catch {
      /* ачивки — не критично */
    }
  }, [showToast]);

  useEffect(() => {
    refreshAchievements();
  }, [refreshAchievements]);

  const openAdventWindow = (d) => {
    setAdventOpened((prev) => {
      const next = new Set(prev).add(d.day);
      saveAdventOpened(next);
      return next;
    });
    const where = {
      template: "уже в мастерской, в шаблонах",
      voice: "уже в студии мелодии",
      color: "уже в палитре мастерской",
      weather: "уже в меню погоды",
      garland: "уже в меню гирлянды",
      melody: "уже в студии — кнопки «Сочинить»",
      effect: "запускайте из меню «Праздник»",
    }[d.type];
    showToast(`🎁 ${d.day} декабря: ${d.title} — ${where}!`, "success");
    musicBoxSynth.playSingleNote("celesta", 13, "bells");
    if (d.type === "weather") {
      setNewWeatherId(d.id);
      const w = ALL_WEATHER.find((p) => p.id === d.id);
      if (w) setTimeOfDay(w.time);
    }
    if (d.type === "garland") setGarlandMode("ice");
  };

  const focusGiftById = (giftId) => {
    for (const g of giftsMapRef.current.values()) {
      if (g.id === giftId) {
        setSelectedGift({ ...g });
        setIsMenuOpen(false);
        return true;
      }
    }
    showToast("Этот шар сейчас не на Ёлке.", "info");
    return false;
  };

  const handleLightCandle = () => {
    if (!selectedGift || litGiftIds.has(selectedGift.id)) return;
    if (myGiftIds.has(selectedGift.id)) {
      showToast("Это ваш шар 🙂 Свечи у него зажигают другие мастера.", "info");
      return;
    }
    if (!selectedGift.offline && candleQuota.remaining === 0) {
      showToast("Свечи на сегодня закончились 🕯 Новые появятся в полночь по Москве.", "info");
      return;
    }
    if (!selectedGift.offline && candleQuota.remaining != null) {
      setCandleQuota((q) => ({ ...q, remaining: Math.max(0, (q.remaining ?? 1) - 1) }));
    }
    const seq = selectedGift.coordinates.sequence_number;
    const nodeInMap = giftsMapRef.current.get(seq);
    const updatedCount = selectedGift.candles_count + 1;
    if (nodeInMap) nodeInMap.candles_count = updatedCount;

    const litId = selectedGift.id;
    const markLit = (isLit) =>
      setLitGiftIds((prev) => {
        const next = new Set(prev);
        if (isLit) next.add(litId);
        else next.delete(litId);
        saveLitGiftIds(next);
        return next;
      });

    if (!selectedGift.offline && nodeInMap) {
      apiLightGiftCandle(litId)
        .then((dto) => {
          nodeInMap.quality_score = dto.quality_score;
          nodeInMap.candles_count = dto.candles_count;
          const serverAscended = resortTreeByLightHierarchy(nodeInMap.id);
          syncInstancedMeshes();
          if (serverAscended) {
            setSelectedGift(serverAscended);
            scrollTargetRef.current = Math.min(
              MAX_SCROLL_DEPTH,
              serverAscended.coordinates.y_height
            );
          }
          showToast("🕯 Свеча зажжена — шар поднялся выше на Ёлке!", "success");
          refreshCandles();
          refreshAchievements();
        })
        .catch((err) => {
          // Сервер свечу не засчитал — откатываем оптимистичный +1 и честно говорим почему.
          nodeInMap.candles_count = Math.max(1, nodeInMap.candles_count - 1);
          syncInstancedMeshes();
          setSelectedGift((prev) =>
            prev && prev.id === litId ? { ...prev, candles_count: nodeInMap.candles_count } : prev
          );
          if (err?.status === 403) {
            setMyGiftIds((prev) => new Set(prev).add(litId));
            showToast("Это ваш шар 🙂 Свечи у него зажигают другие мастера.", "info");
          } else if (err?.status === 409) {
            showToast("Сегодня вы уже зажгли свечу у этого шара. Завтра — снова можно.", "info");
          } else if (err?.status === 429) {
            markLit(false);
            showToast(err.message || "Свечи на сегодня закончились. Новые — после полуночи.", "warn");
          } else {
            markLit(false);
            showToast("Нет связи с Ёлкой — свеча не засчитана. Попробуйте ещё раз.", "warn");
          }
          refreshCandles();
        });
    }

    const ascendedGift = resortTreeByLightHierarchy(selectedGift.id);
    syncInstancedMeshes();
    if (ascendedGift) {
      setSelectedGift(ascendedGift);
      scrollTargetRef.current = Math.min(
        MAX_SCROLL_DEPTH,
        ascendedGift.coordinates.y_height
      );
    }

    markLit(true);
    musicBoxSynth.playSingleNote("celesta", 13);
  };

  const handleReportGift = async () => {
    if (!selectedGift || selectedGift.offline || reportedGiftIds.has(selectedGift.id)) return;
    const giftId = selectedGift.id;
    setReportedGiftIds((prev) => new Set(prev).add(giftId));
    try {
      const res = await apiReportGift(giftId, "other");
      if (res?.quarantined) {
        showToast("Спасибо! Шар скрыт до проверки модератором.", "success");
      } else if (res?.accepted === false) {
        showToast("Вы уже отправляли жалобу на этот шар.", "info");
      } else {
        showToast("Спасибо! Жалоба отправлена модераторам.", "success");
      }
    } catch {
      setReportedGiftIds((prev) => {
        const next = new Set(prev);
        next.delete(giftId);
        return next;
      });
      showToast("Не удалось отправить жалобу. Попробуйте позже.", "warn");
    }
  };

  const [editingGift, setEditingGift] = useState(null);
  const [inviteGift, setInviteGift] = useState(null);
  const [myGiftsSheet, setMyGiftsSheet] = useState(null); // null | "mine" | "lit"
  // «Ярус памяти»: null | { openId?, create? }
  const [memorySheet, setMemorySheet] = useState(() => {
    const id = deepLinkMemoryId();
    return id ? { openId: id } : null;
  });
  const reloadMemorials = () =>
    fetchMemorials()
      .then((d) => {
        memorialsRef.current = d.items || [];
        memoryTierRef.current?.setMemorials(memorialsRef.current);
      })
      .catch(() => {});
  useEffect(() => {
    reloadMemorials();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  openMemoryRef.current = (id) => setMemorySheet({ openId: id });
  // Мелодии шаров памяти играет та же шкатулка, что и у подарков (по кругу, тише)
  const memorialPlayer = useMemo(
    () => ({
      play: (m, id) => {
        musicBoxSynth.setLooping(true);
        musicBoxSynth.playMelody(m.tempo, m.celesta, m.harp, m.cello, m.flute, new Array(16).fill(0), null, id, m.voices || null);
      },
      note: (slot, idx, voice) => musicBoxSynth.playSingleNote(slot, idx, voice || null),
      stop: () => {
        musicBoxSynth.setLooping(false);
        musicBoxSynth.stop();
      },
    }),
    []
  );
  const showMemoryOnTree = (m) => {
    const slot = memoryTierRef.current?.slotOf(m.id);
    setMemorySheet(null);
    if (!slot) return;
    cameraFocusRef.current = { angle: slot.angle, x: slot.x, y: slot.y + 1.2, z: slot.z };
    scrollTargetRef.current = Math.min(MAX_SCROLL_DEPTH, Math.max(0, 60 - slot.y - 1.5));
    zoomTargetRef.current = 0.55;
  };
  const [collection, setCollection] = useState(null);
  const [collectionLoading, setCollectionLoading] = useState(false);
  const [collectionError, setCollectionError] = useState(false);
  const openMyGifts = (tab) => {
    setIsMenuOpen(false);
    setMyGiftsSheet(tab);
    setCollectionLoading(true);
    setCollectionError(false);
    apiFetchMyCollection()
      .then(setCollection)
      .catch(() => setCollectionError(true))
      .finally(() => setCollectionLoading(false));
  };

  const handleOpenEdit = async (giftId) => {
    try {
      const mine = await apiFetchMyGift(giftId);
      if (!mine.can_edit) {
        const when = mine.next_edit_at
          ? new Date(mine.next_edit_at).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
          : null;
        showToast(
          when
            ? `Шар можно переделывать раз в ${mine.edit_cooldown_days} дн. Следующая правка — ${when}.`
            : "Сейчас этот шар изменить нельзя.",
          "info"
        );
        return;
      }
      musicBoxSynth.stop();
      setEditingGift(mine);
      setIsWorkshopOpen(true);
    } catch (err) {
      showToast(isNetworkError(err) ? "Нет связи с Ёлкой — попробуйте позже." : err.message, "warn");
    }
  };

  const handleGiftUpdated = async (formData) => {
    if (!editingGift) return;
    const dto = await apiUpdateGift(editingGift.id, formData);
    const fresh = giftNodeFromDTO(dto);
    for (const [seq, g] of giftsMapRef.current.entries()) {
      if (g.id === dto.id) {
        giftsMapRef.current.set(seq, { ...fresh, coordinates: { ...g.coordinates } });
        break;
      }
    }
    const placed = resortTreeByLightHierarchy(dto.id);
    syncInstancedMeshes();
    if (placed) setSelectedGift(placed);
    setEditingGift(null);
    showToast("✨ Шар обновлён! Свечи остались с ним.", "success");
  };

  const handleGiftCreated = async (formData) => {
    const orderIdx = giftsMapRef.current.size;
    const wishText = formData.card.secret_wish || "";
    let newGiftNode = null;

    if (!isOfflineMode) {
      try {
        const dto = await apiCreateGift(formData);
        newGiftNode = giftNodeFromDTO(dto);
        if (dto.my_user_id) setMyUserId(dto.my_user_id);
        if (formData.card?.city) setMyCity(formData.card.city);
        window.setTimeout(refreshAchievements, 800);
        const nextCount = myGiftIds.size + 1;
        setMyGiftIds((prev) => new Set(prev).add(dto.id));
        showToast(
          nextCount >= maxGifts
            ? `🎄 Шар на Ёлке! Это ваш ${nextCount}-й шар из ${maxGifts} — больше повесить нельзя.`
            : `🎄 Шар на Ёлке! Вы можете повесить ещё ${maxGifts - nextCount}.`,
          "success"
        );
      } catch (err) {
        // Сервер ОТКЛОНИЛ шар (модерация, лимит и т.п.) — не делаем вид, что он повешен:
        // ошибка уходит в Мастерскую, где человек может её исправить.
        if (!isNetworkError(err)) throw err;
        console.warn("[WorldFir] API недоступен — шар сохранён локально:", err);
        showToast(
          "Нет связи с сервером: шар виден только на этом устройстве и не попадёт в Кольцо. Повесьте его ещё раз, когда связь появится.",
          "warn"
        );
      }
    }

    if (!newGiftNode) {
      const initialScoreObj = computeAntiSybilScoreDetails({
        wishText,
        celestaTrack: formData.melody.celesta_track,
        harpTrack: formData.melody.harp_track,
        celloTrack: formData.melody.cello_track,
        fluteTrack: formData.melody.flute_track,
        drumTrack: formData.melody.drum_track,
        voxelsCount: formData.snowglobe.voxels?.length || 24,
        engravingText: formData.snowglobe.engraving_text,
        candlesCount: 1,
      });

      newGiftNode = {
        id: `my-gift-${orderIdx}`,
        author_id: "my-local-user",
        created_order: orderIdx,
        offline: true,
        quality_score: initialScoreObj.total,
        coordinates: computeFibonacciSpiralSlot(orderIdx),
        snowglobe: formData.snowglobe,
        packaging: formData.packaging,
        melody: formData.melody,
        card_preview: {
          teaser_tag: formData.card.teaser_tag,
          author_display_name: formData.card.author_display_name,
          city: formData.card.city,
          totem_pet: formData.card.totem_pet,
        },
        secret_wish: wishText,
        wish_char_count: wishText.trim().length,
        candles_count: 1,
      };
      newGiftNode.genome_hash = computeDeterministicGenomeHash(newGiftNode);
    }

    giftsMapRef.current.set(orderIdx, newGiftNode);
    const placedGift = resortTreeByLightHierarchy(newGiftNode.id) || newGiftNode;
    syncInstancedMeshes();

    setMyHungGift(placedGift);
    setSelectedGift(placedGift);
    if (!placedGift.offline) window.setTimeout(() => setInviteGift(placedGift), 1600);
    scrollTargetRef.current = Math.min(
      MAX_SCROLL_DEPTH,
      placedGift.coordinates.y_height
    );
    musicBoxSynth.playMelody(
      placedGift.melody.tempo_bpm,
      placedGift.melody.celesta_track,
      placedGift.melody.harp_track,
      placedGift.melody.cello_track,
      placedGift.melody.flute_track,
      placedGift.melody.drum_track,
      null,
      placedGift.id,
      placedGift.melody.voices
    );
  };

  // Место 0 — лидер. delta=-1: выше по рейтингу (кнопка ›), +1: ниже (‹).
  const handleStepNeighborGift = (delta) => {
    if (!selectedGift) return;
    const total = giftsMapRef.current.size;
    if (total === 0) return;
    const curSeq = selectedGift.coordinates.sequence_number;
    let nextSeq = (curSeq + delta + total) % total;
    if (LOOK_NEW && (curSeq + delta < 0 || curSeq + delta >= total)) {
      showToast(delta < 0 ? "Это лидер рейтинга 👑" : "Это последний шар в рейтинге", "info");
      return;
    }
    const nextGift = giftsMapRef.current.get(nextSeq);
    if (nextGift) {
      setSelectedGift({ ...nextGift });
      scrollTargetRef.current = Math.min(
        MAX_SCROLL_DEPTH,
        nextGift.coordinates.y_height
      );
      musicBoxSynth.playMelody(
        nextGift.melody.tempo_bpm,
        nextGift.melody.celesta_track,
        nextGift.melody.harp_track,
        nextGift.melody.cello_track,
        nextGift.melody.flute_track,
        nextGift.melody.drum_track,
        null,
        nextGift.id,
        nextGift.melody.voices
      );
    }
  };

  const selectedSealMeta = selectedGift
    ? WAX_SEAL_MAP[selectedGift.packaging.wax_seal_stamp] || WAX_SEALS[0]
    : null;

  const isSelectedGiftPlaying =
    selectedGift && audioPlaybackState.playingId === selectedGift.id;

  const selectedGiftGenomeShort = useMemo(() => {
    if (!selectedGift) return "";
    return computeDeterministicGenomeHash(selectedGift).slice(0, 14) + "…";
  }, [selectedGift]);

  return (
    <div className="relative w-full h-screen bg-[#040914] overflow-hidden select-none font-sans text-slate-100">
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
      />

      {/* Передний 2D-параллакс слой резных снежинок (100% видимость при любом ракурсе) */}
      <canvas
        ref={fgSnowCanvasRef}
        className="fixed inset-0 pointer-events-none z-10"
      />

      {/* Морозная рождественская изморозь по краям экрана */}
      {!LOOK_NEW && <div
        className="fixed inset-0 pointer-events-none z-10 transition-opacity duration-700"
        style={{
          opacity: activeWeatherPreset.frostVignette,
          background:
            "radial-gradient(circle at 50% 50%, transparent 58%, rgba(186, 230, 253, 0.22) 88%, rgba(224, 242, 254, 0.45) 100%)",
        }}
      />}

      {/* ЕДИНАЯ ВЕРХНЯЯ ПАНЕЛЬ БЕЗ НАЛОЖЕНИЙ (Mobile-First + Desktop) */}
      {LOOK_NEW && (
        <NewLookTopBar
          countdownText={countdownText}
          isOfflineMode={isOfflineMode}
          onOpenRing={() => setIsRingModalOpen(true)}
          onOpenWorkshop={() => setIsWorkshopOpen(true)}
          onOpenMenu={() => setIsMenuOpen(true)}
          onOpenMine={() => openMyGifts("mine")}
        />
      )}
      <NewLookMenu
        isOpen={LOOK_NEW && isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        timeOfDay={timeOfDay}
        onTimeOfDay={setTimeOfDay}
        weatherId={newWeatherId}
        onWeather={(id) => {
          setNewWeatherId(id);
          const w = ALL_WEATHER.find((p) => p.id === id);
          if (w) setTimeOfDay(w.time);
        }}
        onToTop={() => {
          cameraFocusRef.current = null;
          scrollTargetRef.current = 2.0;
          setIsMenuOpen(false);
        }}
        onToGround={() => {
          cameraFocusRef.current = null;
          scrollTargetRef.current = 56.0;
          setIsMenuOpen(false);
        }}
        isVoiceOn={isVoiceOn}
        onToggleVoice={toggleVoice}
        isHearthOn={isHearthSoundOn}
        onToggleHearth={() => {
          const next = !isHearthSoundOn;
          setIsHearthSoundOn(next);
          musicBoxSynth.toggleCozyHearthAmbient(next);
        }}
        onOpenRing={() => {
          setIsMenuOpen(false);
          setIsRingModalOpen(true);
        }}
        candleQuota={candleQuota}
        candleLeaders={candleLeaders}
        garlandMode={garlandMode}
        onGarlandMode={setGarlandMode}
        extraWeather={advent.weather}
        extraGarlands={advent.garlands}
        fest={{
          cityInfo,
          onMine: openMyGifts,
          onMemory: () => {
            setIsMenuOpen(false);
            setMemorySheet({});
          },
          onAdvent: () => {
            setIsMenuOpen(false);
            setIsAdventOpen(true);
          },
          adventBadge,
          onAchievements: () => {
            setIsMenuOpen(false);
            setIsAchOpen(true);
            refreshAchievements();
          },
          achievementsLabel: achievements ? `${achievements.unlocked}/${achievements.total}` : "",
          onTelegram: () => {
            setIsMenuOpen(false);
            handleTelegram();
          },
          telegramLinked,
          onRehearsal: () => {
            setIsMenuOpen(false);
            startMidnightShow("fireworks");
          },
          fireworksUnlocked: advent.fireworks,
        }}
        onShowGift={focusGiftById}
        onOpenGuide={() => {
          setIsMenuOpen(false);
          setIsWelcomeOpen(true);
        }}
      />
      {!LOOK_NEW && (
      <div className="fixed top-2.5 left-2.5 right-2.5 z-30 flex flex-col gap-2 pointer-events-none">
        {/* Главная компактная строка управления */}
        <div className="flex items-center justify-between gap-2">
          {/* Левый блок: название + быстрые бейджи + кнопка открытия погоды */}
          <div className="bg-[#0a1326]/85 backdrop-blur-xl border border-amber-400/40 rounded-2xl px-3 py-2 shadow-2xl pointer-events-auto flex items-center gap-2.5 min-w-0">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm sm:text-base">🎄</span>
                <h1 className="font-serif text-sm sm:text-xl font-bold text-amber-50 truncate">
                  Всемирная ёлка подарков
                </h1>
              </div>
              <div className="flex items-center gap-1 mt-0.5 text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/40 text-emerald-300 font-semibold whitespace-nowrap">
                  🛡️ 18+
                </span>
                {isOfflineMode && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-400/40 text-amber-300 font-semibold whitespace-nowrap">
                    ⚠️ Демо-режим
                  </span>
                )}
                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-mono whitespace-nowrap">
                  🌲 Ярус {currentTier}
                </span>
                <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-sky-300 font-mono whitespace-nowrap">
                  🧊 {totalVoxelsOnTree}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsWeatherDrawerOpen((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition whitespace-nowrap shrink-0 ${
                isWeatherDrawerOpen
                  ? "bg-amber-400 text-slate-950 border-amber-200 shadow-md"
                  : "bg-slate-900/90 text-sky-200 border-sky-400/35 hover:border-amber-400/50"
              }`}
            >
              🌨 Погода {activeWeatherPreset.temp} {isWeatherDrawerOpen ? "▲" : "▼"}
            </button>
          </div>

          {/* Правый блок: таймер Кольца Чудес + кнопка Создать шар (никогда не перекрывают левый блок) */}
          <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
            <button
              type="button"
              onClick={() => setIsRingModalOpen(true)}
              className="bg-[#0b1528]/85 backdrop-blur-xl border border-amber-400/40 rounded-2xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-right shadow-2xl whitespace-nowrap"
            >
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-amber-400 font-semibold">
                🦉 Кольцо Чудес
              </div>
              <div className="text-[11px] sm:text-xs font-mono font-bold text-amber-50">
                ⏳ {countdownText}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsWorkshopOpen(true)}
              className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold text-xs sm:text-sm shadow-xl whitespace-nowrap"
            >
              🤲 <span className="hidden xs:inline">Создать</span> шар
            </button>
          </div>
        </div>

        {/* Быстрые кнопки навигации по высоте Ели и звука камина (в одну аккуратную строчку) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pointer-events-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              scrollTargetRef.current = 2.0;
            }}
            className="px-2.5 py-1 rounded-xl bg-[#091224]/85 backdrop-blur-md border border-amber-400/30 text-amber-200 text-[11px] whitespace-nowrap shrink-0"
          >
            ✨ К вершине
          </button>
          <button
            type="button"
            onClick={() => {
              scrollTargetRef.current = 56.0;
            }}
            className="px-2.5 py-1 rounded-xl bg-[#091224]/85 backdrop-blur-md border border-amber-400/30 text-emerald-300 text-[11px] whitespace-nowrap shrink-0"
          >
            🏮 Поляна и фонари
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !isHearthSoundOn;
              setIsHearthSoundOn(next);
              musicBoxSynth.toggleCozyHearthAmbient(next);
            }}
            className={`px-2.5 py-1 rounded-xl border text-[11px] font-semibold whitespace-nowrap shrink-0 ${
              isHearthSoundOn
                ? "bg-amber-500/30 border-amber-400 text-amber-200"
                : "bg-[#091224]/85 border-slate-700 text-slate-300"
            }`}
          >
            🔥 Камин {isHearthSoundOn ? "ВКЛ" : ""}
          </button>
          <button
            type="button"
            onClick={toggleVoice}
            aria-pressed={isVoiceOn}
            title={isVoiceOn ? "Выключить голос Деда Мороза" : "Включить голос Деда Мороза"}
            className={`px-2.5 py-1 rounded-xl border text-[11px] font-semibold whitespace-nowrap shrink-0 ${
              isVoiceOn
                ? "bg-red-500/25 border-red-300/70 text-red-100"
                : "bg-[#091224]/85 border-slate-700 text-slate-300"
            }`}
          >
            🎅 Голос {isVoiceOn ? "ВКЛ" : "выкл"}
          </button>
          <button
            type="button"
            onClick={() =>
              spawnOwlRef.current?.({
                handshake_id: `test-${Date.now()}`,
                from_city: "Мирный",
                to_city: "Санкт-Петербург",
              })
            }
            className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-300 text-[11px] font-semibold whitespace-nowrap shrink-0"
          >
            🦉 Полёт совы
          </button>
          <button
            type="button"
            onClick={() => setIsWelcomeOpen(true)}
            className="px-2.5 py-1 rounded-xl bg-[#091224]/85 backdrop-blur-md border border-sky-400/35 text-sky-200 text-[11px] font-semibold whitespace-nowrap shrink-0"
          >
            ❓ Как это работает
          </button>
        </div>

        {/* Выпадающая панель выбора погоды и интенсивности снегопада (открывается по кнопке «🌨 Погода») */}
        {isWeatherDrawerOpen && (
          <div className="bg-[#0a1326]/95 backdrop-blur-xl border border-amber-400/45 rounded-2xl p-3 shadow-2xl max-w-md pointer-events-auto space-y-2.5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
              <span>🌨 Атмосфера и рождественский снег</span>
              <button
                type="button"
                onClick={() => setIsWeatherDrawerOpen(false)}
                className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]"
              >
                Скрыть ✕
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
              {CHRISTMAS_ATMOSPHERE_PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => setWeatherPresetId(pr.id)}
                  className={`px-2 py-1.5 rounded-xl text-[10px] font-semibold border transition truncate ${
                    weatherPresetId === pr.id
                      ? "bg-amber-400 text-slate-950 border-amber-200 shadow-md"
                      : "bg-slate-900/90 text-slate-300 border-slate-700 hover:border-amber-400/40"
                  }`}
                >
                  {pr.title}
                </button>
              ))}
            </div>

            <div className="bg-slate-950/85 border border-sky-400/25 rounded-xl p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-sky-200 font-semibold">
                  ❄️ Интенсивность снегопада:
                </span>
                <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono font-bold text-[10px]">
                  {Math.round(snowDensityMultiplier * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={3.0}
                step={0.1}
                value={snowDensityMultiplier}
                onChange={(e) =>
                  setSnowDensityMultiplier(Number(e.target.value))
                }
                className="w-full accent-sky-400 cursor-pointer h-1.5 rounded-lg"
              />
              <div className="flex items-center justify-between gap-1 pt-0.5">
                {[
                  { label: "Штиль 0%", val: 0 },
                  { label: "Лёгкий 80%", val: 0.8 },
                  { label: "Густой 150%", val: 1.5 },
                  { label: "Буран 300%", val: 3.0 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setSnowDensityMultiplier(preset.val)}
                    className={`flex-1 py-0.5 px-1.5 rounded text-[9px] font-semibold border transition whitespace-nowrap ${
                      Math.abs(snowDensityMultiplier - preset.val) < 0.08
                        ? "bg-sky-400 text-slate-950 border-sky-200"
                        : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsForegroundSnowOn((v) => !v)}
              className={`w-full py-1.5 px-2.5 rounded-xl border text-[10px] font-semibold whitespace-nowrap ${
                isForegroundSnowOn
                  ? "bg-sky-500/25 border-sky-400 text-sky-200"
                  : "bg-slate-900 border-slate-700 text-slate-400"
              }`}
            >
              ❄️ Резные снежинки у экрана: {isForegroundSnowOn ? "ВКЛ" : "ВЫКЛ"}
            </button>
          </div>
        )}
      </div>
      )}

      {owlBanner && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-40 pointer-events-none animate-bounce">
          <div className="flex items-center gap-3.5 px-6 py-3.5 rounded-2xl bg-[#091224]/95 border-2 border-amber-400/70 shadow-2xl">
            <span className="text-3xl">🦉</span>
            <div>
              <div className="text-[10px] uppercase text-amber-300 font-bold">
                Свершилось Двойное Рукопожатие Мастеров!
              </div>
              <div className="font-serif text-lg font-bold text-white">
                {owlBanner.from_city} ⇄ {owlBanner.to_city}
              </div>
            </div>
          </div>
        </div>
      )}

      <GreetingWave raised={Boolean(selectedGift && LOOK_NEW)} />

      {selectedGift && LOOK_NEW && (
        <CompactGiftCard
          key={selectedGift.id}
          gift={selectedGift}
          isPlaying={isSelectedGiftPlaying}
          isLooping={audioPlaybackState.isLooping}
          playStep={audioPlaybackState.step}
          isOwn={myGiftIds.has(selectedGift.id)}
          isLit={litGiftIds.has(selectedGift.id)}
          isReported={reportedGiftIds.has(selectedGift.id)}
          candlesLeft={selectedGift.offline ? null : candleQuota.remaining}
          badge={
            candleLeaders.yesterday_winner?.gift_id === selectedGift.id
              ? "👑 Шар дня"
              : candleLeaders.today[0]?.gift_id === selectedGift.id
              ? "★ лидер дня"
              : ""
          }
          onPlay={() =>
            musicBoxSynth.toggleMelody(
              selectedGift.id,
              selectedGift.melody.tempo_bpm,
              selectedGift.melody.celesta_track,
              selectedGift.melody.harp_track,
              selectedGift.melody.cello_track,
              selectedGift.melody.flute_track,
              selectedGift.melody.drum_track,
              null,
              selectedGift.melody.voices
            )
          }
          onToggleLoop={() => musicBoxSynth.setLooping(!audioPlaybackState.isLooping)}
          onCandle={handleLightCandle}
          rank={selectedGift.coordinates.sequence_number + 1}
          total={giftsMapRef.current.size}
          onRankUp={() => handleStepNeighborGift(-1)}
          onRankDown={() => handleStepNeighborGift(1)}
          onClose={() => {
            musicBoxSynth.stop();
            setSelectedGift(null);
          }}
          onInspect={() => setIsInspectModalOpen(true)}
          onNft={() => setNftModalState({ isOpen: true, gift: selectedGift, recipientCity: null })}
          onReport={handleReportGift}
          onEdit={() => handleOpenEdit(selectedGift.id)}
          onShare={() => setInviteGift(selectedGift)}
        />
      )}

      {selectedGift && !LOOK_NEW && (
        <div className="fixed bottom-2.5 right-2.5 left-2.5 md:left-auto md:w-[450px] wfg-mh-75 overflow-y-auto bg-[#0b1528]/92 backdrop-blur-xl border border-amber-400/45 rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-2xl z-30">
          <div className="flex justify-between items-center gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 whitespace-nowrap">
                  ✨ {selectedGift.quality_score}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/40 whitespace-nowrap">
                  🕯 {selectedGift.candles_count}
                </span>
                <h3 className="font-serif text-sm sm:text-lg font-bold text-amber-50 truncate">
                  «{selectedGift.card_preview.teaser_tag}»
                </h3>
              </div>
              <div className="text-[11px] text-slate-300 truncate mt-0.5">
                Мастер: <strong className="text-white">{selectedGift.card_preview.author_display_name}</strong> ({selectedGift.card_preview.city})
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* На мобильных кнопка разворачивания/сворачивания 3D-превью шара */}
              <button
                type="button"
                onClick={() => setIsMobileCardExpanded((v) => !v)}
                className="md:hidden px-2 py-1 rounded-lg bg-slate-800 text-amber-300 border border-amber-400/30 text-[10px] font-semibold whitespace-nowrap"
              >
                {isMobileCardExpanded ? "Свернуть ▲" : "3D-Шар ▼"}
              </button>
              <button
                type="button"
                title="Предыдущий шар на спирали"
                onClick={() => handleStepNeighborGift(-1)}
                className="text-slate-300 hover:text-amber-300 text-xs w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-800/90 flex items-center justify-center"
              >
                ◀
              </button>
              <button
                type="button"
                title="Следующий шар на спирали"
                onClick={() => handleStepNeighborGift(1)}
                className="text-slate-300 hover:text-amber-300 text-xs w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-800/90 flex items-center justify-center"
              >
                ▶
              </button>
              <button
                type="button"
                onClick={() => {
                  musicBoxSynth.stop();
                  setSelectedGift(null);
                }}
                className="text-slate-400 hover:text-white text-xs w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-800 flex items-center justify-center"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Детальная витрина шара: всегда видна на ПК, а на телефоне открывается по кнопке «3D-Шар ▼», чтобы не закрывать Ель */}
          <div
            className={`${
              isMobileCardExpanded ? "flex" : "hidden md:flex"
            } mt-2.5 p-3 rounded-2xl bg-[#050a14]/90 border border-amber-500/25 flex-col sm:flex-row items-center gap-3.5`}
          >
            <VoxelSnowglobe3DViewer
              voxels={selectedGift.snowglobe?.voxels}
              baseMaterial={selectedGift.snowglobe?.base_material || "mahogany"}
              glitterColor={selectedGift.snowglobe?.glitter_color || "#fde047"}
              engravingText={selectedGift.snowglobe?.engraving_text}
              size="sm"
            />
            <div className="flex-1 text-xs space-y-1.5 w-full">
              <p className="text-slate-300">
                Тотем:{" "}
                <span className="text-amber-300">
                  {selectedSealMeta?.symbol}{" "}
                  {selectedGift.card_preview.totem_pet}
                </span>
              </p>
              <div className="text-[10px] font-mono text-sky-300 truncate">
                Геном: {selectedGiftGenomeShort}
              </div>

              <button
                type="button"
                onClick={() => setIsInspectModalOpen(true)}
                className="w-full py-1.5 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-amber-400/35 text-amber-200 font-semibold text-xs transition"
              >
                🔍 Осмотреть ручную работу крупным планом
              </button>

              <button
                type="button"
                onClick={() =>
                  setNftModalState({
                    isOpen: true,
                    gift: selectedGift,
                    recipientCity: null,
                  })
                }
                className="w-full py-1.5 px-3 rounded-xl bg-gradient-to-r from-sky-500/25 to-indigo-500/25 hover:from-sky-500/35 hover:to-indigo-500/35 border border-sky-400/50 text-sky-200 font-semibold text-xs transition"
              >
                📜 Паспорт шара и 3D-открытка
              </button>
            </div>
          </div>

          {/* 16-шаговый индикатор проигрывания симфонии */}
          <div className="mt-2.5 bg-[#050a14]/90 border border-slate-800 rounded-xl p-2 space-y-1">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span className="truncate">
                {isSelectedGiftPlaying
                  ? `🎶 Играет шаг ${(audioPlaybackState.step ?? 0) + 1} из 16`
                  : "Тап по шару на Ёлке включает/выключает музыку"}
              </span>
              <button
                type="button"
                onClick={() =>
                  musicBoxSynth.setLooping(!audioPlaybackState.isLooping)
                }
                className={`px-2 py-0.5 rounded font-semibold transition whitespace-nowrap ${
                  audioPlaybackState.isLooping
                    ? "bg-amber-400/25 text-amber-300 border border-amber-400/40"
                    : "bg-slate-900 text-slate-400 hover:text-slate-200"
                }`}
              >
                🔁 Цикл {audioPlaybackState.isLooping ? "ВКЛ" : "ВЫКЛ"}
              </button>
            </div>
            <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1">
              {Array.from({ length: 16 }).map((_, sIdx) => {
                const isActive =
                  isSelectedGiftPlaying && audioPlaybackState.step === sIdx;
                return (
                  <div
                    key={sIdx}
                    className={`h-1.5 rounded-full transition ${
                      isActive
                        ? "bg-amber-400 scale-y-125 shadow-[0_0_8px_#fbbf24]"
                        : sIdx % 4 === 0
                        ? "bg-slate-700"
                        : "bg-slate-800"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() =>
                musicBoxSynth.toggleMelody(
                  selectedGift.id,
                  selectedGift.melody.tempo_bpm,
                  selectedGift.melody.celesta_track,
                  selectedGift.melody.harp_track,
                  selectedGift.melody.cello_track,
                  selectedGift.melody.flute_track,
                  selectedGift.melody.drum_track,
                  null,
                  selectedGift.melody.voices
                )
              }
              className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold whitespace-nowrap transition ${
                isSelectedGiftPlaying
                  ? "bg-rose-500 hover:bg-rose-400 border-rose-300 text-white"
                  : "bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-400/30"
              }`}
            >
              {isSelectedGiftPlaying
                ? "⏹ Стоп"
                : "▶ Слушать (5 дорожек)"}
            </button>
            <button
              type="button"
              disabled={litGiftIds.has(selectedGift.id) || myGiftIds.has(selectedGift.id)}
              onClick={handleLightCandle}
              className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-bold text-xs whitespace-nowrap disabled:opacity-60"
            >
              {myGiftIds.has(selectedGift.id)
                ? "🤲 Ваш шар"
                : litGiftIds.has(selectedGift.id)
                ? "🕯 Свеча горит"
                : "🕯 Зажечь свечу"}
            </button>
            {!selectedGift.offline && (
              <button
                type="button"
                title="Пожаловаться на неуместное содержимое"
                aria-label="Пожаловаться на шар"
                disabled={reportedGiftIds.has(selectedGift.id)}
                onClick={handleReportGift}
                className="py-2 px-2.5 rounded-xl border border-slate-700 bg-slate-900 text-slate-400 hover:text-rose-300 disabled:opacity-50 text-xs"
              >
                {reportedGiftIds.has(selectedGift.id) ? "✓" : "⚑"}
              </button>
            )}
          </div>
        </div>
      )}

      {isInspectModalOpen && selectedGift && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#030712]/90 backdrop-blur-xl sm:p-4" role="dialog" aria-modal="true" aria-label="Рассмотреть шар">
          <div className="bg-[#091224] border border-amber-400/50 rounded-t-3xl sm:rounded-3xl p-5 max-w-md w-full flex flex-col items-center space-y-4 shadow-2xl wfg-mh-92 overflow-y-auto wfg-safe-b">
            <div className="wfg-sticky-head w-full flex items-center justify-between self-stretch">
              <span className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
                🤲 Рассмотреть шар
              </span>
              <button
                type="button"
                onClick={() => setIsInspectModalOpen(false)}
                aria-label="Закрыть"
                className="w-10 h-10 rounded-xl bg-slate-800 text-slate-200 text-lg"
              >
                ✕
              </button>
            </div>
            <h3 className="font-serif text-2xl font-bold text-white text-center">
              «{selectedGift.card_preview.teaser_tag}»
            </h3>
            <VoxelSnowglobe3DViewer
              voxels={selectedGift.snowglobe?.voxels}
              baseMaterial={selectedGift.snowglobe?.base_material}
              glitterColor={selectedGift.snowglobe?.glitter_color}
              engravingText={selectedGift.snowglobe?.engraving_text}
              size="lg"
            />
            <button
              type="button"
              onClick={() => {
                setIsInspectModalOpen(false);
                setNftModalState({
                  isOpen: true,
                  gift: selectedGift,
                  recipientCity: null,
                });
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
            >
              📜 Паспорт шара и 3D-открытка
            </button>
          </div>
        </div>
      )}

      {/* Модальное окно Мастерской 3D-Шара и 5-дорожечной Симфонии */}
      {workshopMounted && (
        <React.Suspense fallback={isWorkshopOpen ? <WorkshopLoading /> : null}>
          <GiftWorkshopModal
            isOpen={isWorkshopOpen}
            onClose={() => {
              setIsWorkshopOpen(false);
              setEditingGift(null);
            }}
            onGiftCreated={handleGiftCreated}
            onGiftUpdated={handleGiftUpdated}
            editGift={editingGift}
            advent={advent}
            remainingGifts={isOfflineMode ? null : Math.max(0, maxGifts - myGiftIds.size)}
            maxGifts={maxGifts}
          />
        </React.Suspense>
      )}

      {midnightShow && (
        <React.Suspense fallback={null}>
          <MidnightShow
            key={midnightShow.key}
            mode={midnightShow.mode}
            startAtMs={serverUnlockAtMs ?? UNLOCK_TARGET_MS}
            nowOffsetMs={clockOffsetMs}
            onOwl={() => musicBoxSynth.playOwlChime()}
            fireworks3d={fireworksRef.current}
            getAudioContext={() => {
              musicBoxSynth.init();
              return musicBoxSynth.ctx;
            }}
            onDone={(mode) => {
              setMidnightShow(null);
              if (mode === "live") setIsRingModalOpen(true);
            }}
          />
        </React.Suspense>
      )}

      {isAdventOpen && (
        <AdventModal today={adventDay} opened={adventOpened} onOpen={openAdventWindow} onClose={() => setIsAdventOpen(false)} />
      )}
      {isTelegramOpen && (
        <TelegramSheet
          status={telegramStatus}
          maxStatus={maxStatus}
          hasGift={myGiftIds.size > 0}
          onClose={() => setIsTelegramOpen(false)}
          onConnect={async (kind) => {
            // окно открываем сразу (в обработчике клика), иначе браузер его заблокирует
            const win = window.open("about:blank", "_blank");
            try {
              const { url } = await (kind === "max" ? apiCreateMaxLink() : apiCreateTelegramLink());
              if (win) win.location.href = url;
              else window.location.href = url;
              showToast(`Нажмите «Старт» в ${kind === "max" ? "MAX" : "Telegram"} — и уведомления подключатся 🔔`, "info");
              window.setTimeout(refreshTelegram, 15000);
            } catch (err) {
              win?.close();
              showToast(err.message || "Не удалось подключить бота", "warn");
            }
          }}
          onDisconnect={async (kind) => {
            await (kind === "max" ? apiDeleteMaxLink() : apiDeleteTelegramLink()).catch(() => {});
            refreshTelegram();
          }}
        />
      )}
      {isAchOpen && <AchievementsModal data={achievements} onClose={() => setIsAchOpen(false)} />}

      {memorySheet && (
        <React.Suspense fallback={<WorkshopLoading text="🕊 Открываем Ярус памяти…" />}>
        <MemorySheet
          openId={memorySheet.openId || null}
          kinToken={memorySheet.openId ? deepLinkMemoryKin() : ""}
          startCreate={Boolean(memorySheet.create)}
          onClose={() => {
            setMemorySheet(null);
            if (deepLinkMemoryId()) window.history.replaceState(null, "", "/");
          }}
          onChanged={reloadMemorials}
          onShowOnTree={showMemoryOnTree}
          player={memorialPlayer}
        />
        </React.Suspense>
      )}

      {myGiftsSheet && (
        <MyGiftsSheet
          key={myGiftsSheet}
          data={collection}
          loading={collectionLoading}
          error={collectionError}
          onRetry={() => openMyGifts(myGiftsSheet)}
          initialTab={myGiftsSheet}
          litToday={litGiftIds}
          candlesLeft={candleQuota.remaining}
          onClose={() => setMyGiftsSheet(null)}
          onCreate={() => {
            setMyGiftsSheet(null);
            setIsWorkshopOpen(true);
          }}
          onShow={(id) => {
            if (focusGiftById(id)) setMyGiftsSheet(null);
          }}
          onShare={(g) => setInviteGift(giftNodeFromDTO(g))}
          onEdit={(id) => {
            setMyGiftsSheet(null);
            handleOpenEdit(id);
          }}
        />
      )}

      {inviteGift && (
        <InviteSheet
          gift={inviteGift}
          isOwn={myGiftIds.has(inviteGift.id)}
          onClose={() => setInviteGift(null)}
        />
      )}

      <WelcomeGuideModal
        isOpen={isWelcomeOpen}
        onClose={closeWelcome}
        onStart={() => {
          closeWelcome();
          setIsWorkshopOpen(true);
        }}
        maxGifts={maxGifts}
      />

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 -translate-x-1/2 z-[60] max-w-[92vw] sm:max-w-md pointer-events-none ${LOOK_NEW ? "top-20" : "bottom-24 md:bottom-6"}`}
        >
          <div
            className={`px-4 py-2.5 rounded-2xl border shadow-2xl backdrop-blur-xl text-xs sm:text-sm leading-snug ${
              toast.tone === "success"
                ? "bg-emerald-950/90 border-emerald-400/50 text-emerald-100"
                : toast.tone === "warn"
                ? "bg-rose-950/90 border-rose-400/50 text-rose-100"
                : "bg-[#0b1528]/95 border-amber-400/50 text-amber-50"
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      {/* Модальное окно Кольца Чудес и Новогодней Распаковки */}
      <MiracleRingModal
        isOpen={isRingModalOpen}
        onClose={() => setIsRingModalOpen(false)}
        myUserId={myUserId}
        myGift={myHungGift || selectedGift}
        isOfflineMode={isOfflineMode}
        countdownText={countdownText}
        isUnlocked={(serverUnlockAtMs ?? UNLOCK_TARGET_MS) <= Date.now() + clockOffsetMs}
        unlockAtMs={serverUnlockAtMs ?? UNLOCK_TARGET_MS}
        onTriggerOwlFlight={(payload) => spawnOwlRef.current?.(payload)}
        onOpenNftPassport={(giftNode, recipientCity) => {
          setIsRingModalOpen(false);
          setNftModalState({
            isOpen: true,
            gift: giftNode,
            recipientCity,
          });
        }}
      />

      {/* Паспорт шара и 3D-открытка */}
      <NftRelicPassportModal
        isOpen={nftModalState.isOpen}
        onClose={() =>
          setNftModalState({ isOpen: false, gift: null, recipientCity: null })
        }
        gift={nftModalState.gift}
        recipientCity={nftModalState.recipientCity}
      />
    </div>
  );
}