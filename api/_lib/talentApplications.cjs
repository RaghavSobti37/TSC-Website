/**
 * Hiring applications (/hiring). Sent to CoreKnot/Taskmaster as a CRM lead (the same
 * contact-lead webhook the collab and affiliate forms use), mirrored to a Google Sheet
 * (Apps Script web link), and the applicant gets a thank-you email.
 * Env: ARTIST_ENQUIRY_WEBHOOK_SECRET (required, shared with /api/leads),
 *      TALENT_SHEET_WEBHOOK_URL (optional),
 *      AUTO_MAILER_API_URL + AUTO_MAILER_INTERNAL_TOKEN (optional, same as booking alerts).
 */

const ROLES = ['Graphic Designer', 'Video Editor', 'Videographer + Photographer'];
const ROLE_PREFIX = { 'Graphic Designer': 'd', 'Video Editor': 'v', 'Videographer + Photographer': 'p' };
const FROM = 'The Shakti Collective <helloworld@theshakticollective.in>';
const SITE = 'https://theshakticollective.in';

const clip = (v, max = 4000) => String(v == null ? '' : v).trim().slice(0, max);
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).map((x) => clip(x, 120)).filter(Boolean);
const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isUrl = (v) => { try { return /^https?:$/.test(new URL(v).protocol); } catch (e) { return false; } };

/** Turns the raw form payload into one flat record, or { error }. */
function build(body) {
  const a = (body && body.answers) || {};
  const role = clip(body.role);
  if (!ROLES.includes(role)) return { error: 'Please choose a role' };
  const k = ROLE_PREFIX[role];
  const rec = {
    firstName: clip(body.firstName, 100),
    lastName: clip(body.lastName, 100),
    email: clip(body.email, 200).toLowerCase(),
    phone: clip(body.phone, 40),
    city: clip(body.city, 100),
    portfolio: clip(body.portfolio, 500),
    socialLink: clip(body.socialLink, 500),
    experience: clip(body.experience, 60),
    status: clip(body.status, 60),
    availability: clip(body.availability, 60),
    expectedPay: clip(body.expectedPay, 100),
    role,
    creativeAnswer: clip(a[`${k}-creative`]),
    creativeLink: clip(a[`${k}-creative-link`], 500),
    aestheticAnswer: clip(a[`${k}-aesthetic`]),
    commonSenseAnswer: clip(a[`${k}-common-sense`]),
    tools: list(a[`${k}-tools`]),
    softwareLevel: clip(a[`${k}-software-level`], 60),
    aiUse: clip(a[`${k}-ai-use`]),
    aiLink: clip(a[`${k}-ai-link`], 500),
    whyTsc: clip(a['why-tsc']),
    anythingElse: clip(a['anything-else']),
  };
  if (!rec.firstName) return { error: 'First name is required' };
  if (!isEmail(rec.email)) return { error: 'Valid email is required' };
  if (!rec.phone) return { error: 'Phone number is required' };
  if (!isUrl(rec.portfolio)) return { error: 'A valid portfolio link is required' };
  if (!rec.creativeAnswer || !rec.aestheticAnswer || !rec.commonSenseAnswer) return { error: 'Please answer all role questions' };
  if (role !== 'Videographer + Photographer' && !rec.aiUse) return { error: 'Please answer the AI question' };
  if (!rec.whyTsc) return { error: 'Please tell us why you want to join' };
  return { rec };
}

/** CRM lead payload for the existing contact-lead webhook (see api/leads.js). */
function crmLead(rec) {
  const opt = (label, v) => (v ? `${label}: ${v}` : null);
  const lines = [
    `Role: ${rec.role}`,
    `City: ${rec.city}`,
    `Experience: ${rec.experience || '-'} | Status: ${rec.status || '-'} | Availability: ${rec.availability || '-'}`,
    opt('Expected pay', rec.expectedPay),
    `Portfolio: ${rec.portfolio}`,
    opt('Social', rec.socialLink),
    '',
    `Creative input: ${rec.creativeAnswer}`,
    opt('Self-initiated work', rec.creativeLink),
    '',
    `Aesthetics: ${rec.aestheticAnswer}`,
    '',
    `Common sense: ${rec.commonSenseAnswer}`,
    '',
    `Tools: ${rec.tools.join(', ') || '-'} (level: ${rec.softwareLevel || '-'})`,
    opt('AI use', rec.aiUse),
    opt('AI work', rec.aiLink),
    '',
    `Why TSC: ${rec.whyTsc}`,
    opt('Anything else', rec.anythingElse),
  ].filter((l) => l !== null);
  return {
    source: 'TSC Website Hiring',
    sourceSite: 'tsc-website',
    submittedAt: new Date().toISOString(),
    userType: `Hiring - ${rec.role}`,
    name: `${rec.firstName} ${rec.lastName}`.trim(),
    email: rec.email,
    phone: rec.phone,
    message: lines.join('\n'),
    experience: rec.experience,
    focusArea: rec.role,
  };
}

/** One flat row for the Google Sheet. Reviewer score columns are left blank in the sheet. */
function sheetRow(rec, when) {
  return {
    'Submitted At': when,
    'First Name': rec.firstName, 'Last Name': rec.lastName, Email: rec.email, Phone: rec.phone, City: rec.city,
    Role: rec.role, Experience: rec.experience, 'Current Status': rec.status, Availability: rec.availability,
    'Expected Pay': rec.expectedPay, Portfolio: rec.portfolio, 'Social Link': rec.socialLink,
    'Creative Input': rec.creativeAnswer, 'Creative Link': rec.creativeLink,
    Aesthetics: rec.aestheticAnswer, 'Common Sense': rec.commonSenseAnswer,
    Tools: rec.tools.join(', '), 'Software Level': rec.softwareLevel,
    'AI Use': rec.aiUse, 'AI Link': rec.aiLink, 'Why TSC': rec.whyTsc, 'Anything Else': rec.anythingElse,
  };
}

async function syncSheet(rec, when) {
  const url = (process.env.TALENT_SHEET_WEBHOOK_URL || '').trim();
  if (!url) return { ok: false, skipped: true };
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(sheetRow(rec, when)),
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function thankYouHtml(rec) {
  const link = (href, label) => `<a href="${SITE}${href}" style="color:#B74B02;font-weight:bold;text-decoration:none">${label}</a>`;
  return `<div style="background:#FFECD1;padding:24px 0;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-top:6px solid #083D3A;border-radius:8px;padding:28px;color:#083D3A">
<h1 style="margin:0 0 14px;font-size:24px;color:#083D3A">Thank you for applying to The Shakti Collective</h1>
<p style="margin:0 0 14px;font-size:15px;line-height:1.6">Hi ${esc(rec.firstName)},</p>
<p style="margin:0 0 14px;font-size:15px;line-height:1.6">We have received your application for <strong>${esc(rec.role)}</strong>. The team will go through your portfolio and answers, and we will get back to you if there is a fit.</p>
<p style="margin:0 0 8px;font-size:15px;line-height:1.6">While you wait, see what we do:</p>
<p style="margin:0 0 18px;font-size:15px;line-height:1.9">${link('/about', 'About TSC')} &nbsp;|&nbsp; ${link('/work', 'Our Work')} &nbsp;|&nbsp; ${link('/artists', 'Artists')} &nbsp;|&nbsp; ${link('/films', 'Films')}</p>
<p style="margin:0;font-size:13px;color:#757575">The Shakti Collective &middot; <a href="https://www.instagram.com/the_shakti_collective/" style="color:#757575">Instagram</a> &middot; <a href="https://youtube.com/@theshakticollective" style="color:#757575">YouTube</a></p>
</div></div>`;
}

async function sendThankYou(rec) {
  const base = (process.env.AUTO_MAILER_API_URL || '').trim().replace(/\/+$/, '');
  const token = (process.env.AUTO_MAILER_INTERNAL_TOKEN || '').trim();
  if (!base || !token) return { ok: false, skipped: true };
  try {
    const res = await fetch(`${base}/api/transactional/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        to: [rec.email],
        subject: 'Thank you for applying to The Shakti Collective',
        html: thankYouHtml(rec),
        from: FROM,
        source: 'tsc-website',
      }),
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = { build, crmLead, syncSheet, sendThankYou, sheetRow, thankYouHtml };
