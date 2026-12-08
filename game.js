
"use strict";

// ==========================================
// NEXUS RAY - MOTOR PRINCIPAL
// CORRECCION DE SALIDA Y COLISIONES DEL CARRIL
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 600;
const H = 900;
canvas.width = W;
canvas.height = H;

const boardImage = new Image();
boardImage.src = "file_00000000c2e8820ea4d89b1a88f46145.png";

let boardImageLoaded = false;
boardImage.onload = () => {
  boardImageLoaded = true;
  draw();
};
boardImage.onerror = () => console.error("No se pudo cargar la imagen");

const scoreElement = document.getElementById("score");
const livesElement = document.getElementById("lives");
const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOver");
const stuckPrompt = document.getElementById("stuckPrompt");
const finalScore = document.getElementById("finalScore");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const launchButton = document.getElementById("launchButton");
const rescueButton = document.getElementById("rescueButton");
const soundButton = document.getElementById("soundButton");
const leftButton = document.getElementById("leftFlipper");
const rightButton = document.getElementById("rightFlipper");

// ==========================================
// ESTADO
// ==========================================

let playing = false;
let score = 0;
let lives = 3;
let soundEnabled = true;
let audioContext = null;

let leftPressed = false;
let rightPressed = false;
let launchPressed = false;

let springCompression = 0;
let stuckFrames = 0;
let rescueShown = false;

let launchExitStarted = false;
let launchTransitionFrames = 0;

let launchTransitionStart = { x: 553, y: 190 };

const GRAVITY = 0.19;
const WALL_BOUNCE = 0.84;
const MAX_BALL_SPEED = 40;

const LAUNCH_START_X = 553;
const LAUNCH_START_Y = 660;

const LAUNCH_LANE_TOP = 185;
const LAUNCH_LANE_BOTTOM = 810;

const LAUNCH_LEFT_LIMIT = 540;
const LAUNCH_RIGHT_LIMIT = 566;

const ball = {
  x: LAUNCH_START_X,
  y: LAUNCH_START_Y,
  vx: 0,
  vy: 0,
  r: 10,
  launched: false,
  trail: []
};

// ==========================================
// OBSTACULOS
// ==========================================

const bumpers = [
  { x: 188, y: 208, r: 37, points: 100, inside: false },
  { x: 410, y: 208, r: 37, points: 100, inside: false },
  { x: 295, y: 280, r: 43, points: 150, inside: false },
  { x: 214, y: 386, r: 29, points: 100, inside: false },
  { x: 382, y: 386, r: 29, points: 100, inside: false },
  { x: 133, y: 449, r: 25, points: 75, inside: false },
  { x: 463, y: 449, r: 25, points: 75, inside: false },
  { x: 132, y: 509, r: 14, points: 50, inside: false },
  { x: 463, y: 509, r: 14, points: 50, inside: false }
];

const targets = [
  { x: 92, y: 263, w: 75, h: 37, hit: false },
  { x: 92, y: 305, w: 75, h: 37, hit: false },
  { x: 421, y: 263, w: 75, h: 37, hit: false },
  { x: 421, y: 305, w: 75, h: 37, hit: false },
  { x: 228, y: 438, w: 144, h: 31, hit: false }
];

// ==========================================
// PAREDES DE LA MESA
// ==========================================

const walls = [
  [{ x: 54, y: 75 }, { x: 45, y: 160 }],
  [{ x: 45, y: 160 }, { x: 45, y: 570 }],
  [{ x: 45, y: 570 }, { x: 48, y: 680 }],
  [{ x: 48, y: 680 }, { x: 72, y: 745 }],

  [{ x: 495, y: 70 }, { x: 520, y: 125 }],
  [{ x: 520, y: 125 }, { x: 520, y: 470 }],
  [{ x: 520, y: 470 }, { x: 510, y: 570 }],
  [{ x: 510, y: 570 }, { x: 490, y: 680 }],
  [{ x: 490, y: 680 }, { x: 465, y: 745 }],

  [{ x: 60, y: 105 }, { x: 120, y: 70 }],
  [{ x: 120, y: 70 }, { x: 210, y: 80 }],
  [{ x: 210, y: 80 }, { x: 240, y: 120 }],

  [{ x: 360, y: 120 }, { x: 390, y: 80 }],
  [{ x: 390, y: 80 }, { x: 475, y: 70 }],
  [{ x: 475, y: 70 }, { x: 510, y: 105 }],

  [{ x: 80, y: 145 }, { x: 150, y: 120 }],
  [{ x: 150, y: 120 }, { x: 215, y: 145 }],
  [{ x: 385, y: 145 }, { x: 450, y: 120 }],
  [{ x: 450, y: 120 }, { x: 510, y: 150 }],

  [{ x: 52, y: 325 }, { x: 110, y: 390 }],
  [{ x: 110, y: 390 }, { x: 135, y: 420 }],
  [{ x: 548, y: 325 }, { x: 490, y: 390 }],
  [{ x: 490, y: 390 }, { x: 465, y: 420 }],

  [{ x: 85, y: 530 }, { x: 85, y: 645 }],
  [{ x: 85, y: 645 }, { x: 165, y: 680 }],
  [{ x: 165, y: 680 }, { x: 145, y: 620 }],
  [{ x: 145, y: 620 }, { x: 85, y: 530 }],

  [{ x: 515, y: 530 }, { x: 515, y: 645 }],
  [{ x: 515, y: 645 }, { x: 435, y: 680 }],
  [{ x: 435, y: 680 }, { x: 455, y: 620 }],
  [{ x: 455, y: 620 }, { x: 515, y: 530 }],

  [{ x: 48, y: 680 }, { x: 95, y: 735 }],
  [{ x: 95, y: 735 }, { x: 160, y: 760 }],
  [{ x: 552, y: 680 }, { x: 505, y: 735 }],
  [{ x: 505, y: 735 }, { x: 440, y: 760 }]
];

// ==========================================
// PAREDES DEL CARRIL DE LANZAMIENTO
// ==========================================

const launchWalls = [
  [{ x: 526, y: 810 }, { x: 526, y: 185 }],
  [{ x: 580, y: 810 }, { x: 580, y: 165 }],
  [{ x: 580, y: 165 }, { x: 560, y: 115 }],
  [{ x: 560, y: 115 }, { x: 525, y: 95 }],
  [{ x: 525, y: 95 }, { x: 490, y: 100 }]
];

const collisionWalls = [...walls, ...launchWalls];

// ==========================================
// PALETAS
// ==========================================

const flippers = {
  left: {
    x: 175, y: 786, length: 120, thickness: 13,
    angle: -0.22,
    restAngle: -0.22,
    activeAngle: -0.82,
    active: false,
    hit: false
  },
  right: {
    x: 425, y: 786, length: 120, thickness: 13,
    angle: -2.92,
    restAngle: -2.92,
    activeAngle: -2.32,
    active: false,
    hit: false
  }
};

function getFlipperPoints(f) {
  return {
    x1: f.x,
    y1: f.y,
    x2: f.x + Math.cos(f.angle) * f.length,
    y2: f.y + Math.sin(f.angle) * f.length
  };
}

function updateFlippers() {
  flippers.left.active = leftPressed;
  flippers.right.active = rightPressed;

  const leftTarget = leftPressed
    ? flippers.left.activeAngle
    : flippers.left.restAngle;

  const rightTarget = rightPressed
    ? flippers.right.activeAngle
    : flippers.right.restAngle;

  flippers.left.angle +=
    (leftTarget - flippers.left.angle) * 0.55;

  flippers.right.angle +=
    (rightTarget - flippers.right.angle) * 0.55;

  if (!leftPressed) flippers.left.hit = false;
  if (!rightPressed) flippers.right.hit = false;
}

// ==========================================
// SONIDO
// ==========================================

function playTone(frequency, duration, type = "sine", volume = 0.04) {
  if (!soundEnabled) return;

  try {
    if (!audioContext) {
      audioContext = new (
        window.AudioContext || window.webkitAudioContext
      )();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {
    console.log("Audio no disponible");
  }
}

function soundEffect(kind) {
  if (kind === "bumper") {
    playTone(650, 0.15);
    setTimeout(() => playTone(900, 0.12), 50);
  }

  if (kind === "target") {
    playTone(500, 0.12, "triangle");
    setTimeout(() => playTone(750, 0.15, "triangle"), 80);
  }

  if (kind === "flipper") {
    playTone(180, 0.08, "square", 0.025);
  }

  if (kind === "launch") {
    playTone(100, 0.3, "sawtooth", 0.06);
    setTimeout(() => playTone(420, 0.2), 100);
  }

  if (kind === "lose") {
    playTone(130, 0.4, "triangle");
  }
}

soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundButton.textContent = soundEnabled ? "🔊" : "🔇";

  if (soundEnabled) playTone(500, 0.1);
});

// ==========================================
// PUNTUACION Y VIDAS
// ==========================================

function updateScore(amount) {
  score += amount;
  scoreElement.textContent = score;
}

function updateLives() {
  livesElement.textContent = lives;
}

// ==========================================
// RESORTE
// ==========================================

function startSpringCharge(e) {
  if (e) e.preventDefault();

  if (!playing || ball.launched) return;

  launchPressed = true;
}

function releaseSpring(e) {
  if (e) e.preventDefault();

  if (!launchPressed) return;

  launchPressed = false;

  if (!playing || ball.launched) {
    springCompression = 0;
    return;
  }

  fireSpring();
}

function fireSpring() {
  const launchForce = 18 + springCompression * 20;

  ball.x = LAUNCH_START_X;
  ball.y = LAUNCH_START_Y;
  ball.launched = true;

  ball.vx = 0;
  ball.vy = -launchForce;
  ball.trail = [];

  launchExitStarted = false;
  launchTransitionFrames = 0;

  springCompression = 0;
  stuckFrames = 0;
  rescueShown = false;

  stuckPrompt.classList.add("hidden");

  soundEffect("launch");
}

launchButton.addEventListener("pointerdown", startSpringCharge);
launchButton.addEventListener("pointerup", releaseSpring);
launchButton.addEventListener("pointercancel", releaseSpring);
launchButton.addEventListener("lostpointercapture", releaseSpring);

window.addEventListener("pointerup", () => {
  if (launchPressed) releaseSpring();
});

// ==========================================
// CONTROLES DE PALETAS
// ==========================================

function pressLeft(e) {
  e.preventDefault();
  leftPressed = true;

  if (leftButton.setPointerCapture) {
    leftButton.setPointerCapture(e.pointerId);
  }
}

function releaseLeft() {
  leftPressed = false;
}

function pressRight(e) {
  e.preventDefault();
  rightPressed = true;

  if (rightButton.setPointerCapture) {
    rightButton.setPointerCapture(e.pointerId);
  }
}

function releaseRight() {
  rightPressed = false;
}

leftButton.addEventListener("pointerdown", pressLeft);
leftButton.addEventListener("pointerup", releaseLeft);
leftButton.addEventListener("pointercancel", releaseLeft);
leftButton.addEventListener("lostpointercapture", releaseLeft);

rightButton.addEventListener("pointerdown", pressRight);
rightButton.addEventListener("pointerup", releaseRight);
rightButton.addEventListener("pointercancel", releaseRight);
rightButton.addEventListener("lostpointercapture", releaseRight);

window.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft" || e.key === "a") leftPressed = true;
  if (e.key === "ArrowRight" || e.key === "d") rightPressed = true;
  if (e.code === "Space") startSpringCharge(e);
});

window.addEventListener("keyup", e => {
  if (e.key === "ArrowLeft" || e.key === "a") leftPressed = false;
  if (e.key === "ArrowRight" || e.key === "d") rightPressed = false;
  if (e.code === "Space") releaseSpring(e);
});

// ==========================================
// COLISION CON PAREDES
// ==========================================

function collideWall(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSq = dx * dx + dy * dy;

  if (!lengthSq) return;

  let t = (
    (ball.x - a.x) * dx +
    (ball.y - a.y) * dy
  ) / lengthSq;

  t = Math.max(0, Math.min(1, t));

  const closestX = a.x + t * dx;
  const closestY = a.y + t * dy;

  let nx = ball.x - closestX;
  let ny = ball.y - closestY;

  const distance = Math.hypot(nx, ny);
  const radius = ball.r + 3;

  if (distance >= radius) return;

  if (distance < 0.001) {
    const length = Math.sqrt(lengthSq);
    nx = -dy / length;
    ny = dx / length;
  } else {
    nx /= distance;
    ny /= distance;
  }

  const dot = ball.vx * nx + ball.vy * ny;

  if (dot < 0) {
    ball.vx -= (1 + WALL_BOUNCE) * dot * nx;
    ball.vy -= (1 + WALL_BOUNCE) * dot * ny;
  }

  ball.x = closestX + nx * (radius + 0.5);
  ball.y = closestY + ny * (radius + 0.5);
}

// ==========================================
// LIMITES DEL CARRIL
// ==========================================

function enforceLaunchLaneWalls() {
  if (!ball.launched || launchExitStarted) return;

  if (
    ball.y > 180 &&
    ball.y < LAUNCH_LANE_BOTTOM + 20
  ) {
    if (ball.x < LAUNCH_LEFT_LIMIT) {
      ball.x = LAUNCH_LEFT_LIMIT;

      if (ball.vx < 0) {
        ball.vx = Math.abs(ball.vx) * 0.35;
      }
    }

    if (ball.x > LAUNCH_RIGHT_LIMIT) {
      ball.x = LAUNCH_RIGHT_LIMIT;

      if (ball.vx > 0) {
        ball.vx = -Math.abs(ball.vx) * 0.35;
      }
    }
  }
}

// ==========================================
// OBSTACULOS CIRCULARES
// ==========================================

function collideBumpers() {
  bumpers.forEach(b => {
    const dx = ball.x - b.x;
    const dy = ball.y - b.y;

    const distance = Math.hypot(dx, dy);
    const minimum = ball.r + b.r;

    if (distance < minimum && distance > 0) {
      const nx = dx / distance;
      const ny = dy / distance;

      const dot = ball.vx * nx + ball.vy * ny;

      if (dot < 0) {
        ball.vx -= 1.9 * dot * nx;
        ball.vy -= 1.9 * dot * ny;
      }

      if (!b.inside) {
        ball.vx += nx * 4.5;
        ball.vy += ny * 4.5;

        updateScore(b.points);
        soundEffect("bumper");

        b.inside = true;
      }

      ball.x = b.x + nx * (minimum + 1);
      ball.y = b.y + ny * (minimum + 1);
    } else {
      b.inside = false;
    }
  });
}

// ==========================================
// OBJETIVOS RECTANGULARES
// ==========================================

function collideTargets() {
  targets.forEach(t => {
    if (t.hit) return;

    const closestX = Math.max(
      t.x,
      Math.min(ball.x, t.x + t.w)
    );

    const closestY = Math.max(
      t.y,
      Math.min(ball.y, t.y + t.h)
    );

    const dx = ball.x - closestX;
    const dy = ball.y - closestY;

    if (dx * dx + dy * dy <= ball.r * ball.r) {
      t.hit = true;

      const distance = Math.hypot(dx, dy) || 1;

      const nx = dx / distance;
      const ny = dy / distance;

      const dot = ball.vx * nx + ball.vy * ny;

      if (dot < 0) {
        ball.vx -= 1.6 * dot * nx;
        ball.vy -= 1.6 * dot * ny;
      }

      ball.x += nx * 3;
      ball.y += ny * 3;

      updateScore(250);
      soundEffect("target");
    }
  });
}

// ==========================================
// PALETAS
// ==========================================

function collideFlipper(f) {
  if (!f.active || f.hit) return;

  const p = getFlipperPoints(f);

  const dx = p.x2 - p.x1;
  const dy = p.y2 - p.y1;

  const lengthSq = dx * dx + dy * dy;

  let t = (
    (ball.x - p.x1) * dx +
    (ball.y - p.y1) * dy
  ) / lengthSq;

  t = Math.max(0, Math.min(1, t));

  const cx = p.x1 + t * dx;
  const cy = p.y1 + t * dy;

  let nx = ball.x - cx;
  let ny = ball.y - cy;

  const distance = Math.hypot(nx, ny);
  const collisionDistance = ball.r + f.thickness;

  if (distance >= collisionDistance || distance === 0) return;

  nx /= distance;
  ny /= distance;

  ball.x = cx + nx * (collisionDistance + 1);
  ball.y = cy + ny * (collisionDistance + 1);

  const dot = ball.vx * nx + ball.vy * ny;

  if (dot < 0) {
    ball.vx -= 1.8 * dot * nx;
    ball.vy -= 1.8 * dot * ny;
  }

  const side = f === flippers.left ? 1 : -1;

  ball.vx += side * 6;
  ball.vy = Math.min(ball.vy, -16);

  f.hit = true;

  updateScore(10);
  soundEffect("flipper");
}

// ==========================================
// SALIDA DEL CARRIL - CORREGIDA
// ==========================================

// La transición ahora comienza antes de tocar
// el extremo superior del carril.

function startLaunchExit() {
  if (launchExitStarted) return;

  launchExitStarted = true;

  // Transición más larga para evitar saltos bruscos.
  launchTransitionFrames = 24;

  launchTransitionStart.x = ball.x;
  launchTransitionStart.y = ball.y;

  ball.vx = 0;
  ball.vy = 0;
  ball.trail = [];
}

function updateLaunchTransition() {
  if (launchTransitionFrames <= 0) return false;

  const total = 24;
  const elapsed = total - launchTransitionFrames + 1;

  const t = elapsed / total;
  const smooth = t * t * (3 - 2 * t);

  // Trayectoria progresiva hacia el interior de la mesa.
  const targetX = 500;
  const targetY = 170;

  ball.x =
    launchTransitionStart.x +
    (targetX - launchTransitionStart.x) * smooth;

  ball.y =
    launchTransitionStart.y +
    (targetY - launchTransitionStart.y) * smooth;

  ball.vx = 0;
  ball.vy = 0;

  launchTransitionFrames--;

  if (launchTransitionFrames <= 0) {
    ball.x = targetX;
    ball.y = targetY;

    ball.vx = -2.5;
    ball.vy = 3.5;

    ball.trail = [];
  }

  return true;
}

// ==========================================
// CONTROL DEL CARRIL
// ==========================================

function keepBallInLaunchLane() {
  if (!ball.launched) return false;

  if (launchExitStarted) return false;

  // No devolver la pelota al resorte automáticamente.
  // Si baja por el carril, continúa con su física.

  if (ball.y > LAUNCH_LANE_BOTTOM + 25) {
    loseBall();
    return true;
  }

  // La salida se activa cuando la pelota llega
  // a la parte superior del carril.
  if (
    ball.vy < 0 &&
    ball.y <= 190 &&
    ball.x >= 526 &&
    ball.x <= 580
  ) {
    startLaunchExit();
    return true;
  }

  return false;
}

// ==========================================
// FISICA PRINCIPAL
// ==========================================

function update() {
  if (!playing) return;

  updateFlippers();

  if (launchPressed && !ball.launched) {
    springCompression = Math.min(
      1,
      springCompression + 0.035
    );
  }

  if (!ball.launched) {
    ball.x = LAUNCH_START_X;
    ball.y = LAUNCH_START_Y;
    ball.vx = 0;
    ball.vy = 0;
    return;
  }

  // Durante la transición se controla únicamente
  // la salida hacia el interior de la mesa.
  if (launchTransitionFrames > 0) {
    updateLaunchTransition();

    ball.trail.push({ x: ball.x, y: ball.y });

    if (ball.trail.length > 12) {
      ball.trail.shift();
    }

    return;
  }

  ball.vy += GRAVITY;

  const speed = Math.hypot(ball.vx, ball.vy);

  if (speed > MAX_BALL_SPEED) {
    ball.vx = ball.vx / speed * MAX_BALL_SPEED;
    ball.vy = ball.vy / speed * MAX_BALL_SPEED;
  }

  // Subpasos para evitar atravesar paredes.
  const steps = Math.max(
    1,
    Math.min(30, Math.ceil(speed / 1.5))
  );

  for (let i = 0; i < steps; i++) {
    ball.x += ball.vx / steps;
    ball.y += ball.vy / steps;

    enforceLaunchLaneWalls();

    // Resolver varias veces las colisiones
    // para reducir penetraciones.
    for (let pass = 0; pass < 2; pass++) {
      collisionWalls.forEach(w => {
        collideWall(w[0], w[1]);
      });
    }

    if (keepBallInLaunchLane()) return;

    if (launchTransitionFrames > 0) return;

    collideBumpers();
    collideTargets();

    collideFlipper(flippers.left);
    collideFlipper(flippers.right);
  }

  ball.vx *= 0.999;
  ball.vy *= 0.999;

  ball.trail.push({ x: ball.x, y: ball.y });

  if (ball.trail.length > 12) {
    ball.trail.shift();
  }

  if (
    ball.y > 835 &&
    ball.x > 220 &&
    ball.x < 380
  ) {
    loseBall();
    return;
  }

  if (
    ball.y > H + ball.r ||
    ball.x < -ball.r ||
    ball.x > W + ball.r
  ) {
    loseBall();
    return;
  }

  const currentSpeed = Math.hypot(ball.vx, ball.vy);

  if (currentSpeed < 0.35) {
    stuckFrames++;
  } else {
    stuckFrames = 0;
  }

  if (stuckFrames > 240 && !rescueShown) {
    rescueShown = true;
    stuckPrompt.classList.remove("hidden");
  }
}

// ==========================================
// DIBUJO DE PALETAS
// ==========================================

function drawFlipper(f) {
  const p = getFlipperPoints(f);

  const angle = f.angle;

  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);

  const half = f.thickness;

  const a = {
    x: p.x1 + nx * half,
    y: p.y1 + ny * half
  };

  const b = {
    x: p.x2 + nx * half * 0.55,
    y: p.y2 + ny * half * 0.55
  };

  const c = {
    x: p.x2 - nx * half * 0.55,
    y: p.y2 - ny * half * 0.55
  };

  const d = {
    x: p.x1 - nx * half,
    y: p.y1 - ny * half
  };

  ctx.save();

  ctx.shadowColor = "#ffb52f";
  ctx.shadowBlur = 14;

  const gradient = ctx.createLinearGradient(
    p.x1, p.y1, p.x2, p.y2
  );

  gradient.addColorStop(0, "#fff1b2");
  gradient.addColorStop(0.35, "#f6bd48");
  gradient.addColorStop(0.7, "#c47a19");
  gradient.addColorStop(1, "#fff0ad");

  ctx.beginPath();

  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);

  ctx.quadraticCurveTo(
    p.x2 + nx * 2,
    p.y2 + ny * 2,
    c.x,
    c.y
  );

  ctx.lineTo(d.x, d.y);

  ctx.quadraticCurveTo(
    p.x1 - nx * 2,
    p.y1 - ny * 2,
    a.x,
    a.y
  );

  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.strokeStyle = "#fff0b2";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(p.x1 + nx * 4, p.y1 + ny * 4);
  ctx.lineTo(p.x2 + nx * 2, p.y2 + ny * 2);

  ctx.strokeStyle = "rgba(255,255,230,0.8)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(f.x, f.y, 7, 0, Math.PI * 2);

  ctx.fillStyle = "#e5a832";
  ctx.fill();

  ctx.strokeStyle = "#fff0b2";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

// ==========================================
// DIBUJO DE PELOTA
// ==========================================

function drawBall() {
  ball.trail.forEach((p, i) => {
    ctx.beginPath();

    ctx.arc(
      p.x,
      p.y,
      ball.r * (i / ball.trail.length) * 0.7,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "rgba(255,220,140,0.25)";
    ctx.fill();
  });

  const gradient = ctx.createRadialGradient(
    ball.x - 4,
    ball.y - 4,
    2,
    ball.x,
    ball.y,
    ball.r + 3
  );

  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.45, "#fff2c9");
  gradient.addColorStop(1, "#c5a15b");

  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);

  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// ==========================================
// FONDO
// ==========================================

function drawBackground() {
  ctx.fillStyle = "#080d20";
  ctx.fillRect(0, 0, W, H);

  if (boardImageLoaded) {
    ctx.drawImage(boardImage, 0, 0, W, H);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      "CARGANDO NEXUS RAY...",
      W / 2,
      H / 2
    );
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  drawBackground();

  drawFlipper(flippers.left);
  drawFlipper(flippers.right);

  drawBall();
}

// ==========================================
// REINICIO DE PELOTA
// ==========================================

function resetBall() {
  ball.x = LAUNCH_START_X;
  ball.y = LAUNCH_START_Y;

  ball.vx = 0;
  ball.vy = 0;

  ball.r = 10;
  ball.launched = false;
  ball.trail = [];

  springCompression = 0;
  launchPressed = false;

  launchExitStarted = false;
  launchTransitionFrames = 0;

  stuckFrames = 0;
  rescueShown = false;

  leftPressed = false;
  rightPressed = false;

  bumpers.forEach(b => {
    b.inside = false;
  });

  flippers.left.angle = flippers.left.restAngle;
  flippers.right.angle = flippers.right.restAngle;

  flippers.left.hit = false;
  flippers.right.hit = false;

  stuckPrompt.classList.add("hidden");
}

// ==========================================
// INICIO DEL JUEGO
// ==========================================

function startGame() {
  score = 0;
  lives = 3;

  scoreElement.textContent = "0";

  updateLives();

  targets.forEach(t => {
    t.hit = false;
  });

  playing = true;

  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  stuckPrompt.classList.add("hidden");

  resetBall();

  playTone(500, 0.15);
}

// ==========================================
// PERDER PELOTA
// ==========================================

function loseBall() {
  if (!playing) return;

  lives--;

  updateLives();

  if (lives <= 0) {
    showGameOver();
  } else {
    resetBall();
  }
}

// ==========================================
// FIN DEL JUEGO
// ==========================================

function showGameOver() {
  playing = false;

  finalScore.textContent = score;

  gameOverScreen.classList.remove("hidden");
  stuckPrompt.classList.add("hidden");

  soundEffect("lose");
}

// ==========================================
// RESCATE
// ==========================================

function rescueBall() {
  if (!playing || !rescueShown) return;

  lives--;

  updateLives();

  if (lives <= 0) {
    showGameOver();
  } else {
    resetBall();
  }
}

// ==========================================
// BOTONES
// ==========================================

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
rescueButton.addEventListener("click", rescueBall);

// ==========================================
// BUCLE PRINCIPAL
// ==========================================

function gameLoop() {
  update();
  draw();

  requestAnimationFrame(gameLoop);
}

// ==========================================
// INICIALIZACION
// ==========================================

playing = false;

startScreen.classList.remove("hidden");
gameOverScreen.classList.add("hidden");
stuckPrompt.classList.add("hidden");

resetBall();
draw();
gameLoop();
