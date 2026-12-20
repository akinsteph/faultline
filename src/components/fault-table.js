import * as THREE from "three";

let renderer, scene, camera, group, resize, frameId;
const dark = 0x182624,
  metal = 0x657b72,
  stable = 0x81ad96,
  active = 0xaad4a9,
  fault = 0xe39576;
const xs = [-3.05, 0, 3.05];
const reduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function create() {
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(dark, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-6, 6, 3, -3, 0.1, 80);
  camera.position.set(0, 6.8, 10.8);
  camera.lookAt(0, 0.45, 0);
  scene.add(new THREE.HemisphereLight(0xe6eee5, 0x4b5446, 2.0));
  const light = new THREE.DirectionalLight(0xf9f0d5, 2.4);
  light.position.set(-5, 8, 6);
  scene.add(light);
  group = new THREE.Group();
  scene.add(group);
}

function cleanup() {
  if (!group) return;
  group.traverse((obj) => {
    obj.geometry?.dispose();
    if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
    else obj.material?.dispose();
  });
  group.clear();
}
function material(color, roughness = 0.8) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.12 });
}
function box(parent, w, h, d, color, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, r, h, color, y) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, h, 32),
    material(color),
  );
  mesh.position.y = y;
  parent.add(mesh);
  return mesh;
}
function edgeLine(x1, x2, color, broken) {
  const geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(x1, 0.2, 0),
    new THREE.Vector3(x2, 0.2, 0),
  ]);
  const mat = broken
    ? new THREE.LineDashedMaterial({ color, dashSize: 0.13, gapSize: 0.11 })
    : new THREE.LineBasicMaterial({ color });
  const line = new THREE.Line(geometry, mat);
  if (broken) line.computeLineDistances();
  group.add(line);
}
function buildNode(node, x, isFault) {
  const platform = new THREE.Group();
  platform.position.x = x;
  group.add(platform);
  const signal = isFault ? fault : node.changed ? active : stable;
  box(platform, 2.02, 0.16, 1.72, 0x334940, 0, 0.08, 0);
  box(platform, 1.94, 0.045, 1.65, 0x415b4d, 0, 0.18, 0);
  if (node.kind === "store") {
    // Three disk levels communicate persistent storage.
    for (let i = 0; i < 3; i++)
      cylinder(platform, 0.6, 0.25, i === 2 ? signal : metal, 0.36 + i * 0.29);
  } else if (node.kind === "server") {
    // Rack with two identifiable service slots.
    box(platform, 1.2, 1.04, 0.86, metal, 0, 0.73, 0);
    for (let i = 0; i < 3; i++) {
      box(platform, 1.07, 0.2, 0.13, 0x223730, 0, 0.43 + i * 0.28, 0.47);
      box(platform, 0.16, 0.06, 0.15, signal, 0.36, 0.43 + i * 0.28, 0.55);
    }
  } else {
    // Terminal housing and state strip.
    box(platform, 1.26, 0.76, 0.8, metal, 0, 0.6, 0);
    box(platform, 1.06, 0.53, 0.06, 0x263b33, 0, 0.71, 0.43);
    box(platform, 0.83, 0.09, 0.08, signal, 0, 0.58, 0.47);
  }
  // Status stripe directly beneath the corresponding text snapshot.
  box(platform, 1.35, 0.055, 0.11, signal, 0, 0.225, 0.77);
}
function fit(target) {
  const w = Math.max(1, target.clientWidth),
    h = Math.max(1, target.clientHeight);
  renderer.setSize(w, h, false);
  const halfWidth = 4.75,
    halfHeight = (halfWidth * h) / w;
  camera.left = -halfWidth;
  camera.right = halfWidth;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}

export function pause() {
  if (frameId) cancelAnimationFrame(frameId);
  frameId = undefined;
  resize?.disconnect();
  resize = undefined;
}

export function draw(target, model) {
  pause();
  if (!renderer) create();
  cleanup();
  target.append(renderer.domElement);
  const pulses = [];
  model.nodes.forEach((node, i) =>
    buildNode(node, xs[i], model.fault && node.changed),
  );
  model.edges.forEach((edge, i) => {
    if (edge.direction === "none" && !edge.broken) return;
    const x1 = xs[i] + 1.06,
      x2 = xs[i + 1] - 1.06;
    const color = edge.broken ? fault : edge.active ? active : 0x677d70;
    edgeLine(x1, x2, color, edge.broken);
    if (edge.broken) return;
    const right = edge.direction === "right";
    const arrow = new THREE.ArrowHelper(
      new THREE.Vector3(right ? 1 : -1, 0, 0),
      new THREE.Vector3((x1 + x2) / 2 - (right ? 0.17 : -0.17), 0.23, 0),
      0.34,
      color,
      0.15,
      0.12,
    );
    group.add(arrow);
    if (edge.active && !reduced()) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 12, 8),
        material(active),
      );
      mesh.position.set(right ? x1 : x2, 0.35, 0);
      group.add(mesh);
      pulses.push({ mesh, start: right ? x1 : x2, end: right ? x2 : x1 });
    }
  });
  fit(target);
  resize = new ResizeObserver(() => {
    if (target.isConnected) fit(target);
  });
  resize.observe(target);
  if (pulses.length) {
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 650),
        eased = t * t * (3 - 2 * t);
      for (const p of pulses)
        p.mesh.position.x = p.start + (p.end - p.start) * eased;
      renderer.render(scene, camera);
      if (t < 1) frameId = requestAnimationFrame(tick);
      else frameId = undefined;
    };
    frameId = requestAnimationFrame(tick);
  }
}

window.addEventListener("pagehide", () => {
  pause();
  cleanup();
  renderer?.dispose();
  renderer = undefined;
});
