const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization,x-client-info,apikey,content-type",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
};
const reply = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
export function createDeleteAccountHandler({
  authenticate,
  getPublicId,
  deleteUser,
  now = () => Date.now(),
}) {
  return async (request) => {
    if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (request.method !== "POST")
      return reply(405, { error: "Use the account deletion form in Settings." });
    const authorization = request.headers.get("Authorization") || "";
    if (!/^Bearer\s+\S+$/i.test(authorization))
      return reply(401, { error: "Please sign in again before deleting your account." });
    try {
      const { user, error } = await authenticate(authorization.replace(/^Bearer\s+/i, ""));
      if (error || !user?.id || !user.email)
        return reply(401, { error: "Please sign in again before deleting your account." });
      const signedIn = new Date(user.last_sign_in_at || 0).getTime();
      if (
        !Number.isFinite(signedIn) ||
        signedIn > now() + 60000 ||
        now() - signedIn > 30 * 60 * 1000
      )
        return reply(401, {
          error: "For your protection, sign in again, then return to delete your account.",
        });
      let body;
      try {
        body = await request.json();
      } catch {
        return reply(400, { error: "Your confirmation could not be read." });
      }
      const publicId = await getPublicId(user.id);
      if (!publicId || body?.confirmation !== `DELETE ${publicId}`)
        return reply(400, {
          error: "The confirmation must exactly match your account’s deletion phrase.",
        });
      const result = await deleteUser(user.id);
      if (!result || result.error !== null)
        return reply(409, {
          error:
            "Your account could not be deleted. The server has not confirmed deletion. Please try again or contact support.",
        });
      return reply(200, { deleted: true });
    } catch {
      return reply(500, {
        error: "Account deletion could not be confirmed. Please try again later.",
      });
    }
  };
}
