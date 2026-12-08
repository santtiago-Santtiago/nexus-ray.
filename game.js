
"use strict";

// ==========================================
// NEXUS RAY - MOTOR PRINCIPAL
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 600;
const H = 900;

const boardImage = new Image();
boardImage.src = "file_00000000c2e8820ea4d89b1a88f46145.png";

let boardImageLoaded = false;

boardImage.onload = () => {
  boardImageLoaded = true;
  draw();
};

boardImage.onerror = () => {
  console.error("No se pudo cargar la imagen de NEXUS RAY");
};

// INTERFAZ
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

// ESTADO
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

const GRAVITY = 0.19;
const WALL_BOUNCE = 0.86;
const MAX_BALL_SPEED = 23;

// PELOTA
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

// ==========================================
// ELEMENTOS Y BONUS
// ==========================================

// Estas coordenadas son configurables.
// Se deben terminar de ajustar sobre la imagen
// para que cada bonus coincida exactamente.

const bumpers = [
  {x:180,y:190,r:32,points:100,inside:false},
  {x:390,y:190,r:32,points:100,inside:false},
  {x:285,y:330,r:38,points:150,inside:false},
  {x:155,y:470,r:27,points:100,inside:false},
  {x:420,y:470,r:27,points:100,inside:false}
];

const targets = [
  {x:115,y:290,w:55,h:18,hit:false},
  {x:430,y:290,w:55,h:18,hit:false},
  {x:120,y:390,w:42,h:18,hit:false},
  {x:438,y:390,w:42,h:18,hit:false},
  {x:285,y:545,w:70,h:18,hit:false}
];

// ==========================================
// PAREDES
// ==========================================

const walls = [
  [{x:45,y:70},{x:45,y:760}],
  [{x:45,y:760},{x:85,y:830}],
  [{x:45,y:70},{x:495,y:45}],
  [{x:495,y:45},{x:520,y:90}],
  [{x:545,y:350},{x:535,y:510}],
  [{x:535,y:510},{x:500,y:680}],
  [{x:500,y:680},{x:450,y:800}],
  [{x:85,y:150},{x:220,y:100}],
  [{x:220,y:100},{x:335,y:125}],
  [{x:335,y:125},{x:455,y:95}],
  [{x:80,y:350},{x:130,y:310}],
  [{x:130,y:310},{x:190,y:335}],
  [{x:390,y:335},{x:460,y:310}],
  [{x:460,y:310},{x:505,y:350}],
  [{x:80,y:590},{x:145,y:630}],
  [{x:455,y:630},{x:515,y:585}]
];

// Carril de lanzamiento
const launchWalls = [
  [{x:552,y:810},{x:552,y:250}],
  [{x:590,y:810},{x:590,y:230}],
  [{x:590,y:230},{x:590,y:130}],
  [{x:590,y:130},{x:550,y:105}],
  [{x:550,y:105},{x:490,y:85}],
  [{x:552,y:250},{x:550,y:205}],
  [{x:550,y:205},{x:520,y:175}],
  [{x:520,y:175},{x:485,y:150}]
];

function makeCurveWalls(p0,p1,p2,steps=25) {
  const result = [];
  let previous = p0;

  for (let i=1;i<=steps;i++) {
    const t = i/steps;
    const mt = 1-t;

    const current = {
      x:mt*mt*p0.x+2*mt*t*p1.x+t*t*p2.x,
      y:mt*mt*p0.y+2*mt*t*p1.y+t*t*p2.y
    };

    result.push([previous,current]);
    previous = current;
  }

  return result;
}

const bottomWalls = [
  ...makeCurveWalls(
    {x:45,y:650},
    {x:75,y:755},
    {x:190,y:755}
  ),
  ...makeCurveWalls(
    {x:500,y:680},
    {x:475,y:755},
    {x:410,y:755}
  )
];

const collisionWalls = [
  ...walls,
  ...launchWalls,
  ...bottomWalls
];

// ==========================================
// PALETAS
// ==========================================

const flippers = {
  left: {
    x:205,
    y:770,
    length:80,
    angle:0.25,
    restAngle:0.25,
    activeAngle:-0.55,
    active:false
  },

  right: {
    x:395,
    y:770,
    length:80,
    angle:Math.PI-0.25,
    restAngle:Math.PI-0.25,
    activeAngle:Math.PI+0.55,
    active:false
  }
};

function getFlipperPoints(f) {
  return {
    x1:f.x,
    y1:f.y,
    x2:f.x+Math.cos(f.angle)*f.length,
    y2:f.y+Math.sin(f.angle)*f.length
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
    (leftTarget-flippers.left.angle)*0.38;

  flippers.right.angle +=
    (rightTarget-flippers.right.angle)*0.38;
}

// ==========================================
// SONIDO
// ==========================================

function playTone(frequency,duration,type="sine",volume=0.04) {
  if (!soundEnabled) return;

  try {
    if (!audioContext) {
      audioContext = new (
        window.AudioContext || window.webkitAudioContext
      )();
    }

    if (audioContext.state==="suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(volume,audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime+duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime+duration);
  } catch(error) {
    console.log("Audio no disponible");
  }
}

function soundEffect(kind) {
  if (kind==="bumper") {
    playTone(650,0.15);
    setTimeout(() => playTone(900,0.12),50);
  }

  if (kind==="target") {
    playTone(500,0.12,"triangle");
    setTimeout(() => playTone(750,0.15,"triangle"),80);
  }

  if (kind==="flipper") {
    playTone(180,0.08,"square",0.025);
  }

  if (kind==="launch") {
    playTone(100,0.3,"sawtooth",0.06);
    setTimeout(() => playTone(420,0.2),100);
  }

  if (kind==="lose") {
    playTone(130,0.4,"triangle");
  }
}

soundButton.addEventListener("click",() => {
  soundEnabled = !soundEnabled;
  soundButton.textContent = soundEnabled ? "🔊" : "🔇";
  if (soundEnabled) playTone(500,0.1);
});

// ==========================================
// PUNTUACIÓN Y VIDAS
// ==========================================

function updateScore(amount) {
  score += amount;
  scoreElement.textContent = score;
}

function updateLives() {
  livesElement.textContent = lives;
}

// ==========================================
// RESORTE: CARGA Y DISPARO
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
  const power = springCompression;

  // La pelota recibe fuerza según la compresión.
  const launchForce = 8 + power * 15;

  ball.launched = true;
  ball.inLaunchLane = true;

  ball.vx = -0.4;
  ball.vy = -launchForce;

  ball.trail = [];

  springCompression = 0;
  stuckFrames = 0;
  rescueShown = false;

  stuckPrompt.classList.add("hidden");

  soundEffect("launch");
}

launchButton.addEventListener("pointerdown",startSpringCharge);
launchButton.addEventListener("pointerup",releaseSpring);
launchButton.addEventListener("pointercancel",releaseSpring);
launchButton.addEventListener("lostpointercapture",releaseSpring);

window.addEventListener("pointerup",() => {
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

leftButton.addEventListener("pointerdown",pressLeft);
leftButton.addEventListener("pointerup",releaseLeft);
leftButton.addEventListener("pointercancel",releaseLeft);
leftButton.addEventListener("lostpointercapture",releaseLeft);

rightButton.addEventListener("pointerdown",pressRight);
rightButton.addEventListener("pointerup",releaseRight);
rightButton.addEventListener("pointercancel",releaseRight);
rightButton.addEventListener("lostpointercapture",releaseRight);

window.addEventListener("keydown",e => {
  if (e.key==="ArrowLeft" || e.key==="a") leftPressed = true;
  if (e.key==="ArrowRight" || e.key==="d") rightPressed = true;
  if (e.code==="Space") startSpringCharge(e);
});

window.addEventListener("keyup",e => {
  if (e.key==="ArrowLeft" || e.key==="a") leftPressed = false;
  if (e.key==="ArrowRight" || e.key==="d") rightPressed = false;
  if (e.code==="Space") releaseSpring(e);
});

// ==========================================
// COLISIÓN CON PAREDES
// ==========================================

function collideWall(a,b) {
  const dx = b.x-a.x;
  const dy = b.y-a.y;
  const lengthSq = dx*dx+dy*dy;

  if (!lengthSq) return;

  let t = (
    (ball.x-a.x)*dx+
    (ball.y-a.y)*dy
  )/lengthSq;

  t = Math.max(0,Math.min(1,t));

  const closestX = a.x+t*dx;
  const closestY = a.y+t*dy;

  let nx = ball.x-closestX;
  let ny = ball.y-closestY;

  const distance = Math.hypot(nx,ny);
  const radius = ball.r+4;

  if (distance>=radius) return;

  if (distance<0.001) {
    const length = Math.sqrt(lengthSq);
    nx = -dy/length;
    ny = dx/length;
  } else {
    nx /= distance;
    ny /= distance;
  }

  const dot = ball.vx*nx+ball.vy*ny;

  if (dot<0) {
    ball.vx -= (1+WALL_BOUNCE)*dot*nx;
    ball.vy -= (1+WALL_BOUNCE)*dot*ny;
  }

  ball.x = closestX+nx*(radius+0.5);
  ball.y = closestY+ny*(radius+0.5);
}

// ==========================================
// COLISIÓN CON BUMPERS
// ==========================================

function collideBumpers() {
  bumpers.forEach(b => {
    const dx = ball.x-b.x;
    const dy = ball.y-b.y;
    const distance = Math.hypot(dx,dy);
    const minimum = ball.r+b.r;

    if (distance<minimum && distance>0) {
      const nx = dx/distance;
      const ny = dy/distance;

      if (!b.inside) {
        const dot = ball.vx*nx+ball.vy*ny;

        ball.vx -= 2*dot*nx;
        ball.vy -= 2*dot*ny;

        ball.vx += nx*5;
        ball.vy += ny*5;

        updateScore(b.points);
        soundEffect("bumper");

        b.inside = true;
      }

      ball.x = b.x+nx*(minimum+1);
      ball.y = b.y+ny*(minimum+1);
    } else {
      b.inside = false;
    }
  });
}

// ==========================================
// OBJETIVOS
// ==========================================

function collideTargets() {
  targets.forEach(t => {
    if (t.hit) return;

    const hit =
      ball.x+ball.r>t.x &&
      ball.x-ball.r<t.x+t.w &&
      ball.y+ball.r>t.y &&
      ball.y-ball.r<t.y+t.h;

    if (hit) {
      t.hit = true;

      ball.vy = -Math.abs(ball.vy)-3;
      ball.vx += (ball.x-t.x-t.w/2)*0.08;

      updateScore(250);
      soundEffect("target");
    }
  });
}

// ==========================================
// COLISIÓN CON PALETAS
// ==========================================

function collideFlipper(f) {
  const p = getFlipperPoints(f);

  const dx = p.x2-p.x1;
  const dy = p.y2-p.y1;
  const lengthSq = dx*dx+dy*dy;

  let t = (
    (ball.x-p.x1)*dx+
    (ball.y-p.y1)*dy
  )/lengthSq;

  t = Math.max(0,Math.min(1,t));

  const cx = p.x1+t*dx;
  const cy = p.y1+t*dy;

  let nx = ball.x-cx;
  let ny = ball.y-cy;

  const distance = Math.hypot(nx,ny);
  const collisionDistance = ball.r+9;

  if (distance>=collisionDistance || distance===0) return;

  nx /= distance;
  ny /= distance;

  ball.x = cx+nx*(collisionDistance+0.5);
  ball.y = cy+ny*(collisionDistance+0.5);

  const dot = ball.vx*nx+ball.vy*ny;

  if (dot<0) {
    ball.vx -= 1.8*dot*nx;
    ball.vy -= 1.8*dot*ny;
  }

  // Solo impulsa hacia arriba cuando se presiona.
  if (f.active) {
    const side = f===flippers.left ? 1 : -1;

    ball.vx += side*4.5;
    ball.vy = Math.min(ball.vy,-13);

    updateScore(10);
    soundEffect("flipper");
  }
}

// ==========================================
// ACTUALIZACIÓN DE LA FÍSICA
// ==========================================

function update() {
  if (!playing) return;

  updateFlippers();

  // Compresión progresiva del resorte
  if (launchPressed && !ball.launched) {
    springCompression = Math.min(
      1,
      springCompression+0.018
    );
  }

  if (!ball.launched) return;

  // Gravedad
  ball.vy += GRAVITY;

  // Límite de velocidad
  const speed = Math.hypot(ball.vx,ball.vy);

  if (speed>MAX_BALL_SPEED) {
    ball.vx = ball.vx/speed*MAX_BALL_SPEED;
    ball.vy = ball.vy/speed*MAX_BALL_SPEED;
  }

  // Subpasos para evitar atravesar paredes
  const steps = Math.max(
    1,
    Math.min(20,Math.ceil(speed/2))
  );

  for (let i=0;i<steps;i++) {
    ball.x += ball.vx/steps;
    ball.y += ball.vy/steps;

    for (let pass=0;pass<2;pass++) {
      collisionWalls.forEach(w => {
        collideWall(w[0],w[1]);
      });
    }

    collideFlipper(flippers.left);
    collideFlipper(flippers.right);
  }

  ball.vx *= 0.999;
  ball.vy *= 0.999;

  collideBumpers();
  collideTargets();

  ball.trail.push({x:ball.x,y:ball.y});

  if (ball.trail.length>12) {
    ball.trail.shift();
  }

  // Zona de pérdida
  if (ball.y>825 && ball.x>230 && ball.x<370) {
    loseBall();
    return;
  }

  if (
    ball.y>H+ball.r ||
    ball.x<-ball.r ||
    ball.x>W+ball.r
  ) {
    loseBall();
    return;
  }

  // Detección de pelota trabada
  const currentSpeed = Math.hypot(ball.vx,ball.vy);

  if (currentSpeed<0.35) {
    stuckFrames++;
  } else {
    stuckFrames = 0;
  }

  if (stuckFrames>240 && !rescueShown) {
    rescueShown = true;
    stuckPrompt.classList.remove("hidden");
  }
}

// ==========================================
// DIBUJO DEL RESORTE
// ==========================================

function drawSpring() {
  const x = 570;
  const bottom = 800;
  const compression = springCompression;

  const top = 735+compression*45;
  const coils = 9;
  const amplitude = 9;

  ctx.save();

  ctx.strokeStyle = "#f2c45c";
  ctx.lineWidth = 4;
  ctx.shadowColor = "#ffc75e";
  ctx.shadowBlur = 12;

  ctx.beginPath();
  ctx.moveTo(x,bottom);

  for (let i=0;i<=coils*2;i++) {
    const y = bottom-(bottom-top)*i/(coils*2);
    const offset = i===0 || i===coils*2
      ? 0
      : (i%2===0 ? amplitude : -amplitude);

    ctx.lineTo(x+offset,y);
  }

  ctx.lineTo(x,top-8);
  ctx.stroke();

  ctx.restore();
}

// ==========================================
// DIBUJO DE PALETAS
// ==========================================

function drawFlipper(f) {
  const p = getFlipperPoints(f);

  ctx.save();

  ctx.lineCap = "round";
  ctx.lineWidth = 17;

  ctx.shadowBlur = 16;
  ctx.shadowColor = "#00cfff";

  const gradient = ctx.createLinearGradient(
    p.x1,p.y1,p.x2,p.y2
  );

  gradient.addColorStop(0,"#fff0b0");
  gradient.addColorStop(0.5,"#e6b84d");
  gradient.addColorStop(1,"#fff8dc");

  ctx.strokeStyle = gradient;

  ctx.beginPath();
  ctx.moveTo(p.x1,p.y1);
  ctx.lineTo(p.x2,p.y2);
  ctx.stroke();

  // Eje de giro
  ctx.beginPath();
  ctx.arc(f.x,f.y,9,0,Math.PI*2);
  ctx.fillStyle = "#f7d477";
  ctx.fill();

  ctx.restore();
}

// ==========================================
// DIBUJO DE PELOTA
// ==========================================

function drawBall() {
  ball.trail.forEach((p,i) => {
    ctx.beginPath();
    ctx.arc(
      p.x,
      p.y,
      ball.r*(i/ball.trail.length)*0.7,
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

// ==========================================
// FONDO Y DIBUJO GENERAL
// ==========================================

function drawBackground() {
  ctx.fillStyle = "#080d20";
  ctx.fillRect(0,0,W,H);

  if (boardImageLoaded) {
    ctx.drawImage(boardImage,0,0,W,H);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";
    ctx.fillText("CARGANDO NEXUS RAY...",W/2,H/2);
  }
}

function draw() {
  ctx.clearRect(0,0,W,H);

  drawBackground();

  // Elementos animados sobre el tablero
  drawSpring();
  drawFlipper(flippers.left);
  drawFlipper(flippers.right);
  drawBall();
}

// ==========================================
// REINICIO Y VIDAS
// ==========================================

function resetBall() {
  ball.x = 570;
  ball.y = 770;
  ball.vx = 0;
  ball.vy = 0;
  ball.r = 10;

  ball.launched = false;
  ball.inLaunchLane = false;
  ball.trail = [];

  springCompression = 0;
  launchPressed = false;

  stuckFrames = 0;
  rescueShown = false;

  leftPressed = false;
  rightPressed = false;

  bumpers.forEach(b => b.inside=false);

  flippers.left.angle = flippers.left.restAngle;
  flippers.right.angle = flippers.right.restAngle;

  stuckPrompt.classList.add("hidden");
}

function startGame() {
  score = 0;
  lives = 3;

  scoreElement.textContent = "0";
  updateLives();

  targets.forEach(t => t.hit=false);

  playing = true;

  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  stuckPrompt.classList.add("hidden");

  resetBall();

  playTone(500,0.15);
}

function loseBall() {
  if (!playing) return;

  lives--;
  updateLives();

  if (lives<=0) {
    showGameOver();
  } else {
    resetBall();
  }
}

function showGameOver() {
  playing = false;

  finalScore.textContent = score;

  gameOverScreen.classList.remove("hidden");
  stuckPrompt.classList.add("hidden");

  soundEffect("lose");
}

function rescueBall() {
  if (!playing || !rescueShown) return;

  lives--;
  updateLives();

  if (lives<=0) {
    showGameOver();
  } else {
    resetBall();
  }
}

// ==========================================
// BOTONES
// ==========================================

startButton.addEventListener("click",startGame);
restartButton.addEventListener("click",startGame);
rescueButton.addEventListener("click",rescueBall);

// ==========================================
// BUCLE PRINCIPAL
// ==========================================

function gameLoop() {
  update();
  draw();

  requestAnimationFrame(gameLoop);
}

// INICIALIZACIÓN
playing = false;

startScreen.classList.remove("hidden");
gameOverScreen.classList.add("hidden");
stuckPrompt.classList.add("hidden");

resetBall();
draw();
gameLoop();
