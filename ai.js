function damageEntity(target, dmg) {
  if (target.userData.team === 'jatekos' && state.defLevel > 1) {
    dmg = Math.max(1, Math.round(dmg * Math.pow(0.85, state.defLevel - 1)));
  }

  target.userData.hp -= dmg;
  spawnParticles(target.position, 0xffeb3b, 4);

  if (target.userData.hpBar) {
    target.userData.hpBar.fill.scale.x = Math.max(0, target.userData.hp / target.userData.maxHp);
  }

  if (target.userData.hp <= 0) {
    spawnParticles(target.position, 0xff5722, 14);
    if (target === enemyBase) {
      state.running = false; playSound('epites');
      const end = document.getElementById('end-screen');
      end.style.display = 'flex'; end.style.color = '#8bc34a';
      document.getElementById('end-text').innerText = 'GYŐZELEM! Elpusztítottad az ellenséges bázist!';
    } else if (target === townCenter) {
      state.running = false; playSound('kard');
      const end = document.getElementById('end-screen');
      end.style.display = 'flex'; end.style.color = '#f44336';
      document.getElementById('end-text').innerText = 'VERESÉG! Elpusztult a Városközpontod!';
    } else if (target.userData.isBuilding) {
      scene.remove(target);
      towers = towers.filter(t => t !== target);
      walls = walls.filter(w => w !== target);
      depots = depots.filter(d => d !== target);
      playerBuildings = playerBuildings.filter(b => b !== target);
    } else {
      scene.remove(target);
      units = units.filter(u => u !== target);
      selected = selected.filter(u => u !== target);
      if (typeof updateUI === 'function') updateUI();
    }
  }
}

function findNearestResource(pos, type, exclude = null) {
  let best = null, minDist = 1000;
  resources.forEach(r => {
    if (r.visible && r.userData.type === type && r !== exclude) {
      const dist = pos.distanceTo(r.position);
      if (dist < minDist) { minDist = dist; best = r; }
    }
  });
  return best;
}

function findNearestDepot(pos) {
  let best = townCenter, minDist = pos.distanceTo(townCenter.position);
  depots.forEach(d => {
    if (d.userData.hp > 0) {
      const dist = pos.distanceTo(d.position);
      if (dist < minDist) { minDist = dist; best = d; }
    }
  });
  return best;
}

function updateUnitsAndArrows(dt) {
  clouds.forEach(c => {
    c.position.x += 1.2 * dt;
    if (c.position.x > 90) c.position.x = -90;
  });

  arrows.forEach((a, idx) => {
    if (!a.target || a.target.userData.hp <= 0) { scene.remove(a.mesh); arrows.splice(idx, 1); return; }
    const dir = a.target.position.clone().add(new THREE.Vector3(0, 1, 0)).sub(a.mesh.position);
    if (dir.length() < 0.9) {
      if (a.isBoulder) {
        playSound('boom');
        spawnParticles(a.target.position, 0xff5722, 18);
        const bonus = a.target.userData.isBuilding ? 1.8 : 1.0;
        damageEntity(a.target, Math.round(a.dmg * bonus));
        units.filter(e => e.userData.team === 'ellenseg' && e !== a.target && e.position.distanceTo(a.target.position) < 4.5)
             .forEach(e => damageEntity(e, Math.round(a.dmg * 0.6)));
      } else {
        damageEntity(a.target, a.dmg);
      }
      scene.remove(a.mesh); arrows.splice(idx, 1);
    } else {
      a.mesh.position.add(dir.normalize().multiplyScalar((a.isBoulder ? 18 : 25) * dt));
    }
  });
  units.forEach(u => {
    const d = u.userData;
    const moveTowards = (pos, stopDist) => {
      const dir = new THREE.Vector3(pos.x - u.position.x, 0, pos.z - u.position.z);
      if (dir.length() > stopDist) {
        u.position.add(dir.normalize().multiplyScalar(d.speed * dt));
        u.lookAt(pos.x, u.position.y, pos.z);
        return false;
      }
      return true;
    };

    if (d.team === 'ellenseg') {
      let nearest = null, minDist = d.isWave ? 180 : 16;
      [...units.filter(j => j.userData.team === 'jatekos'), ...towers.filter(t => t.userData.team === 'jatekos'), ...walls].forEach(j => {
        const dist = u.position.distanceTo(j.position);
        if (dist < minDist) { minDist = dist; nearest = j; }
      });
      if (nearest) {
        const stop = nearest.userData.isBuilding ? 2.8 : d.range;
        if (moveTowards(nearest.position, stop)) {
          d.timer += dt;
          if (d.timer >= 1.1) {
            d.timer = 0;
            const dmg = Math.round(d.dmg * state.dmgMult);
            if (d.role === 'ijasz') {
              playSound('ij');
              const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.7), new THREE.MeshBasicMaterial({ color: 0xff5252 }));
              mesh.position.copy(u.position).add(new THREE.Vector3(0, 1.2, 0)); scene.add(mesh);
              arrows.push({ mesh, target: nearest, dmg });
            } else { playSound('kard'); damageEntity(nearest, dmg); }
          }
        }
      } else if (d.isWave && moveTowards(townCenter.position, 3.6)) {
        d.timer += dt;
        if (d.timer >= 1.1) { d.timer = 0; playSound('kard'); damageEntity(townCenter, Math.round(14 * state.dmgMult)); }
      }
      return;
    }

    if (d.role === 'pap') {
      let injured = d.targetHeal && d.targetHeal.userData.hp > 0 && d.targetHeal.userData.hp < d.targetHeal.userData.maxHp ? d.targetHeal : null;
      if (!injured) {
        d.targetHeal = null;
        let minD = 35;
        units.filter(j => j.userData.team === 'jatekos' && j !== u && j.userData.hp < j.userData.maxHp).forEach(j => {
          const dist = u.position.distanceTo(j.position);
          if (dist < minD) { minD = dist; injured = j; }
        });
      }
      if (injured) {
        if (moveTowards(injured.position, 6.5)) {
          d.timer += dt;
          if (d.timer >= 1.0) {
            d.timer = 0;
            injured.userData.hp = Math.min(injured.userData.maxHp, injured.userData.hp + 25);
            if (injured.userData.hpBar) injured.userData.hpBar.fill.scale.x = injured.userData.hp / injured.userData.maxHp;
            spawnParticles(injured.position, 0x00ff88, 6);
            playSound('heal');
          }
        }
        return;
      }
      if (d.targetPos && moveTowards(d.targetPos, 0.3)) d.targetPos = null;
      return;
    }

    if (d.role === 'munkas') {
      if (d.targetRepair) {
        const b = d.targetRepair;
        if (!b || b.userData.hp <= 0 || b.userData.hp >= b.userData.maxHp) {
          d.targetRepair = null;
        } else if (moveTowards(b.position, 3.2)) {
          d.timer += dt;
          if (d.timer >= 0.8 && state.fa >= 5) {
            d.timer = 0;
            state.fa -= 5;
            b.userData.hp = Math.min(b.userData.maxHp, b.userData.hp + 35);
            if (b.userData.hpBar) b.userData.hpBar.fill.scale.x = b.userData.hp / b.userData.maxHp;
            spawnParticles(b.position, 0x4fc3f7, 5);
            playSound('epites');
            updateUI();
          }
        }
        return;
      }

      if (d.targetRes || d.returning) {
        if (d.targetRes) d.lastType = d.targetRes.userData.type;
        if (d.returning) {
          const dropOff = findNearestDepot(u.position);
          if (moveTowards(dropOff.position, 3.2)) {
            state[d.cargoType] += d.cargo; d.cargo = 0; d.returning = false; updateUI();
            if (!d.targetRes || !d.targetRes.visible) d.targetRes = findNearestResource(u.position, d.lastType);
          }
        } else {
          if (!d.targetRes || !d.targetRes.visible) {
            d.targetRes = findNearestResource(u.position, d.lastType);
            d.stuckTimer = 0;
            if (!d.targetRes) return;
          }
          if (moveTowards(d.targetRes.position, 2.0)) {
            d.stuckTimer = 0; d.timer += dt;
            if (d.timer >= 0.8) {
              d.timer = 0; d.cargo = 10; d.cargoType = d.targetRes.userData.type;
              d.targetRes.userData.amount -= 10; playSound('vagas');
              if (d.targetRes.userData.amount <= 0) {
                d.targetRes.visible = false;
                d.targetRes = findNearestResource(u.position, d.lastType, d.targetRes);
              }
              d.returning = true;
            }
          } else {
            d.stuckTimer = (d.stuckTimer || 0) + dt;
            if (d.stuckTimer > 3.0) {
              d.stuckTimer = 0;
              const alt = findNearestResource(u.position, d.lastType, d.targetRes);
              if (alt) d.targetRes = alt;
            }
          }
        }
        return;
      }
    }
    if ((d.role === 'katona' || d.role === 'ijasz' || d.role === 'lovag' || d.role === 'katapult') && (!d.targetEnemy || d.targetEnemy.userData.hp <= 0)) {
      let aggro = d.role === 'katapult' ? 18.0 : (d.role === 'ijasz' ? 9.5 : 6.0);
      let closest = null, minD = aggro;
      [...units.filter(e => e.userData.team === 'ellenseg'), ...towers.filter(t => t.userData.team === 'ellenseg')].forEach(e => {
        const dist = u.position.distanceTo(e.position);
        if (dist < minD) { minD = dist; closest = e; }
      });
      if (!closest && enemyBase.userData.hp > 0 && u.position.distanceTo(enemyBase.position) < aggro + 2) closest = enemyBase;
      if (closest) { d.targetEnemy = closest; d.targetPos = null; }
    }

    if (d.targetEnemy && d.targetEnemy.userData.hp > 0) {
      let isBig = d.targetEnemy === enemyBase || d.targetEnemy.userData.isTower;
      let rng = isBig ? (d.role === 'katapult' ? 18.0 : (d.role === 'ijasz' ? 10.5 : 3.6)) : d.range;
      if (moveTowards(d.targetEnemy.position, rng)) {
        d.timer += dt;
        const reload = d.role === 'katapult' ? 2.2 : 0.85;
        if (d.timer >= reload) {
          d.timer = 0;
          const ageMult = state.korszak === 2 ? 1.5 : 1.0;
          const atkMult = 1 + (state.atkLevel - 1) * 0.25;
          const dmg = Math.round(d.dmg * ageMult * atkMult);
          if (d.role === 'ijasz') {
            playSound('ij');
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.7), new THREE.MeshBasicMaterial({ color: 0xffff00 }));
            mesh.position.copy(u.position).add(new THREE.Vector3(0, 1.2, 0)); scene.add(mesh);
            arrows.push({ mesh, target: d.targetEnemy, dmg });
          } else if (d.role === 'katapult') {
            playSound('ij');
            const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45), new THREE.MeshBasicMaterial({ color: 0xff5722 }));
            mesh.position.copy(u.position).add(new THREE.Vector3(0, 1.8, 0)); scene.add(mesh);
            arrows.push({ mesh, target: d.targetEnemy, dmg, isBoulder: true });
          } else {
            playSound('kard');
            damageEntity(d.targetEnemy, dmg);
          }
        }
      }
      return;
    }

    if (d.targetPos && moveTowards(d.targetPos, 0.3)) d.targetPos = null;
  });

  towers.forEach(t => {
    if (t.userData.hpBar) t.userData.hpBar.grp.lookAt(camera.position);
    t.userData.timer += dt;
    if (t.userData.timer >= 1.1) {
      let target = null, minD = 14;
      units.filter(e => e.userData.team !== t.userData.team).forEach(e => {
        const dist = t.position.distanceTo(e.position);
        if (dist < minD) { minD = dist; target = e; }
      });
      if (target) {
        t.userData.timer = 0;
        playSound('ij');
        const col = t.userData.team === 'jatekos' ? 0x00e5ff : 0xff1744;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.8), new THREE.MeshBasicMaterial({ color: col }));
        mesh.position.copy(t.position).add(new THREE.Vector3(0, 4.8, 0));
        scene.add(mesh);
        arrows.push({ mesh, target, dmg: 24 });
      }
    }
  });

  units.forEach(u => { if (u.userData.hpBar) u.userData.hpBar.grp.lookAt(camera.position); });
  playerBuildings.forEach(b => { if (b.userData.hpBar) b.userData.hpBar.grp.lookAt(camera.position); });
  if (enemyBase.userData.hpBar) enemyBase.userData.hpBar.grp.lookAt(camera.position);

  particles.forEach((p, idx) => {
    p.position.addScaledVector(p.userData.vel, dt);
    p.userData.vel.y -= 15 * dt;
    p.userData.life -= dt;
    if (p.userData.life <= 0) { scene.remove(p); particles.splice(idx, 1); }
  });
}
