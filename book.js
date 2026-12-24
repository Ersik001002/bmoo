/* ---------- «Моя книга»: свой PDF остаётся на этом устройстве и открывается без повторного выбора ---------- */
(()=>{
  const shelf=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle('books',{create:true});
  const list=async()=>{const out=[];for await(const h of (await shelf()).values())out.push(h);return out};
  const before=V.materials;
  V.materials=()=>{const v=before();return{
    html:v.html.replace('<h2>Учебники</h2>','<h2>Моя книга</h2><p>Выбери свой PDF один раз: он сохранится в приложении на этом устройстве и никуда не отправится.</p><div id="mybooks" class="mt"></div><input type="file" id="bookadd" accept="application/pdf" class="mt"><div id="bookview"></div><h2>Учебники</h2>'),
    init(root){v.init?.(root);
      let url='';
      const show=async()=>{const box=$('#mybooks');if(!box)return;
        let items;try{items=await list()}catch(e){box.innerHTML='<p class="mute small">Этот браузер не умеет сохранять файлы.</p>';return}
        box.innerHTML='';
        items.forEach(h=>{const row=document.createElement('div');row.className='row';
          const open=document.createElement('button');open.type='button';open.className='go';open.textContent='Открыть: '+h.name;
          const del=document.createElement('button');del.type='button';del.textContent='Убрать';
          open.onclick=async()=>{if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(new Blob([await h.getFile()],{type:'application/pdf'}));
            $('#bookview').innerHTML=`<p class="mt"><a href="${url}" target="_blank">Открыть на весь экран</a></p><iframe src="${url}" title="Моя книга" style="width:100%;height:75vh;border:0;margin-top:8px"></iframe>`};
          del.onclick=async()=>{if(!confirm('Убрать «'+h.name+'» из приложения? Исходный файл на устройстве останется.'))return;await (await shelf()).removeEntry(h.name);$('#bookview').innerHTML='';show()};
          row.append(open,del);box.append(row)})};
      $('#bookadd').onchange=async e=>{const f=e.target.files[0];if(!f)return;
        try{navigator.storage.persist?.();const w=await (await (await shelf()).getFileHandle(f.name,{create:true})).createWritable();await f.stream().pipeTo(w);toast('Книга сохранена в приложении');show()}
        catch(x){toast('Не получилось сохранить: возможно, мало места')}};
      show()}}};
})();
