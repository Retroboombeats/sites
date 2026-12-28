/* Visitor stats for retroboombeats.com (Umami Cloud). No cookies, and off until the website ID is filled in.
   Umami > Settings > Websites > Edit shows the ID. It is public, so it is safe to keep here. */
(function () {
  var WEBSITE_ID = '';
  var DOMAINS = 'retroboombeats.com,www.retroboombeats.com'; // previews and local copies are never counted
  if (!WEBSITE_ID) return;

  // The order page's address unlocks downloads, so the order ID must never reach the stats service.
  window.rbbStatsClean = function (type, payload) {
    ['url', 'referrer'].forEach(function (k) {
      if (payload && /session_id=/.test(payload[k] || '')) payload[k] = payload[k].split('?')[0];
    });
    return payload;
  };

  var queue = [];
  // name: play | licenses | add-to-cart | checkout | purchase
  window.rbbStats = function (name, data) {
    if (window.umami) window.umami.track(name, data || {});
    else queue.push([name, data || {}]);
  };

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://cloud.umami.is/script.js';
  s.setAttribute('data-website-id', WEBSITE_ID);
  s.setAttribute('data-domains', DOMAINS);
  s.setAttribute('data-before-send', 'rbbStatsClean');
  s.onload = function () { if (window.umami) queue.splice(0).forEach(function (e) { window.umami.track(e[0], e[1]); }); };
  document.head.appendChild(s);
})();
