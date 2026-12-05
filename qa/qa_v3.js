const {chromium}=require('playwright');const fs=require('fs');
const FILE=process.argv[2],W=+(process.argv[3]||390),H=+(process.argv[4]||800);
let ok=0,bad=0;const chk=(n,c)=>{if(c)ok++;else{bad++;console.log('FAIL',n)}console.log('..',n,c)};
async function mk(ctx,uid,hash){const p=await ctx.newPage();p.setDefaultTimeout(4000);await p.setViewportSize({width:W,height:H});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|fonts|Failed to load resource|permission/i.test(m.text()))errs.push(m.text())});p.__errs=errs;
 await p.addInitScript('Object.defineProperty(navigator,"clipboard",{value:undefined})');
 await p.addInitScript('window.__UID='+JSON.stringify(uid)+';');
 await p.addInitScript('window.__FONTCSS='+JSON.stringify(fs.readFileSync(__dirname+'/fonts.css','utf8'))+';');
 await p.goto('file://'+process.cwd()+'/'+FILE+(hash||''));await p.waitForTimeout(700);return p;}
const T=(p,s)=>p.textContent(s);
(async()=>{
 const b=await chromium.launch({args:['--no-sandbox']});
 const ctx=await b.newContext();await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
 const A=await mk(ctx,'uAliceAAAA1');
 chk('first open shows name field',await A.isVisible('#fname'));
 await A.click('[data-a=newtrip]');await A.waitForTimeout(200);
 chk('create blocked without name',await A.isVisible('#home'));
 await A.fill('#fname','Alice');await A.click('[data-a=fsave]');await A.waitForTimeout(300);
 chk('greeting shows name',(await T(A,'#homeTop')).includes('Alice'));
 await A.click('[data-a=newtrip]');await A.fill('.cname','Goa trip');await A.click('#createGo');await A.waitForTimeout(1000);
 chk('A in trip',await A.isVisible('#trip'));
 chk('owner stack text',(await T(A,'#heroW')).includes('You (owner)'));
 await A.evaluate(()=>window.scrollTo(0,0));
 await A.click('#heroW [data-a=invite]');await A.waitForTimeout(300);
 chk('invite box fallback shown',await A.isVisible('#invbox'));let link=await A.inputValue('#invbox');
 chk('invite link ok',/#join=[A-Za-z0-9]{10,40}$/.test(link));
 const hash=link.slice(link.indexOf('#'));
 const C=await mk(ctx,'uCarolCCCC3');await C.fill('#fname','Carol');await C.click('[data-a=fsave]');await C.waitForTimeout(300);
 chk('C sees no trips',!(await T(C,'#homeBody')).includes('Goa'));
 const B=await mk(ctx,'uBobBBBBBB2',hash);await B.waitForTimeout(1200);
 chk('B join screen asks name',await B.isVisible('#jname')&&!(await B.isVisible('#trip')));
 await B.fill('#jname','Bob');await B.click('[data-a=jsave]');await B.waitForTimeout(1600);
 chk('B auto-opened trip',await B.isVisible('#trip'));
 chk('B sees title',(await T(B,'#heroW')).includes('Goa trip'));
 chk('hash cleared',!(await B.evaluate(()=>location.hash)));
 await A.waitForTimeout(800);
 await A.evaluate(()=>window.scrollTo(0,0));
 chk('A sees Bob',(await T(A,'#heroW')).includes('Bob'));
 // ask Bob to bring first item
 const iid=await A.evaluate(()=>document.querySelector('#list .item').id.slice(3));
 await A.click('#it-'+iid+' [data-a=av]');await A.waitForTimeout(500);
 chk('claim by A (no ask)',(await T(A,'#it-'+iid)).includes('You are bringing'));
 await A.click('#it-'+iid+' [data-a=av]');await A.waitForTimeout(200);
 await A.evaluate(id=>document.getElementById('it-'+id).scrollIntoView({block:'center'}),iid);await A.click('#it-'+iid+' [data-a=pick][data-v=uBobBBBBBB2]');await A.waitForTimeout(800);await B.waitForTimeout(600);
 chk('B gets ask',(await T(B,'#it-'+iid)).includes('Alice asked you to bring this'));
 await B.click('#it-'+iid+' [data-a=yes]');await B.waitForTimeout(700);await A.waitForTimeout(500);
 chk('A sees Bob bringing',(await T(A,'#it-'+iid)).includes('Bob is bringing this'));
 chk('A cannot tick Bobs item',await A.isDisabled('#it-'+iid+' [data-a=tick]'));
 await B.click('#it-'+iid+' [data-a=tick]');await B.waitForTimeout(600);await A.waitForTimeout(500);
 chk('packed shows for A',(await T(A,'#it-'+iid)).includes('Bob · packed'));
 // notes
 await B.click('[data-a=tab][data-v=notes]');await B.fill('#notetext','Bring cash');await B.click('#notepost');await B.waitForTimeout(800);
 await A.click('[data-a=tab][data-v=notes]');await A.waitForTimeout(600);
 chk('A sees note',(await T(A,'#noteLatest')).includes('Bring cash'));
 chk('A owner can delete note',await A.isVisible('#noteLatest [data-a=ndel]'));
 // expense
 await B.click('[data-a=tab][data-v=money]');await B.fill('#expwhat','Cab');await B.fill('#expamt','500');await B.click('#expsubmit');await B.waitForTimeout(800);
 await A.click('[data-a=tab][data-v=money]');await A.waitForTimeout(600);
 chk('A sees expense',(await T(A,'#expList')).includes('Cab'));
 chk('share split 2',(await T(A,'#tiles')).includes('250'));
 // trip details: owner editable, friend locked
 await A.click('[data-a=menu] >> visible=true >> nth=0');await A.click('[data-a=mDetails]');await A.waitForTimeout(300);
 await A.click('#tripCtl [data-a=ctype][data-v=trek]');await A.waitForTimeout(700);await B.waitForTimeout(500);
 await B.click('[data-a=menu] >> visible=true >> nth=0');await B.click('[data-a=mDetails]');await B.waitForTimeout(300);
 chk('B sees locked tag',(await T(B,'#detTag')).includes('Locked'));
 chk('B sees trek synced',(await B.getAttribute('#tripCtl [data-a=ctype][data-v=trek]','aria-pressed'))==='true');
 chk('B chips disabled',await B.isDisabled('#tripCtl [data-a=ctype][data-v=beach]'));
 chk('B menu has no delete',true);
 await B.click('[data-a=menu] >> visible=true >> nth=0');chk('B menu no delete',!(await B.isVisible('[data-a=mDelete]')));await B.click('#menuClose');
 // rename sync
 await B.click('[data-a=back] >> visible=true >> nth=0');await B.waitForTimeout(300);
 await B.click('[data-a=edname]');await B.fill('#nname','Bobby');await B.click('[data-a=nsave]');await B.waitForTimeout(300);
 await B.click('[data-a=open]');await B.waitForTimeout(900);await A.waitForTimeout(800);
 await A.click('[data-a=tab][data-v=list]');await A.evaluate(()=>window.scrollTo(0,0));await A.waitForTimeout(300);
 chk('rename synced',(await T(A,'#heroW')).includes('Bobby'));
 // bad link
 const D=await mk(ctx,'uDaveDDDD4','#join=doesNotExist12345');await D.fill('#jname','Dave');await D.click('[data-a=jsave]');await D.waitForTimeout(1500);
 chk('bad link message',(await T(D,'#toast')).includes('not valid'));chk('D in home',await D.isVisible('#home'));
 const E=await mk(ctx,'uEveEEEE5','#join=<script>');await E.waitForTimeout(800);chk('weird hash ignored',await E.isVisible('#home')&&!(await E.isVisible('#jname')));
 // delete by owner
 await A.click('[data-a=menu] >> visible=true >> nth=0');await A.click('[data-a=mDelete]');chk('armed text',(await T(A,'#ovMenu')).includes('Tap again to delete for everyone'));await A.click('[data-a=mDelete]');await A.waitForTimeout(1500);await B.waitForTimeout(1200);
 chk('A home after delete',await A.isVisible('#home'));chk('toast deleted',(await T(A,'#toast')).includes('Trip deleted'));
 chk('B told deleted',await B.isVisible('#home'));
 chk('no horizontal scroll',(await A.evaluate(()=>document.documentElement.scrollWidth))<=W);
 // busy list: add many custom items for search
 const F=await mk(ctx,'uFrankFFF6');await F.fill('#fname','Frank');await F.click('[data-a=fsave]');await F.waitForTimeout(300);
 await F.click('[data-a=newtrip]');await F.click('#newCtl [data-v=trek]');await F.click('#createGo');await F.waitForTimeout(1000);
 chk('search appears when busy',await F.isVisible('#q'));
 await F.fill('#q','sock');await F.waitForTimeout(200);const n1=(await F.$$('#list .item')).length;chk('search filters',n1>0&&n1<8);
 await F.fill('#q','');await F.click('.cats [data-v=Documents]');await F.waitForTimeout(200);chk('cat filter',(await F.$$('.grp')).length===1);
 // reminders due popup
 await F.evaluate(()=>window.scrollTo(0,0));
 for(const p of [A,B,C,D,E,F]) if(p.__errs.length)console.log('ERRS',p.__errs.slice(0,3));
 console.log(FILE,W+'x'+H,'ok',ok,'bad',bad);await b.close();
})();
