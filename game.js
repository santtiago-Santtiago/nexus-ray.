
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreDisplay = document.getElementById("score");
const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOver");
const finalScore = document.getElementById("finalScore");

const W = 600;
const H = 900;

let running = false;
let score = 0;
let ball;
let leftPressed = false;
let rightPressed = false;
let launched = false;
let animationId;
let lastTime = 0;

const bumpers = [
  { x: 190, y: 255, r: 39, points: 100, cooldown: 0 },
  { x: 405, y: 285, r: 39, points: 100, cooldown: 0 },
  { x: 300, y: 405, r: 46, points: 150, cooldown: 0 },
  { x: 150, y: 510, r: 31, points: 100, cooldown: 0 },
  { x: 450, y: 510, r: 31, points: 100, cooldown: 0 },
  { x: 245, y: 610, r: 29, points: 100, cooldown: 0 },
  { x: 355, y: 610, r: 29, points: 100, cooldown: 0 }
];

const bonuses = [
  { x: 300, y: 165, r: 19, points: 500, active: true, cooldown: 0 },
  { x: 115, y: 380, r: 17, points: 250, active: true, cooldown: 0 },
  { x: 485, y: 380, r: 17, points: 250, active: true, cooldown: 0 },
  { x: 300, y: 535, r: 18, points: 500, active: true, cooldown: 0 },
  { x: 175, y: 690, r: 16, points: 300, active: true, cooldown: 0 },
  { x: 425, y: 690, r: 16, points: 300, active: true, cooldown: 0 }
];

const obstacles = [
  { x: 125, y: 175, w: 75, h: 15, angle: 0.45, cooldown: 0 },
  { x: 475, y: 175, w: 75, h: 15, angle: -0.45, cooldown: 0 },
  { x: 145, y: 335, w: 105, h: 16, angle: -0.45, cooldown: 0 },
  { x: 455, y: 335, w: 105, h: 16, angle: 0.45, cooldown: 0 },
  { x: 300, y: 485, w: 115, h: 16, angle: 0, cooldown: 0 },
  { x: 300, y: 705, w: 95, h: 16, angle: 0, cooldown: 0 }
];

const leftFlipper = {
  x: 190,
  y: 765,
  length: 120,
  endX: 310,
  endY: 765
};

const rightFlipper = {
  x: 410,
  y: 765,
  length: 120,
  endX: 290,
  endY: 765
};

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();

  if (!rect.width || !rect.height) return;

  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);

  ctx.setTransform(
    canvas.width / W, 0,
    0, canvas.height / H,
    0, 0
  );

  draw();
}

window.addEventListener("resize", resizeCanvas);

function resetBall() {
  ball = {
    x: 490,
    y: 760,
    vx: 0,
    vy: 0,
    r: 13,
    active: false,
    inLane: true
  };

  launched = false;
}

function resetBonuses() {
  bumpers.forEach(b => b.cooldown = 0);

  bonuses.forEach(b => {
    b.active = true;
    b.cooldown = 0;
  });

  obstacles.forEach(o => o.cooldown = 0);
}

function startGame() {
  score = 0;
  running = true;
  leftPressed = false;
  rightPressed = false;

  scoreDisplay.textContent = "000000";

  startScreen.hidden = true;
  gameOverScreen.hidden = true;

  resetBonuses();
  resetBall();

  draw();
}

function launchBall() {
  if (!running || launched) return;

  launched = true;
  ball.active = true;
  ball.inLane = true;
  ball.vx = 0;
  ball.vy = -15;
}

function addScore(points) {
  score += points;
  scoreDisplay.textContent = String(score).padStart(6, "0");
}

function endGame() {
  running = false;
  leftPressed = false;
  rightPressed = false;

  finalScore.textContent = "PUNTUACIÓN: " + score;
  gameOverScreen.hidden = false;
}

function roundedRect(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);

  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }

  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

// ================================
// ESCENARIO DE LA NAVE
// ================================

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 600, 900);
  gradient.addColorStop(0, "#253b4d");
  gradient.addColorStop(0.5, "#101e2b");
  gradient.addColorStop(1, "#060d16");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Estructura exterior
  ctx.fillStyle = "#101c28";
  ctx.beginPath();
  ctx.moveTo(35, 25);
  ctx.lineTo(565, 25);
  ctx.lineTo(535, 855);
  ctx.lineTo(65, 855);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#526b7e";
  ctx.lineWidth = 5;
  ctx.stroke();

  // Paneles laterales
  ctx.strokeStyle = "#31495b";
  ctx.lineWidth = 2;

  for (let y = 90; y < 820; y += 115) {
    ctx.beginPath();
    ctx.moveTo(42, y);
    ctx.lineTo(558, y);
    ctx.stroke();
  }

  // Pista principal
  const floor = ctx.createLinearGradient(70, 70, 530, 830);
  floor.addColorStop(0, "#354b5b");
  floor.addColorStop(0.45, "#172a39");
  floor.addColorStop(1, "#0b1824");

  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.moveTo(105, 75);
  ctx.lineTo(465, 75);
  ctx.lineTo(465, 820);
  ctx.lineTo(75, 820);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#8296a4";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Carril de lanzamiento
  ctx.fillStyle = "#172c3c";
  ctx.fillRect(470, 75, 42, 745);

  ctx.strokeStyle = "#7893a4";
  ctx.lineWidth = 3;
  ctx.strokeRect(470, 75, 42, 745);

  ctx.strokeStyle = "#8b9eaa";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(470, 185);
  ctx.lineTo(512, 185);
  ctx.stroke();

  // Marcas del suelo
  ctx.strokeStyle = "#6c8797";
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 2;

  for (let y = 140; y < 800; y += 75) {
    ctx.beginPath();
    ctx.moveTo(90, y);
    ctx.lineTo(455, y);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  // Luces laterales
  for (let y = 160; y < 760; y += 120) {
    roundedRect(83, y, 9, 35, 3, "#64869b");
    roundedRect(450, y, 9, 35, 3, "#64869b");
  }

  // Reactor superior
  roundedRect(190, 95, 220, 48, 12, "#142838", "#7893a4");

  ctx.fillStyle = "#b1a078";
  ctx.font = "bold 15px Arial";
  ctx.textAlign = "center";
  ctx.fillText("REACTOR NEXUS", 300, 125);

  // Indicador del carril
  ctx.fillStyle = "#b3c8d4";
  ctx.font = "bold 10px Arial";
  ctx.save();
  ctx.translate(491, 410);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("LAUNCH SYSTEM", 0, 0);
  ctx.restore();
}

// ================================
// OBSTÁCULOS
// ================================

function drawObstacles() {
  obstacles.forEach(o => {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle);

    roundedRect(
      -o.w / 2 + 5,
      -o.h / 2 + 7,
      o.w,
      o.h,
      7,
      "#050a10"
    );

    const metal = ctx.createLinearGradient(0, -o.h, 0, o.h);
    metal.addColorStop(0, "#c3cbd0");
    metal.addColorStop(0.45, "#516879");
    metal.addColorStop(1, "#182938");

    roundedRect(
      -o.w / 2,
      -o.h / 2,
      o.w,
      o.h,
      7,
      metal,
      "#a3b3bd"
    );

    ctx.restore();
  });
}

// ================================
// BUMPERS
// ================================

function drawBumpers() {
  bumpers.forEach((b, index) => {
    ctx.beginPath();
    ctx.ellipse(
      b.x + 5,
      b.y + 9,
      b.r,
      b.r * 0.82,
      0,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#03070c";
    ctx.fill();

    const metal = ctx.createRadialGradient(
      b.x - 12,
      b.y - 15,
      3,
      b.x,
      b.y,
      b.r
    );

    metal.addColorStop(0, "#d0d6d9");
    metal.addColorStop(0.3, "#708696");
    metal.addColorStop(0.7, "#263b4b");
    metal.addColorStop(1, "#09121b");

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = metal;
    ctx.fill();

    ctx.strokeStyle = "#9aafbd";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.43, 0, Math.PI * 2);
    ctx.fillStyle = index % 2 === 0 ? "#7ba4b8" : "#b38b5e";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(b.x - 5, b.y - 6, b.r * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = "#e5f0f4";
    ctx.fill();
  });
}

// ================================
// BONUS
// ================================

function drawBonuses() {
  bonuses.forEach(b => {
    if (!b.active) return;

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = "#b9a477";
    ctx.lineWidth = 3;
    ctx.stroke();

    const glow = ctx.createRadialGradient(
      b.x - 4, b.y - 5, 2,
      b.x, b.y, b.r
    );

    glow.addColorStop(0, "#fff5cf");
    glow.addColorStop(0.35, "#d3ae72");
    glow.addColorStop(1, "#4d3b29");

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    ctx.fillStyle = "#fff4d8";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";
    ctx.fillText("+", b.x, b.y + 5);
  });
}

// ================================
// PALETAS
// ================================

function drawFlipper(f, isLeft, pressed) {
  const angle = isLeft
    ? (pressed ? -0.55 : 0.15)
    : (pressed ? Math.PI + 0.55 : Math.PI - 0.15);

  const endX = f.x + Math.cos(angle) * f.length;
  const endY = f.y + Math.sin(angle) * f.length;

  f.endX = endX;
  f.endY = endY;

  ctx.beginPath();
  ctx.moveTo(f.x, f.y + 7);
  ctx.lineTo(endX, endY + 7);
  ctx.strokeStyle = "#050a10";
  ctx.lineWidth = 25;
  ctx.lineCap = "round";
  ctx.stroke();

  const metal = ctx.createLinearGradient(
    f.x, f.y - 15,
    endX, endY + 15
  );

  metal.addColorStop(0, "#d5dce0");
  metal.addColorStop(0.5, "#728b9b");
  metal.addColorStop(1, "#293f50");

  ctx.beginPath();
  ctx.moveTo(f.x, f.y);
  ctx.lineTo(endX, endY);
  ctx.strokeStyle = metal;
  ctx.lineWidth = 22;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(f.x, f.y, 17, 0, Math.PI * 2);
  ctx.fillStyle = "#b7c4ca";
  ctx.fill();
}

// ================================
// BOLITA
// ================================

function drawBall() {
  if (!ball) return;

  ctx.beginPath();
  ctx.ellipse(
    ball.x + 5,
    ball.y + 9,
    ball.r,
    ball.r * 0.55,
    0,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = "#03070b";
  ctx.fill();

  const gradient = ctx.createRadialGradient(
    ball.x - 5,
    ball.y - 7,
    2,
    ball.x,
    ball.y,
    ball.r
  );

  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.2, "#c7d8e1");
  gradient.addColorStop(0.55, "#718b9c");
  gradient.addColorStop(1, "#172532");

  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.strokeStyle = "#dceaf0";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ball.x - 4, ball.y - 5, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
}

// ================================
// DESAGÜE CENTRAL
// ================================

function drawDrain() {
  ctx.fillStyle = "#02060a";
  ctx.beginPath();
  ctx.ellipse(300, 838, 48, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#8299a8";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(300, 838, 48, 17, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#182d3c";
  ctx.beginPath();
  ctx.ellipse(300, 838, 37, 10, 0, 0, Math.PI * 2);
  ctx.fill();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  drawBackground();
  drawObstacles();
  drawBonuses();
  drawBumpers();
  drawDrain();

  drawFlipper(leftFlipper, true, leftPressed);
  drawFlipper(rightFlipper, false, rightPressed);

  drawBall();
}

// ================================
// COLISIONES
// ================================

function collideWalls() {
  // Pared izquierda
  if (ball.x < 90 + ball.r) {
    ball.x = 90 + ball.r;
    ball.vx = Math.abs(ball.vx) * 0.85;
  }

  // Pared derecha de la zona principal
  if (!ball.inLane && ball.x > 460 - ball.r && ball.y > 185) {
    ball.x = 460 - ball.r;
    ball.vx = -Math.abs(ball.vx) * 0.85;
  }

  // Pared superior
  if (ball.y < 80 + ball.r) {
    ball.y = 80 + ball.r;
    ball.vy = Math.abs(ball.vy) * 0.85;
  }

  // Laterales inferiores
  if (ball.y > 805 && (ball.x < 250 || ball.x > 350)) {
    ball.y = 805;
    ball.vy = -Math.abs(ball.vy) * 0.8;
  }
}

function collideBumpers() {
  bumpers.forEach(b => {
    const dx = ball.x - b.x;
    const dy = ball.y - b.y;
    const distance = Math.hypot(dx, dy);
    const minDistance = ball.r + b.r * 0.72;

    if (distance < minDistance && distance > 0) {
      const nx = dx / distance;
      const ny = dy / distance;

      ball.x = b.x + nx * minDistance;
      ball.y = b.y + ny * minDistance;

      const speed = ball.vx * nx + ball.vy * ny;

      if (speed < 0) {
        ball.vx -= 2 * speed * nx;
        ball.vy -= 2 * speed * ny;
      }

      ball.vx += nx * 2.5;
      ball.vy += ny * 2.5;

      if (b.cooldown <= 0) {
        addScore(b.points);
        b.cooldown = 18;
      }
    }

    if (b.cooldown > 0) b.cooldown--;
  });
}

function collideBonuses() {
  bonuses.forEach(b => {
    if (!b.active) return;

    const dx = ball.x - b.x;
    const dy = ball.y - b.y;
    const distance = Math.hypot(dx, dy);

    if (distance < ball.r + b.r && distance > 0) {
      const nx = dx / distance;
      const ny = dy / distance;

      ball.x = b.x + nx * (ball.r + b.r);
      ball.y = b.y + ny * (ball.r + b.r);

      const speed = ball.vx * nx + ball.vy * ny;

      if (speed < 0) {
        ball.vx -= 2 * speed * nx;
        ball.vy -= 2 * speed * ny;
      }

      addScore(b.points);
      b.active = false;
    }
  });
}

function collideObstacles() {
  obstacles.forEach(o => {
    // Aproximación de colisión para las barras
    const dx = ball.x - o.x;
    const dy = ball.y - o.y;

    if (
      Math.abs(dx) < o.w / 2 + ball.r &&
      Math.abs(dy) < o.h / 2 + ball.r
    ) {
      if (Math.abs(dx) / (o.w / 2 + ball.r) >
          Math.abs(dy) / (o.h / 2 + ball.r)) {
        ball.vx = dx > 0
          ? Math.abs(ball.vx) + 2
          : -Math.abs(ball.vx) - 2;
      } else {
        ball.vy = dy > 0
          ? Math.abs(ball.vy) + 2
          : -Math.abs(ball.vy) - 2;
      }

      if (o.cooldown <= 0) {
        addScore(25);
        o.cooldown = 15;
      }
    }

    if (o.cooldown > 0) o.cooldown--;
  });
}

function collideFlipper(f, pressed, isLeft) {
  const dx = f.endX - f.x;
  const dy = f.endY - f.y;
  const lengthSq = dx * dx + dy * dy;

  let t = (
    (ball.x - f.x) * dx +
    (ball.y - f.y) * dy
  ) / lengthSq;

  t = Math.max(0, Math.min(1, t));

  const px = f.x + t * dx;
  const py = f.y + t * dy;

  const distance = Math.hypot(ball.x - px, ball.y - py);

  if (distance < ball.r + 13 && distance > 0) {
    const nx = (ball.x - px) / distance;
    const ny = (ball.y - py) / distance;

    ball.x = px + nx * (ball.r + 14);
    ball.y = py + ny * (ball.r + 14);

    if (pressed) {
      ball.vx += isLeft ? 2.5 : -2.5;
      ball.vy = -Math.max(8, Math.abs(ball.vy) + 7);
      addScore(10);
    } else {
      const speed = ball.vx * nx + ball.vy * ny;

      if (speed < 0) {
        ball.vx -= 1.7 * speed * nx;
        ball.vy -= 1.7 * speed * ny;
      }
    }
  }
}

// ================================
// MOVIMIENTO
// ================================

function update() {
  if (!running || !ball.active) return;

  // Carril de lanzamiento
  if (ball.inLane) {
    ball.y += ball.vy;

    if (ball.y < 185) {
      ball.inLane = false;
      ball.x = 455;
      ball.vx = -5;
      ball.vy = -5;
    }

    return;
  }

  // Gravedad
  ball.vy += 0.18;

  ball.x += ball.vx;
  ball.y += ball.vy;

  // Rozamiento
  ball.vx *= 0.998;
  ball.vy *= 0.999;

  collideWalls();
  collideBumpers();
  collideBonuses();
  collideObstacles();

  collideFlipper(leftFlipper, leftPressed, true);
  collideFlipper(rightFlipper, rightPressed, false);

  // Velocidad máxima
  const speed = Math.hypot(ball.vx, ball.vy);

  if (speed > 19) {
    ball.vx *= 19 / speed;
    ball.vy *= 19 / speed;
  }

  // SOLO SE PIERDE POR EL HUECO CENTRAL
  if (ball.y > 850 && ball.x > 250 && ball.x < 350) {
    endGame();
    return;
  }

  // Si llega al borde inferior fuera del hueco, rebota
  if (ball.y > 810 && (ball.x <= 250 || ball.x >= 350)) {
    ball.y = 810;
    ball.vy = -Math.abs(ball.vy) * 0.8;
  }

  ball.x = Math.max(90, Math.min(510, ball.x));
}

// ================================
// BUCLE DEL JUEGO
// ================================

function loop(time = 0) {
  if (!running) return;

  const delta = lastTime ? Math.min((time - lastTime) / 16.67, 2) : 1;
  lastTime = time;

  for (let i = 0; i < Math.ceil(delta); i++) {
    update();
  }

  draw();

  if (running) {
    animationId = requestAnimationFrame(loop);
  }
}

function beginLoop() {
  cancelAnimationFrame(animationId);
  lastTime = 0;
  loop();
}

// ================================
// CONTROLES TÁCTILES
// ================================

function setButton(buttonId, side) {
  const button = document.getElementById(buttonId);

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);

    if (side === "left") leftPressed = true;
    if (side === "right") rightPressed = true;
  });

  ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => {
    button.addEventListener(type, () => {
      if (side === "left") leftPressed = false;
      if (side === "right") rightPressed = false;
    });
  });
}

setButton("leftFlipper", "left");
setButton("rightFlipper", "right");

document.getElementById("launchButton").addEventListener("pointerdown", event => {
  event.preventDefault();
  launchBall();
});

document.getElementById("startButton").addEventListener("click", () => {
  startGame();
  beginLoop();
});

document.getElementById("restartButton").addEventListener("click", () => {
  startGame();
  beginLoop();
});

// Preparar pantalla
resetBall();
resizeCanvas();
