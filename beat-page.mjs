// The page each beat gets at /beats/<id>/, built from its beats.json entry.
export const SITE = 'https://retroboombeats.com';
export const NAME = 'Retroboom Beats';

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// JSON that is safe inside a <script> tag.
export const inlineJson = v => JSON.stringify(v).replace(/</g, '\\u003c');
export const beatUrl = b => `${SITE}/beats/${b.id}/`;

const longKey = k => String(k || '').replace(/\bmin\b/i, 'minor').replace(/\bmaj\b/i, 'major');
const an = w => (/^[aeiou]/i.test(w) ? 'an' : 'a');

// Title, description, canonical address and the preview card that WhatsApp, Instagram, X and others show.
export function headTags({ title, description, url, image, imageAlt, type = 'website' }) {
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">`;
}

const CSS = `
.bp { padding-block: clamp(24px, 4vw, 48px) clamp(48px, 7vw, 88px); }
.crumbs { font-size: 13px; color: var(--muted); margin-bottom: 24px; }
.crumbs a { text-decoration: none; } .crumbs a:hover { color: var(--fg); }
.bp-grid { display: grid; grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); gap: clamp(28px, 5vw, 64px); align-items: start; }
.bp-art { width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; border-radius: 22px; border: 1px solid var(--line); display: block; background: var(--soft); }
.bp h1 { font-family: var(--serif); font-style: italic; font-weight: 400; font-size: clamp(48px, 7vw, 84px); line-height: 1; margin-top: 10px; overflow-wrap: anywhere; }
.bp .facts { margin-top: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
.bp-player { display: flex; align-items: center; gap: 16px; margin-top: 24px; padding: 14px 18px; background: var(--soft); border: 1px solid var(--line); border-radius: 14px; }
.bp-player .sp { width: 48px; height: 48px; border-radius: 50%; background: var(--accent); color: #000; display: grid; place-items: center; flex: none; }
.bp-player .sp svg { width: 18px; height: 18px; }
.bp-player input { flex: 1; min-width: 0; accent-color: var(--accent); }
.bp-player output { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
.bp-buy { margin-top: 26px; } .bp-buy h2, .bp-more h2 { font-size: 20px; }
.bp-buy .btn { width: 100%; margin-top: 18px; }
.bp-buy .notice { margin-top: 12px; }
.bp-about { margin-top: 26px; color: var(--muted); max-width: 60ch; }
.bp-more { border-top: 1px solid var(--line); margin-top: clamp(40px, 6vw, 72px); padding-top: 32px; }
.bp-more ul { list-style: none; margin: 18px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr)); gap: 12px; }
.bp-more li a { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 14px; align-items: center; padding: 12px; border: 1px solid var(--line); border-radius: 14px; background: var(--soft); text-decoration: none; }
.bp-more li a:hover { border-color: #ffffff40; }
.bp-more img { width: 56px; height: 56px; border-radius: 8px; object-fit: cover; }
.bp-more small { display: block; color: var(--muted); }
@media (max-width: 760px) { .bp-grid { grid-template-columns: 1fr; } .bp-art { max-width: 220px; border-radius: 16px; } }
`;

// Runs in the visitor's browser. The cart is the home page's own, shared through localStorage.
const CLIENT = `
(() => {
  const $ = s => document.querySelector(s), B = window.RBB_BEAT;
  const track = (n, d) => { try { window.rbbStats && window.rbbStats(n, d); } catch (e) {} };
  const read = () => { try { const c = JSON.parse(localStorage.getItem('rbb-cart') || '[]'); return Array.isArray(c) ? c : []; } catch (e) { return []; } };
  $('#cartCount').textContent = read().length;

  const audio = $('#audio'), play = $('#play'), seek = $('#seek'), time = $('#time');
  if (audio) {
    const PLAY = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5v11l9-5.5z"/></svg>', PAUSE = '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="3" y="2.5" width="3.5" height="11"/><rect x="9.5" y="2.5" width="3.5" height="11"/></svg>';
    const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    const show = () => { play.innerHTML = audio.paused ? PLAY : PAUSE; play.setAttribute('aria-label', (audio.paused ? 'Play' : 'Pause') + ' preview'); };
    let counted = false;
    play.addEventListener('click', () => { if (audio.paused) { audio.play().catch(() => {}); if (!counted) { counted = true; track('play', { beat: B.id }); } } else audio.pause(); });
    ['play', 'pause', 'ended'].forEach(e => audio.addEventListener(e, show));
    audio.addEventListener('timeupdate', () => { if (audio.duration) seek.value = audio.currentTime / audio.duration * 100; time.textContent = clock(audio.currentTime); });
    seek.addEventListener('input', () => { if (audio.duration) audio.currentTime = seek.value / 100 * audio.duration; });
  }

  const tier = () => B.tiers.find(t => t.id === $('#tiers input:checked').value), add = $('#add');
  const label = () => { const t = tier(); add.textContent = t.price == null ? 'Make an offer on Instagram' : 'Add to cart · $' + t.price; };
  $('#tiers').addEventListener('change', label); label();
  add.addEventListener('click', () => {
    const t = tier();
    if (t.price == null) { window.open('https://ig.me/m/retroboombeats', '_blank', 'noopener'); return; }
    track('add-to-cart', { beat: B.id, license: t.id, value: t.price });
    try { localStorage.setItem('rbb-cart', JSON.stringify(read().filter(c => c.beat !== B.id).concat({ beat: B.id, tier: t.id }))); } catch (e) {}
    location.href = '/?cart=open';
  });
})();
`;

export function beatPage(b, { beats, tiers, style, image }) {
  const url = beatUrl(b), key = longKey(b.key);
  const sold = tiers.filter(t => b.stems !== false || !['stems', 'unl'].includes(t.id));
  const prices = sold.map(t => t.price).filter(p => p != null);
  const facts = [b.genre, b.bpm && `${b.bpm} BPM`, key].filter(Boolean);
  const title = `${b.title} | ${b.genre} Type Beat${b.bpm ? `, ${b.bpm} BPM` : ''}${key ? `, ${key}` : ''}`;
  const description = `Listen to "${b.title}", ${an(b.genre)} ${b.genre} beat${b.bpm ? ` at ${b.bpm} BPM` : ''}${key ? ` in ${key}` : ''} by ${NAME}. Lease it from $${Math.min(...prices)} and download it straight after payment.`;
  const more = beats.filter(x => x.id !== b.id).sort((x, y) => (y.genre === b.genre) - (x.genre === b.genre)).slice(0, 6);
  const data = [
    {
      '@context': 'https://schema.org', '@type': 'Product', name: b.title, description, url, sku: b.id, category: `${b.genre} beat`,
      image: b.art ? [`${SITE}/${b.art}`] : [image], brand: { '@type': 'Brand', name: NAME },
      offers: { '@type': 'AggregateOffer', priceCurrency: 'USD', lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: prices.length, availability: 'https://schema.org/InStock', url },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Beats', item: `${SITE}/#beats` }, { '@type': 'ListItem', position: 2, name: b.title, item: url }],
    },
  ];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${headTags({ title, description, url, image, imageAlt: `${b.title} by ${NAME}`, type: 'product' })}
<script type="application/ld+json">${inlineJson(data)}</script>
<style>body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
${style}
<style>${CSS}</style>
</head>
<body>
<div class="offer"><div class="wrap">Buy 2 beats, get 1 free</div></div>
<header class="top">
  <div class="wrap">
    <a class="logo" href="/">RETROBOOM BEATS</a>
    <nav class="main" aria-label="Main"><a href="/#beats">Beats</a><a href="/#songs">Music</a><a class="opt" href="/#artists">Credits</a><a class="opt" href="/#contact">Contact</a></nav>
    <a class="cart-btn" href="/?cart=open" style="text-decoration:none">Cart (<span id="cartCount">0</span>)</a>
  </div>
</header>
<main class="wrap bp">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/#beats">Beats</a> / ${esc(b.title)}</nav>
  <div class="bp-grid">
    ${b.art ? `<img class="bp-art" src="/${esc(b.art)}" alt="${esc(b.title)} cover art" width="1500" height="1500" fetchpriority="high">` : '<div class="bp-art"></div>'}
    <div>
      <p class="kicker">${esc(b.genre)} type beat</p>
      <h1>${esc(b.title)}</h1>
      <p class="facts">${facts.map(esc).join(' · ')}</p>
      ${b.preview ? `<div class="bp-player"><button class="sp" id="play" type="button" aria-label="Play preview"><svg viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5v11l9-5.5z"/></svg></button><input id="seek" type="range" min="0" max="100" step="0.1" value="0" aria-label="Position in preview"><output id="time">0:00</output><audio id="audio" src="/${esc(b.preview)}" preload="metadata"></audio></div>` : ''}
      <div class="bp-buy">
        <h2>Choose a license</h2>
        <div id="tiers">${sold.map(t => `<label class="tier"><input type="radio" name="tier" value="${esc(t.id)}"${t.id === 'wav' ? ' checked' : ''}><span>${esc(t.name)}<small>${t.pts.map(esc).join(' · ')}</small></span><span>${t.price == null ? 'Offer' : '$' + t.price}</span></label>`).join('')}</div>
        <button class="btn" id="add" type="button">Add to cart</button>
        <p class="notice">Buy 2 beats, get 1 free. Applied at checkout.</p>
      </div>
      <p class="bp-about">${esc(`"${b.title}" is ${an(b.genre)} ${b.genre} beat${b.bpm ? ` at ${b.bpm} BPM` : ''}${key ? ` in ${key}` : ''}, made by ${NAME}, a Nigerian-born, UK-based producer. The preview has a voice tag. The files you buy don't, and you download them straight after payment.`)}</p>
      ${b.tags?.length ? `<div class="roles">${b.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
    </div>
  </div>
  ${more.length ? `<section class="bp-more"><h2>More beats</h2><ul>${more.map(x => `<li><a href="/beats/${esc(x.id)}/">${x.art ? `<img src="/${esc(x.art)}" alt="" loading="lazy" width="56" height="56">` : '<span></span>'}<span>${esc(x.title)}<small>${[x.genre, x.bpm && `${x.bpm} BPM`].filter(Boolean).map(esc).join(' · ')}</small></span></a></li>`).join('')}</ul></section>` : ''}
</main>
<footer><div class="wrap">© ${new Date().getFullYear()} ${NAME}</div></footer>
<script src="/stats.js"></script>
<script>window.RBB_BEAT = ${inlineJson({ id: b.id, tiers: sold.map(({ id, price }) => ({ id, price })) })};${CLIENT}</script>
</body>
</html>
`;
}
