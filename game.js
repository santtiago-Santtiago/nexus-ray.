
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 600, H = 900;
let score = 0;
let playing = false;
let launched = false;
let lastTime = 0;

let ball = {x:520,y:790,vx:0,vy:0,r:11};

let leftPressed = false;
let rightPressed = false;
let leftAngle = 0.35;
let rightAngle = Math.PI - 0.35;

let particles = [];
let rings = [];
let bumperCooldown = new Map();
let targetCooldown = new Map();

const bumpers = [
  {x:180,y:190,r:35,color:"#ffdf38",points:100},
  {x:390,y:190,r:35,color:"#ff4e65",points:100},
  {x:285,y:315,r:39,color:"#39e4e5",points:150},
  {x:150,y:440,r:31,color:"#a76cff",points:100},
  {x:420,y:440,r:31,color:"#ff9c36",points:100},
  {x:285,y:535,r:29,color:"#66ed8a",points:200}
];

const targets = [
  {x:105,y:300,color:"#ffdf38"},
  {x:495,y:300,color:"#ffdf38"},
  {x:105,y:365,color:"#ff4e65"},
  {x:495,y:365,color:"#ff4e65"},
  {x:105,y:510,color:"#39e4e5"},
  {x:495,y:510,color:"#39e4e5"}
];

const obstacles = [
  {x:215,y:405,w:65,a:-0.55},
  {x:320,y:405,w:65,a:0.55},
  {x:205,y:600,w:75,a:0.5},
  {x:320,y:600,w:75,a:-0.5}
];

function updateScore(n){
  score += n;
  document.getElementById("score").textContent =
    String(score).padStart(6,"0");
}

function burst(x,y,color){
  rings.push({x,y,r:8,alpha:1,color});
  for(let i=0;i<14;i++){
    const a=Math.random()*Math.PI*2;
    const s=1+Math.random()*4;
    particles.push({
      x,y,
      vx:Math.cos(a)*s,
      vy:Math.sin(a)*s,
      life:35,
      color
    });
  }
}

function launch(){
  if(playing) return;

  playing = true;
  launched = true;

  document.getElementById("startScreen").style.display="none";
  document.getElementById("gameOver").hidden=true;

  // Impulso fuerte por el carril lateral
  ball = {
    x:520,
    y:790,
    vx:0,
    vy:-25,
    r:11
  };
}

function resetGame(){
  score=0;
  updateScore(0);
  particles=[];
  rings=[];
  bumperCooldown.clear();
  targetCooldown.clear();

  playing=false;
  launched=false;
  ball={x:520,y:790,vx:0,vy:0,r:11};

  document.getElementById("gameOver").hidden=true;
  document.getElementById("startScreen").style.display="flex";
}

document.getElementById("startButton").addEventListener("click",launch);
document.getElementById("restartButton").addEventListener("click",resetGame);
document.getElementById("launchButton").addEventListener("pointerdown",e=>{
  e.preventDefault();
  launch();
});

function holdButton(id,side){
  const el=document.getElementById(id);

  el.addEventListener("pointerdown",e=>{
    e.preventDefault();
    if(side==="left") leftPressed=true;
    else rightPressed=true;
  });

  ["pointerup","pointerleave","pointercancel"].forEach(ev=>{
    el.addEventListener(ev,()=>{
      if(side==="left") leftPressed=false;
      else rightPressed=false;
    });
  });
}

holdButton("leftFlipper","left");
holdButton("rightFlipper","right");

function bounceFromCircle(obj,key){
  const dx=ball.x-obj.x;
  const dy=ball.y-obj.y;
  const d=Math.hypot(dx,dy);
  const min=ball.r+obj.r;

  if(d>=min || d===0) return;
  if(bumperCooldown.has(key)) return;

  const nx=dx/d,ny=dy/d;

  ball.x=obj.x+nx*(min+1);
  ball.y=obj.y+ny*(min+1);

  const speed=ball.vx*nx+ball.vy*ny;

  if(speed<0){
    ball.vx-=2*speed*nx;
    ball.vy-=2*speed*ny;
  }

  // Impulso extra del bumper
  ball.vx+=nx*3;
  ball.vy+=ny*3;

  const current=Math.hypot(ball.vx,ball.vy);
  if(current<9){
    ball.vx*=1.7;
    ball.vy*=1.7;
  }

  updateScore(obj.points);
  burst(obj.x,obj.y,obj.color);
  bumperCooldown.set(key,12);
}

function segmentCollision(x1,y1,x2,y2){
  const dx=x2-x1,dy=y2-y1;
  const len=dx*dx+dy*dy;

  let t=((ball.x-x1)*dx+(ball.y-y1)*dy)/len;
  t=Math.max(0,Math.min(1,t));

  const px=x1+t*dx;
  const py=y1+t*dy;

  const ax=ball.x-px;
  const ay=ball.y-py;
  const d=Math.hypot(ax,ay);

  if(d<ball.r+8 && d>0){
    const nx=ax/d,ny=ay/d;

    ball.x=px+nx*(ball.r+9);
    ball.y=py+ny*(ball.r+9);

    const speed=ball.vx*nx+ball.vy*ny;
    if(speed<0){
      ball.vx-=2*speed*nx;
      ball.vy-=2*speed*ny;
    }
  }
}

function hitTarget(t,i){
  const dx=ball.x-t.x;
  const dy=ball.y-t.y;
  const d=Math.hypot(dx,dy);

  if(d>ball.r+12 || targetCooldown.has(i)) return;

  const nx=dx/d,ny=dy/d;

  ball.x=t.x+nx*(ball.r+13);
  ball.y=t.y+ny*(ball.r+13);

  ball.vx+=nx*5;
  ball.vy+=ny*5;

  updateScore(50);
  burst(t.x,t.y,t.color);
  targetCooldown.set(i,15);
}

function update(dt){
  const step=Math.min(dt/16.67,2);

  for(const [k,v] of bumperCooldown){
    if(v<=1) bumperCooldown.delete(k);
    else bumperCooldown.set(k,v-1);
  }

  for(const [k,v] of targetCooldown){
    if(v<=1) targetCooldown.delete(k);
    else targetCooldown.set(k,v-1);
  }

  if(!playing) return;

  // Física
  ball.vy+=0.20*step;
  ball.x+=ball.vx*step;
  ball.y+=ball.vy*step;

  ball.vx*=0.999;
  ball.vy*=0.999;

  // Salida del carril: la bolita entra al tablero
  if(ball.y<165 && ball.x>480){
    ball.x=450;
    ball.y=170;
    ball.vx=-8;
    ball.vy=5;
  }

  // Paredes del área de juego
  if(ball.x<48+ball.r){
    ball.x=48+ball.r;
    ball.vx=Math.abs(ball.vx)*0.85;
  }

  if(ball.x>552-ball.r && ball.y>165){
    ball.x=552-ball.r;
    ball.vx=-Math.abs(ball.vx)*0.85;
  }

  if(ball.y<45+ball.r){
    ball.y=45+ball.r;
    ball.vy=Math.abs(ball.vy)*0.85;
  }

  // Bumpers
  bumpers.forEach((b,i)=>bounceFromCircle(b,"b"+i));

  // Objetivos laterales
  targets.forEach((t,i)=>hitTarget(t,i));

  // Obstáculos inclinados
  obstacles.forEach(o=>{
    const c=Math.cos(o.a);
    const s=Math.sin(o.a);

    const x1=o.x-o.w/2*c;
    const y1=o.y-o.w/2*s;
    const x2=o.x+o.w/2*c;
    const y2=o.y+o.w/2*s;

    segmentCollision(x1,y1,x2,y2);
  });

  // Paletas
  leftAngle=leftPressed?-0.55:0.35;
  rightAngle=rightPressed?Math.PI+0.55:Math.PI-0.35;

  segmentCollision(
    220,790,
    220+Math.cos(leftAngle)*115,
    790+Math.sin(leftAngle)*115
  );

  segmentCollision(
    380,790,
    380+Math.cos(rightAngle)*115,
    790+Math.sin(rightAngle)*115
  );

  // Pérdida únicamente por el hueco central
  if(ball.y>865){
    if(ball.x>265 && ball.x<335){
      playing=false;
      document.getElementById("gameOver").hidden=false;
      document.getElementById("finalScore").textContent=
        "PUNTUACIÓN: "+score;
    }else{
      ball.y=865;
      ball.vy=-Math.abs(ball.vy)*0.7;
    }
  }

  // Seguridad para no quedar fuera del tablero
  if(ball.x<35 || ball.x>565){
    ball.x=Math.max(35,Math.min(565,ball.x));
    ball.vx*=-0.7;
  }

  particles.forEach(p=>{
    p.x+=p.vx*step;
    p.y+=p.vy*step;
    p.life-=step;
  });

  particles=particles.filter(p=>p.life>0);

  rings.forEach(r=>{
    r.r+=2.5*step;
    r.alpha-=0.035*step;
  });

  rings=rings.filter(r=>r.alpha>0);
}

function drawBackground(){
  const g=ctx.createLinearGradient(0,0,600,900);
  g.addColorStop(0,"#173e78");
  g.addColorStop(0.5,"#126078");
  g.addColorStop(1,"#092d50");

  ctx.fillStyle=g;
  ctx.fillRect(0,0,W,H);

  ctx.fillStyle="#e83d4f";
  ctx.fillRect(25,25,550,850);

  ctx.fillStyle="#f6ce4b";
  ctx.fillRect(34,34,532,832);

  ctx.fillStyle="#123653";
  ctx.fillRect(43,43,514,814);

  for(let y=65;y<840;y+=38){
    ctx.fillStyle="#ffe477";
    ctx.beginPath();ctx.arc(38,y,4,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(562,y,4,0,Math.PI*2);ctx.fill();
  }

  ctx.textAlign="center";
  ctx.fillStyle="#f7d75a";
  ctx.font="bold 25px Arial";
  ctx.fillText("NEXUS RAY",300,82);

  ctx.fillStyle="#fff";
  ctx.font="bold 10px Arial";
  ctx.fillText("ARCADE PINBALL",300,101);
}

function drawBumpers(){
  bumpers.forEach(b=>{
    ctx.save();
    ctx.shadowBlur=22;
    ctx.shadowColor=b.color;
    ctx.fillStyle=b.color;

    ctx.beginPath();
    ctx.arc(b.x,b.y,b.r,0,Math.PI*2);
    ctx.fill();

    ctx.shadowBlur=0;
    ctx.fillStyle="#fff7d6";
    ctx.beginPath();
    ctx.arc(b.x,b.y,b.r*0.62,0,Math.PI*2);
    ctx.fill();

    ctx.fillStyle=b.color;
    ctx.beginPath();
    ctx.arc(b.x,b.y,b.r*0.38,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
  });
}

function drawTargets(){
  targets.forEach(t=>{
    ctx.save();
    ctx.shadowBlur=14;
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

function drawObstacles(){
  obstacles.forEach(o=>{
    ctx.save();
    ctx.translate(o.x,o.y);
    ctx.rotate(o.a);
    ctx.fillStyle="#d9e7ef";
    ctx.strokeStyle="#ffcc4a";
    ctx.lineWidth=4;

    ctx.beginPath();
    ctx.roundRect(-o.w/2,-8,o.w,16,7);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
}

function drawFlipper(x,y,a){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(a);

  ctx.shadowBlur=12;
  ctx.shadowColor="#ffdc64";
  ctx.fillStyle="#f2c94c";
  ctx.strokeStyle="#fff1a8";
  ctx.lineWidth=3;

  ctx.beginPath();
  ctx.roundRect(0,-10,115,20,10);
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur=0;
  ctx.fillStyle="#a93d32";
  ctx.beginPath();
  ctx.arc(5,0,10,0,Math.PI*2);
  ctx.fill();
  ctx.restore();
}

function drawBall(){
  const g=ctx.createRadialGradient(
    ball.x-4,ball.y-5,2,
    ball.x,ball.y,ball.r+3
  );

  g.addColorStop(0,"#ffffff");
  g.addColorStop(0.4,"#d9f6ff");
  g.addColorStop(1,"#718b9d");

  ctx.save();
  ctx.shadowBlur=15;
  ctx.shadowColor="#ffffff";
  ctx.fillStyle=g;
  ctx.beginPath();
  ctx.arc(ball.x,ball.y,ball.r,0,Math.PI*2);
  ctx.fill();
  ctx.restore();
}

function drawEffects(){
  rings.forEach(r=>{
    ctx.save();
    ctx.globalAlpha=r.alpha;
    ctx.strokeStyle=r.color;
    ctx.lineWidth=5;
    ctx.beginPath();
    ctx.arc(r.x,r.y,r.r,0,Math.PI*2);
    ctx.stroke();
    ctx.restore();
  });

  particles.forEach(p=>{
    ctx.globalAlpha=Math.max(0,p.life/35);
    ctx.fillStyle=p.color;
    ctx.fillRect(p.x,p.y,5,5);
  });

  ctx.globalAlpha=1;
}

function draw(){
  drawBackground();

  // Laterales
  ctx.strokeStyle="#d9e9ff";
  ctx.lineWidth=5;
  ctx.beginPath();
  ctx.moveTo(65,115);
  ctx.lineTo(65,735);
  ctx.quadraticCurveTo(65,820,155,840);

  ctx.moveTo(535,115);
  ctx.lineTo(535,735);
  ctx.quadraticCurveTo(535,820,445,840);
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

  drawTargets();
  drawObstacles();
  drawBumpers();

  drawFlipper(220,790,leftAngle);
  drawFlipper(380,790,rightAngle);

  ctx.fillStyle="#f7d65b";
  [220,380].forEach(x=>{
    ctx.beginPath();
    ctx.arc(x,790,13,0,Math.PI*2);
    ctx.fill();
  });

  drawEffects();
  drawBall();

  ctx.fillStyle="#fff";
  ctx.font="bold 13px Arial";
  ctx.textAlign="center";
  ctx.fillText("¡GOLPEÁ LOS OBJETIVOS Y SUMÁ PUNTOS!",300,130);
}

function loop(time){
  const dt=lastTime?time-lastTime:16.67;
  lastTime=time;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
