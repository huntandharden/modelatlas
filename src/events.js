studio.addEventListener('input',e=>{
 const x=e.target;
 if(x.dataset.hash!=null){
  const f=now().m.files[now().q][+x.dataset.hash];
  checks.set(f.hash,x.value.trim().toLowerCase());
  x.closest('.hash').querySelector('[role=status]').textContent=hashStatus(f);
 }
 if(x.type==='number'&&x.dataset.set){
  if(x.validity.valid&&x.value!=='')state[x.dataset.set]=x.valueAsNumber;
  else delete state[x.dataset.set];
  if(view==='cost')studio.querySelectorAll('.metrics,.fact,.note').forEach(b=>b.hidden=true);
  if(view==='advisor'&&$('quotes'))$('quotes').closest('.box').querySelectorAll('.note,.fact').forEach(b=>b.hidden=true);
 }
});
studio.addEventListener('change',async e=>{
 const x=e.target,k=x.dataset.set;
 if(x.tagName==='SELECT'&&k){
  if(k==='language'){$('language').value=x.value;$('language').onchange();return}
  if(k==='q'||k==='ctx')$(k==='q'?'quant':'context').value=x.value;
  else if(k==='theme')chooseTheme(x.value);
  else{
   if(k==='currency'){
    state.prices={};
    for(const m of ['quote','budget','base','purchase','tariff','apiIn','apiOut','ramCost'])delete state[m];
   }
   state[k]=['model','rival','level','secondary','sessions','headroom','goal','quoteGPU'].includes(k)?Number(x.value):x.value;
   if(k==='model')selected=now().m.name;
   if(k==='quoteGPU')state.quote=state.prices[state.quoteGPU];
  }
  refresh(false);
 }
 if(!x.files?.length)return;
 const file=x.files[0];
 if(x.id==='readFile'){
  const output=$('diskTest');
  try{
   if(!file.size)throw Error();
   const n=Math.min(file.size,128*1024*1024),start=performance.now();x.disabled=true;
   for(let pos=0;pos<n;pos+=4*1024*1024)await file.slice(pos,Math.min(n,pos+4*1024*1024)).arrayBuffer();
   state.readSpeed=n/1048576*1000/Math.max(.1,performance.now()-start);
   output.textContent=fmt(state.readSpeed)+' MiB/s · '+fmt(n/1048576)+' MiB';
  }catch{output.textContent=T('Dosya okunamadı.','File read failed.')}finally{x.disabled=false}
 }
 if(x.id==='sample'){
  const output=$('sampleResult');output.replaceChildren();
  try{
   if(file.size>2097152)throw Error();
   showSamples(JSON.parse(await file.text()),output);
  }catch{output.textContent=T('Geçerli ölçüm bulunamadı. JSON sınırı 2 MiB.','No valid result found. JSON limit is 2 MiB.')}
 }
});
studio.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.model!=null){state.model=+d.model;switchView('run');return}
 if(d.go){
  if(d.id!=null){state.model=+d.id;selected=now().m.name}
  if(d.go==='models'){$('purpose').value=d.use||'';$('query').value='';selected=now().m.name}
  switchView(d.go);
  if(d.focus)$(d.focus)?.scrollIntoView({block:'center'});
  return;
 }
 if(d.setq||d.apply){
  if(d.apply)$('context').value=d.apply;
  $('quant').value=d.setq||d.q;refresh(false);return;
 }
 if(d.delete){delete state.prices[d.delete];renderStudio();return}
 switch(d.action){
 case 'edit':$('edit').click();break;
 case 'compute':
  if([...studio.querySelectorAll('input')].every(n=>n.reportValidity()))renderStudio();
  break;
 case 'quote':
  if(!validNumber('quote',.01)||![...$('quotes').querySelectorAll('input')].every(n=>n.reportValidity())){
   $('quoteError').textContent=T('Geçerli bir kart fiyatı girin.','Enter a valid card price.');return;
  }
  state.prices[state.quoteGPU??0]=state.quote;renderStudio();break;
 case 'local':localTest(b);break;
 case 'clearSample':measured.delete(signature(now()));renderStudio();break;
 case 'CSV':case 'JSON':case 'PDF':exportReport(d.action);break;
 }
});
