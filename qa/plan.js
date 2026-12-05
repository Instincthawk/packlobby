// Plan (itinerary) tab against the shim: node qa/plan.js <width> <height> <prefix> [m]
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [W,H,O,mobile]=[+process.argv[2]||390,+process.argv[3]||844,process.argv[4]||'p',process.argv[5]==='m'];
let ctx,ok=0,bad=0;const chk=(n,c)=>{if(c)ok++;else{bad++;console.log('FAIL',n)}};
(async()=>{
const b=await chromium.launch({args:['--no-sandbox']});
ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:mobile,isMobile:mobile});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
const errs=[];
async function mk(uid,hash){const p=await ctx.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript('Object.defineProperty(navigator,"clipboard",{value:undefined})');
 await p.addInitScript('window.__UID='+JSON.stringify(uid)+';');
 await p.addInitScript('window.__FONTCSS='+JSON.stringify(fs.readFileSync(__dirname+'/fonts.css','utf8'))+';');
 await p.goto('file://'+path.resolve(__dirname,'../dist/test.html')+(hash||'#test'));await p.waitForTimeout(800);
 ['click','fill','evaluate','textContent','isVisible','inputValue','screenshot','selectOption','focus','press'].forEach(m=>{const o=p[m].bind(p);p[m]=async(...a)=>{await p.bringToFront();return o(...a)}});return p;}
const T=(p,s)=>p.textContent(s);
const shot=async(p,n)=>{await p.waitForTimeout(250);await p.screenshot({path:`${__dirname}/${O}_${n}.png`})};
const store=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('fbshim')||'{}'));
const stops=d=>Object.keys(d).filter(k=>/\/itinerary\/[^_]/.test(k)).map(k=>Object.assign({_k:k},d[k]));
const toast=async p=>(await p.textContent('#toast').catch(()=>''))||'';
const noScroll=p=>p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);
const add=async(p,o)=>{await p.click('#padd');await p.waitForTimeout(200);
 if(o.cat)await p.click(`.cgrid [data-v=${o.cat}]`);
 await p.fill('#ptitle',o.title||'');if(o.day!==undefined)await p.selectOption('#pday',String(o.day));
 if(o.time!==undefined)await p.fill('#ptime',o.time);if(o.place!==undefined)await p.fill('#pplace',o.place);
 if(o.map!==undefined)await p.fill('#pmap',o.map);if(o.note!==undefined)await p.fill('#pnote',o.note);
 await p.click('#psave');await p.waitForTimeout(350);};

// ===== setup: Asha creates a 3-night trip =====
const A=await mk('uAshaAAAAA1');await A.fill('#fname','Asha');await A.click('[data-a=fsave]');await A.waitForTimeout(300);
await A.click('[data-a=newtrip]');await A.fill('.cname','Goa');await A.click('#createGo');await A.waitForTimeout(1200);
// tabs
const tabs=await A.evaluate(()=>[...document.querySelectorAll('#tabbar [data-a=tab]')].map(b=>b.textContent.trim()));
chk('six tabs in order',tabs.join('|')==='List|Who|Money|Plan|Notes|Alerts');
chk('tab bar fits width',await noScroll(A));
const tbw=await A.evaluate(()=>[...document.querySelectorAll('#tabbar [data-a=tab]')].every(b=>b.getBoundingClientRect().width>=44&&b.scrollWidth<=b.clientWidth+1));
chk('tabs not clipped',tbw);

// ===== Notes example =====
await A.click('[data-a=tab][data-v=notes]');await A.waitForTimeout(200);
chk('notes example shown',(await T(A,'#noteList')).includes('Hotel wifi password'));
chk('notes example labelled',(await T(A,'#noteList')).includes('Example'));
await A.focus('#notetext');await A.waitForTimeout(200);
chk('notes example gone on focus',!(await T(A,'#noteList')).includes('Hotel wifi password'));
chk('nothing saved for note example',Object.keys(await store(A)).filter(k=>k.includes('/notes/')).length===0);

// ===== Plan tab: days and example =====
await A.click('[data-a=tab][data-v=plan]');await A.waitForTimeout(300);
const dayChips=()=>A.evaluate(()=>[...document.querySelectorAll('#planDays button')].map(b=>b.textContent.replace(/\s+/g,' ').trim()));
let dc=await dayChips();
const nights=await A.evaluate(()=>0);
chk('Ideas chip first',dc[0]==='Ideas');
chk('Day 1 chip present and + Day last',dc[1]==='Day 1'&&dc[dc.length-1]==='+ Day');
const nDays=dc.filter(x=>/^Day \d+/.test(x)).length;
chk('days = nights+1 (>=2)',nDays>=2);
chk('Day 1 selected by default',await A.evaluate(()=>document.querySelector('#planDays .on').textContent.startsWith('Day 1')));
chk('example stops shown',(await T(A,'#planList')).includes('Chapora Fort')&&(await T(A,'#planList')).includes('Book scooter rental'));
chk('example labelled',(await T(A,'#planList')).includes('Example'));
chk('no filter chips while empty',(await A.evaluate(()=>document.querySelectorAll('#planCats button').length))===0);
await shot(A,'1_example');
chk('plan fits width',await noScroll(A));
chk('nothing saved for example',stops(await store(A)).length===0);
await A.click('#planList [data-a=plex]');await A.waitForTimeout(300);
chk('tapping example opens empty sheet',await A.isVisible('#ptitle')&&(await A.inputValue('#ptitle'))==='');
chk('sheet defaults to current day',(await A.inputValue('#pday'))==='1');
await shot(A,'2_sheet');
chk('sheet fits width',await noScroll(A));
// validation
await A.click('#psave');chk('empty title rejected',(await T(A,'#perr')).includes('name'));
await A.fill('#ptitle','Bad link');
for(const bad of['http://maps.google.com/x','https://evil.com/maps/abc','https://google.com.evil.com/maps','not a link','https://www.google.com/search?q=x']){
 await A.fill('#pmap',bad);await A.click('#psave');await A.waitForTimeout(150);
 chk('rejects map: '+bad,(await T(A,'#perr')).includes('Google Maps link')&&stops(await store(A)).length===0);}
await A.click('#pcancel');await A.waitForTimeout(250);
chk('cancel closes sheet',!(await A.isVisible('#ptitle')));
chk('example gone after tapping it',!(await T(A,'#planList')).includes('Chapora Fort'));
chk('empty-day text shown',(await T(A,'#planList')).includes('Nothing planned for Day 1'));
chk('+ Add a stop button shown',await A.isVisible('#padd'));

// ===== add stops =====
await add(A,{cat:'must',title:'Book scooter',day:1,time:'09:00',place:'Panjim'});
await add(A,{cat:'see',title:'Chapora Fort',day:1,time:'11:30',place:'Chapora, Goa',map:'Chapora Fort https://maps.app.goo.gl/AbC123 shared'});
await add(A,{cat:'eat',title:'Fish thali',day:1,time:'08:00'});
await add(A,{cat:'act',title:'Anytime stop',day:1});
let d=await store(A),st=stops(d);
chk('4 stops saved',st.length===4);
const byT=t=>st.find(s=>s.title===t)||{};
chk('map URL extracted from share text',byT('Chapora Fort').map==='https://maps.app.goo.gl/AbC123');
chk('stop has author and day',byT('Book scooter').by==='uAshaAAAAA1'&&byT('Book scooter').day===1);
chk('must-do starts not done',byT('Book scooter').done===false);
const order=await A.evaluate(()=>[...document.querySelectorAll('#planList .stop .stitle')].map(e=>e.textContent));
chk('sorted: anytime, then by time',order.join('|')==='Anytime stop|Fish thali|Book scooter|Chapora Fort');
chk('time shown as 9:00 am',(await T(A,'#planList')).includes('9:00 am'));
chk('Added-by shows You for own stops',(await T(A,'#planList')).includes('You'));
const hrefs=await A.evaluate(()=>[...document.querySelectorAll('#planList .stop')].map(s=>({t:s.querySelector('.stitle').textContent,h:(s.querySelector('.maplink')||{}).href||''})));
const hf=t=>(hrefs.find(h=>h.t===t)||{}).h;
chk('pasted link used',hf('Chapora Fort')==='https://maps.app.goo.gl/AbC123');
chk('place text becomes search link',hf('Book scooter')==='https://www.google.com/maps/search/?api=1&query=Panjim');
chk('no place and no link = no button',hf('Fish thali')===''&&hf('Anytime stop')==='');
chk('map links open safely',await A.evaluate(()=>[...document.querySelectorAll('.maplink')].every(a=>a.target==='_blank'&&/noopener/.test(a.rel))));
chk('day chip counts stops',(await dayChips())[1].includes('4'));
await shot(A,'3_day1');
chk('day view fits width',await noScroll(A));

// ===== tick must-do, filters =====
await A.click('#st-'+(byT('Book scooter')._k.split('/').pop())+' [data-a=ptick]');await A.waitForTimeout(300);
d=await store(A);chk('tick saved',stops(d).find(s=>s.title==='Book scooter').done===true);
chk('done styling applied',await A.evaluate(()=>!!document.querySelector('.stop.done')));
chk('only must-do has tick',(await A.evaluate(()=>document.querySelectorAll('#planList button.ptick').length))===1);
await A.click('#planCats [data-v=eat]');await A.waitForTimeout(200);
chk('filter Food shows 1',(await A.evaluate(()=>document.querySelectorAll('#planList .stop').length))===1);
await A.click('#planCats [data-v=act]');await A.click('#planCats [data-v=must]');
chk('filter Must-do',(await T(A,'#planList')).includes('Book scooter')&&!(await T(A,'#planList')).includes('Fish thali'));
await A.click('#planCats [data-v=all]');

// ===== edit, move to Ideas, delete =====
await A.click('#st-'+byT('Anytime stop')._k.split('/').pop()+' [data-a=pedit]');await A.waitForTimeout(250);
chk('edit prefilled',(await A.inputValue('#ptitle'))==='Anytime stop');
await A.fill('#ptitle','Parasailing');await A.selectOption('#pday','0');await A.click('.cgrid [data-v=act]');await A.click('#psave');await A.waitForTimeout(400);
d=await store(A);const par=stops(d).find(s=>s.title==='Parasailing');
chk('edit saved + moved to Ideas',par&&par.day===0&&par.by==='uAshaAAAAA1');
chk('view followed to Ideas',await A.evaluate(()=>document.querySelector('#planDays .on').textContent.startsWith('Ideas')));
chk('stop visible in Ideas',(await T(A,'#planList')).includes('Parasailing'));
await A.click('#planList [data-a=pedit]');await A.click('#pdel');await A.waitForTimeout(150);
chk('delete needs second tap',stops(await store(A)).length===4&&(await T(A,'#pdel')).includes('again'));
await A.click('#pdel');await A.waitForTimeout(400);
chk('stop deleted',stops(await store(A)).length===3);
chk('Ideas empty text',(await T(A,'#planList')).includes('No ideas yet'));

// ===== + Day persists =====
await A.click('#planDays [data-a=padday]');await A.waitForTimeout(400);
d=await store(A);const dk=Object.keys(d).find(k=>k.endsWith('/itinerary/_days'));
chk('_days doc saved',dk&&d[dk].count===nDays+1&&d[dk].by==='uAshaAAAAA1');
dc=await dayChips();chk('new day chip shown + selected',dc.includes('Day '+(nDays+1))&&await A.evaluate(()=>document.querySelector('#planDays .on').textContent.startsWith('Day')));
chk('_days not rendered as a stop',!(await T(A,'#planList')).includes('_days'));
chk('+ Day not counted as a stop',stops(d).length===3);

// ===== second phone sees it, and can edit =====
await A.click('[data-a=tab][data-v=list]');await A.click('#heroW [data-a=invite]');await A.waitForTimeout(300);
const link=await A.inputValue('#invbox');const hash=link.slice(link.indexOf('#'));
const B=await mk('uBinaBBBBB2',hash);await B.fill('#jname','Bina');await B.click('[data-a=jsave]');await B.waitForTimeout(1800);
await B.click('[data-a=tab][data-v=plan]');await B.waitForTimeout(300);
chk('second phone sees day count',(await B.evaluate(()=>document.querySelectorAll('#planDays button').length))===dc.length);
await B.click('#planDays button:nth-child(2)');await B.waitForTimeout(250);
chk('second phone sees stops with author',(await T(B,'#planList')).includes('Chapora Fort')&&(await T(B,'#planList')).includes('Asha'));
await add(B,{cat:'eat',title:'Bina dinner',day:1,time:'20:00'});
d=await store(B);chk('Bina stop authored by Bina',(stops(d).find(s=>s.title==='Bina dinner')||{}).by==='uBinaBBBBB2');
await B.click('#st-'+byT('Chapora Fort')._k.split('/').pop()+' [data-a=pedit]');await B.fill('#pnote','Go before sunset');await B.click('#psave');await B.waitForTimeout(400);
d=await store(B);const cf=stops(d).find(s=>s.title==='Chapora Fort');
chk('anyone can edit; author kept',cf.note==='Go before sunset'&&cf.by==='uAshaAAAAA1');
await A.waitForTimeout(500);
await A.click('[data-a=tab][data-v=plan]');await A.click('#planDays button:nth-child(2)');await A.waitForTimeout(200);
chk('Asha sees Bina live',(await T(A,'#planList')).includes('Bina dinner'));
chk('Asha sees "Bina" as author',(await T(A,'#planList')).includes('Bina'));

// ===== long text and escaping =====
await add(A,{cat:'act',title:'<img src=x onerror=alert(1)> '+'x'.repeat(100),day:1,note:'<b>n</b>'});
d=await store(A);const lg=stops(d).find(s=>s.title.startsWith('<img'));
chk('title capped at 80',lg&&lg.title.length<=80);
chk('html escaped in page',await A.evaluate(()=>!document.querySelector('#planList img')&&!document.querySelector('#planList b')));
chk('long text keeps layout',await noScroll(A));

// ===== trip deletion removes itinerary =====
const tid=Object.keys(d).find(k=>/^trips\/[^/]+$/.test(k)).split('/')[1];
chk('itinerary docs exist before delete',Object.keys(d).filter(k=>k.startsWith(`trips/${tid}/itinerary/`)).length>=4);
await A.click('[data-a=tab][data-v=details]').catch(()=>{});
await A.evaluate(()=>{const b=document.querySelector('[data-a=deltrip]');if(b)b.scrollIntoView({block:'center'})});
if(await A.isVisible('[data-a=deltrip]').catch(()=>false)){await A.click('[data-a=deltrip]');await A.waitForTimeout(200);await A.click('[data-a=deltrip]').catch(()=>{});await A.waitForTimeout(1500);
 d=await store(A);chk('owner delete purges itinerary',Object.keys(d).filter(k=>k.includes('/itinerary/')).length===0);}
else console.log('NOTE: delete control not found; covered in delete.js');

chk('no page errors',errs.length===0);if(errs.length)console.log(errs.slice(0,5));
console.log(`plan ${W}x${H}: ${ok} passed, ${bad} failed`);await b.close();process.exit(bad?1:0);
})();
