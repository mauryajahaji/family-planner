import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());else if(m.text().startsWith('hit'))console.log(m.text())});
p.on('dialog',async d=>{const a={'Type the 6-digit code shown on the TV':'000000'};await d.accept(d.message().startsWith('Delete')?undefined:(a[d.message()]||d.defaultValue()))});
const U='http://localhost:8765/index.html';
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.goto(U);
const shot=async n=>{await new Promise(r=>setTimeout(r,300));await p.screenshot({path:`/tmp/shots/${n}.png`,fullPage:true})};
await shot('p0-auth');
await p.click('.seg button[data-m=up]');await p.type('input[name=email]','papa@x.in');await p.type('input[name=pw]','password1');await p.click('#ab');
await p.waitForSelector('#sf');await p.click('#nm button[data-val=Papa]');await p.click('#sf .seg button[data-m=new]');
await p.$eval('input[name=fam]',e=>e.value='Maurya family');await shot('p1-setup');await p.click('#sf button[type=submit]');
await p.waitForSelector('.hero');
// add items via API for speed
await p.evaluate(async()=>{const t=FP.d.today(),a=n=>FP.d.addDays(t,n);
 const L=[['event',{title:'Mama birthday dinner',date:a(1),time:'19:30',person:'All'}],['task',{title:'Pay CESC bill',date:t,person:'Papa'}],['task',{title:'Book gas cylinder',person:'Maa'}],
 ['shopping',{title:'Milk',qty:'2 L'}],['shopping',{title:'Gobindobhog rice'}],['school',{title:'Parent-teacher meeting',kind:'Meeting',date:a(4),time:'16:00',person:'Lado'}],
 ['bill',{title:'Wi-Fi',date:a(6),amount:799,repeat:'monthly',person:'Papa'}],['renewal',{group:'Vehicles',title:'Bike insurance',person:'Papa',date:a(20)}],['renewal',{group:'My certificates',title:'First aid refresher',person:'Papa',date:a(75)}],
 ['memory',{title:'Winter picnic at Diamond Harbour',date:'2024-'+t.slice(5),person:'Maa',story:'Lovely sunny day',photos:['f/1.jpg']}],['milk',{title:'Milk',date:t,litres:1.5}],['chore',{title:'Fold clothes',person:'Lado',repeat:'daily',stars:1}],
 ['doctor',{title:'Dr. Sen',person:'Maa',date:t,time:'10:30'}]];
 for(const [m,v] of L)await FP.add(m,v);await FP.setSettings({milkRate:56});});
await shot('p2-today');
await p.goto(U+'#cal');await shot('p3-cal');
await p.goto(U+'#tabs');await shot('p4-tabs');
await p.goto(U+'#m/renewal');await shot('p5-renewal');
await p.goto(U+'#m/memory');await shot('p6-memory');
await p.goto(U+'#m/milk');await shot('p7-milk');
await p.goto(U+'#m/bill');await new Promise(r=>setTimeout(r,400));console.log('sheet before',await p.evaluate(()=>document.getElementById('sheet').className));await p.evaluate(()=>{const b=document.querySelector('main [data-addq=bill]');const r=b.getBoundingClientRect();const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);console.log('hit',el.outerHTML.slice(0,80),JSON.stringify(r));b.click()});await new Promise(r=>setTimeout(r,400));console.log('sheet after',await p.evaluate(()=>document.getElementById('sheet').className), errs);await shot('p8-form');
await p.type('#fm input[name=title]','Electricity (CESC)');await p.evaluate(()=>document.querySelector('#fm button[type=submit]').click());await new Promise(r=>setTimeout(r,300));
await p.goto(U+'#settings');await shot('p9-settings');
await p.goto(U+'#add');await shot('p10-add');
await p.goto(U+'#today');await p.evaluate(()=>document.querySelector('[data-tick]').click());await shot('p11-ticked');
console.log('items',await p.evaluate(()=>FP.all().length),'errors',JSON.stringify(errs));
await b.close();
