export function normalizePublicProfile(value) {
  const row = Array.isArray(value) ? value[0] : value;
  if (!row) return null;
  const userId = row.target_user_id || row.targetUserId || row.user_id || row.addressee_id;
  return { ...row, user_id: userId, targetUserId: userId };
}
export function relationshipFor(friendships, userId, targetId) {
  return friendships.find(
    (item) =>
      (item.requester_id === userId && item.addressee_id === targetId) ||
      (item.requester_id === targetId && item.addressee_id === userId),
  );
}
export function validateFriendTarget(userId, target) {
  if (!target?.targetUserId) throw new Error("That public profile is unavailable.");
  if (target.targetUserId === userId)
    throw new Error("Your own light is already here. Try a friend’s Public ID.");
  return target.targetUserId;
}
