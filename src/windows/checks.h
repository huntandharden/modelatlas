#pragma once
// Only the fixed diagnostic runs on --self-test. No input scripts or debugging port.
constexpr auto tests=LR"TEST((()=>{
 try{
  if(lang!=='en'||activated||localStorage.getItem(storageKey)||!isSecureContext||!crypto.subtle)return 21;
  const click=op=>document.querySelector('[data-op="'+op+'"]').click();
  click('example');
  if(!activated||catalog.length!==61||!now().total)return 22;
  const record=validateScenario(snapshot('portable'));
  if(record.device.rt!==hw.rt||remembering)return 23;
  remembering=true;remember();remembering=false;
  if(validateScenario(JSON.parse(localStorage.getItem(storageKey)).active).device.rt!==hw.rt)return 37;
  localStorage.removeItem(storageKey);
  try{validateScenario({...record,device:{...record.device,cpu:'<script>'}});return 24}catch{}
  state.level=2;
  for(const language of ['tr','en']){
   $('language').value=language;
   $('language').dispatchEvent(new Event('change'));
   if(lang!==language)return 25;
   for(const mode of ['light','dark']){
    chooseTheme(mode);
    if(document.documentElement.classList.contains('dark')!==(mode==='dark'))return 26;
    for(const [id] of pages){
     switchView(id);
     const target=['models','compare','disk'].includes(id)?$(id):$('studio');
     if(view!==id||target.hidden||!target.textContent.trim())return 27;
    }
   }
  }
  if(pages.length<17)return 28;
  switchView('home');
  window.chrome.webview.postMessage('invalid');
  document.querySelector('[data-op="restart"]')?.click();
  if(!document.querySelector('[data-op="detect"]')) {activated=false;switchView('home')}
  click('detect');
  if(!$('choice').open)return 29;
  click('measure');
  return 0;
 }catch(e){return 30}
})())TEST";
constexpr auto afterMeasure=LR"TEST((()=>{
 if(!activated||origin!=='Yerel ölçüm'||!valid(hw)||localStorage.getItem(storageKey))return 31;
 let fired=false;
 window.addEventListener('securitypolicyviolation',e=>{if(e.violatedDirective==='connect-src')fired=true});
 fetch('/test-blocked').catch(()=>setTimeout(()=>{if(fired)window.chrome.webview.postMessage('csp-ok')},100));
 window.open('https://modelatlas.invalid/not-allowed');
 downloadJSON({ok:true},'ModelAtlas-Test.json');
 return hw.vt>0?0:32;
})())TEST";
