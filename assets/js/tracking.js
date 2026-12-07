/*!
 * HQsing landing - tracking
 * Config: window.HQ_TRACKING (index.html <head>)
 *
 * Conversion (GA4 rieng cua landing):
 *   generate_lead - gui form thanh cong
 *   click_call    - click [data-track="call"]
 * Phu: form_start, cta_click ([data-track="cta"])
 * Params: page_group, click_location, link_url. Dong thoi push dataLayer (hq_*).
 */
(function () {
  'use strict';

  var cfg = window.HQ_TRACKING || {};
  var hasGa4 = !!(cfg.ga4Landing && cfg.ga4Landing.indexOf('XXXX') === -1);
  if (!hasGa4) console.warn('[tracking] ga4Landing is not set - GA4 events are skipped.');

  function gtagSafe() {
    if (typeof window.gtag === 'function') window.gtag.apply(null, arguments);
  }
  function fbqSafe() {
    if (typeof window.fbq === 'function') window.fbq.apply(null, arguments);
  }

  // GA4: chi gui vao luong landing (send_to). dataLayer: tien to hq_. Ads: neu co label.
  function send(eventName, params, adsKey) {
    params = Object.assign({ page_group: cfg.pageGroup || 'landing' }, params || {});

    if (hasGa4) gtagSafe('event', eventName, Object.assign({ send_to: cfg.ga4Landing, transport_type: 'beacon' }, params));

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: 'hq_' + eventName }, params));

    var label = adsKey && cfg.adsConversions && cfg.adsConversions[adsKey];
    if (label) gtagSafe('event', 'conversion', { send_to: label });
  }

  var api = {
    lead: function (extra) {
      send('generate_lead', Object.assign({ form_id: 'lead-form', currency: 'USD', value: 0 }, extra || {}), 'lead');
      fbqSafe('track', 'Lead', { content_name: cfg.pageGroup || 'landing' }, { eventID: 'lead_' + Date.now() });
    },
    call: function (location, url) {
      send('click_call', { click_location: location || 'unknown', link_url: url || '' }, 'call');
      fbqSafe('track', 'Contact', { content_name: 'call', content_category: location || 'unknown' });
    },
    cta: function (location, url) {
      send('cta_click', { click_location: location || 'unknown', link_url: url || '' });
    },
    formStart: function () {
      send('form_start', { form_id: 'lead-form' });
    }
  };
  window.hqTrack = api;

  // Delegate click cho [data-track]
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-track]');
    if (!el) return;
    var type = el.getAttribute('data-track');
    var loc = el.getAttribute('data-location');
    var url = el.href || '';
    if (type === 'call') api.call(loc, url);
    else api.cta(loc, url);
  }, true);
})();
