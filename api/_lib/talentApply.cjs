const { forwardToTaskmaster, resolveWebhookUrl, readJsonBody, sendJson, normalizeIndiaPhone } = require('./taskmaster.cjs');
const talent = require('./talentApplications.cjs');

module.exports = async function talentApply(req, res) {
  if (req.method === 'OPTIONS') return sendJson(res, 204, {});
  if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'object' && req.body ? req.body : await readJsonBody(req);
    const { rec, error } = talent.build(body);
    if (error) return sendJson(res, 400, { success: false, error });

    const secret = (process.env.ARTIST_ENQUIRY_WEBHOOK_SECRET || '').trim();
    if (!secret) return sendJson(res, 500, { success: false, error: 'ARTIST_ENQUIRY_WEBHOOK_SECRET is not set' });

    const lead = talent.crmLead(rec);
    lead.phone = normalizeIndiaPhone(rec.phone) || rec.phone;
    const { ok, status, body: tm } = await forwardToTaskmaster({
      url: resolveWebhookUrl('TASKMASTER_CONTACT_LEAD_WEBHOOK_URL', '/api/webhooks/contact-lead'),
      secret,
      payload: lead,
    });
    if (!ok) {
      console.error('[talent-apply] CRM sync failed', status, tm && (tm.error || tm.details));
      return sendJson(res, status >= 400 && status < 600 ? status : 502, {
        success: false,
        error: (tm && (tm.error || tm.details)) || `CRM sync failed (${status})`,
      });
    }

    // Sheet copy and thank-you email must never fail the application itself.
    const [sheet, mail] = await Promise.all([
      talent.syncSheet(rec, new Date().toISOString()),
      talent.sendThankYou(rec),
    ]);
    if (!sheet.ok && !sheet.skipped) console.error('[talent-apply] sheet sync failed', sheet);
    if (!mail.ok && !mail.skipped) console.error('[talent-apply] email failed', mail);

    return sendJson(res, 200, { success: true, message: 'Application received' });
  } catch (err) {
    console.error('[talent-apply]', err.message || err);
    return sendJson(res, 500, { success: false, error: 'We could not save your application. Please try again.' });
  }
};
