// Runs Code.gs against a pretend Gmail with simulated time.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const CODE = readFileSync(new URL("Code.gs", import.meta.url), "utf8");
const MINUTE = 60_000;

function world() {
  const w = { now: 1.8e12, box: [], started: [], alerts: [], props: { CLAUDE_URL: "u", CLAUDE_TOKEN: "t" }, claude: 200, tries: 0, calls: 0, locked: false, label: "Claude-Done", labelFails: false, brokenThread: null, mailFails: false, timers: [], onSleep() {} };
  let n = 0;
  class Clock extends Date { static now() { return w.now; } }
  const open = () => w.box.filter((m) => m.kind === "in" && !m.done && w.now - m.t < 4 * 24 * 60 * MINUTE);
  const context = vm.createContext({
    Date: Clock,
    console: { error() {} },
    ScriptApp: {
      getProjectTriggers: () => w.timers.map((t) => ({ ...t, getHandlerFunction: () => t.name, t })),
      deleteTrigger({ t }) { w.timers.splice(w.timers.indexOf(t), 1); },
      newTrigger: (name) => ({ timeBased: () => ({ everyMinutes: (minutes) => ({ create() { w.timers.push({ name, minutes }); } }) }) }),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => !w.locked, releaseLock() {} }) },
    Utilities: { sleep(ms) { w.now += ms; w.onSleep(); } },
    ContentService: { createTextOutput: (text) => text },
    Session: { getEffectiveUser: () => ({ getEmail: () => "owner@example.com" }) },
    MailApp: { sendEmail(to, subject, body) { if (w.mailFails) throw new Error("mail"); w.alerts.push(body); } },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => w.props[k] ?? null,
      setProperty(k, v) { assert.ok(v.length <= 9216, "Google allows 9 KB"); w.props[k] = v; },
      getProperties: () => w.props,
    }) },
    UrlFetchApp: { fetch(url, o) {
      w.tries++;
      if (w.claude === "down") throw new Error("down");
      if (w.claude === 200) w.started.push(JSON.parse(o.payload).text.replace("Gmail message ID: ", ""));
      return { getResponseCode: () => w.claude };
    } },
    Gmail: { Users: {
      Labels: { list: () => ({ labels: w.label ? [{ id: "L1", name: w.label }] : [] }), create({ name }) { if (w.label?.toLowerCase() === name.toLowerCase()) throw new Error("409"); w.label = name; return { id: "L1" }; } },
      Messages: {
        list(_, { q, maxResults }) { w.calls++; w.query = q; const m = open().reverse().slice(0, maxResults); return m.length ? { messages: m.map(({ id, threadId }) => ({ id, threadId })) } : {}; },
        modify({ addLabelIds }, _, id) { if (w.labelFails) throw new Error("gmail"); assert.deepEqual([...addLabelIds], ["L1"]); w.box.find((m) => m.id === id).done = true; },
      },
      Threads: { get(_, threadId) {
        w.calls++;
        if (threadId === w.brokenThread) throw new Error("gmail");
        return { messages: w.box.filter((m) => m.threadId === threadId).map((m) => ({ id: m.id, internalDate: String(m.t), labelIds: [{ in: "INBOX", sent: "SENT", draft: "DRAFT" }[m.kind], ...(m.trash ? ["TRASH"] : [])], payload: { headers: Object.entries(m.headers).map(([name, value]) => ({ name, value })) } })) };
      } },
    } },
  });
  vm.runInContext(CODE, context);
  w.mail = (o = {}) => { const id = `19b5c0ffee${String(++n).padStart(6, "0")}`; const m = { id, threadId: `t${n}`, t: ++w.now, kind: "in", headers: {}, ...o }; w.box.push(m); return m; };
  w.minutes = (count) => { for (let i = 0; i < count; i++) { w.now += MINUTE; vm.runInContext("check()", context); } };
  w.bell = () => vm.runInContext("doPost()", context);
  w.setup = () => vm.runInContext("setup()", context);
  w.waiting = () => JSON.parse(w.props.WAITING ?? "{}");
  return w;
}

test("starts one chat within a minute and stops when the label is there", () => {
  const w = world(); const m = w.mail(); w.minutes(1);
  assert.deepEqual(w.started, [m.id]);
  m.done = true; w.minutes(600);
  assert.equal(w.started.length, 1); assert.equal(w.alerts.length, 0); assert.deepEqual(w.waiting(), {});
});

test("without the label: again after 15 minutes, after an hour, then one alert", () => {
  const w = world(); w.mail({ threadId: "abc" });
  w.minutes(15); assert.equal(w.started.length, 1);
  w.minutes(2); assert.equal(w.started.length, 2);
  w.minutes(61); assert.equal(w.started.length, 3); assert.equal(w.alerts.length, 0);
  w.minutes(3000); assert.equal(w.started.length, 3); assert.equal(w.alerts.length, 1);
  assert.match(w.alerts[0], /#all\/abc$/);
});

test("Claude refuses for hours: no alert, then it starts at once", () => {
  const w = world(); w.claude = 429; w.mail(); w.minutes(300);
  assert.equal(w.alerts.length, 0);
  w.claude = 200; w.minutes(1); assert.equal(w.started.length, 1);
});

test("Claude is down for a day: one alert", () => {
  const w = world(); w.claude = "down"; w.mail(); w.minutes(1500);
  assert.equal(w.alerts.length, 1);
});

test("a new email in an answered conversation starts its own chat", () => {
  const w = world(); const a = w.mail({ threadId: "x" }); w.minutes(1); a.done = true;
  const b = w.mail({ threadId: "x" }); w.minutes(1);
  assert.deepEqual(w.started, [a.id, b.id]);
});

test("two emails in a row: only the newest starts a chat", () => {
  const w = world(); w.mail({ threadId: "x" }); const b = w.mail({ threadId: "x" }); w.minutes(3);
  assert.deepEqual(w.started, [b.id]);
});

test("the owner already answered: no chat", () => {
  const w = world(); w.mail({ threadId: "x" }); w.mail({ threadId: "x", kind: "sent" }); w.minutes(3);
  assert.equal(w.started.length, 0);
});

test("a draft waits: no second chat. The draft is deleted: a second chat", () => {
  const w = world(); w.mail({ threadId: "x" }); w.minutes(1);
  const draft = w.mail({ threadId: "x", kind: "draft" }); w.minutes(100);
  assert.equal(w.started.length, 1);
  w.box.splice(w.box.indexOf(draft), 1); w.minutes(1);
  assert.equal(w.started.length, 2);
});

test("an out-of-office reply does not hide the email before it", () => {
  const w = world(); const m = w.mail({ threadId: "x" }); w.mail({ threadId: "x", headers: { "Auto-Submitted": "auto-replied" } }); w.minutes(1);
  assert.deepEqual(w.started, [m.id]);
});

for (const [name, headers, chats] of [
  ["newsletter", { "List-Unsubscribe": "<x>" }, 0],
  ["mailing list", { "List-ID": "<x>" }, 0],
  ["automatic reply", { "Auto-Submitted": "auto-replied" }, 0],
  ["reply from a help desk", { "List-Unsubscribe": "<x>", "In-Reply-To": "<y>" }, 1],
  ["Auto-Submitted: no", { "Auto-Submitted": "No" }, 1],
]) test(`${name}: ${chats} chats`, () => {
  const w = world(); const m = w.mail({ headers }); w.minutes(5);
  assert.equal(w.started.length, chats); assert.equal(m.done ?? false, chats === 0);
});

test("the script makes the label if it is missing", () => {
  const w = world(); w.label = null; w.mail({ headers: { "List-Id": "x" } }); w.minutes(1);
  assert.equal(w.label, "Claude-Done");
});

test("25 at once: 10 per check, all once", () => {
  const w = world(); for (let i = 0; i < 25; i++) w.mail();
  w.minutes(1); assert.equal(w.started.length, 10);
  w.minutes(3); assert.equal(new Set(w.started).size, 25); assert.equal(w.started.length, 25);
});

test("Claude refuses many: at most 10 tries per check, and the memory fits", () => {
  const w = world(); w.claude = 429; for (let i = 0; i < 100; i++) w.mail();
  w.minutes(1); assert.equal(w.tries, 10); w.minutes(20);
});

test("300 newsletters do not hide a real email", () => {
  const w = world(); const m = w.mail(); for (let i = 0; i < 300; i++) w.mail({ headers: { "List-Id": "x" } });
  w.minutes(10); assert.deepEqual(w.started, [m.id]);
});

test("one broken email does not repeat or stop the others", () => {
  const w = world(); w.brokenThread = "bad"; const a = w.mail(); const b = w.mail({ threadId: "bad" }); w.minutes(10);
  assert.deepEqual(w.started, [a.id]);
  w.brokenThread = null; w.minutes(1); assert.deepEqual(w.started, [a.id, b.id]);
});

test("the alert fails: it is sent later, once", () => {
  const w = world(); w.claude = "down"; w.mailFails = true; w.mail(); w.minutes(1500);
  assert.equal(w.alerts.length, 0); w.mailFails = false; w.minutes(5); assert.equal(w.alerts.length, 1);
});

test("an old email that just came out of spam starts a chat, no alert", () => {
  const w = world(); w.mail({ t: w.now - 30 * 60 * MINUTE }); w.minutes(1);
  assert.equal(w.started.length, 1); assert.equal(w.alerts.length, 0);
});

test("another check is busy: the next one does the work", () => {
  const w = world(); w.locked = true; w.mail(); w.minutes(2); assert.equal(w.started.length, 0);
  w.locked = false; w.minutes(1); assert.equal(w.started.length, 1);
});

test("nothing new: one call to Gmail, and only email that needs a look", () => {
  const w = world(); w.minutes(1); assert.equal(w.calls, 1);
  assert.match(w.query, /in:inbox .*-from:me -label:Claude-Done/);
});

test("the bell waits for the email, and is harmless without one", () => {
  const w = world(); assert.equal(w.bell(), "ok"); assert.equal(w.started.length, 0);
  let sleeps = 0; w.onSleep = () => { if (++sleeps === 2) w.mail(); };
  assert.equal(w.bell(), "ok"); assert.equal(w.started.length, 1);
});

test("a ring ends as soon as an email was handled, also a newsletter", () => {
  const w = world(); let sleeps = 0; w.onSleep = () => { sleeps++; };
  const m = w.mail({ headers: { "List-Id": "x" } }); w.bell();
  assert.ok(m.done); assert.equal(sleeps, 0); assert.equal(w.started.length, 0);
});

test("setup: one timer, also when it runs twice, and it checks at once", () => {
  const w = world(); w.timers.push({ name: "other", minutes: 9 }); const m = w.mail(); w.setup(); w.setup();
  assert.deepEqual(w.timers, [{ name: "other", minutes: 9 }, { name: "check", minutes: 1 }]);
  assert.deepEqual(w.started, [m.id]);
});

test("setup without the token: it says what is missing and starts no timer", () => {
  const w = world(); delete w.props.CLAUDE_TOKEN;
  assert.throws(() => w.setup(), /CLAUDE_TOKEN/); assert.equal(w.timers.length, 0);
});

test("a label in other letters counts as the same label", () => {
  const w = world(); w.label = "claude-done"; const m = w.mail({ headers: { "List-Id": "x" } }); w.minutes(1);
  assert.ok(m.done);
});

test("the label fails after an alert: still one alert", () => {
  const w = world(); w.claude = "down"; w.labelFails = true; const m = w.mail(); w.minutes(1600);
  assert.equal(w.alerts.length, 1); w.labelFails = false; w.minutes(1); assert.ok(m.done); assert.equal(w.alerts.length, 1);
});

test("a newer email in the trash does not hide the one before it", () => {
  const w = world(); const m = w.mail({ threadId: "x" }); w.mail({ threadId: "x", kind: "trash", trash: true }); w.minutes(1);
  assert.deepEqual(w.started, [m.id]);
});
