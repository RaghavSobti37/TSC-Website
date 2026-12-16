const { readJsonBody, sendJson } = require('./taskmaster.cjs');
const talent = require('./talentApplications.cjs');

module.exports = async function talentApply(req, res) {
  if (req.method === 'OPTIONS') return sendJson(res, 204, {});
  // TEMPORARY DIAGNOSTIC (remove before merging to main): GET ...?diag=1 reports which settings exist and whether Mongo answers.
  if (req.method === 'GET' && /[?&]diag=1/.test(req.url || '')) {
    const out = {
      mongoUri: talent.mongoConfigured(),
      sheetUrl: Boolean((process.env.TALENT_SHEET_WEBHOOK_URL || '').trim()),
      mailer: Boolean((process.env.AUTO_MAILER_API_URL || '').trim() && (process.env.AUTO_MAILER_INTERNAL_TOKEN || '').trim()),
      dbName: Boolean((process.env.BOOKINGS_DB_NAME || '').trim()),
    };
    try {
      const client = await require('./mongo.cjs').getClient();
      await client.db('admin').command({ ping: 1 });
      out.ping = 'ok';
      if (/[?&]write=1/.test(req.url || '')) {
        try {
          const col = client.db((process.env.BOOKINGS_DB_NAME || 'tsc_website').trim()).collection('talentapplications');
          const r = await col.insertOne({ _diag: true, createdAt: new Date() });
          await col.deleteOne({ _id: r.insertedId });
          out.write = 'ok';
        } catch (werr) {
          out.write = `${(werr && werr.name) || 'Error'}:${(werr && werr.codeName) || (werr && werr.code) || ''}:${String((werr && werr.message) || '').replace(/mongodb(\+srv)?:\/\/\S+/g, '<uri>').slice(0, 220)}`;
        }
      }
    } catch (err) {
      out.ping = (err && err.name) || 'Error';
    }
    return sendJson(res, 200, out);
  }
  if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });

  let stage = 'read';
  try {
    const body = typeof req.body === 'object' && req.body ? req.body : await readJsonBody(req);
    const { rec, error } = talent.build(body);
    if (error) return sendJson(res, 400, { success: false, error });

    if (!talent.mongoConfigured()) {
      return sendJson(res, 500, { success: false, error: 'NEWSLETTER_MONGODB_URI is not set' });
    }
    stage = 'save';
    await talent.save(rec);
    stage = 'notify';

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
    // `where` is only the failing step and error class (no message), to make deploy problems diagnosable.
    return sendJson(res, 500, { success: false, error: 'We could not save your application. Please try again.', where: `${stage}:${(err && err.name) || 'Error'}` });
  }
};
