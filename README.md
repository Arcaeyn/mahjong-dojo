# Mahjong Dojo

A mobile-first web app that teaches mahjong from zero, Duolingo-style, then lets you play coached games against 3 bots.
Two courses: **American Mah Jongg** (recommended) and **Japanese Riichi**. The web version is free.

## Run

```bash
python3 -m http.server 8765   # run inside this folder
```

Open http://localhost:8765/play.html (phone-sized window works best), or play the hosted version at https://mahjongdojo.app/play.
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
- **Practice**: Daily Hands (one new deal a day, the same tiles for everyone, the same as the iPhone app), card
  memorizing and the drills: Charleston, Jokers, card reading, discards, waits and more.
- **Play**: five parlors, from the Garage to the Grand Ballroom. Each has three regulars, its own table and a skill level.
  Wins earn parlor points, and points unlock parlors and tile sets. Quick hand or full game.
  - American: both Charlestons, calls, Joker swaps, dead hands, wall games and payouts. The card panel follows your closest
    line, or pin any line from the card; dots mark the tiles that fit it.
  - Riichi: Pon, Chi, Riichi, Ron, Tsumo, furiten, dora and an animated scoring breakdown.
- **Guide**: the card trainer (learn each line, then recall it), American rules and the practice card; Riichi basics and the yaku list.
- **Profile**: belts, XP, streaks, tile sets, Pip's clothes, daily goal, this week's chart, statistics, settings
  (course, daily goal, tile corner numbers, sound, haptics, daily reminder, reset).
- **Tour and gifts**: Pip shows new players around after their first lesson, then gives them the Sakura tiles.
  12 Days of Christmas runs December 14 to January 6.

It follows the iPhone app (last matched to 1.2, build 23). Left out on purpose: the paywall and purchases, ads and analytics SDKs,
and the "turn on reminders" onboarding page, because a browser can't deliver a reminder once the tab is closed.

## The card

The American course uses an **original practice card** (`js/card.js`). It is not the National Mah Jongg League card,
which changes every year: buy the real one at nationalmahjonggleague.org.

## Rules

Riichi follows EMA 2025 (effective Jan 2026) / WRC 2025 where they differ from older rules:
kiriage mangan (4 han 30 fu and 3 han 60 fu = mangan), double-wind pair = 2 fu, riichi allowed with ≥1 tile left in the wall.
Simplifications: no kan in the game (taught in a lesson), no abortive draws, head-bump for multiple ron, bots only call yakuhai pons.

## Files

- `js/app.js`: tabs, learn path, guide, profile, settings, lesson runner, celebrations, review prompt
- `js/onboarding.js`: the onboarding flow
- `js/state.js`: progress, streaks, XP and belts (localStorage)
- `js/lessons.js`: both courses, trainers and the yaku guide
- `js/steps.js`, `js/art.js`: lesson step renderers and table-setup illustrations
- `js/card.js`: card-line model, the practice card and card-line rendering
- `js/american-engine.js`, `js/american-game.js`: American hand evaluation, bots and game
- `js/engine.js`, `js/game.js`: Riichi engine (shanten, waits, yaku, fu, points) and game
- `js/practice.js`, `js/trainer.js`: Practice tab, card trainer
- `js/parlors.js`, `js/venues.js`, `js/venueart.js`: Play tab, parlor data and points, emblems and avatars
- `js/tilesets.js`, `js/tilescreens.js`: tile set art, picker and the welcome gift
- `js/events.js`, `js/xmas.js`: Christmas gifts, Pip's clothes, the bubbles on Learn
- `js/tour.js`: the guided tour
- `js/gate.js`: the access code (stored as hashes)
- `js/tiles.js`, `js/icons.js`, `js/mascot.js`: tile art, icons and Pip
- `js/fx.js`, `js/ui.js`, `js/dom.js`: sound, haptics, animation helpers, sheets
- `fonts/`: Nunito (SIL Open Font License, see `fonts/OFL.txt`)

Debug URLs: `?lesson=<id>` opens a lesson, `?reset=1` clears progress, `?xmas=0` or `?xmas=1` forces the Christmas event off or on. In an American game, `?autoplay=1` plays your seat.
