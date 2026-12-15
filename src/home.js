function recommended(){
 const all=catalog.filter(m=>m.tag===state.use).map(m=>estimate(m,$('quant').value,+$('context').value,hw)).filter(r=>r.mode!=='no');
 all.sort((a,b)=>keys.indexOf(a.mode)-keys.indexOf(b.mode)||Math.round(b.m.params/1e8)-Math.round(a.m.params/1e8)||a.total-b.total);
 const best=all.find(x=>x.mode==='gpu'&&x.total<=budget(hw)*.85)||all[0];
 const light=[...all].sort((a,b)=>a.total-b.total)[0];
 return {best,light,all};
}
function dashboard(r){
 const {best,light,all}=recommended();
 const results=catalog.map(m=>estimate(m,r.q,r.ctx,hw)),counts=keys.map(k=>results.filter(v=>v.mode===k).length);
 const bestMeasure=all.filter(v=>measured.has(signature(v))).sort((a,b)=>measured.get(signature(b)).tps-measured.get(signature(a)).tps)[0];
 const qualityPick=bestQuality(all);
 const rec=best||r;
 return rowButtons(go('models',T('Ne çalışır?','What fits?')),go('run',T('Bu model çalışır mı?','Can I run this model?')),go('advisor',T('Neyi değiştirmeliyim?','What should I change?')))+`<div class="sectionTitle"><h2>${T('Ne için kullanacaksın?','What are you working on?')}</h2>
 <div class="seg">${useCases().map(([k,t])=>`<button type="button" data-use="${k}" aria-pressed="${k===state.use}">${t}</button>`).join('')}</div></div>
 <section class="lead"><div><div class="overline">${T('BAŞLANGIÇ ÖNERİSİ','STARTING POINT')}</div><h2>${best?best.m.name:T('Bu ayarlarda eşleşme yok','No fit at these settings')}</h2>
 <p>${best?T('Öncelik GPU’da %15 pay bırakabilen büyük modellerde. Tahmini ihtiyaç ','Larger GPU fits with 15% headroom come first. Estimated memory ')+size(best.total)+' · '+modeText(best):T('Bağlamı kısaltmayı veya Q4_K_M seçmeyi dene.','Try a shorter context or Q4_K_M.')}</p>
 ${rowButtons(go('run',T('Modeli incele','Inspect model'),selectedModel(rec.m)),go('models',T('Alternatifler','Alternatives'),selectedModel(rec.m)+' data-use="'+state.use+'"'),go('setup',T('Kurulum','Setup'),selectedModel(rec.m)))}</div>
 <div class="chart"><small>${T('Katalogda belleğe sığanlar','Memory fits in the catalog')}</small><strong>${catalog.length-counts[3]} <span>/ ${catalog.length}</span></strong><div class="distribution">${counts.map((c,i)=>`<span class="${keys[i]}" style="width:${100*c/catalog.length}%"></span>`).join('')}</div>
 ${counts.map((c,i)=>`<div class="keyrow"><i class="${keys[i]}"></i>${modes[keys[i]]}<b>${c}</b></div>`).join('')}</div></section>
 <div class="shortlist">${[[T('En az bellek','Lowest memory'),light,light?size(light.total):'—','models'],[T('En hızlı ölçülen','Fastest measured'),bestMeasure,bestMeasure?fmt(measured.get(signature(bestMeasure)).tps)+' t/s':T('Ölçüm ekle','Add measurement'),'bench'],[T('Referans test','Reference score'),qualityPick?.r,qualityPick?.metric||T('Verileri incele','Browse results'),'quality']].map(([title,v,why,id])=>`<button data-go="${v&&id!=='quality'?'run':id}" ${v?selectedModel(v.m):''}><small>${title}</small><b>${v?v.m.name:T('Henüz veri yok','No data yet')}</b><span>${why} →</span></button>`).join('')}</div>
 <div class="sectionTitle"><h2>${T('Bir sonraki adım','Next steps')}</h2></div><div class="startList quick">${[['import',T('Kendi dosyamı incele','Inspect my file')],['advisor',T('Hangi GPU yeterli?','Which GPU fits?')],['lab',T('İki senaryoyu karşılaştır','Compare two scenarios')],['report',T('Karar raporunu al','Get decision report')]].map(([k,t])=>go(k,t,selectedModel(rec.m))).join('')}</div>`;
}
function verdict(r){
 const disk=diskMessage(r);
 if(disk)return `<div class="verdict no"><div><b>${disk}</b><small>${T('Bellek yerleşimi','Memory placement')} · ${modeText(r)}</small></div>${rowButtons(go('disk'),go('report'))}</div>`;
 const statement={gpu:T('Evet, GPU belleğine sığıyor.','Yes, it fits in GPU memory.'),mix:T('GPU ve sistem belleği birlikte yeterli görünüyor.','Estimated to fit across GPU and system memory.'),cpu:T('Sistem belleğine sığıyor. Üretim yavaş olabilir.','Fits system memory. Generation may be slow.'),no:T('Bu ayarlarla uygun görünmüyor.','This configuration does not fit.')};
 return `<div class="verdict ${r.mode}"><div><b>${statement[r.mode]}</b><small>${hasModel(r)?T('Önce mevcut donanımla dene. ','Try your current hardware first. ')+speedText(r):modeText(r)}</small></div>${rowButtons(go(r.mode==='no'?'optimize':'setup'),go('bench'))}</div>`;
}
$('logo').onclick=()=>switchView('home');
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-use')&&!b.dataset.go){state.use=b.dataset.use;const rec=recommended().best;if(rec)state.model=indexOfModel(rec.m);renderStudio();return}
 const op=b.dataset.op;if(!op)return;
 if(op==='close')$('choice').close();
 if(op==='terms')explainTerms();
 if(op==='tree')dialog(T('Tüm araçlar','All tools'),`<div class="tooltree">${pages.map(([k])=>action('route-'+k,nameOf(k))).join('')}</div>`);
 if(op.startsWith('route-')){$('choice').close();switchView(op.slice(6))}
 if(op==='active')dialog(T('Etkin senaryo','Active scenario'),`<form id="activeEdit">${settingsBar(now())}<div class="inputgrid">${pick('sessions',T('Oturum','Sessions'),[1,2,4,8,16].map(n=>[n,n]))}${pick('kv','KV cache',[['f16','FP16'],['q8_0','Q8_0'],['q4_0','Q4_0']])}</div><button class="primary">${tx('Uygula')}</button></form>`);
 if(op==='example'){hw=initial;origin='Örnek profil';activated=true;installInfo=[];showProfile();switchView('home')}
 if(op==='manual'||op==='snapshot'){
  $('choice').close();$('edit').click();
  if(op==='manual'){populate({vt:0,vf:0,rf:0,rt:1,cpu:'Özel profil',gpu:'Özel profil'},'Elle girilen profil');for(const k of fields)$(k).value='';$('vt').focus()}
  if(op==='snapshot')$('file').click();
 }
 if(op==='detect')showDetection();
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='activeEdit')return;e.preventDefault();
 for(const el of e.target.querySelectorAll('[data-set]')){
 const k=el.dataset.set;if(k==='ctx'||k==='q')$(k==='ctx'?'context':'quant').value=el.value;else state[k]=k==='kv'?el.value:+el.value;
 }
 $('choice').close();filter='';selected=now().m.name;refresh(false);
});
