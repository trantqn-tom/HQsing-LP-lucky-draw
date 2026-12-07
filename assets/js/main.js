/*!
 * HQsing - Lucky Day Ticket landing
 * 1. Sticky tabs + scrollspy + smooth scroll
 * 2. Countdown (America/Los_Angeles)
 * 3. Lead form (US phone mask, validate on submit, Google Sheet)
 */
(function () {
  'use strict';

  var root = document.documentElement;
  function track() { return window.hqTrack || null; }

  function initPromoBar() {
    var bar = document.querySelector('.promo-bar');
    if (!bar) return;
    var track = bar.querySelector('.promo-bar__track');
    var group = track.querySelector('.promo-bar__group');
    var clone = track.querySelector('.promo-bar__group--clone');
    var items = Array.prototype.slice.call(group.children);
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function fill() {
      while (group.children.length > items.length) group.lastElementChild.remove();
      if (!reducedMotion.matches) {
        var repeats = Math.max(1, Math.ceil(bar.clientWidth / group.getBoundingClientRect().width));
        for (var i = 1; i < repeats; i++) {
          items.forEach(function (item) {
            var copy = item.cloneNode(true);
            copy.setAttribute('aria-hidden', 'true');
            group.appendChild(copy);
          });
        }
      }
      clone.replaceChildren();
      Array.prototype.forEach.call(group.children, function (item) {
        clone.appendChild(item.cloneNode(true));
      });
      track.style.setProperty('--marquee-duration', group.getBoundingClientRect().width / 54 + 's');
    }

    fill();
    window.addEventListener('resize', fill, { passive: true });
    reducedMotion.addEventListener('change', fill);
    document.fonts.ready.then(fill);
  }

  /* Attribution: luu UTM / click id de gan vao lead */
  var ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid'];
  var attribution = (function () {
    var stored = {};
    try { stored = JSON.parse(sessionStorage.getItem('hq_attr') || '{}'); } catch (e) {}
    var q = new URLSearchParams(window.location.search);
    ATTR_KEYS.forEach(function (k) { if (q.get(k)) stored[k] = q.get(k); });
    try { sessionStorage.setItem('hq_attr', JSON.stringify(stored)); } catch (e) {}
    return stored;
  })();

  /* ========== 1. Tabs ========== */
  function initTabs() {
    var bar = document.getElementById('tabs-bar');
    if (!bar) return;
    var list = bar.querySelector('.tabs');
    var tabs = Array.prototype.slice.call(bar.querySelectorAll('.tab'));
    var activeId = null;
    var lockUntil = 0; // khoá scrollspy trong lúc smooth-scroll sau khi click tab

    // Chỉ theo dõi section của tab đang hiển thị (tab "Tham gia bốc thăm" ẩn trên desktop)
    function visibleSections() {
      return tabs.filter(function (t) { return t.offsetParent !== null; })
        .map(function (t) { return document.querySelector(t.getAttribute('href')); })
        .filter(Boolean);
    }

    function setNavHeight() { root.style.setProperty('--tabs-h', bar.offsetHeight + 'px'); }
    setNavHeight();
    window.addEventListener('resize', setNavHeight, { passive: true });

    function setActive(id) {
      if (id === activeId) return;
      activeId = id;
      tabs.forEach(function (t) {
        var on = t.getAttribute('href') === '#' + id;
        t.classList.toggle('is-active', on);
        if (on) {
          t.setAttribute('aria-current', 'true');
          if (list.scrollWidth > list.clientWidth) {
            list.scrollTo({ left: t.parentNode.offsetLeft - 8, behavior: 'smooth' });
          }
        } else {
          t.removeAttribute('aria-current');
        }
      });
    }

    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href^="#"]');
      if (!link) return;
      var id = link.getAttribute('href').slice(1);
      var target = id && document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      var top = target.getBoundingClientRect().top + window.pageYOffset - bar.offsetHeight - (id === 'dang-ky' ? 16 : 0);
      window.scrollTo({ top: top, behavior: 'smooth' });
      var tabLink = tabs.filter(function (t) { return t.getAttribute('href') === '#' + id && t.offsetParent !== null; })[0];
      if (tabLink) {
        setActive(id);
        lockUntil = Date.now() + 1200;
      }
      if (id === 'dang-ky') {
        var first = document.getElementById('lead-name');
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 600);
      }
      history.replaceState(null, '', '#' + id);
    });

    var ticking = false;
    function onScroll() {
      ticking = false;
      if (Date.now() < lockUntil) return;
      var sections = visibleSections();
      var line = bar.offsetHeight + 120;
      var current = sections[0];
      sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = s; });
      if (current) setActive(current.id);
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();
  }

  /* ========== 2. Countdown ========== */
  function initCountdown() {
    var els = document.querySelectorAll('[data-countdown]');
    if (!els.length) return;

    Array.prototype.forEach.call(els, function (el) {
      var end = Date.parse(el.getAttribute('data-end')); // 2026-12-31T23:59:59-08:00 (PST, Garden Grove CA)
      if (isNaN(end)) return;
      var d = el.querySelector('[data-cd="d"]');
      var h = el.querySelector('[data-cd="h"]');
      var m = el.querySelector('[data-cd="m"]');
      var s = el.querySelector('[data-cd="s"]');
      var label = el.querySelector('[data-cd-label]');
      var timer = null;

      function pad(n) { return n < 10 ? '0' + n : String(n); }
      function tick() {
        var diff = Math.max(0, Math.floor((end + 1000 - Date.now()) / 1000));
        var days = Math.floor(diff / 86400);
        var hrs = Math.floor((diff % 86400) / 3600);
        var mins = Math.floor((diff % 3600) / 60);
        var secs = diff % 60;
        d.textContent = days;
        h.textContent = pad(hrs);
        m.textContent = pad(mins);
        s.textContent = pad(secs);
        if (diff === 0) {
          el.classList.add('is-ended');
          if (label) label.textContent = 'Chương trình đã kết thúc';
          clearInterval(timer);
        }
      }
      tick();
      timer = setInterval(tick, 1000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
    });
  }

  /* ========== 3. Lead form ========== */
  function formatUSPhone(value) {
    var n = String(value || '').replace(/\D/g, '');
    if (n.charAt(0) === '1') n = n.slice(1);
    n = n.slice(0, 10);
    if (!n.length) return '';
    if (n.length <= 3) return '+1 (' + n;
    if (n.length <= 6) return '+1 (' + n.slice(0, 3) + ') ' + n.slice(3);
    return '+1 (' + n.slice(0, 3) + ') ' + n.slice(3, 6) + '-' + n.slice(6);
  }
  function isValidPhone(v) { return /^\+1 \(\d{3}\) \d{3}-\d{4}$/.test(String(v || '').trim()); }

  function initLeadForm() {
    var form = document.getElementById('lead-form');
    if (!form) return;

    var endpoint = form.getAttribute('data-endpoint') || '';
    var offer = form.getAttribute('data-offer') || '';
    var phone = form.querySelector('#lead-phone');
    var phoneField = phone.closest('.field');
    var phoneMsg = document.getElementById('lead-phone-msg');
    var submitBtn = form.querySelector('[type="submit"]');
    var toast = document.getElementById('lead-success');
    var submitted = false;
    var started = false;
    var toastTimer = null;

    function field(n) { return form.elements.namedItem(n); }
    function setError(msg) {
      var on = !!msg;
      phoneField.classList.toggle('is-error', on);
      if (on) { phone.setAttribute('aria-invalid', 'true'); phoneMsg.textContent = msg; }
      else phone.removeAttribute('aria-invalid');
    }
    function validate() {
      var v = phone.value.trim();
      if (!v) return 'Vui lòng nhập số điện thoại.';
      if (!isValidPhone(v)) return 'Số điện thoại chưa đúng định dạng, ví dụ +1 (555) 123-4567.';
      return '';
    }
    function showToast() {
      if (!toast) return;
      toast.hidden = false;
      var btn = toast.querySelector('.toast__close');
      if (btn) btn.focus();
      clearTimeout(toastTimer);
      toastTimer = setTimeout(hideToast, 3500);
    }
    function hideToast() { if (toast) toast.hidden = true; }

    if (toast) {
      toast.addEventListener('click', function (e) {
        if (e.target === toast || e.target.closest('.toast__close')) hideToast();
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideToast(); });
    }

    form.addEventListener('focusin', function () {
      if (started) return;
      started = true;
      if (track()) track().formStart();
    });

    phone.addEventListener('input', function () {
      phone.value = formatUSPhone(phone.value);
      if (submitted) setError(validate()); // chi bao loi sau khi da bam Dang ky
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      submitted = true;
      phone.value = formatUSPhone(phone.value);
      var err = validate();
      setError(err);
      if (err) { phone.focus(); return; }
      if (field('company').value) return;
      if (!endpoint) { console.warn('[lead-form] data-endpoint is missing'); return; }

      var url = new URL(window.location.href);
      url.hash = '';
      var payload = Object.assign({
        name: field('name').value.trim(),
        phone: phone.value.trim(),
        email: field('email').value.trim(),
        note: '',
        offer: offer,
        page_url: url.href,
        page_path: window.location.pathname,
        page_title: document.title,
        referrer: document.referrer || '',
        user_agent: navigator.userAgent || ''
      }, attribution);

      submitBtn.disabled = true;
      fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      })
        .then(function () {
          if (track()) track().lead({ utm_source: attribution.utm_source || '', utm_campaign: attribution.utm_campaign || '' });
          form.reset();
          submitted = false;
          setError('');
          showToast();
        })
        .catch(function (err) {
          console.error('[lead-form]', err);
          setError('Không gửi được, vui lòng thử lại hoặc gọi +1 (678) 884-8888.');
        })
        .finally(function () { submitBtn.disabled = false; });
    });
  }

  function init() {
    initPromoBar();
    initTabs();
    initCountdown();
    initLeadForm();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
