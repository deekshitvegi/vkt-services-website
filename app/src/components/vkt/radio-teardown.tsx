/* Scroll-driven radio teardown — the home page's opening act.
 *
 * ARCHITECTURE: live 3D handset composited over a photographic backdrop plate.
 *
 * Why not a video. Scroll-scrubbing needs a FRAME SEQUENCE, not an <video>
 * (seeking an mp4 per scroll event stutters badly on mobile — that's why the
 * old tower section shipped 61 JPEGs). Covering desktop/tablet/phone ratios in
 * both themes would mean six sequences; at 4K that is ~290MB, at 1080p still
 * ~100MB. The same coverage costs ONE renderer plus four ~110KB plates here,
 * because the camera and lighting are computed per viewport instead of baked.
 *
 * Why the handset is modelled from separate parts: so it can genuinely come
 * apart. Each part carries a direction and a distance, and one eased scroll
 * value pushes every part along its own vector.
 *
 * Realism comes from three things, in order of impact:
 *   1. an image-based environment (PMREM) — without it PBR reads flat and toylike
 *   2. ACES filmic tone mapping, so highlights roll off instead of clipping
 *   3. lighting matched to the plate: key upper-left, red rim right, dark falloff
 *
 * This is a GENERIC representative handset, deliberately not a copy of any
 * specific model — it introduces the category and is not presented as a product
 * photograph of anything VKT sells.
 */
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

type Part = {
  obj: THREE.Object3D;
  dir: THREE.Vector3;
  dist: number;
  label?: string;
  at?: [number, number];
};

const RED = 0xb01e24;
const RED_HOT = 0xe03a41;

/** Bevel added to each end by slab(). ExtrudeGeometry applies bevelThickness at
 *  BOTH ends, so a slab's real depth is d + 2*BEVEL. Anything mounted on a
 *  slab's face must clear that or it ends up buried inside — which is exactly
 *  how the screen and keypad went missing twice. */
const BEVEL = 0.012;

/** Rounded slab; bevelled so edges catch the rim light instead of going flat. */
function slab(w: number, h: number, d: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: true,
    bevelSize: Math.min(r * 0.45, 0.03),
    bevelThickness: BEVEL,
    bevelSegments: 4,
    curveSegments: 14,
  });
  g.translate(0, 0, -d / 2);
  g.computeVertexNormals();
  return g;
}

function buildRadio() {
  const root = new THREE.Group();
  const parts: Part[] = [];

  // Physical materials: a little clearcoat is what sells "moulded plastic"
  // rather than "grey clay".
  // Near-black with a sheen. A mid grey (what this was) reads as untextured
  // clay against a photographic plate — real handsets are almost black and get
  // their form from specular highlights, not from base colour.
  const shell = new THREE.MeshPhysicalMaterial({
    color: 0x0f1215,
    roughness: 0.38,
    metalness: 0.2,
    clearcoat: 0.75,
    clearcoatRoughness: 0.28,
  });
  const dark = new THREE.MeshPhysicalMaterial({
    color: 0x16181b,
    roughness: 0.55,
    metalness: 0.2,
    clearcoat: 0.3,
  });
  const rubber = new THREE.MeshPhysicalMaterial({ color: 0x121417, roughness: 0.92, metalness: 0.02 });
  const metal = new THREE.MeshPhysicalMaterial({ color: 0x8b9299, roughness: 0.24, metalness: 1 });
  const brand = new THREE.MeshPhysicalMaterial({
    color: RED,
    roughness: 0.38,
    metalness: 0.25,
    clearcoat: 0.6,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x07100d,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    // a backlit LCD reads as a dim glow, not a bright green card
    emissive: new THREE.Color(0x11402f),
    emissiveIntensity: 0.32,
  });

  const add = (
    obj: THREE.Object3D,
    dir: [number, number, number],
    dist: number,
    label?: string,
    at?: [number, number],
  ) => {
    root.add(obj);
    parts.push({ obj, dir: new THREE.Vector3(...dir).normalize(), dist, label, at });
    return obj;
  };

  /* Depth layout — parts must STACK, not intersect. Details mount ON the front
     face (FZ), never inside the plate, or the whole thing reads as a slab. */
  const W = 1.02,
    H = 2.3,
    CH_D = 0.3,
    FR_D = 0.17;
  const chassisZ = -CH_D / 2 + 0.05;
  const frontZ = 0.05 + FR_D / 2;
  // the front plate's true outer face, bevel included — mount details past this
  const FZ = 0.05 + FR_D + BEVEL;

  const chassis = new THREE.Mesh(slab(W, H, CH_D, 0.15), shell);
  chassis.position.z = chassisZ;
  add(chassis, [0, 0, -1], 0.55, "Rugged chassis", [0.3, 0.86]);

  const batt = new THREE.Mesh(slab(W * 0.84, H * 0.54, 0.18, 0.09), dark);
  batt.position.set(0, -H * 0.14, chassisZ - CH_D / 2 - 0.02);
  add(batt, [0, -0.18, -1], 1.55, "Li-ion battery", [0.36, 0.92]);

  const clip = new THREE.Mesh(slab(W * 0.4, H * 0.32, 0.05, 0.04), rubber);
  clip.position.set(0, H * 0.17, chassisZ - CH_D / 2 - 0.14);
  add(clip, [0.18, 0.5, -1], 2.15, "Belt clip", [0.42, 0.95]);

  const front = new THREE.Mesh(slab(W, H, FR_D, 0.15), shell);
  front.position.z = frontZ;
  add(front, [0, 0, 1], 1.2, "Sealed front plate", [0.24, 0.8]);

  const grille = new THREE.Group();
  const holeGeo = new THREE.CylinderGeometry(0.023, 0.023, 0.05, 10);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 7; c++) {
      const m = new THREE.Mesh(holeGeo, dark);
      m.rotation.x = Math.PI / 2;
      m.position.set((c - 3) * 0.082, 0.72 - r * 0.082, FZ + 0.014);
      grille.add(m);
    }
  }
  add(grille, [0, 0.65, 1], 1.55, "Front-firing speaker", [0.18, 0.62]);

  const screen = new THREE.Mesh(slab(W * 0.7, H * 0.22, 0.035, 0.035), glass);
  screen.position.set(0, H * 0.1, FZ + 0.022);
  add(screen, [-0.6, 0.3, 1], 1.8, "Sunlight-readable display", [0.3, 0.86]);

  const keys = new THREE.Group();
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const k = new THREE.Mesh(slab(0.19, 0.12, 0.035, 0.025), rubber);
      k.position.set((c - 1) * 0.23, -0.3 - r * 0.175, FZ + 0.02);
      keys.add(k);
    }
  }
  add(keys, [0.6, -0.35, 1], 1.95, "Glove-friendly keypad", [0.44, 0.96]);

  const ptt = new THREE.Mesh(slab(0.14, 0.58, 0.11, 0.05), brand);
  ptt.position.set(-W * 0.52, H * 0.1, chassisZ + 0.06);
  add(ptt, [-1, 0, 0.15], 1.55, "Oversized PTT", [0.2, 0.72]);

  const knobGeo = new THREE.CylinderGeometry(0.115, 0.135, 0.2, 28);
  const knobA = new THREE.Mesh(knobGeo, dark);
  knobA.position.set(0.3, H / 2 + 0.08, 0);
  add(knobA, [0.45, 1, 0], 1.4, "Channel selector", [0.5, 1]);
  const knobB = new THREE.Mesh(knobGeo, dark);
  knobB.position.set(0.03, H / 2 + 0.08, 0);
  add(knobB, [0.1, 1, 0], 1.15);

  const ant = new THREE.Group();
  ant.add(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 20), metal));
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.92, 20), rubber);
  rod.position.y = 0.53;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 18, 12), rubber);
  tip.position.y = 1;
  ant.add(rod, tip);
  ant.position.set(-0.33, H / 2 + 0.07, 0);
  add(ant, [-0.3, 1, 0], 2.35, "High-gain antenna", [0.12, 0.55]);

  const bar = new THREE.Mesh(slab(W * 0.32, 0.06, 0.02, 0.02), brand);
  bar.position.set(0, -H * 0.44, FZ + 0.015);
  add(bar, [0, -0.55, 1], 1.25);

  return { root, parts };
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const smooth = (t: number) => t * t * (3 - 2 * t);

export function RadioTeardown({ progressRef }: { progressRef: { current: number } }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.setClearColor(0x000000, 0);
    // filmic response — without this the whites clip and it looks CG
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.appendChild(renderer.domElement);
    Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block" });

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, host.clientWidth / host.clientHeight, 0.1, 100);

    // image-based lighting: the single biggest realism win
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    // lighting matched to the backdrop plate: cool key upper-left, red rim right
    const key = new THREE.DirectionalLight(0xf4f8ff, 3.1);
    key.position.set(-5, 6.5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(RED_HOT, 2.2);
    rim.position.set(5.5, 1.5, -2.5);
    scene.add(rim);
    const bounce = new THREE.DirectionalLight(0x6f8f5e, 0.5); // green bounce off the moss
    bounce.position.set(0, -4, 2);
    scene.add(bounce);

    // contact shadow so the handset sits ON the plate rather than floating
    const shadowCv = document.createElement("canvas");
    shadowCv.width = shadowCv.height = 160;
    const sctx = shadowCv.getContext("2d")!;
    const grad = sctx.createRadialGradient(80, 80, 3, 80, 80, 78);
    grad.addColorStop(0, "rgba(0,0,0,0.78)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.28)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 160, 160);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.2),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCv), transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -2.02; // the moss line the handset stands on
    scene.add(shadow);

    const { root, parts } = buildRadio();
    scene.add(root);
    const home = parts.map((p) => p.obj.position.clone());

    /* responsive framing: portrait pulls back and explodes less so nothing
       leaves the viewport; the plate's horizon sits ~62% down, so the handset
       is offset to stand on it rather than float mid-frame */
    let explodeScale = 1;
    const frame = () => {
      const w = host.clientWidth,
        h = host.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const portrait = w / h < 0.85;
      const narrow = w < 700;
      // The plate's horizon sits ~62% down the frame, so the camera looks
      // slightly below centre and the handset is planted on that line rather
      // than hovering mid-frame.
      camera.fov = portrait ? 50 : narrow ? 45 : 40;
      camera.position.set(0, 0.2, portrait ? 11.2 : narrow ? 9.8 : 8.7);
      camera.lookAt(0, -0.45, 0);
      camera.updateProjectionMatrix();
      explodeScale = portrait ? 0.58 : narrow ? 0.75 : 1;
    };
    frame();
    const ro = new ResizeObserver(frame);
    ro.observe(host);

    const labelEls = new Map<number, HTMLDivElement>();
    if (labelsRef.current) {
      parts.forEach((p, i) => {
        if (!p.label) return;
        const el = document.createElement("div");
        el.className = "teardown-label";
        el.innerHTML = `<span class="teardown-dot"></span><span>${p.label}</span>`;
        labelsRef.current!.appendChild(el);
        labelEls.set(i, el);
      });
    }

    const v = new THREE.Vector3();
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0 });
    io.observe(host);

    let raf = 0;
    let shown = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;

      const target = clamp01(progressRef.current);
      shown += (target - shown) * (reduced ? 1 : 0.12);
      const t = reduced ? 0 : shown;

      const e = smooth(clamp01((t - 0.08) / 0.62));
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.obj.position.copy(home[i]).addScaledVector(p.dir, p.dist * e * explodeScale);
      }

      // starts near front-on so the screen and keypad read, then turns as it opens
      root.rotation.y = reduced ? 0.12 : 0.12 + Math.sin(t * Math.PI) * 0.42 + t * 0.34;
      root.rotation.x = 0.03 + t * 0.09;
      // stands on the moss, lifts as it comes apart, settles as it closes
      root.position.y = -0.85 + Math.sin(clamp01(t / 0.7) * Math.PI) * 0.62;
      shadow.material.opacity = 1 - e * 0.6;
      shadow.scale.setScalar(1 + e * 0.25);

      labelEls.forEach((el, i) => {
        const p = parts[i];
        v.copy(p.obj.position);
        root.localToWorld(v);
        v.project(camera);
        const [a, b] = p.at ?? [0.3, 0.9];
        const vis = v.z < 1 && t > a && t < b && !reduced ? 1 : 0;
        el.style.opacity = String(vis);
        el.style.transform = `translate3d(${((v.x + 1) / 2) * host.clientWidth}px, ${((-v.y + 1) / 2) * host.clientHeight}px, 0)`;
      });

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      labelEls.forEach((el) => el.remove());
      envRT.texture.dispose();
      pmrem.dispose();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      if (host.contains(renderer.domElement)) host.removeChild(renderer.domElement);
    };
  }, [progressRef]);

  if (failed) return null;
  return (
    <>
      <div ref={hostRef} className="absolute inset-0" aria-hidden="true" />
      <div ref={labelsRef} className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true" />
    </>
  );
}
