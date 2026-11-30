#!/usr/bin/env node
/**
 * generate-booking-pages.cjs — writes public/book/<slug>/index.html for every artist in
 * api/_lib/bookingArtists.cjs. Each page is plain HTML (no Wix runtime) with its own title,
 * description, structured data and a booking form that posts to /api/query.
 *
 *   node scripts/generate-booking-pages.cjs
 */
const fs = require('fs');
const path = require('path');
const artists = require('../api/_lib/bookingArtists.cjs');

const ORIGIN = 'https://theshakticollective.in';
const CONTACT = 'artist@theshakticollective.in';
const outRoot = path.join(__dirname, '..', 'public', 'book');

const esc = (value) => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonLd = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

function faqs(artist) {
  const verb = artist.kind === 'MusicGroup' ? 'perform' : 'perform';
  return [
    {
      q: `How do I book ${artist.name}?`,
      a: `Send a booking request with the form on this page, or email ${CONTACT}. The Shakti Collective's artist team replies with availability and the next steps.`,
    },
    {
      q: `What kind of events can ${artist.name} ${verb} at?`,
      a: `${artist.formats.join(', ')}.`,
    },
    {
      q: `Who manages bookings for ${artist.name}?`,
      a: `The Shakti Collective manages bookings and collaborations for ${artist.name}.`,
    },
    {
      q: 'What details should I include in a booking request?',
      a: 'Your event date, city and venue, the type of event, the expected audience size and, if you have one, a budget range. The more detail you share, the faster we can confirm.',
    },
  ];
}

function structuredData(artist, url) {
  const artistId = `${ORIGIN}${artist.profileUrl}#artist`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': artist.kind,
        '@id': artistId,
        name: artist.name,
        url: `${ORIGIN}${artist.profileUrl}`,
        image: `${ORIGIN}${artist.image}`,
        description: artist.intro,
        genre: artist.genres,
        sameAs: artist.sameAs,
      },
      {
        '@type': 'Service',
        '@id': `${url}#booking`,
        name: `Book ${artist.name}`,
        serviceType: 'Live music performance booking',
        description: artist.metaDescription,
        areaServed: { '@type': 'Country', name: 'India' },
        provider: { '@type': 'Organization', name: 'The Shakti Collective', url: ORIGIN, email: CONTACT },
        about: { '@id': artistId },
        url,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Artists', item: `${ORIGIN}/artists` },
          { '@type': 'ListItem', position: 3, name: artist.name, item: `${ORIGIN}${artist.profileUrl}` },
          { '@type': 'ListItem', position: 4, name: `Book ${artist.name}`, item: url },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs(artist).map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
    ],
  };
}

function page(artist) {
  const url = `${ORIGIN}/book/${artist.slug}`;
  const title = `${artist.pageTitle} | The Shakti Collective`;
  const others = artists.filter((a) => a.slug !== artist.slug);
  const formatOptions = artist.formats.map((f) => `<option>${esc(f)}</option>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(artist.metaDescription)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="The Shakti Collective">
  <meta property="og:title" content="${esc(artist.pageTitle)}">
  <meta property="og:description" content="${esc(artist.metaDescription)}">
  <meta property="og:image" content="${ORIGIN}${artist.image}">
  <meta property="og:url" content="${url}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#083D3A">
  <link rel="icon" href="/assets/brand/tsc-favicon-32.png" type="image/png" sizes="32x32">
  <link rel="apple-touch-icon" href="/assets/brand/tsc-apple-touch-icon.png" sizes="180x180">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Signika:wght@400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/booking.css?v=1">
  <link rel="preload" as="image" href="${artist.image}">
  <script type="application/ld+json">${jsonLd(structuredData(artist, url))}</script>
  <script src="/js/booking.js?v=1" defer></script>
</head>
<body>
  <a class="skip" href="#request">Skip to the booking form</a>
  <header class="bar">
    <div class="wrap bar__inner">
      <a class="brand" href="/" aria-label="The Shakti Collective home"><img src="/assets/brand/tsc-logo-trim-nav.png" alt="The Shakti Collective" height="40"></a>
      <nav aria-label="Main">
        <a href="/artists">Artists</a>
        <a href="${artist.profileUrl}">About ${esc(artist.name)}</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="hero">
      <div class="wrap hero__grid">
        <div class="hero__copy">
          <p class="crumbs"><a href="/artists">Artists</a> / <a href="${artist.profileUrl}">${esc(artist.name)}</a></p>
          <h1>Book ${esc(artist.name)}</h1>
          <p class="role">${esc(artist.role)}</p>
          <p class="lede">${esc(artist.intro)}</p>
          <ul class="highlights">
            ${artist.highlights.map((h) => `<li>${esc(h)}</li>`).join('\n            ')}
          </ul>
          <div class="actions">
            <a class="btn btn--primary" href="#request">Send a booking request</a>
            <a class="btn btn--ghost" href="${artist.profileUrl}">See the artist page</a>
          </div>
        </div>
        <figure class="hero__media">
          <img src="${artist.image}" alt="${esc(artist.imageAlt)}" width="880" height="720" fetchpriority="high">
        </figure>
      </div>
    </section>

    <section class="band" aria-labelledby="formats-title">
      <div class="wrap">
        <h2 id="formats-title">Book ${esc(artist.name)} for</h2>
        <ul class="formats">
          ${artist.formats.map((f) => `<li>${esc(f)}</li>`).join('\n          ')}
        </ul>
        <p class="note">${esc(artist.liveNote)}</p>
      </div>
    </section>

    <section class="request" id="request" aria-labelledby="request-title">
      <div class="wrap request__grid">
        <div class="request__intro">
          <h2 id="request-title">Send a booking request</h2>
          <p>Tell us about your event and The Shakti Collective's artist team will get back to you about ${esc(artist.name)}'s availability.</p>
          <p>Prefer email? Write to <a href="mailto:${CONTACT}?subject=${encodeURIComponent('Booking: ' + artist.name)}">${CONTACT}</a>.</p>
        </div>
        <form class="form" id="booking-form" data-artist="${esc(artist.taskmasterName)}" data-artist-slug="${artist.slug}" novalidate>
          <div class="field"><label for="f-name">Your name <span aria-hidden="true">*</span></label><input id="f-name" name="name" autocomplete="name" required></div>
          <div class="field"><label for="f-org">Organisation or company</label><input id="f-org" name="organization" autocomplete="organization"></div>
          <div class="field"><label for="f-email">Email <span aria-hidden="true">*</span></label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
          <div class="field"><label for="f-phone">Phone <span aria-hidden="true">*</span></label><input id="f-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required></div>
          <div class="field"><label for="f-type">Type of event <span aria-hidden="true">*</span></label><select id="f-type" name="eventType" required><option value="">Choose one</option>${formatOptions}<option>Other</option></select></div>
          <div class="field"><label for="f-date">Event date</label><input id="f-date" name="eventDate" type="date"></div>
          <div class="field"><label for="f-city">City and venue <span aria-hidden="true">*</span></label><input id="f-city" name="city" required></div>
          <div class="field"><label for="f-audience">Expected audience</label><select id="f-audience" name="audience"><option value="">Choose one</option><option>Under 200</option><option>200 to 1,000</option><option>1,000 to 5,000</option><option>More than 5,000</option></select></div>
          <div class="field field--full"><label for="f-budget">Budget range</label><input id="f-budget" name="budget" placeholder="Optional"></div>
          <div class="field field--full"><label for="f-msg">Anything else we should know?</label><textarea id="f-msg" name="message" rows="4"></textarea></div>
          <div class="hp" aria-hidden="true"><label for="f-web">Leave this empty</label><input id="f-web" name="website" tabindex="-1" autocomplete="off"></div>
          <div class="field--full form__foot">
            <button class="btn btn--primary" type="submit">Send booking request</button>
            <p class="form__status" role="status" aria-live="polite"></p>
          </div>
        </form>
      </div>
    </section>

    <section class="faq" aria-labelledby="faq-title">
      <div class="wrap">
        <h2 id="faq-title">Booking questions</h2>
        ${faqs(artist).map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n        ')}
      </div>
    </section>
${others.length ? `
    <section class="others" aria-labelledby="others-title">
      <div class="wrap">
        <h2 id="others-title">More artists you can book</h2>
        <ul>
          ${others.map((o) => `<li><a href="/book/${o.slug}"><img src="${o.image}" alt="" width="96" height="96" loading="lazy"><span><strong>${esc(o.name)}</strong>${esc(o.role)}</span></a></li>`).join('\n          ')}
        </ul>
      </div>
    </section>
` : ''}  </main>

  <footer class="foot">
    <div class="wrap foot__inner">
      <p>Bookings by <a href="/">The Shakti Collective</a></p>
      <p><a href="mailto:${CONTACT}">${CONTACT}</a> · <a href="/book-an-artist">All booking enquiries</a></p>
    </div>
  </footer>
</body>
</html>
`;
}

for (const artist of artists) {
  const dir = path.join(outRoot, artist.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(artist), 'utf8');
}
console.log(`Booking pages: wrote ${artists.length} page(s) to public/book/.`);
