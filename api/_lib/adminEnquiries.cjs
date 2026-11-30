const auth = require('./adminAuth.cjs');
const db = require('./bookingsDb.cjs');

function csvCell(value) {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // block spreadsheet formula injection
  return '"' + s.replace(/"/g, '""') + '"';
}

// Booking requests for the /admin "Booking requests" tab (read-only). Served through
// api/admin/subscribers.js (/api/admin/enquiries is rewritten there) to stay within
// Vercel's 12-function Hobby limit.
module.exports = async function adminEnquiries(req, res) {
  if (!auth.isAuthenticated(req)) return auth.json(res, 401, { error: 'Not signed in' });
  if (!db.isConfigured()) return auth.json(res, 503, { error: 'Booking database is not configured' });
  if (req.method !== 'GET') return auth.json(res, 405, { error: 'Method not allowed' });
  const url = new URL(req.url, 'http://local');
  try {
    const q = url.searchParams.get('q') || '';
    const artist = url.searchParams.get('artist') || 'all';
    if (url.searchParams.get('format') === 'csv') {
      const rows = await db.exportAll({ q, artist });
      const header = ['received_at', 'artist', 'name', 'organisation', 'email', 'phone', 'event_type', 'ticketing', 'event_date', 'city_venue', 'audience', 'budget', 'message', 'page', 'taskmaster', 'email_alert'];
      const lines = [header.join(',')].concat(rows.map((r) => [
        r.createdAt ? new Date(r.createdAt).toISOString() : '', r.artist, r.name, r.organization, r.email, r.phone,
        r.eventType, r.ticketing, r.eventDate, r.city, r.audience, r.budget, r.message, r.sourcePage,
        r.taskmasterOk == null ? '' : (r.taskmasterOk ? 'ok' : 'failed'),
        r.emailAlertOk == null ? '' : (r.emailAlertOk ? 'sent' : 'not sent'),
      ].map(csvCell).join(',')));
      auth.noStore(res);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="tsc-booking-requests.csv"');
      return res.end('﻿' + lines.join('\r\n'));
    }
    const data = await db.list({ q, artist, page: url.searchParams.get('page'), pageSize: url.searchParams.get('pageSize') });
    return auth.json(res, 200, data);
  } catch (err) {
    console.error('[admin/enquiries]', err && err.message);
    return auth.json(res, 500, { error: 'Something went wrong' });
  }
};
