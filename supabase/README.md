# Account deletion and daily journal protection

These files are prepared locally. They have not been applied to the connected project.

1. Review and apply the two migrations. The first gives known account-owned rows `ON DELETE CASCADE` references to their Auth user; it does not delete data. The second prevents concurrent submissions from creating multiple devotions for one user/date. Existing duplicate reflections or orphaned owners stop the migration for review; no records are silently discarded.
2. Verify the service-role-only `account_deletion_ready()` check returns true, then deploy `delete-account` to the same Supabase project. Its service key stays in the Edge Function environment, never in a `VITE_` variable or browser bundle. Standard Supabase-hosted function environment variables supply its URL and keys.
3. Verify with a disposable test account, including a complete export and deletion of its goals, reflections, activities, character, feedback, and friendships. Do not test with the owner’s real account.

The handler verifies the bearer token with `auth.getUser`, derives the target from the verified user, requires a sign-in within 30 minutes, and checks the exact phrase `DELETE <Public ID>` after reading that character’s ID on the server (the verified Auth user ID is used if no character exists). It ignores any client-supplied target or Public ID. Auth’s administrative delete removes the user; the reviewed cascades remove owned data as part of that database operation. The client only signs out after receiving `{deleted:true}`. The UI additionally requires a deliberate 2.2-second hold and supports keyboard operation. Missing server deployment or a rejected request never displays a successful deletion.

References: [Supabase user management](https://supabase.com/docs/guides/auth/managing-user-data), [administrative deletion](https://supabase.com/docs/reference/javascript/auth-admin-deleteuser). The server handler is tested without credentials or real deletions in `tests/account-deletion.test.mjs`.
