# Mettle prototype

A frontend-only prototype of Mettle, built to try the whole experience before real development.
Product vision: `../initial_plan.txt`.

## Open it

- **Without installing anything:** open `dist/index.html` in a browser. It is one self-contained file.
- **While editing:** `npm install`, then `npm run dev`. Add `-- --host` to open it from a phone on the same network.
- **Rebuild:** `npm run build` (type-checks first).

On a computer the app appears inside an Android phone with reviewer controls beside it.
Below 600 px wide it fills the screen.

URL shortcuts: `?start=app` skips the launch, `?start=onboarding` begins at onboarding,
`?start=app&demo=blank` opens a first day with nothing recorded.

## The design idea

"Mettle" was once a spelling of "metal". Each recorded urge is a ring on a steel disc, coloured with the
oxide shades steel takes when tempered: straw (mild), bronze, plum, peacock blue (very strong).
Giving in adds a thin dashed grey ring. Nothing is ever removed.

## Worth trying

1. Run the launch and onboarding once.
2. With the sample history, tap the disc three times to reach one hundred.
3. "Ride one out" for an urge that is happening now.
4. Start a session, then Pocket mode (tap to record, hold to wake).
5. Settings, then Quick logging: the home-screen widget and notification.
6. Insights: weekly review, patterns, milestones.

## What is pretend

- Nothing is saved. Reloading resets to the sample data.
- Widget, notification and reminders are in-app mock-ups.
- Sound is synthesised; vibration works only on devices that allow it.
- Time-of-day schedules are recorded but trigger nothing.

## Layout

`src/state` data, sample records and navigation. `src/components` shared pieces, including the disc renderer.
`src/screens` one folder per area. `src/device` the desktop phone frame and reviewer controls.
