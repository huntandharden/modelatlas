// Shared boundary for every edition. Browser and native clients use identical page bytes.
const vaultKey='modelatlas.catalog.signed.1', floorKey='modelatlas.catalog.floor.1';
let catalogHash='BUNDLED_SHA256', catalogBusy=false, updateMode='built-in', bootIssue=false;
const builtInVersion=catalogVersion;
const hexDigest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
function catalogSchema(p){
 const safe=s=>typeof s==='string'&&/^[A-Za-z0-9_.+-]+(?:\/[A-Za-z0-9_.+-]+)*$/.test(s)&&s.length<=260&&!s.includes('..');
 if(!Number.isSafeInteger(p.version)||p.version<builtInVersion||!Array.isArray(p.models)||!p.models.length||p.models.length>2500||!/^\d{4}-\d\d-\d\d$/.test(p.date))throw Error();
 const names=new Set();
 for(const m of p.models){
  if(!safe(m.name)||m.name.includes('/')||names.has(m.name)||!safe(m.repo)||!safe(m.source)||!safe(m.arch)||m.local||
     !['Genel','Kod','Akıl yürütme'].includes(m.tag)||typeof m.license!=='string'||!/^[a-zA-Z0-9.+_ -]{0,100}$/.test(m.license)||
     ![m.sha,m.rev].every(s=>/^[a-f0-9]{40}$/.test(s))||![m.layers,m.heads,m.dim,m.ctx,m.params].every(n=>Number.isSafeInteger(n)&&n>0)||
     !m.sizes.Q4_K_M||Object.keys(m.files).length!==Object.keys(m.sizes).length||/[<>&]/.test(JSON.stringify(m)))throw Error();
  for(const [q,size] of Object.entries(m.sizes)){
   const f=m.files[q];
   if(!quantizations.includes(q)||!Number.isSafeInteger(size)||size<=0||size>=1e13||!Array.isArray(f)||!f.length||f.length>512||
      f.some(v=>!safe(v.file)||!v.file.endsWith('.gguf')||!Number.isSafeInteger(v.size)||v.size<1||!/^[a-f0-9]{64}$/.test(v.hash))||
      f.reduce((a,v)=>a+v.size,0)!==size)throw Error();
  }
  names.add(m.name);
 }
 if(!catalog.filter(m=>!m.local).every(m=>names.has(m.name)))throw Error();
 return names;
}
function allowedVersion(v,h,floor){
 return Number.isSafeInteger(floor.version)&&/^[a-f0-9]{64}$/.test(floor.hash)&&
 (v>floor.version||(v===floor.version&&h===floor.hash));
}
async function loadSigned(data,restore=false){
 if(catalogBusy)throw Error();
 catalogBusy=true;
 try{
  if(!data||typeof data.data!=='string'||typeof data.signature!=='string'||data.data.length>9900000||data.signature.length>128)throw Error();
  const k=await crypto.subtle.importKey('spki',decode64('PUBLISHER_SPKI'),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const raw=decode64(data.data);
  if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,decode64(data.signature),raw))throw Error();
  const h=await hexDigest(raw),p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
  const names=catalogSchema(p);
  const floor=JSON.parse(localStorage.getItem(floorKey)||'null')||{version:builtInVersion,hash:'BUNDLED_SHA256'};
  if(!allowedVersion(p.version,h,floor)||!allowedVersion(p.version,h,{version:catalogVersion,hash:catalogHash}))throw Error();
  if(!restore){
   localStorage.setItem(vaultKey,JSON.stringify({data:data.data,signature:data.signature}));
  }
  localStorage.setItem(floorKey,JSON.stringify({version:p.version,hash:h}));
  const old=restore?null:now().m.name;
  catalog.splice(0,catalog.length,...p.models,...catalog.filter(m=>m.local&&!names.has(m.name)));
  catalogVersion=p.version;catalogDate=p.date;catalogHash=h;updateMode='verified';bootIssue=false;
  if(!restore){
   $('catalogWarning')?.remove();
   state.model=Math.max(0,catalog.findIndex(m=>m.name===old));delete state.rival;measured.clear();checks.clear();
   showProfile();refresh(false);toast(T('Katalog imzası doğrulandı.','Catalog signature verified.'));
  }
 }finally{catalogBusy=false}
}
async function boot(){
 if(location.hash)try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
 try{
  const stored=localStorage.getItem(vaultKey);
  if(stored)await loadSigned(JSON.parse(stored),true);
  else if(localStorage.getItem(floorKey))throw Error();
 }catch{bootIssue=true}
 startAtlas();
 if(bootIssue){
  const warning=document.createElement('p');warning.className='note warn';warning.id='catalogWarning';warning.role='alert';
  warning.textContent=T('Kayıtlı kataloğa erişilemedi veya doğrulama başarısız oldu. Yalnızca gömülü katalog açık. Ayarlardan güncel imzalı kataloğu yükleyin.','Stored catalog unavailable or invalid. Using bundled data only. Import a current signed catalog in Settings.');
  document.body.prepend(warning);
 }
}
function csvEncode(rows){
 return '\uFEFF'+rows.map(row=>row.map(v=>{
  let s=String(v).replace(/[\u0000-\u001f\u007f]/g,' ');
  if(/^[\s\u200B-\u200F\uFEFF]*[=+@\-＝＋＠－]/u.test(s))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
 }).join(';')).join('\r\n');
}
let fullReport=false;
function reviewRows(r){
 const m=r.m;
 const status=m.license&&m.license!=='other'?m.license:T('Kaynağı incele','Review source');
 const extra=[[T('Katalog sürümü','Catalog version'),catalogVersion],[T('Lisans kontrolü','License review'),status],
  ['SHA-256',catalogHash],[T('Doğrulanan parçalar','Matched parts'),(m.files[r.q]||[]).filter(f=>checks.get(f.hash)===f.hash).length+' / '+(m.files[r.q]||[]).length]];
 const sample=measured.get(signature(r));
 if(fullReport)return [...reportRows(r),...extra,...(sample?[[T('Ölçüm kaynağı','Measurement source'),sample.source],[T('Koşullar','Conditions'),sample.provenance]]:[])];
 return [['Model',m.local?T('Özel model','Private model'):m.name],[tx('Nicemleme'),r.q],['Tokens',r.ctx],['KV',state.kv],
 [T('Oturum','Sessions'),state.sessions],[T('Tahmini yerleşim','Estimated placement'),modeText(r)],[T('Tahmini toplam','Estimated total'),r.total?size(r.total):'—'],
 ['ModelAtlas',releaseVersion],[T('Katalog','Catalog'),catalogDate],...extra];
}
function report(r){
 return panel(T('Paylaşım önizlemesi','Sharing preview'),
 `<label class="consent"><input type="checkbox" id="privateReport" ${fullReport?'checked':''}>${T('Cihaz, ölçüm ve maliyet ayrıntılarını ekle','Include device, measurement and cost details')}</label>`+
 note(fullReport?T('Bu rapor kişisel bilgiler içerebilir.','This report may contain private details.'):T('Cihaz adı, özel model adı, fiyatlar ve ölçüm kaynağı gizlendi.','Device names, private model names, costs and measurement sources are hidden.'))+
 '<div id="previewRows">'+reviewRows(r).map(([k,v])=>line(esc(k),esc(v))).join('')+'</div>'+
 rowButtons(...['JSON','CSV','PDF'].map(k=>`<button data-action="${k}">${k}</button>`)));
}
document.addEventListener('change',e=>{if(e.target.id==='privateReport'){fullReport=e.target.checked;renderStudio()}});
function exportReport(type){
 const rows=reviewRows(now());
 if(type==='PDF'){
  if(window.webkit?.messageHandlers?.atlas&&/Macintosh/.test(navigator.userAgent)){
   window.webkit.messageHandlers.atlas.postMessage(JSON.stringify({op:'print',data:rows.map(x=>x.join(' · ')).join('\n')}));return;
  }
  const paper=document.createElement('div');paper.id='atlasPrint';
  paper.innerHTML='<h1>ModelAtlas</h1>'+rows.map(([k,v])=>line(esc(k),esc(v))).join('');
  document.body.append(paper);document.body.classList.add('printing');
  try{window.print()}finally{document.body.classList.remove('printing');paper.remove()}return;
 }
 deliver(type==='JSON'?JSON.stringify(Object.fromEntries(rows),null,2):csvEncode(rows),'ModelAtlas-report.'+type.toLowerCase());
}
function deliver(data,name){
 const kind=name.endsWith('.csv')?'csv':'json';
 if(window.webkit?.messageHandlers?.atlas){window.webkit.messageHandlers.atlas.postMessage(JSON.stringify({op:'save',kind,data}));return}
 const a=document.createElement('a');
 a.download=name;a.href=URL.createObjectURL(new Blob([data],{type:kind==='csv'?'text/csv;charset=utf-8':'application/json'}));a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function showDetection(){
 const native=!!(window.chrome?.webview||window.webkit?.messageHandlers?.atlas);
 dialog(T('Donanım ölçümü','Hardware measurement'),note(native?
 T('İşlemci, RAM ve erişilebilen GPU belleği bu oturum için okunur. Araç taraması veya otomatik dosya kaydı yoktur.','Read CPU, RAM and available GPU memory for this session. No tool scan or automatic file export.'):
 T('Tarayıcıda elle giriş veya kendi seçtiğin JSON dosyası kullanılabilir. Otomatik ölçüm masaüstü sürümünde.','Use manual entry or a JSON file you choose. Automatic measurement is available in the desktop app.'))+
 rowButtons(...(native?[action('measure',T('Şimdi ölç','Measure now'),'primary')]:[]),action('manual',T('Elle gir','Enter manually')),action('snapshot',T('JSON seç','Select JSON'))));
}
let awaitingMeasurement=false;
function receiveMeasurement(data){
 if(!awaitingMeasurement)return;
 awaitingMeasurement=false;
 try{if(!valid(data))throw Error();acceptDevice(data);if(!data.vt)toast(T('GPU belleği bilinmiyor. Elle girebilirsin.','GPU memory unknown. Enter it manually.'))}
 catch{toast(T('Ölçüm alınamadı.','Measurement unavailable.'))}
}
window.chrome?.webview?.addEventListener('message',e=>receiveMeasurement(e.data));
document.addEventListener('click',e=>{
 if(e.target.closest('[data-op="measure"]')&&$('choice').open){
  $('choice').close();awaitingMeasurement=true;
  if(window.chrome?.webview)window.chrome.webview.postMessage('measure');
  else window.webkit?.messageHandlers?.atlas?.postMessage('measure');
 }
});

