// Theme colors and the shared three.js scene.

const root = document.documentElement;
const isDark = () =>
  root.dataset.theme
    ? root.dataset.theme === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches;

// Shared three.js setup used by the packet walk and spanning tree views
const HAS3D = typeof THREE !== "undefined";
const PALS = {
  light: {
    bg: 0xe9e7e2,
    floor: 0xf4f3ef,
    grid: 0xdcd8d0,
    dev: 0x3a414a,
    top: 0x5a636e,
    scr: 0x3b74e6,
    led: 0x2fbf71,
    cu: 0x2563d9,
    fi: 0xe8590c,
    gray: 0x9aa1a9,
    arp: 0xe0a100,
    req: 0x2563d9,
    rep: 0x7c3aed,
    un: 0xd93636,
    mark: 0xb3b8be,
    rp: 0x1f9d57,
    dp: 0x2563d9,
    alt: 0xe8590c,
    ring: 0xe8590c,
    gold: 0xe0a100,
  },
  dark: {
    bg: 0x13171c,
    floor: 0x181d23,
    grid: 0x262d35,
    dev: 0x4a535e,
    top: 0x6a7582,
    scr: 0x5b8ff5,
    led: 0x3fc282,
    cu: 0x5b8ff5,
    fi: 0xff8a3d,
    gray: 0x6b7682,
    arp: 0xf5b83d,
    req: 0x5b8ff5,
    rep: 0xa37cf7,
    un: 0xff6b6b,
    mark: 0x58626d,
    rp: 0x3fc282,
    dp: 0x5b8ff5,
    alt: 0xff8a3d,
    ring: 0xff8a3d,
    gold: 0xf5b83d,
  },
};
const pal = () => PALS[isDark() ? "dark" : "light"];
const EMI = { scr: 0.35, led: 0.6, arp: 0.5, req: 0.5, rep: 0.5, un: 0.5 };
const MAT = {},
  worlds = [];
let R = null,
  active = null,
  LINEMAT,
  RINGMAT,
  PKGEO,
  ARW,
  SPH;
if (HAS3D) {
  const P = pal();
  for (const k in P) {
    if (k === "bg" || k === "grid") continue;
    MAT[k] = new THREE.MeshStandardMaterial({ color: P[k], roughness: 0.55, metalness: 0.12 });
    if (EMI[k]) {
      MAT[k].emissive.setHex(P[k]);
      MAT[k].emissiveIntensity = EMI[k];
    }
  }
  LINEMAT = new THREE.LineBasicMaterial({ color: P.grid });
  RINGMAT = new THREE.MeshBasicMaterial({
    color: P.ring,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  PKGEO = new THREE.BoxGeometry(0.46, 0.46, 0.46);
  ARW = new THREE.ConeGeometry(0.13, 0.34, 3);
  ARW.rotateX(Math.PI / 2);
  SPH = new THREE.SphereGeometry(0.34, 24, 16);
}
function applyTheme() {
  if (!HAS3D) return;
  const P = pal();
  for (const k in MAT) {
    MAT[k].color.setHex(P[k]);
    if (EMI[k]) MAT[k].emissive.setHex(P[k]);
  }
  LINEMAT.color.setHex(P.grid);
  RINGMAT.color.setHex(P.ring);
  for (const W of worlds) W.scene.background.setHex(P.bg);
  if (STP.d) paintSTP();
}
new MutationObserver(applyTheme).observe(root, {
  attributes: true,
  attributeFilter: ["data-theme"],
});
try {
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
} catch (e) {}

const box = (w, h, d, m) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
function mkGrid() {
  const v = [];
  for (let i = -40; i <= 40; i += 2) v.push(i, 0, -40, i, 0, 40, -40, 0, i, 40, 0, i);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  const l = new THREE.LineSegments(g, LINEMAT);
  l.position.y = 0.004;
  return l;
}
function makeWorld(el) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(pal().bg);
  const cam = new THREE.PerspectiveCamera(38, 1.6, 0.1, 300);
  const lbl = document.createElement("div");
  lbl.className = "lbls";
  el.appendChild(lbl);
  const W = {
    el,
    scene,
    cam,
    lbl,
    labels: [],
    picks: [],
    orbit: { th: 0, ph: 0.95, r: 27 },
    baseR: 27,
    rmin: 9,
    rmax: 85,
    tick: null,
    onPick: null,
  };
  scene.add(new THREE.HemisphereLight(0xffffff, 0x707a86, 0.85));
  const dl = new THREE.DirectionalLight(0xffffff, 0.7);
  dl.position.set(8, 20, 12);
  dl.castShadow = true;
  dl.shadow.mapSize.set(1024, 1024);
  Object.assign(dl.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 });
  dl.shadow.camera.updateProjectionMatrix();
  dl.shadow.bias = -0.0006;
  scene.add(dl);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), MAT.floor);
  fl.rotation.x = -Math.PI / 2;
  fl.receiveShadow = true;
  scene.add(fl);
  scene.add(mkGrid());
  W.clearLabels = () => {
    for (const L of W.labels) L.el.remove();
    W.labels = [];
  };
  bindOrbit(W);
  worlds.push(W);
  return W;
}
function addLabel(W, html, pos, cls) {
  const d = document.createElement("div");
  d.className = "lb" + (cls ? " " + cls : "");
  d.innerHTML = html;
  W.lbl.appendChild(d);
  const L = {
    el: d,
    pos: new THREE.Vector3(pos[0], pos[1], pos[2]),
    below: /\bbelow\b/.test(cls || ""),
  };
  W.labels.push(L);
  return L;
}
const V3 = HAS3D ? new THREE.Vector3() : null;
function placeLabels(W) {
  const w = W.el.clientWidth,
    h = W.el.clientHeight;
  for (const L of W.labels) {
    V3.copy(L.pos).project(W.cam);
    if (V3.z > 1) {
      L.el.style.display = "none";
      continue;
    }
    L.el.style.display = "";
    L.el.style.transform = `translate(${(((V3.x + 1) / 2) * w).toFixed(1)}px,${(((1 - V3.y) / 2) * h).toFixed(1)}px) ${L.below ? "translate(-50%,4px)" : "translate(-50%,-100%)"}`;
  }
}
const RAY = HAS3D ? new THREE.Raycaster() : null;
function hitId(W, e) {
  const r = W.el.getBoundingClientRect();
  RAY.setFromCamera(
    new THREE.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      (-(e.clientY - r.top) / r.height) * 2 + 1,
    ),
    W.cam,
  );
  const h = RAY.intersectObjects(W.picks, true)[0];
  let o = h && h.object;
  while (o && !o.userData.id) o = o.parent;
  return o ? o.userData.id : null;
}
function bindOrbit(W) {
  const el = W.el,
    pts = new Map();
  let moved = 0,
    pd = 0,
    r0 = 0;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  el.addEventListener("pointerdown", (e) => {
    try {
      el.setPointerCapture(e.pointerId);
    } catch (_) {}
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = 0;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pd = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      r0 = W.orbit.r;
    }
    el.style.cursor = "grabbing";
  });
  el.addEventListener("pointermove", (e) => {
    const p = pts.get(e.pointerId);
    if (!p) {
      if (active === W && e.pointerType === "mouse")
        el.style.cursor = hitId(W, e) ? "pointer" : "grab";
      return;
    }
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pts.size === 1) {
      W.orbit.th -= dx * 0.006;
      W.orbit.ph = cl(W.orbit.ph - dy * 0.005, 0.2, 1.42);
      moved += Math.abs(dx) + Math.abs(dy);
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      W.orbit.r = cl((r0 * pd) / (Math.hypot(a.x - b.x, a.y - b.y) || 1), W.rmin, W.rmax);
      moved += 20;
    }
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (!pts.size) {
      el.style.cursor = "grab";
      if (moved < 7 && W.onPick) {
        const id = hitId(W, e);
        if (id) W.onPick(id);
      }
    }
  };
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", (e) => pts.delete(e.pointerId));
  el.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      W.orbit.r = cl(W.orbit.r * (1 + Math.sign(e.deltaY) * 0.08), W.rmin, W.rmax);
    },
    { passive: false },
  );
}
function mount(W) {
  if (!HAS3D || !W) return;
  if (!R) {
    R = new THREE.WebGLRenderer({ antialias: true });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  W.el.insertBefore(R.domElement, W.el.firstChild);
  active = W;
  resize();
}
function resize() {
  if (!active) return;
  const w = active.el.clientWidth,
    h = active.el.clientHeight;
  if (!w || !h) return;
  R.setSize(w, h, false);
  active.cam.aspect = w / h;
  active.cam.updateProjectionMatrix();
  const a = w / h;
  if (active.fit) active.fit(a);
  else active.orbit.r = Math.min(active.rmax, active.baseR * Math.max(1, 1.4 / a));
}
const stageRO = new ResizeObserver(resize);
stageRO.observe($("#st-packet"));
stageRO.observe($("#st-stp"));
let lastT = performance.now();
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - lastT) / 1000);
  lastT = t;
  if (!active || document.hidden) return;
  const W = active,
    o = W.orbit;
  if (W.tick) W.tick(dt, t);
  W.cam.position.set(
    o.r * Math.sin(o.ph) * Math.sin(o.th),
    o.r * Math.cos(o.ph),
    o.r * Math.sin(o.ph) * Math.cos(o.th),
  );
  W.cam.lookAt(0, 0, 0);
  R.render(W.scene, W.cam);
  placeLabels(W);
}
if (HAS3D) requestAnimationFrame(loop);
else
  for (const id of ["#st-packet", "#st-stp"]) {
    const d = document.createElement("div");
    d.className = "nogl";
    d.textContent =
      "The 3D view could not load (no connection to the graphics library). Everything in the side panel still works.";
    $(id).appendChild(d);
  }

function mkPC() {
  const g = new THREE.Group(),
    a = box(1.6, 1.05, 0.12, MAT.dev);
  a.position.y = 1.25;
  const s = box(1.42, 0.88, 0.02, MAT.scr);
  s.position.set(0, 1.25, 0.07);
  const st = box(0.14, 0.6, 0.14, MAT.dev);
  st.position.y = 0.42;
  const b = box(0.8, 0.08, 0.5, MAT.dev);
  b.position.y = 0.04;
  g.add(a, s, st, b);
  return g;
}
function mkSRV() {
  const g = new THREE.Group(),
    b = box(1.05, 2.1, 1.15, MAT.dev);
  b.position.y = 1.05;
  g.add(b);
  for (let i = 0; i < 5; i++) {
    const s = box(0.8, 0.06, 0.02, MAT.top);
    s.position.set(0, 0.5 + i * 0.3, 0.58);
    g.add(s);
  }
  const l = box(0.12, 0.12, 0.02, MAT.led);
  l.position.set(0.32, 1.95, 0.58);
  g.add(l);
  return g;
}
function mkSW(w = 2.6) {
  const g = new THREE.Group(),
    b = box(w, 0.46, 1.2, MAT.dev);
  b.position.y = 0.23;
  const t = box(w, 0.03, 1.2, MAT.top);
  t.position.y = 0.475;
  g.add(b, t);
  const n = Math.round(w * 3);
  for (let i = 0; i < n; i++) {
    const l = box(0.16, 0.1, 0.02, MAT.led);
    l.position.set(-w / 2 + 0.3 + (i * (w - 0.6)) / (n - 1), 0.26, 0.61);
    g.add(l);
  }
  g.top = t;
  return g;
}
function mkRT() {
  const g = new THREE.Group(),
    c = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.6, 48), MAT.dev);
  c.position.y = 0.3;
  c.castShadow = true;
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.03, 48), MAT.top);
  t.position.y = 0.615;
  g.add(c, t);
  for (const [x, z, a] of [
    [0.5, 0, Math.PI / 2],
    [-0.5, 0, -Math.PI / 2],
    [0, 0.5, 0],
    [0, -0.5, Math.PI],
  ]) {
    const m = new THREE.Mesh(ARW, MAT.scr);
    m.position.set(x, 0.67, z);
    m.rotation.y = a;
    g.add(m);
  }
  return g;
}
function cable(A, B, m) {
  const a = new THREE.Vector3(A[0], 0.1, A[1]),
    b = new THREE.Vector3(B[0], 0.1, B[1]),
    c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, a.distanceTo(b), 10), m);
  c.position.copy(a).add(b).multiplyScalar(0.5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  c.castShadow = true;
  return c;
}
