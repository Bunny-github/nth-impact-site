/* The two 3D scenes: the data hall in the hero and the open rack in "Data centers".
   Built with three.js (vendor/three.js). If a browser can't show 3D, the page
   falls back to a still picture and everything else keeps working. */
import * as T from './vendor/three.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const C = { hot: new T.Color('#ff5230'), shell: new T.Color('#b9bfd0'), front: new T.Color('#050824'), white: new T.Color('#ffffff'), led: new T.Color('#a9c0ff') };
const ease = (now, target, speed, dt) => (still ? target : now + (target - now) * (1 - Math.exp(-speed * dt)));

/* Shared setup: renderer, studio lighting, resizing, and pausing when off screen */
function stage(canvas, { lens, onResize, onFrame }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new T.RoomEnvironment(), 0.03).texture;
  const camera = new T.PerspectiveCamera(lens, 1, 1, 200);
  let ratio = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 1.5 : 2);
  let visible = false, frame = 0, last = 0, slow = 0, count = 0;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    onResize(camera, w, h);
    camera.updateProjectionMatrix();
    draw(0);
  }
  function draw(dt) { onFrame(dt, performance.now() / 1000, camera); renderer.render(scene, camera); }
  function loop(now) {
    frame = 0;
    if (!visible) return;
    const raw = (now - last) / 1000;
    last = now;
    draw(Math.min(raw, 0.05));
    // Lower the resolution on slower devices so motion stays smooth
    if (++count > 20) slow = raw > 0.034 && raw < 0.5 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 25 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.75); slow = 0; count = 0; resize(); }
    frame = requestAnimationFrame(loop);
  }
  function play() { if (!frame && visible && !still) { last = performance.now(); frame = requestAnimationFrame(loop); } }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => root.classList.replace('has-3d', 'no-3d'));
  return { renderer, scene, camera, start() { new ResizeObserver(resize).observe(canvas); resize(); }, redraw() { if (still) draw(0); } };
}

function pick(canvas, camera, event, objects) {
  const b = canvas.getBoundingClientRect(), ray = new T.Raycaster();
  ray.setFromCamera(new T.Vector2(((event.clientX - b.left) / b.width) * 2 - 1, 1 - ((event.clientY - b.top) / b.height) * 2), camera);
  return ray.intersectObjects(objects, true)[0];
}

/* ---------- Data hall ---------- */
function dataHall() {
  const canvas = document.getElementById('hall');
  const statusText = document.getElementById('hall-status');
  const breakButton = document.getElementById('break');
  const ROWS = 6, COLS = 13, GAP = 2.6, H = 2.15, SLOTS = 9, TOTAL = ROWS * COLS;
  const midX = (COLS + 1.1) / 2 - 0.5, midZ = ((ROWS - 1) * GAP) / 2;
  const racks = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    racks.push({ r, c, x: c + (c > 6 ? 1.1 : 0) - midX, z: r * GAP - midZ, lift: 0, heat: 0, duck: 0, seed: Math.random() * 100, up: still ? 1 : 0 });
  }
  let hover = null, incident = null, age = 0;
  const pointer = { x: 0, y: 0 }, look = { x: 0, y: 0 };

  const view = stage(canvas, {
    lens: 13,
    onResize(camera, w, h) {
      const wide = innerWidth >= 1200;
      const unit = 1.225 * (wide ? Math.min(w / 28, h / 17.5) : Math.max(Math.min(w / 23, h / 14.5), 19));
      camera.userData.distance = h / unit / (2 * Math.tan((camera.fov * Math.PI) / 360));
      camera.setViewOffset(w, h, wide ? -w * 0.31 : 0, wide ? -h * 0.25 : -h * 0.05, w, h);
    },
    onFrame: update,
  });
  const { scene, camera } = view;

  const sun = new T.DirectionalLight('#fff8f0', 2.7);
  sun.position.set(-9, 17, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(sun, new T.HemisphereLight('#dfe6ff', '#1a28b0', 0.45));
  scene.environmentIntensity = 0.7;
  const alarm = new T.PointLight('#ff4a26', 0, 7, 1.6);
  scene.add(alarm);

  // Polished floor: the racks are mirrored below it and show through faintly
  const glass = document.createElement('canvas');
  glass.width = glass.height = 256;
  const pen = glass.getContext('2d'), fade = pen.createRadialGradient(128, 128, 60, 128, 128, 126);
  fade.addColorStop(0, 'rgba(255,255,255,1)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 256, 256);
  const polish = new T.Mesh(new T.PlaneGeometry(46, 46), new T.MeshBasicMaterial({ color: '#141f7c', map: new T.CanvasTexture(glass), transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }));
  polish.rotation.x = -Math.PI / 2;
  polish.position.y = -0.03;
  polish.renderOrder = 1;
  const floor = new T.Mesh(new T.PlaneGeometry(90, 90), new T.ShadowMaterial({ color: '#02041a', opacity: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.renderOrder = 3;
  scene.add(polish, floor);
  for (let r = 0; r < ROWS; r++) { // light strips along each cold aisle
    for (const [depth, opacity] of [[1.1, 0.16], [0.04, 0.9]]) {
      const strip = new T.Mesh(new T.PlaneGeometry(COLS + 3, depth), new T.MeshBasicMaterial({ color: depth > 1 ? '#4656ff' : '#a9bcff', transparent: true, opacity, toneMapped: false, depthWrite: false }));
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(0, -0.02, r * GAP - midZ + 1.32);
      strip.renderOrder = 2;
      scene.add(strip);
    }
  }

  const parts = (geometry, material, n = TOTAL) => {
    const m = new T.InstancedMesh(geometry, material, n);
    m.frustumCulled = false;
    m.boundingSphere = new T.Sphere(new T.Vector3(), 40);
    scene.add(m);
    return m;
  };
  const shell = parts(new T.RoundedBoxGeometry(0.93, H, 1.05, 3, 0.045), new T.MeshPhysicalMaterial({ roughness: 0.3, metalness: 0.72, clearcoat: 0.5, clearcoatRoughness: 0.2 }));
  const door = parts(new T.RoundedBoxGeometry(0.81, H - 0.14, 0.05, 2, 0.02), new T.MeshPhysicalMaterial({ roughness: 0.12, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.05 }));
  const vent = parts(new T.RoundedBoxGeometry(0.6, 0.03, 0.62, 2, 0.012), new T.MeshStandardMaterial({ color: '#1b2566', roughness: 0.4, metalness: 0.6 }));
  const led = parts(new T.BoxGeometry(1, 0.045, 0.02).translate(0.5, 0, 0), new T.MeshBasicMaterial({ toneMapped: false }), TOTAL * SLOTS);
  shell.castShadow = shell.receiveShadow = true;
  door.receiveShadow = true;
  const mirror = new T.Group();
  mirror.scale.y = -1;
  mirror.position.y = -0.06;
  scene.add(mirror);
  const twins = [shell, door, led].map((m) => {
    const twin = new T.InstancedMesh(m.geometry, m.material, m.count);
    twin.instanceMatrix = m.instanceMatrix;
    twin.frustumCulled = false;
    mirror.add(twin);
    return [twin, m];
  });

  const engineer = new T.Group();
  const suit = new T.Mesh(new T.CapsuleGeometry(0.19, 0.52, 6, 18), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 }));
  suit.position.y = 0.48;
  const head = new T.Mesh(new T.SphereGeometry(0.17, 24, 16), new T.MeshStandardMaterial({ color: '#f2f5ff', roughness: 0.5 }));
  head.position.y = 1.1;
  const helmet = new T.Mesh(new T.SphereGeometry(0.205, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshPhysicalMaterial({ color: '#ff5230', roughness: 0.25, clearcoat: 1 }));
  helmet.position.y = 1.13;
  engineer.add(suit, head, helmet);
  engineer.traverse((o) => { o.castShadow = true; });
  engineer.visible = false;
  scene.add(engineer);

  const at = new T.Object3D(), tint = new T.Color();
  const place = (mesh, i, x, y, z, sx = 1) => { at.position.set(x, y, z); at.scale.set(sx, 1, 1); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix); };

  function update(dt, now) {
    age += dt;
    if (incident) advance(dt);
    look.x = ease(look.x, pointer.x, 3, dt);
    look.y = ease(look.y, pointer.y, 3, dt);
    const turn = 0.76 + look.x * 0.13, tilt = 0.56 - look.y * 0.06, d = camera.userData.distance;
    camera.position.set(Math.sin(turn) * Math.cos(tilt) * d, Math.sin(tilt) * d + 0.6, Math.cos(turn) * Math.cos(tilt) * d);
    camera.lookAt(0, 0.6, 0);

    let glow = 0;
    racks.forEach((k, i) => {
      const down = incident && incident.rack === k && !incident.fixed;
      k.lift = ease(k.lift, down ? 0.85 : k === hover ? 0.28 : 0, 7, dt);
      k.heat = ease(k.heat, down ? 1 : 0, 7, dt);
      // Racks in front of the engineer sink, so you can see the repair
      const blocking = engineer.visible && k.r === incident?.rack.r + 1 && Math.abs(k.x - engineer.position.x - 1.2) < 2.1;
      k.duck = ease(k.duck, blocking ? 1.75 : 0, 9, dt);
      // Racks rise into place once, when the page opens
      const t = still ? 1 : Math.min(1, Math.max(0, (age - 0.1 - (k.c + k.r * 1.5) * 0.045) / 0.8));
      const rise = (1 - (1 - t) ** 4 - 1) * (H + 0.4);
      // A finished repair rolls outward through the floor as a wave
      let wave = 0;
      if (incident && incident.fixed) {
        const gap = Math.hypot(k.x - incident.rack.x, k.z - incident.rack.z) - incident.fixed * 13;
        wave = Math.exp(-gap * gap * 0.35);
      }
      const y = k.lift - k.duck + rise + wave * 0.3, z = k.z;
      place(shell, i, k.x, y + H / 2, z);
      place(door, i, k.x, y + H / 2, z + 0.52);
      place(vent, i, k.x, y + H + 0.005, z);
      shell.setColorAt(i, tint.copy(C.shell).lerp(C.white, Math.max(wave, k === hover ? 1 : 0)).lerp(C.hot, k.heat));
      door.setColorAt(i, tint.copy(C.front).lerp(C.hot, k.heat * 0.55));
      for (let s = 0; s < SLOTS; s++) {
        const busy = (Math.sin(now * 1.9 + k.seed + s * 1.9) + 1) / 2;
        place(led, i * SLOTS + s, k.x - 0.32, y + 0.24 + (s * (H - 0.42)) / SLOTS, z + 0.55, k.heat > 0.5 ? 0.64 : 0.1 + busy * 0.54);
        led.setColorAt(i * SLOTS + s, tint.copy(C.led).multiplyScalar(0.45 + busy * 0.6).lerp(C.white, Math.max(wave, k.heat * 0.9)));
      }
      if (k.heat > glow) { glow = k.heat; alarm.position.set(k.x, y + 1.2, z + 1.5); }
    });
    alarm.intensity = glow * (still ? 26 : 22 + Math.sin(now * 7) * 7);
    for (const m of [shell, door, vent, led]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    for (const [twin, m] of twins) twin.instanceColor = m.instanceColor;
  }

  const name = (k) => 'ABCDEF'[k.r] + (k.c + 1);
  function takeDown(k) {
    if (incident) return;
    incident = { rack: k, time: 0, stage: 0, fixed: 0 };
    statusText.textContent = `Rack ${name(k)} is down.`;
    breakButton.disabled = true;
    if (still) { view.redraw(); setTimeout(() => { finish(); view.redraw(); }, 1800); }
  }
  function finish() {
    statusText.textContent = `Rack ${name(incident.rack)} is back online.`;
    breakButton.disabled = false;
    engineer.visible = false;
    incident = null;
  }
  function advance(dt) {
    const n = incident, k = n.rack, walk = 0.8 + (COLS - k.c) * 0.12, from = midX + 2.6;
    n.time += dt;
    if (n.fixed) { n.fixed += dt; if (n.fixed > 1.7) finish(); return; }
    if (n.time < 0.8) return;
    if (n.stage === 0) { n.stage = 1; engineer.visible = true; statusText.textContent = 'Engineer on the way.'; }
    const p = Math.min(1, (n.time - 0.8) / walk), s = p * p * (3 - 2 * p);
    engineer.position.set(from + (k.x - from) * s, p < 1 ? Math.abs(Math.sin(n.time * 11)) * 0.07 : 0, k.z + 1.32);
    if (p === 1 && n.stage === 1) { n.stage = 2; statusText.textContent = `Working on rack ${name(k)}.`; }
    if (n.time > 0.8 + walk + 1) n.fixed = 0.001;
  }

  const rackAt = (e) => { const hit = pick(canvas, camera, e, [shell]); return hit ? racks[hit.instanceId] : null; };
  canvas.closest('.hero').addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || still) return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
    hover = e.target === canvas ? rackAt(e) : null;
    canvas.style.cursor = hover ? 'pointer' : '';
  });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('click', (e) => { const k = rackAt(e); if (k) takeDown(k); });
  breakButton.addEventListener('click', () => {
    const near = racks.filter((k) => k.r >= 1 && k.r <= 3 && k.c > 1 && k.c < 7);
    takeDown(near[Math.floor(Math.random() * near.length)]);
  });
  view.start();
}

/* ---------- Open rack ---------- */
function openRack() {
  const canvas = document.getElementById('rack');
  const buttons = [...document.querySelectorAll('.units button')];
  let open = buttons.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  const pointer = { x: 0, y: 0 }, look = { x: 0, y: 0 };
  const drawers = [];
  const view = stage(canvas, {
    lens: 24,
    onResize(camera, w, h) { camera.userData.distance = Math.max(6.6, (6.3 * h) / w) / (2 * Math.tan((camera.fov * Math.PI) / 360)); },
    onFrame(dt, now, camera) {
      look.x = ease(look.x, pointer.x, 3, dt);
      look.y = ease(look.y, pointer.y, 3, dt);
      const turn = 0.6 + look.x * 0.3, tilt = 0.5 - look.y * 0.12, d = camera.userData.distance;
      camera.position.set(Math.sin(turn) * Math.cos(tilt) * d, 2.1 + Math.sin(tilt) * d, Math.cos(turn) * Math.cos(tilt) * d + 0.4);
      camera.lookAt(0.05, 2.1, 0.4);
      drawers.forEach((g, i) => { g.position.z = ease(g.position.z, i === open ? 1.55 : 0, 6, dt); });
      blink.forEach((m, i) => { m.material.color.copy(C.led).multiplyScalar(0.5 + 0.7 * ((Math.sin(now * 2.4 + i * 1.7) + 1) / 2)); });
    },
  });
  const { scene, camera } = view, blink = [];
  const key = new T.DirectionalLight('#ffffff', 3);
  key.position.set(-4, 9, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -4, near: 1, far: 26 });
  key.shadow.normalBias = 0.02;
  const rim = new T.PointLight('#5a6cff', 60, 14, 1.8);
  rim.position.set(4, 3.5, -1.5);
  scene.add(key, rim, new T.HemisphereLight('#cfdcff', '#141c80', 0.8));
  scene.environmentIntensity = 0.55;

  const metal = new T.MeshPhysicalMaterial({ color: '#c3c8d8', roughness: 0.26, metalness: 0.7, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const dark = new T.MeshPhysicalMaterial({ color: '#0a1048', roughness: 0.22, metalness: 0.6, clearcoat: 0.8 });
  const blue = new T.MeshPhysicalMaterial({ color: '#3a4cff', roughness: 0.2, metalness: 0.2, clearcoat: 1 });
  const steel = new T.MeshStandardMaterial({ color: '#8fa3ea', roughness: 0.3, metalness: 0.7 });
  const add = (parent, geometry, material, x, y, z) => {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (w, h, d, r = 0.03) => new T.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
  const light = (g, x, y, z, w = 0.05) => { const m = add(g, new T.BoxGeometry(w, 0.05, 0.02), new T.MeshBasicMaterial({ toneMapped: false }), x, y, z); m.castShadow = false; blink.push(m); };

  // Cabinet
  for (const x of [-1.32, 1.32]) add(scene, box(0.12, 4.5, 2.3, 0.04), dark, x, 2.1, 0);
  for (const y of [-0.14, 4.34]) add(scene, box(2.76, 0.12, 2.3, 0.04), dark, 0, y, 0);
  add(scene, box(2.6, 4.4, 0.06), dark, 0, 2.1, -1.12);
  const ground = add(scene, new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ color: '#01031c', opacity: 0.38 }), 0, -0.21, 0);
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;

  for (let i = 0; i < 4; i++) {
    const g = new T.Group();
    g.position.y = 3.68 - i * 1.05;
    g.position.z = i === open ? 1.55 : 0;
    g.userData.index = i;
    scene.add(g);
    drawers.push(g);
  }
  // 1. Three stacked servers
  for (let s = 0; s < 3; s++) {
    const y = (1 - s) * 0.32;
    add(drawers[0], box(2.46, 0.28, 2.1), metal, 0, y, 0);
    for (let b = 0; b < 8; b++) add(drawers[0], box(0.21, 0.19, 0.06, 0.02), dark, -0.98 + b * 0.24, y, 1.05);
    light(drawers[0], 1.02, y, 1.07, 0.16);
  }
  // 2. Patch panel with fiber
  add(drawers[1], box(2.46, 0.94, 2.1), metal, 0, 0, 0);
  for (let r = 0; r < 2; r++) for (let p = 0; p < 10; p++) {
    const x = -1.03 + p * 0.229, y = 0.21 - r * 0.42;
    add(drawers[1], box(0.16, 0.18, 0.06, 0.015), dark, x, y, 1.05);
    if (r === 0 && p % 2 === 0) {
      const x2 = -1.03 + ((p + 3) % 10) * 0.229;
      const curve = new T.CatmullRomCurve3([new T.Vector3(x, y, 1.06), new T.Vector3(x, y - 0.03, 1.3), new T.Vector3((x + x2) / 2, -0.12, 1.42), new T.Vector3(x2, -0.21, 1.3), new T.Vector3(x2, -0.21, 1.06)]);
      add(drawers[1], new T.TubeGeometry(curve, 28, 0.032, 10), p % 4 ? metal : blue, 0, 0, 0);
    }
  }
  // 3. Power and breakers
  add(drawers[2], box(2.46, 0.94, 2.1), metal, 0, 0, 0);
  add(drawers[2], box(2.2, 0.68, 0.05), dark, 0, 0, 1.05);
  for (let b = 0; b < 7; b++) {
    add(drawers[2], box(0.22, 0.44, 0.08, 0.02), metal, -0.88 + b * 0.293, -0.04, 1.09);
    add(drawers[2], box(0.1, 0.17, 0.12, 0.02), blue, -0.88 + b * 0.293, b === 5 ? -0.12 : 0.05, 1.15);
    light(drawers[2], -0.88 + b * 0.293, 0.26, 1.08, 0.1);
  }
  for (let v = 0; v < 9; v++) add(drawers[2], box(1.9, 0.03, 0.07, 0.01), steel, 0, 0.48, -0.7 + v * 0.18);
  // 4. GPU tray: eight accelerators with cooling fins
  add(drawers[3], box(2.46, 0.3, 2.1), metal, 0, -0.32, 0);
  add(drawers[3], box(2.46, 0.62, 0.08), metal, 0, -0.1, 1.03);
  for (let v = 0; v < 12; v++) add(drawers[3], box(0.12, 0.36, 0.03, 0.01), dark, -1.02 + v * 0.185, -0.08, 1.075);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const x = -0.88 + c * 0.587, z = -0.45 + r * 0.92;
    add(drawers[3], box(0.5, 0.12, 0.78), dark, x, -0.12, z);
    for (let f = 0; f < 7; f++) add(drawers[3], box(0.44, 0.24, 0.045, 0.01), r ? blue : steel, x, 0.05, z - 0.3 + f * 0.1);
  }

  function select(i) {
    open = i;
    buttons.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    view.redraw();
  }
  buttons.forEach((b, i) => b.addEventListener('click', () => select(i)));
  canvas.addEventListener('click', (e) => {
    let o = pick(canvas, camera, e, drawers)?.object;
    while (o && o.userData.index === undefined) o = o.parent;
    if (o) select(o.userData.index);
  });
  canvas.closest('section').addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || still) return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  });
  view.start();
}

root.classList.add('has-3d');
root.classList.remove('no-3d');
try { dataHall(); openRack(); } catch (error) { root.classList.replace('has-3d', 'no-3d'); console.warn('3D is unavailable, showing the still picture.', error); }
