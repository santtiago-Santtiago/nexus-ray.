
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 600, H = 900;

let score = 0;
let playing = false;
let lastTime = 0;

let ball = { x: 520, y: 790, vx: 0, vy: 0, r: 11 };

let leftPressed = false;
let rightPressed = false;
let leftAngle = 0.35;
let rightAngle = Math.PI - 0.35;

let particles = [];
let rings = [];
let bumperCooldown = new Map();
let targetCooldown = new Map();
let bonusCooldown = new Map();

const backgroundImage = new Image();
backgroundImage.src = "./fondo-casino.png";

let backgroundLoaded = false;

backgroundImage.onload = () => {
  backgroundLoaded = true;
};

backgroundImage.onerror = () => {
  backgroundLoaded = false;
};

const bumpers = [
  {x:180,y:190,r:34,color:"#ffd447",points:100,icon:"7"},
  {x:390,y:190,r:34,color:"#ff5271",points:100,icon:"★"},
  {x:285,y:315,r:38,color:"#45dce9",points:150,icon:"♦"},
  {x:150,y:440,r:30,color:"#b47aff",points:100,icon:"♠"},
  {x:420,y:440,r:30,color:"#ff9c42",points:100,icon:"♛"},
  {x:285,y:535,r:29,color:"#65e99a",points:200,icon:"★"}
];

const targets = [
  {x:105,y:300,color:"#ffdf38"},
  {x:495,y:300,color:"#ffdf38"},
  {x:105,y:365,color:"#ff5271"},
  {x:495,y:365,color:"#ff5271"},
  {x:105,y:510,color:"#43dce9"},
  {x:495,y:510,color:"#43dce9"}
];

const obstacles = [
  {x:215,y:405,w:65,a:-0.55},
  {x:320,y:405,w:65,a:0.55},
  {x:205,y:600,w:75,a:0.5},
  {x:320,y:600,w:75,a:-0.5}
];

const bonuses = [
  {x:285,y:125,r:19,type:"diamond",color:"#48e9ff",icon:"♦",points:500},
  {x:115,y:235,r:19,type:"star",color:"#ffe04b",icon:"★",points:300},
  {x:485,y:235,r:19,type:"square",color:"#ff5b83",icon:"7",points:400},
  {x:285,y:405,r:19,type:"hex",color:"#c18aff",icon:"♛",points:500},
  {x:115,y:575,r:19,type:"circle",color:"#55e6a0",icon:"♠",points:300},
  {x:485,y:575,r:19,type:"diamond",color:"#ffad45",icon:"♦",points:400},
  {x:285,y:675,r:20,type:"star",color:"#ffe04b",icon:"★",points:700}
];

function updateScore(n) {
  score += n;
  document.getElementById("score").textContent =
    String(score).padStart(6, "0");
}

function burst(x,y,color) {
  rings.push({x,y,r:8,alpha:1,color});

  for(let i=0;i<18;i++) {
    const a = Math.random()*Math.PI*2;
    const s = 1+Math.random()*5;

    particles.push({
      x,y,
      vx:Math.cos(a)*s,
      vy:Math.sin(a)*s,
      life:38,
      color
    });
  }
}

function launch() {
  if(playing) return;

  playing = true;

  document.getElementById("startScreen").style.display = "none";
  document.getElementById("gameOver").hidden = true;

  ball = {
    x:520,
    y:790,
    vx:0,
    vy:-25,
    r:11
  };
}

function resetGame() {
  score = 0;
  updateScore(0);

  particles = [];
  rings = [];

  bumperCooldown.clear();
  targetCooldown.clear();
  bonusCooldown.clear();

  bonuses.forEach(b => b.expand = 0);

  playing = false;
  ball = {x:520,y:790,vx:0,vy:0,r:11};

  document.getElementById("gameOver").hidden = true;
  document.getElementById("startScreen").style.display = "flex";
}

document.getElementById("startButton").addEventListener("click", launch);
document.getElementById("restartButton").addEventListener("click", resetGame);

document.getElementById("launchButton").addEventListener("pointerdown", e => {
  e.preventDefault();
  launch();
});

function holdButton(id,side) {
  const el = document.getElementById(id);

  el.addEventListener("pointerdown",e => {
    e.preventDefault();
    if(side==="left") leftPressed = true;
    else rightPressed = true;
  });

  ["pointerup","pointerleave","pointercancel"].forEach(ev => {
    el.addEventListener(ev,() => {
      if(side==="left") leftPressed = false;
      else rightPressed = false;
    });
  });
}

holdButton("leftFlipper","left");
holdButton("rightFlipper","right");

function bounceFromCircle(obj,key) {
  const dx = ball.x-obj.x;
  const dy = ball.y-obj.y;
  const d = Math.hypot(dx,dy);
  const min = ball.r+obj.r;

  if(d>=min || d===0 || bumperCooldown.has(key)) return;

  const nx = dx/d;
  const ny = dy/d;

  ball.x = obj.x+nx*(min+1);
  ball.y = obj.y+ny*(min+1);

  const speed = ball.vx*nx+ball.vy*ny;

  if(speed<0) {
    ball.vx -= 2*speed*nx;
    ball.vy -= 2*speed*ny;
  }

  ball.vx += nx*3;
  ball.vy += ny*3;

  if(Math.hypot(ball.vx,ball.vy)<9) {
    ball.vx *= 1.5;
    ball.vy *= 1.5;
  }

  updateScore(obj.points);
  burst(obj.x,obj.y,obj.color);
  bumperCooldown.set(key,12);
}

function segmentCollision(x1,y1,x2,y2,flipper=false) {
  const dx = x2-x1;
  const dy = y2-y1;
  const len = dx*dx+dy*dy;

  let t = ((ball.x-x1)*dx+(ball.y-y1)*dy)/len;
  t = Math.max(0,Math.min(1,t));

  const px = x1+t*dx;
  const py = y1+t*dy;

  const ax = ball.x-px;
  const ay = ball.y-py;
  const d = Math.hypot(ax,ay);

  if(d<ball.r+9 && d>0) {
    const nx = ax/d;
    const ny = ay/d;

    ball.x = px+nx*(ball.r+10);
    ball.y = py+ny*(ball.r+10);

    const speed = ball.vx*nx+ball.vy*ny;

    if(speed<0) {
      ball.vx -= 2*speed*nx;
      ball.vy -= 2*speed*ny;
    }

    if(flipper) {
      ball.vy = Math.min(ball.vy,-7);
      ball.vx += nx*2;
    }
  }
}

function hitTarget(t,i) {
  const dx = ball.x-t.x;
  const dy = ball.y-t.y;
  const d = Math.hypot(dx,dy);

  if(d>ball.r+12 || d===0 || targetCooldown.has(i)) return;

  const nx = dx/d;
  const ny = dy/d;

  ball.x = t.x+nx*(ball.r+13);
  ball.y = t.y+ny*(ball.r+13);

  ball.vx += nx*5;
  ball.vy += ny*5;

  updateScore(50);
  burst(t.x,t.y,t.color);
  targetCooldown.set(i,15);
}

function hitBonus(b,i) {
  const dx = ball.x-b.x;
  const dy = ball.y-b.y;
  const d = Math.hypot(dx,dy);

  if(d>ball.r+b.r || d===0 || bonusCooldown.has(i)) return;

  const nx = dx/d;
  const ny = dy/d;

  ball.x = b.x+nx*(ball.r+b.r+2);
  ball.y = b.y+ny*(ball.r+b.r+2);

  ball.vx += nx*5;
  ball.vy += ny*5;

  updateScore(b.points);
  burst(b.x,b.y,b.color);

  b.expand = 1;
  bonusCooldown.set(i,25);
}

function update(dt) {
  const step = Math.min(dt/16.67,2);

  for(const map of [bumperCooldown,targetCooldown,bonusCooldown]) {
    for(const [k,v] of map) {
      if(v<=1) map.delete(k);
      else map.set(k,v-1);
    }
  }

  bonuses.forEach(b => {
    if(b.expand>0) {
      b.expand = Math.max(0,b.expand-0.045*step);
    }
  });

  if(!playing) {
    updateEffects(step);
    return;
  }

  ball.vy += 0.20*step;
  ball.x += ball.vx*step;
  ball.y += ball.vy*step;

  ball.vx *= 0.999;
  ball.vy *= 0.999;

  // Carril de lanzamiento
  if(ball.y<165 && ball.x>480) {
    ball.x=450;
    ball.y=170;
    ball.vx=-8;
    ball.vy=5;
  }

  // Pared izquierda y derecha
  if(ball.x<48+ball.r) {
    ball.x=48+ball.r;
    ball.vx=Math.abs(ball.vx)*0.85;
  }

  if(ball.x>552-ball.r && ball.y>165) {
    ball.x=552-ball.r;
    ball.vx=-Math.abs(ball.vx)*0.85;
  }

  if(ball.y<45+ball.r) {
    ball.y=45+ball.r;
    ball.vy=Math.abs(ball.vy)*0.85;
  }

  bumpers.forEach((b,i)=>bounceFromCircle(b,"b"+i));
  targets.forEach((t,i)=>hitTarget(t,i));
  bonuses.forEach((b,i)=>hitBonus(b,i));

  obstacles.forEach(o => {
    const c=Math.cos(o.a);
    const s=Math.sin(o.a);

    segmentCollision(
      o.x-o.w/2*c,
      o.y-o.w/2*s,
      o.x+o.w/2*c,
      o.y+o.w/2*s
    );
  });

  // Paletas
  leftAngle = leftPressed ? -0.55 : 0.35;
  rightAngle = rightPressed ? Math.PI+0.55 : Math.PI-0.35;

  segmentCollision(
    220,790,
    220+Math.cos(leftAngle)*115,
    790+Math.sin(leftAngle)*115,
    true
  );

  segmentCollision(
    380,790,
    380+Math.cos(rightAngle)*115,
    790+Math.sin(rightAngle)*115,
    true
  );

  // Paredes inferiores a los costados de las paletas.
  // La única abertura está entre x=265 y x=335.
  const bottomY = 855;

  if(ball.y+ball.r>=bottomY) {
    if(ball.x>265 && ball.x<335) {
      playing=false;

      document.getElementById("gameOver").hidden=false;
      document.getElementById("finalScore").textContent =
        "PUNTUACIÓN: "+score;
    } else {
      ball.y=bottomY-ball.r;
      ball.vy=-Math.abs(ball.vy)*0.75;
    }
  }

  // Límites de seguridad
  if(ball.x<35) {
    ball.x=35;
    ball.vx=Math.abs(ball.vx)*0.7;
  }

  if(ball.x>565) {
    ball.x=565;
    ball.vx=-Math.abs(ball.vx)*0.7;
  }

  updateEffects(step);
}

function updateEffects(step) {
  particles.forEach(p => {
    p.x+=p.vx*step;
    p.y+=p.vy*step;
    p.life-=step;
  });

  particles=particles.filter(p=>p.life>0);

  rings.forEach(r => {
    r.r+=2.5*step;
    r.alpha-=0.035*step;
  });

  rings=rings.filter(r=>r.alpha>0);
}

function drawBackground() {
  if(backgroundLoaded) {
    ctx.drawImage(backgroundImage,0,0,W,H);
  } else {
    const g=ctx.createLinearGradient(0,0,600,900);
    g.addColorStop(0,"#38164d");
    g.addColorStop(0.5,"#801d3d");
    g.addColorStop(1,"#20102f");

    ctx.fillStyle=g;
    ctx.fillRect(0,0,W,H);

    ctx.fillStyle="#ffe17b";
    ctx.font="bold 30px Arial";
    ctx.textAlign="center";
    ctx.fillText("NEXUS RAY",300,85);
  }

  // Marco de la máquina
  ctx.save();
  ctx.strokeStyle="#ffd45c";
  ctx.lineWidth=5;
  ctx.shadowColor="#ffbd42";
  ctx.shadowBlur=12;
  ctx.strokeRect(30,30,540,840);
  ctx.restore();

  // Superficie oscura translúcida para destacar el juego
  ctx.fillStyle="rgba(12,8,27,0.17)";
  ctx.fillRect(48,110,504,740);
}

function drawBumpers() {
  bumpers.forEach(b => {
    ctx.save();

    ctx.shadowBlur=22;
    ctx.shadowColor=b.color;
    ctx.fillStyle=b.color;

    ctx.beginPath();
    ctx.arc(b.x,b.y,b.r,0,Math.PI*2);
    ctx.fill();

    ctx.shadowBlur=0;
    ctx.fillStyle="#fff5d5";
    ctx.beginPath();
    ctx.arc(b.x,b.y,b.r*0.65,0,Math.PI*2);
    ctx.fill();

    ctx.fillStyle=b.color;
    ctx.font="bold 25px Arial";
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillText(b.icon,b.x,b.y+1);

    ctx.restore();
  });
}

function drawTargets() {
  targets.forEach(t => {
    ctx.save();
    ctx.shadowBlur=15;
    ctx.shadowColor=t.color;
    ctx.fillStyle=t.color;

    ctx.beginPath();
    ctx.arc(t.x,t.y,12,0,Math.PI*2);
    ctx.fill();

    ctx.fillStyle="#fff";
    ctx.beginPath();
    ctx.arc(t.x-3,t.y-3,4,0,Math.PI*2);
    ctx.fill();

    ctx.restore();
  });
}

function drawBonusShape(b) {
  const r=b.r*(1+(b.expand||0)*1.5);

  ctx.save();
  ctx.translate(b.x,b.y);

  ctx.shadowBlur=20;
  ctx.shadowColor=b.color;
  ctx.fillStyle=b.color;
  ctx.strokeStyle="#fff4c4";
  ctx.lineWidth=3;

  ctx.beginPath();

  if(b.type==="diamond") {
    ctx.moveTo(0,-r);
    ctx.lineTo(r,r*0.2);
    ctx.lineTo(0,r);
    ctx.lineTo(-r,r*0.2);
    ctx.closePath();
  } else if(b.type==="star") {
    for(let i=0;i<10;i++) {
      const a=-Math.PI/2+i*Math.PI/5;
      const rad=i%2===0?r:r*0.45;
      const x=Math.cos(a)*rad;
      const y=Math.sin(a)*rad;

      if(i===0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.closePath();
  } else if(b.type==="square") {
    ctx.roundRect(-r,-r,r*2,r*2,6);
  } else if(b.type==="hex") {
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      const x=Math.cos(a)*r;
      const y=Math.sin(a)*r;

      if(i===0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.closePath();
  } else {
    ctx.arc(0,0,r,0,Math.PI*2);
  }

  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur=0;
  ctx.fillStyle="#fff";
  ctx.font="bold 19px Arial";
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.fillText(b.icon,0,1);

  ctx.restore();
}

function drawObstacles() {
  obstacles.forEach(o => {
    ctx.save();
    ctx.translate(o.x,o.y);
    ctx.rotate(o.a);

    ctx.fillStyle="#f2d8a0";
    ctx.strokeStyle="#fff0a8";
    ctx.lineWidth=4;

    ctx.beginPath();
    ctx.roundRect(-o.w/2,-8,o.w,16,7);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  });
}

function drawFlipper(x,y,a) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(a);

  ctx.shadowBlur=14;
  ctx.shadowColor="#ffd45c";
  ctx.fillStyle="#f5c94f";
  ctx.strokeStyle="#fff1a8";
  ctx.lineWidth=3;

  ctx.beginPath();
  ctx.roundRect(0,-10,115,20,10);
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur=0;
  ctx.fillStyle="#a83b35";
  ctx.beginPath();
  ctx.arc(5,0,10,0,Math.PI*2);
  ctx.fill();

  ctx.restore();
}

function drawBall() {
  const g=ctx.createRadialGradient(
    ball.x-4,ball.y-5,2,
    ball.x,ball.y,ball.r+3
  );

  g.addColorStop(0,"#fff");
  g.addColorStop(0.4,"#d9f6ff");
  g.addColorStop(1,"#718b9d");

  ctx.save();
  ctx.shadowBlur=16;
  ctx.shadowColor="#fff";
  ctx.fillStyle=g;

  ctx.beginPath();
  ctx.arc(ball.x,ball.y,ball.r,0,Math.PI*2);
  ctx.fill();

  ctx.restore();
}

function drawEffects() {
  rings.forEach(r => {
    ctx.save();
    ctx.globalAlpha=r.alpha;
    ctx.strokeStyle=r.color;
    ctx.lineWidth=5;

    ctx.beginPath();
    ctx.arc(r.x,r.y,r.r,0,Math.PI*2);
    ctx.stroke();

    ctx.restore();
  });

  particles.forEach(p => {
    ctx.globalAlpha=Math.max(0,p.life/38);
    ctx.fillStyle=p.color;
    ctx.fillRect(p.x,p.y,5,5);
  });

  ctx.globalAlpha=1;
}

function draw() {
  drawBackground();

  // Paredes laterales
  ctx.save();
  ctx.strokeStyle="#fff0b0";
  ctx.lineWidth=6;
  ctx.shadowColor="#ffcf56";
  ctx.shadowBlur=9;

  ctx.beginPath();
  ctx.moveTo(65,115);
  ctx.lineTo(65,735);
  ctx.quadraticCurveTo(65,820,155,840);

  ctx.moveTo(535,115);
  ctx.lineTo(535,735);
  ctx.quadraticCurveTo(535,820,445,840);

  // Bordes inferiores: dejan solo el hueco central
  ctx.moveTo(155,840);
  ctx.lineTo(265,855);

  ctx.moveTo(335,855);
  ctx.lineTo(445,840);

  ctx.stroke();

  // Carril de lanzamiento
  ctx.strokeStyle="#f5c84c";
  ctx.lineWidth=4;
  ctx.beginPath();
  ctx.moveTo(490,150);
  ctx.lineTo(490,830);
  ctx.moveTo(550,150);
  ctx.lineTo(550,830);
  ctx.stroke();

  ctx.restore();

  drawTargets();
  drawObstacles();
  drawBumpers();

  bonuses.forEach(drawBonusShape);

  drawFlipper(220,790,leftAngle);
  drawFlipper(380,790,rightAngle);

  ctx.fillStyle="#f7d65b";

  [220,380].forEach(x => {
    ctx.beginPath();
    ctx.arc(x,790,13,0,Math.PI*2);
    ctx.fill();
  });

  drawEffects();
  drawBall();
}

function loop(time) {
  const dt=lastTime ? time-lastTime : 16.67;
  lastTime=time;

  update(dt);
  draw();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
