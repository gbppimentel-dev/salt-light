import { createClient } from "npm:@supabase/supabase-js@2.105.4";
import { createDeleteAccountHandler } from "./handler.js";

const url = Deno.env.get("SUPABASE_URL")!;
const publicKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const auth = createClient(url, publicKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

Deno.serve(
  createDeleteAccountHandler({
    authenticate: async (token: string) => {
      const { data, error } = await auth.auth.getUser(token);
      return { user: data.user, error };
    },
    getPublicId: async (id: string) => {
      const { data, error } = await admin
        .from("characters")
        .select("public_id")
        .eq("user_id", id)
        .maybeSingle();
      if (error) throw error;
      return data?.public_id || id;
    },
    deleteUser: async (id: string) => {
      const { data, error } = await admin.rpc("account_deletion_ready");
      if (error || data !== true)
        return { error: new Error("Account deletion data protection is not configured.") };
      return admin.auth.admin.deleteUser(id);
    },
  }),
);
