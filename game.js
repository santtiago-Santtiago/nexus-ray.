
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 600;
const H = 900;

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

let playing = false;
let score = 0;
let lives = 3;
let soundEnabled = true;
let audioContext = null;
let leftPressed = false;
let rightPressed = false;
let springCompression = 0;
let stuckFrames = 0;
let rescueShown = false;

// Progreso independiente del carril de lanzamiento
let launchProgress = 0;

const ball = {
  x: 570,
  y: 770,
  vx: 0,
  vy: 0,
  r: 10,
  launched: false,
  inLaunchLane: false,
  trail: []
};

const bumpers = [
  {x:180,y:190,r:32,color:"#d5a94e",points:100},
  {x:390,y:190,r:32,color:"#4bd3c8",points:100},
  {x:285,y:330,r:38,color:"#c56a9b",points:150},
  {x:155,y:470,r:27,color:"#66a8df",points:100},
  {x:420,y:470,r:27,color:"#d5a94e",points:100}
];

const targets = [
  {x:115,y:290,w:55,h:18,hit:false},
  {x:430,y:290,w:55,h:18,hit:false},
  {x:120,y:390,w:42,h:18,hit:false},
  {x:438,y:390,w:42,h:18,hit:false},
  {x:285,y:545,w:70,h:18,hit:false}
];

const walls = [
  [{x:45,y:70},{x:45,y:760}],
  [{x:45,y:760},{x:85,y:830}],
  [{x:45,y:70},{x:495,y:45}],

  // Abertura derecha del carril
  [{x:495,y:45},{x:520,y:90}],
  [{x:520,y:260},{x:545,y:350}],
  [{x:545,y:350},{x:535,y:510}],
  [{x:535,y:510},{x:500,y:680}],
  [{x:500,y:680},{x:450,y:800}],

  // Rampas interiores
  [{x:85,y:150},{x:220,y:100}],
  [{x:220,y:100},{x:335,y:125}],
  [{x:335,y:125},{x:455,y:95}],
  [{x:80,y:350},{x:130,y:310}],
  [{x:130,y:310},{x:190,y:335}],
  [{x:390,y:335},{x:460,y:310}],
  [{x:460,y:310},{x:505,y:350}],
  [{x:80,y:590},{x:145,y:630}],
  [{x:455,y:630},{x:515,y:585}],

  // Guías inferiores
  [{x:85,y:830},{x:205,y:770}],
  [{x:395,y:770},{x:450,y:800}]
];

// Paredes físicas del carril derecho curvo
const extraCollisionWalls = [
  // Lateral interior
  [{x:552,y:810},{x:552,y:250}],
  [{x:552,y:250},{x:550,y:205}],
  [{x:550,y:205},{x:520,y:175}],
  [{x:520,y:175},{x:485,y:150}],

  // Lateral exterior
  [{x:590,y:810},{x:590,y:230}],
  [{x:590,y:230},{x:590,y:130}],
  [{x:590,y:130},{x:550,y:105}],
  [{x:550,y:105},{x:490,y:85}]
];

const collisionWalls = walls.concat(extraCollisionWalls);

const flippers = {
  left: {
    x:205,
    y:770,
    length:80,
    angle:0.25,
    active:false,
    contactLock:false
  },
  right: {
    x:395,
    y:770,
    length:80,
    angle:Math.PI-0.25,
    active:false,
    contactLock:false
  }
};

function updateScore(amount) {
  score += amount;
  scoreElement.textContent = score;
}

function updateLives() {
  livesElement.textContent = lives;
}

function playTone(frequency,duration,type="sine",volume=0.04) {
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

    gain.gain.setValueAtTime(volume,audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch(error) {
    console.log("Audio no disponible");
  }
}

function soundEffect(kind) {
  if (kind === "bumper") {
    playTone(650,0.15);
    setTimeout(() => playTone(900,0.12),50);
  }

  if (kind === "target") {
    playTone(500,0.12,"triangle");
    setTimeout(() => playTone(750,0.15,"triangle"),80);
  }

  if (kind === "flipper") {
    playTone(180,0.08,"square",0.025);
  }

  if (kind === "launch") {
    playTone(90,0.25,"sawtooth",0.07);
    setTimeout(() => playTone(420,0.2),100);
  }

  if (kind === "lose") {
    playTone(130,0.4,"triangle");
  }
}

soundButton.addEventListener("click",() => {
  soundEnabled = !soundEnabled;
  soundButton.textContent = soundEnabled ? "🔊" : "🔇";
  if (soundEnabled) playTone(500,0.1);
});

function resetBall() {
  ball.x = 570;
  ball.y = 770;
  ball.vx = 0;
  ball.vy = 0;
  ball.launched = false;
  ball.inLaunchLane = false;
  ball.trail = [];

  launchProgress = 0;
  springCompression = 0;
  stuckFrames = 0;
  rescueShown = false;

  flippers.left.contactLock = false;
  flippers.right.contactLock = false;

  leftPressed = false;
  rightPressed = false;

  stuckPrompt.classList.add("hidden");
}

function startGame() {
  score = 0;
  lives = 3;

  scoreElement.textContent = "0";
  updateLives();

  targets.forEach(target => target.hit = false);

  playing = true;

  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  stuckPrompt.classList.add("hidden");

  resetBall();
  draw();

  playTone(500,0.15);
}

function showGameOver() {
  playing = false;
  finalScore.textContent = score;

  gameOverScreen.classList.remove("hidden");
  stuckPrompt.classList.add("hidden");

  soundEffect("lose");
}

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

function launchBall() {
  if (!playing || ball.launched) return;

  ball.launched = true;
  ball.inLaunchLane = true;

  ball.vx = 0;
  ball.vy = 0;

  launchProgress = 0;
  ball.trail = [];

  springCompression = 1;

  stuckPrompt.classList.add("hidden");

  soundEffect("launch");
}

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

startButton.addEventListener("click",startGame);
restartButton.addEventListener("click",startGame);
launchButton.addEventListener("click",launchBall);
rescueButton.addEventListener("click",rescueBall);

// Controles táctiles
const leftButton = document.getElementById("leftFlipper");
const rightButton = document.getElementById("rightFlipper");

leftButton.addEventListener("pointerdown",e => {
  e.preventDefault();
  leftPressed = true;

  if (leftButton.setPointerCapture) {
    leftButton.setPointerCapture(e.pointerId);
  }
});

leftButton.addEventListener("pointerup",() => {
  leftPressed = false;
});

leftButton.addEventListener("pointerleave",() => {
  leftPressed = false;
});

leftButton.addEventListener("pointercancel",() => {
  leftPressed = false;
});

rightButton.addEventListener("pointerdown",e => {
  e.preventDefault();
  rightPressed = true;

  if (rightButton.setPointerCapture) {
    rightButton.setPointerCapture(e.pointerId);
  }
});

rightButton.addEventListener("pointerup",() => {
  rightPressed = false;
});

rightButton.addEventListener("pointerleave",() => {
  rightPressed = false;
});

rightButton.addEventListener("pointercancel",() => {
  rightPressed = false;
});

// Evita que los controles queden activos al soltar fuera
window.addEventListener("pointerup",() => {
  leftPressed = false;
  rightPressed = false;
});

window.addEventListener("keydown",e => {
  if (e.key === "ArrowLeft" || e.key === "a") leftPressed = true;
  if (e.key === "ArrowRight" || e.key === "d") rightPressed = true;
  if (e.code === "Space") launchBall();
});

window.addEventListener("keyup",e => {
  if (e.key === "ArrowLeft" || e.key === "a") leftPressed = false;
  if (e.key === "ArrowRight" || e.key === "d") rightPressed = false;
});

function distanceToSegment(px,py,ax,ay,bx,by) {
  const dx = bx-ax;
  const dy = by-ay;
  const lengthSq = dx*dx+dy*dy;

  if (lengthSq === 0) {
    return Math.hypot(px-ax,py-ay);
  }

  let t = ((px-ax)*dx+(py-ay)*dy)/lengthSq;
  t = Math.max(0,Math.min(1,t));

  const x = ax+t*dx;
  const y = ay+t*dy;

  return Math.hypot(px-x,py-y);
}

// Colisión contra las paredes
function collideWall(a,b) {
  const dx = b.x-a.x;
  const dy = b.y-a.y;
  const lengthSq = dx*dx+dy*dy;

  if (lengthSq === 0) return;

  let t = ((ball.x-a.x)*dx+(ball.y-a.y)*dy)/lengthSq;
  t = Math.max(0,Math.min(1,t));

  const closestX = a.x+t*dx;
  const closestY = a.y+t*dy;

  let nx = ball.x-closestX;
  let ny = ball.y-closestY;

  const distance = Math.hypot(nx,ny);
  const collisionRadius = ball.r+4;

  if (distance >= collisionRadius) return;

  if (distance < 0.001) {
    const length = Math.sqrt(lengthSq);
    nx = -dy/length;
    ny = dx/length;

    if (ball.vx*nx+ball.vy*ny > 0) {
      nx = -nx;
      ny = -ny;
    }
  } else {
    nx /= distance;
    ny /= distance;
  }

  const dot = ball.vx*nx+ball.vy*ny;

  if (dot < 0) {
    const restitution = 0.88;
    ball.vx -= (1+restitution)*dot*nx;
    ball.vy -= (1+restitution)*dot*ny;
  }

  ball.x = closestX+nx*(collisionRadius+0.5);
  ball.y = closestY+ny*(collisionRadius+0.5);
}

function collideBumpers() {
  bumpers.forEach(bumper => {
    const dx = ball.x-bumper.x;
    const dy = ball.y-bumper.y;
    const distance = Math.hypot(dx,dy);
    const minimum = ball.r+bumper.r;

    if (distance < minimum && distance > 0) {
      const nx = dx/distance;
      const ny = dy/distance;
      const dot = ball.vx*nx+ball.vy*ny;

      ball.vx -= 2*dot*nx;
      ball.vy -= 2*dot*ny;

      ball.vx += nx*5;
      ball.vy += ny*5;

      ball.x = bumper.x+nx*(minimum+1);
      ball.y = bumper.y+ny*(minimum+1);

      updateScore(bumper.points);
      soundEffect("bumper");
    }
  });
}

function collideTargets() {
  targets.forEach(target => {
    if (target.hit) return;

    if (
      ball.x+ball.r > target.x &&
      ball.x-ball.r < target.x+target.w &&
      ball.y+ball.r > target.y &&
      ball.y-ball.r < target.y+target.h
    ) {
      target.hit = true;
      ball.vy = -Math.abs(ball.vy)-3;
      ball.vx += (ball.x-target.x-target.w/2)*0.08;

      updateScore(250);
      soundEffect("target");
    }
  });
}

// Carril de lanzamiento guiado
function updateLaunchLane() {
  // Avanza por una trayectoria controlada
  launchProgress += 0.025;

  if (launchProgress > 1) {
    launchProgress = 1;
  }

  const t = launchProgress;

  // Curva suave: mantiene la bolita dentro del carril
  ball.x = 570 - 25*t*t;
  ball.y = 770 - 590*t;

  if (launchProgress >= 1) {
    ball.inLaunchLane = false;

    // Entrada a la pista principal
    ball.x = 545;
    ball.y = 180;

    ball.vx = -8;
    ball.vy = 3.5;

    ball.trail = [];

    soundEffect("target");
  }
}

function getFlipperPoints(flipper) {
  return {
    x1:flipper.x,
    y1:flipper.y,
    x2:flipper.x+Math.cos(flipper.angle)*flipper.length,
    y2:flipper.y+Math.sin(flipper.angle)*flipper.length
  };
}

function updateFlippers() {
  const leftTarget = leftPressed ? -0.45 : 0.25;
  const rightTarget = rightPressed
    ? Math.PI+0.45
    : Math.PI-0.25;

  flippers.left.angle +=
    (leftTarget-flippers.left.angle)*0.35;

  flippers.right.angle +=
    (rightTarget-flippers.right.angle)*0.35;

  flippers.left.active = leftPressed;
  flippers.right.active = rightPressed;
}

// La paleta golpea únicamente con una presión del jugador.
// Un solo golpe por contacto: no repite el impulso cada fotograma.
function collideFlipper(flipper) {
  if (!flipper.active) {
    flipper.contactLock = false;
    return;
  }

  const p = getFlipperPoints(flipper);

  const distance = distanceToSegment(
    ball.x,ball.y,p.x1,p.y1,p.x2,p.y2
  );

  if (distance >= ball.r+9) {
    flipper.contactLock = false;
    return;
  }

  if (flipper.contactLock) return;

  flipper.contactLock = true;

  const dx = p.x2-p.x1;
  const dy = p.y2-p.y1;
  const length = Math.hypot(dx,dy);

  if (length === 0) return;

  let nx = -dy/length;
  let ny = dx/length;

  // Orienta el impulso hacia arriba
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }

  const dot = ball.vx*nx+ball.vy*ny;

  if (dot < 0) {
    ball.vx -= 1.5*dot*nx;
    ball.vy -= 1.5*dot*ny;
  }

  // Impulso manual de la paleta
  ball.vy -= 13;

  if (flipper === flippers.left) {
    ball.vx += 3;
  } else {
    ball.vx -= 3;
  }

  ball.x += nx*(ball.r+10-distance);
  ball.y += ny*(ball.r+10-distance);

  updateScore(10);
  soundEffect("flipper");
}

function update() {
  if (!playing) return;

  updateFlippers();

  springCompression *= 0.82;
  if (springCompression < 0.01) springCompression = 0;

  if (!ball.launched) return;

  if (ball.inLaunchLane) {
    // Durante el lanzamiento la trayectoria es guiada.
    // No se aplican otras colisiones que puedan expulsarla.
    updateLaunchLane();
  } else {
    ball.vy += 0.19;

    const speed = Math.hypot(ball.vx,ball.vy);
    const steps = Math.max(
      1,
      Math.min(30,Math.ceil(speed/2.5))
    );

    // Movimiento dividido en pasos pequeños
    for (let i=0;i<steps;i++) {
      ball.x += ball.vx/steps;
      ball.y += ball.vy/steps;

      for (let pass=0;pass<2;pass++) {
        collisionWalls.forEach(wall => {
          collideWall(wall[0],wall[1]);
        });
      }
    }

    ball.vx *= 0.999;
    ball.vy *= 0.999;

    collideBumpers();
    collideTargets();

    // Solo se comprueba el golpe si el jugador presiona
    collideFlipper(flippers.left);
    collideFlipper(flippers.right);
  }

  ball.trail.push({x:ball.x,y:ball.y});

  if (ball.trail.length > 12) {
    ball.trail.shift();
  }

  // Única zona de pérdida: hueco central
  if (ball.y > 825 && ball.x > 230 && ball.x < 370) {
    loseBall();
    return;
  }

  // Protección si sale completamente del tablero
  if (
    ball.y > H+ball.r ||
    ball.x < -ball.r ||
    ball.x > W+ball.r
  ) {
    loseBall();
    return;
  }

  const currentSpeed = Math.hypot(ball.vx,ball.vy);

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

// Dibujo del tablero
function drawBackground() {
  const gradient = ctx.createLinearGradient(0,0,0,H);

  gradient.addColorStop(0,"#17243a");
  gradient.addColorStop(0.5,"#101b2e");
  gradient.addColorStop(1,"#090e1d");

  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,W,H);

  for (let i=0;i<16;i++) {
    const x = 65+(i%4)*145;
    const y = 120+Math.floor(i/4)*180;

    ctx.beginPath();
    ctx.arc(x,y,2,0,Math.PI*2);
    ctx.fillStyle = "rgba(224,190,116,0.18)";
    ctx.fill();
  }

  ctx.strokeStyle = "rgba(218,180,105,0.15)";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.roundRect(55,55,490,790,20);
  ctx.stroke();
}

function drawWalls() {
  ctx.lineCap = "round";

  walls.forEach(wall => {
    ctx.beginPath();
    ctx.moveTo(wall[0].x,wall[0].y);
    ctx.lineTo(wall[1].x,wall[1].y);

    ctx.strokeStyle = "#d5a95e";
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.strokeStyle = "#fff0bd";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Carril interior curvo
  ctx.beginPath();
  ctx.moveTo(552,810);
  ctx.lineTo(552,250);
  ctx.quadraticCurveTo(550,205,520,175);
  ctx.quadraticCurveTo(500,155,485,150);

  ctx.strokeStyle = "#d6ad63";
  ctx.lineWidth = 9;
  ctx.stroke();

  // Carril exterior
  ctx.beginPath();
  ctx.moveTo(590,810);
  ctx.lineTo(590,230);
  ctx.quadraticCurveTo(590,130,550,105);
  ctx.quadraticCurveTo(520,85,490,85);

  ctx.strokeStyle = "#d6ad63";
  ctx.lineWidth = 9;
  ctx.stroke();

  // Resplandor de la entrada
  ctx.beginPath();
  ctx.moveTo(520,260);
  ctx.lineTo(520,180);

  ctx.strokeStyle = "#63d6d4";
  ctx.lineWidth = 4;
  ctx.shadowColor = "#63d6d4";
  ctx.shadowBlur = 14;
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawBumpers() {
  bumpers.forEach(bumper => {
    const glow = ctx.createRadialGradient(
      bumper.x,bumper.y,4,
      bumper.x,bumper.y,bumper.r+15
    );

    glow.addColorStop(0,bumper.color);
    glow.addColorStop(1,"rgba(0,0,0,0)");

    ctx.beginPath();
    ctx.arc(bumper.x,bumper.y,bumper.r+15,0,Math.PI*2);
    ctx.fillStyle = glow;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(bumper.x,bumper.y,bumper.r,0,Math.PI*2);
    ctx.fillStyle = "#202b40";
    ctx.fill();

    ctx.lineWidth = 5;
    ctx.strokeStyle = bumper.color;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(bumper.x,bumper.y,bumper.r-10,0,Math.PI*2);
    ctx.fillStyle = bumper.color;
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦",bumper.x,bumper.y);
  });
}

function drawTargets() {
  targets.forEach(target => {
    ctx.fillStyle = target.hit ? "#45515e" : "#c99c4d";
    ctx.fillRect(target.x,target.y,target.w,target.h);

    ctx.strokeStyle = target.hit ? "#71808c" : "#fff0bd";
    ctx.lineWidth = 2;
    ctx.strokeRect(target.x,target.y,target.w,target.h);

    ctx.fillStyle = "#202333";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      target.hit ? "✓" : "★",
      target.x+target.w/2,
      target.y+13
    );
  });
}

function drawFlipper(flipper) {
  const p = getFlipperPoints(flipper);

  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(p.x1,p.y1);
  ctx.lineTo(p.x2,p.y2);

  ctx.strokeStyle = "#080b14";
  ctx.lineWidth = 25;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(p.x1,p.y1);
  ctx.lineTo(p.x2,p.y2);

  ctx.strokeStyle = flipper.active ? "#fff0a5" : "#d7aa57";
  ctx.lineWidth = 17;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(p.x1,p.y1,13,0,Math.PI*2);
  ctx.fillStyle = "#f0d28b";
  ctx.fill();
}

function drawFlippers() {
  drawFlipper(flippers.left);
  drawFlipper(flippers.right);
}

function drawSpring() {
  const baseY = 830;
  const compression = springCompression*28;

  ctx.beginPath();

  for (let i=0;i<=10;i++) {
    const y = baseY+i*5-compression;
    const x = 571+(i%2===0 ? -9 : 9);

    if (i===0) ctx.moveTo(x,y);
    else ctx.lineTo(x,y);
  }

  ctx.strokeStyle = "#e4c16e";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(571,887,13,0,Math.PI*2);
  ctx.fillStyle = "#a87935";
  ctx.fill();
  ctx.strokeStyle = "#f5d78f";
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawLaunchLane() {
  ctx.save();

  ctx.fillStyle = "rgba(5,10,23,0.85)";
  ctx.fillRect(552,85,38,725);

  ctx.fillStyle = "#d5ad67";
  ctx.font = "bold 12px Arial";
  ctx.textAlign = "center";
  ctx.fillText("LAUNCH",570,310);

  drawSpring();

  ctx.restore();
}

function drawBall() {
  ball.trail.forEach((point,index) => {
    ctx.beginPath();
    ctx.arc(
      point.x,
      point.y,
      ball.r*(index/ball.trail.length)*0.7,
      0,
      Math.PI*2
    );

    ctx.fillStyle = "rgba(255,220,140,0.25)";
    ctx.fill();
  });

  const gradient = ctx.createRadialGradient(
    ball.x-4,ball.y-4,2,
    ball.x,ball.y,ball.r+3
  );

  gradient.addColorStop(0,"#ffffff");
  gradient.addColorStop(0.45,"#fff2c9");
  gradient.addColorStop(1,"#c5a15b");

  ctx.beginPath();
  ctx.arc(ball.x,ball.y,ball.r,0,Math.PI*2);
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function draw() {
  ctx.clearRect(0,0,W,H);

  drawBackground();
  drawLaunchLane();
  drawWalls();
  drawTargets();
  drawBumpers();
  drawFlippers();
  drawBall();
}

function gameLoop() {
  update();
  draw();

  requestAnimationFrame(gameLoop);
}

// Estado inicial: mostrar siempre el menú
playing = false;
startScreen.classList.remove("hidden");
gameOverScreen.classList.add("hidden");
stuckPrompt.classList.add("hidden");

resetBall();
draw();
gameLoop();
