'use strict';
// Her kayıt model yapılandırmasının ve GGUF dosya listesinin sürümünü içerir.
const catalog = CATALOG_HERE;
const initial = {gpu:'RTX 4070 Ti SUPER',cpu:'Örnek işlemci',vt:16,vf:13.25,rt:96,rf:62};
const GiB=2**30, quantizations=['Q4_K_M','Q5_K_M','Q6_K','Q8_0'];
const contexts=[1024,2048,4096,8192,16384,32768,65536,131072,262144];
const modes={gpu:'Tam GPU',mix:'Karma',cpu:'CPU',no:'Uygun değil'};
const keys=Object.keys(modes);
const pageSize=8;
const fmt=(n,d=2)=>n.toLocaleString(tr('tr-TR','en-US'),{minimumFractionDigits:d,maximumFractionDigits:d});
const size=n=>fmt(n)+' GiB';
const pretty=n=>n.toLocaleString(tr('tr-TR','en-US'));
const paths={
moon:'M21 14a9 9 0 1 1-11-11 8 8 0 0 0 11 11Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1',
drive:'M2 13h20v7H2zM2 13l4-9h12l4 9M6 16.5h1m3 0h1',
layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
shield:'M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z M8 12l3 3 5-6',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .4-1 2 M12 17v.1',
save:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
sliders:'M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
gpu:'M2 4v16m0-14h19v11H2m5 0v2h8v-2 M13 11.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M16 10h2m-2 3h2',
memory:'M2 5h20v12H2z M6 9v4m4-4v4m4-4v4m4-4v4 M5 17v2m4-2v2m6-2v2m4-2v2',
cpu:'M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M16 16l6 6',
reset:'M3 10a9 9 0 1 1 1 7 M3 4v6h6',sort:'M7 20V4L3 8m14-4v16l4-4',right:'m9 6 6 6-6 6'
};
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
function tile(name){
 const [bg,fg,d]=name.startsWith('Q')?['#eeeaff','#7356cb','M12 2 21 7 21 17 12 22 3 17 3 7Z M3 7l9 5 9-5M12 12v10M7 5l10 6v5']:
 name.startsWith('Deep')?['#e4efff','#356cd7','M2 10q4 2 7-1t8 0l5-4q0 14-12 14Q3 19 2 10ZM6 13h.1M11 14q6 0 8-4']:
 name.includes('Llama')?['#e5f1ff','#2874b4','M12 12Q5 0 2 13T12 12Q19 0 22 13T12 12']:
 name.startsWith('Mistral')?['#fff1de','#ca6a12','M3 19V5l9 10 9-10v14M7 19v-5m10 5v-5']:
 ['#e6f4f3','#087a78','M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z'];
 return '<span class="tile" style="--bg:'+bg+';--fg:'+fg+'"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.8"><path d="'+d+'"/></svg></span>';
}
// Tek oturum, FP16 K ve V. Dosya boyutları bayt, tüm bütçeler GiB.
function estimate(m,q,ctx,h,cacheScale=activeScale()){
 const bytes=m.sizes[q], kvPerToken=2*m.layers*m.heads*m.dim*2/GiB*cacheScale;
 const kv=ctx*kvPerToken, weight=bytes?bytes/GiB:null;
 const total=bytes?weight+kv+1:null;
 const ram=Math.max(0,h.rf-2), gpu=h.shared?Math.min(ram,h.vf):h.vf;
 const maxCtx=bytes&&h.rf>=2 ? Math.min(m.ctx,Math.max(0,Math.floor((gpu-weight-1)/kvPerToken))):0;
 const result={m,q,ctx,weight,kv,total,maxCtx,mode:'no',reason:'',extra:0};
 if(!bytes) result.reason='Kayıt yok';
 else if(ctx>m.ctx) result.reason='Bağlam fazla';
 else if(h.rf<2) result.reason='RAM düşük';
 else if(total<=gpu) result.mode='gpu';
 else if(h.shared){if(total<=ram)result.mode='cpu';else result.reason='Bellek az'}
 else {
  // Yaklaşık bir katmanlık adımlarla böl. İki aygıt için ayrı çalışma alanı ayır.
  const layer=(weight+kv)/m.layers;
  const n=Math.max(0,Math.min(m.layers-1,Math.floor((gpu-1)/layer)));
  const host=1+(m.layers-n)*layer;
  if(n>0 && host<=ram){result.mode='mix';result.extra=host;result.split=n;result.total+=1}
  else if(total<=ram) result.mode='cpu';
  else result.reason='Bellek az';
 }
 return result;
}
let hw=initial, origin='Örnek profil', sort='fit', direction=1, filter='', page=0, selected='', list=[], draft;
localize();
$('quant').innerHTML=quantizations.map(q=>'<option>'+q+'</option>').join('');
const modeText=r=>tx(r.reason)||modes[r.mode];
const pill=r=>'<span class="pill '+r.mode+'">'+modeText(r)+'</span>';
function showProfile(){
 for(const [key,t,f,bar] of [['vram','vt','vf','vm'],['ram','rt','rf','rm']]){
  $(key).textContent=fmt(hw[f])+' / '+size(hw[t]);
  $(bar).style.width=(hw[t]?100*hw[f]/hw[t]:0)+'%';
 }
 $('gpu').textContent=hw.shared?'Apple Silicon':hw.vt?tx(hw.gpu):tx('GPU kapalı');
 $('vram').previousElementSibling.textContent=hw.shared?tr('Metal · bütçe / toplam','Metal · budget / total'):tx('VRAM · boş / toplam');
 $('cpu').textContent=tx(hw.cpu);
 $('summary').textContent=profileLabel()+' · '+catalog.length+tr(' model · ',' models · ')+catalog.reduce((a,m)=>a+Object.keys(m.sizes).length,0)+tr(' dosya seçeneği',' variants');
}
function reset(){
 $('query').value='';$('purpose').value='';$('context').value='8192';$('quant').value='Q4_K_M';
 filter='';sort='fit';direction=1;refresh();
}
function refresh(clear=true){
 if(clear){page=0;selected=''}
 const needle=$('query').value.trim().toLowerCase(), purpose=$('purpose').value;
 const rows=catalog.filter(m=>(!purpose||purpose===m.tag)&&m.name.toLowerCase().includes(needle)).map(m=>estimate(m,$('quant').value,Number($('context').value),hw));
 scenario(rows);
 $('tabs').innerHTML=['',...keys].map(k=>'<button data-filter="'+k+'" aria-pressed="'+(filter===k)+'">'+(modes[k]||tr('Tümü','All'))+' <span>'+rows.filter(r=>!k||k===r.mode).length+'</span></button>').join('');
 list=rows.filter(r=>!filter||r.mode===filter);
 const byMemory=(a,b)=>(a.total??Infinity)-(b.total??Infinity);
 const cmp={name:(a,b)=>a.m.name.localeCompare(b.m.name,'en',{numeric:true}),size:byMemory,fit:(a,b)=>keys.indexOf(a.mode)-keys.indexOf(b.mode)||Math.round(b.m.params/1e8)-Math.round(a.m.params/1e8)||byMemory(a,b)};
 list.sort((a,b)=>direction*cmp[sort](a,b));
 for(const key of ['Name','Size','Fit']) $('by'+key).classList.toggle('active',key.toLowerCase()===sort);
 const found=list.findIndex(r=>r.m.name===selected);
 if(found>=0)page=Math.floor(found/pageSize);
 const pages=Math.ceil(list.length/pageSize);
 page=Math.max(0,Math.min(page,pages-1));
 const start=page*pageSize, slice=list.slice(start,start+pageSize);
 if(found<0)selected=slice[0]?.m.name||'';
 $('rows').innerHTML=slice.map((r,i)=>{
  const m=r.m,pct=r.total?Math.min(100,r.total/Math.max(hw.vf||hw.rf,0.01)*100):0;
  return '<button class="item row" data-index="'+(start+i)+'" aria-pressed="'+(selected===m.name)+'"><span class="model">'+tile(m.name)+'<span><b>'+m.name+'</b><small>'+tx(m.tag)+' · '+fmt(m.params/1e9,1)+'B</small></span></span><span class="size">'+(r.total?size(r.total):'—')+'<span style="display:block" class="track '+r.mode+'"><div style="width:'+pct+'%"></div></span></span>'+pill(r)+'<i>'+icon('right')+'</i></button>';
 }).join('')||empty();
 $('count').textContent=list.length?(start+1)+'–'+(start+slice.length)+' / '+list.length+tr(' model',' models'):tr('0 model','0 models');
 $('page').textContent=(pages?page+1:0)+' / '+pages;
 $('prev').disabled=!page;$('next').disabled=page+1>=pages;$('export').disabled=view==='models'?!list.length:!reportCSV.length;
 details(list.find(r=>r.m.name===selected));
 renderStudio();
}
function advice(r){
 if(hw.shared&&r.mode==='gpu')return [tr('Birleşik belleğe sığar','Fits unified memory'),tr('Metal bütçesinde kalan alan ','Remaining Metal budget ')+size(Math.min(hw.vf,hw.rf-2)-r.total)];
 if(lang==='en'){
  if(r.mode==='gpu')return [size(hw.vf-r.total)+' GPU headroom','Estimated maximum of '+pretty(r.maxCtx)+' tokens with current free VRAM.'];
  if(r.mode==='mix')return [size(r.total-r.extra)+' VRAM + '+size(r.extra)+' RAM','About '+r.split+'/'+r.m.layers+' layers fit on GPU. CPU offload may slow generation.'];
  if(r.mode==='cpu')return ['Fits in system memory',size(hw.rf-2-r.total)+' RAM left after system reserve. Generation may be slow.'];
  if(!r.total)return ['GGUF size unavailable','Try a different quantization below.'];
  if(r.ctx>r.m.ctx)return ['Context limit exceeded','Use at most '+pretty(r.m.ctx)+' tokens.'];
  if(hw.rf<2)return ['Not enough available RAM','Reserve at least 2 GiB for the system.'];
  return ['Insufficient memory','Try a shorter context or a smaller model.'];
 }
 if(r.mode==='gpu')return ['GPU’da '+size(hw.vf-r.total)+' kalır','Mevcut boş VRAM ile en fazla yaklaşık '+pretty(r.maxCtx)+' token.'];
 if(r.mode==='mix')return [size(r.total-r.extra)+' VRAM + '+size(r.extra)+' RAM','GPU’ya yaklaşık '+r.split+'/'+r.m.layers+' katman sığar. İşlemciye aktarılan kısım üretimi yavaşlatabilir.'];
 if(r.mode==='cpu')return ['Sistem belleğine sığar','Sistem payı ayrıldıktan sonra '+size(hw.rf-2-r.total)+' RAM kalır. Üretim yavaş olabilir.'];
 if(!r.total)return ['GGUF boyutu mevcut değil','Aşağıdan başka bir nicemleme seçin.'];
 if(r.ctx>r.m.ctx)return ['Bağlam sınırı aşıldı','Bu yapılandırma için en fazla '+pretty(r.m.ctx)+' token seçin.'];
 if(hw.rf<2)return ['Boş RAM yetersiz','Sistem için en az 2 GiB boş RAM gerekir.'];
 return ['Bellek bütçesi yetersiz','Daha kısa bir bağlam veya daha küçük bir model deneyin.'];
}
function details(r){
 const area=$('detail');
 if(!r){area.innerHTML=empty();return}
 const m=r.m,t=r.total,a=advice(r);
 const parts=[['GGUF',r.weight,'var(--weights,#0c9986)'],[tr('KV önbelleği','KV cache'),r.kv,'var(--cache,#608be6)'],[tr('Çalışma payı','Runtime'),r.mode==='mix'?2:1,'var(--overhead,#edac53)']];
 const x=100*r.weight/t,y=x+100*r.kv/t;
 const ring=t?'<div class="breakdown"><div class="ring" style="background:conic-gradient(var(--weights,#0c9986) '+x+'%,var(--cache,#608be6) '+x+'% '+y+'%,var(--overhead,#edac53) '+y+'%)"><div><strong>'+fmt(t)+'</strong><small>'+tr('GiB toplam','GiB total')+'</small></div></div><div class="legend">'+parts.map(([label,n,color])=>'<div class="flex"><span style="--c:'+color+'">'+label+'</span><b>'+size(n)+'</b></div>').join('')+'</div></div>':'<br>';
 const inspect='<div class="links"><button data-check class="primary">'+tr('Modeli kontrol et','Check this model')+'</button></div>';
 const variants=quantizations.map(q=>{
  const v=estimate(m,q,r.ctx,hw);
  return '<button class="variant" data-quant="'+q+'" aria-pressed="'+(q===r.q)+'" '+(!v.total?'disabled':'')+'><b>'+q+'</b><span>'+(v.total?size(v.total):'—')+'</span><span class="'+v.mode+'">'+modeText(v)+'</span></button>';
 }).join('');
 area.innerHTML='<div class="flex"><span class="eyebrow">'+tr('Model ayrıntıları','Model details')+'</span>'+pill(r)+'</div><h2>'+m.name+'</h2><small>'+tx(m.tag)+' · '+fmt(m.params/1e9,1)+'B '+tr('parametre','parameters')+' · '+pretty(r.ctx)+tr(' token',' tokens')+'</small>'+ring+'<div class="advice '+r.mode+'"><b>'+a[0]+'</b>'+a[1]+'</div>'+inspect+suggest(r)+'<h3>'+tr('Nicemleme karşılaştırması','Compare quantizations')+'</h3>'+variants+
 '<details><summary>'+tr('Hesap ve kaynaklar','Calculation and sources')+'</summary><p>'+tr(cacheLabel()+' · '+m.layers+' katman, '+m.heads+' KV başlığı ve '+m.dim+' boyut kullanıldı. Model sınırı '+pretty(m.ctx)+' token.</p><p>Çubuklar toplam tahmini boş VRAM’e göre gösterir. VRAM yoksa RAM kullanılır. Karma kullanımda toplam, iki cihaz için 1’er GiB çalışma payı içerir.',cacheLabel()+' · '+m.layers+' layers, '+m.heads+' KV heads and head size '+m.dim+'. Context limit '+pretty(m.ctx)+' tokens.</p><p>Bars show total demand against free VRAM or available RAM when VRAM is zero. Hybrid mode includes 1 GiB per device.')+'</p><code id="sources"></code></details>';
 $('sources').textContent='GGUF · '+r.q+' · '+(m.sizes[r.q]?pretty(m.sizes[r.q])+tr(' bayt',' bytes'):tr('veri yok','unknown'))+'\nhttps://huggingface.co/'+m.repo+'/tree/'+m.sha+'\n\n'+tr('Mimari','Architecture')+' · '+m.arch+'\nhttps://huggingface.co/'+m.source+'/blob/'+m.rev+'/config.json';
}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){filter=b.dataset.filter;refresh()}};
$('rows').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const r=list[+b.dataset.index];selected=r.m.name;
 state.model=catalog.indexOf(r.m);renderContext(r);remember();
 document.querySelectorAll('.item').forEach(el=>el.setAttribute('aria-pressed',el===b));details(r);
 if(matchMedia('(max-width:940px)').matches)$('detail').scrollIntoView({block:'start'});
};
$('detail').onclick=e=>{
 if(e.target.closest('[data-check]')){switchView('run');return}
 const b=e.target.closest('[data-quant]');if(!b)return;
 $('quant').value=b.dataset.quant;filter='';refresh(false);
};
$('prev').onclick=()=>{page--;selected='';refresh(false)};
$('next').onclick=()=>{page++;selected='';refresh(false)};
$('query').oninput=()=>refresh();
$('purpose').onchange=()=>refresh();
for(const id of ['context','quant'])$(id).onchange=()=>{
 if(selected) filter='';
 refresh(false);
};
for(const name of ['Name','Size','Fit'])$('by'+name).onclick=()=>{
 const k=name.toLowerCase();direction=sort===k?-direction:1;sort=k;refresh();
};
$('reset').onclick=reset;
$('info').onclick=()=>$('help').showModal();
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
