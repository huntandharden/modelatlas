// Desktop VRAM variants. Profiles compare capacity only, never backend speed.
const cards=[
 ['GeForce RTX 3060',12],['GeForce RTX 3060 Ti',8],['GeForce RTX 3070',8],['GeForce RTX 3080',10],['GeForce RTX 3090',24],
 ['GeForce RTX 4060',8],['GeForce RTX 4060 Ti',8],['GeForce RTX 4060 Ti',16],['GeForce RTX 4070',12],['GeForce RTX 4070 SUPER',12],['GeForce RTX 4070 Ti SUPER',16],['GeForce RTX 4080 SUPER',16],['GeForce RTX 4090',24],
 ['GeForce RTX 5060',8],['GeForce RTX 5060 Ti',8],['GeForce RTX 5060 Ti',16],['GeForce RTX 5070',12],['GeForce RTX 5070 Ti',16],['GeForce RTX 5080',16],['GeForce RTX 5090',32],
 ['NVIDIA RTX PRO 6000 Blackwell',96],['Radeon RX 9070 XT',16],['Radeon RX 7900 XTX',24],['Intel Arc B580',12],
 ['Radeon RX 7900 XT',20],['Radeon RX 7800 XT',16],['NVIDIA RTX PRO 5500 Blackwell',84],
 ['NVIDIA RTX PRO 5000 Blackwell',48],['NVIDIA RTX PRO 5000 Blackwell',72],['NVIDIA RTX PRO 4500 Blackwell',32],
 ['NVIDIA RTX PRO 4000 Blackwell',24],['NVIDIA RTX PRO 2000 Blackwell',16],
 ['NVIDIA RTX A6000',48],['NVIDIA RTX A5000',24],['NVIDIA RTX A4500',20],['NVIDIA RTX A4000',16]
];
$('card').innerHTML=cards.map(([n,v],i)=>'<option value="'+i+'" '+(n==='GeForce RTX 4090'?'selected':'')+'>'+n+' · '+v+' GB</option>').join('');
$('moreRam').innerHTML=[0,8,16,24,32,48,64,96,128,192,256].map(v=>'<option value="'+v+'">+'+v+' GiB</option>').join('');
const empty=()=>'<div class="empty">'+tr('Eşleşen model yok. Filtreleri değiştirin.','No models found. Try different filters.')+'</div>';
const budget=h=>h.shared?Math.min(h.vf,Math.max(0,h.rf-2)):h.vf;
const ceilSize=v=>size(Math.ceil(v*100)/100);
const hasModel=r=>r.total!==null&&r.ctx<=r.m.ctx;
let reportCSV=[];
function switchView(id){
 view=id;filter='';
 if(id==='models'&&view==='models'&&selected!==now().m.name){$('query').value='';$('purpose').value=''}
 if(id==='models')selected=now().m.name;
 for(const section of ['models','compare','disk'])$(section).hidden=section!==id;
 refresh(false);
 window.scrollTo(0,0);
}
for(const id of ['card','reserve','moreRam','space','spill'])$(id).oninput=()=>refresh(false);
function suggest(r){
 if(!r.total)return '';
 const choices=contexts.filter(c=>c<=r.ctx&&c<=r.m.ctx).reverse();
 const options=choices.map(c=>estimate(r.m,r.q,c,hw));
 const fits=options.find(v=>v.mode==='gpu')||options.find(v=>v.mode!=='no');
 let text='',action='';
 if(fits&&fits.ctx<r.ctx&&(fits.mode==='gpu'||r.mode==='no')){
  text=pretty(fits.ctx)+tr(' token ile ',' tokens → ')+modeText(fits);
  action='<button data-short="'+fits.ctx+'">'+tr('Uygula','Apply')+'</button>';
 }else if(hasModel(r)&&r.mode!=='gpu'&&!hw.shared&&hw.rf>=2){
  const total=r.weight+r.kv+1, need=total-hw.vf;
  const card=cards.filter(c=>c[1]-(hw.vt-hw.vf)>=total).sort((a,b)=>a[1]-b[1])[0];
  text=tr('Tam GPU için ek boş VRAM ','Extra free VRAM for full GPU ')+ceilSize(need)+'.';
  if(hw.vt>=total)text+=tr(' Diğer GPU uygulamalarını kapatmayı deneyin.',' Try closing other GPU applications.');
  else if(card)action='<button data-card="'+cards.indexOf(card)+'">'+card[1]+tr(' GB karşılaştır',' GB comparison')+'</button>';
  else action='<button data-disk>'+tr('NVMe planı','NVMe planner')+'</button>';
 }else if(r.mode==='gpu'){
  const higher=quantizations.slice(quantizations.indexOf(r.q)+1).reverse().find(q=>estimate(r.m,q,r.ctx,hw).mode==='gpu');
  if(higher){
   text=tr('Aynı bağlamda daha yüksek hassasiyet de sığıyor.','Higher precision fits at the same context.');
   action='<button data-quant="'+higher+'">'+higher+'</button>';
  }
 }else if(hasModel(r)&&r.mode==='no'){
  text=tr('Birleşik veya fiziksel bellek yetersiz.','Insufficient physical or unified memory.');
  action='<button data-disk>'+tr('NVMe planı','NVMe planner')+'</button>';
 }
 return text?'<div class="tip">'+text+action+'</div>':'';
}
$('detail').addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;
 if(!d)return;
 if(d.short){$('context').value=d.short;filter='';refresh(false)}
 if(d.card||'disk' in d){
  if(d.card)$('card').value=d.card;
  $('query').value=selected;
  switchView(d.card?'compare':'disk');
 }
});
function metrics(items){
 return '<div class="metrics">'+items.map(([label,num,sub])=>'<div><small>'+label+'</small><strong>'+num+'</strong><small>'+sub+'</small></div>').join('')+'</div>';
}
function table(head,rows){
 return '<div class="scroll"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([m,...cols])=>'<tr><td><button class="open-model" data-model="'+catalog.indexOf(m)+'">'+tile(m.name)+m.name+'</button></td>'+cols.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
document.querySelectorAll('.scenario').forEach(el=>el.onclick=e=>{
 const b=e.target.closest('[data-model]');if(!b)return;
 state.model=+b.dataset.model;selected=catalog[state.model].name;switchView('models');
 $('detail').scrollIntoView({block:'nearest'});
});
function compareAll(rows,use,add,base){
 const groups=[...new Set(cards.map(c=>c[1]))].sort((a,b)=>a-b);
 const lines=groups.map(vt=>{
  const members=cards.filter(c=>c[1]===vt);
  const count=rows.filter(r=>hasModel(r)&&hw.rf+add>=2&&r.weight+r.kv+1<=vt-use).length;
  const delta=count-base;
  return '<tr><td><button class="chooseCard" data-capacity="'+cards.indexOf(members[0])+'" '+(use>vt?'disabled':'')+'>'+vt+' GB</button></td><td class="names">'+members.map(c=>c[0]).join(', ')+'</td><td>'+(use>vt?'—':count+' / '+rows.length)+'</td><td class="'+(delta>0?'positive':delta<0?'negative':'')+'">'+(use>vt?'—':(delta>0?'+':'')+delta)+'</td></tr>';
 }).join('');
 return '<details class="allcards"><summary>'+tr('Tüm kartları kapasiteye göre karşılaştır','Compare all cards by capacity')+' · '+cards.length+'</summary><p>'+tr('Kapasiteye tıklayarak o gruptaki ilk kartı seçebilirsiniz.','Select a capacity to preview the first card in that group.')+'</p><div class="scroll"><table><thead><tr><th>VRAM</th><th>'+tr('Kartlar','Cards')+'</th><th>'+modes.gpu+'</th><th>'+tr('Fark','Change')+'</th></tr></thead><tbody>'+lines+'</tbody></table></div></details>';
}
$('gpuReport').addEventListener('click',e=>{
 const b=e.target.closest('[data-capacity]');
 if(b){$('card').value=b.dataset.capacity;refresh(false);$('compare').scrollIntoView({block:'start'})}
});
function compare(rows){
 const [name,vt]=cards[+$('card').value],use=$('reserve').valueAsNumber,add=+$('moreRam').value;
 $('gpuHint').textContent=tr('Masaüstü kartları · Diğer VRAM kullanımı değiştirilebilir. Ek RAM’in tamamı boş varsayılır.','Desktop GPUs · Adjust background VRAM use. Added RAM is assumed to be fully available.');
 if(!Number.isFinite(use)||use<0||use>vt)return '<p class="warn">'+tr('Diğer VRAM kullanımını 0 ile ','Set other VRAM usage between 0 and ')+vt+tr(' GiB arasında girin.',' GiB.')+'</p>';
 const alt={vt,vf:vt-use,rf:hw.rf+add,rt:hw.rt+add,shared:false};
 const pairs=rows.map(r=>[r,estimate(r.m,r.q,r.ctx,alt)]);
 const gain=([a,b])=>a.mode!=='gpu'&&b.mode==='gpu';
 const lost=([a,b])=>a.mode==='gpu'&&b.mode!=='gpu';
 const better=([a,b])=>a.mode==='no'&&b.mode!=='no';
 const rank=p=>gain(p)?0:better(p)?1:lost(p)?2:p[0].mode!==p[1].mode?3:4;
 pairs.sort((a,b)=>rank(a)-rank(b)||b[0].m.params-a[0].m.params);
 const before=rows.filter(r=>r.mode==='gpu').length,after=pairs.filter(p=>p[1].mode==='gpu').length;
 const titles=['Model',tr('Şimdi','Current'),tr('Senaryo','Scenario'),tr('Tam GPU ihtiyacı','Full GPU need'),tr('Sonuç','Change')];
 const items=pairs.map(p=>{
  const [a,b]=p;
  const delta=gain(p)?tr('GPU’ya geçer','Moves to GPU'):better(p)?tr('Artık sığıyor','Now fits'):lost(p)?tr('GPU’dan çıkar','Leaves GPU'):a.mode===b.mode?tr('Değişmez','Unchanged'):tr('Yerleşim değişir','Placement changes');
  const need=hasModel(b)?size(b.kv+b.weight+1):'—';
  reportCSV.push([a.m.name,modeText(a),modeText(b),need,delta,name,vt,fmt(use),add]);
  return [a.m,pill(a),pill(b),need,'<span class="'+(gain(p)||better(p)?'positive':lost(p)?'negative':'')+'">'+delta+'</span>'];
 });
 reportCSV.unshift([...titles,'GPU','VRAM GiB',tr('Diğer VRAM GiB','Other VRAM GiB'),tr('Ek RAM GiB','Extra RAM GiB')]);
 const added=pairs.filter(gain).length,removed=pairs.filter(lost).length;
 let message=added?tr('Tam GPU’ya geçen ilk modeller','First models moving to full GPU')+' · '+pairs.filter(gain).slice(0,3).map(p=>p[0].m.name).join(', '):tr('Bu filtrelerde tam GPU’ya geçen yeni model yok.','No additional model moves to full GPU under these filters.');
 if(hw.shared)message+=tr(' Bu karşılaştırma aynı RAM miktarıyla ayrı GPU kullanan başka bir bilgisayar varsayar.',' This assumes a different computer with the same RAM and a discrete GPU.');
 return metrics([
  [tr('Şimdi · Tam GPU','Current · Full GPU'),before+' / '+rows.length,size(budget(hw))+tr(' boş',' free')],
  [name,after+' / '+rows.length,size(alt.vf)+tr(' boş VRAM',' free VRAM')],
  [tr('Tam GPU değişimi','Full GPU changes'),'+'+added+' / −'+removed,tr('Kazanılan / kaybedilen','Gained / lost')],
  [tr('Yeni sığan modeller','Newly fitting models'),pairs.filter(better).length,size(alt.rf)+tr(' boş RAM',' available RAM')]
 ])+'<div class="note">'+message+'</div><p>'+tr('Hesap yalnızca kapasiteyi karşılaştırır. Sürücü, çalışma motoru, hız ve fiziksel kart uyumluluğunu doğrulamaz.','Capacity only. Check runtime, driver and physical compatibility separately. Speed is not inferred.')+'</p>'+compareAll(rows,use,add,before)+table(titles,items);
}
// Estimate the smallest nonresident GGUF weight set. Keep KV and working space in memory.
function pressure(r,h){
 if(!hasModel(r))return null;
 const ram=h.rf-2, w=r.weight, kv=r.kv;
 if(r.mode!=='no')return {gap:0,need:0};
 const n=h.shared?0:Math.max(0,Math.min(r.m.layers-1,Math.floor((h.vf-1)*r.m.layers/(w+kv))));
 const hostFraction=1-n/r.m.layers;
 const fixed=1+hostFraction*kv;
 const need=Math.max(0,hostFraction*w+fixed-ram);
 return {gap:ram>=fixed?need:Infinity,need};
}
function disk(rows){
 const free=$('space').valueAsNumber,limit=$('spill').valueAsNumber;
 if(![$('space'),$('spill')].every(el=>el.value!==''&&el.validity.valid))return '<p class="warn">'+tr('Negatif olmayan geçerli bir alan girin.','Enter a valid non-negative capacity.')+'</p>';
 const data=rows.map(r=>{
  const p=pressure(r,hw);
  const code=!p?'skip':r.weight>free?'space':!p.need?'fit':!Number.isFinite(p.gap)?'fixed':p.gap>limit?'limit':'trial';
  return {r,p,code};
 });
 const priority=['trial','limit','fixed','space','fit','skip'];
 data.sort((a,b)=>priority.indexOf(a.code)-priority.indexOf(b.code)||(a.p?.need||0)-(b.p?.need||0)||b.r.m.params-a.r.m.params);
 const label={trial:tr('Deneysel','Experimental'),limit:tr('Sınır aşıldı','Over limit'),space:tr('Disk yetersiz','Disk too small'),fixed:tr('KV / RAM açığı','KV / RAM deficit'),fit:tr('Belleğe sığıyor','Fits in memory')};
 const titles=['Model',tr('GGUF diskte','GGUF on disk'),tr('Bellek açığı','Memory gap'),tr('Ek RAM hedefi','Added RAM target'),tr('Değerlendirme','Assessment')];
 const items=data.map(({r,p,code})=>{
  const file=r.weight?ceilSize(r.weight):'—',gap=p?ceilSize(p.need):'—',extra=p?'+'+Math.ceil(p.need)+' GiB':'—';
  const status=label[code]||modeText(r);
  reportCSV.push([r.m.name,file,gap,extra,status,fmt(free),fmt(limit)]);
  return [r.m,file,gap,extra,'<span class="pill '+(code==='fit'?'gpu':code==='trial'?'mix':'no')+'">'+status+'</span>'];
 });
 reportCSV.unshift([...titles,tr('Boş disk GiB','Free disk GiB'),tr('Sınır GiB','Limit GiB')]);
 const num=code=>data.filter(d=>d.code===code).length,first=data.find(d=>d.code==='trial'||d.code==='limit');
 let msg=tr('Bu ayarlarda diskten kısmi okumaya uygun ek aday yok.','No additional candidates for partial disk reads under these settings.');
 if(first){
  const {r,p,code}=first;
  msg=r.m.name+' · '+tr('Dosya ','File ')+ceilSize(r.weight)+tr('. En az ','. At least ')+ceilSize(p.gap)+tr(' ağırlık fiziksel belleğin dışında kalır. ',' of weights would stay outside physical memory. ')+(code==='limit'?tr('Seçilen sınırı aşar. ','Above the selected limit. '):'')+tr('Diskten tekrar okumamak için yaklaşık +','To avoid repeated disk reads, target about +')+Math.ceil(p.need)+tr(' GiB boş RAM hedefleyin.',' GiB available RAM.');
 }
 return metrics([[tr('Belleğe sığan','Fits memory'),num('fit'),tr('Dosya da sığıyor','File fits too')],[tr('Deneysel aday','Experimental'),num('trial'),tr('Kısmi okuma','Partial reads')],[tr('Sınır dışında','Over limit'),num('limit')+num('fixed'),tr('Bellek açığı','Memory gap')],[tr('Diske sığmayan','Exceeds disk'),num('space'),tr('Tek dosya grubu','Per model')]])+
 '<div class="note">'+msg+'</div><p class="warn">'+tr('NVMe fiziksel RAM sağlamaz. Sınır, bellekte tutulmayan ağırlık miktarıdır. Dosyanın tamamı için bir kez yer gerekir. Bu hesap mmap desteği, bellekte kalan KV ve çalışma alanı varsayar. Tekrarlanan disk okumaları çok yavaş olabilir veya yükleme başarısız olabilir. Swap ayarı değişmez.','NVMe does not add physical RAM. The limit is the amount of nonresident weights. Store the entire GGUF once. This assumes mmap support and resident KV and runtime buffers. Repeated disk reads can be extremely slow and loading can fail. Swap settings are untouched.')+'</p>'+table(titles,items);
}
function scenario(rows){
 reportCSV=[];
 if(!['compare','disk'].includes(view))return;
 const out=$(view==='compare'?'gpuReport':'diskReport');
 out.innerHTML=rows.length?(view==='compare'?compare(rows):nvmeEvidence(now())+disk(rows)):empty();
}
