// Kullanıcı tarafından seçilen küçük bir JSON dışında yerel dosya okunmaz.
const fields=['vt','vf','rt','rf'];
function architecture(init=false){
 const shared=$('arch').value==='shared';
 $('sharedHint').hidden=!shared;
 $('vt').parentElement.hidden=shared;
 $('vt').disabled=shared;
 $('vf').parentElement.firstChild.textContent=shared?tr('Metal üst sınırı (GiB)','Metal cap (GiB)'):tx('Boş VRAM (GiB)');
 if(!init){
  $('vf').value=shared?+($('rt').value*.75).toFixed(6):draft.shared?0:+draft.vf.toFixed(6);
  $('vt').value=shared?$('rt').value:draft.shared?0:+draft.vt.toFixed(6);
 }
}
$('arch').onchange=()=>architecture();
$('rt').oninput=()=>{if($('arch').value==='shared')architecture()};
function populate(h,source){
 draft={...h,source};fields.forEach(k=>$(k).value=Number(h[k].toFixed(6)));
 $('arch').value=h.shared?'shared':'discrete';architecture(true);
 if(h.shared)$('vf').value=h.cap??h.vf;
 $('error').textContent='';
}
function valid(h){
 return h && fields.every(k=>Number.isFinite(h[k])&&h[k]>=0)
 &&h.rt>=1&&h.rt<=16384&&h.vt<=4096&&h.vf<=h.vt&&h.rf<=h.rt
 &&(h.shared===undefined||typeof h.shared==='boolean')&&(!h.shared||(h.vt===h.rt&&h.vf<=h.rt))
 &&[h.cpu,h.gpu].every(s=>typeof s==='string'&&s.length>0&&s.length<=100&&!/[<>\x00-\x1f]/.test(s));
}
$('edit').onclick=()=>{populate(hw,origin);$('file').value='';$('hardware').showModal()};
$('original').onclick=()=>{populate(initial,'Örnek profil');$('file').value=''};
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file)return;
 try{
  if(file.size>4096||!file.name.toLowerCase().endsWith('.json'))throw Error();
  const data=JSON.parse(await file.text());
  if(!valid(data))throw Error();
  const {cpu,gpu,vt,vf,rt,rf,shared,tools,os}=data;
  populate({cpu,gpu,vt,vf,rt,rf,shared,tools,os},'Dosyadan ölçüm');
 }catch{
  $('error').textContent=tr('Geçersiz ölçüm dosyası. Önceki değerler korundu.','Invalid snapshot. Previous values retained.');$('file').value='';
 }
};
$('profile').onsubmit=e=>{
 e.preventDefault();
 const values=Object.fromEntries(fields.map(k=>[k,$(k).valueAsNumber]));
 const shared=$('arch').value==='shared';
 if(shared)values.vt=values.rt;
 const manual=shared!==!!draft.shared||fields.some(k=>values[k]!==Number((k==='vf'&&shared?draft.cap??draft.vf:draft[k]).toFixed(6)));
 const next=manual?{...values,shared,cpu:shared!==!!draft.shared||values.rt!==+draft.rt.toFixed(6)?'Özel profil':draft.cpu,gpu:shared!==!!draft.shared||values.vt!==+draft.vt.toFixed(6)?'Özel profil':draft.gpu}:{...draft};
 if(!valid(next)){$('error').textContent=tr('Boş bellek toplam belleği aşamaz.','Available memory cannot exceed total memory.');return}
 if(shared){
  next.cap=next.cap??next.vf;
  next.vf=Math.min(next.cap,Math.max(0,next.rf-2));
 }
 $('reserve').value=shared?2:+(next.vt-next.vf).toFixed(2);
 hw=next;activated=true;origin=manual?'Elle girilen profil':draft.source;
 bindTools(next);
 
 $('hardware').close();showProfile();filter='';selected=now().m.name;refresh(false);
};
$('export').onclick=()=>{
 const data=[tr(['Model','Amaç','Nicemleme','Token','GGUF bayt','KV GiB','Toplam GiB','Yerleşim','Karma RAM GiB','Boş VRAM GiB','Boş RAM GiB','GGUF deposu','Sürüm'],['Model','Use case','Quantization','Tokens','GGUF bytes','KV GiB','Total GiB','Placement','Hybrid RAM GiB','Free VRAM GiB','Available RAM GiB','GGUF repository','Revision'])];
 if(view==='models'){
  for(const r of list)data.push([r.m.name,tx(r.m.tag),r.q,r.ctx,r.m.sizes[r.q]||'',fmt(r.kv),r.total?fmt(r.total):'',modeText(r),r.extra?fmt(r.extra):'',fmt(hw.vf),fmt(hw.rf),r.m.repo,r.m.sha]);
 }else{
  data.length=0;
  reportCSV.forEach((row,i)=>data.push([...row,...(i?[$('quant').value,$('context').value,fmt(hw.vf),fmt(hw.rf)]:[tx('Nicemleme'),'Tokens',tr('VRAM bütçesi','VRAM budget'),tr('Boş RAM','Available RAM')])]));
 }
 data.forEach((row,i)=>row.push(i?state.sessions:T('Oturum','Sessions'),i?state.kv:'KV'));
 if(confirm(T('Liste bellek verilerini içerir. Paylaşım için Raporlar bölümünü kullanabilirsin. Kaydedilsin mi?','This list includes memory details. Use Reports for sharing. Save list?')))deliver(csvEncode(data),'ModelAtlas-'+view+'.csv');
};
boot();
