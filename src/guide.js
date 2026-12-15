const studies=[
 {title:'Microsoft · Phi-4',url:'https://huggingface.co/microsoft/phi-4#evaluation',metrics:['MMLU','GPQA','HumanEval'],rows:[
 ['phi-4',84.8,56.1,82.6],['Qwen2.5-14B-Instruct',79.9,42.9,72.1],['Qwen2.5-72B-Instruct',85.3,49.0,80.4],['Llama-3.3-70B-Instruct',86.3,49.1,null]]},
 {title:'DeepSeek · R1 Distill',url:'https://github.com/deepseek-ai/DeepSeek-R1#4-evaluation-results',metrics:['GPQA Diamond','AIME 2024','LiveCodeBench'],rows:[
 ['Qwen-1.5B',33.8,28.9,16.9],['Qwen-7B',49.1,55.5,37.6],['Qwen-14B',59.1,69.7,53.1],['Qwen-32B',62.1,72.6,57.2],['Llama-8B',49,50.4,39.6],['Llama-70B',65.2,70,57.5]].map(([k,...v])=>['DeepSeek-R1-Distill-'+k,...v])}
];
function bestQuality(all){
 const study=studies[state.use==='Akıl yürütme'?1:0];
 const candidates=all.map(r=>({r,score:study.rows.find(([name])=>name===r.m.name)?.[1]})).filter(v=>v.score!=null).sort((a,b)=>b.score-a.score);
 if(candidates.length)return {r:candidates[0].r,metric:study.metrics[0]+' · '+fmt(candidates[0].score,1)};
}
function quality(){
 return note(T('Yalnız aynı tablodaki testleri karşılaştır. Değerler yayıncı raporlarından alınmıştır. GGUF sürümün ve donanımın üzerinde ölçülmedi. Boş alanlar puanlanmaz.','Compare only within one table. Scores are from publisher evaluations, not your GGUF or hardware. Missing values are excluded.'))+
 studies.map((s,i)=>panel(s.title,`<p>${i?'Pass@1 · ':'% · '}${T('Kaynak kontrolü','Source checked')} 13.12.2026</p>`+
 table(['Model',...s.metrics,tx('Yerleşim')],s.rows.map(([n,...scores])=>{
  const m=catalog.find(m=>m.name===n);
  return [m,...scores.map(x=>x==null?'—':fmt(x,1)),pill(estimate(m,$('quant').value,+$('context').value,hw))];
 }))+`<code>${s.url}</code>`)).join('')+note(T('Türkçe, uzun bağlam ve diğer kategoriler için karşılaştırılabilir veri yok. Kart puanları güncel kataloğun tamamını temsil etmez.','Comparable Turkish, long-context and other results are unavailable. The tables cover only part of the catalog.'));
}
function prediction(r,h=hw){
 if(!hasModel(r)||r.mode==='no')return null;
 const measuredValue=measured.get(signature(r));if(h===hw&&measuredValue)return {tps:measuredValue.tps,real:true};
 if(r.m.arch.includes('moe')||r.m.arch==='mixtral'||!validNumber('band',0.01,50000)||r.mode!=='gpu'||state.sessions!==1||state.bandDevice!==hw.gpu)return null;
 return {tps:state.band/(r.weight+r.kv),real:false};
}
function speedText(r){
 const p=prediction(r);
 if(!p)return T('Hız için ölçüm gerekli.','Speed needs measurement.');
 return (p.real?T('İçe aktarılan ölçüm','Imported measurement'):T('Bant genişliği tahmini','Bandwidth estimate'))+' · '+fmt(p.tps,1)+' token/s · 500 token ≈ '+fmt(500/p.tps,1)+' s';
}
function performanceBox(r){
 const p=prediction(r);
 return panel(T('Hız ve bekleme süresi','Speed and latency'),note(speedText(r))+
 `<p>${T('Tek oturumlu, yoğun ve tam GPU modelleri için ölçülmüş etkin GPU bellek bant genişliğini gir. Teorik kart değerini girersen sonuç iyimser olur.','For a dense, single-session full GPU model, enter measured effective GPU memory bandwidth. Peak specifications give optimistic results.')}</p><div class="inputgrid">${num('band',T('Etkin hız (GiB/s)','Effective rate (GiB/s)'),'',50000,.01)}${num('first',T('Ölçülen ilk token (sn)','Measured first token (s)'),'',86400)}${action('calculateSpeed',T('Yeniden hesapla','Recalculate'))}</div>`+
 line(T('İlk token (elle)','First token (manual)'),state.firstKey===signature(r)&&validNumber('first')?fmt(state.first)+' s':'—')+
 line(T('500 token, üretim','500 tokens, decode'),p?fmt(500/p.tps,1)+' s':'—')+
 line(T('NVMe riski','NVMe risk'),r.reason==='Bellek az'?T('Bellek açığı var','Memory deficit'):T('Ölçülmedi','Unmeasured'))+
 `<p>${T('Yaklaşım · etkin GiB/s ÷ (ağırlıklar + dolu KV). Hesaplama yükünü ve yazılım gecikmelerini kapsamaz. Farklı senaryolarda ölçümün önceliği vardır.','Approximation · effective GiB/s divided by weights plus full KV. Compute and software overhead are excluded. An imported measurement takes priority.')}</p>`);
}
function diskStatus(r){
 const input=$('space'),free=input.valueAsNumber;
 if(!r.weight||!input.validity.valid||!Number.isFinite(free))return {ok:false,free:'—',status:T('Disk alanı doğrulanamadı','Disk capacity unverified')};
 const ok=free>=r.weight;
 return {ok,free:size(free),status:ok?T('Disk yeterli','Enough disk space'):T('Disk yetersiz','Low disk'),missing:ceilSize(Math.max(0,r.weight-free))};
}
function diskMessage(r){
 const d=diskStatus(r);
 if(d.ok||!r.weight)return '';
 return d.missing?d.status+' · '+T('Boş alan ','Available ')+d.free+T(' · Gereken ',' · Required ')+ceilSize(r.weight)+T(' · Eksik ',' · Short by ')+d.missing:
 T('NVMe planında geçerli bir boş alan girin.','Enter valid free space in the NVMe planner.');
}
function diskNotice(r){
 const msg=diskMessage(r);
 return msg?note(msg,'warn')+rowButtons(go('disk')):'';
}
function previewReason(r){
 const reasons=[];
 if(!hasModel(r)||r.mode==='no')reasons.push(T('Önce belleğe ve bağlam sınırına uygun bir ayar seçin.','Choose settings that fit memory and the context limit.'));
 if(state.sessions!==1)reasons.push(T('Komut önizlemesi yalnızca tek oturum için kullanılabilir. Çalışma ayarlarında oturum sayısını 1 yapın.','Command preview is available for a single session only. Set sessions to 1 in the session settings.'));
 if(r.weight&&!diskStatus(r).ok)reasons.push(T('Komut önizlemesi için önce NVMe planındaki boş alanı kontrol edin.','Check free space in the NVMe planner before previewing commands.'));
 return reasons.join(' ');
}
function setup(r){
 if(!hasModel(r))return invalid(r);
 const m=r.m,parts=m.files[r.q],f=parts[0].file.split('/').pop();
 const executable=state.os==='Windows'?'llama-cli.exe':'llama-cli';
 const tools=state.os===installOS?installInfo:[];
 const ready=tools.includes('llama-cli'),reason=previewReason(r);
 const steps=[
 [T('Donanımı kontrol et','Check hardware'),modeText(r)+' · '+size(r.total)+' · '+cacheLabel()+rowButtons(go('optimize'))],
 [T('Motoru seç','Choose a runtime'),pick('os',T('Hedef platform','Target OS'),['Windows','macOS','Linux'].map(x=>[x,x]))+
 note(tools.length?T('PATH içinde görülenler · ','Found on PATH · ')+tools.map(esc).join(', '):T('Kurulu motorlar taranmaz.','Installed engines are not scanned.'))+
 T('GGUF için llama.cpp örneği.','llama.cpp example for GGUF.')+(ready?' ✓':'')+
 `<code>https://github.com/ggml-org/llama.cpp/releases</code>`+T('İşletim sistemin ve GPU sürücünle uyumlu paketi seç. Arşivi kendi klasörüne çıkar.','Choose a build matching your OS and GPU drivers. Extract into its own folder.')+rowButtons(go('runtime'))],
 [T('Modeli doğrula','Verify the model'),T('Diskte gereken alan en az ','Allow at least ')+ceilSize(r.weight)+T('. Tüm parçaları aynı dizinde tut.','. Keep every shard in one folder.')+`<code>https://huggingface.co/${m.repo}/tree/${m.sha}\n${parts.map(f=>f.file).join('\n')}</code>`+rowButtons(go('trust'))],
 [T('Yapılandırmayı incele','Review configuration'),reason?note(reason,'warn'):
 T('Motorun PATH üzerinde olduğunu ve terminalin model klasöründe açıldığını varsayar. KV türü desteği sürüme bağlıdır.','Assumes the runtime is on PATH and the terminal is in the model folder. KV support is version-dependent.')+
 `<code>${executable} -m "./${f}" -c ${r.ctx} -ctk ${state.kv} -ctv ${state.kv} -ngl ${r.mode==='gpu'?m.layers+1:r.split||0}</code>`],
 [T('Test et ve kaydet','Test and save'),T('Komutlar yalnız önizlemedir. İstersen denetlenmiş yerel dosyanla üretim hızını ölç, JSON sonucunu içe aktar. Test başlangıç bağlamında yapılır.','Commands are previews. Optionally benchmark a verified local file, then import the JSON result. This test starts with an empty context.')+
 (!reason?`<code>llama-bench -m "./${f}" -p 0 -n 128 -ngl ${r.mode==='gpu'?m.layers+1:r.split||0} -ctk ${state.kv} -ctv ${state.kv} -o json</code><p>${T('Bu uygulama motor çalıştırmaz. Mevcut ölçümü JSON olarak içe aktarın.','Import existing JSON results. This application does not run engines.')}</p>`:'')+rowButtons(go('bench'),go('report'))]

 ];
 return panel(T('Yerel kurulum','Local setup'),steps.map(([t,h],i)=>`<details ${i===0?'open':''}><summary>${i+1}. ${t}</summary><div class="instruction">${h}</div></details>`).join(''));
}
function reportExtra(r){
 const t=prediction(r),files=r.m.files[r.q]||[],disk=diskStatus(r);
 return [[T('Boş disk (senaryo)','Free disk (scenario)'),disk.free],[T('Disk durumu','Disk status'),disk.status],
 [T('Eksik disk alanı','Disk shortfall'),disk.missing||'—'],[T('Üretim tahmini (token/s)','Decode estimate (tokens/s)'),t&&!t.real?fmt(t.tps):'—'],[T('GPU katmanları','GPU layers'),r.mode==='gpu'?r.m.layers:r.split||0],
 [T('İkinci kart senaryosu','Secondary GPU scenario'),state.secondary>=0?cardName(cards[state.secondary]):'—'],
 [T('Arka plan VRAM','Background VRAM'),size(gpuPlan(r).reserve)],[T('Ek GPU payı','Extra reserve'),size(state.headroom)],
 ['ModelAtlas',releaseVersion],[T('Katalog','Catalog'),catalogDate],[T('Dosya sayısı','Files'),files.length]];
}
document.addEventListener('click',e=>{if(e.target.closest('[data-op="calculateSpeed"]')){state.bandDevice=hw.gpu;state.firstKey=signature(now());renderStudio()}});

