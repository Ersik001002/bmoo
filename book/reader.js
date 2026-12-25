/* читалка учебника: содержание, темы, тексты, задания, три темы оформления */
'use strict';
const $=s=>document.querySelector(s),m=$('#m');
/* внутри приложения: прячем лишнюю ссылку и сообщаем приложению, что ученик занимается */
const inside=window.parent!==window;
if(inside){document.documentElement.classList.add('embedded');
  const ask=(id,fn)=>{const b=$(id);b.hidden=false;b.onclick=()=>{$('#menu').hidden=true;$('#more').setAttribute('aria-expanded',false);parent[fn]?.()}};
  ask('#askv','talk');ask('#askt','askOpen');
  ['pointerdown','keydown','scroll','touchstart'].forEach(e=>addEventListener(e,()=>{try{parent.dispatchEvent(new parent.Event('pointermove'))}catch(x){}},{capture:true,passive:true}))}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let B=null,done=load('bookDone',{}),ans=load('bookAns',{});

/* оформление */
const applyTheme=t=>{document.documentElement.dataset.t=t;$('#theme').value=t;store('bookTheme',t)};
const applySize=s=>{setTimeout(()=>window.dispatchEvent(new Event('resize')),60);s=Math.min(34,Math.max(14,s));document.documentElement.style.setProperty('--size',s+'px');store('bookSize',s)};
applyTheme(load('bookTheme','dark'));applySize(load('bookSize',17));
$('#theme').onchange=e=>applyTheme(e.target.value);
$('#plus').onclick=()=>applySize(load('bookSize',17)+1);
$('#minus').onclick=()=>applySize(load('bookSize',17)-1);
const menu=open=>{$('#menu').hidden=!open;$('#more').setAttribute('aria-expanded',open)};
$('#more').onclick=()=>menu($('#menu').hidden);
$('#toc').onclick=()=>{menu(false);location.hash=''};
addEventListener('pointerdown',e=>{if(!$('#menu').hidden&&!e.target.closest('#menu,#more'))menu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});

/* фокус: весь экран и негаснущий дисплей, пока книга открыта */
let lock=null,focused=false;
const keepAwake=async()=>{try{if(focused&&navigator.wakeLock&&document.visibilityState==='visible')lock=await navigator.wakeLock.request('screen')}catch(e){}};
function setFocus(on){
  focused=on;$('#focus').textContent=on?'Фокус включён. Выключить':'Фокус: на весь экран';
  if(on){document.documentElement.requestFullscreen?.().catch(()=>{});keepAwake()}
  else{if(document.fullscreenElement)document.exitFullscreen();lock?.release().catch(()=>{});lock=null}
}
$('#focus').onclick=()=>{setFocus(!focused);menu(false)};
document.addEventListener('visibilitychange',keepAwake);
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&focused)setFocus(false)});

/* как листать: лентой или страницами в обе стороны */
const sign=()=>document.body.classList.contains('rtl')?-1:1;
const step=()=>m.clientWidth; // ширина колонки плюс зазор равна ширине окна чтения
const count=()=>Math.max(1,Math.round(m.scrollWidth/step()));
/* в горизонтали две страницы на экране: добавляем пустую колонку, чтобы разворот всегда был целым */
function evenOut(){m.querySelector('.padcol')?.remove();if(!document.body.classList.contains('paged')||getComputedStyle(m).columnCount!=='2')return;
  if(m.scrollWidth%step()>step()*.25&&m.scrollWidth%step()<step()*.75){const p=document.createElement('div');p.className='padcol';m.append(p)}}
const current=()=>Math.round(Math.abs(m.scrollLeft)/step());
const pageInfo=()=>{if(document.body.classList.contains('paged'))$('#pg').textContent=(current()+1)+' / '+count()};
const goPage=n=>{m.scrollTo({left:sign()*Math.max(0,Math.min(count()-1,n))*step(),behavior:'smooth'})};
function applyFlow(f){
  document.body.classList.toggle('paged',f!=='down');document.body.classList.toggle('book',f==='book');document.body.classList.toggle('rtl',f==='rtl');
  $('#turn').hidden=f==='down';$('#flow').value=f;store('bookFlow',f);m.scrollLeft=0;scrollTo(0,0);setTimeout(()=>{if(typeof evenOut==='function'){evenOut();pageInfo()}},60);
}
$('#flow').onchange=e=>applyFlow(e.target.value);
applyFlow(load('bookFlow','book'));

/* шорох листа: шум через фильтр, при частом листании короче и выше */
let ctx=null,sound=load('bookSound',true),lastTurn=0;
const soundLabel=()=>{$('#snd').textContent=sound?'Звук: да':'Звук: нет';$('#snd').setAttribute('aria-pressed',sound)};
$('#snd').onclick=()=>{sound=!sound;store('bookSound',sound);soundLabel()};soundLabel();
function rustle(fast){
  const A=window.AudioContext||window.webkitAudioContext;if(!sound||!A)return;
  ctx=ctx||new A();if(ctx.state==='suspended')ctx.resume();
  const dur=(fast?.14:.42)*(.9+Math.random()*.2),n=Math.floor(ctx.sampleRate*dur),buf=ctx.createBuffer(1,n,ctx.sampleRate),d=buf.getChannelData(0);
  let grain=0;
  for(let i=0;i<n;i++){const t=i/n;if(i%90===0)grain=.45+Math.random()*.55;
    const lift=Math.sin(Math.PI*Math.min(1,t/.75))**2*.6,slap=Math.exp(-(((t-.8)/.07)**2));
    d[i]=(Math.random()*2-1)*grain*(lift+slap*.9)*(1-t**6)}
  const src=ctx.createBufferSource(),band=ctx.createBiquadFilter(),gain=ctx.createGain(),now=ctx.currentTime;
  src.buffer=buf;band.type='bandpass';band.Q.value=.7;band.frequency.setValueAtTime(fast?3200:1800,now);band.frequency.linearRampToValueAtTime(fast?4800:3600,now+dur);
  gain.gain.value=fast?.28:.4;src.connect(band).connect(gain).connect(ctx.destination);src.start();
}
const still=matchMedia('(prefers-reduced-motion:reduce)');
/* копия видимой страницы, которая поворачивается вокруг корешка */
function leafOf(){
  const r=m.getBoundingClientRect(),leaf=m.cloneNode(true);
  leaf.removeAttribute('id');leaf.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));leaf.classList.add('leaf');leaf.setAttribute('aria-hidden','true');leaf.inert=true;
  Object.assign(leaf.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
  const x=m.scrollLeft;document.body.append(leaf);leaf.scrollLeft=x;return leaf;
}
const turned=deg=>({transform:`perspective(1600px) rotateY(${deg}deg)`,filter:`brightness(${deg?.65:1})`});
let toEnd=false;
function turn(d){
  const paged=document.body.classList.contains('paged'),book=document.body.classList.contains('book');
  const edge=d>0?current()>=count()-1:current()<=0;
  if(edge&&$(d>0?'#next':'#prev')?.disabled!==false)return;
  const fast=Date.now()-lastTurn<600;lastTurn=Date.now();
  const move=()=>{if(edge){toEnd=d<0;$(d>0?'#next':'#prev').click()}else if(book)m.scrollLeft=(current()+d)*step();else goPage(current()+d);setTimeout(pageInfo,100)};
  if(!paged||!book){move();return}
  rustle(fast);
  if(still.matches){move();return}
  const time={duration:fast?240:620,easing:'cubic-bezier(.35,.05,.35,1)',fill:'forwards'};
  if(d>0){const leaf=leafOf();move();leaf.animate([turned(0),turned(-92)],time).onfinish=()=>leaf.remove()}
  else{const old=leafOf();move();setTimeout(()=>{const leaf=leafOf();m.style.visibility='hidden';
      leaf.animate([turned(-92),turned(0)],time).onfinish=()=>{m.style.visibility='';leaf.remove();old.remove()};old.style.zIndex=7},edge?110:20)}
}
$('#fwd').onclick=()=>turn(1);$('#back').onclick=()=>turn(-1);
/* в режиме книги листаем смахиванием или касанием по краю страницы */
let from=null;
m.addEventListener('touchstart',e=>{from=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
m.addEventListener('touchend',e=>{if(!from||!document.body.classList.contains('book')||(window.visualViewport?.scale||1)>1.05)return;
  const dx=e.changedTouches[0].clientX-from[0],dy=e.changedTouches[0].clientY-from[1];from=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)turn(dx<0?1:-1)},{passive:true});
m.addEventListener('click',e=>{if(!document.body.classList.contains('book')||e.target.closest('button,input,select,a,img,.q'))return;
  const r=m.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;if(x<.07)turn(-1);else if(x>.93)turn(1)});
let settle;m.addEventListener('scroll',()=>{clearTimeout(settle);settle=setTimeout(()=>{if(!document.body.classList.contains('paged'))return;const x=sign()*current()*step();if(Math.abs(m.scrollLeft-x)>2)m.scrollTo({left:x,behavior:'smooth'});pageInfo()},140)},{passive:true});
addEventListener('keydown',e=>{if(e.target.matches('input,select')||!document.body.classList.contains('paged'))return;
  if(e.key==='ArrowRight')turn(sign());if(e.key==='ArrowLeft')turn(-sign())});
let shown=0;const relayout=()=>{evenOut();if(document.body.classList.contains('paged'))m.scrollLeft=sign()*Math.min(count()-1,shown)*step();pageInfo()};
m.addEventListener('scroll',()=>{if(!turning)shown=current()},{passive:true});
let turning=false,again;addEventListener('resize',()=>{turning=true;clearTimeout(again);again=setTimeout(()=>{relayout();turning=false},150)});

/* картинку можно открыть и приблизить */
let scale=1;const zoomTo=v=>{scale=Math.min(5,Math.max(1,v));$('#zimg').style.width=scale*100+'%'};
m.addEventListener('click',e=>{const i=e.target.closest('img');if(!i)return;$('#zimg').src=i.getAttribute('src');zoomTo(1);$('#zoom').hidden=false});
$('#zin').onclick=()=>zoomTo(scale+.5);$('#zout').onclick=()=>zoomTo(scale-.5);$('#zx').onclick=()=>{$('#zoom').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape')$('#zoom').hidden=true});

const speak=t=>{if(!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.9;speechSynthesis.speak(u)};
/* ответы сравниваем без регистра, знаков и различий в апострофах */
const norm=s=>String(s).toLowerCase().replace(/[’‘`]/g,"'").replace(/ё/g,'е').replace(/[.,!?;:"«»()]/g,' ').replace(/\s+/g,' ').trim();
const right=(value,answer)=>String(answer).split('|').some(a=>norm(a)===norm(value));

const img=(a,cls)=>a?`<img class="torn ${cls||''}" src="img/${a.f}" alt="" loading="lazy">${a.c?`<div class="cap">${esc(a.c)}</div>`:''}`:'';
const arches=a=>a?`<div class="arches">${['8% 40%','50% 50%','92% 60%'].map(o=>`<span><img src="img/${a.f}" style="object-position:${o}" alt="" loading="lazy"></span>`).join('')}</div>`:'';
const h3=t=>`<h3>${t}</h3>`;
const exBlock=l=>l.map(([en,ru,w])=>`<div class="ex"><b>${esc(en)}</b><span>${esc(ru)}</span>${w&&w.length?`<div class="w">${w.map(([a,b])=>`<em>${esc(a)}</em> ${esc(b)}`).join(', ')}</div>`:''}<button type="button" data-say="${esc(en)}">Послушать</button></div>`).join('');
function quiz(key,list,label){
  return`<div class="quiz" data-key="${key}">${list.map(([q,a,ru],i)=>`<div class="q" data-a="${esc(a)}"><p>${i+1}. ${esc(q)}${ru?`<small>${esc(ru)}</small>`:''}</p>
    <div class="row"><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" lang="en" aria-label="Ответ ${i+1}" value="${esc(ans[key]?.[i]||'')}"><button type="button" class="chk">Проверить</button></div><div class="res" aria-live="polite"></div></div>`).join('')}<div class="score">${label||''}</div></div>`;
}
function wire(){
  m.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(b.dataset.say));
  m.querySelectorAll('.quiz').forEach(box=>{
    const key=box.dataset.key,qs=[...box.querySelectorAll('.q')];
    qs.forEach((q,i)=>{
      const input=q.querySelector('input'),res=q.querySelector('.res');
      const check=()=>{const v=input.value;if(!v.trim()){res.textContent='Ответ: '+q.dataset.a.split('|')[0];q.className='q';return}
        const ok=right(v,q.dataset.a);q.className='q '+(ok?'ok':'no');res.textContent=ok?'Верно':'Правильно так: '+q.dataset.a.split('|')[0];
        (ans[key]=ans[key]||{})[i]=v;store('bookAns',ans);
        box.querySelector('.score').textContent=`Верно ${box.querySelectorAll('.q.ok').length} из ${qs.length}`};
      q.querySelector('.chk').onclick=check;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check();qs[i+1]?.querySelector('input').focus()}};
    });
  });
}

function contents(){
  const total=B.order.filter(c=>c.type==='topic').length,n=B.order.filter((c,i)=>c.type==='topic'&&done[c.id]).length,last=load('bookLast',null);
  m.innerHTML=`<h1>Английский шаг за шагом</h1><p class="sub">Грамматика с нуля до C2, тексты для чтения и задания. Пройдено тем: ${n} из ${total}.</p>
    ${last!==null&&B.order[last]?`<div class="tools"><button id="resume">Продолжить: ${esc(B.order[last].title)}</button></div>`:''}
    <input id="find" type="search" placeholder="Найти тему или текст" aria-label="Найти тему или текст"><div class="list">${B.order.map((c,i)=>
    `<button type="button" data-i="${i}" class="${done[c.id]?'done':''}"><b>${c.type==='topic'?c.n:''}</b><span>${esc(c.title)}</span><i>${c.type==='topic'?c.level:c.type==='review'?'повторение':'чтение '+c.level}</i></button>`).join('')}</div>`;
  if($('#resume'))$('#resume').onclick=()=>{location.hash=String(last)};
  m.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{location.hash=b.dataset.i});
  $('#find').oninput=e=>{const q=norm(e.target.value);m.querySelectorAll('[data-i]').forEach(b=>b.hidden=!!q&&!norm(b.textContent).includes(q))};
}

function topic(c){
  return`${img(c.art)}<div class="kicker">Тема ${c.n}, уровень ${c.level}</div><h1>${esc(c.title)}</h1><p class="sub">${esc(c.idea)}</p>
  ${h3('Что это вообще такое')}<p class="what">${esc(c.what)}</p>
  ${h3('Когда так говорят')}<p>${esc(c.how)}</p>
  ${h3('Подробнее и тонкости')}<p>${esc(c.more)}</p>
  ${h3('Как строить')}<div class="forms">${c.forms.map(f=>`<div class="f">${esc(f)}</div>`).join('')}</div>
  ${h3('Коротко')}<p>${esc(c.short)}</p>${h3('Частая ошибка')}<p>${esc(c.mistake)}</p>
  ${h3('Как пятилетнему')}<p class="story">${esc(c.child)}</p>${c.five?`<p class="soft">${esc(c.five)}</p>`:''}${arches(c.art)}
  ${h3('Реплики')}${exBlock(c.ex)}${h3('Ещё из жизни')}${exBlock(c.life)}
  ${img(c.art2)}
  ${h3('Задание 1. Вспомни форму')}${quiz(c.id+'a',c.tasks)}
  ${h3('Задание 2. Вставь слово')}${quiz(c.id+'b',c.gaps)}
  ${h3('Задание 3. Переведи на английский')}<p class="soft">Пиши целое предложение. Если твой вариант не засчитан, сравни с образцом: верных переводов бывает несколько.</p>${quiz(c.id+'c',c.tr.map(([ru,a])=>[ru,a]))}
  <div class="tools"><button type="button" id="mark">${done[c.id]?'Тема пройдена. Снять отметку':'Отметить тему пройденной'}</button><button type="button" id="redo">Решить заново</button></div>`;
}
const review=c=>`<h1>${esc(c.title)}</h1><p class="sub">Вспомни без подсказок. Если ошибок много, вернись к этим темам.</p>${quiz(c.id,c.tasks)}<div class="tools"><button type="button" id="redo">Решить заново</button></div>`;
function reading(c){
  const gl=w=>w.length?`<div class="gloss">${w.map(([a,b])=>`<div><b>${esc(a)}</b> ${esc(b)}</div>`).join('')}</div>`:'';
  return`${img(c.art,c.whole?'whole':'')}<div class="kicker">Чтение, уровень ${c.level}</div><h1>${esc(c.title)}</h1><p class="sub">${esc(c.kind)}</p>
  <div class="tools"><button type="button" id="ru">Скрыть перевод</button></div>
  ${c.parts.map(p=>`${p.pairs.map(([en,ru])=>`<div class="pair"><p lang="en">${esc(en)}</p><p>${esc(ru)}</p></div>`).join('')}${gl(p.words)}`).join('')}
  ${c.moral?h3('Мораль')+`<p class="what">${esc(c.moral)}</p>`:''}
  ${c.talk?h3('В разговоре')+exBlock(c.talk):''}
  ${c.quiz?h3('True или False?')+quiz(c.id,c.quiz):''}
  ${c.grammar?h3('Грамматика в этом тексте')+c.grammar.map(([n,x,w])=>`<div class="ex"><span>${esc(n)}</span><b>${esc(x)}</b><span>${esc(w)}</span></div>`).join(''):''}
  <div class="tools"><button type="button" id="mark">${done[c.id]?'Прочитано. Снять отметку':'Отметить прочитанным'}</button></div>`;
}

function show(){
  window.speechSynthesis?.cancel();
  const i=location.hash.slice(1),c=i===''?null:B.order[+i];
  shown=0;m.scrollLeft=0;$('#zoom').hidden=true;setTimeout(()=>{evenOut();if(toEnd){toEnd=false;m.scrollLeft=sign()*(count()-1)*step()}pageInfo()},60);
  if(!c){contents();scrollTo(0,0);return}
  store('bookLast',+i);
  m.innerHTML=(c.type==='topic'?topic(c):c.type==='review'?review(c):reading(c))+
    `<div class="nav"><button type="button" id="prev" ${+i?'':'disabled'}>Назад</button><button type="button" id="next" ${+i<B.order.length-1?'':'disabled'}>Дальше</button></div>`;
  wire();scrollTo(0,0);
  $('#prev').onclick=()=>{location.hash=String(+i-1)};$('#next').onclick=()=>{location.hash=String(+i+1)};
  if($('#mark'))$('#mark').onclick=()=>{done[c.id]?delete done[c.id]:done[c.id]=1;store('bookDone',done);show()};
  if($('#redo'))$('#redo').onclick=()=>{Object.keys(ans).filter(k=>k===c.id||k.slice(0,-1)===c.id).forEach(k=>delete ans[k]);store('bookAns',ans);show()};
  if($('#ru'))$('#ru').onclick=e=>{e.target.textContent=m.classList.toggle('hide-ru')?'Показать перевод':'Скрыть перевод'};
}
addEventListener('hashchange',()=>{m.classList.remove('hide-ru');show()});
fetch('data.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>{B=d;show()}).catch(()=>{m.textContent='Не получилось открыть книгу. Проверь интернет и обнови страницу.'});

/* сколько минут читал: эти данные видит BMO в приложении */
let lastAct=Date.now();['pointerdown','keydown','scroll','touchstart'].forEach(e=>addEventListener(e,()=>{lastAct=Date.now()},{capture:true,passive:true}));
setInterval(()=>{if(document.hidden||Date.now()-lastAct>180000)return;const t=load('bookTime',{}),n=new Date(),d=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');t[d]=(t[d]||0)+10;store('bookTime',t)},10000);
