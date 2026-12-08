/* ============================================================================
   XENO FOREST: VANGUARD — Procedural Canvas Texture Generator
   Zero external image dependencies — crisp alien forest & sci-fi textures
   ============================================================================ */

(function () {
  'use strict';

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function createGroundTexture(baseHex, mossHex, glowHex) {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Organic alien soil mottling
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 4 + Math.random() * 24;
      ctx.fillStyle = Math.random() > 0.45 ? mossHex : baseHex;
      ctx.globalAlpha = 0.14 + Math.random() * 0.22;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine pebble/moss grain
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#000000' : mossHex;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    // Bioluminescent root veins
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = glowHex;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 18; i++) {
      let x = Math.random() * 512;
      let y = Math.random() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (Math.random() - 0.5) * 60;
        y += (Math.random() - 0.5) * 60;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Scattered tiny bioluminescent spores
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = glowHex;
    for (let i = 0; i < 75; i++) {
      const r = 1 + Math.random() * 2.2;
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 512, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 22);
    return tex;
  }

  function createBarkTexture(darkHex, veinHex) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');

    ctx.fillStyle = darkHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(Math.random() * 256, 0, 2 + Math.random() * 6, 256);
    }

    // Glowing sap veins in alien bark
    ctx.strokeStyle = veinHex;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      let x = Math.random() * 256;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y <= 256; y += 32) {
        x += (Math.random() - 0.5) * 14;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 4);
    return tex;
  }

  function createMetalTexture(baseHex, accentHex) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    // Metallic brushed lines
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = 0; y < 256; y += 4) {
      ctx.fillRect(0, y, 256, 1);
    }

    // Panel borders
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, 244, 244);
    ctx.strokeRect(18, 18, 220, 100);
    ctx.strokeRect(18, 134, 220, 104);

    // Accent energy stripe
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(24, 120, 208, 6);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createSkyTexture(topHex, midHex, horizonHex, starColor) {
    const c = makeCanvas(1024, 512);
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, topHex);
    grad.addColorStop(0.52, midHex);
    grad.addColorStop(0.82, horizonHex);
    grad.addColorStop(1.0, topHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Alien Nebula Clouds
    for (let i = 0; i < 24; i++) {
      const x = Math.random() * 1024;
      const y = 40 + Math.random() * 240;
      const r = 60 + Math.random() * 140;
      const g = ctx.createRadialGradient(x, y, 5, x, y, r);
      g.addColorStop(0, starColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stars
    ctx.globalAlpha = 1;
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 340;
      const s = Math.random() > 0.9 ? 2.4 : 1.2;
      ctx.fillStyle = Math.random() > 0.25 ? '#ffffff' : starColor;
      ctx.globalAlpha = 0.4 + Math.random() * 0.6;
      ctx.fillRect(x, y, s, s);
    }

    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function createMushroomCapTexture(baseHex, rimHex, spotHex) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');

    // Vertical gradient from top of cap (rich deep color) to cap rim
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, baseHex);
    grad.addColorStop(0.7, baseHex);
    grad.addColorStop(1.0, rimHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle organic striations running down the cap
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 256; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (Math.random() - 0.5) * 4, 256);
      ctx.stroke();
    }

    // Contrasting alien bioluminescent spots across the mushroom cap
    for (let i = 0; i < 38; i++) {
      const sx = Math.random() * 256;
      const sy = 20 + Math.random() * 205;
      const r = 4 + Math.random() * 10;
      ctx.fillStyle = spotHex;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dark halo around each spot for crisp contrast
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createMedkitTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');

    // Clean bright medical white square face
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle beveled metallic armor border
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 242, 242);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 216, 216);

    // Corner rivets
    ctx.fillStyle = '#64748b';
    const rivets = [[30, 30], [226, 30], [30, 226], [226, 226]];
    rivets.forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Bold vivid red cross (+) in the exact center
    ctx.fillStyle = '#e60023';
    ctx.fillRect(98, 44, 60, 168);  // vertical bar
    ctx.fillRect(44, 98, 168, 60);  // horizontal bar

    // Crisp darker red outline around cross for strong contrast
    ctx.strokeStyle = '#990018';
    ctx.lineWidth = 4;
    ctx.strokeRect(98, 44, 60, 168);
    ctx.strokeRect(44, 98, 168, 60);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createAmmoCrateTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 236, 236);

    // Glowing cyan energy stripes
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(28, 38, 200, 18);
    ctx.fillRect(28, 200, 200, 18);

    // Stylized energy cell / ammo bars
    ctx.fillStyle = '#38f2ff';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(46 + i * 44, 84, 28, 88);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  window.ProceduralTextures = {
    createGroundTexture,
    createBarkTexture,
    createMetalTexture,
    createSkyTexture,
    createMushroomCapTexture,
    createMedkitTexture,
    createAmmoCrateTexture,
  };
})();
