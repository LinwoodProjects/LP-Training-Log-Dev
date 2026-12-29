> **HABITS DEVELOPMENT BUILD — NOT FOR LIVE DEPLOYMENT**
> Separate storage namespace and service worker cache from v0.2.3. Run locally or on a separate origin; never replace the live GitHub Pages deployment with this development build. Use synthetic data or a copy of a backup, not the only copy of real training records.

# linwood.training — LP Training Log v0.3.0-dev.5
A mobile-first, personal strength-training Progressive Web App. No build system, npm, paid services, analytics, account system, or external API is required.

## 1. Try it on your Mac first
1. Extract the ZIP file into a new folder.
2. Open Terminal (search for it using Spotlight).
3. Type `cd ` (including a space), drag the extracted folder into the Terminal window, and press Return. The folder should contain index.html.
4. Run `python3 -m http.server 8000`. Leave Terminal open.
5. In Safari or Chrome visit http://localhost:8000.
6. To stop the local server, press Control-C in Terminal.

If Python 3 is not already available, you can skip this step and use GitHub Pages instead. You can also open index.html directly to look at the interface, but browser storage behaviour for local files varies and service workers do not work there. Do not rely on local-file mode for real records.

## 2. Put it online for free (GitHub Pages)
1. Create a free account at https://github.com/signup and verify your email.
2. On GitHub, choose New repository. Name it `lp-training-log` and choose Public. You can initialise it with a README if useful.
3. Choose Add file > Upload files. Drag the **contents** of the extracted folder (not the ZIP or outer folder) into GitHub's upload area. Keep the icons and assets folders intact. Confirm that index.html, styles.css, app.js, sw.js, manifest.webmanifest, assets/ and icons/ are at repository root. The README and tests are optional. No build is required.
4. Commit the files to the main branch.
5. Open the repository's Settings > Pages. Under Build and deployment, choose Deploy from a branch; select main and /(root); save.
6. Wait for Pages to finish deploying. The Pages settings page will show the actual website URL, usually https://YOUR-USERNAME.github.io/lp-training-log/. Open that URL on your phone.
7. If it shows 404, check the deployment status under Actions and make sure index.html is at the selected root.

Only upload application source, never a workout backup, CSV export, real personal details or passwords. On GitHub Free the repository and site are publicly visible. The app itself stores workouts locally in each browser.

Official guides:
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://support.apple.com/en-gb/guide/iphone/iphea86e5236/ios

## 3. Install on your iPhone
1. Open the published HTTPS address in Safari.
2. Use Share (or Page Menu > Share), choose Add to Home Screen.
3. If offered, enable Open as Web App, then tap Add.
4. Launch LP Training from the Home Screen. Allow it to load once while online.
5. Test offline: turn on Airplane Mode, switch Wi-Fi off, close and reopen the app, and try recording a demo set. Re-enable connectivity afterwards.

The first visit needs internet access. The service worker caches the app shell for later offline use on compatible browsers. Background timer notifications are NOT implemented. A countdown uses a stored deadline so the display can catch up when the app returns to the foreground.

## 4. Use it
- First launch contains clearly labelled fictional history to demonstrate the dashboard, prior weights, and chart.
- Start a workout and choose either Remove examples & start for real training or Try a demo workout for practice.
- Alternatively, use Remove on the example banner or Settings to delete the examples. Demo workouts are marked as examples too.
- Tap a routine to preview, edit targets or start it. Three editable starter routines are supplied; the suggested next routine follows the last recorded routine in order. It is not a calendar-based training recommendation.
- Enter reps first, then weight in kilograms (external load only). For dumbbells use a consistent convention; the app treats the entered weight as the logged external load and does not automatically double it. For bodyweight-only sets enter 0 kg. Tick a set to record it and start the rest timer.
- Add/remove sets or exercises mid-session. Finish saves completed sets only. The app remembers an active session after reload.
- History shows expandable sessions; Progress shows the heaviest completed set and recent session maxima by exercise.
- Settings lets you change rest duration, add a custom exercise, export CSV, back up all data as JSON and restore a compatible JSON backup. Restoring replaces all current records.
- Backup regularly: save the JSON file to your private iCloud Drive or another location you control. CSV is for spreadsheets, not restoring the application.

## 5. What is in the source
- index.html: app shell and navigation.
- styles.css: mobile-first layout, approved Stage 06.2 dark instrument UI tokens.
- app.js: screens, logging, data model, local persistence, backup, charts and timer.
- manifest.webmanifest, assets/ and icons/: install metadata and home screen icons.
- sw.js: versioned offline application shell.
- tests/logic-test.cjs: dependency-free mocked runtime test; run `node tests/logic-test.cjs` if Node.js is installed.

## 6. Privacy and limitations
Workout data is stored in browser IndexedDB, with a localStorage fallback if the database is unavailable. Data is not uploaded by the app. GitHub or any hosting provider can still receive routine web request metadata, such as IP address. The browser may clear local data, or you may lose it when switching device, deleting the web app, opening a different URL, or clearing browser storage. Browser and home screen copies can also have separate storage. Export JSON regularly. Do not use private browsing for real logging. Do not use multiple tabs to edit the same workout concurrently.

This is a prototype, dark mode only. There is no native integration, account sync, notification scheduler, exercise renaming or future workout scheduling. The example exercise selection and targets are illustrative, not personalised training prescriptions.

Verification: JavaScript syntax, manifest and icon paths, and mocked logic tests passed (demo removal, storage fallback, reload, set logging, timer state, previous weights, history, progress, backup validation). v0.2.2 was verified in the live browser and on iPhone. v0.2.3 requires iPhone verification; the local Chromium executable is unavailable.

When updating the app, change CACHE in sw.js to a new unique version so the new assets are downloaded. Keep a backup before updating.


## 7. Changes in v0.2.0
- Corporate identity and Stage 06.2 interface implementation: see BRAND-IMPLEMENTATION.md.
- Base weekly calendar and History month navigation; select a date to filter completed records. No future scheduling.
- Routine editor: ordered exercise list, labelled Sets and Reps, explicit exercise selection for supersets, optional rest duration, moving exercises, duplication and deletion. Save groups related exercises adjacent. All linked exercises must have matching target rounds and rest settings.
- In an active workout, A1/A2 labels identify group members; tick each exercise in the round before automatic rest starts. Adding/removing sets during the session remains per exercise.
- Unplanned sessions, session notes, warm-up set markers (tap set number), and editing completed session name, weights, reps or notes. All completed sets including warm-ups continue to contribute to maximum-load metrics; CSV includes a set-type field.
- Existing database, storage key and backup schema are unchanged; new fields are optional. Use the same hosting URL to retain the browser's records, and export a backup first.
- This is a development build using SPL03. Set `data-build="release"` in index.html for the SPL02 launch treatment. The splash is dismissed shortly after boot; 1.2 seconds is an implementation choice.

## 8. Changes in v0.2.1
- Removed training volume/tonnage calculations and UI from Base, Train, History, Progress and workout completion. Removed weekly volume charts. Session and set counts, individual weights/reps and maximum weight chart remain. Storage key and schema unchanged.

## 9. Changes in v0.2.2
- Renamed Base navigation to Home; replaced the page heading beneath the date with Embrace the Pain.
- Increased splash display time from 450 ms to 1.2 seconds after boot for recognition.
- Added version-qualified JS/CSS URLs to reduce mixed-version caching immediately after deployment. Storage key and schema unchanged.

## 10. Changes in v0.2.3 — Operational testing fixes
- Exercise library: confirmed deletion removes an exercise from future routines; empty routines are removed with an explicit warning. Active workouts and previously recorded workouts (including progress records) are retained.
- Routine editing: Create superset, check exercises, then Link exercises. Linked exercises must have matching sets and rest. Unlink releases members; legacy letter groups still work internally.
- Rest timer: conditional fixed bottom dock above navigation, with safe-area padding. Red Rest Complete remains until dismissed or replaced by a new countdown; no background notifications added.
- Logging: Reps before kg in workout and history editor; previous set reference shown as reps × kg.
- Existing storage key/schema retained. Older v0.2.2 backups remain valid. Export a current backup before deployment.
- Local logic regressions passed. Optional mobile-size Playwright browser test included (requires a working Chromium); local browser execution was blocked by missing executable.

## 11. Habit tracker prototype — v0.3.0-dev.1

**Scope:** habits are separate from training sessions but use the same local data model and combined JSON backup format. A new Habits tab sits alongside the existing four tabs. Home adds a compact total of habits logged today.

- Create a named habit with a daily or flexible weekly target (1–7 distinct completed days). A weekly target accepts any days during a Monday–Sunday week. Each habit has one completion per day. No automatic workout linkage.
- Log/undo from the habit list. Tap a name for an editable monthly calendar showing previous check-ins, current streak, and lifetime logged days. Future dates are disabled; records cannot predate the habit start date.
- Daily streaks count consecutive logged days, weekly streaks count consecutive target-achieving weeks. The current unfinished day/week does not break a streak until the period ends. A changed goal is used when calculating past streaks; goal-version history is not yet implemented.
- Archive rather than delete to retain history; archived logs are read-only until restored.
- The JSON backup is additive: legacy training-only backups validate and do not overwrite existing habit data when restored into this build. A full backup containing habits replaces the habit records as well. CSV remains workout-only.
- Actual source starts with no habits; a standalone preview contains clearly labelled fictional example habits, and uses its own storage namespace.
- Existing exercise logic and styling unchanged except the fifth navigation tab, Home habit summary, backup compatibility, development identity and isolated storage. No deployment to GitHub; v0.2.3 remains the operational baseline.
- Not implemented yet: reminders or notifications, specific weekdays, multiple completions per day, numerical targets, calendar/year reporting beyond the monthly detail and streak summaries.

Verification: mocked regression suite passes for existing training features and new habit functionality. Browser/iPhone visual verification remains pending; Chromium executable missing in workspace.

## 12. Habit tracker refinement — v0.3.0-dev.2

- Compact log: name and weekly completion count left, weekday marks central, one-tap completion/undo right. Large daily tracker removed; Home uses a single compact status line.
- Reorder mode exposes up/down controls, with order retained across reload and used in History.
- New and edited habits choose individual weekdays using checkboxes. Selected weekdays drive eligible dates and streaks; unscheduled days are neither required nor missed. Previously logged dates remain available even when schedules change. Previously flexible weekly habits retain their original target until explicitly edited; the editor does not assume weekdays on their behalf. Past planned/missed states and streaks use the current weekday schedule (no schedule-version history yet).
- History: one monthly habit ledger immediately beneath exercise calendar, matching its selected month. Day-number cells show logged, not logged, unscheduled or future dates. Month summary remains visible without horizontal scrolling. Tap habit name to open its editable calendar in the selected month. Archived habits with completions that month remain in History.
- Progress unchanged; habit analytics deferred. Approved branding unchanged. Developer namespace remains isolated from operational v0.2.3.
- Regression tests pass, including weekday eligibility, reorder persistence, linked month navigation, legacy backups and unchanged training functionality. Real browser/iPhone visual testing is pending.

## 13. Habit tracker visual refinement — v0.3.0-dev.3

- Single Habit Log heading; Habits remains the navigation label. Weekly grid centred with muted solid outlines and Gunmetal-filled unscheduled days.
- Daily completion control uses NVG Green LP corner brackets; unscheduled controls use grey and remain disabled.
- Monthly History overview uses unnumbered cells with date/status labels; editable detail calendar retains date numbers.
- No changes to storage schema, scheduling, logging or training functionality. Isolated development namespace retained.

## 14. iPhone verification refinements — v0.3.0-dev.4

- Weekday tracking cells nudged right while preserving check control width and narrow-screen layout.
- Navigation: Home, Train, Habits, History, Progress.
- Habits summary integrated under Sessions and Sets logged in the Home This week card; tap the row to open Habit Log.
- Existing development storage identifiers remain unchanged so upgrading the development app preserves data. Operational app untouched.

## 15. iPhone habit editor clearance — v0.3.0-dev.5

- On narrow screens, New/Edit Habit dialog is lifted 24px (half the minimum Save habit button height), with scrollable height capped for small screens. Other dialogs retain their position.
- This is a CSS positioning adjustment, not a guarantee against all native iOS keyboard or AutoFill overlays. Verify on the iPhone. Development storage remains unchanged.
