// Page animation bootstrap extracted for yugm.
window.__pageRevealPromise && window.__pageRevealPromise.then(function() {
        requestAnimationFrame(function() {
            try {
                var stored = sessionStorage.getItem('wix-motion-played-animations');
                if (stored) {
                    var played = JSON.parse(stored);
                    for (var compId in played) {
                        if (played[compId]) {
                            var el = document.getElementById(compId);
                            if (el) {
                                el.dataset.motionEnter = 'done';
                            }
                        }
                    }
                }
            } catch (e) {}
        });
    });// Sadhu Tiwari media on the YUGM layout: Wix keeps re-applying the template's
// photos, so set Sadhu's images (and labels) on every pass and guard against reverts.
(function () {
  var Y = 'https://i.ytimg.com/vi/';
  var IMAGES = {
    'img-comp-mqhqa6y01': ['/assets/pages/sadhu-tiwari/hero-portrait.webp', '50% 28%'],
    'comp-mqji4hyt_img': [Y + 'fOQ_4x9Gmok/maxresdefault.jpg', '50% 40%'],
    'img-comp-mqhqa7052': [Y + 'Q4SQb0iSVas/maxresdefault.jpg', '70% 40%'],
    'img-comp-mqhqa707': [Y + 'xpUh21LdPuI/maxresdefault.jpg', '50% 50%'],
    'img-comp-mqhqa70z5': ['/assets/pages/sadhu-tiwari/share.jpg', '50% 40%'],
    'img-comp-mqjlrudj': [Y + 'hzZemQVdTJw/maxresdefault.jpg', '50% 50%'],
    'img-comp-mqjjks9s': [Y + 'xpUh21LdPuI/maxresdefault.jpg', '50% 50%'],
    'img-comp-mqjimmpk': [Y + 'Q4SQb0iSVas/maxresdefault.jpg', '70% 40%'],
    'img-comp-mqhqa73t2__item1': [Y + 'rjfxLq3OQ0w/maxresdefault.jpg', '50% 50%'],
    'img-comp-mqhqa73t2__item-j9ples3e': [Y + 'xpUh21LdPuI/maxresdefault.jpg', '50% 50%'],
    'img-comp-mqhqa73t2__item-j9plerjk': ['/assets/pages/sadhu-tiwari/stage-live.webp', '50% 30%'],
    'img-comp-mqi6gg5o2__item1': [Y + 'irbvn45c7wU/maxresdefault.jpg', '50% 50%'],
    'img-comp-mqi6gg5o2__item-j9ples3e': [Y + 'hzZemQVdTJw/maxresdefault.jpg', '50% 50%'],
    'img-comp-mqi6gg5o2__item-j9plerjk': ['https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/a2/02/eb/a202eb0e-9f54-ae1f-ff42-52e2221e25bd/840214416545.png/600x600bb.jpg', '50% 50%']
  };
  var VIDEO_BOX = 'comp-mqji4hyt';
  // Shown whole (object-fit: contain in /css/pages/sadhu-tiwari.css) over a blurred copy of the same photo.
  var WHOLE = ['img-comp-mqjjks9s', 'img-comp-mqjimmpk', 'img-comp-mqhqa7052', 'img-comp-mqhqa707', 'img-comp-mqhqa70z5', 'img-comp-mqjlrudj'];

  function applyImages() {
    Object.keys(IMAGES).forEach(function (id) {
      var host = document.getElementById(id);
      var img = host && (host.tagName === 'IMG' ? host : host.querySelector('img'));
      if (!img) return;
      var want = IMAGES[id];
      if (img.getAttribute('src') !== want[0]) img.setAttribute('src', want[0]);
      if (img.hasAttribute('srcset')) img.removeAttribute('srcset');
      img.style.objectPosition = want[1];
      img.alt = 'Sadhu Tiwari';
      if (!img.__tscSadhuGuard && window.MutationObserver) {
        img.__tscSadhuGuard = true;
        new MutationObserver(function () {
          if (img.getAttribute('src') !== want[0]) img.setAttribute('src', want[0]);
          if (img.hasAttribute('srcset')) img.removeAttribute('srcset');
        }).observe(img, { attributes: true, attributeFilter: ['src', 'srcset'] });
      }
    });
  }

  // The template's video slot (next to "Who Is Sadhu Tiwari?") shows a photo instead.
  var VIDEO_PHOTO = '/assets/pages/sadhu-tiwari/stage-live.webp';
  function applyVideo() {
    var box = document.getElementById(VIDEO_BOX);
    if (!box || box.querySelector('img[data-tsc-sadhu]')) return;
    var img = document.createElement('img');
    img.setAttribute('data-tsc-sadhu', '1');
    img.src = VIDEO_PHOTO;
    img.alt = 'Sadhu Tiwari singing on stage';
    img.loading = 'lazy';
    img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:52% 30%;z-index:5;border-radius:inherit;display:block;';
    box.style.position = 'relative';
    box.appendChild(img);
    var video = box.querySelector('video');
    if (video) { try { video.pause(); } catch (e) {} video.removeAttribute('autoplay'); video.removeAttribute('src'); }
    // The player's controls sit under the photo; keep them out of the tab order too.
    box.querySelectorAll('button, a, [tabindex]').forEach(function (n) { n.setAttribute('tabindex', '-1'); n.setAttribute('aria-hidden', 'true'); });
  }

  // The Apple Music button reuses YUGM's Facebook slot; show a music icon instead.
  var NOTE_PATH = 'M19 3v12.5a3 3 0 1 1-2-2.8V8.2l-8 1.8v7.5a3 3 0 1 1-2-2.8V6l12-3Z';
  function applyBackdrops() {
    WHOLE.forEach(function (id) {
      var host = document.getElementById(id);
      var img = host && host.querySelector('img:not([data-tsc-backdrop])');
      if (!img) return;
      var back = host.querySelector('img[data-tsc-backdrop]');
      if (!back) {
        back = document.createElement('img');
        back.setAttribute('data-tsc-backdrop', '1');
        back.setAttribute('aria-hidden', 'true');
        back.alt = '';
        back.loading = 'lazy';
        host.insertBefore(back, host.firstChild);
      }
      var src = img.getAttribute('src');
      if (src && back.getAttribute('src') !== src) back.setAttribute('src', src);
    });
  }

  // The Artist cards (desktop): centre the whole photo in the space above the title panel.
  var CARD_FIT = [['img-comp-mqjimmpk', 'comp-mqjigv265'], ['img-comp-mqjjks9s', 'comp-mqjigv3q']];
  function fitCards() {
    var desktop = window.matchMedia('(min-width: 1025px)').matches;
    CARD_FIT.forEach(function (pair) {
      var host = document.getElementById(pair[0]);
      var panel = document.getElementById(pair[1]);
      var img = host && host.querySelector('img:not([data-tsc-backdrop])');
      if (!img) return;
      if (!desktop || !panel || !img.naturalWidth) { img.style.removeProperty('object-position'); return; }
      var hr = host.getBoundingClientRect();
      var room = panel.getBoundingClientRect().top - hr.top;
      var shown = hr.width * img.naturalHeight / img.naturalWidth;
      var top = Math.max(0, Math.min(hr.height - shown, (room - shown) / 2));
      img.style.setProperty('object-position', '50% ' + Math.round(top) + 'px', 'important');
    });
  }
  window.addEventListener('resize', fitCards);

  // Hero portrait hover: an untinted copy of the photo sits over the soft-light one; hovering the
  // photo fades the copy in and the spiral pattern down (styles in /css/pages/sadhu-tiwari.css, section 5).
  function applyHeroHover() {
    var section = document.getElementById('comp-mqhqa6xg');
    var host = document.getElementById('comp-mqhqa6y01');
    var img = host && host.querySelector('picture > img:not(.tsc-hero-true)');
    if (!section || !img) return;
    var copy = host.querySelector('img.tsc-hero-true');
    if (!copy) {
      copy = document.createElement('img');
      copy.className = 'tsc-hero-true';
      copy.alt = '';
      copy.setAttribute('aria-hidden', 'true');
      copy.decoding = 'async';
      img.parentNode.insertBefore(copy, img.nextSibling);
    }
    var src = img.getAttribute('src');
    if (src && copy.getAttribute('src') !== src) copy.setAttribute('src', src);
    copy.style.objectFit = img.style.objectFit || 'cover';
    copy.style.objectPosition = img.style.objectPosition;
    if (!host.__tscHeroHover) {
      host.__tscHeroHover = true;
      host.addEventListener('mouseenter', function () { section.classList.add('tsc-hero-hover'); });
      host.addEventListener('mouseleave', function () { section.classList.remove('tsc-hero-hover'); });
    }
  }

  // Upcoming events (list lives in /js/sadhu-events.js, shared with the link tree).
  function applyEvents() {
    var data = window.TSC_SADHU_EVENTS;
    if (!data || document.getElementById('tsc-sadhu-events')) return;
    var main = document.querySelector('main');
    var before = document.getElementById('comp-mqhqa72r');
    if (!main || !before) return;
    var upcoming = data.upcoming();
    if (!upcoming.length) return;
    var items = upcoming.map(function (e) {
      return '<li class="tsc-sadhu-events__item">' +
        '<figure class="tsc-sadhu-events__photo"><img src="' + e.photo + '" alt="' + e.photoAlt + '" loading="lazy" width="800" height="450">' +
        '<figcaption><a href="' + e.creditUrl + '" target="_blank" rel="noopener">' + e.credit + '</a></figcaption></figure>' +
        '<div class="tsc-sadhu-events__body">' +
        '<time class="tsc-sadhu-events__date" datetime="' + e.date + '">' +
        '<span class="tsc-sadhu-events__day">' + e.day + '</span>' +
        '<span class="tsc-sadhu-events__month">' + e.monthYear + '</span></time>' +
        '<div><p class="tsc-sadhu-events__city">' + e.city + '</p>' +
        '<p class="tsc-sadhu-events__when">' + e.long + '</p></div></div>' +
        data.ticketHtml(e, 'tsc-sadhu-events__tickets') + '</li>';
    }).join('');
    var section = document.createElement('section');
    section.id = 'tsc-sadhu-events';
    section.className = 'tsc-sadhu-events';
    section.setAttribute('aria-labelledby', 'tsc-sadhu-events-title');
    section.innerHTML = '<div class="tsc-sadhu-events__inner">' +
      '<h2 id="tsc-sadhu-events-title">Upcoming Events</h2>' +
      '<p class="tsc-sadhu-events__intro">Catch Sadhu Tiwari live on stage.</p>' +
      '<ul class="tsc-sadhu-events__list">' + items + '</ul>' +
      '<div class="tsc-sadhu-events__cta"><a href="/book/sadhu-tiwari">Book Sadhu Tiwari for your event</a></div>' +
      '</div>';
    main.insertBefore(section, before);
  }

  // "Explore Music" in the hero points at #discography; give the section that anchor.
  function applyAnchor() {
    var disco = document.getElementById('comp-mqhqa72r');
    if (!disco || document.getElementById('discography')) return;
    var mark = document.createElement('span');
    mark.id = 'discography';
    mark.className = 'tsc-sadhu-anchor';
    disco.insertBefore(mark, disco.firstChild);
  }
  function scrollToDiscography(ev) {
    var a = ev.target.closest && ev.target.closest('a[href$="#discography"]');
    var target = document.getElementById('discography');
    if (!a || !target) return;
    ev.preventDefault();
    target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', '#discography');
  }
  document.addEventListener('click', scrollToDiscography, true);

  // Last thing on the page: a button to Sadhu's link tree.
  function applyLinkTree() {
    var main = document.querySelector('main');
    if (!main || document.getElementById('tsc-sadhu-linktree')) return;
    var section = document.createElement('section');
    section.id = 'tsc-sadhu-linktree';
    section.className = 'tsc-sadhu-linktree';
    section.setAttribute('aria-label', 'All of Sadhu Tiwari’s links');
    section.innerHTML = '<a href="/links/sadhu-tiwari">Open Sadhu’s link tree<span aria-hidden="true"> →</span></a>';
    main.appendChild(section);
  }

  function applyIcons() {
    ['comp-mqhqa75r'].forEach(function (id) {
      var host = document.getElementById(id);
      var svg = host && host.querySelector('svg');
      if (!svg || svg.getAttribute('data-tsc-note') === '1') return;
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('data-tsc-note', '1');
      // Match the colour of the template's other button icons.
      var ref = document.querySelector('#comp-mqhqa75j svg path, #comp-mqhqa75v svg path');
      var fill = ref ? window.getComputedStyle(ref).fill : '#FFECD1';
      svg.innerHTML = '<path fill="' + fill + '" d="' + NOTE_PATH + '"></path>';
    });
  }

  function apply() { applyImages(); applyHeroHover(); applyBackdrops(); fitCards(); applyVideo(); applyIcons(); applyEvents(); applyAnchor(); applyLinkTree(); }
  function boot() {
    apply();
    [100, 400, 1000, 2500, 5000, 8000].forEach(function (d) { setTimeout(apply, d); });
    document.addEventListener('scroll', function () { apply(); }, { passive: true, capture: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
