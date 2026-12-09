// Газовые СИ: приборы, стадии и фото. Встраивается в экран «Газовые СИ» основного приложения.
(function(){
'use strict';
var SCRIPT_URL='https://script.google.com/macros/s/AKfycbwUwzsr0HFAtYLaHKHJ0dbS0J-iqWVQRBMzpmoPnDzEJkzb3r60lXi42vtDuxMJLgqI/exec';
var NEXT={'Принят':['Поверен — Годен','Поверен — Не годен'],'Поверен — Годен':['На выдаче'],'Поверен — Не годен':['На выдаче'],'На выдаче':['Выдан']};
var LABEL={'Поверен — Годен':'Поверен — Годен','Поверен — Не годен':'Поверен — Не годен','На выдаче':'Документы готовы → На выдаче','Выдан':'Выдан клиенту'};
var FILTERS=[['active','Активные'],['Принят','Принят'],['Поверен','Поверен'],['На выдаче','На выдаче'],['Выдан','Выдан'],['all','Все']];
var KINDS=[['meter','Счётчик'],['result','Результат']];
var ADMIN_MS=600000;
var CSS='.gwf{color:inherit}.gwf *{box-sizing:border-box}.gwf button{font:inherit;min-height:44px;padding:8px 14px;border-radius:12px;border:1px solid rgba(148,163,184,.4);background:rgba(148,163,184,.14);color:inherit;cursor:pointer}.gwf button.primary{background:linear-gradient(180deg,#3b82f6,#2563eb);border-color:#2563eb;color:#fff}.gwf button.danger{border-color:#f87171;color:#f87171}.gwf button:disabled{opacity:.45;cursor:not-allowed}'+
'.gwf-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.gwf-chips button{min-height:40px}.gwf-chips button.on{background:#2563eb;color:#fff;border-color:#2563eb}.gwf h2{font-size:20px;margin:6px 0}.gwf h3{font-size:16px;margin:0 0 4px;overflow-wrap:anywhere}.gwf h4{font-size:16px;margin:18px 0 6px}'+
'.gwf input[type=search]{flex:1;min-width:200px;min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid rgba(148,163,184,.4);background:rgba(148,163,184,.1);color:inherit;font:inherit}.gwf-msg{min-height:22px;margin:6px 0;opacity:.8}.gwf-msg.error{color:#f87171;opacity:1}.gwf-msg.success{color:#4ade80;opacity:1}'+
'.gwf-card{display:grid;grid-template-columns:auto 1fr;gap:10px 12px;border:1px solid rgba(148,163,184,.3);background:rgba(148,163,184,.08);border-radius:16px;padding:14px;margin:10px 0}.gwf-pick{grid-row:1/3;padding-top:4px}.gwf-pick input{width:22px;height:22px}.gwf-meta{margin:2px 0;opacity:.75;font-size:14px;overflow-wrap:anywhere}'+
'.gwf-badge{display:inline-block;padding:3px 10px;border-radius:999px;font-size:13px;font-weight:600;border:1px solid rgba(148,163,184,.5)}.gwf-badge+.gwf-badge{margin-left:6px}.gwf-ok{color:#4ade80;border-color:#4ade80}.gwf-bad{color:#f87171;border-color:#f87171}.gwf-ready{color:#60a5fa;border-color:#60a5fa}.gwf-side{color:#fbbf24;border-color:#fbbf24}'+
'.gwf-photos{grid-column:2;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.gwf-slot{border:1px dashed rgba(148,163,184,.5);border-radius:12px;padding:10px}.gwf-slot strong{display:block}.gwf-has{color:#4ade80}.gwf-none{color:#fbbf24}.gwf-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.gwf-slot button{min-height:40px;padding:6px 10px}'+
'.gwf-actions{grid-column:2;display:flex;flex-wrap:wrap;gap:8px}.gwf-hint{font-size:13px;color:#fbbf24;margin:0}.gwf-sticky{position:fixed;left:0;right:0;bottom:0;background:#111a33;color:#fff;border-top:1px solid rgba(148,163,184,.4);padding:10px 14px calc(10px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;z-index:50}.gwf-sticky button{font:inherit;min-height:44px;padding:8px 14px;border-radius:12px;border:1px solid rgba(148,163,184,.5);background:rgba(148,163,184,.18);color:#fff;cursor:pointer}.gwf-sticky button.primary{background:linear-gradient(180deg,#3b82f6,#2563eb);border-color:#2563eb}.gwf-sticky button.danger{border-color:#f87171;color:#f87171}.gwf-sticky button:disabled{opacity:.45}'+
'.gwf-overlay{position:fixed;inset:0;background:rgba(0,0,0,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:100;padding:12px;gap:10px}.gwf-overlay img{max-width:100%;max-height:78vh;border-radius:8px}.gwf-overlay p{color:#fff;margin:0}.gwf-overlay button{font:inherit;min-height:44px;padding:8px 16px;border-radius:12px;border:1px solid #2563eb;background:#2563eb;color:#fff;cursor:pointer}.gwf-overlay button.ghost{background:transparent;border-color:rgba(255,255,255,.5)}'+
'.gwf-dialog{background:#111a33;color:#fff;border:1px solid rgba(148,163,184,.4);border-radius:16px;padding:18px;width:min(420px,100%);display:flex;flex-direction:column;gap:10px}.gwf-dialog h3{margin:0;font-size:18px}.gwf-dialog input{min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid rgba(148,163,184,.5);background:rgba(255,255,255,.08);color:#fff;font:inherit}.gwf-dialog .gwf-row{justify-content:flex-end}';
var S={host:null,devices:[],q:'',filter:'active',selected:new Set(),busy:false,message:'',kind:'',loading:false,resizer:null,fatal:'',t:null,admin:null,serverOk:false,results:null};
function el(tag,text,cls){var n=document.createElement(tag);if(text!=null)n.textContent=String(text);if(cls)n.className=cls;return n;}
function button(text,fn,cls){var b=el('button',text,cls||'');b.type='button';b.onclick=fn;b.disabled=S.busy;return b;}
function norm(v){return String(v==null?'':v).toLocaleLowerCase('ru').replace(/\s+/g,' ').trim();}
function session(){try{var s=JSON.parse(localStorage.getItem('priemkaSession')||'{}');if(s&&s.user&&s.expires&&new Date(s.expires)>new Date())return s;}catch(e){}return null;}
// Видимость кнопок зависит от роли в сессии; право на действие сервер проверяет по логину и паролю администратора.
function isAdmin(){var s=session();return !!s&&String(s.role||'').trim().toLowerCase()==='admin';}
function stageGroup(stage){if(stage==='Принят'||stage==='На выдаче'||stage==='Выдан')return stage;if(String(stage).indexOf('Поверен')===0)return 'Поверен';return 'Прочее';}
function stageClass(stage){if(stage==='Поверен — Годен')return 'gwf-ok';if(stage==='Поверен — Не годен')return 'gwf-bad';if(stage==='На выдаче'||stage==='Выдан')return 'gwf-ready';if(stage==='Принят')return '';return 'gwf-side';}
// Результат поверки хранится в статусе и не пропадает на стадиях «На выдаче» и «Выдан».
function verdict(d){var s=String(d.status||'');if(s==='Годен'||s==='Не годен')return s;if(d.stage==='Поверен — Годен')return 'Годен';if(d.stage==='Поверен — Не годен')return 'Не годен';return '';}
function hasBothPhotos(d){return !!(d.photos&&d.photos.meter&&d.photos.result);}
function actionsFor(d,admin){
 var next=NEXT[d.stage]||[];
 return next.map(function(to){var missing=to.indexOf('Поверен')===0&&!hasBothPhotos(d),override=missing&&!!admin;return {to:to,label:(LABEL[to]||to)+(override?' · без фото':''),enabled:!missing||override,override:override,reason:(missing&&!override)?'Нужны оба фото: счётчик и результат':''};});
}
function bulkActions(list,admin){
 if(!list.length)return [];var stage=list[0].stage;if(list.some(function(d){return d.stage!==stage;}))return [];
 return (NEXT[stage]||[]).map(function(to){var ms=list.map(function(d){return actionsFor(d,admin).find(function(x){return x.to===to;});}),ok=ms.every(function(m){return m&&m.enabled;}),override=ms.some(function(m){return m&&m.override;});return {to:to,label:(LABEL[to]||to)+' ('+list.length+')'+(override?' · без фото':''),enabled:ok,override:override,reason:ok?'':'Не у всех выбранных есть оба фото'};});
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
function say(text,kind){S.message=text||'';S.kind=kind||'';var m=S.host&&S.host.querySelector('.gwf-msg');if(m){m.textContent=S.message;m.className='gwf-msg '+S.kind;}}
async function request(url,options,timeout){var c=new AbortController(),timer=setTimeout(function(){c.abort();},timeout||45000);try{options=Object.assign({cache:'no-store',signal:c.signal},options||{});var r=await fetch(url,options);if(!r.ok)throw new Error('HTTP '+r.status);var data;try{data=await r.json();}catch(e){throw new Error('Сервер вернул не JSON. Проверьте развёртывание Apps Script.');}if(data.status==='error')throw new Error(data.message||'Ошибка сервера');return data;}catch(e){if(e.name==='AbortError')throw new Error('Сервер не ответил вовремя. Проверьте результат в списке перед повтором.');throw e;}finally{clearTimeout(timer);}}
function getUrl(params){var u=new URL(SCRIPT_URL);u.searchParams.set('section','gas');Object.keys(params).forEach(function(k){u.searchParams.set(k,params[k]);});return u.href;}
async function post(payload,timeout){return request(SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(Object.assign({section:'gas'},payload))},timeout);}
async function checkServer(){var u=new URL(SCRIPT_URL);u.searchParams.set('action','saveGuard_info');var v=await request(u.href);if(v.saveGuardVersion!==1||!Array.isArray(v.features)||v.features.indexOf('stages')<0||v.features.indexOf('photos')<0)throw new Error('На сервере нет версии со стадиями и фото. Опубликуйте новый Code.gs в действующем развёртывании.');S.hasAdmin=v.features.indexOf('admin')>=0;}
// Версия сервера проверяется один раз при открытии экрана; фоновое обновление не блокирует список.
async function load(silent){
 if(!silent){S.loading=true;draw();}
 try{if(!S.serverOk){await checkServer();S.serverOk=true;}var d=await request(getUrl({action:'gas_getDevices'}));if(d.section!=='gas'||!Array.isArray(d.devices))throw new Error('Газовый журнал не получен.');S.devices=d.devices;S.fatal='';
  var rows=new Set(d.devices.map(function(x){return x.row;}));Array.from(S.selected).forEach(function(r){if(!rows.has(r))S.selected.delete(r);});
 }catch(e){if(silent&&S.devices.length)say('Не удалось обновить список: '+e.message,'error');else S.fatal=e.message;}
 finally{S.loading=false;if(silent&&S.results&&S.host&&S.host.contains(S.results)&&document.activeElement&&document.activeElement.type==='search'){renderResults();}else draw();}
}
function refresh(){S.serverOk=false;void load();}
function selectedDevices(){return S.devices.filter(function(d){return S.selected.has(d.row);});}
function expectedMap(list){var m={};list.forEach(function(d){m[d.row]=d.stage;});return m;}
function identityMap(list){var m={};list.forEach(function(d){m[d.row]=d.actNumber+'|'+d.serial;});return m;}
// Локальное отражение результата, который сервер уже подтвердил: список меняется сразу, сверка идёт в фоне. Статус «Годен»/«Не годен» при выдаче не затирается.
function applyStageLocal(list,to){list.forEach(function(d){d.stage=to;if(to==='Поверен — Годен')d.status='Годен';if(to==='Поверен — Не годен')d.status='Не годен';});}
// Логин и пароль администратора хранятся только в памяти страницы и только 10 минут.
function askAdmin(title){
 if(S.admin&&S.admin.until>Date.now())return Promise.resolve(S.admin);
 return new Promise(function(resolve){
  var overlay=el('div',null,'gwf-overlay'),box=el('div',null,'gwf-dialog'),login=el('input'),pass=el('input');
  login.type='text';login.placeholder='Логин администратора';login.setAttribute('autocomplete','username');login.setAttribute('aria-label','Логин администратора');
  pass.type='password';pass.placeholder='Пароль';pass.setAttribute('autocomplete','current-password');pass.setAttribute('aria-label','Пароль');
  var err=el('p','','gwf-hint'),row=el('div',null,'gwf-row');
  function done(v){overlay.remove();resolve(v);}
  function submit(){var l=login.value.trim(),p=pass.value;if(!l||!p){err.textContent='Введите логин и пароль.';return;}S.admin={login:l,password:p,until:Date.now()+ADMIN_MS};done(S.admin);}
  var ok=el('button','Подтвердить'),cancel=el('button','Отмена','ghost');ok.type='button';cancel.type='button';ok.onclick=submit;cancel.onclick=function(){done(null);};
  pass.onkeydown=function(e){if(e&&e.key==='Enter')submit();};
  row.append(cancel,ok);box.append(el('h3',title||'Подтверждение администратора'),el('p','Действие требует пароля администратора.'),login,pass,err,row);overlay.appendChild(box);document.body.appendChild(overlay);
 });
}
function adminFail(e){if(/администратор|парол/i.test(String(e&&e.message||'')))S.admin=null;}
async function doStage(list,to,override){
 if(S.busy||!list.length)return;var s=session();if(!s){say('Сессия истекла. Войдите в приложение заново.','error');return;}
 var reason='';
 if(to==='Поверен — Не годен'){reason=window.prompt('Причина непригодности (обязательно):');if(reason==null)return;reason=reason.trim();if(!reason){say('Причина обязательна для стадии «Не годен».','error');return;}}
 var names=list.slice(0,5).map(function(d){return d.name+' '+d.serial;}).join(', ')+(list.length>5?' и ещё '+(list.length-5):'');
 if(!window.confirm('Перевести в «'+to+'»'+(override?' БЕЗ ФОТО (действие администратора)':'')+': '+list.length+' прибор(ов)?\n'+names))return;
 var payload={action:'gas_setStage',rows:list.map(function(d){return d.row;}),stage:to,expected:expectedMap(list),reason:reason,employee:s.user};
 if(override){var cred=await askAdmin('Перевод без фото');if(!cred)return;payload.adminOverride=true;payload.adminLogin=cred.login;payload.adminPassword=cred.password;}
 S.busy=true;say('Сохраняю стадию…','');draw();
 try{await post(payload);applyStageLocal(list,to);S.selected.clear();say('Готово: «'+to+'» — '+list.length+'.','success');}
 catch(e){adminFail(e);say(e.message,'error');}
 finally{S.busy=false;draw();void load(true);}
}
async function deleteCards(list){
 if(S.busy||!list.length)return;var s=session();if(!s){say('Сессия истекла. Войдите в приложение заново.','error');return;}
 if(!isAdmin()){say('Удаление доступно только администратору.','error');return;}
 var reason=window.prompt('Причина удаления (обязательно):');if(reason==null)return;reason=reason.trim();if(!reason){say('Причина удаления обязательна.','error');return;}
 var names=list.slice(0,5).map(function(d){return d.name+' '+d.serial;}).join(', ')+(list.length>5?' и ещё '+(list.length-5):'');
 if(!window.confirm('Удалить карточки ('+list.length+')?\n'+names+'\nКопия сохранится на листе «Газ — Удалённые».'))return;
 var cred=await askAdmin('Удаление карточек');if(!cred)return;
 S.busy=true;say('Удаляю…','');draw();
 try{await post({action:'gas_deleteCards',rows:list.map(function(d){return d.row;}),expected:identityMap(list),reason:reason,employee:s.user,adminLogin:cred.login,adminPassword:cred.password});var gone=new Set(list.map(function(d){return d.row;}));S.devices=S.devices.filter(function(d){return !gone.has(d.row);});S.selected.clear();say('Удалено карточек: '+list.length+'.','success');}
 catch(e){adminFail(e);say(e.message,'error');}
 finally{S.busy=false;draw();void load(true);}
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
 if(S.busy)return;var s=session();if(!s){say('Сессия истекла. Войдите в приложение заново.','error');return;}
 if(!file||!/^image\//.test(file.type||'image/jpeg')){say('Выберите изображение.','error');return;}
 if(!canPhoto(d)){say('Прибор выдан: фото не изменяются.','error');return;}
 S.busy=true;say('Подготовка и отправка фото…','');draw();
 try{var img=await (S.resizer||resizeImage)(file);var r=await post({action:'gas_uploadPhoto',row:d.row,kind:kind,mime:img.mime,data:img.data,employee:s.user},90000);d.photos=Object.assign({meter:null,result:null},d.photos);d.photos[kind]={at:new Date().toISOString(),by:s.user};say(r.duplicate?'Это фото уже загружено.':'Фото сохранено.','success');}
 catch(e){say(e.message,'error');}
 finally{S.busy=false;draw();void load(true);}
}
async function viewPhoto(d,kind){
 if(S.busy)return;S.busy=true;say('Загружаю фото…','');draw();
 try{var p=await request(getUrl({action:'gas_getPhoto',row:String(d.row),kind:kind}),{},60000);if(p.mime!=='image/jpeg'||!p.data)throw new Error('Фото недоступно.');
  var overlay=el('div',null,'gwf-overlay'),img=el('img');img.src='data:'+p.mime+';base64,'+p.data;img.alt=(kind==='meter'?'Счётчик':'Результат')+' '+d.serial;
  var close=el('button','Закрыть','primary');close.type='button';close.onclick=function(){overlay.remove();};
  overlay.append(img,el('p',(kind==='meter'?'Счётчик':'Результат')+' · '+d.name+' '+d.serial+' · '+fmt(p.at)+(p.by?' · '+p.by:'')),close);document.body.appendChild(overlay);say('','');}
 catch(e){say(e.message,'error');}
 finally{S.busy=false;draw();}
}
function slot(d,kind,title){
 var box=el('div',null,'gwf-slot'),info=d.photos&&d.photos[kind];box.appendChild(el('strong',title));
 box.appendChild(el('span',info?'✓ '+fmt(info.at)+(info.by?' · '+info.by:''):'Фото нет',info?'gwf-has':'gwf-none'));
 var row=el('div',null,'gwf-row');
 if(canPhoto(d)){
  [['📷 Камера',true],['🖼 Галерея',false]].forEach(function(p){var input=el('input');input.type='file';input.accept='image/*';if(p[1])input.setAttribute('capture','environment');input.style.display='none';input.onchange=function(){var f=input.files&&input.files[0];input.value='';if(f)void uploadPhoto(d,kind,f);};var b=button(info&&p[1]?'📷 Заменить':p[0],function(){input.click();});row.append(input,b);});
 }
 if(info)row.appendChild(button('👁 Показать',function(){void viewPhoto(d,kind);}));
 box.appendChild(row);return box;
}
function card(d){
 var admin=isAdmin(),acts=actionsFor(d,admin),art=el('article',null,'gwf-card'),pick=el('label',null,'gwf-pick'),box=el('input');box.type='checkbox';box.checked=S.selected.has(d.row);box.disabled=S.busy||(!acts.length&&!admin);box.setAttribute('aria-label','Выбрать '+d.name+' '+d.serial);
 box.onchange=function(){if(box.checked)S.selected.add(d.row);else S.selected.delete(d.row);renderResults();};pick.appendChild(box);
 var main=el('div');main.appendChild(el('h3',(d.name||'')+' · '+d.serial));main.appendChild(el('span',d.stage,'gwf-badge '+stageClass(d.stage)));
 var vd=verdict(d);if(vd&&String(d.stage).indexOf('Поверен')!==0)main.appendChild(el('span','Результат поверки: '+vd,'gwf-badge '+(vd==='Годен'?'gwf-ok':'gwf-bad')));
 main.appendChild(el('p',d.type+' · акт '+d.actNumber+' · '+(d.company||'Без клиента'),'gwf-meta'));if(d.owner)main.appendChild(el('p','Собственник: '+d.owner,'gwf-meta'));if(d.address)main.appendChild(el('p','Адрес: '+d.address,'gwf-meta'));
 if(d.stage==='Принят'&&d.status!=='В работе')main.appendChild(el('p','Статус: '+d.status,'gwf-meta'));
 art.append(pick,main);
 var photos=el('div',null,'gwf-photos');KINDS.forEach(function(k){photos.appendChild(slot(d,k[0],k[1]));});art.appendChild(photos);
 var actions=el('div',null,'gwf-actions');
 acts.forEach(function(a){var b=button(a.label,function(){void doStage([d],a.to,a.override);},a.to==='Выдан'||a.to==='На выдаче'?'primary':'');b.disabled=S.busy||!a.enabled;if(!a.enabled)b.title=a.reason;actions.appendChild(b);});
 var blocked=acts.find(function(a){return !a.enabled;});if(blocked)actions.appendChild(el('p',blocked.reason,'gwf-hint'));
 if(['Ремонт','Калибровка','Настройка','Брак'].indexOf(d.stage)>=0)actions.appendChild(el('p','Статус «'+d.stage+'» сейчас меняется только вручную в таблице.','gwf-hint'));
 if(admin)actions.appendChild(button('Удалить карточку',function(){void deleteCards([d]);},'danger'));
 if(actions.children.length)art.appendChild(actions);return art;
}
function injectStyle(){if(document.getElementById('gwf-style'))return;var st=document.createElement('style');st.id='gwf-style';st.textContent=CSS;document.head.appendChild(st);}
// При вводе в поиск перерисовывается только список: само поле поиска остаётся на месте, фокус и клавиатура не теряются.
function renderResults(){
 var host=S.results;if(!host)return;host.replaceChildren();var admin=isAdmin();
 var list=S.devices.filter(matches),groups=new Map();list.forEach(function(d){var key=d.actNumber||'Без номера';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(d);});
 if(!list.length)host.appendChild(el('p','Нет приборов по выбранным условиям.'));
 groups.forEach(function(items,key){host.appendChild(el('h4',key+' · '+(items[0].company||'Без клиента')+' · '+items.length+' шт.'));items.forEach(function(d){host.appendChild(card(d));});});
 var chosen=selectedDevices();
 if(chosen.length){var bar=el('div',null,'gwf-sticky');bar.appendChild(el('span','Выбрано: '+chosen.length));var acts=bulkActions(chosen,admin);if(!acts.length&&!admin)bar.appendChild(el('span','Выберите приборы с одной стадией','gwf-hint'));acts.forEach(function(a){var b=button(a.label,function(){void doStage(chosen,a.to,a.override);},'primary');b.disabled=S.busy||!a.enabled;if(!a.enabled)b.title=a.reason;bar.appendChild(b);});if(admin)bar.appendChild(button('Удалить ('+chosen.length+')',function(){void deleteCards(chosen);},'danger'));bar.appendChild(button('Снять выбор',function(){S.selected.clear();renderResults();}));host.appendChild(bar);}
}
function draw(){
 var app=S.host;if(!app)return;injectStyle();if(!/(^| )gwf( |$)/.test(app.className||''))app.className=((app.className||'')+' gwf').trim();app.replaceChildren();S.results=null;
 var top=el('div',null,'gwf-bar');top.append(el('h2','Приборы, стадии и фото'),button('Обновить',refresh));app.appendChild(top);
 var m=el('p',S.message,'gwf-msg '+S.kind);m.setAttribute('role','status');m.setAttribute('aria-live','polite');app.appendChild(m);
 if(!session()){app.appendChild(el('p','Сессия истекла. Войдите в приложение заново.'));return;}
 if(S.fatal){app.appendChild(el('p',S.fatal,'gwf-msg error'));return;}
 if(S.loading&&!S.devices.length){app.appendChild(el('p','Загрузка…'));return;}
 var admin=isAdmin();
 if(admin&&S.hasAdmin===false)app.appendChild(el('p','Администраторские действия появятся после обновления Code.gs на сервере.','gwf-hint'));
 var counts={};FILTERS.forEach(function(f){counts[f[0]]=0;});S.devices.forEach(function(d){counts.all++;if(d.stage!=='Выдан')counts.active++;var g=stageGroup(d.stage);if(counts[g]!=null)counts[g]++;});
 var chips=el('div',null,'gwf-bar gwf-chips');FILTERS.forEach(function(f){var b=button(f[1]+' '+counts[f[0]],function(){S.filter=f[0];S.selected.clear();draw();},S.filter===f[0]?'on':'');chips.appendChild(b);});app.appendChild(chips);
 var search=el('input');search.type='search';search.placeholder='Клиент, заводской номер, модель, акт, собственник';search.value=S.q;search.setAttribute('aria-label','Поиск');search.oninput=function(){S.q=search.value;S.selected.clear();clearTimeout(S.t);S.t=setTimeout(renderResults,200);};app.appendChild(search);
 S.results=el('div');app.appendChild(S.results);renderResults();
}
function mount(host){S.host=host;S.devices=[];S.q='';S.filter='active';S.selected.clear();S.message='';S.kind='';S.fatal='';S.busy=false;S.serverOk=false;clearTimeout(S.t);draw();if(session())void load();}
var api={mount:mount,S:S,actionsFor:actionsFor,bulkActions:bulkActions,stageGroup:stageGroup,matches:matches,canPhoto:canPhoto,verdict:verdict,load:load,doStage:doStage,deleteCards:deleteCards,uploadPhoto:uploadPhoto,viewPhoto:viewPhoto,draw:draw,renderResults:renderResults,setResizer:function(f){S.resizer=f;}};
window.GasWorkflow=api;window.__gasWorkflow=api;
})();
