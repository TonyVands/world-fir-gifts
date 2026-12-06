import { computeDeterministicGenomeHash } from "./genome.js";
import { SEASON_YEAR } from "./season.js";
import { BASE_MATERIALS, WAX_SEALS, WAX_SEAL_MAP, computeAntiSybilScoreDetails } from "./craft.js";
import { VOICE_BY_ID } from "./music.js";

// Ссылка «открыть этот шар на Ёлке»: /g/<id>
export function giftShareUrl(gift) {
  const origin =
    typeof window !== "undefined" && window.location?.origin ? window.location.origin : "https://elkamira.ru";
  return gift?.id && !gift.offline ? `${origin}/g/${encodeURIComponent(gift.id)}` : origin;
}

export function buildNftRelicMetadata(gift, recipientCity = null) {
  const genomeHash = gift?.genome_hash || computeDeterministicGenomeHash(gift);
  const seq = gift?.coordinates?.sequence_number ?? 0;
  const tier = gift?.coordinates?.tier_index ?? 0;
  const voxels = gift?.snowglobe?.voxels || [];
  const uniqueColors = new Set(voxels.map((v) => v.color)).size;

  const scoreDetails = computeAntiSybilScoreDetails({
    wishCharCount: gift?.wish_char_count || 180,
    celestaTrack: gift?.melody?.celesta_track || [],
    harpTrack: gift?.melody?.harp_track || [],
    celloTrack: gift?.melody?.cello_track || [],
    fluteTrack: gift?.melody?.flute_track || [],
    voxelsCount: voxels.length,
    engravingText: gift?.snowglobe?.engraving_text || "",
    candlesCount: gift?.candles_count || 0,
  });

  const activeInstruments = [];
  const voicesMap = gift?.melody?.voices || {};
  for (const slot of ["celesta", "harp", "cello", "flute"]) {
    if ((gift?.melody?.[`${slot}_track`] || []).some((n) => n > 0)) {
      activeInstruments.push(VOICE_BY_ID[voicesMap[slot] || slot]?.name || slot);
    }
  }
  if ((gift?.melody?.drum_track || []).some((n) => n > 0))
    activeInstruments.push("Бубенцы и ритм");

  const baseMatObj =
    BASE_MATERIALS.find((b) => b.id === gift?.snowglobe?.base_material) ||
    BASE_MATERIALS[0];
  const sealObj =
    WAX_SEAL_MAP[gift?.packaging?.wax_seal_stamp] || WAX_SEALS[0];

  const tokenId = `WFG${SEASON_YEAR}-${String(seq).padStart(4, "0")}-${genomeHash
    .slice(2, 8)
    .toUpperCase()}`;

  return {
    // Это не токен в блокчейне, а «паспорт» шара: метаданные в формате,
    // совместимом с ERC-721 metadata JSON, — их можно выпустить как NFT позже.
    standard: "World Fir Gifts relic passport v1 (ERC-721 metadata JSON compatible, not minted)",
    token_id: tokenId,
    genome_sha256: genomeHash,
    name: `Хрустальный Шар #${seq} • ${gift?.card_preview?.teaser_tag || "Дар Севера"}`,
    description: `Ручная работа человека на Всемирной ёлке подарков (World Fir Gifts ${SEASON_YEAR}). Гравировка на подиуме: «${
      gift?.snowglobe?.engraving_text || `Свет ${SEASON_YEAR}`
    }». Автор: ${gift?.card_preview?.author_display_name || "Хранитель"} (г. ${
      gift?.card_preview?.city || "Мирный"
    })${recipientCity ? ` ⇄ Получатель в г. ${recipientCity}` : ""}.`,
    external_url: giftShareUrl(gift),
    soulbound: true,
    human_crafted: true,
    edition: "1 of 1 (Hand-Crafted Voxel & 5-Track Audio Artifact)",
    attributes: [
      { trait_type: "Эшелон Света", value: scoreDetails.echelon.title },
      { trait_type: "Индекс Тепла (LightScore)", value: scoreDetails.total },
      { trait_type: "Ярус Спирали Фибоначчи", value: tier },
      { trait_type: "Слот на Мировой Ёлке", value: `#${seq}` },
      { trait_type: "Уложено 3D-вокселей", value: voxels.length },
      { trait_type: "Палитра минералов", value: `${uniqueColors} оттенков` },
      { trait_type: "Материал подиума", value: baseMatObj.title },
      {
        trait_type: "Оркестр шкатулки",
        value: activeInstruments.join(", ") || "Челеста",
      },
      {
        trait_type: "Темп симфонии",
        value: `${gift?.melody?.tempo_bpm || 104} BPM`,
      },
      { trait_type: "Сургучная печать", value: sealObj.title },
      { trait_type: "Свечей Ожидания", value: gift?.candles_count || 0 },
    ],
    onchain_genome: {
      voxels,
      base_material: gift?.snowglobe?.base_material || "mahogany",
      base_color_hex: baseMatObj.color,
      glitter_color: gift?.snowglobe?.glitter_color || "#fde047",
      engraving_text: gift?.snowglobe?.engraving_text || `Свет ${SEASON_YEAR}`,
      melody: gift?.melody,
    },
  };
}

// Пользовательские строки (бирка, имя, город) попадают в скачиваемый HTML —
// экранируем, чтобы «<script>» в бирке не исполнился у получателя файла.
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function generateStandalone3DCapsuleHtml(nftMeta) {
  // JSON внутри <script>: экранируем «<» и разделители строк, чтобы нельзя было закрыть тег.
  const genomeJson = JSON.stringify(nftMeta)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(nftMeta.name)} — 3D-открытка (${escapeHtml(nftMeta.token_id)})</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: radial-gradient(circle at 50% 25%, #0f172a 0%, #030712 100%);
      color: #f8fafc;
      font-family: system-ui, -apple-system, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .card {
      max-width: 560px;
      width: 100%;
      background: rgba(9, 18, 36, 0.92);
      border: 1px solid rgba(251, 191, 36, 0.45);
      border-radius: 24px;
      padding: 24px;
      box-shadow: 0 0 60px rgba(245, 158, 11, 0.18);
      text-align: center;
    }
    .badge {
      display: inline-block;
      font-size: 11px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #fbbf24;
      background: rgba(251, 191, 36, 0.12);
      border: 1px solid rgba(251, 191, 36, 0.35);
      padding: 4px 12px;
      border-radius: 999px;
      margin-bottom: 10px;
    }
    h1 { font-size: 22px; color: #fef3c7; margin-bottom: 6px; }
    .desc { font-size: 13px; color: #94a3b8; line-height: 1.5; margin-bottom: 16px; }
    #canvas-wrap {
      width: 300px;
      height: 300px;
      margin: 0 auto 14px;
      border-radius: 20px;
      border: 1px solid rgba(251, 191, 36, 0.3);
      background: radial-gradient(circle, #0b1528 0%, #040812 100%);
      cursor: grab;
      overflow: hidden;
    }
    .hash {
      font-family: monospace;
      font-size: 11px;
      color: #38bdf8;
      background: #020617;
      padding: 8px 10px;
      border-radius: 10px;
      word-break: break-all;
      margin-bottom: 14px;
      border: 1px solid #1e293b;
    }
    .btn {
      background: linear-gradient(90deg, #fbbf24, #f59e0b);
      color: #020617;
      border: none;
      font-weight: 700;
      padding: 12px 20px;
      border-radius: 14px;
      cursor: pointer;
      font-size: 13px;
      width: 100%;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      margin-top: 16px;
      text-align: left;
    }
    .trait {
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 10px;
      padding: 8px 10px;
    }
    .trait-k { font-size: 10px; color: #94a3b8; text-transform: uppercase; }
    .trait-v { font-size: 12px; color: #fef08a; font-weight: 700; margin-top: 2px; }
    .link { display: block; margin-top: 14px; font-size: 12px; color: #fbbf24; }
    .offline { padding: 110px 20px; font-size: 12px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">🤲 Ручная Работа Человека • ${escapeHtml(nftMeta.token_id)}</div>
    <h1>${escapeHtml(nftMeta.name)}</h1>
    <p class="desc">${escapeHtml(nftMeta.description)}</p>
    <div id="canvas-wrap" title="Крутите шар мышью или пальцем"></div>
    <div class="hash">GENOME SHA-256: ${escapeHtml(nftMeta.genome_sha256)}</div>
    <button class="btn" id="play-btn">▶ Прослушать мелодию шкатулки</button>
    <div class="grid" id="traits"></div>
    <a class="link" href="${escapeHtml(nftMeta.external_url)}" target="_blank" rel="noopener">🎄 Открыть шар на Всемирной ёлке</a>
  </div>
  <script>
    const META = ${genomeJson};
    const traitsEl = document.getElementById("traits");
    META.attributes.slice(0, 8).forEach(a => {
      const d = document.createElement("div");
      d.className = "trait";
      const k = document.createElement("div");
      k.className = "trait-k";
      k.textContent = String(a.trait_type);
      const v = document.createElement("div");
      v.className = "trait-v";
      v.textContent = String(a.value);
      d.append(k, v);
      traitsEl.appendChild(d);
    });

    const FREQS = {0:0,1:261.63,2:293.66,3:329.63,4:392,5:440,6:493.88,7:523.25,8:587.33,9:659.25,10:783.99,11:880,12:987.77,13:1046.5,14:1174.66,15:349.23,16:369.99,17:415.3,18:698.46};
    let audioCtx = null;
    function drum(ctx, kind, t) {
      // простая «шкатулочная» перкуссия: бочка — синус вниз, остальное — шум
      if (kind === 1) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(140, t);
        o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
        g.gain.setValueAtTime(0.35, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.22);
        return;
      }
      const len = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf;
      f.type = kind === 2 ? "bandpass" : "highpass";
      f.frequency.value = kind === 2 ? 1800 : 6000;
      g.gain.value = kind === 2 ? 0.25 : 0.12;
      src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(t);
    }
    document.getElementById("play-btn").onclick = () => {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
      audioCtx = audioCtx || new AudioCtx();
      const ctx = audioCtx;
      if (ctx.state === "suspended") ctx.resume();
      const mel = META.onchain_genome.melody || {};
      const cTrack = mel.celesta_track || [];
      const stepsCount = cTrack.length || 16;
      const stepSec = 60 / (mel.tempo_bpm || 104) / 2;
      const now = ctx.currentTime + 0.05;
      for (let s = 0; s < stepsCount; s++) {
        const t = now + s * stepSec;
        [["celesta_track", "sine", 1], ["harp_track", "triangle", 0.5], ["cello_track", "sawtooth", 0.5], ["flute_track", "sine", 1.5]].forEach(([k, type, mult]) => {
          const n = (mel[k] || [])[s] || 0;
          if (n > 0 && FREQS[n]) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(FREQS[n] * mult, t);
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(type === "sawtooth" ? 0.07 : 0.14, t + 0.03);
            g.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 1.4);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(t); osc.stop(t + stepSec * 1.5);
          }
        });
        const dh = (mel.drum_track || [])[s] || 0;
        if (dh > 0) drum(ctx, dh, t);
      }
    };

    const wrap = document.getElementById("canvas-wrap");
    if (!window.THREE) {
      // нет интернета для three.js — мелодия и паспорт всё равно работают
      wrap.innerHTML = '<div class="offline">3D-вид загрузится при подключении к интернету</div>';
    } else {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 1.8, 12.2);
    camera.lookAt(0, -0.3, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(300, 300);
    wrap.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight("#ffffff", 1.5));
    const dl = new THREE.DirectionalLight("#fef08a", 2.2);
    dl.position.set(8, 14, 10);
    scene.add(dl);

    const root = new THREE.Group();
    scene.add(root);

    const baseMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.85, 1.4, 32),
      new THREE.MeshStandardMaterial({ color: META.onchain_genome.base_color_hex || "#451a03", roughness: 0.4, metalness: 0.35 })
    );
    baseMesh.position.y = -3.1;
    root.add(baseMesh);

    const vSize = 0.52;
    const bGeo = new THREE.BoxGeometry(vSize * 0.96, vSize * 0.96, vSize * 0.96);
    (META.onchain_genome.voxels || []).forEach(v => {
      const m = new THREE.Mesh(bGeo, new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.3 }));
      m.position.set((v.x - 3.5) * vSize, -2.05 + v.y * vSize, (v.z - 3.5) * vSize);
      root.add(m);
    });

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.65, 32, 24),
      new THREE.MeshPhongMaterial({ color: "#e0f2fe", transparent: true, opacity: 0.22, shininess: 120 })
    );
    dome.position.y = 0.45;
    root.add(dome);

    let drag = false, px = 0, py = 0, ry = 0.5, rx = 0.12;
    wrap.style.touchAction = "none";
    wrap.onpointerdown = e => { drag = true; px = e.clientX; py = e.clientY; };
    window.onpointermove = e => {
      if (!drag) return;
      ry += (e.clientX - px) * 0.015;
      rx = Math.max(-0.45, Math.min(0.6, rx + (e.clientY - py) * 0.01));
      px = e.clientX; py = e.clientY;
    };
    window.onpointerup = () => drag = false;

    function loop() {
      requestAnimationFrame(loop);
      if (!drag) ry += 0.008;
      root.rotation.y = ry;
      root.rotation.x = rx;
      renderer.render(scene, camera);
    }
    loop();
    }
  </script>
</body>
</html>`;
}

export function triggerBrowserFileDownload(filename, contentStr, mimeType) {
  const blob = new Blob([contentStr], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Safari/Firefox не успевают начать скачивание, если отозвать ссылку сразу
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}