const keys = {};
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (state.running && selected.length > 1) {
    if (k === 'q') rotateFormation(-0.4);
    if (k === 'e') rotateFormation(0.4);
  }
  if (k === 'escape' && buildMode) cancelBuildMode();
});
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
window.addEventListener('wheel', e => { if (state.running) zoomCam(e.deltaY * 0.02); });

function clearSelection() {
  selected.forEach(u => u.userData.ring.visible = false);
  selected = [];
  formationAnchor = null;
  updateFormationUI();
  playSound('katt');
}

function zoomCam(delta) {
  camera.position.y = Math.max(10, Math.min(48, camera.position.y + delta));
  camera.position.z += delta * 0.75;
}

const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2();
let dragStart = null, rightDragStart = null, rightDragWorld = null;
let lastTapTime = 0, lastTapUnit = null;
const selBox = document.getElementById('sel-box');

function getGroundPoint(clientX, clientY) {
  mouse.x = (clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObject(ground);
  return hits.length > 0 ? hits[0].point : null;
}

function issueCommandAt(clientX, clientY, customAngle = null) {
  mouse.x = (clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  playSound('katt');

  const resHits = raycaster.intersectObjects(resources, true);
  const enemyObjs = [...units.filter(u => u.userData.team === 'ellenseg'), ...towers.filter(t => t.userData.team === 'ellenseg'), enemyBase];
  const enemyHits = raycaster.intersectObjects(enemyObjs, true);
  const allyObjs = units.filter(u => u.userData.team === 'jatekos');
  const allyHits = raycaster.intersectObjects(allyObjs, true);
  const buildHits = raycaster.intersectObjects(playerBuildings, true);
  const groundHits = raycaster.intersectObject(ground);

  const combatUnits = selected.filter(u => u.userData.role !== 'munkas');
  let centerPos = new THREE.Vector3();
  if (combatUnits.length > 0) {
    combatUnits.forEach(u => centerPos.add(u.position));
    centerPos.divideScalar(combatUnits.length);
  }

  selected.forEach((u, i) => {
    const d = u.userData;
    d.targetRes = null; d.targetEnemy = null; d.targetHeal = null; d.targetRepair = null; d.returning = false; d.lastType = null;

    if (resHits.length > 0 && d.role === 'munkas') {
      let obj = resHits[0].object; while (obj.parent && !resources.includes(obj)) obj = obj.parent;
      d.targetRes = obj;
    } else if (buildHits.length > 0 && d.role === 'munkas') {
      let obj = buildHits[0].object; while (obj.parent && !playerBuildings.includes(obj)) obj = obj.parent;
      if (obj.userData.hp < obj.userData.maxHp) d.targetRepair = obj;
    } else if (enemyHits.length > 0) {
      let obj = enemyHits[0].object; while (obj.parent && !enemyObjs.includes(obj)) obj = obj.parent;
      d.targetEnemy = obj;
    } else if (allyHits.length > 0 && d.role === 'pap') {
      let obj = allyHits[0].object; while (obj.parent && !allyObjs.includes(obj)) obj = obj.parent;
      if (obj !== u) d.targetHeal = obj;
    } else if (groundHits.length > 0) {
      const pt = groundHits[0].point;
      formationAnchor = pt.clone();
      const cIdx = combatUnits.indexOf(u);
      if (cIdx !== -1 && combatUnits.length > 1) {
        formationAngle = customAngle !== null ? customAngle : Math.atan2(pt.x - centerPos.x, pt.z - centerPos.z);
        const offset = getFormationOffset(cIdx, combatUnits.length, formationAngle);
        d.targetPos = new THREE.Vector3(pt.x + offset.x, 0, pt.z + offset.z);
      } else {
        d.targetPos = new THREE.Vector3(pt.x + (i % 3) * 1.4 - 1.4, 0, pt.z + Math.floor(i / 3) * 1.4);
      }
    }
  });
}
function selectAllVisibleOfRole(role) {
  units.filter(u => u.userData.team === 'jatekos' && u.userData.role === role).forEach(u => {
    const pos = u.position.clone().project(camera);
    if (pos.x >= -1 && pos.x <= 1 && pos.y >= -1 && pos.y <= 1 && !selected.includes(u)) {
      selected.push(u); u.userData.ring.visible = true;
    }
  });
  formationAnchor = null; updateFormationUI(); playSound('katt');
}

function handlePointerDown(x, y, button, target) {
  if (!state.running || target.tagName === 'BUTTON' || target.id === 'minimap') return;

  if (buildMode) {
    if (button === 0) {
      const pt = getGroundPoint(x, y);
      if (pt) {
        if (buildMode === 'depot' && state.fa >= 70) {
          state.fa -= 70;
          createBuilding(pt.x, pt.z, 0x9e9d24, 0x558b2f, 200, true, 0.65, true);
          playSound('epites'); updateUI();
        } else if (buildMode === 'wall' && state.fa >= 25) {
          state.fa -= 25;
          createWall(pt.x, pt.z);
          playSound('epites'); updateUI();
        }
      }
      cancelBuildMode();
    } else if (button === 2) {
      cancelBuildMode();
    }
    return;
  }

  if (button === 0) {
    dragStart = { x, y };
    selBox.style.left = x + 'px'; selBox.style.top = y + 'px';
    selBox.style.width = '0px'; selBox.style.height = '0px'; selBox.style.display = 'block';
  } else if (button === 2 && selected.length > 0) {
    rightDragStart = { x, y }; rightDragWorld = getGroundPoint(x, y);
  }
}

function handlePointerMove(x, y) {
  if (dragStart) {
    selBox.style.left = Math.min(dragStart.x, x) + 'px';
    selBox.style.top = Math.min(dragStart.y, y) + 'px';
    selBox.style.width = Math.abs(x - dragStart.x) + 'px';
    selBox.style.height = Math.abs(y - dragStart.y) + 'px';
  } else if (rightDragStart && rightDragWorld && Math.hypot(x - rightDragStart.x, y - rightDragStart.y) > 12) {
    const curPt = getGroundPoint(x, y);
    if (curPt) showFormationPreview(rightDragWorld, Math.atan2(curPt.x - rightDragWorld.x, curPt.z - rightDragWorld.z));
  }
}

function handlePointerUp(x, y, button) {
  if (button === 2 && rightDragStart) {
    clearPreviewMarkers();
    const isDrag = rightDragWorld && Math.hypot(x - rightDragStart.x, y - rightDragStart.y) > 12;
    const curPt = isDrag ? getGroundPoint(x, y) : null;
    const angle = curPt ? Math.atan2(curPt.x - rightDragWorld.x, curPt.z - rightDragWorld.z) : null;
    issueCommandAt(rightDragStart.x, rightDragStart.y, angle);
    rightDragStart = null; rightDragWorld = null;
    return;
  }

  if (button !== 0 || !dragStart) return;
  selBox.style.display = 'none';
  const isTap = Math.hypot(x - dragStart.x, y - dragStart.y) < 10;

  if (isTap) {
    mouse.x = (x / window.innerWidth) * 2 - 1;
    mouse.y = -(y / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(units.filter(u => u.userData.team === 'jatekos'), true);

    if (hits.length > 0) {
      let obj = hits[0].object; while (obj.parent && !units.includes(obj)) obj = obj.parent;
      const now = performance.now();
      if (lastTapUnit === obj && (now - lastTapTime) < 350) {
        if (!keys['shift']) { selected.forEach(u => u.userData.ring.visible = false); selected = []; }
        selectAllVisibleOfRole(obj.userData.role);
        lastTapUnit = null;
      } else {
        if (controlMode === 'pc' && !keys['shift']) { selected.forEach(u => u.userData.ring.visible = false); selected = []; }
        if (!selected.includes(obj)) { selected.push(obj); obj.userData.ring.visible = true; playSound('katt'); }
        formationAnchor = null; updateFormationUI();
        lastTapUnit = obj; lastTapTime = now;
      }
    } else if (controlMode === 'mobile' && selected.length > 0) {
      issueCommandAt(x, y);
    } else if (controlMode === 'pc' && !keys['shift']) {
      clearSelection();
    }
  } else {
    if (!keys['shift']) { selected.forEach(u => u.userData.ring.visible = false); selected = []; }
    const minX = Math.min(dragStart.x, x), maxX = Math.max(dragStart.x, x);
    const minY = Math.min(dragStart.y, y), maxY = Math.max(dragStart.y, y);
    units.filter(u => u.userData.team === 'jatekos').forEach(u => {
      const pos = u.position.clone().project(camera);
      const sx = (pos.x * 0.5 + 0.5) * window.innerWidth, sy = (-pos.y * 0.5 + 0.5) * window.innerHeight;
      if (sx >= minX && sx <= maxX && sy >= minY && sy <= maxY && !selected.includes(u)) {
        selected.push(u); u.userData.ring.visible = true;
      }
    });
    formationAnchor = null; updateFormationUI();
    if (selected.length > 0) playSound('katt');
  }
  dragStart = null;
}
window.addEventListener('mousedown', e => handlePointerDown(e.clientX, e.clientY, e.button, e.target));
window.addEventListener('mousemove', e => handlePointerMove(e.clientX, e.clientY));
window.addEventListener('mouseup', e => handlePointerUp(e.clientX, e.clientY, e.button));
window.addEventListener('touchstart', e => { if (e.touches.length === 1) handlePointerDown(e.touches[0].clientX, e.touches[0].clientY, 0, e.target); }, { passive: false });
window.addEventListener('touchmove', e => { if (e.touches.length === 1) handlePointerMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
window.addEventListener('touchend', e => { if (e.changedTouches.length === 1) handlePointerUp(e.changedTouches[0].clientX, e.changedTouches[0].clientY, 0); });

let lastTime = performance.now(), idleCheckTimer = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  if (state.running) {
    const camSpd = 24 * dt;
    if (keys['a']) camera.position.x += camSpd;
    if (keys['d']) camera.position.x -= camSpd;
    if (keys['w']) camera.position.z += camSpd;
    if (keys['s']) camera.position.z -= camSpd;

    state.waveTimer -= dt;
    document.getElementById('wave').innerText = `Következő támadás: ${Math.ceil(state.waveTimer)}s`;
    if (state.waveTimer <= 0) {
      state.waveNum++; state.waveTimer = state.waveBase; playSound('kard');
      for (let i = 0; i < state.waveNum + 1; i++) {
        let eRole = 'katona';
        if (state.waveNum >= 2 && i % 3 === 1) eRole = 'ijasz';
        if (state.waveNum >= 4 && i % 4 === 2) eRole = 'lovag';
        spawnUnit(50 + (Math.random()*6-3), 46.5, 'ellenseg', eRole, true);
      }
    }

    idleCheckTimer += dt;
    if (idleCheckTimer >= 0.5) {
      idleCheckTimer = 0;
      document.getElementById('btn-idle').innerText = `💤 Tétlen: ${getIdleWorkers().length}`;
    }

    updateUnitsAndArrows(dt);
    drawMinimap();
  }
  renderer.render(scene, camera);
}
animate(performance.now());
window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
