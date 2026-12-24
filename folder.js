/* ---------- «Моя папка»: всё, что BMO составил по просьбе ученика ---------- */
S.folder=S.folder||[];
const KINDS={test:'Тесты',story:'Рассказы',essay:'Эссе',explain:'Объяснения',words:'Слова',notes:'Конспекты и файлы'};
function materialKind(text){
  const t=String(text).toLowerCase();
  if(!/(состав|собер|собрать|сделай|напиши|придумай|подготовь|создай|make|write|create)/.test(t)||/план/.test(t))return null;
  return /тест|quiz|test/.test(t)?'test':/эссе|essay/.test(t)?'essay':/рассказ|историю|сказк|story|текст для чтения/.test(t)?'story':
    /объяснени|объясни|разбор/.test(t)?'explain':/слова|список слов|words/.test(t)?'words':/конспект|файл|материал|шпаргалк|раздел|урок/.test(t)?'notes':null;
}
function keepMaterial(kind,ask,body,quiz){
  S.folder.unshift({id:Date.now(),kind,title:String(ask).replace(/\s+/g,' ').trim().slice(0,70),d:dstr(),body:String(body).slice(0,12000),...(quiz?{quiz}:{})});
  S.folder=S.folder.slice(0,80);save();
}
const STYLE='\nСразу к делу: первое предложение уже ответ, без приветствий, похвалы и вступлений. Если просят что-то составить, составляй, а не предлагай. Просят говорить обычными словами, говори просто. Песни и фильмы разбирай по смыслу, сленгу и грамматике, из текста песни цитируй только несколько слов.';
const streamFolderBase=aiStream;
aiStream=async function(parts,system,history,onText){
  const ask=parts.map(p=>p.text||'').join(' '),kind=materialKind(ask);
  system+=STYLE;
  if(!kind)return streamFolderBase(parts,system,history,onText);
  const level=`Уровень ученика: ${S.level||'A1'}.`;
  if(kind==='test'){
    onText('Составляю тест…');
    const screen=system.includes('SCREEN:')?'\nМатериал с экрана:\n'+system.split('SCREEN:')[1].slice(0,3000):'';
    const j=await ai([{text:`Составь тест по просьбе ученика: «${ask}». ${level} 10 вопросов, у каждого 3 варианта и один верный; проверь, что верный ответ действительно один. Верни JSON {"test":[{"q":"","o":["","",""],"a":0,"why":"объяснение по-русски"}]}.${screen}`}],{json:true});
    const quiz=(Array.isArray(j?.test)?j.test:[]).slice(0,30).map(q=>({q:String(q.q||'').slice(0,240),o:(Array.isArray(q.o)?q.o:[]).slice(0,4).map(x=>String(x).slice(0,120)),a:q.a|0,why:String(q.why||'').slice(0,240)})).filter(q=>q.o.length>1&&q.a>=0&&q.a<q.o.length);
    if(!quiz.length)throw Error('Тест не получился, попроси ещё раз');
    keepMaterial('test',ask,'',quiz);
    const done=`Тест готов, ${quiz.length} вопросов. Открой раздел «Моя папка».`;onText(done);return done;
  }
  system+=`\nУченик просит материал, он сохранится в «Мою папку». ${level} Напиши его целиком и подробно, правила краткости здесь не действуют. Оформи: заголовки строками с «## », пункты с «- », примеры на английском с переводом, в конце слова для изучения.`;
  const all=await streamFolderBase(parts,system,history,onText),body=all.split('###')[0].replace(/^\s*\[[a-z]*\]\s*/i,'').trim();
  if(body.length>80){keepMaterial(kind,ask,body);toast('Сохранено в «Мою папку»')}
  return all;
};
const docHtml=s=>s.split('\n').map(l=>{const h=l.match(/^#{1,4}\s+(.*)/),li=l.match(/^\s*[-*•]\s+(.*)/),mk=x=>esc(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  return h?`<h3>${mk(h[1])}</h3>`:li?`<li>${mk(li[1])}</li>`:l.trim()?`<p>${mk(l)}</p>`:''}).join('');
const fileText=m=>m.quiz?m.quiz.map((q,i)=>`${i+1}. ${q.q}\n${q.o.map((o,k)=>'   '+'абвг'[k]+') '+o).join('\n')}`).join('\n\n')+'\n\nОтветы: '+m.quiz.map((q,i)=>`${i+1}) ${'абвг'[q.a]}`).join(', '):m.body;
let openDoc=0;
V.folder=()=>{
  const m=S.folder.find(x=>x.id===openDoc);
  if(m)return{html:`<div class="row"><button id="fback">Назад</button><button id="fdown">Скачать файлом</button>${m.quiz?'':'<button id="fsay">Озвучить</button>'}<button id="fdel">Удалить</button></div>
    <h1 class="mt">${esc(m.title)}</h1><p class="mute">${KINDS[m.kind]} · ${esc(m.d)}</p>${m.quiz?'<div id="fq" class="mt"></div>':`<div class="doc box mt">${docHtml(m.body)}</div>`}`,
    init(){$('#fback').onclick=()=>{openDoc=0;render()};
      $('#fdel').onclick=()=>{if(!confirm('Удалить этот материал?'))return;S.folder=S.folder.filter(x=>x!==m);openDoc=0;save();render()};
      $('#fdown').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([m.title+'\n\n'+fileText(m)],{type:'text/plain;charset=utf-8'}));a.download=m.title.replace(/[\\/:*?"<>|]+/g,' ').slice(0,40)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
      if($('#fsay'))$('#fsay').onclick=()=>say(m.body.replace(/[#*]/g,''));
      if(m.quiz)quizUI($('#fq'),m.quiz,m.title)}};
  return{html:`<h1>Моя папка</h1><p class="mute">Всё, что BMO составил по твоей просьбе. Скажи ему, например: «составь тест по сегодняшней теме», «напиши эссе, чтобы я почитал», «собери слова на урок».</p>
    <div class="row mt"><input id="fask" type="text" placeholder="Что составить?" style="flex:1;min-width:200px"><button class="go" id="fmake">Составить</button><button id="fplan">Мой план и материалы недель</button></div>
    ${Object.entries(KINDS).map(([k,n])=>{const l=S.folder.filter(x=>x.kind===k);return l.length?`<h2>${n}</h2><div class="list">${l.map(x=>`<button class="item" data-doc="${x.id}"><span><b>${esc(x.title)}</b><small>${esc(x.d)}</small></span></button>`).join('')}</div>`:''}).join('')||'<p class="mt">Пока пусто.</p>'}`,
  init(root){$('#fplan').onclick=()=>{location.hash='plan'};
    $$('[data-doc]',root).forEach(b=>b.onclick=()=>{openDoc=+b.dataset.doc;render();scrollTo(0,0)});
    $('#fmake').onclick=async()=>{const q=$('#fask').value.trim(),b=$('#fmake');if(!q)return;
      const ask=materialKind(q)?q:'Составь материал: '+q;b.disabled=true;b.textContent='Составляю…';
      try{await aiStream([{text:ask}],'You are BMO, an English teacher. Answer in Russian with English examples.',[],()=>{});openDoc=S.folder[0]?.id||0;render()}
      catch(e){toast(e.message);b.disabled=false;b.textContent='Составить'}}}};
};
GROUPS[0][1].splice(2,0,['folder','book','Моя папка']);
