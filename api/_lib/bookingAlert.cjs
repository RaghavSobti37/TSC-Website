/**
 * Emails the artist team about a new booking request through the Auto-Mailer
 * transactional endpoint (the same one Taskmaster uses for confirmation emails).
 *
 * Env:
 *   AUTO_MAILER_API_URL         Auto-Mailer API origin
 *   AUTO_MAILER_INTERNAL_TOKEN  bearer token for /api/transactional/send
 *   BOOKING_ALERT_EMAILS        comma-separated recipients (default artist@theshakticollective.in)
 */
const FROM = 'The Shakti Collective <helloworld@theshakticollective.in>';
const TIMEOUT_MS = 8000;

// Visitor input goes into the subject: keep it to one line so it cannot add mail headers.
const oneLine = (v, max) => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim().slice(0, max);

const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function isConfigured() {
  return Boolean((process.env.AUTO_MAILER_API_URL || '').trim() && (process.env.AUTO_MAILER_INTERNAL_TOKEN || '').trim());
}

function recipients() {
  return String(process.env.BOOKING_ALERT_EMAILS || 'artist@theshakticollective.in')
    .split(',').map((s) => s.trim()).filter(Boolean);
}

function render(b) {
  const rows = [
    ['Artist', b.artist],
    ['Name', b.name],
    ['Organisation', b.organization],
    ['Email', b.email],
    ['Phone', b.phone],
    ['Event type', b.eventType],
    ['Ticketed or non-ticketed', b.ticketing],
    ['Event date', b.eventDate],
    ['City and venue', b.city],
    ['Expected audience', b.audience],
    ['Budget', b.budget],
    ['Message', b.message],
    ['Sent from', b.sourcePage],
  ].filter(([, v]) => v);
  return `<div style="font-family:Arial,sans-serif;font-size:15px;color:#2A1A14">
<p style="margin:0 0 12px">New booking request for <strong>${esc(b.artist)}</strong> from the website.</p>
<table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="color:#6B5444;vertical-align:top;white-space:nowrap">${esc(k)}</td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>
<p style="margin:16px 0 0;color:#6B5444">All requests are listed at https://theshakticollective.in/admin (Booking requests).</p>
</div>`;
}

async function send(booking) {
  if (!isConfigured()) return { ok: false, skipped: true, reason: 'not configured' };
  const base = process.env.AUTO_MAILER_API_URL.trim().replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/api/transactional/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.AUTO_MAILER_INTERNAL_TOKEN.trim()}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        to: recipients(),
        subject: oneLine(`Booking request: ${booking.artist} — ${booking.name}${booking.city ? ', ' + booking.city : ''}`, 250),
        html: render(booking),
        from: FROM,
        source: 'tsc-website',
      }),
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = { isConfigured, send };
