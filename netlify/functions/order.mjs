// GET ?session_id=... -> the paid order's beats and the files each license unlocks.
import { TIERS, stripe, loadBeats, json, safe } from './_shared.mjs';

export async function paidCart(sessionId) {
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId || '')) return null;
  const s = await stripe().checkout.sessions.retrieve(sessionId);
  if (s.payment_status !== 'paid' && s.amount_total !== 0) return null;
  return { cart: JSON.parse(s.metadata.cart || '[]'), email: s.customer_details?.email || '', total: (s.amount_total || 0) / 100, currency: s.currency || 'usd' };
}

export default safe(async (req) => {
  const id = new URL(req.url).searchParams.get('session_id');
  const order = await paidCart(id).catch(() => null);
  if (!order) return json(404, { error: 'Order not found or not paid yet' });
  const beats = await loadBeats(req);
  return json(200, {
    email: order.email,
    total: order.total,
    currency: order.currency,
    items: order.cart.map(([beatId, tierId]) => ({
      beat: beatId,
      title: beats.get(beatId)?.title || beatId,
      license: TIERS[tierId]?.name || tierId,
      files: (TIERS[tierId]?.files || []).filter(f => f !== 'stems.zip' || beats.get(beatId)?.stems !== false),
    })),
  });
});
