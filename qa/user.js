const {chromium}=require('playwright');const fs=require('fs');
const [W,H,O,mobile]=[+process.argv[2],+process.argv[3],process.argv[4],process.argv[5]==='m'];
let ok=0,bad=0;const chk=(n,c)=>{if(c)ok++;else{bad++;console.log('FAIL',n)}};
(async()=>{
const b=await chromium.launch({args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:mobile,isMobile:mobile});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
async function mk(uid,hash){const p=await ctx.newPage();p.setDefaultTimeout(5000);p.__e=[];p.on('pageerror',e=>p.__e.push(e.message));
 await p.addInitScript('Object.defineProperty(navigator,"clipboard",{value:undefined})');
 await p.addInitScript('window.__UID='+JSON.stringify(uid)+';');
 await p.addInitScript('window.__FONTCSS='+JSON.stringify(fs.readFileSync(__dirname+'/fonts.css','utf8'))+';');
 await p.goto('file://'+require('path').resolve(__dirname,'../dist/test.html')+(hash||''));await p.waitForTimeout(800);return p;}
function fgify(p){['click','fill','evaluate','selectOption','textContent','isVisible','inputValue','screenshot'].forEach(m=>{const o=p[m].bind(p);p[m]=async(...a)=>{await p.bringToFront();return o(...a)}});return p}
const A=fgify(await mk('uAnnaAAAA1','#test'));
const S=async(p,n)=>{await p.waitForTimeout(250);await p.screenshot({path:`${__dirname}/${O}_${n}.png`})};
const T=(p,s)=>p.textContent(s);
const mid=async(p,sel)=>p.evaluate(s=>document.querySelector(s).scrollIntoView({block:'center'}),sel);
const menu=async(p,a)=>{await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(350);await p.click('[data-a=menu] >> visible=true >> nth=0');await p.click('[data-a='+a+']');};
// onboarding
await A.fill('#fname','Anna');await A.click('[data-a=fsave]');
await A.click('[data-a=edname]');await A.fill('#nname','Anna R');await A.click('[data-a=nsave]');await A.waitForTimeout(300);
chk('name edit',(await T(A,'#homeTop')).includes('Anna R'));
// create trip with options
await A.click('[data-a=newtrip]');await A.click('#newCtl [data-v=beach]');await A.click('#newCtl [data-v=hot]');await A.click('#newCtl [data-v=cold]');
chk('conflict note',(await T(A,'#newCtl')).includes('unusual mix'));await A.click('#newCtl [data-v=hot]');
await A.click('#newCtl [data-a=ctog][data-v=intl]');await A.click('#newCtl [data-a=ctog][data-v=camera]');
for(let i=0;i<2;i++)await A.click('#newCtl [data-a=cnp]');
await A.fill('.cname','Goa with the gang');await S(A,'1_create');await A.click('#createGo');await A.waitForTimeout(1000);
chk('intl: passport item',(await T(A,'#list')).includes('Passport and visa'));
chk('camera item',(await T(A,'#list')).toLowerCase().includes('camera'));
chk('7 nights label',(await T(A,'#heroW')).includes('7 nights'));
await S(A,'2_trip');
// invite
await A.click('#heroW [data-a=invite]');await A.waitForTimeout(300);chk('invite box',await A.isVisible('#invbox'));
const link=await A.inputValue('#invbox');const hash=link.slice(link.indexOf('#'));await S(A,'3_invite');
const B=fgify(await mk('uBenBBBBB2',hash));await B.fill('#jname','Ben');await S(B,'4_join');await B.click('[data-a=jsave]');await B.waitForTimeout(1600);
chk('Ben joined',await B.isVisible('#trip'));chk('Ben joined toast',(await T(B,'#toast')).includes('You joined'));
await A.waitForTimeout(800);
// Anna: claim, tick, ask Ben
const ids=await A.evaluate(()=>[...document.querySelectorAll('#list .item')].map(e=>e.id.slice(3)));
const [i1,i2,i3,i4]=ids;
await A.evaluate(()=>window.scrollTo(0,0));
await mid(A,'#it-'+i1);await A.click('#it-'+i1+' [data-a=av]');await A.waitForTimeout(300);
await A.click('#it-'+i1+' [data-a=tick]');await A.waitForTimeout(300);chk('Anna packed own',(await T(A,'#it-'+i1)).includes('You · packed'));
await mid(A,'#it-'+i2);await A.click('#it-'+i2+' [data-a=toggle]');await mid(A,'#it-'+i2);await A.click('#it-'+i2+' [data-a=pick][data-v=uBenBBBBB2]');await A.waitForTimeout(700);
chk('Anna sees waiting',(await T(A,'#it-'+i2)).includes('Waiting for a reply'));
await mid(A,'#it-'+i3);await A.click('#it-'+i3+' [data-a=toggle]');await mid(A,'#it-'+i3);await A.click('#it-'+i3+' [data-a=pick][data-v=uBenBBBBB2]');await A.waitForTimeout(700);
// Ben responds
await B.waitForTimeout(700);await mid(B,'#it-'+i2);chk('Ben sees ask',(await T(B,'#it-'+i2)).includes('Anna R asked you to bring this'));await S(B,'5_ben_ask');
await B.click('#it-'+i2+' [data-a=yes]');await B.waitForTimeout(500);chk('Ben bringing',(await T(B,'#it-'+i2)).includes('You are bringing'));
await mid(B,'#it-'+i3);await B.click('#it-'+i3+' [data-a=no]');await B.waitForTimeout(600);chk('declined returns to unclaimed',!(await T(B,'#it-'+i3)).includes('asked'));
await A.waitForTimeout(600);await mid(A,'#it-'+i3);chk('Anna sees unclaimed after Cant',!(await T(A,'#it-'+i3)).includes('Waiting'));
// qty, remove, custom
await A.click('#it-'+i4+' [data-a=toggle]').catch(()=>{});
// progress
chk('progress counts',/\d+ of \d+ packed by the group/.test(await T(A,'#prog')));
// Who tab
await A.click('[data-a=tab][data-v=who]');await A.click('#whoRow [data-v=uBenBBBBB2]');chk('Who filter Ben',!(await T(A,'#whoCards')).includes('Nobody yet'));await S(A,'6_who');
await A.click('#whoRow [data-v=all]');
// money
await A.click('[data-a=tab][data-v=money]');
await A.fill('#expwhat','Villa deposit');await A.fill('#expamt','12000');await A.click('#expsubmit');await A.waitForTimeout(500);
await B.click('[data-a=tab][data-v=money]');await B.waitForTimeout(600);chk('Ben sees expense',(await T(B,'#expList')).includes('Villa deposit'));
chk('Ben cannot edit Annas expense',!(await B.isVisible('#expList [data-a=eedit]')));
await B.fill('#expwhat','Cab');await B.fill('#expamt','900');await B.selectOption('#exppaid','uBenBBBBB2');await B.click('#expsubmit');await B.waitForTimeout(500);
await A.waitForTimeout(700);chk('shares equal',(await T(A,'#expPeople')).includes('Share 6,450'));
await A.click('#expList [data-a=eedit] >> nth=1');await A.fill('[data-a=da]','13000');await A.click('[data-a=esave]');await A.waitForTimeout(500);
chk('edit saved',(await T(A,'#tiles')).includes('13,900'));await S(A,'7_money');
// notes
await A.click('[data-a=tab][data-v=notes]');await A.fill('#notetext','Flight at 6:40 am');await A.click('#notepost');await A.waitForTimeout(400);
await B.click('[data-a=tab][data-v=notes]');await B.fill('#notetext','Bringing the speaker');await B.click('#notepost');await B.waitForTimeout(500);await A.waitForTimeout(600);
chk('latest is Ben note',(await T(A,'#noteLatest')).includes('speaker'));await S(A,'8_notes');
await A.click('#noteLatest [data-a=ndel]');chk('note armed',(await T(A,'#noteLatest')).includes('Tap again'));await A.click('#noteLatest [data-a=ndel]');await A.waitForTimeout(500);
chk('note deleted by owner',!(await T(A,'#vNotes')).includes('speaker'));
// reminders: due popup via hook
await A.click('[data-a=tab][data-v=alerts]');
const tripId=await A.evaluate(()=>{const k=Object.keys(window.__pl.db._data||{});return null});
const d=new Date(Date.now()+2*3600e3),pad=n=>String(n).padStart(2,'0');
await A.fill('#remtext','Pack chargers');await A.fill('#remat',`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);await A.click('#rempost');await A.waitForTimeout(500);
chk('next up card',(await T(A,'#remNext')).includes('Next up'));await S(A,'9_alerts');
// force due popup on Ben: write a past reminder through db hook (Ben is a writer)
await B.evaluate(()=>{});
await A.evaluate(async()=>{const s=location.href;});
const trip=await A.evaluate(()=>document.querySelector('#hdr')?1:0);
// find trip id from shim storage
const tid=await A.evaluate(()=>{const d=JSON.parse(localStorage.getItem('fbshim')||'{}');return Object.keys(d).find(k=>/^trips\/[^/]+$/.test(k)).split('/')[1]});
await A.evaluate(async t=>{await window.__pl.db.doc('trips/'+t+'/reminders/rdue1').set({text:'Leave for the airport',at:Date.now()-60000,by:'uAnnaAAAA1',addedAt:Date.now()})},tid);
await A.waitForTimeout(1200);
chk('due popup shows',await A.isVisible('#popOk'));await S(A,'10_popup');
await A.click('#popOk');await A.waitForTimeout(300);chk('popup dismissed',!(await A.isVisible('#popOk')));
await B.waitForTimeout(5500);chk('Ben also gets popup',await B.isVisible('#popOk'));await B.click('#popOk');
// menu actions
await A.click('[data-a=tab][data-v=list]');
await menu(A,'mClear');await A.waitForTimeout(400);chk('unpack mine',!(await T(A,'#it-'+i1)).includes('packed'));
await A.evaluate(()=>window.scrollTo(0,0));await mid(A,'#it-'+i1);await A.click('#it-'+i1+' [data-a=toggle]');await A.click('#it-'+i1+' [data-a=rm]');await A.waitForTimeout(400);
await A.evaluate(()=>window.scrollTo(0,0));await A.waitForTimeout(350);console.log('DBG',await A.evaluate(()=>JSON.stringify({y:scrollY,tab:document.querySelector('#tabbar .on')?.textContent,ov:document.getElementById('ovMenu').innerHTML.length,pop:document.getElementById('ovPop').innerHTML.length,m:[...document.querySelectorAll('[data-a=menu]')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.left),r.width>0]})})));await A.click('[data-a=menu] >> visible=true >> nth=0');chk('restore shows',(await T(A,'#ovMenu')).includes('Restore removed (1)'));await S(A,'11_menu');await A.click('[data-a=mRestore]');
// details: change nights -> qty updates, friend locked
await menu(A,'mDetails');await A.click('#tripCtl [data-a=cnm]');await A.click('#tripCtl [data-a=cnm]');await A.waitForTimeout(700);await S(A,'12_details');
await B.waitForTimeout(600);await menu(B,'mDetails');chk('Ben locked',(await T(B,'#detTag')).includes('Locked'));await S(B,'13_ben_details');
// trip count on home, second trip
await A.click('[data-a=back] >> visible=true >> nth=0');await A.waitForTimeout(300);
await A.click('[data-a=newtrip]');await A.fill('.cname','Manali trek');await A.click('#newCtl [data-v=trek]');await A.click('#createGo');await A.waitForTimeout(900);
await A.click('[data-a=back] >> visible=true >> nth=0');await A.waitForTimeout(300);
chk('two trips: feature + grid',await A.isVisible('.feature')&&await A.isVisible('.mini'));await S(A,'14_home2');
// delete Goa as owner
await A.click('.mini');await A.waitForTimeout(700);await menu(A,'mDelete');await A.click('[data-a=mDelete]');await A.waitForTimeout(1200);
chk('Goa deleted -> home',await A.isVisible('#home'));
await B.waitForTimeout(1500);chk('Ben sees deleted',await B.isVisible('#home')&&!(await T(B,'#homeBody')).includes('Goa'));
for(const p of [A,B])if(p.__e.length)console.log('ERRS',p.__e.slice(0,3));
console.log(O,W+'x'+H,'ok',ok,'bad',bad);await b.close();})();
