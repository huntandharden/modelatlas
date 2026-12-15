// Model identity and run conditions must agree. Raw provider results remain reference-only.
function runIdentity(r){
 return {model:r.m.name,quant:r.q,revision:r.m.sha,hashes:(r.m.files[r.q]||[]).map(f=>f.hash),context:r.ctx,kv:state.kv,sessions:state.sessions,
 cpu:hw.cpu,gpu:hw.gpu,vram:hw.vt,ram:hw.rt,shared:!!hw.shared,os:state.os,layers:r.mode==='gpu'?r.m.layers:r.split||0,secondary:state.secondary};
}
function classifySample(s,r){
 const match=s.atlas,expect=runIdentity(r);
 if(!match||typeof match!=='object'||!expect.hashes.length||r.m.local||!hasModel(r)||r.mode==='no')return 'reference';
 if(Object.keys(expect).some(k=>JSON.stringify(match[k])!==JSON.stringify(expect[k])))return 'different';
 if(s.model&&s.model!==expect.model)return 'different';
 if(s.model_filename&&String(s.model_filename).split(/[\\/]/).pop()!==r.m.files[r.q][0].file.split('/').pop())return 'different';
 if((s.type_k&&s.type_k!==expect.kv)||(s.type_v&&s.type_v!==expect.kv)||(s.context_length&&s.context_length!==expect.context)||
   (s.n_gpu_layers!=null&&s.n_gpu_layers!==expect.layers&&!(r.mode==='gpu'&&s.n_gpu_layers===r.m.layers+1)))return 'different';
 return typeof s.engineVersion==='string'&&/^[\w. +_-]{1,70}$/.test(s.engineVersion)&&typeof s.timestamp==='string'&&s.timestamp.length<40&&Number.isFinite(Date.parse(s.timestamp))?'match':'reference';
}
function showSamples(data,output){
 const r=now(),key=signature(r);
 const positive=x=>Number.isFinite(x)&&x>0&&x<=1e15;
 const rows=Array.isArray(data)?data:[data];
 for(const s of rows.slice(0,100)){
  if(!s||typeof s!=='object')continue;
  const ollama=s.done===true&&positive(s.eval_count)&&positive(s.eval_duration);
  const tps=ollama?s.eval_count*1e9/s.eval_duration:s.n_gen>0&&s.n_prompt===0?s.avg_ts:0;
  if(!positive(tps)||tps>1e7)continue;
  const type=ollama?'Ollama':'llama-bench';
  const source=type+' · '+String(s.model||s.model_filename||s.model_type||'?').split(/[\\/]/).pop().slice(0,120);
  const tier=classifySample(s,r);
  const row=document.createElement('p');
  row.textContent=source+' · '+fmt(tps)+' token/s · '+(tier==='match'?T('Koşullar eşleşti','Metadata match'):tier==='different'?T('Farklı yapılandırma','Different configuration'):T('Sadece referans · eksik kimlik','Reference only · incomplete identity'));
  output.append(row);
  if(tier!=='match')continue;
  const samples=Array.isArray(s.samples_ts)?s.samples_ts.filter(x=>positive(x)&&x<1e7).slice(0,256):[];
  const sample={source,tps,provenance:[s.engineVersion,new Date(s.timestamp).toISOString(),r.m.sha,state.os,hw.gpu,s.atlas.layers+' layers'].join(' · '),
   prompt:positive(s.prompt_eval_count)&&positive(s.prompt_eval_duration)?s.prompt_eval_count*1e9/s.prompt_eval_duration:null,
   load:positive(s.load_duration)?s.load_duration/1e9:null,ttft:positive(s.ttft_ms)?s.ttft_ms:null,samples};
  const b=document.createElement('button');b.textContent=T('Bu ölçümü kullan','Use this result');
  b.onclick=()=>{if(key===signature(now())&&classifySample(s,now())==='match'){measured.set(key,sample);renderStudio()}};
  output.append(b);
 }
 if(!output.childElementCount)throw Error();
}

