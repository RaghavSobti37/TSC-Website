/**
 * Booking requests sent from the website (every artist), kept by the site itself so
 * none is lost if Taskmaster is down or does not know the artist yet.
 * Collection: <BOOKINGS_DB_NAME, default tsc_website>.bookingenquiries
 */
const { ObjectId } = require('mongodb');
const { isConfigured, getClient } = require('./mongo.cjs');

async function collection() {
  const client = await getClient();
  return client.db((process.env.BOOKINGS_DB_NAME || 'tsc_website').trim()).collection('bookingenquiries');
}

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function create(doc) {
  const col = await collection();
  const now = new Date();
  const result = await col.insertOne({ ...doc, status: 'new', createdAt: now, updatedAt: now });
  return result.insertedId;
}

async function update(id, patch) {
  if (!id) return;
  const col = await collection();
  await col.updateOne({ _id: id }, { $set: { ...patch, updatedAt: new Date() } });
}

function filterFor({ q, artist } = {}) {
  const filter = {};
  if (artist && artist !== 'all') filter.artistSlug = String(artist);
  const term = String(q || '').trim().slice(0, 100);
  if (term) {
    const rx = new RegExp(escapeRegex(term), 'i');
    filter.$or = ['name', 'email', 'phone', 'organization', 'city', 'eventType', 'message'].map((k) => ({ [k]: rx }));
  }
  return filter;
}

function present(d) {
  return {
    id: String(d._id),
    createdAt: d.createdAt,
    artist: d.artist || '',
    artistSlug: d.artistSlug || '',
    name: d.name || '',
    email: d.email || '',
    phone: d.phone || '',
    organization: d.organization || '',
    eventType: d.eventType || '',
    ticketing: d.ticketing || '',
    eventDate: d.eventDate || '',
    city: d.city || '',
    audience: d.audience || '',
    budget: d.budget || '',
    message: d.message || '',
    sourcePage: d.sourcePage || '',
    taskmasterOk: d.taskmaster ? Boolean(d.taskmaster.ok) : null,
    emailAlertOk: d.emailAlert ? Boolean(d.emailAlert.ok) : null,
  };
}

async function list({ q, artist, page = 1, pageSize = 50 } = {}) {
  const col = await collection();
  const size = Math.min(Math.max(Number(pageSize) || 50, 1), 200);
  const current = Math.max(Number(page) || 1, 1);
  const filter = filterFor({ q, artist });
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const [items, matched, total, last30, byArtist] = await Promise.all([
    col.find(filter).sort({ createdAt: -1 }).skip((current - 1) * size).limit(size).toArray(),
    col.countDocuments(filter),
    col.countDocuments({}),
    col.countDocuments({ createdAt: { $gte: since } }),
    col.aggregate([{ $group: { _id: { slug: '$artistSlug', name: '$artist' }, n: { $sum: 1 } } }, { $sort: { n: -1 } }]).toArray(),
  ]);
  return {
    items: items.map(present),
    matched,
    page: current,
    pageSize: size,
    counts: { total, last30, byArtist: byArtist.map((b) => ({ slug: b._id.slug || '', name: b._id.name || 'Unknown', count: b.n })) },
  };
}

async function exportAll({ q, artist } = {}) {
  const col = await collection();
  const docs = await col.find(filterFor({ q, artist })).sort({ createdAt: -1 }).limit(20000).toArray();
  return docs.map(present);
}

module.exports = { isConfigured, create, update, list, exportAll, ObjectId };
