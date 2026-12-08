/* ============================================================================
   XENO FOREST: VANGUARD — 3-Stage Alien Forest 3D World Generator
   ============================================================================ */

(function () {
  'use strict';

  const STAGE_CONFIGS = {
    1: {
      id: 1,
      name: '에메랄드 포자림',
      desc: '외계 행성 자일로스 숲에 침투한 정찰 로봇 10기를 섬멸하십시오.',
      bgm: 'stage1',
      skyTop: '#040b1f',
      skyMid: '#0b2b3d',
      skyHorizon: '#165a62',
      starColor: '#56f5ff',
      fogColor: 0x0b2533,
      fogDensity: 0.0085,
      ambientColor: 0x67b8d4,
      ambientInt: 0.72,
      sunColor: 0x99ffee,
      sunInt: 1.05,
      groundBase: '#12282a',
      groundMoss: '#1e5249',
      groundGlow: '#32f5c8',
      barkDark: '#1b1d2e',
      barkVein: '#32f5c8',
      canopyColors: [0x147a6c, 0x1ea88a, 0x265c96, 0x3b3582],
      crystalColor: 0x38f2ff,
      mushroomColor: 0x44ffbb,
      planetColor: 0x2fa8cc,
      ringColor: 0x7efce8,
      treeCount: 48,
      crystalCount: 24,
      mushroomCount: 45,
      targetKills: 10,
      maxAlive: 5,
      hasBoss: false,
      enemyWeights: { scout: 0.55, stalker: 0.30, hover: 0.15, heavy: 0.0 },
    },
    2: {
      id: 2,
      name: '진홍빛 수정 협곡',
      desc: '중장갑 센티넬 메크와 공중 인터셉터 14기를 격파하십시오.',
      bgm: 'stage2',
      skyTop: '#160517',
      skyMid: '#3d102a',
      skyHorizon: '#7a252d',
      starColor: '#ff9666',
      fogColor: 0x2a0f1d,
      fogDensity: 0.009,
      ambientColor: 0xd47d8c,
      ambientInt: 0.7,
      sunColor: 0xffa06b,
      sunInt: 1.15,
      groundBase: '#26131c',
      groundMoss: '#4a1d2c',
      groundGlow: '#ff5c8a',
      barkDark: '#261421',
      barkVein: '#ff7043',
      canopyColors: [0x8c2240, 0xb8373d, 0x6b2059, 0xd45d2a],
      crystalColor: 0xff5277,
      mushroomColor: 0xffaa44,
      planetColor: 0xd44b3c,
      ringColor: 0xffc478,
      treeCount: 44,
      crystalCount: 34,
      mushroomCount: 38,
      targetKills: 14,
      maxAlive: 6,
      hasBoss: false,
      enemyWeights: { scout: 0.25, stalker: 0.28, hover: 0.25, heavy: 0.22 },
    },
    3: {
      id: 3,
      name: '공허의 코어 성역',
      desc: '정예 외계 로봇 12기 및 최종 보스 [오메가 타이탄]을 파괴하십시오!',
      bgm: 'stage3',
      skyTop: '#050314',
      skyMid: '#1a0c3d',
      skyHorizon: '#3c1769',
      starColor: '#c084fc',
      fogColor: 0x150a2c,
      fogDensity: 0.0078,
      ambientColor: 0x9980e6,
      ambientInt: 0.74,
      sunColor: 0xc8a2ff,
      sunInt: 1.15,
      groundBase: '#130e26',
      groundMoss: '#2a1b54',
      groundGlow: '#a855f7',
      barkDark: '#130f24',
      barkVein: '#b56bff',
      canopyColors: [0x4c1d95, 0x6d28d9, 0x1d4ed8, 0x9333ea],
      crystalColor: 0xc066ff,
      mushroomColor: 0x38f2ff,
      planetColor: 0x6a35c9,
      ringColor: 0xd8a8ff,
      treeCount: 42,
      crystalCount: 32,
      mushroomCount: 40,
      targetKills: 12, // After 12 elites, Boss Omega-X Titan spawns!
      maxAlive: 6,
      hasBoss: true,
      enemyWeights: { scout: 0.18, stalker: 0.27, hover: 0.28, heavy: 0.27 },
    },
  };

  class AlienWorld {
    constructor(scene) {
      this.scene = scene;
      this.group = new THREE.Group();
      this.scene.add(this.group);

      this.stageId = 1;
      this.config = STAGE_CONFIGS[1];
      this.arenaRadius = 86;

      this.colliders = [];      // { x, z, radius, height }
      this.shootables = [];     // Static meshes that block bullets
      this.sporePoints = null;
      this.animatedProps = [];  // Floating crystals / rotating rings
      this.lights = [];
    }

    // Smooth deterministic alien forest heightmap
    getTerrainHeight(x, z) {
      const distSq = x * x + z * z;
      // Keep central landing clearing relatively gentle
      const centerFactor = Math.min(1, distSq / 320);
      const hills =
        Math.sin(x * 0.045) * Math.cos(z * 0.045) * 2.6 +
        Math.sin(x * 0.11 + z * 0.08) * 0.75 +
        Math.cos(x * 0.025 - z * 0.035) * 1.4;
      // Natural crater rim rise near arena edge
      const dist = Math.sqrt(distSq);
      const rim = dist > 72 ? Math.pow((dist - 72) * 0.28, 2) : 0;
      return hills * centerFactor + rim;
    }

    clear() {
      const geos = new Set();
      const mats = new Set();
      this.group.traverse((obj) => {
        if (obj.geometry && !obj.userData.sharedAsset) geos.add(obj.geometry);
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => mats.add(m));
          else mats.add(obj.material);
        }
      });
      while (this.group.children.length > 0) {
        this.group.remove(this.group.children[0]);
      }
      geos.forEach((g) => g.dispose());
      const textures = new Set();
      mats.forEach((m) => { for(const key of ['map','bumpMap','normalMap'])if(m[key])textures.add(m[key]);m.dispose(); });
      textures.forEach(t=>t.dispose());

      this.lights.forEach((l) => {this.scene.remove(l);if(l.shadow&&l.shadow.map)l.shadow.map.dispose();});
      this.lights = [];
      this.colliders = [];
      this.shootables = [];
      this.animatedProps = [];
      this.sporePoints = null;
    }

    buildStage(stageId) {
      this.clear();
      this.stageId = stageId;
      const cfg = STAGE_CONFIGS[stageId] || STAGE_CONFIGS[1];
      this.config = cfg;

      // Atmosphere Fog
      this.scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);

      // Lighting
      const hemi = new THREE.HemisphereLight(cfg.ambientColor, 0x0b101d, cfg.ambientInt);
      this.scene.add(hemi);
      this.lights.push(hemi);

      const dirLight = new THREE.DirectionalLight(cfg.sunColor, cfg.sunInt);
      dirLight.position.set(55, 85, -45);
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(2048, 2048);
      Object.assign(dirLight.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:1,far:240});
      dirLight.shadow.bias = -.0004;
      dirLight.shadow.normalBias = .09;
      this.scene.add(dirLight);
      this.lights.push(dirLight);

      // Subtle rim backlight from opposite horizon
      const rimLight = new THREE.DirectionalLight(cfg.crystalColor, 0.45);
      rimLight.position.set(-60, 30, 50);
      this.scene.add(rimLight);
      this.lights.push(rimLight);

      // 1. Alien Sky Dome + Giant Ringed Planet & Moons
      this._buildSky(cfg);

      // 2. Sculpted Alien Forest Ground
      this._buildTerrain(cfg);

      // 3. Ancient Alien Obelisks / Cover Ruins in mid-ring
      this._buildCoverRuins(cfg);

      // 4. Giant Alien Trees
      this._buildAlienTrees(cfg);

      // 5. Bioluminescent Giant Mushrooms & Glowing Crystal Spires
      this._buildCrystalsAndMushrooms(cfg);
      window.XenoAssets.forest(this, cfg);
      this.group.traverse(o=>{if(o.isMesh&&!o.material?.isMeshBasicMaterial)o.receiveShadow=true;});

      // 6. Floating Bioluminescent Fireflies / Spores
      this._buildSpores(cfg);

      return cfg;
    }

    _buildSky(cfg) {
      const skyTex = window.ProceduralTextures.createSkyTexture(
        cfg.skyTop,
        cfg.skyMid,
        cfg.skyHorizon,
        cfg.starColor
      );
      const skyGeo = new THREE.SphereGeometry(280, 28, 20);
      const skyMat = new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        fog: false,
      });
      const sky = new THREE.Mesh(skyGeo, skyMat);
      this.group.add(sky);

      // Giant Ringed Alien Planet looming in the sky
      const planetGroup = new THREE.Group();
      planetGroup.position.set(85, 105, -145);

      const planetMat = new THREE.MeshBasicMaterial({
        color: cfg.planetColor,
        fog: false,
      });
      const planet = new THREE.Mesh(new THREE.SphereGeometry(28, 24, 20), planetMat);
      planetGroup.add(planet);

      const ringGeo = new THREE.RingGeometry(36, 54, 48);
      const ringMat = new THREE.MeshBasicMaterial({
        color: cfg.ringColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.48,
        fog: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI * 0.37;
      ring.rotation.y = 0.25;
      planetGroup.add(ring);
      this.group.add(planetGroup);

      // Secondary glowing moon
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(9, 16, 14),
        new THREE.MeshBasicMaterial({ color: 0xe2f7ff, fog: false })
      );
      moon.position.set(-110, 82, -130);
      this.group.add(moon);
    }

    _buildTerrain(cfg) {
      const size = 240;
      const segs = 72;
      const geo = new THREE.PlaneGeometry(size, size, segs, segs);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setY(i, this.getTerrainHeight(x, z));
      }
      geo.computeVertexNormals();

      const groundTex = window.ProceduralTextures.createGroundTexture(
        cfg.groundBase,
        cfg.groundMoss,
        cfg.groundGlow
      );
      const mat = new THREE.MeshStandardMaterial({
        map: groundTex,
        bumpMap: groundTex,
        bumpScale: .21,
        roughness: 0.88,
        metalness: 0.08,
      });
      const mesh = new THREE.Mesh(geo, mat);
      this.group.add(mesh);
      this.shootables.push(mesh);
    }

    _buildCoverRuins(cfg) {
      const ruinMat = new THREE.MeshStandardMaterial({
        color: 0x263142,
        roughness: 0.65,
        metalness: 0.35,
      });
      const runeMat = new THREE.MeshBasicMaterial({ color: cfg.crystalColor });

      // 8 Ancient Alien Obelisks around the central clearing for tactical cover
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + 0.3;
        const dist = 22 + (i % 2) * 18;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const y = this.getTerrainHeight(x, z);

        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = -angle;

        const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.2, 1.5), ruinMat);
        pillar.position.y = 2.5;
        g.add(pillar);
        this.shootables.push(pillar);

        // Glowing rune stripe
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 1.56), runeMat);
        stripe.position.y = 2.6;
        g.add(stripe);

        // Floating levitating capstone crystal
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), runeMat);
        cap.position.y = 6.2;
        g.add(cap);
        this.animatedProps.push({ mesh: cap, baseY: 6.2, speed: 1.8 + i * 0.2, phase: i });

        this.group.add(g);
        this.colliders.push({ x, z, radius: 1.75, height: 5.5 });
      }
    }

    _buildAlienTrees(cfg) {
      const barkTex = window.ProceduralTextures.createBarkTexture(cfg.barkDark, cfg.barkVein);
      const trunkMat = new THREE.MeshStandardMaterial({
        map: barkTex,
        roughness: 0.85,
        metalness: 0.1,
      });

      const canopyMats = cfg.canopyColors.map(
        (col) =>
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.22,
            roughness: 0.65,
            flatShading: true,
          })
      );

      const podMat = new THREE.MeshBasicMaterial({ color: cfg.mushroomColor });

      for (let i = 0; i < cfg.treeCount; i++) {
        // Place trees between radius 15 and 82, avoiding spawn center and collider overlaps
        let x = 0;
        let z = 0;
        let valid = false;
        for (let tries = 0; tries < 20; tries++) {
          const angle = Math.random() * Math.PI * 2;
          const dist = 16 + Math.random() * 68;
          x = Math.cos(angle) * dist;
          z = Math.sin(angle) * dist;
          valid = true;
          for (let c = 0; c < this.colliders.length; c++) {
            const dx = x - this.colliders[c].x;
            const dz = z - this.colliders[c].z;
            if (dx * dx + dz * dz < 34) {
              valid = false;
              break;
            }
          }
          if (valid) break;
        }
        if (!valid) continue;

        const y = this.getTerrainHeight(x, z);
        const scale = 0.85 + Math.random() * 1.15;
        const trunkH = 9.5 * scale;
        const trunkR = 0.72 * scale;
        const importedTree = window.XenoAssets.clone('sporetree', cfg.mushroomColor);
        if (importedTree) {
          importedTree.position.set(x,y-.12,z);
          importedTree.scale.setScalar(scale);
          importedTree.rotation.y = i * 2.399;
          importedTree.traverse(o=>{if(o.isMesh&&/Petrified|bark/.test(o.material.name))this.shootables.push(o);});
          this.group.add(importedTree);
          this.colliders.push({x,z,radius:trunkR*1.2,height:trunkH});
          continue;
        }

        const treeGroup = new THREE.Group();
        treeGroup.position.set(x, y - 0.3, z);

        // Main slightly leaned alien trunk
        const trunkGeo = new THREE.CylinderGeometry(trunkR * 0.55, trunkR * 1.15, trunkH, 7);
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = trunkH * 0.5;
        trunk.rotation.z = (Math.random() - 0.5) * 0.14;
        trunk.rotation.x = (Math.random() - 0.5) * 0.14;
        treeGroup.add(trunk);
        this.shootables.push(trunk);

        // Multi-tiered exotic alien umbrella canopies
        const cMat = canopyMats[i % canopyMats.length];
        const tiers = 2 + (i % 2);
        for (let t = 0; t < tiers; t++) {
          const cRadius = (4.6 - t * 1.15) * scale;
          const cHeight = (2.2 - t * 0.3) * scale;
          const canopyGeo = new THREE.ConeGeometry(cRadius, cHeight, 7);
          const canopy = new THREE.Mesh(canopyGeo, cMat);
          canopy.position.y = trunkH * (0.72 + t * 0.22);
          canopy.rotation.y = t * 1.1;
          treeGroup.add(canopy);
        }

        // Hanging glowing alien fruit pods under the canopy
        for (let p = 0; p < 3; p++) {
          const pa = (p / 3) * Math.PI * 2 + i;
          const pod = new THREE.Mesh(new THREE.SphereGeometry(0.28 * scale, 8, 6), podMat);
          pod.position.set(
            Math.cos(pa) * 2.4 * scale,
            trunkH * 0.62 - Math.random() * 1.2,
            Math.sin(pa) * 2.4 * scale
          );
          treeGroup.add(pod);
        }

        this.group.add(treeGroup);
        this.colliders.push({ x, z, radius: trunkR * 1.2, height: trunkH });
      }
    }

    _buildCrystalsAndMushrooms(cfg) {
      // Rich jewel-toned crystal material (tuned for ACESFilmic + sRGB so it never blows out to white)
      const crystalBase = new THREE.Color(cfg.crystalColor).multiplyScalar(0.42);
      const crystalEmissive = new THREE.Color(cfg.crystalColor).multiplyScalar(0.65);
      const crystalMat = new THREE.MeshStandardMaterial({
        color: crystalBase,
        emissive: crystalEmissive,
        emissiveIntensity: 0.28,
        roughness: 0.24,
        metalness: 0.35,
        flatShading: true,
      });

      // Stage-specific vibrant multi-color alien mushroom palettes
      const palettesByStage = {
        1: [
          { base: '#5b21b6', rim: '#3b0764', spot: '#22d3ee', stem: 0x6d5b8a, glow: 0x38bdf8 }, // Deep Violet + Cyan spots
          { base: '#047857', rim: '#064e3b', spot: '#a3e635', stem: 0x4f7a6d, glow: 0x34d399 }, // Emerald + Lime spots
          { base: '#be185d', rim: '#831843', spot: '#fbbf24', stem: 0x8c5c70, glow: 0xf472b6 }, // Magenta + Gold spots
          { base: '#1d4ed8', rim: '#1e3a8a', spot: '#67e8f9', stem: 0x526b94, glow: 0x38bdf8 }, // Cobalt Blue + Aqua spots
        ],
        2: [
          { base: '#b91c1c', rim: '#7f1d1d', spot: '#fbbf24', stem: 0x8a5a52, glow: 0xf97316 }, // Crimson + Gold spots
          { base: '#c2410c', rim: '#7c2d12', spot: '#fde047', stem: 0x8f664b, glow: 0xfb923c }, // Burnt Orange + Amber spots
          { base: '#9d174d', rim: '#500724', spot: '#fb7185', stem: 0x7d4c63, glow: 0xf43f5e }, // Deep Rose + Coral spots
          { base: '#6b21a8', rim: '#3b0764', spot: '#f472b6', stem: 0x6c4d7a, glow: 0xd946ef }, // Plum + Pink spots
        ],
        3: [
          { base: '#4338ca', rim: '#1e1b4b', spot: '#c084fc', stem: 0x58558f, glow: 0xa855f7 }, // Indigo + Neon Violet spots
          { base: '#6d28d9', rim: '#3b0764', spot: '#22d3ee', stem: 0x674f8a, glow: 0x38bdf8 }, // Royal Purple + Cyan spots
          { base: '#0f766e', rim: '#134e4a', spot: '#5eead4', stem: 0x46736f, glow: 0x2dd4bf }, // Deep Teal + Mint spots
          { base: '#9f1239', rim: '#4c0519', spot: '#e879f9', stem: 0x7a4859, glow: 0xe879f9 }, // Void Crimson + Orchid spots
        ],
      };

      const palette = palettesByStage[cfg.id] || palettesByStage[1];
      const mushroomVariants = palette.map((p) => {
        const capTex =
          window.ProceduralTextures && window.ProceduralTextures.createMushroomCapTexture
            ? window.ProceduralTextures.createMushroomCapTexture(p.base, p.rim, p.spot)
            : null;
        return {
          stemMat: new THREE.MeshStandardMaterial({
            color: p.stem,
            roughness: 0.85,
            metalness: 0.05,
          }),
          capMat: new THREE.MeshStandardMaterial({
            map: capTex,
            color: capTex ? 0xffffff : p.base,
            emissive: new THREE.Color(p.base).multiplyScalar(0.55),
            emissiveIntensity: 0.22,
            roughness: 0.58,
            metalness: 0.06,
          }),
          gillMat: new THREE.MeshStandardMaterial({
            color: new THREE.Color(p.glow).multiplyScalar(0.5),
            emissive: new THREE.Color(p.glow).multiplyScalar(0.75),
            emissiveIntensity: 0.35,
            roughness: 0.7,
            side: THREE.DoubleSide,
          }),
        };
      });

      // Glowing Crystal Clusters
      for (let i = 0; i < cfg.crystalCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 14 + Math.random() * 68;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const y = this.getTerrainHeight(x, z);

        const cluster = new THREE.Group();
        cluster.position.set(x, y - 0.15, z);

        const shards = 3 + Math.floor(Math.random() * 3);
        for (let s = 0; s < shards; s++) {
          const h = 1.6 + Math.random() * 3.0;
          const r = 0.28 + Math.random() * 0.35;
          const shard = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), crystalMat);
          shard.position.set((Math.random() - 0.5) * 0.9, h * 0.45, (Math.random() - 0.5) * 0.9);
          shard.rotation.set((Math.random() - 0.5) * 0.45, Math.random() * 3, (Math.random() - 0.5) * 0.45);
          cluster.add(shard);
          this.shootables.push(shard);
        }

        this.group.add(cluster);
        this.colliders.push({ x, z, radius: 1.05, height: 3.2 });
      }

      // Bioluminescent Alien Mushrooms (vibrant spotted multi-color forest floor props)
      for (let i = 0; i < cfg.mushroomCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 10 + Math.random() * 72;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const y = this.getTerrainHeight(x, z);
        const s = 0.6 + Math.random() * 1.1;
        const variant = mushroomVariants[i % mushroomVariants.length];

        const mush = new THREE.Group();
        mush.position.set(x, y, z);
        mush.rotation.y = Math.random() * Math.PI * 2;

        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.23 * s, 1.0 * s, 8), variant.stemMat);
        stem.position.y = 0.5 * s;
        mush.add(stem);

        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.76 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
          variant.capMat
        );
        cap.position.y = 0.92 * s;
        mush.add(cap);

        // Glowing underside gill disk beneath the mushroom cap
        const gills = new THREE.Mesh(new THREE.CircleGeometry(0.74 * s, 14), variant.gillMat);
        gills.rotation.x = Math.PI / 2;
        gills.position.y = 0.80 * s;
        mush.add(gills);

        this.group.add(mush);
      }
    }

    _buildSpores(cfg) {
      const count = 420;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 88;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        positions[i * 3] = x;
        positions[i * 3 + 1] = this.getTerrainHeight(x, z) + 0.6 + Math.random() * 16;
        positions[i * 3 + 2] = z;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const mat = new THREE.PointsMaterial({
        color: cfg.mushroomColor,
        size: 0.28,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      this.sporePoints = new THREE.Points(geo, mat);
      this.group.add(this.sporePoints);
    }

    update(dt, elapsed) {
      // Gently drift bioluminescent forest spores
      if (this.sporePoints) {
        const pos = this.sporePoints.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) + dt * 0.48;
          if (y > 20) y = 1.2;
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
        this.sporePoints.rotation.y = elapsed * 0.015;
      }

      // Levitate obelisk crystals
      for (let i = 0; i < this.animatedProps.length; i++) {
        const p = this.animatedProps[i];
        p.mesh.position.y = p.baseY + Math.sin(elapsed * p.speed + p.phase) * 0.35;
        p.mesh.rotation.y += dt * 1.4;
      }
    }
  }

  window.STAGE_CONFIGS = STAGE_CONFIGS;
  window.AlienWorld = AlienWorld;
})();
