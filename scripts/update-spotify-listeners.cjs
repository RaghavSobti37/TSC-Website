#!/usr/bin/env node
// Keeps Sadhu Tiwari's "4.5M+ monthly Spotify listeners" figure current.
// Spotify's Web API has no monthly-listener count, so this reads the figure Spotify
// already rounds for its public artist page ("Artist · 4.5M monthly listeners.") and
// writes it, with a "+", everywhere the site shows it. Files change only when the
// rounded figure does. Run by .github/workflows/spotify-listeners.yml every other day;
// run it by hand with `node scripts/update-spotify-listeners.cjs` (add --dry-run to only print).
'use strict';

const fs = require('fs');
const path = require('path');

const ARTIST_URL = 'https://open.spotify.com/artist/3O1k8nK9y1xTzGpKnLyLEi';
const ROOT = path.resolve(__dirname, '..');
const FILES = [
  'public/pages/sadhu-tiwari.html',
  'public/links/sadhu-tiwari.html',
  'public/book/sadhu-tiwari/index.html',
  'public/site/artists/roster/sadhu-tiwari/content.md',
  'api/_lib/bookingArtists.cjs',
];
// Wix data bundles for the /sadhu-tiwari page (hydration re-renders text from these).
const BUNDLE_DIR = 'public/assets/mirror/siteassets.parastorage.com/pages/pages/thunderbolt';
const BUNDLE_PAGE_ID = '5ad7b1a0c0de4e3a9b1e5ad7b1a0c0de';

// "4.4M+" followed by "Monthly Spotify Listeners", "</strong>monthly Spotify listeners"
// or " monthly listeners on Spotify".
const FIGURE = /\b\d+(?:\.\d+)?[KMB]\+(?=(?:<\/strong>|\s)monthly (?:spotify listeners|listeners on spotify))/gi;

async function readListeners() {
  const res = await fetch(ARTIST_URL, {
    headers: { 'User-Agent': 'tsc-website-stats/1.0', 'Accept-Language': 'en' },
  });
  if (!res.ok) throw new Error(`Spotify answered ${res.status}`);
  const html = await res.text();
  const m = html.match(/(\d+(?:\.\d+)?)\s*([KMB])\s+monthly listeners/i);
  if (!m) throw new Error('No "monthly listeners" figure on the Spotify page');
  return `${m[1]}${m[2].toUpperCase()}+`;
}

function targets() {
  const list = FILES.map((f) => path.join(ROOT, f));
  const dir = path.join(ROOT, BUNDLE_DIR);
  if (fs.existsSync(dir)) {
    fs.readdirSync(dir)
      .filter((f) => f.includes(BUNDLE_PAGE_ID))
      .forEach((f) => list.push(path.join(dir, f)));
  }
  return list.filter((f) => {
    if (fs.existsSync(f)) return true;
    console.warn(`skip (missing): ${path.relative(ROOT, f)}`);
    return false;
  });
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const figure = await readListeners();
  console.log(`Spotify monthly listeners: ${figure}`);
  let changed = 0;
  let seen = 0;
  for (const file of targets()) {
    const text = fs.readFileSync(file, 'utf8');
    const found = text.match(FIGURE) || [];
    seen += found.length;
    const next = text.replace(FIGURE, figure);
    if (next === text) continue;
    changed += 1;
    console.log(`${dryRun ? 'would update' : 'updated'} ${path.relative(ROOT, file)} (${found.join(', ')} -> ${figure})`);
    if (!dryRun) fs.writeFileSync(file, next);
  }
  if (!seen) throw new Error('No listener figures found in the site files; has the copy changed?');
  console.log(changed ? `${changed} file(s) ${dryRun ? 'would change' : 'changed'}.` : 'Already up to date.');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
