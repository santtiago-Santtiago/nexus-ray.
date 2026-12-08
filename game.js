
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 600;
const H = 900;

let playing = false;
let score = 0;
let lives = 3;
let frame = 0;

const backgroundImage = new Image();
let backgroundLoaded = false;

backgroundImage.onload = () => backgroundLoaded = true;
backgroundImage.onerror = () => backgroundLoaded = false;
backgroundImage.src = "./file_00000000c014820e995cb2a525b0ca6e.png";

const ball = {
  x: 300,
  y: 760,
  vx: 0,
  vy: 0,
  r: 10,
  launched: false,
  trail: []
};

let leftPressed = false;
let rightPressed = false;

let leftAngle = 0.35;
let rightAngle = Math.PI - 0.35;

const leftPivot = { x: 220, y: 790 };
const rightPivot = { x: 380, y: 790 };

const flipperLength = 112;
const flipperRadius = 13;

const bumpers = [
  { x: 180, y: 190, r: 34, power: 13, color: "#f3a63c", points: 500 },
  { x: 390, y: 190, r: 34, power: 13, color: "#e64d63", points: 500 },
  { x: 285, y: 310, r: 39, power: 15, color: "#42c8d8", points: 750 },
  { x: 145, y: 410, r: 27, power: 12, color: "#bd78e8", points: 300 },
  { x: 430, y: 410, r: 27, power: 12, color: "#e8c34f", points: 300 }
];

const targets = [
  { x: 120, y: 285, r: 19, symbol: "7", color: "#ed4d56", points: 250, hit: 0 },
  { x: 475, y: 285, r: 19, symbol: "★", color: "#f2bd43", points: 250, hit: 0 },
  { x: 110, y: 520, r: 21, symbol: "♦", color: "#e65c91", points: 400, hit: 0 },
  { x: 480, y: 520, r: 21, symbol: "♠", color: "#56c7d1", points: 400, hit: 0 },
  { x: 300, y: 500, r: 23, symbol: "♛", color: "#f0bd54", points: 600, hit: 0 },
  { x: 205, y: 600, r: 18, symbol: "7", color: "#71d28d", points: 300, hit: 0 },
  { x: 395, y: 600, r: 18, symbol: "★", color: "#d17be7", points: 300, hit: 0 }
];

const walls = [];

function addLine(x1, y1, x2, y2) {
  walls.push({ x1, y1, x2, y2 });
}

function addCurve(points, steps = 14) {
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];

    for (let j = 0; j < steps; j++) {
      const t1 = j / steps;
      const t2 = (j + 1) / steps;

      const x1 = a.x + (b.x - a.x) * t1;
      const y1 = a.y + (b.y - a.y) * t1;
      const x2 = a.x + (b.x - a.x) * t2;
      const y2 = a.y + (b.y - a.y) * t2;

      addLine(x1, y1, x2, y2);
    }
  }
}

// Laterales curvos de la máquina
addCurve([
  { x: 105, y: 45 },
  { x: 76, y: 100 },
  { x: 82, y: 170 },
  { x: 112, y: 230 },
  { x: 83, y: 300 },
  { x: 94, y: 385 },
  { x: 66, y: 470 },
  { x: 91, y: 560 },
  { x: 116, y: 650 },
  { x: 151, y: 735 },
  { x: 218, y: 820 }
]);

addCurve([
  { x: 495, y: 45 },
  { x: 524, y: 100 },
  { x: 518, y: 170 },
  { x: 488, y: 230 },
  { x: 517, y: 300 },
  { x: 506, y: 385 },
  { x: 534, y: 470 },
  { x: 509, y: 560 },
  { x: 484, y: 650 },
  { x: 449, y: 735 },
  { x: 382, y: 820 }
]);

// Rampas curvas interiores
addCurve([
  { x: 105, y: 235 },
  { x: 170, y: 220 },
  { x: 220, y: 250 },
  { x: 245, y: 300 }
]);

addCurve([
  { x: 495, y: 235 },
  { x: 430, y: 220 },
  { x: 380, y: 250 },
  { x: 355, y: 300 }
]);

addCurve([
  { x: 105, y: 440 },
  { x: 160, y: 455 },
  { x: 190, y: 495 },
  { x: 175, y: 540 }
]);

addCurve([
  { x: 495, y: 440 },
  { x: 440, y: 455 },
  { x: 410, y: 495 },
  { x: 425, y: 540 }
]);

// Rampas inferiores
addCurve([
  { x: 140, y: 650 },
  { x: 175, y: 685 },
  { x: 205, y: 710 },
  { x: 220, y: 745 }
]);

addCurve([
  { x: 460, y: 650 },
  { x: 425, y: 685 },
  { x: 395, y: 710 },
  { x: 380, y: 745 }
]);

// Paredes de protección del desagüe
addCurve([
  { x: 150, y: 735 },
  { x: 190, y: 770 },
  { x: 240, y: 800 }
]);

addCurve([
  { x: 450, y: 735 },
  { x: 410, y: 770 },
  { x: 360, y: 800 }
]);

function resetBall() {
  ball.x = 300;
  ball.y = 755;
  ball.vx = 0;
  ball.vy = 0;
  ball.launched = false;
  ball.trail = [];
}

function startGame() {
  score = 0;
  lives = 3;
  playing = true;

  bumpers.forEach(b => b.flash = 0);
  targets.forEach(t => t.hit = 0);

  resetBall();

  document.getElementById("score").textContent = score;
  document.getElementById("startScreen").hidden = true;
  document.getElementById("gameOver").hidden = true;
}

function launchBall() {
  if (!playing || ball.launched) return;

  ball.launched = true;
  ball.vx = (Math.random() - 0.5) * 2;
  ball.vy = -16.5;
}

function endBall() {
  lives--;

  if (lives <= 0) {
    playing = false;
    document.getElementById("finalScore").textContent =
      "PUNTUACIÓN: " + score;
    document.getElementById("gameOver").hidden = false;
  } else {
    resetBall();
  }
}

function addScore(points) {
  score += points;
  document.getElementById("score").textContent = score;
}

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;

  let t = len2 === 0 ? 0 :
    ((px - x1) * dx + (py - y1) * dy) / len2;

  t = Math.max(0, Math.min(1, t));

  const x = x1 + t * dx;
  const y = y1 + t * dy;

  return {
    x,
    y,
    dx: px - x,
    dy: py - y,
    distance: Math.hypot(px - x, py - y)
  };
}

function collideWall(wall) {
  const p = distanceToSegment(
    ball.x, ball.y,
    wall.x1, wall.y1,
    wall.x2, wall.y2
  );

  const minDistance = ball.r + 5;

  if (p.distance < minDistance && p.distance > 0.001) {
    const nx = p.dx / p.distance;
    const ny = p.dy / p.distance;

    const speed = ball.vx * nx + ball.vy * ny;

    ball.x += nx * (minDistance - p.distance);

    if (speed < 0) {
      ball.vx -= 1.85 * speed * nx;
      ball.vy -= 1.85 * speed * ny;
    }
  }
}

function collideCircle(obj, bumper = false) {
  const dx = ball.x - obj.x;
  const dy = ball.y - obj.y;
  const distance = Math.hypot(dx, dy);
  const minDistance = ball.r + obj.r;

  if (distance >= minDistance || distance < 0.001) return;

  const nx = dx / distance;
  const ny = dy / distance;

  ball.x = obj.x + nx * (minDistance + 1);
  ball.y = obj.y + ny * (minDistance + 1);

  const speed = ball.vx * nx + ball.vy * ny;

  if (bumper) {
    const power = obj.power || 12;

    ball.vx = nx * power + (Math.random() - 0.5) * 2;
    ball.vy = ny * power;

    obj.flash = 12;
    addScore(obj.points);
  } else {
    if (speed < 0) {
      ball.vx -= 1.8 * speed * nx;
      ball.vy -= 1.8 * speed * ny;
    }

    if (obj.hit <= 0) {
      obj.hit = 16;
      addScore(obj.points);
    }
  }
}

function getFlipperEnd(pivot, angle) {
  return {
    x: pivot.x + Math.cos(angle) * flipperLength,
    y: pivot.y + Math.sin(angle) * flipperLength
  };
}

function collideFlipper(pivot, angle, pressed, side) {
  const end = getFlipperEnd(pivot, angle);

  const p = distanceToSegment(
    ball.x, ball.y,
    pivot.x, pivot.y,
    end.x, end.y
  );

  const minDistance = ball.r + flipperRadius;

  if (p.distance >= minDistance || p.distance < 0.001) return;

  const nx = p.dx / p.distance;
  const ny = p.dy / p.distance;

  ball.x += nx * (minDistance - p.distance);

  const speed = ball.vx * nx + ball.vy * ny;

  if (pressed) {
    // Impulso fuerte de las paletas activadas
    ball.vy = -Math.max(14, Math.abs(ball.vy) * 1.35 + 5);
    ball.vx += side * 2.8;

    if (Math.abs(ball.x - pivot.x) > 40) {
      ball.vx += side * 1.4;
    }
  } else if (speed < 0) {
    ball.vx -= 1.7 * speed * nx;
    ball.vy -= 1.7 * speed * ny;
  }
}

function updateFlippers() {
  const leftTarget = leftPressed ? -0.65 : 0.35;
  const rightTarget = rightPressed ? Math.PI + 0.65 : Math.PI - 0.35;

  leftAngle += (leftTarget - leftAngle) * 0.32;
  rightAngle += (rightTarget - rightAngle) * 0.32;
}

function update() {
  frame++;
  updateFlippers();

  bumpers.forEach(b => {
    if (b.flash > 0) b.flash--;
  });

  targets.forEach(t => {
    if (t.hit > 0) t.hit--;
  });

  if (!playing || !ball.launched) return;

  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 8) ball.trail.shift();

  ball.vy += 0.23;

  ball.vx *= 0.998;
  ball.vy *= 0.998;

  ball.x += ball.vx;
  ball.y += ball.vy;

  // Laterales de la pista
  walls.forEach(collideWall);

  // Choques con bumpers
  bumpers.forEach(b => collideCircle(b, true));

  // Objetivos y premios
  targets.forEach(t => collideCircle(t, false));

  // Paletas
  collideFlipper(leftPivot, leftAngle, leftPressed, -1);
  collideFlipper(rightPivot, rightAngle, rightPressed, 1);

  // Bordes superiores
  if (ball.x < 40) {
    ball.x = 40;
    ball.vx = Math.abs(ball.vx) * 0.8;
  }

  if (ball.x > 560) {
    ball.x = 560;
    ball.vx = -Math.abs(ball.vx) * 0.8;
  }

  if (ball.y < 35) {
    ball.y = 35;
    ball.vy = Math.abs(ball.vy) * 0.8;
  }

  // Desagüe central: solamente se pierde por el hueco
  if (ball.y + ball.r >= 835) {
    if (ball.x > 265 && ball.x < 335) {
      endBall();
    } else {
      ball.y = 835 - ball.r;
      ball.vy = -Math.max(4, Math.abs(ball.vy) * 0.75);
    }
  }

  // Protección por si la pelota sale de la máquina
  if (ball.y > 880) {
    endBall();
  }
}

function drawBackground() {
  if (backgroundLoaded) {
    ctx.drawImage(backgroundImage, 0, 0, W, H);

    // Oscurecimiento suave para que se vean las piezas
    ctx.fillStyle = "rgba(8, 8, 20, 0.22)";
    ctx.fillRect(0, 0, W, H);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, 600, 900);
    gradient.addColorStop(0, "#291b35");
    gradient.addColorStop(0.5, "#101b31");
    gradient.addColorStop(1, "#321c29");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawRails() {
  ctx.save();

  // Borde exterior curvo
  ctx.lineWidth = 19;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#5b301d";
  ctx.shadowColor = "#e6a43f";
  ctx.shadowBlur = 12;

  walls.forEach(w => {
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();
  });

  ctx.shadowBlur = 0;
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#e9bd69";

  walls.forEach(w => {
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();
  });

  ctx.restore();
}

function drawBumpers() {
  bumpers.forEach(b => {
    ctx.save();

    const pulse = b.flash > 0 ? 1.25 : 1 + Math.sin(frame * 0.06) * 0.025;

    ctx.translate(b.x, b.y);
    ctx.scale(pulse, pulse);

    ctx.shadowColor = b.color;
    ctx.shadowBlur = b.flash > 0 ? 35 : 15;

    ctx.fillStyle = "#171629";
    ctx.beginPath();
    ctx.arc(0, 0, b.r + 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 7;
    ctx.strokeStyle = b.color;
    ctx.stroke();

    const gradient = ctx.createRadialGradient(-9, -10, 2, 0, 0, b.r);
    gradient.addColorStop(0, "#fff4d2");
    gradient.addColorStop(0.25, b.color);
    gradient.addColorStop(1, "#38243b");

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, b.r - 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff";
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦", 0, 1);

    ctx.restore();
  });
}

function drawTargets() {
  targets.forEach(t => {
    ctx.save();

    const scale = t.hit > 0 ? 1.3 : 1;

    ctx.translate(t.x, t.y);
    ctx.scale(scale, scale);

    ctx.shadowColor = t.color;
    ctx.shadowBlur = t.hit > 0 ? 28 : 9;

    ctx.fillStyle = "#20192b";
    ctx.beginPath();
    ctx.arc(0, 0, t.r + 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = t.color;
    ctx.stroke();

    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(0, 0, t.r - 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff8e5";
    ctx.font = "bold 22px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(t.symbol, 0, 1);

    ctx.restore();
  });
}

function drawRamps() {
  const rampSets = [
    [
      [105, 235], [170, 220], [220, 250], [245, 300]
    ],
    [
      [495, 235], [430, 220], [380, 250], [355, 300]
    ],
    [
      [105, 440], [160, 455], [190, 495], [175, 540]
    ],
    [
      [495, 440], [440, 455], [410, 495], [425, 540]
    ]
  ];

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  rampSets.forEach((points, index) => {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);

    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }

    ctx.strokeStyle = "#e9b95d";
    ctx.lineWidth = 11;
    ctx.shadowColor = "#ffbf50";
    ctx.shadowBlur = 12;
    ctx.stroke();

    ctx.strokeStyle = index % 2 ? "#8f4e38" : "#396e86";
    ctx.lineWidth = 5;
    ctx.shadowBlur = 0;
    ctx.stroke();
  });

  ctx.restore();
}

function drawFlipper(pivot, angle, color) {
  const end = getFlipperEnd(pivot, angle);

  ctx.save();

  ctx.lineCap = "round";
  ctx.lineWidth = flipperRadius * 2;
  ctx.strokeStyle = "#251827";
  ctx.shadowColor = color;
  ctx.shadowBlur = 17;

  ctx.beginPath();
  ctx.moveTo(pivot.x, pivot.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  ctx.lineWidth = 17;
  ctx.strokeStyle = color;
  ctx.shadowBlur = 8;

  ctx.beginPath();
  ctx.moveTo(pivot.x, pivot.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffe4a1";
  ctx.beginPath();
  ctx.arc(pivot.x, pivot.y, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDrain() {
  ctx.save();

  ctx.fillStyle = "#090b18";
  ctx.beginPath();
  ctx.moveTo(240, 835);
  ctx.lineTo(265, 805);
  ctx.lineTo(335, 805);
  ctx.lineTo(360, 835);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#e3ae58";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(265, 835);
  ctx.lineTo(265, 805);
  ctx.moveTo(335, 835);
  ctx.lineTo(335, 805);
  ctx.stroke();

  ctx.restore();
}

function drawBall() {
  ball.trail.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3 + i * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 211, 123, ${i / 14})`;
    ctx.fill();
  });

  ctx.save();

  ctx.shadowColor = "#fff3ce";
  ctx.shadowBlur = 18;

  const gradient = ctx.createRadialGradient(
    ball.x - 4, ball.y - 5, 1,
    ball.x, ball.y, ball.r + 2
  );

  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.45, "#dce8f5");
  gradient.addColorStop(1, "#64758e");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.restore();
}

function drawDecorations() {
  ctx.save();

  // Luces laterales
  for (let i = 0; i < 9; i++) {
    const y = 100 + i * 78;

    ctx.fillStyle = frame % 40 < 20 ? "#ffcf69" : "#f18a4c";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 13;

    ctx.beginPath();
    ctx.arc(83 + Math.sin(i) * 8, y, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(517 - Math.sin(i) * 8, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.shadowBlur = 0;
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  drawBackground();
  drawDecorations();
  drawRails();
  drawRamps();
  drawDrain();
  drawBumpers();
  drawTargets();

  drawFlipper(leftPivot, leftAngle, "#e7a64e");
  drawFlipper(rightPivot, rightAngle, "#e7a64e");

  drawBall();

  if (!ball.launched && playing) {
    ctx.save();
    ctx.fillStyle = "#fff0c7";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";
    ctx.fillText("PRESIONÁ LANZAR", 300, 720);
    ctx.restore();
  }
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// Controles táctiles
function bindHold(id, setter) {
  const element = document.getElementById(id);

  element.addEventListener("pointerdown", event => {
    event.preventDefault();
    setter(true);
    element.setPointerCapture(event.pointerId);
  });

  const release = event => {
    event.preventDefault();
    setter(false);
  };

  element.addEventListener("pointerup", release);
  element.addEventListener("pointercancel", release);
  element.addEventListener("lostpointercapture", () => setter(false));
}

bindHold("leftFlipper", value => leftPressed = value);
bindHold("rightFlipper", value => rightPressed = value);

document.getElementById("launchButton").addEventListener("pointerdown", event => {
  event.preventDefault();
  launchBall();
});

document.getElementById("startButton").addEventListener("click", startGame);
document.getElementById("restartButton").addEventListener("click", startGame);

// Teclado
window.addEventListener("keydown", event => {
  if (event.code === "ArrowLeft" || event.code === "KeyA") {
    leftPressed = true;
  }

  if (event.code === "ArrowRight" || event.code === "KeyD") {
    rightPressed = true;
  }

  if (event.code === "Space") {
    launchBall();
  }
});

window.addEventListener("keyup", event => {
  if (event.code === "ArrowLeft" || event.code === "KeyA") {
    leftPressed = false;
  }

  if (event.code === "ArrowRight" || event.code === "KeyD") {
    rightPressed = false;
  }
});

resetBall();
gameLoop();
