const readings=new Map();
let lastDevice=null,lastPlan=null;
function rememberDevice(o){
 const devices=Array.isArray(o.devices)?o.devices.slice(0,12).filter(d=>typeof d.name==='string'&&d.name.length<=100&&[d.total,d.free].every(n=>Number.isFinite(n)&&n>=0&&n<=4096)&&d.free<=d.total):[];
 lastDevice={hw,devices,at:Date.now(),capSource:o.capSource==='metal',limit:o.limited===true,psi:Number.isFinite(o.psi)&&o.psi>=0&&o.psi<=100?o.psi:null};
}
const activeDevice=()=>lastDevice?.hw===hw?lastDevice:null;
const unknownGPU=()=>origin==='Yerel ölçüm'&&hw.gpu==='GPU'&&!hw.vt;
const needGpu=r=>r.weight+r.kv+1;
const tight=(margin,total)=>margin<Math.max(.5,total*.05);
function placement(r){
 if(!hasModel(r))return '';
 const left=budget(hw)-needGpu(r),status=unknownGPU()?T('GPU belleği okunamadı','Unknown GPU memory'):
 left<0?T('GPU belleği eksik','GPU shortfall'):tight(left,budget(hw))?T('Sınıra yakın','Narrow margin'):T('GPU payı','GPU headroom');
 const d=activeDevice(),rate=measured.get(signature(r));
 const provenance=d?Math.floor((Date.now()-d.at)/60000)+T(' dk önce alındı',' min since import'):profileLabel();
 return `<div class="atlasstrip"><div><small>${esc(provenance)}</small><strong>${status}${unknownGPU()?'':' · '+pretty(Math.round(Math.abs(left)*1024))+' MiB'}</strong></div><div><small>${T('Tam GPU tahmini','Full GPU estimate')}</small><strong>${fmt(needGpu(r),3)} GiB</strong></div><div><small>${T('Çalışma motoru','Runtime')}</small><strong>${rate?T('Koşullar eşleşti','Metadata matched'):T('Doğrulanmadı','Unverified')}</strong></div></div>`;
}
function freeOptions(r){
 if(unknownGPU())return [];
 const options=[];
 for(const q of [r.q,...quantizations.filter(t=>t!==r.q)]){
  for(const kv of [state.kv,...['f16','q8_0','q4_0'].filter(t=>t!==state.kv)]){
   const cfg=estimate(r.m,q,r.ctx,hw,state.sessions*({f16:1,q8_0:34/64,q4_0:18/64}[kv]));
   if(cfg.mode!=='gpu')continue;
   const left=budget(hw)-needGpu(cfg);
   options.push({q,kv,left,safe:left>=state.headroom&&!tight(left,budget(hw)),change:(q!==r.q?2:0)+(kv!==state.kv?1:0)});
  }
 }
 return options.sort((a,b)=>Number(b.safe)-Number(a.safe)||a.change-b.change||b.left-a.left);
}
function allocation(r,devices){
 const per=(r.weight+r.kv)/r.m.layers;
 let remaining=r.m.layers;
 return devices.map(d=>{
  const use=Math.max(0,Math.min(remaining,Math.floor((d.free-1)/per)));
  remaining-=use;
  return {...d,use,remaining};
 });
}
function hardwareList(r){
 const d=activeDevice(),devs=d?.devices||[];
 const approx=d?(d.limit?T('cgroup sınırı uygulandı. Hedef motor farklı bir grupta olabilir.','Process cgroup limit applied. The engine may be in another group.'):
 hw.shared?d.capSource?T('Metal önerisi ve boş RAM birlikte sınırlandı.','Metal working set capped by available RAM.'):T('Birleşik bellek tahmini.','Unified memory estimate.'):''):'';
 const moe=r.m.arch.includes('moe')||r.m.arch==='mixtral';
 const active=r.m.name.match(/-A(\d+)B/i);
 let info=approx?note(approx):'';
 if(moe)info+=note(T('MoE · Tüm uzmanların ağırlığı bütçede. Etkin parametre etiketi ','MoE · Budget includes all experts. Active parameter label ')+(active?active[1]+'B':'—')+T('. Yoğun model hız formülü uygulanmaz.','. Dense speed estimate disabled.'));
 if(devs.length){
  const split=allocation(r,devs.filter(g=>g.free>0));
  info+=devs.map(g=>line(esc(g.name),g.total?(g.known===false?'?':size(g.free))+' / '+size(g.total):T('Bellek bilinmiyor','Memory unknown'))).join('');
  if(split.length>1){
   info+=line(T('Tahmini katmanlar','Estimated layers'),split.map(d=>d.use).join(' + ')+' / '+r.m.layers)+
    note(T('Kart başına 1 GiB ayrıldı. Katmanlar eşit varsayıldı. Motor, bağlantı ve sürücü uyumluluğunu doğrula.','Assumes equal layers and 1 GiB per card. Check the backend, interconnect and drivers.'));
  }
 }
 const candidates=hw.shared?'Metal · MLX (Apple Silicon)':/NVIDIA|GeForce|RTX/i.test(hw.gpu)?'CUDA · Vulkan':/AMD|Radeon/i.test(hw.gpu)?'ROCm · Vulkan':/Intel|Arc /i.test(hw.gpu)?'SYCL · Vulkan':'CPU';
 return info+line(T('Kontrol edilecek motorlar','Backends to check'),candidates)+note(T('Destek denetlenmedi. MLX ayrı ağırlıklar gerektirir.','Support unverified. MLX requires separate weights.'));
}
function targetView(r){
 if(!hasModel(r))return '';
 const options=freeOptions(r),need=needGpu(r),goal=state.rateGoal,rate=measured.get(signature(r)),costs=[];
 const add=(text,price)=>{if(Number.isFinite(price)&&price>0&&(!Number.isFinite(state.budget)||price<=state.budget))costs.push({text,price})};
 for(const [id,cost] of Object.entries(state.prices)){
  const c=cards[id];if(!c||hw.rf<2)continue;
  if(c[1]>=gpuPlan(r).required)add(cardName(c),cost+(state.base||0));
  if(!hw.shared&&hw.vf>1&&hw.vf<need&&allocation(r,[{free:Math.max(0,hw.vf-state.headroom)},{free:c[1]-1}])[1].remaining===0)add('+ '+cardName(c)+' · '+T('ikinci kart','second card'),cost+(state.base||0));
 }
 const ramGap=Math.max(0,Math.ceil(need+2+state.headroom-hw.rf));
 if(!hw.shared&&ramGap&&Number.isInteger(state.ramPackage)&&state.ramPackage>=ramGap)add('+'+state.ramPackage+' GiB RAM · CPU',state.ramCost);
 costs.sort((a,b)=>a.price-b.price);
 const price=costs[0];
 const reason=rate&&goal?rate.tps>=goal?T('Etkin ayar hız hedefini karşıladı.','The active run met your speed goal.'):T('Etkin ayar hız hedefinin altında.','Active run below target.'):T('Hız hedefi için eşleşen ölçüm gerekli.','A matched run is needed for a speed target.');
 const best=options.find(c=>c.safe);
 const alternatives=catalog.filter(m=>m!==r.m&&m.tag===r.m.tag).map(m=>estimate(m,r.q,r.ctx,hw)).filter(x=>x.mode==='gpu'&&budget(hw)-needGpu(x)>=state.headroom).sort((a,b)=>b.m.params-a.m.params).slice(0,3);
 return panel(T('Hedefi koruyan en küçük değişiklik','Smallest change for your target'),
 line(esc(r.m.name),pretty(r.ctx)+' tokens · '+cacheLabel())+
 `<div class="inputgrid">${num('rateGoal',T('Hedef token/sn','Target tokens/s'),'',100000,0.01)}${num('ramPackage',T('Ek RAM paketi (GiB)','RAM kit (GiB)'),'',4096,1)}${num('ramCost',T('RAM fiyatı','RAM price')+' · '+state.currency,'',1e9,.01)}<button data-action="compute">${T('Karşılaştır','Compare')}</button></div>`+
 note(reason)+
 (best?note(T('Önce bu ayarı dene · ','Try this first · ')+best.q+' · KV '+best.kv):note(T('Seçilen payı ve dar bellek uyarısını birlikte karşılayan ücretsiz ayar yok.','No free option clears both the chosen reserve and the narrow-margin check.'),'warn'))+
 options.slice(0,4).map(v=>line(v.q+' · KV '+v.kv,size(v.left)+(v.safe?'':T(' · düşük pay',' · low reserve'))+` <button data-plan="${v.q},${v.kv}">${T('Dene','Try')}</button>`)).join('')+
 (lastPlan?.model===r.m.name?rowButtons(action('undoGoal',T('Önceki ayar','Undo changes'))):'')+
 note(T('Bağlam ve oturum sayısı sabit. KV desteği ve kaliteyi motorunda kontrol et.','Context and session count stay fixed. Check runtime support and quality before switching KV.'))+
 (price?line(T('En düşük kapasite teklifi','Lowest capacity quote'),price.text+' · '+money(price.price))+note(T('Bu tutar hız veya donanım uyumluluğu garantisi vermez.','Price covers capacity only. Check speed and physical compatibility.')):note(T('Bütçe ve ekran kartı fiyatlarını aşağıdan ekle.','Add budget and GPU quotes below.')))+
 (alternatives.length?rowButtons(...alternatives.map(x=>go('run',esc(x.m.name),selectedModel(x.m)))):''));
}
function engineInput(r){
 const reads=readings.get(signature(r))||[],sample=measured.get(signature(r)),tests=sample?.samples||[];
 const predicted=state.bandDevice===hw.gpu&&Number.isFinite(state.band)&&state.band>0&&r.mode==='gpu'&&state.sessions===1&&!r.m.arch.includes('moe')&&r.m.arch!=='mixtral'?state.band/(r.weight+r.kv):null;
 const delta=sample&&predicted?line(T('Bant genişliği tahmin hatası','Bandwidth estimate error'),fmt(100*(predicted-sample.tps)/sample.tps,1)+'%'):'';
 const stats=tests.length?line(T('Tekrar · en düşük / en yüksek','Repeats · min / max'),tests.length+' · '+fmt(Math.min(...tests))+' / '+fmt(Math.max(...tests))+' t/s'):'';
 return panel(T('Motorla karşılaştır','Compare with runtime'),
 line('ModelAtlas · GPU',hasModel(r)?size(needGpu(r)):'—')+
 note(T('Ollama /api/ps JSON veya LM Studio tahminini girin. Ham sonuçlar yalnızca karşılaştırma içindir.','Paste Ollama /api/ps JSON or enter the LM Studio estimate. Raw data is for comparison only.'))+
 `<div class="inputgrid"><label>Ollama JSON<textarea id="engineJson" maxlength="131072" rows="3"></textarea></label><label>LM Studio · GPU GiB<input id="lmsGiB" min=".001" max="4096" step="any" type="number"></label></div>`+
 rowButtons(action('engines',T('Sonuçları karşılaştır','Compare values')),action('identity',T('Ölçüm koşullarını göster','View run metadata')))+
 reads.map(v=>line(esc(v.name),size(v.value)+' · Δ '+fmt(v.value-needGpu(r))+' GiB')).join('')+
 (sample?line(T('İlk token','First token'),sample.ttft?fmt(sample.ttft)+' ms':'—')+delta+stats+note(esc(sample.provenance)):'')+
 note(T('ModelAtlas tam GPU bütçesiyle fark gösterilir. Kısmi yükleme doğrudan karşılaştırılamaz.','Delta uses full GPU placement. Partial offload is not directly comparable.')));
}
function nvmeEvidence(r){
 const p=pressure(r,hw),d=activeDevice(),s=measured.get(signature(r));
 const throughput=Number.isFinite(state.readSpeed)&&state.readSpeed>0?state.readSpeed:0;
 const duration=throughput&&p&&Number.isFinite(p.gap)&&p.gap>0?p.gap*1024/throughput:0;
 return panel(T('Seçili model ve disk baskısı','Selected model and disk pressure'),
 line(esc(r.m.name),p&&Number.isFinite(p.gap)?size(p.gap):T('Çalışma belleği yetersiz','Insufficient working memory'))+
 (duration?line(T('Açığı bir kez okuma tahmini','One pass over the gap'),fmt(duration)+' s')+note(T('Seçtiğin dosyada ölçülen hız kullanıldı. Önbellek ve tekrarlı okumalar süreyi değiştirebilir.','Uses the selected file read speed. Caching and repeated reads affect timing.')):rowButtons(go('bench',T('Dosya hızını ölç','Measure file reads'))))+
 line(T('Bellek beklemesi · son 10 sn','Memory stall · last 10s'),d?.psi!=null?fmt(d.psi)+'%':'—')+
 line(T('Yükleme / ilk token','Load / first token'),(s?.load?fmt(s.load)+' s':'—')+' / '+(s?.ttft?fmt(s.ttft)+' ms':'—'))+
 note(T('Disk ölçümünden üretim hızı çıkarılmaz. Çalışma belleği açığını önce bağlam veya RAM ile azalt.','Disk speed cannot establish token throughput. Reduce working memory pressure with context or RAM first.')));
}
function securityCenter(r){
 const age=Math.floor((Date.now()-Date.parse(catalogDate))/86400000);
 return panel(T('Güvenlik ve gizlilik','Security & privacy'),line('ModelAtlas',releaseVersion)+
 line(T('Katalog','Catalog'),catalogVersion+' · '+catalogDate+' · '+Math.max(0,age)+T(' gün',' days'))+
 line(T('Kaynak','Source'),updateMode==='verified'?T('İmza doğrulandı','Signature verified'):T('Gömülü katalog','Bundled catalog'))+
 line(T('Profil kaydı','Profile storage'),remembering?T('Açık','On'):T('Kapalı','Off'))+
 line(T('Model lisansı','Model license'),r.m.license&&r.m.license!=='other'?esc(r.m.license):T('Kaynağı incele','Review source'))+
 line(T('Ek inceleme gereken lisanslar','License labels to review'),catalog.filter(m=>!m.local&&(!m.license||m.license==='other')).length)+
 note(T('Donanım ölçümü işlemciyi, bellekleri ve mevcutsa kartları okur. Ağ taraması ve komut çalıştırma yok. Katalog özeti aşağıdadır.','Measurement reads CPU, memory and available GPUs. No service scans or engine execution. Catalog digest below.'))+
 '<code>'+catalogHash+'</code>'+inputFile('verifyRelease','',T('Paket veya uygulama dosyası','Package or application file'))+
 inputFile('verifySig','.sig',T('Ayrı proje imzası','Detached project signature'))+rowButtons(action('verifyRelease',T('İmzayı doğrula','Verify signature')),go('settings'))+'<p id="verifyStatus" role="status"></p>');
}
async function checkArtifact(){
 const file=$('verifyRelease').files[0],sig=$('verifySig').files[0],out=$('verifyStatus');
 try{
  if(!file||!sig||file.size>128*1024*1024||sig.size>80)throw Error();
  const bytes=new Uint8Array(await sig.arrayBuffer());
  if(bytes[0]!==48||bytes[1]!==bytes.length-2)throw Error();
  let pos=2;
  const pair=new Uint8Array(64);
  for(let i=0;i<2;i++){
   if(bytes[pos++]!==2)throw Error();
   const n=bytes[pos++];if(!n||n>33||bytes[pos]>127||pos+n>bytes.length||(n>1&&bytes[pos]===0&&bytes[pos+1]<128))throw Error();
   const part=bytes.slice(pos+(bytes[pos]===0?1:0),pos+n);
   if(part.length>32)throw Error();pair.set(part,(i+1)*32-part.length);pos+=n;
  }
  const k=await crypto.subtle.importKey('spki',decode64('PUBLISHER_SPKI'),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const raw=await file.arrayBuffer();
  if(pos!==bytes.length||!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,pair,raw))throw Error();
  out.textContent=T('Proje imzası doğrulandı · ','Project signature verified · ')+await hexDigest(raw);
 }catch{out.textContent=T('İmza doğrulanamadı. İki dosyayı da kontrol et. Sınır 128 MiB.','Signature not verified. Check both files. Limit 128 MiB.')}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const op=b.dataset.op,r=now();
 if(b.dataset.plan){
  const [q,kv]=b.dataset.plan.split(',');
  if(!freeOptions(r).some(x=>x.q===q&&x.kv===kv))return;
  lastPlan={q:r.q,kv:state.kv,model:r.m.name};$('quant').value=q;state.kv=kv;refresh(false);
 }
 if(op==='undoGoal'&&lastPlan?.model===r.m.name){$('quant').value=lastPlan.q;state.kv=lastPlan.kv;lastPlan=null;refresh(false)}
 if(op==='identity')dialog(T('Ölçüm koşulları','Run metadata'),note(T('Ölçüm yalnız bu koşullarda alındıysa kayda atlas alanı olarak ekle. Motor sürümü ve tarih de gereklidir.','Use as the atlas field only for a run under these conditions. Engine version and timestamp are required.'))+'<code>'+esc(JSON.stringify(runIdentity(r),null,2))+'</code>');
 if(op==='verifyRelease')checkArtifact();
 if(op==='engines'){
  try{
   const raw=$('engineJson').value.trim(),lms=$('lmsGiB'),arr=[];
   if(raw)for(const o of JSON.parse(raw).models.slice(0,32)){
    if(typeof o.model!=='string'||!Number.isFinite(o.size_vram)||o.size_vram<0||o.size_vram>4096*GiB)throw Error();
    arr.push({name:'Ollama · '+o.model.slice(0,100)+' · '+String(o.context_length??'?').slice(0,10),value:o.size_vram/GiB});
   }
   if(!lms.reportValidity())return;
   if(lms.value)arr.push({name:'LM Studio',value:lms.valueAsNumber});
   if(!arr.length)throw Error();readings.set(signature(r),arr);renderStudio();
  }catch{toast(T('Geçerli bir ölçüm girin.','Enter a valid reading.'))}
 }
});

