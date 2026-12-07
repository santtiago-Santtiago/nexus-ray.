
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

canvas.width = W;
canvas.height = H;

let score = 0;
let running = false;
let launched = false;
let animationId = null;
let leftPressed = false;
let rightPressed = false;
let lastTime = 0;
let tunnelCooldown = 0;
let particles = [];
let floatingTexts = [];

const ball = {
  x: 520, y: 770, r: 12,
  vx: 0, vy: 0,
  inLane: true
};

const bumpers = [
  {x:300,y:190,r:31,points:150,cooldown:0,pulse:0},
  {x:170,y:330,r:27,points:100,cooldown:0,pulse:0},
  {x:430,y:330,r:27,points:100,cooldown:0,pulse:0},
  {x:300,y:445,r:30,points:150,cooldown:0,pulse:0},
  {x:155,y:575,r:25,points:100,cooldown:0,pulse:0},
  {x:445,y:575,r:25,points:100,cooldown:0,pulse:0},
  {x:300,y:650,r:27,points:150,cooldown:0,pulse:0}
];

const bonuses = [
  {x:300,y:115,r:13,points:500,cooldown:0,ring:0},
  {x:115,y:250,r:12,points:250,cooldown:0,ring:0},
  {x:485,y:250,r:12,points:250,cooldown:0,ring:0},
  {x:300,y:365,r:13,points:300,cooldown:0,ring:0},
  {x:115,y:690,r:12,points:250,cooldown:0,ring:0},
  {x:485,y:690,r:12,points:250,cooldown:0,ring:0}
];

const obstacles = [
  {x:300,y:275,w:115,h:14,a:0.25},
  {x:195,y:420,w:90,h:13,a:-0.48},
  {x:405,y:420,w:90,h:13,a:0.48},
  {x:205,y:720,w:75,h:13,a:0.35},
  {x:395,y:720,w:75,h:13,a:-0.35}
];

const tunnels = [
  {x:165,y:235,toX:435,toY:505,flash:0},
  {x:435,y:235,toX:165,toY:505,flash:0}
];

const leftFlipper = {
  x:160,y:790,length:120,
  angle:-0.12,endX:280,endY:776
};

const rightFlipper = {
  x:440,y:790,length:120,
  angle:Math.PI+0.12,endX:320,endY:776
};

function addScore(points,x,y) {
  score += points;
  scoreText.textContent = String(score).padStart(6,"0");
  floatingTexts.push({
    x,y,text:"+"+points,life:55
  });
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
  tunnelCooldown = 0;
  particles = [];
  floatingTexts = [];

  bumpers.forEach(b => {
    b.cooldown = 0;
    b.pulse = 0;
  });

  bonuses.forEach(b => {
    b.cooldown = 0;
    b.ring = 0;
  });

  tunnels.forEach(t => t.flash = 0);

  leftFlipper.angle = -0.12;
  rightFlipper.angle = Math.PI+0.12;

  startScreen.hidden = true;
  gameOver.hidden = true;

  running = true;
  lastTime = 0;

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

function makeParticles(x,y,color,count=12) {
  for (let i=0;i<count;i++) {
    const a = Math.random()*Math.PI*2;
    const speed = 1+Math.random()*4;

    particles.push({
      x,y,
      vx:Math.cos(a)*speed,
      vy:Math.sin(a)*speed,
      life:25+Math.random()*20,
      color,
      size:2+Math.random()*3
    });
  }
}

function drawBackground() {
  const g = ctx.createLinearGradient(0,0,600,900);
  g.addColorStop(0,"#1b303b");
  g.addColorStop(0.5,"#0b1923");
  g.addColorStop(1,"#111e27");

  ctx.fillStyle = g;
  ctx.fillRect(0,0,W,H);

  // Carcasa exterior
  ctx.fillStyle = "#304752";
  ctx.beginPath();
  ctx.moveTo(85,65);
  ctx.lineTo(470,65);
  ctx.lineTo(470,790);
  ctx.lineTo(450,860);
  ctx.lineTo(135,860);
  ctx.lineTo(85,790);
  ctx.closePath();
  ctx.fill();

  // Superficie de juego
  ctx.fillStyle = "#0c1923";
  ctx.beginPath();
  ctx.moveTo(103,82);
  ctx.lineTo(452,82);
  ctx.lineTo(452,785);
  ctx.lineTo(438,840);
  ctx.lineTo(147,840);
  ctx.lineTo(103,780);
  ctx.closePath();
  ctx.fill();

  // Paneles del suelo
  ctx.strokeStyle = "#263d49";
  ctx.lineWidth = 2;

  for(let y=120;y<820;y+=85) {
    ctx.beginPath();
    ctx.moveTo(112,y);
    ctx.lineTo(442,y);
    ctx.stroke();
  }

  // Líneas técnicas
  ctx.strokeStyle = "#395663";
  ctx.lineWidth = 2;

  for(let x=140;x<440;x+=75) {
    ctx.beginPath();
    ctx.moveTo(x,90);
    ctx.lineTo(x,820);
    ctx.stroke();
  }

  // Carril de lanzamiento
  ctx.fillStyle = "#1c3541";
  ctx.fillRect(485,85,65,755);

  ctx.strokeStyle = "#65818b";
  ctx.lineWidth = 4;
  ctx.strokeRect(485,85,65,755);

  ctx.strokeStyle = "#3c8290";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(500,95);
  ctx.lineTo(500,825);
  ctx.moveTo(535,95);
  ctx.lineTo(535,825);
  ctx.stroke();

  // Luces de la estructura
  for(let y=140;y<790;y+=95) {
    ctx.fillStyle = "#477f89";
    ctx.fillRect(93,y,6,28);
    ctx.fillRect(456,y,6,28);
  }

  // Bordes inferiores y hueco central
  ctx.strokeStyle = "#80969d";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(90,75);
  ctx.lineTo(90,785);
  ctx.lineTo(145,850);
  ctx.lineTo(282,850);

  ctx.moveTo(318,850);
  ctx.lineTo(450,850);
  ctx.lineTo(465,785);
  ctx.lineTo(465,75);
  ctx.stroke();
}

function drawRamp(x,y,flip=false) {
  ctx.save();
  ctx.translate(x,y);
  if(flip) ctx.scale(-1,1);

  // Cuerpo de la rampa
  ctx.strokeStyle = "#273f4b";
  ctx.lineWidth = 24;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-75,65);
  ctx.bezierCurveTo(-95,0,-40,-65,35,-55);
  ctx.stroke();

  // Borde metálico
  ctx.strokeStyle = "#718d96";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-75,65);
  ctx.bezierCurveTo(-95,0,-40,-65,35,-55);
  ctx.stroke();

  // Interior iluminado
  ctx.strokeStyle = "#477d89";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-70,60);
  ctx.bezierCurveTo(-85,0,-35,-58,32,-51);
  ctx.stroke();

  ctx.restore();
}

function drawTunnel(t) {
  ctx.save();

  ctx.shadowBlur = t.flash>0 ? 28 : 12;
  ctx.shadowColor = "#64b4bd";

  ctx.fillStyle = "#243e49";
  ctx.beginPath();
  ctx.arc(t.x,t.y,26,0,Math.PI*2);
  ctx.fill();

  ctx.strokeStyle = "#7899a1";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = "#07141d";
  ctx.beginPath();
  ctx.arc(t.x,t.y,17,0,Math.PI*2);
  ctx.fill();

  ctx.strokeStyle = "#4c9aa5";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(t.x,t.y,11,0,Math.PI*2);
  ctx.stroke();

  ctx.restore();

  if(t.flash>0) t.flash--;
}

function drawBumpers() {
  bumpers.forEach(b=>{
    ctx.save();
    ctx.shadowBlur = b.pulse>0 ? 25 : 10;
    ctx.shadowColor = "#69aeb8";

    ctx.fillStyle = "#243d49";
    ctx.beginPath();
    ctx.arc(b.x,b.y,b.r,0,Math.PI*2);
    ctx.fill();

    ctx.strokeStyle = "#83aab1";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = "#477f8a";
    ctx.beginPath();
    ctx.arc(b.x,b.y,b.r*0.53,0,Math.PI*2);
    ctx.fill();

    ctx.fillStyle = "#a7c6c9";
    ctx.beginPath();
    ctx.arc(b.x,b.y,5,0,Math.PI*2);
    ctx.fill();

    ctx.restore();

    if(b.pulse>0) b.pulse--;
    if(b.cooldown>0) b.cooldown--;
  });
}

function drawBonuses() {
  bonuses.forEach(b=>{
    ctx.save();

    // Ondas expansivas del bonus
    if(b.ring>0) {
      for(let i=0;i<3;i++) {
        const radius = 12+(45-b.ring)+i*13;
        ctx.beginPath();
        ctx.arc(b.x,b.y,radius,0,Math.PI*2);
        ctx.strokeStyle = `rgba(225,177,105,${Math.max(0,b.ring/45-i*0.18)})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      b.ring--;
    }

    ctx.shadowBlur = 18;
    ctx.shadowColor = "#d8a45c";

    ctx.fillStyle = "#5d4a32";
    ctx.beginPath();
    ctx.arc(b.x,b.y,b.r+5,0,Math.PI*2);
    ctx.fill();

    ctx.fillStyle = "#d7a75f";
    ctx.beginPath();
    ctx.arc(b.x,b.y,b.r,0,Math.PI*2);
    ctx.fill();

    ctx.fillStyle = "#fff0c8";
    ctx.beginPath();
    ctx.arc(b.x,b.y,4,0,Math.PI*2);
    ctx.fill();

    ctx.restore();

    if(b.cooldown>0) b.cooldown--;
  });
}

function drawObstacles() {
  obstacles.forEach(o=>{
    ctx.save();
    ctx.translate(o.x,o.y);
    ctx.rotate(o.a);

    ctx.fillStyle = "#405965";
    ctx.fillRect(-o.w/2,-o.h/2,o.w,o.h);

    ctx.strokeStyle = "#9aafb3";
    ctx.lineWidth = 3;
    ctx.strokeRect(-o.w/2,-o.h/2,o.w,o.h);

    ctx.fillStyle = "#76949b";
    ctx.fillRect(-o.w/2+8,-2,o.w-16,4);

    ctx.restore();
  });
}

function drawFlipper(f,color) {
  ctx.save();
  ctx.translate(f.x,f.y);
  ctx.rotate(f.angle);

  ctx.shadowBlur = 12;
  ctx.shadowColor = color;

  ctx.fillStyle = "#9aadb2";
  ctx.beginPath();
  ctx.moveTo(0,-9);
  ctx.lineTo(f.length-8,-6);
  ctx.lineTo(f.length,0);
  ctx.lineTo(f.length-8,6);
  ctx.lineTo(0,9);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#dce8e8";
  ctx.beginPath();
  ctx.arc(7,0,8,0,Math.PI*2);
  ctx.fill();

  ctx.restore();

  f.endX = f.x+Math.cos(f.angle)*f.length;
  f.endY = f.y+Math.sin(f.angle)*f.length;
}

function drawBall() {
  const g = ctx.createRadialGradient(
    ball.x-5,ball.y-6,2,
    ball.x,ball.y,ball.r
  );

  g.addColorStop(0,"#ffffff");
  g.addColorStop(0.4,"#c5e3e5");
  g.addColorStop(1,"#527987");

  ctx.save();
  ctx.shadowBlur = 18;
  ctx.shadowColor = "#8ad2dc";

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(ball.x,ball.y,ball.r,0,Math.PI*2);
  ctx.fill();

  ctx.restore();
}

function drawEffects() {
  particles.forEach(p=>{
    ctx.globalAlpha = Math.max(0,p.life/45);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.size,0,Math.PI*2);
    ctx.fill();

    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.97;
    p.vy *= 0.97;
    p.life--;
  });

  ctx.globalAlpha = 1;
  particles = particles.filter(p=>p.life>0);

  floatingTexts.forEach(t=>{
    ctx.globalAlpha = Math.max(0,t.life/55);
    ctx.fillStyle = "#f1c47e";
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "center";
    ctx.fillText(t.text,t.x,t.y);

    t.y -= 0.7;
    t.life--;
  });

  ctx.globalAlpha = 1;
  floatingTexts = floatingTexts.filter(t=>t.life>0);
}

function draw() {
  ctx.clearRect(0,0,W,H);

  drawBackground();

  // Rampas curvas
  drawRamp(170,430,false);
  drawRamp(430,430,true);

  // Túneles
  tunnels.forEach(drawTunnel);

  drawObstacles();
  drawBumpers();
  drawBonuses();

  drawFlipper(leftFlipper,"#6ca9b4");
  drawFlipper(rightFlipper,"#6ca9b4");

  drawEffects();
  drawBall();
}

function distanceToSegment(px,py,x1,y1,x2,y2) {
  const dx=x2-x1;
  const dy=y2-y1;
  const len=dx*dx+dy*dy;

  let t=((px-x1)*dx+(py-y1)*dy)/len;
  t=Math.max(0,Math.min(1,t));

  const cx=x1+t*dx;
  const cy=y1+t*dy;

  return Math.hypot(px-cx,py-cy);
}

function collideFlipper(f,pressed,side) {
  const d=distanceToSegment(
    ball.x,ball.y,
    f.x,f.y,f.endX,f.endY
  );

  if(d<ball.r+10 && ball.vy>0) {
    ball.vy=pressed?-14:-9;
    ball.vx += side==="left"?2.5:-2.5;
    ball.y=Math.min(ball.y,f.y-17);
  }
}

function updateFlippers() {
  const leftTarget=leftPressed?-0.65:-0.12;
  const rightTarget=rightPressed?Math.PI+0.65:Math.PI+0.12;

  leftFlipper.angle += (leftTarget-leftFlipper.angle)*0.35;
  rightFlipper.angle += (rightTarget-rightFlipper.angle)*0.35;
}

function collideBumpers() {
  bumpers.forEach(b=>{
    const dx=ball.x-b.x;
    const dy=ball.y-b.y;
    const d=Math.hypot(dx,dy);

    if(d<ball.r+b.r && b.cooldown<=0) {
      const a=Math.atan2(dy,dx);

      ball.vx=Math.cos(a)*10;
      ball.vy=Math.sin(a)*10;

      ball.x=b.x+Math.cos(a)*(ball.r+b.r+2);
      ball.y=b.y+Math.sin(a)*(ball.r+b.r+2);

      b.cooldown=18;
      b.pulse=14;

      addScore(b.points,b.x,b.y-35);
      makeParticles(b.x,b.y,"#76b8c2",14);
    }
  });
}

function collideBonuses() {
  bonuses.forEach(b=>{
    const d=Math.hypot(ball.x-b.x,ball.y-b.y);

    if(d<ball.r+b.r && b.cooldown<=0) {
      b.cooldown=35;
      b.ring=45;

      addScore(b.points,b.x,b.y-25);
      makeParticles(b.x,b.y,"#e8b96d",24);

      const a=Math.atan2(ball.y-b.y,ball.x-b.x);
      ball.vx += Math.cos(a)*4;
      ball.vy -= 3;
    }
  });
}

function collideObstacles() {
  obstacles.forEach(o=>{
    const dx=ball.x-o.x;
    const dy=ball.y-o.y;

    if(
      Math.abs(dx)<o.w/2+ball.r &&
      Math.abs(dy)<o.h/2+ball.r
    ) {
      ball.vy *= -0.9;
      ball.vx += dx>0?2:-2;
      ball.y += dy>0?5:-5;
    }
  });
}

function useTunnels() {
  if(tunnelCooldown>0) {
    tunnelCooldown--;
    return;
  }

  tunnels.forEach(t=>{
    const d=Math.hypot(ball.x-t.x,ball.y-t.y);

    if(d<25) {
      ball.x=t.toX;
      ball.y=t.toY;

      ball.vx = ball.vx===0?4:-ball.vx;
      ball.vy = -Math.abs(ball.vy)-2;

      t.flash=18;
      tunnelCooldown=45;

      makeParticles(t.x,t.y,"#72bdc5",18);
      makeParticles(t.toX,t.toY,"#72bdc5",18);
    }
  });
}

function updateBall() {
  if(!launched) return;

  if(ball.inLane) {
    ball.y += ball.vy;

    if(ball.y<180) {
      ball.inLane=false;
      ball.x=445;
      ball.vx=-5;
      ball.vy=3;
    }
    return;
  }

  ball.vy += 0.22;
  ball.x += ball.vx;
  ball.y += ball.vy;

  ball.vx *= 0.997;
  ball.vy *= 0.997;

  // Paredes laterales
  if(ball.x<105+ball.r) {
    ball.x=105+ball.r;
    ball.vx=Math.abs(ball.vx)*0.85;
  }

  if(ball.x>450-ball.r) {
    ball.x=450-ball.r;
    ball.vx=-Math.abs(ball.vx)*0.85;
  }

  // Pared superior
  if(ball.y<90+ball.r) {
    ball.y=90+ball.r;
    ball.vy=Math.abs(ball.vy)*0.8;
  }

  collideObstacles();
  collideBumpers();
  collideBonuses();
  useTunnels();

  collideFlipper(leftFlipper,leftPressed,"left");
  collideFlipper(rightFlipper,rightPressed,"right");

  // Salida central estrecha
  if(ball.y>850) {
    if(ball.x>282 && ball.x<318) {
      endGame();
      return;
    }

    ball.y=850;
    ball.vy=-Math.abs(ball.vy)*0.7;

    if(ball.x<=282) {
      ball.vx=Math.min(Math.abs(ball.vx)+2,10);
    } else {
      ball.vx=-Math.min(Math.abs(ball.vx)+2,10);
    }
  }

  ball.vx=Math.max(-16,Math.min(16,ball.vx));
  ball.vy=Math.max(-18,Math.min(18,ball.vy));
}

function loop(timestamp) {
  if(!running) return;

  const delta=lastTime
    ? Math.min((timestamp-lastTime)/16.67,2)
    : 1;

  lastTime=timestamp;

  updateFlippers();

  for(let i=0;i<Math.ceil(delta);i++) {
    updateBall();
  }

  draw();

  if(running) {
    animationId=requestAnimationFrame(loop);
  }
}

function setFlipper(button,side) {
  const press=e=>{
    e.preventDefault();
    if(side==="left") leftPressed=true;
    if(side==="right") rightPressed=true;
  };

  const release=e=>{
    e.preventDefault();
    if(side==="left") leftPressed=false;
    if(side==="right") rightPressed=false;
  };

  button.addEventListener("pointerdown",press);
  button.addEventListener("pointerup",release);
  button.addEventListener("pointerleave",release);
  button.addEventListener("pointercancel",release);
}

setFlipper(leftButton,"left");
setFlipper(rightButton,"right");

startButton.addEventListener("click",resetGame);
restartButton.addEventListener("click",resetGame);

launchButton.addEventListener("pointerdown",e=>{
  e.preventDefault();
  launchBall();
});

draw();
