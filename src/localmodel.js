// Bounded metadata reader. Tensor payloads are never executed or loaded.
const architectures=['llama','qwen2','qwen3','qwen3moe','qwen3_moe','mistral','mixtral','phi3','olmo2','granite','smollm3'];
const sizeTypes=[1,1,2,2,4,4,4,1,0,0,8,8,8];
class Header {
 constructor(f,start=0,len=0){this.file=f;this.off=start;this.end=Math.min(f.size,128*1024*1024);this.at=-1;this.count=0}
 async read(n){
  if(!Number.isSafeInteger(n)||n<0||n>1048576||this.off+n>this.end)throw Error();
  if(this.at===-1||this.off+n>this.at+this.buf.byteLength){
   this.at=this.off;this.buf=new DataView(await this.file.slice(this.off,Math.min(this.end,this.off+Math.max(n,65536))).arrayBuffer());
  }
  const pos=this.off-this.at;this.off+=n;return [this.buf,pos];
 }
 async int(n){const [v,p]=await this.read(n);const x=n===8?Number(v.getBigUint64(p,true)):n===4?v.getUint32(p,true):n===2?v.getUint16(p,true):v.getUint8(p);if(!Number.isSafeInteger(x))throw Error();return x}
 skip(n){if(!Number.isSafeInteger(n)||n<0||this.off+n>this.end)throw Error();this.off+=n}
 async str(keep){
  const n=await this.int(8);
  if(!keep){this.skip(n);return}
  if(n>4096)throw Error();
  const [v,p]=await this.read(n);return new TextDecoder().decode(new Uint8Array(v.buffer,p,n));
 }
 async value(type,keep){
  if(type===8)return this.str(keep);
  if(type===9){
   const t=await this.int(4),n=await this.int(8);
   if(t===9||t>12||n>2e6||keep)throw Error();
   if(t===8){
    this.count+=n;if(this.count>1500000)throw Error();
    for(let i=0;i<n;i++){await this.str(false);if(i%32768===32767)await new Promise(r=>setTimeout(r,0))}
   }else this.skip(n*sizeTypes[t]);
   return;
  }
  if(!sizeTypes[type])throw Error();
  if(keep){if(![0,2,4,10].includes(type))throw Error();return this.int(sizeTypes[type])}
  this.skip(sizeTypes[type]);
 }
}
async function gguf(f){
 const h=new Header(f);
 if(await h.int(4)!==0x46554747||![2,3].includes(await h.int(4)))throw Error();
 const tensors=await h.int(8),n=await h.int(8),fields=new Map();
 if(!tensors||tensors>200000||n<1||n>20000)throw Error();
 for(let i=0;i<n;i++){
  const k=await h.str(true),t=await h.int(4);
  const keep=/^(general\.architecture|split\.count|general\.alignment|[\w]+?\.(block_count|context_length|embedding_length|attention\.(head_count|head_count_kv|key_length|value_length)))$/.test(k);
  const val=await h.value(t,keep);
  if(keep){if(fields.has(k))throw Error();fields.set(k,val)}
 }
 if((fields.get('split.count')??1)!==1)throw Error();
 let maxOffset=0;
 for(let i=0;i<tensors;i++){
  await h.str(false);const nd=await h.int(4);if(nd<1||nd>4)throw Error();
  h.skip(nd*8+4);maxOffset=Math.max(maxOffset,await h.int(8));
 }
 const align=fields.get('general.alignment')??32;
 if(!align||align>4096||Math.ceil(h.off/align)*align+maxOffset>=f.size)throw Error();
 const arch=fields.get('general.architecture'),g=k=>fields.get(arch+'.'+k);
 const num=g('attention.head_count'),dim=g('attention.key_length')??g('embedding_length')/num;
 if(g('attention.value_length')!=null&&g('attention.value_length')!==dim)throw Error();
 return {arch,layers:g('block_count'),heads:g('attention.head_count_kv')??num,dim,ctx:g('context_length'),bytes:f.size};
}
function configModel(c,bytes){
 return {arch:c.model_type,layers:c.num_hidden_layers,heads:c.num_key_value_heads??c.num_attention_heads,dim:c.head_dim??c.hidden_size/c.num_attention_heads,ctx:c.max_position_embeddings,bytes};
}
function localEstimate(v){
 if(!architectures.includes(v.arch)||![v.layers,v.heads,v.dim,v.ctx,v.bytes].every(i=>Number.isSafeInteger(i)&&i>0)||v.layers>1024||v.heads>1024||v.dim>4096||v.ctx>16777216||v.bytes>2**44)throw Error();
 const m={...v,name:T('Yerel model','Local model'),local:true,sizes:{file:v.bytes}};
 const r=estimate(m,'file',+$('context').value,hw);
 const last=$('ownResult');
 last.innerHTML=panel(T('Yerel dosya tahmini','Local file estimate'),line(T('Mimari','Architecture'),v.arch)+line(T('Katman / KV başlığı / boyut','Layers / KV heads / dimension'),[m.layers,m.heads,m.dim].join(' / '))+line(T('Bağlam sınırı','Context limit'),pretty(m.ctx))+
 line(T('Ağırlıklar','Weights'),size(r.weight))+line(cacheLabel(),size(r.kv))+line(tx('Bellek'),size(r.total))+line(tx('Yerleşim'),pill(r))+note(advice(r).join(' '))+
 (hasModel(r)?gpuAdvice(r).replace(/<div class="links">.*?<\/div>/g,''):'')+rowButtons(action('active',T('Ayarları değiştir','Adjust settings'))));
 lastInput=v;
}
let lastInput=null,inputRevision=0;
function clearLocalResult(){
 lastInput=null;
 inputRevision++;
 if($('ownResult'))$('ownResult').replaceChildren();
}
const workloads=['LLM','Vision / Multimodal','Embedding','Reranker','OCR','Speech to text','Text to speech','Image generation'];
function importPage(){
 const type=state.workload||'LLM';
 const text=type==='LLM';
 const fixed=type==='Embedding'||type==='Reranker';
 const image=['Vision / Multimodal','OCR','Image generation'].includes(type);
 const fields=text?num('ownLayers',T('Katman','Layers'),32,1024,1)+num('ownHeads','KV heads',8,1024,1)+num('ownDim',T('Başlık boyutu','Head size'),128,4096,1)+num('ownCtx',T('Azami bağlam','Max context'),32768,16777216,1):
 num('ownBuffer',image?T('Görsel başına ara bellek (GiB)','Per-image buffer (GiB)'):fixed?T('Dizi başına ara bellek (GiB)','Buffer per sequence (GiB)'):T('Ses parçası başına ara bellek (GiB)','Buffer per audio segment (GiB)'))+
 num('ownBatch',T('Paralel öğe','Parallel items'),1,2048,1)+num('ownExtra',image?T('Görüntü bileşenleri (GiB)','Vision components (GiB)'):T('Ek kodlayıcı bileşenleri (GiB)','Extra encoder components (GiB)'),0);
 return panel(T('Kendi modelini incele','Inspect your model'),`<p>${T('Bilgisayarından bir dosya seç veya kutuya bırak. Dosya internete gönderilmez. GGUF v2/v3 tek dosyalı, standart dikkat mimarileri desteklenir.','Choose or drop a local file. No upload. Single-file GGUF v2/v3 with supported standard attention only.')}</p>
 <div id="drop">${icon('drive')}${inputFile('modelFile','.gguf,.json,.safetensors','GGUF · config.json · Safetensors')}</div>
 <p>${T('config.json için önce alttaki gerçek ağırlık boyutunu gir. Tek Safetensors seçersen boyutu alınır, ardından config.json seç.','For config.json enter the actual weight size below first. A single Safetensors file supplies its size. Then select config.json.')}</p>
 <div class="links"><input id="hub" placeholder="https://huggingface.co/Qwen/Qwen3-14B" aria-label="Hugging Face URL">${action('hub',T('Katalogda bul','Find locally'))}</div><p>${T('Adresler çevrimdışı katalogda aranır. Bilinmeyen modeller için dosya veya elle giriş kullan.','URLs are matched offline. Use a file or manual entry for other models.')}</p>`)+
 panel(T('Elle hesapla','Manual estimate'),`<div class="inputgrid">${pick('workload',T('Model türü','Model type'),workloads.map(v=>[v,v]),type)}${num('ownWeight',T('Ağırlık boyutu (GiB)','Weight size (GiB)'),'',16384,.000001)}${fields}</div>${action('manualCalc',T('Hesapla','Calculate'),'primary')}`+
 (text?'':note(T('Kapasite bütçesi. Uygulamanın ölçülen ara belleğini gir. Sabit çalışma payı 1 GiB. LLM önbelleği eklenmez.','Capacity budget. Supply measured buffer sizes. Includes a 1 GiB runtime reserve, no LLM cache.'))))+'<div id="ownResult" role="status"></div>';
}
function ownError(){clearLocalResult();if($('ownResult'))$('ownResult').innerHTML=note(T('Veriler eksik, biçim bozuk veya mimari desteklenmiyor. Tek parça standart GGUF ya da geçerli boyutlar kullan.','Incomplete, invalid or unsupported architecture. Use a standard standalone GGUF or valid dimensions.'),'warn')}
const ownValue=k=>studio.querySelector('[data-set="'+k+'"]').valueAsNumber;
async function ownFile(file){
 const out=$('ownResult');if(!file||!out)return;
 clearLocalResult();
 const revision=inputRevision;
 const current=()=>out.isConnected&&revision===inputRevision;
 out.textContent=T('Başlık okunuyor…','Reading header…');
 try{
  let v;
  if(/\.gguf$/i.test(file.name))v=await gguf(file);
  else if(/\.safetensors$/i.test(file.name)){
   const h=new Header(file),n=await h.int(8);if(n>8*1024*1024||n+8>=file.size)throw Error();
   const meta=JSON.parse(await file.slice(8,8+n).text());
   const entries=Object.entries(meta).filter(([k])=>k!=='__metadata__');
   if(!entries.length||!entries.every(([,v])=>Array.isArray(v.data_offsets)&&v.data_offsets.length===2&&v.data_offsets.every(i=>Number.isSafeInteger(i)&&i>=0&&i<=file.size-n-8)&&v.data_offsets[0]<=v.data_offsets[1]))throw Error();
   if(!current())return;
   state.ownWeight=file.size/GiB;studio.querySelector('[data-set=ownWeight]').value=state.ownWeight;
   out.textContent=T('Tek dosya boyutu okundu. Şimdi config.json seç.','Single file size read. Now choose config.json.');return;
  }else if(/\.json$/i.test(file.name)&&file.size<1048576)v=configModel(JSON.parse(await file.text()),Math.round(ownValue('ownWeight')*GiB));
  else throw Error();
  if(current())localEstimate(v);
 }catch{if(current())ownError()}
}
studio.addEventListener('input',e=>{
 if(e.target.dataset.set?.startsWith('own')||e.target.dataset.set==='workload')clearLocalResult();
});
studio.addEventListener('dragover',e=>{if(e.target.closest('#drop'))e.preventDefault()});
studio.addEventListener('drop',e=>{e.preventDefault();if(e.target.closest('#drop'))ownFile(e.dataTransfer.files[0])});
studio.addEventListener('change',e=>{if(e.target.id==='modelFile')ownFile(e.target.files[0])});
studio.addEventListener('click',e=>{
 const op=e.target.closest('[data-op]')?.dataset.op;
 if(op==='hub'){
  try{
   const url=new URL($('hub').value);
   if(url.protocol!=='https:'||url.hostname!=='huggingface.co')throw Error();
   const q=url.pathname.split('/').slice(1,3).join('/').toLowerCase();
   const id=catalog.findIndex(m=>[m.source,m.repo].some(s=>s.toLowerCase()===q));if(id<0)throw Error();
   state.model=id;switchView('run');
  }catch{toast(T('Bu adres yerel katalogda yok.','URL not found in the local catalog.'))}
 }
 if(op==='manualCalc'){
  clearLocalResult();
  try{
   const bytes=Math.round(ownValue('ownWeight')*GiB);
   if(!Number.isSafeInteger(bytes)||bytes<=0||bytes>2**44)throw Error();
   if(!state.workload||state.workload==='LLM')localEstimate({bytes,arch:'llama',layers:ownValue('ownLayers'),heads:ownValue('ownHeads'),dim:ownValue('ownDim'),ctx:ownValue('ownCtx')});
   else{
    const batch=ownValue('ownBatch'),buf=ownValue('ownBuffer'),extra=ownValue('ownExtra');
    if(!Number.isInteger(batch)||batch<1||batch>2048||![buf,extra].every(n=>Number.isFinite(n)&&n>=0&&n<=16384))throw Error();
    const need=1+bytes/GiB+batch*buf+extra;
    $('ownResult').innerHTML=panel(esc(state.workload),line(T('Bellek bütçesi','Memory budget'),size(need))+line('GPU',budget(hw)>=need&&hw.rf>=2?'✓':'—')+line('RAM',hw.rf>=need+2?'✓':'—'));
   }
   $('ownResult').scrollIntoView({block:'nearest'});
  }catch{ownError()}
 }
});
