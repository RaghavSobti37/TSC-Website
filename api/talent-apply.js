const { readJsonBody, sendJson } = require('./_lib/taskmaster.cjs');
const talent = require('./_lib/talentApplications.cjs');

module.exports = async function talentApply(req, res) {
  if (req.method === 'OPTIONS') return sendJson(res, 204, {});
  if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'object' && req.body ? req.body : await readJsonBody(req);
    const { rec, error } = talent.build(body);
    if (error) return sendJson(res, 400, { success: false, error });

    if (!talent.mongoConfigured()) {
      return sendJson(res, 500, { success: false, error: 'NEWSLETTER_MONGODB_URI is not set' });
    }
    await talent.save(rec);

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
