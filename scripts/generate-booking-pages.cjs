#!/usr/bin/env node
/**
 * generate-booking-pages.cjs — writes public/book/<slug>/index.html for every artist in
 * api/_lib/bookingArtists.cjs.
 *
 * Each page is a copy of the site's own Book an Artist page (public/pages/book-an-artist.html),
 * so header, form, footer and styling are identical. Only the head (title, description,
 * share tags, structured data) and the heading change; public/js/tsc-book-artist.js then adds
 * the "Book <artist> for" panel, FAQs and other artists from the embedded config.
 *
 *   node scripts/generate-booking-pages.cjs
 */
const fs = require('fs');
const path = require('path');
const artists = require('../api/_lib/bookingArtists.cjs');

const ORIGIN = 'https://theshakticollective.in';
const CONTACT = 'artist@theshakticollective.in';
const root = path.join(__dirname, '..', 'public');
const template = fs.readFileSync(path.join(root, 'pages', 'book-an-artist.html'), 'utf8');

const esc = (value) => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonInHtml = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

function faqs(artist) {
  return [
    {
      q: 'How do I send a booking request?',
      a: `Fill in the form on this page with your event details. The Shakti Collective's artist team will get back to you about ${artist.name}'s availability. Prefer email? Write to ${CONTACT}.`,
    },
    { q: `What kind of events can ${artist.name} perform at?`, a: `${artist.formats.join(', ')}.` },
    { q: `Who manages bookings for ${artist.name}?`, a: `The Shakti Collective manages bookings and collaborations for ${artist.name}.` },
    {
      q: 'What details should I include in a booking request?',
      a: 'Your event date, city and venue, the type of event, whether it is ticketed, the expected audience size and, if you have one, a budget range. The more detail you share, the faster we can confirm.',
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
        image: `${ORIGIN}${artist.shareImage || artist.image}`,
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

function replaceOnce(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`generate-booking-pages: could not find ${label} in book-an-artist.html`);
  return html.replace(pattern, replacement);
}

function page(artist) {
  const url = `${ORIGIN}/book/${artist.slug}`;
  const title = `${artist.pageTitle} | The Shakti Collective`;
  const shareImage = `${ORIGIN}${artist.shareImage || artist.image}`;
  const config = {
    name: artist.name,
    artist: artist.taskmasterName,
    slug: artist.slug,
    profileUrl: artist.profileUrl,
    image: artist.image,
    imageAlt: artist.imageAlt,
    formats: artist.formats,
    liveNote: artist.liveNote,
    highlights: artist.highlights,
    faqs: faqs(artist),
    others: artists.filter((a) => a.slug !== artist.slug).map((o) => ({ name: o.name, slug: o.slug, role: o.role, image: o.thumb || o.image })),
  };

  let html = template;
  html = replaceOnce(html, /<html\b([^>]*)>/i, (m, attrs) => `<html${attrs} data-tsc-booking-artist="${esc(artist.taskmasterName)}" data-tsc-booking-slug="${artist.slug}">`, '<html>');
  html = replaceOnce(html, /<title>[^<]*<\/title>/i, `<title>${esc(title)}</title>`, '<title>');
  html = replaceOnce(html, /<meta name="description" content="[^"]*">/i, `<meta name="description" content="${esc(artist.metaDescription)}">`, 'meta description');
  html = html.replace(/<link rel="canonical" href="[^"]*">/gi, `<link rel="canonical" href="${url}">`);
  html = html.replace(/<meta property="og:title" content="[^"]*">/gi, `<meta property="og:title" content="${esc(artist.pageTitle)}">`);
  html = html.replace(/<meta name="twitter:title" content="[^"]*">/gi, `<meta name="twitter:title" content="${esc(artist.pageTitle)}">`);
  html = html.replace(/<meta property="og:description" content="[^"]*">/gi, `<meta property="og:description" content="${esc(artist.metaDescription)}">`);
  html = html.replace(/<meta name="twitter:description" content="[^"]*">/gi, `<meta name="twitter:description" content="${esc(artist.metaDescription)}">`);
  html = html.replace(/<meta property="og:url" content="[^"]*">/gi, `<meta property="og:url" content="${url}">`);
  html = html.replace(/<meta property="og:image" content="[^"]*">/gi, `<meta property="og:image" content="${shareImage}">`);
  html = html.replace(/<meta property="og:image:alt" content="[^"]*">/gi, `<meta property="og:image:alt" content="${esc(artist.pageTitle)}">`);
  html = html.replace(/<meta name="twitter:image" content="[^"]*">/gi, `<meta name="twitter:image" content="${shareImage}">`);
  // Structured data: this page's own (replaces the generic block the SEO step added).
  html = html.replace(/<!--tsc-seo-jsonld:start-->[\s\S]*?<!--tsc-seo-jsonld:end-->/gi, '');
  // Visible heading.
  html = replaceOnce(html, />\s*Book an Artist\s*</, `>Book ${esc(artist.name)}<`, 'the "Book an Artist" heading');
  const head = [
    `<script type="application/ld+json">${jsonInHtml(structuredData(artist, url))}</script>`,
    `<script type="application/json" id="tsc-booking-config">${jsonInHtml(config)}</script>`,
    '<link rel="stylesheet" href="/css/tsc-book-artist.css?v=2">',
    '<script defer src="/js/tsc-book-artist.js?v=1"></script>',
  ].join('\n');
  html = replaceOnce(html, /<\/head>/i, `${head}\n</head>`, '</head>');
  return html;
}

for (const artist of artists) {
  const dir = path.join(root, 'book', artist.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(artist), 'utf8');
}
console.log(`Booking pages: wrote ${artists.length} page(s) to public/book/ from the Book an Artist page.`);
