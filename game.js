import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const canvasHost = $('game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91aaa6);
scene.fog = new THREE.FogExp2(0x91aaa6, 0.0022);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.domElement.className = 'webgl';
canvasHost.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 700);
const world = new THREE.Group();
scene.add(world);

const hemi = new THREE.HemisphereLight(0xcfe8e6, 0x596148, 2.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0c8, 3.2);
sun.position.set(-90, 120, 50);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -150;
sun.shadow.camera.right = 150;
sun.shadow.camera.top = 150;
sun.shadow.camera.bottom = -150;
sun.shadow.camera.far = 350;
scene.add(sun);

const mats = {};
function mat(color, roughness = 0.75, metalness = 0) {
  const key = `${color}-${roughness}-${metalness}`;
  return mats[key] || (mats[key] = new THREE.MeshStandardMaterial({ color, roughness, metalness }));
}
function box(parent, x, y, z, w, h, d, material, shadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// Ground and city grid.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), mat(0x9ba58d));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
world.add(ground);

const roadMat = mat(0x303737);
const curbMat = mat(0xc4c1ae);
const laneMat = mat(0xe6dca9);
for (let n = -3; n <= 3; n++) {
  const p = n * 48;
  box(world, p, 0.012, 0, 12, 0.025, 700, roadMat, false);
  box(world, 0, 0.014, p, 700, 0.027, 12, roadMat, false);
  box(world, p - 5.15, 0.025, 0, 0.12, 0.035, 700, laneMat, false);
  box(world, p + 5.15, 0.025, 0, 0.12, 0.035, 700, laneMat, false);
  box(world, 0, 0.025, p - 5.15, 700, 0.035, 0.12, laneMat, false);
  box(world, 0, 0.025, p + 5.15, 700, 0.035, 0.12, laneMat, false);
}

function addBuilding(x, z, w, d, h, style = 0) {
  const colors = [0xbcae91, 0x89939a, 0xd1bda1, 0x8f9e93, 0xb5a48f];
  const base = box(world, x, h / 2, z, w, h, d, mat(colors[style % colors.length]), true);
  const roof = box(world, x, h + 0.35, z, w + 0.4, 0.7, d + 0.4, mat(style % 2 ? 0x5d6967 : 0x8c7d69), true);
  const windowMat = mat(0xbad8dc, 0.18, 0.2);
  for (let y = 2.4; y < h - 1; y += 3.2) {
    for (let wx = x - w / 2 + 2.2; wx < x + w / 2 - 1; wx += 3.2) {
      box(world, wx, y, z + d / 2 + 0.02, 1.25, 1.15, 0.04, windowMat, false);
      box(world, wx, y, z - d / 2 - 0.02, 1.25, 1.15, 0.04, windowMat, false);
    }
  }
  return base;
}

// Procedural blocks with parks and recognizable landmarks.
for (let ix = -3; ix <= 3; ix++) {
  for (let iz = -3; iz <= 3; iz++) {
    if (ix === 0 && iz === 0) continue;
    const cx = ix * 48 + 24;
    const cz = iz * 48 + 24;
    if ((ix + iz) % 7 === 0) {
      box(world, cx, 0.08, cz, 32, 0.16, 32, mat(0x657d55), false);
      for (let i = 0; i < 5; i++) {
        const tx = cx - 12 + i * 6;
        addTree(tx, cz + (i % 2) * 7);
      }
    } else {
      addBuilding(cx - 7, cz - 6, 16, 14, 9 + ((ix * 17 + iz * 13) & 15));
      addBuilding(cx + 10, cz + 8, 15, 13, 12 + ((ix * 11 - iz * 19 + 30) & 13));
    }
  }
}

function addTree(x, z) {
  box(world, x, 1.5, z, 0.34, 3, 0.34, mat(0x6a4b32), true);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 1), mat(0x52764d));
  crown.position.set(x, 3.5, z);
  crown.scale.y = 1.15;
  crown.castShadow = true;
  world.add(crown);
}

// Chorsu-inspired bazaar dome.
const bazaar = new THREE.Group();
bazaar.position.set(-144, 0, -144);
world.add(bazaar);
box(bazaar, 0, 3.5, 0, 24, 7, 24, mat(0x8b9a91), true);
for (let i = 0; i < 12; i++) {
  const angle = i / 12 * Math.PI * 2;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.7, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(i % 2 ? 0x4f7c70 : 0xc3a44f));
  dome.position.set(Math.cos(angle) * 8.2, 7.2, Math.sin(angle) * 8.2);
  dome.scale.y = 0.65;
  dome.castShadow = true;
  bazaar.add(dome);
}

// Amir Temur monument-inspired landmark.
box(world, 120, 2, 120, 8, 4, 8, mat(0xbda56d), true);
for (let i = 0; i < 4; i++) {
  const angle = i * Math.PI / 2;
  addTree(120 + Math.cos(angle) * 12, 120 + Math.sin(angle) * 12);
}

// Canal.
box(world, -95, 0.025, 0, 9, 0.08, 700, mat(0x568d91, 0.15, 0.1), false);

const carTypes = [
  ['Cobalt', 0x1672a7, 'sedan'], ['Tracker', 0xc4c0b1, 'suv'], ['BYD Chazor', 0x415f78, 'sedan'],
  ['Captiva', 0x7d3d32, 'suv'], ['Chevrolet Nexia', 0xe4e1cf, 'sedan'], ['BYD Qin Plus', 0x6c8db3, 'luxury'],
  ['Damas', 0xf3f0dc, 'van'], ['Labo', 0x67a4ba, 'van'], ['Gentra', 0x9daca6, 'sedan'],
  ['Malibu', 0x343c44, 'luxury'], ['Traverse', 0x515950, 'suv'], ['UzTaxi', 0xf0c83d, 'taxi'], ['Police', 0xe9ece8, 'police']
];
const cars = [];
function addCar(typeIndex, x, z, angle = 0, traffic = false) {
  const [name, color, shape] = carTypes[typeIndex];
  const g = new THREE.Group();
  g.position.set(x, 0.08, z);
  g.rotation.y = angle;
  world.add(g);
  const w = shape === 'suv' ? 1.9 : 1.82;
  const h = shape === 'suv' || shape === 'van' ? 1.7 : 1.45;
  const l = shape === 'luxury' ? 4.55 : shape === 'van' ? 3.5 : 4.05;
  box(g, 0, 0.75, 0, w, 0.75, l, mat(color, 0.32, 0.18), true);
  box(g, 0, 1.32, -0.15, w * 0.78, h * 0.48, l * 0.48, mat(color, 0.32, 0.18), true);
  box(g, 0, 1.34, l * 0.09, w * 0.79, 0.55, 0.06, mat(0x3b5359, 0.12, 0.3), false);
  box(g, 0, 1.34, -l * 0.31, w * 0.79, 0.55, 0.06, mat(0x3b5359, 0.12, 0.3), false);
  const wheels = [];
  for (const wx of [-w * 0.51, w * 0.51]) {
    for (const wz of [-l * 0.31, l * 0.31]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 12), mat(0x171919));
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, 0.42, wz);
      tire.castShadow = true;
      g.add(tire);
      wheels.push(tire);
    }
  }
  for (const sx of [-1, 1]) {
    box(g, sx * w * 0.34, 0.79, l / 2 + 0.02, 0.42, 0.2, 0.08, mat(0xffe7ad, 0.25), false);
    box(g, sx * w * 0.34, 0.76, -l / 2 - 0.02, 0.42, 0.17, 0.08, mat(typeIndex === 12 ? 0xff3434 : 0xa62e28), false);
  }
  if (typeIndex === 12) {
    box(g, -0.25, 1.75, 0, 0.28, 0.12, 0.55, mat(0x31548a), false);
    box(g, 0.25, 1.75, 0, 0.28, 0.12, 0.55, mat(0xc93535), false);
  }
  const car = { g, name, w, h, l, wheels, speed: traffic ? 4 + Math.random() * 5 : 0, traffic, axis: traffic ? (Math.random() > 0.5 ? 'x' : 'z') : null, direction: traffic && Math.random() > 0.5 ? 1 : -1, heading: angle };
  cars.push(car);
  return car;
}

const fleetSpots = [[0,-2],[3,1],[-53,7],[51,10],[-96,-3],[95,52],[-50,56],[72,-2],[24,96],[-144,97],[40,-91],[118,-93],[147,51],[-46,147],[99,145],[-96,145]];
for (let i = 0; i < 16; i++) addCar(i % carTypes.length, fleetSpots[i][0], fleetSpots[i][1], Math.random() * Math.PI * 2);
for (let i = 0; i < 24; i++) {
  const vertical = i % 2 === 0;
  const lane = (Math.floor(i / 2) - 6) * 48 + (i % 4 < 2 ? 2.5 : -2.5);
  const dir = i % 4 < 2 ? 1 : -1;
  const car = addCar(i % carTypes.length, vertical ? lane : (i * 37 % 240) - 120, vertical ? (i * 37 % 240) - 120 : lane, vertical ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2), true);
  car.axis = vertical ? 'z' : 'x';
  car.direction = dir;
}

function addHuman() {
  const g = new THREE.Group();
  world.add(g);
  box(g, 0, 1.15, 0, 0.55, 0.8, 0.32, mat(0xe4dcca), true);
  box(g, 0, 0.52, 0, 0.48, 0.8, 0.28, mat(0x313938), true);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 9), mat(0xb67f60));
  head.position.y = 1.82;
  head.castShadow = true;
  g.add(head);
  const legs = [];
  for (const sx of [-1, 1]) {
    box(g, sx * 0.16, 0.22, 0.02, 0.2, 0.42, 0.25, mat(0x1d2222), true);
  }
  return { g, legs };
}

const player = addHuman();
const pos = new THREE.Vector3(4, 0, 4);
const vel = new THREE.Vector3();
let yaw = 0.7, pitch = 0.28, vehicle = null, paused = false, elapsed = 0, inRope = false;
const keys = {};
const joy = { x: 0, y: 0 };

function setPrompt(text = '') { $('prompt').innerHTML = text ? `<b>${text}</b>` : ''; }

function startEngine() {
  if (!window.AudioContext) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  const ctx = window.__engineCtx || new Audio();
  window.__engineCtx = ctx;
}

window.addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'KeyE') enterExit(); if (e.code === 'KeyF') toggleRope(); if (e.code === 'Escape') togglePause(); });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

let dragging = false, lastX = 0, lastY = 0;
renderer.domElement.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
window.addEventListener('pointerup', () => dragging = false);
window.addEventListener('pointermove', (e) => {
  if (!dragging || innerWidth < 800) return;
  yaw -= (e.clientX - lastX) * 0.004;
  pitch = THREE.MathUtils.clamp(pitch + (e.clientY - lastY) * 0.003, -0.1, 0.75);
  lastX = e.clientX; lastY = e.clientY;
});

function nearestCar(maxDistance = 5) {
  let result = null, dist = maxDistance;
  for (const car of cars) {
    const d = car.g.position.distanceTo(pos);
    if (!car.traffic && d < dist) { dist = d; result = car; }
  }
  return result;
}

function enterExit() {
  if (vehicle) {
    pos.copy(vehicle.g.position).add(new THREE.Vector3(Math.cos(vehicle.g.rotation.y) * 2.8, 0, -Math.sin(vehicle.g.rotation.y) * 2.8));
    player.g.visible = true;
    vehicle = null;
    $('speedometer').classList.add('hidden');
  } else {
    const car = nearestCar();
    if (car) {
      vehicle = car;
      vehicle.speed = 0;
      player.g.visible = false;
      $('speedometer').classList.remove('hidden');
      $('vehicle-name').textContent = car.name.toUpperCase();
      startEngine();
    }
  }
}

let ropeMesh = null;
function toggleRope() {
  inRope = !inRope;
  if (inRope) {
    const geo = new THREE.BufferGeometry().setFromPoints([pos.clone(), pos.clone().add(new THREE.Vector3(0, 18, 0))]);
    ropeMesh = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xe5c486 }));
    scene.add(ropeMesh);
  } else if (ropeMesh) {
    scene.remove(ropeMesh);
    ropeMesh.geometry.dispose(); ropeMesh = null;
  }
}

function togglePause() {
  paused = !paused;
  $('pause-overlay').classList.toggle('hidden', !paused);
}
$('pause-btn').addEventListener('click', togglePause);
$('resume-btn').addEventListener('click', togglePause);
$('sound-btn').addEventListener('click', () => $('sound-btn').classList.toggle('muted'));

const joyBase = $('joystick'), joyKnob = $('joy-knob');
let joyPointer = null;
function updateJoy(e) {
  const r = joyBase.getBoundingRect?.() || joyBase.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const len = Math.hypot(dx, dy), max = r.width * 0.34;
  if (len > max) { dx = dx / len * max; dy = dy / len * max; }
  joy.x = dx / max; joy.y = dy / max;
  joyKnob.style.transform = `translate(${dx}px,${dy}px)`;
}
joyBase.addEventListener('pointerdown', (e) => { joyPointer = e.pointerId; joyBase.setPointerCapture(e.pointerId); updateJoy(e); });
joyBase.addEventListener('pointermove', (e) => { if (e.pointerId === joyPointer) updateJoy(e); });
joyBase.addEventListener('pointerup', () => { joyPointer = null; joy.x = 0; joy.y = 0; joyKnob.style.transform = 'translate(0,0)'; });

// Touch actions.
document.querySelectorAll('[data-action]').forEach((btn) => {
  const action = btn.dataset.action;
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (action === 'enter') enterExit(); else if (action === 'rope') toggleRope(); else if (action === 'jump') keys.Space = true; else keys[action] = true; });
  btn.addEventListener('pointerup', () => { if (action === 'jump') keys.Space = false; else keys[action] = false; });
});

function updateCarTraffic(dt) {
  for (const car of cars) {
    if (!car.traffic) continue;
    if (car.axis === 'z') car.g.position.z += car.direction * car.speed * dt;
    else car.g.position.x += car.direction * car.speed * dt;
    if (car.g.position.x > 168) car.g.position.x = -168;
    if (car.g.position.x < -168) car.g.position.x = 168;
    if (car.g.position.z > 168) car.g.position.z = -168;
    if (car.g.position.z < -168) car.g.position.z = 168;
  }
}

let verticalVelocity = 0, grounded = true;
function updatePlayer(dt) {
  if (vehicle) {
    const forward = (keys.KeyW || keys.accelerate ? 1 : 0) - (keys.KeyS || keys.brake ? 1 : 0);
    const steer = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0);
    vehicle.speed += forward * 18 * dt;
    vehicle.speed *= Math.pow(0.985, dt * 60);
    vehicle.speed = THREE.MathUtils.clamp(vehicle.speed, -8, 28);
    vehicle.g.rotation.y += steer * dt * 1.25 * (vehicle.speed >= 0 ? 1 : -1) * Math.min(1, Math.abs(vehicle.speed) / 4);
    vehicle.g.position.x -= Math.sin(vehicle.g.rotation.y) * vehicle.speed * dt;
    vehicle.g.position.z -= Math.cos(vehicle.g.rotation.y) * vehicle.speed * dt;
    vehicle.g.position.x = THREE.MathUtils.clamp(vehicle.g.position.x, -160, 160);
    vehicle.g.position.z = THREE.MathUtils.clamp(vehicle.g.position.z, -160, 160);
    pos.copy(vehicle.g.position);
    $('speed').textContent = Math.round(Math.abs(vehicle.speed * 3.6));
    for (const wheel of vehicle.wheels) wheel.rotation.x += vehicle.speed * dt;
  } else {
    const forward = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) - joy.y;
    const side = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
    const moveLength = Math.hypot(forward, side);
    const speed = (keys.ShiftLeft || keys.run ? 9 : 5.2);
    if (moveLength > 0.05) {
      const f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const r = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw));
      const move = f.multiplyScalar(forward).add(r.multiplyScalar(side)).normalize().multiplyScalar(speed * dt);
      pos.add(move);
      yaw = THREE.MathUtils.lerp(yaw, Math.atan2(-move.x, -move.z), 0.12);
    }
    pos.x = THREE.MathUtils.clamp(pos.x, -168, 168);
    pos.z = THREE.MathUtils.clamp(pos.z, -168, 168);
    if (keys.Space && grounded) { verticalVelocity = 7; grounded = false; }
    verticalVelocity -= 18 * dt;
    pos.y += verticalVelocity * dt;
    if (pos.y <= 0) { pos.y = 0; verticalVelocity = 0; grounded = true; }
    player.g.position.copy(pos);
    player.g.rotation.y = yaw;
  }
}

function updateCamera(dt) {
  const target = vehicle ? vehicle.g.position : pos;
  let dist = vehicle ? 8.5 : 6.2;
  const desired = new THREE.Vector3(target.x + Math.sin(yaw) * dist * Math.cos(pitch), target.y + 3.2 + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * dist * Math.cos(pitch));
  camera.position.lerp(desired, 1 - Math.pow(0.001, dt));
  camera.lookAt(target.x, target.y + (vehicle ? 1.2 : 1.5), target.z);
}

function updateMinimap() {
  const c = $('minimap'), ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 240, 240);
  ctx.fillStyle = '#73827d'; ctx.fillRect(0, 0, 240, 240);
  ctx.strokeStyle = '#cbd2c6'; ctx.lineWidth = 10;
  for (let n = 12; n < 240; n += 34) { ctx.beginPath(); ctx.moveTo(n, 0); ctx.lineTo(n, 240); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, n); ctx.lineTo(240, n); ctx.stroke(); }
  ctx.save(); ctx.translate(120, 120); ctx.rotate(-yaw); ctx.fillStyle = '#f1c16b'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(7, 8); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = '700 10px DM Sans'; ctx.fillText('TASHKENT', 86, 229);
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!paused) {
    elapsed += dt;
    updateCarTraffic(dt);
    updatePlayer(dt);
    updateCamera(dt);
    updateMinimap();
    const car = vehicle ? null : nearestCar();
    setPrompt(car ? `E · ENTER ${car.name.toUpperCase()}` : '');
    if (ropeMesh) {
      ropeMesh.geometry.dispose();
      ropeMesh.geometry = new THREE.BufferGeometry().setFromPoints([pos.clone(), pos.clone().add(new THREE.Vector3(0, 18, 0))]);
    }
  }
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
  renderer.setSize(innerWidth, innerHeight);
});

updateCamera(1);
animate();
setTimeout(() => $('loading').classList.add('hidden'), 900);
