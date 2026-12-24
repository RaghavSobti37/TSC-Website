const {
  forwardToTaskmaster,
  resolveWebhookUrl,
  readJsonBody,
  sendJson,
  rateLimited,
  normalizeIndiaPhone,
  isValidEmail,
  isValidPhone,
  trim,
} = require('./_lib/taskmaster.cjs');
const bookings = require('./_lib/bookingsDb.cjs');
const bookingAlert = require('./_lib/bookingAlert.cjs');
const bookingArtists = require('./_lib/bookingArtists.cjs');

// Artist booking requests: from /book/<slug> pages and the general /book-an-artist form.
// Order: save our own copy, then send to Taskmaster and email the team in parallel.
// The visitor gets a success as long as the request was saved or Taskmaster took it.

function resolveArtist(body) {
  const slug = trim(body.artistSlug).toLowerCase();
  const name = trim(body.artist || body.artistTalent);
  const bySlug = slug && bookingArtists.find((a) => a.slug === slug);
  if (bySlug) return { name: bySlug.taskmasterName, slug: bySlug.slug };
  const key = name.toLowerCase();
  const byName = key && bookingArtists.find((a) => a.name.toLowerCase() === key || a.taskmasterName.toLowerCase() === key);
  if (byName) return { name: byName.taskmasterName, slug: byName.slug };
  return { name, slug: '' };
}

const joinParts = (...parts) => parts.map(trim).filter(Boolean).join(' · ');

module.exports = async function query(req, res) {
  if (req.method === 'OPTIONS') return sendJson(res, 204, {});
  if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
  if (rateLimited(req, 'query')) {
    return sendJson(res, 429, { success: false, error: 'Too many requests. Please try again in a few minutes.' });
  }

  try {
    const body = typeof req.body === 'object' && req.body ? req.body : await readJsonBody(req);
    if (!body || Object.keys(body).length === 0) {
      return sendJson(res, 400, { success: false, error: 'Empty request body' });
    }

    const name = trim(body.name).slice(0, 120);
    const email = trim(body.email).toLowerCase().slice(0, 254);
    const phone = normalizeIndiaPhone(body.phone || body.mobile);
    if (!name) return sendJson(res, 400, { success: false, error: 'Name is required' });
    if (!isValidEmail(email)) return sendJson(res, 400, { success: false, error: 'Valid email is required' });
    if (!isValidPhone(phone)) return sendJson(res, 400, { success: false, error: 'Valid phone is required' });

    const artist = resolveArtist(body);
    const organization = trim(body.company || body.organization).slice(0, 200);
    const eventType = trim(body.eventType || body.collabType || body.collaborationType).slice(0, 120);
    const eventDate = trim(body.eventDate).slice(0, 40);
    const city = trim(body.city).slice(0, 200);
    const audience = trim(body.audience || body.scale || body.scaleReach).slice(0, 120);
    const budget = trim(body.budget).slice(0, 120);
    const ticketing = trim(body.ticketing).slice(0, 40);
    const message = trim(body.message || body.additionalVision || body.vision).slice(0, 4000);
    const whenWhere = trim(body.locationTime || body.whenWhere) || joinParts(eventDate, city);
    const vision = joinParts(message, ticketing && `Ticketing: ${ticketing}`, budget && `Budget: ${budget}`);

    const booking = {
      artist: artist.name || 'Not specified',
      artistSlug: artist.slug,
      name,
      email,
      phone,
      organization,
      eventType,
      ticketing,
      eventDate,
      city: city || whenWhere,
      audience,
      budget,
      message: message || trim(body.nature || body.projectNature),
      sourcePage: trim(body.sourcePage).slice(0, 200) || '/book-an-artist',
    };

    let bookingId = null;
    if (bookings.isConfigured()) {
      try {
        bookingId = await bookings.create(booking);
      } catch (err) {
        console.error('[query] could not save booking', err.message || err);
      }
    }

    const secret = (process.env.ARTIST_ENQUIRY_WEBHOOK_SECRET || '').trim();
    const payload = {
      source: 'tsc-website',
      sourceSite: 'tsc-website',
      name,
      email,
      phone,
      artist: artist.name,
      organization,
      company: organization,
      collaborationType: eventType,
      engagementType: eventType,
      nature: trim(body.nature || body.projectNature),
      projectNature: trim(body.nature || body.projectNature),
      whenWhere,
      whenAndWhere: whenWhere,
      scaleReach: audience,
      scale: audience,
      logistics: trim(body.logisticsSupport || body.logistics),
      logisticsSupport: trim(body.logisticsSupport || body.logistics),
      vision,
      extraVision: vision,
      details: vision,
    };

    const [tmResult, alertResult] = await Promise.all([
      secret
        ? forwardToTaskmaster({
          url: resolveWebhookUrl('TASKMASTER_ARTIST_ENQUIRY_WEBHOOK_URL', '/api/webhooks/artist-enquiry'),
          secret,
          payload,
        }).catch((err) => ({ ok: false, status: 0, body: { error: err.message } }))
        : Promise.resolve({ ok: false, status: 0, body: { error: 'ARTIST_ENQUIRY_WEBHOOK_SECRET is not set' } }),
      bookingAlert.send(booking).catch((err) => ({ ok: false, error: err.message })),
    ]);
    const tm = tmResult.body || {};

    if (bookingId) {
      await bookings.update(bookingId, {
        taskmaster: { ok: Boolean(tmResult.ok), status: tmResult.status || 0, taskId: tm.taskId || null, error: tmResult.ok ? null : String(tm.error || tm.details || '').slice(0, 300) },
        emailAlert: alertResult,
      }).catch((err) => console.error('[query] could not update booking', err.message || err));
    }
    if (!tmResult.ok) console.warn('[query] Taskmaster did not accept the enquiry', tmResult.status, tm.error || '');

    if (!tmResult.ok && !bookingId) {
      const status = tmResult.status >= 400 && tmResult.status < 600 ? tmResult.status : 502;
      return sendJson(res, status, { success: false, error: tm.error || tm.details || `CRM sync failed (${tmResult.status})` });
    }

    return sendJson(res, 200, {
      success: true,
      message: (tmResult.ok && tm.message) || 'Enquiry submitted — our team will follow up soon',
      taskId: tm.taskId,
      leadId: tm.leadId,
    });
  } catch (err) {
    console.error('[query]', err.message || err);
    return sendJson(res, 500, { success: false, error: 'We could not save your enquiry. Please try again.' });
  }
};
