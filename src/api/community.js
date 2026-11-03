import { supabase } from "@/lib/supabase";
import { DEMO_USER, isDemo } from "@/lib/demo";
import { normalizePublicProfile, relationshipFor, validateFriendTarget } from "@/lib/community";

function preview() {
  const key = "salt-light-community-preview-v1";
  let data;
  try {
    data = JSON.parse(localStorage.getItem(key));
  } catch {}
  if (!data) {
    data = {
      profiles: [
        {
          user_id: "preview-ruth",
          public_id: "SL-RUTH",
          name: "Ruth",
          level: 8,
          total_xp: 910,
          faith: 84,
          current_job: "devotee",
          equipped_items: ["prayer_beads", "devotee_rosary"],
        },
        {
          user_id: "preview-sam",
          public_id: "SL-SAMUEL",
          name: "Samuel",
          level: 12,
          total_xp: 1900,
          faith: 120,
          current_job: "knight",
          equipped_items: ["iron_shield", "steel_blade"],
        },
        {
          user_id: "preview-esther",
          public_id: "SL-ESTHER",
          name: "Esther",
          level: 6,
          total_xp: 620,
          faith: 76,
          current_job: "scholar",
          equipped_items: ["novice_tome"],
        },
      ],
      friendships: [
        {
          id: "preview-friend",
          requester_id: DEMO_USER.id,
          addressee_id: "preview-ruth",
          status: "accepted",
          created_at: new Date().toISOString(),
        },
        {
          id: "preview-invite",
          requester_id: "preview-sam",
          addressee_id: DEMO_USER.id,
          status: "pending",
          created_at: new Date().toISOString(),
        },
      ],
    };
    localStorage.setItem(key, JSON.stringify(data));
  }
  return { data, save: () => localStorage.setItem(key, JSON.stringify(data)) };
}
const fail = (error) => {
  if (error) throw error;
};
export const communityAPI = {
  async list(userId) {
    if (isDemo()) return preview().data.friendships;
    const { data, error } = await supabase
      .from("friendships")
      .select("*")
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
      .order("created_at", { ascending: false });
    fail(error);
    return data || [];
  },
  async profile(userId) {
    if (isDemo()) return preview().data.profiles.find((row) => row.user_id === userId) || null;
    const { data, error } = await supabase.rpc("get_character_public_profile_by_user_id", {
      p_user_id: userId,
    });
    fail(error);
    return normalizePublicProfile(data);
  },
  async search(publicId) {
    const normalized = publicId.trim().toUpperCase();
    if (!/^[A-Z0-9-]{3,60}$/.test(normalized))
      throw new Error("Enter a valid Public ID, using letters, numbers, and dashes.");
    if (isDemo())
      return normalizePublicProfile(
        preview().data.profiles.find((row) => row.public_id === normalized),
      );
    const { data, error } = await supabase.rpc("search_character_by_public_id", {
      p_public_id: normalized,
    });
    fail(error);
    return normalizePublicProfile(data);
  },
  async send(userId, target) {
    const targetId = validateFriendTarget(userId, target);
    const existing = relationshipFor(await this.list(userId), userId, targetId);
    if (existing && ["pending", "accepted"].includes(existing.status))
      throw new Error(
        existing.status === "accepted"
          ? "You’re already fellow travellers."
          : "An invitation is already waiting between you.",
      );
    const row = {
      requester_id: userId,
      addressee_id: targetId,
      status: "pending",
      responded_at: null,
    };
    if (isDemo()) {
      const store = preview();
      if (existing)
        Object.assign(
          store.data.friendships.find((item) => item.id === existing.id),
          row,
        );
      else
        store.data.friendships.unshift({
          ...row,
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
        });
      store.save();
      return;
    }
    const result = existing
      ? await supabase
          .from("friendships")
          .update(row)
          .eq("id", existing.id)
          .eq("status", "declined")
          .select()
          .single()
      : await supabase.from("friendships").insert(row).select().single();
    fail(result.error);
  },
  async respond(userId, id, status) {
    if (!["accepted", "declined"].includes(status)) throw new Error("Unknown invitation response.");
    if (isDemo()) {
      const store = preview(),
        row = store.data.friendships.find(
          (item) => item.id === id && item.addressee_id === userId && item.status === "pending",
        );
      if (!row) throw new Error("That invitation has already changed.");
      row.status = status;
      row.responded_at = new Date().toISOString();
      store.save();
      return;
    }
    const { error } = await supabase
      .from("friendships")
      .update({ status, responded_at: new Date().toISOString() })
      .eq("id", id)
      .eq("addressee_id", userId)
      .eq("status", "pending")
      .select()
      .single();
    fail(error);
  },
  async remove(userId, id) {
    if (isDemo()) {
      const store = preview();
      store.data.friendships = store.data.friendships.filter((row) => row.id !== id);
      store.save();
      return;
    }
    const { error } = await supabase
      .from("friendships")
      .delete()
      .eq("id", id)
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
    fail(error);
  },
};
