// Login flows against the shim: node qa/auth.js <width> <height> <prefix> [m]
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [W,H,O,mobile]=[+process.argv[2]||390,+process.argv[3]||844,process.argv[4]||'a',process.argv[5]==='m'];
let ok=0,bad=0;const chk=(n,c)=>{if(c)ok++;else{bad++;console.log('FAIL',n)}};
(async()=>{
const b=await chromium.launch({args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:mobile,isMobile:mobile});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
const errs=[];
async function mk(uid,init){const p=await ctx.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript('Object.defineProperty(navigator,"clipboard",{value:undefined})');
 await p.addInitScript('window.__UID='+JSON.stringify(uid)+';');
 if(init)await p.addInitScript(init);
 await p.addInitScript('window.__FONTCSS='+JSON.stringify(fs.readFileSync(__dirname+'/fonts.css','utf8'))+';');
 await p.goto('file://'+path.resolve(__dirname,'../dist/test.html')+'#test');await p.waitForTimeout(800);
 ['click','fill','evaluate','textContent','isVisible','inputValue','screenshot','press'].forEach(m=>{const o=p[m].bind(p);p[m]=async(...a)=>{await p.bringToFront();return o(...a)}});return p;}
const T=(p,s)=>p.textContent(s);
const shot=async(p,n)=>{await p.waitForTimeout(250);await p.screenshot({path:`${__dirname}/${O}_${n}.png`})};
const uidOf=p=>p.evaluate(()=>window.__pl.me.id);
const submit=async(p,em,pw)=>{await p.fill('#aemail',em);if(pw!==null&&await p.isVisible('#apass'))await p.fill('#apass',pw);await p.click('#asubmit');await p.waitForTimeout(500)};

// ---- phone 1: guest -> account, trips kept
const A=await mk('uGuestAAAA1');
chk('first open shows sign-in link',(await T(A,'#homeTop')).includes('Already have an account'));
await A.fill('#fname','Anna');await A.click('[data-a=fsave]');await A.waitForTimeout(300);
chk('guest sees account card',(await T(A,'#homeBody')).includes('Keep your trips safe'));
await A.click('[data-a=newtrip]');await A.fill('.cname','Goa gang');await A.click('#createGo');await A.waitForTimeout(1200);
await A.click('[data-a=back]');await A.waitForTimeout(500);
const uidBefore=await uidOf(A);
chk('trip exists as guest',(await T(A,'#homeBody')).includes('Goa gang'));
await A.click('#homeBody [data-a=alogin]');await A.waitForTimeout(300);
chk('sheet opens (create mode)',(await T(A,'#ovMenu')).includes('Create your account'));
chk('google button',await A.isVisible('#agoogle'));await shot(A,'1_signup');
await submit(A,'',''); chk('empty email error',(await T(A,'#aerr')).includes('Enter your email'));
await submit(A,'not-an-email','abcdef'); chk('bad email error',(await T(A,'#aerr')).includes('does not look right'));
await submit(A,'anna@example.com','abc'); chk('short password error',(await T(A,'#aerr')).includes('at least 6'));
await shot(A,'2_error');
await submit(A,'anna@example.com','secret1');await A.waitForTimeout(600);
chk('sheet closed after sign-up',!(await A.isVisible('#aemail')));
chk('account card shows email',(await T(A,'#homeBody')).includes('anna@example.com'));
chk('same uid after linking',(await uidOf(A))===uidBefore);
chk('trip kept after linking',(await T(A,'#homeBody')).includes('Goa gang'));
await shot(A,'3_signedin');
// sign out (two taps)
await A.click('[data-a=aout]');chk('sign out needs second tap',(await T(A,'#homeBody')).includes('Tap again to sign out'));
await A.click('[data-a=aout]');await A.waitForTimeout(1500);
chk('after sign out: new guest, first open',(await T(A,'#homeTop')).includes('Already have an account'));
chk('after sign out: trips gone from view',!(await T(A,'#homeBody')).includes('Goa gang'));
chk('after sign out: different uid',(await uidOf(A))!==uidBefore);

// ---- phone 2: sign in to the existing account
const B=await mk('uGuestBBBB2');
await B.click('#homeTop [data-a=alogin]');await B.waitForTimeout(300);
chk('sign-in mode from link',(await T(B,'#ovMenu')).includes('Welcome back'));
await submit(B,'anna@example.com','wrongpw');chk('wrong password error',(await T(B,'#aerr')).includes('Wrong email or password'));
await shot(B,'4_signin_err');
// forgot password
await B.click('[data-a=amode][data-v=reset]');await B.waitForTimeout(200);
chk('reset mode',(await T(B,'#ovMenu')).includes('Reset your password')&&!(await B.isVisible('#apass')));
chk('email kept when switching mode',(await B.inputValue('#aemail'))==='anna@example.com');
await B.click('#asubmit');await B.waitForTimeout(400);
chk('reset toast',(await T(B,'#toast')).includes('reset link'));
const resets=await B.evaluate(()=>JSON.parse(localStorage.getItem('shim_resets')||'[]'));chk('reset recorded',resets.includes('anna@example.com'));
await B.click('#homeTop [data-a=alogin]');await B.waitForTimeout(300);
await submit(B,'anna@example.com','secret1');await B.waitForTimeout(1600);
chk('signed in on phone 2: greeting uses saved name',(await T(B,'#homeTop')).includes('Anna'));
chk('signed in on phone 2: trip is there',(await T(B,'#homeBody')).includes('Goa gang'));
chk('phone 2 account card',(await T(B,'#homeBody')).includes('anna@example.com'));
chk('phone 2 has account uid',(await uidOf(B))===uidBefore);
await shot(B,'5_phone2');
// Escape closes sheet
await B.evaluate(()=>{});
// ---- phone 3: Google
const C=await mk('uGuestCCCC3','window.__GOOGLE={email:"gina@example.com",name:"Gina Rossi Longname"};');
await C.click('#homeTop [data-a=alogin]');await C.click('#agoogle');await C.waitForTimeout(800);
chk('google: name filled from account',(await T(C,'#homeTop')).includes('Gina'));
chk('google: account card',(await T(C,'#homeBody')).includes('gina@example.com'));
// same Google account on another phone -> switches to existing account
const D=await mk('uGuestDDDD4','window.__GOOGLE={email:"gina@example.com",name:"Gina Rossi Longname"};');
await D.fill('#fname','Temp');await D.click('[data-a=fsave]');await D.waitForTimeout(300);
await D.click('#homeBody [data-a=alogin]');await D.click('#agoogle');await D.waitForTimeout(1700);
chk('google existing account: same uid',(await uidOf(D))===(await uidOf(C)));
chk('google existing account: signed in card',(await T(D,'#homeBody')).includes('gina@example.com'));
// Google failures
const E=await mk('uGuestEEEE5','window.__GOOGLE_FAIL="auth/popup-blocked";');
await E.fill('#fname','Eve');await E.click('[data-a=fsave]');await E.waitForTimeout(300);
await E.click('#homeBody [data-a=alogin]');await E.click('#agoogle');await E.waitForTimeout(500);
chk('popup blocked message',(await T(E,'#aerr')).includes('blocked'));
chk('buttons usable again after error',!(await E.evaluate(()=>document.getElementById('agoogle').disabled)));
await E.evaluate(()=>{window.__GOOGLE_FAIL="auth/popup-closed-by-user"});
await E.click('#agoogle');await E.waitForTimeout(400);
chk('closed popup is quiet',await E.evaluate(()=>document.getElementById('aerr').hidden));
// email already in use
await E.fill('#aemail','anna@example.com');await E.fill('#apass','whatever1');await E.click('#asubmit');await E.waitForTimeout(400);
chk('email already in use message',(await T(E,'#aerr')).includes('already has an account'));
// guest trips warning in sign-in mode
await E.click('.btn[data-a=aclose]');await E.waitForTimeout(300);chk('not now closes sheet',!(await E.isVisible('#aemail')));
await E.click('#homeBody [data-a=newtrip]').catch(()=>{});
if(await E.isVisible('#create')){await E.fill('.cname','Eve trip');await E.click('#createGo');await E.waitForTimeout(1200);await E.click('[data-a=back]');await E.waitForTimeout(500);}
await E.click('#homeBody [data-a=alogin]');await E.click('[data-a=amode][data-v=in]');await E.waitForTimeout(200);
chk('guest trips carry-over note in sign-in mode',(await T(E,'#ovMenu')).includes('will move to the account'));
await shot(E,'6_warning');
await E.keyboard?.press?.('Escape').catch(()=>{});
await E.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));await E.waitForTimeout(200);
chk('escape closes sheet',!(await E.isVisible('#aemail')));
// layout
for(const p of [A,B,C,E]){chk('no horizontal scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));}
chk('no page errors '+JSON.stringify(errs),errs.length===0);
console.log('auth',W+'x'+H,'ok',ok,'bad',bad);await b.close();})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
