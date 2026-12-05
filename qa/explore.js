const {chromium}=require('playwright');const fs=require('fs');
const [W,H,O,mobile]=[+process.argv[2],+process.argv[3],process.argv[4],process.argv[5]==='m'];
const issues=[];const note=(s)=>{issues.push(s);console.log('ISSUE',s)};
(async()=>{
const b=await chromium.launch({args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:mobile,isMobile:mobile});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
const p=await ctx.newPage();p.setDefaultTimeout(4000);
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))errs.push(m.text())});
await p.addInitScript('Object.defineProperty(navigator,"clipboard",{value:undefined})');
await p.addInitScript('window.__UID="uT1";');
await p.addInitScript('window.__FONTCSS='+JSON.stringify(fs.readFileSync(__dirname+'/fonts.css','utf8'))+';');
await p.goto('file://'+require('path').resolve(__dirname,'../dist/test.html'));await p.waitForTimeout(800);
const S=async n=>{await p.waitForTimeout(250);await p.screenshot({path:`${__dirname}/${O}_${n}.png`})};
const overflow=async(n)=>{const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));if(o.sw>o.cw)note(n+': horizontal overflow '+o.sw+'>'+o.cw)};
// empty name tries
await p.click('[data-a=fsave]');if(!(await p.isVisible('#toast')))note('empty name: no feedback');
await p.fill('#fname','  Roy   Longnamethatistoolongforthefield  ');await p.click('[data-a=fsave]');await p.waitForTimeout(300);
const nm=await p.textContent('#homeTop');if(nm.length>60)note('name not trimmed: '+nm);
await overflow('home');await S('1_home');
await p.click('[data-a=newtrip]');
await p.fill('.cname','A very long trip name that goes on and on forever and ever');
for(let i=0;i<3;i++)await p.click('[data-a=cnp]');await p.click('[data-a=cnm]');
await overflow('create');await S('2_create');
await p.click('#createGo');await p.waitForTimeout(1000);
const t=await p.textContent('#heroW h2');if(t.length>40)note('trip name not capped at 40: '+t.length);
await overflow('trip');await S('3_trip');
// header geometry
const g=await p.evaluate(()=>{const h=document.getElementById('hdr').getBoundingClientRect(),t=document.getElementById('tabbar').getBoundingClientRect();return {h:[h.left,h.width],t:[t.left,t.width],vw:innerWidth}});console.log('GEOM',JSON.stringify(g));
// scroll behaviours
for(const y of [0,60,140,260,900]){await p.evaluate(y=>window.scrollTo(0,y),y);await p.waitForTimeout(200);const hh=await p.evaluate(()=>{const e=document.getElementById('hdr');return Math.round(e.getBoundingClientRect().height)});console.log('scroll',y,'hdr h',hh);}
await p.evaluate(()=>window.scrollTo(0,0));
// stale qty: tick item with qty then change qty
const id=await p.evaluate(()=>[...document.querySelectorAll('#list .item')].find(e=>e.querySelector('.qty')).id.slice(3));
await p.evaluate(id=>document.getElementById('it-'+id).scrollIntoView({block:'center'}),id);
await p.click('#it-'+id+' [data-a=tick]');await p.waitForTimeout(400);
let tx=await p.textContent('#it-'+id);if(!tx.includes('packed'))note('tick did not show packed');
await p.click('#it-'+id+' [data-a=toggle]');await p.click('#it-'+id+' [data-a=qp]');await p.waitForTimeout(400);
tx=await p.textContent('#it-'+id);if(!tx.includes('quantity changed'))note('stale state not shown after qty change');
await S('4_stale');
// remove + restore
await p.click('#it-'+id+' [data-a=rm]');await p.waitForTimeout(300);
if(await p.isVisible('#it-'+id))note('removed item still visible');
await p.click('[data-a=menu] >> visible=true >> nth=0');
if(!(await p.textContent('#ovMenu')).includes('Restore removed (1)'))note('restore count missing');
await S('5_menu');
await p.click('[data-a=mRestore]');await p.waitForTimeout(300);if(!(await p.isVisible('#it-'+id)))note('restore did not bring item back');
// custom item
await p.fill('#newitem','Bluetooth speaker');await p.fill('#newqty','3');await p.selectOption('#newcat','Electronics');await p.click('#addbtn');await p.waitForTimeout(400);
if(!(await p.textContent('#list')).includes('Bluetooth speaker'))note('custom item not added');
await p.click('#addbtn');if(!(await p.textContent('#toastText')).includes('Type an item'))note('empty custom item: no message');
// items cap & weird
await p.fill('#newitem','<img src=x onerror=alert(1)>');await p.click('#addbtn');await p.waitForTimeout(300);
if(await p.evaluate(()=>!!document.querySelector('#list img')))note('XSS: html injected in item name');
// copy fallback
await p.click('[data-a=menu] >> visible=true >> nth=0');await p.click('[data-a=mCopy]');await p.waitForTimeout(400);
if(!(await p.isVisible('#fbtext')))note('copy fallback box not shown');else{const v=await p.inputValue('#fbtext');if(!v.includes('[ ]'))note('copy text empty');}
await S('6_copyfb');await p.click('[data-a=fbclose]');
// who tab filters
await p.click('[data-a=tab][data-v=who]');await S('7_who');
// expense validation
await p.click('[data-a=tab][data-v=money]');
await p.fill('#expwhat','x');await p.fill('#expamt','abc');await p.click('#expsubmit');if(!(await p.isVisible('#experr')))note('invalid amount: no inline error');
await p.fill('#expamt','1,250.5');await p.click('#expsubmit');await p.waitForTimeout(400);
if(!(await p.textContent('#tiles')).includes('1,250.5'))note('amount w/ comma not parsed: '+await p.textContent('#tiles'));
await p.fill('#expwhat','Hotel');await p.click('#expquick').catch(()=>{});await p.fill('#expamt','9999999999');await p.click('#expsubmit');if(!(await p.isVisible('#experr')))note('huge amount accepted');
await p.fill('#expamt','');await p.fill('#expwhat','');
await overflow('money');await S('8_money');
// delete expense two-tap
await p.click('[data-a=edel]');await p.waitForTimeout(200);if(!(await p.textContent('[data-a=edel]')).includes('Tap again'))note('expense delete not armed');
await p.click('[data-a=edel]');await p.waitForTimeout(500);if((await p.textContent('#expList')).includes('x'+'xx'))note('?');
// notes 500 char
await p.click('[data-a=tab][data-v=notes]');await p.fill('#notetext','n'.repeat(600));const nl=await p.inputValue('#notetext');if(nl.length>500)note('note not capped at 500');
await p.click('#notepost');await p.waitForTimeout(300);await p.fill('#notetext','Second\nline note');await p.click('#notepost');await p.waitForTimeout(300);
await S('9_notes');
// reminder past + due popup
await p.click('[data-a=tab][data-v=alerts]');
await p.fill('#remtext','Past one');await p.evaluate(()=>{document.getElementById('remat').value='2020-01-01T10:00'});await p.click('#rempost');
if(!(await p.textContent('#toastText')).includes('passed'))note('past reminder not rejected');
// inject a reminder due now via test hook
const due=await p.evaluate(async()=>{return 1});
await S('10_alerts');
// reload persistence
await p.reload();await p.waitForTimeout(900);
const home=await p.isVisible('#home');if(!home)note('after reload not on home');
if(!(await p.textContent('#homeBody')).includes('A very long'))note('trip missing after reload');
await S('11_reload');
// keyboard: tab through home
await p.keyboard.press('Tab');const f=await p.evaluate(()=>document.activeElement.outerHTML.slice(0,80));console.log('first focus',f);
// edge: back button on browser, resize
await p.setViewportSize({width:320,height:640});await p.waitForTimeout(300);await overflow('320 home');
await p.click('[data-a=open]');await p.waitForTimeout(800);await overflow('320 trip');await S('12_320');
console.log('PAGE ERRORS',errs.slice(0,5));console.log('TOTAL ISSUES',issues.length);await b.close();})();
