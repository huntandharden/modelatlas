let catalogDate='2026-12-13',catalogVersion=400;
const baseSettings={...state};
function checkedHW(h){
 if(!valid(h))throw Error();
 const {cpu,gpu,vt,vf,rt,rf}=h;
 if(h.shared&&(vt!==rt||vf>Math.max(0,rf-2)||!Number.isFinite(h.cap??vf)||(h.cap??vf)>rt||(h.cap??vf)<vf))throw Error();
 return {cpu,gpu,vt,vf,rt,rf,shared:!!h.shared,...(h.shared?{cap:h.cap??vf}:{})};
}
function snapshot(name){
 const r=now();
 return {version:4,name,device:checkedHW(hw),source:origin,model:r.m.name,ctx:r.ctx,q:r.q,kv:state.kv,sessions:state.sessions,secondary:state.secondary,headroom:state.headroom,lang,level:state.level,use:state.use,theme:state.theme,os:state.os,space:+$('space').value,spill:+$('spill').value,card:+$('card').value,reserve:+$('reserve').value,extra:+$('moreRam').value};
}
function validateScenario(s){
 if(!s||s.version!==4||typeof s.name!=='string'||s.name.length>70||!catalog.some(m=>m.name===s.model)||!contexts.includes(s.ctx)||!quantizations.includes(s.q)||!['f16','q8_0','q4_0'].includes(s.kv)||![1,2,4,8,16].includes(s.sessions)||!['tr','en'].includes(s.lang)||![0,1,2].includes(s.level)||!['light','dark','system'].includes(s.theme)||!['Genel','Kod','Akıl yürütme'].includes(s.use)||!['Windows','macOS','Linux'].includes(s.os)||![0,1,2,4,8].includes(s.headroom)||![s.space,s.spill,s.reserve].every(v=>Number.isFinite(v)&&v>=0&&v<=1048576)||![0,8,16,24,32,48,64,96,128,192,256].includes(s.extra)||![s.card,s.secondary].every(i=>Number.isInteger(i)&&i<cards.length&&i>=-1)||s.card<0)throw Error();
 const result={};for(const k of ['version','name','model','ctx','q','kv','sessions','secondary','headroom','lang','level','use','theme','os','space','spill','card','reserve','extra'])result[k]=s[k];
 result.device=checkedHW(s.device);result.source=['Örnek profil','Simülasyon'].includes(s.source)?s.source:'Kayıtlı profil';return result;
}
function applyScenario(raw){
 const s=validateScenario(raw);
 hw=s.device;origin=s.source;activated=true;installInfo=[];installOS=null;
 for(const k of ['kv','sessions','headroom','level','use','os','secondary'])state[k]=s[k];
 state.model=catalog.findIndex(m=>m.name===s.model);
 lang=s.lang;$('language').value=lang;localize();chooseTheme(s.theme);
 for(const k of ['space','spill','card','reserve'])$(k).value=s[k];
 $('moreRam').value=s.extra;$('quant').value=s.q;$('context').value=s.ctx;
 $('query').value='';$('purpose').value='';selected=s.model;showProfile();switchView('run');
}
function remember(){
 if(!activated||!remembering)return;
 try{
  const active=now().m.local?null:snapshot('Last');
  localStorage.setItem(storageKey,JSON.stringify({active,stored:stored.filter(s=>!catalog.find(m=>m.name===s.model)?.local)}));
 }catch{remembering=false;toast(T('Tarayıcı kaydı engelledi. JSON dışa aktarımını kullan.','Storage blocked. Use JSON export.'))}
}
function downloadJSON(data,name){deliver(JSON.stringify(data,null,2),name)}
function profileButtons(){
 return rowButtons(action('profiles',T('Kayıtları aç','Saved profiles')),action('save',T('Senaryoyu kaydet','Save scenario')),action('forget',T('Yerel verileri temizle','Clear local data')));
}
function memoryToggle(){
 return `<label class="consent"><input type="checkbox" data-remember ${remembering?'checked':''}>${T('Bu tarayıcıda profilimi ve ayarlarımı hatırla','Remember my profile and settings in this browser')}</label><p>${T('Varsayılan kayıt yalnız bu sekmededir. İzin verirsen cihaz, seçili model, dil, tema ve kayıtlar saklanır. Yerel model dosyası, ücretler ve test içerikleri saklanmaz.','By default only this tab keeps your data. Opt in to store hardware, model selection, language, theme and saved scenarios. Model files, prices and test contents are excluded.')}</p>`;
}
function settings(){
 return panel(T('Görünüm','Appearance'),`<div class="inputgrid">${pick('level',T('Kullanıcı modu','Mode'),[[0,T('Temel','Basic')],[1,T('Gelişmiş','Advanced')],[2,T('Uzman','Expert')]])}${pick('theme',T('Tema','Theme'),[['light',T('Açık','Light')],['dark',T('Koyu','Dark')],['system',T('Sistem','System')]])}${pick('language','Dil / Language',[['tr','Türkçe'],['en','English']],lang)}</div>`+
 note(T('Temel görünümde beş ana bölüm bulunur. Diğer bölümlere Tüm araçlar ile ulaşabilirsin.','Basic mode shows five sections. All tools opens the full list.')))+
 panel(T('Profil ve kayıtlar','Profiles and storage'),memoryToggle()+profileButtons()+rowButtons(action('detect',T('Yeni donanım ölçümü','Measure again')),action('restart',T('Başlangıca dön','Start over'))))+
 panel(T('Katalog ve sürüm','Catalog and release'),line('ModelAtlas',releaseVersion+' · '+catalogDate)+line(T('Model sayısı','Models'),catalog.filter(m=>!m.local).length)+
 `<p>${T('Yerel model analizi, donanım karşılaştırması ve karar raporları.','Local model analysis, hardware comparisons and decision reports.')}</p>
 <p>${T('İmzalı katalog bu cihazda kaydedilir ve açılışta yeniden doğrulanır. Profil temizliği kataloğu ve sürüm kaydını silmez.','A signed import is stored here and reverified on startup. Clearing profiles keeps the catalog and version record.')}</p>${inputFile('catalogFile','.json',T('İmzalı katalog yükle','Load signed catalog'))}`);
}
function showProfiles(){
 dialog(T('Kayıtlarım','Saved profiles'),stored.map((s,i)=>line(esc(s.name)+'<small>'+esc(s.model)+'</small>',action('load-'+i,T('Aç','Open'))+action('remove-'+i,T('Sil','Delete')))).join('')+
 (!stored.length?note(T('Kayıt yok. Bir senaryo veya donanım ölçüm dosyası açabilirsin.','No saved profiles. Open a scenario or a hardware snapshot.')):'')+
 inputFile('loadScenario','.json',T('JSON dosyası seç','Select JSON file'))+rowButtons(action('snapshot',T('Donanım ölçümünü aç','Open hardware snapshot'))));
}
function bindTools(device){
 installOS=['macOS','Windows','Linux'].includes(device.os)?device.os:null;
 if(installOS)state.os=installOS;
 installInfo=installOS&&Array.isArray(device.tools)?device.tools.filter(x=>['ollama','llama-cli','llama-bench','lms','docker','mlx_lm.generate','vllm'].includes(x)):[];
}
function acceptDevice(o){
 if(o.shared){o.cap=o.vf;o.vf=Math.min(o.cap,Math.max(0,o.rf-2))}
 hw=checkedHW(o);rememberDevice(o);activated=true;origin='Yerel ölçüm';
 bindTools(o);
 
 $('reserve').value=hw.shared?2:fmtRaw(hw.vt-hw.vf);
 showProfile();switchView('home');
}
function fmtRaw(n){return Math.round(n*100)/100}
function startAtlas(){
 reset();showProfile();
 try{
  const pref=JSON.parse(localStorage.getItem(storageKey));
  if(pref&&Array.isArray(pref.stored)){
   stored=pref.stored.slice(0,20).map(validateScenario);remembering=true;
   if(pref.active){applyScenario(pref.active);return}
  }
 }catch{}
 chooseTheme(state.theme);switchView('home');
}
const decode64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
document.addEventListener('change',async e=>{
 const x=e.target;
 if(x.hasAttribute('data-remember')){
  remembering=x.checked;
  if(!remembering){try{localStorage.removeItem(storageKey)}catch{toast(T('Kayıt silinemedi. Uygulama verilerini denetleyin.','Unable to clear storage. Check app data.'))}}
  else remember();
  x.checked=remembering;
 }
 if(!['loadScenario','catalogFile'].includes(x.id)||!x.files.length)return;
 try{
  if(x.files[0].size>(x.id==='loadScenario'?32768:10000000))throw Error();
  const obj=JSON.parse(await x.files[0].text());
  if(x.id==='catalogFile')await loadSigned(obj);
  else{if(obj.version===4)applyScenario(obj);else if(valid(obj))acceptDevice(obj);else throw Error();$('choice').close()}
 }catch{toast(T('Dosya, sürüm veya imza doğrulanamadı.','Could not verify file, version or signature.'))}
});
document.addEventListener('click',e=>{
 const op=e.target.closest('[data-op]')?.dataset.op;if(!op)return;
 if(op==='profiles')showProfiles();
 if(op==='save')dialog(T('Senaryoyu kaydet','Save scenario'),`<label>${T('Kayıt adı','Name')}<input id="saveName" maxlength="70" value="${esc(now().m.name+' · '+now().ctx)}"></label>`+memoryToggle()+rowButtons(action('saveIt',T('Kaydet','Save'),'primary'),action('fileOut',T('JSON indir','Export JSON')))+(now().m.local?note(T('Yerel model yalnız bu sekmede kullanılabilir.','Local model is available in this tab only.')):''));
 if(op==='saveIt'||op==='fileOut'){
  const s=snapshot($('saveName').value.trim()||now().m.name);
  if(op==='fileOut'){if(!confirm(T('Bu dosyada cihaz ve ayar bilgileri bulunur. Kaydedilsin mi?','This file includes device and settings details. Save?')))return;if(now().m.local){toast(T('Önce yerel modeli yeniden yüklemen gerekir.','Reopen your local model before importing this scenario.'))}downloadJSON(s,'ModelAtlas-profile.json');return}
  stored.unshift(s);stored=stored.slice(0,20);remember();$('choice').close();toast(remembering&&!now().m.local?T('Bu cihazda kaydedildi.','Saved on this device.'):T('Bu oturumda kaydedildi.','Saved in this tab.'));
 }
 if(op.startsWith('load-')){applyScenario(stored[+op.slice(5)]);$('choice').close()}
 if(op.startsWith('remove-')){stored.splice(+op.slice(7),1);remember();showProfiles()}
 if(op==='restart'){activated=false;installInfo=[];switchView('home')}
 if(op==='forget')dialog(T('Yerel kayıtlar silinsin mi?','Clear local data?'),note(T('Profiller ve oturum verileri temizlenir. Katalog, uygulama önbelleği ve dışa aktarılan dosyalar kalır.','Clears profiles and session data. Catalog, runtime caches and exports remain.'))+rowButtons(action('erase',T('Temizle','Clear'))));
 if(op==='erase'){try{localStorage.removeItem(storageKey);location.reload()}catch{toast(T('Kayıt silinemedi.','Could not clear storage.'))}}
});
const plans=['A','B'];
let labSystems=[];
function labEnergy(s){
 const watts=s.h===hw?state.watts:state['lab'+s.key+'power'];
 if(!Number.isFinite(watts)||!validNumber('hours',0,24))return '—';
 const kwh=watts*state.hours*30/1000;
 return fmt(kwh)+' kWh'+(validNumber('tariff')?' · '+money(kwh*state.tariff):'');
}
function labSpeed(s){
 if(s.h===hw){const p=prediction(s.x);return p?fmt(p.tps)+' t/s':'—'}
 const n=state['lab'+s.key+'rate'];
 return n>0&&s.x.mode!=='no'&&s.x.weight<=s.space?fmt(n)+' t/s':'—';
}
document.addEventListener('click',e=>{
 const op=e.target.closest('[data-op]')?.dataset.op;
 if(op==='labCalc')renderStudio();
 if(op==='applyA'||op==='applyB'){
  const s=labSystems[op==='applyA'?1:2];
  if(!s)return;
  const x=snapshot('Lab '+s.key);Object.assign(x,{source:'Kayıtlı profil',device:s.h,q:s.q,ctx:s.ctx,kv:s.kv,sessions:s.sessions,space:s.space,secondary:-1,reserve:s.h.shared?2:fmtRaw(s.h.vt-s.h.vf)});
  try{applyScenario(x);origin='Simülasyon';installInfo=[];showProfile();refresh(false)}catch{toast(T('Profil sınırları aşıldı.','Profile limits exceeded.'))}
 }
});
function lab(r){
 const original=snapshot('Current');
 const setup=plans.map((key,i)=>{
  const prefix='lab'+key;
  const options=stored.map((s,k)=>['s'+k,s.name]);
  const source=state[prefix+'gpu']??String([12,19][i]);
  const base=String(source).startsWith('s')?stored[+source.slice(1)]:null;
  const h=base?{...base.device}:{...hw};
  const card=cards[Number(source)];
  if(card){h.shared=false;h.vt=card[1];h.gpu=card[0];h.vf=Math.max(0,h.vt-(hw.shared?2:hw.vt-hw.vf))}
  const amount=Number(state[prefix+'ram']||0);
  const priorTotal=h.rt;
  h.rt+=amount;h.rf+=amount;
  if(h.shared&&amount){
   // One physical pool. Preserve the existing Metal cap as a fraction of the pool.
   h.vt=h.rt;
   h.cap=Math.min(h.rt,(h.cap??h.vf)/priorTotal*h.rt);
   h.vf=Math.min(h.cap,Math.max(0,h.rf-2));
  }
  const ctx=+(state[prefix+'ctx']??base?.ctx??r.ctx),q=state[prefix+'q']||base?.q||r.q,sessions=+(state[prefix+'sessions']??base?.sessions??state.sessions),kv=state[prefix+'kv']||base?.kv||state.kv;
  const space=+(state[prefix+'space']??base?.space??original.space);
  const fields=pick(prefix+'gpu','GPU / '+T('profil','profile'),[[-1,T('Mevcut','Current')],...options,...cardsList()],source)+pick(prefix+'ram',h.shared?T('Ek birleşik bellek','Extra unified memory'):T('Ek RAM','Extra RAM'),[0,8,16,32,64,96,128,256].map(n=>[n,'+'+n+' GiB']),amount)+pick(prefix+'ctx',T('Bağlam','Context'),contexts.map(n=>[n,pretty(n)]),ctx)+pick(prefix+'q',tx('Nicemleme'),quantizations.map(x=>[x,x]),q)+pick(prefix+'sessions',T('Oturum','Sessions'),[1,2,4,8,16].map(n=>[n,n]),sessions)+pick(prefix+'kv','KV',['f16','q8_0','q4_0'].map(k=>[k,k]),kv)+pick(prefix+'space',T('Boş NVMe','Free NVMe'),[...new Set([space,16,32,64,128,256,512,1024,2048,4096])].map(n=>[n,n+' GiB']),space);
  const rates=num(prefix+'power',T('Ek güç (W)','Power (W)'),'',50000)+num(prefix+'rate',T('Hız (token/sn)','Speed (t/s)'));
  return {h,ctx,q,sessions,kv,space,fields:fields+rates,key,price:card?state.prices[+source]:null};
 });
 const systems=[{h:hw,ctx:r.ctx,q:r.q,sessions:state.sessions,kv:state.kv,space:original.space,key:T('Mevcut','Now')},...setup];
 const results=systems.map(s=>{
  const scale=s.sessions*({f16:1,q8_0:34/64,q4_0:18/64}[s.kv]);
  const all=catalog.map(m=>estimate(m,s.q,s.ctx,s.h,scale));
  return {...s,all,x:all[state.model],fits:all.filter(a=>a.mode!=='no'&&a.weight<=s.space).map(a=>a.m.name)};
 });
 labSystems=results;
 const rows=(label,fn)=>`<tr><th>${label}</th>${results.map(s=>`<td>${fn(s)}</td>`).join('')}</tr>`;
 const gains=s=>s.fits.filter(a=>!results[0].fits.includes(a));
 const losses=s=>results[0].fits.filter(a=>!s.fits.includes(a));
 const best=results.filter(s=>s.x.mode!=='no'&&s.x.weight<=s.space).sort((a,b)=>keys.indexOf(a.x.mode)-keys.indexOf(b.x.mode)||b.fits.length-a.fits.length)[0];
 return `<div class="duo">${setup.map(s=>panel(T('Senaryo ','Scenario ')+s.key,`<div class="inputgrid">${s.fields}</div>${rowButtons(action('labCalc',T('Hesapla','Calculate')),action('apply'+s.key,T('Etkinleştir','Apply')))}`)).join('')}</div>`+
 panel(T('Değişikliklerin etkisi','Impact'),note((best?T('Yerleşim ve kapsama göre tercih · ','By placement and coverage · ')+best.key:T('Hedef model için uygun seçenek yok.','No suitable option.'))+T('  ·  Aynı modeli karşılaştırır. Hız ve enerji ölçümü olmadan performans artışı varsayılmaz.','  ·  Same target model. No speed or energy gains assumed without measurements.'))+
 `<div class="scroll"><table><thead><tr><th>${r.m.name}</th>${results.map(s=>'<th>'+s.key+'</th>').join('')}</tr></thead><tbody>
 ${rows('GPU',s=>esc(s.h.gpu))}${results.some(s=>s.h.shared)?rows(T('Metal üst sınırı','Metal cap'),s=>s.h.shared?size(s.h.cap??s.h.vf):'—'):''}${rows('RAM / VRAM',s=>fmt(s.h.rt,1)+' / '+size(s.h.vt))}${rows(T('Ayar','Settings'),s=>s.q+' · '+s.ctx+' × '+s.sessions+' · '+s.kv)}
 ${rows(tx('Yerleşim'),s=>s.x.weight>s.space?T('Disk yetersiz','Low disk'):pill(s.x))}${rows(tx('Bellek'),s=>s.x.total?size(s.x.total):'—')}
 ${rows(T('Sığan modeller','Fits'),s=>s.fits.length+' / '+catalog.length)}${rows(T('Kazanım / kayıp','Gain / loss'),s=>'+'+gains(s).length+' / −'+losses(s).length)}
 ${rows(T('Tam GPU','Full GPU'),s=>s.all.filter(v=>v.mode==='gpu'&&v.weight<=s.space).length)}
 ${rows(T('Aylık enerji','Monthly energy'),labEnergy)}${rows(T('Hız · ölçüm veya giriş','Speed · result or input'),labSpeed)}
 ${rows(T('Darboğaz','Bottleneck'),s=>s.x.weight>s.space?'NVMe':s.x.mode==='gpu'?'—':s.x.mode==='no'?modeText(s.x):'VRAM')}
 ${rows(T('Kart teklifi','GPU quote'),s=>s.price?money(s.price):'—')}</tbody></table></div>`+
 '<p>'+T('Senaryo hızları elle girilir. Aylık enerji için maliyet ekranında saat ve elektrik fiyatını tanımla.','Scenario speeds are entered manually. Set hours and tariff in the cost calculator for monthly energy.')+'</p>'+
 results.slice(1).map(s=>`<details><summary>${s.key} · ${T('Model değişimleri','Model changes')}</summary><p>+ ${gains(s).join(', ')||'—'}</p><p>− ${losses(s).join(', ')||'—'}</p></details>`).join('')+
 rowButtons(go('advisor'),go('cost'),go('bench')));
}
