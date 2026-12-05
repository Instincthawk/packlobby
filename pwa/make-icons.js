// Draws the Packlobby app icons (same suitcase mark as the in-app logo). Run: node pwa/make-icons.js
// Needs Playwright; the PNGs are committed, so a normal build does not need this.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const out=path.join(__dirname,'icons');
// mode: round = transparent corners (purpose "any"), full = edge-to-edge (maskable + Apple, which crop it themselves)
function svg(S,mode,glyph){
  const bg=mode==='round'?`<rect width="${S}" height="${S}" rx="${S*0.2237}" fill="#111111"/>`:`<rect width="${S}" height="${S}" fill="#111111"/>`;
  const k=S*glyph/17;               // suitcase is 14 wide x 17 tall in its 24-unit box
  const sw=1.75;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${bg}
  <g transform="translate(${S/2} ${S/2}) scale(${k}) translate(-12 -11.5)" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${sw}">
   <path d="M5 8h14v12H5zM9 8V6a3 3 0 0 1 6 0v2" stroke="#FFFFFF"/><path d="M5 13h14" stroke="#E0743F"/></g></svg>`;
}
const jobs=[['icon-192.png',192,'round',0.5],['icon-512.png',512,'round',0.5],['icon-maskable-512.png',512,'full',0.4],['apple-touch-icon.png',180,'full',0.5],['favicon-32.png',32,'round',0.62]];
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage({deviceScaleFactor:1});
 for(const [f,S,m,g] of jobs){await p.setViewportSize({width:S,height:S});await p.setContent(`<body style="margin:0;background:transparent">${svg(S,m,g)}</body>`);
  await p.screenshot({path:path.join(out,f),omitBackground:true,clip:{x:0,y:0,width:S,height:S}});console.log('wrote',f);}
 await b.close();})();
