/* ---------- управление планами: любой срок, отпуск, отмена урока, материалы недели, файл ---------- */
const xDay=t=>{const d=new Date(t);d.setHours(0,0,0,0);return Math.round(d/864e5)};
const restDays=p=>(p.pauses||[]).reduce((s,x)=>s+Math.max(0,Math.min(x.to,xDay(Date.now())+1)-x.from),0);
const resting=p=>(p.pauses||[]).find(x=>x.from<=xDay(Date.now())&&xDay(Date.now())<x.to);
function pausePlan(days,why){const p=planNow();if(!p||resting(p))return false;const from=xDay(Date.now());
  (p.pauses=p.pauses||[]).push({from,to:from+Math.min(90,Math.max(1,days)),why:String(why||'отдых').slice(0,80),d:dstr()});save();return true}
function resumePlan(){const p=planNow(),x=p&&resting(p);if(!x)return;x.to=xDay(Date.now());save()}

/* отчёт учитывает отдых: он не считается отставанием */
const reportBase=planReport;
planReport=p=>{const r=reportBase(p),rest=restDays(p);return{...r,lag:Math.max(0,r.lag-rest),rest}};

/* срок любой: дни, недели, месяцы, полгода, год */
const parseBase=parsePlan;
parsePlan=text=>{
  const t=String(text).toLowerCase().replace(/собери|собрать|построй|разработай|расплани\S*/g,'составь').replace(/пол[\s-]?года/g,'6 месяцев').replace(/полтора года/g,'18 месяцев')
    .replace(/(\d+)\s*(года|год|лет|year\w*)/g,(m,n)=>n*12+' месяцев').replace(/на год\b|на год(?=[\s.,!?]|$)/g,'на 12 месяцев');
  const big=t.match(/(\d+)\s*(месяц|month)/);
  if(!big||+big[1]<7)return parseBase(t);
  const r=parseBase(t.replace(big[0],'3 месяца'));return r&&{...r,days:Math.min(730,Math.round(+big[1]*30.4))};
};

/* материалы недели: ИИ ищет в интернете, потом второй запрос перепроверяет */
const jsonIn=s=>JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1));
const txt=(v,n=400)=>String(v??'').slice(0,n);
const arr=(v,n)=>Array.isArray(v)?v.slice(0,n):[];
function cleanWeek(o){return{
  topics:arr(o.topics,10).map(x=>txt(x,160)),questions:arr(o.questions,15).map(x=>txt(x,240)),
  words:arr(o.words,40).map(w=>({en:txt(w.en,60),ru:txt(w.ru,100),example:txt(w.example,200)})),
  grammar:arr(o.grammar,6).map(g=>({rule:txt(g.rule,100),explain:txt(g.explain,700)})),
  texts:arr(o.texts,3).map(x=>({title:txt(x.title,100),text:txt(x.text,1800),ru:txt(x.ru,2000)})),
  tasks:arr(o.tasks,10).map(x=>txt(x,240)),
  test:arr(o.test,15).map(q=>({q:txt(q.q,240),o:arr(q.o,4).map(x=>txt(x,120)),a:q.a|0,why:txt(q.why,200)})).filter(q=>q.o.length>1&&q.a>=0&&q.a<q.o.length)}}
let building=false;
async function buildWeek(p,w){
  if(building)throw Error('Материалы уже собираются, подожди');
  building=true;
  try{
    const days=p.list.slice(w*7,w*7+7);if(!days.length)throw Error('Такой недели в плане нет');
    const ask=`You prepare week ${w+1} of ${Math.ceil(p.list.length/7)} of a study plan for a Russian-speaking learner: level ${days[0].lv}, goal ${p.band?'IELTS '+p.band:'level '+p.to}, ${p.minutes} minutes a day. Grammar of this week: ${[...new Set(days.map(x=>COURSE[x.lesson][1]))].join('; ')}. Search the web for current IELTS topics, common question types and official advice. Do NOT copy leaked or copyrighted test material: write your own questions, texts and tasks. Use American English. Reply with ONLY one JSON object: {"topics":[],"questions":["IELTS speaking or writing practice questions"],"words":[{"en":"","ru":"","example":""}],"grammar":[{"rule":"","explain":"подробно по-русски"}],"texts":[{"title":"","text":"short English text for this level","ru":"перевод"}],"tasks":["задание на день по-русски"],"test":[{"q":"","o":["","",""],"a":0,"why":"по-русски"}]}. Give 25 words, 7 tasks, 10 test questions.`;
    const body={contents:[{role:'user',parts:[{text:ask}]}],generationConfig:{}};
    const run=b=>gemini(SMART,b).catch(()=>gemini(FAST,b));
    let j,searched=true;
    try{j=await (await run({...body,tools:[{google_search:{}}]})).json()}catch(e){searched=false;j=await (await run(body)).json()}
    let week=cleanWeek(jsonIn(textOf(j))),checked=false;
    const sources=arr(j.candidates?.[0]?.groundingMetadata?.groundingChunks,8).map(c=>({url:txt(c.web?.uri,500),title:txt(c.web?.title,100)})).filter(s=>s.url.startsWith('https://'));
    try{const fixed=await ai([{text:'Проверь этот JSON как строгий преподаватель английского: исправь ошибки в английском, переводах, объяснениях и правильных ответах теста. Верни тот же JSON целиком, без пояснений.\n'+JSON.stringify(week)}],{json:true});
      const c=cleanWeek(fixed);if(c.words.length&&c.test.length){week=c;checked=true}}catch(e){}
    if(!week.words.length&&!week.test.length)throw Error('ИИ прислал пустые материалы, попробуй ещё раз');
    (p.weeks=p.weeks||{})[w]={...week,sources,searched,checked,d:dstr()};save();return p.weeks[w];
  }finally{building=false}
}

function planFile(p){
  const out=[p.title,`Создан ${p.d}. ${p.minutes} минут в день.`,p.warn||'',''];
  p.list.forEach((x,i)=>{if(i%7===0){const m=p.weeks?.[i/7];out.push(`=== Неделя ${i/7+1} ===`);
      if(m){out.push('Темы: '+m.topics.join('; '),'Вопросы IELTS:',...m.questions.map(q=>'- '+q),'Слова:',...m.words.map(y=>`- ${y.en}: ${y.ru}. ${y.example}`),
        'Грамматика:',...m.grammar.map(g=>`- ${g.rule}: ${g.explain}`),'Тексты:',...m.texts.map(y=>`${y.title}\n${y.text}\n${y.ru}`),'Задания:',...m.tasks.map(y=>'- '+y))}}
    out.push(`День ${i+1} (${x.lv}): ${COURSE[x.lesson][1]}. ${SKILLS[x.skill][0]}. Слова: ${x.words.map(k=>DICT[k][0]).join(', ')}${x.done.all?' [пройден]':''}`)});
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out.join('\n')],{type:'text/plain;charset=utf-8'}));a.download='plan.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function weekHtml(m){
  const list=(h,a)=>a.length?`<h3>${h}</h3><div class="box">${a.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:'';
  return`<p class="mute">Собрано ${esc(m.d)}. ${m.searched?'С поиском в интернете.':'Без поиска в интернете: сведения могли устареть.'} ${m.checked?'ИИ перепроверил сам себя, ошибки всё равно возможны.':'Перепроверка не прошла, смотри внимательно.'}</p>
  ${list('Темы',m.topics)}${list('Вопросы как на IELTS (тренировочные)',m.questions)}
  <h3>Слова</h3><div class="box">${m.words.map(w=>`<p><b>${esc(w.en)}</b> — ${esc(w.ru)}<br><span class="mute">${esc(w.example)}</span></p>`).join('')}</div>
  <h3>Грамматика</h3><div class="box">${m.grammar.map(g=>`<p><b>${esc(g.rule)}</b><br>${esc(g.explain)}</p>`).join('')}</div>
  ${m.texts.map(t=>`<h3>${esc(t.title)}</h3><div class="box"><p>${esc(t.text)}</p><p class="mute">${esc(t.ru)}</p></div>`).join('')}
  ${list('Задания',m.tasks)}
  ${m.sources.length?`<h3>Источники</h3><div class="box">${m.sources.map(s=>`<p><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title||s.url)}</a></p>`).join('')}</div>`:''}`;
}

const planViewBase=V.plan;
V.plan=()=>{
  const v=planViewBase(),p=planNow();if(!p)return v;
  const d=planDay===null?dayOf(p):Math.min(planDay,p.list.length-1),w=Math.floor(d/7),m=p.weeks?.[w],r=resting(p);
  const top=`<div class="box mt"><b>${r?`Отдых: ${esc(r.why)}. Осталось дней: ${r.to-xDay(Date.now())}`:'Управление планом'}</b><div class="row mt">
      ${r?'<button class="go" id="xback">Вернуться к учёбе</button>':'<button id="xskip">Отменить урок сегодня</button><button id="xrest">Взять отпуск</button>'}
      <button id="xfile">Скачать файлом</button><button id="xdel">Удалить план</button></div>
    <div class="row mt"><label>Минут в день <select id="xmin">${[30,60,120,240].map(n=>`<option ${n===p.minutes?'selected':''}>${n}</option>`).join('')}</select></label>
      <label>Всего недель <input id="xlen" type="number" min="1" max="104" value="${Math.ceil(p.list.length/7)}" style="width:90px"></label><button id="xsave">Изменить план</button></div>
    ${S.plans.length>1?`<div class="mt">${S.plans.slice(1).map((q,i)=>`<button data-use="${i+1}">Переключить на: ${esc(q.title)}</button>`).join(' ')}</div>`:''}</div>`;
  const total=Math.ceil(p.list.length/7),have=Object.keys(p.weeks||{}).filter(k=>+k<total).length;
  const mats=`<h2>Материалы недели ${w+1}</h2><button class="go" id="xweek">${m?'Собрать заново':'Найти и собрать материалы'}</button>
    ${have<total?`<button id="xall">Собрать на весь срок (готово ${have} из ${total})</button>`:`<p class="mute">Материалы собраны на весь срок: ${total} нед.</p>`}
    ${m?weekHtml(m)+'<div class="row mt"><button class="go" id="xtest">Тест по этим материалам</button></div><div id="xq" class="mt"></div>':'<p class="mute">Темы, тренировочные вопросы, слова, грамматика, тексты, задания и тест. Нужен ключ ИИ и интернет.</p>'}`;
  return{html:v.html.replace('<h2>Отчёт и анализ</h2>',mats+'<h2>Отчёт и анализ</h2>').replace('<p class="mt">Пройдено дней',top+'<p class="mt">Пройдено дней'),
  init(root){v.init?.(root);const on=(id,f)=>{if($(id))$(id).onclick=f};
    on('#xback',()=>{resumePlan();render()});
    on('#xskip',()=>{const why=prompt('Почему пропускаем сегодня? (устал, дела, болею)','устал');if(why===null)return;pausePlan(1,why);render();toast('Урок перенесён на завтра')});
    on('#xrest',()=>{const n=+prompt('На сколько дней отпуск?','3');if(!(n>0))return;pausePlan(n,prompt('Причина','отпуск')||'отпуск');render()});
    on('#xfile',()=>planFile(p));
    on('#xdel',()=>{if(!confirm(`Удалить «${p.title}» со всеми материалами? Вернуть будет нельзя.`))return;S.plans.shift();planDay=null;save();render()});
    on('#xsave',()=>{const weeks=Math.min(104,Math.max(1,+$('#xlen').value|0));
      const next=makePlan({days:weeks*7,from:p.from,band:p.band,minutes:+$('#xmin').value});
      next.list.forEach((x,i)=>{if(p.list[i]?.done.all)next.list[i]=p.list[i]});Object.assign(next,{id:p.id,d:p.d,pauses:p.pauses,reports:p.reports,weeks:p.weeks});
      S.plans=S.plans.filter(q=>q===next||q!==p);planDay=null;save();render();toast('План изменён')});
    $$('[data-use]',root).forEach(b=>b.onclick=()=>{S.plans.unshift(...S.plans.splice(+b.dataset.use,1));planDay=null;save();render()});
    on('#xweek',async e=>{const b=$('#xweek');b.disabled=true;b.textContent='Ищу и проверяю, это до минуты…';
      try{await buildWeek(p,w);render()}catch(err){toast(err.message);b.disabled=false;b.textContent='Попробовать ещё раз'}});
    on('#xall',async()=>{const b=$('#xall'),todo=[...Array(total).keys()].filter(k=>!p.weeks?.[k]);b.disabled=true;
      let n=0;try{for(const k of todo){b.textContent=`Собираю неделю ${k+1} из ${total}…`;await buildWeek(p,k);n++}toast('Готово: все недели собраны')}
      catch(err){toast(`Собрано ещё ${n}. Дальше не вышло: ${err.message}. Нажми позже, продолжу с этого места.`)}
      if(location.hash==='#plan')render()});
    on('#xtest',()=>quizUI($('#xq'),m.test,'План, материалы недели '+(w+1)));
  }};
};

/* то же самое словами в чате */
const streamPlanBase=aiStream;
aiStream=async function(parts,system,history,onText){
  const ask=parts.map(p=>p.text||'').join(' ').toLowerCase(),p=planNow();
  if(p&&!/план на|состав/.test(ask)){
    const days=ask.match(/отпуск\D{0,15}(\d+)/),skip=/(отмени|пропуст|перенес)\S*.{0,20}(урок|сегодня|занят)/.test(ask)||/я устал.{0,30}(урок|сегодня|не буду|отдых)/.test(ask);
    if(days&&pausePlan(+days[1],'отпуск'))system+=`\nThe app has just paused the study plan for ${+days[1]} days. Confirm it warmly in one or two sentences.`;
    else if(skip&&pausePlan(1,'устал'))system+=`\nThe app has just moved today's lesson to tomorrow. Confirm it warmly, no guilt.`;
    else if(/удали\S* план/.test(ask))system+=`\nYou cannot delete it from chat: tell the student to press «Удалить план» in section «Мой план».`;
    const r=resting(p);if(r)system+=`\nThe student is resting from the plan (${r.why}). Do not push lessons unless asked.`;
  }
  const before=S.plans[0];
  const all=await streamPlanBase(parts,system,history,onText);
  if(S.plans[0]!==before&&S.key)buildWeek(S.plans[0],0).then(()=>toast('Материалы первой недели готовы: «Мой план»')).catch(e=>toast(e.message));
  return all;
};
