---
canDie: false
hasScore: true
---

# +1 Train Per Step: Boxity integration

The player cannot die: there is no death or game-over screen. You are your Bloxity avatar. Every step gives
Strength, and Strength gives levels, a more muscular body and the power to pull heavier loads. Cross the start
line and run up the road through 25 stages with a load on a rope and a car behind you: a WIN pad pays Wins and
sends you home, being caught sends you home without. Wins buy everything there is.

Rooms hold 16 players (`MAX_CLIENTS` in `server/src/rooms/GameRoom.js`, `ROOM_SIZE` in
`.github/workflows/deploy.yml`, sent as `seatCap`: keep them the same). A pod with
that many players is full, and the matchmaker starts the next one.

## Screens

`panel` (the Shop, Rebirth, Teleport or Pets popup is open) and `gameplay` (everything else: running, training,
the lobby, the mini games, the Items, gift, chest, wheel and settings popups), declared with `ads.declareScreens`
right after `init()` (`client/src/bloxity/integration.js`, `AD_PANELS`). `panel` says `show: true`, `gameplay`
`show: false`: banner ads are wanted around those four popups and nowhere else. The popups leave both sides and the
bottom of the screen free for them.

## Events

The game server declares the knobs in `shared/knobs.js` when it starts and follows the live
values (`server/src/events.js`). Every client hears them on joining and on every change (`knobs`).
The game shows nothing about events itself.

| Knob             | Range         | What it does                                                     |
|------------------|---------------|------------------------------------------------------------------|
| `winsMultiplier` | 1-3 step 0.5  | Wins from WIN pads, the chest, the wheel and gifts               |
| `xpMultiplier`   | 1-3 step 0.5  | Strength of every step                                           |
| `gripBoost`      | 1-1.5 step 0.1| How long the boost (Shift) lasts before stamina runs out         |
| `bubbleRush`     | 1-3 step 0.5  | How often the free wheel can be spun                             |
| `skyColor`       | colour        | The sky                                                          |
| `fogColor`       | colour        | The horizon and the haze                                         |
| `fogDensity`     | 0-1 step 0.1  | How near the haze starts (at 1, about half as far as usual)      |

Things bought are never multiplied. Not declared, because the game can't do them on every device
or they'd break the runs: weather, time of day, light, run speed, jump, gravity.

## Emotes

Each emote picked in Boxity's menu plays the closest of the game's own eight
(`client/src/bloxity/emotes.js`, by the names from `/v1/avatar/emotes`).
Ids that aren't on that list do nothing.

## Leaderboards

Scores are reported by the **game server**, never by the client
(`server/src/bloxityLeaderboards.js`, `BLOXITY_LEADERBOARDS`). Every ~20 s and when a
player leaves, each pod sends the changed scores of its verified players to
`POST {api}/v1/leaderboards/hosted/{BLOXITY_GAME_ID}/report` as `legion_<userId>`.

| Board      | Label          | Score                                | Format  |
|------------|----------------|--------------------------------------|---------|
| `rebirths` | Rebirths       | `profile.rebirths`                   | number  |
| `wins`     | Total Wins     | `profile.stats.totalWins`            | compact |
| `playtime` | Minutes Played | `floor(profile.stats.playtime / 60)` | number  |

All three are `order: desc`, `mode: best`, `reset: none`.

## Purchases

None. Everything in the game is bought with Wins, which are earned by playing (`PRODUCTS` in
`shared/balance.js`): no Gems products, no purchase webhook.

## Rewarded ads

Two in the shop (x2 Strength and x2 Wins for a few minutes), shown only where the SDK says a
rewarded ad is available. The client sends `adReward { placement, rewardToken }`; the
server verifies the token with `POST {api}/v1/ads/reward/verify` before granting anything.

## Open Rooms

Each pod reports its rooms every 2 s to `POST {MATCHMAKER_REPORT_URL}/{BLOXITY_GAME_ID}/rooms`
(`server/src/legionRoomReporter.js`, installed after `listen()`), so they show under
"Open Rooms" on the game page. The client joins `?roomId=` when it starts and falls back
to normal matchmaking if that room is gone or full.

## Avatars

The whole avatar is used: skin, face, clothes, hair, hat and mask. `client/src/game/body/avatar.js` bakes it
into one mesh with one texture per player (256 px on LOW, 512 px above), so a player is one draw call
whatever they wear. An item with too many triangles isn't worn. Until an avatar has loaded, and if its download
fails, the plain character is shown.

## Server environment

| Variable                | Purpose                                                       |
|-------------------------|---------------------------------------------------------------|
| `BLOXITY_REPORT_TOKEN`  | Token for leaderboards, rooms and events (none set = none of them) |
| `MATCHMAKER_REPORT_URL` | Where the Open Rooms reporter posts (injected by Boxity hosting) |
| `BLOXITY_GAME_ID`       | Hosted game id for reports (default `1-train-per-step`)              |
| `MONGODB_URI`           | Shared database for profiles (SQLite without)                 |
| `BLOXITY_API_URL` etc.  | Platform URLs; production defaults (`server/src/bloxityEnv.js`) |
