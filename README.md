# Salt & Light

A little more, every day. Salt & Light is a daily companion for Christian growth: meaningful goals, Scripture reflection, and an RPG-inspired journey that makes small steps visible.

## Screenshots & Previews

Actual local app captures using the existing Preview Journey mode. Alex, goals, journal history and progression are sample data. Click an image to view it at full size.

<table>
<tr><td valign="top"><a href="docs/images/today-preview.jpg"><img src="docs/images/today-preview.jpg" width="440" alt="Salt and Light Today dashboard with daily intentions and Scripture"></a><br><b>Today</b></td><td valign="top"><a href="docs/images/journey-preview.jpg"><img src="docs/images/journey-preview.jpg" width="440" alt="Salt and Light sample character profile and earned milestones"></a><br><b>My Journey</b></td></tr>
<tr><td valign="top"><a href="docs/images/devotion-preview.jpg"><img src="docs/images/devotion-preview.jpg" width="440" alt="Salt and Light devotion journal, streak and reading calendar"></a><br><b>Devotion</b></td></tr>
</table>

## Inside The App

- **Today:** date-specific goals, a time-aware landscape, saved Scripture selections, and expandable activity history. Earlier, weekly, and undated goals stay separate from today’s progress.
- **Goals:** daily, weekly, long-term, and boss quests, with an inline composer, custom calendar, editable quick-add presets, bulk actions, and duplicate-aware copying.
- **Devotion:** passage selection, reflection prompts, local drafts, searchable entries, downloadable reflection images, and a calendar with working streak protection.
- **Journey:** a customizable profile, branching job and skill paths, six equipment slots, an equipment cabinet, and a directly downloaded profile card with showcased medals.
- **Community:** Public ID friend invitations, incoming requests, and your circle of companions.
- **Milestones:** 320 persistent milestones, including 236 Bible-story achievements with late-game challenges and distinct medals.
- **Completed Goals:** dated records, original reward receipts, reopening, copying, bulk actions, and CSV export.
- **Settings & Guide:** Bible editions, feedback, account export, logout, guarded deletion, and an illustrated interactive guide modal.

The welcome page offers a different attributed reading each day, drawn from classic literature and the World English Bible. It refreshes at local midnight. Google sign-in connects your personal account through Supabase.

Today’s Scripture card changes daily by default. Shuffling saves the chosen verse per account in this browser for the rest of the local day, including after signing out. The next day starts with its daily verse.

## Run Locally

Requires Node.js 22.12+ and npm.

```sh
npm ci
cp .env.example .env
npm run dev
```

Open `http://localhost:5174`. Development uses port 5174 with strict port binding so a busy port cannot silently move the site to an address outside Supabase’s sign-in redirect allowlist. If that port is occupied by this project, use the existing server.

For personal accounts, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Supabase must have Google Auth enabled and the app's `/login` URL on its redirect allowlist. The existing database tables and row-level security policies are required for authenticated features.

The embedded Scripture reader additionally uses `VITE_API_BIBLE_KEY` and `VITE_NLT_BIBLE_ID`. Without them, passage selection and journaling still work. Only use a browser-appropriate Bible API key restricted according to your provider's account settings.

```sh
npm run check          # Lint, JavaScript configuration, tests, production build
npm run format         # Format application and project files
npm run format:check   # Check formatting
npm run preview        # Serve the production build
```

## Build And Deploy

Vite builds to `dist/`. Vercel uses `npm run build`; `vercel.json` handles direct links to app routes. Configure the environment variables in the deployment and allow its login redirect in Supabase. The generated service worker supports installation as a PWA.

For the native wrappers:

```sh
npm run build
npx cap sync android   # Android Studio
npx cap sync ios       # Xcode on macOS
```

## Project Structure

The signed-in experience uses an RPG interface layer: colored quest types, illustrated progress counters, a character sheet and inventory, party connections, a trophy cabinet, and reward celebrations tied to actual earned values. Settings combines a compact Bible preference, feedback, and account controls. Dropdowns use Radix-backed custom controls with keyboard navigation and scrolling.

`src/pages` contains routes, `src/components` contains shared UI, `src/api/db.js` adapts Supabase and local preview storage, and `src/hooks` contains data hooks, and `src/lib` contains progression, achievements, auth, and game data. React Query manages server state. The interface uses Tailwind CSS, Radix UI, Lucide, and Framer Motion.

Milestone unlocks have a medal reveal with a safe manual preview. The story catalog is in `src/lib/story-episodes.js` and `achievement-stories.js`; code-native medal artwork can be regenerated with `node scripts/generate-story-medals.mjs`. Bible references follow the [public-domain World English Bible](https://ebible.org/engwebp/).

The theme switch adapts a Uiverse contribution by Galahhad.

Today’s task board adapts the SwipeRow, AnimatedList, RubberSegment, and SpringCheck patterns supplied from React Bits, using the app’s existing Framer Motion and Lucide libraries. Full swipes complete goals, editing happens inline, and deletion is confirmed in the row. Unchecking reopens a task and reverses its recorded XP, Faith, skill points, and completed count. Checking it again creates a fresh reward receipt exactly once. Already-spent shortfalls are recorded in activity metadata and offset from the next goal or devotion rewards. Reward previews and saved receipts include named job, skill, and equipment bonuses. Activity moves to its destination before revealing ten events per page and separate XP and Faith calculations.

Goals and devotions use the same passive-effect engine for job, skill, and equipment bonuses, including periodic Skill Points and discounts. Saved receipts preserve original amounts and sources. A shield, protective job, or Guardian skill bridges one missed devotion date without inventing entries or rewards; longer gaps restart the streak. Editing a reflection cannot earn rewards again.

Goal completion conditionally claims an active goal before updating the character; failures attempt to restore the goal. These are separate database requests, so a server transaction is still needed for full cross-device atomicity. Locally prepared migrations add daily-entry uniqueness and reviewed account-data cascades, and an Edge Function implements verified account deletion. **They have not been applied or deployed.** See [the backend setup notes](supabase/README.md) before enabling those server features. The Supabase rollout remains a separate step from publishing the web app.

Job evolution follows the connected active branch; Warrior specializes in tasks, Scholar in devotion, and Devotee balances both. Compatible gear and learned skills remain available. Available jobs, skills, and equipment appear alongside the next tier teaser. Reveal All Content lets you inspect the full catalog without changing progression. Equipment retains the existing XP/Faith economy, with purchase confirmation showing any resulting level change. Quick-add presets stay per account in this browser.

Local journal drafts are specific to the user and date and include the selected passage. They remain in this browser until the reflection is saved. Signing out clears the in-memory query cache. The Bible selector's chapter and verse bounds use [eBible.org's World English Bible Protestant edition](https://ebible.org/engwebp/).

Church devotion plans live in `src/lib/devotion-schedule.js`, with one entry per month and one reference per day. November 2026 is transcribed from the church poster in `public/reading-plans/2026-11.png`; November 16–17 use chapter 3 as confirmed by the owner. A new devotion starts with that local date's locked church reading. Choosing a personal passage and returning to the church reading both preserve reflection text, and each new date starts from its own plan and draft.

For the next month, send Codex the new poster, add its month and daily references to the schedule file, and retain older months. `npm test` checks that every published month covers all its days with valid chapter and verse bounds. Posters are maintained through Codex; automatic image-upload/OCR publishing is not implemented.

## Source And License

Original project source is available under the [MIT license](LICENSE). See the [backend setup notes](supabase/README.md) for database requirements and the separately prepared server changes; publishing this repository does not apply those changes.

MIT License. Created for LifeCity Church of Christ.
