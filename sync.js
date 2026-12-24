/* ---------- вход через Google и прогресс в облаке (Firebase) ----------
   Сохраняется всё из памяти приложения: уроки, слова, часы, тесты, место в каждом видео и фильме.
   Не сохраняются: ключ ИИ, сами файлы фильмов и кэш переводов. */
(()=>{
const SDK='https://www.gstatic.com/firebasejs/10.14.1/firebase-';
const mine=k=>k==='eng1'||k==='kor1'||(k.startsWith('bmoo_')&&k!=='bmoo_trmem'&&!k.startsWith('bmoo_cloud'));
const MAIN=['eng1','kor1'];
let cloud=window.BMO_CLOUD_MOCK||null,user=null,note='',busy=false,sent='';

/* всё, что надо сохранить, без ключа ИИ */
function collect(){
  const out={};
  for(const k of Object.keys(localStorage).filter(mine).sort()){let v=localStorage.getItem(k);
    if(MAIN.includes(k))try{const o=JSON.parse(v);delete o.key;v=JSON.stringify(o)}catch(e){}
    out[k]=v}
  return JSON.stringify(out)}
/* есть ли на этом устройстве настоящие занятия */
const hasProgress=()=>MAIN.some(k=>{try{const o=JSON.parse(localStorage.getItem(k))||{};return['days','videos','lessons','srs','rev','scores','my'].some(f=>Object.keys(o[f]||{}).length)}catch(e){return false}});
function apply(json){
  const data=JSON.parse(json),set=Storage.prototype.setItem;
  for(const[k,v]of Object.entries(data)){if(!mine(k))continue;let val=v;
    if(MAIN.includes(k))try{const o=JSON.parse(v),key=(JSON.parse(localStorage.getItem(k))||{}).key;if(key)o.key=key;val=JSON.stringify(o)}catch(e){}
    set.call(localStorage,k,val)}
  Storage.prototype.setItem=function(){}; // чтобы страница перед перезагрузкой не записала старое поверх
  (window.BMO_RELOAD||(()=>location.reload()))()}
const mark=(at,data)=>{sent=data;localStorage.setItem('bmoo_cloud',JSON.stringify({uid:user.uid,at}))};
const last=()=>{try{return JSON.parse(localStorage.getItem('bmoo_cloud'))||{}}catch(e){return{}}};
const status=t=>{note=t;const el=$('#cstat');if(el)el.textContent=t};

async function upload(){
  if(!user||busy)return;const data=collect();if(data===sent)return;
  busy=true;try{const at=Date.now();await cloud.save(data,at);mark(at,data);status('Сохранено в облако')}
  catch(e){status('Не получилось сохранить, попробую позже')}busy=false}
/* после входа: взять из облака или отправить своё */
async function start(){
  status('Проверяю облако...');
  let got;try{got=await cloud.load()}catch(e){return status('Облако сейчас недоступно, прогресс пока только на этом устройстве')}
  const was=last(),same=was.uid===user.uid;
  if(!got)return upload();
  if(got.data===collect()){mark(got.at,got.data);return status('Всё сохранено')}
  if(same&&got.at<=was.at)return upload();
  if(!hasProgress()){mark(got.at,got.data);return apply(got.data)}
  const take=(window.BMO_CONFIRM||confirm)('В твоём аккаунте уже есть сохранённый прогресс. Загрузить его на это устройство?\n\n«Отмена» оставит то, что на устройстве, и заменит им прогресс в аккаунте.');
  if(take){mark(got.at,got.data);return apply(got.data)}
  return upload()}
/* при первом открытии предлагаем войти; «Позже» больше не спрашивает */
function welcome(){
  if($('#welcome')||localStorage.getItem('bmoo_cloud_later')||location.hostname==='127.0.0.1')return;
  const d=document.createElement('div');d.id='welcome';
  d.innerHTML='<div class="wbox" role="dialog" aria-modal="true" aria-label="Вход"><h2>Сохранить прогресс?</h2><p>Войди через Google, и уроки, слова, часы и место в видео не пропадут после очистки или смены телефона.</p><button type="button" class="go big">Войти через Google</button><button type="button" class="later">Позже</button><p class="small"><b>Без входа прогресс не сохраняется в облаке:</b> он останется только на этом устройстве и пропадёт, если очистить данные, сбросить или сменить телефон. Войти можно позже в «Настройках».</p><p class="small mute">При входе прогресс хранится в облаке, его может видеть владелец приложения. Ключ ИИ и фильмы не отправляются.</p></div>';
  d.querySelector('.go').onclick=()=>cloud.login().catch(e=>toast('Войти не получилось: '+(e.code||e.message)));
  d.querySelector('.later').onclick=()=>{localStorage.setItem('bmoo_cloud_later','1');d.remove()};
  document.body.append(d)}
function signed(u){user=u;sent='';if(u){$('#welcome')?.remove();start()}else{status('');welcome()}if(location.hash==='#settings')render()}

async function connect(){
  if(cloud)return cloud.watch(signed);
  const cfg=window.BMO_FIREBASE;if(!cfg?.apiKey)return;
  const[{initializeApp},A,F]=await Promise.all([import(SDK+'app.js'),import(SDK+'auth.js'),import(SDK+'firestore.js')]);
  const app=initializeApp(cfg),auth=A.getAuth(app),db=F.getFirestore(app);
  const ref=id=>F.doc(db,'users',user.uid,'progress',id);
  cloud={watch:f=>A.onAuthStateChanged(auth,f),
    login:()=>A.signInWithPopup(auth,new A.GoogleAuthProvider()),logout:()=>A.signOut(auth),
    // документ в Firestore не больше 1 МБ, поэтому прогресс лежит кусками
    async save(data,at){const n=Math.ceil(data.length/300000)||1,batch=F.writeBatch(db);
      for(let i=0;i<n;i++)batch.set(ref('p'+i),{data:data.slice(i*300000,(i+1)*300000)});
      batch.set(ref('head'),{n,at});await batch.commit()},
    async remove(){const h=await F.getDocFromServer(ref('head')),batch=F.writeBatch(db);for(let i=0;i<(h.exists()?h.data().n:0);i++)batch.delete(ref('p'+i));batch.delete(ref('head'));await batch.commit()},
    async load(){const head=await F.getDocFromServer(ref('head'));if(!head.exists())return null;const{n,at}=head.data();
      const parts=await Promise.all([...Array(n)].map((_,i)=>F.getDocFromServer(ref('p'+i))));return{at,data:parts.map(p=>p.data().data).join('')}}};
  cloud.watch(signed)}

const card=()=>!window.BMO_FIREBASE?.apiKey&&!window.BMO_CLOUD_MOCK?'':location.hostname==='127.0.0.1'&&!window.BMO_CLOUD_MOCK?`<h2>Мой аккаунт</h2><div class="box"><p>На этом адресе Google не разрешает вход. 1) Нажми ниже «Скачать копию прогресса». 2) Открой <a href="http://localhost:${location.port}/#settings">BMO для входа</a>, загрузи там копию и войди через Google. Ключ ИИ вставь заново.</p></div>`:`<h2>Мой аккаунт</h2><div class="box">${user
  ?`<b translate="no">${esc(user.email||user.displayName||'')}</b><p class="small mute" id="cstat">${esc(note)}</p><div class="row"><button id="cnow" class="go">Сохранить сейчас</button><button id="cout">Выйти</button><button id="cdel">Удалить мои данные из облака</button></div>`
  :`<p>Войди, и прогресс не пропадёт после очистки, сброса или смены телефона.</p><button id="cin" class="go">Войти через Google</button><p class="small mute mt">В облаке хранятся уроки, слова, часы занятий, тесты и место в видео. Их может увидеть владелец приложения в базе данных. Ключ ИИ и файлы фильмов не отправляются.</p>`}</div>`;
const settings=V.settings;
V.settings=()=>{const v=settings();return{html:v.html.replace(/(<h1[^>]*>.*?<\/h1>)/,'$1'+card()),
  init(r){v.init?.(r);
    if($('#cin'))$('#cin').onclick=()=>cloud?cloud.login().catch(e=>toast('Войти не получилось: '+(e.code||e.message))):toast('Нужен интернет');
    if($('#cout'))$('#cout').onclick=async()=>{await upload();await cloud.logout()};
    if($('#cdel'))$('#cdel').onclick=async()=>{if(!confirm('Удалить сохранённый прогресс из облака? На этом устройстве он останется.'))return;
      try{await cloud.remove();localStorage.removeItem('bmoo_cloud');await cloud.logout();toast('Данные из облака удалены')}catch(e){toast('Не получилось удалить, попробуй позже')}};
    if($('#cnow'))$('#cnow').onclick=()=>{sent='';upload()}}}};

setInterval(upload,20000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')upload()});
addEventListener('online',()=>{if(!cloud)connect().catch(()=>{})});
connect().catch(()=>{});
})();
