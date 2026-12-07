'use strict';

/* 01 - Single-page navigation, dropdown and mobile menu. */
const mainNav = document.getElementById('mainNav');
const menuToggle = document.getElementById('menuToggle');
const header = document.querySelector('.site-header');
const guideDropdown = document.getElementById('guideDropdown');
const guideTrigger = document.getElementById('guideTrigger');
const guideMenu = document.getElementById('guideMenu');
const guideLinks = [...guideMenu.querySelectorAll('a')];
const navLinks = [...mainNav.querySelectorAll('a')];
const tracked = [{link:guideTrigger,section:document.getElementById('home')}, ...navLinks.map(link => ({link,section:document.querySelector(link.hash)}))].filter(x=>x.section);
const preHeader = document.querySelector('.pre-header');
function updateHeaderHeight(){
  const root=document.documentElement;
  root.style.setProperty('--header-height', `${header.offsetHeight}px`);
  // The first screen includes both the utility bar and the sticky main header.
  root.style.setProperty('--top-bars-height', `${header.offsetHeight + preHeader.offsetHeight}px`);
}
function setGuide(open){guideMenu.hidden=!open;guideTrigger.setAttribute('aria-expanded',String(open));updateHeaderHeight();}
function closeMenu(){setGuide(false);mainNav.classList.remove('is-open');menuToggle.setAttribute('aria-expanded','false');updateHeaderHeight();}
menuToggle.addEventListener('click',()=>{const open=mainNav.classList.toggle('is-open');menuToggle.setAttribute('aria-expanded',String(open));if(!open)setGuide(false);updateHeaderHeight();});
guideTrigger.addEventListener('click',()=>setGuide(guideMenu.hidden));
guideTrigger.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setGuide(true);guideLinks[e.key==='ArrowDown'?0:guideLinks.length-1].focus();}});
guideMenu.addEventListener('keydown',e=>{const i=guideLinks.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();guideLinks[(i+(e.key==='ArrowDown'?1:-1)+guideLinks.length)%guideLinks.length].focus();}});
mainNav.addEventListener('click',e=>{const link=e.target.closest('a');if(link){closeMenu();if(guideLinks.includes(link))guideTrigger.focus({preventScroll:true});}});
document.addEventListener('pointerdown',e=>{if(!guideDropdown.contains(e.target))setGuide(false);if(!header.contains(e.target))closeMenu();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!guideMenu.hidden){setGuide(false);guideTrigger.focus();}else if(mainNav.classList.contains('is-open')){closeMenu();menuToggle.focus();}}});
if('ResizeObserver' in window){const headerObserver=new ResizeObserver(updateHeaderHeight);headerObserver.observe(header);headerObserver.observe(preHeader);}
function syncNavigation(){
  const line=header.getBoundingClientRect().height+48;
  const ordered=[...tracked].sort((a,b)=>a.section.offsetTop-b.section.offsetTop);
  let current=ordered[0];
  for(const item of ordered)if(item.section.getBoundingClientRect().top<=line)current=item;
  if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-3)current=tracked.find(x=>x.link.hash==='#contact')||current;
  const guideActive=current.link===guideTrigger||guideLinks.includes(current.link);
  guideTrigger.classList.toggle('is-active',guideActive);
  for(const link of navLinks){const active=link===current.link;link.classList.toggle('is-active',active);if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}
}
let scrollQueued=false;
window.addEventListener('scroll',()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(()=>{syncNavigation();scrollQueued=false;});}},{passive:true});
let wasMobile=window.innerWidth<=620;
window.addEventListener('resize',()=>{const mobile=window.innerWidth<=620;if(mobile!==wasMobile){closeMenu();wasMobile=mobile;}updateHeaderHeight();syncNavigation();});
window.addEventListener('load',()=>{updateHeaderHeight();syncNavigation();});
updateHeaderHeight();syncNavigation();

/* V7 - Measure the unchanged title/label area for exact 2x V6 pool sizing. */
const heroIntro = [...document.querySelectorAll('.hero-intro > .prototype-label, .hero-intro > .hero-copy')];
function updateHeroIntroHeight(){
  const height = heroIntro.reduce((total,element)=>{
    const style=getComputedStyle(element);
    return total+element.getBoundingClientRect().height+(parseFloat(style.marginTop)||0)+(parseFloat(style.marginBottom)||0);
  },0);
  document.documentElement.style.setProperty('--hero-intro-height', `${height}px`);
}
updateHeroIntroHeight();
if('ResizeObserver' in window){
  const introObserver=new ResizeObserver(updateHeroIntroHeight);
  heroIntro.forEach(element=>introObserver.observe(element));
}
window.addEventListener('resize',updateHeroIntroHeight);
window.addEventListener('load',updateHeroIntroHeight);

/* 02 - V13 ball pool: simulated participation, depth-weighted gusts and optional reflection.
   No official data, verification, network submission or personal-data persistence. */
const canvas = document.getElementById('poolCanvas');
const pool = document.getElementById('ballPool');
const ctx = canvas.getContext('2d');
const motionToggle = document.getElementById('motionToggle');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const rootStyle = getComputedStyle(document.documentElement);
const peerColors = [
  rootStyle.getPropertyValue('--accent').trim() || '#FED415',
  rootStyle.getPropertyValue('--accent-orange').trim() || '#FDA014',
  rootStyle.getPropertyValue('--accent-red').trim() || '#E14535',
  rootStyle.getPropertyValue('--accent-green').trim() || '#5FC756'
];
const visitorColor = rootStyle.getPropertyValue('--ink').trim() || '#272831';
const inkColor = rootStyle.getPropertyValue('--ink').trim() || '#272831';
let paused = motionPreference.matches;
let poolVisible = true;
let frame = 0, previous = 0, accumulator = 0;
// V12: low-frequency, localized upward gusts on the surface of the pile.
let nextAutoHopAt = 0;
let W = 0, H = 0, balls = [];
let gesture = null;
const reflectionPrompts = [
  'How did you feel after voting today?',
  'What surprised you most about the voting process?',
  'What moment from today would you like to remember?',
  'How did your experience compare with what you expected?',
  'What made the voting process easier or harder for you?',
  'What would you tell someone preparing for their first vote?',
  'What did taking part mean to you today?'
];
// Fictional samples only. They are not survey quotes or messages from real voters.
const sampleStories = [
  {name:'Anonymous',prompt:reflectionPrompts[0],answer:'I felt relieved when I understood what to do at each step.',peer:'What helped you feel more comfortable at the polling station?'},
  {name:'Alex',prompt:reflectionPrompts[1],answer:'I expected a complicated process, but the instructions made it easier to follow.',peer:'Was the process different from what you expected?'},
  {name:'Anonymous',prompt:reflectionPrompts[2],answer:'I would remember the moment I finished and stepped outside.',peer:'Which part of the experience will you remember most?'},
  {name:'Sam',prompt:reflectionPrompts[3],answer:'I was uncertain about how long it would take. Knowing the steps helped me plan.',peer:'How did you decide what time to go?'},
  {name:'Anonymous',prompt:reflectionPrompts[4],answer:'Clear signs helped me find my way. I would have liked more information about the queue.',peer:'Was there anything you found confusing?'},
  {name:'Jamie',prompt:reflectionPrompts[5],answer:'I would tell them to check their documents and read the guide beforehand.',peer:'What advice would you give a first-time voter?'},
  {name:'Anonymous',prompt:reflectionPrompts[6],answer:'It was a quiet moment to reflect on my own choices.',peer:'How did you feel after completing the process?'},
  {name:'Taylor',prompt:reflectionPrompts[0],answer:'I felt a mixture of nervousness and satisfaction.',peer:'Did you experience a similar mix of feelings?'}
].map(story=>({...story,demo:true}));
const pick = list => list[Math.floor(Math.random()*list.length)];
const addedPeers=[];
let joinedStory=null, joinPending=false, interactionMode='bounce';
let activeGusts=[];
const reflectionDialog=document.getElementById('reflectionDialog');
const storyDialog=document.getElementById('storyDialog');
const reflectionForm=document.getElementById('reflectionForm');
const joinButton=document.getElementById('joinPool');
const el=id=>document.getElementById(id);

// Same visible radius as V4: 16px diameter on wide desktop, 11px on phones.
function visualRadius(){return Math.max(5.5, Math.min(8, W/180));}
// At contact the visible gap is one third of a visible diameter.
function radius(){return visualRadius()*4/3;}
function random(min,max){return min+Math.random()*(max-min);}
function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
function createBalls(){
  const baseRadius=radius(), visible=visualRadius(), cell=(baseRadius+visible*.10)*2;
  const columns=Math.ceil(W/cell)+3;
  const list=[], grid=new Map();
  // Rejection sampling with a spatial grid. No rows, columns or hexagonal packing.
  // The target is deliberately below maximum packing density, so space remains irregular.
  const density=W<=620?.34:.46;
  const target=Math.min(1600, Math.max(1, Math.round(W*H*density/(Math.PI*baseRadius*baseRadius))));
  const maxAttempts=target*65;
  for(let attempt=0;attempt<maxAttempts&&list.length<target;attempt++){
    // Slight variation in the invisible envelope keeps piles irregular; visible balls stay the same size.
    const r=baseRadius+random(-visible*.09,visible*.09);
    const x=random(r,W-r), y=random(paused?Math.min(H-r,H*.50+r):r,H-r);
    const gx=Math.floor(x/cell)+1, gy=Math.floor(y/cell)+1;
    let free=true;
    for(let dy=-1;dy<=1&&free;dy++)for(let dx=-1;dx<=1&&free;dx++){
      const nearby=grid.get((gy+dy)*columns+gx+dx);
      if(nearby)for(const other of nearby){if((x-other.x)**2+(y-other.y)**2<(r+other.r)**2){free=false;break;}}
    }
    if(!free)continue;
    const b={x,y,vx:random(-22,22),vy:random(-5,18),r,visible,color:peerColors[0],visitor:false,story:pick(sampleStories)};
    list.push(b);
    const key=gy*columns+gx;
    if(!grid.has(key))grid.set(key,[]);
    grid.get(key).push(b);
  }
  // Start with ordinary colored balls only; black is reserved for a submitted reflection.
  const colors=list.map((_,i)=>peerColors[i%peerColors.length]);
  for(let i=colors.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [colors[i],colors[j]]=[colors[j],colors[i]];
  }
  list.forEach((ball,i)=>{ball.color=colors[i];});
  return list;
}
// Spawn at the top, or at a supplied entry point for the form-to-ball animation.
function spawnBall(record,x=null,y=null){
  if(!W||!H)return null;
  const visible=visualRadius(),r=radius()+random(-visible*.09,visible*.09);
  const ball={x:clamp(x??random(r,W-r),r,W-r),y:clamp(y??r,r,H-r),vx:random(-12,12),vy:paused?0:75,r,visible,color:record.color,visitor:!!record.visitor,story:record.story};
  balls.push(ball);
  drawPool();
  return ball;
}
function resizePool(){
  if(!ctx)return;
  const rect=pool.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  if(Math.abs(W-rect.width)<.5&&Math.abs(H-rect.height)<.5&&balls.length)return;
  if(gesture)finishGesture(gesture.id,true);
  const oldW=W,oldH=H;
  W=rect.width;H=rect.height;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  activeGusts=[];
  // Retain the current pile through small layout changes (e.g. scrollbars).
  // For substantially different viewports regenerate the responsive sample pile,
  // but preserve every added demo ball and the submitted personal reflection.
  if(oldW&&oldH&&balls.length&&Math.abs(W/oldW-1)<.18&&Math.abs(H/oldH-1)<.18){
    const v=visualRadius();
    for(const ball of balls){
      ball.r*=v/ball.visible;ball.visible=v;
      ball.x*=W/oldW;ball.y*=H/oldH;walls(ball);
    }
  }else{
    balls=createBalls();
    for(const record of addedPeers)spawnBall(record);
    if(joinedStory&&!joinPending)spawnBall({color:visitorColor,visitor:true,story:joinedStory},W/2);
  }
  nextAutoHopAt=performance.now()+random(2000,3000);
  drawPool();
}
function drawBall(ball){
  ctx.beginPath();
  ctx.arc(ball.x,ball.y,ball.visible,0,Math.PI*2);
  ctx.fillStyle=ball.color;
  ctx.fill();
  if(ball.visitor){ctx.strokeStyle=inkColor;ctx.lineWidth=1;ctx.stroke();}
}
function drawPool(){
  if(!ctx||!W||!H)return;
  ctx.clearRect(0,0,W,H);
  const selected=gesture?.ball;
  for(const ball of balls)if(ball!==selected)drawBall(ball);
  if(selected)drawBall(selected);
}
function walls(b){
  if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.45;}
  if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.abs(b.vx)*.45;}
  if(b.y<b.r){b.y=b.r;b.vy=Math.abs(b.vy)*.4;}
  if(b.y>H-b.r){b.y=H-b.r;b.vy=Math.abs(b.vy)>28?-Math.abs(b.vy)*.28:0;b.vx*=.92;}
}
function separate(a,b){
  let dx=b.x-a.x,dy=b.y-a.y;
  const min=a.r+b.r;
  let d2=dx*dx+dy*dy;
  if(d2>=min*min)return;
  if(d2<.000001){dx=.001;dy=0;d2=.000001;}
  const d=Math.sqrt(d2),nx=dx/d,ny=dy/d;
  // The dragged ball has zero inverse mass, so neighbors move out of its way.
  const selected=gesture?.ball, wa=a===selected?0:1, wb=b===selected?0:1;
  const mass=wa+wb;
  if(!mass)return;
  const overlap=(min-d)/mass;
  a.x-=nx*overlap*wa;a.y-=ny*overlap*wa;
  b.x+=nx*overlap*wb;b.y+=ny*overlap*wb;
  const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
  if(rel<0){
    const restitution=Math.abs(rel)>65?.38:.05;
    const impulse=-(1+restitution)*rel/mass;
    a.vx-=impulse*nx*wa;a.vy-=impulse*ny*wa;
    b.vx+=impulse*nx*wb;b.vy+=impulse*ny*wb;
  }
}
// Spatial grid, rebuilt each solver pass. Only test nearby balls.
function solveCollisions(){
  const cell=(radius()+visualRadius()*.10)*2,columns=Math.ceil(W/cell)+3,buckets=new Map();
  for(const ball of balls){
    const gx=Math.floor(ball.x/cell)+1,gy=Math.floor(ball.y/cell)+1;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const nearby=buckets.get((gy+dy)*columns+gx+dx);
      if(nearby)for(const other of nearby)separate(ball,other);
    }
    const key=gy*columns+gx;
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(ball);
  }
  balls.forEach(walls);
}
// V12: allow much taller gusts while keeping the original gravity and damping.
// Split fast-motion steps to keep the raised speed from tunneling through balls.
const MAX_UPWARD_SPEED=1550;
const MAX_SIDE_SPEED=420;
function step(dt){
  const selected=gesture?.ball;
  let fastest=0;
  for(const b of balls)if(b!==selected)fastest=Math.max(fastest,Math.hypot(b.vx,b.vy));
  // Shorter substeps at high speed prevent deep gusts from tunneling through the pile.
  const substeps=clamp(Math.ceil(fastest*dt/(radius()*.85)),1,4),h=dt/substeps;
  const damp=Math.exp(-1.9*h),gravity=320;
  for(let sub=0;sub<substeps;sub++){
    for(const gust of activeGusts){
      const remaining=Math.min(h,gust.remaining);
      if(remaining>0)for(const item of gust.items){
        if(item.b!==selected)item.b.vy=Math.max(-MAX_UPWARD_SPEED,item.b.vy-item.acceleration*remaining);
      }
      gust.remaining-=h;
    }
    activeGusts=activeGusts.filter(g=>g.remaining>0);
    for(const b of balls){
      if(b===selected)continue;
      b.vx=clamp(b.vx*damp,-MAX_SIDE_SPEED,MAX_SIDE_SPEED);
      b.vy=clamp(b.vy*damp+gravity*h,-MAX_UPWARD_SPEED,440);
      b.x+=b.vx*h;b.y+=b.vy*h;walls(b);
    }
    balls.sort((a,b)=>b.y-a.y);
    for(let pass=0;pass<Math.ceil(16/substeps);pass++)solveCollisions();
  }
}
// Exposed balls identify the local pile surface, even when its height varies.
function surfaceColumns(){
  const width=radius()*1.7, top=new Map();
  for(const b of balls){
    const key=Math.floor(b.x/width), current=top.get(key);
    if(!current||b.y<current.y)top.set(key,b);
  }
  return {width,top};
}
// V13: a narrow column of air through the entire pile, not just its surface.
// Lower layers receive a stronger upward impulse plus a brief continuing push.
function liftGust(x,y,direct=null,automatic=false,surface=surfaceColumns()){
  if(paused||!balls.length)return;
  const selected=gesture?.ball;
  const reach=automatic?Math.max(48,visualRadius()*8):Math.max(85,visualRadius()*15);
  const peak=automatic?random(620,730):random(900,1030);
  const items=[];
  for(const b of balls){
    if(b===selected)continue;
    const dx=b.x-x,d=Math.hypot(dx,b.y-y);
    if(Math.abs(dx)>reach&&b!==direct)continue;
    const top=surface.top.get(Math.floor(b.x/surface.width));
    const topY=top?.y??b.y;
    const depth=clamp((b.y-topY)/Math.max(radius()*2,H-topY-b.r),0,1);
    const horizontal=Math.pow(Math.max(0,1-(dx/reach)**2),1.6);
    const local=!automatic&&d<reach?Math.pow(Math.max(0,1-(d/reach)**2),1.25):0;
    const weight=b===direct?1:Math.max(horizontal*(automatic?1:.88),local);
    if(weight<.14)continue;
    const gain=1+depth*(automatic?1.05:1.2);
    const force=Math.min(MAX_UPWARD_SPEED,peak*weight*gain*random(.95,1.05));
    b.vy=Math.min(b.vy,-force);
    const spread=(automatic?115:200)*(dx/reach)*weight+random(-24,24);
    b.vx=clamp(b.vx+spread,-MAX_SIDE_SPEED,MAX_SIDE_SPEED);
    // Continuing pressure helps bottom balls rise despite the weight of the upper layers.
    if(depth>.10)items.push({b,acceleration:(automatic?750:1100)*depth*weight});
  }
  if(items.length)activeGusts.push({items,remaining:automatic?.18:.24});
}
function randomHop(){
  const selected=gesture?.ball, surface=surfaceColumns();
  const available=[...surface.top.values()].filter(b=>b!==selected&&b.y>b.r+70);
  if(!available.length)return;
  const rect=pool.getBoundingClientRect();
  const headerBottom=Math.max(0,header.getBoundingClientRect().bottom);
  // Prefer a visible patch, but allow a natural gust in the pile below.
  const visible=available.filter(b=>b.y+rect.top>=headerBottom+30&&b.y+rect.top<=window.innerHeight);
  const local=visible.length?visible:available;
  const settled=local.filter(b=>Math.abs(b.vy)<135);
  const candidates=settled.length?settled:local;
  const b=candidates[Math.floor(Math.random()*candidates.length)];
  liftGust(b.x,b.y,b,true,surface);
}
function animate(now){
  if(paused||document.hidden||!poolVisible){frame=0;return;}
  if(!previous)previous=now;
  accumulator+=Math.min((now-previous)/1000,.05);
  previous=now;
  if(now>=nextAutoHopAt){
    randomHop();
    nextAutoHopAt=now+random(2000,3000);
  }
  while(accumulator>=1/60){step(1/60);accumulator-=1/60;}
  drawPool();
  frame=requestAnimationFrame(animate);
}
function startAnimation(){
  if(!ctx||paused||document.hidden||!poolVisible||frame)return;
  previous=0;accumulator=0;nextAutoHopAt=performance.now()+random(2000,3000);frame=requestAnimationFrame(animate);
}
function stopAnimation(){if(frame)cancelAnimationFrame(frame);frame=0;previous=0;}
function updateMotion(){
  motionToggle.textContent=paused?'Play':'Pause';
  motionToggle.setAttribute('aria-label',paused?'Play ball pit animation':'Pause ball pit animation');
  motionToggle.title=paused?'Play animation':'Pause animation';
  motionToggle.setAttribute('aria-pressed',String(paused));
  if(paused)stopAnimation();else startAnimation();
}
function point(event){const rect=canvas.getBoundingClientRect();return{x:event.clientX-rect.left,y:event.clientY-rect.top};}
function hitBall(x,y){
  let nearest=null, best=Infinity;
  for(const b of balls){const d=(b.x-x)**2+(b.y-y)**2;if(d<best&&d<=(b.visible+2)**2){nearest=b;best=d;}}
  return nearest;
}
// A click or tap sends a stronger gust upward. In empty space, locate the
// nearest part of the pile so the interaction is still visibly responsive.
function pulse(x,y,direct=null){
  if(paused||!balls.length)return;
  const reach=Math.max(95,visualRadius()*18);
  let nearest=direct, nearestDistance=direct?Math.hypot(direct.x-x,direct.y-y):Infinity;
  if(!nearest){
    for(const b of balls){const d=Math.hypot(b.x-x,b.y-y);if(d<nearestDistance){nearest=b;nearestDistance=d;}}
  }
  if(nearestDistance>reach&&nearest){x=nearest.x;y=nearest.y;}
  liftGust(x,y,direct,false);
}
function finishGesture(id,cancelled=false){
  if(!gesture||gesture.id!==id)return;
  const g=gesture;
  if(g.ball){
    const recent=performance.now()-g.time<120;
    g.ball.vx=(!paused&&!cancelled&&recent)?clamp(g.vx*.45,-280,280):0;
    g.ball.vy=(!paused&&!cancelled&&recent)?clamp(g.vy*.45,-280,280):0;
  }
  gesture=null;
  canvas.classList.remove('is-dragging');
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  // A short press is a hop, a moved press remains a drag or a page swipe.
  if(!cancelled&&!g.moved){
    if(joinedStory&&!joinPending&&interactionMode==='story'&&g.ball?.story)showStory(g.ball);
    else pulse(g.x,g.y,g.ball);
  }
  drawPool();
}
// V13 - The simulated minute-by-minute addition is separate from real statistics.
const DROP_INTERVAL=60000;
let elapsedDropTime=0,lastDropTick=performance.now();
function addDemoBall(){
  if(!W||!H)return;
  const record={color:pick(peerColors),story:pick(sampleStories),visitor:false};
  addedPeers.push(record);
  spawnBall(record);
}
function tickDemoDrop(){
  const now=performance.now(),delta=now-lastDropTick;
  lastDropTick=now;
  if(paused||document.hidden)return;
  elapsedDropTime+=delta;
  if(elapsedDropTime>=DROP_INTERVAL){elapsedDropTime%=DROP_INTERVAL;addDemoBall();}
}
setInterval(tickDemoDrop,1000);
document.addEventListener('visibilitychange',()=>{lastDropTick=performance.now();});

// V13 - Optional self-reported participation. Personal content stays in memory.
let currentPrompt='';
function choosePrompt(){
  currentPrompt=pick(reflectionPrompts.filter(q=>q!==currentPrompt));
  el('reflectionQuestion').textContent=currentPrompt;
}
function updateIdentity(){
  const named=reflectionForm.elements.identity.value==='named';
  el('nameField').hidden=!named;el('reflectionName').disabled=!named;
  el('reflectionName').required=named;
  if(!named)el('reflectionName').value='';
}
function updateCounters(){
  el('answerCount').textContent=`${el('reflectionAnswer').value.length} / 200`;
  el('peerCount').textContent=`${el('peerQuestion').value.length} / 200`;
}
joinButton.addEventListener('click',()=>{
  if(joinedStory||joinPending)return;
  choosePrompt();updateIdentity();updateCounters();el('reflectionError').hidden=true;
  reflectionDialog.showModal();
});
reflectionForm.addEventListener('change',event=>{if(event.target.name==='identity')updateIdentity();});
reflectionForm.addEventListener('input',updateCounters);
el('shuffleQuestion').addEventListener('click',()=>{
  // Don't silently change the prompt attached to an already-written answer.
  if(el('reflectionAnswer').value.trim()&&!window.confirm('Change the question and clear your first answer?'))return;
  el('reflectionAnswer').value='';choosePrompt();updateCounters();
});
function setInteractionMode(mode){
  interactionMode=mode;
  pool.classList.toggle('is-reading',mode==='story');
  el('bounceMode').setAttribute('aria-pressed',String(mode==='bounce'));
  el('storyMode').setAttribute('aria-pressed',String(mode==='story'));
  el('poolModeHint').textContent=mode==='story'?'Tap a ball to read its story · Drag to move':'Tap to bounce · Drag to move';
}
function showStory(ball){
  if(!joinedStory||joinPending||!ball?.story||reflectionDialog.open||storyDialog.open)return;
  const story=ball.story;
  el('storyKind').textContent=story.demo?'EXAMPLE STORY · DEMO':'YOUR REFLECTION';
  el('storyOrb').style.background=ball.color;
  el('storyTitle').textContent=story.name;
  el('storyMeta').textContent=story.demo?'Fictional participant · Illustrative content':'Your local reflection · Not a voting record';
  el('storyPrompt').textContent=story.prompt;
  el('storyAnswer').textContent=story.answer;
  el('storyPeerQuestion').textContent=story.peer;
  storyDialog.showModal();
}
el('bounceMode').addEventListener('click',()=>setInteractionMode('bounce'));
el('storyMode').addEventListener('click',()=>setInteractionMode('story'));
el('readRandomStory').addEventListener('click',()=>{const examples=balls.filter(b=>b.story?.demo);if(examples.length)showStory(pick(examples));});
el('readOwnStory').addEventListener('click',()=>{if(joinedStory)showStory({color:visitorColor,story:joinedStory});});
document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>el(button.dataset.close).close()));
for(const dialog of [reflectionDialog,storyDialog])dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
});
// Return focus to a stable control after closing a story opened on the canvas.
storyDialog.addEventListener('close',()=>{
  if(document.activeElement===document.body&&joinedStory)el('readRandomStory').focus({preventScroll:true});
});
function finishJoin(x,y){
  if(!joinPending)return;
  joinPending=false;
  spawnBall({color:visitorColor,visitor:true,story:joinedStory},x,y);
  el('poolActions').hidden=true;el('poolBrowse').hidden=false;
  el('poolInvitation').textContent='Your reflection is here. Explore the experiences inside the other balls.';
  setInteractionMode('story');
  el('poolLive').textContent='Your black ball has joined the pool. You can now open other balls to read example stories.';
  el('storyMode').focus({preventScroll:true});
}
function foldIntoBall(rect){
  const poolRect=pool.getBoundingClientRect(),v=visualRadius();
  const headerBottom=Math.max(0,header.getBoundingClientRect().bottom);
  const x=W*.5, y=clamp(headerBottom+24-poolRect.top,radius(),Math.max(radius(),H-radius()));
  if(paused||motionPreference.matches){finishJoin(x,y);return;}
  const w=rect.width,h=rect.height;
  const startX=rect.left+rect.width/2,startY=rect.top+rect.height/2;
  const targetX=poolRect.left+x,targetY=poolRect.top+y;
  const flight=document.createElement('div');flight.className='reflection-flight';flight.setAttribute('aria-hidden','true');
  Object.assign(flight.style,{left:`${startX-w/2}px`,top:`${startY-h/2}px`,width:`${w}px`,height:`${h}px`});
  const small=document.createElement('span');small.textContent='FROM ME TO WE';
  const big=document.createElement('strong');big.textContent='Your reflection';
  const contents=document.createElement('div');contents.className='flight-copy';contents.append(small,big);
  flight.append(contents);document.body.append(flight);
  const complete=()=>{flight.remove();finishJoin(x,y);};
  if(!flight.animate){complete();return;}
  const anim=flight.animate([
    {transform:'translate(0,0) scale(1)',borderRadius:'23px',background:'#FFFFFF',color:'#272831',opacity:1,offset:0},
    {transform:`translate(${(targetX-startX)*.30}px,${(targetY-startY)*.30}px) scale(.30)`,borderRadius:'38%',background:'#272831',color:'#FFFFFF',opacity:1,offset:.52},
    {transform:`translate(${targetX-startX}px,${targetY-startY}px) scale(${2*v/w},${2*v/h})`,borderRadius:'50%',background:'#272831',color:'#FFFFFF',opacity:1,offset:1}
  ],{duration:760,easing:'cubic-bezier(.4,0,.25,1)',fill:'forwards'});
  contents.animate([{opacity:1},{opacity:0,offset:.55},{opacity:0}],{duration:760,fill:'forwards'});
  anim.finished.then(complete,complete);
}
reflectionForm.addEventListener('submit',event=>{
  event.preventDefault();
  if(joinedStory||joinPending)return;
  const named=reflectionForm.elements.identity.value==='named';
  const name=named?el('reflectionName').value.trim():'Anonymous';
  const answer=el('reflectionAnswer').value.trim(),peer=el('peerQuestion').value.trim();
  if(!name||!answer||!peer||!el('confirmVoted').checked){el('reflectionError').textContent='Please complete both questions, your display name if selected, and the confirmation.';el('reflectionError').hidden=false;return;}
  joinedStory={name,prompt:currentPrompt,answer,peer,demo:false};joinPending=true;joinButton.disabled=true;
  const rect=reflectionDialog.getBoundingClientRect();
  reflectionDialog.close();reflectionForm.reset();updateIdentity();updateCounters();
  foldIntoBall(rect);
});

if(ctx){
  new ResizeObserver(resizePool).observe(pool);
  resizePool();
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{poolVisible=entry.isIntersecting;if(poolVisible)startAnimation();else stopAnimation();}).observe(pool);
  updateMotion();
  motionToggle.addEventListener('click',()=>{paused=!paused;updateMotion();});
  motionPreference.addEventListener('change',event=>{paused=event.matches;updateMotion();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(gesture)finishGesture(gesture.id,true);stopAnimation();}else startAnimation();});
  // Pointer Events supports mouse, touch and pen; capture keeps the drag active at the edge.
  canvas.addEventListener('pointerdown',event=>{
    if(gesture||!event.isPrimary||event.button!==0)return;
    const {x,y}=point(event), b=hitBall(x,y), touch=event.pointerType==='touch';
    if(!b&&!touch){pulse(x,y);return;}
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    gesture={id:event.pointerId,ball:b,touch,x,y,startClientX:event.clientX,startClientY:event.clientY,lastClientY:event.clientY,moved:false,time:performance.now(),vx:0,vy:0,dx:b?b.x-x:0,dy:b?b.y-y:0};
    if(b){b.vx=0;b.vy=0;canvas.classList.add('is-dragging');drawPool();}
  });
  canvas.addEventListener('pointermove',event=>{
    if(!gesture||gesture.id!==event.pointerId)return;
    event.preventDefault();
    const g=gesture;
    if(!g.ball){
      // An empty-space swipe scrolls the page; a ball drag does not.
      if(Math.hypot(event.clientX-g.startClientX,event.clientY-g.startClientY)>5)g.moved=true;
      if(g.moved)window.scrollBy({top:g.lastClientY-event.clientY,behavior:'instant'});
      g.lastClientY=event.clientY;
      return;
    }
    if(!g.moved&&Math.hypot(event.clientX-g.startClientX,event.clientY-g.startClientY)<=5)return;
    const {x,y}=point(event),b=g.ball,now=performance.now(),dt=Math.max(.008,(now-g.time)/1000);
    const tx=clamp(x+g.dx,b.r,W-b.r),ty=clamp(y+g.dy,b.r,H-b.r);
    const dx=tx-b.x,dy=ty-b.y;
    g.vx=clamp(dx/dt,-750,750);g.vy=clamp(dy/dt,-750,750);g.time=now;g.moved=true;
    b.vx=g.vx;b.vy=g.vy;
    // Intermediate samples push nearby balls along the drag path, even on quick moves.
    const n=Math.min(8,Math.max(1,Math.ceil(Math.hypot(dx,dy)/(b.r*1.2))));
    const sx=b.x,sy=b.y;
    for(let i=1;i<=n;i++){b.x=sx+dx*i/n;b.y=sy+dy*i/n;solveCollisions();}
    solveCollisions();
    b.vx=0;b.vy=0;
    drawPool();
  });
  canvas.addEventListener('pointerup',event=>finishGesture(event.pointerId));
  canvas.addEventListener('pointercancel',event=>finishGesture(event.pointerId,true));
  canvas.addEventListener('lostpointercapture',event=>finishGesture(event.pointerId,true));
}else{motionToggle.hidden=true;}

/* 03 - Local demo station search. Never sends addresses or uses official data. */
const scenarios = {
  'DEMO-01':{name:'Demo Polling Station 01', wait:'3–5 min', total:'6–10 min', count:320, eligible:800, status:'Short Wait',level:'short', updated:'Demo snapshot · 10:00'},
  'DEMO-02':{name:'Demo Polling Station 02', wait:'10–15 min', total:'15–22 min', count:410, eligible:850, status:'Moderate Wait',level:'moderate', updated:'Demo snapshot · 10:00'},
  'DEMO-03':{name:'Demo Polling Station 03', wait:'25–35 min', total:'30–45 min', count:540, eligible:1000, status:'Long Wait',level:'long', updated:'Demo snapshot · 10:00'}
};
const $ = id => document.getElementById(id);
const form=$('stationForm'), input=$('stationInput'), result=$('stationResult'), feedback=$('searchFeedback');
function showStation(value){
  const key=value.trim().toUpperCase();
  const station=Object.hasOwn(scenarios,key)?scenarios[key]:null;
  feedback.hidden=false;
  feedback.dataset.status=station?'success':'error';
  if(!station){result.hidden=true;feedback.textContent='No polling station found. Please check your information and try again. For this prototype, use DEMO-01, DEMO-02 or DEMO-03.';return;}
  const percentage=Math.round(station.count/station.eligible*100);
  $('stationName').textContent=station.name;
  $('waitTime').textContent=station.wait;
  $('waitStatus').textContent=station.status;
  $('waitStatus').dataset.level=station.level;
  $('totalTime').textContent=station.total;
  $('peopleVoted').textContent=`${station.count} / ${station.eligible}`;
  $('turnout').textContent=`${percentage}%`;
  $('updateTime').textContent=station.updated;
  $('turnoutBar').style.width=`${percentage}%`;
  $('turnoutTrack').setAttribute('aria-valuenow',String(percentage));
  result.hidden=false;
  feedback.textContent='Sample polling station found. All values are simulated.';
}
form.addEventListener('submit',e=>{e.preventDefault();showStation(input.value);});
document.querySelectorAll('[data-demo]').forEach(button=>button.addEventListener('click',()=>{input.value=button.dataset.demo;showStation(input.value);}));
$('closeResult').addEventListener('click',()=>{result.hidden=true;feedback.hidden=true;input.focus({preventScroll:true});});
/* 04 - Local checklist: store only checklist boolean flags, never personal data. */
const boxes=[...document.querySelectorAll('.check-row input')];
const storageKey='from-me-to-we-checklist-en-v2';
try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');boxes.forEach(box=>{box.checked=saved?.[box.dataset.item]===true;});}catch(_){}
function updateChecklist(){
  const count=boxes.filter(box=>box.checked).length;
  $('checkProgress').textContent=`${count} / ${boxes.length}`;
  document.querySelector('.checklist').classList.toggle('is-complete',count===boxes.length);
  $('checkBar').style.width=`${count/boxes.length*100}%`;
  $('checkMessage').textContent=count===boxes.length?'Checklist complete.':`${count} of ${boxes.length} items checked.`;
  try{localStorage.setItem(storageKey,JSON.stringify(Object.fromEntries(boxes.map(box=>[box.dataset.item,box.checked]))));}catch(_){}
}
boxes.forEach(box=>box.addEventListener('change',updateChecklist));
$('resetChecklist').addEventListener('click',()=>{boxes.forEach(box=>{box.checked=false;});updateChecklist();});
updateChecklist();

/* 05 - V23 / project showcase.
   The demo uses the existing station data; no network or real turnout feed. */
(function initProjectShowcase(){
  const section = document.getElementById('news');
  if (!section || !section.classList.contains('project-showcase')) return;
  let projectScenario = 'DEMO-01';
  const scenarioButtons = [...section.querySelectorAll('[data-project-scenario]')];
  function renderProjectScenario(key){
    const data = scenarios[key];
    if (!data) return;
    projectScenario = key;
    $('projectStationName').textContent = data.name;
    $('projectWaitStatus').dataset.level = data.level;
    $('projectStatusText').textContent = data.status;
    $('projectWaitValue').textContent = data.wait;
    $('projectTotalValue').textContent = data.total;
    $('projectPeopleValue').textContent = `${data.count} / ${data.eligible}`;
    $('projectTurnoutValue').textContent = `${Math.round(data.count/data.eligible*100)}%`;
    $('projectUpdateValue').textContent = `${data.updated}. Estimates are not guarantees.`;
    scenarioButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.projectScenario === key)));
    section.querySelectorAll('.project-wait-meter span').forEach(span => span.classList.toggle('is-current', span.dataset.level === data.level));
  }
  scenarioButtons.forEach(button => button.addEventListener('click',()=>renderProjectScenario(button.dataset.projectScenario)));
  $('projectOpenStation').addEventListener('click',()=>{
    input.value=projectScenario;
    showStation(projectScenario);
  });
  renderProjectScenario(projectScenario);

  // Add final product photographs or videos by setting the corresponding `src`.
  // Paths are relative to index.html. Leave an empty string to show a placeholder.
  const projectMedia = {
    'bus-stop':        {type:'image', src:'assets/showcase/bus-stop.webp', alt:'Bus stop public display concept'},
    'metro':           {type:'image', src:'assets/showcase/metro.webp', alt:'Metro public display concept'},
    'ballot-overview': {type:'image', src:'assets/showcase/ballot-overview.webp', alt:'Redesigned ballots with matching colors and edges'},
    'ballot-edges':    {type:'image', src:'assets/showcase/ballot-edges.webp', alt:'Close-up of the red ballot with a scalloped edge and color-coded print'},
    'ballot-folding':  {type:'image', src:'assets/showcase/ballot-folding.webp', alt:'Red ballot with a horizontal pre-designed folding crease'},
'box-overview': {
    type:'image',
    src:'assets/showcase/box-overview.webp',
    alt:'Color-coded ballots and matching ballot box openings'
},
'box-transition': {
    type:'video',
    src:'assets/showcase/box-transition.mp4',
    poster:'',
    alt:'Dual-layer ballot box structure and transparent inner containers'
},    'box-side-access': {type:'image', src:'', alt:'Side-access ballot retrieval concept'},
'booth-overview': {
    type:'image',
    src:'assets/showcase/whats new_booth.gif',
    alt:'Responsive lighting as voters enter the voting booth'
},    'booth-lighting':  {type:'video', src:'', poster:'', alt:'Responsive booth lighting demonstration'},
'booth-detail': {
    type:'image',
    src:'assets/showcase/booth-detail.webp',
    alt:'Exploded view of the redesigned voting booth'
},'reflection': {
    type:'image',
    src:'assets/showcase/participation_reflect.webp',
    alt:'Reflection form in the interactive prototype'
},
'contribution': {
    type:'video',
    src:'assets/showcase/participation_join.mov',
    poster:'',
    alt:'Reflection transforming into a black ball'
},
'connection': {
    type:'video',
    src:'assets/showcase/participation_connect.mov',
    poster:'',
    alt:'Reading another participant story'
}
  };
  section.querySelectorAll('[data-project-media]').forEach(figure=>{
    const config=projectMedia[figure.dataset.projectMedia];
    if(!config || !config.src) return;
    const empty=figure.querySelector('.project-media-empty');
    const asset=figure.querySelector('.project-media-asset');
    const node=document.createElement(config.type==='video'?'video':'img');
    if(config.type==='video'){
      node.controls = true;
      node.playsInline = true;
      node.preload = 'metadata';
      if (['contribution', 'connection', 'box-transition'].includes(figure.dataset.projectMedia)) {
        node.autoplay = true;
        node.loop = true;
        node.muted = true;
        node.controls = false;
      }
      node.setAttribute('aria-label',config.alt || 'Design demonstration video');
      if(config.poster) node.poster=config.poster;
    }else{node.alt=config.alt || ''; node.loading='lazy'; node.decoding='async';}
    node.addEventListener('error',()=>{asset.hidden=true;empty.hidden=false;},{once:true});
    asset.append(node); node.src=config.src; empty.hidden=true; asset.hidden=false;
  });
  section.querySelectorAll('[data-project-gallery]').forEach(gallery=>{
    const slides=[...gallery.querySelectorAll('[data-project-media]')];
    const dots=[...gallery.querySelectorAll('[data-slide]')];
    let active=0;
    function showSlide(index){
      active=(index+slides.length)%slides.length;
      slides.forEach((slide,i)=>{
        slide.hidden=i!==active;
        slide.querySelectorAll('video').forEach(video=>{
          if(i!==active) video.pause();
          else if(video.autoplay) video.play().catch(()=>{});
        });
      });
      dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===active)));
      gallery.querySelector('.project-gallery-count').textContent=`${String(active+1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}`;
    }
    gallery.querySelectorAll('[data-gallery-step]').forEach(button=>button.addEventListener('click',()=>showSlide(active+Number(button.dataset.galleryStep))));
    dots.forEach(button=>button.addEventListener('click',()=>showSlide(Number(button.dataset.slide))));
    gallery.addEventListener('keydown',event=>{
      if(event.target.tagName==='VIDEO'||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey) return;
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
        event.preventDefault(); showSlide(active+(event.key==='ArrowLeft'?-1:1));
      }
    });
    showSlide(0);
  });
  // Animate each chapter once when it enters the viewport, unless reduced motion is requested.
  if('IntersectionObserver' in window && !motionPreference.matches){
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){entry.target.classList.add('project-revealed');observer.unobserve(entry.target);}
      });
    },{threshold:.08});
    section.querySelectorAll('[data-project-reveal]').forEach(element=>observer.observe(element));
  }
})();
