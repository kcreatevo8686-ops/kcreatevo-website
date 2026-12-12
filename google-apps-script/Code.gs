/**
 * Kcreatevo — Website enquiry handler (Google Apps Script Web App)
 * ---------------------------------------------------------------
 * Receives enquiries from the website form, validates them server-side,
 * saves each one to the "Leads" sheet (one row per Submission ID, no duplicates
 * on retry) and emails a notification to the Kcreatevo inbox.
 *
 * Setup (once): see google-apps-script/SETUP.md
 *   1. Create a Google Sheet → Extensions → Apps Script → paste this file.
 *   2. Run  setup()  once and approve the permissions.
 *   3. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
 *   4. Paste the /exec URL into assets/js/config.js on the website.
 */

/* ======================= Settings ======================= */
var SETTINGS = {
  NOTIFY_EMAIL: 'kcreatevo8686@gmail.com',     // where new-enquiry alerts go
  SHEET_NAME: 'Leads',
  ERROR_SHEET_NAME: 'Sync Log',
  TIMEZONE: 'Asia/Kolkata',
  MAX: { name: 80, business: 120, phone: 22, email: 120, message: 1000, sourcePage: 120 },
  RATE_LIMIT_PER_PHONE: 3,       // max enquiries per phone number…
  RATE_LIMIT_GLOBAL: 40,         // …and across the whole site…
  RATE_WINDOW_SECONDS: 600,      // …per 10 minutes
  MIN_FILL_MS: 2500,             // forms submitted faster than this are treated as bots
};

var HEADERS = [
  'Submission ID', 'Timestamp', 'Name', 'Business Name', 'Phone', 'Email',
  'Service Needed', 'Message', 'Source Page', 'Lead Status', 'Follow-up Date',
];

var SERVICES = [
  'Social media marketing', 'Paid ads', 'Creative design', 'Branding', 'Website design',
  'SEO & Google Business Profile', 'Video & reels', 'WhatsApp & email marketing', 'Not sure yet',
];

var LEAD_STATUSES = ['New', 'Contacted', 'Qualified', 'Proposal sent', 'Won', 'Lost', 'Spam'];

/* ======================= Web app entry points ======================= */

function doPost(e) {
  try {
    var data = parseBody_(e);

    // Honeypot / too-fast submissions: pretend success, store nothing.
    if (data.website || (Number(data.elapsedMs) > 0 && Number(data.elapsedMs) < SETTINGS.MIN_FILL_MS)) {
      return json_({ ok: true, id: String(data.submissionId || '') });
    }

    var clean = validate_(data);
    if (clean.error) return json_({ ok: false, code: 'invalid', field: clean.field, error: clean.error });

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      // Duplicate retry? Return the original result without writing again.
      var existing = findRowById_(clean.submissionId);
      if (existing) return json_({ ok: true, id: clean.submissionId, duplicate: true });

      if (isRateLimited_(clean.phone)) {
        return json_({ ok: false, code: 'rate_limited', error: 'Too many enquiries, please try again later.' });
      }

      var ts = new Date();
      var row = [
        clean.submissionId,
        Utilities.formatDate(ts, SETTINGS.TIMEZONE, 'yyyy-MM-dd HH:mm:ss'),
        clean.name, clean.business, clean.phone, clean.email,
        clean.service, clean.message, clean.sourcePage,
        'New', '',
      ];
      var sheet = getSheet_();
      var r = sheet.getLastRow() + 1;
      var range = sheet.getRange(r, 1, 1, row.length);
      range.setNumberFormat('@');                   // store everything as plain text
      range.setValues([row.map(asPlainText_)]);
      SpreadsheetApp.flush();                       // durable before we reply
      cacheId_(clean.submissionId, r);
    } finally {
      lock.releaseLock();
    }

    // Notify after the save. A failed email never loses the lead: it is logged and retried.
    try {
      sendNotification_(clean);
    } catch (mailErr) {
      logSyncIssue_(clean.submissionId, 'email', String(mailErr));
    }

    return json_({ ok: true, id: clean.submissionId });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, code: 'server_error', error: 'Could not save enquiry.' });
  }
}

function doGet() {
  return json_({ ok: true, service: 'Kcreatevo enquiry endpoint', time: new Date().toISOString() });
}

/* ======================= Validation ======================= */

function validate_(d) {
  var out = {};
  var s = function (v) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim(); };

  out.submissionId = s(d.submissionId);
  if (!/^[A-Za-z0-9-]{8,64}$/.test(out.submissionId)) return { error: 'Invalid submission ID', field: null };

  out.name = s(d.name);
  if (!out.name || out.name.length > SETTINGS.MAX.name) return { error: 'Name is required', field: 'name' };

  out.business = s(d.business);
  if (!out.business || out.business.length > SETTINGS.MAX.business) return { error: 'Business name is required', field: 'business' };

  out.phone = normalisePhone_(s(d.phone));
  if (!out.phone) return { error: 'Invalid phone number', field: 'phone' };

  out.email = s(d.email).toLowerCase();
  if (out.email && (out.email.length > SETTINGS.MAX.email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(out.email))) {
    return { error: 'Invalid email', field: 'email' };
  }

  out.service = s(d.service);
  if (SERVICES.indexOf(out.service) === -1) return { error: 'Choose a service', field: 'service' };

  out.message = s(d.message).slice(0, SETTINGS.MAX.message);
  // Simple spam signal: too many links in the message
  if ((out.message.match(/https?:\/\//gi) || []).length > 2) return { error: 'Message contains too many links', field: 'message' };

  out.sourcePage = s(d.sourcePage).replace(/[^A-Za-z0-9._\/-]/g, '').slice(0, SETTINGS.MAX.sourcePage) || 'unknown';
  return out;
}

/** Normalise to "+<country><number>". 10-digit numbers without a code are treated as Indian (+91). */
function normalisePhone_(raw) {
  if (!raw || raw.length > SETTINGS.MAX.phone || !/^[+\d\s().-]+$/.test(raw)) return null;
  var plus = raw.charAt(0) === '+';
  var d = raw.replace(/\D/g, '');
  if (!plus && d.indexOf('00') === 0) { d = d.slice(2); plus = true; }
  if (!plus) {
    if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    if (d.length === 10) d = '91' + d;
    else if (!(d.length === 12 && d.indexOf('91') === 0)) return null;
  }
  if (d.length < 8 || d.length > 15) return null;
  return '+' + d;
}

/* ======================= Sheet helpers ======================= */

function getSpreadsheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function getSheet_() {
  var ss = getSpreadsheet_();
  var sh = ss.getSheetByName(SETTINGS.SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SETTINGS.SHEET_NAME);
    formatLeadsSheet_(sh);
  }
  return sh;
}

function findRowById_(id) {
  var cached = CacheService.getScriptCache().get('id:' + id);
  if (cached) return Number(cached);
  var sh = getSheet_();
  if (sh.getLastRow() < 2) return 0;
  var hit = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
  return hit ? hit.getRow() : 0;
}

function cacheId_(id, row) {
  CacheService.getScriptCache().put('id:' + id, String(row), 21600); // 6 h
}

function isRateLimited_(phone) {
  var cache = CacheService.getScriptCache();
  var keys = ['rl:p:' + phone, 'rl:all'];
  var limits = [SETTINGS.RATE_LIMIT_PER_PHONE, SETTINGS.RATE_LIMIT_GLOBAL];
  var vals = cache.getAll(keys);
  for (var i = 0; i < keys.length; i++) {
    if (Number(vals[keys[i]] || 0) >= limits[i]) return true;
  }
  for (var j = 0; j < keys.length; j++) {
    cache.put(keys[j], String(Number(vals[keys[j]] || 0) + 1), SETTINGS.RATE_WINDOW_SECONDS);
  }
  return false;
}

/** Prevent spreadsheet formula injection: text that starts with = + - @ is stored literally. */
function asPlainText_(v) {
  v = String(v == null ? '' : v);
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}

/* ======================= Notifications ======================= */

function sendNotification_(c) {
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); };
  var rows = [
    ['Name', c.name], ['Business', c.business], ['Phone', c.phone], ['Email', c.email || '—'],
    ['Service', c.service], ['Message', c.message || '—'], ['Source page', c.sourcePage], ['Submission ID', c.submissionId],
  ];
  var waLink = 'https://wa.me/' + c.phone.replace(/\D/g, '');
  var html =
    '<div style="font-family:Arial,sans-serif;max-width:560px">' +
    '<div style="background:#0D0A26;color:#fff;padding:18px 22px;border-radius:12px 12px 0 0">' +
    '<b style="font-size:18px">New website enquiry</b><br><span style="color:#C9C3E6">Kcreatevo · Think Creative. Grow Digital.</span></div>' +
    '<table style="width:100%;border-collapse:collapse;border:1px solid #E9E4F7;border-top:0">' +
    rows.map(function (r) {
      return '<tr><td style="padding:10px 14px;background:#FAF8FF;font-weight:bold;width:130px;border-bottom:1px solid #E9E4F7">' + r[0] +
        '</td><td style="padding:10px 14px;border-bottom:1px solid #E9E4F7;white-space:pre-wrap">' + esc(r[1]) + '</td></tr>';
    }).join('') +
    '</table><p style="margin:16px 0">' +
    '<a href="tel:' + c.phone + '" style="background:#7C3AED;color:#fff;padding:10px 16px;border-radius:999px;text-decoration:none;margin-right:8px">Call</a>' +
    '<a href="' + waLink + '" style="background:#1FAF55;color:#fff;padding:10px 16px;border-radius:999px;text-decoration:none;margin-right:8px">WhatsApp</a>' +
    '<a href="' + getSpreadsheet_().getUrl() + '" style="color:#7C3AED">Open the Leads sheet</a></p></div>';

  var opts = { htmlBody: html, name: 'Kcreatevo Website' };
  if (c.email) opts.replyTo = c.email;
  MailApp.sendEmail(SETTINGS.NOTIFY_EMAIL, 'New enquiry: ' + c.name + ' (' + c.business + ') · ' + c.service,
    rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n'), opts);
}

function logSyncIssue_(id, kind, detail) {
  var ss = getSpreadsheet_();
  var sh = ss.getSheetByName(SETTINGS.ERROR_SHEET_NAME) || ss.insertSheet(SETTINGS.ERROR_SHEET_NAME);
  if (sh.getLastRow() === 0) sh.appendRow(['Time', 'Submission ID', 'Type', 'Detail', 'Status']);
  sh.appendRow([new Date(), id, kind, detail, 'Pending retry']);
}

/**
 * Time-driven trigger (installed by setup()): retries email notifications that failed
 * (e.g. daily mail quota reached) and marks them done in the "Sync Log" sheet.
 */
function retryFailedNotifications() {
  var ss = getSpreadsheet_();
  var log = ss.getSheetByName(SETTINGS.ERROR_SHEET_NAME);
  if (!log || log.getLastRow() < 2) return;
  var vals = log.getRange(2, 1, log.getLastRow() - 1, 5).getValues();
  var leads = getSheet_();
  for (var i = 0; i < vals.length; i++) {
    if (vals[i][2] !== 'email' || vals[i][4] !== 'Pending retry') continue;
    if (MailApp.getRemainingDailyQuota() < 1) return;
    var row = findRowById_(String(vals[i][1]));
    if (!row) continue;
    var v = leads.getRange(row, 1, 1, HEADERS.length).getDisplayValues()[0];
    try {
      sendNotification_({ submissionId: v[0], name: v[2], business: v[3], phone: v[4], email: v[5], service: v[6], message: v[7], sourcePage: v[8] });
      log.getRange(i + 2, 5).setValue('Sent ' + new Date().toISOString());
    } catch (err) {
      log.getRange(i + 2, 4).setValue(String(err));
    }
  }
}

/* ======================= One-time setup ======================= */

/** Run once from the Apps Script editor: creates the Leads sheet, formatting and retry trigger. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Open this script from the Google Sheet (Extensions → Apps Script) and run setup() again.');
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  ss.setSpreadsheetTimeZone(SETTINGS.TIMEZONE);
  var sh = ss.getSheetByName(SETTINGS.SHEET_NAME) || ss.insertSheet(SETTINGS.SHEET_NAME, 0);
  formatLeadsSheet_(sh);

  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'retryFailedNotifications') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('retryFailedNotifications').timeBased().everyHours(1).create();

  // Touch MailApp so the email permission is requested during setup.
  Logger.log('Remaining email quota today: ' + MailApp.getRemainingDailyQuota());
  Logger.log('Setup complete. Leads sheet: ' + ss.getUrl());
}

function formatLeadsSheet_(sh) {
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#0D0A26');
  sh.setFrozenRows(1);
  var widths = [290, 150, 160, 180, 140, 200, 200, 340, 130, 120, 130];
  widths.forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  sh.getRange('A2:I').setNumberFormat('@');
  sh.getRange('H2:H').setWrap(true);
  sh.getRange('J2:J').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(LEAD_STATUSES, true).setAllowInvalid(false).build());
  sh.getRange('K2:K').setDataValidation(
    SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build()).setNumberFormat('yyyy-mm-dd');
  var rules = sh.getConditionalFormatRules();
  rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('New')
    .setBackground('#FFF1E8').setFontColor('#B4501A').setRanges([sh.getRange('J2:J')]).build());
  rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Won')
    .setBackground('#E6F7EC').setFontColor('#17803D').setRanges([sh.getRange('J2:J')]).build());
  sh.setConditionalFormatRules(rules);
}

/** Optional: run from the editor to check the whole flow writes a row and sends an email. */
function testSubmission() {
  var fake = {
    postData: {
      contents: JSON.stringify({
        submissionId: Utilities.getUuid(), name: 'Test Lead', business: 'Test Business',
        phone: '98765 43210', email: '', service: 'Branding', message: 'Test enquiry from the Apps Script editor.',
        sourcePage: 'apps-script-test', website: '', elapsedMs: 10000,
      }),
    },
  };
  Logger.log(doPost(fake).getContent());
}

/* ======================= Utilities ======================= */

function parseBody_(e) {
  if (!e || !e.postData || !e.postData.contents) throw new Error('Empty request');
  if (e.postData.contents.length > 10000) throw new Error('Request too large');
  return JSON.parse(e.postData.contents);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
