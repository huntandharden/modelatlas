const $=id=>document.getElementById(id);
const releaseVersion='2.0 RC1';
let lang=new URLSearchParams(location.search).get('lang')==='tr'?'tr':'en', view='models';
$('language').value=lang;
const tr=(a,b)=>lang==='tr'?a:b;
const words={
'Model Atlası':'Model Atlası','Çevrimdışı':'Offline','Nasıl hesaplanır?':'How it works','CSV indir':'Export CSV',
'Model uyumluluğu':'Model compatibility','Donanımı düzenle':'Edit hardware','Ekran kartı':'Graphics card',
'VRAM · boş / toplam':'VRAM · free / total','İşlemci':'Processor','RAM · boş / toplam':'RAM · free / total',
'Modeller':'Models','GPU karşılaştır':'Compare GPUs','NVMe planı':'NVMe planner',
'Model ara':'Search models','Kullanım amacı':'Use case','Tüm amaçlar':'All use cases','Genel':'General','Kod':'Coding','Akıl yürütme':'Reasoning',
'Bağlam uzunluğu':'Context length','Nicemleme':'Quantization','Bellek':'Memory','Yerleşim':'Placement',
'GPU değişirse ne kazanırım?':'What changes with a different GPU?',
'Alternatif ekran kartı':'Alternative GPU','Diğer VRAM kullanımı (GiB)':'Other VRAM use (GiB)','Ek RAM':'Extra RAM',
'NVMe ile hangi modeller denenebilir?':'Which models could use NVMe?',
'GGUF dosyasını diskte tutup ağırlıkların bir kısmını gerektiğinde okuma senaryosu.':'Keep a GGUF file on disk and read some weights on demand.',
'Boş NVMe alanı (GiB)':'Free NVMe space (GiB)','Diskten okuma sınırı (GiB)':'Off-memory limit (GiB)',

'Donanım profili':'Hardware profile','Boş belleği Windows, macOS veya Linux sisteminizden girin. GPU kullanmayacaksanız VRAM alanlarına 0 yazın.':'Enter available memory from Windows, macOS or Linux. Set both VRAM fields to 0 for CPU only.',
'Bellek yapısı':'Memory architecture','Ayrı VRAM / CPU':'Dedicated VRAM / CPU','Birleşik bellek · Apple Silicon':'Unified memory · Apple Silicon',
'Toplam VRAM (GiB)':'Total VRAM (GiB)','Boş VRAM (GiB)':'Free VRAM (GiB)','Toplam RAM (GiB)':'Total RAM (GiB)','Boş RAM (GiB)':'Available RAM (GiB)',
'Birleşik bellekte RAM ve VRAM toplanmaz. GPU üst sınırı için Metal çalışma kümesi bütçesini girebilirsiniz. Varsayılan üst sınır toplamın %75’i ile sınırlı bir tahmindir.':'Unified memory is counted only once. Enter the Metal working set budget if known. The default cap of 75% of total memory is a heuristic.',
'Donanım ölçümünü yükle (.json)':'Import hardware snapshot (.json)',
'Ölçüm isteğe bağlıdır. Profil yalnız izin verirsen saklanır.':'Hardware measurement and local profile storage are opt-in.',
'İlk profile dön':'Restore initial profile','Uygula':'Apply','Kapat':'Close','Görünümler':'Views','Model ayarları':'Model settings',
'Model kataloğu':'Model catalog','Model ayarlarını sıfırla':'Reset model settings','Önceki sayfa':'Previous page','Sonraki sayfa':'Next page',
'Kayıt yok':'Unavailable','Bağlam fazla':'Context limit','RAM düşük':'Low RAM','Bellek az':'Low memory','İlk ölçüm':'Initial snapshot','Elle girilen profil':'Manual profile','Dosyadan ölçüm':'Imported snapshot','Özel profil':'Custom profile','Örnek işlemci':'Example CPU','GPU kapalı':'GPU disabled',
'1   Tahmini bellek':'1   Estimated memory','2   Belleğe yerleşim':'2   Placement','3   Sıralama ve kaynaklar':'3   Ranking and sources','Gizlilik':'Privacy',
'GGUF boyutuna oturum başına KV önbelleği ve kullanılan cihaz başına 1 GiB çalışma payı eklenir. 1 GiB = 1.073.741.824 bayt. Tek oturumda bağlam, giriş ve yanıtın toplamıdır.':'Add KV per session and 1 GiB per device to the combined GGUF file size. 1 GiB = 1,073,741,824 bytes. Context includes input and output for one session.',
'KV bayt = 2 × katman × KV başlığı × boyut × token × oturum × (FP16 için 2, Q8_0 için 34/32, Q4_0 için 18/32)':'KV bytes = 2 × layers × KV heads × dimension × tokens × sessions × (FP16 2, Q8_0 34/32, Q4_0 18/32)',
'Boş RAM’in 2 GiB’ı sistem için ayrılır. Toplam ihtiyaç boş VRAM’e sığıyorsa GPU, sığmıyorsa katmanlar bölünebildiği varsayımıyla karma kullanım değerlendirilir. Karma modda GPU ve RAM tarafına ayrı ayrı 1 GiB çalışma payı ayrılır. GPU tarafı en az bir ortalama katman almalıdır. Yalnız CPU için tüm yükün kalan RAM’e sığması gerekir.':'2 GiB of available RAM is reserved for the system. Try full GPU placement first, then split layers between the GPU and host where supported. Split mode reserves 1 GiB per device and requires space for at least one average layer on the GPU. CPU-only mode must fit in the remaining RAM.',
'Bağlam, modelin yapılandırılmış sınırını aşarsa veya seçilen GGUF sürümü katalogda yoksa model uygun sayılmaz. Kaydırmalı pencere ve önbellek sıkıştırması hesaba katılmaz. Sürücü, arka uç, yükleme anı ve katman boyutu sonuçları değiştirebilir.':'Contexts over the configured limit and missing GGUF variants are excluded. Sliding windows and compressed caches are not modeled. Drivers, backends, loading peaks and layer sizes affect results.',
'Önce GPU, ardından karma ve CPU gelir. Her grupta önce daha büyük modeller gösterilir. Ekrandaki parametre sayıları eşitse daha az bellek isteyen öne çıkar. Bu sıralama kalite puanı vermez. Model ayrıntılarında kaynak depoları ve sürümleri bulunur. MoE modellerinde tüm uzmanlar belleğe dahil edilir.':'GPU comes first, followed by hybrid and CPU. Within a group, larger models come first. Ties in displayed parameter count favor lower memory use. This is not a quality ranking. Model details include repositories and revisions. All experts count for MoE models.',
'Sayfa ağ isteği yapmaz ve model çalıştırmaz. Profil ve tercihler yalnızca izin verirsen bu tarayıcıda saklanır. Ölçüm anlıktır. Örnek profil kendi bilgisayarını temsil etmez.':'The page makes no network requests and runs no models. Local browser storage is opt-in only. Hardware readings are snapshots. The example profile does not represent your computer.'
};
const tx=s=>lang==='en'&&Object.hasOwn(words,s)?words[s]:s;
const localized=[];
for(const el of document.querySelectorAll('body *:not(script):not(svg):not(path)')){
 for(const node of el.childNodes){
  if(node.nodeType!==3)continue;
  const raw=node.textContent, key=raw.trim().replaceAll('\u00a0',' ');
  if(Object.hasOwn(words,key))localized.push(()=>node.textContent=lang==='tr'?raw:words[key]);
 }
 for(const attr of ['title','aria-label']){
  const key=el.getAttribute(attr);
  if(key&&Object.hasOwn(words,key))localized.push(()=>el.setAttribute(attr,tx(key)));
 }
}
function localize(){
 document.documentElement.lang=lang;
 document.title='ModelAtlas '+releaseVersion+tr(' · Yerel LLM analizi',' · Local LLM planner');
 localized.forEach(f=>f());
 Object.assign(modes,tr({gpu:'Tam GPU',mix:'Karma',cpu:'CPU',no:'Uygun değil'},{gpu:'Full GPU',mix:'Hybrid',cpu:'CPU',no:'No fit'}));
 $('context').innerHTML=contexts.map(c=>'<option value="'+c+'">'+pretty(c)+tr(' token',' tokens')+'</option>').join('');
 themeButton();
}
function themeButton(){
 const dark=document.documentElement.classList.contains('dark');
 const label=tr('Koyu tema','Dark mode');
 $('theme').setAttribute('aria-pressed',dark);
 $('theme').setAttribute('aria-label',label);
 $('theme').title=label;
 $('theme').innerHTML=icon(dark?'sun':'moon');
}
$('theme').onclick=()=>{chooseTheme(document.documentElement.classList.contains('dark')?'light':'dark');if(view==='settings')renderStudio();remember()};
$('language').onchange=()=>{
 $('toast').hidden=true;const c=$('context').value;lang=$('language').value;localize();$('context').value=c;showProfile();refresh(false);
};
