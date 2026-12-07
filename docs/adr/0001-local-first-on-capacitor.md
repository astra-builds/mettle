# 0001. Local-first, wrapped with Capacitor

**Status:** accepted, 2026-12-06

**Decision.** Mettle keeps all records in SQLite on the phone, with no server and no account. The existing React app is wrapped for Android with Capacitor.

**Why.** The plan (sections 6 and 11) asks for local storage, no account, and postpones cloud sync. A web wrap keeps the approved design as built. A server would add privacy and hosting work before the idea has been tested.

**Consequences.**
- Automatic Android cloud backup is off, so a manual backup file is the only copy.
- The data layer is behind a small `Db` interface, so a sync service could be added later without touching the screens.
- Native-only behaviour (notifications, sharing, back button, audio with the screen off) needs a device to verify.
