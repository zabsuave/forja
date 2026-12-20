# Forja

A calisthenics workout tracker that runs as an installable web app on your phone. Built for personal use: no account, no ads, no subscription, and all data stays on the device.

## Why I built it
I got tired of searching for a workout app that fit how I train, so I made my own. The plan and the app were designed with Claude.

## What it does
1. **Start a workout** from the 4-day plan (Upper A, Lower A, Upper B, Lower B).
2. **Log your sets and reps** with big tap targets, with a rest timer between sets.
3. **Finish the workout** and save it.
4. **Track your progress:** streak, weight log, strength list, and "beat last time" suggestions based on your previous sets.
5. **Back up and restore** your data.

Animated figures show each exercise and which muscles are working.

## How it works
- Plain HTML, CSS and JavaScript. No framework and no build step.
- Works offline through a service worker and installs to the home screen.
- Data is saved in the browser's local storage on your phone.
- Hosted on Netlify.
- There is no AI running inside the app. The plan and the "beat last time" rules are written into `app/js/exercises.js` and `app/js/app.js`.

## Project layout
- `app/index.html`: the page
- `app/css/forja.css`: the look
- `app/js/app.js`: screens, saving, rest timer, backup
- `app/js/exercises.js`: exercises, weekly plan, tips
- `app/js/figure.js`: animated figure engine
- `app/sw.js`: offline support
- `design/`: design explorations and screenshots

## Status
Nearly finished. Upper B and Lower B days show text only; animated figures exist for Upper A and Lower A.

## Disclaimer
Not reviewed by a trainer or doctor. Train within your limits.
