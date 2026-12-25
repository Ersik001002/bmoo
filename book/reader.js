/* читалка учебника: содержание, темы, тексты, задания, три темы оформления */
'use strict';
const $=s=>document.querySelector(s),m=$('#m');
/* внутри приложения: прячем лишнюю ссылку и сообщаем приложению, что ученик занимается */
const inside=window.parent!==window;
if(inside){document.documentElement.classList.add('embedded');
  const ask=(id,fn)=>{const b=$(id);b.hidden=false;b.onclick=()=>{$('#menu').hidden=true;$('#more').setAttribute('aria-expanded',false);parent[fn]?.()}};
  ask('#askt','askOpen');
  /* значок BMO сверху: нажал и говоришь, нажал ещё раз и он замолчал */
  const tap=()=>parent.document.getElementById('dock')?.click();
  $('#bmo').hidden=false;$('#bmo').onclick=tap;$('#askv').hidden=false;$('#askv').onclick=()=>{menu(false);tap()};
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
addEventListener('pointerdown',e=>{if(!$('#menu').hidden&&!e.target.closest('#menu,#more'))menu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'){menu(false);$('#index').hidden=true}});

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
const speak=t=>{if(!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.9;speechSynthesis.speak(u)};
/* ответы сравниваем без регистра, знаков и различий в апострофах */
const norm=s=>String(s).toLowerCase().replace(/[’‘`]/g,"'").replace(/ё/g,'е').replace(/[.,!?;:"«»()]/g,' ').replace(/\s+/g,' ').trim();
const right=(value,answer)=>String(answer).split('|').some(a=>norm(a)===norm(value));

const img=(a,cls)=>a?`<img class="torn ${cls||''}" src="img/${a.f}" alt="">${a.c?`<div class="cap">${esc(a.c)}</div>`:''}`:'';
const arches=a=>a?`<div class="arches">${['8% 40%','50% 50%','92% 60%'].map(o=>`<span><img src="img/${a.f}" style="object-position:${o}" alt=""></span>`).join('')}</div>`:'';
const h3=t=>`<h3>${t}</h3>`;
const exBlock=l=>l.map(([en,ru,w])=>`<div class="ex"><b>${esc(en)}</b><span>${esc(ru)}</span>${w&&w.length?`<div class="w">${w.map(([a,b])=>`<em>${esc(a)}</em> ${esc(b)}`).join(', ')}</div>`:''}<button type="button" data-say="${esc(en)}">Послушать</button></div>`).join('');
/* перемешиваем всегда одинаково, чтобы варианты не прыгали при каждом открытии */
const mix=(l,seed)=>{let h=[...seed].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);const r=[...l];for(let i=r.length-1;i>0;i--){h=(h*1103515245+12345)>>>0;const j=(h>>>8)%(i+1);[r[i],r[j]]=[r[j],r[i]]}return r};
/* к переводу даём слова-плитки, к остальным заданиям три варианта ответа */
function choices(list,i){
  const[q,a]=list[i],first=String(a).split('|')[0],words=first.split(' ');
  if(words.length>2&&!q.includes('___')&&/[а-яё]/i.test(q))return`<div class="opts bank">${mix(words,q).map(w=>`<button type="button" data-add="${esc(w)}">${esc(w)}</button>`).join('')}<button type="button" data-undo="1" aria-label="Убрать последнее слово">⌫</button></div>`;
  let other=[...new Set(list.map(x=>String(x[1]).split('|')[0]))].filter(x=>!right(x,a));
  if(/^(true|false)$/.test(first))other=[first==='true'?'false':'true'];
  if(!other.length)return'';
  /* пропуск в начале предложения: все варианты с большой буквы, иначе верный виден сразу */
  if(q.startsWith('___'))other=other.map(x=>x[0].toUpperCase()+x.slice(1));
  return`<div class="opts">${mix([first,...mix(other,q).slice(0,2)],q+first).map(o=>`<button type="button" data-set="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
}
function quiz(key,list){
  return`<div class="quiz" data-key="${key}">${list.map(([q,a,ru],i)=>`<div class="q" data-a="${esc(a)}"><p>${i+1}. ${esc(q)}${ru?`<small>${esc(ru)}</small>`:''}</p>${choices(list,i)}
    <div class="row"><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" lang="en" placeholder="Выбери или напиши сам" aria-label="Ответ ${i+1}" value="${esc(ans[key]?.[i]||'')}"><button type="button" class="chk">Проверить</button></div><div class="res" aria-live="polite"></div></div>`).join('')}<div class="score"></div><div class="tools"><button type="button" class="wipe">Очистить ответы</button></div></div>`;
}
function wire(){
  m.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(b.dataset.say));
  m.querySelectorAll('.quiz').forEach(box=>{
    const key=box.dataset.key,qs=[...box.querySelectorAll('.q')];
    const score=()=>{const n=box.querySelectorAll('.q.ok').length;box.querySelector('.score').textContent=box.querySelector('.q.ok,.q.no')?`Верно ${n} из ${qs.length}`:''};
    qs.forEach((q,i)=>{
      const input=q.querySelector('input'),res=q.querySelector('.res');
      const keep=v=>{input.setAttribute('value',v);const all=ans[key]=ans[key]||{};if(v)all[i]=v;else delete all[i];store('bookAns',ans)};
      const mark=()=>{const ok=right(input.value,q.dataset.a);q.className='q '+(ok?'ok':'no');res.textContent=ok?'Верно':'Правильно так: '+q.dataset.a.split('|')[0];score()};
      const reset=()=>{q.className='q';res.textContent='';score()};
      const check=()=>{if(!input.value.trim()){res.textContent='Ответ: '+q.dataset.a.split('|')[0];q.className='q';return}keep(input.value);mark()};
      q.querySelector('.chk').onclick=check;
      input.oninput=()=>{keep(input.value);reset()};
      input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check();qs[i+1]?.querySelector('input').focus({preventScroll:false})}};
      q.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{input.value=b.dataset.set;check()});
      const bank=[...q.querySelectorAll('[data-add]')];
      bank.forEach(b=>b.onclick=()=>{input.value=(input.value+' '+b.dataset.add).trim();b.disabled=true;keep(input.value);if(bank.every(x=>x.disabled))check();else reset()});
      const undo=q.querySelector('[data-undo]');
      if(undo)undo.onclick=()=>{const w=input.value.trim().split(' '),last=w.pop();input.value=w.join(' ');const b=bank.find(x=>x.disabled&&x.dataset.add===last);if(b)b.disabled=false;keep(input.value);reset()};
      if(input.value)mark();
    });
    box.querySelector('.wipe').onclick=()=>{delete ans[key];store('bookAns',ans);
      qs.forEach(q=>{const x=q.querySelector('input');x.value='';x.setAttribute('value','');q.className='q';q.querySelector('.res').textContent='';q.querySelectorAll('[data-add]').forEach(b=>b.disabled=false)});score()};
  });
}

function topic(c){
  return`${img(c.art)}<div class="kicker">Тема ${c.n}, уровень ${c.level}</div><h1>${esc(c.title)}</h1>${c.en?`<p class="sub" lang="en">${esc(c.en)}</p>`:''}<p class="sub">${esc(c.idea)}</p>
  ${h3('Что это вообще такое · What is it?')}<p class="what">${esc(c.what)}</p>
  ${h3('Когда так говорят · When to use it')}<p>${esc(c.how)}</p>
  ${h3('Подробнее и тонкости · Details')}<p>${esc(c.more)}</p>
  ${c.rules?h3('Правила по полочкам · Rules step by step')+c.rules.map(([ru,en,txt,x,tr],k)=>`<div class="forms"><div class="f">${k+1}. ${esc(ru)} · <span lang="en">${esc(en)}</span></div></div><p>${esc(txt)}</p>${exBlock([[x,tr,[]]])}`).join(''):''}
  ${h3('Как строить · How to build it')}<div class="forms">${c.forms.map(f=>`<div class="f">${esc(f)}</div>`).join('')}</div>
  ${h3('Коротко · In short')}<p>${esc(c.short)}</p>${h3('Частая ошибка · Common mistake')}<p>${esc(c.mistake)}</p>
  ${h3('Как пятилетнему · Explain like I’m five')}<p class="story">${esc(c.child)}</p>${c.five?`<p class="soft">${esc(c.five)}</p>`:''}${arches(c.art)}
  ${h3('Реплики · Phrases')}${exBlock(c.ex)}${h3('Ещё из жизни · From real life')}${exBlock(c.life)}
  ${img(c.art2)}
  ${h3('Задание 1. Вспомни форму · Recall the form')}${quiz(c.id+'a',c.tasks)}
  ${h3('Задание 2. Вставь слово · Fill in the gap')}${quiz(c.id+'b',c.gaps)}
  ${h3('Задание 3. Переведи на английский · Translate')}<p class="soft">Пиши целое предложение. Если твой вариант не засчитан, сравни с образцом: верных переводов бывает несколько.</p>${quiz(c.id+'c',c.tr.map(([ru,a])=>[ru,a]))}
  ${c.words?h3('Словарь темы · Topic words')+`<div class="gloss">${c.words.map(([a,b])=>`<div><b>${esc(a)}</b> ${esc(b)}</div>`).join('')}</div>`:''}
  ${c.story?h3('Текст по теме · Read')+c.story.map(([en,ru])=>`<div class="pair"><p lang="en">${esc(en)}</p><p>${esc(ru)}</p></div>`).join(''):''}
  ${c.extra?h3('Задание 4. Ещё практика · More practice')+quiz(c.id+'d',c.extra):''}
  <div class="tools"><button type="button" id="mark">${done[c.id]?'Тема пройдена. Снять отметку':'Отметить тему пройденной'}</button><button type="button" id="redo">Очистить всю страницу</button></div>`;
}
const review=c=>`<h1>${esc(c.title)}</h1><p class="sub">Вспомни без подсказок. Если ошибок много, вернись к этим темам.</p>${quiz(c.id,c.tasks)}<div class="tools"><button type="button" id="redo">Очистить всю страницу</button></div>`;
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

/* ---------- книга: обложка, дальше всё подряд ---------- */
let at=-1,flip=null,dragged=0,posKey='bookPos';
const still=matchMedia('(prefers-reduced-motion:reduce)');
const paged=()=>document.body.classList.contains('paged');
const bookMode=()=>document.body.classList.contains('book');
const sign=()=>document.body.classList.contains('rtl')?-1:1;
const step=()=>m.clientWidth; // ширина колонки плюс зазор равна ширине окна чтения
const count=()=>Math.max(1,Math.round(m.scrollWidth/step()));
const current=()=>paged()?Math.round(Math.abs(m.scrollLeft)/step()):0;
/* в горизонтали две страницы на экране: добавляем пустую колонку, чтобы разворот всегда был целым */
function evenOut(){m.querySelector('.padcol')?.remove();if(!paged()||getComputedStyle(m).columnCount!=='2')return;
  if(m.scrollWidth%step()>step()*.25&&m.scrollWidth%step()<step()*.75){const p=document.createElement('div');p.className='padcol';m.append(p)}}
const html=c=>c.type==='own'?c.html:c.type==='topic'?topic(c):c.type==='review'?review(c):reading(c);
/* сквозные номера страниц, как в настоящей книге: каждую главу один раз тихо раскладываем под размер экрана */
let pages=[],pagesKey='',pagesFor=null,pagesTimer=0;
const cols=()=>getComputedStyle(m).columnCount==='2'?2:1;
function measure(){
  const key=[m.clientWidth,m.clientHeight,getComputedStyle(document.documentElement).getPropertyValue('--size')].join(':');
  if(key===pagesKey&&pagesFor===B.order)return;
  pagesKey=key;pagesFor=B.order;pages=[];clearTimeout(pagesTimer);
  const order=B.order;
  if(order[0]?.pdf){pages=order.map(()=>1);return}
  const box=m.cloneNode(false),r=m.getBoundingClientRect(),per=cols();
  box.removeAttribute('id');box.classList.remove('oncover');box.setAttribute('aria-hidden','true');box.inert=true;
  Object.assign(box.style,{position:'fixed',left:'0',top:'0',width:r.width+'px',height:r.height+'px',visibility:'hidden',zIndex:'-1'});
  document.body.append(box);
  let i=0;
  const work=()=>{
    if(pagesKey!==key||pagesFor!==order){box.remove();return}
    const stop=Date.now()+12;
    while(i<order.length&&Date.now()<stop){box.innerHTML=html(order[i]);pages[i]??=Math.max(1,Math.ceil(box.scrollWidth/box.clientWidth-.25))*per;i++}
    if(i<order.length)pagesTimer=setTimeout(work,16);else{box.remove();showPage();numberContents()}
  };
  pagesTimer=setTimeout(work,60);
}
const pageOf=i=>{if(!paged())return'';let n=1;for(let k=0;k<i;k++){if(!pages[k])return'';n+=pages[k]}return n};
function numberContents(){$('#index').querySelectorAll('.list [data-i] em').forEach(e=>{const p=pageOf(+e.parentElement.dataset.i);e.textContent=p?'стр. '+p:''})}
/* в центре процент, номера страниц в нижних углах: левая страница слева, правая справа */
function showPage(){
  const folio=(l,r)=>{$('#fl').textContent=l;$('#fr').textContent=r};
  if(!B||at<0){$('#pg').textContent='';folio('','');return}
  $('#pg').textContent=Math.min(100,Math.round((at+current()/count())/B.order.length*100))+'%';
  if(!paged())return folio('','');
  const per=B.order[at].pdf?1:cols();
  if(!B.order[at].pdf)pages[at]=count()*per;
  if(!B.order.slice(0,at).every((_,i)=>pages[i]))return folio('','');
  const first=pageOf(at)+current()*per;
  if(per===2)folio(first,first+1);else if(first%2)folio('',first);else folio(first,'');
}
function pageInfo(){
  if(B&&paged())measure();
  showPage();
  if(B)store(posKey,{i:at,p:current()});
}
const toPage=p=>{if(paged())m.scrollLeft=sign()*(p==='last'?count()-1:Math.max(0,Math.min(count()-1,p)))*step()};
function render(i,page=0){
  window.speechSynthesis?.cancel();
  at=i=Math.max(-1,Math.min(B.order.length-1,i));
  const c=B.order[i];
  m.classList.toggle('oncover',!c||!!c.pdf);m.classList.remove('hide-ru');
  m.innerHTML=!c&&B.own?`<div class="cover"><h1>${esc(B.title)}</h1></div>`
    :!c?`<div class="cover"><img src="img/${B.order[0].art.f}" alt=""><h1>Английский<br>шаг за шагом</h1></div>`
    :html(c);
  /* без страниц читают лентой: тогда нужны кнопки в конце */
  if(!paged())m.insertAdjacentHTML('beforeend',`<div class="nav">${i>=0?'<button type="button" id="prev">Назад</button>':''}${i<B.order.length-1?'<button type="button" id="next">Дальше</button>':''}</div>`);
  history.replaceState(null,'',B.own?'#own':'#'+(i<0?'cover':i));
  wire();scrollTo(0,0);evenOut();m.scrollLeft=0;toPage(page);
  if($('#prev'))$('#prev').onclick=()=>render(at-1);
  if($('#next'))$('#next').onclick=()=>render(at+1);
  if($('#mark'))$('#mark').onclick=()=>{done[c.id]?delete done[c.id]:done[c.id]=1;store('bookDone',done);render(at,current())};
  if($('#redo'))$('#redo').onclick=()=>{Object.keys(ans).filter(k=>k===c.id||k.slice(0,-1)===c.id).forEach(k=>delete ans[k]);store('bookAns',ans);render(at,current())};
  if($('#ru'))$('#ru').onclick=e=>{e.target.textContent=m.classList.toggle('hide-ru')?'Показать перевод':'Скрыть перевод'};
  pageInfo();
}

/* BMO: открыть страницу по номеру (тому, что в нижнем углу) и сказать, где мы */
window.bookWhere=()=>{if(!B)return'';const n=[$('#fl').textContent,$('#fr').textContent].filter(Boolean).join(' и '),all=B.order.every((_,i)=>pages[i])?pages.slice(0,B.order.length).reduce((a,b)=>a+b,0):0;
  return`Книга «${B.title||'Английский шаг за шагом'}»${n?', на экране страница '+n+(all?' из '+all:''):''}`};
window.bookGoto=async n=>{
  if(!B)return'Книга ещё не загрузилась.';
  if(!paged())return'Книга открыта лентой, страниц в этом режиме нет. Скажи переключить «Как листать» на книгу.';
  $('#index').hidden=true;endFlip();measure();
  for(let i=0;i<80&&!B.order.every((_,k)=>pages[k]);i++)await new Promise(r=>setTimeout(r,200));
  if(!B.order.every((_,k)=>pages[k]))return'Страницы ещё считаются, попробуй через несколько секунд.';
  /* счёт страниц уточняется после открытия главы: проверяем, что попали, иначе ещё раз */
  for(let go=0;go<4;go++){
    let first=1,i=0;for(;i<B.order.length-1&&n>=first+pages[i];i++)first+=pages[i];
    render(i,0);const per=B.order[i].pdf?1:cols(); /* колонки известны только после открытия главы */
    toPage(Math.max(0,Math.floor((Math.min(n,first+pages[i]-1)-first)/per)));pageInfo();
    await new Promise(r=>setTimeout(r,500));
    const now=pageOf(at)+current()*per;if(n>=now&&n<now+per)break;
  }
  return window.bookWhere();
};

/* содержание открывается только из настроек, поверх книги */
function contents(){$('#index').classList.remove('site');
  menu(false);const box=$('#index');box.hidden=false;box.scrollTop=0;
  box.innerHTML=`<div class="inner"><div class="tools"><button type="button" id="iclose">Вернуться к книге</button></div>
    <input id="find" type="search" placeholder="Найти тему или текст" aria-label="Найти тему или текст">
    ${B.own?'':`<div class="tools levels kinds">${[['','Всё по порядку'],['topic','Грамматика'],['reading','Сказки и тексты'],['review','Повторение']].map(([k,t],i)=>`<button type="button" data-k="${k}" class="${i?'':'on'}">${t}</button>`).join('')}</div>`}
    <div class="tools levels">${['Все',...new Set(B.order.map(c=>c.level))].map((l,i)=>`<button type="button" data-l="${i?l:''}" class="${i?'':'on'}">${l}</button>`).join('')}</div><div class="list">${B.order.map((c,i)=>
    `<button type="button" data-i="${i}" data-type="${c.type==='topic'||c.type==='review'?c.type:'reading'}" class="${done[c.id]?'done':''}"><b>${c.type==='topic'?c.n:''}</b><span>${esc(c.title)}</span><i>${c.type==='own'?'':c.type==='topic'?c.level:c.type==='review'?'повторение':'чтение '+c.level}</i><em></em></button>`).join('')}</div></div>`;
  numberContents();
  $('#iclose').onclick=()=>{box.hidden=true};
  box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{box.hidden=true;endFlip();render(+b.dataset.i)});
  let level='',kind='';
  const sift=()=>{const q=norm($('#find').value);box.querySelectorAll('[data-i]').forEach(b=>b.hidden=(!!q&&!norm(b.textContent).includes(q))||(!!level&&B.order[+b.dataset.i].level!==level)||(!!kind&&b.dataset.type!==kind))};
  $('#find').oninput=sift;
  box.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{level=b.dataset.l;box.querySelectorAll('[data-l]').forEach(x=>x.classList.toggle('on',x===b));sift()});
  box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{kind=b.dataset.k;box.querySelectorAll('[data-k]').forEach(x=>x.classList.toggle('on',x===b));sift()});
}
$('#toc').onclick=contents;
$('#wipeall').onclick=()=>{if(!confirm('Стереть все ответы во всей книге?'))return;ans={};store('bookAns',ans);menu(false);if(B)render(at,current())};

/* ---------- перелистывание: лист загибается и идёт за пальцем ---------- */
function leafOf(){
  const r=m.getBoundingClientRect(),leaf=m.cloneNode(true),x=m.scrollLeft;
  leaf.removeAttribute('id');leaf.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));leaf.classList.add('leaf');leaf.setAttribute('aria-hidden','true');leaf.inert=true;
  Object.assign(leaf.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
  document.body.append(leaf);leaf.scrollLeft=x;return{leaf,r};
}
const layer=(cls,r,dx=0,w=r.width)=>{const d=document.createElement('div');d.className=cls;Object.assign(d.style,{left:(r.left-dx)+'px',top:r.top+'px',width:w+'px',height:r.height+'px'});document.body.append(d);return d};
const poly=(pts,dx=0)=>`polygon(${pts.map(([x,y])=>`${(x+dx).toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
/* t от 0 до 1: сколько листа уже перевёрнуто. Сгиб слегка наклонён, как когда тянешь за уголок */
function draw(f,t){
  f.t=t;
  const W=f.r.width,H=f.r.height,x=f.d>0?W*(1-t):W*t,lean=Math.sin(Math.PI*t)*W*.09*f.corner;
  const A=[x+lean,0],C=[x-lean,H],dx=C[0]-A[0],dy=H,len=dx*dx+dy*dy;
  const mirror=([px,py])=>{const k=((px-A[0])*dx+(py-A[1])*dy)/len;return[2*(A[0]+k*dx)-px,2*(A[1]+k*dy)-py]};
  /* бумага мягкая: сгиб выгибается дугой, а не идёт по линейке */
  const bow=Math.sin(Math.PI*t)*W*.075,N=16,S=[...Array(N+1)].map((_,i)=>i/N);
  const fold=S.map(k=>[A[0]+dx*k+bow*Math.sin(Math.PI*k),H*k]);
  const free=S.slice().reverse().map(k=>{const p=mirror([W,H*k]);return[p[0]+bow*.55*Math.sin(Math.PI*k),p[1]]});
  f.leaf.style.clipPath=poly([[0,0],...fold,[0,H]]);
  f.back.style.clipPath=poly([...fold,...free],W);
  const edge=x+W+bow*.7;
  f.back.style.background=`linear-gradient(90deg,#0000 ${edge-130}px,#ffffff22 ${edge-46}px,#ffffff08 ${edge-22}px,#0007 ${edge+6}px),var(--paper)`;
  f.shade.style.clipPath=poly([...fold,[W,H],[W,0]]);
  f.shade.style.background=`linear-gradient(90deg,#000a ${x}px,#0000 ${x+bow+80}px)`;
  f.shade.style.opacity=f.wrap.style.opacity=Math.min(1,(f.d>0?1-t:t)*6+.05);
}
function target(d){
  if(d>0)return current()<count()-1?[at,current()+1]:at<B.order.length-1?[at+1,0]:null;
  return current()>0?[at,current()-1]:at>-1?[at-1,'last']:null;
}
const go=([i,p])=>{if(i!==at)render(i,p);else{toPage(p);pageInfo()}};
function beginFlip(d,corner){
  endFlip();
  const to=target(d);if(!to)return null;
  const from=[at,current()];let copy;
  if(d>0){copy=leafOf();go(to)}else{go(to);copy=leafOf();go(from)}
  const{r,leaf}=copy,wrap=layer('flap',r,r.width,r.width*2),back=document.createElement('div');wrap.append(back);
  flip={d,from,to,leaf,r,corner,wrap,back,shade:layer('under',r),t:0};
  draw(flip,0);return flip;
}
function settleFlip(f,completed){
  if(f!==flip)return;flip=null;cancelAnimationFrame(f.raf);
  if(completed&&f.d<0)go(f.to);if(!completed&&f.d>0)go(f.from);
  f.leaf.remove();f.wrap.remove();f.shade.remove();pageInfo();
}
const endFlip=()=>{if(flip)settleFlip(flip,flip.goal!==0)};
function runFlip(f,goal,ms){
  const start=f.t,t0=performance.now();f.goal=goal;
  const tick=now=>{if(f!==flip)return;const k=Math.min(1,(now-t0)/ms),e=k<.5?4*k*k*k:1-(-2*k+2)**3/2;
    draw(f,start+(goal-start)*e);if(k<1)f.raf=requestAnimationFrame(tick);else settleFlip(f,goal===1)};
  f.raf=requestAnimationFrame(tick);
}
function turn(d){
  if(!B)return;
  const fast=Date.now()-lastTurn<600;lastTurn=Date.now();
  if(!bookMode()){const to=target(d);if(!to)return;if(to[0]!==at)go(to);else{m.scrollTo({left:sign()*to[1]*step(),behavior:'smooth'});setTimeout(pageInfo,450)}return}
  if(still.matches){endFlip();const to=target(d);if(to){rustle(fast);go(to)}return}
  const f=beginFlip(d,1);if(!f)return;rustle(fast);runFlip(f,1,fast?300:750);
}
$('#fwd').onclick=()=>turn(1);$('#back').onclick=()=>turn(-1);

/* палец тянет лист, отпустил: долистывает или возвращает */
let from=null;
m.addEventListener('pointerdown',e=>{if(bookMode()&&e.isPrimary&&e.pointerType!=='mouse'&&!e.target.closest('input,select,textarea'))from={x:e.clientX,y:e.clientY,time:performance.now()};else from=null});
addEventListener('pointermove',e=>{
  if(!from||!e.isPrimary)return;
  const dx=e.clientX-from.x,dy=e.clientY-from.y;
  if(!from.f){
    if(Math.abs(dx)<12||Math.abs(dx)<Math.abs(dy)*1.2||String(getSelection())||(window.visualViewport?.scale||1)>1.05||still.matches)return;
    const d=dx<0?1:-1,r=m.getBoundingClientRect(),f=beginFlip(d,(from.y-r.top)/r.height>.5?1:-1);
    if(!f){from=null;return}from.f=f;
  }
  if(from.f!==flip)return;
  draw(flip,Math.max(0,Math.min(1,(flip.d>0?-dx:dx)/(flip.r.width*.9))));
},{passive:true});
function release(e,cancelled){
  if(!from)return;const s=from;from=null;
  const dx=e.clientX-s.x;
  if(!s.f){if(still.matches&&!cancelled&&Math.abs(dx)>50)turn(dx<0?1:-1);return}
  if(s.f!==flip)return;
  dragged=Date.now();
  const speed=Math.abs(dx)/(performance.now()-s.time),done=!cancelled&&(flip.t>.28||speed>.45&&flip.t>.04);
  if(done){rustle(Date.now()-lastTurn<600);lastTurn=Date.now()}
  runFlip(flip,done?1:0,Math.max(180,520*(done?1-flip.t:flip.t)));
}
addEventListener('pointerup',e=>release(e,false));addEventListener('pointercancel',e=>release(e,true));
/* касание по краю листает */
m.addEventListener('click',e=>{if(!bookMode()||Date.now()-dragged<400||String(getSelection())||e.target.closest('button,input,select,a,.q'))return;
  const r=m.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;
  if(at===-1)turn(1);else if(!e.target.closest('img')||e.target.closest('.pdfpage')){if(x<.14)turn(-1);else if(x>.86)turn(1)}});
addEventListener('keydown',e=>{if(e.target.matches('input,select')||!paged())return;
  if(e.key==='ArrowRight'||e.key==='PageDown'||e.key===' '){e.preventDefault();turn(e.key===' '||e.key==='PageDown'?1:sign())}
  if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();turn(e.key==='PageUp'?-1:-sign())}});

/* лента и боковое листание: запоминаем место */
let calm;m.addEventListener('scroll',()=>{clearTimeout(calm);calm=setTimeout(()=>{if(!paged()||flip||resizing)return;const x=sign()*current()*step();if(Math.abs(m.scrollLeft-x)>2)m.scrollTo({left:x,behavior:'smooth'});pageInfo();shown=current()},140)},{passive:true});
let shown=0,resizing=false,again;
addEventListener('resize',()=>{if(!B)return;if(!resizing){endFlip();shown=load(posKey,{p:0}).p}resizing=true;clearTimeout(again);again=setTimeout(()=>{evenOut();toPage(shown);resizing=false;pageInfo()},160)});

/* как листать */
function applyFlow(f){
  const keep=at;endFlip();
  document.body.classList.toggle('paged',f!=='down');document.body.classList.toggle('book',f==='book');document.body.classList.toggle('rtl',f==='rtl');
  $('#turn').hidden=f==='down';$('#flow').value=f;store('bookFlow',f);if(B)render(keep);
}
$('#flow').onchange=e=>applyFlow(e.target.value);
applyFlow(load('bookFlow','book'));

/* картинку можно открыть и приблизить */
let scale=1;const zoomTo=v=>{scale=Math.min(5,Math.max(1,v));$('#zimg').style.width=scale*100+'%'};
m.addEventListener('click',e=>{const i=e.target.closest('img');if(!i||at===-1||Date.now()-dragged<400)return;
  if(document.body.classList.contains('book')&&i.closest('.pdfpage')){const r=m.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;if(x<.14||x>.86)return}$('#zimg').src=i.getAttribute('src');zoomTo(1);$('#zoom').hidden=false});
$('#zin').onclick=()=>zoomTo(scale+.5);$('#zout').onclick=()=>zoomTo(scale-.5);$('#zx').onclick=()=>{$('#zoom').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape')$('#zoom').hidden=true});

addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(B&&/^\d+$/.test(h))render(+h)});
fetch('data.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>{B=d;
  const h=location.hash.slice(1),pos=load('bookPos',null);
  if(/^\d+$/.test(h)&&pos?.i!==+h)render(+h);else if(pos)render(pos.i,pos.p);else render(-1);
  window.afterBook?.();
}).catch(()=>{m.textContent='Не получилось открыть книгу. Проверь интернет и обнови страницу.'});

/* сколько минут читал: эти данные видит BMO в приложении */
let lastAct=Date.now();['pointerdown','keydown','scroll','touchstart'].forEach(e=>addEventListener(e,()=>{lastAct=Date.now()},{capture:true,passive:true}));
setInterval(()=>{if(document.hidden||Date.now()-lastAct>180000)return;const t=load('bookTime',{}),n=new Date(),d=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');t[d]=(t[d]||0)+10;store('bookTime',t)},10000);
