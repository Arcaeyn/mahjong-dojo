# Mahjong Dojo

A mobile-first web app that teaches Riichi (Japanese) mahjong from zero, then lets you play a coached game against 3 bots.

## Run

```bash
python3 -m http.server 8765   # run inside this folder
```

Open http://localhost:8765 (phone-sized window works best), or play the hosted version at https://arcaeyn.github.io/mahjong-dojo/. There's no build step and no dependencies: plain ES modules, SVG tiles and WebAudio sounds.

## What's inside

- **Learn**: 15 short lessons in 4 units (The Tiles → Winning → Real Rules → Strategy), Duolingo-style path with stars and XP.
  Step types include tap-to-pick, build-a-set, sort 14 tiles into 4 sets + pair, best-discard puzzles graded by tile acceptance,
  wait finding, defense (genbutsu/suji), solo draw/discard drills, and a full coached hand.
- **Play**: Quick hand or full East round vs. 3 bots with Pon/Chi/Ron/Tsumo/Riichi, furiten, kuikae, dora/ura/red fives,
  and an animated scoring screen. Coach mode suggests discards, marks safe tiles vs. riichi, and warns about furiten or a missing yaku.
- **Trainers**: endless random discard and wait puzzles.
- **Guide**: yaku cheat sheet with examples.

## Rules

Follows EMA 2025 (effective Jan 2026) / WRC 2025 where they differ from older rules:
kiriage mangan (4 han 30 fu and 3 han 60 fu = mangan), double-wind pair = 2 fu, riichi allowed with ≥1 tile left in the wall.
Simplifications: no kan in the game (taught in a lesson), no abortive draws, head-bump for multiple ron, bots only call yakuhai pons.

## Files

- `js/engine.js`: shanten, waits, ukeire, decomposition, yaku, fu, points
- `js/tiles.js`: tile notation parser and SVG tile art
- `js/lessons.js`: all course content and the yaku guide
- `js/steps.js`: lesson step renderers
- `js/game.js`: 4-player game, bots, coach
- `js/app.js`: navigation, lesson runner, progress (localStorage)
