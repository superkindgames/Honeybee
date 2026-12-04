// Makes site/privacy.html (the public privacy policy, e.g. for the App Store listing) from the policy text inside
// index.html (the PRIVACY block), so the app and the website always say the same thing. Run: node tools/privacy-page.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const a = src.indexOf("const PRIVACY_DATE="), b = src.indexOf('/* PRIVACY-END */');
if (a < 0 || b < a) throw new Error('PRIVACY block not found in index.html');
const html = new Function(src.slice(a, b) + ';return PRIVACY_HTML')();
const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Privacy · Goldfox: Baby Tracker</title><meta name="description" content="How Goldfox looks after your family's data. No ads, no tracking, never sold.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Nunito:wght@600;700;800&display=swap" rel="stylesheet">
<style>
:root{--bg:#FFF6EA;--card:#FFFFFF;--fg:#2A2340;--muted:#6B6280;--line:#F0E2CC;--gold:#F5A524}
@media (prefers-color-scheme:dark){:root{--bg:#141B26;--card:#1D2633;--fg:#F3EEE6;--muted:#A9A3B8;--line:#2C3644}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:600 17px/1.55 Nunito,system-ui,sans-serif}
main{max-width:720px;margin:0 auto;padding:32px 20px 64px}a{color:inherit}
.top{display:flex;align-items:center;gap:12px;margin-bottom:8px}.top img{width:48px;height:48px;border-radius:14px}
h1{font:700 34px/1.15 Fredoka,system-ui,sans-serif;margin:8px 0 4px}h2{font:700 21px/1.2 Fredoka,system-ui,sans-serif;margin:28px 0 6px}
p,ul{margin:0 0 8px}ul{padding-left:22px}li{margin:4px 0}.pdate{color:var(--muted);font-weight:800;font-size:15px}
.card{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:8px 22px 18px}
</style></head><body><main>
<div class="top"><img src="../goldie-192.png" alt=""><b style="font:700 22px Fredoka,system-ui,sans-serif">Goldfox</b></div>
<h1>Privacy</h1>
<div class="card">
${html}
</div></main></body></html>
`;
fs.writeFileSync(path.join(root, 'site', 'privacy.html'), page);
console.log('site/privacy.html written');
