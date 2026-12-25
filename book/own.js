/* свои книги: Word, HTML и текст читаются так же, как учебник. Файлы лежат только на этом устройстве */
'use strict';
let MAIN=null;
const shelf=mode=>new Promise((ok,no)=>{const q=indexedDB.open('mybooks',1);q.onupgradeneeded=()=>q.result.createObjectStore('b',{keyPath:'id'});
  q.onsuccess=()=>ok(q.result.transaction('b',mode).objectStore('b'));q.onerror=()=>no(q.error)});
const ask=async(mode,fn)=>{const s=await shelf(mode);return new Promise((ok,no)=>{const r=fn(s);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})};

/* из чужого файла берём только текст и картинки внутри него: ни скриптов, ни стилей, ни ссылок наружу */
const KEEP=new Set('H1 H2 H3 H4 P BR UL OL LI B STRONG I EM U BLOCKQUOTE TABLE TBODY THEAD TR TD TH PRE SUP SUB DIV'.split(' '));
const DROP=new Set('SCRIPT STYLE IFRAME OBJECT EMBED NOSCRIPT TEMPLATE SVG MATH FORM INPUT BUTTON SELECT TEXTAREA LINK META HEAD TITLE'.split(' '));
function clean(node,out){
  for(const n of node.childNodes){
    if(n.nodeType===3){out.append(document.createTextNode(n.textContent));continue}
    if(n.nodeType!==1||DROP.has(n.tagName.toUpperCase()))continue;
    if(n.tagName==='IMG'){const src=n.getAttribute('src')||'';if(/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(src)){const i=document.createElement('img');i.src=src;i.alt='';out.append(i)}continue}
    if(KEEP.has(n.tagName)){const e=document.createElement(n.tagName);clean(n,e);out.append(e)}else clean(n,out);
  }
}
const decode=buf=>{try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){return new TextDecoder('windows-1251').decode(buf)}};
const fromText=t=>t.split(/\n\s*\n|\r\n\s*\r\n/).map(p=>p.trim()).filter(Boolean).map(p=>`<p>${esc(p).replace(/\r?\n/g,'<br>')}</p>`).join('');

/* .docx это zip: достаём из него основной текст */
async function unzip(buf,name){
  const v=new DataView(buf);let end=buf.byteLength-22;while(end>=0&&v.getUint32(end,true)!==0x06054b50)end--;
  if(end<0)throw Error('Это не похоже на файл Word');
  let p=v.getUint32(end+16,true);
  for(let k=v.getUint16(end+10,true);k>0;k--){
    const method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),full=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),skip=v.getUint16(p+30,true)+v.getUint16(p+32,true),at0=v.getUint32(p+42,true);
    if(new TextDecoder().decode(new Uint8Array(buf,p+46,nl))===name){
      if(full>30e6)throw Error('Документ слишком большой');
      const start=at0+30+v.getUint16(at0+26,true)+v.getUint16(at0+28,true),data=new Uint8Array(buf,start,size);
      return new Response(method?new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')):data).text();
    }
    p+=46+nl+skip;
  }
  throw Error('В документе нет текста');
}
async function fromDocx(buf){
  const x=new DOMParser().parseFromString(await unzip(buf,'word/document.xml'),'application/xml'),W=(e,t)=>[...e.getElementsByTagName('w:'+t)];
  return W(x,'p').map(p=>{
    const style=W(p,'pStyle')[0]?.getAttribute('w:val')||'',head=/^(Title|Heading ?1|1)$/i.test(style)?'h2':/^(Heading ?\d|[2-4])$/i.test(style)?'h3':'p';
    const text=W(p,'r').map(r=>{let t=[...r.children].map(c=>c.tagName==='w:t'?esc(c.textContent):c.tagName==='w:br'?'<br>':c.tagName==='w:tab'?' ':'').join('');
      if(!t)return'';const pr=W(r,'rPr')[0];if(pr&&W(pr,'b').length)t=`<b>${t}</b>`;if(pr&&W(pr,'i').length)t=`<i>${t}</i>`;return t}).join('');
    return text.trim()?`<${head}>${W(p,'numPr').length?'• ':''}${text}</${head}>`:'';
  }).join('');
}

/* режем на части: так листается легко даже большая книга */
function chapters(html){
  const box=document.createElement('div');clean(new DOMParser().parseFromString(html,'text/html').body,box);
  let list=[...box.childNodes];while(list.length===1&&list[0].tagName==='DIV')list=[...list[0].childNodes];
  const out=[];let part=document.createElement('div'),size=0;
  const close=()=>{if(!part.textContent.trim()&&!part.querySelector('img'))return;const h=part.querySelector('h1,h2,h3');
    out.push({type:'own',id:'o'+out.length,level:'',title:(h?.textContent||part.textContent).trim().slice(0,60)||'Часть '+(out.length+1),html:part.innerHTML});part=document.createElement('div');size=0};
  for(const n of list){const len=n.textContent.length;if(size&&(size+len>6000||(/^H[12]$/.test(n.tagName)&&size>1200)))close();part.append(n);size+=len}
  close();return out;
}

async function addBook(file){
  if(file.size>40e6)return alert('Файл больше 40 МБ');
  const name=file.name.replace(/\.[^.]+$/,''),ext=(file.name.split('.').pop()||'').toLowerCase(),id=String(Date.now());
  try{
    if(ext==='pdf')await ask('readwrite',s=>s.put({id,name,kind:'pdf',blob:file}));
    else{
      let html;const buf=await file.arrayBuffer();
      if(ext==='docx')html=await fromDocx(buf);
      else if(ext==='html'||ext==='htm')html=decode(buf);
      else if(ext==='txt'||ext==='md')html=fromText(decode(buf));
      else return alert(ext==='doc'?'Старый формат .doc не читается: сохрани файл в Word как .docx':'Можно добавить PDF, Word (.docx), HTML или текст');
      const parts=chapters(html);if(!parts.length)return alert('В файле не нашлось текста');
      await ask('readwrite',s=>s.put({id,name,kind:'text',parts}));
    }
    myBooks();
  }catch(e){alert(e.name==='QuotaExceededError'?'На устройстве не хватает места':e.message||'Не получилось прочитать файл')}
}

/* PDF: каждая страница рисуется картинкой, чтобы листаться как лист книги; текст кладём рядом для BMO */
let pdfLib=null;
async function pdfParts(book){
  if(!pdfLib){pdfLib=await import('./pdf/pdf.min.js');pdfLib.GlobalWorkerOptions.workerSrc='pdf/pdf.worker.min.js'}
  const doc=await pdfLib.getDocument({data:await book.blob.arrayBuffer()}).promise,ready=new Map(),busy=new Set();
  const draw=async i=>{
    if(i<0||i>=doc.numPages||ready.has(i)||busy.has(i))return;busy.add(i);
    try{const page=await doc.getPage(i+1),one=page.getViewport({scale:1}),wide=Math.min(1600,Math.max(900,innerWidth*(devicePixelRatio||1))),view=page.getViewport({scale:Math.min(wide/one.width,2400/one.height)});
      const canvas=document.createElement('canvas');canvas.width=view.width;canvas.height=view.height;
      await page.render({canvas,viewport:view,background:'#fff'}).promise;
      const text=(await page.getTextContent()).items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('').trim();
      ready.set(i,`<div class="pdfpage"><img src="${canvas.toDataURL('image/jpeg',.86)}" alt="Страница ${i+1}"><p class="pdftext">${esc(text)}</p></div>`);
      for(const k of ready.keys())if(Math.abs(k-i)>6)ready.delete(k);
    }catch(e){ready.set(i,`<p class="sub">Страницу ${i+1} не получилось нарисовать.</p>`)}
    busy.delete(i);
    if(B.order===order&&at===i&&!flip&&m.querySelector('.pdfwait'))render(i);
  };
  const order=Array.from({length:doc.numPages},(_,i)=>({type:'own',pdf:true,id:'p'+i,level:'',title:'Страница '+(i+1),
    get html(){setTimeout(()=>[i,i+1,i-1,i+2].forEach(draw));return ready.get(i)||'<p class="sub pdfwait">Открываю страницу…</p>'}}));
  await draw(0);
  return order;
}
/* обложка своей книги: первая страница PDF или первая картинка из файла, иначе название */
async function coverOf(book){
  if(book.kind!=='pdf'){const t=document.createElement('template');t.innerHTML=book.parts.map(p=>p.html).join('');return t.content.querySelector('img')?.getAttribute('src')||''}
  if(!pdfLib){pdfLib=await import('./pdf/pdf.min.js');pdfLib.GlobalWorkerOptions.workerSrc='pdf/pdf.worker.min.js'}
  const doc=await pdfLib.getDocument({data:await book.blob.arrayBuffer()}).promise,page=await doc.getPage(1),view=page.getViewport({scale:300/page.getViewport({scale:1}).width}),canvas=document.createElement('canvas');
  canvas.width=view.width;canvas.height=view.height;await page.render({canvas,viewport:view,background:'#fff'}).promise;doc.loadingTask.destroy();
  return canvas.toDataURL('image/jpeg',.82);
}
async function showCovers(list,box){
  for(const book of list){
    if(book.cover===undefined){try{book.cover=await coverOf(book);await ask('readwrite',s=>s.put(book))}catch(e){continue}}
    const face=box.querySelector(`[data-open="${book.id}"] .face`);
    if(face&&book.cover){const img=document.createElement('img');img.src=book.cover;img.alt='';face.className='face own';face.replaceChildren(img)}
  }
}
async function openOwn(book){
  $('#index').hidden=true;endFlip();
  let parts=book.parts;
  if(book.kind==='pdf'){try{parts=await pdfParts(book)}catch(e){store('bookOpen',null);return alert(e.name==='PasswordException'?'Этот PDF закрыт паролем':'Не получилось открыть этот PDF')}}
  MAIN=MAIN||B;
  B={own:true,title:book.name,order:parts};posKey='bookPos:'+book.id;store('bookOpen',book.id);
  const pos=load(posKey,null);render(pos?pos.i:-1,pos?pos.p:0);
}
function openMain(){
  $('#index').hidden=true;endFlip();store('bookOpen',null);if(!MAIN)return;
  B=MAIN;MAIN=null;posKey='bookPos';const pos=load(posKey,null);render(pos?pos.i:-1,pos?pos.p:0);
}
async function myBooks(start){
  menu(false);const box=$('#index');box.hidden=false;box.classList.add('site');box.scrollTop=0;
  let list=[];try{list=await ask('readonly',s=>s.getAll())}catch(e){}
  const last=load('bookOpen',null);
  const note=(on,what)=>on?'читал(а) недавно':what,art=MAIN?MAIN.order[0].art.f:B.own?'':B.order[0].art.f;
  box.innerHTML=`<div class="inner shelf">${start===true?'':'<div class="tools"><button type="button" id="iclose">Вернуться к книге</button></div>'}<h2>Выбери книгу</h2>
    <div class="books">
      <div class="bk"><button type="button" id="ownmain"><span class="face">${art?`<img src="img/${art}" alt="">`:''}</span><span class="name">Английский шаг за шагом</span><i>${note(!last,'учебник')}</i></button></div>
      ${list.map(x=>`<div class="bk"><button type="button" data-open="${x.id}"><span class="face plain" aria-hidden="true">${esc(x.name)}</span><span class="name">${esc(x.name)}</span><i>${note(x.id===last,x.kind==='pdf'?'PDF':'своя книга')}</i></button><button type="button" class="del" data-del="${x.id}" aria-label="Удалить ${esc(x.name)}">удалить</button></div>`).join('')}
      <div class="bk"><button type="button" id="ownadd"><span class="face add" aria-hidden="true">+</span><span class="name">Добавить книгу</span><i>PDF, Word, HTML, текст</i></button></div>
    </div><input type="file" id="ownfile" hidden accept=".pdf,.docx,.doc,.html,.htm,.txt,.md">
    <p class="sub">Свои книги хранятся только на этом устройстве.</p></div>`;
  showCovers(list,box);
  if($('#iclose'))$('#iclose').onclick=()=>{box.hidden=true};$('#ownmain').onclick=openMain;
  $('#ownadd').onclick=()=>$('#ownfile').click();$('#ownfile').onchange=e=>{if(e.target.files[0])addBook(e.target.files[0])};
  box.querySelectorAll('[data-open]').forEach(x=>x.onclick=()=>openOwn(list.find(k=>k.id===x.dataset.open)));
  box.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Удалить эту книгу с устройства?'))return;
    await ask('readwrite',s=>s.delete(b.dataset.del));if(load('bookOpen',null)===b.dataset.del)openMain();myBooks()});
}
$('#own').onclick=myBooks;
/* при каждом открытии человек сам выбирает, что читать, даже если книга одна */
window.afterBook=()=>myBooks(true);
if(B)window.afterBook();
/* шрифт сайта подгружаем после всего: на слабой связи книга открывается без него */
document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Unbounded:wght@700;900&family=Manrope:wght@400;500;700&display=swap'}));
