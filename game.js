

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const startScreen = document.getElementById("startScreen");
const gameOver = document.getElementById("gameOver");
const finalScore = document.getElementById("finalScore");

const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const leftButton = document.getElementById("leftFlipper");
const rightButton = document.getElementById("rightFlipper");
const launchButton = document.getElementById("launchButton");

const W = 600;
const H = 900;

let score = 0;
let running = false;
let launched = false;
let animationId = null;
let leftPressed = false;
let rightPressed = false;

const ball = {
  x: 520,
  y: 770,
  r: 13,
  vx: 0,
  vy: 0,
  inLane: true
};

const bumpers = [
  { x: 300, y: 230, r: 34, points: 150, pulse: 0 },
  { x: 180, y: 360, r: 29, points: 100, pulse: 0 },
  { x: 420, y: 360, r: 29, points: 100, pulse: 0 },
  { x: 300, y: 485, r: 31, points: 150, pulse: 0 },
  { x: 165, y: 570, r: 25, points: 100, pulse: 0 },
  { x: 435, y: 570, r: 25, points: 100, pulse: 0 },
  { x: 300, y: 650, r: 27, points: 150, pulse: 0 }
];

const bonuses = [
  { x: 300, y: 145, r: 13, points: 500, cooldown: 0 },
  { x: 115, y: 275, r: 12, points: 250, cooldown: 0 },
  { x: 485, y: 275, r: 12, points: 250, cooldown: 0 },
  { x: 300, y: 390, r: 13, points: 300, cooldown: 0 },
  { x: 115, y: 690, r: 12, points: 250, cooldown: 0 },
  { x: 485, y: 690, r: 12, points: 250, cooldown: 0 }
];

const obstacles = [
  { x: 300, y: 305, w: 115, h: 15, angle: 0.25 },
  { x: 190, y: 455, w: 85, h: 13, angle: -0.45 },
  { x: 410, y: 455, w: 85, h: 13, angle: 0.45 },
  { x: 205, y: 755, w: 70, h: 13, angle: 0.35 },
  { x: 395, y: 755, w: 70, h: 13, angle: -0.35 }
];

const leftFlipper = {
  x: 180, y: 790, length: 145,
  angle: -0.08, endX: 324, endY: 778
};

const rightFlipper = {
  x: 420, y: 790, length: 145,
  angle: Math.PI + 0.08, endX: 276, endY: 778
};

function addScore(points) {
  score += points;
  scoreText.textContent = String(score).padStart(6, "0");
}

function resetGame() {
  score = 0;
  scoreText.textContent = "000000";

  ball.x = 520;
  ball.y = 770;
  ball.vx = 0;
  ball.vy = 0;
  ball.inLane = true;

  launched = false;
  leftPressed = false;
  rightPressed = false;

  bumpers.forEach(b => b.pulse = 0);
  bonuses.forEach(b => b.cooldown = 0);

  leftFlipper.angle = -0.08;
  rightFlipper.angle = Math.PI + 0.08;

  startScreen.hidden = true;
  gameOver.hidden = true;

  running = true;

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
  }

  animationId = requestAnimationFrame(loop);
}

function launchBall() {
  if (!running || launched) return;

  launched = true;
  ball.inLane = true;
  ball.vx = 0;
  ball.vy = -16;
}

function endGame() {
  running = false;
  launched = false;

  gameOver.hidden = false;
  finalScore.textContent = "PUNTUACIÓN: " + score;

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 600, 900);
  gradient.addColorStop(0, "#172b37");
  gradient.addColorStop(0.5, "#0d1c27");
  gradient.addColorStop(1, "#101820");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Estructura exterior
  ctx.fillStyle = "#263b47";
  ctx.beginPath();
  ctx.moveTo(90, 70);
  ctx.lineTo(465, 70);
  ctx.lineTo(465, 850);
  ctx.lineTo(135, 850);
  ctx.lineTo(90, 780);
  ctx.closePath();
  ctx.fill();

  // Interior de la nave
  ctx.fillStyle = "#0b1721";
  ctx.beginPath();
  ctx.moveTo(105, 85);
  ctx.lineTo(450, 85);
  ctx.lineTo(450, 825);
  ctx.lineTo(150, 825);
  ctx.lineTo(105, 765);
  ctx.closePath();
  ctx.fill();

  // Paneles metálicos
  ctx.strokeStyle = "#49616c";
  ctx.lineWidth = 3;

  for (let y = 120; y < 800; y += 110) {
    ctx.beginPath();
    ctx.moveTo(115, y);
    ctx.lineTo(440, y);
    ctx.stroke();
  }

  // Luces laterales
  ctx.fillStyle = "#3d8290";

  for (let y = 150; y < 790; y += 100) {
    ctx.fillRect(98, y, 5, 34);
    ctx.fillRect(455, y, 5, 34);
  }

  // Carril de lanzamiento
  ctx.fillStyle = "#1d3440";
  ctx.fillRect(485, 100, 65, 720);

  ctx.strokeStyle = "#52727c";
  ctx.lineWidth = 4;
  ctx.strokeRect(485, 100, 65, 720);

  ctx.strokeStyle = "#3c8290";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(500, 110);
  ctx.lineTo(500, 805);
  ctx.moveTo(535, 110);
  ctx.lineTo(535, 805);
  ctx.stroke();

  // Detalles mecánicos
  ctx.fillStyle = "#344b57";

  for (let y = 180; y < 760; y += 140) {
    ctx.fillRect(120, y, 25, 12);
    ctx.fillRect(420, y, 25, 12);
  }

  // Paredes de la pista
  ctx.strokeStyle = "#78919a";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(90, 80);
  ctx.lineTo(90, 790);
  ctx.lineTo(145, 850);

  ctx.moveTo(465, 80);
  ctx.lineTo(465, 790);
  ctx.lineTo(450, 850);
  ctx.stroke();

  // Cierre inferior, dejando solo un hueco central pequeño
  ctx.strokeStyle = "#78919a";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(145, 850);
  ctx.lineTo(282, 850);

  ctx.moveTo(318, 850);
  ctx.lineTo(450, 850);
  ctx.stroke();
}

function drawBumpers() {
  bumpers.forEach(b => {
    ctx.save();

    ctx.shadowBlur = b.pulse > 0 ? 22 : 12;
    ctx.shadowColor = "#4d9baa";

    ctx.fillStyle = "#263f4b";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#78aab3";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = "#4d8793";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.48, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    if (b.pulse > 0) b.pulse--;
  });
}

function drawBonuses() {
  bonuses.forEach(b => {
    // Los bonus permanecen siempre en el tablero
    ctx.save();

    ctx.shadowBlur = b.cooldown > 0 ? 22 : 10;
    ctx.shadowColor = "#d49b56";

    ctx.fillStyle = "#5b4932";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d6a65f";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff0c9";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    if (b.cooldown > 0) b.cooldown--;
  });
}

function drawObstacles() {
  obstacles.forEach(o => {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle);

    ctx.fillStyle = "#405965";
    ctx.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);

    ctx.strokeStyle = "#8ba1a8";
    ctx.lineWidth = 3;
    ctx.strokeRect(-o.w / 2, -o.h / 2, o.w, o.h);

    ctx.restore();
  });
}

function drawFlipper(f, color) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);

  ctx.shadowBlur = 12;
  ctx.shadowColor = color;

  ctx.fillStyle = "#9aadb2";
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(f.length - 8, -6);
  ctx.lineTo(f.length, 0);
  ctx.lineTo(f.length - 8, 6);
  ctx.lineTo(0, 9);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#d2e0df";
  ctx.beginPath();
  ctx.arc(8, 0, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  f.endX = f.x + Math.cos(f.angle) * f.length;
  f.endY = f.y + Math.sin(f.angle) * f.length;
}

function drawBall() {
  const gradient = ctx.createRadialGradient(
    ball.x - 5, ball.y - 6, 2,
    ball.x, ball.y, ball.r
  );

  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.35, "#b8d8dc");
  gradient.addColorStop(1, "#587b86");

  ctx.save();
  ctx.shadowBlur = 18;
  ctx.shadowColor = "#80cbd3";

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  drawBackground();
  drawObstacles();
  drawBumpers();
  drawBonuses();

  drawFlipper(leftFlipper, "#6ca9b4");
  drawFlipper(rightFlipper, "#6ca9b4");

  drawBall();
}

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;

  let t = ((px - x1) * dx + (py - y1) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t));

  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;

  return Math.hypot(px - closestX, py - closestY);
}

function collideFlipper(f, pressed, side) {
  const distance = distanceToSegment(
    ball.x, ball.y,
    f.x, f.y,
    f.endX, f.endY
  );

  if (distance < ball.r + 10 && ball.vy > 0) {
    ball.vy = pressed ? -14 : -9;
    ball.vx += side === "left" ? 2.5 : -2.5;
    ball.y = Math.min(ball.y, f.y - 18);
  }
}

function updateFlippers() {
  const leftTarget = leftPressed ? -0.58 : -0.08;
  const rightTarget = rightPressed ? Math.PI + 0.58 : Math.PI + 0.08;

  leftFlipper.angle += (leftTarget - leftFlipper.angle) * 0.35;
  rightFlipper.angle += (rightTarget - rightFlipper.angle) * 0.35;
}

function collideBumpers() {
  bumpers.forEach(b => {
    const dx = ball.x - b.x;
    const dy = ball.y - b.y;
    const distance = Math.hypot(dx, dy);

    if (distance < ball.r + b.r) {
      const angle = Math.atan2(dy, dx);
      const force = 9;

      ball.vx = Math.cos(angle) * force;
      ball.vy = Math.sin(angle) * force;

      ball.x = b.x + Math.cos(angle) * (ball.r + b.r + 2);
      ball.y = b.y + Math.sin(angle) * (ball.r + b.r + 2);

      b.pulse = 12;
      addScore(b.points);
    }
  });
}

function collideBonuses() {
  bonuses.forEach(b => {
    const distance = Math.hypot(ball.x - b.x, ball.y - b.y);

    if (distance < ball.r + b.r && b.cooldown <= 0) {
      addScore(b.points);

      // Evita sumar puntos muchas veces en el mismo contacto
      b.cooldown = 35;

      const angle = Math.atan2(ball.y - b.y, ball.x - b.x);
      ball.vx += Math.cos(angle) * 4;
      ball.vy -= 3;
    }
  });
}

function collideObstacles() {
  obstacles.forEach(o => {
    const dx = ball.x - o.x;
    const dy = ball.y - o.y;

    if (
      Math.abs(dx) < o.w / 2 + ball.r &&
      Math.abs(dy) < o.h / 2 + ball.r
    ) {
      ball.vy *= -0.9;
      ball.vx += dx > 0 ? 2 : -2;
      ball.y += dy > 0 ? 5 : -5;
    }
  });
}

function updateBall() {
  if (!launched) return;

  if (ball.inLane) {
    ball.y += ball.vy;

    if (ball.y < 180) {
      ball.inLane = false;
      ball.x = 445;
      ball.vx = -5;
      ball.vy = 3;
    }

    return;
  }

  ball.vy += 0.22;
  ball.x += ball.vx;
  ball.y += ball.vy;

  ball.vx *= 0.997;
  ball.vy *= 0.997;

  // Pared izquierda
  if (ball.x < 105 + ball.r) {
    ball.x = 105 + ball.r;
    ball.vx = Math.abs(ball.vx) * 0.85;
  }

  // Pared derecha
  if (ball.x > 450 - ball.r) {
    ball.x = 450 - ball.r;
    ball.vx = -Math.abs(ball.vx) * 0.85;
  }

  // Pared superior
  if (ball.y < 90 + ball.r) {
    ball.y = 90 + ball.r;
    ball.vy = Math.abs(ball.vy) * 0.8;
  }

  // Protección de la parte inferior
  // Solo existe una salida central entre las paletas
  if (ball.y > 850) {
    if (ball.x > 282 && ball.x < 318) {
      endGame();
      return;
    }

    ball.y = 850;
    ball.vy = -Math.abs(ball.vy) * 0.7;

    if (ball.x <= 282) {
      ball.vx = Math.min(Math.abs(ball.vx) + 2, 10);
    } else {
      ball.vx = -Math.min(Math.abs(ball.vx) + 2, 10);
    }
  }

  collideBumpers();
  collideBonuses();
  collideObstacles();

  collideFlipper(leftFlipper, leftPressed, "left");
  collideFlipper(rightFlipper, rightPressed, "right");

  ball.vx = Math.max(-16, Math.min(16, ball.vx));
  ball.vy = Math.max(-18, Math.min(18, ball.vy));
}

function loop() {
  if (!running) return;

  updateFlippers();
  updateBall();
  draw();

  if (running) {
    animationId = requestAnimationFrame(loop);
  }
}

function setFlipper(button, side) {
  const press = e => {
    e.preventDefault();

    if (side === "left") leftPressed = true;
    if (side === "right") rightPressed = true;
  };

  const release = e => {
    e.preventDefault();

    if (side === "left") leftPressed = false;
    if (side === "right") rightPressed = false;
  };

  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointerleave", release);
  button.addEventListener("pointercancel", release);
}

setFlipper(leftButton, "left");
setFlipper(rightButton, "right");

startButton.addEventListener("click", resetGame);
restartButton.addEventListener("click", resetGame);

launchButton.addEventListener("click", launchBall);

draw();
