"use strict";

(() => {
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;
  const MAX_DELTA_SECONDS = 0.05;
  const PIXEL = 8;
  const GROUND_Y = LOGICAL_HEIGHT - 112;
  const LEVEL_TIME_LIMIT = 60;
  const MAX_SWITCH_ENERGY = 1;

  const LEVELS = {
    1: {
      platforms: [
        { x: 200, y: GROUND_Y - 76, width: 170, height: 26, oneWayDir: null },
        { x: 430, y: GROUND_Y - 148, width: 190, height: 28, oneWayDir: 1 },
        { x: 680, y: GROUND_Y - 148, width: 160, height: 26, oneWayDir: null },
        { x: 900, y: GROUND_Y - 220, width: 170, height: 28, oneWayDir: 1 },
        { x: 1110, y: GROUND_Y - 220, width: 140, height: 28, oneWayDir: null },
      ],
      goal: { x: 1164, y: GROUND_Y - 220 - 56, width: 32, height: 56 },
      hazards: [
        { x: 410, y: GROUND_Y - 14, width: 140, height: 14 },
        { x: 830, y: GROUND_Y - 14, width: 140, height: 14 },
      ],
      barriers: [
        { x: 340, y: GROUND_Y - 36, width: 32, height: 36 },
      ],
      coins: [
        { x: 272, y: GROUND_Y - 124, size: PIXEL * 3, value: 100 },
        { x: 512, y: GROUND_Y - 196, size: PIXEL * 3, value: 100 },
        { x: 748, y: GROUND_Y - 196, size: PIXEL * 3, value: 100 },
        { x: 972, y: GROUND_Y - 268, size: PIXEL * 3, value: 100 },
      ],
      movingObstacles: [
        { x: 620, y: GROUND_Y - 28, width: 28, height: 28, minX: 590, maxX: 780, speed: 75, dir: 1 },
      ],
      switchObj: null,
    },
    2: {
      platforms: [
        { x: 180, y: GROUND_Y - 84, width: 150, height: 26, oneWayDir: 1 },
        { x: 390, y: GROUND_Y - 164, width: 170, height: 26, oneWayDir: null },
        { x: 610, y: GROUND_Y - 244, width: 170, height: 28, oneWayDir: 1 },
        { x: 840, y: GROUND_Y - 172, width: 150, height: 26, oneWayDir: -1 },
        { x: 1050, y: GROUND_Y - 236, width: 170, height: 28, oneWayDir: null },
      ],
      goal: { x: 1120, y: GROUND_Y - 236 - 56, width: 32, height: 56 },
      hazards: [
        { x: 340, y: GROUND_Y - 14, width: 160, height: 14 },
        { x: 760, y: GROUND_Y - 14, width: 180, height: 14 },
      ],
      barriers: [
        { x: 1010, y: GROUND_Y - 40, width: 32, height: 40 },
      ],
      coins: [
        { x: 244, y: GROUND_Y - 132, size: PIXEL * 3, value: 100 },
        { x: 682, y: GROUND_Y - 292, size: PIXEL * 3, value: 100 },
        { x: 902, y: GROUND_Y - 220, size: PIXEL * 3, value: 100 },
        { x: 1080, y: GROUND_Y - 284, size: PIXEL * 3, value: 100 },
      ],
      movingObstacles: [
        { x: 540, y: GROUND_Y - 28, width: 28, height: 28, minX: 520, maxX: 730, speed: 95, dir: 1 },
        { x: 630, y: GROUND_Y - 244 - 28, width: 24, height: 24, minX: 620, maxX: 755, speed: 60, dir: 1 },
      ],
      switchObj: { x: 460, y: GROUND_Y - 164 - 16, width: 28, height: 16 },
    },
  };

  function getLevelData() {
    return LEVELS[state.level] || LEVELS[1];
  }

  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    throw new Error("Could not find #gameCanvas element.");
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not acquire 2D rendering context.");
  }

  const titleOverlay = document.getElementById("titleOverlay");
  const levelCompleteOverlay = document.getElementById("levelCompleteOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const victoryOverlay = document.getElementById("victoryOverlay");
  const startBtn = document.getElementById("startBtn");
  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const mainMenuBtn = document.getElementById("mainMenuBtn");
  const gameOverRestartBtn = document.getElementById("gameOverRestartBtn");
  const victoryRestartBtn = document.getElementById("victoryRestartBtn");
  const muteBtn = document.getElementById("muteBtn");
  const restartBtn = document.getElementById("restartBtn");
  const level1Btn = document.getElementById("level1Btn");
  const level2Btn = document.getElementById("level2Btn");
  const scoreValue = document.getElementById("scoreValue");
  const itemsValue = document.getElementById("itemsValue");
  const energyValue = document.getElementById("energyValue");
  const timerValue = document.getElementById("timerValue");
  const finalScoreValue = document.getElementById("finalScoreValue");
  const completionTimeValue = document.getElementById("completionTimeValue");
  const gameOverScoreValue = document.getElementById("gameOverScoreValue");
  const victoryScoreValue = document.getElementById("victoryScoreValue");

  const LEVEL_THEMES = {
    1: {
      skyTop: "#1e3a8a",
      skyMid: "#2563eb",
      skyBottom: "#60a5fa",
      mountainFar: "#1e293b",
      mountainNear: "#334155",
      grass: "#22c55e",
      grassHighlight: "#4ade80",
      dirt: "#92400e",
      dirtDark: "#78350f",
    },
    2: {
      skyTop: "#3b0764",
      skyMid: "#7e22ce",
      skyBottom: "#f97316",
      mountainFar: "#2e1065",
      mountainNear: "#4c1d95",
      grass: "#f59e0b",
      grassHighlight: "#fde047",
      dirt: "#7c2d12",
      dirtDark: "#431407",
    },
  };

  const keys = {
    left: false,
    right: false,
    jumpPressed: false,
  };

  function createPlayer() {
    const width = PIXEL * 4;
    const height = PIXEL * 8;
    return {
      x: 80,
      y: GROUND_Y - height,
      width,
      height,
      vx: 0,
      vy: 0,
      maxSpeed: 280,
      accel: 2000,
      decel: 2200,
      jumpForce: -580,
      gravity: 1450,
      onGround: true,
      standingPlatform: null,
      facing: 1,
      animState: "idle",
    };
  }

  function createCoins() {
    const levelData = LEVELS[state ? state.level : 1] || LEVELS[1];
    return levelData.coins.map((c) => ({ ...c, collected: false }));
  }

  function createMovingObstacles() {
    const levelData = LEVELS[state ? state.level : 1] || LEVELS[1];
    return levelData.movingObstacles.map((o) => ({ ...o }));
  }

  const state = {
    screen: "title",
    level: 1,
    score: 0,
    timerSeconds: LEVEL_TIME_LIMIT,
    elapsedTime: 0,
    lastTimestamp: 0,
    switchActivated: false,
    switchEnergy: MAX_SWITCH_ENERGY,
    noEnergyTimer: 0,
    muted: false,
    player: createPlayer(),
    coins: LEVELS[1].coins.map((c) => ({ ...c, collected: false })),
    movingObstacles: LEVELS[1].movingObstacles.map((o) => ({ ...o })),
    effects: [],
    blockedFeedbackTimer: 0,
    clouds: [
      { x: 140, y: 120, scale: 1, speed: 14 },
      { x: 560, y: 92, scale: 1.25, speed: 10 },
      { x: 980, y: 148, scale: 0.9, speed: 18 },
    ],
  };

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  function formatScore(score) {
    return String(Math.floor(score)).padStart(4, "0");
  }

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = Math.floor(totalSeconds % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function syncHud() {
    if (scoreValue) {
      scoreValue.textContent = formatScore(state.score);
    }
    if (itemsValue) {
      const collectedCount = state.coins.filter((c) => c.collected).length;
      itemsValue.textContent = `${collectedCount}/${state.coins.length}`;
    }
    if (energyValue) {
      energyValue.textContent = state.level === 2 ? `${state.switchEnergy}/${MAX_SWITCH_ENERGY}` : "--";
    }
    if (timerValue) {
      timerValue.textContent = formatTime(state.timerSeconds);
    }
    if (level1Btn && level2Btn) {
      level1Btn.classList.toggle("is-active", state.level === 1);
      level2Btn.classList.toggle("is-active", state.level === 2);
    }
    if (muteBtn) {
      muteBtn.textContent = state.muted ? "SOUND: OFF" : "SOUND: ON";
    }
    if (titleOverlay) {
      titleOverlay.classList.toggle("is-hidden", state.screen !== "title");
    }
    if (levelCompleteOverlay) {
      levelCompleteOverlay.classList.toggle("is-hidden", state.screen !== "complete");
    }
    if (gameOverOverlay) {
      gameOverOverlay.classList.toggle("is-hidden", state.screen !== "gameover");
    }
    if (victoryOverlay) {
      victoryOverlay.classList.toggle("is-hidden", state.screen !== "victory");
    }
    if (finalScoreValue) {
      finalScoreValue.textContent = formatScore(state.score);
    }
    if (gameOverScoreValue) {
      gameOverScoreValue.textContent = formatScore(state.score);
    }
    if (victoryScoreValue) {
      victoryScoreValue.textContent = formatScore(state.score);
    }
    if (completionTimeValue) {
      const elapsed = Math.max(0, LEVEL_TIME_LIMIT - state.timerSeconds);
      completionTimeValue.textContent = formatTime(elapsed);
    }
  }

  function resetPlayer() {
    state.player = createPlayer();
    state.coins = createCoins();
    state.movingObstacles = createMovingObstacles();
    state.effects = [];
    state.switchActivated = false;
    state.switchEnergy = MAX_SWITCH_ENERGY;
    state.blockedFeedbackTimer = 0;
    state.noEnergyTimer = 0;
    resetKeys();
  }

  function startGame() {
    state.screen = "ready";
    state.score = 0;
    state.timerSeconds = LEVEL_TIME_LIMIT;
    resetPlayer();
    syncHud();
  }

  function restartGame() {
    state.score = 0;
    state.timerSeconds = LEVEL_TIME_LIMIT;
    state.screen = "ready";
    resetPlayer();
    syncHud();
  }

  function goToMainMenu() {
    state.level = 1;
    state.score = 0;
    state.timerSeconds = LEVEL_TIME_LIMIT;
    state.screen = "title";
    resetPlayer();
    syncHud();
  }

  function selectLevel(level) {
    state.level = level;
    resetPlayer();
    syncHud();
  }

  function handleKeyChange(event, isPressed) {
    switch (event.code) {
      case "ArrowLeft":
      case "KeyA":
        keys.left = isPressed;
        break;
      case "ArrowRight":
      case "KeyD":
        keys.right = isPressed;
        break;
      case "Space":
      case "ArrowUp":
        if (isPressed && !event.repeat) {
          keys.jumpPressed = true;
        }
        if (isPressed && state.screen === "ready") {
          event.preventDefault();
        }
        break;
      default:
        break;
    }
  }

  function resetKeys() {
    keys.left = false;
    keys.right = false;
    keys.jumpPressed = false;
  }

  function goToNextLevel() {
    state.level = 2;
    state.timerSeconds = LEVEL_TIME_LIMIT;
    state.screen = "ready";
    resetPlayer();
    syncHud();
  }

  function toggleMute() {
    state.muted = !state.muted;
    syncHud();
  }

  function bindEvents() {
    if (startBtn) {
      startBtn.addEventListener("click", startGame);
    }
    if (nextLevelBtn) {
      nextLevelBtn.addEventListener("click", goToNextLevel);
    }
    if (muteBtn) {
      muteBtn.addEventListener("click", toggleMute);
    }
    if (mainMenuBtn) {
      mainMenuBtn.addEventListener("click", goToMainMenu);
    }
    if (restartBtn) {
      restartBtn.addEventListener("click", restartGame);
    }
    if (gameOverRestartBtn) {
      gameOverRestartBtn.addEventListener("click", restartGame);
    }
    if (victoryRestartBtn) {
      victoryRestartBtn.addEventListener("click", () => {
        state.level = 1;
        restartGame();
      });
    }
    if (level1Btn) {
      level1Btn.addEventListener("click", () => selectLevel(1));
    }
    if (level2Btn) {
      level2Btn.addEventListener("click", () => selectLevel(2));
    }
    window.addEventListener("keydown", (event) => handleKeyChange(event, true));
    window.addEventListener("keyup", (event) => handleKeyChange(event, false));
    window.addEventListener("blur", resetKeys);
  }

  function updatePlayer(dt) {
    const p = state.player;

    if (state.screen === "ready") {
      let moveDir = 0;
      if (keys.left) moveDir -= 1;
      if (keys.right) moveDir += 1;

      if (moveDir !== 0) {
        p.facing = moveDir;
        p.vx += moveDir * p.accel * dt;
        if (Math.abs(p.vx) > p.maxSpeed) {
          p.vx = moveDir * p.maxSpeed;
        }
      } else {
        const decelStep = p.decel * dt;
        if (Math.abs(p.vx) <= decelStep) {
          p.vx = 0;
        } else {
          p.vx -= Math.sign(p.vx) * decelStep;
        }
      }

      // Block movement in the opposite direction on directional platforms
      if (p.onGround && p.standingPlatform && p.standingPlatform.oneWayDir !== null) {
        const allowedDir = p.standingPlatform.oneWayDir;
        if ((allowedDir === 1 && p.vx < 0) || (allowedDir === -1 && p.vx > 0)) {
          p.vx = 0;
          state.blockedFeedbackTimer = 0.18;
        }
      }

      // Single jump only when grounded (prevents double jump)
      if (keys.jumpPressed && p.onGround) {
        p.vy = p.jumpForce;
        p.onGround = false;
        p.standingPlatform = null;
        playJumpSound();
      }
      keys.jumpPressed = false;
    } else {
      p.vx = 0;
      keys.jumpPressed = false;
    }

    // Horizontal movement & boundary clamp
    p.x += p.vx * dt;
    if (p.x < 0) {
      p.x = 0;
      p.vx = 0;
    } else if (p.x + p.width > LOGICAL_WIDTH) {
      p.x = LOGICAL_WIDTH - p.width;
      p.vx = 0;
    }

    const levelData = getLevelData();

    // Safe barrier horizontal collision
    for (const bar of levelData.barriers) {
      const overlapsY = p.y + p.height > bar.y + 4 && p.y < bar.y + bar.height;
      const overlapsX = p.x + p.width > bar.x && p.x < bar.x + bar.width;
      if (overlapsX && overlapsY) {
        if (p.vx > 0) {
          p.x = bar.x - p.width;
        } else if (p.vx < 0) {
          p.x = bar.x + bar.width;
        }
        p.vx = 0;
      }
    }

    // Gravity & vertical movement
    const prevStandingPlatform = p.standingPlatform;
    const prevBottom = p.y + p.height;
    p.vy += p.gravity * dt;
    p.y += p.vy * dt;
    p.onGround = false;
    p.standingPlatform = null;

    // Top boundary clamp
    if (p.y < 0) {
      p.y = 0;
      p.vy = 0;
    }

    // Platform landing detection (one-way from above)
    if (p.vy >= 0) {
      for (const plat of levelData.platforms) {
        const overlapsX = p.x + p.width > plat.x && p.x < plat.x + plat.width;
        const crossedTop = prevBottom <= plat.y + 12 && p.y + p.height >= plat.y;
        if (overlapsX && crossedTop) {
          p.y = plat.y - p.height;
          p.vy = 0;
          p.onGround = true;
          p.standingPlatform = plat;
          break;
        }
      }
    }

    // Safe barrier top landing
    if (p.vy >= 0) {
      for (const bar of levelData.barriers) {
        const overlapsX = p.x + p.width > bar.x && p.x < bar.x + bar.width;
        const crossedTop = prevBottom <= bar.y + 12 && p.y + p.height >= bar.y;
        if (overlapsX && crossedTop) {
          p.y = bar.y - p.height;
          p.vy = 0;
          p.onGround = true;
          break;
        }
      }
    }

    // Ground landing detection
    if (p.y + p.height >= GROUND_Y) {
      p.y = GROUND_Y - p.height;
      p.vy = 0;
      p.onGround = true;
    }

    // Hazard zones & moving obstacle collision (respawn at Level 1 start)
    if (state.screen === "ready") {
      let hitHazard = false;
      for (const haz of levelData.hazards) {
        if (
          p.x + p.width > haz.x + 4 &&
          p.x < haz.x + haz.width - 4 &&
          p.y + p.height > haz.y + 2 &&
          p.y < haz.y + haz.height
        ) {
          hitHazard = true;
          break;
        }
      }
      if (!hitHazard) {
        for (const obs of state.movingObstacles) {
          if (
            p.x + p.width > obs.x + 4 &&
            p.x < obs.x + obs.width - 4 &&
            p.y + p.height > obs.y + 4 &&
            p.y < obs.y + obs.height
          ) {
            hitHazard = true;
            break;
          }
        }
      }
      if (hitHazard) {
        spawnHitEffect(p.x + p.width * 0.5, p.y + p.height * 0.5);
        state.player = createPlayer();
        return;
      }
    }

    // Coin collection
    if (state.screen === "ready") {
      for (const coin of state.coins) {
        if (coin.collected) continue;
        const hitX = p.x + p.width > coin.x && p.x < coin.x + coin.size;
        const hitY = p.y + p.height > coin.y && p.y < coin.y + coin.size;
        if (hitX && hitY) {
          coin.collected = true;
          state.score += coin.value;
          syncHud();
          spawnCollectEffect(coin.x + coin.size * 0.5, coin.y + coin.size * 0.5);
          playCollectSound();
        }
      }
    }

    // Environmental switch activation (Level 2) with strict resource cap
    if (state.screen === "ready" && levelData.switchObj && !state.switchActivated) {
      const sw = levelData.switchObj;
      const hitSwX = p.x + p.width > sw.x && p.x < sw.x + sw.width;
      const hitSwY = p.y + p.height > sw.y && p.y < sw.y + sw.height;
      if (hitSwX && hitSwY) {
        if (state.switchEnergy > 0) {
          state.switchEnergy -= 1;
          state.switchActivated = true;
          syncHud();
          spawnCollectEffect(sw.x + sw.width * 0.5, sw.y);
          playSwitchSound();
        } else {
          state.noEnergyTimer = 1.2;
        }
      }
    }

    // Finish point detection
    if (state.screen === "ready") {
      const goal = levelData.goal;
      const goalUnlocked = !levelData.switchObj || state.switchActivated;
      const hitGoalX = p.x + p.width > goal.x && p.x < goal.x + goal.width;
      const hitGoalY = p.y + p.height > goal.y && p.y < goal.y + goal.height;
      if (goalUnlocked && hitGoalX && hitGoalY) {
        state.score += 500;
        state.screen = state.level === 2 ? "victory" : "complete";
        syncHud();
        playCompleteSound();
      }
    }

    // Spawn a small visual effect when crossing off a directional platform in its allowed direction
    if (prevStandingPlatform && prevStandingPlatform.oneWayDir !== null && p.standingPlatform !== prevStandingPlatform) {
      const dir = prevStandingPlatform.oneWayDir;
      const crossedRight = dir === 1 && p.x >= prevStandingPlatform.x + prevStandingPlatform.width - p.width * 0.5;
      const crossedLeft = dir === -1 && p.x + p.width <= prevStandingPlatform.x + p.width * 0.5;
      if (crossedRight || crossedLeft) {
        spawnCrossEffect(p.x + p.width * 0.5, p.y + p.height, dir);
      }
    }

    // Animation state
    if (!p.onGround) {
      p.animState = "jump";
    } else if (Math.abs(p.vx) > 10) {
      p.animState = "run";
    } else {
      p.animState = "idle";
    }
  }

  let sharedAudioCtx = null;

  function getAudioContext() {
    if (state.muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }

  function playTone(freqStart, freqEnd, duration, type = "square", volume = 0.07) {
    const audioCtx = getAudioContext();
    if (!audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Ignore audio errors
    }
  }

  function playJumpSound() {
    playTone(260, 520, 0.12, "square", 0.06);
  }

  function playCollectSound() {
    playTone(880, 1320, 0.14, "triangle", 0.08);
  }

  function playSwitchSound() {
    playTone(523.25, 783.99, 0.2, "square", 0.07);
  }

  function playCompleteSound() {
    playTone(523.25, 1046.5, 0.35, "triangle", 0.09);
  }

  function spawnHitEffect(x, y) {
    for (let i = 0; i < 10; i += 1) {
      const angle = (Math.PI * 2 * i) / 10;
      const speed = 60 + Math.random() * 70;
      state.effects.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 5 + Math.random() * 3,
        life: 0.45,
        maxLife: 0.45,
        color: "#ef4444",
      });
    }
  }

  function spawnCollectEffect(x, y) {
    for (let i = 0; i < 10; i += 1) {
      const angle = (Math.PI * 2 * i) / 10;
      const speed = 50 + Math.random() * 60;
      state.effects.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: 4 + Math.random() * 3,
        life: 0.4,
        maxLife: 0.4,
        color: "#fde047",
      });
    }
  }

  function spawnCrossEffect(x, y, dir) {
    const color = dir === 1 ? "#38bdf8" : "#fb923c";
    for (let i = 0; i < 8; i += 1) {
      state.effects.push({
        x,
        y: y - 4,
        vx: dir * (40 + Math.random() * 90),
        vy: -30 - Math.random() * 70,
        size: 4 + Math.random() * 4,
        life: 0.45,
        maxLife: 0.45,
        color,
      });
    }
  }

  function update(dt) {
    state.elapsedTime += dt;
    if (state.blockedFeedbackTimer > 0) {
      state.blockedFeedbackTimer = Math.max(0, state.blockedFeedbackTimer - dt);
    }
    if (state.noEnergyTimer > 0) {
      state.noEnergyTimer = Math.max(0, state.noEnergyTimer - dt);
    }

    if (state.screen === "ready") {
      state.timerSeconds = Math.max(0, state.timerSeconds - dt);
      if (timerValue) {
        timerValue.textContent = formatTime(state.timerSeconds);
      }
      if (state.timerSeconds <= 0) {
        state.screen = "gameover";
        syncHud();
      }
    }

    if (state.screen === "ready" || state.screen === "title") {
      updatePlayer(dt);

      for (const obs of state.movingObstacles) {
        obs.x += obs.speed * obs.dir * dt;
        if (obs.x <= obs.minX) {
          obs.x = obs.minX;
          obs.dir = 1;
        } else if (obs.x + obs.width >= obs.maxX) {
          obs.x = obs.maxX - obs.width;
          obs.dir = -1;
        }
      }
    }

    for (let i = state.effects.length - 1; i >= 0; i -= 1) {
      const fx = state.effects[i];
      fx.x += fx.vx * dt;
      fx.y += fx.vy * dt;
      fx.vy += 220 * dt;
      fx.life -= dt;
      if (fx.life <= 0) {
        state.effects.splice(i, 1);
      }
    }

    for (const cloud of state.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x > LOGICAL_WIDTH + 160) {
        cloud.x = -160;
      }
    }
  }

  function drawPixelRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawPixelCloud(x, y, scale) {
    const s = PIXEL * scale;
    const color = "rgba(255, 255, 255, 0.85)";
    drawPixelRect(x, y, s * 10, s * 3, color);
    drawPixelRect(x + s * 2, y - s * 2, s * 6, s * 2, color);
    drawPixelRect(x + s * 4, y - s * 3, s * 3, s, color);
  }

  function drawDirectionArrows(x, y, width, height, dir, isBlocked) {
    const arrowColor = isBlocked ? "#ef4444" : dir === 1 ? "#38bdf8" : "#fb923c";
    const cy = Math.round(y + height * 0.5 + 3);
    const step = 32;
    const scroll = ((state.elapsedTime * 28 * dir) % step + step) % step;
    const pulse = 0.7 + 0.3 * Math.sin(state.elapsedTime * 5);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 4, y, width - 8, height);
    ctx.clip();

    ctx.fillStyle = arrowColor;
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 16px "Courier New", Courier, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const symbol = dir === 1 ? "▶" : "◀";
    for (let ax = x - step + scroll; ax <= x + width + step; ax += step) {
      ctx.fillText(symbol, ax, cy);
    }
    ctx.restore();
  }

  function drawPlatform(x, y, width, height, theme, oneWayDir = null, isStandingOn = false) {
    const isBlocked = isStandingOn && oneWayDir !== null && state.blockedFeedbackTimer > 0;

    // Glowing border for directional platforms (red flash when blocked)
    if (oneWayDir === 1 || oneWayDir === -1) {
      ctx.save();
      ctx.shadowColor = isBlocked ? "#ef4444" : oneWayDir === 1 ? "#38bdf8" : "#fb923c";
      ctx.shadowBlur = isBlocked ? 18 : 12;
      drawPixelRect(x - 3, y - 3, width + 6, height + 6, isBlocked ? "#ef4444" : oneWayDir === 1 ? "#0ea5e9" : "#f97316");
      ctx.restore();
    } else {
      // Crisp dark pixel border
      drawPixelRect(x - 2, y - 2, width + 4, height + 4, "#0b0e1a");
    }

    // Dirt/stone body
    drawPixelRect(x, y, width, height, theme.dirt);
    drawPixelRect(x, y + PIXEL * 2, width, height - PIXEL * 2, theme.dirtDark);

    // Grass top & highlight (or directional top accent)
    const topColor = isBlocked ? "#dc2626" : oneWayDir === 1 ? "#0284c7" : oneWayDir === -1 ? "#ea580c" : theme.grass;
    const topHighlight = isBlocked ? "#fca5a5" : oneWayDir === 1 ? "#38bdf8" : oneWayDir === -1 ? "#fb923c" : theme.grassHighlight;
    drawPixelRect(x, y, width, PIXEL * 2, topColor);
    drawPixelRect(x, y, width, PIXEL, topHighlight);

    // Pixel brick/stone texture
    for (let px = x + PIXEL; px < x + width - PIXEL * 3; px += PIXEL * 5) {
      drawPixelRect(px, y + PIXEL * 2.5, PIXEL * 3, PIXEL, "rgba(0, 0, 0, 0.22)");
      if (height >= 28) {
        drawPixelRect(px + PIXEL * 2, y + PIXEL * 3.8, PIXEL * 2, PIXEL, "rgba(255, 255, 255, 0.08)");
      }
    }

    if (oneWayDir === 1 || oneWayDir === -1) {
      drawDirectionArrows(x, y, width, height, oneWayDir, isBlocked);
    }
  }

  function drawHeroSprite(player) {
    const x = Math.round(player.x);
    const y = Math.round(player.y);
    const facing = player.facing;

    let bob = 0;
    let capeOffsetY = 0;
    let leftBootY = PIXEL * 6;
    let rightBootY = PIXEL * 6;

    if (player.animState === "idle") {
      bob = Math.round(Math.sin(state.elapsedTime * 4) * 2);
    } else if (player.animState === "run") {
      const stride = Math.sin(state.elapsedTime * 18);
      bob = Math.abs(Math.round(stride * 2)) * -1;
      capeOffsetY = Math.round(stride * 3);
      leftBootY = PIXEL * 6 + (stride > 0 ? -4 : 0);
      rightBootY = PIXEL * 6 + (stride < 0 ? -4 : 0);
    } else if (player.animState === "jump") {
      capeOffsetY = 4;
      leftBootY = PIXEL * 5;
      rightBootY = PIXEL * 5.5;
    }

    const py = y + bob;

    // Flowing cape (behind hero)
    const capeX = facing === 1 ? x - PIXEL * 2 : x + PIXEL * 4;
    drawPixelRect(capeX, py + PIXEL * 2 + capeOffsetY, PIXEL * 2, PIXEL * 3, "#ef4444");

    // Torso / tunic
    drawPixelRect(x, py + PIXEL * 2, PIXEL * 4, PIXEL * 4, "#38bdf8");
    drawPixelRect(x + PIXEL * 0.5, py + PIXEL * 2.5, PIXEL * 3, PIXEL * 1, "#7dd3fc");

    // Head
    drawPixelRect(x, py, PIXEL * 4, PIXEL * 2, "#fde68a");
    // Headband
    drawPixelRect(x, py, PIXEL * 4, PIXEL * 0.8, "#ef4444");

    // Eye (faces movement direction)
    const eyeX = facing === 1 ? x + PIXEL * 2.5 : x + PIXEL * 0.5;
    drawPixelRect(eyeX, py + PIXEL * 1, PIXEL * 0.8, PIXEL * 0.8, "#0f172a");

    // Boots
    drawPixelRect(x, py + leftBootY, PIXEL * 1.5, PIXEL * 2, "#1e293b");
    drawPixelRect(x + PIXEL * 2.5, py + rightBootY, PIXEL * 1.5, PIXEL * 2, "#1e293b");
  }

  function drawCoin(x, y) {
    const bob = Math.round(Math.sin(state.elapsedTime * 5 + x) * 4);
    drawPixelRect(x, y + bob, PIXEL * 3, PIXEL * 3, "#facc15");
    drawPixelRect(x + PIXEL * 0.5, y + bob + PIXEL * 0.5, PIXEL * 2, PIXEL * 2, "#fef08a");
  }

  function render() {
    const theme = LEVEL_THEMES[state.level];
    const levelData = getLevelData();

    // Stepped pixel-art sky bands
    drawPixelRect(0, 0, LOGICAL_WIDTH, 240, theme.skyTop);
    drawPixelRect(0, 240, LOGICAL_WIDTH, 220, theme.skyMid);
    drawPixelRect(0, 460, LOGICAL_WIDTH, 260, theme.skyBottom);

    // Sun / Moon
    drawPixelRect(1020, 110, 72, 72, "#fde047");
    drawPixelRect(1032, 122, 48, 48, "#fef08a");

    // Clouds
    for (const cloud of state.clouds) {
      drawPixelCloud(cloud.x, cloud.y, cloud.scale);
    }

    // Distant pixel mountains
    drawPixelRect(80, 440, 220, 160, theme.mountainFar);
    drawPixelRect(140, 380, 100, 60, theme.mountainFar);
    drawPixelRect(460, 420, 280, 180, theme.mountainFar);
    drawPixelRect(540, 350, 120, 70, theme.mountainFar);
    drawPixelRect(900, 430, 260, 170, theme.mountainNear);

    // Floating pixel platforms
    for (const plat of levelData.platforms) {
      const isStandingOn = state.player.standingPlatform === plat;
      drawPlatform(plat.x, plat.y, plat.width, plat.height, theme, plat.oneWayDir, isStandingOn);
    }

    // Main ground
    drawPlatform(0, GROUND_Y, LOGICAL_WIDTH, 112, theme);

    // Hazard zones (pixel spikes)
    for (const haz of levelData.hazards) {
      drawPixelRect(haz.x, haz.y + 6, haz.width, 8, "#dc2626");
      for (let sx = haz.x + 2; sx < haz.x + haz.width - 8; sx += 14) {
        drawPixelRect(sx, haz.y, 10, 8, "#f97316");
        drawPixelRect(sx + 2, haz.y - 3, 6, 4, "#fde047");
      }
    }

    // Safe barriers (stone/crate blocks)
    for (const bar of levelData.barriers) {
      drawPixelRect(bar.x - 2, bar.y - 2, bar.width + 4, bar.height + 4, "#0b0e1a");
      drawPixelRect(bar.x, bar.y, bar.width, bar.height, "#64748b");
      drawPixelRect(bar.x + 4, bar.y + 4, bar.width - 8, bar.height - 8, "#475569");
      drawPixelRect(bar.x, bar.y, bar.width, 5, "#94a3b8");
    }

    // Environmental switch (Level 2)
    if (levelData.switchObj) {
      const sw = levelData.switchObj;
      drawPixelRect(sw.x - 2, sw.y + 4, sw.width + 4, sw.height - 2, "#0b0e1a");
      drawPixelRect(
        sw.x,
        state.switchActivated ? sw.y + 8 : sw.y,
        sw.width,
        state.switchActivated ? 8 : sw.height,
        state.switchActivated ? "#22c55e" : "#facc15"
      );
      drawGuideLabel(sw.x + sw.width * 0.5, sw.y - 18, state.switchActivated ? "OPEN!" : "SWITCH");
      if (state.noEnergyTimer > 0) {
        drawGuideLabel(sw.x + sw.width * 0.5, sw.y - 46, "NO ENERGY!");
      }
    }

    // Moving obstacles
    for (const obs of state.movingObstacles) {
      const bob = Math.round(Math.sin(state.elapsedTime * 8) * 2);
      drawPixelRect(obs.x - 2, obs.y - 2 + bob, obs.width + 4, obs.height + 4, "#0b0e1a");
      drawPixelRect(obs.x, obs.y + bob, obs.width, obs.height, "#e11d48");
      drawPixelRect(obs.x + 4, obs.y + 6 + bob, 6, 6, "#fde047");
      drawPixelRect(obs.x + obs.width - 10, obs.y + 6 + bob, 6, 6, "#fde047");
    }

  function drawGuideLabel(x, y, text) {
    ctx.save();
    ctx.font = 'bold 14px "Courier New", Courier, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(11, 14, 26, 0.78)";
    const textWidth = ctx.measureText(text).width + 18;
    ctx.fillRect(Math.round(x - textWidth / 2), Math.round(y - 13), Math.round(textWidth), 26);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(text, x, y + 1);
    ctx.restore();
  }

  function drawGoalFlag(goal) {
    const wave = Math.round(Math.sin(state.elapsedTime * 5) * 3);
    // Flag pole
    drawPixelRect(goal.x, goal.y, 6, goal.height, "#e2e8f0");
    // Flag banner
    drawPixelRect(goal.x + 6, goal.y + 4, 26, 18 + wave * 0.2, "#22c55e");
    drawPixelRect(goal.x + 10, goal.y + 8, 16, 10, "#86efac");
    drawGuideLabel(goal.x + 16, goal.y - 18, "GOAL");
  }

  function drawLevelCompleteBanner() {
    ctx.save();
    ctx.fillStyle = "rgba(11, 14, 26, 0.72)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const boxW = 460;
    const boxH = 150;
    const bx = (LOGICAL_WIDTH - boxW) / 2;
    const by = (LOGICAL_HEIGHT - boxH) / 2;

    drawPixelRect(bx - 4, by - 4, boxW + 8, boxH + 8, "#22c55e");
    drawPixelRect(bx, by, boxW, boxH, "#11182e");

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '900 34px "Courier New", Courier, monospace';
    ctx.fillStyle = "#fde047";
    ctx.fillText("LEVEL 1 COMPLETE!", LOGICAL_WIDTH / 2, by + 56);

    ctx.font = 'bold 16px "Courier New", Courier, monospace';
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("PRESS RESTART TO PLAY AGAIN", LOGICAL_WIDTH / 2, by + 106);
    ctx.restore();
  }

  function drawTimeoutBanner() {
    ctx.save();
    ctx.fillStyle = "rgba(11, 14, 26, 0.72)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const boxW = 460;
    const boxH = 150;
    const bx = (LOGICAL_WIDTH - boxW) / 2;
    const by = (LOGICAL_HEIGHT - boxH) / 2;

    drawPixelRect(bx - 4, by - 4, boxW + 8, boxH + 8, "#ef4444");
    drawPixelRect(bx, by, boxW, boxH, "#11182e");

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '900 34px "Courier New", Courier, monospace';
    ctx.fillStyle = "#fca5a5";
    ctx.fillText("TIME'S UP!", LOGICAL_WIDTH / 2, by + 56);

    ctx.font = 'bold 16px "Courier New", Courier, monospace';
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("PRESS RESTART TO TRY AGAIN", LOGICAL_WIDTH / 2, by + 106);
    ctx.restore();
  }

    // Collectible coins
    for (const coin of state.coins) {
      if (!coin.collected) {
        drawCoin(coin.x, coin.y);
      }
    }

    // Guided Level 1 markers & Goal Flag
    if (state.level === 1) {
      drawGuideLabel(96, GROUND_Y - 18, "START");
      drawGuideLabel(250, GROUND_Y + 34, "MOVE: ← → / A D   JUMP: SPACE / ↑");
      drawGuideLabel(525, GROUND_Y - 186, "ONE-WAY ▶ : FOLLOW THE ARROWS");
    }
    drawGoalFlag(levelData.goal);

    // Pixel hero
    drawHeroSprite(state.player);

    // Crossing particle effects
    for (const fx of state.effects) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, fx.life / fx.maxLife);
      drawPixelRect(fx.x, fx.y, fx.size, fx.size, fx.color);
      ctx.restore();
    }

    // Level complete overlay is handled in HTML; keep timeout banner on canvas
    if (state.screen === "timeout") {
      drawTimeoutBanner();
    }
  }

  function gameLoop(timestamp) {
    if (!state.lastTimestamp) {
      state.lastTimestamp = timestamp;
    }

    const rawDelta = (timestamp - state.lastTimestamp) / 1000;
    const dt = Math.min(Math.max(rawDelta, 0), MAX_DELTA_SECONDS);
    state.lastTimestamp = timestamp;

    update(dt);
    render();

    window.requestAnimationFrame(gameLoop);
  }

  function init() {
    resizeCanvas();
    bindEvents();
    syncHud();
    window.addEventListener("resize", resizeCanvas);
    window.requestAnimationFrame(gameLoop);
  }

  init();
})();
