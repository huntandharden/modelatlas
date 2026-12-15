// ModelAtlas · Navigation and model planning
const state={model:catalog.findIndex(m=>m.name==='Qwen3-14B'),level:0,theme:'system',use:'Genel',currency:'TRY',prices:{},os:'Windows',sessions:1,kv:'f16',secondary:-1,headroom:2,goal:0};
const T=tr, studio=$('studio'), classic=['models','compare','disk'];
const pages=[
 ['home','Başlangıç','Home','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
 ['models','Model bul','Find a model','layers'],
 ['run','Çalıştırabilir miyim?','Can I run it?','M4 12l5 5L20 6M3 4h6m6 16h6'],
 ['advisor','Donanım danışmanı','Hardware advisor','cpu'],
 ['compare','GPU karşılaştır','Compare GPUs','gpu'],
 ['optimize','Bellek optimizasyonu','Memory optimizer','sliders'],
 ['disk','NVMe planı','NVMe planner','drive'],
 ['bench','Performans testi','Benchmarks','M2 13h5l3-8 4 14 3-6h5'],
 ['cost','Maliyet hesabı','Cost calculator','M4 2h16v20H4zM8 6h8M8 11h1m6 0h1M8 16h1m6 0h1'],
 ['trust','Güvenlik ve gizlilik','Security & privacy','shield'],
 ['runtime','Çalıştırma ortamı','Runtimes','M3 4h18v16H3zM7 9l3 3-3 3m6 0h4'],
 ['report','Raporlar','Reports','M5 2h10l4 4v16H5zM14 2v5h5M9 12h6m-6 5h4'],
 ['lab','Senaryo karşılaştır','What If Lab','sliders'],
 ['import','Kendi modelim','My model','drive'],
 ['quality','Kalite testleri','Model evaluations','bench'],
 ['setup','Kurulum rehberi','Setup guide','runtime'],
 ['settings','Ayarlar','Settings','M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 2v2m0 16v2M2 12h2m16 0h2']
];
pages.forEach(([id,,,d])=>paths[id]=paths[d]||d);
const nameOf=id=>{const p=pages.find(a=>a[0]===id);return T(p[1],p[2])};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const go=(id,title=nameOf(id),args='')=>`<button data-go="${id}" ${args}>${title} <i>${icon('right')}</i></button>`;
const options=(arr,v)=>arr.map(([k,t])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(t)}</option>`).join('');
const pick=(key,title,arr,v=state[key])=>`<label>${title}<select data-set="${key}">${options(arr,v)}</select></label>`;
const num=(key,title,val='',max=1e9,min=0)=>`<label>${title}<input type="number" min="${min}" max="${max}" step="any" data-set="${key}" value="${esc(state[key]??val)}" placeholder="—"></label>`;
const panel=(title,html,cls='')=>`<section class="panel box ${cls}"><h2>${title}</h2>${html}</section>`;
const line=(a,b)=>`<div class="fact"><span>${a}</span><b>${b}</b></div>`;
const note=(text,cls='note')=>`<p class="${cls}">${text}</p>`;
const rowButtons=(...buttons)=>`<div class="links">${buttons.join('')}</div>`;
const indexOfModel=m=>catalog.indexOf(m);
const now=()=>estimate(catalog[state.model],$('quant').value,+$('context').value,hw);
const cardName=([n,v])=>n+' · '+v+' GB';
const cardsList=()=>cards.map((c,i)=>[i,cardName(c)]);
const useCases=()=>['Genel','Kod','Akıl yürütme'].map(t=>[t,tx(t)]);
const selectedModel=m=>'data-id="'+indexOfModel(m)+'"';
function settingsBar(r){
 const models=catalog.map((m,i)=>[i,m.name]).sort((a,b)=>a[1].localeCompare(b[1],'en',{numeric:true}));
 return `<div class="panel target">${pick('model',T('Hedef model','Target model'),models)}
 ${pick('ctx',tx('Bağlam uzunluğu'),contexts.map(c=>[c,pretty(c)+' token']),r.ctx)}
 ${pick('q',tx('Nicemleme'),quantizations.map(q=>[q,q]),r.q)}${pill(r)}</div>`;
}
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
function chooseTheme(mode){
 state.theme=mode;
 document.documentElement.classList.toggle('dark',mode==='dark'||mode==='system'&&systemTheme.matches);
 themeButton();
}
systemTheme.addEventListener('change',()=>{if(state.theme==='system')chooseTheme('system')});
function gpuPlan(r){
 const need=r.weight+r.kv+1;
 const reserve=hw.shared?2:Math.max(0,hw.vt-hw.vf);
 const sorted=cards.slice().sort((a,b)=>a[1]-b[1]);
 const required=need+reserve+Number(state.headroom);
 return {need,reserve,required,min:sorted.find(c=>c[1]>=need+reserve),safe:sorted.find(c=>c[1]>=required)};
}
const invalid=r=>note(modeText(r)+' · '+advice(r)[1],'warn')+rowButtons(go('models'));
function checkFit(r){
 if(!hasModel(r))return invalid(r);
 const {need,min,safe,reserve}=gpuPlan(r),a=advice(r);
 const other=catalog.filter(m=>m!==r.m&&m.tag===r.m.tag&&m.params<=r.m.params).map(m=>estimate(m,r.q,r.ctx,hw)).filter(x=>x.mode==='gpu').sort((a,b)=>b.m.params-a.m.params).slice(0,3);
 const rec=quantizations.map(q=>estimate(r.m,q,r.ctx,hw));
 const details=`<div class="duo">${panel(r.m.name,pill(r)+note('<b>'+a[0]+'</b><br>'+a[1],r.mode==='no'?'warn':'note')+
 line(T('Tam GPU ihtiyacı','Full GPU need'),size(need))+line(T('Kullanılabilir GPU bütçesi','Available GPU budget'),size(budget(hw)))+
 line(T('Eksik GPU belleği','GPU deficit'),ceilSize(Math.max(0,need-budget(hw))))+
 line(T('GGUF disk alanı','GGUF storage'),ceilSize(r.weight))+
 line(T('Yalnız CPU için boş RAM','Available RAM for CPU only'),ceilSize(need+2))+
 (state.level===2?line(cacheLabel(),size(r.kv))+line(T('GPU katmanı','GPU layers'),(r.split??(r.mode==='gpu'?r.m.layers:0))+' / '+r.m.layers):'')+
 rowButtons(go('optimize'),go('report')))}
 ${panel(T('Donanım seçenekleri','Hardware choices'),gpuAdvice(r)+
 `<h3>${T('Aynı model, farklı hassasiyet','Same model, different precision')}</h3>`+
 rec.map(v=>`<button class="variant" aria-pressed="${r.q===v.q}" data-setq="${v.q}" ${v.weight?'':'disabled'}><b>${v.q}</b><span>${v.total?size(v.total):'—'}</span><span class="${v.mode}">${modeText(v)}</span></button>`).join('')+rowButtons(go('advisor'),go('runtime')))}</div>`;
 return details+panel(T('GPU’ya sığan daha küçük modeller','Smaller models that fit on GPU'),other.length?rowButtons(...other.map(x=>go('run',x.m.name+' · '+size(x.total),selectedModel(x.m)))):T('Bu ayarlarda daha küçük aday yok.','No smaller candidate at these settings.'))+sideBySide(r,other[0]?.m);
}
function sideBySide(r,alt){
 const id=state.rival!=null&&state.rival!==state.model?state.rival:alt?catalog.indexOf(alt):(state.model+1)%catalog.length;
 const b=estimate(catalog[id],r.q,r.ctx,hw);
 const names=catalog.map((m,i)=>[i,m.name]).filter(([i])=>i!==state.model).sort((a,b)=>a[1].localeCompare(b[1],'en',{numeric:true}));
 const rows=[r,b].map(v=>[v.m,pill(v),v.total?size(v.total):'—',v.weight?size(v.weight):'—',pretty(v.maxCtx)]);
 return panel(T('İki modeli karşılaştır','Compare two models'),pick('rival',T('Karşılaştırma modeli','Comparison model'),names,id)+
 table(['Model',tx('Yerleşim'),tx('Bellek'),'GGUF',T('Azami GPU bağlamı','Max GPU context')],rows)+rowButtons(go('run',T('İkinci modeli incele','Inspect second model'),selectedModel(b.m))));
}
function gpuAdvice(r){
 const {need,min,safe,reserve}=gpuPlan(r);
 const tight=cards.filter(c=>c[1]>=need&&c[1]<need+reserve).sort((a,b)=>b[1]-a[1])[0];
 const short=tight&&contexts.filter(c=>c<r.ctx&&r.weight+1+r.kv*c/r.ctx+reserve<=tight[1]).pop();
 const alternative=tight?note(tight[1]+T(' GB kartta diğer VRAM kullanımı en fazla ',' GB card · background VRAM use must stay within ')+size(Math.floor((tight[1]-need)*100)/100)+
 (short?T(' olmalı. Aynı arka plan yüküyle ',' at this context. With unchanged background use, try ')+pretty(short)+T(' token deneyin.',' tokens.')+rowButtons('<button data-apply="'+short+'" data-q="'+r.q+'">'+T('Bağlamı azalt','Reduce context')+'</button>'):T(' olmalı.','.'))):'';
 return line(T('En küçük kart örneği','Smallest example'),min?cardName(min):'—')+line(T('Pay bırakan örnek','With headroom'),safe?cardName(safe):'—')+alternative+
 `<p>${T('Diğer VRAM kullanımı ','Other VRAM use ')}${size(reserve)} · ${T('ek pay ','extra headroom ')}${size(+state.headroom)}. ${T('Yalnız kapasite karşılaştırılır.','Capacity comparison only.')}</p>`+
 (hw.rf<2?note(T('Ayrıca en az 2 GiB boş RAM gerekli.','At least 2 GiB available RAM also required.'),'warn'):'');
}
function advisor(r){
 if(!hasModel(r))return invalid(r);
 const {need,reserve,required}=gpuPlan(r);
 const alt=cards.map((c,i)=>({c,i,free:c[1]-reserve})).filter(a=>a.c[1]>=required).sort((a,b)=>a.free-b.free);
 const costs=Object.entries(state.prices).map(([i,v])=>({i:+i,c:cards[i],price:v+(+state.base||0)})).sort((a,b)=>a.price-b.price);
 const pickBest=costs.find(a=>a.price<=Number(state.budget)&&a.c[1]>=required&&hw.rf>=2);
 const budgetMessage=!costs.length||!validNumber('budget')?T('Bütçeyi ve kart fiyatlarını girin.','Enter your budget and card prices.'):
  hw.rf<2?T('Önce en az 2 GiB RAM boşaltın.','Free at least 2 GiB of RAM first.'):
  T('Bütçeyi ve seçilen bellek payını birlikte karşılayan teklif yok.','No quote meets both the budget and the selected VRAM headroom.');
 const quoteFit=c=>c[1]<need+reserve?modes.no:c[1]<required?T('Ek pay yetersiz','Insufficient headroom'):hw.rf<2?T('RAM düşük','Low RAM'):modes.gpu;
 const block=panel(T('Kart önerisi','Card recommendation'),pick('headroom',T('Ek güvenlik payı','Additional headroom'),[0,1,2,4,8].map(n=>[n,n+' GiB']))+gpuAdvice(r)+
 note(T('Bu hesap ayrı GPU varsayar. Satın almadan önce güç kaynağı, kasa, PCIe yuvası ve sürücü uyumunu kontrol edin.','Assumes a discrete GPU. Check power, case, PCIe slots and drivers before buying.'))+rowButtons(go('compare'),go('cost')));
 const second=panel(T('İki GPU senaryosu','Dual-GPU scenario'),pick('secondary',T('İkinci kart','Second card'),[[-1,T('Kart seçin','Select card')],...cardsList()])+
 (hw.shared||!hw.vt?note(T('İki ayrı kartı olan bir profil seçin.','Select a profile with discrete VRAM.'),'warn'):state.secondary<0?'':dual(r,need))+
 `<p>${T('Yaklaşık katman dağılımı, kart başına 1 GiB çalışma payı ve ikinci kartta 1 GiB arka plan kullanımı varsayılır. İki kartı destekleyen bir motor gerekir.','Approximate layer split with 1 GiB runtime per card and 1 GiB background use on card two. Requires a compatible multi-GPU backend.')}</p>`);
 return `<div class="duo">${block}${second}</div>`+panel(T('Bütçeye göre sistem planı','Plan a build by budget'),
 `<div id="quotes" class="inputgrid">${currencyField()}${num('budget',T('Toplam bütçe','Total budget'))}${num('base',T('GPU dışı parçalar','Other components'),0)}
 ${pick('quoteGPU',T('Fiyat girilecek kart','GPU to price'),cardsList(),state.quoteGPU??0)}${num('quote',T('Kart fiyatı','Card price'))}<button class="primary" data-action="quote">${T('Teklif ekle / güncelle','Add or update quote')}</button></div><div id="quoteError" role="status"></div>`+
 note(pickBest?T('Bütçeye uyan en düşük toplam · ','Lowest eligible total · ')+cardName(pickBest.c)+' · '+money(pickBest.price):budgetMessage,pickBest||!costs.length?'note':'warn')+
 costs.map(a=>line(cardName(a.c),money(a.price)+' · '+quoteFit(a.c)+` <button data-delete="${a.i}">${T('Sil','Remove')}</button>`)).join(''))+
 panel(T('Seçilen payı karşılayan kartlar','Cards meeting the selected headroom'),alt.map(a=>line(cardName(a.c),size(a.free-need)+T(' kalır',' left'))).join('')||T('Seçilen payı karşılayan tek kart yok.','No single card meets the selected headroom.'));
}
function dual(r,need){
 const layer=(need-1)/r.m.layers;
 const a=Math.min(r.m.layers,Math.max(0,Math.floor((hw.vf-1)/layer))),b=Math.max(0,Math.floor((cards[state.secondary][1]-2)/layer));
 return line(T('Katman dağılımı','Layer allocation'),a+' + '+Math.min(b,r.m.layers-a)+' / '+r.m.layers)+note(hw.rf<2?T('RAM düşük','Low RAM'):a>=r.m.layers?T('İlk kart tek başına yeterli.','First card alone fits.'):a+b>=r.m.layers?T('Tahmini kapasite yeterli.','Estimated capacity fits.'):T('Katmanlar iki karta sığmıyor.','Not all layers fit.'));
}
function optimizer(r){
 if(!hasModel(r))return invalid(r);
 const factor=activeScale();
 const vals=[];
 for(const q of quantizations)for(const ctx of contexts.filter(c=>c<=r.ctx&&c<=r.m.ctx)){
  const v=estimate(r.m,q,ctx,hw,factor);
  if(v.total)vals.push(v);
 }
 const rank=v=>100*keys.indexOf(v.mode)+(state.goal===0?10*Math.log2(r.ctx/v.ctx)-quantizations.indexOf(v.q):10*(3-quantizations.indexOf(v.q))+Math.log2(r.ctx/v.ctx));
 vals.sort((a,b)=>rank(a)-rank(b));
 const v=vals.find(a=>a.ctx===r.ctx&&a.q===r.q);
 return panel(T('Bu bilgisayar için optimize et','Optimize for my computer'),`<div class="inputgrid">${pick('goal',T('Öncelik','Priority'),[[0,T('Uzun bağlam','Long context')],[1,T('Yüksek hassasiyet','Higher precision')]])}
 ${pick('sessions',T('Eş zamanlı oturum','Parallel sessions'),[1,2,4,8,16].map(n=>[n,n]))}
 ${pick('kv',T('KV önbelleği','KV cache'),[['f16','FP16'],['q8_0','Q8_0'],['q4_0','Q4_0']])}</div>`+
 note(T('Oturumlar ağırlıkları paylaşır. KV alanı oturum sayısıyla artar. Bu ayarlar rapora ve tüm analizlere uygulanır. Motor desteğini kontrol edin.','Weights are shared, KV scales by session count. Settings apply across all analyses and reports. Check backend support.'))+
 metrics([['KV',size(v.kv),state.kv],[tx('Bellek'),size(v.total),modeText(v)],[T('GPU katmanı','GPU layers'),v.split??(v.mode==='gpu'?v.m.layers:0),'/ '+v.m.layers],[T('Denenen ayar','Scenarios'),vals.length,T('Bellek tahmini','Estimates')]])+
 `<h3>${T('GPU öncelikli seçenekler','GPU-first options')}</h3>`+vals.slice(0,6).map(x=>line(x.q+' · '+pretty(x.ctx)+' token',size(x.total)+' · '+modeText(x)+(x.mode==='no'?'':` <button data-apply="${x.ctx}" data-q="${x.q}">${T('Burada dene','Try here')}</button>`))).join('')+
 rowButtons(go('disk'),go('run'),go('report')));
}
