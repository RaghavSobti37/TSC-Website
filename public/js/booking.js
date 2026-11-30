// Booking form on /book/<slug>: validates, posts to /api/query and reports the result.
(function () {
  'use strict';

  // Vercel Web Analytics (page views per booking page). Production only.
  if (/(^|\.)theshakticollective\.in$/.test(location.hostname)) {
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    var va = document.createElement('script');
    va.defer = true;
    va.src = '/_vercel/insights/script.js';
    document.head.appendChild(va);
  }

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    var form = document.getElementById('booking-form');
    if (!form) return;
    var status = form.querySelector('.form__status');
    var button = form.querySelector('button[type="submit"]');
    var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function say(text, kind) {
      status.textContent = text;
      status.className = 'form__status' + (kind ? ' is-' + kind : '');
    }

    function check() {
      var firstBad = null;
      Array.prototype.forEach.call(form.querySelectorAll('[required]'), function (field) {
        var value = field.value.trim();
        var bad = !value || (field.type === 'email' && !EMAIL.test(value)) || (field.type === 'tel' && value.replace(/\D/g, '').length < 10);
        field.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad && !firstBad) firstBad = field;
      });
      return firstBad;
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (form.elements.website.value) return; // honeypot
      var bad = check();
      if (bad) {
        say('Please fill in the highlighted fields.', 'error');
        bad.focus();
        return;
      }
      var get = function (name) { return (form.elements[name] && form.elements[name].value || '').trim(); };
      var payload = {
        artist: form.getAttribute('data-artist'),
        artistSlug: form.getAttribute('data-artist-slug'),
        name: get('name'),
        organization: get('organization'),
        email: get('email'),
        phone: get('phone'),
        eventType: get('eventType'),
        eventDate: get('eventDate'),
        city: get('city'),
        audience: get('audience'),
        budget: get('budget'),
        message: get('message'),
        sourcePage: location.pathname,
      };
      button.disabled = true;
      say('Sending…');
      fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) { return { ok: res.ok, body: body }; });
      }).then(function (r) {
        if (!r.ok || !r.body.success) throw new Error(r.body.error || 'failed');
        form.reset();
        say('Thank you. Your request has reached our artist team and we will be in touch soon.', 'ok');
        if (typeof window.va === 'function') window.va('event', { name: 'booking_request', data: { artist: payload.artistSlug } });
      }).catch(function (err) {
        say((err && err.message && err.message !== 'failed' ? err.message + '. ' : '') + 'Please try again, or email artist@theshakticollective.in.', 'error');
      }).then(function () {
        button.disabled = false;
      });
    });
  });
})();
