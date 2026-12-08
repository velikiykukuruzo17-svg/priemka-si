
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
(function () {
'use strict';
window.gasApiUrl = function () { return SCRIPT_URL + '?section=gas'; };
function api(action, params) {
  var u = new URL(gasApiUrl());
  u.searchParams.set('action', 'gas_' + action);
  Object.keys(params || {}).forEach(function(k) { u.searchParams.set(k, params[k]); });
  return u.href;
}
function el(id) { return document.getElementById(id); }
function blocks() { return Array.from(document.querySelectorAll('#devicesContainer .device-block')); }
function field(n, key) { var f=el(key+n); return f ? f.value.trim() : ''; }
function uid() { return crypto.randomUUID(); }
var pendingId = null, pendingPayload = null, awaitingDraft = false;
function readDevices(validate) {
  return blocks().map(function(b) {
    var n=b.id.replace('device',''), dual=isDualSerialType(Number(n));
    var reading=field(n,'readingField');
    if (validate && reading && !/^\d+(?:[.,]\d+)?$/.test(reading)) throw new Error('Показания: введите неотрицательное число без единиц измерения.');
    var first=dual ? field(n,'serialDual1_') : field(n,'serialField');
    var second=dual ? field(n,'serialDual2_') : '';
    var d={type:field(n,'typeField'),name:field(n,'nameField'),serial:first+(second?'/'+second:''),address:field(n,'addressField'),owner:field(n,'ownerField'),note:field(n,'noteField'),akb:!!el('akbCheck'+n)?.checked,reading:reading};
    if(b.dataset.workType)d.workType=b.dataset.workType;
    if (validate && (!d.type || !d.name || !first)) throw new Error('Заполните название, тип и заводской номер каждого прибора.');
    return d;
  });
}
window.renumberDevices=function() {
  var max=0;
  blocks().forEach(function(b,i) { b.querySelector('.device-number').textContent=i+1; max=Math.max(max,Number(b.id.replace('device',''))); });
  deviceCounter=max;
};
var originalCreate=createDeviceBlock;
window.createDeviceBlock=function(n) {
  var b=originalCreate(n), group=document.createElement('div');
  group.className='field-group';
  var label=document.createElement('label'),input=document.createElement('input');
  label.textContent='Текущие показания:'; label.htmlFor='readingField'+n;
  input.id='readingField'+n; input.type='text'; input.inputMode='decimal';
  input.placeholder='Например: 00123,45'; input.pattern='[0-9]+([.,][0-9]+)?';
  input.oninput=saveFormData; group.append(label,input);
  b.querySelector('[id="serialField'+n+'"]').closest('.field-group').after(group);
  var ownerGroup=document.createElement('div'),ownerLabel=document.createElement('label'),ownerInput=document.createElement('input');
  ownerGroup.className='field-group';ownerLabel.textContent='Собственник (необязательно):';ownerLabel.htmlFor='ownerField'+n;
  ownerInput.id='ownerField'+n;ownerInput.type='text';ownerInput.autocomplete='off';ownerInput.placeholder='Если отличается от клиента';ownerInput.maxLength=500;ownerInput.oninput=saveFormData;
  ownerGroup.append(ownerLabel,ownerInput);
  var addressInput=b.querySelector('[id="addressField'+n+'"]');if(addressInput&&addressInput.closest('.field-group'))addressInput.closest('.field-group').before(ownerGroup);else group.after(ownerGroup);
  return b;
};
window.loadDictionaries=function(){
  try {typesData=JSON.parse(localStorage.getItem('cache_types')||'[]');companyListData=JSON.parse(localStorage.getItem('cache_companies')||'[]');}catch(e){typesData=[];companyListData=[];}
  showMainContent();
  fetchDictionariesInBackground().catch(function(){setStatus('Справочники недоступны. Можно вводить данные вручную.','loading');});
};
var originalInit=initPriemkaMode;
window.initPriemkaMode=function() {
  awaitingDraft=true;
  originalInit();
  var group=document.createElement('div'); group.className='field-group';
  group.innerHTML='<label for="clientPhone">Номер телефона клиента:</label><input id="clientPhone" type="tel" autocomplete="tel" placeholder="+7 ...">';
  el('companyInput').closest('.field-group').after(group);
  el('clientPhone').oninput=saveFormData;
};
function draft() {
  return {company:el('companyInput')?.value||'',phone:el('clientPhone')?.value||'',devices:readDevices(false)};
}
window.saveFormData=function() {
  if(awaitingDraft)return;
  try { localStorage.setItem('gas_priemkaFormData',JSON.stringify(draft())); showSaved(); }
  catch(e) { if(el('status'))setStatus(esc(e.message),'error'); }
};
window.loadActData=function(act) {
  el('companyInput').value=act.company||''; el('clientPhone').value=act.phone||'';
  el('devicesContainer').innerHTML='';deviceCounter=0;usedAddresses=[];
  (act.devices||[]).forEach(function(d) {
    var n=++deviceCounter;var block=createDeviceBlock(n);block.dataset.workType=d.workType||'';
    el('typeField'+n).value=d.type||''; el('nameField'+n).value=d.name||'';
    el('addressField'+n).value=d.address||'';el('noteField'+n).value=d.note||'';if(el('ownerField'+n))el('ownerField'+n).value=d.owner||'';
    el('readingField'+n).value=d.reading == null ? '' : String(d.reading);
    checkType(n);
    if(isDualSerialType(n) && String(d.serial||'').includes('/')) {
      var parts=String(d.serial).split('/');el('serialDual1_'+n).value=parts[0];el('serialDual2_'+n).value=parts.slice(1).join('/');
    } else el('serialField'+n).value=d.serial||'';
    el('akbCheck'+n).checked=d.akb===true||d.akb==='Да';
    if(d.address && usedAddresses.indexOf(d.address)<0)usedAddresses.push(d.address);
  });
  if(!deviceCounter)addDevice();
  if(act.number)localStorage.setItem('gas_lastActNumber',String(act.number));
  pendingId=null;pendingPayload=null;saveFormData();
};
window.loadFormData=function() {
  try { var value=localStorage.getItem('gas_priemkaFormData');if(value)loadActData(JSON.parse(value)); }
  catch(e) { setStatus('Не удалось восстановить газовый черновик: '+esc(e.message),'error'); }
  finally {awaitingDraft=false;}
};
window.newAct=function() {
  if(priemkaSaveClient.isBusy()){alert('Дождитесь результата сохранения.');return;}
  if(!confirm('Очистить газовый черновик и создать новый акт?'))return;
  priemkaSaveClient.reset('gas');
  loadActData({devices:[]});localStorage.removeItem('gas_priemkaFormData');
  localStorage.removeItem('gas_lastActNumber');el('printBtn').style.display='none';
};
async function get(action,params) {
  var response=await fetch(api(action,params));if(!response.ok)throw new Error('HTTP '+response.status);
  var data=await response.json();
  if(data.section!=='gas')throw new Error('Газовый обработчик Apps Script ещё не установлен. Запись заблокирована.');
  if(data.status==='error')throw new Error(data.message||data.error||'Ошибка сервера');return data;
}
async function sendAct(data) {
  var result=await priemkaSaveClient.send('gas',data,gasApiUrl(),false,'owner');
  localStorage.setItem('gas_lastActNumber',result.actNumber);
  if(el('printBtn'))el('printBtn').style.display='block';
  pendingPayload=null;pendingId=null;
  return result;
}
function today() { var n=new Date();return ('0'+n.getDate()).slice(-2)+'.'+('0'+(n.getMonth()+1)).slice(-2)+'.'+n.getFullYear(); }
window.submitAct=async function() {
  if(priemkaSaveClient.isBusy())return;
  var button=el('submitBtn');
  try {
    var data={date:today(),company:el('companyInput').value.trim(),phone:el('clientPhone').value.trim(),employee:currentUser,email:settings.email||'',actType:'Приёмка',devices:readDevices(true)};
    if(!data.company||!data.employee||!data.devices.length)throw new Error('Укажите компанию, сотрудника и приборы.');
    if(!data.email)throw new Error('Укажите email в настройках.');
    button.disabled=true;setStatus('Создание газового акта...','loading');
    var result=await sendAct(data);
    localStorage.removeItem('gas_priemkaFormData');
    setStatus(esc((result.duplicate?'Уже сохранён акт №':'Создан акт №')+result.actNumber+(result.warning?' — '+result.warning:'. Подтверждено сервером.')),result.warning?'loading':'success');
    loadDevices();
  } catch(e) {setStatus(esc(e.message)+' Повторная отправка неизменённых данных использует тот же идентификатор запроса.','error');}
  finally {button.disabled=false;}
};
window.createReturnAct=async function(company,devices) {
  if(priemkaSaveClient.isBusy())return;
  if(!confirm('Создать газовый акт возврата для «'+company+'»?'))return;
  try {
    var data={date:today(),company:company,phone:devices[0]?.phone||'',employee:currentUser,email:settings.email||'',actType:'Выдача',devices:devices.map(function(d){return {type:d.type,name:d.name,serial:d.serial,address:d.address,owner:d.owner||'',akb:d.akb===true||d.akb==='Да',note:d.repairReason||d.note||'',reading:d.reading==null?'':String(d.reading),workType:d.status||'Поверка (годен)'};})};
    var result=await sendAct(data);alert('Создан газовый акт №'+result.actNumber+(result.warning?'\n'+result.warning:''));
  } catch(e) {alert(e.message);}
};
window.printAct=async function() {
  var number=localStorage.getItem('gas_lastActNumber');
  if(!number){alert('Сначала создайте или выберите газовый акт.');return;}
  var tab=window.open('about:blank','_blank');
  try {
    var result=await get('printAct',{number:number});
    if(result.data&&result.mime==='application/pdf'){
      // PDF приходит от сервера напрямую и открывается локально: доступ к файлу на Диске не нужен.
      var bytes=Uint8Array.from(atob(result.data),function(c){return c.charCodeAt(0);});
      var url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      if(tab)tab.location.href=url;
      else {var a=document.createElement('a');a.href=url;a.download=result.name||'akt.pdf';document.body.appendChild(a);a.click();a.remove();}
      setTimeout(function(){URL.revokeObjectURL(url);},300000);
    } else if(tab)tab.location.href=result.pdfUrl;else alert(result.pdfUrl);
  }
  catch(e){if(tab)tab.close();alert(e.message);}
};
window.loadDevices=async function() {
  try {var data=await get('getDevices');allDevicesCache=data.devices||[];localStorage.setItem('gas_cache_devices',JSON.stringify(allDevicesCache));renderDevicesFromCache((el('deviceSearch')?.value||'').toLowerCase());if(typeof updateCompanyList==='function')updateCompanyList();}
  catch(e){if(el('devicesList'))el('devicesList').textContent=e.message;}
};
window.saveRepairStatus=async function() {
  var row=currentRepairRow;if(!row)return;
  var status=el('newRepairStatus').value,note=el('repairNote').value.trim();
  try {await get('updateRepairStatus',{row:row,status:status,note:note});closeRepairStatusModal();await loadDevices();}
  catch(e){alert(e.message);}
};
function renderActs(container,acts,modal) {
  container.replaceChildren();
  if(!Object.keys(acts).length){container.textContent='Нет газовых актов.';return;}
  Object.values(acts).reverse().forEach(function(a) {
    var item=document.createElement('div');item.className='act-item';
    item.textContent='Акт №'+a.number+' от '+a.date+' — '+a.company+' | '+a.devicesCount+' приборов';
    item.onclick=function(){loadFromArchive(a.number,modal);};container.appendChild(item);
  });
}
async function loadFromArchive(number,modal) {
  try {var a=await get('getAct',{number:number});if(!modal)showMode('priemka');
    setTimeout(function(){loadActData(a);el('printBtn').style.display='block';if(modal)closeActsList();},550);
  }catch(e){alert(e.message);}
}
window.loadArchive=async function(){var c=el('archiveContent');c.textContent='Загрузка газового архива...';try{var d=await get('getActs');renderActs(c,d.acts,false);}catch(e){c.textContent=e.message;}};
window.openActsList=async function(){el('actsModal').style.display='block';var c=el('actsList');c.textContent='Загрузка...';try{var d=await get('getActs');renderActs(c,d.acts,true);}catch(e){c.textContent=e.message;}};
window.loadActFromModal=function(n){loadFromArchive(n,true);};
window.restoreAct=function(n){loadFromArchive(n,false);};
window.addEventListener('load',function(){
  loadDevices();
  var params=new URLSearchParams(location.search),mode=params.get('mode');
  if(currentUser && (mode==='priemka'||mode==='archive'||mode==='devices')){
    showMode(mode);
    if(mode==='priemka' && params.get('company'))setTimeout(function(){el('companyInput').value=params.get('company');saveFormData();},850);
  }
});
})();
