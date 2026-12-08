const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 600;
const H = 900;

let playing = false;
let score = 0;
let lives = 3;
let frame = 0;
let stuckFrames = 0;
let springCompression = 0;

const ball = {
  x: 571,
  y: 770,
  vx: 0,
  vy: 0,
  r: 10,
  launched: false,
  inLaunchLane: true,
  trail: [],
  flipperLock: 0
};

let leftPressed = false;
let rightPressed = false;

let leftAngle = 0.35;
let rightAngle = Math.PI - 0.35;

const leftPivot = { x: 220, y: 790 };
const rightPivot = { x: 380, y: 790 };

const flipperLength = 100.5;
const flipperRadius = 13;

/* =========================
   AUDIO
========================= */

let audioContext = null;
let audioEnabled = true;
let musicTimer = null;
let musicStep = 0;

const melody = [
  659, 784, 988, 784,
  659, 784, 1175, 988,
  880, 784, 659, 784,
  988, 1175, 988, 784
];

const bass = [
  165, 165, 196, 196,
  147, 147, 196, 196
];

function initAudio() {
  if (!audioEnabled) return;

  const AudioAPI =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioAPI) return;

  if (!audioContext) {
    audioContext = new AudioAPI();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
}

function playTone(freq, duration, type, volume, delay = 0) {
  if (!audioEnabled || !audioContext) return;

  const now = audioContext.currentTime + delay;

  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = type || "triangle";
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    now + duration
  );

  osc.connect(gain);
  gain.connect(audioContext.destination);

  osc.start(now);
  osc.stop(now + duration + 0.03);
}

function soundEffect(type) {
  if (!audioEnabled) return;

  initAudio();

  if (!audioContext) return;

  if (type === "bumper") {
    playTone(720, 0.12, "sine", 0.09);
    playTone(1100, 0.16, "triangle", 0.055, 0.04);
  }

  if (type === "target") {
    playTone(880, 0.09, "square", 0.045);
    playTone(1175, 0.13, "triangle", 0.055, 0.07);
  }

  if (type === "flipper") {
    playTone(180, 0.07, "triangle", 0.035);
  }

  if (type === "launch") {
    playTone(260, 0.12, "triangle", 0.07);
    playTone(520, 0.2, "sine", 0.05, 0.06);
    playTone(780, 0.18, "triangle", 0.045, 0.12);
  }

  if (type === "lose") {
    playTone(330, 0.22, "sawtooth", 0.055);
    playTone(220, 0.35, "sawtooth", 0.045, 0.18);
  }

  if (type === "rescue") {
    playTone(440, 0.12, "triangle", 0.06);
    playTone(660, 0.18, "triangle", 0.06, 0.12);
  }
}

async function startMusic() {
  if (!audioEnabled) return;

  initAudio();

  if (!audioContext) return;

  try {
    await audioContext.resume();
  } catch (error) {
    return;
  }

  stopMusic();
  musicStep = 0;

  playTone(523, 0.25, "triangle", 0.08);

  musicTimer = setInterval(() => {
    if (!playing || !audioEnabled) return;

    const note = melody[musicStep % melody.length];

    playTone(note, 0.18, "triangle", 0.045);

    if (musicStep % 2 === 0) {
      const bassNote =
        bass[Math.floor(musicStep / 2) % bass.length];

      playTone(bassNote, 0.22, "sine", 0.04);
    }

    musicStep++;
  }, 190);
}

function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

function createSoundButton() {
  const button = document.createElement("button");

  button.textContent = "🔊 SONIDO ON";

  Object.assign(button.style, {
    position: "absolute",
    top: "50%",
    right: "9px",
    transform: "translateY(-50%)",
    zIndex: "3",
    padding: "8px 9px",
    border: "2px solid #e9bd69",
    borderRadius: "20px",
    background: "#25182c",
    color: "#ffe4a1",
    fontWeight: "bold",
    fontSize: "10px",
    cursor: "pointer"
  });

  button.addEventListener("click", async () => {
    audioEnabled = !audioEnabled;

    if (audioEnabled) {
      initAudio();

      if (audioContext) {
        await audioContext.resume();
      }

      button.textContent = "🔊 SONIDO ON";

      if (playing) startMusic();
    } else {
      stopMusic();
      button.textContent = "🔇 SONIDO OFF";
    }
  });

  document.querySelector(".top-bar").appendChild(button);
}

/* =========================
   ELEMENTOS DEL TABLERO
========================= */

const bumpers = [
  {
    x: 180, y: 190, r: 34,
    power: 13, color: "#f3a63c",
    points: 500, flash: 0, cooldown: 0
  },
  {
    x: 390, y: 190, r: 34,
    power: 13, color: "#e64d63",
    points: 500, flash: 0, cooldown: 0
  },
  {
    x: 285, y: 310, r: 39,
    power: 15, color: "#42c8d8",
    points: 750, flash: 0, cooldown: 0
  },
  {
    x: 145, y: 410, r: 27,
    power: 12, color: "#bd78e8",
    points: 300, flash: 0, cooldown: 0
  },
  {
    x: 430, y: 410, r: 27,
    power: 12, color: "#e8c34f",
    points: 300, flash: 0, cooldown: 0
  }
];

const targets = [
  {
    x: 120, y: 285, r: 19,
    symbol: "7", color: "#ed4d56",
    points: 250, hit: 0
  },
  {
    x: 475, y: 285, r: 19,
    symbol: "★", color: "#f2bd43",
    points: 250, hit: 0
  },
  {
    x: 110, y: 520, r: 21,
    symbol: "♦", color: "#e65c91",
    points: 400, hit: 0
  },
  {
    x: 480, y: 520, r: 21,
    symbol: "♠", color: "#56c7d1",
    points: 400, hit: 0
  },
  {
    x: 300, y: 500, r: 23,
    symbol: "♛", color: "#f0bd54",
    points: 600, hit: 0
  },
  {
    x: 205, y: 600, r: 18,
    symbol: "7", color: "#71d28d",
    points: 300, hit: 0
  },
  {
    x: 395, y: 600, r: 18,
    symbol: "★", color: "#d17be7",
    points: 300, hit: 0
  }
];

/* =========================
   RIELES Y PISTA
========================= */

const walls = [];

function addCurve(points, steps = 3, kind = "normal") {
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];

    for (let j = 0; j < steps; j++) {
      const t1 = j / steps;
      const t2 = (j + 1) / steps;

      walls.push({
        x1: a.x + (b.x - a.x) * t1,
        y1: a.y + (b.y - a.y) * t1,
        x2: a.x + (b.x - a.x) * t2,
        y2: a.y + (b.y - a.y) * t2,
        kind
      });
    }
  }
}

/* Lateral izquierdo */

addCurve([
  {x:105,y:45},
  {x:76,y:100},
  {x:82,y:170},
  {x:112,y:230},
  {x:83,y:300},
  {x:94,y:385},
  {x:66,y:470},
  {x:91,y:560},
  {x:116,y:650},
  {x:151,y:735},
  {x:218,y:820}
]);

/* Lateral derecho con abertura de entrada */

addCurve([
  {x:495,y:45},
  {x:524,y:100}
]);

addCurve([
  {x:518,y:170},
  {x:488,y:230},
  {x:517,y:300},
  {x:506,y:385},
  {x:534,y:470},
  {x:509,y:560},
  {x:484,y:650},
  {x:449,y:735},
  {x:382,y:820}
]);

addCurve([
  {x:105,y:45},
  {x:300,y:45},
  {x:495,y:45}
]);

addCurve([
  {x:105,y:235},
  {x:170,y:220},
  {x:220,y:250},
  {x:245,y:300}
]);

addCurve([
  {x:495,y:235},
  {x:430,y:220},
  {x:380,y:250},
  {x:355,y:300}
]);

addCurve([
  {x:105,y:440},
  {x:160,y:455},
  {x:190,y:495},
  {x:175,y:540}
]);

addCurve([
  {x:495,y:440},
  {x:440,y:455},
  {x:410,y:495},
  {x:425,y:540}
]);

addCurve([
  {x:140,y:650},
  {x:175,y:685},
  {x:205,y:710},
  {x:220,y:745}
]);

addCurve([
  {x:460,y:650},
  {x:425,y:685},
  {x:395,y:710},
  {x:380,y:745}
]);

addCurve([
  {x:218,y:820},
  {x:240,y:832},
  {x:265,y:835}
]);

addCurve([
  {x:382,y:820},
  {x:360,y:832},
  {x:335,y:835}
]);

/* Carril de lanzamiento: pared interior */

addCurve([
  {x:552,y:810},
  {x:552,y:180},
  {x:545,y:155},
  {x:530,y:135},
  {x:510,y:120},
  {x:490,y:115}
], 8, "lane");

/* Carril de lanzamiento: pared exterior */

addCurve([
  {x:590,y:810},
  {x:590,y:130},
  {x:580,y:105},
  {x:560,y:85},
  {x:535,y:75},
  {x:510,y:75}
], 8, "lane");

/* Riel visual y físico de entrada */

addCurve([
  {x:490,y:115},
  {x:475,y:120},
  {x:465,y:135}
], 5, "lane");

const railPath = new Path2D();

walls.forEach(w => {
  railPath.moveTo(w.x1, w.y1);
  railPath.lineTo(w.x2, w.y2);
});

/* =========================
   VIDAS Y PANTALLAS
========================= */

function updateLivesDisplay() {
  const display = document.getElementById("lives");

  if (display) {
    display.textContent = lives;
  }
}

function showGameOver() {
  playing = false;
  stopMusic();

  document.getElementById("finalScore").textContent = score;
  document.getElementById("gameOver").hidden = false;
  document.getElementById("stuckPrompt").hidden = true;
}

/* =========================
   PELOTA Y PARTIDA
========================= */

function resetBall() {
  ball.x = 571;
  ball.y = 770;
  ball.vx = 0;
  ball.vy = 0;
  ball.launched = false;
  ball.inLaunchLane = true;
  ball.trail = [];
  ball.flipperLock = 0;

  springCompression = 0;
  stuckFrames = 0;

  const prompt = document.getElementById("stuckPrompt");

  if (prompt) {
    prompt.hidden = true;
  }
}

function startGame() {
  score = 0;
  lives = 3;
  playing = true;

  leftPressed = false;
  rightPressed = false;

  bumpers.forEach(b => {
    b.flash = 0;
    b.cooldown = 0;
  });

  targets.forEach(t => {
    t.hit = 0;
  });

  resetBall();

  document.getElementById("score").textContent = score;
  document.getElementById("startScreen").hidden = true;
  document.getElementById("gameOver").hidden = true;

  updateLivesDisplay();
  startMusic();
}

function launchBall() {
  if (!playing || ball.launched) return;

  ball.launched = true;
  ball.inLaunchLane = true;

  /* Impulso fuerte del resorte */

  ball.vx = 0;
  ball.vy = -25;

  springCompression = 1;
  stuckFrames = 0;

  document.getElementById("stuckPrompt").hidden = true;

  soundEffect("launch");
}

function endBall() {
  if (!playing) return;

  soundEffect("lose");

  lives--;
  updateLivesDisplay();

  if (lives <= 0) {
    showGameOver();
  } else {
    resetBall();
  }
}

function rescueBall() {
  if (!playing || !ball.launched || stuckFrames < 180) {
    return;
  }

  lives--;
  updateLivesDisplay();

  soundEffect("rescue");

  if (lives <= 0) {
    showGameOver();
  } else {
    resetBall();
  }
}

function addScore(points) {
  score += points;
  document.getElementById("score").textContent = score;
}

/* =========================
   COLISIONES
========================= */

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;

  const len2 = dx * dx + dy * dy;

  let t = len2 === 0 ? 0 :
    ((px - x1) * dx + (py - y1) * dy) / len2;

  t = Math.max(0, Math.min(1, t));

  const x = x1 + t * dx;
  const y = y1 + t * dy;

  const ox = px - x;
  const oy = py - y;

  return {
    dx: ox,
    dy: oy,
    distance: Math.sqrt(ox * ox + oy * oy)
  };
}

function collideWall(w) {
  const margin = ball.r + 12;

  if (
    ball.x < Math.min(w.x1, w.x2) - margin ||
    ball.x > Math.max(w.x1, w.x2) + margin ||
    ball.y < Math.min(w.y1, w.y2) - margin ||
    ball.y > Math.max(w.y1, w.y2) + margin
  ) return;

  const p = distanceToSegment(
    ball.x,
    ball.y,
    w.x1,
    w.y1,
    w.x2,
    w.y2
  );

  const min = w.kind === "lane" ? ball.r + 4 : ball.r + 10;

  if (p.distance < min && p.distance > 0.01) {
    const nx = p.dx / p.distance;
    const ny = p.dy / p.distance;

    const speed = ball.vx * nx + ball.vy * ny;

    ball.x += nx * (min - p.distance);
    ball.y += ny * (min - p.distance);

    if (speed < 0) {
      ball.vx -= 1.85 * speed * nx;
      ball.vy -= 1.85 * speed * ny;
    }
  }
}

function collideCircle(obj, isBumper = false) {
  const dx = ball.x - obj.x;
  const dy = ball.y - obj.y;

  const min = ball.r + obj.r;
  const d2 = dx * dx + dy * dy;

  if (d2 >= min * min || d2 < 0.01) return;

  const d = Math.sqrt(d2);
  const nx = dx / d;
  const ny = dy / d;

  ball.x = obj.x + nx * (min + 1);
  ball.y = obj.y + ny * (min + 1);

  const speed = ball.vx * nx + ball.vy * ny;

  if (isBumper) {
    if (obj.cooldown > 0) return;

    obj.cooldown = 10;

    ball.vx = nx * obj.power + (Math.random() - 0.5) * 2;
    ball.vy = ny * obj.power;

    obj.flash = 12;

    addScore(obj.points);
    soundEffect("bumper");
  } else {
    if (speed < 0) {
      ball.vx -= 1.8 * speed * nx;
      ball.vy -= 1.8 * speed * ny;
    }

    if (obj.hit <= 0) {
      obj.hit = 16;
      addScore(obj.points);
      soundEffect("target");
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
    ball.x,
    ball.y,
    pivot.x,
    pivot.y,
    end.x,
    end.y
  );

  const min = ball.r + flipperRadius;

  if (p.distance >= min || p.distance < 0.01) return;

  const nx = p.dx / p.distance;
  const ny = p.dy / p.distance;

  ball.x += nx * (min - p.distance);
  ball.y += ny * (min - p.distance);

  const speed = ball.vx * nx + ball.vy * ny;

  if (pressed && ball.flipperLock <= 0) {
    ball.vy = -Math.max(
      14,
      Math.abs(ball.vy) * 1.35 + 5
    );

    ball.vx += side * 3.2;

    if (Math.abs(ball.x - pivot.x) > 40) {
      ball.vx += side * 1.2;
    }

    ball.flipperLock = 7;

    soundEffect("flipper");
  } else if (speed < 0) {
    ball.vx -= 1.7 * speed * nx;
    ball.vy -= 1.7 * speed * ny;
  }
}

function updateFlippers() {
  const lt = leftPressed ? -0.65 : 0.35;
  const rt = rightPressed ? Math.PI + 0.65 : Math.PI - 0.35;

  leftAngle += (lt - leftAngle) * 0.32;
  rightAngle += (rt - rightAngle) * 0.32;
}

/* =========================
   FÍSICA DEL LANZADOR CURVO
========================= */

function updateLaunchLane() {
  /*
    La pelota sigue una trayectoria curva:
    empieza a la derecha y se desplaza
    hacia la abertura del tablero.
  */

  const progress = Math.max(
    0,
    Math.min(1, (770 - ball.y) / 625)
  );

  const targetX = 571 - progress * 71;

  const correction = (targetX - ball.x) * 0.055;

  ball.vx += correction;
  ball.vx = Math.max(-7, Math.min(7, ball.vx));

  /*
    Al llegar a la curva superior,
    sale del carril y entra al tablero.
  */

  if (ball.y <= 125 && ball.x <= 515) {
    ball.inLaunchLane = false;

    ball.x = 500;
    ball.y = 125;

    ball.vx = -7.5;
    ball.vy = 2.5;

    ball.trail = [];

    soundEffect("target");
  }
}

/* =========================
   ACTUALIZACIÓN DEL JUEGO
========================= */

function update() {
  frame++;

  updateFlippers();

  springCompression *= 0.82;

  if (springCompression < 0.01) {
    springCompression = 0;
  }

  bumpers.forEach(b => {
    if (b.flash > 0) b.flash--;
    if (b.cooldown > 0) b.cooldown--;
  });

  targets.forEach(t => {
    if (t.hit > 0) t.hit--;
  });

  if (!playing || !ball.launched) return;

  if (ball.flipperLock > 0) {
    ball.flipperLock--;
  }

  ball.trail.push({
    x: ball.x,
    y: ball.y
  });

  if (ball.trail.length > 7) {
    ball.trail.shift();
  }

  ball.vy += 0.23;
  ball.vx *= 0.998;
  ball.vy *= 0.998;

  const speed = Math.hypot(ball.vx, ball.vy);
  const substeps = Math.max(1, Math.ceil(speed / 4));

  for (let i = 0; i < substeps; i++) {
    ball.x += ball.vx / substeps;
    ball.y += ball.vy / substeps;

    walls.forEach(collideWall);

    if (ball.inLaunchLane) {
      updateLaunchLane();
      continue;
    }

    bumpers.forEach(b => collideCircle(b, true));
    targets.forEach(t => collideCircle(t, false));

    collideFlipper(
      leftPivot,
      leftAngle,
      leftPressed,
      -1
    );

    collideFlipper(
      rightPivot,
      rightAngle,
      rightPressed,
      1
    );

    if (ball.x < 50) {
      ball.x = 50;
      ball.vx = Math.abs(ball.vx) * 0.85;
    }

    if (ball.x > 540) {
      ball.x = 540;
      ball.vx = -Math.abs(ball.vx) * 0.85;
    }

    if (ball.y < 35) {
      ball.y = 35;
      ball.vy = Math.abs(ball.vy) * 0.8;
    }

    /*
      Única zona de pérdida:
      el espacio central entre las paletas.
    */

    if (ball.y + ball.r >= 835) {
      if (ball.x > 265 && ball.x < 335) {
        endBall();
        return;
      } else {
        ball.y = 835 - ball.r;
        ball.vy = -Math.max(
          4,
          Math.abs(ball.vy) * 0.75
        );
      }
    }

    if (ball.y > 870) {
      ball.y = 870;
      ball.vy = -Math.max(
        4,
        Math.abs(ball.vy) * 0.7
      );
    }
  }

  /* Detección de pelota trabada */

  const currentSpeed = Math.hypot(ball.vx, ball.vy);

  if (currentSpeed < 0.45) {
    stuckFrames++;
  } else {
    stuckFrames = 0;
  }

  if (stuckFrames >= 180) {
    document.getElementById("stuckPrompt").hidden = false;
  }
}

/* =========================
   DIBUJO DEL TABLERO
========================= */

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, W, H);

  g.addColorStop(0, "#291b35");
  g.addColorStop(0.5, "#101b31");
  g.addColorStop(1, "#321c29");

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(255,190,90,0.06)";
  ctx.fillRect(115, 55, 370, 770);

  ctx.strokeStyle = "rgba(238,185,95,0.15)";
  ctx.lineWidth = 2;
  ctx.strokeRect(115, 55, 370, 770);
}

function drawLaunchLane() {
  ctx.save();

  /* Fondo del carril */

  const gradient = ctx.createLinearGradient(500, 0, 590, 0);

  gradient.addColorStop(0, "#211629");
  gradient.addColorStop(0.5, "#493047");
  gradient.addColorStop(1, "#171322");

  ctx.fillStyle = gradient;

  ctx.beginPath();
  ctx.moveTo(552, 810);
  ctx.lineTo(552, 180);
  ctx.quadraticCurveTo(545, 145, 510, 120);
  ctx.lineTo(490, 115);
  ctx.lineTo(510, 75);
  ctx.quadraticCurveTo(565, 65, 590, 130);
  ctx.lineTo(590, 810);
  ctx.closePath();
  ctx.fill();

  /* Riel interior curvo */

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.strokeStyle = "#b77d3e";
  ctx.lineWidth = 5;

  ctx.beginPath();
  ctx.moveTo(552, 810);
  ctx.lineTo(552, 180);
  ctx.quadraticCurveTo(545, 145, 510, 120);
  ctx.lineTo(490, 115);
  ctx.stroke();

  /* Riel exterior curvo */

  ctx.beginPath();
  ctx.moveTo(590, 810);
  ctx.lineTo(590, 130);
  ctx.quadraticCurveTo(580, 90, 535, 75);
  ctx.lineTo(510, 75);
  ctx.stroke();

  /* Brillo de los rieles */

  ctx.strokeStyle = "rgba(255,220,150,0.45)";
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.moveTo(561, 795);
  ctx.lineTo(561, 185);
  ctx.stroke();

  /* Entrada al tablero */

  ctx.shadowColor = "#f6c46c";
  ctx.shadowBlur = 14;
  ctx.strokeStyle = "#ffe0a0";
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.arc(493, 125, 13, 0, Math.PI * 2);
  ctx.stroke();

  ctx.shadowBlur = 0;

  ctx.fillStyle = "#f1c36e";
  ctx.font = "bold 10px Arial";
  ctx.textAlign = "center";
  ctx.fillText("ENTRADA", 510, 165);

  ctx.fillText("LANZADOR", 571, 690);

  /* Resorte */

  drawSpring();

  ctx.restore();
}

function drawSpring() {
  ctx.save();

  const baseY = 865;
  const topY = 815 + springCompression * 18;
  const centerX = 571;

  ctx.strokeStyle = "#d7a54f";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";

  ctx.shadowColor = "#f6bd5d";
  ctx.shadowBlur = 9;

  ctx.beginPath();
  ctx.moveTo(centerX, baseY);

  const coils = 7;
  const height = baseY - topY;

  for (let i = 0; i <= coils; i++) {
    const y = baseY - (height / coils) * i;
    const x = centerX + (i % 2 === 0 ? -9 : 9);

    ctx.lineTo(x, y);
  }

  ctx.lineTo(centerX, topY);
  ctx.stroke();

  ctx.shadowBlur = 0;

  ctx.fillStyle = "#e9bd69";
  ctx.fillRect(553, 865, 36, 8);

  ctx.restore();
}

function drawRails() {
  ctx.save();

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.lineWidth = 19;
  ctx.strokeStyle = "#5b301d";
  ctx.shadowColor = "#e6a43f";
  ctx.shadowBlur = 8;
  ctx.stroke(railPath);

  ctx.shadowBlur = 0;
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#e9bd69";
  ctx.stroke(railPath);

  ctx.restore();
}

function drawBumpers() {
  bumpers.forEach(b => {
    ctx.save();

    const pulse = b.flash > 0
      ? 1.2
      : 1 + Math.sin(frame * 0.06) * 0.02;

    ctx.translate(b.x, b.y);
    ctx.scale(pulse, pulse);

    ctx.shadowColor = b.color;
    ctx.shadowBlur = b.flash > 0 ? 25 : 10;

    ctx.fillStyle = "#171629";
    ctx.beginPath();
    ctx.arc(0, 0, b.r + 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 7;
    ctx.strokeStyle = b.color;
    ctx.stroke();

    const g = ctx.createRadialGradient(
      -9, -10, 2,
      0, 0, b.r
    );

    g.addColorStop(0, "#fff4d2");
    g.addColorStop(0.25, b.color);
    g.addColorStop(1, "#38243b");

    ctx.fillStyle = g;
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

    const scale = t.hit > 0 ? 1.22 : 1;

    ctx.translate(t.x, t.y);
    ctx.scale(scale, scale);

    ctx.shadowColor = t.color;
    ctx.shadowBlur = t.hit > 0 ? 20 : 7;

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
  const ramps = [
    [[105,235],[170,220],[220,250],[245,300]],
    [[495,235],[430,220],[380,250],[355,300]],
    [[105,440],[160,455],[190,495],[175,540]],
    [[495,440],[440,455],[410,495],[425,540]]
  ];

  ctx.save();

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ramps.forEach((points, i) => {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);

    for (let j = 1; j < points.length; j++) {
      ctx.lineTo(points[j][0], points[j][1]);
    }

    ctx.strokeStyle = "#e9b95d";
    ctx.lineWidth = 11;
    ctx.shadowColor = "#ffbf50";
    ctx.shadowBlur = 9;
    ctx.stroke();

    ctx.strokeStyle = i % 2 ? "#8f4e38" : "#396e86";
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
  ctx.shadowBlur = 12;

  ctx.beginPath();
  ctx.moveTo(pivot.x, pivot.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  ctx.lineWidth = 17;
  ctx.strokeStyle = color;
  ctx.shadowBlur = 6;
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
    ctx.arc(
      p.x,
      p.y,
      2 + i * 0.55,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = `rgba(255,211,123,${i / 12})`;
    ctx.fill();
  });

  ctx.save();

  ctx.shadowColor = "#fff3ce";
  ctx.shadowBlur = 12;

  const g = ctx.createRadialGradient(
    ball.x - 4,
    ball.y - 5,
    1,
    ball.x,
    ball.y,
    ball.r + 2
  );

  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.45, "#dce8f5");
  g.addColorStop(1, "#64758e");

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#fff";
  ctx.stroke();

  ctx.restore();
}

function drawDecorations() {
  ctx.save();

  for (let i = 0; i < 9; i++) {
    const y = 100 + i * 78;

    ctx.fillStyle = frame % 40 < 20
      ? "#ffcf69"
      : "#f18a4c";

    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 9;

    ctx.beginPath();
    ctx.arc(83 + Math.sin(i) * 8, y, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(517 - Math.sin(i) * 8, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  drawBackground();
  drawLaunchLane();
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

    ctx.fillText("PRESIONÁ LANZAR", 571, 735);

    ctx.restore();
  }
}

/* =========================
   BUCLE DEL JUEGO
========================= */

let lastTime = null;
let accumulator = 0;
let lastDraw = 0;

const STEP = 1000 / 60;
const DRAW_INTERVAL = 1000 / 60;

function gameLoop(timestamp) {
  if (lastTime === null) {
    lastTime = timestamp;
    lastDraw = timestamp;
  }

  let delta = timestamp - lastTime;
  lastTime = timestamp;

  if (delta > 100) delta = 100;
  if (delta < 0) delta = 0;

  accumulator += delta;

  while (accumulator >= STEP) {
    update();
    accumulator -= STEP;
  }

  if (timestamp - lastDraw >= DRAW_INTERVAL) {
    draw();
    lastDraw = timestamp;
  }

  requestAnimationFrame(gameLoop);
}

/* =========================
   CONTROLES
========================= */

function bindHold(id, setter) {
  const el = document.getElementById(id);

  if (!el) return;

  el.addEventListener("pointerdown", e => {
    e.preventDefault();

    setter(true);

    if (el.setPointerCapture) {
      el.setPointerCapture(e.pointerId);
    }
  });

  const release = e => {
    e.preventDefault();
    setter(false);
  };

  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);

  el.addEventListener("lostpointercapture", () => {
    setter(false);
  });
}

bindHold("leftFlipper", v => leftPressed = v);
bindHold("rightFlipper", v => rightPressed = v);

const launchButton = document.getElementById("launchButton");

if (launchButton) {
  launchButton.addEventListener("pointerdown", e => {
    e.preventDefault();
    launchBall();
  });
}

const startButton = document.getElementById("startButton");

if (startButton) {
  startButton.addEventListener("click", startGame);
}

const restartButton = document.getElementById("restartButton");

if (restartButton) {
  restartButton.addEventListener("click", startGame);
}

const rescueButton = document.getElementById("rescueButton");

if (rescueButton) {
  rescueButton.addEventListener("click", rescueBall);
}

window.addEventListener("keydown", e => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") {
    leftPressed = true;
  }

  if (e.code === "ArrowRight" || e.code === "KeyD") {
    rightPressed = true;
  }

  if (e.code === "Space") {
    launchBall();
  }
});

window.addEventListener("keyup", e => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") {
    leftPressed = false;
  }

  if (e.code === "ArrowRight" || e.code === "KeyD") {
    rightPressed = false;
  }
});

/* =========================
   INICIO
========================= */

createSoundButton();
updateLivesDisplay();
resetBall();
draw();

requestAnimationFrame(gameLoop);
