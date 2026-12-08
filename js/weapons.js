/* ============================================================================
   XENO FOREST: VANGUARD — Space Soldier Arsenal (4 Sci-Fi Weapons + 3D Viewmodels)
   ============================================================================ */

(function () {
  'use strict';

  const WEAPON_DEFS = [
    {
      id: 'rifle',
      name: 'VX-9 플라즈마 돌격소총',
      shortName: '플라즈마 소총',
      auto: true,
      fireRate: 0.115,      // seconds between shots
      damage: 24,
      critMult: 1.8,
      magSize: 32,
      reloadTime: 1.35,
      spread: 0.012,
      zoomSpread: 0.0025,
      zoomFov: 28,          // ~2.7x telescopic zoom
      zoomLabel: '2.8x',
      zoomMode: 'ASSAULT OPTIC',
      recoilKick: 0.05,
      recoilPitch: 0.011,
      pellets: 1,
      projectile: false,    // fast hitscan + glowing crimson beam
      beamColor: 0xff1629,
      coreColor: 0xff7b29,
      sparkColors: [0xff1e00, 0xff6a00, 0xffc800, 0xff3b5c],
      accentColor: 0xff2238,
      range: 170,
    },
    {
      id: 'railgun',
      name: 'M-77 레일건 저격총',
      shortName: '레일건 저격총',
      auto: false,
      fireRate: 0.85,
      damage: 115,
      critMult: 2.5,
      magSize: 5,
      reloadTime: 1.8,
      spread: 0.008,
      zoomSpread: 0.0002,   // pinpoint sniper accuracy when zoomed!
      zoomFov: 13,          // ~6.0x ultra-telephoto sniper lens!
      zoomLabel: '6.0x',
      zoomMode: 'HYPER SNIPER',
      recoilKick: 0.16,
      recoilPitch: 0.045,
      pellets: 1,
      projectile: false,
      beamColor: 0xff5e00,
      coreColor: 0xffe14d,
      sparkColors: [0xff4500, 0xff9900, 0xffe64d, 0xff2200],
      accentColor: 0xff8800,
      range: 240,
    },
    {
      id: 'shotgun',
      name: 'SG-4 이온 산탄총',
      shortName: '이온 산탄총',
      auto: false,
      fireRate: 0.62,
      damage: 18,           // x8 pellets = 144 up close!
      critMult: 1.5,
      magSize: 8,
      reloadTime: 1.65,
      spread: 0.068,
      zoomSpread: 0.036,
      zoomFov: 42,          // ~1.8x close-combat zoom
      zoomLabel: '1.8x',
      zoomMode: 'CHOKE OPTIC',
      recoilKick: 0.14,
      recoilPitch: 0.038,
      pellets: 8,
      projectile: false,
      beamColor: 0x00e65c,
      coreColor: 0xb8ff3d,
      sparkColors: [0xff6a00, 0xffc800, 0x00ff77, 0xff3300],
      accentColor: 0x00e65c,
      range: 75,
    },
    {
      id: 'launcher',
      name: 'X-12 노바 플라즈마 런처',
      shortName: '노바 런처',
      auto: false,
      fireRate: 0.78,
      damage: 105,          // + splash radius
      splashRadius: 9.0,
      critMult: 1.4,
      magSize: 6,
      reloadTime: 1.9,
      spread: 0.005,
      zoomSpread: 0.001,
      zoomFov: 30,          // ~2.5x ballistic zoom
      zoomLabel: '2.5x',
      zoomMode: 'BALLISTIC',
      recoilKick: 0.15,
      recoilPitch: 0.04,
      pellets: 1,
      projectile: true,     // glowing explosive plasma orb
      projectileSpeed: 64,
      beamColor: 0xe600ff,
      coreColor: 0xff2a6d,
      sparkColors: [0xff1e6e, 0xe600ff, 0xff7b00, 0xffd000],
      accentColor: 0xe600ff,
      range: 180,
    },
  ];

  class WeaponSystem {
    constructor(camera, scene) {
      this.camera = camera;
      this.scene = scene;

      this.weapons = WEAPON_DEFS.map((def) => ({
        ...def,
        ammo: def.magSize,
      }));
      this.currentIndex = 0;

      this.fireCooldown = 0;
      this.isReloading = false;
      this.reloadTimer = 0;
      this.switchAnim = 0;

      this.recoilZ = 0;
      this.recoilRotX = 0;
      this.bobPhase = 0;

      // Active visual beams, projectiles & muzzle sparks
      this.beams = [];
      this.projectiles = [];
      this.muzzleSparks = [];
      this.sparkGeo = new THREE.BoxGeometry(0.035, 0.035, 0.18);

      // First-person weapon container attached to camera
      this.holder = new THREE.Group();
      this.holder.position.set(0.28, -0.26, -0.48);
      this.camera.add(this.holder);

      this.muzzleFlash = null;
      this.muzzleLight = new THREE.PointLight(0xff4518, 0, 9, 2);
      this.muzzleLight.position.set(0, 0.04, -0.95);
      this.holder.add(this.muzzleLight);
      this.muzzleTimer = 0;

      this.viewModels = this.weapons.map((w) => this._buildViewModel(w));
      this.viewModels.forEach((vm, idx) => {
        vm.visible = idx === 0;
        this.holder.add(vm);
      });
    }

    get current() {
      return this.weapons[this.currentIndex];
    }

    resetAllAmmo() {
      this.weapons.forEach((w) => {
        w.ammo = w.magSize;
      });
      this.isReloading = false;
      this.reloadTimer = 0;
      this.fireCooldown = 0;
    }

    refillAmmo() {
      this.weapons.forEach((w) => {
        w.ammo = w.magSize;
      });
      this.isReloading = false;
      this.reloadTimer = 0;
    }

    selectWeapon(index) {
      const next = ((index % this.weapons.length) + this.weapons.length) % this.weapons.length;
      if (next === this.currentIndex) return false;

      this.viewModels[this.currentIndex].visible = false;
      this.currentIndex = next;
      this.viewModels[this.currentIndex].visible = true;

      this.isReloading = false;
      this.reloadTimer = 0;
      this.switchAnim = 1.0;
      this.fireCooldown = 0.16;

      window.SoundEngine.playWeaponSwitch();
      return true;
    }

    cycleWeapon(delta) {
      return this.selectWeapon(this.currentIndex + (delta >= 0 ? 1 : -1));
    }

    startReload() {
      const w = this.current;
      if (this.isReloading || w.ammo >= w.magSize) return false;
      this.isReloading = true;
      this.reloadTimer = w.reloadTime;
      window.SoundEngine.playReload();
      return true;
    }

    canFire() {
      if (this.isReloading || this.fireCooldown > 0) return false;
      if (this.current.ammo <= 0) {
        this.startReload();
        return false;
      }
      return true;
    }

    consumeShot() {
      const w = this.current;
      w.ammo--;
      this.fireCooldown = w.fireRate;
      this.recoilZ = Math.min(0.22, this.recoilZ + w.recoilKick);
      this.recoilRotX = Math.min(0.26, this.recoilRotX + w.recoilPitch * 3.2);
      this.muzzleTimer = 0.075;
      if (this.muzzleLight) {
        this.muzzleLight.color.setHex(w.beamColor);
        this.muzzleLight.intensity = w.id === 'rifle' ? 4.2 : 6.0;
      }

      window.SoundEngine.playShot(w.id);

      // Auto-reload when magazine empties
      if (w.ammo <= 0) {
        setTimeout(() => {
          if (this.current.ammo <= 0 && !this.isReloading) {
            this.startReload();
          }
        }, 160);
      }
    }

    getMuzzleWorldPos() {
      const activeVm = this.viewModels[this.currentIndex];
      const muzzle = activeVm.userData.muzzle;
      const pos = new THREE.Vector3();
      if (muzzle) {
        muzzle.getWorldPosition(pos);
      } else {
        this.camera.getWorldPosition(pos);
      }
      return pos;
    }

    spawnBeam(startPos, endPos, colorHex, thickness, life, coreHex) {
      const dist = startPos.distanceTo(endPos);
      if (dist < 0.05) return;

      const beamGroup = new THREE.Group();
      beamGroup.position.copy(startPos).lerp(endPos, 0.5);
      beamGroup.lookAt(endPos);

      // Rich saturated outer laser sheath (toneMapped: false prevents ACESFilmic from bleaching red to white!)
      const outerGeo = new THREE.CylinderGeometry(thickness * 1.45, thickness * 1.45, dist, 8);
      outerGeo.rotateX(Math.PI / 2);
      const outerMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        toneMapped: false,
      });
      const outerMesh = new THREE.Mesh(outerGeo, outerMat);
      beamGroup.add(outerMesh);

      // Bright fiery inner plasma core
      const innerGeo = new THREE.CylinderGeometry(thickness * 0.52, thickness * 0.52, dist, 6);
      innerGeo.rotateX(Math.PI / 2);
      const innerMat = new THREE.MeshBasicMaterial({
        color: coreHex || 0xff7b29,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        toneMapped: false,
      });
      const innerMesh = new THREE.Mesh(innerGeo, innerMat);
      beamGroup.add(innerMesh);

      this.scene.add(beamGroup);

      const dur = life || 0.13;
      this.beams.push({
        group: beamGroup,
        geos: [outerGeo, innerGeo],
        mats: [outerMat, innerMat],
        life: dur,
        maxLife: dur,
      });
    }

    spawnMuzzleSparks(originPos, forwardDir, weaponDef) {
      const palette = weaponDef.sparkColors || [0xff2200, 0xff6a00, 0xffcc00];
      const count = weaponDef.id === 'shotgun' ? 18 : weaponDef.id === 'railgun' ? 16 : 11;
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();

      for (let i = 0; i < count; i++) {
        const col = palette[i % palette.length];
        const mat = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.96,
          depthWrite: false,
          toneMapped: false,
        });
        const m = new THREE.Mesh(this.sparkGeo, mat);
        m.position.copy(originPos);

        // Conical fiery spray bursting forward and outward from the gun muzzle
        const spreadR = (Math.random() - 0.5) * 0.65;
        const spreadU = (Math.random() - 0.5) * 0.55 + 0.08;
        const vel = forwardDir
          .clone()
          .multiplyScalar(11 + Math.random() * 14)
          .addScaledVector(right, spreadR * 12)
          .addScaledVector(up, spreadU * 12);

        m.lookAt(originPos.clone().add(vel));
        this.scene.add(m);
        this.muzzleSparks.push({
          mesh: m,
          mat,
          vel,
          life: 0.14 + Math.random() * 0.16,
          maxLife: 0.3,
        });
      }
    }

    spawnNovaProjectile(startPos, dir, weaponDef) {
      const geo = new THREE.SphereGeometry(0.32, 12, 10);
      const mat = new THREE.MeshBasicMaterial({
        color: weaponDef.coreColor || 0xff2a6d,
        transparent: true,
        opacity: 0.96,
        toneMapped: false,
      });
      const orb = new THREE.Mesh(geo, mat);
      orb.position.copy(startPos);

      // Fiery magenta-red outer energy aura
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.58, 10, 8),
        new THREE.MeshBasicMaterial({
          color: weaponDef.beamColor,
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
          toneMapped: false,
        })
      );
      orb.add(halo);
      this.scene.add(orb);

      this.projectiles.push({
        mesh: orb,
        vel: dir.clone().multiplyScalar(weaponDef.projectileSpeed),
        damage: weaponDef.damage,
        splashRadius: weaponDef.splashRadius,
        color: weaponDef.beamColor,
        life: 3.5,
      });
    }

    _buildViewModel(w) {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x1d293a,
        roughness: 0.38,
        metalness: 0.72,
      });
      const darkMat = new THREE.MeshStandardMaterial({
        color: 0x0d1420,
        roughness: 0.5,
        metalness: 0.8,
      });
      const glowMat = new THREE.MeshBasicMaterial({ color: w.accentColor });

      let muzzleZ = -0.62;

      if (w.id === 'rifle') {
        // Sleek Pulse Assault Rifle
        const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.58), bodyMat);
        g.add(receiver);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.34, 8), darkMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 0.02, -0.44);
        g.add(barrel);
        // Glowing plasma rails on both sides
        const railL = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.025, 0.44), glowMat);
        railL.position.set(-0.06, 0.03, -0.1);
        const railR = railL.clone();
        railR.position.x = 0.06;
        g.add(railL, railR);
        // Top optic scope
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.18, 10), darkMat);
        scope.rotation.x = Math.PI / 2;
        scope.position.set(0, 0.105, -0.02);
        g.add(scope);
        muzzleZ = -0.62;
      } else if (w.id === 'railgun') {
        // Long Twin-Rail Hyper Sniper
        const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.55), bodyMat);
        g.add(receiver);
        const upperRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.62), darkMat);
        upperRail.position.set(0, 0.05, -0.5);
        const lowerRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.62), darkMat);
        lowerRail.position.set(0, -0.02, -0.5);
        const coreCoil = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.58), glowMat);
        coreCoil.position.set(0, 0.015, -0.48);
        g.add(upperRail, lowerRail, coreCoil);
        // Large Telescopic Sniper Lens
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.32, 12), darkMat);
        scope.rotation.x = Math.PI / 2;
        scope.position.set(0, 0.12, -0.08);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.032, 12), glowMat);
        lens.position.set(0, 0.12, 0.082);
        g.add(scope, lens);
        muzzleZ = -0.84;
      } else if (w.id === 'shotgun') {
        // Chunky Twin-Barrel Ion Scattergun
        const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.5), bodyMat);
        g.add(receiver);
        const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.38, 8), darkMat);
        barrelL.rotation.x = Math.PI / 2;
        barrelL.position.set(-0.036, 0.03, -0.38);
        const barrelR = barrelL.clone();
        barrelR.position.x = 0.036;
        g.add(barrelL, barrelR);
        const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10), glowMat);
        cell.rotation.x = Math.PI / 2;
        cell.position.set(0, -0.04, -0.22);
        g.add(cell);
        muzzleZ = -0.58;
      } else {
        // Heavy Nova Plasma Launcher
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.075, 0.68, 12), bodyMat);
        tube.rotation.x = Math.PI / 2;
        tube.position.set(0, 0.02, -0.18);
        g.add(tube);
        for (let r = 0; r < 3; r++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.012, 8, 16), glowMat);
          ring.position.set(0, 0.02, -0.08 - r * 0.16);
          g.add(ring);
        }
        muzzleZ = -0.56;
      }

      if (w.id === 'rifle') {
        const model = window.XenoAssets.clone('rifle');
        if (model) { g.children.slice().forEach(c=>g.remove(c)); g.add(model); muzzleZ=-.87; }
      }
      // Muzzle point + multi-layered fiery starburst flash
      const muzzle = new THREE.Object3D();
      muzzle.position.set(0, 0.02, muzzleZ);
      g.add(muzzle);

      const flashGroup = new THREE.Group();
      flashGroup.position.copy(muzzle.position);

      // 1. Hot fiery orange-gold inner flame cone shooting forward
      const flameCore = new THREE.Mesh(
        new THREE.ConeGeometry(0.065, 0.34, 6),
        new THREE.MeshBasicMaterial({
          color: 0xffb703,
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
          toneMapped: false,
        })
      );
      flameCore.rotation.x = -Math.PI / 2;
      flameCore.position.z = -0.14;
      flashGroup.add(flameCore);

      // 2. Vivid weapon-colored outer fiery star petals (6 spikes)
      const petalMat = new THREE.MeshBasicMaterial({
        color: w.beamColor,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        toneMapped: false,
      });
      for (let p = 0; p < 6; p++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.22, 4), petalMat);
        const angle = (p / 6) * Math.PI * 2;
        spike.position.set(Math.cos(angle) * 0.075, Math.sin(angle) * 0.075, -0.04);
        spike.rotation.z = angle - Math.PI / 2;
        spike.rotation.x = -0.35;
        flashGroup.add(spike);
      }

      // 3. Outer glowing crimson-orange flash ring
      const flareRing = new THREE.Mesh(
        new THREE.RingGeometry(0.03, 0.14, 12),
        new THREE.MeshBasicMaterial({
          color: w.coreColor || 0xff5500,
          transparent: true,
          opacity: 0.8,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        })
      );
      flareRing.position.z = -0.02;
      flashGroup.add(flareRing);

      flashGroup.visible = false;
      g.add(flashGroup);

      g.userData.muzzle = muzzle;
      g.userData.flash = flashGroup;
      return g;
    }

    update(dt, isMoving, isSprinting, isZoomed) {
      if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);

      // Reload progress
      if (this.isReloading) {
        this.reloadTimer -= dt;
        if (this.reloadTimer <= 0) {
          this.isReloading = false;
          this.current.ammo = this.current.magSize;
        }
      }

      // Hide 3D gun while looking cleanly through telescopic zoom lens
      this.holder.visible = !isZoomed;

      // Weapon bob & sway
      const bobSpeed = isSprinting ? 12.5 : isMoving ? 8.2 : 1.8;
      const bobAmt = isSprinting ? 0.022 : isMoving ? 0.012 : 0.0025;
      this.bobPhase += dt * bobSpeed;

      // Smooth recoil recovery
      this.recoilZ += (0 - this.recoilZ) * Math.min(1, dt * 14);
      this.recoilRotX += (0 - this.recoilRotX) * Math.min(1, dt * 12);
      this.switchAnim = Math.max(0, this.switchAnim - dt * 4.2);

      const reloadTilt = this.isReloading ? -0.45 : 0;
      const reloadDrop = this.isReloading ? -0.1 : 0;
      const switchDrop = -this.switchAnim * 0.28;

      this.holder.position.set(
        0.28 + Math.cos(this.bobPhase * 0.5) * bobAmt,
        -0.26 + Math.abs(Math.sin(this.bobPhase)) * bobAmt + reloadDrop + switchDrop,
        -0.48 + this.recoilZ
      );
      this.holder.rotation.set(this.recoilRotX + reloadTilt, 0, this.isReloading ? 0.35 : 0);

      // Muzzle flash starburst + dynamic fiery light decay
      const activeFlash = this.viewModels[this.currentIndex].userData.flash;
      if (this.muzzleTimer > 0) {
        this.muzzleTimer -= dt;
        const frac = Math.max(0, this.muzzleTimer / 0.075);
        activeFlash.visible = !isZoomed;
        activeFlash.rotation.z += dt * 55;
        activeFlash.scale.setScalar(0.75 + frac * 0.65);
        if (this.muzzleLight) {
          this.muzzleLight.intensity = frac * 5.0;
        }
      } else {
        if (activeFlash) activeFlash.visible = false;
        if (this.muzzleLight) this.muzzleLight.intensity = 0;
      }

      // Update flying muzzle sparks (gravity + drag + fade)
      for (let i = this.muzzleSparks.length - 1; i >= 0; i--) {
        const sp = this.muzzleSparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          this.scene.remove(sp.mesh);
          sp.mat.dispose();
          this.muzzleSparks.splice(i, 1);
        } else {
          sp.vel.y -= 18 * dt;
          sp.vel.multiplyScalar(1 - Math.min(0.4, dt * 3.5));
          sp.mesh.position.addScaledVector(sp.vel, dt);
          const ratio = Math.max(0, sp.life / sp.maxLife);
          sp.mat.opacity = ratio;
          sp.mesh.scale.set(ratio, ratio, 0.6 + ratio * 0.8);
        }
      }

      // Update dual-layer laser/rail beams fade-out
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.life -= dt;
        if (b.life <= 0) {
          this.scene.remove(b.group);
          b.geos.forEach((geo) => geo.dispose());
          b.mats.forEach((mat) => mat.dispose());
          this.beams.splice(i, 1);
        } else {
          const ratio = b.life / b.maxLife;
          b.mats[0].opacity = ratio * 0.88;
          b.mats[1].opacity = ratio * 0.96;
        }
      }
    }

    clearProjectiles() {
      for (let i = 0; i < this.projectiles.length; i++) {
        this.scene.remove(this.projectiles[i].mesh);
      }
      this.projectiles = [];
    }
  }

  window.WEAPON_DEFS = WEAPON_DEFS;
  window.WeaponSystem = WeaponSystem;
})();
