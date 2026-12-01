# Mahjong Dojo

A mobile-first web app that teaches mahjong from zero, Duolingo-style, then lets you play coached games against 3 bots.
Two courses: **American Mah Jongg** (recommended) and **Japanese Riichi**. The web version is free.

## Run

```bash
python3 -m http.server 8765   # run inside this folder
```

Open http://localhost:8765 (phone-sized window works best), or play the hosted version at https://arcaeyn.github.io/mahjong-dojo/.
There's no build step and no dependencies: plain ES modules, SVG tiles and art, WebAudio sounds.

## What's inside

- **Onboarding**: 11 pages with Pip, the mascot: style, motivations, level, where you heard about us, daily goal, practice time,
  a press-and-hold commitment, a "building your plan" screen and the finished plan with a projection chart.
- **Learn**: a path per course with stars, XP, crowns, practice islands and unit guides.
  - American: The Tiles, Groups & the Card, How a Game Goes, Strategy, plus Advanced Strategy (Smarter Hands, Reading the Table).
  - Riichi: The Tiles, Winning, Real Rules, Strategy, plus Advanced Strategy (Efficiency & Value; Push, Fold & Read).
  - Step types: tile quizzes, find the tile, tap-to-pick, choices, build a set, sort 14 tiles, build a pung/kong/quint with Jokers,
    Charleston passes, card-line matching, put-in-order, best-discard puzzles, wait finding, defense, draw/discard drills,
    table-setup illustrations and a full coached hand.
- **Play**: quick hand or full game vs. 3 bots.
  - American: both Charlestons, calls, Joker swaps, dead hands, wall games and payouts, with a coach showing your closest card lines.
  - Riichi: Pon, Chi, Riichi, Ron, Tsumo, furiten, dora and an animated scoring breakdown.
  - Trainers: Charleston, Jokers, Discards, Waits.
- **Guide**: American rules and the practice card; Riichi basics and the yaku list.
- **Profile**: belts, XP, streaks, daily goal, this week's chart, statistics, settings
  (course, daily goal, theme, tile corner numbers, sound, haptics, daily reminder, reset).

## The card

The American course uses an **original practice card** (`js/card.js`). It is not the National Mah Jongg League card,
which changes every year: buy the real one at nationalmahjonggleague.org.

## Rules

Riichi follows EMA 2025 (effective Jan 2026) / WRC 2025 where they differ from older rules:
kiriage mangan (4 han 30 fu and 3 han 60 fu = mangan), double-wind pair = 2 fu, riichi allowed with ≥1 tile left in the wall.
Simplifications: no kan in the game (taught in a lesson), no abortive draws, head-bump for multiple ron, bots only call yakuhai pons.

## Files

- `js/app.js`: tabs, learn path, play, guide, profile, settings, lesson runner, celebrations, review prompt
- `js/onboarding.js`: the onboarding flow
- `js/state.js`: progress, streaks, XP and belts (localStorage)
- `js/lessons.js`: both courses, trainers and the yaku guide
- `js/steps.js`, `js/art.js`: lesson step renderers and table-setup illustrations
- `js/card.js`: card-line model, the practice card and card-line rendering
- `js/american-engine.js`, `js/american-game.js`: American hand evaluation, bots and game
- `js/engine.js`, `js/game.js`: Riichi engine (shanten, waits, yaku, fu, points) and game
- `js/tiles.js`, `js/icons.js`, `js/mascot.js`: tile art, icons and Pip
- `js/fx.js`, `js/ui.js`, `js/dom.js`: sound, haptics, animation helpers, sheets
- `fonts/`: Nunito (SIL Open Font License, see `fonts/OFL.txt`)

Debug URLs: `?lesson=<id>` opens a lesson, `?reset=1` clears progress. In an American game, `?autoplay=1` plays your seat.
