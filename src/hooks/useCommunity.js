import { useEffect, useRef } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { communityAPI } from "@/api/community";
import { useAuth } from "@/lib/AuthContext";

export default function useCommunity() {
  const { user } = useAuth(),
    client = useQueryClient(),
    lock = useRef(false);
  const query = useQuery({
    queryKey: ["friendships", user?.id],
    enabled: Boolean(user),
    queryFn: () => communityAPI.list(user.id),
  });
  const rows = query.data || [];
  const ids = [
    ...new Set(
      rows
        .filter((row) => ["pending", "accepted"].includes(row.status))
        .map((row) => (row.requester_id === user?.id ? row.addressee_id : row.requester_id)),
    ),
  ];
  const profiles = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["public-profile", id],
      queryFn: () => communityAPI.profile(id),
      staleTime: 60000,
      retry: 1,
    })),
  });
  const profilesById = Object.fromEntries(
    ids.map((id, index) => [id, profiles[index].data || null]),
  );
  useEffect(() => {
    const refresh = () => client.invalidateQueries({ queryKey: ["friendships", user?.id] });
    window.addEventListener("friendships-updated", refresh);
    return () => window.removeEventListener("friendships-updated", refresh);
  }, [client, user?.id]);
  const action = useMutation({
    mutationFn: async ({ type, target, id, status }) => {
      if (lock.current) throw new Error("Please let the current change finish.");
      lock.current = true;
      try {
        if (type === "send") return await communityAPI.send(user.id, target);
        if (type === "respond") return await communityAPI.respond(user.id, id, status);
        if (type === "remove") return await communityAPI.remove(user.id, id);
      } finally {
        lock.current = false;
      }
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["friendships", user.id] });
      window.dispatchEvent(new Event("friendships-updated"));
    },
  });
  return {
    ...query,
    rows,
    profilesById,
    user,
    action,
    incoming: rows.filter((row) => row.status === "pending" && row.addressee_id === user?.id),
    outgoing: rows.filter((row) => row.status === "pending" && row.requester_id === user?.id),
    friends: rows.filter((row) => row.status === "accepted"),
    search: (publicId) => communityAPI.search(publicId),
  };
}
