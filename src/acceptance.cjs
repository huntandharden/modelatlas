const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true,args:['--disable-extensions','--disable-sync','--disable-background-networking']});
try{
const page=await b.newPage({viewport:{width:1280,height:896}});page.setDefaultTimeout(4500);
let network=0,errors=[];page.on('pageerror',e=>{console.error(e.stack.slice(0,400));errors.push(e.message)});
await page.route(/^https?:/,route=>{network++;return route.abort()});
const url=pathToFileURL(path.resolve('Model-Atlasi.html')).href;
await page.goto(url+'#legacy');await page.waitForSelector('[data-op="example"]');
assert.equal(await page.evaluate(()=>location.hash.length+localStorage.length),0);
await page.locator('[data-op="example"]').first().click();
const pack=JSON.parse(fs.readFileSync('ModelAtlas-catalog.json'));
console.log('G1/G3: clean session, no device URL or attached executable launcher');
const result=await page.evaluate(async pack=>{
 const check=(n,val)=>{if(!val)throw Error(n)};
 state.level=2;switchView('bench');
 const r=now(),target=$('sampleResult'),s={done:true,model:'Unrelated-example-model',eval_count:100,eval_duration:1e9};
 showSamples(s,target);check('G2 raw',!target.querySelector('button')&&!measured.size);
 const good={...s,model:r.m.name,atlas:runIdentity(r),engineVersion:'test',timestamp:'2026-12-12T09:00:00Z'};
 for(const bad of [{...good,model:'Other'},{...good,atlas:{...good.atlas,kv:'wrong'}},{...good,atlas:{...good.atlas,hashes:[]}}])check('G2 mismatch',classifySample(bad,r)!=='match');
 showSamples(good,target);target.querySelector('button').click();check('G2 match',measured.get(signature(r)).tps===100);
 const before=signature(r);state.sessions=2;check('G2 isolation',!measured.has(signature(r)));state.sessions=1;
 check('G4',csvEncode([['  =value','+text','hello"ok','@word']]).includes('"\'  =value";"\'+text";"hello""ok";"\'@word"'));
 switchView('report');
 const priv=()=>$('previewRows').textContent.includes(hw.gpu);check('G6 hidden',!priv());
 $('privateReport').click();check('G6 opt in',priv());switchView('home');switchView('report');check('G6 reset',!priv());
 const floor={version:401,hash:'a'.repeat(64)};
 check('G5 lower',!allowedVersion(400,'a'.repeat(64),floor));check('G5 conflict',!allowedVersion(401,'b'.repeat(64),floor));
 await loadSigned(pack);
 let rejected=false;try{await loadSigned({...pack,data:pack.data.slice(0,-4)+'AAAA'})}catch{rejected=true}
 check('G5 invalid signature',rejected&&catalog.length===61);
 return [catalogVersion,updateMode];
},pack);
console.log('G2/G4/G5/G6 passed',result);
await page.reload();await page.waitForFunction(()=>typeof updateMode==='string'&&updateMode==='verified');
await page.locator('[data-op="example"]').first().click();
console.log('Catalog restored after signature verification');
const views=await page.evaluate(()=>{
 let total=0;state.level=2;
 for(const language of ['tr','en']){
 $('language').value=language;$('language').onchange();
 for(const mode of ['dark','light']){
 chooseTheme(mode);
 for(const [id] of pages){
 switchView(id);const el=['models','disk','compare'].includes(id)?$(id):$('studio');
 if(el.hidden||!el.textContent.trim())throw Error('Empty '+id);total++;
 }
 }}
 return total;
});
console.log('View checks',views);
await page.evaluate(()=>switchView('report'));
const download=page.waitForEvent('download');await page.locator('[data-action="JSON"]').click();
const data=JSON.parse(fs.readFileSync(await (await download).path()));
assert(!('CPU' in data||'GPU' in data));console.log('Private fields absent in real report',Object.keys(data).length);
const csv=page.waitForEvent('download');await page.locator('[data-action="CSV"]').click();
const csvText=fs.readFileSync(await (await csv).path(),'utf8');
assert(!csvText.includes('"CPU";')&&!csvText.includes('"GPU";')&&csvText.includes('Catalog version'));
await page.evaluate(()=>{window.print=()=>{const paper=$('atlasPrint');window.testPrinted=!!paper&&!paper.textContent.includes(hw.gpu)&&paper.textContent.includes(now().m.name)}});
await page.locator('[data-action="PDF"]').click();
assert(await page.evaluate(()=>window.testPrinted&&!$('atlasPrint')));
console.log('Redaction: CSV bytes and isolated print DOM pass');
if(fs.existsSync('product-tests.cjs'))await require('./product-tests.cjs')(page,assert);
assert.equal(network,0);assert.deepEqual(errors,[]);console.log('PASS, zero HTTP requests and page errors');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

