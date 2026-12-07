// Газовые СИ: стадии и фото. Отдельная страница, существующие экраны не изменяются.
(function(){
'use strict';
var SCRIPT_URL='https://script.google.com/macros/s/AKfycbwUwzsr0HFAtYLaHKHJ0dbS0J-iqWVQRBMzpmoPnDzEJkzb3r60lXi42vtDuxMJLgqI/exec';
var NEXT={'Принят':['Поверен — Годен','Поверен — Не годен'],'Поверен — Годен':['На выдаче'],'Поверен — Не годен':['На выдаче'],'На выдаче':['Выдан']};
var LABEL={'Поверен — Годен':'Поверен — Годен','Поверен — Не годен':'Поверен — Не годен','На выдаче':'Документы готовы → На выдаче','Выдан':'Выдан клиенту'};
var FILTERS=[['active','Активные'],['Принят','Принят'],['Поверен','Поверен'],['На выдаче','На выдаче'],['Выдан','Выдан'],['all','Все']];
var KINDS=[['meter','Счётчик'],['result','Результат']];
var S={devices:[],q:'',filter:'active',selected:new Set(),busy:false,message:'',kind:'',loading:false,resizer:null,fatal:''};
function $(id){return document.getElementById(id);}
function el(tag,text,cls){var n=document.createElement(tag);if(text!=null)n.textContent=String(text);if(cls)n.className=cls;return n;}
function button(text,fn,cls){var b=el('button',text,cls||'');b.type='button';b.onclick=fn;b.disabled=S.busy;return b;}
function norm(v){return String(v==null?'':v).toLocaleLowerCase('ru').replace(/\s+/g,' ').trim();}
function session(){try{var s=JSON.parse(localStorage.getItem('priemkaSession')||'{}');if(s&&s.user&&s.expires&&new Date(s.expires)>new Date())return s;}catch(e){}return null;}
function stageGroup(stage){if(stage==='Принят'||stage==='На выдаче'||stage==='Выдан')return stage;if(String(stage).indexOf('Поверен')===0)return 'Поверен';return 'Прочее';}
function stageClass(stage){if(stage==='Поверен — Годен')return 'stage-ok';if(stage==='Поверен — Не годен')return 'stage-bad';if(stage==='На выдаче'||stage==='Выдан')return 'stage-ready';if(stage==='Принят')return '';return 'stage-side';}
function hasBothPhotos(d){return !!(d.photos&&d.photos.meter&&d.photos.result);}
function actionsFor(d){
 var next=NEXT[d.stage]||[];
 return next.map(function(to){var needPhotos=to.indexOf('Поверен')===0,ok=!needPhotos||hasBothPhotos(d);return {to:to,label:LABEL[to]||to,enabled:ok,reason:ok?'':'Нужны оба фото: счётчик и результат'};});
}
function bulkActions(list){
 if(!list.length)return [];var stage=list[0].stage;if(list.some(function(d){return d.stage!==stage;}))return [];
 return actionsFor(list[0]).map(function(a){var ok=list.every(function(d){var m=actionsFor(d).find(function(x){return x.to===a.to;});return m&&m.enabled;});return {to:a.to,label:a.label+' ('+list.length+')',enabled:ok,reason:ok?'':'Не у всех выбранных есть оба фото'};});
}
function canPhoto(d){return d.stage!=='Выдан';}
function matches(d){
 var g=stageGroup(d.stage);
 if(S.filter==='active'&&d.stage==='Выдан')return false;
 if(['Принят','Поверен','На выдаче','Выдан'].indexOf(S.filter)>=0&&g!==S.filter)return false;
 var q=norm(S.q);if(!q)return true;
 return norm([d.company,d.owner,d.name,d.type,d.serial,d.actNumber,d.address].join(' ')).indexOf(q)>=0;
}
function fmt(at){var t=new Date(at);return isNaN(t.getTime())?'':t.toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});}
function say(text,kind){S.message=text||'';S.kind=kind||'';var m=$('msg');if(m){m.textContent=S.message;m.className='msg '+S.kind;}}
async function request(url,options,timeout){var c=new AbortController(),timer=setTimeout(function(){c.abort();},timeout||45000);try{options=Object.assign({cache:'no-store',signal:c.signal},options||{});var r=await fetch(url,options);if(!r.ok)throw new Error('HTTP '+r.status);var data;try{data=await r.json();}catch(e){throw new Error('Сервер вернул не JSON. Проверьте развёртывание Apps Script.');}if(data.status==='error')throw new Error(data.message||'Ошибка сервера');return data;}catch(e){if(e.name==='AbortError')throw new Error('Сервер не ответил вовремя. Проверьте результат в списке перед повтором.');throw e;}finally{clearTimeout(timer);}}
function getUrl(params){var u=new URL(SCRIPT_URL);u.searchParams.set('section','gas');Object.keys(params).forEach(function(k){u.searchParams.set(k,params[k]);});return u.href;}
async function post(payload,timeout){return request(SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(Object.assign({section:'gas'},payload))},timeout);}
async function checkServer(){var u=new URL(SCRIPT_URL);u.searchParams.set('action','saveGuard_info');var v=await request(u.href);if(v.saveGuardVersion!==1||!Array.isArray(v.features)||v.features.indexOf('stages')<0||v.features.indexOf('photos')<0)throw new Error('На сервере нет версии со стадиями и фото. Опубликуйте новый Code.gs в действующем развёртывании.');}
async function load(){
 S.loading=true;draw();
 try{await checkServer();var d=await request(getUrl({action:'gas_getDevices'}));if(d.section!=='gas'||!Array.isArray(d.devices))throw new Error('Газовый журнал не получен.');S.devices=d.devices;S.fatal='';
  var rows=new Set(d.devices.map(function(x){return x.row;}));Array.from(S.selected).forEach(function(r){if(!rows.has(r))S.selected.delete(r);});
 }catch(e){S.fatal=e.message;}
 finally{S.loading=false;draw();}
}
function selectedDevices(){return S.devices.filter(function(d){return S.selected.has(d.row);});}
function expectedMap(list){var m={};list.forEach(function(d){m[d.row]=d.stage;});return m;}
async function doStage(list,to){
 if(S.busy||!list.length)return;var s=session();if(!s){say('Сессия истекла. Войдите в приложение.','error');return;}
 var reason='';
 if(to==='Поверен — Не годен'){reason=window.prompt('Причина непригодности (обязательно):');if(reason==null)return;reason=reason.trim();if(!reason){say('Причина обязательна для стадии «Не годен».','error');return;}}
 var names=list.slice(0,5).map(function(d){return d.name+' '+d.serial;}).join(', ')+(list.length>5?' и ещё '+(list.length-5):'');
 if(!window.confirm('Перевести в «'+to+'»: '+list.length+' прибор(ов)?\n'+names))return;
 S.busy=true;say('Сохраняю стадию…','');draw();
 try{await post({action:'gas_setStage',rows:list.map(function(d){return d.row;}),stage:to,expected:expectedMap(list),reason:reason,employee:s.user});S.selected.clear();say('Готово: «'+to+'» — '+list.length+'.','success');}
 catch(e){say(e.message,'error');}
 finally{S.busy=false;await load();}
}
function blobToBase64(blob){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){var v=String(r.result);res(v.slice(v.indexOf(',')+1));};r.onerror=function(){rej(new Error('Не удалось прочитать фото.'));};r.readAsDataURL(blob);});}
async function resizeImage(file){
 var url=URL.createObjectURL(file);
 try{
  var img=await new Promise(function(res,rej){var i=new Image();i.onload=function(){res(i);};i.onerror=function(){rej(new Error('Не удалось открыть снимок. Сделайте фото в формате JPEG.'));};i.src=url;});
  var w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)throw new Error('Пустое изображение.');
  var scale=Math.min(1,1600/Math.max(w,h)),canvas=document.createElement('canvas');canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  var q=0.82,blob=null;for(var i=0;i<5;i++){blob=await new Promise(function(r){canvas.toBlob(r,'image/jpeg',q);});if(!blob)throw new Error('Не удалось подготовить фото.');if(blob.size<=1800000)break;q-=0.12;}
  if(blob.size>2400000)throw new Error('Фото слишком большое даже после сжатия.');
  return {data:await blobToBase64(blob),mime:'image/jpeg'};
 }finally{URL.revokeObjectURL(url);}
}
async function uploadPhoto(d,kind,file){
 if(S.busy)return;var s=session();if(!s){say('Сессия истекла. Войдите в приложение.','error');return;}
 if(!file||!/^image\//.test(file.type||'image/jpeg')){say('Выберите изображение.','error');return;}
 if(!canPhoto(d)){say('Прибор выдан: фото не изменяются.','error');return;}
 S.busy=true;say('Подготовка и отправка фото…','');draw();
 try{var img=await (S.resizer||resizeImage)(file);var r=await post({action:'gas_uploadPhoto',row:d.row,kind:kind,mime:img.mime,data:img.data,employee:s.user},90000);say(r.duplicate?'Это фото уже загружено.':'Фото сохранено.','success');}
 catch(e){say(e.message,'error');}
 finally{S.busy=false;await load();}
}
async function viewPhoto(d,kind){
 if(S.busy)return;S.busy=true;say('Загружаю фото…','');draw();
 try{var p=await request(getUrl({action:'gas_getPhoto',row:String(d.row),kind:kind}),{},60000);if(p.mime!=='image/jpeg'||!p.data)throw new Error('Фото недоступно.');
  var overlay=el('div',null,'overlay'),img=el('img');img.src='data:'+p.mime+';base64,'+p.data;img.alt=(kind==='meter'?'Счётчик':'Результат')+' '+d.serial;
  var close=el('button','Закрыть','primary');close.type='button';close.onclick=function(){overlay.remove();};
  overlay.append(img,el('p',(kind==='meter'?'Счётчик':'Результат')+' · '+d.name+' '+d.serial+' · '+fmt(p.at)+(p.by?' · '+p.by:'')),close);document.body.appendChild(overlay);say('','');}
 catch(e){say(e.message,'error');}
 finally{S.busy=false;draw();}
}
function slot(d,kind,title){
 var box=el('div',null,'slot'),info=d.photos&&d.photos[kind];box.appendChild(el('strong',title));
 box.appendChild(el('span',info?'✓ '+fmt(info.at)+(info.by?' · '+info.by:''):'Фото нет',info?'has':'none'));
 var row=el('div',null,'row');
 if(canPhoto(d)){
  [['📷 Камера',true],['🖼 Галерея',false]].forEach(function(p){var input=el('input');input.type='file';input.accept='image/*';if(p[1])input.setAttribute('capture','environment');input.style.display='none';input.onchange=function(){var f=input.files&&input.files[0];input.value='';if(f)void uploadPhoto(d,kind,f);};var b=button(info&&p[1]?'📷 Заменить':p[0],function(){input.click();});row.append(input,b);});
 }
 if(info)row.appendChild(button('👁 Показать',function(){void viewPhoto(d,kind);}));
 box.appendChild(row);return box;
}
function card(d){
 var acts=actionsFor(d),art=el('article',null,'card'),pick=el('label',null,'pick'),box=el('input');box.type='checkbox';box.checked=S.selected.has(d.row);box.disabled=S.busy||!acts.length;box.setAttribute('aria-label','Выбрать '+d.name+' '+d.serial);
 box.onchange=function(){if(box.checked)S.selected.add(d.row);else S.selected.delete(d.row);draw();};pick.appendChild(box);
 var main=el('div');main.appendChild(el('h3',(d.name||'')+' · '+d.serial));main.appendChild(el('span',d.stage,'badge '+stageClass(d.stage)));
 main.appendChild(el('p',d.type+' · акт '+d.actNumber,'meta'));if(d.owner)main.appendChild(el('p','Собственник: '+d.owner,'meta'));if(d.address)main.appendChild(el('p','Адрес: '+d.address,'meta'));
 if(d.stage==='Принят'&&d.status!=='В работе')main.appendChild(el('p','Статус: '+d.status,'meta'));
 art.append(pick,main);
 var photos=el('div',null,'photos');KINDS.forEach(function(k){photos.appendChild(slot(d,k[0],k[1]));});art.appendChild(photos);
 var actions=el('div',null,'actions');
 acts.forEach(function(a){var b=button(a.label,function(){void doStage([d],a.to);},a.to==='Выдан'||a.to==='На выдаче'?'primary':'');b.disabled=S.busy||!a.enabled;if(!a.enabled)b.title=a.reason;actions.appendChild(b);});
 var blocked=acts.find(function(a){return !a.enabled;});if(blocked)actions.appendChild(el('p',blocked.reason,'hint'));
 if(['Ремонт','Калибровка','Настройка','Брак'].indexOf(d.stage)>=0)actions.appendChild(el('p','Статус «'+d.stage+'» меняется в разделе «Управление газовыми СИ».','hint'));
 if(actions.children.length)art.appendChild(actions);return art;
}
function draw(){
 var app=$('app');if(!app)return;app.replaceChildren();
 var top=el('div',null,'bar'),back=el('a','← В приложение');back.href='index.html';top.append(back,button('Обновить',function(){void load();}));
 app.append(top,el('h1','Газовые СИ: стадии и фото'));
 var m=el('p',S.message,'msg '+S.kind);m.id='msg';m.setAttribute('role','status');m.setAttribute('aria-live','polite');app.appendChild(m);
 if(!session()){app.appendChild(el('p','Войдите в основное приложение, затем откройте эту страницу снова.'));return;}
 if(S.fatal){app.appendChild(el('p',S.fatal,'msg error'));return;}
 if(S.loading&&!S.devices.length){app.appendChild(el('p','Загрузка…'));return;}
 var counts={};FILTERS.forEach(function(f){counts[f[0]]=0;});S.devices.forEach(function(d){counts.all++;if(d.stage!=='Выдан')counts.active++;var g=stageGroup(d.stage);if(counts[g]!=null)counts[g]++;});
 var chips=el('div',null,'bar chips');FILTERS.forEach(function(f){var b=button(f[1]+' '+counts[f[0]],function(){S.filter=f[0];S.selected.clear();draw();},S.filter===f[0]?'on':'');chips.appendChild(b);});app.appendChild(chips);
 var search=el('input');search.type='search';search.placeholder='Заводской номер, модель, акт, клиент, собственник';search.value=S.q;search.setAttribute('aria-label','Поиск');search.oninput=function(){S.q=search.value;S.selected.clear();clearTimeout(S.t);S.t=setTimeout(draw,250);};app.appendChild(search);
 var list=S.devices.filter(matches),groups=new Map();list.forEach(function(d){var key=d.actNumber||'Без номера';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(d);});
 if(!list.length)app.appendChild(el('p','Нет приборов по выбранным условиям.'));
 groups.forEach(function(items,key){var h=el('h2',key+' · '+(items[0].company||'Без клиента')+' · '+items.length+' шт.');app.appendChild(h);items.forEach(function(d){app.appendChild(card(d));});});
 var chosen=selectedDevices();
 if(chosen.length){var bar=el('div',null,'sticky');bar.appendChild(el('span','Выбрано: '+chosen.length));var acts=bulkActions(chosen);if(!acts.length)bar.appendChild(el('span','Выберите приборы с одной стадией','hint'));acts.forEach(function(a){var b=button(a.label,function(){void doStage(chosen,a.to);},'primary');b.disabled=S.busy||!a.enabled;if(!a.enabled)b.title=a.reason;bar.appendChild(b);});bar.appendChild(button('Снять выбор',function(){S.selected.clear();draw();}));app.appendChild(bar);}
}
function init(){draw();if(session())void load();}
window.__gasWorkflow={S:S,actionsFor:actionsFor,bulkActions:bulkActions,stageGroup:stageGroup,matches:matches,canPhoto:canPhoto,load:load,doStage:doStage,uploadPhoto:uploadPhoto,viewPhoto:viewPhoto,draw:draw,init:init,setResizer:function(f){S.resizer=f;}};
if(!window.__gasWorkflowManual){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();}
})();
