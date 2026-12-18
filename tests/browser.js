'use strict';
// Optional development dependencies: playwright and axe-core. No network in the tested context.
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const input=resolve(process.argv[2] || resolve(__dirname,'../Dawnrail.html'));
const axe=readFileSync(process.env.AXE_PATH || require.resolve('axe-core/axe.min.js'),'utf8');
let checks=0, screens=0, layouts=0;
function eq(a,b,context) { assert.deepEqual(a,b,context); checks++; }
function ok(test,context) { assert.ok(test,context); checks++; }
function includes(s,part) { ok(s.includes(part),'Expected "'+part+'" in "'+s+'"'); }
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME || undefined});
  try {
    const requests=[], errors=[];
    async function open(touch=false) {
      const p=await browser.newPage({
        offline:true,hasTouch:touch,isMobile:touch,viewport:{width:touch?375:1344,height:touch?820:1050},
        locale:'en-US',timezoneId:touch?'Pacific/Honolulu':'Europe/Kyiv',acceptDownloads:true
      });
      p.setDefaultTimeout(4000);
      p.on('request',r=>{ if (/^https?:/.test(r.url())) requests.push(r.url()); });
      p.on('pageerror',e=>errors.push(e.message));
      p.on('console',msg=>{if (msg.type()==='error') errors.push(msg.text());});
      await p.clock.setFixedTime(new Date('2026-12-17T11:00:00Z'));
      await p.addInitScript(()=>{
        Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
          if (!window.allowCopy) throw new Error('blocked');
          window.lastCopy=text;
        }}});
      });
      await p.goto(pathToFileURL(input).href);
      await p.evaluate(axe);
      return p;
    }
    const p=await open();
    const at=q=>p.locator(q);
    const read=q=>at(q).innerText();
    const click=q=>at(q).click();
    const pick=(q,v)=>at(q).selectOption(String(v));
    const type=(q,v)=>at(q).fill(v);
    const key=k=>p.keyboard.press(k);
    const visible=q=>at(q).isVisible();
    const value=q=>at(q).inputValue();
    const date=d=>type('#date',d);
    async function screen(name,page=p) {
      const fails=await page.evaluate(async()=>{
        const r=await window.axe.run(document,{runOnly:{
          type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']
        }});
        return r.violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])]);
      });
      eq(fails,[],name+' axe: '+JSON.stringify(fails)); screens++;
    }
    async function checkLayout(w,page=p) {
      await page.setViewportSize({width:w,height:w<560?740:1030});
      const measurements=await page.evaluate(async()=>{
        // Allow the ruler’s ResizeObserver and its resulting paint to settle before measuring.
        for (let frame=0;frame<4;frame++) await new Promise(resolve=>requestAnimationFrame(resolve));
        const overflow=document.documentElement.scrollWidth-window.innerWidth;
        const modal=document.querySelector('dialog[open]');
        const bad=Array.from(document.querySelectorAll('h1,.local,.city,.actions,.intro,.ruler,.decision,header,.tools,.place,.day,.weekhead,.shared,.shared-control')).filter(e=>e.scrollWidth-e.clientWidth>2 && e.clientWidth);
        const knob=document.getElementById('knob').getBoundingClientRect();
        const ticks=[...document.querySelectorAll('#ticks span')].filter(x=>getComputedStyle(x).visibility==='visible')
          .map(x=>x.getBoundingClientRect()).filter(b=>b.left<knob.right && b.right>knob.left);
        return { overflow, modal:modal?modal.scrollWidth-modal.clientWidth:0,
          clipped:bad.map(e=>[e.className,e.scrollWidth-e.clientWidth]), ticks:ticks.length };
      });
      eq(measurements,{overflow:0,modal:0,clipped:[],ticks:0},'Layout at '+w+'px: '+JSON.stringify(measurements)); layouts++;
    }
    async function file(button,ext) {
      const [d]=await Promise.all([p.waitForEvent('download'),click(button)]);
      ok(d.suggestedFilename().endsWith(ext));
      return readFileSync(await d.path(),'utf8');
    }
    async function load(text) {
      await at('#file').setInputFiles({name:'example.json',mimeType:'application/json',buffer:Buffer.from(text)});
    }
    async function error(text,fragment) {
      await p.evaluate(()=>document.querySelector('#fileError').textContent='');
      await load(text);
      await p.waitForFunction(()=>document.querySelector('#fileError').innerText.length>0);
      includes(await read('#fileError'),fragment);
      ok(await visible('#planBox'));
    }
    const widths=[320,360,375,390,430,525,526,620,750,751,768,900,901,1024,1100,1101,1280,1440];
    eq(await value('#date'),'2026-12-18');
    eq(await read('#knob'),'14:30');
    eq(await at('.place').count(),3);
    eq(await at('.day').count(),7);
    eq(await at('.day.off').count(),2);
    eq(await read('#verdict'),'Works for everyone');
    includes(await read('#explain'),'14:00 and 15:15');
    includes(await read('#local1'),'09:30');
    includes(await read('#local2'),'20:00');
    eq(await visible('#warnings'),false);
    await screen('opening');
    eq(await at('#sharedStarts').getAttribute('open'),null);
    eq(await read('#sharedCount'),'6 starts');
    await at('#sharedStarts summary').focus(); await key('Enter');
    ok(await visible('#sharedTime'));
    eq(await at('#sharedTime optgroup').getAttribute('label'),'14:00 – 15:15');
    eq(await at('#sharedTime optgroup option').allTextContents(),['14:00','14:15','14:30','14:45','15:00','15:15']);
    eq(await value('#sharedTime'),await value('#hostTime'));
    await pick('#sharedTime',61);
    eq(await read('#knob'),'15:15'); includes(await read('#local2'),'20:45 – 21:30');
    includes(await file('#save','.ics'),'DTSTART:20261218T151500Z');
    await pick('#hostTime',62); eq(await value('#sharedTime'),'');
    await pick('#length',120);
    eq(await read('#sharedCount'),'1 start');
    eq(await at('#sharedTime optgroup option').allTextContents(),['14:00']);
    await pick('#sharedTime',56);
    eq(await read('#knob'),'14:00'); eq(await read('#verdict'),'Works for everyone');
    await pick('#length',180); eq(await visible('#sharedTime'),false);
    includes(await read('#sharedNote'),'180-minute meeting');
    await screen('no shared starts');
    await pick('#length',45); eq(await at('#sharedTime optgroup option').count(),6);
    await click('#best'); eq(await value('#sharedTime'),'58');
    await screen('shared starts');
    for (const w of [320,375,526,768,1280]) await checkLayout(w);
    if(process.env.CAPTURE_SHARED) await p.screenshot({path:process.env.CAPTURE_SHARED,type:'jpeg',quality:93,fullPage:true});
    await click('#sharedStarts summary');
    if(process.env.CAPTURE) await p.screenshot({path:process.env.CAPTURE,type:'jpeg',quality:93,fullPage:true});
    for (const w of widths) await checkLayout(w);
    const box=await at('.track').first().boundingBox();
    await p.mouse.move(box.x+box.width*0.60,box.y+30);
    await p.mouse.down(); await p.mouse.move(box.x+box.width/2,box.y+31,{steps:10}); await p.mouse.up();
    eq(await read('#knob'),'12:00');
    includes(await read('#local1'),'45 min out');
    includes(await read('#explain'),'Try 14:30');
    await screen('overrun');
    await click('#best'); eq(await read('#knob'),'14:30');
    await at('#axis').focus();
    for(const [k,t] of [['ArrowRight','14:45'],['ArrowLeft','14:30'],['PageUp','15:30'],['PageDown','14:30'],['Home','00:00'],['ArrowLeft','00:00'],['End','23:45'],['ArrowRight','23:45']]) {
      await key(k); eq(await read('#knob'),t);
    }
    includes(await read('#warnings'),'midnight');
    includes(await read('#local0'),'+1');
    includes(await read('#local2'),'Sat 19 Dec');
    await click('#h12');
    eq(await read('#knob'),'11:45 pm');
    eq(await at('#h12').getAttribute('aria-pressed'),'true');
    includes(await at('.sky').first().textContent(),'12p');
    for (const w of widths) await checkLayout(w);
    await click('#h24');
    await pick('#hostTime',62);
    includes(await read('#local2'),'15 min out');
    await pick('#length',180);
    await click('#best');
    eq(await read('#knob'),'13:30');
    includes(await read('#explain'),'Closest fit');
    await pick('#length',45);
    await click('#next'); eq(await value('#date'),'2026-12-19');
    includes(await read('#explain'),'No start fits');
    await click('#prev'); eq(await value('#date'),'2026-12-18');
    await click('[data-date="2026-12-21"]'); eq(await value('#date'),'2026-12-21');
    await date('2026-03-26');
    ok(await at('.mark').count()>0);
    includes(await read('#weekNote'),'offsets');
    await date('2026-03-29');
    eq(await at('#hostTime option').count(),92);
    includes(await read('#warnings'),'23 hours');
    eq((await at('#hostTime option').allTextContents()).includes('01:15'),false);
    await date('2026-10-25');
    eq(await at('#hostTime option').count(),100);
    const starts=await at('#hostTime option').allTextContents();
    eq(starts.filter(s=>s.startsWith('01:30')),['01:30 UTC+1','01:30 UTC']);
    await pick('#hostTime',6);
    includes(await read('#warnings'),'from UTC+1 to UTC');
    await screen('repeated hour');
    await click('#h12');
    for(const w of [320,375,526,751,901,1280]) await checkLayout(w);
    await click('#h24');
    await date('2020-01-01'); ok(await at('#prev').isDisabled());
    await date('2099-12-31'); ok(await at('#next').isDisabled()); eq(await at('.day').count(),1);
    await date('2026-12-18');
    await click('#rename');
    await screen('title');
    await type('#titleInput','   '); await key('Enter'); includes(await read('#nameError'),'printable');
    const title='Review, café; 你好 🌅';
    await type('#titleInput',title); await key('Enter'); eq(await read('#eventTitle'),title);
    await click('#copy'); ok(await visible('#manual'));
    const summary=await value('#textOutput');
    includes(summary,'09:30 – 10:15 UTC−5');
    includes(summary,'20:00 – 20:45 UTC+5:30');
    includes(summary,title);
    await screen('clipboard fallback');
    await key('Escape');
    await p.evaluate(()=>{window.allowCopy=true;});
    await click('#copy'); eq(await p.evaluate(()=>window.lastCopy),summary);
    const calendar=await file('#save','.ics');
    includes(calendar,'DTSTART:20261218T143000Z');
    includes(calendar,'DTEND:20261218T151500Z');
    includes(calendar,'SUMMARY:Review\\, café\\; 你好 🌅');
    ok(calendar.split('\r\n').every(x=>Buffer.byteLength(x)<=75));
    await click('#files'); await screen('files');
    const saved=await file('#savePlan','.json'), obj=JSON.parse(saved);
    eq(obj.title,title);
    eq(obj.team.length,3);
    eq(obj.instant,Date.parse('2026-12-18T14:30Z')/60000);
    await click('#add');
    await screen('add');
    for(const w of [320,375,768,1280]) await checkLayout(w);
    await type('#filter','not-actually-a-zone'); ok(await at('#commitCity').isDisabled());
    await type('#filter','Kyiv'); eq(await value('#city'),'Kyiv');
    await type('#filter','São Paulo'); includes(await value('#city'),'Paulo');
    await type('#filter','Tokyo'); eq(await value('#city'),'Tokyo');
    await pick('#opens',1320); await pick('#closes',120);
    includes(await read('#hoursHint'),'Overnight');
    for(let n=1;n<=5;n++) await click('[data-day="'+n+'"]');
    await click('#commitCity'); includes(await read('#placeError'),'at least one');
    await click('[data-day="6"]'); await click('#commitCity');
    eq(await at('.place').count(),4);
    includes(await read('#info3'),'22:00–02:00 +1');
    await click('[data-city="3"]');
    await pick('#closes',1320); includes(await read('#hoursHint'),'full day');
    await click('#remove'); eq(await at('.place').count(),3);
    await pick('#hostTime',95); await click('[data-city="2"]');
    await at('#host').check(); await click('#commitCity');
    eq(await value('#date'),'2026-12-19'); eq(await read('#knob'),'05:15');
    includes(await read('#local1'),'23:45');
    includes(await read('[data-city="0"]'),'Mumbai');
    await click('#files');
    await error('{','not valid JSON');
    await error(' '.repeat(33000),'32 KB');
    await error(JSON.stringify({...obj,instant:0}),'host date');
    await error(JSON.stringify({...obj,team:[]}), '1 to 8');
    await error(JSON.stringify({...obj,title:'Meeting\nUpdated'}),'title');
    await load(saved); await at('#planBox').waitFor({state:'hidden'});
    eq(await read('#knob'),'14:30'); eq(await read('#eventTitle'),title);
    const large=structuredClone(obj);
    large.team=Array.from({length:8},(_,i)=>({...obj.team[i%3],label:i?'W'.repeat(32):'<i id="example">No tags</i>'}));
    large.title='ABCDEFGHIJ'.repeat(8);
    await click('#files'); await load(JSON.stringify(large)); await at('#planBox').waitFor({state:'hidden'});
    eq(await at('#example').count(),0); eq(await at('.place').count(),8); ok(await at('#add').isDisabled());
    await screen('eight locations');
    for(const w of [320,375,526,751,901,1280]) await checkLayout(w);
    await click('#files'); p.once('dialog',d=>d.accept()); await click('#demo');
    eq(await read('#eventTitle'),'Team handoff'); eq(await at('.place').count(),3);
    await click('#help'); await screen('guide'); await key('Escape');
    const everyDay=[0,1,2,3,4,5,6];
    const city=(label,zone,start,end)=>({label,zone,start,end,days:everyDay});
    async function enterPlan(day,team,duration=30,twelve=false) {
      const utc=Date.parse(day+'T00:00:00Z')/60000;
      await click('#files');
      await load(JSON.stringify({version:1,title:'Shared start fixture',date:day,team,duration,twelve,instant:utc}));
      await at('#planBox').waitFor({state:'hidden'});
    }
    await enterPlan('2026-12-18',[city('UTC','UTC',0,0),city('Night shift','UTC',1320,120)]);
    await click('#sharedStarts summary');
    eq(await read('#sharedCount'),'15 starts in 2 windows');
    eq(await at('#sharedTime optgroup').evaluateAll(groups=>groups.map(g=>g.label)),['00:00 – 01:30','22:00 – 23:45']);
    await pick('#sharedTime',95); eq(await read('#knob'),'23:45');
    includes(await read('#local1'),'In hours'); includes(await read('#warnings'),'midnight');
    await enterPlan('2026-10-25',[city('London','Europe/London',0,0)],45);
    eq(await at('#sharedTime optgroup').count(),2); eq(await at('#sharedTime optgroup option').count(),100);
    const firstFold=at('#sharedTime option').filter({hasText:/^01:30 UTC\+1$/});
    const secondFold=at('#sharedTime option').filter({hasText:/^01:30 UTC$/});
    await pick('#sharedTime',await firstFold.getAttribute('value'));
    includes(await file('#save','.ics'),'DTSTART:20261025T003000Z');
    await pick('#sharedTime',await secondFold.getAttribute('value'));
    includes(await file('#save','.ics'),'DTSTART:20261025T013000Z');
    await click('#h12'); eq(await at('#sharedTime option:checked').textContent(),'1:30 am UTC');
    await screen('shared starts on repeated clock hour');
    await enterPlan('2026-03-29',[city('London','Europe/London',0,0)],45);
    eq(await at('#sharedTime optgroup option').count(),92);
    eq((await at('#sharedTime optgroup option').allTextContents()).some(s=>/^01:/.test(s)),false);
    await click('#sharedStarts summary');
    await click('#files'); await load(saved); await at('#planBox').waitFor({state:'hidden'});
    eq(await visible('#tips'),false);
    for(let n=0;n<2;n++) { await click('[data-city="0"]'); await click('#remove'); }
    eq(await at('.place').count(),1); await click('[data-city="0"]'); eq(await visible('#remove'),false);
    await key('Escape');
    const touch=await open(true);
    await checkLayout(375,touch); await screen('mobile',touch);
    const track=await touch.locator('.track').first().boundingBox();
    await touch.touchscreen.tap(track.x+track.width/4,track.y+20);
    eq(await touch.locator('#knob').innerText(),'06:00');
    await touch.locator('#best').tap();
    eq(await touch.locator('#knob').innerText(),'14:30');
    await touch.locator('#sharedStarts summary').tap();
    ok(await touch.locator('#sharedTime').isVisible());
    await touch.locator('#sharedTime').selectOption('61');
    eq(await touch.locator('#knob').innerText(),'15:15');
    await checkLayout(320,touch);
    await screen('mobile shared starts',touch);
    await touch.locator('#add').tap(); await screen('mobile editor',touch); await checkLayout(320,touch);
    eq(requests,[],'No HTTP requests'); eq(errors,[],'No page or console errors');
    console.log('Chromium',browser.version(),'·',checks,'checks, including',layouts,'layouts and',screens,'axe screens; 0 HTTP requests.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
