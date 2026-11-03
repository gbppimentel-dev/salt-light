import { DEMO_USER, demoEntity, isDemo } from "@/lib/demo";
import { supabase } from "@/lib/supabase";

async function getCurrentUser() {
  if (isDemo()) return DEMO_USER;
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Please sign in to continue.");
  return data.user;
}

function makeEntity(tableName) {
  const preview = demoEntity(tableName);
  return {
    async filter(filters = {}) {
      if (isDemo()) return preview.filter(filters);
      let query = supabase
        .from(tableName)
        .select("*")
        .order("created_at", { ascending: false })
        .order("id", { ascending: true });

      for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined && value !== null && value !== "") {
          query = query.eq(key, value);
        }
      }

      const rows = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await query.range(offset, offset + 999);
        if (error) throw error;
        rows.push(...(data || []));
        if (!data || data.length < 1000) return rows;
      }
    },

    async list(filters = {}) {
      return this.filter(filters);
    },

    async get(id) {
      if (isDemo()) return preview.get(id);
      const { data, error } = await supabase.from(tableName).select("*").eq("id", id).single();

      if (error) throw error;
      return data;
    },

    async create(payload = {}) {
      if (isDemo()) return preview.create(payload);
      const user = await getCurrentUser();
      const row = {
        ...payload,
        user_id: payload.user_id ?? user.id,
        created_by: payload.created_by ?? user.email,
      };

      const { data, error } = await supabase.from(tableName).insert(row).select().single();

      if (error) throw error;
      return data;
    },

    async complete(id, date) {
      if (isDemo()) {
        const row = await preview.get(id);
        if (row?.status !== "active") throw new Error("This goal is already complete.");
        return preview.update(id, { status: "completed", completed_date: date });
      }
      const { data, error } = await supabase
        .from(tableName)
        .update({ status: "completed", completed_date: date })
        .eq("id", id)
        .eq("status", "active")
        .select()
        .single();
      if (error) throw new Error("This goal changed elsewhere. Refresh and try again.");
      return data;
    },
    async reopen(id) {
      if (isDemo()) {
        const row = await preview.get(id);
        if (row?.status !== "completed") throw new Error("This goal is already open.");
        return preview.update(id, { status: "active", completed_date: null });
      }
      const { data, error } = await supabase
        .from(tableName)
        .update({ status: "active", completed_date: null })
        .eq("id", id)
        .eq("status", "completed")
        .select()
        .single();
      if (error) throw new Error("This goal changed elsewhere. Refresh and try again.");
      return data;
    },
    async update(id, payload = {}) {
      if (isDemo()) return preview.update(id, payload);
      const { data, error } = await supabase
        .from(tableName)
        .update(payload)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },

    async delete(id) {
      if (isDemo()) return preview.delete(id);
      const { error } = await supabase.from(tableName).delete().eq("id", id);
      if (error) throw error;
      return true;
    },

    async remove(id) {
      return this.delete(id);
    },
  };
}

const db = {
  auth: {
    me: getCurrentUser,
    isAuthenticated: async () => {
      const { data } = await supabase.auth.getSession();
      return !!data.session;
    },
    signOut: () => supabase.auth.signOut(),

    resetPasswordForEmail: (email, options = {}) =>
      supabase.auth.resetPasswordForEmail(email, options),

    updateUser: (attributes = {}) =>
      isDemo()
        ? Promise.resolve({ data: { user: DEMO_USER }, error: null })
        : supabase.auth.updateUser(attributes),
  },

  entities: {
    Character: makeEntity("characters"),
    Goal: makeEntity("goals"),
    Devotion: makeEntity("devotions"),
    ActivityLog: makeEntity("activity_logs"),
    Profile: makeEntity("profiles"),

    characters: makeEntity("characters"),
    goals: makeEntity("goals"),
    devotions: makeEntity("devotions"),
    activity_logs: makeEntity("activity_logs"),
    profiles: makeEntity("profiles"),
  },

  integrations: {
    Core: {
      UploadFile: async () => ({ file_url: "" }),
    },
  },
};

export { db };
export default db;
