/* ============================================================================
   XENO FOREST: VANGUARD — Original Composed Sci-Fi Soundtrack & SFX Engine
   Pure Web Audio API multi-track look-ahead sequencer + procedural synth SFX
   ============================================================================ */

(function () {
  'use strict';

  // Convert MIDI note number to frequency in Hz
  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Original musical compositions (16th-note step patterns, 64 steps = 4 bars, 128 steps = 8 bars)
  const TRACKS = {
    title: {
      name: 'Orbit Over Xylos (Title)',
      bpm: 94,
      steps: 64,
      // Chords change every 16 steps (1 bar): Dm9 -> Bbmaj7 -> Gm9 -> A7sus4
      chords: [
        [50, 57, 60, 64, 65], // Dm9
        [46, 53, 57, 60, 62], // Bbmaj7
        [43, 50, 53, 57, 58], // Gm9
        [45, 52, 55, 57, 62], // A7sus4
      ],
      bass: [
        38,0,0,0, 38,0,0,0, 45,0,0,0, 38,0,41,0,
        34,0,0,0, 34,0,0,0, 41,0,0,0, 34,0,38,0,
        31,0,0,0, 31,0,0,0, 38,0,0,0, 31,0,34,0,
        33,0,0,0, 33,0,0,0, 40,0,0,0, 43,0,40,0,
      ],
      arp: [
        62,65,69,72, 74,72,69,65, 62,65,69,76, 74,72,69,65,
        58,62,65,69, 70,69,65,62, 58,62,65,74, 72,69,65,62,
        55,58,62,65, 67,65,62,58, 55,58,62,70, 69,65,62,58,
        57,62,64,67, 69,67,64,62, 57,61,64,69, 73,69,64,61,
      ],
      lead: [
        0,0,0,0, 74,0,0,0, 76,0,77,0, 74,0,0,0,
        0,0,0,0, 70,0,0,0, 72,0,74,0, 69,0,0,0,
        0,0,0,0, 67,0,0,0, 69,0,70,0, 74,0,0,0,
        73,0,0,0, 0,0,69,0, 76,0,0,0, 73,0,0,0,
      ],
      drums: {
        kick:  [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
        snare: [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
        hat:   [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
      },
      style: 'ambient',
    },

    stage1: {
      name: 'Bioluminescent Patrol',
      bpm: 116,
      steps: 128, // 8 bars (A section + B heroic lift)
      chords: [
        [50, 57, 60, 65], // Dm7
        [48, 55, 60, 64], // C
        [46, 53, 58, 62], // Bb
        [45, 52, 57, 61], // A
        [50, 57, 62, 65], // Dm
        [53, 60, 65, 69], // F
        [43, 50, 55, 58], // Gm
        [45, 52, 57, 64], // A7
      ],
      bass: [
        // Bar 1-4 (A)
        38,0,38,50, 0,38,50,0, 38,0,38,50, 0,41,45,0,
        36,0,36,48, 0,36,48,0, 36,0,36,48, 0,40,43,0,
        34,0,34,46, 0,34,46,0, 34,0,34,46, 0,38,41,0,
        33,0,33,45, 0,33,45,0, 33,0,40,0,  45,0,43,0,
        // Bar 5-8 (B)
        38,0,50,38, 0,38,50,0, 38,0,50,38, 0,45,48,0,
        41,0,53,41, 0,41,53,0, 41,0,53,41, 0,45,48,0,
        31,0,43,31, 0,31,43,0, 31,0,43,31, 0,34,38,0,
        33,0,45,33, 33,0,45,0, 33,33,45,0, 43,0,40,0,
      ],
      arp: [
        62,65,69,74, 69,65,62,69, 62,65,69,72, 69,65,62,65,
        60,64,67,72, 67,64,60,67, 60,64,67,71, 67,64,60,64,
        58,62,65,70, 65,62,58,65, 58,62,65,69, 65,62,58,62,
        57,61,64,69, 64,61,57,64, 57,61,64,67, 69,64,61,57,

        62,65,69,74, 77,74,69,65, 62,65,69,74, 76,74,69,65,
        65,69,72,77, 72,69,65,72, 65,69,72,76, 72,69,65,69,
        55,58,62,67, 70,67,62,58, 55,58,62,67, 69,67,62,58,
        57,61,64,69, 73,69,64,61, 64,69,73,76, 73,69,64,61,
      ],
      lead: [
        // Mysterious alien-forest heroic motif
        74,0,0,77, 0,0,76,0, 74,0,72,0, 69,0,0,0,
        72,0,0,76, 0,0,74,0, 72,0,67,0, 0,0,0,0,
        70,0,0,74, 0,0,72,0, 70,0,69,0, 65,0,0,0,
        69,0,0,0,  73,0,0,0, 76,0,73,0, 69,0,0,0,

        74,0,77,0, 81,0,0,79, 77,0,74,0, 76,0,0,0,
        77,0,81,0, 84,0,0,81, 79,0,77,0, 76,0,0,0,
        79,0,0,77, 74,0,70,0, 74,0,77,0, 79,0,0,0,
        81,0,0,0,  79,0,76,0, 73,0,69,0, 73,0,0,0,
      ],
      drums: {
        kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
        snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
        hat:   [1,0,1,1, 1,0,1,0, 1,0,1,1, 1,0,1,1],
      },
      style: 'forest',
    },

    stage2: {
      name: 'Crimson Ambush',
      bpm: 128,
      steps: 128, // F# Minor intense synthwave action
      chords: [
        [54, 57, 61, 66], // F#m
        [50, 54, 57, 62], // D
        [52, 56, 59, 64], // E
        [49, 53, 56, 61], // C#
        [54, 57, 61, 64], // F#m7
        [47, 50, 54, 59], // Bm
        [50, 54, 57, 61], // Dmaj7
        [49, 53, 56, 61], // C#7
      ],
      bass: [
        42,42,54,42, 42,54,42,42, 42,42,54,42, 45,42,49,42,
        38,38,50,38, 38,50,38,38, 38,38,50,38, 42,38,45,38,
        40,40,52,40, 40,52,40,40, 40,40,52,40, 44,40,47,40,
        37,37,49,37, 37,49,37,40, 42,0,44,0,  49,0,47,0,

        42,42,54,42, 42,54,42,54, 42,42,54,42, 47,0,45,0,
        35,35,47,35, 35,47,35,47, 35,35,47,35, 42,0,38,0,
        38,38,50,38, 38,50,38,50, 38,38,50,38, 45,0,42,0,
        37,37,49,37, 37,37,49,37, 49,49,53,0, 56,0,49,0,
      ],
      arp: [
        66,69,73,69, 66,69,73,78, 66,69,73,69, 76,73,69,66,
        62,66,69,66, 62,66,69,74, 62,66,69,66, 73,69,66,62,
        64,68,71,68, 64,68,71,76, 64,68,71,68, 74,71,68,64,
        61,65,68,65, 61,65,68,73, 68,65,61,68, 73,68,65,61,

        66,73,69,78, 73,69,66,73, 66,73,76,78, 76,73,69,66,
        59,66,62,71, 66,62,59,66, 59,62,66,71, 74,71,66,62,
        62,66,69,74, 69,66,62,69, 62,66,69,73, 74,73,69,66,
        61,65,68,73, 77,73,68,65, 68,73,77,80, 77,73,68,65,
      ],
      lead: [
        78,0,78,0, 81,0,78,0, 76,0,73,0, 78,0,0,0,
        74,0,0,73, 71,0,69,0, 74,0,73,0, 69,0,0,0,
        76,0,76,0, 79,0,76,0, 74,0,71,0, 76,0,0,0,
        73,0,0,0,  77,0,80,0, 85,0,80,0, 77,0,0,0,

        81,0,0,78, 85,0,0,81, 83,0,81,0, 78,0,0,0,
        74,0,78,0, 83,0,0,81, 78,0,74,0, 71,0,0,0,
        74,0,78,0, 81,0,85,0, 83,0,81,0, 78,0,74,0,
        80,0,0,77, 73,0,77,0, 80,0,85,0, 80,0,0,0,
      ],
      drums: {
        kick:  [1,0,0,1, 1,0,0,0, 1,0,1,0, 1,0,0,1],
        snare: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,1,0],
        hat:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
      },
      style: 'action',
    },

    stage3: {
      name: 'Omega Core Showdown',
      bpm: 138,
      steps: 128, // E Phrygian / Minor epic boss anthem
      chords: [
        [52, 59, 64, 67], // Em
        [53, 60, 65, 69], // F (Phrygian tension!)
        [52, 59, 64, 67], // Em
        [50, 57, 62, 65], // Dm
        [48, 55, 60, 64], // C
        [50, 57, 62, 66], // D
        [52, 59, 64, 67], // Em
        [47, 54, 59, 63], // B7
      ],
      bass: [
        40,40,40,52, 40,40,52,40, 40,40,40,52, 40,43,47,40,
        41,41,41,53, 41,41,53,41, 41,41,41,53, 41,45,48,41,
        40,40,40,52, 40,40,52,40, 40,40,40,52, 40,47,43,40,
        38,38,38,50, 38,38,50,38, 38,38,45,38, 47,0,43,0,

        36,36,48,36, 36,48,36,48, 36,36,48,36, 43,0,40,0,
        38,38,50,38, 38,50,38,50, 38,38,50,38, 45,0,42,0,
        40,40,52,40, 40,52,40,52, 40,40,52,40, 47,0,50,0,
        35,35,47,35, 35,47,35,47, 47,47,51,0, 54,0,47,0,
      ],
      arp: [
        64,67,71,76, 71,67,64,71, 64,67,71,77, 76,71,67,64,
        65,69,72,77, 72,69,65,72, 65,69,72,76, 77,72,69,65,
        64,67,71,76, 79,76,71,67, 64,67,71,76, 71,67,64,71,
        62,65,69,74, 69,65,62,69, 62,65,69,72, 74,69,65,62,

        60,64,67,72, 76,72,67,64, 60,64,67,72, 79,76,72,67,
        62,66,69,74, 78,74,69,66, 62,66,69,74, 81,78,74,69,
        64,67,71,76, 79,76,71,67, 64,71,76,79, 83,79,76,71,
        59,63,66,71, 75,71,66,63, 66,71,75,78, 83,78,75,71,
      ],
      lead: [
        76,0,0,77, 76,0,71,0, 76,0,79,0, 77,0,76,0,
        77,0,0,81, 77,0,72,0, 77,0,76,0, 72,0,0,0,
        76,0,79,0, 83,0,79,0, 76,0,71,0, 74,0,0,0,
        74,0,77,0, 81,0,77,0, 76,0,74,0, 71,0,0,0,

        84,0,0,83, 79,0,76,0, 79,0,84,0, 83,0,79,0,
        86,0,0,84, 81,0,78,0, 81,0,86,0, 84,0,81,0,
        88,0,0,86, 83,0,79,0, 83,0,86,0, 88,0,0,0,
        87,0,0,83, 78,0,83,0, 87,0,91,0, 87,0,0,0,
      ],
      drums: {
        kick:  [1,0,1,0, 1,0,0,1, 1,0,1,0, 1,1,0,1],
        snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,1],
        hat:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
      },
      style: 'boss',
    },
  };

  // External Suno MP3 soundtrack mapping (zero-404 instant playback + synth fallback)
  const MP3_TRACKS = {
    stage1: { file: 'audio/Crimson Ambush.mp3', label: 'Crimson Ambush (Suno)' },
    stage2: { file: 'audio/Crimson Ambush.mp3', label: 'Crimson Ambush (Suno)' },
    stage3: { file: 'audio/Omega Core Showdown.mp3', label: 'Omega Core Showdown (Suno)' },
  };

  // Studio-mastered deep villainous Korean male battlefield voice clips (audio/voices/*.mp3)
  const VOICE_CLIPS = {
    start_attack: {
      file: 'audio/voices/start_attack.mp3',
      text: '하하... 총 공격이다!!',
    },
    start_final: {
      file: 'audio/voices/start_final.mp3',
      text: '크하하하! 전군 돌격! 총 공격이다!!',
    },
    boss_spawn: {
      file: 'audio/voices/boss_spawn.mp3',
      text: '오메가 타이탄? 하! 고철로 만들어주마! 총 공격이다!!',
    },
    strongest_1: {
      file: 'audio/voices/strongest_1.mp3',
      text: '크하하하! 아주 좋아~! 나는 우주 최강이다!!',
    },
    strongest_2: {
      file: 'audio/voices/strongest_2.mp3',
      text: '하하하! 덤벼라 고철 덩어리들아! 나는 우주 최강이다!!',
    },
    nice_1: {
      file: 'audio/voices/nice_1.mp3',
      text: '흐흥... 나이스!!',
    },
    nice_crit: {
      file: 'audio/voices/nice_crit.mp3',
      text: '하하! 나이스! 정중앙 명중이다!!',
    },
    pickup_heal: {
      file: 'audio/voices/pickup_heal.mp3',
      text: '좋아... 에너지 충전 완료! 이제 끝장내주마!',
    },
    pickup_ammo: {
      file: 'audio/voices/pickup_ammo.mp3',
      text: '탄약 완충! 다 쓸어버려주지! 총 공격이다!!',
    },
    stage_clear: {
      file: 'audio/voices/stage_clear.mp3',
      text: '크하하하! 아주 좋아~! 역시 나는 우주 최강이다!!',
    },
  };

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.bgmGain = null;
      this.sfxGain = null;
      this.delayNode = null;
      this.delayFeedback = null;
      this.noiseBuffer = null;

      this.bgmVolume = 0.7;
      this.sfxVolume = 0.85;
      this.muted = false;

      this.currentTrackKey = null;
      this.currentTrackLabel = '';
      this.isPlayingBgm = false;
      this.stepIndex = 0;
      this.nextNoteTime = 0;
      this.schedulerTimer = null;

      // HTMLAudioElement player for Suno MP3 soundtracks
      this.mp3Audio = null;
      this.mp3FadeTimer = null;
      this.mp3RequestId = 0;
      this.usingMp3 = false;

      // Battlefield Space Soldier Male Voice Comms (Studio MP3 + Radio Squelch + BGM Ducking)
      this.voiceEnabled = true;
      this.bgmDuckFactor = 1.0;
      this.voiceLastTime = 0;
      this.activeVoiceAudio = null;
      this.voiceRestoreTimer = null;
      this.onVoiceLineCallback = null;
    }

    setVoiceEnabled(enabled) {
      this.voiceEnabled = !!enabled;
      if (!this.voiceEnabled) {
        this.stopVoice();
      }
      return this.voiceEnabled;
    }

    toggleVoice() {
      return this.setVoiceEnabled(!this.voiceEnabled);
    }

    stopVoice() {
      if (this.voiceRestoreTimer) {
        clearTimeout(this.voiceRestoreTimer);
        this.voiceRestoreTimer = null;
      }
      if (this.activeVoiceAudio) {
        try {
          this.activeVoiceAudio.pause();
          this.activeVoiceAudio.currentTime = 0;
        } catch (e) {}
        this.activeVoiceAudio = null;
      }
      this.bgmDuckFactor = 1.0;
      this._applyBgmVolumeNow();
    }

    setVoiceCallback(cb) {
      this.onVoiceLineCallback = cb;
    }

    _applyBgmVolumeNow() {
      const duck = this.bgmDuckFactor;
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.setTargetAtTime(
          this.muted ? 0 : this.bgmVolume * 0.52 * duck,
          this.ctx.currentTime,
          0.05
        );
      }
      if (this.mp3Audio) {
        this.mp3Audio.volume = Math.max(0, Math.min(1, this.muted ? 0 : this.bgmVolume * 0.72 * duck));
      }
    }

    init() {
      try {
        if (this.ctx) {
          if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
          return;
        }
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;

        this.ctx = new AudioCtx();

        // Master compressor to keep explosions + synth BGM punchy without clipping
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -10;
        compressor.knee.value = 18;
        compressor.ratio.value = 6;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.16;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.9;

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.muted ? 0 : this.bgmVolume * 0.52;

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.muted ? 0 : this.sfxVolume * 0.75;

        // Space Stereo Delay bus for lush sci-fi atmosphere
        this.delayNode = this.ctx.createDelay(1.0);
        this.delayNode.delayTime.value = 0.28;
        this.delayFeedback = this.ctx.createGain();
        this.delayFeedback.gain.value = 0.34;
        const delayFilter = this.ctx.createBiquadFilter();
        delayFilter.type = 'lowpass';
        delayFilter.frequency.value = 2600;

        this.delayNode.connect(delayFilter);
        delayFilter.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delayNode);
        delayFilter.connect(this.bgmGain);

        this.bgmGain.connect(compressor);
        this.sfxGain.connect(compressor);
        compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        // Pre-generate 2 seconds of white noise for percussion & explosions
        const sampleRate = this.ctx.sampleRate;
        const length = sampleRate * 2;
        this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      } catch (err) {
        this.ctx = null;
      }
    }

    setBgmVolume(val) {
      this.bgmVolume = Math.max(0, Math.min(1, val));
      this._applyBgmVolumeNow();
    }

    setSfxVolume(val) {
      this.sfxVolume = Math.max(0, Math.min(1, val));
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(
          this.muted ? 0 : this.sfxVolume * 0.75,
          this.ctx.currentTime,
          0.04
        );
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      this.setBgmVolume(this.bgmVolume);
      this.setSfxVolume(this.sfxVolume);
      return this.muted;
    }

    getTrackName(key) {
      if (key === this.currentTrackKey && this.currentTrackLabel) {
        return this.currentTrackLabel;
      }
      if (key === 'stage1' || key === 'stage2') return 'Crimson Ambush (Suno)';
      if (key === 'stage3') return 'Omega Core Showdown (Suno)';
      return TRACKS[key] ? TRACKS[key].name : '';
    }

    // ==================== BGM ENGINE (SUNO MP3 + SYNTH FALLBACK) ====================
    startBgm(trackKey) {
      try {
        this.init();
        if (!TRACKS[trackKey]) trackKey = 'stage1';

        if (this.currentTrackKey === trackKey && this.isPlayingBgm) {
          return;
        }

        this.stopBgm();
        this.currentTrackKey = trackKey;
        this.isPlayingBgm = true;
        this.mp3RequestId++;
        const reqId = this.mp3RequestId;

        const mp3Entry = MP3_TRACKS[trackKey];
        if (mp3Entry && typeof Audio !== 'undefined') {
          this._playMp3Track(trackKey, mp3Entry, reqId);
        } else {
          this._startSynthBgm(trackKey);
        }
      } catch (err) {
        // Ignore audio errors so gameplay is never interrupted
      }
    }

    _playMp3Track(trackKey, entry, reqId) {
      const audio = new Audio(encodeURI(entry.file));
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;

      this.mp3Audio = audio;
      this.usingMp3 = true;
      this.currentTrackLabel = entry.label;

      let failed = false;
      const fallbackToSynth = () => {
        if (failed || reqId !== this.mp3RequestId || !this.isPlayingBgm) return;
        failed = true;
        if (this.mp3Audio === audio) {
          this.mp3Audio = null;
        }
        this.usingMp3 = false;
        this._startSynthBgm(trackKey);
      };

      audio.onerror = fallbackToSynth;

      // Call play() synchronously inside user gesture so Chrome/Edge never blocks playback!
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(() => {
          if (!failed && reqId === this.mp3RequestId && this.mp3Audio === audio) {
            this._fadeInMp3(audio);
          }
        }).catch(fallbackToSynth);
      } else {
        this._fadeInMp3(audio);
      }
    }

    _fadeInMp3(audio) {
      if (this.mp3FadeTimer) {
        clearInterval(this.mp3FadeTimer);
        this.mp3FadeTimer = null;
      }
      const steps = 16;
      let step = 0;
      this.mp3FadeTimer = setInterval(() => {
        if (!this.mp3Audio || this.mp3Audio !== audio || !this.isPlayingBgm) {
          clearInterval(this.mp3FadeTimer);
          this.mp3FadeTimer = null;
          return;
        }
        step++;
        const target = this.muted ? 0 : this.bgmVolume * 0.72 * this.bgmDuckFactor;
        audio.volume = Math.min(1, target * (step / steps));
        if (step >= steps) {
          clearInterval(this.mp3FadeTimer);
          this.mp3FadeTimer = null;
        }
      }, 38);
    }

    _startSynthBgm(trackKey) {
      if (!this.ctx || !this.delayNode) return;
      this.usingMp3 = false;
      this.currentTrackLabel = TRACKS[trackKey] ? TRACKS[trackKey].name : '';
      this.stepIndex = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.06;

      // Adjust delay time to sync musically with BPM (dotted 8th note)
      const track = TRACKS[trackKey];
      const stepDur = 60 / track.bpm / 4;
      this.delayNode.delayTime.setTargetAtTime(Math.min(0.95, stepDur * 3), this.ctx.currentTime, 0.05);

      if (this.schedulerTimer) clearInterval(this.schedulerTimer);
      this.schedulerTimer = setInterval(() => this._scheduleNotes(), 25);
    }

    stopBgm() {
      this.isPlayingBgm = false;
      this.usingMp3 = false;
      this.mp3RequestId++;
      if (this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
      if (this.mp3FadeTimer) {
        clearInterval(this.mp3FadeTimer);
        this.mp3FadeTimer = null;
      }
      if (this.mp3Audio) {
        try {
          this.mp3Audio.pause();
          this.mp3Audio.currentTime = 0;
        } catch (e) {}
        this.mp3Audio = null;
      }
    }

    _scheduleNotes() {
      if (!this.isPlayingBgm || !this.ctx) return;
      const track = TRACKS[this.currentTrackKey];
      if (!track) return;

      const stepDur = 60 / track.bpm / 4; // 16th note duration
      const scheduleAheadTime = 0.14;

      while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadTime) {
        this._playStep(track, this.stepIndex, this.nextNoteTime, stepDur);
        this.nextNoteTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % track.steps;
      }
    }

    _playStep(track, step, time, stepDur) {
      // 1. Lush Sci-Fi Pad Chord on bar boundaries (every 16 steps)
      if (step % 16 === 0) {
        const chordIdx = Math.floor(step / 16) % track.chords.length;
        const chord = track.chords[chordIdx];
        this._synthPad(chord, time, stepDur * 16.2, track.style);
      }

      // 2. Synth Bassline
      const bassNote = track.bass[step % track.bass.length];
      if (bassNote > 0) {
        this._synthBass(midiToFreq(bassNote), time, stepDur * 1.45, track.style);
      }

      // 3. Arpeggiator
      const arpNote = track.arp[step % track.arp.length];
      if (arpNote > 0) {
        this._synthArp(midiToFreq(arpNote), time, stepDur * 0.9, track.style);
      }

      // 4. Expressive Lead Melody
      const leadNote = track.lead[step % track.lead.length];
      if (leadNote > 0) {
        this._synthLead(midiToFreq(leadNote), time, stepDur * 2.6, track.style);
      }

      // 5. Electronic Drums (16-step groove)
      const dStep = step % 16;
      if (track.drums.kick[dStep]) {
        this._drumKick(time, track.style === 'boss' ? 0.56 : 0.45);
      }
      if (track.drums.snare[dStep]) {
        this._drumSnare(time, track.style === 'ambient' ? 0.12 : 0.28);
      }
      if (track.drums.hat[dStep]) {
        this._drumHat(time, dStep % 4 === 2 ? 0.11 : 0.06);
      }
    }

    _synthPad(midiNotes, time, dur, style) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(style === 'boss' ? 950 : 1250, time);
      filter.frequency.linearRampToValueAtTime(style === 'ambient' ? 1850 : 1500, time + dur * 0.5);
      filter.frequency.linearRampToValueAtTime(800, time + dur);

      const gain = this.ctx.createGain();
      const peak = style === 'ambient' ? 0.13 : 0.085;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.35);
      gain.gain.setValueAtTime(peak * 0.85, time + dur - 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      filter.connect(gain);
      gain.connect(this.bgmGain);

      for (let i = 0; i < midiNotes.length; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = style === 'boss' ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(midiNotes[i]), time);
        osc.detune.setValueAtTime((i % 2 === 0 ? 1 : -1) * 7, time);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.05);
      }
    }

    _synthBass(freq, time, dur, style) {
      const osc = this.ctx.createOscillator();
      const sub = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = style === 'ambient' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq * 0.5, time);

      filter.type = 'lowpass';
      const cutoff = style === 'action' || style === 'boss' ? 980 : 640;
      filter.frequency.setValueAtTime(cutoff, time);
      filter.frequency.exponentialRampToValueAtTime(140, time + dur);
      filter.Q.value = style === 'action' ? 4.5 : 2.2;

      const vol = style === 'ambient' ? 0.2 : 0.27;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc.connect(filter);
      sub.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);

      osc.start(time);
      sub.start(time);
      osc.stop(time + dur + 0.02);
      sub.stop(time + dur + 0.02);
    }

    _synthArp(freq, time, dur, style) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = style === 'forest' ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq * 2.2, time);
      filter.Q.value = 1.6;

      const vol = style === 'ambient' ? 0.08 : 0.075;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      gain.connect(this.delayNode);

      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    _synthLead(freq, time, dur, style) {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      if (style === 'ambient' || style === 'forest') {
        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2, time);
      } else {
        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';
        osc2.detune.setValueAtTime(9, time);
        osc2.frequency.setValueAtTime(freq, time);
      }
      osc1.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(style === 'boss' ? 3200 : 2400, time);
      filter.frequency.exponentialRampToValueAtTime(900, time + dur);

      const vol = style === 'boss' ? 0.14 : 0.125;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      gain.connect(this.delayNode);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.03);
      osc2.stop(time + dur + 0.03);
    }

    _drumKick(time, vol) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, time);
      osc.frequency.exponentialRampToValueAtTime(38, time + 0.13);

      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(time);
      osc.stop(time + 0.19);
    }

    _drumSnare(time, vol) {
      if (!this.noiseBuffer) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(950, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      noise.start(time);
      noise.stop(time + 0.15);

      // Body tone
      const body = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(195, time);
      body.frequency.exponentialRampToValueAtTime(95, time + 0.07);
      bGain.gain.setValueAtTime(vol * 0.65, time);
      bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
      body.connect(bGain);
      bGain.connect(this.bgmGain);
      body.start(time);
      body.stop(time + 0.09);
    }

    _drumHat(time, vol) {
      if (!this.noiseBuffer) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(6800, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      noise.start(time);
      noise.stop(time + 0.05);
    }

    // ==================== PROCEDURAL SCI-FI SFX ====================
    playShot(weaponId) {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      if (weaponId === 'rifle') {
        // Crisp cyan plasma pulse
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(920, t);
        osc.frequency.exponentialRampToValueAtTime(190, t + 0.11);
        gain.gain.setValueAtTime(0.28, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.13);

        this._noiseBurst(t, 0.06, 2200, 0.16, 'bandpass');
      } else if (weaponId === 'railgun') {
        // Thunderous electromagnetic sniper railgun
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1850, t);
        osc.frequency.exponentialRampToValueAtTime(95, t + 0.34);
        gain.gain.setValueAtTime(0.38, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.38);

        // Deep magnetic thump
        const sub = this.ctx.createOscillator();
        const sGain = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(140, t);
        sub.frequency.exponentialRampToValueAtTime(34, t + 0.28);
        sGain.gain.setValueAtTime(0.55, t);
        sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        sub.connect(sGain);
        sGain.connect(this.sfxGain);
        sub.start(t);
        sub.stop(t + 0.32);

        this._noiseBurst(t, 0.22, 1600, 0.34, 'highpass');
      } else if (weaponId === 'shotgun') {
        // Heavy ion scatter blast
        const sub = this.ctx.createOscillator();
        const sGain = this.ctx.createGain();
        sub.type = 'triangle';
        sub.frequency.setValueAtTime(210, t);
        sub.frequency.exponentialRampToValueAtTime(42, t + 0.22);
        sGain.gain.setValueAtTime(0.55, t);
        sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        sub.connect(sGain);
        sGain.connect(this.sfxGain);
        sub.start(t);
        sub.stop(t + 0.25);

        this._noiseBurst(t, 0.24, 900, 0.48, 'lowpass');
        this._noiseBurst(t, 0.14, 2800, 0.25, 'highpass');
      } else if (weaponId === 'launcher') {
        // Nova plasma sphere cannon
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, t);
        osc.frequency.exponentialRampToValueAtTime(520, t + 0.12);
        osc.frequency.exponentialRampToValueAtTime(75, t + 0.32);
        gain.gain.setValueAtTime(0.45, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.35);

        this._noiseBurst(t, 0.18, 700, 0.28, 'bandpass');
      }
    }

    playZoom(isZoomIn) {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isZoomIn ? 420 : 880, t);
      osc.frequency.exponentialRampToValueAtTime(isZoomIn ? 940 : 400, t + 0.09);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.12);
    }

    playWeaponSwitch() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.setValueAtTime(540, t + 0.04);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.12);
    }

    playReload() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(680, t + 0.35);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.4);
    }

    playHit(isCrit) {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isCrit ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isCrit ? 1480 : 880, t);
      osc.frequency.exponentialRampToValueAtTime(isCrit ? 2200 : 520, t + 0.07);
      gain.gain.setValueAtTime(isCrit ? 0.28 : 0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.1);
    }

    playExplosion(scale) {
      this.init();
      if (!this.ctx) return;
      const s = scale || 1;
      const t = this.ctx.currentTime;

      const sub = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(115, t);
      sub.frequency.exponentialRampToValueAtTime(26, t + 0.45 * s);
      sGain.gain.setValueAtTime(Math.min(0.7, 0.48 * s), t);
      sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5 * s);
      sub.connect(sGain);
      sGain.connect(this.sfxGain);
      sub.start(t);
      sub.stop(t + 0.52 * s);

      this._noiseBurst(t, 0.48 * s, 680, Math.min(0.65, 0.42 * s), 'lowpass');
    }

    playEnemyLaser() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(640, t);
      osc.frequency.exponentialRampToValueAtTime(170, t + 0.14);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.16);
    }

    playPlayerHit(shieldBroken) {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(shieldBroken ? 320 : 150, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.22);
      gain.gain.setValueAtTime(0.32, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.26);
    }

    playPickup() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = [659, 880, 1174];
      notes.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t + idx * 0.055);
        gain.gain.setValueAtTime(0.18, t + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.14);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t + idx * 0.055);
        osc.stop(t + idx * 0.055 + 0.15);
      });
    }

    playJump() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.14);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.18);
      this._noiseBurst(t, 0.14, 1400, 0.16, 'bandpass');
    }

    playVictoryFanfare() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const melody = [
        { f: 523.25, d: 0.12, at: 0.0 },
        { f: 659.25, d: 0.12, at: 0.13 },
        { f: 783.99, d: 0.14, at: 0.26 },
        { f: 1046.5, d: 0.55, at: 0.42 },
      ];
      melody.forEach((n) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.f, t + n.at);
        gain.gain.setValueAtTime(0.24, t + n.at);
        gain.gain.exponentialRampToValueAtTime(0.001, t + n.at + n.d);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t + n.at);
        osc.stop(t + n.at + n.d + 0.03);
      });
    }

    // ==================== BATTLEFIELD SPACE MARINE VOICE COMMS ====================
    _playRadioSquelch(isStart) {
      this.init();
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      // Short military helmet radio static burst + crisp tactical comms chirp
      this._noiseBurst(t, isStart ? 0.065 : 0.045, 2400, 0.22, 'bandpass');
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(isStart ? 1180 : 760, t);
      osc.frequency.setValueAtTime(isStart ? 1560 : 520, t + 0.03);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.07);
    }

    speakBattleVoice(voiceIdOrText, priority) {
      if (!this.voiceEnabled || this.muted || !voiceIdOrText) return false;
      const now = Date.now();
      const cooldown = priority ? 1200 : 3400;
      if (now - this.voiceLastTime < cooldown) return false;
      this.voiceLastTime = now;

      const clip = VOICE_CLIPS[voiceIdOrText] || VOICE_CLIPS.strongest_1;
      const subtitle = clip ? clip.text : voiceIdOrText;

      // Show tactical battlefield comms subtitle banner
      if (typeof this.onVoiceLineCallback === 'function') {
        this.onVoiceLineCallback(subtitle);
      }

      this._playRadioSquelch(true);

      if (!clip || typeof Audio === 'undefined') {
        return true;
      }

      try {
        // Stop any previous overlapping voice clip cleanly
        if (this.activeVoiceAudio) {
          try {
            this.activeVoiceAudio.pause();
            this.activeVoiceAudio.currentTime = 0;
          } catch (e) {}
          this.activeVoiceAudio = null;
        }
        if (this.voiceRestoreTimer) {
          clearTimeout(this.voiceRestoreTimer);
          this.voiceRestoreTimer = null;
        }

        const audio = new Audio(encodeURI(clip.file) + '?v=st2');
        audio.volume = Math.max(0.25, Math.min(1.0, this.sfxVolume * 1.15));
        this.activeVoiceAudio = audio;

        // Duck Suno BGM while our deep villainous Space Soldier shouts over the battlefield!
        this.bgmDuckFactor = 0.36;
        this._applyBgmVolumeNow();

        let restored = false;
        const restoreAudio = () => {
          if (restored) return;
          restored = true;
          if (this.activeVoiceAudio === audio) {
            this.activeVoiceAudio = null;
          }
          if (this.voiceRestoreTimer) {
            clearTimeout(this.voiceRestoreTimer);
            this.voiceRestoreTimer = null;
          }
          this.bgmDuckFactor = 1.0;
          this._applyBgmVolumeNow();
          this._playRadioSquelch(false);
        };

        audio.onended = restoreAudio;
        audio.onerror = restoreAudio;
        this.voiceRestoreTimer = setTimeout(restoreAudio, 7500);

        const p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(restoreAudio);
        }
        return true;
      } catch (e) {
        this.bgmDuckFactor = 1.0;
        this._applyBgmVolumeNow();
        return false;
      }
    }

    _noiseBurst(time, dur, freq, vol, filterType) {
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType || 'lowpass';
      filter.frequency.setValueAtTime(freq, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(time);
      src.stop(time + dur + 0.02);
    }
  }

  window.SoundEngine = new SoundEngine();
})();
