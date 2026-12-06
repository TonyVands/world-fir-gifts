import { useEffect, useRef } from "react";
import * as THREE from "three";
import { SEASON_YEAR } from "../lib/season.js";
import { BASE_MAT_COLOR_MAP, VOXEL_BLUEPRINTS } from "../lib/craft.js";

// ============================================================================
// 3. ИНТЕРАКТИВНЫЙ 3D-ПРОСМОТРЩИК ХРУСТАЛЬНОГО ШАРА (VOXEL SNOWGLOBE VIEWER)
// ============================================================================
export function VoxelSnowglobe3DViewer({
  voxels = [],
  baseMaterial = "mahogany",
  glitterColor = "#fde047",
  engravingText = `Свет ${SEASON_YEAR}`,
  size = "sm",
}) {
  const mountRef = useRef(null);
  const dim = size === "lg" ? 260 : 132;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
    camera.position.set(0, 1.8, 11.6);
    camera.lookAt(0, -0.35, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(dim, dim);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight("#ffffff", 1.55));
    const dl = new THREE.DirectionalLight("#fef08a", 2.4);
    dl.position.set(8, 14, 10);
    scene.add(dl);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const baseColor = BASE_MAT_COLOR_MAP[baseMaterial] || "#5c2409";
    const baseMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.65, 1.25, 28),
      new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.4,
        metalness: 0.35,
      })
    );
    baseMesh.position.y = -3.0;
    rootGroup.add(baseMesh);

    const rimMesh = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, 0.14, 10, 32),
      new THREE.MeshStandardMaterial({
        color: "#fbbf24",
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = -2.38;
    rootGroup.add(rimMesh);

    const vSize = 0.5;
    const blockGeo = new THREE.BoxGeometry(
      vSize * 0.95,
      vSize * 0.95,
      vSize * 0.95
    );
    const activeVoxels =
      voxels && voxels.length > 0 ? voxels : VOXEL_BLUEPRINTS[0].blocks;

    activeVoxels.forEach((v) => {
      const m = new THREE.Mesh(
        blockGeo,
        new THREE.MeshStandardMaterial({
          color: v.color || "#fbbf24",
          roughness: 0.28,
          metalness: 0.15,
        })
      );
      m.position.set(
        (v.x - 3.5) * vSize,
        -2.05 + v.y * vSize,
        (v.z - 3.5) * vSize
      );
      rootGroup.add(m);
    });

    const glitterGeo = new THREE.BufferGeometry();
    const gCount = 48;
    const gPos = new Float32Array(gCount * 3);
    for (let i = 0; i < gCount; i++) {
      const r = Math.random() * 2.7;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.random() * Math.PI;
      gPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      gPos[i * 3 + 1] = 0.3 + r * Math.cos(ph);
      gPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    glitterGeo.setAttribute("position", new THREE.BufferAttribute(gPos, 3));
    const glitterMat = new THREE.PointsMaterial({
      color: glitterColor || "#fde047",
      size: 0.22,
      transparent: true,
      opacity: 0.85,
    });
    const glitterPoints = new THREE.Points(glitterGeo, glitterMat);
    rootGroup.add(glitterPoints);

    const domeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(3.45, 28, 22),
      new THREE.MeshPhongMaterial({
        color: "#e0f2fe",
        transparent: true,
        opacity: 0.22,
        shininess: 120,
        depthWrite: false,
      })
    );
    domeMesh.position.y = 0.4;
    rootGroup.add(domeMesh);

    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let rotY = 0.45;
    let rotX = 0.12;

    const onDown = (e) => {
      isDragging = true;
      prevX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      prevY = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
    };
    const onMove = (e) => {
      if (!isDragging) return;
      const cx = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      const cy = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
      rotY += (cx - prevX) * 0.015;
      rotX = Math.max(-0.4, Math.min(0.55, rotX + (cy - prevY) * 0.012));
      prevX = cx;
      prevY = cy;
    };
    const onUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener("mousedown", onDown);
    dom.addEventListener("touchstart", onDown, { passive: true });
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchend", onUp);

    let frameId;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (!isDragging) rotY += 0.009;
      rootGroup.rotation.y = rotY;
      rootGroup.rotation.x = rotX;
      glitterPoints.rotation.y -= 0.005;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      dom.removeEventListener("mousedown", onDown);
      dom.removeEventListener("touchstart", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchend", onUp);
      renderer.dispose();
    };
  }, [voxels, baseMaterial, glitterColor, dim]);

  return (
    <div className="flex flex-col items-center shrink-0">
      <div
        ref={mountRef}
        style={{ width: dim, height: dim }}
        className="rounded-2xl border border-amber-400/35 bg-gradient-to-b from-slate-900/90 to-slate-950 cursor-grab active:cursor-grabbing overflow-hidden shadow-inner"
        title="Потяните мышью или пальцем для вращения 3D-шара"
      />
      {engravingText && (
        <div className="mt-1.5 px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-[10px] font-mono text-amber-200 max-w-[180px] truncate">
          «{engravingText}»
        </div>
      )}
    </div>
  );
}