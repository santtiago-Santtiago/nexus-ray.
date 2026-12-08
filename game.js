
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 600;
const H = 900;

// IMAGEN DEL TABLERO
const boardImage = new Image();
boardImage.src = "file_00000000c2e8820ea4d89b1a88f46145.png";

let boardImageLoaded = false;

boardImage.onload = () => {
  boardImageLoaded = true;
  draw();
};

boardImage.onerror = () => {
  console.error("No se pudo cargar la imagen del tablero");
};

// ELEMENTOS DE INTERFAZ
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
let launchProgress = 0;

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

// OBSTÁCULOS
const bumpers = [
  {x:180,y:190,r:32,points:100},
  {x:390,y:190,r:32,points:100},
  {x:285,y:330,r:38,points:150},
  {x:155,y:470,r:27,points:100},
  {x:420,y:470,r:27,points:100}
];

const targets = [
  {x:115,y:290,w:55,h:18,hit:false},
  {x:430,y:290,w:55,h:18,hit:false},
  {x:120,y:390,w:42,h:18,hit:false},
  {x:438,y:390,w:42,h:18,hit:false},
  {x:285,y:545,w:70,h:18,hit:false}
];

// PAREDES FÍSICAS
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

const extraCollisionWalls = [
  [{x:552,y:810},{x:552,y:250}],
  [{x:552,y:250},{x:550,y:205}],
  [{x:550,y:205},{x:520,y:175}],
  [{x:520,y:175},{x:485,y:150}],
  [{x:590,y:810},{x:590,y:230}],
  [{x:590,y:230},{x:590,y:130}],
  [{x:590,y:130},{x:550,y:105}],
  [{x:550,y:105},{x:490,y:85}]
];

function makeCurveWalls(p0,p1,p2,steps=18) {
  const segments = [];
  let previous = p0;

  for (let i=1;i<=steps;i++) {
    const t = i/steps;
    const mt = 1-t;

    const current = {
      x:mt*mt*p0.x+2*mt*t*p1.x+t*t*p2.x,
      y:mt*mt*p0.y+2*mt*t*p1.y+t*t*p2.y
    };

    segments.push([previous,current]);
    previous = current;
  }

  return segments;
}

const leftBottomCurve = {
  start:{x:45,y:650},
  control:{x:75,y:755},
  end:{x:190,y:755}
};

const rightBottomCurve = {
  start:{x:500,y:680},
  control:{x:475,y:755},
  end:{x:410,y:755}
};

const bottomCollisionWalls = [
  ...makeCurveWalls(
    leftBottomCurve.start,
    leftBottomCurve.control,
    leftBottomCurve.end,
    30
  ),
  ...makeCurveWalls(
    rightBottomCurve.start,
    rightBottomCurve.control,
    rightBottomCurve.end,
    30
  )
];

const collisionWalls = [
  ...walls,
  ...extraCollisionWalls,
  ...bottomCollisionWalls
];

// PALETAS
const flippers = {
  left:{
    x:205,
    y:770,
    length:80,
    angle:0.25,
    active:false,
    contactLock:false
  },
  right:{
    x:395,
    y:770,
    length:80,
    angle:Math.PI-0.25,
    active:false,
    contactLock:false
  }
};

// PUNTUACIÓN
function updateScore(amount) {
  score += amount;
  scoreElement.textContent = score;
}

function updateLives() {
  livesElement.textContent = lives;
}

// SONIDO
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
    playTone(90,0.25,"sawtooth",0.07);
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

// REINICIO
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

  targets.forEach(target => target.hit=false);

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

  if (lives<=0) {
    showGameOver();
  } else {
    resetBall();
  }
}

// LANZAMIENTO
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

  if (lives<=0) {
    showGameOver();
  } else {
    resetBall();
  }
}

startButton.addEventListener("click",startGame);
restartButton.addEventListener("click",startGame);
launchButton.addEventListener("click",launchBall);
rescueButton.addEventListener("click",rescueBall);

// CONTROLES TÁCTILES
const leftButton = document.getElementById("leftFlipper");
const rightButton = document.getElementById("rightFlipper");

leftButton.addEventListener("pointerdown",e => {
  e.preventDefault();
  leftPressed = true;
  leftButton.setPointerCapture(e.pointerId);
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
  rightButton.setPointerCapture(e.pointerId);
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

window.addEventListener("pointerup",() => {
  leftPressed = false;
  rightPressed = false;
});

window.addEventListener("keydown",e => {
  if (e.key==="ArrowLeft" || e.key==="a") leftPressed = true;
  if (e.key==="ArrowRight" || e.key==="d") rightPressed = true;
  if (e.code==="Space") launchBall();
});

window.addEventListener("keyup",e => {
  if (e.key==="ArrowLeft" || e.key==="a") leftPressed = false;
  if (e.key==="ArrowRight" || e.key==="d") rightPressed = false;
});

// COLISIÓN CON PAREDES
function collideWall(a,b) {
  const dx = b.x-a.x;
  const dy = b.y-a.y;
  const lengthSq = dx*dx+dy*dy;

  if (lengthSq===0) return;

  let t = ((ball.x-a.x)*dx+(ball.y-a.y)*dy)/lengthSq;
  t = Math.max(0,Math.min(1,t));

  const closestX = a.x+t*dx;
  const closestY = a.y+t*dy;

  let nx = ball.x-closestX;
  let ny = ball.y-closestY;

  const distance = Math.hypot(nx,ny);
  const collisionRadius = ball.r+4;

  if (distance>=collisionRadius) return;

  if (distance<0.001) {
    const length = Math.sqrt(lengthSq);
    nx = -dy/length;
    ny = dx/length;

    if (ball.vx*nx+ball.vy*ny>0) {
      nx = -nx;
      ny = -ny;
    }
  } else {
    nx /= distance;
    ny /= distance;
  }

  const dot = ball.vx*nx+ball.vy*ny;

  if (dot<0) {
    const restitution = 0.88;
    ball.vx -= (1+restitution)*dot*nx;
    ball.vy -= (1+restitution)*dot*ny;
  }

  ball.x = closestX+nx*(collisionRadius+0.5);
  ball.y = closestY+ny*(collisionRadius+0.5);
}

// BUMPERS
function collideBumpers() {
  bumpers.forEach(bumper => {
    const dx = ball.x-bumper.x;
    const dy = ball.y-bumper.y;
    const distance = Math.hypot(dx,dy);
    const minimum = ball.r+bumper.r;

    if (distance<minimum && distance>0) {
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

// OBJETIVOS
function collideTargets() {
  targets.forEach(target => {
    if (target.hit) return;

    if (
      ball.x+ball.r>target.x &&
      ball.x-ball.r<target.x+target.w &&
      ball.y+ball.r>target.y &&
      ball.y-ball.r<target.y+target.h
    ) {
      target.hit = true;
      ball.vy = -Math.abs(ball.vy)-3;
      ball.vx += (ball.x-target.x-target.w/2)*0.08;

      updateScore(250);
      soundEffect("target");
    }
  });
}

// CARRIL DE LANZAMIENTO
function updateLaunchLane() {
  launchProgress += 0.025;

  if (launchProgress>1) launchProgress = 1;

  const t = launchProgress;
  const curve = Math.max(0,Math.min(1,(t-0.78)/0.22));
  const smoothCurve = curve*curve*(3-2*curve);

  ball.x = 570-50*smoothCurve;
  ball.y = 770-550*t;

  if (launchProgress>=1) {
    ball.inLaunchLane = false;

    ball.x = 520;
    ball.y = 220;

    ball.vx = -7;
    ball.vy = 2.5;

    ball.trail = [];

    soundEffect("target");
  }
}

// GEOMETRÍA DE PALETAS
function getFlipperPoints(flipper) {
  return {
    x1:flipper.x,
    y1:flipper.y,
    x2:flipper.x+Math.cos(flipper.angle)*flipper.length,
    y2:flipper.y+Math.sin(flipper.angle)*flipper.length
  };
}

// MOVIMIENTO DE PALETAS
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

// COLISIÓN CON PALETAS
function collideFlipper(flipper) {
  const p = getFlipperPoints(flipper);

  const dx = p.x2-p.x1;
  const dy = p.y2-p.y1;
  const lengthSq = dx*dx+dy*dy;

  if (lengthSq===0) return;

  let t = (
    (ball.x-p.x1)*dx+
    (ball.y-p.y1)*dy
  )/lengthSq;

  t = Math.max(0,Math.min(1,t));

  const closestX = p.x1+t*dx;
  const closestY = p.y1+t*dy;

  let nx = ball.x-closestX;
  let ny = ball.y-closestY;

  const distance = Math.hypot(nx,ny);
  const collisionDistance = ball.r+10;

  if (distance>collisionDistance) {
    flipper.contactLock = false;
    return;
  }

  if (distance<0.001) {
    const length = Math.sqrt(lengthSq);
    nx = -dy/length;
    ny = dx/length;
  } else {
    nx /= distance;
    ny /= distance;
  }

  ball.x = closestX+nx*(collisionDistance+0.5);
  ball.y = closestY+ny*(collisionDistance+0.5);

  const dot = ball.vx*nx+ball.vy*ny;

  if (!flipper.active) {
    if (dot<0) {
      ball.vx -= 1.25*dot*nx;
      ball.vy -= 1.25*dot*ny;
    }

    flipper.contactLock = false;
    return;
  }

  if (flipper.contactLock) return;

  flipper.contactLock = true;

  ball.vx -= 1.5*dot*nx;
  ball.vy -= 1.5*dot*ny;

  ball.vy = Math.min(ball.vy,-12);

  if (flipper===flippers.left) {
    ball.vx += 4;
  } else {
    ball.vx -= 4;
  }

  updateScore(10);
  soundEffect("flipper");
}

// ACTUALIZACIÓN DEL JUEGO
function update() {
  if (!playing) return;

  updateFlippers();

  springCompression *= 0.82;

  if (springCompression<0.01) {
    springCompression = 0;
  }

  if (!ball.launched) return;

  if (ball.inLaunchLane) {
    updateLaunchLane();
  } else {
    ball.vy += 0.19;

    const speed = Math.hypot(ball.vx,ball.vy);

    const steps = Math.max(
      1,
      Math.min(30,Math.ceil(speed/2.5))
    );

    for (let i=0;i<steps;i++) {
      ball.x += ball.vx/steps;
      ball.y += ball.vy/steps;

      for (let pass=0;pass<2;pass++) {
        collisionWalls.forEach(wall => {
          collideWall(wall[0],wall[1]);
        });
      }

      collideFlipper(flippers.left);
      collideFlipper(flippers.right);
    }

    ball.vx *= 0.999;
    ball.vy *= 0.999;

    collideBumpers();
    collideTargets();
  }

  ball.trail.push({x:ball.x,y:ball.y});

  if (ball.trail.length>12) {
    ball.trail.shift();
  }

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

// DIBUJO DE LA PELOTA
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

// DIBUJO DE PALETAS
function drawFlipper(flipper) {
  const p = getFlipperPoints(flipper);

  ctx.save();

  ctx.lineCap = "round";
  ctx.lineWidth = 17;

  ctx.shadowBlur = 18;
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

  ctx.restore();
}

// FONDO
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

// DIBUJO GENERAL
function draw() {
  ctx.clearRect(0,0,W,H);

  drawBackground();

  drawFlipper(flippers.left);
  drawFlipper(flippers.right);

  drawBall();
}

// BUCLE PRINCIPAL
function gameLoop() {
  update();
  draw();

  requestAnimationFrame(gameLoop);
}

// INICIO
playing = false;

startScreen.classList.remove("hidden");
gameOverScreen.classList.add("hidden");
stuckPrompt.classList.add("hidden");

resetBall();
draw();
gameLoop();
