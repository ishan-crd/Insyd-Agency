/**
 * Bambai waitlist: the Google Sheet side.
 *
 * Setup (once):
 *  1. Open the sheet, Extensions > Apps Script, replace the code with this file, save.
 *  2. Run "setup" once from the editor and allow access when asked. It makes the Waitlist tab and a SECRET.
 *  3. Project Settings > Script properties > copy SECRET. That value is WAITLIST_SHEET_SECRET on Vercel.
 *  4. Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone > Deploy.
 *     The web app URL it shows is WAITLIST_SHEET_URL on Vercel.
 *
 * The site sends { secret, rows: [{ email, joined, country, city, phone? }, ...] }.
 * An email already in the sheet is not added again; a phone sent with it fills that row's empty Phone cell. The answer is { ok, added, total, position }, where position is the pass
 * number (row order) of the last email sent.
 */
var SHEET_NAME = "Waitlist";
var HEADERS = ["Pass no.", "Email", "Joined (UTC)", "Country", "City", "Phone"];

function setup() {
  var props = PropertiesService.getScriptProperties();
  // the shared key the site must send; made once, kept in Script properties
  if (!props.getProperty("SECRET")) props.setProperty("SECRET", (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""));
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold");
  sh.setFrozenRows(1);
  // plain text everywhere, so an email that starts with = or + can never be read as a formula
  sh.getRange(1, 1, sh.getMaxRows(), HEADERS.length).setNumberFormat("@");
  return sh;
}

function answer(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return answer({ ok: false, error: "bad request" });
  }
  var secret = PropertiesService.getScriptProperties().getProperty("SECRET");
  if (!secret || data.secret !== secret) return answer({ ok: false, error: "not allowed" });
  var rows = Array.isArray(data.rows) ? data.rows : [];
  if (!rows.length) return answer({ ok: false, error: "no rows" });

  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME) || setup();
    if (sh.getRange(1, HEADERS.length).getValue() !== HEADERS[HEADERS.length - 1]) {
      sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold");
    }
    var count = Math.max(sh.getLastRow() - 1, 0);
    var seen = {};
    if (count > 0) {
      var have = sh.getRange(2, 2, count, 1).getValues();
      for (var i = 0; i < have.length; i++) seen[String(have[i][0]).toLowerCase()] = i + 1;
    }
    var out = [];
    var position = null;
    for (var r = 0; r < rows.length; r++) {
      var email = String(rows[r].email || "").trim().toLowerCase();
      if (!email) continue;
      var phone = String(rows[r].phone || "").replace(/[^0-9+]/g, "").slice(0, 16);
      if (seen[email]) {
        position = seen[email];
        // a row written earlier in this same call is still in "out"; one already in the sheet gets its empty cell filled
        if (phone && seen[email] <= count) {
          var cell = sh.getRange(seen[email] + 1, HEADERS.length);
          if (!String(cell.getValue())) cell.setNumberFormat("@").setValue(phone);
        }
        continue;
      }
      var pass = count + out.length + 1;
      seen[email] = pass;
      position = pass;
      out.push([String(pass), email, String(rows[r].joined || new Date().toISOString()), String(rows[r].country || ""), String(rows[r].city || ""), phone]);
    }
    if (out.length) {
      sh.getRange(count + 2, 1, out.length, HEADERS.length).setNumberFormat("@").setValues(out);
    }
    return answer({ ok: true, added: out.length, total: count + out.length, position: position });
  } finally {
    lock.releaseLock();
  }
}
