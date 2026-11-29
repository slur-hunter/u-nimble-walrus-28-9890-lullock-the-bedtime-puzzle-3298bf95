# Lullock — the bedtime puzzle that dims you to sleep

[![Lullock bounty](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/slur-hunter/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/slur-hunter/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A complete, original, playable bedtime puzzle for desktop Chrome. One slow
session: turn the three rings of a wooden moon dial, tuck eight stars into
their sockets, and let the room dim and hush around you. When the last star is
home, a short breathing cue — three slow breaths, in and out — closes the
session. No score, no timer, no fail state, no fast action.

## How to open it

Serve `game/` with any static HTTP server and open `index.html`, for example:

```sh
node serve.ts
# then open http://localhost:8080
```

No install, no network: every script, sound and image is a file under `game/`.

## How to play

- **← →** (or **A / D**) turn the selected ring, slowly.
- **Click a ring** (or press **1 / 2 / 3**) to choose which ring turns; drag a ring to turn it.
- **Click a firefly** to tuck it in — each one hushes the room a little more.
- **Hold H** to hush the room.
- When all eight stars are home, breathe with the moon: in… and out, three times. Then goodnight.

## What you see

- The evening checklist, ticked off as the session winds down.
- The moon's mood — Awake, Drowsy, Dreaming, Asleep — and Pip the owl and Mira the moth, winding down beside you.
- The lamp dimming, the room hushing, and the moon travelling down its path to lights-out.
