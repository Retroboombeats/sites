// Shared catalogue logic. Prices live here, on the server, so a buyer can't change them in the browser.
import Stripe from 'stripe';

export const CURRENCY = 'usd';
export const TIERS = {
  mp3:   { name: 'MP3 Lease', price: 29,  files: ['beat.mp3'] },
  wav:   { name: 'WAV Lease', price: 49,  files: ['beat.mp3', 'beat.wav'] },
  stems: { name: 'Trackout',  price: 99,  files: ['beat.mp3', 'beat.wav', 'stems.zip'], needsStems: true },
  unl:   { name: 'Unlimited', price: 199, files: ['beat.mp3', 'beat.wav', 'stems.zip'], needsStems: true },
};

// The account uses Stripe Managed Payments, which needs API version 2025-03-31.basil or later.
export const stripe = () => new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2025-03-31.basil' });

// The site's own address, taken from the incoming request so it keeps working when the domain changes.
export const siteUrl = (req) => (req ? new URL(req.url).origin : (process.env.URL || process.env.SITE_URL || '')).replace(/\/$/, '');

// beats.json is published with the site by the upload pipeline.
export async function loadBeats(req) {
  const r = await fetch(`${siteUrl(req)}/beats.json`, { headers: { 'cache-control': 'no-cache' } });
  if (!r.ok) throw new Error('Beat catalogue unavailable');
  const list = await r.json();
  return new Map(list.map(b => [b.id, b]));
}

// Buy 2, get 1 free: for every 3 leases, the cheapest one is free.
export function freeIndexes(items) {
  const order = items.map((it, i) => [TIERS[it.tier].price, i]).sort((a, b) => a[0] - b[0]);
  return new Set(order.slice(0, Math.floor(items.length / 3)).map(([, i]) => i));
}

export const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

// Wraps a handler so errors return a short message instead of a stack trace.
export const safe = (fn) => async (req) => {
  try { return await fn(req); } catch (e) { console.error(e); return json(500, { error: 'Something went wrong. Please try again.', detail: String(e && e.message || e).slice(0, 160) }); }
};
