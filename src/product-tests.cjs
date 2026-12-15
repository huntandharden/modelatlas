module.exports=async(page,assert)=>{
 const status=await page.evaluate(()=>{
  const check=(b,n)=>{if(!b)throw Error(n)};
  const id=catalog.findIndex(m=>m.name==='Qwen3-14B');
  acceptDevice({cpu:'Example',gpu:'Example GPU',rt:32,rf:12,vt:12,vf:10,os:'Linux',devices:[{name:'A',total:12,free:10},{name:'B',total:8,free:7}],psi:2,limited:true});
  state.model=id;state.kv='f16';state.sessions=1;state.headroom=0;
  $('context').value=8192;$('quant').value='Q4_K_M';switchView('advisor');
  const r=now();
  check($('studio').querySelector('.atlasstrip')&&r.mode==='mix','placement');
  check(allocation(r,activeDevice().devices)[1].remaining===0,'dual');
  const proposal=document.querySelector('[data-plan="Q4_K_M,q4_0"]');
  check(!!proposal,'free option');proposal.click();check(now().mode==='gpu'&&now().ctx===8192,'keep target');
  document.querySelector('[data-op=undoGoal]').click();check(state.kv==='f16','undo');
  switchView('bench');
  $('engineJson').value=JSON.stringify({models:[{model:'Example',size_vram:8*GiB,context_length:8192}]});$('lmsGiB').value=11;
  document.querySelector('[data-op=engines]').click();check(readings.get(signature(r))?.length===2,'import');
  switchView('disk');check($('diskReport').textContent.includes('2.00%'),'pressure');
  switchView('trust');check(!!$('verifyRelease'),'signature controls');
  return [r.mode,needGpu(r),freeOptions(r).length];
 });
 console.log('Advisor, GPU, KV, undo, provider comparison, pressure',status);
 await page.locator('#verifyRelease').setInputFiles('fixtures/checksums.txt');
 await page.locator('#verifySig').setInputFiles('fixtures/checksums.txt.sig');
 await page.locator('[data-op=verifyRelease]').click();
 await page.waitForFunction(()=>document.getElementById('verifyStatus').textContent.includes('verified ·'));
 await page.locator('#verifyRelease').setInputFiles('Model-Atlasi.html');
 await page.locator('[data-op=verifyRelease]').click();
 await page.waitForFunction(()=>document.getElementById('verifyStatus').textContent.includes('not verified'));
 await page.evaluate(()=>{switchView('advisor');chooseTheme('light')});
 await page.screenshot({path:'advisor-rc.png'});
 await page.setViewportSize({width:390,height:844});
 const bad=await page.evaluate(()=>{
  const over=[];
  for(const [k] of pages){switchView(k);if(document.documentElement.scrollWidth>innerWidth+2)over.push(k)}
  switchView('report');chooseTheme('dark');
  return over;
 });
 console.log('390px overflow',bad);
 await page.screenshot({path:'report-rc.png'});
 assert.deepEqual(bad,[]);
}
