# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Zabdiel, the only user. Phone only (installable web app), at the gym or at home, tapping through sets one-handed between reps. Personal use; may be shared later but built for him first.

## Product Purpose
A simple muscle-building trainer: 4-day plan (Mon Upper A, Tue Lower A, Thu Upper B, Fri Lower B), set and rep tracker, rest timer, "beat last time" suggestions, streak, weight log, strength list, backup and restore. English only. Animated mannequin figures show each exercise and light up working muscles. Success: he trains 4 days a week and sees himself get stronger.

## Positioning
His own plan, no account, no ads, no subscription; data stays on his phone.

## Operating Context
Mid-workout use: big tap targets, readable at arm's length, fast set logging, offline.

## Capabilities and Constraints
Single file `app/index.html` with sw.js and manifest. No framework. Figures are hand-built animated mannequins (Upper A, Lower A done; Upper B, Lower B are text only). Not reviewed by a trainer or doctor. Must stay completely separate from Dad's app (`dad-workout-app/`, never edit; do not copy its look).

## Brand Commitments
Name: Forja (was Mi Entreno). Feeling asked for: clean and premium, plus warm and handmade (forge, metal). Must not look like Dad's app (true black, lime, frosted glass).
Binding (Zabdiel, 2026-12-17): the "Ember" layout (design/directions.html, direction A) is approved: dark ground, one glowing color per muscle group, chunky rounded tiles, dot-grid history, big round + button, full-width Complete set button. He does NOT want orange. Accent color still to be chosen from design/ember-colors.html (electric blue, violet, rose red, mint).

## Evidence on Hand
No logo yet. UX/UI reference received 2026-12-17: a dark mood and habit tracker (glowing per-item colors, rounded tiles, dot-grid history, round + button). It sets the craft bar and ideas only; nothing is copied.

## Product Principles
- Logging a set takes the fewest taps possible.
- Numbers are the hero; decoration never competes with them.
- Calm and premium, with warmth from material, not noise.
- Honest: no invented stats or health claims.

## Update 2026-12-17
- Accent chosen: maroon (#b3233b fill, #ff7a92 accent). Missed-day state turns the app amber.
- Forja was rebuilt from scratch in `forja/app/` (own figure engine, own app code, own CSS). Nothing is shared with Dad's app. The old `my-workout-app/` folder is now retired.
- Live at forja-workout-1.netlify.app (address kept so phone data stays). Saved data key `forja.v1` (old `miEntreno.v1` still read).
