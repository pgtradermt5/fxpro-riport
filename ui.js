let controlMode = 'pc';
let buildMode = null;

function setControl(mode) {
  controlMode = mode;
  document.getElementById('ctrl-pc').classList.toggle('active-ctrl', mode === 'pc');
  document.getElementById('ctrl-mobile').classList.toggle('active-ctrl', mode === 'mobile');
}

function toggleMusic() {
  musicEnabled = !musicEnabled;
  document.getElementById('btn-music').innerText = musicEnabled ? '🎵 Zene: BE' : '🔇 Zene: KI';
}

function getIdleWorkers() {
  return units.filter(u => u.userData.team === 'jatekos' && u.userData.role === 'munkas' && !u.userData.targetRes && !u.userData.returning && !u.userData.targetRepair && !u.userData.targetPos);
}

function selectIdleWorkers() {
  const idle = getIdleWorkers();
  if (idle.length === 0) return;
  selected.forEach(u => u.userData.ring.visible = false);
  selected = [...idle];
  selected.forEach(u => u.userData.ring.visible = true);
  camera.position.x = selected[0].position.x;
  camera.position.z = selected[0].position.z - 22;
  playSound('katt');
}

function startBuildMode(type) {
  buildMode = type;
  document.getElementById('build-hint').style.display = 'block';
  playSound('katt');
}

function cancelBuildMode() {
  buildMode = null;
  document.getElementById('build-hint').style.display = 'none';
}

function getPop() {
  return units.filter(u => u.userData.team === 'jatekos').length;
}
function updateUI() {
  const kor = state.korszak === 1 ? 'Középkor' : 'Várkor';
  const pop = getPop();
  const full = pop >= state.maxPop;
  document.getElementById('res').innerText = `Fa: ${state.fa} | Arany: ${state.arany} | Népesség: ${pop}/${state.maxPop} | ${kor}`;
  document.getElementById('btn-idle').innerText = `💤 Tétlen: ${getIdleWorkers().length}`;

  document.getElementById('btn-worker').disabled = full || state.fa < 50;
  document.getElementById('btn-house').disabled = state.fa < 60 || state.houses >= 6;
  document.getElementById('btn-depot').disabled = state.fa < 70;
  document.getElementById('btn-wall').disabled = state.fa < 25;
  document.getElementById('btn-barracks').disabled = state.fa < 100 || state.arany < 50;
  document.getElementById('btn-tower').disabled = state.fa < 80 || state.arany < 40 || towers.filter(t => t.userData.team === 'jatekos').length >= 4;
  document.getElementById('btn-soldier').disabled = full || state.fa < 40 || state.arany < 30;
  document.getElementById('btn-archer').disabled = full || state.fa < 50 || state.arany < 40;
  document.getElementById('btn-knight').disabled = full || state.korszak < 2 || state.fa < 80 || state.arany < 70;
  document.getElementById('btn-priest').disabled = full || state.korszak < 2 || state.fa < 60 || state.arany < 60;
  document.getElementById('btn-catapult').disabled = full || state.korszak < 2 || state.fa < 120 || state.arany < 100;
  document.getElementById('btn-upg-atk').disabled = state.atkLevel >= 4 || state.fa < 90 || state.arany < 60;
  document.getElementById('btn-upg-def').disabled = state.defLevel >= 4 || state.fa < 90 || state.arany < 60;
  document.getElementById('btn-age').disabled = state.korszak !== 1 || state.fa < 200 || state.arany < 150;
}

function epitsHazat() {
  if (state.fa >= 60 && state.houses < 6) {
    state.fa -= 60;
    const spots = [[-21, -13], [-21, -17], [-21, -21], [-17, -21], [-13, -21], [-9, -21]];
    const [hx, hz] = spots[state.houses];
    createBuilding(hx, hz, 0x8d6e63, 0xd84315, 150, true, 0.55);
    state.houses++;
    state.maxPop += 5;
    playSound('epites');
    updateUI();
  }
}

function epitsOrtornyot() {
  const playerTowers = towers.filter(t => t.userData.team === 'jatekos').length;
  if (state.fa >= 80 && state.arany >= 40 && playerTowers < 4) {
    state.fa -= 80; state.arany -= 40; playSound('epites');
    const spots = [[-8, -8], [-22, -8], [-8, -22], [-22, -22]];
    const [tx, tz] = spots[playerTowers];
    createTower(tx, tz, 'jatekos');
    updateUI();
  }
}

function ujMunkas() {
  if (getPop() < state.maxPop && state.fa >= 50) {
    state.fa -= 50; playSound('epites');
    spawnUnit(-15 + (Math.random()*4-2), -18.5, 'jatekos', 'munkas');
    updateUI();
  }
}
function epitsKaszarnat() {
  if (!state.kaszarnya && state.fa >= 100 && state.arany >= 50) {
    state.fa -= 100; state.arany -= 50; playSound('epites');
    state.kaszarnya = createBuilding(-9, -12, 0x455a64, 0xff9800, 300);
    document.getElementById('btn-barracks').style.display = 'none';
    document.getElementById('btn-soldier').style.display = 'inline-block';
    document.getElementById('btn-archer').style.display = 'inline-block';
    document.getElementById('btn-knight').style.display = 'inline-block';
    document.getElementById('btn-priest').style.display = 'inline-block';
    document.getElementById('btn-catapult').style.display = 'inline-block';
    updateUI();
  }
}

function ujEgyseg(role) {
  const costs = {
    katona:   { f: 40,  a: 30 },
    ijasz:    { f: 50,  a: 40 },
    lovag:    { f: 80,  a: 70 },
    pap:      { f: 60,  a: 60 },
    katapult: { f: 120, a: 100 }
  };
  const costF = costs[role].f;
  const costA = costs[role].a;
  if (getPop() < state.maxPop && state.kaszarnya && state.fa >= costF && state.arany >= costA) {
    state.fa -= costF; state.arany -= costA; playSound('epites');
    spawnUnit(-9 + (Math.random()*4-2), -15, 'jatekos', role);
    updateUI();
  }
}

function fejlesztTámadás() {
  if (state.atkLevel < 4 && state.fa >= 90 && state.arany >= 60) {
    state.fa -= 90; state.arany -= 60; state.atkLevel++; playSound('epites');
    document.getElementById('btn-upg-atk').innerText = state.atkLevel >= 4 ? '⚔️ Kard MAX' : `⚔️ Kard Lv${state.atkLevel} (90Fa,60Ar)`;
    updateUI();
  }
}

function fejlesztPáncél() {
  if (state.defLevel < 4 && state.fa >= 90 && state.arany >= 60) {
    state.fa -= 90; state.arany -= 60; state.defLevel++; playSound('epites');
    document.getElementById('btn-upg-def').innerText = state.defLevel >= 4 ? '🛡️ Páncél MAX' : `🛡️ Páncél Lv${state.defLevel} (90Fa,60Ar)`;
    updateUI();
  }
}

function korszakValtas() {
  if (state.korszak === 1 && state.fa >= 200 && state.arany >= 150) {
    state.fa -= 200; state.arany -= 150; state.korszak = 2; playSound('epites');
    townCenter.children[0].material.color.setHex(0xffd700);
    document.getElementById('btn-age').innerText = 'Várkor aktív';
    units.filter(u => u.userData.team === 'jatekos').forEach(u => { u.userData.hp = Math.round(u.userData.hp * 1.3); u.userData.maxHp = u.userData.hp; });
    updateUI();
  }
}

function startGame(diff) {
  playSound('epites');
  if (controlMode === 'mobile') document.getElementById('mobile-controls').style.display = 'block';
  if (diff === 'konnyu') { state.fa = 250; state.arany = 180; state.waveBase = 55; state.dmgMult = 0.6; state.hpMult = 0.7; townCenter.userData.hp = 500; spawnUnit(-14, -16, 'jatekos', 'katona'); }
  else if (diff === 'kozepes') { state.fa = 180; state.arany = 120; state.waveBase = 35; spawnUnit(46, 47, 'ellenseg', 'katona'); spawnUnit(49, 46, 'ellenseg', 'katona'); }
  else { state.fa = 120; state.arany = 80; state.waveBase = 24; state.dmgMult = 1.25; state.hpMult = 1.25; spawnUnit(46, 47, 'ellenseg', 'katona'); spawnUnit(49, 46, 'ellenseg', 'ijasz'); spawnUnit(47, 51, 'ellenseg', 'katona'); }
  state.waveTimer = state.waveBase;
  spawnResources();
  spawnUnit(-12, -18, 'jatekos', 'munkas'); spawnUnit(-15, -19, 'jatekos', 'munkas'); spawnUnit(-18, -18, 'jatekos', 'munkas');
  updateUI();
  document.getElementById('menu').style.display = 'none';
  state.running = true;
}

const mmCanvas = document.getElementById('minimap'), mmCtx = mmCanvas.getContext('2d');
function moveCamMinimap(clientX, clientY) {
  const rect = mmCanvas.getBoundingClientRect();
  const rx = (clientX - rect.left) / 150 - 0.5, rz = (clientY - rect.top) / 150 - 0.5;
  camera.position.x = rx * MAP_SIZE;
  camera.position.z = -rz * MAP_SIZE - 18;
  camera.lookAt(camera.position.x, 0, camera.position.z + 23);
}
mmCanvas.addEventListener('mousedown', e => moveCamMinimap(e.clientX, e.clientY));
mmCanvas.addEventListener('touchstart', e => { e.preventDefault(); moveCamMinimap(e.touches[0].clientX, e.touches[0].clientY); });

function drawMinimap() {
  mmCtx.clearRect(0, 0, 160, 160);
  const toMM = (x, z) => [(x / MAP_SIZE + 0.5) * 160, (-z / MAP_SIZE + 0.5) * 160];
  resources.forEach(r => { if (r.visible) { const [mx, mz] = toMM(r.position.x, r.position.z); mmCtx.fillStyle = r.userData.type === 'fa' ? '#4caf50' : '#ffd700'; mmCtx.fillRect(mx-2, mz-2, 4, 4); }});
  depots.forEach(d => { const [mx, mz] = toMM(d.position.x, d.position.z); mmCtx.fillStyle = '#dce775'; mmCtx.fillRect(mx-3, mz-3, 6, 6); });
  units.forEach(u => { const [mx, mz] = toMM(u.position.x, u.position.z); mmCtx.fillStyle = u.userData.team === 'jatekos' ? '#00e5ff' : '#ff5722'; mmCtx.fillRect(mx-2.5, mz-2.5, 5, 5); });
  const [tx, tz] = toMM(townCenter.position.x, townCenter.position.z); mmCtx.fillStyle = '#2196f3'; mmCtx.fillRect(tx-5, tz-5, 10, 10);
  const [ex, ez] = toMM(enemyBase.position.x, enemyBase.position.z); mmCtx.fillStyle = '#f44336'; mmCtx.fillRect(ex-5, ez-5, 10, 10);
  const [cx, cz] = toMM(camera.position.x, camera.position.z + 20); mmCtx.strokeStyle = '#ffeb3b'; mmCtx.strokeRect(cx-12, cz-12, 24, 24);
}
