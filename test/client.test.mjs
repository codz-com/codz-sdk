import assert from "node:assert/strict";
import test from "node:test";
import { CodzApiError, CodzClient } from "../dist/index.js";

test("defaults to production URL and switches cleanly to sandbox", () => {
  assert.equal(new CodzClient().baseUrl, "https://codz.com/api/v1");
  assert.equal(new CodzClient({ sandbox: true }).baseUrl, "https://codz.com/api/v1/sandbox");
});

test("sends bearer token, idempotency key, and Prefer header on writes", async () => {
  let captured;
  const client = new CodzClient({
    apiKey: "codz_sk_test",
    fetch: async (url, init) => {
      captured = { url: String(url), init };
      return new Response(JSON.stringify({ text: "ok", operation: { status: "queued" } }), { status: 202 });
    },
  });
  const res = await client.createIssue({ title: "Hello" }, { idempotencyKey: "key-12345678", respondAsync: true });
  assert.equal(res.text, "ok");
  assert.equal(captured.url, "https://codz.com/api/v1/issues");
  assert.equal(captured.init.headers.authorization, "Bearer codz_sk_test");
  assert.equal(captured.init.headers["idempotency-key"], "key-12345678");
  assert.equal(captured.init.headers.prefer, "respond-async");
});

test("throws typed CodzApiError on non-2xx responses", async () => {
  const client = new CodzClient({
    fetch: async () => new Response(JSON.stringify({ error: "not_found", message: "Missing" }), { status: 404 }),
  });
  await assert.rejects(() => client.getAccount(), (err) => err instanceof CodzApiError && err.status === 404 && err.code === "not_found");
});
