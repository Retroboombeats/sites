// Builds the public site into ./public for Netlify.
// - index.html: artifact.html wrapped as a full page, with real Spotify players and live checkout on.
// - beats/<id>/index.html: a page for every beat in beats.json, so new beats get one when the pipeline pushes them.
// - A 1200x630 preview picture for shared links, plus sitemap.xml and robots.txt for search engines.
// - beats.json plus only the PUBLIC beat files (art.jpg, preview.mp3). Private files are never copied.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, copyFileSync, rmSync } from 'node:fs';
import { SITE, NAME, beatPage, beatUrl, headTags, inlineJson } from './beat-page.mjs';

const out = 'public';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const src = readFileSync('artifact.html', 'utf8');
const cut = src.indexOf('</style>') + '</style>'.length;

// A beat with an unusable entry is skipped with a warning, so one bad upload can't take the whole site down.
const allBeats = existsSync('beats.json') ? JSON.parse(readFileSync('beats.json', 'utf8')) : [];
const beats = allBeats.filter(b => {
  const ok = b && /^[a-z0-9][a-z0-9-]*$/i.test(b.id || '') && b.title && b.genre;
  if (!ok) console.warn('No page made for this beats.json entry (needs id, title and genre):', JSON.stringify(b));
  return ok;
});

// License names and prices are edited in one place, the TIERS list in artifact.html.
const tiersSrc = /const TIERS = (\[[\s\S]*?\n  \]);/.exec(src);
if (!tiersSrc) throw new Error('TIERS list not found in artifact.html');
const tiers = new Function(`return ${tiersSrc[1]}`)();

const home = {
  title: `${NAME} | Afrobeats Producer and Beat Store`,
  description: 'Nigerian-born, UK-based producer. Listen to Afrobeats and Afro fusion beats, lease one from $29 and download it instantly. Credits include Burna Boy and Victony.',
  url: `${SITE}/`, image: `${SITE}/img/share.jpg`, imageAlt: `${NAME}, producer`,
};
const profile = {
  '@context': 'https://schema.org', '@type': 'MusicGroup', name: NAME, alternateName: 'RetroBoomBeats', url: home.url, image: home.image,
  description: home.description, genre: ['Afrobeats', 'Amapiano', 'Afro House', 'Afro Soul'],
  sameAs: ['https://open.spotify.com/artist/5qHf0qJjU3srVho1e0CcAg', 'https://www.instagram.com/retroboombeats/', 'https://www.youtube.com/@retroboomBeats', 'https://soundcloud.com/retroboombeats', 'https://www.beatstars.com/retroboombeats'],
};
// The artifact's own title and description are for its preview on claude.ai; the live site uses the ones above.
const head = src.slice(0, cut).replace(/<title>[\s\S]*?<\/title>\s*/, '').replace(/<meta name="description"[^>]*>\s*/, '');
const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
${headTags(home)}
<script type="application/ld+json">${inlineJson(profile)}</script>
<script>window.RBB_LIVE = true; window.RBB_BEATS = ${inlineJson(beats)};</script>
${head}
</head>
<body>
${src.slice(cut)}
</body>
</html>
`;
writeFileSync(`${out}/index.html`, page);
copyFileSync('success.html', `${out}/success.html`);
copyFileSync('stats.js', `${out}/stats.js`);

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

// Preview picture for a beat's shared links: its cover art in the middle of a wide, blurred copy of itself.
async function shareImage(b) {
  const art = `${out}/${b.art}`;
  if (!b.art || !existsSync(art)) return home.image;
  try {
    const { default: sharp } = await import('sharp');
    const cover = await sharp(art).resize(630, 630, { fit: 'cover' }).toBuffer();
    await sharp(art).resize(1200, 630, { fit: 'cover' }).blur(40).modulate({ brightness: 0.6 })
      .composite([{ input: cover, gravity: 'centre' }]).jpeg({ quality: 85 }).toFile(`${out}/beats/${b.id}/share.jpg`);
    return `${beatUrl(b)}share.jpg`;
  } catch (e) {
    console.warn(`Preview picture for ${b.id} failed, using the site's own:`, e.message);
    return home.image;
  }
}

const style = src.slice(src.indexOf('<link rel="preconnect"'), cut);
for (const b of beats) {
  mkdirSync(`${out}/beats/${b.id}`, { recursive: true });
  writeFileSync(`${out}/beats/${b.id}/index.html`, beatPage(b, { beats, tiers, style, image: await shareImage(b) }));
}

const day = d => (/^\d{4}-\d\d-\d\d$/.test(d || '') ? `<lastmod>${d}</lastmod>` : '');
writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${home.url}</loc></url>
${beats.map(b => `<url><loc>${beatUrl(b)}</loc>${day(b.released)}</url>`).join('\n')}
</urlset>
`);
writeFileSync(`${out}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log('Built site into ./public');
