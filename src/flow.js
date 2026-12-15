let activated=false,remembering=false,stored=[],installInfo=[],installOS=null,toastTimer;
const activeScale=()=>state.sessions*({f16:1,q8_0:34/64,q4_0:18/64}[state.kv]);
const cacheLabel=()=>state.sessions+T(' oturum',' session'+(state.sessions>1?'s':''))+' · '+state.kv.toUpperCase();
const profileLabel=()=>origin==='Simülasyon'?T('Simülasyon','Simulation'):origin==='Örnek profil'?T('Örnek profil','Example profile'):origin==='Yerel ölçüm'?T('Yerel ölçüm','Local snapshot'):origin==='Kayıtlı profil'?T('Kayıtlı profil','Saved profile'):tx(origin);
// The profile schema and storage key are independent of the public release number.
const storageKey='modelatlas.v4';
const sidebar=[['home','models','run','advisor','settings'],['home','models','run','advisor','lab','bench','cost','trust','setup','report','settings'],pages.map(p=>p[0])];
const action=(a,text,cls='')=>`<button type="button" class="${cls}" data-op="${a}">${text}</button>`;
const inputFile=(id,accept,title)=>`<label class="upload">${title}<input id="${id}" type="file" accept="${accept}"></label>`;
function toast(s){
 clearTimeout(toastTimer);$('toast').textContent=s;$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,5000);
}
function dialog(title,content){
 $('choiceContent').innerHTML=`<div class="dialogTitle"><h2>${title}</h2><button type="button" data-op="close" aria-label="${tx('Kapat')}">×</button></div>${content}`;
 if(!$('choice').open)$('choice').showModal();
}
function explainTerms(){
 const terms=[['GGUF',T('Ağırlıklar ve yapılandırma bilgilerini içeren model dosyası.','Model file with weights and configuration.')],
 ['VRAM',T('Ekran kartı belleği. Boş miktar toplamdan az olabilir.','GPU memory. Free memory may be lower than total.')],
 [T('Bağlam','Context'),T('Mesaj geçmişi, giriş ve yanıt için ayrılan alan. Token sayısı sabit bir sayfa sayısına karşılık gelmez.','Space for history, input and output. Tokens do not equal a fixed page count.')],
 ['Q4_K_M / Q8_0',T('Modelin saklama hassasiyeti. Q4 genellikle daha az alan ister. Kalite farkı modele bağlıdır.','Weight precision. Q4 generally takes less space. Quality depends on the model.')],
 ['KV cache',T('Önceki tokenlar için ayrılan bellek. Uzun metinler ve eş zamanlı sohbetler daha çok yer tutar.','Memory for previous tokens. Longer contexts and concurrent chats increase it.')],
 [T('Karma kullanım','Hybrid inference'),T('Katmanların bir kısmı GPU’da, kalanı sistem belleğinde.','Some layers on the GPU, others on the host.')],
 ['MoE',T('Her adımda belirli uzmanlar çalışır. Tüm uzmanlar için bellek planlanır.','Only selected experts run per step. Storage includes all experts.')]];
 dialog(T('Kısa sözlük','Quick glossary'),terms.map(([k,v])=>`<h3>${k}</h3><p>${v}</p>`).join(''));
}
function renderContext(r){
 $('contextBar').innerHTML=`<div class="barLead">${view==='home'?T('Çalışma ayarları','Session settings'):esc(r.m.name)}<small>${r.q} · ${pretty(r.ctx)} token · ${cacheLabel()}</small></div><div>${action('active',T('Düzenle','Adjust'))}${action('save',T('Kaydet','Save'))}${action('terms','?','terms')}</div>`;
}
function renderStudio(){
 if(view!=='report')fullReport=false;
 const normal=classic.includes(view),welcome=!activated;
 document.documentElement.dataset.level=state.level;
 document.body.classList.toggle('welcome',welcome);
 document.body.dataset.view=view;
 if(view==='models'&&selected)state.model=catalog.findIndex(m=>m.name===selected);
 studio.classList.toggle('simple',state.level===0&&view==='run');
 document.querySelector('h1').textContent=nameOf(view);
 document.querySelector('.title').hidden=welcome;
 document.querySelector('.hardware').hidden=welcome||!['home','models','compare','advisor','run','lab','disk'].includes(view);
 document.querySelector('.controls').hidden=welcome||!normal;
 $('export').hidden=welcome||!normal;
 $('endnote').textContent='ModelAtlas '+releaseVersion+'   /   '+T('Katalog ','Catalog ')+catalogDate+'   ·   '+T('Yerel çalışma','Local processing');
 const nav=sidebar[state.level];
 $('menu').innerHTML=nav.map(id=>`<button data-view="${id}" aria-pressed="${view===id}"><i>${icon(id)}</i>${nameOf(id)}</button>`).join('')+
 `<div class="railtools">${action('tree',T('Tüm araçlar','All tools'))}${action('profiles',T('Kayıtlarım','Saved profiles'))}<small>${T(['Temel mod','Gelişmiş mod','Uzman modu'][state.level],['Basic mode','Advanced mode','Expert mode'][state.level])}</small></div>`;
 $('menu').onclick=e=>{const b=e.target.closest('[data-view]');if(b)switchView(b.dataset.view)};
 const b=$('menu').querySelector('[aria-pressed=true]');
 if(b&&innerWidth<=1100)$('menu').scrollLeft=b.offsetLeft-$('menu').offsetLeft-8;
 const r=now();
 $('contextBar').hidden=welcome;
 renderContext(r);
 studio.hidden=!welcome&&normal;
 if(welcome)studio.innerHTML=onboarding();
 else if(!normal){
 const fn={home:dashboard,run:checkFit,advisor:advisor,settings:settings,optimize:optimizer,bench:bench,cost:cost,trust:trust,runtime:runtime,report:report,lab:lab,quality:quality,import:importPage,setup:setup}[view];
 studio.innerHTML=(!['home','settings','cost','import','quality'].includes(view)?settingsBar(r):'')+
 (view==='run'?verdict(r):'')+(['setup','runtime'].includes(view)?diskNotice(r):'')+(view==='run'?placement(r)+hardwareList(r):view==='advisor'?placement(r)+targetView(r)+panel(T('Donanım','Hardware'),hardwareList(r)):view==='trust'?securityCenter(r):'')+fn(r)+ (view==='bench'?engineInput(r)+performanceBox(r):'')+supportLinks(r);
 if(view==='import'&&lastInput&&(!state.workload||state.workload==='LLM'))localEstimate(lastInput);
 }
 remember();
}
function supportLinks(r){
 const routes={run:['setup','bench','trust','quality','import'],advisor:['lab','disk','optimize','cost'],bench:['quality','setup'],setup:['runtime','bench','trust'],optimize:['lab','advisor'],settings:['import','quality','trust'],report:['lab','cost']};
 return routes[view]?`<div class="related">${rowButtons(...routes[view].map(k=>go(k)))}</div>`:'';
}
function atlasArt(){
 let paths='',peak=[0,0,0];
 const fn=(x,y)=>Math.exp(-((x-306)**2/14700+(y-162)**2/7600))+.53*Math.exp(-((x-112)**2/12500+(y-280)**2/6400))+.35*Math.exp(-((x-477)**2/8700+(y-61)**2/9900))+.04*Math.cos((x-y)/27);
 for(let j=0;j<32;j++){
  const val=.015+j*.032;let d='';
  for(let x=-10;x<520;x+=7)for(let y=-8;y<376;y+=7){
   const pts=[[x,y],[x+7,y],[x+7,y+7],[x,y+7]],z=pts.map(([u,v])=>fn(u,v)),cross=[];
   if(z[0]>peak[2])peak=[x,y,z[0]];
   for(let k=0;k<4;k++){
    const l=(k+1)%4;
    if((z[k]>val)!==(z[l]>val)){
     const t=(val-z[k])/(z[l]-z[k]);
     cross.push(pts[k].map((v,i)=>(v+(pts[l][i]-v)*t).toFixed(1)).join(' '));
    }
   }
   for(let i=0;i<cross.length;i+=2)d+='M'+cross[i]+'L'+cross[i+1];
  }
  paths+=`<path opacity="${j%5?.52:1}" d="${d}"/>`;
 }
 return `<svg viewBox="0 0 510 360" class="map" aria-hidden="true"><g stroke="currentColor" stroke-width="1.05" stroke-linecap="round" fill="none">${paths}</g><g transform="translate(${peak[0]} ${peak[1]})"><circle r="12" fill="var(--paper)" stroke="var(--accent)" stroke-width="1.6"/><circle r="6" fill="var(--accent)"/><path d="M0 -13v-62h60" fill="none" stroke="var(--accent)" stroke-width="1.6"/><path d="M1 -74h52l-12 11 12 11H1Z" fill="var(--accent)"/></g></svg>`;
}
let art;
function onboarding(){
 return `<section class="arrival"><div class="welcomeText"><div class="overline">ModelAtlas &nbsp; / &nbsp; ${releaseVersion}</div>
 <h1>${T('Bu bilgisayarda<br>hangi model <em>çalışır?</em>','Which model fits<br><em>this computer?</em>')}</h1>
 <p>${T('Donanımını seç. Modelleri karşılaştır, belleğe sığan ayarları bul. Bilgilerin bu cihazda kalır.','Choose your hardware, compare models and find settings that fit. Your data stays on this device.')}</p></div>
 <div class="cartography">${art??=atlasArt()}</div></section>
 <div class="startGrid"><div><h2>${T('Nasıl başlayalım?','How would you like to start?')}</h2>
 <p>${T('Verilerini nasıl gireceğini sen seç.','Choose how to provide your hardware details.')}</p>
 <div class="startList">${[['detect','cpu',T('Bilgisayarımı analiz et','Analyze my computer'),T('Ölçüm ve içe aktarma seçenekleri','Measurement and import options')],['manual','sliders',T('Bellek değerlerini gir','Enter memory values'),T('RAM ve ekran kartı belleği yeterli','All you need is RAM and GPU memory')],['profiles','drive',T('Kayıtlı profilimi aç','Open a saved profile'),T('Bu tarayıcıdan veya JSON dosyasından','From this browser or a JSON file')],['example','layers',T('Örnek sistemi incele','Try the sample system'),'RTX 4070 Ti SUPER · 96 GB RAM']].map(([k,i,t,u])=>`<button data-op="${k}"><i>${icon(i)}</i><span>${t}<small>${u}</small></span><i>${icon('right')}</i></button>`).join('')}</div></div>
 <aside class="introNote"><div class="overline">${T('YEREL ANALİZ','LOCAL ANALYSIS')}</div><h2>${T('İndirmeden önce dene.','Plan before downloading.')}</h2>
 <p>${T('Model dosyasını indirmeden bellek ihtiyacını gör. Ekran kartını değiştirmeden önce daha küçük bir ayarla neler yapabileceğine bak.','Estimate memory before downloading. See what a smaller configuration could do before replacing your GPU.')}</p>
 <div class="figures"><div><b>${catalog.length}</b>${T('model','models')}</div><div><b>${cards.length}</b>${T('kart profili','GPU profiles')}</div><div><b>${catalog.reduce((a,m)=>a+Object.keys(m.sizes).length,0)}</b>GGUF</div></div>${action('terms',T('Terimlere göz at','Glossary'))}
 </aside></div>`;
}
