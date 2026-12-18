import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage();await p.setViewport({width:1920,height:1080});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text())});
const B='http://localhost:8765/';const sl=ms=>new Promise(r=>setTimeout(r,ms));
await p.goto(B+'index.html');await p.evaluate(()=>localStorage.clear());await p.goto(B+'index.html');await sl(300);
await p.evaluate(async()=>{await FP.sb.auth.signUp({email:'papa@x.in',password:'x'});FP.S.user={id:'u-papa@x.in'};await FP.sb.rpc('create_family',{fam_name:'Maurya family',my_name:'Papa',my_color:'#2f8cff'});await FP.loadAll();const s=document.createElement('script');s.src='seed.js';document.body.appendChild(s);await new Promise(r=>s.onload=r);await SEED();});
console.log('seeded',await p.evaluate(()=>FP.all().length));
// become a TV
await p.evaluate(()=>{localStorage.removeItem('mockuser');localStorage.removeItem('fp.cache.v1')});
await p.goto(B+'tv.html');await sl(800);await p.screenshot({path:'/tmp/shots/tv-pair.png'});
await p.evaluate(()=>{const db=window.__mockdb,u=JSON.parse(localStorage.mockuser);db.members.push({user_id:u.id,family_id:db.families[0].id,name:'Living room TV',role:'tv'});localStorage.mockdb=JSON.stringify(db)});
await sl(6000);await p.screenshot({path:'/tmp/shots/tv-master.png'});await p.evaluate(()=>location.hash='month');await sl(300);await p.screenshot({path:'/tmp/shots/tv-pin.png'});for(const k of '1234')await p.keyboard.press(k);await sl(600);await p.screenshot({path:'/tmp/shots/tv-after-pin.png'});
for(const s of ['morning','evening','month','week','home','renew','health','meds','trips','kids','family','ward','night','alerts']){await p.evaluate(x=>location.hash=x,s);await sl(700);await p.screenshot({path:`/tmp/shots/tv-${s}.png`})}
await p.evaluate(()=>location.hash='guest');await sl(700);await p.screenshot({path:'/tmp/shots/tv-guest.png'});
console.log(JSON.stringify(errs.filter(e=>!/gvt1|fonts/.test(e))));await b.close();
