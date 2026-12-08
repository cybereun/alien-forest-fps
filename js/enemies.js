/* ============================================================================
   XENO FOREST: VANGUARD — Alien Robots, Stage 3 Boss, Explosions & Drops
   ============================================================================ */

(function () {
  'use strict';

  const ENEMY_SPECS = {
    scout: {
      name: '스카웃 드로이드',
      hp: 85,
      speed: 6.2,
      score: 120,
      fireCooldown: 2.1,
      projSpeed: 32,
      damage: 11,
      preferredDist: 22,
      flying: false,
      radius: 1.0,
      scale: 1.0,
      color: 0x3b4d63,
      glow: 0xff3b5c,
    },
    stalker: {
      name: '아라크노 스파이더봇',
      hp: 65,
      speed: 9.8,
      score: 140,
      fireCooldown: 1.2,
      projSpeed: 28,
      damage: 15,
      preferredDist: 4.5,
      melee: true,
      flying: false,
      radius: 1.1,
      scale: 1.0,
      color: 0x2f293d,
      glow: 0xffa726,
    },
    hover: {
      name: '호버 인터셉터',
      hp: 95,
      speed: 8.0,
      score: 180,
      fireCooldown: 2.4,
      projSpeed: 35,
      damage: 13,
      preferredDist: 28,
      flying: true,
      flyHeight: 6.5,
      radius: 1.3,
      scale: 1.0,
      color: 0x26384d,
      glow: 0x38f2ff,
    },
    heavy: {
      name: '헤비 센티넬 메크',
      hp: 260,
      speed: 4.1,
      score: 300,
      fireCooldown: 2.3,
      projSpeed: 34,
      damage: 18,
      preferredDist: 26,
      flying: false,
      radius: 1.65,
      scale: 1.35,
      color: 0x472d3b,
      glow: 0xff5226,
    },
    boss: {
      name: '오메가 타이탄 (BOSS)',
      hp: 1650,
      shield: 450,
      speed: 4.6,
      score: 1500,
      fireCooldown: 1.65,
      projSpeed: 38,
      damage: 20,
      preferredDist: 30,
      flying: false,
      radius: 2.8,
      scale: 2.2,
      color: 0x291a3d,
      glow: 0xff2655,
      isBoss: true,
    },
  };

  class EnemyManager {
    constructor(scene, world) {
      this.scene = scene;
      this.world = world;

      this.enemies = [];
      this.enemyById = new Map();
      this.nextEnemyId = 1;
      this.enemyProjectiles = [];
      this.particles = [];
      this.shockwaves = [];
      this.explosionLights = [];
      this.pickups = [];

      this.armorTex = window.ProceduralTextures.createMetalTexture('#364559', '#ff3b5c');
      this.bossTex = window.ProceduralTextures.createMetalTexture('#26173a', '#c066ff');
      this.medkitTex =
        window.ProceduralTextures && window.ProceduralTextures.createMedkitTexture
          ? window.ProceduralTextures.createMedkitTexture()
          : null;
      this.ammoTex =
        window.ProceduralTextures && window.ProceduralTextures.createAmmoCrateTexture
          ? window.ProceduralTextures.createAmmoCrateTexture()
          : null;
      this.medkitStations = [];
    }

    clear() {
      this.enemies.forEach((e) => this.scene.remove(e.root));
      this.enemyProjectiles.forEach((p) => this.scene.remove(p.mesh));
      this.particles.forEach((p) => this.scene.remove(p.mesh));
      this.shockwaves.forEach((s) => this.scene.remove(s.mesh));
      this.explosionLights.forEach((l) => this.scene.remove(l.light));
      this.pickups.forEach((p) => this.scene.remove(p.root));
      this.medkitStations.forEach((st) => this.scene.remove(st.pad));

      this.enemies = [];
      this.enemyById.clear();
      this.enemyProjectiles = [];
      this.particles = [];
      this.shockwaves = [];
      this.explosionLights = [];
      this.pickups = [];
      this.medkitStations = [];
    }

    getShootableMeshes() {
      const list = [];
      for (let i = 0; i < this.enemies.length; i++) {
        if (!this.enemies[i].dead) {
          list.push(...this.enemies[i].hitMeshes);
        }
      }
      return list;
    }

    getEnemyById(id) {
      return this.enemyById.get(id) || null;
    }

    getBoss() {
      return this.enemies.find((e) => e.isBoss && !e.dead) || null;
    }

    spawnEnemy(type, playerPos, forcedPos) {
      const spec = ENEMY_SPECS[type] || ENEMY_SPECS.scout;

      // Pick spawn point in alien forest at safe combat distance from player
      let x = 0;
      let z = 0;
      if (forcedPos) {
        x = forcedPos.x;
        z = forcedPos.z;
      } else {
        for (let tries = 0; tries < 20; tries++) {
          const angle = Math.random() * Math.PI * 2;
          const dist = 30 + Math.random() * 44;
          x = Math.cos(angle) * dist;
          z = Math.sin(angle) * dist;
          const dx = x - playerPos.x;
          const dz = z - playerPos.z;
          if (dx * dx + dz * dz > 26 * 26) break;
        }
      }

      const groundY = this.world.getTerrainHeight(x, z);
      const y = spec.flying ? groundY + spec.flyHeight + Math.random() * 2.5 : groundY;

      const root = new THREE.Group();
      root.position.set(x, y, z);

      const enemy = {
        id: this.nextEnemyId++,
        type,
        name: spec.name,
        isBoss: !!spec.isBoss,
        root,
        hp: spec.hp,
        maxHp: spec.hp,
        shield: spec.shield || 0,
        maxShield: spec.shield || 0,
        speed: spec.speed,
        score: spec.score,
        damage: spec.damage,
        projSpeed: spec.projSpeed,
        fireCooldown: spec.fireCooldown,
        fireTimer: 0.9 + Math.random() * 1.4,
        preferredDist: spec.preferredDist,
        melee: !!spec.melee,
        flying: !!spec.flying,
        flyHeight: spec.flyHeight || 0,
        radius: spec.radius,
        glowColor: spec.glow,
        strafeDir: Math.random() > 0.5 ? 1 : -1,
        strafeTimer: 1.5 + Math.random() * 2.5,
        animPhase: Math.random() * Math.PI * 2,
        hitFlash: 0,
        dead: false,
        hitMeshes: [],
        flashMaterials: [],
        animParts: {},
        hpBarFill: null,
      };

      this._buildRobotMesh(enemy, spec);
      this.scene.add(root);
      this.enemies.push(enemy);
      this.enemyById.set(enemy.id, enemy);
      return enemy;
    }

    _buildRobotMesh(enemy, spec) {
      const bodyMat = new THREE.MeshStandardMaterial({
        map: enemy.isBoss ? this.bossTex : this.armorTex,
        color: spec.color,
        roughness: 0.36,
        metalness: 0.72,
      });
      const darkMat = new THREE.MeshStandardMaterial({
        color: 0x111722,
        roughness: 0.5,
        metalness: 0.85,
      });
      const glowMat = new THREE.MeshBasicMaterial({ color: spec.glow });
      enemy.flashMaterials.push(bodyMat);

      const tag = (mesh, isCrit) => {
        mesh.userData = { enemyId: enemy.id, isCrit: !!isCrit };
        enemy.hitMeshes.push(mesh);
        return mesh;
      };

      const g = enemy.root;

      if (enemy.type === 'scout') {
        // Bipedal Alien Recon Robot
        const torso = tag(new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.85), bodyMat), false);
        torso.position.y = 1.9;
        g.add(torso);

        // Glowing Head + Cyclops Visor (CRITICAL WEAKPOINT)
        const head = tag(new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), darkMat), true);
        head.position.y = 2.9;
        const eye = tag(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.35), glowMat), true);
        eye.position.set(0, 2.92, 0.32);
        g.add(head, eye);

        // Legs
        const legGeo = new THREE.CylinderGeometry(0.18, 0.14, 1.25, 6);
        const legL = tag(new THREE.Mesh(legGeo, darkMat), false);
        legL.position.set(-0.34, 0.65, 0);
        const legR = tag(new THREE.Mesh(legGeo, darkMat), false);
        legR.position.set(0.34, 0.65, 0);
        g.add(legL, legR);

        // Blaster arms
        const armGeo = new THREE.BoxGeometry(0.24, 0.9, 0.3);
        const armL = tag(new THREE.Mesh(armGeo, darkMat), false);
        armL.position.set(-0.76, 1.85, 0.2);
        const armR = tag(new THREE.Mesh(armGeo, darkMat), false);
        armR.position.set(0.76, 1.85, 0.2);
        g.add(armL, armR);

        enemy.animParts.legL = legL;
        enemy.animParts.legR = legR;
        enemy.hpBarY = 3.7;
      } else if (enemy.type === 'stalker') {
        // Fast Mechanical Alien Spiderbot
        const chassis = tag(new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 1), bodyMat), false);
        chassis.scale.set(1.2, 0.68, 1.3);
        chassis.position.y = 1.05;
        g.add(chassis);

        // Glowing front core eye (CRIT)
        const eye = tag(new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), glowMat), true);
        eye.position.set(0, 1.15, 0.92);
        g.add(eye);

        // 4 Mechanical Spider Legs
        enemy.animParts.legs = [];
        for (let i = 0; i < 4; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const fb = i < 2 ? 0.6 : -0.6;
          const leg = tag(new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.2, 0.18), darkMat), false);
          leg.position.set(side * 0.95, 0.65, fb);
          leg.rotation.z = side * 0.55;
          g.add(leg);
          enemy.animParts.legs.push(leg);
        }
        enemy.hpBarY = 2.3;
      } else if (enemy.type === 'hover') {
        // Aerial Alien Hover Drone
        const saucer = tag(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.45, 0.65, 10), bodyMat), false);
        g.add(saucer);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.12, 8, 18), glowMat);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);

        // Central glowing optic orb (CRIT)
        const core = tag(new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), glowMat), true);
        core.position.set(0, 0.25, 0.65);
        g.add(core);

        const gunGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.9, 6);
        const gunL = tag(new THREE.Mesh(gunGeo, darkMat), false);
        gunL.rotation.x = Math.PI / 2;
        gunL.position.set(-0.75, -0.35, 0.45);
        const gunR = tag(new THREE.Mesh(gunGeo, darkMat), false);
        gunR.rotation.x = Math.PI / 2;
        gunR.position.set(0.75, -0.35, 0.45);
        g.add(gunL, gunR);

        enemy.animParts.ring = ring;
        enemy.hpBarY = 1.6;
      } else if (enemy.type === 'heavy') {
        // Bulky Heavy Sentinel Combat Mech
        const torso = tag(new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 1.4), bodyMat), false);
        torso.position.y = 2.8;
        g.add(torso);

        // Glowing Chest Power Core (CRITICAL WEAKPOINT!)
        const core = tag(new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 1), glowMat), true);
        core.position.set(0, 2.85, 0.74);
        g.add(core);

        // Armored Head
        const head = tag(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.7, 0.85), darkMat), true);
        head.position.set(0, 4.25, 0.1);
        const visor = tag(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.2), glowMat), true);
        visor.position.set(0, 4.28, 0.5);
        g.add(head, visor);

        // Dual Shoulder Cannons
        const canGeo = new THREE.CylinderGeometry(0.24, 0.28, 1.8, 8);
        const canL = tag(new THREE.Mesh(canGeo, darkMat), false);
        canL.rotation.x = Math.PI / 2;
        canL.position.set(-1.35, 3.65, 0.65);
        const canR = tag(new THREE.Mesh(canGeo, darkMat), false);
        canR.rotation.x = Math.PI / 2;
        canR.position.set(1.35, 3.65, 0.65);
        g.add(canL, canR);

        // Heavy Legs
        const hLegGeo = new THREE.BoxGeometry(0.62, 1.75, 0.68);
        const legL = tag(new THREE.Mesh(hLegGeo, darkMat), false);
        legL.position.set(-0.62, 0.88, 0);
        const legR = tag(new THREE.Mesh(hLegGeo, darkMat), false);
        legR.position.set(0.62, 0.88, 0);
        g.add(legL, legR);

        enemy.animParts.legL = legL;
        enemy.animParts.legR = legR;
        enemy.animParts.core = core;
        enemy.hpBarY = 5.2;
      } else {
        // STAGE 3 FINAL BOSS: OMEGA-X TITAN
        const torso = tag(new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.8, 2.3), bodyMat), false);
        torso.position.y = 4.6;
        g.add(torso);

        // Massive Glowing Chest Reactor Core (CRIT)
        const core = tag(new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 1), glowMat), true);
        core.position.set(0, 4.65, 1.25);
        g.add(core);

        // Crowned Warlord Head
        const head = tag(new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 1.3), darkMat), true);
        head.position.set(0, 7.1, 0.15);
        const visor = tag(new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.35, 0.3), glowMat), true);
        visor.position.set(0, 7.15, 0.78);
        g.add(head, visor);

        // Rotating Energy Shield Ring around Boss
        const shieldRing = new THREE.Mesh(
          new THREE.TorusGeometry(3.3, 0.14, 10, 32),
          new THREE.MeshBasicMaterial({
            color: 0x38f2ff,
            transparent: true,
            opacity: 0.72,
          })
        );
        shieldRing.position.y = 4.6;
        g.add(shieldRing);

        // Dual Heavy Cannons
        const bCanGeo = new THREE.CylinderGeometry(0.4, 0.48, 3.1, 10);
        const canL = tag(new THREE.Mesh(bCanGeo, darkMat), false);
        canL.rotation.x = Math.PI / 2;
        canL.position.set(-2.35, 5.5, 1.1);
        const canR = tag(new THREE.Mesh(bCanGeo, darkMat), false);
        canR.rotation.x = Math.PI / 2;
        canR.position.set(2.35, 5.5, 1.1);
        g.add(canL, canR);

        // Titan Legs
        const bLegGeo = new THREE.BoxGeometry(1.05, 2.8, 1.1);
        const legL = tag(new THREE.Mesh(bLegGeo, darkMat), false);
        legL.position.set(-1.05, 1.4, 0);
        const legR = tag(new THREE.Mesh(bLegGeo, darkMat), false);
        legR.position.set(1.05, 1.4, 0);
        g.add(legL, legR);

        enemy.animParts.legL = legL;
        enemy.animParts.legR = legR;
        enemy.animParts.core = core;
        enemy.animParts.shieldRing = shieldRing;
        enemy.hpBarY = 8.4;
      }

      window.XenoAssets.robot(enemy, spec);
      // Floating World-Space Health Bar (for non-boss robots)
      if (!enemy.isBoss) {
        const barGroup = new THREE.Group();
        barGroup.position.y = enemy.hpBarY;

        const bg = new THREE.Mesh(
          new THREE.PlaneGeometry(1.7, 0.18),
          new THREE.MeshBasicMaterial({ color: 0x050b14, side: THREE.DoubleSide })
        );
        const fill = new THREE.Mesh(
          new THREE.PlaneGeometry(1.64, 0.12),
          new THREE.MeshBasicMaterial({ color: spec.glow, side: THREE.DoubleSide })
        );
        fill.position.z = 0.01;
        barGroup.add(bg, fill);
        barGroup.visible = false; // Appears once damaged
        g.add(barGroup);
        enemy.hpBarGroup = barGroup;
        enemy.hpBarFill = fill;
      }
    }

    damageEnemy(enemy, amount, isCrit, hitPoint) {
      if (!enemy || enemy.dead) return { killed: false, actualDamage: 0 };

      let dmg = Math.round(amount);

      // Boss energy shield absorbs damage first
      if (enemy.shield > 0) {
        const absorbed = Math.min(enemy.shield, dmg);
        enemy.shield -= absorbed;
        dmg -= absorbed;
        if (enemy.animParts.shieldRing) {
          enemy.animParts.shieldRing.visible = enemy.shield > 0;
        }
      }

      enemy.hp = Math.max(0, enemy.hp - dmg);
      enemy.hitFlash = 0.12;

      if (enemy.hpBarGroup) {
        enemy.hpBarGroup.visible = true;
        const pct = Math.max(0.001, enemy.hp / enemy.maxHp);
        enemy.hpBarFill.scale.x = pct;
        enemy.hpBarFill.position.x = -(1 - pct) * 0.82;
      }

      // Spark burst at impact point
      if (hitPoint) {
        this.spawnSparks(hitPoint, isCrit ? 0xffdf4d : enemy.glowColor, isCrit ? 10 : 5);
      }

      if (enemy.hp <= 0) {
        enemy.dead = true;
        const explodePos = enemy.root.position.clone();
        explodePos.y += enemy.isBoss ? 4.2 : enemy.flying ? 0 : 1.7;
        this.spawnExplosion(explodePos, enemy.glowColor, enemy.isBoss ? 2.4 : enemy.type === 'heavy' ? 1.5 : 1.0);
        window.SoundEngine.playExplosion(enemy.isBoss ? 1.9 : enemy.type === 'heavy' ? 1.3 : 0.9);

        // Chance to drop glowing supply pickup
        if (!enemy.isBoss && Math.random() < 0.42) {
          const dropPos = enemy.root.position.clone();
          dropPos.y = this.world.getTerrainHeight(dropPos.x, dropPos.z) + 0.9;
          this.spawnPickup(dropPos, Math.random() < 0.55 ? 'heal' : 'ammo');
        }

        this.scene.remove(enemy.root);
        this.enemyById.delete(enemy.id);
        return { killed: true, actualDamage: Math.round(amount) };
      }

      return { killed: false, actualDamage: Math.round(amount) };
    }

    spawnSparks(pos, colorHex, count) {
      const geo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
      const firePalette = [colorHex, 0xff5500, 0xffb703, 0xff1e2d];
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: firePalette[i % firePalette.length],
          toneMapped: false,
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(pos);
        const vel = new THREE.Vector3(
          (Math.random() - 0.5) * 16,
          3 + Math.random() * 11,
          (Math.random() - 0.5) * 16
        );
        this.scene.add(m);
        this.particles.push({ mesh: m, vel, life: 0.35 + Math.random() * 0.28, gravity: 24 });
      }
    }

    spawnExplosion(pos, colorHex, scale) {
      const s = scale || 1.0;

      // 1. Dynamic fiery blast PointLight illuminating nearby alien forest & ground
      const blastLight = new THREE.PointLight(0xff4500, 7.5 * s, 26 * s, 1.8);
      blastLight.position.copy(pos);
      this.scene.add(blastLight);
      this.explosionLights.push({
        light: blastLight,
        life: 0.48,
        maxLife: 0.48,
        maxIntensity: 7.5 * s,
      });

      // 2. Multi-layered roaring 3D Fireball clusters (gold -> vivid orange -> deep crimson, NO white!)
      const firePalette = [0xffae00, 0xff5e00, 0xff2400, 0xd90429, colorHex || 0xff3b00];
      const fireCount = Math.round(7 + 3 * s);
      for (let f = 0; f < fireCount; f++) {
        const radius = (0.45 + Math.random() * 0.48) * s;
        const startColor = new THREE.Color(firePalette[f % firePalette.length]);
        const endColor = new THREE.Color(f % 2 === 0 ? 0x9e0b0f : 0x5c0a0a);
        const fMat = new THREE.MeshBasicMaterial({
          color: startColor.clone(),
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          toneMapped: false,
        });
        const fMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 1), fMat);
        fMesh.position.copy(pos).add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 1.15 * s,
            (Math.random() - 0.35) * 1.0 * s,
            (Math.random() - 0.5) * 1.15 * s
          )
        );
        this.scene.add(fMesh);
        const fLife = (0.38 + Math.random() * 0.28) * Math.min(1.4, 0.85 + s * 0.25);
        this.shockwaves.push({
          mesh: fMesh,
          life: fLife,
          maxLife: fLife,
          scaleRate: (4.2 + Math.random() * 3.4) * s,
          riseSpeed: 2.2 + Math.random() * 2.6,
          startColor,
          endColor,
          maxOpacity: 0.92,
        });
      }

      // 3. Dark scorched smoke plumes billowing upward behind the flames (adds dramatic realism!)
      const smokePalette = [0x1c1921, 0x2a2126, 0x362422];
      const smokeCount = Math.round(6 + 3 * s);
      for (let sm = 0; sm < smokeCount; sm++) {
        const radius = (0.55 + Math.random() * 0.55) * s;
        const smMat = new THREE.MeshBasicMaterial({
          color: smokePalette[sm % smokePalette.length],
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        });
        const smMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 1), smMat);
        smMesh.position.copy(pos).add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 1.6 * s,
            0.25 + Math.random() * 1.2 * s,
            (Math.random() - 0.5) * 1.6 * s
          )
        );
        this.scene.add(smMesh);
        const smLife = (0.75 + Math.random() * 0.45) * Math.min(1.45, 0.85 + s * 0.25);
        this.shockwaves.push({
          mesh: smMesh,
          life: smLife,
          maxLife: smLife,
          scaleRate: (2.6 + Math.random() * 2.0) * s,
          riseSpeed: 3.4 + Math.random() * 2.4,
          maxOpacity: 0.72,
        });
      }

      // 4. Horizontal fiery blast shockwave ring (vivid orange-crimson, never white)
      const ringGeo = new THREE.TorusGeometry(0.75 * s, 0.16 * s, 8, 24);
      ringGeo.rotateX(Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xff4500,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        toneMapped: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(pos);
      this.scene.add(ring);
      this.shockwaves.push({
        mesh: ring,
        life: 0.42,
        maxLife: 0.42,
        scaleRate: 13.5 * s,
        riseSpeed: 0.2,
        startColor: new THREE.Color(0xff7700),
        endColor: new THREE.Color(0xb80c19),
        maxOpacity: 0.9,
      });

      // 5. High-velocity fiery ember streaks + tumbling robot armor scrap debris
      const emberColors = [0xff1e00, 0xff5e00, 0xffb703, colorHex || 0xff2a44];
      const emberCount = Math.round(18 * s);
      for (let i = 0; i < emberCount; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.09 * s, 0.09 * s, 0.36 * s),
          new THREE.MeshBasicMaterial({
            color: emberColors[i % emberColors.length],
            toneMapped: false,
          })
        );
        m.position.copy(pos);
        const vel = new THREE.Vector3(
          (Math.random() - 0.5) * 26 * s,
          6 + Math.random() * 17 * s,
          (Math.random() - 0.5) * 26 * s
        );
        m.lookAt(pos.clone().add(vel));
        this.scene.add(m);
        this.particles.push({
          mesh: m,
          vel,
          rotVel: (Math.random() - 0.5) * 8,
          life: 0.48 + Math.random() * 0.45,
          maxLife: 0.93,
          gravity: 24,
          bounce: true,
          ownGeo: true,
        });
      }

      // Tumbling metallic robot armor plates
      const scrapCount = Math.round(12 * s);
      for (let i = 0; i < scrapCount; i++) {
        const w = (0.18 + Math.random() * 0.28) * s;
        const h = (0.08 + Math.random() * 0.14) * s;
        const d = (0.2 + Math.random() * 0.32) * s;
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshStandardMaterial({
            color: i % 3 === 0 ? 0x1e293b : i % 3 === 1 ? 0x3b262c : 0x111827,
            emissive: i % 2 === 0 ? 0xff3b00 : 0x000000,
            emissiveIntensity: i % 2 === 0 ? 0.55 : 0,
            roughness: 0.45,
            metalness: 0.75,
          })
        );
        m.position.copy(pos);
        const vel = new THREE.Vector3(
          (Math.random() - 0.5) * 18 * s,
          5 + Math.random() * 13 * s,
          (Math.random() - 0.5) * 18 * s
        );
        this.scene.add(m);
        this.particles.push({
          mesh: m,
          vel,
          rotVel: (Math.random() - 0.5) * 15,
          life: 0.85 + Math.random() * 0.55,
          maxLife: 1.4,
          gravity: 28,
          bounce: true,
          ownGeo: true,
        });
      }
    }

    _buildPickupVisual(kind) {
      const root = new THREE.Group();

      if (kind === 'heal') {
        // Iconic White Square Medkit Cube with vivid embossed Red Cross (+) on all sides!
        const boxMat = new THREE.MeshStandardMaterial({
          map: this.medkitTex,
          color: 0xe6edf5,
          roughness: 0.42,
          metalness: 0.12,
        });
        const cube = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), boxMat);
        root.add(cube);

        // Raised 3D vivid crimson crosses protruding slightly on all 6 sides (toneMapped: false so red never fades!)
        const redCrossMat = new THREE.MeshBasicMaterial({
          color: 0xe60023,
          toneMapped: false,
        });
        const vBarZ = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.96), redCrossMat);
        const hBarZ = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.96), redCrossMat);
        const vBarX = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.62, 0.22), redCrossMat);
        const hBarX = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.22, 0.62), redCrossMat);
        const topBarA = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.96, 0.62), redCrossMat);
        const topBarB = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.96, 0.22), redCrossMat);
        root.add(vBarZ, hBarZ, vBarX, hBarX, topBarA, topBarB);

        // Glowing crimson halo ring underneath
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.76, 0.055, 8, 22),
          new THREE.MeshBasicMaterial({
            color: 0xff1e3c,
            transparent: true,
            opacity: 0.85,
            toneMapped: false,
          })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.52;
        root.add(ring);
      } else {
        // Upgraded Sci-Fi Military Plasma Ammo Crate with carry handle & glowing energy cells
        const crateMat = new THREE.MeshStandardMaterial({
          map: this.ammoTex,
          color: 0xffffff,
          roughness: 0.38,
          metalness: 0.65,
        });
        const crate = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.72, 0.76), crateMat);
        root.add(crate);

        // Metallic top carry handle + side latch accents
        const handleMat = new THREE.MeshStandardMaterial({
          color: 0x334155,
          roughness: 0.4,
          metalness: 0.85,
        });
        const handleTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.1), handleMat);
        handleTop.position.y = 0.46;
        const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.1), handleMat);
        handleL.position.set(-0.18, 0.4, 0);
        const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.1), handleMat);
        handleR.position.set(0.18, 0.4, 0);
        root.add(handleTop, handleL, handleR);

        // Vivid glowing gold-amber plasma bullet strips on front/back
        const cellGlowMat = new THREE.MeshBasicMaterial({
          color: 0xffb703,
          toneMapped: false,
        });
        const stripF = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.8), cellGlowMat);
        stripF.position.y = 0.16;
        const stripB = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.8), new THREE.MeshBasicMaterial({ color: 0x00d9ff, toneMapped: false }));
        stripB.position.y = -0.14;
        root.add(stripF, stripB);

        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.78, 0.055, 8, 22),
          new THREE.MeshBasicMaterial({
            color: 0x00d9ff,
            transparent: true,
            opacity: 0.85,
            toneMapped: false,
          })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.46;
        root.add(ring);
      }

      return root;
    }

    spawnPickup(pos, kind, stationRef) {
      const root = this._buildPickupVisual(kind);
      root.position.copy(pos);
      this.scene.add(root);

      this.pickups.push({
        root,
        kind,
        baseY: pos.y,
        life: stationRef ? 99999 : 28,
        phase: Math.random() * 6,
        station: stationRef || null,
      });
    }

    spawnStageSupplies() {
      // Place 4 white red-cross Medkit stations + 2 Plasma Ammo Crate stations around the alien forest
      const spots = [
        { angle: Math.PI * 0.25, dist: 16, kind: 'heal' },
        { angle: Math.PI * 0.75, dist: 24, kind: 'heal' },
        { angle: Math.PI * 1.25, dist: 18, kind: 'heal' },
        { angle: Math.PI * 1.75, dist: 26, kind: 'heal' },
        { angle: Math.PI * 0.5, dist: 20, kind: 'ammo' },
        { angle: Math.PI * 1.5, dist: 21, kind: 'ammo' },
      ];
      spots.forEach((sp) => {
        const x = Math.cos(sp.angle) * sp.dist;
        const z = Math.sin(sp.angle) * sp.dist;
        const gy = this.world.getTerrainHeight(x, z);

        // Glowing tactical supply pad on the alien forest floor
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 1.15, 0.16, 16),
          new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            emissive: sp.kind === 'heal' ? 0x990018 : 0x0077a8,
            emissiveIntensity: 0.48,
            roughness: 0.5,
            metalness: 0.6,
          })
        );
        pad.position.set(x, gy + 0.08, z);
        this.scene.add(pad);

        const station = {
          pos: new THREE.Vector3(x, gy + 1.05, z),
          pad,
          kind: sp.kind,
          respawnTimer: 0,
          hasPickup: true,
        };
        this.medkitStations.push(station);
        this.spawnPickup(station.pos, sp.kind, station);
      });
    }

    _fireEnemyProjectile(enemy, playerPos, spreadAngle) {
      const origin = enemy.root.position.clone();
      origin.y += enemy.isBoss ? 5.2 : enemy.flying ? -0.2 : enemy.type === 'heavy' ? 3.5 : 2.1;

      const target = playerPos.clone();
      target.y -= 0.15;
      const dir = target.sub(origin).normalize();

      if (spreadAngle) {
        dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), spreadAngle);
      }

      const radius = enemy.isBoss ? 0.34 : enemy.type === 'heavy' ? 0.24 : 0.17;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 8, 6),
        new THREE.MeshBasicMaterial({ color: enemy.glowColor, toneMapped: false })
      );
      mesh.position.copy(origin);
      this.scene.add(mesh);

      this.enemyProjectiles.push({
        mesh,
        vel: dir.multiplyScalar(enemy.projSpeed),
        damage: enemy.damage,
        life: 4.5,
      });
    }

    update(dt, elapsed, playerPos, camera, onPlayerDamaged, onPickupCollected) {
      // 1. Update Alien Robots AI & Animations
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.dead) {
          this.enemies.splice(i, 1);
          continue;
        }

        // Hit flash decay (scorching fiery red-orange instead of chalky white!)
        if (e.hitFlash > 0) {
          e.hitFlash -= dt;
          e.flashMaterials.forEach((m) => m.emissive.setHex(e.hitFlash > 0 ? 0xff3b00 : 0x000000));
          e.flashMaterials.forEach((m) => (m.emissiveIntensity = e.hitFlash > 0 ? 0.75 : 0));
        }

        const pos = e.root.position;
        const toPlayerX = playerPos.x - pos.x;
        const toPlayerZ = playerPos.z - pos.z;
        const dist = Math.hypot(toPlayerX, toPlayerZ) || 0.001;
        const dirX = toPlayerX / dist;
        const dirZ = toPlayerZ / dist;

        // Face player
        e.root.rotation.y = Math.atan2(dirX, dirZ);

        // Strafe timer
        e.strafeTimer -= dt;
        if (e.strafeTimer <= 0) {
          e.strafeDir *= -1;
          e.strafeTimer = 1.6 + Math.random() * 2.2;
        }

        // Movement vector
        let moveX = 0;
        let moveZ = 0;
        if (dist > e.preferredDist) {
          moveX += dirX * e.speed;
          moveZ += dirZ * e.speed;
        } else if (dist < e.preferredDist * 0.6 && !e.melee) {
          moveX -= dirX * e.speed * 0.6;
          moveZ -= dirZ * e.speed * 0.6;
        }

        // Perpendicular tactical strafe
        const strafeWeight = e.melee ? 0.25 : 0.65;
        moveX += -dirZ * e.strafeDir * e.speed * strafeWeight;
        moveZ += dirX * e.strafeDir * e.speed * strafeWeight;

        let nextX = pos.x + moveX * dt;
        let nextZ = pos.z + moveZ * dt;

        // Keep inside alien forest valley
        const rFromCenter = Math.hypot(nextX, nextZ);
        if (rFromCenter > this.world.arenaRadius - 4) {
          const clamp = (this.world.arenaRadius - 4) / rFromCenter;
          nextX *= clamp;
          nextZ *= clamp;
        }

        // Simple obstacle avoidance for ground robots
        if (!e.flying) {
          for (let c = 0; c < this.world.colliders.length; c++) {
            const col = this.world.colliders[c];
            const dx = nextX - col.x;
            const dz = nextZ - col.z;
            const minD = e.radius + col.radius;
            const dSq = dx * dx + dz * dz;
            if (dSq < minD * minD && dSq > 0.0001) {
              const d = Math.sqrt(dSq);
              nextX = col.x + (dx / d) * minD;
              nextZ = col.z + (dz / d) * minD;
            }
          }
          pos.set(nextX, this.world.getTerrainHeight(nextX, nextZ), nextZ);
        } else {
          const targetY =
            this.world.getTerrainHeight(nextX, nextZ) +
            e.flyHeight +
            Math.sin(elapsed * 2.4 + e.animPhase) * 1.15;
          pos.set(nextX, pos.y + (targetY - pos.y) * Math.min(1, dt * 4), nextZ);
        }

        // Limb / Core Animations
        e.animPhase += dt * e.speed * 1.1;
        if (e.animParts.legL && e.animParts.legR) {
          e.animParts.legL.rotation.x = Math.sin(e.animPhase) * 0.42;
          e.animParts.legR.rotation.x = -Math.sin(e.animPhase) * 0.42;
        }
        if (e.animParts.legs) {
          e.animParts.legs.forEach((leg, idx) => {
            leg.rotation.x = Math.sin(e.animPhase * 1.8 + idx * 1.5) * 0.48;
          });
        }
        if (e.animParts.ring) {
          e.animParts.ring.rotation.z += dt * 4.2;
        }
        if (e.animParts.core) {
          e.animParts.core.rotation.y += dt * 2.6;
        }
        if (e.animParts.shieldRing) {
          e.animParts.shieldRing.rotation.x = Math.sin(elapsed * 1.4) * 0.4;
          e.animParts.shieldRing.rotation.y += dt * 2.0;
        }

        // Face health bar toward camera
        if (e.hpBarGroup && e.hpBarGroup.visible) {
          e.hpBarGroup.lookAt(camera.position);
        }

        // Combat Attack Logic
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && dist < 72) {
          e.fireTimer = e.fireCooldown * (0.85 + Math.random() * 0.35);
          if (e.melee && dist < 4.8) {
            onPlayerDamaged(e.damage);
          } else if (e.isBoss) {
            // Boss fires dramatic 3-way fan plasma barrage!
            this._fireEnemyProjectile(e, playerPos, -0.14);
            this._fireEnemyProjectile(e, playerPos, 0);
            this._fireEnemyProjectile(e, playerPos, 0.14);
            window.SoundEngine.playEnemyLaser();
          } else if (e.type === 'heavy') {
            this._fireEnemyProjectile(e, playerPos, -0.05);
            this._fireEnemyProjectile(e, playerPos, 0.05);
            window.SoundEngine.playEnemyLaser();
          } else {
            this._fireEnemyProjectile(e, playerPos, 0);
            window.SoundEngine.playEnemyLaser();
          }
        }
      }

      // 2. Update Enemy Projectiles
      for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
        const p = this.enemyProjectiles[i];
        p.life -= dt;
        const previousPosition = p.mesh.position.clone();
        p.mesh.position.addScaledVector(p.vel, dt);
        // Swept segment collision: trees and ruins protect the player from incoming fire.
        const delta = p.mesh.position.clone().sub(previousPosition);
        const blocker = new THREE.Raycaster(previousPosition, delta.clone().normalize(), 0, delta.length());
        if(blocker.intersectObjects(this.world.shootables, false).length){
          this.scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();
          this.enemyProjectiles.splice(i,1);continue;
        }

        // Hit player check
        const distToPlayer = p.mesh.position.distanceTo(playerPos);
        if (distToPlayer < 1.35) {
          onPlayerDamaged(p.damage);
          this.scene.remove(p.mesh);
          this.enemyProjectiles.splice(i, 1);
          continue;
        }

        // Hit ground or expired
        const gy = this.world.getTerrainHeight(p.mesh.position.x, p.mesh.position.z);
        if (p.life <= 0 || p.mesh.position.y < gy) {
          this.scene.remove(p.mesh);
          this.enemyProjectiles.splice(i, 1);
        }
      }

      // 3. Update Explosion Debris & Sparks (with realistic ground bounce!)
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.scene.remove(pt.mesh);
          if (pt.ownGeo && pt.mesh.geometry) pt.mesh.geometry.dispose();
          if (pt.mesh.material) pt.mesh.material.dispose();
          this.particles.splice(i, 1);
          continue;
        }
        pt.vel.y -= pt.gravity * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        if (pt.bounce) {
          const gy = this.world.getTerrainHeight(pt.mesh.position.x, pt.mesh.position.z) + 0.08;
          if (pt.mesh.position.y < gy) {
            pt.mesh.position.y = gy;
            pt.vel.y = Math.abs(pt.vel.y) * 0.42;
            pt.vel.x *= 0.65;
            pt.vel.z *= 0.65;
          }
        }
        if (pt.rotVel) {
          pt.mesh.rotation.x += pt.rotVel * dt;
          pt.mesh.rotation.y += pt.rotVel * dt;
        }
        const ratio = pt.maxLife ? Math.max(0.05, pt.life / pt.maxLife) : Math.max(0.05, pt.life * 1.4);
        pt.mesh.scale.setScalar(ratio);
      }

      // 4. Update Fireballs, Rising Smoke Plumes & Fiery Shockwave Rings
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          this.scene.remove(sw.mesh);
          sw.mesh.geometry.dispose();
          sw.mesh.material.dispose();
          this.shockwaves.splice(i, 1);
          continue;
        }
        const progress = 1 - sw.life / sw.maxLife;
        sw.mesh.scale.addScalar(sw.scaleRate * dt * (1 - progress * 0.55));
        if (sw.riseSpeed) {
          sw.mesh.position.y += sw.riseSpeed * dt;
        }
        if (sw.startColor && sw.endColor) {
          sw.mesh.material.color.copy(sw.startColor).lerp(sw.endColor, progress);
        }
        sw.mesh.material.opacity = (sw.life / sw.maxLife) * (sw.maxOpacity || 0.85);
      }

      // 4b. Update Explosion Dynamic Lights
      for (let i = this.explosionLights.length - 1; i >= 0; i--) {
        const el = this.explosionLights[i];
        el.life -= dt;
        if (el.life <= 0) {
          this.scene.remove(el.light);
          this.explosionLights.splice(i, 1);
          continue;
        }
        el.light.intensity = (el.life / el.maxLife) * el.maxIntensity;
      }

      // 5. Update Supply Pickups
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const pk = this.pickups[i];
        pk.life -= dt;
        pk.phase += dt * 3;
        pk.root.rotation.y += dt * 2.2;
        pk.root.position.y = pk.baseY + Math.sin(pk.phase) * 0.22;

        const d = pk.root.position.distanceTo(playerPos);
        if (d < 4.5) {
          // Gently magnetize toward space soldier
          pk.root.position.lerp(playerPos, dt * 6);
        }
        if (d < 2.0) {
          onPickupCollected(pk.kind);
          if (pk.station) {
            pk.station.hasPickup = false;
            pk.station.respawnTimer = 25; // Respawns after 25s!
          }
          this.scene.remove(pk.root);
          this.pickups.splice(i, 1);
          continue;
        }
        if (pk.life <= 0) {
          this.scene.remove(pk.root);
          this.pickups.splice(i, 1);
        }
      }

      // 5b. Respawn fixed map medkit & ammo stations after cooldown
      for (let i = 0; i < this.medkitStations.length; i++) {
        const st = this.medkitStations[i];
        if (!st.hasPickup) {
          st.respawnTimer -= dt;
          if (st.respawnTimer <= 0) {
            st.hasPickup = true;
            this.spawnPickup(st.pos, st.kind || 'heal', st);
          }
        }
      }
    }
  }

  window.EnemyManager = EnemyManager;
})();
