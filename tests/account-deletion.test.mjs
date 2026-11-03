import test from "node:test";
import assert from "node:assert/strict";
import { createDeleteAccountHandler } from "../supabase/functions/delete-account/handler.js";
const time = Date.UTC(2026, 10, 3, 12);
const user = {
  id: "verified-owner",
  email: "owner@example.test",
  last_sign_in_at: new Date(time - 60000).toISOString(),
};
const req = (body = {}, authorization = "Bearer verified-token") =>
  new Request("https://example.test/delete-account", {
    method: "POST",
    headers: { Authorization: authorization, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
function setup(overrides = {}) {
  const calls = [];
  return {
    calls,
    handle: createDeleteAccountHandler({
      now: () => time,
      authenticate: async () => ({ user }),
      getPublicId: async (id) => (id === user.id ? "SL-OWNER" : null),
      deleteUser: async (id) => {
        calls.push(id);
        return { error: null };
      },
      ...overrides,
    }),
  };
}
test("deletion refuses missing authentication, mismatched phrases, and stale sign-ins", async () => {
  const app = setup();
  assert.equal((await app.handle(req({}, ""))).status, 401);
  assert.equal(
    (await app.handle(req({ confirmation: "DELETE someone@example.test" }))).status,
    400,
  );
  assert.deepEqual(app.calls, []);
  const old = setup({
    authenticate: async () => ({
      user: { ...user, last_sign_in_at: new Date(time - 31 * 60000).toISOString() },
    }),
  });
  assert.equal((await old.handle(req({ confirmation: "DELETE SL-OWNER" }))).status, 401);
  assert.deepEqual(old.calls, []);
});
test("a verified deletion always targets the authenticated owner and ignores forged IDs", async () => {
  const app = setup();
  const response = await app.handle(
    req({ confirmation: "DELETE SL-OWNER", user_id: "someone-else", id: "someone-else" }),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { deleted: true });
  assert.deepEqual(app.calls, ["verified-owner"]);
});
test("invalid tokens and server failures never report successful deletion", async () => {
  const denied = setup({ authenticate: async () => ({ user: null, error: new Error("invalid") }) });
  assert.equal((await denied.handle(req({ confirmation: "DELETE SL-OWNER" }))).status, 401);
  assert.deepEqual(denied.calls, []);
  const failed = setup({ deleteUser: async () => ({ error: new Error("cascade not ready") }) });
  const response = await failed.handle(req({ confirmation: "DELETE SL-OWNER" }));
  assert.equal(response.status, 409);
  assert.equal((await response.json()).deleted, undefined);
  const missing = setup({ deleteUser: async () => undefined });
  const unconfirmed = await missing.handle(req({ confirmation: "DELETE SL-OWNER" }));
  assert.equal(unconfirmed.status, 409);
  assert.equal((await unconfirmed.json()).deleted, undefined);
});
test("CORS preflight does not authenticate or delete anything", async () => {
  const app = setup({
    authenticate: () => {
      throw new Error("must not authenticate preflight");
    },
  });
  assert.equal(
    (await app.handle(new Request("https://example.test", { method: "OPTIONS" }))).status,
    200,
  );
  assert.deepEqual(app.calls, []);
});

test("deletion uses the verified public ID, never the email or a client supplied ID", async () => {
  const app = setup();
  assert.equal((await app.handle(req({ confirmation: `DELETE ${user.email}` }))).status, 400);
  assert.equal(
    (await app.handle(req({ confirmation: "DELETE SL-FORGED", public_id: "SL-FORGED" }))).status,
    400,
  );
  assert.deepEqual(app.calls, []);
  const failure = setup({
    getPublicId: async () => {
      throw Error("offline");
    },
  });
  assert.equal((await failure.handle(req({ confirmation: "DELETE SL-OWNER" }))).status, 500);
  assert.deepEqual(failure.calls, []);
});
