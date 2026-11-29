// Builds the public site into ./public for Netlify.
// - index.html: artifact.html wrapped as a full page, with real Spotify players and live checkout on.
// - beats.json plus only the PUBLIC beat files (art.jpg, preview.mp3). Private files are never copied.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, copyFileSync, rmSync } from 'node:fs';

const out = 'public';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const src = readFileSync('artifact.html', 'utf8');
const cut = src.indexOf('</style>') + '</style>'.length;
const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
<script>window.RBB_LIVE = true;</script>
${src.slice(0, cut)}
</head>
<body>
${src.slice(cut)}
</body>
</html>
`;
writeFileSync(`${out}/index.html`, page);
copyFileSync('success.html', `${out}/success.html`);
copyFileSync('track.js', `${out}/track.js`);

writeFileSync(`${out}/beats.json`, existsSync('beats.json') ? readFileSync('beats.json') : '[]');
const PUBLIC = new Set(['art.jpg', 'preview.mp3']);
if (existsSync('beats')) {
  for (const id of readdirSync('beats')) {
    for (const f of readdirSync(`beats/${id}`)) {
      if (!PUBLIC.has(f)) continue;
      mkdirSync(`${out}/beats/${id}`, { recursive: true });
      copyFileSync(`beats/${id}/${f}`, `${out}/beats/${id}/${f}`);
    }
  }
}
// Site photos and short videos in img/ (including img/hero/ for the carousel).
const copyMedia = dir => {
  mkdirSync(`${out}/${dir}`, { recursive: true });
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) copyMedia(`${dir}/${e.name}`);
    else if (/\.(jpe?g|png|webp|mp4)$/i.test(e.name)) copyFileSync(`${dir}/${e.name}`, `${out}/${dir}/${e.name}`);
  }
};
if (existsSync('img')) copyMedia('img');
console.log('Built site into ./public');
