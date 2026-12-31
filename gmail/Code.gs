// Runs inside Gmail. Finds new email without the label and starts one Claude Code chat for each.
const ONLY = ""; // Empty: Claude handles all email. Or a Gmail search, such as "to:hello@yourbusiness.com".
const LABEL = "Claude-Done"; // Means: nothing more to do. Claude adds it, or this script.
const WAIT = [15, 60, 360]; // Minutes to wait for the label after the first, second and third start.
const MINUTE = 60 * 1000;

// Run this once by hand. It starts the timer. Running it again changes nothing.
function setup() {
  const { CLAUDE_URL, CLAUDE_TOKEN } = PropertiesService.getScriptProperties().getProperties();
  if (!CLAUDE_URL || !CLAUDE_TOKEN) throw new Error("First add CLAUDE_URL and CLAUDE_TOKEN under Project Settings > Script properties.");
  for (const timer of ScriptApp.getProjectTriggers()) if (timer.getHandlerFunction() === "check") ScriptApp.deleteTrigger(timer);
  ScriptApp.newTrigger("check").timeBased().everyMinutes(1).create();
  check();
}

// Runs every minute, and when Cloudflare rings. Returns how many emails it handled.
function check() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return 0;
  try {
    const store = PropertiesService.getScriptProperties();
    const old = store.getProperty("WAITING") || "{}";
    const before = JSON.parse(old);
    const waiting = {}; // For each email without the label: when we first saw it, starts, last start.
    const now = Date.now();
    const query = `in:inbox newer_than:4d -from:me -label:${LABEL} ${ONLY}`;
    let tries = 0;
    let handled = 0;
    for (const { id, threadId } of Gmail.Users.Messages.list("me", { q: query, maxResults: 100 }).messages || []) {
      let [first, starts, last] = before[id] || [now, 0, 0];
      try {
        const working = starts > 0 && now - last < WAIT[starts - 1] * MINUTE;
        if (!working && tries < 10) {
          const next = whatToDo(id, threadId);
          if (next === "nothing") {
            addLabel(id);
            handled++;
            continue;
          }
          if (next === "start" && (starts >= WAIT.length || now - first > 24 * 60 * MINUTE)) {
            if (starts <= WAIT.length) tellOwner(threadId);
            starts = WAIT.length + 1; // Told. If the label fails now, only the label is tried again.
            addLabel(id);
            continue;
          }
          if (next === "start") {
            tries++;
            if (startClaude(id)) {
              handled++;
              starts++;
              last = now;
            }
          }
        }
      } catch (error) {
        console.error(id, error); // One bad email must not stop the others.
      }
      waiting[id] = [first, starts, last];
    }
    if (JSON.stringify(waiting) !== old) store.setProperty("WAITING", JSON.stringify(waiting));
    return handled;
  } finally {
    lock.releaseLock();
  }
}

// "start", "nothing", or "draft" if an answer waits for you.
function whatToDo(id, threadId) {
  const names = ["List-Id", "List-Unsubscribe", "In-Reply-To", "Auto-Submitted"];
  const { messages } = Gmail.Users.Threads.get("me", threadId, { format: "metadata", metadataHeaders: names });
  const email = messages.find((m) => m.id === id);
  if (!email) return "nothing";
  const header = (m, name) => ((m.payload.headers || []).find((h) => h.name.toLowerCase() === name) || { value: "" }).value.trim().toLowerCase();
  const automatic = (m) => header(m, "auto-submitted") !== "" && !header(m, "auto-submitted").startsWith("no");
  const has = (m, label) => (m.labelIds || []).includes(label);
  const newer = messages.filter((m) => Number(m.internalDate) > Number(email.internalDate) && !automatic(m) && !has(m, "TRASH") && !has(m, "SPAM"));
  if (newer.some((m) => !has(m, "DRAFT"))) return "nothing"; // Someone answered, or the newer email gets the draft.
  if (newer.length) return "draft";
  const newsletter = header(email, "list-id") || (header(email, "list-unsubscribe") && !header(email, "in-reply-to"));
  return newsletter || automatic(email) ? "nothing" : "start";
}

function startClaude(id) {
  const { CLAUDE_URL, CLAUDE_TOKEN } = PropertiesService.getScriptProperties().getProperties();
  const res = UrlFetchApp.fetch(CLAUDE_URL, {
    method: "post",
    contentType: "application/json",
    headers: { Authorization: `Bearer ${CLAUDE_TOKEN}`, "anthropic-version": "2023-06-01" },
    payload: JSON.stringify({ text: `Gmail message ID: ${id}` }),
    muteHttpExceptions: true,
  });
  const ok = Math.floor(res.getResponseCode() / 100) === 2;
  if (!ok) console.error("Claude did not start. The next check tries again.", res.getResponseCode());
  return ok;
}

function addLabel(id) {
  const label = Gmail.Users.Labels.list("me").labels.find((l) => l.name.toLowerCase() === LABEL.toLowerCase()) || Gmail.Users.Labels.create({ name: LABEL }, "me");
  Gmail.Users.Messages.modify({ addLabelIds: [label.id] }, "me", id);
}

function tellOwner(threadId) {
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "Claude did not handle an email", `Please answer this one yourself:\nhttps://mail.google.com/mail/#all/${threadId}`);
}

// Cloudflare rings this bell when an email is on its way.
function doPost() {
  for (let i = 0; i < 4 && !check(); i++) Utilities.sleep(2500);
  return ContentService.createTextOutput("ok");
}
