// ============================================================================
// «Пиксельный мир» (прототип v19): воксельная ель в стиле жителей площади.
// ----------------------------------------------------------------------------
// Ель повторяет ту же огибающую (envelopeRadius), что и реалистичная, поэтому
// шары, Ярус памяти, салют и камера работают без изменений. Интерфейс объекта
// совпадает с createRealisticFir: group, uniforms, setGiftHangers, setQuality,
// setGarlandMode, setGarlandGlow, setPointScale, update, dispose, foliage, stats.
//
// Производительность: все кубики кроны — один InstancedMesh; внутренние
// кубики (со всех шести сторон закрытые соседями) отбрасываются.
// ============================================================================
import * as THREE from "three";
import { envelopeRadius, mulberry32, SNOW_Y } from "./realisticFir.js";

export const TREE_TOP_Y = 59.0;

// Палитра хвои — от тени у ствола к свету на кончиках лап
const NEEDLES = ["#123f2a", "#17543a", "#1e6b45", "#27824f", "#33995a", "#4fb36b"];
const SNOW = ["#dfe8f7", "#d3deef", "#e9f0fb"];
const TRUNK = ["#3b2414", "#4a2e19", "#2f1c10"];
const BAUBLES = ["#e23b3b", "#f2c14e", "#3b82f6", "#e6edf7", "#c026d3", "#f97316"];
const RETRO = ["#ff4d4d", "#ffd84d", "#4dd2ff", "#7dff6a", "#ff7ad9"];
const ICE = ["#bfe6ff", "#dff3ff", "#9fd3ff", "#ffffff"];
const WARM = "#ffcf7a";

const _c = new THREE.Color();
const _m = new THREE.Object3D();

const key = (x, y, z) => `${x},${y},${z}`;

/**
 * Клетки воксельной ели: ярусы-«юбки» с ровным пилообразным профилем.
 * radiusAt(yFromTop) — огибающая; возвращает видимые клетки {x,y,z,kind,t,edge}.
 */
export function voxelFirCells({ height, baseY, voxel, rnd, radiusAt, tiers = 12, trunkTo = 3.2 }) {
  const V = voxel;
  const topY = baseY + height;
  const layers = Math.round(height / V);
  // Границы ярусов: снизу крупные, к макушке мельче и чаще
  const bounds = [];
  let acc = 0;
  for (let i = 0; i < tiers; i++) {
    const w = 1.35 - (0.75 * i) / Math.max(1, tiers - 1);
    bounds.push(w);
    acc += w;
  }
  const crownBase = baseY + trunkTo;
  const crownH = topY - crownBase;
  const tierEdges = [crownBase];
  bounds.forEach((w) => tierEdges.push(tierEdges[tierEdges.length - 1] + (w / acc) * crownH));

  // Радиус кроны на высоте y: пила внутри яруса (широко снизу → узко сверху)
  const tierT = (y) => {
    let k = 0;
    while (k < tiers - 1 && y >= tierEdges[k + 1]) k++;
    return (y - tierEdges[k]) / Math.max(1e-6, tierEdges[k + 1] - tierEdges[k]);
  };
  const radius = (y) => {
    if (y < crownBase || y > topY) return 0;
    let k = 0;
    while (k < tiers - 1 && y >= tierEdges[k + 1]) k++;
    const y0 = tierEdges[k];
    const y1 = tierEdges[k + 1];
    const t = (y - y0) / Math.max(1e-6, y1 - y0); // 0 низ яруса … 1 верх
    const env = radiusAt(topY - y);
    const shrink = k === tiers - 1 ? 1 - t * 0.85 : 1 - t * 0.26;
    return Math.max(V * 0.6, env * shrink);
  };

  const filled = new Map();
  for (let j = 0; j <= layers; j++) {
    const y = baseY + j * V;
    const r = radius(y);
    if (r <= 0) continue;
    const rBelow = radius(y - V);
    const rAbove = radius(y + V);
    // толщина кольца закрывает ступени между соседними слоями
    const thick = Math.max(r - rAbove, r - rBelow, 0) + V * 1.6;
    const n = Math.ceil((r + V) / V);
    for (let ix = -n; ix <= n; ix++) {
      for (let iz = -n; iz <= n; iz++) {
        const d = Math.hypot(ix * V, iz * V);
        // неровный край лап: шум по углу и высоте
        const a = Math.atan2(iz, ix);
        const wob = (Math.sin(a * 7 + j * 0.9) + Math.sin(a * 13 - j * 0.5)) * V * 0.35;
        const rr = r + wob;
        if (d > rr || d < rr - thick) continue;
        filled.set(key(ix, j, iz), { x: ix * V, y, z: iz * V, ix, j, iz, edge: d / Math.max(rr, 1e-6), tt: tierT(y) });
      }
    }
  }
  // ствол до нижнего яруса
  const trunkLayers = Math.ceil(trunkTo / V) + 2;
  const tw = Math.max(1, Math.round(0.55 / V));
  for (let j = 0; j <= trunkLayers; j++) {
    for (let ix = -tw; ix <= tw; ix++) {
      for (let iz = -tw; iz <= tw; iz++) {
        if (Math.abs(ix) + Math.abs(iz) > tw + 0.5) continue;
        filled.set(key(ix, j, iz), { x: ix * V, y: baseY + j * V, z: iz * V, ix, j, iz, edge: 0, trunk: true });
      }
    }
  }

  const cells = [];
  for (const c of filled.values()) {
    const hidden =
      filled.has(key(c.ix + 1, c.j, c.iz)) &&
      filled.has(key(c.ix - 1, c.j, c.iz)) &&
      filled.has(key(c.ix, c.j + 1, c.iz)) &&
      filled.has(key(c.ix, c.j - 1, c.iz)) &&
      filled.has(key(c.ix, c.j, c.iz + 1)) &&
      filled.has(key(c.ix, c.j, c.iz - 1));
    if (hidden) continue;
    const open = !filled.has(key(c.ix, c.j + 1, c.iz)); // сверху свободно — сюда ложится снег
    const t = (c.y - baseY) / height;
    let kind = "needle";
    if (c.trunk) kind = "trunk";
    // снег — каймой на нижних «юбках» ярусов и редкими хлопьями выше
    else if (open && c.edge > 0.72 && rnd() < (c.tt < 0.16 ? 0.8 : 0.05)) kind = "snow";
    cells.push({ x: c.x, y: c.y, z: c.z, kind, t, edge: c.edge });
  }
  cells.radius = radius;
  return cells;
}

export function colorFor(cell, rnd, out = _c) {
  if (cell.kind === "snow") return out.set(SNOW[Math.floor(rnd() * SNOW.length)]);
  if (cell.kind === "trunk") return out.set(TRUNK[Math.floor(rnd() * TRUNK.length)]);
  // к краю лапы и к макушке светлее, у ствола темнее
  const light = Math.min(1, Math.max(0, cell.edge * 0.75 + cell.t * 0.25 + (rnd() - 0.5) * 0.25));
  return out.set(NEEDLES[Math.min(NEEDLES.length - 1, Math.floor(light * NEEDLES.length))]);
}

function cubeMesh(cells, voxel, rnd, material) {
  const geo = new THREE.BoxGeometry(voxel, voxel, voxel);
  const mesh = new THREE.InstancedMesh(geo, material, Math.max(1, cells.length));
  cells.forEach((cell, i) => {
    _m.position.set(cell.x, cell.y, cell.z);
    _m.rotation.set(0, 0, 0);
    _m.scale.setScalar(1);
    _m.updateMatrix();
    mesh.setMatrixAt(i, _m.matrix);
    mesh.setColorAt(i, colorFor(cell, rnd));
  });
  mesh.count = cells.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.frustumCulled = false;
  return mesh;
}

// Пиксельная звезда 11×11 (две скрещённые плоскости — видна со всех сторон)
const STAR_ROWS = [
  ".....#.....",
  ".....#.....",
  "....###....",
  "....###....",
  "###########",
  ".#########.",
  "..#######..",
  "..#######..",
  ".####.####.",
  ".###...###.",
  "##.......##",
];

function buildStar(px) {
  const cells = [];
  STAR_ROWS.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch !== "#") return;
      const x = (c - 5) * px;
      const y = (10 - r) * px;
      cells.push([x, y, 0]);
      if (c !== 5) cells.push([0, y, x]);
    });
  });
  const geo = new THREE.BoxGeometry(px, px, px);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd86b").multiplyScalar(2.2), toneMapped: false });
  const mesh = new THREE.InstancedMesh(geo, mat, cells.length);
  cells.forEach(([x, y, z], i) => {
    _m.position.set(x, y, z);
    _m.updateMatrix();
    mesh.setMatrixAt(i, _m.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

export function createVoxelFir({ isMobile = false } = {}) {
  const V = isMobile ? 0.6 : 0.45;
  const rnd = mulberry32(20261231);
  const group = new THREE.Group();
  group.name = "voxelFir";
  const uniforms = { uTime: { value: 0 }, uWind: { value: 1 } };

  // --- крона и ствол ---
  // лёгкое собственное свечение хвои: в ночной сцене воксели не проваливаются в черноту
  const crownMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, flatShading: true, emissive: "#0b2416", emissiveIntensity: 0.6 });
  const cells = voxelFirCells({
    height: TREE_TOP_Y - SNOW_Y,
    baseY: SNOW_Y,
    voxel: V,
    rnd,
    radiusAt: envelopeRadius,
    tiers: isMobile ? 11 : 13,
  });
  // снег — отдельной сеткой с холодным свечением: под тёплым светом сцены он остаётся белым
  const snowMat = new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true, emissive: "#9fb6dc", emissiveIntensity: 0.45 });
  const crown = cubeMesh(cells.filter((c) => c.kind !== "snow"), V, rnd, crownMat);
  const snowCap = cubeMesh(cells.filter((c) => c.kind === "snow"), V, rnd, snowMat);
  group.add(crown, snowCap);

  // --- звезда ---
  const star = new THREE.Group();
  star.add(buildStar(V * 0.62));
  star.position.set(0, TREE_TOP_Y + 0.2, 0);
  group.add(star);
  const starLight = new THREE.PointLight("#ffd27a", 60, 40, 2);
  starLight.position.set(0, TREE_TOP_Y + 3, 0);
  group.add(starLight);

  // --- игрушки: кубики-шары на краях лап ---
  const edgeCells = cells.filter((c) => c.kind !== "trunk" && c.edge > 0.82 && c.y > SNOW_Y + 4 && c.y < TREE_TOP_Y - 3);
  const baubleCount = Math.min(edgeCells.length, isMobile ? 70 : 140);
  const baubleGeo = new THREE.BoxGeometry(V * 1.15, V * 1.15, V * 1.15);
  const baubleMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.45, emissive: "#220a00", flatShading: true });
  const baubles = new THREE.InstancedMesh(baubleGeo, baubleMat, Math.max(1, baubleCount));
  for (let i = 0; i < baubleCount; i++) {
    const c = edgeCells[Math.floor(rnd() * edgeCells.length)];
    const out = 1 + (V * 0.9) / Math.max(1, Math.hypot(c.x, c.z));
    _m.position.set(c.x * out, c.y - V * 0.8, c.z * out);
    _m.updateMatrix();
    baubles.setMatrixAt(i, _m.matrix);
    baubles.setColorAt(i, _c.set(BAUBLES[Math.floor(rnd() * BAUBLES.length)]));
  }
  baubles.instanceMatrix.needsUpdate = true;
  if (baubles.instanceColor) baubles.instanceColor.needsUpdate = true;
  baubles.frustumCulled = false;
  group.add(baubles);

  // --- гирлянды: спирали светящихся кубиков (тёплая + ретро) ---
  const glow = { value: 1 };
  function spiral({ turns, phase, count, size, push }) {
    const geo = new THREE.BoxGeometry(size, size, size);
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false, vertexColors: false });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const base = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = SNOW_Y + 4.5 + t * (TREE_TOP_Y - SNOW_Y - 8);
      const a = phase + t * turns * Math.PI * 2;
      const r = cells.radius(y) + push;
      // ставим лампочку на ближайший «пиксель» — гирлянда тоже из сетки
      const sx = Math.round((Math.cos(a) * r) / V) * V;
      const sz = Math.round((Math.sin(a) * r) / V) * V;
      const sy = Math.round(y / V) * V;
      _m.position.set(sx, sy, sz);
      _m.updateMatrix();
      mesh.setMatrixAt(i, _m.matrix);
      base.push(i);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    return { mesh, base };
  }
  const warm = spiral({ turns: 6.5, phase: 0, count: isMobile ? 220 : 380, size: V * 0.8, push: V * 1.6 });
  const retro = spiral({ turns: 5.5, phase: Math.PI, count: isMobile ? 160 : 280, size: V * 0.9, push: V * 1.8 });
  const warmCol = new THREE.Color(WARM);
  let retroPalette = RETRO;
  const paintRetro = () => {
    for (let i = 0; i < retro.base.length; i++) {
      retro.mesh.setColorAt(i, _c.set(retroPalette[i % retroPalette.length]).multiplyScalar(2.8 * glow.value));
    }
    if (retro.mesh.instanceColor) retro.mesh.instanceColor.needsUpdate = true;
  };
  const paintWarm = (elapsed = 0) => {
    for (let i = 0; i < warm.base.length; i++) {
      // мягкое мерцание «бегущей волной»
      const k = 2.6 + Math.sin(elapsed * 2.2 - i * 0.35) * 0.9;
      warm.mesh.setColorAt(i, _c.copy(warmCol).multiplyScalar(k * glow.value));
    }
    if (warm.mesh.instanceColor) warm.mesh.instanceColor.needsUpdate = true;
  };
  paintWarm();
  paintRetro();
  group.add(warm.mesh, retro.mesh);

  // --- ветки-подвесы под шарами посетителей ---
  const giftGroup = new THREE.Group();
  group.add(giftGroup);
  const hangerMat = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true, emissive: "#0b2416", emissiveIntensity: 0.6 });
  function setGiftHangers(hangers) {
    giftGroup.children.forEach((c) => c.geometry?.dispose());
    giftGroup.clear();
    if (!hangers || hangers.length === 0) return;
    const hRnd = mulberry32(hangers.length * 7919);
    const twig = [];
    const threadPts = [];
    hangers.forEach((h) => {
      const a = Math.atan2(h.z, h.x);
      const rr = Math.hypot(h.x, h.z);
      const tipY = Math.round((h.topY + 0.75) / V) * V;
      const r0 = Math.max(0.6, cells.radius(tipY) - V);
      // еловая лапа: у ствола шире (3 клетки), к кончику сужается и чуть провисает
      const len = Math.max(V, rr + 0.05 - r0);
      const px = -Math.sin(a);
      const pz = Math.cos(a);
      for (let r = r0; r <= rr + 0.05; r += V * 0.9) {
        const u = (r - r0) / len;
        const y = tipY - Math.round((u * u * 0.9) / V) * V;
        const half = u < 0.45 ? 1 : 0;
        for (let w = -half; w <= half; w++) {
          const x = Math.round((Math.cos(a) * r + px * w * V) / V) * V;
          const z = Math.round((Math.sin(a) * r + pz * w * V) / V) * V;
          twig.push({ x, y, z, kind: "needle", t: 0.7, edge: 0.85 + u * 0.15 });
          if (w === 0 && hRnd() < 0.55) twig.push({ x, y: y + V, z, kind: "snow", t: 0.7, edge: 1 });
        }
      }
      threadPts.push(Math.cos(a) * rr, tipY - V * 0.5, Math.sin(a) * rr, h.x, h.topY, h.z);
    });
    giftGroup.add(cubeMesh(twig.filter((c) => c.kind !== "snow"), V, hRnd, hangerMat));
    giftGroup.add(cubeMesh(twig.filter((c) => c.kind === "snow"), V, hRnd, snowMat));
    const tg = new THREE.BufferGeometry();
    tg.setAttribute("position", new THREE.Float32BufferAttribute(threadPts, 3));
    giftGroup.add(new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: "#d8c79f", transparent: true, opacity: 0.8 })));
  }

  // Совместимость с поляной (лес строится своими кубиками, см. clearing.voxelForest)
  const foliage = { sprayMat: null, snowMat: null, cardGeo: null, snowCardGeo: null, foliageTint: () => {} };

  let lastPaint = 0;
  return {
    group,
    uniforms,
    setGiftHangers,
    foliage,
    stats: { voxels: cells.length, baubles: baubleCount, bulbs: warm.base.length + retro.base.length },
    setQuality() {
      /* у вокселей нечего прореживать без «дыр» — качество держим целиком */
    },
    setGarlandMode(mode) {
      warm.mesh.visible = mode !== "retro" && mode !== "ice";
      retro.mesh.visible = mode !== "warm";
      retroPalette = mode === "ice" ? ICE : RETRO;
      paintRetro();
    },
    setGarlandGlow(k) {
      glow.value = k;
      paintRetro();
    },
    setPointScale() {},
    update(elapsed) {
      uniforms.uTime.value = elapsed;
      star.rotation.y = elapsed * 0.35;
      starLight.intensity = (55 + Math.sin(elapsed * 1.7) * 8) * glow.value;
      if (elapsed - lastPaint > 0.08) {
        lastPaint = elapsed;
        paintWarm(elapsed);
      }
    },
    dispose() {
      group.traverse((o) => {
        o.geometry?.dispose?.();
        if (o.material) [].concat(o.material).forEach((mm) => mm.dispose());
      });
    },
  };
}
