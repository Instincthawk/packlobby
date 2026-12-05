// Guest with trips signs in to an EXISTING account: trips, items, expenses, notes, reminders and ownership move over.
// node qa/carry.js <width> <height> [m]   (needs `node build.js --shim` first)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [W,H,mobile]=[+process.argv[2]||390,+process.argv[3]||844,process.argv[4]==='m'];
let ok=0,bad=0;const chk=(n,c)=>{if(c)ok++;else{bad++;console.log('FAIL',n)}};
(async()=>{
const b=await chromium.launch({args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:mobile,isMobile:mobile});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
const errs=[];
async function mk(uid,hash){const p=await ctx.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript('Object.defineProperty(navigator,"clipboard",{value:undefined})');
 await p.addInitScript('window.__UID='+JSON.stringify(uid)+';');
 await p.addInitScript('window.__FONTCSS='+JSON.stringify(fs.readFileSync(__dirname+'/fonts.css','utf8'))+';');
 await p.goto('file://'+path.resolve(__dirname,'../dist/test.html')+(hash||'#test'));await p.waitForTimeout(800);
 ['click','fill','evaluate','textContent','isVisible','inputValue','press'].forEach(m=>{const o=p[m].bind(p);p[m]=async(...a)=>{await p.bringToFront();return o(...a)}});return p;}
const T=(p,s)=>p.textContent(s);
const uidOf=p=>p.evaluate(()=>window.__pl.me.id);
const data=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('fbshim')||'{}'));
const ACC='uRoyAcct001',GST='uGuestGGG01',FRD='uFriendFF01';

// an existing account (made earlier on another phone)
const R=await mk(ACC);
await R.fill('#fname','Roy');await R.click('[data-a=fsave]');await R.waitForTimeout(300);
await R.click('#homeBody [data-a=alogin]');await R.fill('#aemail','roy@example.com');await R.fill('#apass','secret1');await R.click('#asubmit');await R.waitForTimeout(700);
chk('account exists',(await T(R,'#homeBody')).includes('roy@example.com'));
await R.close();

// the same person as a guest on a new phone, with a trip full of things
const G=await mk(GST);
await G.fill('#fname','Roy');await G.click('[data-a=fsave]');await G.waitForTimeout(300);
await G.click('[data-a=newtrip]');await G.fill('.cname','Goa gang');await G.click('#createGo');await G.waitForTimeout(1200);
const iid=await G.evaluate(()=>document.querySelector('#list .item').id.slice(3));
await G.click('#it-'+iid+' [data-a=av]');await G.waitForTimeout(500);
await G.evaluate(()=>window.scrollTo(0,0));await G.click('#heroW [data-a=invite]');await G.waitForTimeout(300);
const link=await G.inputValue('#invbox');const hash=link.slice(link.indexOf('#'));
await G.click('[data-a=tab][data-v=money]');await G.fill('#expwhat','Hotel');await G.fill('#expamt','600');await G.click('#expsubmit');await G.waitForTimeout(700);
await G.click('[data-a=tab][data-v=notes]');await G.fill('#notetext','Bring cash');await G.click('#notepost');await G.waitForTimeout(700);
await G.click('[data-a=tab][data-v=alerts]');await G.fill('#remtext','Leave for airport');await G.fill('#remat','2030-01-01T10:00');await G.click('#rempost');await G.waitForTimeout(700);
// a Plan stop and an extra day
await G.click('[data-a=tab][data-v=plan]');await G.waitForTimeout(300);
await G.click('#planList [data-a=plex]');await G.waitForTimeout(250);await G.fill('#ptitle','Chapora Fort');await G.click('#psave');await G.waitForTimeout(400);
await G.click('#planDays [data-a=padday]');await G.waitForTimeout(400);

// a friend joins and pays something
const F=await mk(FRD,hash);await F.waitForTimeout(1000);
await F.fill('#jname','Fay');await F.click('[data-a=jsave]');await F.waitForTimeout(1600);
chk('friend in trip',await F.isVisible('#trip'));
await F.click('[data-a=tab][data-v=money]');await F.fill('#expwhat','Cab');await F.fill('#expamt','200');await F.click('#expsubmit');await F.waitForTimeout(700);

let d=await data(G);
const tid=Object.keys(d).find(k=>/^trips\/[^/]+$/.test(k)&&d[k].name==='Goa gang').split('/')[1];
chk('guest owns trip before',d['trips/'+tid].ownerId===GST);

// guest signs in to the existing account
await G.click('[data-a=back] >> visible=true').catch(e=>console.log('back:',e.message.split('\n')[0]));await G.waitForTimeout(600);
if(!(await G.isVisible('#home'))){await G.reload();await G.waitForTimeout(1000);}
await G.click('#homeBody [data-a=alogin]');await G.click('[data-a=amode][data-v=in]');await G.waitForTimeout(200);
chk('sheet says trips will move',(await T(G,'#ovMenu')).includes('will move to the account'));
await G.fill('#aemail','roy@example.com');await G.fill('#apass','wrongpw');await G.click('#asubmit');await G.waitForTimeout(600);
chk('wrong password: error shown',(await T(G,'#aerr')).includes('Wrong email or password'));
d=await data(G);chk('wrong password: nothing moved',d['trips/'+tid].ownerId===GST&&!!d['trips/'+tid+'/members/'+GST]);
chk('wrong password: still the guest',(await uidOf(G))===GST);
await G.fill('#apass','secret1');await G.click('#asubmit');await G.waitForTimeout(2200);

chk('now signed in as the account',(await uidOf(G))===ACC);
chk('account card',(await T(G,'#homeBody')).includes('roy@example.com'));
chk('trip is on the home screen',(await T(G,'#homeBody')).includes('Goa gang'));
d=await data(G);
const base='trips/'+tid;
chk('account owns the trip',d[base].ownerId===ACC);
chk('account is a member with the name',!!d[base+'/members/'+ACC]&&d[base+'/members/'+ACC].name==='Roy');
chk('guest member entry gone',!d[base+'/members/'+GST]);
chk('friend still a member',!!d[base+'/members/'+FRD]);
chk('trip in account list',!!d['users/'+ACC+'/trips/'+tid]);
chk('guest list cleared',!d['users/'+GST+'/trips/'+tid]);
chk('claimed item moved',d[base+'/items/'+iid]&&d[base+'/items/'+iid].assignee===ACC);
const exps=Object.keys(d).filter(k=>k.startsWith(base+'/expenses/')).map(k=>d[k]);
const hotel=exps.find(e=>e.what==='Hotel'),cab=exps.find(e=>e.what==='Cab');
chk('own expense moved (paid by + added by)',hotel&&hotel.paidBy===ACC&&hotel.by===ACC);
chk('friend expense untouched',cab&&cab.paidBy===FRD&&cab.by===FRD);
const notes=Object.keys(d).filter(k=>k.startsWith(base+'/notes/')).map(k=>d[k]);
chk('note moved (one copy, by account)',notes.length===1&&notes[0].text==='Bring cash'&&notes[0].by===ACC);
const rems=Object.keys(d).filter(k=>k.startsWith(base+'/reminders/')).map(k=>d[k]);
chk('reminder moved',rems.length===1&&rems[0].text==='Leave for airport'&&rems[0].by===ACC);
const pstops=Object.keys(d).filter(k=>/\/itinerary\/[^_]/.test(k)&&k.startsWith(base)).map(k=>d[k]);
chk('plan stop moved (one copy, by account)',pstops.length===1&&pstops[0].title==='Chapora Fort'&&pstops[0].by===ACC);
chk('plan day count kept, saved by account',d[base+'/itinerary/_days']&&d[base+'/itinerary/_days'].by===ACC&&d[base+'/itinerary/_days'].count>=3);
chk('no trace of the guest left in the trip',!JSON.stringify(Object.keys(d).filter(k=>k.startsWith(base)).map(k=>[k,d[k]])).includes(GST));

// in the trip: owner powers, totals
await G.click('#homeBody [data-a=open]');await G.waitForTimeout(1200);
await G.evaluate(()=>window.scrollTo(0,0));
chk('hero says you are the owner',(await T(G,'#heroW')).includes('You (owner)'));
await G.click('[data-a=menu] >> visible=true >> nth=0');chk('owner can delete trip',await G.isVisible('[data-a=mDelete]'));await G.click('#menuClose');
await G.click('[data-a=tab][data-v=money]');await G.waitForTimeout(400);
chk('total still 800',(await T(G,'#tiles')).includes('800'));
await G.click('[data-a=tab][data-v=notes]');await G.waitForTimeout(400);
chk('can delete own moved note',await G.isVisible('#noteLatest [data-a=ndel]'));

// friend's view: Roy once, as owner
await F.waitForTimeout(800);await F.evaluate(()=>window.scrollTo(0,0));
const fh=await T(F,'#heroW');
chk('friend sees Roy as owner',fh.includes('Roy (owner)'));
chk('friend does not see Roy twice',(fh.match(/Roy/g)||[]).length===1);

// guest with no trips signing in: plain switch, still works
const N=await mk('uGuestNNN01');
await N.click('#homeTop [data-a=alogin]');await N.fill('#aemail','roy@example.com');await N.fill('#apass','secret1');await N.click('#asubmit');await N.waitForTimeout(1600);
chk('no-trip guest: signed in',(await uidOf(N))===ACC&&(await T(N,'#homeBody')).includes('Goa gang'));

chk('no page errors '+JSON.stringify(errs),errs.length===0);
console.log('carry',W+'x'+H,'ok',ok,'bad',bad);await b.close();process.exit(bad?1:0);})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
