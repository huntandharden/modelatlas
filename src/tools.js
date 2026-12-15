const currencyField=()=>pick('currency',T('Para birimi','Currency'),['TRY','USD','EUR','GBP'].map(v=>[v,v]));
const money=n=>n.toLocaleString(T('tr-TR','en-US'),{style:'currency',currency:state.currency});
const measured=new Map(),checks=new Map();
const signature=r=>JSON.stringify([r.m.name,r.q,r.ctx,hw.gpu,hw.cpu,hw.vt,hw.rt,hw.vf,hw.rf,!!hw.shared,state.kv,state.sessions,r.m.sha,state.os,r.split||0,state.secondary]);
function validNumber(k,min=0,max=1e9){return Number.isFinite(state[k])&&state[k]>=min&&state[k]<=max}
function totals(){
 if(!['watts','tariff','hours','purchase','inTokens','outTokens','apiIn','apiOut'].every(k=>validNumber(k))||state.hours>24)return null;
 const power=state.watts/1000*state.hours*30;
 const tokens=state.inTokens+state.outTokens;
 const local=power*state.tariff,cloud=(state.inTokens*state.apiIn+state.outTokens*state.apiOut)/1e6;
 return {power,local,cloud,unit:tokens?local*1e6/tokens:null,months:tokens&&cloud>local?state.purchase/(cloud-local):null};
}
function cost(){
 const t=totals();
 return panel(T('Yerel kullanım ve bulut API','Local inference and cloud API'),`<p>${T('Güncel tarifenizi, bilgisayarın prizden çektiği ek gücü ve aynı iş yükünün API fiyatlarını girin. Para birimini değiştirirseniz fiyat alanları temizlenir.','Enter your tariff, incremental wall power and API prices for the same workload. Switching currency clears monetary inputs.')}</p>
 <div class="inputgrid">${currencyField()}${num('purchase',T('İlk yatırım','Initial investment'))}${num('watts',T('Ek güç (W)','Extra power (W)'),'',50000)}${num('hours',T('Saat / gün','Hours / day'),'',24)}${num('tariff',T('Birim fiyat / kWh','Price per kWh'))}
 ${num('inTokens',T('Aylık giriş tokenı','Monthly input tokens'))}${num('outTokens',T('Aylık çıkış tokenı','Monthly output tokens'))}${num('apiIn',T('API / 1M giriş','API / 1M input'))}${num('apiOut',T('API / 1M çıkış','API / 1M output'))}</div><button class="primary" data-action="compute">${T('Hesapla','Calculate')}</button>`+
 (t?metrics([[T('Aylık elektrik','Monthly power'),money(t.local),fmt(t.power)+' kWh'],['API',money(t.cloud),T('Aylık','Per month')],[T('Yerel / 1M token','Local / 1M tokens'),t.unit==null?'—':money(t.unit),T('Elektrik','Electricity')],[T('Geri ödeme','Payback'),t.months==null?'—':fmt(t.months,1),T('Ay','Months')]])+
 line(T('Yıllık elektrik','Annual electricity'),money(t.local*12))+line(T('Yıllık API','Annual API'),money(t.cloud*12))+
 note(T('30 günlük ay ve sabit kullanım varsayılır. Bakım, fiyat değişimi ve amortisman dahil değildir.','Assumes 30-day months and constant usage. Excludes maintenance, price changes and depreciation.')):
 note(T('Hesap için tüm alanları doldurun. Mevcut donanım için ilk yatırım 0 olabilir.','Fill in all fields. Enter zero investment for existing hardware.'))));
}
function bench(r){
 if(!hasModel(r))return invalid(r);
 const sample=measured.get(signature(r));
 const summary=sample?line(T('Üretim','Generation'),fmt(sample.tps)+' token/s')+line(T('Girdi işleme','Prompt processing'),sample.prompt?fmt(sample.prompt)+' token/s':'—')+line(T('Yükleme','Loading'),sample.load==null?'—':fmt(sample.load)+' s')+
 line(T('500 token tahmini','500-token estimate'),fmt(500/sample.tps)+' s')+note(T('Dış ölçüm · ','Imported measurement · ')+esc(sample.source)):note(T('Ölçüm yok. Bellek kapasitesinden token hızı çıkarılmaz.','No measurement. Memory capacity does not determine token speed.'));
 return `<div class="duo">${panel(T('Model ölçümü','Inference measurement'),summary+
 '<p>'+T('Ollama veya llama-bench JSON seçin. Koşulları eksik olan ölçümler yalnızca referanstır.','Choose Ollama or llama-bench JSON. Results with incomplete metadata are reference only.')+'</p>'+
 `<input type="file" id="sample" aria-label="${T('Model performans ölçümünü JSON dosyasından içe aktar','Import model benchmark from JSON')}" accept=".json"><div id="sampleResult" role="status"></div>`+
 (sample?rowButtons(go('report'),`<button data-action="clearSample">${T('Ölçümü kaldır','Unlink')}</button>`):''))}
 ${panel(T('Yerel kaynak testi','Local resource test'),`<p>${T('Tarayıcı içinde kısa bir CPU ve bellek kopyalama testi yapar. Sonuçlar yalnızca bu tarayıcıdaki işlem için geçerlidir.','Run a short CPU and memory copy test in this browser. Results apply only to this workload.')}</p>
 <div id="localResult">${localSummary()}</div><div class="links"><button data-action="local">${T('Yerel testi başlat','Run local test')}</button></div>
 <h3>${T('Dosya okuma testi','File read test')}</h3><p>${T('Seçilen dosyadan en çok 128 MiB okunur. İşletim sistemi önbelleği sonucu etkiler.','Reads up to 128 MiB from a selected file. OS caching affects results.')}</p><input id="readFile" type="file" aria-label="${T('Okuma hızı testi için dosya seç','Choose a file for the read speed test')}"><div id="diskTest"></div>`)}</div>`;
}
function localSummary(){
 return (state.local?line(T('Kopyalama','Copy throughput'),fmt(state.local.copy)+' GiB/s')+line(T('CPU · 10M tamsayı işlemi','CPU · 10M integer steps'),fmt(state.local.cpu)+' ms'):'')+
 (state.readSpeed?line(T('Dosya okuma','File read'),fmt(state.readSpeed)+' MiB/s'):'');
}
async function localTest(b){
 b.disabled=true;
 await new Promise(resolve=>setTimeout(resolve,40));
 const a=new Uint8Array(16*1024*1024).fill(127),dest=new Uint8Array(a.length);
 let t=performance.now();
 for(let i=0;i<32;i++)dest.set(a);
 const copy=.5*1000/Math.max(.01,performance.now()-t);
 t=performance.now();let x=dest[2];
 for(let j=0;j<1e7;j++)x=Math.imul(x^j,16777619);
 state.local={cpu:performance.now()-t,copy,checksum:x};
 b.disabled=false;if($('localResult'))$('localResult').innerHTML=localSummary();
}
function trust(r){
 const m=r.m,files=m.files[r.q]||[];
 return panel(T('Dosya ve kaynak denetimi','File and source review'),line(T('Model yapılandırması','Model configuration'),m.source)+line(T('GGUF yayıncısı','GGUF publisher'),m.repo)+line(T('GGUF depo lisans etiketi','GGUF repository license tag'),esc(m.license||'—'))+
 note(T('Lisans etiketi ticari kullanım onayı vermez. Kaynak model ve türev koşullarını ayrıca inceleyin. SHA-256 eşleşmesi yalnızca yayımlanan dosyayla aynı içeriği doğrular.','A license tag is not clearance for commercial use. Review the source and derivative terms. Matching SHA-256 proves only that the bytes match the published file.'))+
 `<code>https://huggingface.co/${m.repo}/tree/${m.sha}
https://huggingface.co/${m.source}/tree/${m.rev}</code>
<h3>${T('SHA-256 karşılaştırması','SHA-256 comparison')}</h3><p>${T('Her parça için yerel dosyanın özetini girin. Paketteki isteğe bağlı dogrula.py büyük dosyaları parça parça okur.','Enter the local digest of each part. The optional dogrula.py in the ZIP reads large files in chunks.')}</p>`+
 (files.map((f,i)=>`<div class="hash"><b>${f.file}</b> · ${size(f.size/GiB)}<code>${f.hash}</code><label>SHA-256<input data-hash="${i}" maxlength="64" autocomplete="off" value="${esc(checks.get(f.hash)||'')}"></label><div role="status">${hashStatus(f)}</div></div>`).join('')||invalid(r))+
 `<h3>${T('Gizlilik sınırları','Privacy boundaries')}</h3><p>${T('Bu sayfa model kodu çalıştırmaz. Harici araçların telemetrisi, uzaktan kod davranışı ve modelin güvenilirliği doğrulanmadı. Tarayıcıda profil kaydı isteğe bağlıdır.','This page executes no model code. Third-party telemetry, remote code behavior and model trust have not been verified. Browser profile storage is optional.')}</p>`);
}
function hashStatus(f){
 const v=checks.get(f.hash);
 return !v?T('Kontrol edilmedi','Unchecked'):v===f.hash?T('Özet eşleşti','Hash matches'):v.length===64?T('Eşleşmedi · Dosyayı kullanmadan önce kaynağı kontrol edin.','Mismatch · Check the source before use.'):T('64 onaltılık karakter girin.','Enter 64 hexadecimal characters.');
}
function runtime(r){
 const reason=previewReason(r),mac=state.os==='macOS',files=r.m.files[r.q]||[],f=files[0]?.file.split('/').pop();
 const rows=[
 ['llama.cpp',T('GGUF için başlangıç seçeneği. Mimari ve GPU desteğini kontrol edin.','Start with GGUF. Check architecture and GPU support.')],
 ['Ollama',T('GGUF dosyasını Modelfile ile içe aktarma.','Import GGUF using a Modelfile.')],
 ['LM Studio',T('Yerel GGUF içe aktarma ve grafik arayüz.','Local GGUF import and graphical interface.')],
 ['vLLM',T('Kurulu sürümün GGUF desteğini ve platform koşullarını kontrol edin.','Check GGUF and platform requirements for your installed release.')],
 ['MLX-LM',mac?T('Apple Silicon için MLX ağırlıklarını ayrıca seçin.','Select separate MLX weights on Apple Silicon.'):T('Bu profil için önerilmedi.','Not recommended for this profile.')],
 ['Transformers',T('Nicemlemeyi açan yükleme yolları daha fazla bellek isteyebilir.','Loading paths that unpack weights may need more memory.')],
 ['Docker',T('Konteynerin GPU erişimini ve bellek sınırını ayrıca doğrulayın.','Check container GPU access and memory limits separately.')]
 ];
 return panel(T('Çalıştırma yolları','Runtime options'),pick('os',T('Hedef sistem','Target OS'),['Windows','macOS','Linux'].map(k=>[k,k]))+
 note(T('Yazılım ve sürücü taraması yapılmadı. Bu liste uyumluluk kontrolü için bir başlangıçtır.','Software and drivers have not been scanned. These are candidates to check.'))+
 rows.map(([k,v])=>line(k,v)).join('')+
 (f&&!reason?`<h3>llama.cpp · ${T('Komut önizlemesi','Command preview')}</h3><code>${state.os==='Windows'?'llama-cli.exe':'llama-cli'} -m "./${f}" -c ${r.ctx} -ctk ${state.kv} -ctv ${state.kv} -ngl ${r.mode==='gpu'?r.m.layers+1:r.split||0}</code><p>${T('Dosyaların bulunduğu klasör için örnektir. Parçalı GGUF için tüm dosyalar gereklidir. Komut otomatik çalıştırılmaz.','Example for the folder containing the model. Split GGUF requires all shards. Commands are never executed automatically.')}</p>`:note(reason||T('Model dosyası eksik.','Model file missing.'),'warn'))+rowButtons(go('setup'),go('trust'),go('bench')));
}
function reportRows(r){
 const result=measured.get(signature(r)),t=totals(),files=r.m.files[r.q]||[];
 return [['Model',r.m.name],[tx('Nicemleme'),r.q],['Tokens',r.ctx],[T('Profil','Profile'),profileLabel()],['GPU',hw.shared?'Apple Silicon':tx(hw.gpu)],['CPU',tx(hw.cpu)],[T('GPU bütçesi','GPU budget'),size(budget(hw))],[T('Boş RAM','Available RAM'),size(hw.rf)],[T('Tahmini yerleşim','Estimated placement'),modeText(r)],['GGUF',r.weight?ceilSize(r.weight):'—'],[T('Oturum','Sessions'),state.sessions],['KV',state.kv],[T('Önbellek','Cache'),size(r.kv)],...reportExtra(r),[T('Tahmini toplam','Estimated total'),r.total?size(r.total):'—'],[T('Kart örneği','Example card'),hasModel(r)&&gpuPlan(r).safe?cardName(gpuPlan(r).safe):'—'],[T('İçe aktarılan hız','Imported throughput'),result?fmt(result.tps)+' token/s':'—'],[T('Eşleşen özetler','Matching hashes'),files.length?files.filter(f=>checks.get(f.hash)===f.hash).length+' / '+files.length:'—'],[T('Lisans etiketi','License label'),r.m.license||'—'],[T('Aylık elektrik senaryosu','Monthly electricity scenario'),t?money(t.local):'—'],[T('Aylık API senaryosu','Monthly API scenario'),t?money(t.cloud):'—'],['GGUF revision',r.m.repo+' @ '+r.m.sha]];
}
