"use strict";

(() => {
    const LOGICAL_WIDTH = 1280;
    const LOGICAL_HEIGHT = 720;
    const MAX_DELTA_SECONDS = 0.05;
    const PIXEL = 8;
    const GROUND_Y = LOGICAL_HEIGHT - 112;

    const canvas = document.getElementById("gameCanvas");
    if (!canvas) {
        throw new Error("Could not find #gameCanvas element.");
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("Could not acquire 2D rendering context.");
    }

    const titleOverlay = document.getElementById("titleOverlay");
    const startBtn = document.getElementById("startBtn");
    const restartBtn = document.getElementById("restartBtn");
    const level1Btn = document.getElementById("level1Btn");
    const level2Btn = document.getElementById("level2Btn");
    const scoreValue = document.getElementById("scoreValue");
    const timerValue = document.getElementById("timerValue");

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
            x: 120,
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
            facing: 1,
            animState: "idle",
        };
    }

    const state = {
        screen: "title",
        level: 1,
        score: 0,
        timerSeconds: 0,
        elapsedTime: 0,
        lastTimestamp: 0,
        player: createPlayer(),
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
        if (timerValue) {
            timerValue.textContent = formatTime(state.timerSeconds);
        }
        if (level1Btn && level2Btn) {
            level1Btn.classList.toggle("is-active", state.level === 1);
            level2Btn.classList.toggle("is-active", state.level === 2);
        }
        if (titleOverlay) {
            titleOverlay.classList.toggle("is-hidden", state.screen !== "title");
        }
    }

    function resetPlayer() {
        state.player = createPlayer();
    }

    function startGame() {
        state.screen = "ready";
        state.timerSeconds = 0;
        resetPlayer();
        syncHud();
    }

    function restartGame() {
        state.score = 0;
        state.timerSeconds = 0;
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

    function bindEvents() {
        if (startBtn) {
            startBtn.addEventListener("click", startGame);
        }
        if (restartBtn) {
            restartBtn.addEventListener("click", restartGame);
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

            // Single jump only when grounded (prevents double jump)
            if (keys.jumpPressed && p.onGround) {
                p.vy = p.jumpForce;
                p.onGround = false;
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

        // Gravity & vertical movement
        p.vy += p.gravity * dt;
        p.y += p.vy * dt;

        // Top boundary clamp
        if (p.y < 0) {
            p.y = 0;
            p.vy = 0;
        }

        // Ground landing detection
        if (p.y + p.height >= GROUND_Y) {
            p.y = GROUND_Y - p.height;
            p.vy = 0;
            p.onGround = true;
        } else {
            p.onGround = false;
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

    function update(dt) {
        state.elapsedTime += dt;

        if (state.screen === "ready") {
            state.timerSeconds += dt;
            if (timerValue) {
                timerValue.textContent = formatTime(state.timerSeconds);
            }
        }

        updatePlayer(dt);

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

    function drawPlatform(x, y, width, height, theme) {
        drawPixelRect(x, y, width, height, theme.dirt);
        drawPixelRect(x, y + PIXEL * 2, width, height - PIXEL * 2, theme.dirtDark);
        drawPixelRect(x, y, width, PIXEL * 2, theme.grass);
        drawPixelRect(x, y, width, PIXEL, theme.grassHighlight);

        // Pixel brick/stone accents
        for (let px = x + PIXEL * 2; px < x + width - PIXEL * 2; px += PIXEL * 6) {
            drawPixelRect(px, y + PIXEL * 4, PIXEL * 3, PIXEL * 2, "rgba(0, 0, 0, 0.18)");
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
        drawPlatform(220, 460, 220, 40, theme);
        drawPlatform(580, 390, 200, 40, theme);
        drawPlatform(900, 450, 220, 40, theme);

        // Main ground
        drawPlatform(0, GROUND_Y, LOGICAL_WIDTH, 112, theme);

        // Collectible coins
        drawCoin(290, 400);
        drawCoin(340, 400);
        drawCoin(660, 330);
        drawCoin(990, 390);

        // Pixel hero
        drawHeroSprite(state.player);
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
