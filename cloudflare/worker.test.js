import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "./worker.js";

const env = { FORWARD_TO: "owner@example.com", SCRIPT_URL: "https://script.example/exec" };
async function receive(answer) {
  const order = []; const errors = [];
  const { error } = console; const { fetch } = globalThis;
  console.error = (...a) => errors.push(a);
  globalThis.fetch = async (url) => { order.push(url); return answer(); };
  try { await worker.email({ forward: async (to) => order.push(to) }, env); } finally { console.error = error; globalThis.fetch = fetch; }
  assert.deepEqual(order, [env.FORWARD_TO, env.SCRIPT_URL]);
  return errors.length;
}
const redirect = (location) => () => new Response(null, { status: 302, headers: { location } });

test("delivers first, then rings", async () => assert.equal(await receive(redirect("https://script.googleusercontent.com/x")), 0));
test("a script that is not open to Anyone is logged", async () => assert.equal(await receive(redirect("https://accounts.google.com/x")), 1));
test("a script that fails does not lose the email", async () => assert.equal(await receive(() => { throw new Error("down"); }), 1));
test("if delivery fails, the sender tries again", async () => {
  await assert.rejects(worker.email({ forward: async () => { throw new Error("no"); } }, env));
});
