/* ============================================================================
   XENO FOREST: VANGUARD — Core FPS Game Engine (3 Stages + Scope + Radar)
   Controls:
     WASD: Move | Shift: Sprint | Space: Jump | R: Reload | M: Mute BGM
     Mouse Move: 360° Aim (Up/Down/Left/Right)
     Left Click: Fire | Right Click: Telescopic Zoom Lens
     Middle Click / Mouse Wheel: Weapon Selection
   ============================================================================ */

(function () {
  'use strict';

  function bootGame() {
  if (window.__XENO_FOREST_BOOTED__) return;
  window.__XENO_FOREST_BOOTED__ = true;

  const titleErrorBox = document.getElementById('title-error-box');
  const lockHint = document.getElementById('lock-hint');

  function showTitleError(msg) {
    if (titleErrorBox) {
      titleErrorBox.textContent = msg;
      titleErrorBox.classList.remove('hidden');
    }
    console.error('[XenoForest]', msg);
  }

  // ==================== DOM ELEMENTS ====================
  const container = document.getElementById('game-container');
  const visorOverlay = document.getElementById('visor-overlay');
  const hud = document.getElementById('hud');
  const crosshair = document.getElementById('crosshair');
  const hitmarker = document.getElementById('hitmarker');
  const scopeOverlay = document.getElementById('scope-overlay');
  const scopeZoomVal = document.getElementById('scope-zoom-val');
  const scopeModeVal = document.getElementById('scope-mode-val');
  const scopeRangeVal = document.getElementById('scope-range-val');
  const scopeTargetVal = document.getElementById('scope-target-val');
  const scopeHintText = document.getElementById('scope-hint-text');
  const floatingTexts = document.getElementById('floating-texts');

  // Mobile Landscape Controls
  const mobileControls = document.getElementById('mobile-controls');
  const rotatePrompt = document.getElementById('rotate-prompt');
  const touchJoyZone = document.getElementById('touch-joy-zone');
  const touchJoyBase = document.getElementById('touch-joy-base');
  const touchJoyKnob = document.getElementById('touch-joy-knob');
  const touchAimZone = document.getElementById('touch-aim-zone');
  const mBtnPause = document.getElementById('m-btn-pause');
  const mBtnFire = document.getElementById('m-btn-fire');
  const mBtnZoom = document.getElementById('m-btn-zoom');
  const mBtnJump = document.getElementById('m-btn-jump');
  const mBtnReload = document.getElementById('m-btn-reload');
  const mBtnSprint = document.getElementById('m-btn-sprint');
  const mBtnWeapon = document.getElementById('m-btn-weapon');

  const damageFlash = document.getElementById('damage-flash');
  const healFlash = document.getElementById('heal-flash');
  const shieldBreakFlash = document.getElementById('shield-break-flash');

  const stageBanner = document.getElementById('stage-banner');
  const stageBannerSub = document.getElementById('stage-banner-sub');
  const stageBannerTitle = document.getElementById('stage-banner-title');
  const stageBannerDesc = document.getElementById('stage-banner-desc');
  const stageBannerBgm = document.getElementById('stage-banner-bgm');

  const hudStageNum = document.getElementById('hud-stage-num');
  const hudStageName = document.getElementById('hud-stage-name');
  const hudObjectiveText = document.getElementById('hud-objective-text');
  const hudScore = document.getElementById('hud-score');
  const hudCombo = document.getElementById('hud-combo');
  const hudBgmName = document.getElementById('hud-bgm-name');
  const killFeed = document.getElementById('kill-feed');
  const voiceComms = document.getElementById('voice-comms');
  const voiceCommsText = document.getElementById('voice-comms-text');

  const bossHud = document.getElementById('boss-hud');
  const bossHpFill = document.getElementById('boss-hp-fill');
  const bossShieldFill = document.getElementById('boss-shield-fill');
  const bossStatusText = document.getElementById('boss-status-text');

  const hudShieldBar = document.getElementById('hud-shield-bar');
  const hudShieldVal = document.getElementById('hud-shield-val');
  const hudHpBar = document.getElementById('hud-hp-bar');
  const hudHpVal = document.getElementById('hud-hp-val');
  const hudStaminaBar = document.getElementById('hud-stamina-bar');

  const weaponSlots = Array.from(document.querySelectorAll('.weapon-slot'));
  const hudWeaponName = document.getElementById('hud-weapon-name');
  const hudAmmoCur = document.getElementById('hud-ammo-cur');
  const hudAmmoMax = document.getElementById('hud-ammo-max');
  const reloadBarWrap = document.getElementById('reload-bar-wrap');
  const reloadBarFill = document.getElementById('reload-bar-fill');

  const radarCanvas = document.getElementById('radar-canvas');
  const radarCtx = radarCanvas.getContext('2d');

  // Screens
  const titleScreen = document.getElementById('title-screen');
  const pauseScreen = document.getElementById('pause-screen');
  const clearScreen = document.getElementById('clear-screen');
  const gameoverScreen = document.getElementById('gameover-screen');

  // Buttons & Settings
  const stagePickBtns = Array.from(document.querySelectorAll('.stage-pick-btn'));
  const btnStartGame = document.getElementById('btn-start-game');
  const btnPreviewBgm = document.getElementById('btn-preview-bgm');
  const btnToggleVoice = document.getElementById('btn-toggle-voice');
  const btnPauseToggleVoice = document.getElementById('btn-pause-toggle-voice');
  const titleBgmStatus = document.getElementById('title-bgm-status');
  const btnResume = document.getElementById('btn-resume');
  const btnRestartStage = document.getElementById('btn-restart-stage');
  const btnBackTitle = document.getElementById('btn-back-title');
  const btnNextStage = document.getElementById('btn-next-stage');
  const btnClearTitle = document.getElementById('btn-clear-title');
  const btnRetryStage = document.getElementById('btn-retry-stage');
  const btnGoTitle = document.getElementById('btn-go-title');

  const optSensitivity = document.getElementById('opt-sensitivity');
  const optSensVal = document.getElementById('opt-sens-val');
  const optBgmVol = document.getElementById('opt-bgm-vol');
  const optBgmVal = document.getElementById('opt-bgm-val');
  const optSfxVol = document.getElementById('opt-sfx-vol');
  const optSfxVal = document.getElementById('opt-sfx-val');

  // ==================== THREE.JS SETUP ====================
  if (typeof THREE === 'undefined') {
    showTitleError('3D 엔진(Three.js)을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침(F5)해 주세요.');
    return;
  }

  const scene = new THREE.Scene();
  const BASE_FOV = 75;
  const camera = new THREE.PerspectiveCamera(BASE_FOV, window.innerWidth / window.innerHeight, 0.1, 420);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e1) {
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, failIfMajorPerformanceCaveat: false });
    } catch (e2) {
      showTitleError('WebGL 3D 그래픽을 초기화할 수 없습니다. 브라우저 설정에서 하드웨어 가속을 켜거나 최신 크롬/엣지로 열어주세요. (' + (e2 && e2.message ? e2.message : e2) + ')');
      return;
    }
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  container.appendChild(renderer.domElement);
  const presentation = window.XenoPresentation(renderer, scene, camera);

  const world = new window.AlienWorld(scene);
  const weaponSys = new window.WeaponSystem(camera, scene);
  const enemyMgr = new window.EnemyManager(scene, world);
  const raycaster = new THREE.Raycaster();

  if (btnStartGame) {
    btnStartGame.disabled = false;
    btnStartGame.textContent = '출격 시작 (PLAY)';
  }

  // ==================== GAME STATE ====================
  const state = {
    mode: 'title', // 'title' | 'playing' | 'paused' | 'clear' | 'gameover'
    selectedStartStage: 1,
    currentStage: 1,
    stageCfg: null,

    // Player physics & vitals
    playerPos: new THREE.Vector3(0, 2, 0),
    playerVelY: 0,
    onGround: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    eyeHeight: 2.05,
    yaw: 0,
    pitch: 0,
    hp: 100,
    maxHp: 100,
    shield: 100,
    maxShield: 100,
    shieldRegenDelay: 0,
    stamina: 100,

    // Controls
    keys: {},
    shiftHeld: false,
    mouseDownLeft: false,
    isPointerLocked: false,
    lastMouseX: null,
    lastMouseY: null,
    isZoomed: false,
    zoomPressedAt: 0,
    zoomWasActiveOnPress: false,
    sensitivity: 1.0,
    currentFov: BASE_FOV,

    // Mobile Landscape Multi-Touch State
    isMobileMode: false,
    touchMoveX: 0,
    touchMoveY: 0,
    touchJoySprint: false,
    touchSprintToggle: false,

    // Stage combat stats
    stageKills: 0,
    totalKills: 0,
    stageSpawned: 0,
    spawnTimer: 1.0,
    bossSpawned: false,
    bossDefeated: false,
    stageClearPending: false,
    clearDelay: 0,
    score: 0,
    combo: 1,
    comboTimer: 0,
    shotsFired: 0,
    shotsHit: 0,
    critHits: 0,

    // Visual timers
    hitmarkerTimer: 0,
    crosshairSpreadTimer: 0,
    screenShake: 0,
    bannerTimer: null,
    voiceBannerTimer: null,
  };

  function showVoiceComms(text) {
    if (!voiceComms || !voiceCommsText) return;
    voiceCommsText.textContent = `"${text}"`;
    voiceComms.classList.remove('hidden');
    if (state.voiceBannerTimer) clearTimeout(state.voiceBannerTimer);
    state.voiceBannerTimer = setTimeout(() => {
      voiceComms.classList.add('hidden');
    }, 3100);
  }

  if (window.SoundEngine && typeof window.SoundEngine.setVoiceCallback === 'function') {
    window.SoundEngine.setVoiceCallback(showVoiceComms);
  }

  function pickLine(lines) {
    return lines[Math.floor(Math.random() * lines.length)];
  }

  // Build Stage 1 right away as an atmospheric live 3D background for the Title screen
  world.buildStage(1);

  // ==================== STAGE MANAGEMENT ====================
  function startStage(stageId, keepScore) {
    try {
      state.currentStage = stageId;
      // Reuse already-built stage on instant launch to preserve user-gesture for Pointer Lock!
      if (world.stageId === stageId && world.colliders.length > 0 && state.mode === 'title') {
        state.stageCfg = world.config;
      } else {
        state.stageCfg = world.buildStage(stageId);
      }
      enemyMgr.clear();
      weaponSys.clearProjectiles();
      weaponSys.resetAllAmmo();

      // Reset player in central alien clearing
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      const startY = world.getTerrainHeight(0, 0) + state.eyeHeight;
      state.playerPos.set(0, startY, 0);
      state.playerVelY = 0;
      state.onGround = true;
      state.coyoteTimer = 0.12;
      state.jumpBufferTimer = 0;
      state.yaw = 0;
      state.pitch = 0;
      state.hp = state.maxHp;
      state.shield = state.maxShield;
      state.shieldRegenDelay = 0;
      state.stamina = 100;
      state.lastMouseX = null;
      state.lastMouseY = null;
      resetMobileTouchInputs();

      state.isZoomed = false;
      state.currentFov = BASE_FOV;
      camera.fov = BASE_FOV;
      camera.updateProjectionMatrix();
      scopeOverlay.classList.add('hidden');
      crosshair.classList.remove('hidden');

      state.stageKills = 0;
      state.stageSpawned = 0;
      state.spawnTimer = 0.8;
      state.bossSpawned = false;
      state.bossDefeated = false;
      state.stageClearPending = false;
      state.clearDelay = 0;
      state.combo = 1;
      state.comboTimer = 0;
      state.shotsFired = 0;
      state.shotsHit = 0;
      state.critHits = 0;
      if (!keepScore) {
        state.score = 0;
        state.totalKills = 0;
      }

      bossHud.classList.add('hidden');
      killFeed.innerHTML = '';

      // Show HUD & Hide Title immediately
      titleScreen.classList.add('hidden');
      pauseScreen.classList.add('hidden');
      clearScreen.classList.add('hidden');
      gameoverScreen.classList.add('hidden');
      hud.classList.remove('hidden');
      visorOverlay.classList.remove('hidden');
      if (state.isMobileMode) {
        if (lockHint) lockHint.classList.add('hidden');
        if (mobileControls) mobileControls.classList.remove('hidden');
      } else {
        if (lockHint) lockHint.classList.remove('hidden');
        if (mobileControls) mobileControls.classList.add('hidden');
      }

      // Spawn fixed white red-cross medkits & plasma ammo supply stations across the alien forest!
      enemyMgr.spawnStageSupplies();

      // Spawn initial vanguard wave of alien robots
      const initialCount = Math.min(3, state.stageCfg.maxAlive);
      for (let i = 0; i < initialCount; i++) {
        spawnWeightedEnemy();
      }

      // Start stage's original composed BGM!
      window.SoundEngine.startBgm(state.stageCfg.bgm);
      const trackName = window.SoundEngine.getTrackName(state.stageCfg.bgm);
      hudBgmName.textContent = trackName;

      // Battlefield start shout!
      setTimeout(() => {
        if (state.mode === 'playing') {
          window.SoundEngine.speakBattleVoice(
            stageId === 3 ? 'start_final' : 'start_attack',
            true
          );
        }
      }, 450);

      showStageBanner(
        `STAGE ${stageId} / 3`,
        state.stageCfg.name,
        state.stageCfg.desc,
        `♪ BGM: ${trackName}`
      );

      state.mode = 'playing';
      updateWeaponHud();
      updateObjectiveHud();
      if (state.isMobileMode) {
        tryMobileLandscapeFullscreen();
      } else {
        requestPointerLockSafe();
      }
    } catch (err) {
      showTitleError('출격 초기화 중 오류가 발생했습니다: ' + (err && err.message ? err.message : err));
      titleScreen.classList.remove('hidden');
      hud.classList.add('hidden');
      state.mode = 'title';
    }
  }

  function spawnWeightedEnemy() {
    const w = state.stageCfg.enemyWeights;
    const r = Math.random();
    let acc = 0;
    let chosen = 'scout';
    const types = Object.keys(w);
    for (let i = 0; i < types.length; i++) {
      acc += w[types[i]];
      if (r <= acc) {
        chosen = types[i];
        break;
      }
    }
    enemyMgr.spawnEnemy(chosen, state.playerPos);
    state.stageSpawned++;
  }

  function spawnStage3Boss() {
    state.bossSpawned = true;
    const forwardX = -Math.sin(state.yaw);
    const forwardZ = -Math.cos(state.yaw);
    const bx = Math.max(-55, Math.min(55, state.playerPos.x + forwardX * 42));
    const bz = Math.max(-55, Math.min(55, state.playerPos.z + forwardZ * 42));

    enemyMgr.spawnEnemy('boss', state.playerPos, { x: bx, z: bz });
    bossHud.classList.remove('hidden');
    showStageBanner(
      '⚠ WARNING: BOSS DETECTED',
      'OMEGA-X TITAN 출현!',
      '가슴의 발광 코어를 망원 줌(우클릭)으로 정밀 타격하십시오!',
      '♪ BGM: Omega Core Showdown'
    );
    addKillFeed('⚠ 보스 [오메가 타이탄]이 외계 숲에 강하했습니다!', 'boss');
    window.SoundEngine.playExplosion(1.6);
    window.SoundEngine.speakBattleVoice('boss_spawn', true);
  }

  function showStageBanner(sub, title, desc, bgm) {
    stageBannerSub.textContent = sub;
    stageBannerTitle.textContent = title;
    stageBannerDesc.textContent = desc;
    stageBannerBgm.textContent = bgm;

    stageBanner.classList.add('hidden');
    void stageBanner.offsetWidth; // restart CSS animation
    stageBanner.classList.remove('hidden');

    if (state.bannerTimer) clearTimeout(state.bannerTimer);
    state.bannerTimer = setTimeout(() => {
      stageBanner.classList.add('hidden');
    }, 3650);
  }

  function handleStageClear() {
    state.mode = 'clear';
    setZoom(false, true);
    exitPointerLockSafe();
    window.SoundEngine.playVictoryFanfare();

    const acc = state.shotsFired > 0 ? Math.round((state.shotsHit / state.shotsFired) * 100) : 0;
    document.getElementById('stat-kills').textContent = state.stageKills + (state.bossDefeated ? 1 : 0);
    document.getElementById('stat-crits').textContent = state.critHits;
    document.getElementById('stat-acc').textContent = `${acc}%`;
    document.getElementById('stat-score').textContent = state.score.toLocaleString();

    if (state.currentStage < 3) {
      document.getElementById('clear-badge').textContent = `STAGE ${state.currentStage} CLEARED`;
      document.getElementById('clear-title').textContent = `${state.stageCfg.name} 정화 완료!`;
      document.getElementById('clear-desc').textContent =
        `외계 로봇 병력을 성공적으로 제압했습니다. STAGE ${state.currentStage + 1} 구역으로 진입하십시오.`;
      btnNextStage.textContent = `STAGE ${state.currentStage + 1} 출격하기 →`;
    } else {
      const rank = state.score >= 5500 ? 'S' : state.score >= 3800 ? 'A' : state.score >= 2400 ? 'B' : 'C';
      document.getElementById('clear-badge').textContent = `ALL 3 STAGES COMPLETE — RANK ${rank}`;
      document.getElementById('clear-title').textContent = '외계 숲 해방 작전 대성공!';
      document.getElementById('clear-desc').textContent =
        '최종 보스 [오메가 타이탄]을 격파하고 외계 행성 자일로스의 평화를 되찾았습니다!';
      btnNextStage.textContent = 'STAGE 1부터 다시 도전하기';
    }

    hud.classList.add('hidden');
    crosshair.classList.add('hidden');
    visorOverlay.classList.add('hidden');
    if (lockHint) lockHint.classList.add('hidden');
    if (mobileControls) mobileControls.classList.add('hidden');
    resetMobileTouchInputs();
    clearScreen.classList.remove('hidden');
  }

  function handleGameOver() {
    state.mode = 'gameover';
    setZoom(false, true);
    exitPointerLockSafe();

    document.getElementById('go-stage').textContent = `STAGE ${state.currentStage}`;
    document.getElementById('go-kills').textContent = state.totalKills;
    document.getElementById('go-score').textContent = state.score.toLocaleString();

    hud.classList.add('hidden');
    crosshair.classList.add('hidden');
    visorOverlay.classList.add('hidden');
    if (lockHint) lockHint.classList.add('hidden');
    if (mobileControls) mobileControls.classList.add('hidden');
    resetMobileTouchInputs();
    gameoverScreen.classList.remove('hidden');
  }

  // ==================== POINTER LOCK & INPUT ====================
  function requestPointerLockSafe() {
    try {
      if (document.pointerLockElement !== renderer.domElement && renderer.domElement.requestPointerLock) {
        const res = renderer.domElement.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch (e) {
      // Ignore browser pointer lock rejection
    }
  }

  function exitPointerLockSafe() {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch (e) {
      // Ignore
    }
  }

  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === renderer.domElement;
    if (locked) {
      state.isPointerLocked = true;
      if (lockHint) lockHint.classList.add('hidden');
    } else {
      const wasLocked = state.isPointerLocked;
      state.isPointerLocked = false;
      if (wasLocked && state.mode === 'playing') {
        state.mode = 'paused';
        state.mouseDownLeft = false;
        setZoom(false, true);
        if (lockHint) lockHint.classList.add('hidden');
        pauseScreen.classList.remove('hidden');
      }
    }
  });

  // Mouse Look (Up/Down/Left/Right) — works with Pointer Lock AND seamless free-move fallback
  document.addEventListener('mousemove', (e) => {
    if (state.mode !== 'playing' || state.isMobileMode) return;

    // Scale sensitivity smoothly with telescopic zoom level for ultra-accurate sniping!
    const zoomScale = state.currentFov / BASE_FOV;
    const sens = 0.0021 * state.sensitivity * zoomScale;

    let dx = 0;
    let dy = 0;
    if (document.pointerLockElement === renderer.domElement) {
      dx = e.movementX || 0;
      dy = e.movementY || 0;
    } else {
      // Fallback smooth cursor-delta aiming if browser/webview blocks Pointer Lock
      if (state.lastMouseX !== null) {
        dx = e.clientX - state.lastMouseX;
        dy = e.clientY - state.lastMouseY;
      }
      state.lastMouseX = e.clientX;
      state.lastMouseY = e.clientY;
    }

    state.yaw -= dx * sens;
    state.pitch -= dy * sens;
    const maxPitch = Math.PI * 0.455;
    state.pitch = Math.max(-maxPitch, Math.min(maxPitch, state.pitch));
  });

  // Prevent context menu (Right Click) & browser middle-click auto-scroll!
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('auxclick', (e) => {
    if (e.button === 1) e.preventDefault();
  });

  // Mouse Buttons: Left (Fire), Middle (Weapon Select), Right (Telescopic Zoom Lens)
  window.addEventListener('mousedown', (e) => {
    if (state.mode !== 'playing' || state.isMobileMode) return;

    // Re-lock pointer if somehow unlocked during playing
    if (document.pointerLockElement !== renderer.domElement) {
      requestPointerLockSafe();
    }

    if (e.button === 0) {
      // Left Click: Fire!
      state.mouseDownLeft = true;
      attemptFire();
    } else if (e.button === 1) {
      // Middle Mouse Button: Weapon Selection!
      e.preventDefault();
      if (weaponSys.cycleWeapon(1)) {
        updateWeaponHud();
        updateScopeTelemetryLabels();
      }
    } else if (e.button === 2) {
      // Right Click: Telescopic Zoom Lens (hybrid tap-toggle / hold)
      e.preventDefault();
      state.zoomPressedAt = performance.now();
      state.zoomWasActiveOnPress = state.isZoomed;
      if (!state.isZoomed) {
        setZoom(true);
      } else {
        setZoom(false);
      }
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
      state.mouseDownLeft = false;
    } else if (e.button === 2 && state.mode === 'playing') {
      const heldMs = performance.now() - state.zoomPressedAt;
      // If user held RMB (> 230ms) from unzoomed state, release exits zoom (classic ADS hold feel!)
      if (!state.zoomWasActiveOnPress && heldMs > 230 && state.isZoomed) {
        setZoom(false);
      }
    }
  });

  // Mouse Wheel Scroll: Also switches weapons smoothly!
  window.addEventListener(
    'wheel',
    (e) => {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      const dir = e.deltaY > 0 ? 1 : -1;
      if (weaponSys.cycleWeapon(dir)) {
        updateWeaponHud();
        updateScopeTelemetryLabels();
      }
    },
    { passive: false }
  );

  // Keyboard (WASD + Space + Shift + R + M + ESC + 1..4)
  window.addEventListener('keydown', (e) => {
    state.keys[e.code] = true;
    state.shiftHeld = !!e.shiftKey || !!state.keys.ShiftLeft || !!state.keys.ShiftRight;

    if (e.code === 'KeyM') {
      const muted = window.SoundEngine.toggleMute();
      hudBgmName.textContent = muted
        ? '음소거됨 (M)'
        : window.SoundEngine.getTrackName(state.stageCfg ? state.stageCfg.bgm : 'stage1');
      return;
    }

    if (e.code === 'KeyV') {
      const enabled = window.SoundEngine.toggleVoice();
      syncVoiceToggleUI(enabled);
      if (state.mode === 'playing') {
        addKillFeed(enabled ? '🎙 전장 보이스 나레이션: ON' : '🔇 전장 보이스 나레이션: OFF (음악 전용)', '');
      }
      return;
    }

    if (state.mode === 'title' && e.code === 'Enter') {
      startStage(state.selectedStartStage, false);
      return;
    }

    if (e.code === 'Escape' && state.mode === 'playing' && !state.isPointerLocked) {
      state.mode = 'paused';
      state.mouseDownLeft = false;
      setZoom(false, true);
      if (lockHint) lockHint.classList.add('hidden');
      pauseScreen.classList.remove('hidden');
      return;
    }

    if (state.mode !== 'playing') return;

    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      state.jumpBufferTimer = 0.16;
    } else if (e.code === 'KeyR') {
      weaponSys.startReload();
    } else if (e.code === 'Digit1') {
      if (weaponSys.selectWeapon(0)) { updateWeaponHud(); updateScopeTelemetryLabels(); }
    } else if (e.code === 'Digit2') {
      if (weaponSys.selectWeapon(1)) { updateWeaponHud(); updateScopeTelemetryLabels(); }
    } else if (e.code === 'Digit3') {
      if (weaponSys.selectWeapon(2)) { updateWeaponHud(); updateScopeTelemetryLabels(); }
    } else if (e.code === 'Digit4') {
      if (weaponSys.selectWeapon(3)) { updateWeaponHud(); updateScopeTelemetryLabels(); }
    }
  });

  window.addEventListener('keyup', (e) => {
    state.keys[e.code] = false;
    state.shiftHeld = !!e.shiftKey && (!!state.keys.ShiftLeft || !!state.keys.ShiftRight);
  });
  window.addEventListener('blur', () => {
    state.keys = {}; state.shiftHeld = false; state.mouseDownLeft = false;
    resetMobileTouchInputs();
    if (state.mode === 'playing') {
      state.mode = 'paused'; setZoom(false, true); exitPointerLockSafe();
      if (mobileControls) mobileControls.classList.add('hidden');
      pauseScreen.classList.remove('hidden');
    }
  });

  function setZoom(enabled, silent) {
    if (state.isZoomed === enabled) return;
    state.isZoomed = enabled;
    if (mBtnZoom) mBtnZoom.classList.toggle('active', enabled);

    if (enabled) {
      scopeOverlay.classList.remove('hidden');
      crosshair.classList.add('hidden');
      updateScopeTelemetryLabels();
    } else {
      scopeOverlay.classList.add('hidden');
      if (state.mode === 'playing') crosshair.classList.remove('hidden');
    }

    if (!silent) {
      window.SoundEngine.playZoom(enabled);
    }
  }

  function updateScopeTelemetryLabels() {
    const w = weaponSys.current;
    scopeZoomVal.textContent = w.zoomLabel;
    scopeModeVal.textContent = w.zoomMode;
  }

  // ==================== FIRING & COMBAT ====================
  function attemptFire() {
    if (!weaponSys.canFire()) return;

    const w = weaponSys.current;
    weaponSys.consumeShot();
    state.shotsFired++;
    state.crosshairSpreadTimer = 0.14;
    state.screenShake = Math.min(0.22, state.screenShake + w.recoilPitch * 1.4);

    // Subtle upward camera kick
    state.pitch = Math.min(Math.PI * 0.455, state.pitch + w.recoilPitch * (state.isZoomed ? 0.5 : 1.0));

    const forwardDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const muzzlePos = state.isZoomed
      ? camera.position.clone().addScaledVector(forwardDir, 0.55).add(new THREE.Vector3(0, -0.12, 0))
      : weaponSys.getMuzzleWorldPos();

    // Burst fiery sparks right out of the gun muzzle!
    if (!state.isZoomed) {
      weaponSys.spawnMuzzleSparks(muzzlePos, forwardDir, w);
    }

    if (w.projectile) {
      // Nova Plasma Launcher — explosive energy sphere
      weaponSys.spawnNovaProjectile(muzzlePos, forwardDir, w);
      updateWeaponHud();
      return;
    }

    // Hitscan laser / railgun / ion shotgun pellets
    const spread = state.isZoomed ? w.zoomSpread : w.spread;
    const enemyMeshes = enemyMgr.getShootableMeshes();
    const allTargets = enemyMeshes.concat(world.shootables);

    let anyHit = false;
    let anyCrit = false;

    for (let p = 0; p < w.pellets; p++) {
      const sx = (Math.random() - 0.5) * spread * 2;
      const sy = (Math.random() - 0.5) * spread * 2;

      raycaster.setFromCamera(new THREE.Vector2(sx, sy), camera);
      raycaster.far = w.range;

      const hits = raycaster.intersectObjects(allTargets, false);
      let endPoint;

      if (hits.length > 0) {
        const hit = hits[0];
        endPoint = hit.point;
        const ud = hit.object.userData;
        const hitEnemy = ud && ud.enemyId ? enemyMgr.getEnemyById(ud.enemyId) : null;

        if (hitEnemy && !hitEnemy.dead) {
          anyHit = true;
          const isCrit = !!ud.isCrit;
          if (isCrit) anyCrit = true;

          const dmg = w.damage * (isCrit ? w.critMult : 1.0);
          applyEnemyHit(hitEnemy, dmg, isCrit, hit.point);
        } else {
          // Impact spark burst on alien tree / crystal / ground
          enemyMgr.spawnSparks(hit.point, w.beamColor, 7);
        }
      } else {
        endPoint = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, w.range);
      }

      const thickness = w.id === 'railgun' ? 0.068 : w.id === 'shotgun' ? 0.024 : 0.032;
      const beamLife = w.id === 'railgun' ? 0.28 : 0.13;
      weaponSys.spawnBeam(muzzlePos, endPoint, w.beamColor, thickness, beamLife, w.coreColor);
    }

    if (anyHit) {
      state.shotsHit++;
      if (anyCrit) state.critHits++;
      triggerHitmarker(anyCrit);
      window.SoundEngine.playHit(anyCrit);
    }

    updateWeaponHud();
  }

  function applyEnemyHit(enemy, dmg, isCrit, hitPoint) {
    const res = enemyMgr.damageEnemy(enemy, dmg, isCrit, hitPoint);
    if (res.actualDamage > 0) {
      spawnFloatingText(hitPoint, isCrit ? `CRIT ${res.actualDamage}!` : `${res.actualDamage}`, isCrit ? 'crit' : '');
    }

    if (res.killed) {
      onEnemyKilled(enemy, isCrit);
    }
  }

  function onEnemyKilled(enemy, wasCrit) {
    state.totalKills++;
    state.combo = Math.min(8, state.combo + 1);
    state.comboTimer = 4.5;

    const bonus = Math.round(enemy.score * (1 + (state.combo - 1) * 0.25) * (wasCrit ? 1.25 : 1));
    state.score += bonus;

    if (enemy.isBoss) {
      state.bossDefeated = true;
      bossHud.classList.add('hidden');
      addKillFeed(`★ 보스 [${enemy.name}] 파괴 완료! +${bonus}`, 'boss');
      window.SoundEngine.speakBattleVoice('stage_clear', true);
      if (!state.stageClearPending) {
        state.stageClearPending = true;
        state.clearDelay = 2.6;
      }
    } else {
      state.stageKills++;
      addKillFeed(
        `${wasCrit ? '◎ 코어 치명타! ' : ''}${enemy.name} 파괴 (+${bonus})`,
        wasCrit ? 'crit' : ''
      );

      // Space Marine villainous battlefield cheers when playing well!
      if (state.combo >= 3 || enemy.type === 'heavy') {
        window.SoundEngine.speakBattleVoice(
          pickLine(['strongest_1', 'strongest_2']),
          true
        );
      } else if (wasCrit) {
        window.SoundEngine.speakBattleVoice(
          pickLine(['nice_crit', 'nice_1', 'strongest_1']),
          false
        );
      } else if (state.combo === 2 || Math.random() < 0.45) {
        window.SoundEngine.speakBattleVoice(
          pickLine(['nice_1', 'start_attack', 'strongest_1']),
          false
        );
      }

      // Check stage completion or Stage 3 Boss trigger
      if (state.stageKills >= state.stageCfg.targetKills) {
        if (state.stageCfg.hasBoss && !state.bossSpawned) {
          spawnStage3Boss();
        } else if (!state.stageCfg.hasBoss && !state.stageClearPending) {
          state.stageClearPending = true;
          window.SoundEngine.speakBattleVoice('stage_clear', true);
          state.clearDelay = 2.4;
        }
      }
    }

    updateObjectiveHud();
  }

  function updateNovaProjectiles(dt) {
    for (let i = weaponSys.projectiles.length - 1; i >= 0; i--) {
      const pr = weaponSys.projectiles[i];
      pr.life -= dt;
      const step = pr.vel.clone().multiplyScalar(dt);
      pr.mesh.position.add(step);
      pr.mesh.rotation.y += dt * 8;

      let exploded = pr.life <= 0;

      // Ground collision
      const gy = world.getTerrainHeight(pr.mesh.position.x, pr.mesh.position.z);
      if (pr.mesh.position.y <= gy + 0.2) exploded = true;

      // Enemy direct hit check
      if (!exploded) {
        for (let e = 0; e < enemyMgr.enemies.length; e++) {
          const en = enemyMgr.enemies[e];
          if (en.dead) continue;
          const center = en.root.position.clone();
          center.y += en.isBoss ? 4.2 : en.flying ? 0 : 1.7;
          if (pr.mesh.position.distanceTo(center) < en.radius + 0.9) {
            exploded = true;
            break;
          }
        }
      }

      if (exploded) {
        const boomPos = pr.mesh.position.clone();
        enemyMgr.spawnExplosion(boomPos, pr.color, 1.85);
        window.SoundEngine.playExplosion(1.35);

        // Splash damage to all alien robots in blast radius!
        let hitAny = false;
        for (let e = enemyMgr.enemies.length - 1; e >= 0; e--) {
          const en = enemyMgr.enemies[e];
          if (en.dead) continue;
          const center = en.root.position.clone();
          center.y += en.isBoss ? 4.2 : en.flying ? 0 : 1.7;
          const d = boomPos.distanceTo(center);
          if (d <= pr.splashRadius + en.radius) {
            hitAny = true;
            const falloff = Math.max(0.35, 1 - d / (pr.splashRadius + en.radius + 1));
            applyEnemyHit(en, pr.damage * falloff, false, center);
          }
        }
        if (hitAny) {
          state.shotsHit++;
          triggerHitmarker(false);
        }

        scene.remove(pr.mesh);
        weaponSys.projectiles.splice(i, 1);
      }
    }
  }

  function onPlayerDamaged(amount) {
    if (state.mode !== 'playing' || state.stageClearPending) return;

    state.shieldRegenDelay = 3.6;
    state.screenShake = Math.min(0.35, state.screenShake + 0.14);

    let remaining = amount;
    let shieldBroke = false;

    if (state.shield > 0) {
      const absorbed = Math.min(state.shield, remaining);
      state.shield -= absorbed;
      remaining -= absorbed;
      if (state.shield <= 0 && absorbed > 0) {
        shieldBroke = true;
        flashOverlay(shieldBreakFlash, 0.9);
      }
    }

    if (remaining > 0) {
      state.hp = Math.max(0, state.hp - remaining);
      flashOverlay(damageFlash, 0.85);
    } else {
      flashOverlay(shieldBreakFlash, 0.38);
    }

    window.SoundEngine.playPlayerHit(shieldBroke);

    if (state.hp <= 0) {
      handleGameOver();
    }
  }

  function onPickupCollected(kind) {
    window.SoundEngine.playPickup();
    if (kind === 'heal') {
      state.hp = Math.min(state.maxHp, state.hp + 35);
      state.shield = Math.min(state.maxShield, state.shield + 40);
      flashOverlay(healFlash, 0.75);
      addKillFeed('+ 구급 에너지 팩 획득 (장갑 +35 / 실드 +40)', '');
      window.SoundEngine.speakBattleVoice('pickup_heal', false);
    } else {
      weaponSys.refillAmmo();
      flashOverlay(healFlash, 0.5);
      addKillFeed('+ 플라즈마 탄약 상자 획득 (전 무기 탄창 100% 충전)', '');
      window.SoundEngine.speakBattleVoice('pickup_ammo', false);
      updateWeaponHud();
    }
  }

  // ==================== PLAYER PHYSICS ====================
  function updatePlayer(dt) {
    const forward = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
    const right = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));

    const move = new THREE.Vector3();
    if (state.keys.KeyW || state.keys.ArrowUp) move.add(forward);
    if (state.keys.KeyS || state.keys.ArrowDown) move.sub(forward);
    if (state.keys.KeyD || state.keys.ArrowRight) move.add(right);
    if (state.keys.KeyA || state.keys.ArrowLeft) move.sub(right);

    // Blend analog mobile virtual joystick movement (supports partial tilt speed!)
    if (Math.abs(state.touchMoveX) > 0.04 || Math.abs(state.touchMoveY) > 0.04) {
      move.addScaledVector(forward, -state.touchMoveY);
      move.addScaledVector(right, state.touchMoveX);
    }

    const moveMag = Math.min(1, move.length());
    const isMoving = moveMag > 0.03;
    const shiftPressed = !!(
      state.keys.ShiftLeft ||
      state.keys.ShiftRight ||
      state.shiftHeld ||
      state.touchJoySprint ||
      state.touchSprintToggle
    );
    if (shiftPressed && isMoving && state.isZoomed) {
      setZoom(false, true);
    }
    const wantsSprint = shiftPressed && isMoving && !state.isZoomed;
    let isSprinting = false;

    if (wantsSprint && state.stamina > 2) {
      isSprinting = true;
      state.stamina = Math.max(0, state.stamina - dt * 16);
    } else {
      state.stamina = Math.min(100, state.stamina + dt * 28);
    }

    const speed = state.isZoomed ? 5.6 : isSprinting ? 18.8 : 9.4;

    if (isMoving) {
      move.normalize().multiplyScalar(speed * moveMag * dt);
      state.playerPos.x += move.x;
      state.playerPos.z += move.z;
    }

    // Arena circular boundary
    const distFromCenter = Math.hypot(state.playerPos.x, state.playerPos.z);
    const maxR = world.arenaRadius - 3;
    if (distFromCenter > maxR) {
      state.playerPos.x = (state.playerPos.x / distFromCenter) * maxR;
      state.playerPos.z = (state.playerPos.z / distFromCenter) * maxR;
    }

    // Smooth obstacle collision sliding (alien trees, obelisks, crystals)
    const playerRadius = 0.9;
    for (let i = 0; i < world.colliders.length; i++) {
      const c = world.colliders[i];
      const dx = state.playerPos.x - c.x;
      const dz = state.playerPos.z - c.z;
      const minD = playerRadius + c.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.00001) {
        const d = Math.sqrt(dSq);
        state.playerPos.x = c.x + (dx / d) * minD;
        state.playerPos.z = c.z + (dz / d) * minD;
      }
    }

    // Jump buffer + Coyote time so Spacebar jump is ultra-responsive on uneven forest hills!
    if (state.onGround) {
      state.coyoteTimer = 0.14;
    } else {
      state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
    }
    if (state.jumpBufferTimer > 0) {
      state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
      if (state.coyoteTimer > 0) {
        state.playerVelY = 12.8;
        state.onGround = false;
        state.coyoteTimer = 0;
        state.jumpBufferTimer = 0;
        window.SoundEngine.playJump();
      }
    }

    // Gravity & terrain height following
    state.playerVelY -= 25.5 * dt;
    state.playerPos.y += state.playerVelY * dt;
    const groundY = world.getTerrainHeight(state.playerPos.x, state.playerPos.z) + state.eyeHeight;
    if (state.playerPos.y <= groundY) {
      state.playerPos.y = groundY;
      state.playerVelY = 0;
      state.onGround = true;
    } else if (state.onGround && state.playerVelY <= 0 && state.playerPos.y - groundY < 0.45) {
      // Smoothly hug downhill slopes without losing grounded state
      state.playerPos.y = groundY;
      state.playerVelY = 0;
      state.onGround = true;
    } else {
      state.onGround = false;
    }

    // Energy Shield Regeneration
    if (state.shieldRegenDelay > 0) {
      state.shieldRegenDelay -= dt;
    } else if (state.shield < state.maxShield) {
      state.shield = Math.min(state.maxShield, state.shield + dt * 16);
    }

    // Smooth Telescopic Zoom & Sprint Speed-Boost FOV Interpolation
    const targetFov = state.isZoomed ? weaponSys.current.zoomFov : isSprinting ? BASE_FOV + 10 : BASE_FOV;
    state.currentFov += (targetFov - state.currentFov) * Math.min(1, dt * 15);
    if (Math.abs(camera.fov - state.currentFov) > 0.04) {
      camera.fov = state.currentFov;
      camera.updateProjectionMatrix();
    }

    // Apply Camera Transform + Subtle Recoil Shake
    state.screenShake = Math.max(0, state.screenShake - dt * 1.4);
    const shakeX = (Math.random() - 0.5) * state.screenShake * 0.16;
    const shakeY = (Math.random() - 0.5) * state.screenShake * 0.16;

    camera.position.set(
      state.playerPos.x + shakeX,
      state.playerPos.y + shakeY,
      state.playerPos.z
    );
    camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ');

    return { isMoving, isSprinting };
  }

  // ==================== HUD, TELESCOPIC RANGEFINDER & RADAR ====================
  function updateWeaponHud() {
    const w = weaponSys.current;
    hudWeaponName.textContent = w.name;
    hudAmmoCur.textContent = w.ammo;
    hudAmmoMax.textContent = w.magSize;

    weaponSlots.forEach((el, idx) => {
      el.classList.toggle('active', idx === weaponSys.currentIndex);
    });
  }

  function updateObjectiveHud() {
    hudStageNum.textContent = `STAGE ${state.currentStage} / 3`;
    hudStageName.textContent = state.stageCfg.name;
    hudScore.textContent = state.score.toLocaleString();
    hudCombo.textContent = `x${state.combo}`;

    if (state.bossSpawned && !state.bossDefeated) {
      hudObjectiveText.textContent = '최종 목표: 보스 [오메가 타이탄] 격파!';
    } else {
      const done = Math.min(state.stageKills, state.stageCfg.targetKills);
      hudObjectiveText.textContent = `외계 로봇 파괴: ${done} / ${state.stageCfg.targetKills}`;
    }
  }

  function updateDynamicHud(dt) {
    // Vitals
    hudShieldBar.style.width = `${(state.shield / state.maxShield) * 100}%`;
    hudShieldVal.textContent = Math.ceil(state.shield);

    const hpPct = (state.hp / state.maxHp) * 100;
    hudHpBar.style.width = `${hpPct}%`;
    hudHpBar.classList.toggle('low', hpPct < 32);
    hudHpVal.textContent = Math.ceil(state.hp);

    hudStaminaBar.style.width = `${state.stamina}%`;

    // Reload bar
    if (weaponSys.isReloading) {
      reloadBarWrap.classList.remove('hidden');
      const pct = 1 - weaponSys.reloadTimer / weaponSys.current.reloadTime;
      reloadBarFill.style.width = `${Math.max(0, Math.min(100, pct * 100))}%`;
    } else {
      reloadBarWrap.classList.add('hidden');
      hudAmmoCur.textContent = weaponSys.current.ammo;
    }

    // Boss HP Bar
    const boss = enemyMgr.getBoss();
    if (boss) {
      bossHud.classList.remove('hidden');
      bossHpFill.style.width = `${(boss.hp / boss.maxHp) * 100}%`;
      bossShieldFill.style.width = `${(boss.shield / boss.maxShield) * 100}%`;
      bossStatusText.textContent =
        boss.shield > 0
          ? `에너지 실드 활성 (${Math.ceil(boss.shield)}) — 집중 사격으로 실드를 파괴하세요!`
          : '실드 파괴됨! 가슴 중앙 발광 코어를 망원 줌으로 저격하세요!';
    }

    // Combo decay
    if (state.combo > 1) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 1;
        hudCombo.textContent = 'x1';
      }
    }

    // Crosshair & hitmarker timers
    if (state.crosshairSpreadTimer > 0) {
      state.crosshairSpreadTimer -= dt;
      crosshair.classList.add('spread');
    } else {
      crosshair.classList.remove('spread');
    }

    if (state.hitmarkerTimer > 0) {
      state.hitmarkerTimer -= dt;
      if (state.hitmarkerTimer <= 0) hitmarker.classList.add('hidden');
    }

    // Live Telescopic Zoom Lens Rangefinder & Target Scanner!
    if (state.isZoomed) {
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      raycaster.far = 240;
      const targets = enemyMgr.getShootableMeshes().concat(world.shootables);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hit = hits[0];
        scopeRangeVal.textContent = `${hit.distance.toFixed(1)} m`;
        const ud = hit.object.userData;
        const scannedEnemy = ud && ud.enemyId ? enemyMgr.getEnemyById(ud.enemyId) : null;
        if (scannedEnemy && !scannedEnemy.dead) {
          scopeTargetVal.textContent = ud.isCrit ? `${scannedEnemy.name} [약점!]` : scannedEnemy.name;
          scopeTargetVal.classList.add('locked');
        } else {
          scopeTargetVal.textContent = 'TERRAIN';
          scopeTargetVal.classList.remove('locked');
        }
      } else {
        scopeRangeVal.textContent = '--- m';
        scopeTargetVal.textContent = 'SCANNING';
        scopeTargetVal.classList.remove('locked');
      }
    }
  }

  function renderRadar() {
    const w = radarCanvas.width;
    const h = radarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = w / 2 - 4;
    const range = 62; // radar world radius

    radarCtx.clearRect(0, 0, w, h);

    // Grid rings
    radarCtx.strokeStyle = 'rgba(56, 242, 255, 0.2)';
    radarCtx.lineWidth = 1;
    [0.33, 0.66, 1].forEach((f) => {
      radarCtx.beginPath();
      radarCtx.arc(cx, cy, r * f, 0, Math.PI * 2);
      radarCtx.stroke();
    });

    // Player FOV cone (pointing UP on radar)
    radarCtx.fillStyle = 'rgba(56, 242, 255, 0.14)';
    radarCtx.beginPath();
    radarCtx.moveTo(cx, cy);
    radarCtx.arc(cx, cy, r, -Math.PI * 0.72, -Math.PI * 0.28);
    radarCtx.closePath();
    radarCtx.fill();

    // Rotate world deltas so player facing is always UP
    const cosY = Math.cos(state.yaw);
    const sinY = Math.sin(state.yaw);

    const plot = (wx, wz, color, size) => {
      const dx = wx - state.playerPos.x;
      const dz = wz - state.playerPos.z;
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;

      let px = (rx / range) * r;
      let py = (rz / range) * r;
      const d = Math.hypot(px, py);
      if (d > r - 3) {
        px = (px / d) * (r - 3);
        py = (py / d) * (r - 3);
      }
      radarCtx.fillStyle = color;
      radarCtx.beginPath();
      radarCtx.arc(cx + px, cy + py, size, 0, Math.PI * 2);
      radarCtx.fill();
    };

    // Nearby alien trees/obstacles
    for (let i = 0; i < world.colliders.length; i++) {
      const c = world.colliders[i];
      if (Math.hypot(c.x - state.playerPos.x, c.z - state.playerPos.z) < range) {
        plot(c.x, c.z, 'rgba(52, 245, 168, 0.28)', 1.8);
      }
    }

    // Supply Pickups (White + Red cross dot for Medkit, Cyan/Gold dot for Ammo Crate)
    for (let i = 0; i < enemyMgr.pickups.length; i++) {
      const pk = enemyMgr.pickups[i];
      if (pk.kind === 'heal') {
        plot(pk.root.position.x, pk.root.position.z, '#ffffff', 4.0);
        plot(pk.root.position.x, pk.root.position.z, '#ff1e3c', 2.0);
      } else {
        plot(pk.root.position.x, pk.root.position.z, '#ffb703', 3.6);
        plot(pk.root.position.x, pk.root.position.z, '#38f2ff', 1.8);
      }
    }

    // Alien Robots & Boss
    for (let i = 0; i < enemyMgr.enemies.length; i++) {
      const e = enemyMgr.enemies[i];
      if (e.dead) continue;
      plot(e.root.position.x, e.root.position.z, e.isBoss ? '#ffde59' : '#ff3b5c', e.isBoss ? 5.5 : 3.5);
    }

    // Center player dot
    radarCtx.fillStyle = '#ffffff';
    radarCtx.beginPath();
    radarCtx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    radarCtx.fill();
  }

  function triggerHitmarker(isCrit) {
    hitmarker.classList.remove('hidden');
    hitmarker.classList.toggle('crit', !!isCrit);
    state.hitmarkerTimer = 0.13;
  }

  function flashOverlay(el, alpha) {
    el.style.opacity = alpha;
    setTimeout(() => {
      el.style.opacity = 0;
    }, 130);
  }

  function addKillFeed(text, cls) {
    const item = document.createElement('div');
    item.className = `kill-item ${cls || ''}`;
    item.textContent = text;
    killFeed.prepend(item);
    while (killFeed.children.length > 4) {
      killFeed.removeChild(killFeed.lastChild);
    }
    setTimeout(() => {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 4000);
  }

  function spawnFloatingText(worldPos, label, cls) {
    const proj = worldPos.clone().project(camera);
    if (proj.z > 1) return;
    const x = (proj.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-proj.y * 0.5 + 0.5) * window.innerHeight;

    const el = document.createElement('div');
    el.className = `float-dmg ${cls || ''}`;
    el.textContent = label;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    floatingTexts.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 750);
  }

  // Unlock & start Title BGM smoothly on first user interaction on the Title screen
  let titleAudioUnlocked = false;
  function tryUnlockTitleBgm() {
    if (titleAudioUnlocked || state.mode !== 'title') return;
    titleAudioUnlocked = true;
    window.SoundEngine.startBgm('title');
    titleBgmStatus.textContent = `♪ 재생 중: ${window.SoundEngine.getTrackName('title')} (출격 시 스테이지 전용 곡으로 자동 전환)`;
  }
  titleScreen.addEventListener('pointerdown', (e) => {
    if (e.target === btnStartGame || e.target === btnPreviewBgm || e.target === btnToggleVoice) return;
    tryUnlockTitleBgm();
  });

  // Voice Narration ON/OFF Toggle (Title Screen, Pause Menu, 'V' key + localStorage)
  function syncVoiceToggleUI(enabled) {
    try {
      localStorage.setItem('xeno_voice_enabled', enabled ? '1' : '0');
    } catch (e) {}
    if (!enabled && voiceComms) {
      voiceComms.classList.add('hidden');
    }
    if (btnToggleVoice) {
      btnToggleVoice.textContent = enabled ? '🎙 보이스 나레이션: ON' : '🔇 보이스 나레이션: OFF';
      btnToggleVoice.classList.toggle('active', enabled);
      btnToggleVoice.classList.toggle('off', !enabled);
    }
    if (btnPauseToggleVoice) {
      btnPauseToggleVoice.textContent = enabled ? '🎙 ON' : '🔇 OFF';
      btnPauseToggleVoice.classList.toggle('active', enabled);
      btnPauseToggleVoice.classList.toggle('off', !enabled);
    }
  }

  (function initVoiceSetting() {
    let saved = true;
    try {
      const v = localStorage.getItem('xeno_voice_enabled');
      if (v === '0') saved = false;
    } catch (e) {}
    window.SoundEngine.setVoiceEnabled(saved);
    syncVoiceToggleUI(saved);
  })();

  if (btnToggleVoice) {
    btnToggleVoice.addEventListener('click', () => {
      const enabled = window.SoundEngine.toggleVoice();
      syncVoiceToggleUI(enabled);
    });
  }
  if (btnPauseToggleVoice) {
    btnPauseToggleVoice.addEventListener('click', () => {
      const enabled = window.SoundEngine.toggleVoice();
      syncVoiceToggleUI(enabled);
    });
  }

  // ==================== UI EVENT WIRING ====================
  stagePickBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      stagePickBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.selectedStartStage = Number(btn.dataset.stage) || 1;
      // Live preview the selected Alien Forest stage behind the title menu!
      world.buildStage(state.selectedStartStage);
    });
  });

  btnStartGame.addEventListener('click', () => {
    startStage(state.selectedStartStage, false);
  });

  btnPreviewBgm.addEventListener('click', () => {
    const key = `stage${state.selectedStartStage}`;
    window.SoundEngine.startBgm(key);
    titleBgmStatus.textContent = `♪ 재생 중: ${window.SoundEngine.getTrackName(key)}`;
  });

  btnResume.addEventListener('click', () => {
    pauseScreen.classList.add('hidden');
    state.mode = 'playing';
    if (state.isMobileMode) {
      if (mobileControls) mobileControls.classList.remove('hidden');
      tryMobileLandscapeFullscreen();
    } else {
      requestPointerLockSafe();
    }
  });

  btnRestartStage.addEventListener('click', () => {
    startStage(state.currentStage, false);
  });

  function returnToTitle() {
    state.mode = 'title';
    setZoom(false, true);
    exitPointerLockSafe();
    resetMobileTouchInputs();
    enemyMgr.clear();
    weaponSys.clearProjectiles();
    hud.classList.add('hidden');
    crosshair.classList.add('hidden');
    visorOverlay.classList.add('hidden');
    if (lockHint) lockHint.classList.add('hidden');
    if (mobileControls) mobileControls.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    clearScreen.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
    titleScreen.classList.remove('hidden');
    window.SoundEngine.startBgm('title');
  }

  btnBackTitle.addEventListener('click', returnToTitle);
  btnClearTitle.addEventListener('click', returnToTitle);
  btnGoTitle.addEventListener('click', returnToTitle);

  btnNextStage.addEventListener('click', () => {
    if (state.currentStage < 3) {
      startStage(state.currentStage + 1, true);
    } else {
      startStage(1, false);
    }
  });

  btnRetryStage.addEventListener('click', () => {
    startStage(state.currentStage, false);
  });

  // Pause menu sliders
  optSensitivity.addEventListener('input', () => {
    state.sensitivity = parseFloat(optSensitivity.value);
    optSensVal.textContent = state.sensitivity.toFixed(1);
  });
  optBgmVol.addEventListener('input', () => {
    const v = parseFloat(optBgmVol.value);
    window.SoundEngine.setBgmVolume(v);
    optBgmVal.textContent = `${Math.round(v * 100)}%`;
  });
  optSfxVol.addEventListener('input', () => {
    const v = parseFloat(optSfxVol.value);
    window.SoundEngine.setSfxVolume(v);
    optSfxVal.textContent = `${Math.round(v * 100)}%`;
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    presentation.resize(window.innerWidth, window.innerHeight);
    updateOrientationPrompt();
  });
  window.addEventListener('orientationchange', () => {
    setTimeout(updateOrientationPrompt, 120);
  });

  // ==================== MOBILE LANDSCAPE MULTI-TOUCH CONTROLS ====================
  let joyTouchId = null;
  let joyOriginX = 0;
  let joyOriginY = 0;
  const JOY_MAX_RADIUS = 44;

  let aimTouchId = null;
  let aimLastX = 0;
  let aimLastY = 0;

  let fireTouchId = null;
  let fireLastX = 0;
  let fireLastY = 0;

  function isLikelyMobileDevice() {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const touchCapable = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
    const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    return !!(coarse || (touchCapable && (mobileUA || Math.min(window.innerWidth, window.innerHeight) <= 920)));
  }

  function updateOrientationPrompt() {
    if (!rotatePrompt) return;
    const isPortrait = window.innerHeight > window.innerWidth;
    if (state.isMobileMode && isPortrait) {
      rotatePrompt.classList.remove('hidden');
    } else {
      rotatePrompt.classList.add('hidden');
    }
  }

  function enableMobileMode() {
    if (state.isMobileMode) {
      updateOrientationPrompt();
      return;
    }
    state.isMobileMode = true;
    document.body.classList.add('mobile-mode');
    if (scopeHintText) {
      scopeHintText.textContent = '우측 [🎯 줌] 버튼으로 해제 · [🔥 발사]로 정밀 사격';
    }
    // Cap pixel ratio slightly on mobile GPUs for silky-smooth 60fps landscape action
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    if (state.mode === 'playing') {
      if (lockHint) lockHint.classList.add('hidden');
      if (mobileControls) mobileControls.classList.remove('hidden');
    }
    updateOrientationPrompt();
  }

  function tryMobileLandscapeFullscreen() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement) {
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) {
          const p = req.call(el);
          if (p && typeof p.then === 'function') {
            p.then(() => {
              if (screen.orientation && typeof screen.orientation.lock === 'function') {
                screen.orientation.lock('landscape').catch(() => {});
              }
            }).catch(() => {});
          }
        }
      } else if (screen.orientation && typeof screen.orientation.lock === 'function') {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (e) {
      // iOS Safari & some browsers ignore fullscreen/orientation lock gracefully
    }
  }

  function resetMobileTouchInputs() {
    joyTouchId = null;
    aimTouchId = null;
    fireTouchId = null;
    state.touchMoveX = 0;
    state.touchMoveY = 0;
    state.touchJoySprint = false;
    state.touchSprintToggle = false;
    state.mouseDownLeft = false;
    if (touchJoyKnob) touchJoyKnob.style.transform = 'translate(0px, 0px)';
    if (touchJoyBase) touchJoyBase.classList.remove('sprinting');
    if (mBtnFire) mBtnFire.classList.remove('pressed');
    if (mBtnSprint) mBtnSprint.classList.remove('active');
    if (mBtnZoom) mBtnZoom.classList.toggle('active', state.isZoomed);
  }

  function applyTouchAimDelta(dx, dy) {
    const zoomScale = state.currentFov / BASE_FOV;
    const sens = 0.0046 * state.sensitivity * zoomScale;
    state.yaw -= dx * sens;
    state.pitch -= dy * sens;
    const maxPitch = Math.PI * 0.455;
    state.pitch = Math.max(-maxPitch, Math.min(maxPitch, state.pitch));
  }

  function findTouchById(touchList, id) {
    for (let i = 0; i < touchList.length; i++) {
      if (touchList[i].identifier === id) return touchList[i];
    }
    return null;
  }

  function updateJoystickFromPoint(clientX, clientY) {
    let dx = clientX - joyOriginX;
    let dy = clientY - joyOriginY;
    const dist = Math.hypot(dx, dy);
    if (dist > JOY_MAX_RADIUS) {
      dx = (dx / dist) * JOY_MAX_RADIUS;
      dy = (dy / dist) * JOY_MAX_RADIUS;
    }
    state.touchMoveX = dx / JOY_MAX_RADIUS;
    state.touchMoveY = dy / JOY_MAX_RADIUS;
    // Auto-sprint when pushing the virtual thumbstick strongly forward!
    state.touchJoySprint = state.touchMoveY < -0.82;
    if (touchJoyKnob) {
      touchJoyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    }
    if (touchJoyBase) {
      touchJoyBase.classList.toggle('sprinting', state.touchJoySprint || state.touchSprintToggle);
    }
  }

  // Auto-detect mobile/tablet immediately + on first touch anywhere
  if (isLikelyMobileDevice()) {
    enableMobileMode();
  }
  window.addEventListener('touchstart', () => {
    if (!state.isMobileMode) enableMobileMode();
  }, { passive: true, once: true });

  // 1) Left Virtual Analog Joystick
  if (touchJoyZone && touchJoyBase) {
    touchJoyZone.addEventListener('touchstart', (e) => {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      if (joyTouchId !== null) return;
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      const rect = touchJoyBase.getBoundingClientRect();
      joyOriginX = rect.left + rect.width * 0.5;
      joyOriginY = rect.top + rect.height * 0.5;
      updateJoystickFromPoint(t.clientX, t.clientY);
    }, { passive: false });

    touchJoyZone.addEventListener('touchmove', (e) => {
      if (joyTouchId === null) return;
      const t = findTouchById(e.changedTouches, joyTouchId);
      if (!t) return;
      e.preventDefault();
      updateJoystickFromPoint(t.clientX, t.clientY);
    }, { passive: false });

    const endJoystick = (e) => {
      if (joyTouchId === null) return;
      const t = findTouchById(e.changedTouches, joyTouchId);
      if (!t) return;
      e.preventDefault();
      joyTouchId = null;
      state.touchMoveX = 0;
      state.touchMoveY = 0;
      state.touchJoySprint = false;
      if (touchJoyKnob) touchJoyKnob.style.transform = 'translate(0px, 0px)';
      if (touchJoyBase) touchJoyBase.classList.toggle('sprinting', state.touchSprintToggle);
    };
    touchJoyZone.addEventListener('touchend', endJoystick, { passive: false });
    touchJoyZone.addEventListener('touchcancel', endJoystick, { passive: false });
  }

  // 2) Right-Half 360° Touch Aim Pad
  if (touchAimZone) {
    touchAimZone.addEventListener('touchstart', (e) => {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      if (aimTouchId !== null) return;
      const t = e.changedTouches[0];
      aimTouchId = t.identifier;
      aimLastX = t.clientX;
      aimLastY = t.clientY;
    }, { passive: false });

    touchAimZone.addEventListener('touchmove', (e) => {
      if (aimTouchId === null || state.mode !== 'playing') return;
      const t = findTouchById(e.changedTouches, aimTouchId);
      if (!t) return;
      e.preventDefault();
      applyTouchAimDelta(t.clientX - aimLastX, t.clientY - aimLastY);
      aimLastX = t.clientX;
      aimLastY = t.clientY;
    }, { passive: false });

    const endAim = (e) => {
      if (aimTouchId === null) return;
      const t = findTouchById(e.changedTouches, aimTouchId);
      if (!t) return;
      e.preventDefault();
      aimTouchId = null;
    };
    touchAimZone.addEventListener('touchend', endAim, { passive: false });
    touchAimZone.addEventListener('touchcancel', endAim, { passive: false });
  }

  // 3) Fire Button (supports hold auto-fire AND simultaneous drag-aim!)
  if (mBtnFire) {
    mBtnFire.addEventListener('touchstart', (e) => {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      e.stopPropagation();
      const t = e.changedTouches[0];
      fireTouchId = t.identifier;
      fireLastX = t.clientX;
      fireLastY = t.clientY;
      state.mouseDownLeft = true;
      mBtnFire.classList.add('pressed');
      attemptFire();
    }, { passive: false });

    mBtnFire.addEventListener('touchmove', (e) => {
      if (fireTouchId === null || state.mode !== 'playing') return;
      const t = findTouchById(e.changedTouches, fireTouchId);
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      applyTouchAimDelta(t.clientX - fireLastX, t.clientY - fireLastY);
      fireLastX = t.clientX;
      fireLastY = t.clientY;
    }, { passive: false });

    const endFire = (e) => {
      if (fireTouchId === null) return;
      const t = findTouchById(e.changedTouches, fireTouchId);
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      fireTouchId = null;
      state.mouseDownLeft = false;
      mBtnFire.classList.remove('pressed');
    };
    mBtnFire.addEventListener('touchend', endFire, { passive: false });
    mBtnFire.addEventListener('touchcancel', endFire, { passive: false });
  }

  // 4) Action Buttons: Zoom, Jump, Reload, Sprint Toggle, Weapon Cycle, Pause
  if (mBtnZoom) {
    mBtnZoom.addEventListener('touchstart', (e) => {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      e.stopPropagation();
      setZoom(!state.isZoomed);
    }, { passive: false });
  }

  if (mBtnJump) {
    mBtnJump.addEventListener('touchstart', (e) => {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      e.stopPropagation();
      state.jumpBufferTimer = 0.16;
    }, { passive: false });
  }

  if (mBtnReload) {
    mBtnReload.addEventListener('touchstart', (e) => {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      e.stopPropagation();
      weaponSys.startReload();
    }, { passive: false });
  }

  if (mBtnSprint) {
    mBtnSprint.addEventListener('touchstart', (e) => {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      e.stopPropagation();
      state.touchSprintToggle = !state.touchSprintToggle;
      mBtnSprint.classList.toggle('active', state.touchSprintToggle);
      if (touchJoyBase) {
        touchJoyBase.classList.toggle('sprinting', state.touchJoySprint || state.touchSprintToggle);
      }
    }, { passive: false });
  }

  if (mBtnWeapon) {
    mBtnWeapon.addEventListener('touchstart', (e) => {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      e.stopPropagation();
      if (weaponSys.cycleWeapon(1)) {
        updateWeaponHud();
        updateScopeTelemetryLabels();
      }
    }, { passive: false });
  }

  if (mBtnPause) {
    const triggerMobilePause = (e) => {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      e.stopPropagation();
      state.mode = 'paused';
      resetMobileTouchInputs();
      setZoom(false, true);
      if (mobileControls) mobileControls.classList.add('hidden');
      pauseScreen.classList.remove('hidden');
    };
    mBtnPause.addEventListener('touchstart', triggerMobilePause, { passive: false });
    mBtnPause.addEventListener('click', triggerMobilePause);
  }

  // 5) Direct tap on bottom weapon slots (1~4) in mobile landscape mode
  weaponSlots.forEach((slotEl) => {
    slotEl.addEventListener('touchstart', (e) => {
      if (state.mode !== 'playing') return;
      e.preventDefault();
      e.stopPropagation();
      const idx = Number(slotEl.dataset.index);
      if (!Number.isNaN(idx) && weaponSys.selectWeapon(idx)) {
        updateWeaponHud();
        updateScopeTelemetryLabels();
      }
    }, { passive: false });
  });

  // ==================== MAIN ANIMATION LOOP ====================
  let lastTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const elapsed = now * 0.001;

    world.update(dt, elapsed);

    if (state.mode === 'title') {
      // Cinematic slow drone orbit over the Alien Forest on the title screen
      const orbitR = 32;
      const cx = Math.cos(elapsed * 0.14) * orbitR;
      const cz = Math.sin(elapsed * 0.14) * orbitR;
      const cy = world.getTerrainHeight(cx, cz) + 9.5;
      camera.position.set(cx, cy, cz);
      camera.lookAt(0, 4.5, 0);
      weaponSys.holder.visible = false;
      presentation.render();
      return;
    }

    if (state.mode === 'playing') {
      const { isMoving, isSprinting } = updatePlayer(dt);

      // Continuous auto-fire while holding Left Mouse Button (Plasma Pulse Rifle)
      if (state.mouseDownLeft && weaponSys.current.auto) {
        attemptFire();
      }

      weaponSys.update(dt, isMoving, isSprinting, state.isZoomed);
      updateNovaProjectiles(dt);

      // Wave reinforcement spawning
      const aliveNonBoss = enemyMgr.enemies.filter((e) => !e.dead && !e.isBoss).length;
      if (
        state.stageKills < state.stageCfg.targetKills &&
        state.stageSpawned < state.stageCfg.targetKills &&
        aliveNonBoss < state.stageCfg.maxAlive
      ) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnWeightedEnemy();
          state.spawnTimer = state.currentStage === 1 ? 2.4 : state.currentStage === 2 ? 1.9 : 1.65;
        }
      } else if (state.bossSpawned && !state.bossDefeated && aliveNonBoss < 2) {
        // Boss periodically summons support drones during final showdown
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          enemyMgr.spawnEnemy(Math.random() < 0.5 ? 'scout' : 'hover', state.playerPos);
          state.spawnTimer = 7.5;
        }
      }

      enemyMgr.update(
        dt,
        elapsed,
        state.playerPos,
        camera,
        onPlayerDamaged,
        onPickupCollected
      );

      updateDynamicHud(dt);
      renderRadar();
      if(state.stageClearPending){state.clearDelay-=dt;if(state.clearDelay<=0)handleStageClear();}
    }

    presentation.render();
  }

  requestAnimationFrame(animate);
  }

  window.XenoForestBoot = function () {
    window.XenoAssets.ready.then(bootGame).catch(error => {
      const box=document.getElementById('title-error-box');
      box.textContent='3D 모델을 불러오지 못했습니다. 게임 시작.cmd로 실행해 주세요. '+error.message;
      box.classList.remove('hidden');
    });
  };
  if (typeof window.THREE !== 'undefined') {
    window.XenoForestBoot();
  }
})();
