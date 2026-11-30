// /book/<artist> pages (copies of the Book an Artist page, see scripts/generate-booking-pages.cjs).
// Fixes the artist on the form and adds the "Book <artist> for" panel, FAQs and other artists.
// Wix can re-render its containers, so everything is (re)applied on DOM changes.
(function () {
  'use strict';
  var node = document.getElementById('tsc-booking-config');
  if (!node) return;
  var cfg;
  try { cfg = JSON.parse(node.textContent); } catch (e) { return; }

  var DESKTOP = window.matchMedia ? window.matchMedia('(min-width: 1025px)') : { matches: true };

  function el(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  }

  function setHeading() {
    var host = document.getElementById('comp-mrxmc0za1');
    if (!host) return;
    var want = 'Book ' + cfg.name;
    if (host.textContent.replace(/\s+/g, ' ').trim() === want) return;
    var walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    var first = null;
    var t;
    while ((t = walker.nextNode())) {
      if (!t.nodeValue.trim()) continue;
      if (!first) { first = t; t.nodeValue = want; } else { t.nodeValue = ''; }
    }
  }

  // The artist is fixed on this page: pick it and hide the "Select Artist / Talent" question.
  function presetArtist() {
    var field = document.querySelector('[data-hook="form-field-select_artist_talent"]');
    if (!field) return;
    var row = field.closest('.GLWhGq');
    var wrap = row && row.parentElement;
    if (wrap && !wrap.classList.contains('tsc-artist-preset')) wrap.classList.add('tsc-artist-preset');
    var input = Array.prototype.filter.call(field.querySelectorAll('input[type="radio"]'), function (r) {
      return r.value.trim().toLowerCase() === cfg.artist.toLowerCase();
    })[0];
    if (!input || input.checked) return;
    field.querySelectorAll('input[type="radio"]').forEach(function (r) {
      r.checked = r === input;
      var w = r.closest('.siroRCe');
      if (w) {
        w.setAttribute('data-checked', r.checked ? 'true' : 'false');
        w.querySelectorAll('[data-checked]').forEach(function (inner) { inner.setAttribute('data-checked', r.checked ? 'true' : 'false'); });
      }
    });
  }

  function buildAside() {
    var aside = el('aside', 'tsc-book-aside');
    aside.setAttribute('aria-labelledby', 'tsc-book-for-title');
    if (cfg.image) {
      var img = el('img', 'tsc-book-aside__photo');
      img.src = cfg.image;
      img.alt = cfg.imageAlt || cfg.name;
      img.loading = 'eager';
      aside.appendChild(img);
    }
    var h = el('h2', 'tsc-book-aside__title', 'Book ' + cfg.name + ' for');
    h.id = 'tsc-book-for-title';
    aside.appendChild(h);
    var list = el('ul', 'tsc-book-chips');
    (cfg.formats || []).forEach(function (f) { list.appendChild(el('li', null, f)); });
    aside.appendChild(list);
    if (cfg.liveNote) aside.appendChild(el('p', 'tsc-book-aside__note', cfg.liveNote));
    if (cfg.highlights && cfg.highlights.length) {
      var hl = el('ul', 'tsc-book-highlights');
      cfg.highlights.forEach(function (x) { hl.appendChild(el('li', null, x)); });
      aside.appendChild(hl);
    }
    var more = el('a', 'tsc-book-aside__link', 'About ' + cfg.name);
    more.href = cfg.profileUrl;
    aside.appendChild(more);
    return aside;
  }

  function buildExtra() {
    var section = el('section', 'tsc-book-extra');
    section.setAttribute('aria-label', 'More about booking ' + cfg.name);
    var inner = el('div', 'tsc-book-extra__inner');
    var slot = el('div', 'tsc-book-extra__aside-slot');
    inner.appendChild(slot);

    var faqTitle = el('h2', 'tsc-book-extra__title', 'Booking questions');
    inner.appendChild(faqTitle);
    (cfg.faqs || []).forEach(function (f, i) {
      var d = el('details', 'tsc-book-faq');
      if (i === 0) d.open = true;
      d.appendChild(el('summary', null, f.q));
      d.appendChild(el('p', null, f.a));
      inner.appendChild(d);
    });

    if (cfg.others && cfg.others.length) {
      inner.appendChild(el('h2', 'tsc-book-extra__title', 'More artists you can book'));
      var ul = el('ul', 'tsc-book-others');
      cfg.others.forEach(function (o) {
        var li = el('li');
        var a = el('a');
        a.href = '/book/' + o.slug;
        var img = el('img');
        img.src = o.image;
        img.alt = '';
        img.loading = 'lazy';
        a.appendChild(img);
        var span = el('span');
        span.appendChild(el('strong', null, o.name));
        span.appendChild(el('span', null, o.role));
        a.appendChild(span);
        li.appendChild(a);
        ul.appendChild(li);
      });
      inner.appendChild(ul);
    }
    section.appendChild(inner);
    return section;
  }

  var aside = null;
  var extra = null;

  function place() {
    setHeading();
    presetArtist();
    if (!aside) aside = buildAside();
    if (!extra) extra = buildExtra();

    var footer = document.querySelector('footer.tsc-shared-footer-host');
    if (footer && extra.nextElementSibling !== footer) footer.parentNode.insertBefore(extra, footer);
    else if (!footer && !extra.isConnected) document.body.appendChild(extra);

    var formHost = document.getElementById('comp-mrxmc0z9');
    var grid = formHost && formHost.parentElement;
    if (DESKTOP.matches && grid) {
      document.documentElement.classList.add('tsc-book-has-aside');
      if (aside.parentElement !== grid) grid.appendChild(aside);
    } else {
      document.documentElement.classList.remove('tsc-book-has-aside');
      var slot = extra.querySelector('.tsc-book-extra__aside-slot');
      if (slot && aside.parentElement !== slot) slot.appendChild(aside);
    }
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(function () { queued = false; place(); });
  }

  function boot() {
    place();
    [300, 1000, 2500, 5000].forEach(function (d) { window.setTimeout(place, d); });
    if (window.MutationObserver) new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    if (DESKTOP.addEventListener) DESKTOP.addEventListener('change', place);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
