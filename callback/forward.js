// Autobooks redirect page logic. Holds no keys, keeps no data, makes no network calls.
// It copies the five reply fields Intuit appends to this address onto the Mac's own address and moves the
// browser there with location.replace (a normal page move, never fetch: browsers block web pages from fetching
// plain http addresses).
(function (root) {
  var TARGET = "http://localhost:8765/callback";
  var ALLOWED = ["code", "state", "realmId", "error", "error_description"];
  var MAX_LEN = 2000;

  // search: the text after the "?" in this page's address, e.g. "?code=A&state=B&realmId=C"
  function buildTarget(search) {
    var p = new URLSearchParams(search || "");
    var state = p.get("state");
    if (!state) return { ok: false, reason: "missing-state" };
    var out = new URLSearchParams();
    for (var i = 0; i < ALLOWED.length; i++) {
      var v = p.get(ALLOWED[i]);
      if (v === null) continue;
      if (v.length > MAX_LEN) return { ok: false, reason: "too-long" };
      out.append(ALLOWED[i], v);
    }
    if (!out.has("code") && !out.has("error")) return { ok: false, reason: "no-reply" };
    return { ok: true, url: TARGET + "?" + out.toString(), error: out.get("error"), errorDescription: out.get("error_description") };
  }

  var MESSAGES = {
    "missing-state": "This page was opened without the security code Intuit adds. Nothing was sent anywhere. Start the connection again from Autobooks on your Mac.",
    "too-long": "The reply from Intuit looked wrong, so nothing was sent. Start the connection again from Autobooks on your Mac.",
    "no-reply": "There is no sign-in reply in this address, so there is nothing to send. Start the connection again from Autobooks on your Mac."
  };

  function run(win, doc) {
    var res = buildTarget(win.location.search);
    var status = doc.getElementById("status");
    var fallback = doc.getElementById("fallback");
    if (!res.ok) { status.textContent = MESSAGES[res.reason]; return res; }
    status.textContent = res.error ? "Intuit sent back a message instead of a sign-in: " + res.error + (res.errorDescription ? " (" + res.errorDescription + ")" : "") + ". Passing it to Autobooks on this Mac..." : "Sending you back to Autobooks on this Mac...";
    var link = doc.getElementById("retry");
    link.setAttribute("href", res.url);
    win.setTimeout(function () {
      fallback.hidden = false;
    }, 3000);
    win.location.replace(res.url);
    return res;
  }

  var api = { buildTarget: buildTarget, run: run, TARGET: TARGET };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.AutobooksForward = api;
  if (root.document && root.location && root.document.getElementById("status") && !root.__AUTOBOOKS_NO_AUTORUN) run(root, root.document);
})(typeof window !== "undefined" ? window : globalThis);
