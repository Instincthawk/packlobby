// Installable-app checks, served over http (service workers do not run from file://): node qa/pwa.js
const {chromium,devices}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const DIST=path.resolve(__dirname,'../dist');
const MIME={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
let ok=0,bad=0;const chk=(n,c)=>{if(c)ok++;else{bad++;console.log('FAIL',n)}};
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='test.html';const f=path.join(DIST,u);
 if(!f.startsWith(DIST)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end('no')}
 r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
const pngSize=f=>{const b=fs.readFileSync(f);return [b.readUInt32BE(16),b.readUInt32BE(20)]};
(async()=>{
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port+'/';
const b=await chromium.launch({args:['--no-sandbox']});
const errs=[];
const init=(uid)=>`window.__UID=${JSON.stringify(uid)};Object.defineProperty(navigator,"clipboard",{value:undefined});`;
async function ctxFor(opts){const c=await b.newContext(opts);await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}

// ---- files
const man=JSON.parse(fs.readFileSync(DIST+'/manifest.webmanifest','utf8'));
chk('manifest names',man.name==='Packlobby'&&man.short_name==='Packlobby');
chk('manifest standalone + relative scope',man.display==='standalone'&&man.start_url==='./'&&man.scope==='./');
chk('manifest colours',/^#/.test(man.theme_color)&&/^#/.test(man.background_color));
const want={'icons/icon-192.png':[192,192],'icons/icon-512.png':[512,512],'icons/icon-maskable-512.png':[512,512],'icons/apple-touch-icon.png':[180,180],'icons/favicon-32.png':[32,32]};
for(const k in want){chk('icon '+k,fs.existsSync(DIST+'/'+k)&&pngSize(DIST+'/'+k).join()===want[k].join())}
chk('manifest icons: any 192, any 512, maskable 512',['192x192any','512x512any','512x512maskable'].every(t=>man.icons.some(i=>i.sizes+i.purpose===t)&&true));
chk('manifest icon files exist',man.icons.every(i=>fs.existsSync(DIST+'/'+i.src)));
const html=fs.readFileSync(DIST+'/test.html','utf8');
chk('page links manifest + apple icon + iOS meta',/rel="manifest"/.test(html)&&/rel="apple-touch-icon"/.test(html)&&/apple-mobile-web-app-capable/.test(html));
chk('sw has a build id',!/__BUILD__/.test(fs.readFileSync(DIST+'/sw.js','utf8')));

// ---- desktop/Android Chrome: service worker, installability, offline
const c1=await ctxFor({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const p=await c1.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(6000);
await p.addInitScript(init('uPwaAAAA1'));
await p.goto(base+'test.html');await p.waitForTimeout(800);
await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>1));await p.waitForTimeout(600);
await p.reload();await p.waitForTimeout(800);
chk('service worker controls the page',await p.evaluate(()=>!!navigator.serviceWorker.controller));
const names=await p.evaluate(()=>caches.keys());chk('core cache created',names.some(n=>n.startsWith('pl-core-')));
const cached=await p.evaluate(async()=>{const c=await caches.open((await caches.keys()).find(n=>n.startsWith('pl-core-')));return (await c.keys()).map(r=>new URL(r.url).pathname)});
chk('shell cached (page, icons)',cached.some(x=>x.endsWith('/'))&&cached.some(x=>x.endsWith('icon-192.png')&&true)&&cached.some(x=>x.endsWith('test.html')));
const cdp=await c1.newCDPSession(p);
const inst=await cdp.send('Page.getInstallabilityErrors').catch(e=>({err:e.message}));
chk('chrome finds no installability errors '+JSON.stringify(inst.installabilityErrors||inst.err||''),inst.installabilityErrors&&inst.installabilityErrors.length===0);
const mf=await cdp.send('Page.getAppManifest').catch(()=>null);
chk('chrome parsed the manifest without errors',mf&&!(mf.errors||[]).length&&/manifest\.webmanifest/.test(mf.url));
// offline: app shell still opens
await p.fill('#fname','Pia');await p.click('[data-a=fsave]');await p.waitForTimeout(300);
await c1.setOffline(true);await p.reload();await p.waitForTimeout(1200);
chk('opens offline from saved copy',(await p.textContent('body')).includes('Packlobby')&&(await p.evaluate(()=>!!document.querySelector('#home'))));
await c1.setOffline(false);
// install card via the browser's install event
chk('no install card without the event',!(await p.textContent('#homeBody')).includes('Install Packlobby'));
await p.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{window.__prompted=1};e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e)});await p.waitForTimeout(300);
chk('install card appears on the install event',(await p.textContent('#homeBody')).includes('Install Packlobby'));
await p.screenshot({path:__dirname+'/pwa_1_install.png'});
await p.click('[data-a=instgo]');await p.waitForTimeout(300);
chk('install button calls the browser prompt',await p.evaluate(()=>window.__prompted===1));
chk('card gone after install tap',!(await p.textContent('#homeBody')).includes('Install Packlobby'));
// dismiss persists
await p.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{};window.dispatchEvent(e)});await p.waitForTimeout(300);
await p.click('[data-a=instx]');await p.waitForTimeout(300);
chk('Not now hides the card',!(await p.textContent('#homeBody')).includes('Install Packlobby'));
await p.reload();await p.waitForTimeout(800);
await p.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{};window.dispatchEvent(e)});await p.waitForTimeout(300);
chk('stays hidden after reload',!(await p.textContent('#homeBody')).includes('Install Packlobby'));

// ---- iPhone Safari: Add to Home Screen hint
const c2=await ctxFor({...devices['iPhone 13']});
const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));q.setDefaultTimeout(6000);
await q.addInitScript(init('uPwaIOS2'));
await q.goto(base+'test.html');await q.waitForTimeout(900);
await q.fill('#fname','Ivy');await q.click('[data-a=fsave]');await q.waitForTimeout(400);
const iosTxt=await q.textContent('#homeBody');
chk('iPhone sees Add to Home Screen hint',iosTxt.includes('Add Packlobby to your Home Screen')&&iosTxt.includes('Share'));
chk('iPhone hint has the share icon',await q.evaluate(()=>!!document.querySelector('#homeBody .acct svg path[d^="M12 15V3"]')));
await q.screenshot({path:__dirname+'/pwa_2_ios.png'});
await q.click('[data-a=instx]');await q.waitForTimeout(300);
chk('iPhone hint can be dismissed',!(await q.textContent('#homeBody')).includes('Add Packlobby'));
// already installed on iPhone: no hint
const c3=await ctxFor({...devices['iPhone 13']});
const r=await c3.newPage();r.setDefaultTimeout(6000);await r.addInitScript(init('uPwaIOS3')+'Object.defineProperty(navigator,"standalone",{value:true});');
await r.goto(base+'test.html');await r.waitForTimeout(900);await r.fill('#fname','Ian');await r.click('[data-a=fsave]');await r.waitForTimeout(400);
chk('no hint when already a home-screen app',!(await r.textContent('#homeBody')).includes('Add Packlobby'));
// desktop Chrome without the event: nothing shown
const c4=await ctxFor({viewport:{width:1280,height:800}});
const s=await c4.newPage();s.setDefaultTimeout(6000);await s.addInitScript(init('uPwaDesk4'));await s.goto(base+'test.html');await s.waitForTimeout(900);await s.fill('#fname','Dev');await s.click('[data-a=fsave]');await s.waitForTimeout(400);
chk('desktop: no install nag',!(await s.textContent('#homeBody')).match(/Install Packlobby|Add Packlobby/));
// ---- legal pages: published next to the app, linked from home and the trip menu, work with the service worker
const LEGAL={'privacy.html':'Privacy policy','terms.html':'Terms','delete-account.html':'Delete your Packlobby account'};
for(const f in LEGAL){const t=fs.existsSync(DIST+'/'+f)?fs.readFileSync(DIST+'/'+f,'utf8'):'';
 chk('legal page built: '+f,t.includes(LEGAL[f]));chk('no email placeholder: '+f,t&&!t.includes('__CONTACT_EMAIL__')&&t.includes('packlobby.app@gmail.com'));}
const c5=await ctxFor({viewport:{width:320,height:640},hasTouch:true,isMobile:true});
const g=await c5.newPage();g.on('pageerror',e=>errs.push(e.message));g.setDefaultTimeout(6000);
await g.addInitScript(init('uLegal5'));
const noX=pg=>pg.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1);
const footer=pg=>pg.evaluate(sel=>[...document.querySelectorAll(sel+' .legal a')].map(a=>({t:a.textContent,h:a.getAttribute('href'),tg:a.target,ht:a.getBoundingClientRect().height,w:a.getBoundingClientRect().right})),'#homeBody');
await g.goto(base+'test.html');await g.waitForTimeout(900);
let fl=await footer(g);
chk('home footer before name: 3 links',fl.map(x=>x.t).join('|')==='Privacy|Terms|Delete account');
await g.fill('#fname','Lee');await g.click('[data-a=fsave]');await g.waitForTimeout(400);
fl=await footer(g);
chk('home footer: Privacy, Terms, Delete account',fl.map(x=>x.t).join('|')==='Privacy|Terms|Delete account');
chk('home footer: relative links, same tab',fl.map(x=>x.h).join('|')==='privacy.html|terms.html|delete-account.html'&&fl.every(x=>!x.tg));
chk('home footer: tap targets at least 44px tall',fl.every(x=>x.ht>=44));
chk('home footer: inside 320px',fl.every(x=>x.w<=320));
chk('home at 320px: no horizontal scroll',await noX(g));
await g.screenshot({path:__dirname+'/pwa_3_footer320.png',fullPage:true});
await g.evaluate(()=>navigator.serviceWorker.ready);await g.waitForTimeout(500);
const lc=await g.evaluate(async()=>{const c=await caches.open((await caches.keys()).find(n=>n.startsWith('pl-core-')));return (await c.keys()).map(r=>new URL(r.url).pathname)});
chk('service worker saves the legal pages',['privacy.html','terms.html','delete-account.html'].every(f=>lc.some(x=>x.endsWith('/'+f))));
await g.click('#homeBody .legal a[href="privacy.html"]');await g.waitForLoadState();await g.waitForTimeout(400);
chk('Privacy link opens the privacy page in the same tab',g.url().endsWith('/privacy.html')&&(await g.textContent('h1')).includes('Privacy policy'));
chk('privacy page at 320px: no horizontal scroll',await noX(g));
await g.goBack();await g.waitForTimeout(900);
chk('back from privacy returns to the app',(await g.evaluate(()=>!!document.querySelector('#home')))&&(await g.textContent('#homeBody')).includes('Delete account'));
await g.click('#homeBody .legal a[href="delete-account.html"]');await g.waitForLoadState();await g.waitForTimeout(400);
chk('Delete account link opens its page',(await g.textContent('h1')).includes('Delete your Packlobby account'));
await g.click('a.app');await g.waitForTimeout(900);
chk('"Open the app" on a legal page returns to the app',!!(await g.$('#home')));
// trip menu
await g.click('[data-a=newtrip]');await g.fill('.cname','Legal trip');await g.click('#createGo');await g.waitForTimeout(1200);
await g.click('[data-a=menu]:visible');await g.waitForTimeout(300);
const ml=await g.evaluate(()=>[...document.querySelectorAll('#ovMenu .legal a')].map(a=>({t:a.textContent,h:a.getAttribute('href'),ht:a.getBoundingClientRect().height,w:a.getBoundingClientRect().right,vis:a.offsetParent!==null})));
chk('trip menu footer: 3 links',ml.map(x=>x.t).join('|')==='Privacy|Terms|Delete account'&&ml.every(x=>x.vis));
chk('trip menu footer: 44px targets, inside 320px',ml.every(x=>x.ht>=44&&x.w<=320));
chk('trip menu at 320px: no horizontal scroll',await noX(g));
await g.screenshot({path:__dirname+'/pwa_4_menu320.png'});
await g.click('#ovMenu .legal a[href="terms.html"]');await g.waitForLoadState();await g.waitForTimeout(400);
chk('Terms link from trip menu opens terms page',g.url().endsWith('/terms.html')&&(await g.textContent('h1')).includes('Terms'));
await g.goBack();await g.waitForTimeout(1200);
chk('back from terms returns to the app',!!(await g.$('#home'))||!!(await g.$('#tabbar')));
// offline: saved legal page opens; the app still opens
await c5.setOffline(true);
await g.goto(base+'delete-account.html').catch(()=>{});await g.waitForTimeout(500);
chk('delete-account page opens offline',((await g.textContent('h1').catch(()=>''))||'').includes('Delete your Packlobby account'));
await g.goto(base+'test.html').catch(()=>{});await g.waitForTimeout(900);
chk('app still opens offline after visiting legal pages',!!(await g.$('#home')));
await c5.setOffline(false);
for(const pg of [p,q,s])chk('no horizontal scroll',await pg.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
chk('no page errors '+JSON.stringify(errs),errs.length===0);
console.log('pwa ok',ok,'bad',bad);await b.close();srv.close();})().catch(e=>{console.log('CRASH',e.message.split('\n').slice(0,3).join(' | '));process.exit(1)});
