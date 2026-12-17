'use strict';
// Render a repository card from the same vector art as the planner.
// Optional developer dependency: playwright. No network or upload.
const { chromium }=require('playwright');
const { resolve }=require('node:path');
const { pathToFileURL }=require('node:url');
(async()=>{
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROME || undefined});
  try {
    const p=await b.newPage({offline:true,viewport:{width:1280,height:640}});
    await p.clock.setFixedTime(new Date('2026-12-17T11:00:00Z'));
    await p.goto(pathToFileURL(resolve(__dirname,'../Dawnrail.html')).href);
    await p.evaluate(()=>{
      const brand=document.querySelector('.brand');
      const board=document.querySelector('.board');
      const caption=document.createElement('p');
      caption.textContent='Offline time zone meeting planner';
      const top=document.createElement('section');
      top.append(brand,caption);
      document.body.replaceChildren(top,board);
      document.querySelector('.tools').remove();
      const css=document.createElement('style');
      css.textContent=`
        :root {--left:193px;--right:184px;--gap:26px}
        body {padding:38px 56px 46px}
        section {display:flex;align-items:center;justify-content:space-between;height:84px;margin-bottom:30px}
        .brand {font-size:74px;gap:15px;letter-spacing:-4px}
        .brand svg {width:82px;height:82px}
        p {font-size:30px;color:#385953;letter-spacing:-.7px}
        .board {border-radius:25px;padding:19px 32px 23px}
        .ruler {min-height:43px}
        .tag {font-size:13px}
        .place {min-height:119px}
        .cityname strong {font-size:25px}
        .cityname svg {display:none}
        .cityinfo {font-size:14px}
        .track {height:95px}
        .local strong {font-size:32px}
        .local small {font-size:14px}
        .local .finish {font-size:18px}
      `;
      document.head.append(css);
    });
    await p.screenshot({type:'jpeg',quality:94,path:resolve(__dirname,'../docs/dawnrail-preview.jpg')});
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
