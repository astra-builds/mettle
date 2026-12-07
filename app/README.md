# Mettle

A local-first self-control and accountability app for Android.

Everything is kept on the phone. There is no server, account or analytics.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Develop in a browser, with developer controls beside the phone |
| `npm test` | Storage, backup, reminder and milestone tests |
| `npm run build` | Type-check and build the web bundle into `dist/` |
| `npm run android` | Build and copy into the Android project |

## Building the Android app

Needs Android Studio (or the Android SDK with JDK 21). Then:

```sh
npm run android
npx cap open android      # or: cd android && ./gradlew assembleDebug
```

## How it fits together

- `src/state` holds the app's data in memory. The reducer never mutates.
- `src/data` is the backend. `repository.ts` compares the state before and after a change and writes only
  the rows that differ, in one transaction. `writer.ts` keeps those writes in order and retries failures.
- SQLite is used everywhere: the native plugin on Android, sql.js (saved into IndexedDB) in a browser.
- `schema.ts` holds migrations. **Append only**: never edit one that has shipped.
- `backup.ts` writes and validates backup files. An invalid file changes nothing.
- `src/platform` joins the app to the phone: reminders, notification buttons, back button, sharing.
- `src/progress` reads each habit's stage (Forging, Refinement, Equilibrium) from the record. Every threshold is in
  `RULES` in `journey.ts`; see `docs/adr/0002-stages-are-readings-not-grades.md`.
- `src/plan` is planned sessions: time set aside in advance, capped at five a day, never a task list.
- `src/sound` makes the session soundscapes on the phone from noise and sine waves. Nothing is downloaded or licensed.
- `src/dev` is sample data and `src/device/Guide.tsx` the developer controls. Neither ships.

## Privacy choices

- Android's automatic cloud backup is off (`allowBackup="false"`). A manual backup file is the only copy.
- The database is not encrypted beyond Android's app sandbox, and backup files are plain text.
- `secure_delete` is on, so deleted writing is overwritten.

## Journey, plans and sounds

- **Stages** are per activity and measured against the person's own first fortnight. A day only counts when it was
  accounted for, so Today asks about quiet days rather than guessing.
- **Plans** live in Sessions, on a day dial that tints the hours urges gather. They only ever become a session.
- **Sounds** are Rain, Tide, Wind, Quiet room and Low tone, generated with the Web Audio API. While one plays the screen
  is kept awake, because a sleeping phone may silence the web view. That has not been tried on a device.

## Not yet done

- No APK has been built or run on a device. The native SQLite, notification, sharing and back-button paths
  are untested there.
- No home-screen widget. It needs native Kotlin.
- Activity schedules are saved as notes; they do not send notifications.
- Release signing, a privacy policy and a Play listing.
- The browser build is for development: do not keep two tabs open, as the last one to save wins.
