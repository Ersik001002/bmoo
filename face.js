/* ---------- свои значки вместо эмодзи: в тексте пишется [[имя]] ---------- */
const P={note:'M7 3h11v18H7zM4 7h5M4 12h5M4 17h5M11 8h4M11 12h4',home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',chat:'M4 5h16v11H11l-5 4v-4H4zM9 10h.01M12 10h.01M15 10h.01',words:'M4 18L9 6l5 12M6 14h6M15 9h5M17.5 9v9',globe:'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  book:'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',play:'M8 5l11 7-11 7z',dialog:'M3 5h12v8H8l-3 3v-3H3zM17 9h4v8h-2v3l-3-3h-5v-2',music:'M9 18V5l11-2v13M9 18a3 2 0 11-6 0 3 2 0 016 0zM20 16a3 2 0 11-6 0 3 2 0 016 0z',
  film:'M4 5h16v14H4zM8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4',case:'M3 8h18v12H3zM9 8V5h6v3M3 13h18',stack:'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5',repeat:'M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5',
  test:'M6 3h9l4 4v14H6zM9 12l2 2 4-4M9 18h6',cap:'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6',game:'M7 8h10a5 5 0 015 6l-1 4c-2 2-4-2-6-2H9c-2 0-4 4-6 2l-1-4a5 5 0 015-6zM7 11v4M5 13h4M16 12h.01M18 14h.01',
  cal:'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01',chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',calc:'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',gear:'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  menu:'M4 7h16M4 12h16M4 17h10',sound:'M4 9h4l5-4v14l-5-4H4zM16 9c2 2 2 4 0 6M19 6c4 3 4 9 0 12',mic:'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11c0 9 14 9 14 0M12 18v3',stop:'M7 7h10v10H7z',spark:'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM19 3v4M17 5h4',
  close:'M6 6l12 12M18 6L6 18',check:'M4 12l5 5L20 6',clock:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2',clip:'M19 11l-8 8a5 5 0 01-7-7l9-9a3 3 0 014 4l-9 9a1 1 0 01-2-2l8-8',back:'M9 5L4 10l5 5M4 10h10a6 6 0 010 12h-3',slow:'M4 16a7 7 0 0114 0zM18 13h3v3h-3M7 16v3M15 16v3',image:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01',aim:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8a4 4 0 100 8 4 4 0 000-8zM12 12h.01'};
const ic=n=>`<svg class="ic ic-${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]||P.spark}"/></svg>`;
function paint(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[];while(w.nextNode())if(w.currentNode.data.includes('[['))list.push(w.currentNode);
  list.forEach(t=>{if(t.parentElement?.closest('textarea,script,.pre,.msg.me,.msg>div'))return;const s=document.createElement('span');s.innerHTML=esc(t.data).replace(/\[\[(\w+)\]\]/g,(m,n)=>P[n]?ic(n):m);t.replaceWith(...s.childNodes)})}
new MutationObserver(m=>{m.forEach(x=>x.addedNodes.forEach(n=>{if(n.nodeType===1)paint(n);else if(n.nodeType===3&&n.data.includes('[[')&&n.parentNode)paint(n.parentNode)}))}).observe(document.body,{childList:true,subtree:true});

/* ---------- живой BMO: кукла по дизайну пользователя, руки, ноги и лицо двигаются сами ---------- */
const POSE={idle:1,happy:1,laugh:1,sad:1,shocked:1,think:1,listening:1,confused:1,angry:1,annoyed:1,furious:1,frowning:1,evil:1,mischievous:1,excited:1};
let face='idle',faceUntil=0,hurt=0;
window.faceMood=(m,ms=7000)=>{if(m==='frowning'&&face!=='frowning')hurt++;face=POSE[m]?m:'idle';faceUntil=Date.now()+Math.max(ms,3800)};
const isTalking=()=>window.liveTalking||window.speechSynthesis?.speaking||(audio&&!audio.paused&&!audio.ended);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

const INK='#14231f',ARM='#7cc0c6',LEG='#5f9fa0';
const limb=(k,c)=>`<path data-k="${k}o" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path data-k="${k}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`;
const hand=k=>`<g data-k="${k}"><path d="M2 -5 Q14 -10 17 -6 M5 0 H19 M2 5 Q13 10 16 8" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M2 -5 Q14 -10 17 -6 M5 0 H19 M2 5 Q13 10 16 8" fill="none" stroke="${ARM}" stroke-width="3" stroke-linecap="round"/><circle r="9" fill="${ARM}" stroke="${INK}" stroke-width="3.5"/></g>`;
const foot=k=>`<path data-k="${k}" d="M-6 -9 Q4 -12 8 -5 Q22 -5 22 2 Q22 8 12 8 L-4 8 Q-9 8 -9 2 Z" fill="${LEG}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
function puppetSvg(small){
  return`<svg class="face bm" data-small="${small?1:''}" viewBox="${small?'50 80 300 345':'-80 40 560 390'}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="BMO">
<g data-k="all"><ellipse data-k="shadow" cx="200" cy="414" rx="100" ry="9" fill="#000" opacity=".28"/>
${limb('lleg',LEG)}${limb('rleg',LEG)}${foot('lfoot')}${foot('rfoot')}
<g data-k="body" stroke="${INK}" stroke-width="4" stroke-linejoin="round">
  <path data-k="top" fill="#86e0c8"/>
  <g data-k="sideL"><rect x="-40" y="-200" width="80" height="200" rx="7" fill="#4c9f8d" vector-effect="non-scaling-stroke"/>
    <g stroke="none" fill="${INK}"><circle cx="-16" cy="-176" r="3.6"/><circle cx="0" cy="-180" r="3.6"/><circle cx="16" cy="-176" r="3.6"/><circle cx="-16" cy="-160" r="3.6"/><circle cx="0" cy="-164" r="3.6"/><circle cx="16" cy="-160" r="3.6"/>
    <text transform="translate(-11 -146) rotate(90)" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="31" letter-spacing="1">BMO</text><ellipse cx="0" cy="-42" rx="14" ry="15"/></g></g>
  <g data-k="sideR"><rect x="-40" y="-200" width="80" height="200" rx="7" fill="#4c9f8d" vector-effect="non-scaling-stroke"/>
    <rect x="-52" y="-66" width="12" height="16" rx="3" fill="#ffe24a" stroke-width="3"/><rect x="-54" y="-40" width="14" height="24" rx="5" fill="#ee3a4e" stroke-width="3"/><ellipse cx="0" cy="-84" rx="14" ry="15" fill="${INK}" stroke="none"/></g>
  <g data-k="back"><rect x="-80" y="-200" width="160" height="200" rx="9" fill="#58ab97" vector-effect="non-scaling-stroke"/>
    <g stroke="none" fill="${INK}"><circle cx="-26" cy="-164" r="4"/><circle cx="0" cy="-164" r="4"/><circle cx="26" cy="-164" r="4"/><circle cx="-26" cy="-142" r="4"/><circle cx="0" cy="-142" r="4"/><circle cx="26" cy="-142" r="4"/></g></g>
  <g data-k="front"><rect x="-80" y="-200" width="160" height="200" rx="9" fill="#62bba5" vector-effect="non-scaling-stroke"/><g transform="translate(-20 0)">
  <rect x="-40" y="-184" width="120" height="88" rx="13" fill="#d9fce9"/>
  <rect x="-33" y="-84" width="64" height="10" rx="3" fill="#1d4a3f" stroke-width="3"/>
  <circle cx="70" cy="-79" r="7" fill="#1b2a86" stroke-width="3"/>
  <path d="M-28 -62 h11 v10 h10 v11 h-10 v10 h-11 v-10 h-10 v-11 h10 z" fill="#ffe24a" stroke-width="3"/>
  <path d="M46 -64 L57 -46 H35 Z" fill="#2fc6e8" stroke-width="3"/>
  <circle cx="76" cy="-55" r="8" fill="#2bd46c" stroke-width="3"/>
  <circle cx="58" cy="-28" r="15" fill="#ee3a4e" stroke-width="3.5"/>
  <path d="M-32 -15 h19 M-2 -15 h19" stroke="#1b2a86" stroke-width="7" stroke-linecap="round" fill="none"/>
  <g fill="none" stroke-linecap="round" stroke-width="3.6">
    <path data-k="eyeL"/><path data-k="eyeR"/><path data-k="browL"/><path data-k="browR"/><path data-k="lidL"/><path data-k="lidR"/>
    <path data-k="mouth" stroke-linejoin="round"/>
    <text data-k="q" x="62" y="-158" font-size="30" font-weight="700" font-family="Arial" fill="${INK}" stroke="none">?</text>
  </g>
  </g></g>
</g>
${limb('larm',ARM)}${limb('rarm',ARM)}${hand('lhand')}${hand('rhand')}
</g><g data-k="zz" fill="#cfe9e0" font-family="Arial" font-weight="700"><text x="120" y="250" font-size="22">z</text><text x="140" y="222" font-size="28">z</text><text x="166" y="190" font-size="36">Z</text></g>
</svg>`;
}
const faceSvg=()=>puppetSvg(false);

/* ---------- позы: у каждой свои цели, пружины плавно ведут к ним ---------- */
/* руки в координатах тела (кисть x,y и локоть x,y), ноги в координатах пола */
const BASE={yaw:0,px:0,pz:0,bx:0,by:0,rot:0,sx:1,sy:1,
  lhx:-122,lhy:-22,lex:-132,ley:-66, rhx:132,rhy:-22,rex:142,rey:-68,
  lfx:-32,lfy:0,lkx:0,lky:0, rfx:52,rfy:0,rkx:0,rky:0,
  eo:1,arc:0,lid:0,bt:0,gx:0,gy:0, mw:30,mo:0,mc:.8,mx:0, q:0,zz:0};
const arms=(lhx,lhy,lex,ley,rhx,rhy,rex,rey)=>({lhx,lhy,lex,ley,rhx,rhy,rex,rey});
const SIT={by:50,lfx:-66,lfy:6,lkx:-30,lky:-8,rfx:92,rfy:6,rkx:30,rky:-8,...arms(-112,-20,-134,-62,122,-20,146,-62)};
const P_={
  stand:{},
  happy:{arc:1,mc:1,mw:36,mo:.25,by:-5,...arms(-140,-55,-135,-45,150,-55,146,-45)},
  excited:{mc:1,mo:.7,mw:40,by:-8,...arms(-135,-150,-150,-80,150,-150,166,-80)},
  laugh:{arc:1,mc:1,mw:46,mo:1,rot:8,sy:.95,by:10,...arms(-14,-42,-140,-30,56,-34,150,-26),lkx:-10,rkx:10},
  angry:{bt:1,mc:-1,mw:22,mo:.3,rot:-3,...arms(-132,-104,-148,-48,140,-104,158,-48),lfx:-48,rfx:70},
  furious:{bt:1.4,mc:-1,mw:40,mo:.8,arc:0,eo:.7,by:2,...arms(-140,-138,-156,-70,150,-138,168,-70),lfx:-56,rfx:78},
  annoyed:{lid:.55,mc:0,mw:22,gx:7,rot:-4,...arms(-72,-36,-160,-62,112,-36,166,-66)},
  frowning:{bt:-1,mc:-.8,mw:22,eo:.45,gy:5,by:8,sy:.97,rot:-2,...arms(-108,2,-112,-48,116,2,122,-50)},
  sad:{bt:-1.2,mc:-1,mw:24,eo:0,by:12,sy:.95,rot:3,...arms(-100,6,-106,-40,108,6,116,-42)},
  evil:{bt:.9,mc:1,mw:40,lid:.3,gx:-4,...arms(46,-62,-128,-36,-46,-52,150,-30)},
  mischievous:{lid:.45,mc:1,mw:34,gx:6,rot:3,...arms(8,-58,-134,-44,34,-62,150,-42)},
  think:{rot:-5,gx:9,gy:-8,mc:-.15,mw:20,mx:8,bt:-.35,...arms(44,-52,-124,-24,50,-108,158,-34)},
  facepalm:{eo:0,bt:-.8,mc:-.8,mw:22,rot:-4,by:4,...arms(-106,-6,-118,-52,34,-146,158,-60)},
  shocked:{mo:.75,mc:0,mw:18,by:-12,sy:1.04,...arms(-146,-128,-140,-60,156,-128,152,-60)},
  confused:{rot:8,q:1,mc:.2,mw:20,mx:-6,gx:5,gy:-5,...arms(-120,-20,-132,-66,92,-206,182,-130)},
  listening:{rot:6,mc:.9,mw:24,gx:4,...arms(-118,-26,-130,-68,106,-152,176,-78)},
  wave:{mc:1,mw:36,mo:.3,rot:-3,rhx:158,rhy:-178,rex:160,rey:-96},
  yawn:{eo:0,mo:1,mw:24,mc:0,by:-6,sy:1.05,...arms(-132,-190,-158,-110,150,-190,178,-110)},
  look:{gx:-12,mc:.6,rot:-4},
  sit:{...SIT,mc:.9},
  sitThink:{...SIT,gx:9,gy:-8,mc:-.1,mw:20,mx:8,rot:-4,...arms(40,-40,-124,-6,50,-106,160,-30)},
  sitHappy:{...SIT,arc:1,mc:1,mw:34,rot:5},
  lie:{rot:-90,bx:104,by:-42,eo:0,mc:.5,mw:18,zz:1,lfx:170,lfy:-46,rfx:162,rfy:-128,lkx:0,lky:-20,rkx:0,rky:-20,...arms(-96,-52,-112,-20,26,-40,126,-30)},
  liesit:{...SIT}
};
/* занятия в покое: [поза, сколько секунд] */
const IDLE=[['stand',3],['walk',0],['happy',3],['turn',5.5],['laugh',3.4],['circle',10],['shocked',2.4],['evil',3],['frowning',3],['angry',3],['sad',3],['stand',2],['think',5],['walk',0],['sit',6],['sitThink',5],['sit',2],['stand',2],['wave',3],['look',3],['walk',0],['mischievous',3],['yawn',2.6],['sit',3],['lie',9],['sit',2.5],['stand',3],['confused',3],['facepalm',3],['annoyed',3],['sitHappy',4]];
const CLICKS=['turn','circle','wave','laugh','sit','shocked','happy','lie','think'];
const puppets=new WeakMap();
function makePuppet(el){
  const n={};el.querySelectorAll('[data-k]').forEach(e=>n[e.dataset.k]=e);
  const v={...BASE},s={};for(const k in v)s[k]=0;
  return{n,v,vel:s,small:!!el.dataset.small,act:'stand',until:0,step:0,goal:0,phase:0,blink:0,click:'',clickUntil:0,mouth:0};
}
document.addEventListener('click',e=>{const el=e.target.closest?.('.stage svg.bm,.banner svg.bm');if(!el)return;const p=puppets.get(el);if(!p)return;p.click=CLICKS[Math.floor(Math.random()*CLICKS.length)];p.since=performance.now();p.clickUntil=performance.now()+(p.click==='lie'?6000:p.click==='circle'?9600:p.click==='turn'?5200:3500)});

function goals(p,now){
  const t=now/1000,talking=isTalking(),listening=rec?.state==='recording'||window.liveListening&&!talking;
  const moody=face!=='idle',busyNow=moody||talking||listening;
  let act;
  if(moody)act=face==='frowning'&&hurt%2?'facepalm':face==='angry'&&now%5200>3600?'facepalm':face;
  else if(now<p.clickUntil)act=p.click;
  else if(talking)act='talk';
  else if(listening)act='listening';
  else{
    if(now>p.until){
      let [a,sec]=IDLE[p.step++%IDLE.length];
      if((a==='walk'||a==='circle'||a==='turn')&&(calm||p.small&&a!=='turn'))[a,sec]=['stand',3];
      if(a==='lie'&&p.small)[a,sec]=['sit',5];
      p.act=a;p.since=now;
      if(a==='walk'){p.goal=(p.goal>20?-1:p.goal<-20?1:Math.random()<.5?-1:1)*(55+Math.random()*45);p.until=now+Math.abs(p.goal-p.v.bx)*22+500}
      else p.until=now+sec*1000;
    }
    act=p.act;
  }
  if(busyNow){p.until=now+1200;p.act='stand'}
  if(act!=='lie'&&p.v.rot<-25)act='sit';
  const g={...BASE,...P_[act]};
  const walking=act==='walk'||(busyNow&&Math.abs(p.v.bx)>14&&p.v.by<20&&!calm);
  let w=7.5;
  const front=Math.round(p.v.yaw/360)*360;g.yaw=front;
  if(act==='turn'){const k=Math.min(1,(now-p.since)/4600);g.yaw=360*(k*k*(3-2*k));w=8}
  if(act==='circle'){
    /* идёт по кругу: лицо всегда смотрит по ходу движения */
    const k=Math.min(1,(now-p.since)/9000),f=k*Math.PI*2;
    g.px=Math.sin(f)*105;g.pz=(Math.cos(f)-1)*55;g.yaw=k<1?58+k*360:360;w=7;
    if(k<1){p.phase+=.085;g.by=-Math.abs(Math.cos(p.phase))*6;g.step=1}
  }
  if(walking){
    const to=act==='walk'?p.goal:0,dx=to-p.v.bx;
    if(Math.abs(dx)>3){
      const dir=Math.sign(dx);p.phase+=.075;
      const sn=Math.sin(p.phase),cs=Math.cos(p.phase);
      g.bx=p.v.bx+dir*13;g.rot=dir*3;g.by=-Math.abs(cs)*6;g.gx=dir*7;
      g.lfx=p.v.bx-26+sn*24*dir;g.lfy=-Math.max(0,cs)*20;g.rfx=p.v.bx+48-sn*24*dir;g.rfy=-Math.max(0,-cs)*20;
      g.lky=g.lfy*.4;g.rky=g.rfy*.4;g.lhx=-122+sn*26;g.rhx=132+sn*26;g.lhy=g.rhy=-26;
      w=11;
    }else{g.bx=to;g.lfx+=to;g.rfx+=to;if(act==='walk')p.until=Math.min(p.until,now+300)}
  }else if(act!=='lie'){g.bx=p.v.bx;g.lfx+=p.v.bx;g.rfx+=p.v.bx}
  if(act==='talk'){const k=Math.sin(t*1.9),j=Math.sin(t*1.3+2);Object.assign(g,{mc:.8,mw:28,rot:k*2,rhx:138+k*14,rhy:-66-Math.max(0,k)*34,rex:152,rey:-50,lhx:-124-j*10,lhy:-34-Math.max(0,j)*22})}
  /* живые мелочи: дыхание, тряска от смеха, топот от злости, взмах рукой */
  g.sy+=Math.sin(t*2.1)*.008;g.lhy+=Math.sin(t*2.1)*2.5;g.rhy+=Math.sin(t*2.1+.6)*2.5;
  if(act==='laugh'){g.by+=Math.sin(t*15)*4.5;g.rot+=Math.sin(t*7.5)*2.2;g.mo=.65+Math.abs(Math.sin(t*7.5))*.45;w=12}
  if(act==='angry'||act==='furious'){const st=Math.max(0,Math.sin(t*7));g.rfy=-st*20;g.rky=-st*14;g.lhy+=Math.sin(t*14)*6;g.rhy+=Math.sin(t*14+1.5)*6;w=10}
  if(act==='wave'){g.rhx+=Math.sin(t*7)*22;w=10}
  if(act==='think'||act==='sitThink')g.rhy+=Math.sin(t*3.2)*4;
  if(talking){
    const vol=window.liveTalking?window.voiceLevel?.()??0:Math.abs(Math.sin(t*11)*Math.sin(t*4.3))*.14;
    p.mouth+=(Math.min(1,vol*7)-p.mouth)*.35;g.mo=Math.max(act==='talk'?0:g.mo*.3,p.mouth);
  }
  return{g,w,act,talking};
}
function limbPath(n,k,x1,y1,cx,cy,x2,y2){const d=`M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;n[k].setAttribute('d',d);n[k+'o'].setAttribute('d',d)}
function eye(n,k,side,v,open){
  const x=20+side*29+v.gx*.7,y=-148+v.gy*.6,e=n['eye'+k];
  if(v.arc>.5){e.setAttribute('d',`M${x-8} ${y+2} Q${x} ${y-8*v.arc} ${x+8} ${y+2}`);e.setAttribute('fill','none')}
  else if(open<.55){e.setAttribute('d',`M${x-7} ${y} Q${x} ${y+4} ${x+7} ${y}`);e.setAttribute('fill','none')}
  else{const rx=3.2,ry=4.6;e.setAttribute('d',`M${x-rx} ${y} a${rx} ${ry} 0 1 0 ${rx*2} 0 a${rx} ${ry} 0 1 0 ${-rx*2} 0z`);e.setAttribute('fill',INK)}
  const b=n['brow'+k],tilt=v.bt*6;
  b.setAttribute('d',`M${x-side*9} ${y-15+tilt} L${x+side*9} ${y-15-tilt*.6}`);b.setAttribute('opacity',Math.min(1,Math.abs(v.bt)).toFixed(2));
  const l=n['lid'+k];l.setAttribute('d',`M${x-10} ${y-7+v.lid*5} L${x+10} ${y-7+v.lid*5}`);l.setAttribute('opacity',Math.min(1,v.lid*2.4).toFixed(2));
}
function draw(p,now){
  const{n,v}=p;
  if(Math.abs(v.yaw-360)<.6&&!p.spinning){v.yaw-=360}
  const a=v.rot*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),ox=200+v.bx,oy=340+v.by;
  /* поворот вокруг оси: 32 градуса это обычный вид в три четверти */
  const T=(32+v.yaw)*Math.PI/180,C=Math.cos(T),Sn=Math.sin(T),turned=Math.min(1,Math.min(Math.abs(v.yaw),Math.abs(360-v.yaw))/35);
  const mix=(a,b)=>a+(b-a)*turned;
  const side=(k,on,cx,sx)=>{const e=n[k];e.style.display=on>.03?'':'none';if(on>.03)e.setAttribute('transform',`translate(${(cx-5).toFixed(2)} 0) scale(${sx.toFixed(4)} 1)`)};
  side('front',C,40*Sn,C);side('back',-C,-40*Sn,-C);side('sideL',Sn,-80*C,Sn);side('sideR',-Sn,80*C,-Sn);
  const pt=(x,z)=>`${(x*C+z*Sn-5).toFixed(1)} ${(-206+(-x*Sn+z*C)*.17).toFixed(1)}`;
  n.top.setAttribute('d',`M${pt(-78,-40)} L${pt(78,-40)} L${pt(78,40)} L${pt(-78,40)}Z`);
  const depth=1+v.pz/700;
  n.all.setAttribute('transform',`translate(${(200+v.px).toFixed(2)} ${(410+v.pz*.22).toFixed(2)}) scale(${depth.toFixed(4)}) translate(-200 -410)`);
  const stepping=p.walking?Math.sin(p.phase):0;
  const at=(x,y)=>[ox+x*cs-y*sn,oy+x*sn+y*cs];
  n.body.setAttribute('transform',`translate(${ox.toFixed(2)} ${oy.toFixed(2)}) rotate(${v.rot.toFixed(2)})`);
  [['l',-24,-34,'lfoot'],['r',48,34,'rfoot']].forEach(([s,hx,x3,f])=>{
    const go=(s==='l'?1:-1)*stepping;
    const[hX,hY]=at(mix(hx,x3*C-5),-6),fx=200+mix(v[s+'fx'],x3*C-5+go*26*Sn),fy=404+v[s+'fy']-(p.walking?Math.max(0,(s==='l'?1:-1)*Math.cos(p.phase))*18:0);
    const toe=turned>.3&&Math.abs(Sn)>.45?Math.sign(Sn):s==='l'?-1:1;
    limbPath(n,s+'leg',hX,hY,(hX+fx)/2+v[s+'kx'],(hY+fy)/2+v[s+'ky'],fx,fy);
    n[f].setAttribute('transform',`translate(${fx.toFixed(1)} ${(fy+2).toFixed(1)}) scale(${toe} 1)`);
  });
  [['l',-80,-44,-1],['r',95,-84,1]].forEach(([s,sx,sy,q])=>{
    const swing=-q*stepping*24*Sn;
    const[aX,aY]=at(mix(sx,q*78*C-5),sy),[eX,eY]=at(mix(v[s+'ex'],q*122*C-5+swing*.5),mix(v[s+'ey'],-64)),[hX,hY]=at(mix(v[s+'hx'],q*112*C-5+swing),mix(v[s+'hy'],-22));
    /* дальняя рука уходит за корпус */
    const behind=turned>.3&&q*Sn>.55;
    if(behind!==p[s+'back']){p[s+'back']=behind;const before=behind?n.body:n.zz;(behind?[s+'armo',s+'arm',s+'hand']:[s+'armo',s+'arm',s+'hand']).forEach(k=>behind?n.all.insertBefore(n[k],n.body):n.all.append(n[k]))}
    limbPath(n,s+'arm',aX,aY,eX,eY,hX,hY);
    n[s+'hand'].setAttribute('transform',`translate(${hX.toFixed(1)} ${hY.toFixed(1)}) rotate(${(Math.atan2(hY-eY,hX-eX)*180/Math.PI).toFixed(1)})`);
  });
  const front=v.by>26&&v.rot>-30;
  if(front!==p.front){p.front=front;['llego','lleg','rlego','rleg','lfoot','rfoot'].forEach(k=>front?n.body.after(n[k]):n.all.insertBefore(n[k],n.body));if(front)['lfoot','rfoot','rleg','rlego','lleg','llego'].forEach(k=>n.body.after(n[k]))}
  /* моргает сам */
  if(now>p.blink)p.blink=now+2200+Math.random()*3200;
  const left=p.blink-now,shut=left<150?Math.abs(left-75)/75:1,open=v.eo*shut;
  eye(n,'L',-1,v,open);eye(n,'R',1,v,open);
  const mx=20+v.mx+v.gx*.35,my=-119+v.gy*.3,h=v.mw/2,c=v.mc*9,o=Math.max(0,v.mo),y=my-c*.45;
  if(o>.07){n.mouth.setAttribute('d',`M${mx-h} ${y} Q${mx} ${my+c-o*5} ${mx+h} ${y} Q${mx} ${my+c+o*34} ${mx-h} ${y}Z`);n.mouth.setAttribute('fill','#3f8f5e')}
  else{n.mouth.setAttribute('d',`M${mx-h} ${y} Q${mx} ${my+c} ${mx+h} ${y}`);n.mouth.setAttribute('fill','none')}
  n.q.setAttribute('opacity',Math.max(0,v.q).toFixed(2));
  const z=Math.max(0,v.zz-.6)*2.5;n.zz.setAttribute('opacity',z.toFixed(2));
  if(z)n.zz.setAttribute('transform',`translate(${(Math.sin(now/900)*5).toFixed(1)} ${(-((now/90)%14)).toFixed(1)})`);
  n.shadow.setAttribute('cx',(ox-v.rot*-.9).toFixed(1));n.shadow.setAttribute('rx',(100+Math.abs(v.rot)*.6).toFixed(1));
}
let last=0;
function animate(now){
  requestAnimationFrame(animate);
  const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  if(document.hidden)return;
  if(faceUntil&&Date.now()>faceUntil){face='idle';faceUntil=0}
  $$('svg.bm').forEach(el=>{
    if(!el.getClientRects().length)return;
    let p=puppets.get(el);if(!p)puppets.set(el,p=makePuppet(el));
    const{g,w,act}=goals(p,now);p.walking=g.step||0;p.spinning=act==='turn'||act==='circle';
    for(const k in BASE){
      /* встать из положения лёжа получается не сразу: тело поворачивается медленнее рук */
      const ww=k==='yaw'&&p.spinning?11:k==='rot'||k==='by'||k==='bx'?Math.min(w,w===11?11:6):w;
      const steps=2,h=dt/steps;
      for(let i=0;i<steps;i++){p.vel[k]+=((g[k]-p.v[k])*ww*ww-2*ww*p.vel[k])*h;p.v[k]+=p.vel[k]*h}
    }
    draw(p,now);
  });
}
requestAnimationFrame(animate);

/* маленький BMO на всех страницах */
const dock=document.createElement('button');dock.id='dock';dock.title='Поговорить с BMO';dock.setAttribute('aria-label','Поговорить с BMO');dock.innerHTML=puppetSvg(true);dock.onclick=()=>location.hash='chat';document.body.append(dock);

/* страница разговора: BMO в полный рост на сцене */
const baseChat=V.chat;
V.chat=()=>{const b=baseChat();return{html:b.html,init(r){b.init(r);
  const h=$('h1',r);h.insertAdjacentHTML('beforebegin',`<div class="stage">${faceSvg()}</div>`);h.textContent='BMO';
  if(window.askPersik){$('#t').value=window.askPersik;window.askPersik='';$('#send').click()}}}};

/* главная: большой баннер с BMO и цветные плитки разделов */
const homeBase=V.home;
V.home=()=>{const b=homeBase(),h=new Date().getHours(),hi=h<5?'Не спится?':h<12?'Доброе утро':h<18?'Добрый день':'Добрый вечер';
  const tiles=[['chat','chat','Поговори','живой разговор с разбором'],['lessons','book','Уроки','по порядку, с тестами'],['videos','play','Видео','уроки, шоу, сериалы'],['words','words','10 000 слов','учить и искать']];
  const hero=`<section class="banner"><div><h2>${hi}.<br>Учим английский</h2><p>${streak()?'Дней подряд: '+streak():'Начни сегодня, хватит и 30 минут'}</p><button class="go" data-h="chat">Говорить с BMO</button></div>${puppetSvg(true)}</section>
  <div class="bento">${tiles.map(([k,i,t,s])=>`<button class="t-${k}" data-h="${k}">${S.icons==='flat'||S.icons==='line'?`<i class="pic-ic flatpic tone-${k}">${ic(i)}</i>`:`<img class="pic-ic" src="bmoo/${k==='videos'?'ic_more':'ic_'+k}.webp" alt="">`}<b>${t}</b><small>${s}</small></button>`).join('')}</div>`;
  return{html:hero+b.html,init(r){b.init(r);$$('[data-h]',r).forEach(x=>x.onclick=()=>location.hash=x.dataset.h)}}};
