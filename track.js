/* Ads tracking for retroboombeats.com: Meta Pixel and Google tag, loaded only after the visitor accepts cookies.
   To switch on, paste the IDs below. Leave an ID empty to keep that service off. */
window.RBB_TRACK = {
  META_PIXEL_ID: '',          // Meta Events Manager > Data sources > your pixel, e.g. '123456789012345'
  GOOGLE_TAG_ID: '',          // Google Ads > Tools > Google tag, e.g. 'AW-123456789' (or a GA4 'G-XXXXXXX')
  GOOGLE_PURCHASE_LABEL: '',  // Google Ads > Goals > Conversions > your purchase action > Tag setup, the part after the slash
};

(function () {
  const C = window.RBB_TRACK, KEY = 'rbb-consent';
  const enabled = !!(C.META_PIXEL_ID || C.GOOGLE_TAG_ID);
  const q = [];
  let loaded = false;
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const set = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };

  function load() {
    if (loaded || !enabled) return; loaded = true;
    if (C.META_PIXEL_ID) {
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', C.META_PIXEL_ID); fbq('track', 'PageView');
    }
    if (C.GOOGLE_TAG_ID) {
      const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.GOOGLE_TAG_ID); document.head.appendChild(s);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
      gtag('js', new Date()); gtag('config', C.GOOGLE_TAG_ID);
    }
    q.splice(0).forEach(a => send.apply(null, a));
  }

  // name: ViewContent | AddToCart | InitiateCheckout | Purchase; data: { value, currency, ids, id }
  function send(name, data) {
    data = data || {};
    if (!loaded) { q.push([name, data]); return; }
    const value = +data.value || 0, currency = (data.currency || 'USD').toUpperCase();
    if (window.fbq) fbq('track', name, { value, currency, content_ids: data.ids || [], content_type: 'product' }, data.id ? { eventID: data.id } : undefined);
    if (window.gtag) {
      const g = { ViewContent: 'view_item', AddToCart: 'add_to_cart', InitiateCheckout: 'begin_checkout', Purchase: 'purchase' }[name];
      if (g) gtag('event', g, { value, currency, transaction_id: data.id, items: (data.ids || []).map(id => ({ item_id: id })) });
      if (name === 'Purchase' && C.GOOGLE_PURCHASE_LABEL && /^AW-/.test(C.GOOGLE_TAG_ID)) gtag('event', 'conversion', { send_to: C.GOOGLE_TAG_ID + '/' + C.GOOGLE_PURCHASE_LABEL, value, currency, transaction_id: data.id });
    }
  }
  window.rbbTrack = (name, data) => { if (enabled && get() !== 'no') send(name, data); };

  function banner() {
    const d = document.createElement('div');
    d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Cookie choice');
    d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:60;max-width:520px;margin:0 auto;background:#151517;color:#f4f4f2;border:1px solid #ffffff26;border-radius:14px;padding:16px 18px;font:14px/1.5 "Wix Madefor Text",Arial,sans-serif;box-shadow:0 12px 40px #0008;display:flex;gap:14px;align-items:center;flex-wrap:wrap';
    d.innerHTML = '<span style="flex:1 1 240px">We use cookies from Meta and Google to measure our ads. Is that OK?</span><span style="display:flex;gap:8px"><button type="button" data-c="no" style="font:inherit;padding:8px 14px;border-radius:999px;border:1px solid #ffffff40;background:none;color:inherit;cursor:pointer">No thanks</button><button type="button" data-c="yes" style="font:inherit;padding:8px 16px;border-radius:999px;border:0;background:#f4f4f2;color:#0a0a0b;cursor:pointer;font-weight:600">Accept</button></span>';
    d.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; set(b.dataset.c); d.remove(); if (b.dataset.c === 'yes') load(); else q.length = 0; });
    document.body.appendChild(d);
  }

  if (!enabled) return;
  const c = get();
  if (c === 'yes') load();
  else if (c !== 'no') (document.body ? banner() : addEventListener('DOMContentLoaded', banner));
})();
