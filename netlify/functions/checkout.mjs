// POST { items: [{ beat, tier }] } -> { url } of a Stripe Checkout page.
import { TIERS, CURRENCY, stripe, siteUrl, loadBeats, freeIndexes, json } from './_shared.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST' });
  let items;
  try { ({ items } = await req.json()); } catch { return json(400, { error: 'Bad request' }); }
  if (!Array.isArray(items) || !items.length || items.length > 20) return json(400, { error: 'Cart is empty' });

  const beats = await loadBeats();
  const seen = new Set();
  for (const it of items) {
    const beat = beats.get(it.beat), tier = TIERS[it.tier];
    if (!beat || !tier) return json(400, { error: 'Unknown beat or license' });
    if (tier.needsStems && beat.stems === false) return json(400, { error: `${beat.title} has no stems` });
    if (seen.has(it.beat)) return json(400, { error: 'Duplicate beat in cart' });
    seen.add(it.beat);
  }

  const free = freeIndexes(items);
  const line_items = items.map((it, i) => {
    const beat = beats.get(it.beat), tier = TIERS[it.tier];
    return {
      quantity: 1,
      price_data: {
        currency: CURRENCY,
        unit_amount: free.has(i) ? 0 : tier.price * 100,
        product_data: { name: `${beat.title} (${tier.name})${free.has(i) ? ' · free with bundle' : ''}` },
      },
    };
  });

  const session = await stripe().checkout.sessions.create({
    mode: 'payment',
    line_items,
    customer_creation: 'always',
    metadata: { cart: JSON.stringify(items.map(it => [it.beat, it.tier])) },
    success_url: `${siteUrl()}/success.html?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl()}/#beats`,
  });
  return json(200, { url: session.url });
};
