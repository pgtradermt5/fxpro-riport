const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let musicEnabled = true;

function playSound(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  const now = audioCtx.currentTime;
  if (type === 'katt') { osc.type = 'sine'; osc.frequency.setValueAtTime(600, now); osc.frequency.exponentialRampToValueAtTime(900, now + 0.08); gain.gain.setValueAtTime(0.15, now); gain.gain.linearRampToValueAtTime(0, now + 0.08); osc.start(); osc.stop(now + 0.08); }
  else if (type === 'vagas') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(140, now); osc.frequency.linearRampToValueAtTime(60, now + 0.12); gain.gain.setValueAtTime(0.2, now); gain.gain.linearRampToValueAtTime(0, now + 0.12); osc.start(); osc.stop(now + 0.12); }
  else if (type === 'kard') { osc.type = 'square'; osc.frequency.setValueAtTime(320, now); osc.frequency.exponentialRampToValueAtTime(110, now + 0.15); gain.gain.setValueAtTime(0.15, now); gain.gain.linearRampToValueAtTime(0, now + 0.15); osc.start(); osc.stop(now + 0.15); }
  else if (type === 'ij') { osc.type = 'triangle'; osc.frequency.setValueAtTime(800, now); osc.frequency.exponentialRampToValueAtTime(300, now + 0.1); gain.gain.setValueAtTime(0.15, now); gain.gain.linearRampToValueAtTime(0, now + 0.1); osc.start(); osc.stop(now + 0.1); }
  else if (type === 'boom') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(120, now); osc.frequency.exponentialRampToValueAtTime(30, now + 0.35); gain.gain.setValueAtTime(0.3, now); gain.gain.linearRampToValueAtTime(0, now + 0.35); osc.start(); osc.stop(now + 0.35); }
  else if (type === 'heal') { osc.type = 'sine'; osc.frequency.setValueAtTime(500, now); osc.frequency.linearRampToValueAtTime(950, now + 0.2); gain.gain.setValueAtTime(0.12, now); gain.gain.linearRampToValueAtTime(0, now + 0.2); osc.start(); osc.stop(now + 0.2); }
  else if (type === 'epites') { osc.type = 'triangle'; osc.frequency.setValueAtTime(250, now); osc.frequency.linearRampToValueAtTime(550, now + 0.25); gain.gain.setValueAtTime(0.25, now); gain.gain.linearRampToValueAtTime(0, now + 0.25); osc.start(); osc.stop(now + 0.25); }
}

const melodyNotes = [261.6, 293.7, 329.6, 392.0, 440.0, 392.0, 329.6, 293.7];
let noteIdx = 0;
setInterval(() => {
  if (!state.running || !musicEnabled) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  const now = audioCtx.currentTime;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(melodyNotes[noteIdx % melodyNotes.length], now);
  gain.gain.setValueAtTime(0.04, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
  osc.start(); osc.stop(now + 0.45);
  noteIdx++;
}, 550);

const MAP_SIZE = 160;
let state = {
  fa: 150, arany: 100, korszak: 1, kaszarnya: null,
  maxPop: 10, houses: 0, atkLevel: 1, defLevel: 1,
  waveTimer: 45, waveBase: 45, waveNum: 0, dmgMult: 1, hpMult: 1, running: false
};
let units = [], resources = [], arrows = [], selected = [], towers = [], particles = [], playerBuildings = [], depots = [], walls = [], clouds = [];

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(-15, 26, -40);
camera.lookAt(-15, 0, -15);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(40, 70, 40);
scene.add(dirLight);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE), new THREE.MeshLambertMaterial({ color: 0x3b7a2a }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const river = new THREE.Mesh(new THREE.PlaneGeometry(MAP_SIZE, 7), new THREE.MeshLambertMaterial({ color: 0x1e88e5 }));
river.rotation.x = -Math.PI / 2;
river.rotation.z = -Math.PI / 4;
river.position.set(15, 0.03, 15);
scene.add(river);

function createBridge(x, z) {
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 9), new THREE.MeshLambertMaterial({ color: 0x8d6e63 }));
  bridge.position.set(x, 0.15, z);
  bridge.rotation.y = -Math.PI / 4;
  scene.add(bridge);
}
createBridge(5, 25);
createBridge(25, 5);

for (let i = 0; i < 12; i++) {
  const cloud = new THREE.Mesh(new THREE.BoxGeometry(10 + Math.random()*8, 1.5, 6 + Math.random()*5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
  cloud.position.set(Math.random()*160 - 80, 32 + Math.random()*8, Math.random()*160 - 80);
  scene.add(cloud);
  clouds.push(cloud);
}
for (let i = 0; i < 20; i++) {
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 + Math.random()*0.8), new THREE.MeshLambertMaterial({ color: 0x757575 }));
  rock.position.set(Math.random()*150 - 75, 0.3, Math.random()*150 - 75);
  scene.add(rock);
}
function createHpBar(parent, yOffset, width, colorHex) {
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.16), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }));
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.06, 0.11), new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide }));
  fill.position.z = 0.01;
  const grp = new THREE.Group();
  grp.add(bg, fill);
  grp.position.y = yOffset;
  parent.add(grp);
  return { grp, fill };
}

function spawnParticles(pos, colorHex, count = 6) {
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: colorHex }));
    p.position.copy(pos).add(new THREE.Vector3(0, 1, 0));
    p.userData = { vel: new THREE.Vector3((Math.random() - 0.5) * 7, Math.random() * 6 + 2, (Math.random() - 0.5) * 7), life: 0.5 };
    scene.add(p);
    particles.push(p);
  }
}

function createBuilding(x, z, bodyColor, roofColor, hp, isPlayer = true, scale = 1, isDepot = false) {
  const grp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(4 * scale, 2.5 * scale, 4 * scale), new THREE.MeshLambertMaterial({ color: bodyColor }));
  base.position.y = 1.25 * scale;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2 * scale, 1.8 * scale, 4), new THREE.MeshLambertMaterial({ color: roofColor }));
  roof.position.y = 3.4 * scale; roof.rotation.y = Math.PI / 4;
  grp.add(base, roof);
  grp.position.set(x, 0, z);
  const hpBar = createHpBar(grp, 4.7 * scale, 2.8 * scale, isPlayer ? 0x00ff00 : 0xff3333);
  grp.userData = { hp, maxHp: hp, isBuilding: true, team: isPlayer ? 'jatekos' : 'ellenseg', isDepot, hpBar };
  scene.add(grp);
  if (isPlayer) playerBuildings.push(grp);
  if (isDepot) depots.push(grp);
  return grp;
}

const townCenter = createBuilding(-15, -15, 0x2196f3, 0x0d47a1, 450, true, 1, true);
const enemyBase = createBuilding(50, 50, 0xf44336, 0x424242, 350, false);

function createWall(x, z) {
  const grp = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 1.2), new THREE.MeshLambertMaterial({ color: 0x90a4ae }));
  mesh.position.y = 1.3;
  grp.add(mesh);
  grp.position.set(x, 0, z);
  const hpBar = createHpBar(grp, 3.2, 2.0, 0x00ff00);
  grp.userData = { hp: 350, maxHp: 350, isBuilding: true, isWall: true, team: 'jatekos', hpBar };
  scene.add(grp);
  walls.push(grp);
  playerBuildings.push(grp);
  return grp;
}

function createTower(x, z, team = 'jatekos') {
  const grp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 4.5, 8), new THREE.MeshLambertMaterial({ color: 0x78909c }));
  base.position.y = 2.25;
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.4, 8), new THREE.MeshLambertMaterial({ color: team === 'jatekos' ? 0x1565c0 : 0xc62828 }));
  top.position.y = 5.2;
  grp.add(base, top);
  grp.position.set(x, 0, z);
  const hpBar = createHpBar(grp, 6.2, 1.8, team === 'jatekos' ? 0x00ff00 : 0xff3333);
  grp.userData = { hp: 250, maxHp: 250, isTower: true, isBuilding: true, team, timer: 0, hpBar };
  scene.add(grp);
  towers.push(grp);
  if (team === 'jatekos') playerBuildings.push(grp);
  return grp;
}

createTower(44, 50, 'ellenseg');
createTower(50, 44, 'ellenseg');
function addTree(x, z) {
  const grp = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2), new THREE.MeshLambertMaterial({ color: 0x6d4c41 }));
  trunk.position.y = 1;
  const leaves = new THREE.Mesh(new THREE.SphereGeometry(1.3), new THREE.MeshLambertMaterial({ color: 0x2e7d32 }));
  leaves.position.y = 2.3;
  grp.add(trunk, leaves); grp.position.set(x, 0, z);
  grp.userData = { type: 'fa', amount: 80 };
  scene.add(grp); resources.push(grp);
}

function addGold(x, z) {
  const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2), new THREE.MeshLambertMaterial({ color: 0xffd700 }));
  mesh.position.set(x, 0.8, z);
  mesh.userData = { type: 'arany', amount: 150 };
  scene.add(mesh); resources.push(mesh);
}

function spawnResources() {
  for (let i = 0; i < 14; i++) {
    let x = -15 + (Math.random() * 34 - 17), z = -15 + (Math.random() * 34 - 17);
    if (Math.hypot(x + 15, z + 15) > 6.5) addTree(x, z);
  }
  for (let i = 0; i < 5; i++) {
    let x = -15 + (Math.random() * 28 - 14), z = -15 + (Math.random() * 28 - 14);
    if (Math.hypot(x + 15, z + 15) > 7) addGold(x, z);
  }
  for (let i = 0; i < 75; i++) {
    let x = (Math.random() * 144) - 72, z = (Math.random() * 144) - 72;
    if (Math.hypot(x + 15, z + 15) < 7 || Math.hypot(x - 50, z - 50) < 9 || Math.abs(x + z - 30) < 8) continue;
    addTree(x, z);
  }
  for (let i = 0; i < 24; i++) {
    let x = (Math.random() * 140) - 70, z = (Math.random() * 140) - 70;
    if (Math.hypot(x + 15, z + 15) < 8 || Math.hypot(x - 50, z - 50) < 10 || Math.abs(x + z - 30) < 8) continue;
    addGold(x, z);
  }
}

function spawnUnit(x, z, team, role, isWave = false) {
  const grp = new THREE.Group();
  let col = team === 'ellenseg' ? 0xf44336 : (role === 'munkas' ? 0xff9800 : (role === 'katona' ? 0x00bcd4 : (role === 'ijasz' ? 0x8bc34a : (role === 'lovag' ? 0x9c27b0 : (role === 'katapult' ? 0x795548 : 0xffffff)))));

  if (role === 'katapult') {
    const cart = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 2.2), new THREE.MeshLambertMaterial({ color: 0x5d4037 }));
    cart.position.y = 0.5;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.6, 0.25), new THREE.MeshLambertMaterial({ color: 0x3e2723 }));
    arm.position.set(0, 1.3, 0); arm.rotation.x = -0.4;
    grp.add(cart, arm);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 0.8), new THREE.MeshLambertMaterial({ color: col }));
    body.position.y = role === 'lovag' ? 1.1 : 0.7;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35), new THREE.MeshLambertMaterial({ color: team === 'jatekos' ? 0xffccbc : 0x212121 }));
    head.position.y = role === 'lovag' ? 2.05 : 1.65;
    if (role === 'lovag') {
      const horse = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 1.8), new THREE.MeshLambertMaterial({ color: 0x5d4037 }));
      horse.position.y = 0.4;
      grp.add(horse);
    }
    grp.add(body, head);
  }

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.0, 24), new THREE.MeshBasicMaterial({ color: 0x00ff00, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; ring.visible = false;
  const hpBar = createHpBar(grp, role === 'lovag' ? 2.65 : 2.3, 1.2, team === 'jatekos' ? 0x00ff00 : 0xff3333);
  grp.add(ring);
  grp.position.set(x, 0, z);

  const stats = {
    munkas:   { hp: 40,  spd: 5.5, rng: 1.8,  dmg: 5 },
    katona:   { hp: 110, spd: 6.5, rng: 1.8,  dmg: 22 },
    ijasz:    { hp: 75,  spd: 6.5, rng: 9.5,  dmg: 16 },
    lovag:    { hp: 200, spd: 9.0, rng: 2.0,  dmg: 38 },
    pap:      { hp: 65,  spd: 6.0, rng: 8.0,  dmg: 15 },
    katapult: { hp: 140, spd: 3.5, rng: 18.0, dmg: 65 }
  };
  let s = stats[role];
  let hp = team === 'ellenseg' ? Math.round(s.hp * state.hpMult) : s.hp;

  grp.userData = {
    team, role, hp, maxHp: hp, ring, isWave, hpBar,
    speed: team === 'ellenseg' ? s.spd * 0.85 : s.spd,
    range: s.rng, dmg: s.dmg,
    targetPos: null, targetRes: null, targetEnemy: null, targetHeal: null, targetRepair: null,
    returning: false, cargo: 0, cargoType: null, lastType: null, stuckTimer: 0, timer: 0
  };
  scene.add(grp); units.push(grp);
  return grp;
}
