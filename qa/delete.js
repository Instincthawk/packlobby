// Account deletion flows against the shim: node qa/delete.js <width> <height> <prefix> [m]
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [W,H,O,mobile]=[+process.argv[2]||390,+process.argv[3]||844,process.argv[4]||'x',process.argv[5]==='m'];
let ctx,ok=0,bad=0;const chk=(n,c)=>{if(c)ok++;else{bad++;console.log('FAIL',n)}};
(async()=>{
const b=await chromium.launch({args:['--no-sandbox']});
ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:mobile,isMobile:mobile});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
const errs=[];
async function mk(uid,init,hash){const p=await ctx.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript('Object.defineProperty(navigator,"clipboard",{value:undefined})');
 await p.addInitScript('window.__UID='+JSON.stringify(uid)+';');
 if(init)await p.addInitScript(init);
 await p.addInitScript('window.__FONTCSS='+JSON.stringify(fs.readFileSync(__dirname+'/fonts.css','utf8'))+';');
 await p.goto('file://'+path.resolve(__dirname,'../dist/test.html')+(hash||'#test'));await p.waitForTimeout(800);
 ['click','fill','evaluate','textContent','isVisible','inputValue','screenshot','check','isChecked'].forEach(m=>{const o=p[m].bind(p);p[m]=async(...a)=>{await p.bringToFront();return o(...a)}});return p;}
const T=(p,s)=>p.textContent(s);
const shot=async(p,n)=>{await p.waitForTimeout(250);await p.screenshot({path:`${__dirname}/${O}_${n}.png`})};
const uidOf=p=>p.evaluate(()=>window.__UID);
const store=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('fbshim')||'{}'));
const accounts=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('shim_accounts')||'{}'));
const keysOf=(d,pre)=>Object.keys(d).filter(k=>k.startsWith(pre));
const tripId=(d,name)=>{const k=Object.keys(d).find(k=>/^trips\/[^/]+$/.test(k)&&d[k].name===name);return k&&k.split('/')[1]};
const name=async(p,n)=>{await p.fill('#fname',n);await p.click('[data-a=fsave]');await p.waitForTimeout(300)};
const mkAccount=async(p,em)=>{await p.click('#homeBody [data-a=alogin]');await p.fill('#aemail',em);await p.fill('#apass','secret1');await p.click('#asubmit');await p.waitForTimeout(700)};
const newTrip=async(p,n)=>{await p.click('[data-a=newtrip]');await p.fill('.cname',n);await p.click('#createGo');await p.waitForTimeout(1200)};
const mid=async(p,sel)=>p.evaluate(s=>document.querySelector(s).scrollIntoView({block:'center'}),sel);

// ===== 1. Member leaves: group keeps the trip =====
const P=await mk('uPaulaPPPP1');await name(P,'Paula');await newTrip(P,'Paula trip');
await P.click('#heroW [data-a=invite]');await P.waitForTimeout(300);
const link=await P.inputValue('#invbox');const hash=link.slice(link.indexOf('#'));
const Q=await mk('uQuinnQQQQ2',null,hash);await Q.fill('#jname','Quinn');await Q.click('[data-a=jsave]');await Q.waitForTimeout(1800);
const qUid='uQuinnQQQQ2';
// Quinn: claim item, note, expense, reminder
const iid=await Q.evaluate(()=>document.querySelector('#list .item').id.slice(3));
await mid(Q,'#it-'+iid);await Q.click('#it-'+iid+' [data-a=av]');await Q.waitForTimeout(400);
await Q.click('[data-a=tab][data-v=notes]');await Q.fill('#notetext','Quinn note');await Q.click('#notepost');await Q.waitForTimeout(400);
await Q.click('[data-a=tab][data-v=money]');await Q.fill('#expwhat','Dinner');await Q.fill('#expamt','800');await Q.click('#expsubmit');await Q.waitForTimeout(500);
await Q.click('[data-a=tab][data-v=plan]');await Q.click('#planList [data-a=plex]');await Q.fill('#ptitle','Quinn stop');await Q.click('#psave');await Q.waitForTimeout(500);
await Q.click('[data-a=tab][data-v=alerts]');await Q.fill('#remtext','Quinn reminder');await Q.fill('#remat','2031-01-01T10:00');await Q.click('#rempost');await Q.waitForTimeout(500);
await Q.click('[data-a=back] >> visible=true >> nth=0').catch(()=>{});await Q.waitForTimeout(600);
await newTrip(Q,'Quinn trip');await Q.click('[data-a=back] >> visible=true >> nth=0');await Q.waitForTimeout(500);
await mkAccount(Q,'quinn@example.com');
let d=await store(Q);const pid=tripId(d,'Paula trip'),qt=tripId(d,'Quinn trip');
if(process.env.DBG)console.log(JSON.stringify(Object.keys(d).map(k=>k+(d[k]&&d[k].name?'='+d[k].name:'')+(d[k]&&d[k].assignee!==undefined?' a='+d[k].assignee:''))));
chk('setup: item claimed',d[`trips/${pid}/items/${iid}`]&&d[`trips/${pid}/items/${iid}`].assignee===qUid);
chk('setup: stop exists',keysOf(d,`trips/${pid}/itinerary/`).length===1);
chk('setup: note+reminder+expense exist',keysOf(d,`trips/${pid}/notes/`).length===1&&keysOf(d,`trips/${pid}/reminders/`).length===1&&keysOf(d,`trips/${pid}/expenses/`).length===1);
chk('delete link visible when signed in',await Q.isVisible('[data-a=adel]'));
await Q.click('[data-a=adel]');await Q.waitForTimeout(300);
chk('delete sheet opens',(await T(Q,'#ovMenu')).includes('Delete your account?'));
chk('shows owned-trips checkbox',(await T(Q,'#ovMenu')).includes('Also delete the 1 trip I created'));
chk('checkbox off by default',!(await Q.isChecked('#adelown')));
chk('password field shown',await Q.isVisible('#adelpw'));await shot(Q,'1_delete_sheet');
await Q.click('#adelgo');chk('empty password asked for',(await T(Q,'#adelerr')).includes('Enter your password'));
await Q.fill('#adelpw','wrongwrong');await Q.click('#adelgo');await Q.waitForTimeout(600);
chk('wrong password rejected',(await T(Q,'#adelerr')).includes('not right'));
d=await store(Q);chk('nothing deleted after wrong password',!!d[`trips/${pid}/members/${qUid}`]&&!!(await accounts(Q))['quinn@example.com']);
chk('buttons usable after error',!(await Q.evaluate(()=>document.getElementById('adelgo').disabled)));
await Q.click('#adelcancel');chk('keep my account closes sheet',!(await Q.isVisible('#adelgo')));
chk('still signed in after cancel',(await T(Q,'#homeBody')).includes('quinn@example.com'));
await Q.click('[data-a=adel]');await Q.fill('#adelpw','secret1');await shot(Q,'2_delete_filled');await Q.click('#adelgo');await Q.waitForTimeout(2200);
d=await store(Q);
chk('left Paula trip: member entry gone',!d[`trips/${pid}/members/${qUid}`]);
chk('item freed',d[`trips/${pid}/items/${iid}`]&&d[`trips/${pid}/items/${iid}`].assignee===null);
chk('own note removed',keysOf(d,`trips/${pid}/notes/`).length===0);
chk('own reminder removed',keysOf(d,`trips/${pid}/reminders/`).length===0);
chk('plan stop kept for the group',keysOf(d,`trips/${pid}/itinerary/`).length===1);
chk('expense kept for group totals',keysOf(d,`trips/${pid}/expenses/`).length===1);
chk('Paula trip itself untouched',!!d[`trips/${pid}`]&&!!d[`trips/${pid}/members/uPaulaPPPP1`]);
chk('Quinn trip kept (box unticked)',!!d[`trips/${qt}`]);
chk('private trip list removed',keysOf(d,`users/${qUid}/`).length===0);
chk('account removed',!(await accounts(Q))['quinn@example.com']);
chk('page is a fresh guest again',(await T(Q,'#homeTop')).includes('Already have an account')&&(await uidOf(Q))!==qUid);
chk('old name not carried over',!(await T(Q,'#homeTop')).includes('Quinn'));
// Paula still sees her trip with the expense
await P.click('[data-a=tab][data-v=money]').catch(()=>{});await P.waitForTimeout(700);
chk('Paula still sees expense',(await T(P,'#expList')).includes('Dinner'));

// ===== 2. Owner deletes account AND the trips they created =====
const R=await mk('uRaeRRRRR3');await name(R,'Rae');await newTrip(R,'Rae trip');
await R.click('#heroW [data-a=invite]');await R.waitForTimeout(300);
const l2=await R.inputValue('#invbox');const S=await mk('uSamSSSSS4',null,l2.slice(l2.indexOf('#')));await S.fill('#jname','Sam');await S.click('[data-a=jsave]');await S.waitForTimeout(1800);
await R.click('[data-a=tab][data-v=notes]');await R.fill('#notetext','Rae note');await R.click('#notepost');await R.waitForTimeout(400);
await R.click('[data-a=tab][data-v=plan]');await R.click('#planList [data-a=plex]');await R.fill('#ptitle','Rae stop');await R.click('#psave');await R.waitForTimeout(500);
await R.click('[data-a=tab][data-v=plan]');await R.click('[data-a=padday]');await R.waitForTimeout(400);
await R.click('[data-a=back] >> visible=true >> nth=0');await R.waitForTimeout(500);
await mkAccount(R,'rae@example.com');
d=await store(R);const rt=tripId(d,'Rae trip');
chk('2 setup: stop and _days exist',keysOf(d,`trips/${rt}/itinerary/`).length===2);
chk('2 setup: trip has members and note',keysOf(d,`trips/${rt}/members/`).length===2&&keysOf(d,`trips/${rt}/notes/`).length===1);
await R.click('[data-a=adel]');await R.check('#adelown');await R.fill('#adelpw','secret1');await R.click('#adelgo');await R.waitForTimeout(2400);
d=await store(R);
chk('trip and every sub-document deleted',keysOf(d,`trips/${rt}`).length===0);
chk('Rae account removed',!(await accounts(R))['rae@example.com']);
await S.evaluate(()=>location.reload());await S.waitForTimeout(1500);
chk('Sam no longer sees the deleted trip',!(await T(S,'#homeBody')).includes('Rae trip'));
d=await store(S);chk('Sam stale trip entry cleaned up',!d[`users/uSamSSSSS4/trips/${rt}`]);

// ===== 3. Google account =====
const G=await mk('uGinaGGGG5','window.__GOOGLE={email:"gina@example.com",name:"Gina Rossi"};');
await G.fill('#fname','Gina');await G.click('[data-a=fsave]');await G.waitForTimeout(300);
await G.click('#homeBody [data-a=alogin]');await G.click('#agoogle');await G.waitForTimeout(800);
chk('google account created',!!(await accounts(G))['gina@example.com']);
await G.click('[data-a=adel]');await G.waitForTimeout(300);
chk('google: no password field',!(await G.isVisible('#adelpw')));
chk('google: button says confirm with Google',(await T(G,'#adelgo')).includes('Confirm with Google'));
chk('google: no owned-trip checkbox when none',!(await G.isVisible('#adelown')));
await G.evaluate(()=>{window.__GOOGLE_FAIL='auth/popup-closed-by-user'});await G.click('#adelgo');await G.waitForTimeout(500);
chk('closed popup is quiet and keeps account',await G.evaluate(()=>document.getElementById('adelerr').hidden)&&!!(await accounts(G))['gina@example.com']);
await G.evaluate(()=>{window.__GOOGLE_FAIL=''});await G.click('#adelgo');await G.waitForTimeout(2200);
chk('google account deleted',!(await accounts(G))['gina@example.com']);
chk('google: back to guest',(await T(G,'#homeTop')).includes('Already have an account'));
// guests have no delete option
const HK=await mk('uHankHHHH6');await name(HK,'Hank');
chk('guest has no delete link',!(await HK.isVisible('[data-a=adel]')));
// layout
for(const p of [P,Q,S]){chk('no horizontal scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));}
chk('no page errors '+JSON.stringify(errs),errs.length===0);
console.log('delete',W+'x'+H,'ok',ok,'bad',bad);await b.close();})().catch(async e=>{try{let i=0;for(const pg of ctx.pages()){await pg.bringToFront();console.log('PAGE',i,(await pg.evaluate(()=>[...document.querySelectorAll('main:not([hidden])')].map(m=>m.id).join(',')+' | '+document.body.innerText.slice(0,160).replace(/\n/g,' / '))));await pg.screenshot({path:__dirname+'/crash'+i+'.png'});i++}}catch(x){}console.log('CRASH',e.message.split('\n').slice(0,3).join(' | '));process.exit(1)});
