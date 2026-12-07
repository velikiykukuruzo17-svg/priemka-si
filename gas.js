// Газовый учёт читает только отдельный газовый журнал.
var currentGasCompany=null,currentGasStatus='work',gasDevicesCache=[];
(function(){
'use strict';
function node(id){return document.getElementById(id);}
function make(tag,text,cls){var n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
function workflowLink(){var a=make('a','Стадии и фото','btn-ios');a.href='gas-workflow.html';a.style.cssText='display:block;margin:10px 0;text-decoration:none';return a;}
function link(text,mode,company){var a=make('a',text,'btn-ios');a.href='gas-intake.html?mode='+mode+(company?'&company='+encodeURIComponent(company):'');a.style.cssText='display:block;margin:10px 0;text-decoration:none';return a;}
window.createGasSection=function(){
  if(node('gasMode')||!node('appContent'))return;
  var section=make('div');section.id='gasMode';section.style.display='none';
  var back=make('button','Назад','btn-back');back.onclick=function(){if(currentGasCompany)showGasMainScreen();else showMainMenu();};
  var heading=make('h1','Газовые СИ');heading.id='gasHeading';
  var toolbar=make('div');toolbar.id='gasToolbar';
  var content=make('div');content.id='gasContent';section.append(back,heading,toolbar,content);node('appContent').appendChild(section);
  var card=make('div',null,'menu-card');card.id='menuGas';
  var info=make('div',null,'menu-info');info.append(make('h3','Газовые СИ'),make('p','Отдельные приёмка, журнал и архив'));card.appendChild(info);card.onclick=function(){showMode('gas');};
  var menu=node('mainMenu'),before=Array.from(menu.querySelectorAll('.menu-card')).find(function(c){return c.textContent.includes('Календарь поверок');});
  if(before)before.before(card);else menu.appendChild(card);
};
async function reload(){
  var c=node('gasContent');c.textContent='Загрузка газового журнала...';
  try {var u=new URL(SCRIPT_URL);u.searchParams.set('section','gas');u.searchParams.set('action','gas_getDevices');
    var r=await fetch(u.href);if(!r.ok)throw new Error('HTTP '+r.status);var data=await r.json();
    if(data.section!=='gas'||data.status==='error')throw new Error(data.message||'Газовый обработчик Apps Script ещё не установлен. Обычный журнал не используется.');
    gasDevicesCache=data.devices||[];if(currentGasCompany)renderGasCompanyDevices();else renderGasCompanies();
  }catch(e){c.textContent=e.message;}
}
window.showGasMainScreen=function(){currentGasCompany=null;node('gasHeading').textContent='Газовые СИ';var t=node('gasToolbar');t.replaceChildren(link('Приёмка газовых СИ','priemka'),link('Архив газовых актов','archive'),link('Управление газовыми СИ','devices'),workflowLink());renderGasCompanies();reload();};
window.renderGasCompanies=function(){
  var content=node('gasContent');content.replaceChildren();var companies={};
  gasDevicesCache.forEach(function(d){var c=d.company||'Без компании';if(!companies[c])companies[c]={total:0,work:0,ready:0};companies[c].total++;if(d.status==='В работе')companies[c].work++;if(d.status==='Годен')companies[c].ready++;});
  Object.keys(companies).sort().forEach(function(name){var stats=companies[name],card=make('div',null,'menu-card'),info=make('div',null,'menu-info');info.append(make('h3',name),make('p',stats.work+' в работе | '+stats.ready+' готово | Всего: '+stats.total));card.appendChild(info);card.onclick=function(){showGasCompany(name);};content.appendChild(card);});
  if(!Object.keys(companies).length)content.textContent='Газовый журнал пока пуст. Старые приборы автоматически не переносятся.';
};
window.showGasCompany=function(company){
  currentGasCompany=company;currentGasStatus='work';node('gasHeading').textContent=company;
  var t=node('gasToolbar');t.replaceChildren(link('Принять приборы компании','priemka',company),link('Управление газовыми СИ','devices'),workflowLink());
  var tabs=make('div',null,'tabs');
  [['work','В работе'],['ready','Годен'],['notgood','Не годен'],['issued','Выдан'],['repair','Ремонт']].forEach(function(pair){var tab=make('button',pair[1],'tab');tab.dataset.status=pair[0];tab.onclick=function(){currentGasStatus=pair[0];renderGasCompanyDevices();};tabs.appendChild(tab);});
  var search=make('input');search.type='search';search.id='gasSearch';search.placeholder='Поиск по номеру или названию';search.oninput=renderGasCompanyDevices;t.append(tabs,search);renderGasCompanyDevices();
};
window.renderGasCompanyDevices=function(){
  var groups={},sets={work:['В работе'],ready:['Годен'],notgood:['Не годен','Брак'],issued:['Выдан'],repair:['Ремонт','Калибровка','Настройка']},query=(node('gasSearch')?.value||'').toLowerCase();
  var filtered=gasDevicesCache.filter(function(d){return (d.company||'Без компании')===currentGasCompany&&sets[currentGasStatus].includes(d.status)&&(d.name+' '+d.type+' '+d.serial).toLowerCase().includes(query);});
  document.querySelectorAll('#gasToolbar .tab').forEach(function(t){t.classList.toggle('active',t.dataset.status===currentGasStatus);});
  filtered.forEach(function(d){var key=d.actNumber||d.actDate;if(!groups[key])groups[key]=[];groups[key].push(d);});
  var content=node('gasContent');content.replaceChildren();
  Object.keys(groups).forEach(function(k){var details=make('details',null,'group-card');details.appendChild(make('summary','Акт '+k+' ('+groups[k].length+')'));groups[k].forEach(function(d){details.appendChild(make('div',(d.name||'')+' | '+d.serial+' | Стадия: '+(d.stage||d.status)+(d.owner?' | Собственник: '+d.owner:'')+(d.address?' | Адрес: '+d.address:'')+' | Показания: '+(d.reading||'—')+' | Телефон: '+(d.phone||'—'),'device-mini'));});content.appendChild(details);});
  if(!filtered.length)content.textContent='Нет приборов с выбранным статусом.';
};
var originalShow=showMode;showMode=function(mode){if(mode==='gas'){createGasSection();hideAllModes();node('gasMode').style.display='block';showGasMainScreen();return;}originalShow(mode);};
var originalHide=hideAllModes;hideAllModes=function(){originalHide();if(node('gasMode'))node('gasMode').style.display='none';};
window.addEventListener('load',createGasSection);
})();

// Переключатель оформления подключается только на основном входе.
(function(){
 if(/\/(menu-preview|gas-intake)\.html$/.test(location.pathname))return;
 function load(){if(document.getElementById('menu-toggle-loader'))return;var s=document.createElement('script');s.id='menu-toggle-loader';s.src='menu-toggle.js?v=1';s.async=true;document.head.appendChild(s);var w=document.createElement('script');w.src='workspace-design.js?v=1';w.async=true;document.head.appendChild(w);}
 if(document.readyState==='complete')load();else window.addEventListener('load',load,{once:true});
})();

// Общий клиент подтверждённого сохранения. Идентификаторы переживают перезагрузку.
(function(){
'use strict';
if(window.priemkaSaveClient)return;
var busy=false;
function key(scope){return 'save_guard_ops_v1_'+scope;}
function read(scope){var raw=localStorage.getItem(key(scope));var a=raw?JSON.parse(raw):[];if(!Array.isArray(a))throw new Error('Повреждены сохранённые идентификаторы операций. Не отправляйте заявку повторно до проверки.');return a;}
function put(scope,a){localStorage.setItem(key(scope),JSON.stringify(a.slice(-40)));}
async function fingerprint(data){var digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)));return Array.from(new Uint8Array(digest)).map(function(n){return n.toString(16).padStart(2,'0');}).join('');}
async function send(scope,data,url,formEncoded,feature){
 if(busy)throw new Error('Сохранение уже выполняется. Дождитесь ответа.');
 busy=true;
 try{
  var infoUrl=new URL(url);infoUrl.searchParams.set('action','saveGuard_info');
  var infoResponse=await fetch(infoUrl.href,{cache:'no-store'});if(!infoResponse.ok)throw new Error('Проверка сервера: HTTP '+infoResponse.status);
  var info=await infoResponse.json();
  if(info.status!=='success'||info.saveGuardVersion!==1)throw new Error('Сайт и сервер разных версий. Опубликуйте новый Code.gs в действующем развёртывании. Заявка не отправлена.');
  if(feature&&!(Array.isArray(info.features)&&info.features.indexOf(feature)>=0))throw new Error('Серверная версия не поддерживает «'+feature+'». Опубликуйте новый Code.gs в действующем развёртывании. Заявка не отправлена.');
  var hash=await fingerprint(data),ops=read(scope),operation=ops.find(function(v){return v.hash===hash;});
  if(!operation){operation={hash:hash,id:crypto.randomUUID(),duplicateOf:[],createdAt:new Date().toISOString()};ops.push(operation);put(scope,ops);}
  for(var attempt=0;attempt<3;attempt++){
   var payload=Object.assign({},data,{requestId:operation.id,duplicateOf:operation.duplicateOf||[]});
   if(scope==='gas')payload.section='gas';
   var options={method:'POST',headers:{},cache:'no-store'};
   if(formEncoded){var body=new URLSearchParams();Object.keys(payload).forEach(function(k){var v=payload[k];body.set(k,typeof v==='object'?JSON.stringify(v):String(v));});options.headers['Content-Type']='application/x-www-form-urlencoded;charset=UTF-8';options.body=body.toString();}
   else{options.headers['Content-Type']='text/plain;charset=UTF-8';options.body=JSON.stringify(payload);}
   var controller=new AbortController(),timer=setTimeout(function(){controller.abort();},90000),response,result;
   try{options.signal=controller.signal;response=await fetch(url,options);if(!response.ok)throw new Error('HTTP '+response.status);result=await response.json();}finally{clearTimeout(timer);}
   if(scope==='gas'&&result.section!=='gas')throw new Error('Сервер не подтвердил газовый раздел.');
   if(result.status==='duplicate'&&result.code==='DUPLICATE_CONFIRMATION_REQUIRED'){
    if(!Array.isArray(result.actNumbers)||!result.actNumbers.length)throw new Error('Сервер не указал существующие акты.');
    if(!confirm(result.message+'\n\nСоздать именно отдельную новую заявку? Нажмите «Отмена», если это повторное нажатие.'))throw new Error('Создание новой заявки отменено. Существующие акты не изменены.');
    operation.duplicateOf=result.actNumbers.map(String);put(scope,ops);continue;
   }
   if(result.status!=='success'||!result.actNumber)throw new Error(result.message||'Сервер не подтвердил сохранение.');
   operation.actNumber=String(result.actNumber);put(scope,ops);return result;
  }
  throw new Error('Список совпадений изменился. Проверьте существующие акты и повторите проверку.');
 }catch(err){if(err.name==='AbortError')throw new Error('За 90 секунд подтверждение не получено. Не создавайте новый акт: повторите эту же отправку с сохранённым идентификатором.');throw err;}
 finally{busy=false;}
}
window.priemkaSaveClient={send:send,isBusy:function(){return busy;},reset:function(scope){if(busy)throw new Error('Дождитесь результата сохранения.');localStorage.removeItem(key(scope));}};
})();

// Обычная приёмка: подтверждённое сохранение вместо скрытой формы и успеха по таймеру.
(function(){
'use strict';
function el(id){return document.getElementById(id);}
function value(id){return el(id)?el(id).value.trim():'';}
function today(){var d=new Date();return ('0'+d.getDate()).slice(-2)+'.'+('0'+(d.getMonth()+1)).slice(-2)+'.'+d.getFullYear();}
function readDevices(){var result=[];document.querySelectorAll('#devicesContainer .device-block').forEach(function(b){var n=b.id.replace('device',''),dual=isDualSerialType(Number(n)),first=value((dual?'serialDual1_':'serialField')+n),second=dual?value('serialDual2_'+n):'';var v={type:value('typeField'+n),name:value('nameField'+n),serial:first+(second?'/'+second:''),address:value('addressField'+n),akb:!!el('akbCheck'+n)?.checked,note:value('noteField'+n)};if(!v.type||!v.name||!first)throw new Error('Заполните модель, тип и заводской номер каждого прибора.');result.push(v);});if(!result.length)throw new Error('Добавьте прибор.');return result;}
function status(text,kind){setStatus(esc(text),kind);}
function confirmed(result){localStorage.setItem('ordinary_lastActNumber',String(result.actNumber));if(el('printBtn'))el('printBtn').style.display='block';status((result.duplicate?'Уже сохранён акт №':'Сохранён акт №')+result.actNumber+(result.warning?' — '+result.warning:''),result.warning?'loading':'success');}
window.submitAct=async function(){
 if(priemkaSaveClient.isBusy())return;
 var button=el('submitBtn'),old=button?button.innerHTML:'';
 try{
  var company=value('companyInput'),email=settings.email||'';
  if(!company||!currentUser)throw new Error('Укажите клиента и сотрудника.');
  if(!email)throw new Error('Укажите email в настройках.');
  var data={date:today(),company:company,employee:currentUser,devices:readDevices(),email:email,actType:'Приёмка'};
  if(button){button.disabled=true;button.textContent='Сохранение…';}status('Ожидаю подтверждение сохранения…','loading');
  var result=await priemkaSaveClient.send('ordinary',data,SCRIPT_URL,true);
  localStorage.removeItem('priemkaFormData');confirmed(result);
  if(typeof loadDevices==='function')loadDevices();
 }catch(err){status(err.message||String(err),'error');}
 finally{if(button){button.disabled=false;button.innerHTML=old;}}
};
window.createReturnAct=async function(company,devices){
 if(priemkaSaveClient.isBusy())return;
 try{
  if(!settings.email)throw new Error('Укажите email в настройках.');
  if(!confirm('Создать акт выдачи для «'+company+'»?'))return;
  var data={date:today(),company:company,employee:currentUser,email:settings.email,actType:'Выдача',devices:devices.map(function(d){return {type:d.type,name:d.name,serial:d.serial,address:d.address||'',akb:d.akb===true||d.akb==='Да',note:d.repairReason||d.note||'',workType:d.status||'Годен',status:d.status||'Годен'};})};
  status('Ожидаю подтверждение сохранения…','loading');var result=await priemkaSaveClient.send('ordinary',data,SCRIPT_URL,true);confirmed(result);
 }catch(err){status(err.message||String(err),'error');}
};
var oldNew=window.newAct;
window.newAct=function(){if(priemkaSaveClient.isBusy()){alert('Дождитесь результата сохранения.');return;}var result=oldNew.apply(this,arguments);var filled=Array.from(document.querySelectorAll('#devicesContainer input[id^="serial"]')).some(function(x){return x.value.trim();});if(!filled)priemkaSaveClient.reset('ordinary');return result;};
})();
