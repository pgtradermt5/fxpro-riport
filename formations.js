let currentFormation = 'line';
let formationAngle = 0;
let formationAnchor = null;
let previewMarkers = [];

function setFormation(type) {
  currentFormation = type;
  document.getElementById('form-line').classList.toggle('active-form', type === 'line');
  document.getElementById('form-wedge').classList.toggle('active-form', type === 'wedge');
  document.getElementById('form-square').classList.toggle('active-form', type === 'square');
  playSound('katt');
  applyFormationInPlace();
}

function rotateFormation(deltaAngle) {
  formationAngle += deltaAngle;
  playSound('katt');
  applyFormationInPlace();
}

function updateFormationUI() {
  const soldiers = selected.filter(u => u.userData.role !== 'munkas');
  document.getElementById('formation-bar').style.display = soldiers.length > 1 ? 'flex' : 'none';
}

function clearPreviewMarkers() {
  previewMarkers.forEach(m => scene.remove(m));
  previewMarkers = [];
}

function getFormationOffset(index, total, dirAngle) {
  const spacing = 1.6;
  let localX = 0, localZ = 0;

  if (currentFormation === 'line') {
    localX = (index - (total - 1) / 2) * spacing;
  } else if (currentFormation === 'wedge') {
    if (index > 0) {
      const row = Math.ceil(index / 2);
      const side = index % 2 === 1 ? -1 : 1;
      localX = side * row * spacing * 0.9;
      localZ = -row * spacing * 0.9;
    }
  } else {
    const cols = Math.ceil(Math.sqrt(total));
    const r = Math.floor(index / cols);
    const c = index % cols;
    localX = (c - (cols - 1) / 2) * spacing;
    localZ = -r * spacing;
  }

  const cos = Math.cos(dirAngle), sin = Math.sin(dirAngle);
  return new THREE.Vector3(localX * cos + localZ * sin, 0, -localX * sin + localZ * cos);
}

function applyFormationInPlace() {
  const combatUnits = selected.filter(u => u.userData.role !== 'munkas');
  if (combatUnits.length <= 1) return;

  if (!formationAnchor) {
    formationAnchor = new THREE.Vector3();
    combatUnits.forEach(u => formationAnchor.add(u.position));
    formationAnchor.divideScalar(combatUnits.length);
  }

  combatUnits.forEach((u, idx) => {
    const offset = getFormationOffset(idx, combatUnits.length, formationAngle);
    u.userData.targetEnemy = null;
    u.userData.targetPos = new THREE.Vector3(formationAnchor.x + offset.x, 0, formationAnchor.z + offset.z);
  });
}

function showFormationPreview(anchorPt, angle) {
  clearPreviewMarkers();
  const combatUnits = selected.filter(u => u.userData.role !== 'munkas');
  if (combatUnits.length <= 1) return;

  combatUnits.forEach((_, idx) => {
    const off = getFormationOffset(idx, combatUnits.length, angle);
    const dot = new THREE.Mesh(
      new THREE.RingGeometry(0.25, 0.45, 16),
      new THREE.MeshBasicMaterial({ color: idx === 0 ? 0xffeb3b : 0x00ff00, side: THREE.DoubleSide })
    );
    dot.rotation.x = -Math.PI / 2;
    dot.position.set(anchorPt.x + off.x, 0.08, anchorPt.z + off.z);
    scene.add(dot);
    previewMarkers.push(dot);
  });
}
