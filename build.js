// Builds v3/dist/index.html (or v3/test.html with --shim) from v3/src/*.
const esbuild = require("./firebase/node_modules/esbuild"), fs = require("fs"), path = require("path");
const PUB = path.join(__dirname, "firebase"), S = (f) => fs.readFileSync(path.join(__dirname, "src", f), "utf8");
const useShim = process.argv.includes("--shim");
const cfg = JSON.parse(fs.readFileSync(path.join(PUB, "firebase-config.json"), "utf8"));
const alias = useShim ? { "firebase/app": path.join(PUB, "shim/app.js"), "firebase/auth": path.join(PUB, "shim/auth.js"), "firebase/firestore": path.join(PUB, "shim/firestore.js") } : {};
const r = esbuild.buildSync({ entryPoints: [path.join(PUB, "src/entry.js")], bundle: true, minify: true, format: "iife", write: false, alias, target: "es2019", legalComments: "none", absWorkingDir: PUB });
const fb = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
let app = S("a.js").replace("//ITEMS//", S("items.js")) + S("b.js") + S("c.js");
// photos, downscaled copies of the design's Unsplash set
const photos = { city: ["mumbai.jpg", "50% 50%"], beach: ["goa_hill.jpg", "50% 55%"], trek: ["manali.jpg", "50% 45%"], road: ["spiti_road.jpg", "50% 55%"], work: ["spiti_village.jpg", "50% 50%"] };
let css = "<style>\n";
Object.keys(photos).forEach((k) => {
  const b64 = fs.readFileSync(path.join(__dirname, "img", photos[k][0])).toString("base64");
  css += ".ph-" + k + "{--ph0:url(data:image/jpeg;base64," + b64 + ");--pp:" + photos[k][1] + "}\n";
});
css += "</style>\n";
const RESET = "*,*::before,*::after{box-sizing:border-box}html{-webkit-text-size-adjust:100%;text-size-adjust:100%}";
const html = '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#EFEFED"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Packlobby"><meta name="apple-mobile-web-app-status-bar-style" content="default"><style>' + RESET + "</style>\n" +
  S("head.html") + css + "</head><body>\n" + S("body.html") +
  "<script>window.PL_CONFIG=" + JSON.stringify(cfg) + ";</script>\n<script>" + fb + "</script>\n<script>\n" + app + "\n</script>\n</body></html>\n";
const out = useShim ? "dist/test.html" : "dist/index.html";
fs.mkdirSync(path.join(__dirname, "dist"), { recursive: true });
fs.writeFileSync(path.join(__dirname, out), html);
// installable-app files, next to the page: manifest, service worker (cache name changes with every build), icons
// legal pages (privacy, terms, delete account) are published next to index.html; they count towards the build id too
const LEGAL = ["privacy.html", "terms.html", "delete-account.html"];
const legalSrc = LEGAL.map((f) => fs.readFileSync(path.join(__dirname, "legal", f), "utf8"));
legalSrc.forEach((s, i) => { if (s.includes("__CONTACT_EMAIL__")) throw new Error("legal/" + LEGAL[i] + " still has the __CONTACT_EMAIL__ placeholder"); fs.writeFileSync(path.join(__dirname, "dist", LEGAL[i]), s); });
const build = require("crypto").createHash("sha1").update(html).update(legalSrc.join("")).update(fs.readFileSync(path.join(__dirname, "pwa/sw.js"))).digest("hex").slice(0, 10);
fs.writeFileSync(path.join(__dirname, "dist/sw.js"), fs.readFileSync(path.join(__dirname, "pwa/sw.js"), "utf8").replace("__BUILD__", build));
fs.copyFileSync(path.join(__dirname, "pwa/manifest.webmanifest"), path.join(__dirname, "dist/manifest.webmanifest"));
fs.mkdirSync(path.join(__dirname, "dist/icons"), { recursive: true });
fs.readdirSync(path.join(__dirname, "pwa/icons")).forEach((f) => fs.copyFileSync(path.join(__dirname, "pwa/icons", f), path.join(__dirname, "dist/icons", f)));
console.log("wrote", out, html.length, "bytes, sw build", build);
